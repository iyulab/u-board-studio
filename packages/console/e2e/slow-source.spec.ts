import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// A browser holds six connections to one server. A board whose source is slow to answer must not fill them: the editor
// asks for all its values in one request, and the board list opens beside it.
test('leaves a board whose data source does not answer, at once', async ({ page }) => {
  const READS = 12;
  const source = createServer(() => {}); // takes every request and never answers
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
  } finally {
    source.closeAllConnections();
    source.close();
  }
});
