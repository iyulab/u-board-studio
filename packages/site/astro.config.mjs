// @ts-check
import { defineConfig } from 'astro/config';

// Built as it is, the site is one of its own. To be part of another one it is given that site's address, the path it goes
// under and, for a header and a footer that are not its own, a folder holding them (src/frame.ts):
//   UBOARD_SITE_ORIGIN=https://example.com UBOARD_SITE_BASE=/board UBOARD_SITE_FRAME=<folder> npm run build
// `UBOARD_SITE_OUT` is the folder the build goes to, `dist` when left out.
const base = process.env.UBOARD_SITE_BASE || '/';
// A shell on Windows can turn "/board" into a folder of the disk before the build sees it, and every address would carry that.
if (!/^\/[\w.~/-]*$/.test(base)) throw new Error(`UBOARD_SITE_BASE is a path such as /board, got "${base}"`);

export default defineConfig({
  site: process.env.UBOARD_SITE_ORIGIN || 'https://board.u-platform.kr',
  base,
  outDir: process.env.UBOARD_SITE_OUT || './dist',
  output: 'static',
  trailingSlash: 'always',
  // A page's own script is a file, never written into the page: the content security policy then needs no hash or
  // 'unsafe-inline' for scripts (public/_headers).
  vite: { build: { assetsInlineLimit: 0 } },
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
