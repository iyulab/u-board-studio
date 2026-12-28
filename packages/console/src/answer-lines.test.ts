import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

// The console and the share viewer are two applications with no package between them that both may use; what each takes the server's
// answers with is one file kept twice (its behaviour is tested in the share viewer).
it('is the same file as the share viewer’s', () => {
  expect(readFileSync('src/answer-lines.ts', 'utf8')).toBe(readFileSync('../share/src/answer-lines.ts', 'utf8'));
});
