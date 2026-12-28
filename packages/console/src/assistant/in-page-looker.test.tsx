import { describe, expect, it } from 'vitest';
import type { Adapter, Board } from '@iyulab/u-board';
import { toViewDocument } from '@iyulab/u-board/domain';
import { InPageLooker } from './in-page-looker.js';

const BOARD: Board = {
  data: { tank: { from: 'slow', path: '/tank', fields: { level: { label: 'Level' } } } },
  parts: { level: { as: 'stat', of: 'tank', show: 'level' } },
  layout: { kind: 'grid', items: ['level'] },
};

describe('InPageLooker', () => {
  // A board may stand on the page before its values are in: a report made then would be about its empty parts.
  it('reads the board once its sources have answered', async () => {
    let answered = false;
    const slow: Adapter = {
      id: 'slow',
      async resolve() {
        await new Promise(resolve => setTimeout(resolve, 2500));
        answered = true;
        return { value: 72, quality: 'live', observedAt: Date.now() } as never;
      },
    };
    const looker = new InPageLooker(() => ({ adapters: [slow] }));
    await looker.look({ board: 'b1', width: 800, height: 600 }, toViewDocument(BOARD));
    expect(answered).toBe(true);
  }, 15_000);
});
