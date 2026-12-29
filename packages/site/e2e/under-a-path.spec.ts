import { test, expect } from '@playwright/test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The site built to be part of another one: under a path of that site, between its header and its footer (e2e/frame). The build
// is made by playwright.config.ts. An address written from the root of the site it was first made for answers there too — with
// another site's page, or none — so every address of every page is looked at, not a few.
const HOST = 'http://127.0.0.1:4394';
const BASE = '/board';
const built = fileURLToPath(new URL('../dist-under-a-path', import.meta.url));

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const pages = () => files(built).filter(f => f.endsWith('.html'));

/** The addresses that belong to the frame, not to the pages. */
const FRAME = new Set(['/', '/contact/', '/host.css']);

/** Whether the build has a file for an address under the base. */
const has = (address: string): boolean => {
  const at = path.join(built, decodeURIComponent(address.slice(BASE.length).replace(/[?#].*$/, '')));
  return address.replace(/[?#].*$/, '').endsWith('/') ? existsSync(path.join(at, 'index.html')) : existsSync(at);
};

test('every address a page writes is under the path, and there is something at it', () => {
  const wrong = new Set<string>();
  let seen = 0;
  for (const file of pages()) {
    // What a page shows as text (a board's JSON) is escaped, so an attribute here is an attribute of the page.
    for (const [, address] of readFileSync(file, 'utf8').matchAll(/\s(?:href|src|poster)="(\/[^"]*)"/g)) {
      if (FRAME.has(address!)) continue;
      seen++;
      if (!address!.startsWith(`${BASE}/`) || !has(address!)) wrong.add(`${path.relative(built, file)}: ${address}`);
    }
  }
  expect([...wrong].slice(0, 20)).toEqual([]);
  expect(seen).toBeGreaterThan(1000);
});

test('the addresses given to search engines and link previews name the other site, and the path', () => {
  const wrong: string[] = [];
  for (const file of pages()) {
    const html = readFileSync(file, 'utf8');
    const given = [
      ...html.matchAll(/<link rel="(?:canonical|alternate)"[^>]*href="([^"]+)"/g),
      ...html.matchAll(/<meta property="og:(?:url|image)" content="([^"]+)"/g),
    ].map(m => m[1]!);
    if (given.length < 6) wrong.push(`${path.relative(built, file)}: ${given.length} addresses`);
    wrong.push(...given.filter(a => !a.startsWith(`https://host.example${BASE}/`)).map(a => `${path.relative(built, file)}: ${a}`));
    if (html.includes('https://board.u-platform.kr')) wrong.push(`${path.relative(built, file)}: names the site's own address`);
  }
  expect(wrong.slice(0, 20)).toEqual([]);
  const listed = [...readFileSync(path.join(built, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]!);
  expect(listed.length).toBeGreaterThan(100);
  expect(listed.filter(a => !a.startsWith(`https://host.example${BASE}/`) || !has(new URL(a).pathname))).toEqual([]);
});

test('a page is between the header and the footer it is given, which lead to it in the other language', async ({ page }) => {
  await page.goto(`${HOST}${BASE}/gallery/water-pumps/`);
  await expect(page.locator('[data-host-header]')).toHaveCount(1);
  await expect(page.locator('[data-host-footer]')).toHaveCount(1);
  await expect(page.locator('[data-host-alternate]')).toHaveAttribute('href', `${BASE}/en/gallery/water-pumps/`);
  // One banner and one footer: its own give way, and the links around these pages stay.
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.locator('uplatform-affiliation')).toHaveCount(0);
  await expect(page.locator('.site-bar nav a').first()).toHaveAttribute('href', `${BASE}/gallery/`);
  // The site's styles do not reach a class name of the frame's.
  expect(await page.locator('[data-host-footer]').evaluate(e => getComputedStyle(e).maxWidth)).toBe('none');
});

for (const [name, address] of [['the home page', '/'], ['a gallery board', '/en/gallery/water-pumps/'], ['the playground', '/playground/?board=seoul-air'], ['the try page', '/try/']] as const) {
  test(`${name} draws its board there`, async ({ page }) => {
    const missing: string[] = [];
    page.on('response', r => r.status() >= 400 && !r.url().endsWith('/host.css') && missing.push(`${r.status()} ${r.url()}`));
    await page.goto(`${HOST}${BASE}${address}`);
    await expect(page.locator('[data-node-id], [data-u-widget], u-widget').first()).toBeAttached({ timeout: 20_000 });
    await page.waitForLoadState('networkidle');
    expect(missing).toEqual([]);
  });
}
