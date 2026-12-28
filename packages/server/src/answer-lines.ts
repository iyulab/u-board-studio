import type { Request, Response } from 'express';
import type { ResolvedBinding } from '@iyulab/u-board/domain';

/** The type of an answer given a line at a time (newline-delimited JSON). */
export const LINES_TYPE = 'application/x-ndjson';

/**
 * Answers a request for many readings. A client that asks for lines (`Accept: application/x-ndjson`) gets each reading as
 * its source answers — first `head`, then `{ index, result }` per reading, in the order they come — so that a slow source
 * holds back only what reads it. Any other gets them all at once, in request order: `{ results, ...head }`.
 *
 * The reads must not reject: a reading says itself what failed.
 */
export async function answerReadings(req: Request, res: Response, reads: Promise<ResolvedBinding>[], head: Record<string, unknown> = {}): Promise<void> {
  res.vary('Accept');
  if (req.accepts(['application/json', LINES_TYPE]) !== LINES_TYPE) {
    res.status(200).json({ results: await Promise.all(reads), ...head });
    return;
  }
  res.status(200).set({
    'Content-Type': LINES_TYPE,
    // A proxy that gathers an answer before it passes it on, or packs it, would undo this one.
    'Cache-Control': 'no-store, no-transform',
    'X-Accel-Buffering': 'no',
  });
  const line = (value: unknown) => { if (!res.destroyed) res.write(`${JSON.stringify(value)}\n`); };
  line(head);
  await Promise.all(reads.map(async (read, index) => line({ index, result: await read })));
  res.end();
}
