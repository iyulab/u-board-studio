import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '@playwright/test';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

async function expectNoAxeViolations(page: Page, label: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const report = violations.map(v => `${v.id} (${v.impact}): ${v.help}\n  ${v.nodes.map(n => `${n.target.join(' ')} — ${n.failureSummary ?? ''}`).join('\n  ')}`);
  expect(report, `${label}: accessibility violations`).toEqual([]);
}

async function newGridBoard(page: Page, name: string): Promise<string> {
  await page.getByRole('button', { name: '새 보드' }).click();
  await page.getByLabel('보드 이름').fill(name);
  await page.getByRole('radio', { name: /^그리드/ }).check();
  await page.getByRole('button', { name: '생성' }).click();
  await expect(page.getByRole('button', { name: '저장', exact: true })).toBeVisible();
  return /\/boards\/([^/]+)\/edit/.exec(page.url())![1];
}

test('a trigger made in the editor: written once complete, run in View, and gone with its part', async ({ page }) => {
  // The first signup of this invocation: owner and a default workspace.
  await page.goto('/');
  await page.getByLabel('이메일').fill('e2e-triggers-owner@test.com');
  await page.getByLabel('비밀번호').fill('p4ssword!');
  await page.getByLabel('이름').fill('E2E Triggers Owner');
  await page.getByRole('button', { name: '가입' }).click();
  await expect(page.getByRole('heading', { name: '보드' })).toBeVisible();

  // The board a trigger will show.
  const target = await newGridBoard(page, 'Target Board');
  await page.getByRole('link', { name: '◂ 보드 목록으로' }).click();

  const source = await newGridBoard(page, 'Trigger Board');
  const editor = page.getByRole('region', { name: '편집기' });
  await page.getByRole('button', { name: '부품 추가' }).click();
  await page.getByRole('button', { name: '부품 추가' }).click();
  await editor.locator('.ub-authoring__pick').first().click();

  // A click on the first item shows the target board — nothing is written until the board's id is given.
  await page.getByRole('button', { name: '트리거 추가' }).click();
  await page.getByRole('combobox', { name: '동작 1', exact: true }).selectOption('go-to-board');
  await expect(page.getByText('칸을 모두 채우세요')).toBeVisible();
  await page.getByRole('textbox', { name: '보드 id 1' }).fill(target);
  await expect(page.getByText('칸을 모두 채우세요')).toHaveCount(0);
  await expectNoAxeViolations(page, 'property panel with states and triggers');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect(page.getByText('저장됨')).toBeVisible();

  // In View the item is a button; pressing it opens the target board.
  await page.getByRole('button', { name: '보기', exact: true }).click();
  const board = page.getByRole('region', { name: '보드 보기' });
  await board.getByRole('button').first().click();
  await expect(page).toHaveURL(new RegExp(`/boards/${target}/edit`));

  // Back on the first board, removing the item takes its trigger with it: the board still saves.
  await page.goto(`/boards/${source}/edit`);
  await page.getByRole('region', { name: '편집기' }).locator('.ub-authoring__pick').first().click();
  await page.getByRole('button', { name: '항목 삭제' }).click();
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect(page.getByText('저장됨')).toBeVisible();
});

// The address is the data's, so where a click may go is the installation's to say (`UBOARD_LINK_ORIGINS`): written in the
// editor, opened from a share link.
test('a click opens an address the data holds, at a site the installation lists and at no other', async ({ page, browser }) => {
  const records = createServer((_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify([
      { id: 'A1', state: 'https://records.example.com/a1' },
      { id: 'B2', state: 'https://elsewhere.example.net/b2' },
    ]));
  });
  await new Promise<void>(resolve => records.listen(0, resolve));
  try {
    // Signed in as the owner the test above made.
    const login = await page.request.post('/api/auth/login', { data: { email: 'e2e-triggers-owner@test.com', password: 'p4ssword!' } });
    const at = `/api/workspaces/${(await login.json()).activeWorkspaceId}`;
    const connector = await (await page.request.post(`${at}/connectors`, {
      data: { name: 'Records', baseUrl: `http://127.0.0.1:${(records.address() as AddressInfo).port}`, authType: 'none' },
    })).json();
    const board = await (await page.request.post(`${at}/boards`, { data: { name: 'Records' } })).json();
    expect((await page.request.put(`${at}/boards/${board.id}`, {
      data: {
        document: {
          // A field named like one of a link's own words stays the field.
          data: { records: { from: connector.id, path: '/records', list: '', key: 'id', fields: { id: {}, state: {} } } },
          parts: { records: { as: 'table', of: 'records', show: ['id'] } },
          layout: { kind: 'grid', items: ['records'] },
        },
      },
    })).ok()).toBe(true);

    await page.goto(`/boards/${board.id}/edit`);
    await page.getByRole('region', { name: '편집기' }).locator('.ub-authoring__pick').first().click();
    await page.getByRole('button', { name: '트리거 추가' }).click();
    await page.getByRole('combobox', { name: '동작 1', exact: true }).selectOption('open-link');
    await page.getByRole('textbox', { name: '링크 1' }).fill('{{state}}');
    await page.getByRole('button', { name: '저장', exact: true }).click();
    await expect(page.getByText('저장됨')).toBeVisible();
    const saved = (await (await page.request.get(`${at}/boards/${board.id}`)).json()).document;
    expect(saved.triggers).toEqual([{ on: { event: 'click', part: 'records' }, do: [{ action: 'open-link', url: '{{state}}' }] }]);

    const { token } = await (await page.request.post(`${at}/boards/${board.id}/share-tokens`)).json();
    const visitor = await browser.newContext();
    await visitor.route(/example\.(com|net)/, route => route.fulfill({ body: 'a record' }));
    const shared = await visitor.newPage();
    await shared.goto(`http://localhost:5176/?board=${board.id}&token=${token}`);
    await shared.getByText('B2', { exact: true }).click();
    const opened = visitor.waitForEvent('page');
    await shared.getByText('A1', { exact: true }).click();
    await expect(await opened).toHaveURL('https://records.example.com/a1');
    expect(visitor.pages()).toHaveLength(2);
    await visitor.close();
  } finally {
    records.close();
  }
});
