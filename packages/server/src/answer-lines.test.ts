import express from 'express';
import type { AddressInfo } from 'node:net';
import { afterEach, expect, it } from 'vitest';
import type { ResolvedBinding } from '@iyulab/u-board/domain';
import { answerReadings, LINES_TYPE } from './answer-lines.js';

let close: (() => void) | undefined;
afterEach(() => close?.());

/** An app whose first reading comes when `release` is called and whose second is there at once. */
async function serve() {
  let release!: () => void;
  const slow = new Promise<ResolvedBinding>(resolve => { release = () => resolve({ value: 'slow', quality: 'live' }); });
  const app = express().get('/', (req, res) => answerReadings(req, res, [slow, Promise.resolve({ value: 'quick', quality: 'live' })], { revision: 3 }));
  const server = app.listen(0);
  await new Promise(resolve => server.once('listening', resolve));
  close = () => server.close();
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/`, release };
}

it('gives each reading as it comes to a client that asks for lines: the quick one is there while the slow one is awaited', async () => {
  const { url, release } = await serve();
  const res = await fetch(url, { headers: { accept: `${LINES_TYPE}, application/json;q=0.9` } });
  expect(res.headers.get('content-type')).toContain(LINES_TYPE);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let text = '';
  while (!text.includes('quick')) text += (await reader.read()).value;
  expect(text).toBe('{"revision":3}\n{"index":1,"result":{"value":"quick","quality":"live"}}\n');
  release();
  expect((await reader.read()).value).toBe('{"index":0,"result":{"value":"slow","quality":"live"}}\n');
  expect((await reader.read()).done).toBe(true);
});

it.each(['*/*', 'application/json'])('gives them at once, in request order, to one that accepts %s', async accept => {
  const { url, release } = await serve();
  release();
  const res = await fetch(url, { headers: { accept } });
  expect(await res.json()).toEqual({ results: [{ value: 'slow', quality: 'live' }, { value: 'quick', quality: 'live' }], revision: 3 });
});
