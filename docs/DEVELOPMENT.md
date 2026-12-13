# Developing PG Dash (Next)

PG Dash (Next) is one custom Lovelace card, `custom:pg-dash-next`, written in plain JavaScript with no runtime dependencies and no framework.

```sh
npm test          # node --test test/*.test.js  (Node 20+, no packages to install)
npm run build     # → dist/pg-dash-next.js, the single file HACS installs
```

Commit `dist/pg-dash-next.js` with the sources: HACS serves it from the repository, and CI checks that it matches.

## Layout of the code

| Folder | What's there |
|---|---|
| `src/core/` | Logic with no DOM: the house model built from Home Assistant's registries (`model.js`), display profiles (`profiles.js`), layouts (`layout.js`), alerts (`health.js`, `issues.js`), people (`people.js`), names, actions and the phone's navigation (`phone.js`). |
| `src/ui/` | One module per page or panel, each returning HTML strings, plus the styles. |
| `src/index.js` | The card element: connects to Home Assistant, keeps state, renders and handles taps, drags and back navigation. |
| `test/` | `node --test` suites. `fixture.js` is a small fictional house. |
| `demo/` | The interactive demo: a made-up house (`house.js`), a stand-in for Home Assistant that answers the card and changes state (`mock-ha.js`), simulated cameras, and the page that runs the real card (`index.html`). |
| `scripts/` | The bundler and the screenshot script. |

## The bundler

`scripts/build.mjs` is a small zero-dependency bundler. It orders the modules by their imports, strips the import and export syntax and wraps everything in one function. Its rules for `src/`:

- named, relative imports only, and named exports only (no default exports);
- no import cycles;
- every top-level name is unique across all modules (the build checks this).

## Principles

- **Nothing household-specific in code.** Rooms, devices and names come from Home Assistant's areas, floors, and device and entity registries. Tests and the demo use fictional houses only.
- **Everything is per display.** Renaming, moving and hiding are saved in the display's profile and never change Home Assistant.
- **No minimum browser version.** Wall displays often run older, lower-powered WebViews, so prefer broadly supported JavaScript and CSS, and check support before adopting a newer feature. Settings → About shows each display's browser.
- **Safety rules are tested:** an unanswering lock is never shown as locked; unlocking, opening, arming and disarming ask first unless that display switched it off (`confirmSecurity`); a tablet's own screen light and front camera are never treated as room devices; dual setpoints keep heat below cool.

## Layouts

`src/core/layout.js` picks the layout from the card's own size: wide, compact, mini (and tiny), portrait and phone. A display's profile can override it. The phone layout's styles live in `src/ui/phone-styles.js`, every rule scoped to `.pg[data-layout=phone]`, so phone changes can't affect the tablet layouts.

Settings is `src/ui/settings.js`: `SETTINGS_PAGES` lists every section with its page and the few words the overview shows. Put a new setting in the section for the feature it belongs to, or under Device if it applies to the whole display. Add it to `test/followup14.test.js`, which checks that every setting has a place.

## Themes

A display's theme is `profile.skin` (`SKINS` in `src/core/profiles.js`), set on the card as `.pg[data-skin=…]`. `flat` is the default, and its styles are the shared ones. The older `profile.theme` is Flat's mode (auto, dark or light); it, `accent` and `tint` apply only to Flat and are never changed by another theme. Other themes always get `data-theme=dark`.

To add one: add its id to `SKINS`, its name and small drawing to `SKIN_INFO` in `src/ui/settings.js`, and a stylesheet like `src/ui/starship-styles.js` to the end of `CSS` in `src/ui/styles.js`. Give the shared variables new values first, then repaint what's left. Scope every rule to `.pg[data-skin=<id>]`, and leave sizes and layouts alone.

If something moves behind the cards, add the theme to `MOVING_SKINS` too, which shows Background motion and runs the slow-display check. Movement must stop for every `data-motion` except `on`, under an open panel and in Clock Mode, and the theme must look finished as a still picture. Steampunk does it in CSS with the wallpaper's own elements; Synthwave draws on a canvas (`src/ui/synthwave-scene.js`) that requests no frames while still.

## Device profile

Each display's profile has `os`, `deviceType` and `deviceSize` (`src/core/device.js`; the size ranges are explained in [DEVICE-SIZES.md](DEVICE-SIZES.md)). To target one combination, use `isDevice(profile, {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad-mini'})` in code or `.pg[data-os=ios][data-size=ipad-mini]` in styles (`data-device` is the type). The default spacing is `data-density` (`tight`, `standard`, `roomy`), worked out from the profile and the real screen and never saved.

## Export files

`src/core/transfer.js` holds the format (`EXPORT_FORMAT`, `EXPORT_VERSION`) and the settings that travel (`PORTABLE`). A new profile field isn't exported until it's added there with a check for its kind of value. Raise `EXPORT_VERSION` only when an older PG Dash would misread the file; it refuses newer versions. Never export anything secret: `pin` and `locked` are left out on purpose.

Resets and imports both go through the store's `replace()`, which dates the new profile now and keeps its id, so merging can't bring the old one back.

## The demo and screenshots

The hosted demo is at <https://power-geek-tech.github.io/pg-dash-next/demo/>. `.github/workflows/pages.yml` publishes `demo/` and `dist/` to GitHub Pages from `main`, so it always runs the committed build. A new service call in `src/core/actions.js` needs a handler in `demo/mock-ha.js`. Use made-up names and drawings only; the page's content security policy blocks outside connections.

To run it locally, serve the repository with any static server and open `/demo/`. With no options it opens on first-run setup; any option starts from a finished display. Query options: `setup=0`, `layout=auto|wide|compact|mini|portrait|phone`, `skin=flat|starship|synthwave|steampunk`, `theme=dark|light`, `accent=amber|coral|iris|mint|sky`, `tint=auto|red|green|blue|purple|neutral`, `room=<area id>|none`, `view=<page>`, `bar=0` (hides the demo's own bar).

The README screenshots are taken from the demo:

```sh
PLAYWRIGHT=/path/to/playwright-core/index.mjs node scripts/screenshots.mjs [name ...]
```

It needs a Playwright Chromium (set `CHROMIUM=/path/to/chrome` if it isn't Playwright's default) and converts to WebP when ImageMagick is installed.

## Releasing

1. Update `version` in `package.json` and add the release to `CHANGELOG.md`.
2. `npm test && npm run build`, then commit, including `dist/pg-dash-next.js`.
3. Tag `vX.Y.Z` and publish a GitHub release with `dist/pg-dash-next.js` attached. HACS offers it as an update.
