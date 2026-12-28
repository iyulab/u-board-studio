# U-Board

What the product is, for whoever writes about it. The sentences to publish are in [`ko/`](ko) and [`en/`](en), one file
per subject with the same names in both; [`claims.tsv`](claims.tsv) gives the status and the evidence of each. A
statement that is not here or in the documentation is not one to make.

| | Korean | English |
|---|---|---|
| Name | U-Board | U-Board |
| In one line | 도면 위에도 격자 위에도 놓이는, 사람과 AI가 같은 문서로 쓰는 현황판 | Status boards over a floor plan or on a grid, written by people and AI as the same document |
| For whom | 설비 · 건물 · 물류처럼 «어디»가 중요한 현황 화면을 자기 웹 앱에 넣으려는 팀 | Teams putting a status view into their own web application where the place matters — equipment, buildings, logistics |
| What it takes off their hands | 도면 위에 값을 올리는 화면을 매번 직접 코딩하고, 값이 끊기거나 늦을 때의 표시를 따로 만드는 일 | Coding a view that puts values on a drawing each time, and building how a late or missing value is shown |

## What works today

Everything in `ko/` and `en/` with the status `works` in `claims.tsv`:

- The board language, its check and the viewer — the npm package `@iyulab/u-board`
- The MCP server an AI assistant writes boards through — `@iyulab/u-board-mcp`
- The authoring view — `@iyulab/u-board-designer`
- The server, the console and the share viewer in one container image — `ghcr.io/iyulab/u-board`
- The gallery, the playground and the authoring view to try in a browser

## What is still moving

- Every package and the image are at 0.x: a minor version may change the board language or an API, and an older form of
  a board is not read. Say so where a reader would decide to depend on it.
- No feature is announced before it is built, so there is no list of planned ones. What the product will not do is in
  [`ko/limits.md`](ko/limits.md) and the library's [scope](https://github.com/iyulab/U-Board/blob/main/docs/scope.md).

## Links

| | Address |
|---|---|
| Demo instance (invited accounts) | https://board-app.u-platform.kr/ |
| Source of the library (MIT) | https://github.com/iyulab/U-Board |
| Source of the product (AGPL-3.0, commercial license available) | https://github.com/iyulab/u-board-studio |
| npm | https://www.npmjs.com/package/@iyulab/u-board |
| Contact | https://u-platform.kr/contact/ |

## Documentation and gallery: use the sources

They are not copied here. Build them, or link to them, from where they are kept.

| What | Where | Language |
|---|---|---|
| Documentation of the library | [`docs/`](https://github.com/iyulab/U-Board/tree/main/docs) of the library's repository | English |
| Documentation of the product | [`docs/`](../docs) — self-hosting, data sources, MCP | English |
| The gallery's boards: definition, recorded answers, titles, summaries and tags in both languages | [`packages/samples/`](../packages/samples) | Korean, English |
| The gallery's thumbnails | [`packages/site/public/gallery/thumbs/`](../packages/site/public/gallery/thumbs) | — |

The present site has no page of its own for the documentation; it links to the two folders. How its pages are built, and
what the ones that run the viewer need, is in [`building.md`](building.md).
