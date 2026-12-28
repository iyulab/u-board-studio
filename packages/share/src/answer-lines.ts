/** What a request for many readings accepts: each reading on a line of its own as its source answers, or all at once. */
export const READINGS_ACCEPT = 'application/x-ndjson, application/json;q=0.9';

interface Slot {
  promise: Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

function slot(): Slot {
  const made = {} as Slot;
  made.promise = new Promise((resolve, reject) => Object.assign(made, { resolve, reject }));
  return made;
}

/**
 * Takes the answers of a request for `count` readings as they come, so that a slow source holds back only what reads it: one promise per
 * reading, in request order, and `head`, what the answer says beside them. A reading the answer ends without rejects.
 */
export function readingsOf<R>(sent: Promise<Response>, count: number): { head: Promise<Record<string, unknown>>; readings: Promise<R>[] } {
  const slots = Array.from({ length: count + 1 }, slot);
  const [head, ...readings] = slots;
  // Who asked for a reading hears of its failure; nobody may be listening to the others.
  for (const { promise } of slots) promise.catch(() => {});
  const take = async () => {
    const res = await sent;
    if (!res.headers.get('content-type')?.startsWith('application/x-ndjson')) {
      const { results, ...rest } = (await res.json()) as { results: R[] };
      head!.resolve(rest);
      results.forEach((result, i) => readings[i]?.resolve(result));
      return;
    }
    let first = true;
    const line = (text: string) => {
      const value = JSON.parse(text);
      if (first) head!.resolve(value);
      else readings[(value as { index: number }).index]?.resolve((value as { result: R }).result);
      first = false;
    };
    const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
    let rest = '';
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      const lines = (rest + part.value).split('\n');
      rest = lines.pop()!;
      lines.forEach(line);
    }
  };
  take().then(
    () => { for (const one of slots) one.reject(new Error('the answer ended before every reading was in it')); },
    err => { for (const one of slots) one.reject(err); }
  );
  return { head: head!.promise as Promise<Record<string, unknown>>, readings: readings.map(one => one.promise as Promise<R>) };
}
