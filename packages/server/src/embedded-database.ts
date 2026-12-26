import { existsSync } from 'node:fs';
import { cp, readFile, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

/** The PostgreSQL major the embedded engine is, which a data directory it opens must have been made by. */
export const ENGINE_MAJOR = 19;
/** The major whose directories are carried across: the only earlier one the product has shipped. */
const CARRIED_MAJOR = 18;

/** What carrying data across asks of an engine; both majors' engines answer it alike. */
type Engine = Pick<PGlite, 'query' | 'exec' | 'close'>;

const quoted = (name: string) => `"${name.replaceAll('"', '""')}"`;

/** The PostgreSQL major that made a data directory; undefined when there is none there yet. */
async function majorOf(directory: string): Promise<number | undefined> {
  try {
    return Number((await readFile(path.join(directory, 'PG_VERSION'), 'utf8')).trim());
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw err;
  }
}

/**
 * Opens the embedded database in `directory`, first carrying its data across when an earlier PostgreSQL major made it:
 * an engine opens only the directories of its own major.
 *
 * The earlier directory is never written to. It is copied, the copy is read by the engine that made it into a new
 * directory, and only once every table there holds the same rows do the two change places — the earlier one stays
 * beside it, as `<directory>.postgres18`. Stopped at any point, the next start picks up from what is whole:
 * - `<directory>.carrying-*` is work in progress, thrown away and begun again;
 * - `<directory>.carried` is finished and checked, and takes its place when the earlier directory has already left it.
 */
export async function openEmbeddedDatabase(directory: string, schema: string): Promise<PGlite> {
  const place = path.resolve(directory.replace(/^file:\/\//, ''));
  const carried = `${place}.carried`;
  if (!existsSync(place) && existsSync(carried)) await rename(carried, place);

  const major = await majorOf(place);
  if (major === CARRIED_MAJOR) await carryAcross(place, carried, schema);
  else if (major === ENGINE_MAJOR) await rm(`${place}.carrying-from`, { recursive: true, force: true }); // left by a stop at the very end
  else if (major !== undefined) {
    throw new Error(`the database in ${directory} was made by PostgreSQL ${major}; this version opens ${ENGINE_MAJOR} and carries ${CARRIED_MAJOR} across`);
  }
  return new PGlite(directory);
}

async function carryAcross(place: string, carried: string, schema: string): Promise<void> {
  const started = Date.now();
  const copy = `${place}.carrying-from`;
  const building = `${place}.carrying-to`;
  const discard = () => Promise.all([copy, building, carried].map(dir => rm(dir, { recursive: true, force: true })));
  console.log(`[server] the embedded database was made by PostgreSQL ${CARRIED_MAJOR}: carrying it across to ${ENGINE_MAJOR} — do not stop the server`);

  let rows: number;
  try {
    await discard();
    await cp(place, copy, { recursive: true });
    const { PGlite: EarlierEngine } = await import('pglite-postgres18');
    const from = new EarlierEngine(copy) as unknown as Engine;
    try {
      const to = new PGlite(building);
      try {
        // An installation may skip versions: its tables are brought up to date by the engine that made them.
        await from.exec(schema);
        await to.exec(schema);
        rows = await copyTables(from, to);
      } finally {
        await to.close();
      }
    } finally {
      await from.close();
    }
    await rename(building, carried);
  } catch (err) {
    await discard().catch(() => {});
    throw new Error(`the embedded database could not be carried across to PostgreSQL ${ENGINE_MAJOR}; ${place} is as it was, and the earlier version still opens it`, { cause: err });
  }

  // A directory that is itself a mount point cannot be renamed: it stays where it is, and so does the installation.
  const kept = freeName(`${place}.postgres${CARRIED_MAJOR}`);
  try {
    await rename(place, kept);
  } catch (err) {
    await discard().catch(() => {});
    throw new Error(`${place} could not be moved aside for the database carried across to PostgreSQL ${ENGINE_MAJOR}; it is as it was. Name a directory inside the volume, not the volume itself`, { cause: err });
  }
  await rename(carried, place);
  await rm(copy, { recursive: true, force: true });
  console.log(`[server] carried ${rows} rows across in ${Math.round((Date.now() - started) / 1000)} s; the earlier database is kept in ${kept} — remove it once this version has served you well`);
}

/** The name, or the first of `<name>-2`, `<name>-3` … not taken: an earlier directory kept is never overwritten. */
function freeName(name: string): string {
  if (!existsSync(name)) return name;
  let n = 2;
  while (existsSync(`${name}-${n}`)) n += 1;
  return `${name}-${n}`;
}

const COLUMNS = `SELECT table_name AS "table", column_name AS "column" FROM information_schema.columns WHERE table_schema = 'public'`;

/** Every table of a database with its columns, both in name order: an older installation's columns stand in the order
 *  they were added in. */
async function tablesOf(engine: Engine): Promise<Map<string, string[]>> {
  const { rows } = await engine.query<{ table: string; column: string }>(COLUMNS);
  const tables = new Map<string, string[]>();
  for (const { table } of rows.sort((a, b) => (a.table < b.table ? -1 : 1))) if (!tables.has(table)) tables.set(table, []);
  for (const { table, column } of rows) tables.get(table)!.push(column);
  for (const columns of tables.values()) columns.sort();
  return tables;
}

/** Copies the rows of every table `to` has, which holds none yet, and where each sequence stands. Throws unless each table
 *  then holds the same rows in both. A table or column only `from` has is one the product no longer reads: it is named in the
 *  log and left behind. Answers how many rows there are. */
export async function copyTables(from: Engine, to: Engine): Promise<number> {
  const [had, wanted] = [await tablesOf(from), await tablesOf(to)];
  const names = (tables: Map<string, string[]>) => [...tables].flatMap(([table, columns]) => columns.map(column => `${table}.${column}`));
  const [there, needed] = [new Set(names(had)), new Set(names(wanted))];
  const missing = [...needed].filter(name => !there.has(name));
  if (missing.length > 0) throw new Error(`the earlier database has no ${missing.join(', ')}`);
  const unread = [...there].filter(name => !needed.has(name));
  if (unread.length > 0) console.log(`[server] not carried across, as this version does not read it: ${unread.join(', ')}`);

  // Tables are filled in name order, so a row may arrive before the one it refers to: for this session the references
  // are not checked. They held where the rows come from, and the rows are compared below.
  await to.exec('SET session_replication_role = replica');
  let total = 0;
  for (const [name, its] of wanted) {
    const columns = its.map(quoted).join(', ');
    const { blob } = await from.query(`COPY ${quoted(name)} (${columns}) TO '/dev/blob'`);
    // No blob at all for a table without rows.
    if (blob && blob.size > 0) await to.query(`COPY ${quoted(name)} (${columns}) FROM '/dev/blob'`, [], { blob });
    const before = await digest(from, name, columns);
    const after = await digest(to, name, columns);
    if (before.rows !== after.rows || before.hash !== after.hash) throw new Error(`table ${name} came across as ${after.rows} rows, from ${before.rows}, or with other values`);
    total += after.rows;
  }
  await to.exec('SET session_replication_role = DEFAULT');

  const sequences = await from.query<{ name: string; last: string | null }>(`SELECT sequencename AS name, last_value::text AS last FROM pg_sequences WHERE schemaname = 'public'`);
  for (const { name, last } of sequences.rows) if (last !== null) await to.query(`SELECT setval($1::regclass, $2::bigint)`, [quoted(name), last]);
  return total;
}

/** How many rows a table has, and one hash of all their values whatever order they are read in. */
async function digest(engine: Engine, table: string, columns: string): Promise<{ rows: number; hash: string }> {
  const { rows } = await engine.query<{ rows: number; hash: string }>(
    `SELECT count(*)::int AS rows, md5(coalesce(string_agg(h, '' ORDER BY h COLLATE "C"), '')) AS hash FROM (SELECT md5(ROW(${columns})::text) AS h FROM ${quoted(table)}) AS each_row`
  );
  return rows[0];
}
