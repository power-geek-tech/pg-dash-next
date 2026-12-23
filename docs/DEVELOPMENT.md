# Developing PG Dash (Next)

PG Dash (Next) is one custom Lovelace card, `custom:pg-dash-next`, written in plain JavaScript with no runtime dependencies and no framework.

```sh
npm test          # node --test test/*.test.js  (Node 20+, no packages to install)
npm run build     # → dist/pg-dash-next.js, the single file the Marketplace installs
```

Commit `dist/pg-dash-next.js` with the sources: the demo uses it, the Marketplace falls back to it when a release has no file attached, and CI checks that it matches.

## Layout of the code

| Folder | What's there |
|---|---|
| `src/core/` | Logic with no DOM: the house model built from Home Assistant's registries (`model.js`), display profiles (`profiles.js`), layouts (`layout.js`), alerts (`health.js`, `issues.js`), people (`people.js`), cars (`vehicles.js` decides which devices, `cars.js` reads what each reports), names, actions and the phone's navigation (`phone.js`). |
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
- **Everything is per display.** Renaming, moving and hiding are saved in the display's profile and never change Home Assistant. The one exception is *Also move it in Home Assistant* in the room picker (`_moveInHa()` in `src/index.js`): admins only, after asking.
- **Browser support is in** [Browsers and displays](BROWSERS-AND-DISPLAYS.md), with a short table in the README: Chrome and Android WebView 111, Safari and iOS 16.4. The newest features in use are `color-mix()` (Chrome 111, Safari 16.2), container units and `:has()` (Chrome 105) and the separate `translate` and `scale` properties (Chrome 104). Those minimums come from the features, not from testing on those versions, so don't describe them as tested. Check support before using anything newer, and update both if it raises a minimum. There are no fallbacks for older engines. Settings → About shows each display's browser.
- **Safety rules are tested:** an unanswering lock is never shown as locked; unlocking, opening, arming and disarming ask first unless that display switched it off (`confirmSecurity`); a tablet's own screen light and front camera are never treated as room devices; dual setpoints keep heat below cool by `setpointGap()`; a garage, gate or door never moves on a tap.

## Layouts

`src/core/layout.js` picks the layout from the card's own size: wide, compact, mini (and tiny), portrait and phone. A display's profile can override it. The phone layout's styles live in `src/ui/phone-styles.js`, every rule scoped to `.pg[data-layout=phone]`, so phone changes can't affect the tablet layouts.

The navigation can sit on any side in every layout. `.pg` has `data-dock=top|bottom|left|right`, and `data-bar` when it lies flat (top or bottom). Style the navigation by those two, not by the layout; the positions a layout wasn't drawn with are in `src/ui/nav-styles.js`. Landscape, upright and phone layouts each save their own (`dockKey` in `src/core/profiles.js`).

Settings is `src/ui/settings.js`: `SETTINGS_PAGES` lists every section with its page and the few words the overview shows. Put a new setting in the section for the feature it belongs to, or under Device if it applies to the whole display. Add it to `test/followup14.test.js`, which checks that every setting has a place.

## Adding, correcting and locking

