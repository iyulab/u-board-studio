import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// A browser holds six connections to one server. A board whose source is slow to answer must not fill them: the editor
// asks for all its values in one request, and the board list opens beside it.
test('leaves a board whose data source does not answer, at once', async ({ page }) => {
  const READS = 12;
  // Takes every request and never answers, but for one address.
  const source = createServer((req, res) => {
    if (req.url === '/quick') res.setHeader('content-type', 'application/json').end('{"v":41.5}');
  });
  await new Promise<void>(resolve => source.listen(0, resolve));
  try {
    const signup = await page.request.post('/api/auth/signup', {
      data: { email: 'e2e-slow-source@test.com', password: 'p4ssword!', name: 'E2E Slow Source' },
    });
    const { workspaceId } = await signup.json();
    const connector = await (await page.request.post(`/api/workspaces/${workspaceId}/connectors`, {
      data: { name: 'Slow', baseUrl: `http://127.0.0.1:${(source.address() as AddressInfo).port}`, authType: 'none' },
    })).json();
    const board = await (await page.request.post(`/api/workspaces/${workspaceId}/boards`, { data: { name: 'Slow Board' } })).json();
    const ids = Array.from({ length: READS }, (_, i) => `p${i}`);
    const saved = await page.request.put(`/api/workspaces/${workspaceId}/boards/${board.id}`, {
      data: {
        document: {
          data: Object.fromEntries(ids.map(id => [id, { from: connector.id, path: `/${id}`, fields: { v: { at: '/v', label: id } } }])),
          parts: Object.fromEntries(ids.map(id => [id, { as: 'stat', of: id, show: 'v' }])),
          layout: { kind: 'canvas', size: [800, 600], place: Object.fromEntries(ids.map((id, i) => [id, [(i % 4) * 200, Math.floor(i / 4) * 200, 180, 180]])) },
        },
      },
    });
    expect(saved.ok()).toBe(true);

    const reads: string[] = [];
    page.on('request', r => { if (r.url().endsWith('/resolve')) reads.push(r.postData() ?? ''); });
    await page.goto(`/boards/${board.id}/edit`);
    await expect(page.getByRole('button', { name: '저장', exact: true })).toBeVisible();
    await expect.poll(() => reads.length).toBeGreaterThan(0);
    expect(JSON.parse(reads[0]!).refs).toHaveLength(READS);

    await page.getByRole('link', { name: '◂ 보드 목록으로' }).click();
    await expect(page.getByRole('button', { name: '새 보드' })).toBeVisible({ timeout: 5000 });

    // The same source has one answer ready: a board that reads it beside the silent one shows it, behind a share link and in the console.
    const mixed = await (await page.request.post(`/api/workspaces/${workspaceId}/boards`, { data: { name: 'Mixed Board' } })).json();
    const read = (path: string) => ({ from: connector.id, path, fields: { v: { at: '/v', label: path } } });
    expect((await page.request.put(`/api/workspaces/${workspaceId}/boards/${mixed.id}`, {
      data: {
        document: {
          data: { quick: read('/quick'), silent: read('/silent') },
          parts: { quick: { as: 'stat', of: 'quick', show: 'v' }, silent: { as: 'stat', of: 'silent', show: 'v' } },
          layout: { kind: 'grid', items: ['quick', 'silent'] },
        },
      },
    })).ok()).toBe(true);
    const { token } = await (await page.request.post(`/api/workspaces/${workspaceId}/boards/${mixed.id}/share-tokens`)).json();
    for (const address of [`http://localhost:5176/?board=${mixed.id}&token=${token}`, `/boards/${mixed.id}`]) {
      await page.goto(address);
      // The silent source is given up on after five seconds: what is seen here is seen while it is awaited.
      await expect(page.locator('[data-item-id="quick"]')).toContainText('41.5', { timeout: 4000 });
      await expect(page.locator('.ub-viewer__surface')).toHaveAttribute('aria-busy', 'true');
    }
  } finally {
    source.closeAllConnections();
    source.close();
  }
});
