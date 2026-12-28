// The material for the product's introduction (landing/): the two languages say the same things, every statement has its
// evidence, and every picture named exists.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('..', import.meta.url));
const landing = path.join(root, 'landing');
const STATUSES = ['works', 'design', 'vision', 'promise'];

function table(file, columns) {
  const lines = readFileSync(path.join(landing, file), 'utf8').split(/\r?\n/).filter(l => l !== '' && !l.startsWith('#'));
  assert.deepEqual(lines[0].split('\t'), columns);
  return lines.slice(1).map(line => {
    const cells = line.split('\t');
    assert.equal(cells.length, columns.length, `${file}: ${line.slice(0, 60)}`);
    return Object.fromEntries(columns.map((c, i) => [c, cells[i]]));
  });
}

function texts(locale) {
  return readdirSync(path.join(landing, locale)).sort().map(name => {
    const [, head, body] = readFileSync(path.join(landing, locale, name), 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
    const field = key => head.match(new RegExp(`^${key}: (.*)$`, 'm'))?.[1];
    return { name, id: field('id'), order: field('order'), locale: field('locale'), title: field('title'), asset: field('asset'),
      claims: field('claims').slice(1, -1).split(', '), headings: (body.match(/^## /gm) ?? []).length, body };
  });
}

const ko = texts('ko');
const en = texts('en');

test('both languages carry the same texts, making the same statements', () => {
  const shape = list => list.map(({ name, id, order, asset, claims, headings }) => ({ name, id, order, asset, claims, headings }));
  assert.deepEqual(shape(ko), shape(en));
  for (const [locale, list] of [['ko', ko], ['en', en]]) {
    for (const t of list) {
      assert.equal(t.locale, locale, t.name);
      assert.equal(`${t.id}.md`, t.name);
      assert.ok(t.title && t.body.trim(), t.name);
      assert.doesNotMatch(t.body, /\{\w+\}/, `${t.name}: a placeholder was left in`);
    }
  }
});

test('every statement has one row of evidence, and every row a statement', () => {
  const rows = table('claims.tsv', ['claim', 'status', 'ref', 'context']);
  assert.deepEqual(rows.map(r => r.claim).sort(), ko.flatMap(t => t.claims).sort());
  for (const row of rows) {
    assert.ok(STATUSES.includes(row.status), row.claim);
    for (const ref of row.ref.split(' · ')) assert.ok(existsSync(path.join(root, ref)), `${row.claim}: ${ref}`);
  }
});

test('every picture exists and says what it shows in both languages', () => {
  const rows = table('assets/assets.tsv', ['id', 'file', 'alt_ko', 'alt_en', 'note']);
  for (const row of rows) {
    assert.ok(existsSync(path.join(root, row.file)), row.file);
    assert.ok(row.alt_ko && row.alt_en, row.file);
  }
  const ids = new Set(rows.map(r => r.id));
  for (const t of ko) if (t.asset) assert.ok(ids.has(t.asset), `${t.name}: ${t.asset}`);
});
