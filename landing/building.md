# Building the pages

For a site that takes these pages over under a path of its own, such as `/board/`. The present site is
[`packages/site`](../packages/site) (Astro, static output).

## The pages

182 addresses, each in Korean (at the root) and in English (under `/en/`):

| Pages | Addresses | Runs the viewer | Without script |
|---|---|---|---|
| Home | 2 | One gallery board at the top, one small drawing of the three states | All text, and a thumbnail or a static drawing in their place |
| Gallery list | 2 | No — only the tag filter | Everything |
| A gallery board, 87 of them | 174 | The board | Title, summary, tags, definition, data, a thumbnail |
| Playground | 2 | Yes, with an editor of the JSON | Title and introduction |
| Build one in your browser | 2 | Yes, with the authoring view | Title and introduction |

Beside them, each board publishes `board.json` and `data.json` (174 files), which its page offers to download and the
playground loads.

## What the build takes

- Node 22.12 or later, and this repository at one commit: `npm ci`, then `npm run build --workspace=packages/site`.
  The result is `packages/site/dist`, about 25 MB. `npm ci` builds the authoring view, which the last page needs.
- The versions of the packages are those of `package-lock.json` at that commit. Do not raise them separately: the boards
  are checked against the version of the language they are locked to.
- The boards are in `packages/samples`, a workspace that is **not on npm**. Installing `@iyulab/u-board` from npm draws a
  board, but does not bring the gallery; that needs this repository.

## What the pages need from their host

Measured by opening the 91 Korean pages in Chromium under a policy that allows only the site's own files and `style` attributes
(`default-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'`), each for about two seconds and without
using it. Only the gallery's list and one board page broke no rule. The others broke these:

| Directive to widen | With | Pages that need it | Why |
|---|---|---|---|
| `img-src` | `data:` | 80 | A board's background is often a drawing written into it |
| `font-src` | `data:` | 17 | Fonts carried in the page's files |
| `style-src-elem` | `'unsafe-inline'` | 2 — `airport-departures`, `telecom-noc` — and the playground when it opens either | A `<style>` written into the page |
| `style-src-attr` | `'unsafe-inline'` | Allowed in the measurement, so not counted | The viewer places parts with `style` attributes |

Scripts stay `'self'`: no inline script and no `eval`. The policy the present site is served and tested under is wider
than this in a few places: [`packages/site/public/_headers`](../packages/site/public/_headers). Pages without a board need
none of it, so the wider policy can be given to the paths of the pages that draw one.

## Under a path of its own

The build takes the other site from its environment:

```sh
UBOARD_SITE_ORIGIN=https://example.com UBOARD_SITE_BASE=/board UBOARD_SITE_FRAME=./frame \
  npm run build --workspace=packages/site
```

| Variable | What it is | Left out |
|---|---|---|
| `UBOARD_SITE_ORIGIN` | The address of the site the pages go into: canonical addresses, link previews, the sitemap | The present site's |
| `UBOARD_SITE_BASE` | The path they go under. Every address a page writes takes it: links, thumbnails, `board.json` and `data.json`, the film, the bundled files | `/` |
| `UBOARD_SITE_FRAME` | A folder with that site's header and footer (below). A relative path is read from `packages/site` | The pages keep their own |
| `UBOARD_SITE_OUT` | The folder the build goes to | `packages/site/dist` |

The result does not have the path in it: copy what is in `dist` to `/board/` of the other site. Its `_headers`, `_redirects` and
`robots.txt` are for the root of a site and do nothing under a path; leave them out, and take over what they say.
`sitemap.xml` lists the pages with their new addresses.

The frame is pieces of HTML, for each language (`ko`, `en`):

| File | Where it goes | |
|---|---|---|
| `header.<language>.html` | First in `<body>` | Needed: the build stops without it |
| `footer.<language>.html` | Last in `<body>` | Needed |
| `head.<language>.html` | Last in `<head>`: the style sheets, scripts and icon the two need | Optional |

`{{alternate}}` in any of them becomes the address of the page being written in the other language, for a link that changes the
language. With a frame, the pages leave out their own icon, language link, copyright line and mark of the maker; the links
between the pages stay, under the header. The pages style the bare elements (`a`, `h1`, `h2`, `p`) and the classes
beginning with `site-`, `foot-` and `mark`, so a frame that relies on the browser's own look of those elements must say it.

`packages/site/e2e/under-a-path.spec.ts` builds the site this way and checks every address of every page.

## Addresses that must keep working

- Every address keeps its path: `/gallery/<id>/` becomes `<base>/gallery/<id>/`, `/en/…` its English page, and the two
  JSON files go with them.
- 30 boards taken out of the gallery already lead to the gallery's list
  ([`packages/site/public/_redirects`](../packages/site/public/_redirects)). Lead them straight to the new list rather
  than through the old one.
