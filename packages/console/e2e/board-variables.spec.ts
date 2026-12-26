import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

// A list of pumps leading to a board of one pump, whose tabs choose another: the pump pressed is handed to the board
// gone to, a click there chooses another, and either is in the address — in the console and in a shared link.
test('a pressed item is carried to the board gone to, and a click there chooses another', async ({ page, browser }) => {
  const mockServer = createServer((_req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ value: [{ id: 'P1', flow: 31 }, { id: 'P2', flow: 57 }, { id: 'P3', flow: 12 }] }));
  });
  await new Promise<void>(resolve => mockServer.listen(0, resolve));
  const baseUrl = `http://127.0.0.1:${(mockServer.address() as AddressInfo).port}`;

  try {
    const signup = await page.request.post('/api/auth/signup', {
      data: { email: 'e2e-variables@test.com', password: 'p4ssword!', name: 'E2E Variables' },
    });
    expect(signup.status()).toBe(201);
    const { workspaceId } = await signup.json();
    const api = `/api/workspaces/${workspaceId}`;
    const connector = await (await page.request.post(`${api}/connectors`, { data: { name: 'Plant', baseUrl, authType: 'none' } })).json();
    const create = async (name: string, document: object): Promise<string> => {
      const { id } = await (await page.request.post(`${api}/boards`, { data: { name } })).json();
      const saved = await page.request.put(`${api}/boards/${id}`, { data: { document } });
      expect(saved.ok(), await saved.text()).toBe(true);
      return id;
    };
    const data = { pumps: { from: connector.id, path: '/pumps', list: '/value', key: 'id', fields: { flow: { label: 'Flow', unit: 'm³/h' } } } };
    const detail = await create('Pump detail', {
      variables: { pump: { options: ['P1', 'P2', 'P3'], default: 'P1' } },
      data,
      parts: {
        tab: { as: 'stat', each: 'pumps', title: 'Choose {{key}}', show: 'flow' },
        one: { as: 'stat', of: 'pumps[$pump]', title: 'Pump {{$pump}}', show: 'flow' },
      },
      layout: { kind: 'grid', items: [['tab', 4], ['one', 12]] },
      triggers: [{ on: { event: 'click', part: 'tab' }, do: [{ action: 'set-variable', variable: 'pump', value: '{{key}}' }] }],
    });
    const list = await create('Pump list', {
      data,
      parts: { pump: { as: 'stat', each: 'pumps', title: 'Open {{key}}', show: 'flow' } },
      layout: { kind: 'grid', items: [['pump', 4]] },
      triggers: [{ on: { event: 'click', part: 'pump' }, do: [{ action: 'go-to-board', board: detail, variables: { pump: '{{key}}' } }] }],
    });

    // In the console.
    await page.goto(`/boards/${list}`);
    await page.getByRole('button', { name: /Open P2/ }).click();
    await expect(page).toHaveURL(new RegExp(`/boards/${detail}\\?v\\.pump=P2$`));
    await expect(page.getByText('Pump P2', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /Choose P2/ })).toHaveAttribute('aria-pressed', 'true');
    await page.getByRole('button', { name: /Choose P3/ }).click();
    await expect(page.getByText('Pump P3', { exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\?v\.pump=P3$/);
    // The address holds the choice: opened again, the board is at it. Back leads to the list, not through the choices.
    await page.reload();
    await expect(page.getByText('Pump P3', { exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('button', { name: /Open P2/ })).toBeVisible();

    // In a shared link.
    const { token } = await (await page.request.post(`${api}/boards/${detail}/share-tokens`)).json();
    const shareContext = await browser.newContext();
    const shared = await shareContext.newPage();
    await shared.goto(`http://localhost:5176/?board=${detail}&token=${token}`);
    await expect(shared.getByText('Pump P1', { exact: true })).toBeVisible();
    await shared.getByRole('button', { name: /Choose P2/ }).click();
    await expect(shared.getByText('Pump P2', { exact: true })).toBeVisible();
    expect(new URL(shared.url()).searchParams.get('v.pump')).toBe('P2');
    await shared.reload();
    await expect(shared.getByText('Pump P2', { exact: true })).toBeVisible();
    await shareContext.close();
  } finally {
    mockServer.close();
  }
});
