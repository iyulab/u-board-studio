// The header and the footer of the site these pages are built into, when they are part of another one. The folder named by
// `UBOARD_SITE_FRAME` holds them as pieces of HTML, one for each language: `header.ko.html`, `footer.ko.html` and, for the
// style sheets and scripts they need, `head.ko.html` — and the same with `en`. `{{alternate}}` in any of them is the
// address of the page being written in the other language.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { Locale } from './copy';

export interface Frame {
  head: string;
  header: string;
  footer: string;
}

/** The frame in `folder` for a page whose other-language address is `alternate`. A frame with no header or no footer is refused:
 *  a page built without them would go out looking whole. */
export function readFrame(folder: string, locale: Locale, alternate: string): Frame {
  const piece = (name: string, needed: boolean): string => {
    const file = path.resolve(folder, `${name}.${locale}.html`);
    if (!existsSync(file)) {
      if (needed) throw new Error(`${file} is missing — the frame of the site needs a header and a footer in each language`);
      return '';
    }
    return readFileSync(file, 'utf8').replaceAll('{{alternate}}', alternate);
  };
  return { head: piece('head', false), header: piece('header', true), footer: piece('footer', true) };
}

/** The frame this build is given, or none: the site then has its own. */
export const frameOf = (locale: Locale, alternate: string): Frame | undefined =>
  process.env.UBOARD_SITE_FRAME ? readFrame(process.env.UBOARD_SITE_FRAME, locale, alternate) : undefined;