- **Corrections live in the profile:** `placed` (entity → area, or `''` for no room), `roomSensors` (`"<area>|temperature"` → sensor) and `contactKinds` (door sensor → `outside`, `window`, `inside` or `none`). `buildModel()` takes them as options, so the model is rebuilt when one is saved (`MODEL_SETTINGS` in `src/index.js`).
- **Custom Home room** is `src/core/spaces.js`: `profile.spaces` (a list; Home uses the first), drawn as a virtual room `pg~<id>` that stays out of `m.rooms`. Look a room up with `roomOf()` wherever a space can turn up (the room card, its panel, All off).
- **Find a Device** is `src/core/finder.js`. `whereIs()` gives each entity's status and what fixes it. If PG Dash starts or stops showing a kind of entity, update it there too.
- **Units:** the model holds temperatures already converted for this display, except thermostats, which keep Home Assistant's values so commands stay exact. Draw those with `shownClimate()` (`src/core/units.js`).
- **Interface lock:** an action that changes the dashboard goes in `LOCKED_ACTS` (`src/core/lock.js`). `_act()` in `src/index.js` refuses those while locked, whatever offered them.
- **Home's Energy card** is `src/core/energy.js`. `loadRegistries()` asks `energy/get_prefs` with the registries, and `energyRates()` keeps every `stat_rate` under a grid, solar or battery source, wherever it's nested, since Home Assistant has stored them in more than one shape. `profile.energy` is `'auto'`, a sensor, or null (off; every profile saved before 2.38.0). `_syncEnergy()` in `src/index.js` loads the graph's history at most every five minutes, and only while the card is on Home.
- **Frequently Used** is `src/core/usage.js`. It counts uses from the past week of Home Assistant's history, only for what isn't on the display, and only when Find a Device is open.
- **Home's cards since 2.42.0:** `media` (this display's players, apart from the room card unless hidden; `mediaApart()` in `src/ui/home.js`), `camera` (`homeCamId()`: `profile.homeCamera` or Security's first) and `sports` (settings in their own section, Settings → Sports, since 2.45.3; `src/core/sports.js` reads TeamTracker sensors from `states` by their attributes, never anything else). `homeV` 1 hides all three once on a display saved before then (`withNewCards()` in `src/core/profiles.js`); a new display hides only the camera.
- **The Sports page** (2.48.0) is `src/ui/sports.js`: a card per TeamTracker sensor (`pageTeams()` in `src/core/sports.js`, which also reads the live extras: possession, last play, win probability, odds), in section `teams` for hiding and aliases, plus `card.sched`. A tap opens `teamSheet()` (sheet `team`), a hold `teamMenuSheet()` (sheet `team-menu`, from `_openMenu()` for section `teams`). It's in the navigation only while `allTeams(states)` finds one (`_tabs()`); `navV` 5 switches it on once.
- **Wrestling** (2.49.0) is `src/core/wrestling.js`: the Wrestling Tracker integration's sensors (github.com/power-geek-tech/ha-wrestling-events, its `docs/DATA_CONTRACT.md`, schema 1), found by `wrestling_events_schema` and `role`/`scope`, never by entity ID. Each promotion's `next_show` sensor is one "team" (`kind: 'show'`, the promotion as `team`, the show in `show`, its `upcoming_shows` list in `shows`), so `allTeams()` returns both and the Sports page, Schedule (`scheduleItems()`, a row per show), Home's card, `sportsOff`, aliases and hiding take both. An untimed show has `at` at midnight and `allDay`. Results (`result`, `video`) are read only with `spoiler_protection` false and shown only after `show-reveal`. The contract is new and still changing: check it before changing this. 3.0.0: logos come from the integration's `image.*` entities, matched by `role` (`promotion_logo`, `show_logo`), `promotion` and `show_key`, their `entity_picture` read each time (the image proxy's token changes); then `show_logo_local`, then `show_logo`, then the promotion's badge. A card for one show (`p.wrShows`, show_keys) has the id `wrestling_show.<show_key>` and `entity` (its promotion's `next_show` sensor, for *More settings*); its `shows` are that show's episodes from the promotion's list and `next_by_show`. `wrestlingMark()` gives a card's main picture and color; `wrShowArt()` says when the company badge goes beside the name. Before `show_key`, weekly shows get a key from `series`.
- **Cameras:** a tap opens `cameraSheet()` (src/ui/sheets.js); its badge is `camStatus()` from what `probeStream()` finds in Home Assistant's player (src/core/camstatus.js), never a timer. PTZ is src/core/ptz.js: UniFi Protect cameras with a `_ptz_patrol` select on their device; positions are names saved in `profile.ptzPresets` (Home Assistant can't list them), each an item in `m.ptzItems` so the standard hold menu, aliases, order and hiding apply.
- **Updates:** src/core/selfupdate.js. `updateOffer()` is the Home notice (item 41); `updateStatus()` is Settings → About's *Software update* card (`updateCard()` in src/ui/settings.js), which ignores the notice's switch and Later. *Check now* (`_checkUpdate()` in src/index.js) sends what the Marketplace's *Refresh information* does: `marketplace/repository/refresh` with PG Dash's id from `marketplace/repositories/list` (`pgDashRepo()`), then the `hacs/…` twins, then `homeassistant.update_entity`, which doesn't ask GitHub. Demo: `update=check`.
- **The PG button** (3.0.0) is `pgButton()` in src/ui/pgbutton.js, drawn in the rail and, since 3.0.6, in a phone's Home header (`.ph-pg`) in place of its screen saver button; `pgAction()` in src/core/pgbutton.js decides what a tap does.
- **Lights on** (3.0.6): Around the house's lights line opens the `lights-on` sheet (`lightsOnSheet()` in src/ui/house.js). It keeps the lights that were on when it opened (`s.ids`), so a tile turned off stays in place, dimmed. A tap only turns a light off (`lon-off`). Holding a light opens `lon-menu`, and *Exclude from Home page monitor* adds the light to `profile.lightsIgnored`. `lightsOn()` leaves those out of the count and the popup. They're listed in Settings → Rooms → Lights (`lightMonCard()`), whose picker is `target: 'lightmon'`.
- **Home Assistant cards** (3.1.0): profile `haCards` [{id, name, yaml}], the YAML as typed (src/core/hacards.js; read by src/core/yaml.js, a small reader with no dependencies). Drawn by src/ui/hacards.js into a `.ha-host` (`data-keep`), filled by `_mountHaCards()`/`_buildHaCard()` in src/index.js with `loadCardHelpers().createCardElement`, rebuilt only when its YAML changes or on `ll-rebuild`; `set hass` feeds every mounted card (`_haEls`). `_down()` ignores touches inside a host. Classic and phones draw them after the arrangement (`hacards` isn't in `HOME_DEFAULTS`, so saved layouts are untouched); Tiles' register kind is `hacard` (ids `ha~<id>`), with *New Home Assistant card* added by `withHaNew()`. The demo's `custom:demo-lights-card` (`hacard=1`) stands in for a Marketplace card. *Copy from a dashboard* (item 86): `lovelace/dashboards/list` → `haDashboards()`, `lovelace/config` → `haDashCards()` (view cards and section cards, not PG Dash itself; strategies said), the pick written by `writeYaml()` in src/core/yaml.js, which the reader reads back the same; the sheet `hacard-copy` keeps the editor in `back`. The demo answers with a *House tablet* dashboard, a YAML strategy one, and `config_not_found` for the default.
- **Family** (3.1.0) is the Tasks page renamed and grown: its page id, service, settings section and `pageLayouts` key are still `tasks`, so nothing saved changes. Logic in src/core/family.js, drawing in src/ui/family.js (`renderTasks`, `tasksBlocks`). Who added, changed or finished an item, and comments (`Name: text`), are lines in the to-do item's `description` (`readNote()`, `withMeta()`, `withComment()`), never PG Dash's own store, which belongs to one Home Assistant login. Only lists with `supported_features & 64` get names. `actorNow()` decides who's acting (`familyWho`); `undefined` opens Who's this? (`_famAs()` in src/index.js), and a pick lasts `ACTOR_MS` from the last action. Chores are one automation, `pg_dash_chores` (`choresAutomation()`), with the chores in its `variables.pg_dash` so any administrator reads them back. The chores list (`choresListId()`) is never also drawn as a list (`familyListIds()`). The demo stands in for the automation (`runChores()` in demo/mock-ha.js).
- **The Dashboard Tutorial** (`src/ui/lesson.js`) never calls Home Assistant. Its lamp and fan imitate the real tiles, so change them when a tile's gestures change.

## Themes

A display's theme is `profile.skin` (`SKINS` in `src/core/profiles.js`), set on the card as `.pg[data-skin=…]`. `flat` is the default; since 2.12 it is a repaint (`src/ui/flat-styles.js`, from the d3motion-pro design system). The shared styles on their own are `studio`, the frosted-glass look that was Flat until 2.11. `profile.theme` is the mode (auto, dark or light; Auto is by `sun.sun`, `modeNow()` in `src/core/schedule.js`) and `profile.accent` the accent of Flat and Studio (`MODE_SKINS`); `tint`, the background, is Studio's alone. Another theme never changes them, and always gets `data-theme=dark`. Because the shared styles are Studio, the card's first markup (`connectedCallback()`) already carries the display's look: `startLook(cachedProfile())` in `src/core/profiles.js` reads the profile this browser kept, with the same rules as `_render()` (a new device gets Flat in the browser's `prefers-color-scheme`), and `data-motion=still` until the first render (since 2.28.1).

The theme *showing* can differ: `profile.themeSchedule` (`src/core/schedule.js`) holds rules of a date range and a theme, top wins, and an optional `input_select` helper that names one. `_skinNow()` in `src/index.js` works it out with Home Assistant's time zone at every render (the 15-second redraw catches midnight), and everything that styles or moves by theme reads that, never `profile.skin` directly; Settings still edits `skin` as the display's own theme. Picking one while the schedule shows another saves `themeHold` `{over}` (`holdFor()`), and the pick shows (`by: 'pick'`) until the schedule's choice is no longer `over`; `_skinNow()` then clears it, so the same rule next year isn't held.

To add one: add its id to `SKINS`, its name and small drawing to `SKIN_INFO` in `src/ui/settings.js`, and a stylesheet like `src/ui/starship-styles.js` to the end of `CSS` in `src/ui/styles.js`. Give the shared variables new values first, then repaint what's left. Scope every rule to `.pg[data-skin=<id>]`, and leave sizes and layouts alone.

If something moves behind the cards, add the theme to `MOVING_SKINS` too. Motion is one switch per display, `animations` (*Appearance → Animation*, `motionState()` in src/core/motion.js); there's no per-theme or background-only setting since 2.25.0. Movement must stop for every `data-motion` except `on`, under an open panel and in Clock Mode, and the theme must look finished as a still picture. Synthwave draws on a canvas (`src/ui/synthwave-scene.js`) that requests no frames while still.

The weather skies are `src/ui/wxsky.js` (which sky, its markup and styles) and `src/ui/skyscape.js` (the painter). Clouds, fog, the moon and the sun's shafts are computed from noise once per page load, a few milliseconds at a time, and kept as small pictures; a frame slides those and draws the rain, snow or lightning over them, about 30 times a second. Each scene is a function of time alone, so any frame is a finished still. `_syncSkies()` in `src/index.js` makes and removes the painters and holds the motion rules. Look at one with `sky=<condition>` in the demo.

Keep the main file small as themes grow: a theme that's only styles, under about 10 KB gzipped, goes in the main file as above. A theme with pictures, or anything bigger, goes in its own file, loaded only when a display picks it (see `docs/THEME-FILES.md`). Theme files never carry script: motion that needs code lives in the core.

**A theme in its own file** (since 2.18, Christmas first): put `theme.css` and its pictures in `themes/<id>/`. `scripts/themes.mjs` (run by the build) inlines every `url(name.svg)` as a `data:` address and writes `dist/pg-dash-theme-<id>.json` (`{id, version, css}`); a `url()` to anything else, or `@import`, fails the build. Add the id to `SKINS` and `FILE_SKINS` (`src/core/themefile.js`), and its name and drawing to `SKIN_INFO`, so the picker needs no download. `_syncThemeFile()` in `src/index.js` loads it the first time it shows (beside the main file, then jsDelivr at `@v<version>`, then raw.githubusercontent.com at the tag), puts it in `<style id="theme-file">`, and sets `data-season=<id>` once it's ready; until then the card is plain Flat, and a failure toasts with Retry. A **seasonal** theme (`SEASON_SKINS`) is Flat underneath: the card keeps `data-skin=flat`, so add it to `MODE_SKINS` too. Draw in the layers the core supplies: in `.ambient`, behind the cards, `.th-wall` (still) and `.th-fx.th-a`, `.th-b`, `.th-c`, `.th-i` to `.th-q` (`.th-i`, `.th-j` since 2.25.2, `.th-k`, `.th-l` since 2.25.4, `.th-m` since 2.25.6, `.th-n` to `.th-q` since 2.25.15); in `.th-front`, in front of the cards and under popups, `.th-fx.th-d` to `.th-h`, for what trims the screen's edge or passes by in front (Halloween's ghosts, skeletons and bats) (Christmas's lights, Spring's branches, Fall's leaves, Halloween's pumpkins). Only the `.th-fx` layers may loop, and `.th-wall` (since 2.25.9, for a picture that pans on a phone); the core pauses and stops them by the motion rules. While a seasonal theme shows, Flat's cards and tiles are see-through (`--glass`, `--tile` in src/ui/flat-styles.js) so what falls behind them shows; popups stay solid. The birthday decorations (`#bday-root`) sit above the trim. Scope every rule to `.pg[data-season=<id>]` and name keyframes `<id>-…`; `test/release2180.test.js` checks every theme. A theme's effects are listed in `THEME_OPTS` and ride on the card as `data-t-<key>`, always at `themeFull()` (each one's first value that isn't `off`); they aren't offered in Settings since 2.25.0, and the saved `themeOpts` is kept but not read.

**Keep a theme light on the graphics chip** (since 2.25.10; PG Dash has to run on low-powered wall tablets, and a heavy theme makes them drop parts of the screen and redraw them, which looks like flicker): give every animated layer a box only as big as what it lights (crop a glow picture to its lit area and place it by percentages of the picture), never use `mix-blend-mode` or animate `filter`, and animate only `transform` and `opacity`. A `background-position` loop redraws its layer on every frame: slide a longer strip by `transform` instead. Blur a shape once inside an SVG rather than with `filter:blur()` on an element that moves.

## Device profile

Each display's profile has `os`, `deviceType` and `deviceSize` (`src/core/device.js`; the size ranges are explained in [DEVICE-SIZES.md](DEVICE-SIZES.md)). To target one combination, use `isDevice(profile, {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad-mini'})` in code or `.pg[data-os=ios][data-size=ipad-mini]` in styles (`data-device` is the type). The default spacing is `data-density` (`tight`, `standard`, `roomy`), worked out from the profile and the real screen and never saved.

## Saved profiles and updates

An update must never undo what someone set up. `test/updates.test.js` lists every profile field and checks this, so add new ones there.

- Never rename a field or change what it means without reading the old form too. `normalizeProfile()` keeps fields it doesn't know, for newer versions; list a field you stop using in `RETIRED`.
- All displays share one record in Home Assistant, and before 2.8 any version rewrote all of it with only the fields it knew. So each display also keeps its own profile under `pg-dash:own`, and `recover()` puts back what's missing.

## Synced displays

Since 2.32.0 one display can be on several devices (Setup's *Sync with another*, `store.link()`). Each browser has a random id (`pg-dash:browser`, `browserId()`); a linked one has an entry in the shared profile's `devices` with what's its own (`KIND_FIELDS` when it's another kind of device, always `OWN_FIELDS`). The card only ever sees `syncView()`, the shared profile with this browser's entry on top, and the store's `save()` and `replace()` split an edit back with `syncSplit()`. Entries merge one by one (`mergeDevices`), newest `at` wins, and a device that stopped syncing stays as `{gone: true}` so an old copy can't bring it back. Other devices' changes arrive through `frontend/subscribe_user_data` (`store.subscribe()`, `_fromElsewhere()` in `src/index.js`). A new per-device setting goes in `KIND_FIELDS` or `OWN_FIELDS`; anything else is shared. Displays live in `frontend/set_user_data`, which is per Home Assistant user, so only one user's displays can sync. Since 2.34.2 `link()` and `unlink()` read Home Assistant first and don't change the shared display's `updatedAt` (devices merge on their own), so an old copy kept on the syncing device can't win over newer settings; syncing from Settings keeps the device's own profile in `pg-dash:before-sync`, and Stop syncing brings it back. Since 2.35.1 each device notes `usedAt` (an own field) at most every 12 hours with `store.touch()`, again without dating the display (`mergeProfiles` keeps the later `usedAt`); `store.forget()` deletes another display by leaving a blank profile dated now with its devices gone, so no kept copy wins it back.

## Export files

`src/core/transfer.js` holds the format (`EXPORT_FORMAT`, `EXPORT_VERSION`) and the settings that travel (`PORTABLE`). A new profile field isn't exported until it's added there with a check for its kind of value. Raise `EXPORT_VERSION` only when an older PG Dash would misread the file; it refuses newer versions. Never export anything secret. `locked` and `learned` (the Dashboard Tutorial was done) belong to the display they're on, so they're left out on purpose.

Resets and imports both go through the store's `replace()`, which dates the new profile now and keeps its id, so merging can't bring the old one back.

## The demo and screenshots

The hosted demo is at <https://power-geek-tech.github.io/pg-dash-next/demo/>. `.github/workflows/pages.yml` publishes `demo/` and `dist/` to GitHub Pages from `main`, so it always runs the committed build. A new service call in `src/core/actions.js` needs a handler in `demo/mock-ha.js`. Use made-up names and drawings only; the page's content security policy blocks outside connections.

To run it locally, serve the repository with any static server and open `/demo/`. With no options it opens on first-run setup; any option starts from a finished display. Query options: `setup=0`, `layout=auto|wide|compact|mini|portrait|phone`, `skin=flat|studio|starship|synthwave|christmas|winter|spring|summer|fall|halloween|datarain|sakura|beach|lodge|chalet|hyperspace|command|kaiju`, `snow=1` (Christmas's snow, and Winter's Heavy snowfall), `theme=dark|light`, `accent=blue|sky|mint|iris|coral|amber`, `tint=auto|red|green|blue|purple|neutral`, `room=<area id>|none`, `view=<page>`, `tiles=large|short|photos`, `color=neutral|kind`, `space=1` (a Custom Home room named Doors; use with `room=none`), `csc=1` (four shortcuts on the Climate page), `energy=0` (no Energy card on Home), `cams=N` (N cameras, up to 16), `nav=more` (a phone's fixed bar with More), `dock=top|bottom|left|right` (a phone's bar), `sched=1` (a theme schedule: Synthwave in December, Studio to Mar 20, Starship on Thanksgiving, following the demo's House Theme helper), `bday=1` (Mia turns 8 today, with a picture; `bday=2` adds Leo, with none), `ckphoto=1` (a photo behind Clock Mode; `ckphoto=weak|medium|strong` blurred), `ckface=big|analog|character` (Clock Mode's face; `ckdial=numerals|minimal` the Analog dial; `cksec=1` adds the seconds hand), `announce=1` (a stand-in for the HA-nnounce integration: the Announcements page, its speakers by area, and sending, which plays nothing; also an Assist satellite and two phones for Alarms, whose automations are kept in the page), `saver=none|clock|fruit|broker|pixel|custom` (the screen saver; `svtone=` its colors: dawn|sea|moss|dusk for Bitten Fruit, sky|lime|coral|grape for Data Broker, snow|amber|mint|sky|rose|violet for Custom; `svface=digital|big|analog|character` with `svdial=` and `svsec=1`; `svpos=tl|tc|tr|ml|c|mr|bl|bc|br`), `tclock=digital|stacked|plain|numerals|minimal|character` (the Tiles clock tile's look, with `home=tiles`; `tcsec=1` adds seconds), `homecam=1` (a camera on Home; the demo display is set up as new, so Speakers & TVs and Sports, from three made-up TeamTracker teams, are cards of their own), `bar=0` (hides the demo's own bar).

The README stays short: what PG Dash is, installing it, and links. Details go in the guide for their subject in `docs/`, listed under *Guides* in the README.

The screenshots are taken from the demo:

```sh
PLAYWRIGHT=/path/to/playwright-core/index.mjs node scripts/screenshots.mjs [name ...]
```

It needs a Playwright Chromium (set `CHROMIUM=/path/to/chrome` if it isn't Playwright's default) and converts to WebP when ImageMagick is installed.

## Performance and long runs

A change in Home Assistant rebuilds the model, which reads every entity: on a home with about 3,700 entities that's about 74 ms on a tablet-speed CPU. `src/core/churn.js` decides how soon each change rebuilds: at most once a second for anything switched, opened or locked, and for doors, windows and motion; within 5 s for a plain `sensor.*` reading; and at the next 15-second redraw for a hidden, config or diagnostic sensor the model doesn't keep (`_shows()` in `src/index.js`). The registries reload on Home Assistant's registry events, 10 s after the last one, with a 6-hour fallback (every 30 minutes where those events can't be subscribed to). A card taken off the page stops its subscriptions (`_unwatch()`) and starts them again when it comes back (`_watch()`).

`scripts/soak.mjs` runs the demo for a long time with a busy, large home and reports rebuilds, redraws and page changes per minute, memory, open subscriptions and console messages, then removes and adds the card 50 times. Serve the repository on port 8765 first; the options are at the top of the script.

```sh
PLAYWRIGHT=/path/to/playwright-core/index.mjs MIN=30 node scripts/soak.mjs
```

The demo's `connection.liveSubscriptions()` counts open subscriptions, and `connection.fireEvent(type)` sends a registry event.

## Releasing

1. Update `version` in `package.json` and add the release to `CHANGELOG.md`.
2. `npm test && npm run build`, then commit, including `dist/pg-dash-next.js`.
3. Tag `vX.Y.Z` and publish a GitHub release with `dist/pg-dash-next.js` attached. The Home Assistant Marketplace offers it as an update; for people who added PG Dash from a link, that can take up to 48 hours.

`hacs.json` and the `hacs/action` check in CI keep their names: the Marketplace [requires that file](https://contributors.home-assistant.io/marketplace/reference/hacs-json/) and Home Assistant [documents that check](https://contributors.home-assistant.io/marketplace/reference/validation/). In the README, the parts between the `ha-marketplace:exclude` comments are left out on the Marketplace's own page.
