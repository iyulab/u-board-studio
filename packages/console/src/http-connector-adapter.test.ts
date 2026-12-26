import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HttpConnectorAdapter } from './http-connector-adapter.js';
import * as api from './api-client.js';

vi.mock('./api-client.js');
beforeEach(() => vi.resetAllMocks());

describe('HttpConnectorAdapter', () => {
  it('exposes the given connector id', () => {
    const adapter = new HttpConnectorAdapter('w1', 'c1');
    expect(adapter.id).toBe('c1');
  });

  const a = { path: '/pumps/a', valuePath: 'status' };
  const b = { path: '/pumps/b', valuePath: 'status' };

  it('sends the reads of one turn as one request, each answered with its own reading and a repeated one asked once', async () => {
    vi.mocked(api.resolveConnector).mockResolvedValue([{ value: 'running', quality: 'live' }, { value: 'fault', quality: 'live' }]);
    const adapter = new HttpConnectorAdapter('w1', 'c1');
    await expect(Promise.all([adapter.resolve(a), adapter.resolve(b), adapter.resolve({ ...a })])).resolves.toEqual([
      { value: 'running', quality: 'live' }, { value: 'fault', quality: 'live' }, { value: 'running', quality: 'live' },
    ]);
    expect(vi.mocked(api.resolveConnector).mock.calls).toEqual([['w1', 'c1', [a, b]]]);
  });

  it('asks again in a later turn, and rejects every read of a request that failed', async () => {
    vi.mocked(api.resolveConnector).mockResolvedValueOnce([{ value: 1, quality: 'live' }]).mockRejectedValueOnce(new Error('down'));
    const adapter = new HttpConnectorAdapter('w1', 'c1');
    await expect(adapter.resolve(a)).resolves.toEqual({ value: 1, quality: 'live' });
    const settled = await Promise.allSettled([adapter.resolve(a), adapter.resolve(b)]);
    expect(settled.map(s => s.status)).toEqual(['rejected', 'rejected']);
  });
});
