import type { Adapter, Attribution, ResolvedBinding } from '@iyulab/u-board';
import type { HttpRef } from '@iyulab/u-board/picture';
import { resolveConnector } from './api-client.js';

/** The server's cap on the reads of one request. */
const MAX_REFS = 500;

type Pending = { ref: HttpRef; settle: (result: Promise<ResolvedBinding>) => void };

/**
 * Delegates the actual HTTP call to the server's resolve proxy so a connector's credentials never reach the browser.
 *
 * The reads asked for in one turn travel as one request: drawing a board asks for all its values at once, and a browser
 * holds few connections to one server — with a request per value, a source slow to answer kept them all, and the board
 * list or a save waited behind it. One request per data source, and each value is taken as it comes, so that a slow answer
 * holds up only what reads it.
 */
export class HttpConnectorAdapter implements Adapter {
  private pending: Pending[] = [];

  constructor(private workspaceId: string, readonly id: string, readonly attribution?: Attribution, readonly sample?: boolean) {}

  resolve(ref: unknown): Promise<ResolvedBinding> {
    return new Promise(settle => {
      if (this.pending.length === 0) setTimeout(() => this.flush(), 0);
      this.pending.push({ ref: ref as HttpRef, settle });
    });
  }

  private flush() {
    // A read asked for more than once (two parts showing one value) travels once and answers every caller.
    const unique = new Map<string, Pending[]>();
    for (const entry of this.pending) {
      const key = JSON.stringify(entry.ref);
      unique.set(key, [...(unique.get(key) ?? []), entry]);
    }
    this.pending = [];
    const groups = [...unique.values()];
    for (let i = 0; i < groups.length; i += MAX_REFS) {
      const chunk = groups.slice(i, i + MAX_REFS);
      const sent = resolveConnector(this.workspaceId, this.id, chunk.map(([first]) => first!.ref));
      chunk.forEach((group, index) => {
        for (const { settle } of group) settle(sent[index]!);
      });
    }
  }
}
