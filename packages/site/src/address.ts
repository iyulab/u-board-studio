// Where the site is served. It is written for the root of an address of its own; built for a path of another site
// (`UBOARD_SITE_BASE`, see astro.config.mjs), every address it writes itself goes through here.

const BASE = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** An address of the site — a page, a picture, a file — as written from its root (`/gallery/`), under the path it is served at. */
export const at = (path: string): string => `${BASE}${path}`;
