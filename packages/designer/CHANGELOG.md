# Changelog — @iyulab/u-board-designer

All notable changes to this package are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the package follows
[Semantic Versioning](https://semver.org/) — below 1.0, a minor release may contain breaking changes.

## [Unreleased]

### Added

- An option that is a yes/no or one of some words — a line chart's `step`, `showLabel` of a bar chart — has a control: a choice of both and the words. It was left to the JSON editor.
- What a part is while its list has no items (`empty`) has a control in its panel: drawn as it is, saying so — in the usual words or its own — or left out.
- The link field of the triggers editor takes an address the data holds, `{{field}}` alone, for a click.
- The triggers editor writes `set-variable`: a click, or a press on a region a template element marks, gives one of the board's variables a value, offered from the values it lists. In View the choice is drawn; Edit shows the board at its own values again.

### Changed

- A part left out while its list is empty (`empty: false`) stays in Edit, where it is set; View leaves it out, as a viewer sees it.
- Follows `@iyulab/u-board` `^0.63.0` and `@iyulab/u-widgets` `^0.62.0`; an app that names either itself raises it with this one, so that a page has one copy of the widgets. The labels gain `triggerSetVariable`, `triggerVariable`, `triggerVariableValue`, and `partEmpty` with `partEmptyDrawn`, `partEmptySays`, `partEmptyLeftOut`, `partEmptyWords` and `partEmptyWordsUsual`.

### Fixed

- A link is edited in the board's own words, `{{part}}` and `{{status}}`. It was shown in others, and a link that fills in a field named `state` or `node` was written back as the status or the part.
- Editing a trigger that shows another board keeps the `variables` it hands over.

## [0.3.0] - 2026-11-02

### Changed

- **Breaking: `@iyulab/u-board-designer/check` is gone.** The board check and the rulebook (`checkBoard`, `emptyBoard`, `sourceAdvice`,
  `boardRulebook`, `RULEBOOK_EXAMPLE`) moved to the library, under the MIT licence with the board language: import them from
  `@iyulab/u-board/check` — the same names, the same answers. The authoring tool itself reads the check from there.
- The authoring tool follows the library to `@canvas-kit/viewer` `^0.7.0`.

### Added

- A status widget's `face` is offered as a choice beside its other options.

## [0.2.0] - 2026-10-31

### Changed

- The rules (`boardRulebook`) say the options every `chart.*` takes once, under the kinds table, instead of on each chart's row — the
  rulebook is about 1.1k characters shorter and a model writing a board with it authors no worse (first-attempt check pass 3 of 18 either
  way, same day, same tasks).
- The rules say that in a grid layout the items of an `each` part are cells of their own — `["pumps", 2]` flows them six to a row — so a list of tiles needs no per-item layout. (Two wordier phrases in the canvas notes were shortened to stay inside the rules' length budget.)
- The rules say where a `{{field}}` is read — a title, a status card's subtitle and note — that a header's kicker and subtitle are
  fixed text and its `clock` is `true`, and that with a `list` a read's `time` is a field of each item (an item without it has no value;
  the answer's own time is `answerTime`).
- The rules (`boardRulebook`) say how to size a marker placed by its item's fields: a dot alone is `[14, 14]`, a marker that
  carries its name, status or note needs the room for the text, and it is the box, not the dot, that is centred on the point.
- The rules say that a field's `at` points into one item — with a `list`, an item of it — so a count or total beside the list is read with a
  read of its own that has no `list`.

## [0.1.0] - 2026-10-27

### Added

- The authoring tool (`BoardAuthoring`), its texts (`DesignerLabels`, `KO_DESIGNER_LABELS`) and the board check an
  author or an assistant reads (`checkBoard`, `emptyBoard`, `sourceAdvice`, `boardRulebook`, from
  `@iyulab/u-board-designer/check`), previously part of `@iyulab/u-board`.
