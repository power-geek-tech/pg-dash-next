# Testing Settings against the approved design

Two checks hold Settings to [the design standard](../../SETTINGS-DESIGN-STANDARD.md). Run both for any change that touches Settings.

## Without a browser: `npm test`

`test/settings-design.test.js` runs with the rest of the suite and in CI. It checks that the public reference is the reviewed sanitized copy (and, when the private
original is in the checkout, that the original is unchanged and the copy differs from it only in sample words), that the shared stylesheet keeps the approved values and Flat's palette, the sidebar's three groups and their
order, that every page is drawn by the shared components (each card a group, no one-off inline styles), and that no new Settings
rules appear outside `src/ui/settings-styles.js`.

## In a browser: `npm run settings:visual`

```sh
PLAYWRIGHT=/path/to/playwright-core/index.mjs CHROMIUM=/path/to/chrome npm run settings:visual
npm run settings:visual -- --reference      # also each screen beside the public reference, at the same window size (needs `magick`)
npm run settings:visual -- --only look,device
```

`scripts/settings-visual.mjs` serves the repository, runs the real card in the demo's made-up house at a fixed moment
(`test/design/settings/screens.json`: 2026-05-12 09:41, America/New_York, en-US, 1× pixels, reduced motion) and checks:

| Gate | What it holds |
|---|---|
| metrics | the computed sizes, type and colors in `test/design/settings/metrics.json`, ±1 px, in six contexts (mouse and touch at 1280×800, 600×1024, 390×844, the Theme list) |
| palette | Flat's Settings colors, light and dark, are the demo's |
| sidebar | one continuous column: no group drawn as a box, one row lit, every row the same width and edge, the three groups in order |
| split | side by side only above a 595 px window, at 600, 610, 611, 640, 768, 800 and 1024 px wide with the dock at the bottom, left and right; the dock never covers the window, and never covers its end |
| scroll | the sidebar and the section scroll on their own; nothing spills sideways on any baseline screen |
| info | a tap on ⓘ opens its note and never flips the switch beside it; a second tap closes it |
| touch | ⓘ, switches, dropdowns, Back, row buttons, page rows, sidebar rows, the Position grid and calendar swatches answer a tap over 44 × 44 px on a touch screen |
| fallback | without the customizable select (browsers before Chrome 135) the browser's own list follows the theme's mode, and a choice still saves |
| pixels | each baseline screen (`test/design/settings/baseline/`) compared with what's drawn now |

It writes `report.md`, each screen, a picture of any difference and, with `--reference`, the side-by-sides to `tmp/settings-visual/`
(ignored by git). It exits 1 if any gate fails.

**Pixels.** On the browser the baseline was made with (`engine` in `screens.json`), any change past a rendering wobble fails. On
another browser or version, fonts and anti-aliasing differ, so the differences are listed for review instead. A difference is a
signal for a person to look at, not a number to tune.

**The baseline is a candidate until the owner approves it** (`status` in `screens.json`). `--write-baseline` writes it again; do that
only for a change the owner approved, never to make a failing check pass, and an approved baseline written again goes back to
candidate. When the owner approves, set `status` to `approved` with `approvedBy` and `approvedOn`.

**Adding to Settings.** A new page or state: add a screen to `screens.json` (and a context or metric to `metrics.json` for a new
component). Every page is listed by `SETTINGS_PAGES` and `SETTINGS_SUBS` in `src/ui/settings.js`, so `test/settings-design.test.js`
and `test/release410-settings.test.js` reach new ones without being told.

## What these don't cover

Headless Chromium with emulated sizes and simulated touch isn't a physical device. Check on real Android WebView tablets, a
converted smart display, a phone and a desktop before release, and say which were used. The browser's own file chooser and select
list can't be photographed headless: check those by hand.
