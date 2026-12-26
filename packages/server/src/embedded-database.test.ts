import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGlite as EarlierEngine } from 'pglite-postgres18';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDb, SCHEMA_SQL } from './db.js';
import { ENGINE_MAJOR } from './embedded-database.js';

// An installation on the embedded database (`UBOARD_DATABASE_URL` naming a directory) keeps that directory
// across upgrades, and PostgreSQL opens only a directory made by its own major version. Every other test starts
// from an empty database, so nothing else here sees a new major.
const DOCUMENT = '{"title":"줄\\n바꿈 \\"따옴표\\" \\\\ 탭\t"}';

let root: string;
let made: string; // a directory the earlier engine made, copied for each test
let directory: string;
let logged: ReturnType<typeof vi.spyOn>;

const major = (dir: string) => readFileSync(path.join(dir, 'PG_VERSION'), 'utf8').trim();
const beside = () => readdirSync(path.dirname(directory)).sort();

beforeAll(async () => {
  root = mkdtempSync(path.join(tmpdir(), 'u-board-embedded-'));
  made = path.join(root, 'made');
  const db = new EarlierEngine(made);
  await db.exec(SCHEMA_SQL);
  await db.query(`INSERT INTO users (id, email, password_hash, name, created_at, instance_role) VALUES ('u1', 'a@example.com', 'h', '가', 't', 'operator')`);
  await db.query(`INSERT INTO workspaces (id, name, created_at) VALUES ('w1', 'Default', 't')`);
  // A board's workspace sorts after it: the reference is not there yet when the board arrives.
  await db.query(`INSERT INTO boards (id, workspace_id, name, document, created_at, updated_at, revision) VALUES ('b1', 'w1', '보드', $1, 't', 't', 7)`, [DOCUMENT]);
  await db.query(`INSERT INTO connectors (id, workspace_id, name, type, auth_type, answers, sample, created_at, updated_at) VALUES ('c1', 'w1', 'S', 'static', 'none', '{"/a":[1,null]}', true, 't', 't')`);
  for (const id of ['e1', 'e2', 'e3']) await db.query(`INSERT INTO audit_events (id, occurred_at, action) VALUES ($1, 't', 'x')`, [id]);
  await db.query(`DELETE FROM audit_events WHERE id = 'e3'`);
  // As an installation from before a column was given up has it.
  await db.exec(`ALTER TABLE boards ADD COLUMN given_up TEXT`);
  await db.close();
}, 60_000);

afterAll(() => rmSync(root, { recursive: true, force: true }));

let n = 0;
beforeEach(() => {
  directory = path.join(root, `t${(n += 1)}`, 'u-board');
  mkdirSync(path.dirname(directory));
  cpSync(made, directory, { recursive: true });
  logged = vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => logged.mockRestore());

async function boards(): Promise<unknown[]> {
  const db = await createDb(directory);
  try {
    return (await db.query('SELECT id, name, document, revision FROM boards ORDER BY id')).rows;
  } finally {
    await db.close();
  }
}
const BOARDS = [{ id: 'b1', name: '보드', document: DOCUMENT, revision: 7 }];

describe('the embedded database', () => {
  it('is the PostgreSQL major the carrying step is written for', async () => {
    const db = new PGlite();
    try {
      const { rows } = await db.query<{ server_version_num: string }>('SHOW server_version_num');
      expect(Math.floor(Number(rows[0]?.server_version_num) / 10_000)).toBe(ENGINE_MAJOR);
    } finally {
      await db.close();
    }
  });

  it('carries a directory an earlier major made across, and keeps the earlier one as it was', async () => {
    const db = await createDb(directory);
    try {
      expect((await db.query('SELECT id, name, document, revision FROM boards')).rows).toEqual(BOARDS);
      expect((await db.query('SELECT answers, sample FROM connectors')).rows).toEqual([{ answers: { '/a': [1, null] }, sample: true }]);
      // What is recorded next comes after everything recorded before, the deleted one too.
      await db.query(`INSERT INTO audit_events (id, occurred_at, action) VALUES ('e4', 't', 'x')`);
      expect((await db.query('SELECT id, seq::int AS seq FROM audit_events ORDER BY seq')).rows).toEqual([{ id: 'e1', seq: 1 }, { id: 'e2', seq: 2 }, { id: 'e4', seq: 4 }]);
      // The references hold again.
      await expect(db.query(`UPDATE boards SET workspace_id = 'none'`)).rejects.toThrow(/foreign key/);
    } finally {
      await db.close();
    }
    expect(beside()).toEqual(['u-board', 'u-board.postgres18']);
    expect(major(directory)).toBe('19');
    expect(logged.mock.calls.flat().join('\n')).toMatch(/does not read it: boards\.given_up/);

    const earlier = new EarlierEngine(`${directory}.postgres18`);
    expect((await earlier.query('SELECT id FROM audit_events ORDER BY id')).rows).toEqual([{ id: 'e1' }, { id: 'e2' }]);
    await earlier.close();
  }, 60_000);

  it('opens a carried directory as it is the next time, and never writes over an earlier one kept', async () => {
    await boards();
    logged.mockClear();
    expect(await boards()).toEqual(BOARDS);
    expect(logged).not.toHaveBeenCalled();

    // Someone went back to the earlier version for a while, then upgraded again.
    rmSync(directory, { recursive: true });
    cpSync(made, directory, { recursive: true });
    expect(await boards()).toEqual(BOARDS);
    expect(beside()).toEqual(['u-board', 'u-board.postgres18', 'u-board.postgres18-2']);
  }, 60_000);

  it('begins again after a stop while copying', async () => {
    for (const left of ['carrying-from', 'carrying-to']) {
      mkdirSync(`${directory}.${left}`);
      writeFileSync(path.join(`${directory}.${left}`, 'PG_VERSION'), 'half');
    }
    expect(await boards()).toEqual(BOARDS);
    expect(beside()).toEqual(['u-board', 'u-board.postgres18']);
  }, 60_000);

  it('finishes after a stop between the two directories changing places, rather than starting empty', async () => {
    await boards();
    renameSync(directory, `${directory}.carried`);
    expect(await boards()).toEqual(BOARDS);
    expect(beside()).toEqual(['u-board', 'u-board.postgres18']);
  }, 60_000);

  it('leaves the directory as it was when it cannot be carried across, and says so', async () => {
    writeFileSync(path.join(directory, 'global', 'pg_control'), 'broken');
    const before = readdirSync(directory).sort();
    await expect(createDb(directory)).rejects.toThrow(/is as it was, and the earlier version still opens it/);
    expect(beside()).toEqual(['u-board']);
    expect(readdirSync(directory).sort()).toEqual(before);
    expect(major(directory)).toBe('18');
  }, 60_000);

  it('refuses a major it can neither open nor carry', async () => {
    writeFileSync(path.join(directory, 'PG_VERSION'), '20\n');
    await expect(createDb(directory)).rejects.toThrow(/made by PostgreSQL 20/);
    expect(existsSync(`${directory}.postgres18`)).toBe(false);
  });
});
