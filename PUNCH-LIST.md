# PG Dash (Next): punch list for 2.12 and after

Claude, this is the work plan for our next stretch on `power-geek-tech/pg-dash-next` (2.12.0 when this list started; item 1 is 2.12.1). PG Dash is a single custom Lovelace card, `custom:pg-dash-next`, written in plain JavaScript with no framework and no runtime dependencies.

**KS** always means **Kiosk Satellite**, the kiosk app many displays run PG Dash in.

**Theme names since 2.12.0:** the old Flat (frosted glass, background tints, drifting wallpaper) is now **Studio** (`studio`). **Flat** (`flat`, the default) is a new look with neutral surfaces, six accents, no tints, no wallpaper and nothing moving behind the cards. The themes that move are Studio, Synthwave and Steampunk (`MOVING_SKINS`).

This file lives in the repository root as `PUNCH-LIST.md`, and it's how you keep your place between sessions. The work will span many sessions, and I'll often `/clear` between items. At the start of every session:

1. Read this file and `docs/DEVELOPMENT.md`, plus `CLAUDE.md` if there is one.
2. Unless I name an item, find the first one in **Status** that isn't marked done.
3. Pick up there. Don't ask me where we left off.

## Status

Update this list as you go: `[~]` means in progress, `[x]` means done, with the version it shipped in. Commit it along with each item. `[-]` means dropped. An item marked **waiting** can't start yet, so skip it until I say it's ready.

**Done**

- [x] 0. Setup: point CLAUDE.md at this file (see below) (done, no release needed)
- [x] 1. Faster background animation, in every moving theme (2.12.1)
- [x] 11. Skip the tutorial (2.12.2)
- [x] 12. Climate: the Fan label beside its switch (2.12.2)
- [x] Camera live view from the press-and-hold menu (2.13.0, made outside this list; item 24 finishes it)
- [x] Camera live view as PG Dash's own popup, with a real status badge (2.43.0, made outside this list; `cameraSheet()` in src/ui/sheets.js, status from `camStatus()`/`probeStream()` in src/core/camstatus.js: frames of the player's video, or a camera_proxy_stream picture; not yet checked on a real camera)
- [x] PTZ positions and patrols in the camera's live view (2.44.0, made outside this list; UniFi Protect only: src/core/ptz.js, `profile.ptzPresets` keeps names typed on the display since HA can't list presets; items `ptz.<cam>__<key>` / `ptzp.<cam>__<key>` in sections `ptz:<cam>` / `ptzp:<cam>`. Free pan/tilt via ONVIF and other brands' PTZ buttons not done; not yet checked on the real Floater PTZ)
- [x] 10. Entity IDs in menus, popups and list rows (2.12.3 and 2.13.1)
- [x] Refresh after an update (2.46.0, made outside this list; the display that pressed Install reloads as soon as the installed version changes (`_installedHere` in `_versionCheck()`); Settings → About shows a blinking *Refresh now* (`.upd-blink`) while the running build is older than the installed one. Tried on the real phone with 2.46.1 on 2026-12-20: works)
- [x] Check for updates in Settings → About (2.45.0, made outside this list; *Software update* card: status, Check now via `homeassistant.update_entity`, Update now, Open in Home Assistant. 2.45.2: Check now sends `marketplace/repository/refresh` (the Marketplace's Refresh information, found in its panel's code); tried on the real Home Assistant 2026-12-20, 2.45.1 showed as ready 1.5 s later. `homeassistant.update_entity` alone didn't find it. Demo `update=check`)
- [x] Sports page (2.48.0, made outside this list; src/ui/sports.js: a card per TeamTracker team like Climate's thermostats, a Schedule card, `teamSheet()` on a tap, `teamMenuSheet()` on a hold (Rename, Move via Adjust layout, Home's card switch, Hide in section `teams`, settings); page menu and Adjust layout via `PAGE_BLOCKS`; navV 5 switches it on once, shown only while TeamTracker sensors exist. Checked in the demo at wide, compact, mini, portrait and phone, Flat dark and light, Steampunk and Starship; not yet on a real TeamTracker install)
- [x] Wrestling on the Sports page and Home (2.49.0, made outside this list; src/core/wrestling.js reads the user's own Wrestling Events integration (clone at ../ha-wrestling-events, build against its docs/DATA_CONTRACT.md): a card per promotion, a Schedule row per show, `showSheet()` with the match card and tap-to-reveal results, Home rows. Checked in the demo (made-up TRW) at wide and phone; real WWE/AAA sensors read on the real Home Assistant 2026-12-21 but not yet seen on a display)
- [x] Tiles, an optional Home layout (3.0.0, released 2026-12-22, made outside this list; spec in ../pg-dash-notes/3.0/SPEC.md, the release notes in ../pg-dash-notes/3.0/RELEASE-3.0.md. Left for later, as you asked: smart-plug watching by power history, a 24-hour sparkline on reading tiles, the review of the popup types SPEC §3 lists, the soak run, and the CHECKLIST.md items that need real devices)
- [-] 15. Review someone else's version of PG Dash (dropped 2026-12-18: not needed)
- [-] 16. Climate: the bottom of the thermostat cards is cut off (folded into item 4 on 2026-12-18)
- [-] 28. iOS: a Wyze camera's thumbnail doesn't show its snapshot (dropped 2026-12-18: Wyze cameras don't provide a snapshot in Home Assistant, so there's nothing for PG Dash to show)
- [x] The PG button on a phone's Home, and Around the house's Lights on popup with *Exclude from Home page monitor* (3.0.6, made outside this list; `pgButton()` in src/ui/pgbutton.js, `lightsOnSheet()` in src/ui/house.js, `profile.lightsIgnored` in Settings → Rooms → Lights; checked in the demo only)
- [x] Calendar: Day, Week and Month views (3.0.7, made outside this list, asked for on 2026-12-23; replaces item 37's *Month only*. `.seg.cal-seg` beside Today, act `cal-view` (not locked: it changes no setup), saved per display as profile `calView` ('month' default, `cleanCalView()`, exported). `_cal.at` is the day shown, `_cal.month` stays its month; `cal-month` steps by `calStep()`; `_loadMonth()` loads `calRange()`. Week and Day on tablets: `calTimeCard()` in src/ui/calendar.js, an all-day strip (3 rows, then +N more) over a timeline from `timelineHours()` (6 AM–10 PM, widened to fit any timed event), `dayBlocks()` side-by-side columns, a red now line; scrolls when hours are under 34 px. Phones and Mini: lists via `rangeDays()`. test/release307.test.js. Checked in the demo at wide, compact, portrait, phone and Mini, Flat dark and light, and Studio; not yet on a real display)

- [x] GitHub #21 and #23 (3.1.2, made outside this list, 2026-12-24): Security's camera columns at 16:9 (`camCols`, `camGrid()`); an off thermostat's setpoint; a typed name kept as written; air-quality sensors in rooms, their history and Climate; Home Assistant cards as one card in Arrange Home; Copy from a dashboard's rows no longer close their sheet. Checked the camera grid in the demo at 1674×1108 (Automatic alone: 3×3, no scrolling; 3 columns beside the lists); the rest by tests only. #22 (Norwegian) went to ROADMAP.md beside Italian.
- [x] Android system gestures opened hold menus (3.1.3, made outside this list, 2026-12-24, from a Pixel screen recording): `_holdAfter()` guards every long-press timer (touch replaced, page changed, hidden, late), and `_dropTouch()` runs on visibilitychange, pagehide, blur and popstate. Checked in the demo with a headless browser (the old code opened the menu after hide, blur and popstate; the new one doesn't); not yet on the Pixel.

**Models.** Each open item names the model to use. Open items are now in one list, easiest first (sorted 2026-12-19); the rounds below are kept only for the items already done. At the start of a session, if the session's model doesn't match the next item's, say so in one line before starting. Use the session's model in the commit's `Co-Authored-By` line.

**Round 1: Sonnet 5.5**

- [x] 17. Climate: thermostat names don't fill in on a friend's install (2.13.2, released on GitHub 2026-12-18; can't confirm the friend's exact case) · *Sonnet*
- [x] 18. Security shows only 5 cameras (2.13.3, released on GitHub 2026-12-18; cause was a hard cap of 5 in security.js. Tested 2026-12-18 on the .144 Fire tablet with real Home Assistant data: 6 of 6 available cameras show; the garage low-res channel is a deliberate duplicate, and the 3D printer camera shows only when it's available) · *Sonnet*
- [x] 19. Mini: "outside" and "inside" above the two temperatures (2.13.5, released on GitHub 2026-12-18; shows the existing *Outside* and *Inside* labels, capitalized as on every display, at 11px; `tiny` shares the rules and the strip keeps its height; phones already had the labels) · *Sonnet*
- [x] 20. Settings → Pages and Rooms: the first item becomes Devices only, at the bottom (2.13.6; the Quick Setup card moved below Pages and Rooms, its first row is *Devices · N of M on* and Adjust opens only the device groups; Preset stays in the card. Previewed on the tablet via the demo 2026-12-18; released on GitHub 2026-12-18) · *Sonnet*
- [x] 21. Clock Mode: a setting to close it with a tap anywhere (2.13.7, released on GitHub 2026-12-18; `clock.tapClose`, off by default; option B: with quick actions the first tap shows them and a tap outside the bottom row `.ck-ctl` closes; with none, one tap closes; the row never closes, gaps and grayed-out buttons included; rule is `clockTap()` in src/core/clock.js) · *Sonnet*
- [x] 22. Clock Mode: whose calendar each event is from (2.13.8, released on GitHub 2026-12-18; a dot in the calendar's color plus its short name after the title, only with more than one calendar on; under the title on phones. Reusable for item 37: `calendarMark()`, `calendarShortName()`, `severalCalendars()` in src/ui/calmark.js. Photos left out: Home Assistant doesn't link calendars to people) · *Sonnet*
- [x] 23. One clear on/off pattern for settings in press-and-hold menus (2.13.9, released on GitHub 2026-12-18; `menuSwitch()` in src/ui/html.js, a `.gn.gsw` row with `role=switch`; used for Live view, On Home's shortcuts (also in Find a Device) and Show on Home; the menu stays open; Collapse/Expand left as an action. Camera's *Live video* renamed *Watch live video*) · *Sonnet*
- [x] 24. Cameras: live or snapshot, in Settings too (2.13.10, released on GitHub 2026-12-18; `camerasCard()` in Settings → Security with a switch per shown camera; the card says *LIVE* with a red dot or *Snapshot · time*; the menu switch came in 23) · *Sonnet*
- [x] 25. Cameras: *Change device* in the press-and-hold menu (2.13.11, released on GitHub 2026-12-18; menu row *Change camera* → `cameraPickSheet()`; `cameraSwapPatch()` in src/core/arrange.js: a camera already shown swaps places, one not shown takes the spot and its live setting while the old one is hidden. Cameras appear only on Security, so "in more than one place" can't happen yet; item 32 (Mini) must keep using the same order) · *Sonnet*
- [x] 26. Light sliders in the accent color, with the bulb's real color still shown (2.13.12, released on GitHub 2026-12-18; profile `accentSliders`, off by default; `.pg[data-sliders=accent] .lt` swaps `--tglow` for the accent; the bulb color stays in `--bulb` for the icon, and the paintbrush ring keeps it. Checked Flat and Studio in dark and light, Starship, Synthwave and Steampunk) · *Sonnet*
- [x] 9. Rooms page: what each room card says (2.13.13, released on GitHub 2026-12-18; `roomLine()` in src/ui/rooms.js. Decided: open windows and garage doors show too, in red; *All off* for a room with lights, fans or switches, nothing for one without; the page subtitle and floor headings still count lights only; contacts hidden in Security don't show; at most three parts, then "+N more") · *Sonnet*
- [x] 27. Phones: the Around the house cards sometimes overlap (2.13.14; cause: `.phone-home` is a flex column whose cards had `flex-shrink:1` and `min-height:0` (Shortcuts also an inline `flex:1`), so once the column got a definite height a card shrank below its content and the next drew over it. Reproduced in the demo by giving `.phone-home` a set height; fixed with `.pg[data-layout=phone] .phone-home>*{flex:none!important}`. Checked 320x568 to 932x430, portrait and landscape, Flat, Studio and Steampunk: no overlaps. Not confirmed on a real phone which container sets the height) · *Sonnet*
- [x] 2. Move to another room, from the press-and-hold menu (2.13.15, released on GitHub 2026-12-18; menu row `place-open` for `PLACEABLE` domains reuses `pickRoomSheet()`; admins get a `place-ha` switch, then `askMoveSheet()` (Cancel / Move, or *Just this one* / *The whole device* when `moveInfo()` finds other entities that take their room from the device); `_moveInHa()` in src/index.js sends the registry update, drops the `placed` correction and reloads the registries. The only entity of a device moves its device, unless it has its own area. Demo: the Coffee Maker is on a plug device with a diagnostic power sensor) · *Sonnet*
- [x] 29. Mini: popups sized for the small screen (2.13.16, released on GitHub 2026-12-18; each sheet gets an `s-<type>` class; in src/ui/demo-styles.js, Mini sheets are `min(560px,100% - 96px)` and control panels (`.s-light`, `.s-fan`, `.s-cover`, `.s-room`, `.s-history`, lists of players and pickers) `min(720px,100% - 64px)`; tiny is `min(520px,100% - 56px)`, panels `100% - 28px`, with smaller headings and a 170px slider. Weather, browse, person and HA pages stay full-screen. Before and after screenshots at 853x533 and 640x360) · *Sonnet*
- [x] 30. Press-and-hold menus: dead space and scale, on every layout (2.13.17, released on GitHub 2026-12-18; `.s-item` sheets (the menu and its Rename step) are `min(520px,100% - 64px)` except on phones, `min(480px,…)` on Mini and `min(460px,…)` on tiny, after item 29's rules so they don't undo them; rows 6px apart with 10px 12px padding, at least 48px tall (44px on tiny). Before and after screenshots of a light, camera and room menu and Rename on wide, compact, mini, tiny, portrait and phone; pickers like *Which room?* keep item 29's sizes) · *Sonnet*
- [x] 31. Mini: room cards without the dead space (2.13.18, released on GitHub 2026-12-18; Rooms page `.rc` on Mini is a one-row grid (icon | name over the room line | temperature), 68px tall (60px on tiny) instead of 132px, columns `minmax(200px,1fr)`: three on 853 wide, two on tiny. Checked Flat, Steampunk and Starship and arrange mode. **For item 3:** this is already the short tile on Mini; item 3's photo tiles on Mini should span two of these rows) · *Sonnet*
- [x] 32. Mini: Security shows more than one camera (2.13.19, released on GitHub 2026-12-18; cause: `.pg:not([data-layout=wide]) .cam:first-child{min-height:260px}` beat the old Mini rule, so one camera filled the screen. Now Mini's `.security` is one scrolling column (rules after `.cams[data-n=many]` in src/ui/styles.js): a 6-column camera grid, first two span 3, the rest span 2, all 16:9; three cameras are three across; one alone is full width, 240px (170px tiny). Order is still `shownCameras()`, as item 25 asked. Checked 1, 2, 3 and 7 cameras on Mini and tiny. Open question: with many cameras the locks are far down; if that's a problem, cap the cameras shown on Mini or fold the rest behind *More cameras*) · *Sonnet*
- Everything from 2.13.0 to 2.13.19 was also released together as **2.14.0** (2026-12-18)
- [x] 3. Rooms page tile sizing and room photos (2.14.1, released on GitHub 2026-12-18; **Settings → Rooms → Room tiles** `roomTiles`: `large` (default, unchanged, since updates mustn't change the look), `short` (Mini's one-row tile, 60px) or `photos` (area `picture` from the registry on a large tile, the rest short); `roomTile()` in src/ui/rooms.js. Picked the dense version: rows are 60px and a photo tile spans two, order kept. Simple mixed heights left a gap under each short row; screenshots of both were taken. HA serves `/api/image/serve/…` without auth, so `hassUrl()` is enough. Demo: `tiles=` option; Garage, Front Yard and Backyard have photos. Arrange mode not screenshotted) · *Sonnet*
- [x] 33. Home: media player cards with a power button and the full player (2.14.1, released on GitHub 2026-12-18; `playerRow()` in src/ui/player.js: `.np-power` (`mpower` off) only while on, available and `MP.off` is supported; the art and `.np-info` (name and what's playing) carry `player-open`, so the transport, Browse and volume never open it. Chosen because they're the largest area with no button in it, and they name the device. `playerSheet()` in src/ui/media.js wraps Media's `bigPlayer()` in a sheet `{type: 'player', id, back}`; from a room panel it goes back to the room, and Group, Source, Sound and Volume from go back to the player. Checked wide, Mini (via a room panel) and phone (room panel); phone Home has no player rows) · *Sonnet*
- [x] 13. Security: tap a lock, door or window for its history (2.14.1, released on GitHub 2026-12-18; every Security row (`rowOpen()` in src/ui/security.js: locks, garage doors, doors and windows, and the safety list, as suggested) carries `data-act="state-history"`, so its own buttons (Lock, Unlock, Open, Close, View) still win and a tap never acts; not while arranging. Pure parts in src/core/statehistory.js (`parseStateRows`, `stateTone`, `stateSummary`, `whoDid`), the popup in src/ui/statehistory.js, `_loadStateHistory()` in src/index.js shares `_hist` and `HISTORY_RANGES`. Locks ask for attributes (`changed_by`); the logbook (`logbook/get_events`) names the person (HA user → `person` entity's `user_id`) or the automation. Demo: made-up open and close history and a logbook in demo/mock-ha.js. Checked wide, Mini and phone) · *Sonnet*
- [x] 34. Flat: more color than black and white (2.14.1, released on GitHub 2026-12-18; you let me pick: the proposal below as **Appearance → Color: Neutral / By kind**, profile `flatColor` (default `neutral`), `data-palette` on `.pg`, rules under `[data-palette=kind]` in src/ui/flat-styles.js; room icons amber. Demo: `color=kind`) · *Sonnet*
- [x] 35. Timers in PG Dash (2.14.1, released on GitHub 2026-12-18; built as proposed below. Pure parts in src/core/timers.js (`timerList()` joins `timer.*` helpers and Kiosk Satellite's `getTimers()` ({canStart, now, timers: [{id, name, remaining, duration, active, finished, endsAt (ms, null when paused or ringing), canEdit, origin}]}), `helperCalls()`, `helperStart()`); UI in src/ui/timers.js (`homeTimers()` on the hero and under the phone greeting, `clockTimers()` in `clockFace()`, `timerSheet()`); index.js: `_loadKsTimers()` plus the `kiosksatellite:timers` event, `_tickTimers()` every second updates `[data-end]` text only, `_startTimer()`, `_timerCtl()` (kiosk +1 min = `controlTimer(id, 'set', left + 60)`, since only voice timers have 'add'). Clock quick action `TIMER_ACTION` (`pg.timer`). Demo: `timer.laundry` running, `timer.kitchen` idle, timer services in mock-ha. Not checked on a real kiosk: the Kiosk Satellite path is written from its docs only. For item 36: the popup's custom length starts at `min: 10` in the `timer-open` action) · *Sonnet*
- [x] 40. First-run setup: create the dashboard and put it at the top of the sidebar (2.14.1, released on GitHub 2026-12-18; asked for and approved 2026-12-18 without a plan step. Pure parts in src/core/firstrun.js (`boardOffer`, `boardHasCard`, `boardPath`, `boardConfig`, `sidebarFirst`), the prompt in src/ui/firstrun.js (`offerBoard()` runs at module load on any dashboard: waits for `home-assistant`'s hass, admins only; skips and marks `existing` when `pg_dash_setup` user data is set, a display profile exists, the card connected on this page (`window.__pgDashCardSeen`) or any storage dashboard's config holds `custom:pg-dash`). Set up = `lovelace/dashboards/create` (`pg-dash`, or `pg-dash-2`…), `lovelace/config/save` with the README's panel view, then user data `sidebar` `{panelOrder, hiddenPanels}` (checked read-only on HA 2026.12.2) plus the old localStorage keys, then opens it. Simulated in headless Chromium with a fake hass; not yet run on a fresh real install. README's Marketplace button moved to the top) · *Opus*
- [x] 36. Settings: a default timer (2.14.2, released on GitHub 2026-12-18; **Settings → Home Page → Timer**, profile `timer`: null (Automatic, unchanged), `'kiosk'` or a `timer.*` helper; exported, and on import a missing helper goes back to Automatic. Pure `timerTarget()` in src/core/timers.js decides for the popup, `canStartTimer()` and `_startTimer()`: a chosen helper that's busy gives way to another idle helper, then the kiosk; a kiosk that can't start gives way to a helper. Row is `timerSourceRow()` in src/ui/settings.js (all helpers listed, any state). No *Off* option and no default length, as agreed in the plan. Checked in the demo at 1280x800) · *Sonnet*
- [x] 37. Calendar redesign (2.14.3, released on GitHub 2026-12-18; **the Calendar page only, not Home's Up next**: you corrected the item on 2026-12-18. Google Calendar style, approved from a mock-up: a month on wide, compact and portrait, a list by day on phone and Mini (`calListView()`). Pure parts in src/core/calmonth.js (`monthWeeks` 5 or 6 weeks, `weekSegments` lanes with bars first, `weekFit` and "+N more", `monthCap` rows per day from `layout.height`, `listDays` from today with today always shown, `eventProgress`, `shortTime`); drawing and the popups in src/ui/calendar.js (`renderCalendar`, `calDaySheet` `{type: 'cal-day', day}`, `calEventSheet` `{type: 'cal-event', key, back}`). Events now carry `description`. The page lost its arrange blocks (`calendarBlocks` removed from PAGE_BLOCKS); saved arrangements stay stored, unused. Only Month was wanted, no Week, Day or Schedule views. Checked wide, compact, portrait, Mini, tiny and phone, Flat dark and light, Studio, Steampunk, Starship and Synthwave, and both popups. Still open: calendar colors can collide, see *Found along the way*) · *Sonnet*
- [x] 38. Weather: optional *Enhanced animations* (2.14.4, released on GitHub 2026-12-18; approved 2026-12-18 from a mock-up with the three recommendations: the sky stands in for the Outside tile's icon (the popup keeps its big icon), the forecast's top gets it too, and wind speeds up clouds only for the *windy* condition. Profile `weatherFx` (off, exported); `skyKind()`, `skyNight()`, `skyScene()` and `WXSKY_CSS` in src/ui/wxsky.js, CSS only (transform and opacity keyframes, 2 to 7 elements, `will-change` so nothing repaints); cielo-weather-card (MIT, WebGL) borrowed as an idea only. Paused unless `data-motion=on`, in Clock Mode and on Home under a sheet; off and static stop it with clouds at `--x`. The slow-display check now also runs on Flat and Starship while it's on, and *Background motion* shows then. Demo: `fx=1`, `sky=<condition>`. Measured in headless Chromium with the CPU slowed 6x: Flat 60.3 fps on and off, Studio about 25 fps either way. Not yet measured on a real slow tablet) · *Sonnet*

- [x] GitHub issue #3: Security cuts off cameras past the eighth on wide (2.15.3, released on GitHub 2026-12-19; asked for directly, outside the list. Cause: wide pages are the screen's height and the camera grid had no scrolling of its own; `.pg[data-layout=wide] .security>.cams[data-n=many]` now scrolls inside its card. Demo `cams=N`. Checked 12 cameras at 1280×800, 1470×956 and 2560×1440 on wide, plus compact and portrait (already scrolled)). Issue #2 (a picture or video in Clock Mode) went on the roadmap under *Later*.

**Round 2: Opus 5.5** (hard root causes, tricky logic or big design decisions)

- [x] 14. Phones sometimes load an old version of PG Dash (top priority) (2.13.4, released on GitHub 2026-12-18, confirmed fixed: duplicate resources show in Alerts; a display older than the update entity's installed version refreshes and reloads once at a quiet moment. Cause confirmed 2026-12-18: a leftover /local/pg-dash-next-2.11.0.js resource beside the Marketplace copy, now removed.) · *Opus*
- [x] 4. Climate on phones and mini displays: More button, draggable dial, whole or half degrees (also covers item 16) (2.14.5, released on GitHub 2026-12-18; decided 2026-12-18: room readings don't follow Temperature steps. **4.1** `.ts-fold` (modes and fan) and `.ts-more` in `thermostatCard()`, folded only on Phone and Mini by CSS in src/ui/styles.js (elsewhere `display:contents`, so the old layout is unchanged); profile `climateOpen` (one per display, default closed, exported); tiny gets a 150px dial. Checked 960×480 (two whole cards, no scroll), 640×360, phone, wide, compact and portrait, with the demo's two thermostats only. **4.3** `dialFrame()`, `dialValue()` and the `.knob` hit circles (r 36 of 300, so 44px or more on the 190px Mini dial, `touch-action:none`, role slider, arrow keys go through `bump`) in src/ui/climate.js; `dragSetpoint()` in src/core/actions.js; index.js `_dialMove`/`_dialPaint` (redraws only that card's dial, pointer captured on the card), `_setpointLater()` (shared with + and −; a finger down waits with no timer), `_sendSetpoint()`, `_flushSetpoints()` (card removed, screen hidden, pagehide, Clock Mode, page change). The cue is `.tstat.wait`: dotted underline. Drag shows the new setting in the center's label (*Heat to 72°*) and the setpoint row, the big number stays the room temperature. Measured in the demo: no call while held, one `set_temperature` 902 ms after lifting. **4.4** profile `tempStep` 'auto'|'whole'|'half' (exported, in `CHOICES`), carried onto each thermostat as `pick` by the model (`displayUnits().step`); `climateGrid()`, `halfFallsBack()`, `shownClimate()` in src/core/units.js; `bumpSetpoint()` uses the grid; `stepsCard()` in src/ui/settings.js) · *Opus*
- [x] 5. Custom Home room: a canvas the user names and fills (2.15.0, released on GitHub 2026-12-18; plan approved 2026-12-18 with the three defaults: the custom card takes the room card's spot (Speakers & TVs or Around the house), scenes left out, a real room later keeps the space for when Custom comes back. `src/core/spaces.js`: profile `spaces` [{id, name, items}] (exported; Home uses the first), `homeSpace()` shows it only with no Home room and a name or a device, so old displays look the same; `spaceRoom()`/`roomOf()` make the virtual room `pg~s1`, kept out of `m.rooms`; `SECTION_ID` now allows `~` so its hiding and order are saved. `src/ui/spaces.js`: Add devices (`spaceAddSheet`, Find a Device's `findDevices()` for typed searches, `SPACE_FILTERS` kinds) and the name sheet. `lockTile()` (tap locks, unlocking via `ask-unlock`, unsure locks open history) and `openingTile()` (status only) in src/ui/home.js; garage doors use `coverTile` (panel asks). Tiles use `fullName`. Setup, Settings → This Device and Change Home room say *Custom (no single room)*; choosing it from the sheet asks for the name next. Phones: `room` added to the phone's Home cards after Around the house. Demo `space=1`. Checked wide, compact, Mini, portrait, phone, light and Steampunk, the menu, panel, Add devices and Settings) · *Opus*
- [x] 41. An update notice on the dashboard, with *Update now* (2.15.1, released on GitHub 2026-12-18; approved: non-admins see nothing, the switch starts on. Checked read-only on the real Home Assistant: `update.pg_dash_next` has `supported_features` 23 (install, specific version, progress, release notes). `updateOffer()`, `pgDashUpdate()` and `notesHtml()` (escaped Markdown: headings, bullets, bold, code, link text) in src/core/selfupdate.js; src/ui/update.js: `updateNotice()` is a chip beside the alerts chip in the hero (icon only on Mini), under the greeting on phones, opening `updateNotesSheet()` (`update/release_notes`, Later, Update now) then `updateAskSheet()`; without the install feature the button opens the entity's Home Assistant dialog. index.js `_installUpdate()` (`update.install`, toast on refusal), `_loadUpdateNotes()`. Profile `updateNotice` (default on, exported, Settings → About) and `updateLater` (this display only). Demo `update=1`; mock-ha installs with progress and answers the notes. A first try as a full row in the clock card overflowed on wide and Mini, so it's a chip. Checked wide, light, compact, Mini, tiny, portrait, phone and Steampunk, notes, confirm, installing and installed. Not yet tried against the real entity: installing there needs a newer release in the Marketplace) · *Opus*
- [x] 39. Performance, storage and logging audit (2.15.2, released on GitHub 2026-12-19; plan approved 2026-12-19 with the 5 s wait for sensor readings. Measured read-only on the real Home Assistant: 3,758 entities, 48 changes in 30 s (22 hidden or diagnostic), registries about 1 MB per read, `pg_dash_displays` 18.8 KB for 9 displays, nothing from PG Dash in its system log. Changed: `src/core/churn.js` (`changeUrgency()`: now / sensor within `SENSOR_WAIT_MS` 5 s / unlisted sensors the model doesn't keep at the 15 s redraw, `_shows()` in src/index.js), registries reload on `REGISTRY_EVENTS` 10 s after the last (6 h fallback, 30 min if they can't be subscribed to, and on the connection's `ready`), `_watch()`/`_unwatch()` on connect and disconnect, `setData()` in src/ui/html.js for the root's attributes. Left alone: the console (one version line, warnings only for actionable failures), storage size, the history cache (12 entries). `scripts/soak.mjs`, 30 min each, 3,718 entities, 92 changes a minute: rebuilds 60 → 16 a minute, DOM changes 1,005 → 87, heap levels off (5.1 MB before, 4.8 MB after), subscriptions left by a removed card 4 → 0; 250 removals add no objects (a heap snapshot diff shows only compiled code)) · *Opus*

**Open, easiest first** (sorted 2026-12-19, replacing the three rounds; an item that needs another one's work still comes after it. Items 42 to 45 came from a second punch list, *PG-Dash-new-punch-list.md*, on 2026-12-19; its items 1 to 4 are 42 to 45 here)

- [x] 43. The full player's artwork is cropped (2.15.4; cause: the popup's `.art` had no `background-size`, since `.media .art` sets `cover` only on the Media page, so the picture showed at full size, cropped. `.bigplayer .art:not(.ph){background:var(--track) center/contain no-repeat}` in src/ui/styles.js, for the popup and the Media page's large player alike. Checked with 16:9 and 2:3 test pictures and the demo's art on wide) · *Sonnet*
- [x] 42. Room popups: device tiles follow Room tiles (short) (2.15.4; `roomSheet()` sets `data-tiles` on `.room-panel` (`short` only for Short; Large and Photos get `large`, so Photos keeps full popups), rules under `.room-panel[data-tiles=short]` in src/ui/styles.js copy Home's one-row room-card tile on every layout, and players get the compact `multi` row. Checked wide, phone and Mini, Short and Large. On phones the compact row truncates a long title, as it already did with two players) · *Sonnet*
- [x] 44. Security: *Live view* from the press-and-hold menu doesn't take effect (2.15.4; the setting, saving and redraw were fine: `_mountCameraStreams()` asked for `{type: 'picture', camera_image, camera_view: 'live'}`, and HA's picture card ignores those and draws nothing, so the snapshot under it kept showing. Now `liveCameraCard()` in src/ui/security.js: `picture-entity`, `camera_view: live`, no name or state, taps off. Checked on the real Home Assistant (read-only, headless Chrome on a dashboard): the old card renders an empty shadow root; the new one plays WebRTC from the cul-de-sac camera, filling a 16:9 tile with PG Dash's `.cam-stream>*` styles. The stream needs `hass` from HA's context, so it only plays inside a dashboard, which is where PG Dash is. The demo now draws a live camera as its picture) · *Sonnet*
- [x] 45. Security: doors, windows and safety sensors in the wrong section (2.15.5; you approved the recommendation 2026-12-19: the menu row is *Move to…* with `CONTACT_SECTIONS` in src/core/finder.js, and labels `CONTACT_LABELS`/`labelKind()` in src/core/model.js, read from `lb` in `list_for_display` plus `config/label_registry/list` (names, any case; ids too). Order: this display's `contactKinds`, then the label, then the name. Checked read-only that the real Home Assistant sends `lb`) · *Sonnet*
  - **Home Assistant can't say inside or outside.** Its *Show as* (`device_class`) says door, window, garage door, opening, smoke, CO, gas or moisture, so it already decides door against window and which safety sensor, but has no inside/outside. Areas and floors place a door in a room, not on a side of the house. The only explicit place is **labels** (entity registry `labels`, which PG Dash already reads).
  - **PG Dash already has the correction workflow**, since before this list: press and hold a door → *What is it on?* → Outside door / Window / Inside door / Not part of the house (profile `contactKinds`, per display, exported, kept through reloads), and the same in *Settings → Security → Doors & windows*. Without a choice it guesses from the name (`openingKind()`, `OUTSIDE_DOOR` in src/core/model.js): garage doors and names with front, back, side, mud room, porch, patio and so on are outside; every other door is inside, so a door named after a person or room lands inside.
  - **Smoke, CO and leak sensors have no sections**: they're one Safety list, picked by `device_class`, so a wrong one is fixed in Home Assistant's *Show as*, or hidden on that display. A camera that listens for an alarm's sound (UniFi Protect's *CO alarm detected*) lands in that list.
  - **Recommendation:** keep *What is it on?* as the fix, and make it easier to find: rename the menu row to *Move to…* with the section names (*Outside doors & windows*, *Inside doors*), as the item asked. Optional: read labels named *Outside door*, *Inside door*, *Window* and *Not a door* as a household-wide answer for every display, with a display's own choice still winning. Nothing needs moving over: `contactKinds` stays as it is.
  - **Need from you:** which door was in the wrong place, the rename, and whether to read labels.
- [x] 8d. Theme naming and asset rules (approved as written 2026-12-19: the rules and names under item 8d stand for 8b, 8c and 8e; nothing to build, no release) · *Sonnet*
- [x] 6. Landscape phones (2.15.5; you said 2026-12-19 the landscape layout works but the bottom navigation is in the way, and asked for a navigation setting per orientation instead of the live session. Profile `dockPhoneWide` (null = same as `dockPhone`, so nothing changes on update; exported, in `CHOICES`); `dockOf()` and `dockPair()` in src/core/profiles.js; Settings shows both rows for the pair this display uses (Auto phones sideways get Mini, which uses `dockWide`). Checked in the demo at 844×390 and 390×844 with Phone layout. Not checked on your phone) · *Sonnet*
- [x] 7A. Theme marketplace research (decided 2026-12-19, no release: research in docs/THEME-FILES.md; the marketplace is dropped, since themes ship with the release anyway. Studio and the three themes stay built in. Revised item 7 below) · *Opus*
- [-] 7B. Theme marketplace build (dropped 2026-12-19 with the marketplace; replaced by 7C)
- [x] 46. Phones: the page buttons slide instead of More (2.15.6; asked for directly 2026-12-19, before 8a, with the changelog as the only update note. Profile `navScroll` (default **on for every display, updated ones too**: you asked to override the old bar, an exception to *updates never undo anyone's setup*; exported), switch in **Settings → This Device → Touch and lock**. index.js puts every page in `.navscroll` with `.navind` (`_navScroll()` keeps the current page in view, `_navInd()` sizes the thumb); pure `navIndicator()` in src/core/phone.js (thumb at least a sixth; `flag` start/end/both for a page out of view with a dot or alerting bell); styles in src/ui/phone-styles.js under `[data-navscroll]`: buttons `flex:0 0 20%` with scroll-snap, the 3px indicator absolute in the bar's 5px bottom padding, so the bar stays 68.8px with the setting on or off; in a side column it slides up and down with the indicator on the outer edge. Since More held Clock Mode, the phone's Home gets a moon button (only with `navScroll` on). Demo `nav=more`, `dock=`. Checked 390×844, 320×568 and 844×390, bottom, top and left, Flat dark and light, Studio, Steampunk. Not checked on a real phone) · *Opus*
- [x] Enhanced animations on by default, and the phone's All secure row (2.15.7; asked for directly 2026-12-19. `weatherFx` defaults to true; `fxV: 1` marks profiles that have had the one-time switch-on (same pattern as `navV`), so a display saved before 2.15.7 gets it on once and a later Off stands. `.ph-rows+.ph-rows` gets the 8px gap: the phone's *All secure* row group sat flush on the lights group (in the demo, not two cards overlapping). The `.gl` label is full ink over the sky. Then 2.15.8: you chose to move *All secure* into the title line: `.st-ok` chip via `foldHead()`'s new `extra` slot in src/ui/cards.js, styles in src/ui/styles.js, shield only under a 300px header (container query); shown folded too). Then 2.15.9: **Settings → Security → All secure on Home** (`allSecure` 'chip' default | 'row', exported) brings the row back as a choice; 2.15.10 moved it to **Settings → Home Page → Detailed secure status**, a switch (`secureRow()` in src/ui/settings.js, on = 'row'), shown while Around the house and Security are on). Then 2.15.11: Home Page switches for **Alarm clock** (`alarm` 'off' or back to null; the Off option left the select) and **Timer** (new profile `timersOn`, default true, exported; off empties `ctx.timers`, `canStartTimer()` false, Clock Mode's Timer action hidden), `homeSwitch()` and `.set-row.sub-row` for the options under a switch) · *Opus*
- [x] 8a. Theme scheduling (2.16.0; plan approved 2026-12-19. Per display, profile `themeSchedule` {rules: [{skin, from, to}], helper}; an end is `{m, d}` or `{m, nth, wd}` (nth 1–5 or -1 last; a missing fifth is the last). `src/core/schedule.js`: `shownSkin()` (helper naming a theme > first rule holding today > `skin`), `dateIn()` reads the date in `hass.config.time_zone`. `_skinNow()` in index.js at each render; scene, motion check and `data-skin`/`data-theme` use it, Settings still edits `skin`. Card *Theme schedule* in Appearance (`scheduleCard()`; acts `sched-add`, `sched-move` in `LOCKED_ACTS`; selects `data-sched`/`data-f`, `data-set=themeHelper`); Appearance's summary says *X today*. Exported. Demo `sched=1` and helper `input_select.house_theme`. Checked wide and phone, Flat and Synthwave, editing live. Household-wide schedule not proposed: per display matches the theme, and the helper covers a whole house) · *Opus*
- [x] 7C. Load large themes from their own file (2.18.0, released on GitHub 2026-12-19; jsDelivr serves the theme file at @v2.18.0 with CORS; built with Christmas; you said 2026-12-19 to go ahead as proposed. Loader `src/core/themefile.js` (`FILE_SKINS`, `createThemeFiles`, beside the main file then jsDelivr `@v<version>`, id/version/styles-only check), `_syncThemeFile()` in src/index.js (`<style id="theme-file">`, `data-season`, failure toast with Retry, `theme-retry` in Settings), build `scripts/themes.mjs` (inlines `url(file)` as data:, refuses anything else), core layers `.th-wall` and `.th-fx.th-a/.th-b/.th-c` in `.ambient` with the motion rules in styles.js (the item's `.fx` was already a chip-row class). The probe file and test/release2161.test.js are gone. Earlier: step 1 of 3 done: 2.16.1, released on GitHub 2026-12-19, adds `dist/pg-dash-theme-probe.json` `{probe, version}` from scripts/build.mjs, with only `pg-dash-next.js` attached to the release. **Result 2026-12-19:** installed through `update.install` (version v2.16.1) on your Home Assistant; `/hacsfiles/pg-dash-next/pg-dash-next.js` is 2.16.1 but the probe JSON is 404, so the Marketplace does not install extra files from `dist/` when the release has an attached file. jsDelivr at `@v2.16.1/dist/…` serves it (200, `access-control-allow-origin: *`). **So the loader uses jsDelivr at the release tag, and the README gets the privacy asterisk** (untested alternative: stop attaching an asset so the Marketplace copies all of `dist/`; not chosen, since it changes how every release installs). Order approved 2026-12-19: next is 8c (Birthday) as styles only, then the 7C loader built with 8b's first theme with pictures) · *Sonnet*
- [x] 8c. Birthday overlay (2.17.0, released on GitHub 2026-12-19; plan approved 2026-12-19 from a mock-up (`../pg-dash-notes/8c-birthday/`) with these answers: *5 days* is 2 either side and *the week* 3 either side (the item's "weekend" became 5 days); the banner on every page, the photo and greeting on Home only, and in Clock Mode a plain *Happy Birthday, Name* at the top center; the birthdays calendar now; two or three on one day share the greeting; per display. You asked that it not look cheap. It's drawn as real decoration: cloth pennants with hems, stitching and shading on a twine cord, foil streamers, latex balloons with highlights and curly strings, and paper confetti. `src/core/birthday.js`: profile `birthdays` {on, list: [{id, person | name, photo, m, d, year, span}], calendar} (exported), `birthdaysNow()` (HA time zone; Feb 29 is Feb 28 in other years; up to 3, the day itself first), `eventBirthday()` (all-day titles such as "Mia's birthday (2018)"), `birthdayLine()`, `newBirthday()`/`editBirthday()`. Photos are an address only: `/api/image/serve/…` from HA's image upload (`_bdayPhoto()`, `fetchWithAuth('/api/image/upload')`; a 401/403 says only an administrator can), `/local/…` or https. `src/ui/birthday.js`: `bdGarland()` (deterministic, HAPPY BIRTHDAY when it fits), `bdBalloons()`, `bdStreamers()`, `bdDecor()` per layout (`bdSizes`: compact 20px pennants, Mini and tiny no balloons, `[data-bar]` hides balloons, phone gets `bdStrip()` at the top of Home), `bdConfetti()`, `bdPhotos()`, `BDAY_CSS` (last in CSS). index.js: `#bday-root` inside `main` (z 6, pointer-events none, under sheets and toasts), `_renderBday()` (redraws on size change; confetti when Home opens or the display wakes, every 2 min at most, motion on only), `_bdayShow()` (*Show it now*, 1 min), `_loadBdayEvents()` (the chosen calendar, yesterday to tomorrow, even if it's off for Up next), `.ck-bday` in Clock Mode. Settings → Appearance → Birthdays (`birthdayCard()`); acts `bday-add`, `bday-set`, `bday-del`, `bday-photo-del` in `LOCKED_ACTS`, `bday-preview` free. Demo `bday=1`/`bday=2`; mock-ha answers the upload. Screenshot `docs/screenshots/birthday.webp`. Checked wide, compact, Mini, portrait, phone, light, Steampunk, Synthwave, Settings, Clock Mode, confetti and the upload in the demo. Not checked on a real display or against a real Home Assistant upload) · *Sonnet*
- [x] 8b. Seasonal themes (all six done: Spring, Summer, Fall and Halloween in 2.20.0, released on GitHub 2026-12-19; you said 2026-12-19 to build all the rest and push. Spring: branches as colored SVG backgrounds in the top corners (hidden on the dock's side), meadow, petals `themeOpts.spring.petals` gentle|many|off. Summer: meadow with a shade tree; light mode's sun shimmer on `.th-a` (breathing glow and a slowly turning conic ray layer), dark mode's fireflies on `.th-b`; `shimmer` and `fireflies` on|off. Fall: wooded ridges, leaf litter, three leaf colors with a sway on `.th-b`/`.th-c`; `leaves` gentle|many|off. Halloween: hills with a house (windows baked into `windows.svg` under the hills mask), bare trees and gravestones, small pumpkins (they must fit the ~20px strip under the cards on wide) with a flickering glow through their faces, fog and bats; `fog` and `bats` on|off. Art from seeded generators. Christmas done in 2.18.0 with 7C: Flat underneath (`SEASON_SKINS`: the card keeps `data-skin=flat`, the theme file is scoped to `.pg[data-season=christmas]`), keeps the display's own accent, pine/berry wallpaper with fir trees, a string of lights on every edge but the dock's, profile `themeOpts.christmas` {lights: twinkle|steady|off, snow: off|on} (`THEME_OPTS`), snow off by default. Winter done in 2.19.0: night sky with moon glow and stars (pale morning in light mode), peaks, hills with small trees, tiered pines and a drift along the bottom, the pines' tile has clear ends under a side navigation (`data-dock=right` anchors it right); snow at two depths, profile `themeOpts.winter` {snow: gentle|heavy|off}; art from a seeded generator, `themes/winter/*.svg`. Next, one per round, each a file in `themes/<id>/` like Christmas: Halloween, Fall, Spring, Summer) · *Sonnet*
- [x] Seasonal theme schedule by default (2.21.0, released on GitHub 2026-12-19; asked for directly, outside the list. `themeSchedule.on` switches rules and helper alike; `DEFAULT_THEME_RULES` in src/core/schedule.js: Winter Jan 1–Mar 19, Spring Mar 20–Jun 20, Summer Jun 21–Sep 21, Halloween Oct, Fall Sep 22–Nov 30, Christmas Dec (you didn't name December; Christmas filled it). A fresh display: the rules, off. Saved before 2.21 (no `on`): an empty schedule gets the rules, off; one with rules or a helper stays on, untouched. Settings: *Change the theme by date* switch (`sched-on`), rules only while on, *Use the seasonal rules* (`sched-defaults`) when emptied) · *Opus*
- [x] GitHub issues 4 to 8 (2.21.1, released on GitHub 2026-12-19; asked for directly, outside the list. #8 Home room card: `.roomcard>.tiles` and `.home-media` share the height and scroll (styles.js, after the Mini rule); header counts switches on, All off unchanged. #7 phone: `outerScrolled()` in src/index.js resets Home Assistant's scrolled page on `_go()`; `primaryName()` on a phone falls back to the `person` linked to `hass.user` (not checked on a real iPhone: headless has no HA header). #6 dock: `.navscroll` carries `data-section="dock"` (drops weren't saved), edge autoscroll across with snapping off while dragging, Settings/More become `.dock-done` while moving. #5 `.sched-tools.txt`. #4 `.pick.say .t small`; *browse everything* went to ROADMAP Later)
- [x] New weather skies (2.22.0, released on GitHub 2026-12-19; asked for directly 2026-12-19: the CSS shapes looked cheap. `src/ui/skyscape.js` paints each `.wxsky` on a canvas, `_syncSkies()` in src/index.js mounts them; the text over a sky is white in every theme and clouds thin behind it. Not yet measured on a real slow tablet)
- [x] 8e. Inspired themes (2.23.0, released on GitHub 2026-12-19; you asked 2026-12-19 for all eight at once instead of one per round. Ids `datarain`, `sakura`, `beach`, `lodge`, `chalet`, `hyperspace`, `command`, `kaiju` in `INSPIRED_SKINS` (src/core/themefile.js): theme files drawn over Flat like the seasonal ones (`OVER_FLAT_SKINS` = seasonal + inspired sets `data-skin=flat` and `data-season=<id>`), but each sets its own palette and accent at `.pg[data-season=<id>][data-skin][data-accent]`, so Settings hides Accent and Color for them. Sakura City and Beach House are in MODE_SKINS (light and dark), the rest always dark. All in MOVING_SKINS, each with THEME_OPTS (rain, petals, waves/gulls, mist, fire/snow, stars, lights, alert/ash). Art from seeded generators in `../pg-dash-notes/8e-themes/gen.mjs` (`node gen.mjs <repo>/themes`). Kaiju's creature is our own design (hunched, domed head, long arms, swept horns, crystal shards; no dorsal plates), its alert bar is `.th-e` along the bottom with original bilingual-looking text. Checked wide (all eight, both modes of the two), phone (Kaiju, Sakura, Command) and Settings → Appearance (Kaiju, Beach light). Not checked on a real tablet; Sakura's branch now sits behind the cards, after it covered text in front) · *Opus*
- [x] Auto mode by the sun, and a theme picked over the schedule (2.24.0 and 2.24.1, released on GitHub 2026-12-19; asked for directly. Auto is light while `sun.sun` is above the horizon (`modeNow()`, falling back to Home Assistant's dark mode); a pick while a rule or helper chooses another theme saves `themeHold` and shows until the schedule's choice changes, *Back to the schedule* (`sched-resume`) ends it)
- [x] Appearance: the themes as a list (2.24.2; asked for directly 2026-12-19. `skinPicker(ctx)` in src/ui/settings.js draws `SKIN_GROUPS` (Everyday, Seasonal, Inspired) as `.th-item` rows: a 92×48 drawing, the name with *Light & dark* or *Dark* (the end of the `SKIN_INFO` note), the rest of the note in two lines. The chosen row is `.th-item.on` and holds `skinOptions()`: Mode, Color, Accent, Background and the theme's `THEME_OPTS`, with the file's loading or Retry row; the separate theme card is gone. Below, a *General* heading (`.set-sect`) over Theme schedule, Birthdays, Lights and Motion. Checked wide, portrait, phone, light, Christmas, Beach House)
- [x] One Animation switch, folding theme groups, Preview (2.25.0; asked for directly 2026-12-19: motion is all or nothing, for the whole display. `motionState({animations, reduced})` in src/core/motion.js: on, static, or off for reduced motion; the frame check (`isSlow`, `_checkMotion`) and Background motion are gone. Switch in This Device. Theme effects always at `themeFull()` (src/core/themefile.js), no `topt` rows; `weatherFx` no longer read, the sky always drawn. Profile `motionV: 1`: saved before with `motion: 'off'` starts with Animation off. Appearance: `SKIN_GROUPS` fold (`th-group`, `ctx.thOpen`, reset when a section opens), `th-preview` → `_previewSkin()` (10 s, toast *Use it* → `_pickSkin()`), `_skinNow()` wraps `_skinShown()` with `{by: 'preview', under}`. Checked wide dark and light, preview, This Device)
- [x] Halloween visitors; Starship, Synthwave and Steampunk under Inspired (2.25.1; asked for directly 2026-12-19. Core: three more front layers `.th-f`, `.th-g`, `.th-h` in `.th-front`. themes/halloween: lightning in `.th-a` (sky flash ::before, bolt ::after) and `.th-c::after`, 97 s cycle; ghosts `.th-e` (61 s, 83 s with a loop), peeking ghost `.th-f::before` (97 s), jack-o'-lantern `.th-f::after` (73 s, wink by a two-frame sprite), skeletons `.th-g` (67 s with a hop, 89 s top hat tipping, two-frame walk), bats `.th-h` (41 s, 53 s, two-frame flap). Paths in cqw/cqh (`container-type:size` on the layers); `--hw-floor` lifts the walkers above a bottom bar; the front visitors hide under a panel and in Clock Mode; with Animation off all sit out of sight. Art from `gen.py` (kept in ../pg-dash-notes/halloween-visitors/). Checked wide dark and light, phone, by seeking the animations; not on a real tablet)
- [x] Kaiju Alert: the owner's picture as its background, with motion laid over it (2.25.2; asked for directly 2026-12-19, from ../monster.png with its own alert bar cropped off, as themes/kaiju/photo.webp. Core: two more back layers `.th-i`, `.th-j`. A stage the photo's shape covers the screen (container units on `.ambient`, anchored 62%/35%), so overlays sit at photo percentages: spines and eye/maw glow `.th-a`, smoke and fires `.th-c`, searchlights `.th-i`, fires and beacons `.th-j`, embers and ash `.th-b`, ticker `.th-e`. The drawn creature, city, grid and pylons are gone; gen.mjs makes the embers, ash and smoke. Checked wide, portrait and phone in the demo; not on a real tablet) · *Opus*
- [x] Command Center: the owner's picture as its background, with motion laid over it (2.25.3; asked for directly 2026-12-19, from ../heros.png as themes/command/photo.webp. Glow layers are cut from the picture's own lit pixels by ../pg-dash-notes/8e-themes/glow-from-photo.mjs with command-glows.json (half size, with halos): tube, rings (strong halo, glowing at 0.65 to 1), strips, two lamp-column sets, five console-button sets (each button a blob given a random set; the base picture has them dimmed so off is dark; `.th-i` steps through random subsets via `--c1`…`--c5`, so each picture is inlined once). Hero halos were tried and removed at your request: cutting the figures out of the picture wasn't clean enough. On the stage (anchored 50%/50%): tube liquid (streaks.svg, bubbles.svg from gen.mjs) and glow `.th-a`, rings and strips `.th-b`, lamps `.th-c`, consoles `.th-i`; `.ambient::after` shades behind a side navigation. Theme file 290 KB, near the test's 300 KB limit. Checked wide, portrait and phone in the demo; not on a real tablet) · *Opus*
- [x] Hyperspace: the owner's picture of a space battle, its lasers painted out and new ones fired from the guns (2.25.4; asked for directly 2026-12-19, from ~/Downloads/space.png. Scripts and steps in ../pg-dash-notes/8e-themes/hyperspace/README.md. Core: two more back layers `.th-k`, `.th-l`. Lasers: 8 bolt pseudos on `.th-i` to `.th-l` share one 19 s cycle; lasers.mjs schedules bursts from 21 guns (muzzle, direction, color, scale) into the 8 lanes and writes transform/opacity keyframes (translate in % of the bolt's own box, so it scales with the stage). Stars (two sets, dimmed in the picture) `.th-a`, engine and fire flicker `.th-b`, smoke `.th-c`. Theme file 310 KB, so the size test's limit went from 300 to 400 KB. Checked wide and phone in the demo, frame by frame; not on a real tablet) · *Opus*
- [x] Sakura City: a night-street picture in place of the cherry-blossom skyline (2.25.5; asked for directly 2026-12-19, from ~/Downloads/anime-city.png, used as is since drawing that look wasn't realistic. Steps in ../pg-dash-notes/8e-themes/sakura/README.md. Id and name kept; now always dark (out of MODE_SKINS, its light screenshot gone) and THEME_OPTS is `rain` (on, off). Neon `.th-a` (R on its own), fire and smoke `.th-b`, cigarette ember, wisp and tower beacon `.th-c`, windows `.th-i`, lamps and the dying door lamp `.th-j`, rain `.th-k` (whole screen), cloud and embers `.th-l`. The picture is very wide (2.25:1), so a tablet crops the smoker at the left and the fence at the right. Checked wide and phone in the demo; not on a real tablet) · *Opus*
- [x] Sakura City: the elevated train moves (2.25.6; asked for directly 2026-12-19. Core: one more back layer `.th-m`. Two cars cut from the picture and straightened (perspective distort) into a tiling strip, train.webp, turned back into place with perspective() and rotateY() in units of one picture pixel (`--u`, from container units), its background scrolling. Numbers and steps in ../pg-dash-notes/8e-themes/sakura/README.md. Checked in the demo frame by frame; not on a real tablet) · *Opus*
- [x] Sakura City renamed **Dead End ’77**, the train twice as fast (one tile every 3 s) (2.25.7; asked for directly 2026-12-19. Only the name changed: the id is still `sakura` (saved settings, theme file, data-season), so code and files keep that word) · *Opus*
- [x] Data Rain much faster (far 5 s, near 3 s a cycle, 12 and 20 glyphs a second; Fast 3 s and 1.8 s) with tails fading to nothing (gen.mjs: opacity 0.85·(1 − i/len)^1.5, none under 0.02); Dead End ’77 moved to the end of SKINS so it's last in Inspired; Beach House, Mountain Lodge and Ski Chalet added to EVERYDAY_SKINS (settings.js); descriptions brought up to date; the four picture themes style the navigation (.navbtn colors, the current pill, the bar's edge; Command Center a hero color per button via --hc) (2.25.8; asked for directly 2026-12-19) · *Opus*
- [x] Picture themes on phones: a best spot and a slow pan (2.25.9; asked for directly 2026-12-19, chosen over a still best spot, the whole picture letterboxed, or new portrait pictures. In each theme, `@container (max-aspect-ratio:11/10)` on `.ambient`: the stage layers sit at left 0 and translate by (100cqw − stage width) × p, p resting at the best spot (Kaiju .65, Command .5, Hyperspace .35, Dead End .4) and going to 1, to 0 and back over 80 s. Core: `.th-wall` now follows the motion rules too, so the picture stops with the layers over it. Checked on a phone-sized demo over time; not on a real phone) · *Opus*
- [x] Dead End ’77 flicker on the user's tablet (2.25.10; reported 2026-12-19): glow WebPs cropped to their lit box and placed by %, mix-blend-mode:screen dropped, the cigarette and beacon in small boxes (beacon on .th-m::after), the train a strip one tile longer slid by an animated transform (no background-position repaint) with its far end faded by a mask on .th-m. Looks the same in the demo; not yet confirmed on the tablet. Kaiju, Command and Hyperspace still use full-size screen-blended glows · *Opus*
- [x] Dead End ’77 train ghosting from 2.25.10's mask (the photo's own train showed through): a hard clip-path at 58.98% and the old dark gradient back as a still 3D shade on .th-m::after; the tower beacon moved onto .th-wall, unanimated. Theme picker's Dark / Light & dark tag removed (2.25.11; asked for directly 2026-12-19) · *Opus*
- [x] The same GPU diet for Kaiju, Command and Hyperspace (2.25.12; asked for directly 2026-12-19: "it should be able to run on lower powered devices. thats kind of the whole point"). Command: glow WebPs cropped (cols and cons to shared boxes), no blend, rings' brightness filter dropped, the tube's liquid moved to .th-j as two strips slid by transform under a stage-coordinate mask. Hyperspace: thrust and fire cropped, the smoke SVGs' viewBox trimmed, no blend. Kaiju: each gradient glow in its own box (fires and beacons split over the new .th-k/.th-l), no blend, searchlights drawn once in beam.svg instead of blur + clip-path, the alert label pulses by opacity. DEVELOPMENT.md has the rules. Compared with the old version in the demo; not yet on the tablet · *Opus*
- [x] GPU audit of the other themes (2.25.13; asked for directly 2026-12-19). File themes all sit on Flat, which turns every backdrop-filter off; the canvases (Synthwave grid, skyscape) already cap at ~30 fps and DPR 2 and stop when unseen. Fixed: Data Rain's background-position loops became transform strips (same steps); Studio's blobs are radial gradients sized +360px (no blur(90px), no screen blend) and .card/.rc/.logo/.rail lose backdrop-filter in Studio (sheets, scrim and toasts keep it); the .eq bars scale instead of animating height. Left as they are: Halloween's sprite steps and Ski Chalet's flame swaps (small boxes, a repaint only per step) · *Opus*
- [x] Hyperspace: ~1,400 generated stars (seeded; only where the photo is dark within 6 px and above the planet's limb) added into stars1/2, twinkle deeper and quicker (2.9 s and 3.7 s). Command Center: hand-drawn outlines of the six heroes (dilated 8 px) cleared out of cons1–5 and cols1/2, and the heroes in photo.webp restored from the original picture (2.25.14; asked for directly 2026-12-19). Note: ImageMagick's -compose multiply of two gray PNGs silently did nothing here; -fx 'u*v' worked · *Opus*
- [x] Hyperspace stars at random (2.25.15; asked for directly 2026-12-19; the user's "blinking" note meant only the stars, so a start on Command Center's lights was reverted): 1,500 seeded stars, 60% steady baked into photo.webp (with the photo's own stars put back), 40% in twelve groups, a 3×2 grid of the sky × two at random, each a box of its sixth on .th-a and the new core layers .th-n to .th-q (with .th-m), each on a generated keyframe cycle of 6–15 s (random rests, flares, peaks, holds, second flickers) and a random delay; Fast halves them through --tw. Total layer area as before. Generator: notes 8e-themes/hyperspace/sky.mjs · *Opus*

- [x] Vehicles page (2.26.0, released on GitHub 2026-12-19; you approved it from the preview). 2.26.1: smaller cards that scroll, photo upload (household `carPhotos`, via /api/image/upload), and fixes from the real Ford and Kia (12 V battery, heaters, hazard lights, fuel low, tire status). A card per car like Climate's thermostat card: photo (an `image` entity or the tracker's picture, else a drawn car), fuel and/or battery with range, odometer, locks and open doors, climate, tires, where it is, Lock/Unlock (asks first), Start (asks first), Climate and Details (everything else it reports). Logic in src/core/cars.js on top of vehicles.js; page in src/ui/vehicles.js; on once for displays with Security (navV 3); in the navigation only while there's a car. Demo has two made-up cars. · *Opus* 2.26.2: the dock scrolls on tablets when the pages don't fit (nav-styles.js, released 2026-12-19).
- [x] Studio flash on load (2.28.1; asked for directly 2026-12-20). The first markup in `connectedCallback()` carries `startLook(cachedProfile())` (src/core/profiles.js: skin, mode, accent, tint, palette, phase from the kept profile; Flat and the browser's mode on a new device) and `data-motion=still` until `_render()`. Checked first paint in headless Chromium, dark, light and new device; not on a real display · *Opus*
- [x] Vehicles cleanup (2.28.0; asked for directly 2026-12-19: "clean, sexy, professional and luxury looking"). Every part of a card taps to something (`car-hist`, `car-map`, `car-climate`, `car-tires`, photo → Details), holding a card opens `carMenuSheet` (section `cars`, items `car.<device>` since stored sections need `domain.id`). Details sorted by `carDetailLists()` in src/core/cars.js: key readings (KEY_READINGS order) first, six shown, the rest and MINOR_WORDS/diagnostic under Show more; everyday controls in place, refresh/update/select/number under More controls. Car history is `_loadCarHistory()` (graph for numbers, changes otherwise); the map reuses `_mountMap` via `_mapOpen()`. Settings → Vehicles: show per car, Arrange, `carHide` tiles, `carLow`. Also fixed `_tickTimers` blanking history graphs (`[data-end]` matched `.hchart`). Checked in the demo, wide, light and phone; not on the real Ford or Kia · *Opus*
- [x] Shades page, swipe direction, shades on Home, hideable media box (2.27.0, released on GitHub 2026-12-19; asked for directly. `covers` in SERVICES (navV 4 switches it on once; only in the navigation while `m.shades`); `pageEntry(k, p)` and `COVER_NAMES` in src/core/profiles.js give its name and icon from profile `coversName` (shades, blinds, covers, drapes; `pageName(k, p)` now takes the profile). Page in src/ui/covers.js (`renderCovers`, `shadeRooms`, `shades-room` action). `coverSwipe` 'across' or 'updown' sets `data-swipe` on `.pg`; the tile drag in `_move()` follows it, and an onoff shade takes a swipe (`g.flick`). `roomDeviceIds()` now lists non-access covers by themselves. `mediaAdd` (Settings → Home Page) hides the box; its hold is `addbox.media` → `addBoxSheet()`; `.roomcard.no-media` lifts the tiles' max height) · *Opus*
- [x] Vehicles Details on phones (2.29.0; asked for directly 2026-12-20). Cause of the side-scrolling: `.car-details` is a grid whose track grew to the rows' min-content (nowrap names plus the entity id); now `minmax(0,1fr)`, names wrap, the value keeps max 50%. Entity ids left the rows (still in the history popup and the menu). Rows don't move: `.car-row:active` scale gone and `_sink` skips `.car-row`. Each row holds for `carRowMenuSheet` (type `car-row`): open, Rename (`aliases`), `car-fold` switch (profile `carFold` {entity: 'more'|'main'}, `cleanCarFold`), Move and Hide in sections `car-read:<device>`/`car-ctl:<device>` (`carSections`, `carDetailRows` in src/core/cars.js; `_dropItem` keeps the other half's order). Tire pressure holds as its first tire, without Rename. Checked in the demo on a 375×740 phone: no side-scroll, wrap, menu, switch, hide and drag · *Opus*
- [x] Vehicles cards: the original look, and choose what each card shows (2.30.0; asked for directly 2026-12-20). Card CSS and labels back to 2.26.1's (title over value, a line under fuel, no boxes); parts are still buttons (`.car :where(button:not(.chip))` resets them) and don't sink. Each part holds as `data-hold="<part or entity>" data-sec="car-card:<device>"` → `carPartMenuSheet` (open, Move to Details, the car's menu); Details rows' menu has an *On the car’s card* switch (`car-card` act). Profile `carCard` {<device>: {off: [part], on: [part or entity]}} (`CAR_PARTS`, `carPartShown`, `carCardAdded`, `carPartOf`, `carCardPatch`, `cleanCarCard` in src/core/cars.js); `on` with a part overrides the global `carHide` for that car. Checked in the demo, wide and phone · *Opus*
- [x] GitHub issue 11: a phone user's list (2.31.0; asked for directly 2026-12-20). Clock Mode icon `clockmode` and `clock.tapClose` null = automatic, on for the phone layout (`tapCloses`). Setup on another address: `profile.seen` = `deviceMark()` (UA without versions + screen), `twinsOf()` offers matching displays; `_useTwin()` binds this browser to one and removes the fresh profile. Security lists fold (`profile.secFold`). Phone shortcut `.cbtn` inline. Room readings: `climateClass()` takes a unit when there's no device class; outdoor words don't exclude a device-less sensor with its own area. Not yet answered on the issue. · *Opus*
- [x] 51. Sync with another: syncing reset both displays to an older layout (2.34.2; you asked 2026-12-20 to work through 51 to 54 in one go. Cause found in the code: `store.link()` took this browser's kept copy of the chosen display and dated it now, so an old copy (e.g. one kept before a cache clear) beat the newer settings everywhere. Now `link()`/`unlink()` merge Home Assistant's copy first and leave `updatedAt` alone (devices merge by `mergeDevices`); `load()` also keeps devices that synced since this browser's own copy. Syncing from Settings keeps the device's profile in `pg-dash:before-sync` and Stop syncing restores it. Test test/item51.test.js. Not reproduced with the user's real data) · *Opus*
- [x] 52. Sync with another: the list of displays is wrong on each side (2.34.2, with 51. Likely cause: `frontend/user_data` is per Home Assistant user, so devices signed in as different users can't see each other's displays; the Mac's *MacOS* and the tablet's *Living room display* look like older copies of each device (the second is the pre-2.34 *<room> display* name). `syncChoices()` now gives `room` and `at`, the list shows *Last changed …* and the room, leaves out displays this browser already syncs with, re-reads Home Assistant first, and the step says which user's displays it lists. README notes the same-user rule. Asked the user which HA users the two devices use. **2.35.1**, asked for directly 2026-12-20: *Last used …* per display (`usedAt` in OWN_FIELDS, `store.touch()` every 12 h from the 5 s idle check, `used` from `syncChoices()`, falling back to *Last changed*), and **Delete** under each display in the list (`sync-del`, two taps, `store.forget()` leaves a blank profile dated now with its devices gone; locked while the interface is locked). Test test/item52b.test.js; screenshot of the list checked at 1280×800) · *Opus*
- [x] 53. Import dashboard settings: *Choose file* offers only camera apps on an Android tablet (2.34.3; done in the same Opus session as 51. `_chooseFile()` had no `accept` on purpose since 2.0.2, because some Android pickers gray out .json; now `IMPORT_ACCEPT` in src/core/transfer.js (`.json,.txt,application/json,text/plain,application/octet-stream`) covers both, and the import sheet points to Paste text. Not checked on a real Android picker: the user's browser or app isn't known) · *Sonnet*
- [x] 54. An automation can open a page on a display: a helper it follows, or `?page=` (2.35.0; built in the same Opus session as 51 without a plan step, as you asked to go through 51 to 54 in one go. Decided: profile `pageHelper` (input_select or input_text, null by default, exported, dropped on import when missing), row in Settings → Layout & Default Page (`pageHelperRow()` in src/ui/settings.js); `namedPage()` in src/core/profiles.js takes a page's key or name on that display, any case, only pages that are on. `_followPageHelper()` in src/index.js acts only on a **change** of the helper's state, closes Clock Mode, resets the idle count; nothing while in setup or the tutorial. `_askedPage()` at startup: the helper when it changed in the last minute, else `?page=`. Docs: CLOCK-AND-KIOSK.md, with an example automation. Demo: `input_text.wall_tablet_page`, `input_select`/`input_text` services in mock-ha; demo/index.html now hands the card a copy of hass, as Home Assistant does, so its first change can be compared. Checked in the demo at 1280×800: `?page=climate`, helper → Security from Clock Mode, the same value again and a non-page value leave the page alone. Not checked: Kiosk Satellite's own screensaver (PG Dash can't close it), a real Fully Kiosk) · *Sonnet*
- [x] 47. Home: shades as their own movable card (2.36.0; you said 2026-12-20 to take care of 47 to 49 in one go and publish once all are done, so no plan step. Home card `shades` in `HOME_DEFAULTS` (wide: right column above Shortcuts; portrait: under the room; not on phones), a saved layout gets it above `sc` wherever that is, else under `room`. `shadesCard()`/`homeShadeIds()` in src/ui/home.js: the Home room's shades (`roomDeviceIds`, so the `room:<id>` section's order and hiding carry over), name from `pageEntry('covers')`, icon Open/Close all only with two or more. The room card drops them while the card shows; hidden, on Compact/Mini, or with a Custom Home room they stay in the room card. test/release2360.test.js. Checked wide, portrait, compact, phone, light) · *Opus*
- [x] 48. Climate page: shortcuts to a light, switch, fan or shade (2.37.0; done in the same Opus session as 47. Profile `climateShortcuts` (up to `CLIMATE_SC_MAX` 8, only `light|switch|fan|cover` ids, exported). Settings → Climate & Weather → Shortcuts (`climateScSetting()`): *Add Shortcut*/Choose opens the shortcut picker with `target: 'climate'` (`climatePicker()`, picker `source: 'climate'` in src/ui/sheets.js: Lights, Fans, Switches, Shades; no garage, gate or door); Arrange. The page's block `card.csc` (`climateShortcutsCard()` in src/ui/climate.js) under Rooms, one-row `.sc` buttons with the room under the name, tap is `run`, hold menu section `climate-sc` (Move, Remove from Climate). Demo `csc=1`. test/release2370.test.js. Checked wide, portrait, compact, mini, phone, Steampunk, and the picker) · *Opus*
- [x] 49. Home: a live energy meter or graph (2.38.0; you said 2026-12-20 to take care of 47 to 49 and publish once done, so it was built without the chat, with these choices for you to check: Home card `energy` (src/core/energy.js, `energyCard()` in src/ui/home.js); profile `energy` 'auto' | a power sensor | null, new displays 'auto', profiles saved before 2.38.0 null (off) so no Home changes on update; Settings → Home Page → Energy (switch + sensor select). Automatic = every `stat_rate` under the Energy dashboard's grid/solar/battery sources (`energyRates()`, any nesting, `stat_rate_negate`, `stat_rate_from`/`_to`), summed as house use, with each kind shown. Graph: 6 h of `history/history_during_period` for those sensors, summed every 5 min (`energySeries()`), one static SVG path, reloaded every 5 min while on Home (`_syncEnergy()`). Placement: above Family on portrait and phone as asked, but **above Shortcuts on wide**: above Family it pushed the first column over (Up next vanished with a timer running). Not on Compact/Mini. Where the Energy dashboard has no power sensors, Automatic shows no card until a sensor is picked. Demo has a made-up grid and solar sensor (`energy=0` turns it off). test/release2380.test.js. Checked wide, portrait, phone, Synthwave and Settings) · *Opus*
- [x] 50. Setup: New Display or Sync With Another (2.32.0; GitHub issue 12, 2026-12-20). `devices` entries per browser (`syncView`/`syncSplit`, `store.link`/`unlink`/`subscribe`), setup steps `start` and `syncWith` (`syncChoices`), Settings → Device profile's Synced row and `sync-stop`. The owner can't remove another device from its side yet. Answered on issue 12. 2.33.0: Settings' Not synced row has **Sync with another** (`sync-start`, setup `edit` + `start: 'sync'` goes straight to `syncWith`; the old display is removed, `learned` kept). 2.34.0: setup step `name` (`deviceName`, in `OWN_FIELDS`) after `start`. 2.34.1: `name` is in `OWN_FIELDS` too, so Settings' Name is each synced device's own. · *Opus*
- [x] GitHub issue 2: your own photo in Clock Mode (2.41.0; asked for directly 2026-12-20). `clock.photo` (an uploaded `/api/image/serve/<id>/original`, `isUploadedPhoto()` in src/core/clock.js, shared with `flatPhoto`) and `clock.photoLook` 'clear' | 'blur'. Settings → Clock Mode → Screen: Upload, then *Clear background* (`clock-photo-clear`, locked) and *Photo look*. `_flatPhoto(file, forClock)` uploads; `_clockPhoto()` sets `.ck-photo` (z-index -1 in `.clockm`) and `data-photo`; `blurPhoto()` in src/index.js draws the blurred copy once on a 480px canvas (`ctx.filter`, or halving down and up where it's missing). Legibility: a layered dark `text-shadow` halo (em-based on the time), `drop-shadow` on icons, text at full strength over the photo; the photo at .82, .42 at night. Demo `ckphoto=1|blur` (demo/clock-photo.svg). Looping video stays on the roadmap. 2.41.1: `clock.shiftWhat` 'text' | 'photo' | 'both' (default both), offered as *What moves* only with a photo and Reduce burn-in on; `burnInParts()` and `photoShiftAt()` (8 offsets, at most 4px) in src/core/clock.js, a step every `PHOTO_SHIFT_MS` (5 min) set as a plain transform in `_renderClock()`; `.ck-photo` is `inset:-6px` so no edge shows. 2.41.2: `photoLook` 'clear' | 'weak' | 'medium' | 'strong' (2.41.0's 'blur' reads as strong), `BLUR_PX` 6/9/12 on the 480px copy, `blurPhoto(src, px)`, (2.41.3: that copy was stretched to the screen, which blurred all three alike; now `BLUR_SHARE` .35%/.8%/1.6% of the width on a copy up to `BLUR_WIDTH` 1600, `blurPhoto(src, share)`) cached per photo and strength; the row is *Photo blur* with None, Weak, Medium, Strong (short, so it fits a phone). Checked wide, phone, night and Settings in the demo; not on a real tablet · *Opus*

**Still open, easiest first** (sorted 2026-12-21: 58 is a recommendation only; 56 and 59 are small; 57 needs every layout checked; 55 is new logic; 60 is a whole-page review, after 59 so its Hidden Items change is included)

- [x] 58. Light cards: the RGB-control icon (3.0.0; you said 2026-12-21 to remove it: `colorButton()` and every `.cbtn` rule gone from tiles and Home's shortcuts, the hold menu's *Color & effects* stays the way in; the tutorial's color step is dropped, its menu step mentions colors; two room-tile grids lose their empty `cb` column. Docs and the 3.0.0 changelog updated; test/release300-paintbrush.test.js; 694 tests pass; checked wide, portrait, Mini and phone in the demo) · *Sonnet*
- [x] 56. Home: tapping empty space ends move mode (3.0.0; `tapEndsArrange()` in src/core/arrange.js, checked in the click handler after the dock's own rule: any move mode but the dock's, on any page, no popup open, the tap inside `#view` and not on `[data-move]`, a button, a field or `[data-act]`/`[role=button]`. Chose every page, not only Home, so the gesture is the same everywhere. `_dropItem()` now sets `_heldAt`, so the click after a drag that ends over empty space doesn't count. test/release300-tapend.test.js; in the demo on wide and portrait (Home cards) and phone (shortcuts, touch): a tap on an item keeps it, a tap on empty space ends it, a drag ending over empty space keeps it) · *Sonnet*
- [x] Steampunk theme removed (3.0.0; asked for directly 2026-12-21: "i dont care for it". src/ui/steampunk-styles.js and its screenshot deleted; out of `SKINS`, `MOVING_SKINS`, `SKIN_INFO`, the demo, screenshots script and docs. Saved `skin: 'steampunk'` falls back to Flat through `normalizeProfile()`, its schedule rules and hold are dropped by the existing cleaning. Tests that used it as a sample now use Starship; its gear tests are gone. test/release300-steampunk.test.js)
- [x] 59. Security: collapse Needs attention, and hide the whole card (3.0.0; you chose the name **Security status**, the Adjust board's existing one. `'summary'` added to `SEC_FOLDS`; a `.sec-hfold` chevron on the shield line (styled like `.sec-fold`), folded shows only `.sec-hero`. Hidden in `hidden.security` = `['card.summary']` (`SEC_CARDS`/`SUMMARY` in src/ui/security.js): left out of `securityBlocks` and the standard layout, `listCards()` draws no empty card; the page menu's *Hide security status* row (`pageMenuSheet`), the Adjust board's minus badge (`sec`), the arrange bar's Hidden count (`page:security` → `security`), `itemName`/`sectionLabel` names for Hidden Items. test/release300-secstatus.test.js; 700 tests pass; checked wide, compact, Mini, portrait and phone, open, folded, hidden and the menu, and clicked fold, hide and Show in the demo) · *Sonnet*
- [x] 57. Home: device cards keep their set size, whatever their text (3.0.0; no setting sizes a card, so it's each layout's own size. Room card on wide, compact, Mini, portrait: rows and tiles exactly 76px (name 2 × 18px lines, 2px, status 16px; were 74 to 80); `tiny`: name and status one line each with an ellipsis (53px); Home's Shades and the phone room card: name clamped, status one line, nothing past the bottom edge; shortcuts, your option B: 100px on wide, compact and portrait (two 17px lines), Mini's 44px holds two 15px lines. CSS only, in styles.js, demo-styles.js, phone-styles.js. test/release300-cardsize.test.js; measured in the demo with a long name and effect on all six layouts: no height changes and nothing overflowing) · *Sonnet*
- [x] 55. Light panel: hold an RGB preset, effect or color to add it to Home's Shortcuts (3.0.0; src/core/lightfx.js: items `lfx.`/`lps.`/`lhs.<light>__<key>` (effect, preset, swatch) resolved by `m.fxItem(id)` against what the light offers now, nothing new stored; a shortcut shows the light's name over the setting (your ask: *Zach's Room Desk Lamp Rainbow*); one per light and setting, so no duplicates. Checked in the demo on wide, compact, portrait, Mini and phone; not on a real WLED) · *Opus*
- [x] 60. Settings: review and tidy the page (3.0.0; you OK'd all seven points of the proposal below, 2 left to me. Groups *This display* / *Pages & features* / *Tools & support*; section `show` removed (its pages to `navigation`, now *Layout & Pages*, with `navScroll`; its rooms and Quick Setup to `rooms`; `_openSection('show')` opens Rooms); Home Page: *Cards on Home* (`homeCardsCard()`) with each card's options in `.hc-opts` (alarm and timer under Clock, or under Weather & climate where there's no Clock card, i.e. phone; Energy and Camera rows are their own switch), *On Home* on Compact/Mini, then *Around the house* and Shortcuts cards; Security links to it; Sports' own Home-card switch gone, three cards; Animation → Appearance, Tutorial → About (`tutorialCard()`), *Lock & IDs*; `hiddenCard(p, kinds)` is one *Hidden on this page* row whose Show opens the Hidden sheet with `sections` (comma list in `data-sec`); Hidden Items a card per page (`hiddenPageOf()`). No profile field changed. test/release300-settings.test.js; 731 pass, 1 fails (the demo IP, logged in Found along the way, not this item); checked in the demo on wide, phone and Mini) · *Opus*

**New, easiest first** (added and sorted 2026-12-22; 68 after 67 for the shared analog face; 65 last, since it may reuse 62's automations and 61's announcements and still waits on the tablet check)

- [x] 63. The PG button: a shortcut you choose (3.0.0; profile `pgButton` {kind clock|page|device, target}, cleaned by `cleanPgButton()` in src/core/pgbutton.js, Clock Mode by default and whenever the page is off or the device is gone (`pgAction()`); exported. Tap: `nav`, `clock` or `pg-run` (a lock locks, unlocking asks via `_sensitive`; the rest through `_toggle`, so garages open their panel). Hold `pg.button` → `pgMenuSheet` (Change shortcut, Open Clock Mode, settings); locked: no hold, `pg-change` in LOCKED_ACTS, the tap still works. Picker target `pgbutton`: tab *Clock & pages* (`PG_LEAD`), Home's shortcut groups, and *Locks*. Settings → Layout & Pages → PG button, not on phone. You called it a hidden/bonus button, so the logo still says PG. test/release300-pgbutton.test.js; 796 pass; checked in the demo on wide, portrait, Mini and phone (no button, no row). Your fix 2026-12-22: the picker's tabs overflowed and the whole popup slid sideways; now `.picker-tabs` stays on one line and slides on its own (`flex-wrap:nowrap` beats popup-styles' wrap), `.picker` scrolls only up and down. You asked 2026-12-22 for every popup laid out that way: one rule `.seg:is(.picker-tabs,.ltabs,.bsrc)` in styles.js (with nowrap overrides in popup-styles and phone-styles) covers every device picker, a light's White/Color/Effects/Presets and a player's browse sources; checked by touch swipes in the demo on phone and Mini) · *Sonnet*
- [x] 70. Calendar ticker (3.0.0; profile `ticker` {on, cals: null = Same as Up next, or its own list, even calendars off on this display}, `cleanTicker()` in src/core/ticker.js, exported, an import with none of its calendars falls back to Same as Up next. `#ticker-root` sits in `main` under `#view` (`data-ticker` makes main a column), so it takes its own space: above the floating dock on portrait/phone (`--tk-bar`), above a landscape bar, at the bottom with the side column. Next 7 days, not over, at most 20; *Today 3:00 PM · Title* with the calendar's dot, titles cut with an ellipsis. Scrolls by transform at 40 px/s (list drawn twice); steps one every 8 s (opacity) with motion off, reduced motion, phone and `tiny`, from a timer that reuses the last ctx; paused under a popup; hidden in Clock Mode (`data-clock`) and setup; burn-in shift ±3 px every 3 min. Tap = `cal-event` popup. Settings → Calendar → Calendar ticker; `ticker-on/-cals/-cal` in LOCKED_ACTS. Demo `ticker=on`. You left me: it shows on Tiles Home too, and hides when nothing's coming up. test/release300-ticker.test.js; 807 pass; checked in the demo on wide, portrait, phone, Mini, tiny, Tiles, landscape bottom bar, portrait top and left docks, Settings, a tap, a popup over it and Clock Mode) · *Sonnet*
- [x] 69. Camera popups: your own shortcuts (3.0.0; garages and gates included, a tap opens their panel)
- [x] 67. Clock Mode: more clock styles (3.0.0; `clock.face` digital|big|analog|character and `clock.seconds` in src/core/clock.js (`CLOCK_FACES`, `handAngles`, `secondsShown`: motion `on` only); the dial and Bolt the robot (original, SVG lines in currentColor, arms are the hands, eyes follow the minute hand) in src/ui/analog.js, `analogFace({now, look: 'plain'|'character', seconds, label})`, for 68 to reuse; seconds hand a CSS 60 s sweep in a `data-keep` wrapper, its delay set once in `_renderClock`; Big hides events and timers, stacks on tall screens; Settings → Clock Mode → Screen: Clock face, Seconds hand (dials only). Demo `ckface=`, `cksec=1`. test/release300-clockfaces.test.js; 820 tests pass; checked every face on wide, portrait, Mini and phone) · *Opus*
- [x] 68. Tiles Home: choose the clock tile's look (3.0.0; `tiles.clock` digital|stacked|plain|numerals|minimal|character and `tiles.clockSec` (`TILE_CLOCKS`, `cleanTiles()` in src/core/tileset.js), saved with `tiles-set`; digital seconds are a `.tt-sec[data-tsec]` ticked by `_tickTimers()`, dial seconds 67's sweep (delay set after each render); both drawn only with motion `on`, the hand hidden under a popup. Bolt on a small tile draws the plain dial. `analogFace()` gained looks `numerals` and `minimal` (`ANALOG_LOOKS`), shared with Clock Mode's new `clock.dial` (plain|numerals|minimal, Analog face only). Chosen in Tiles settings (`clockTileRows()`: Clock tile Digital/Analog/Bolt, then Numbers or Dial, then Seconds) and the clock tile's hold menu (*Its look*, not while locked). Deviation from the plan: Seconds is one switch for every look, not a digital variant. Demo `tclock=`, `tcsec=1`, `ckdial=`. test/release300-tileclock.test.js; 826 pass; checked every look at large, wide and small on wide, portrait and Flat light, the hold menu by clicks, and Clock Mode's Numbers dial) · *Sonnet*
- [x] 71. Clock Mode becomes Screen Saver: Night Clock, three new savers (Bitten Fruit, Data Broker, Pixel Saver), a schedule; Kiosk Satellite's name out of Settings (3.0.0; done in one go as you asked, Photo Album moved to 72. Profile `saver` {kind clock|fruit|broker|pixel, rules ≤4 {from,to,kind}, fruit {tone, spot}, broker {tone}} in src/core/saver.js (`cleanSaver`, `saverDue`, `saverPatch`, `saversUsed`), exported; `clock` keeps Night Clock's settings and when it starts. The savers draw in Night Clock's layer (`.clockm[data-saver]`, `.sv-bg` + `.ck-block`) from src/ui/savers.js (`saverBg`, `saverFace`, `saverPos`; SVG and CSS in code, Pixel Saver's own 5×7 font, sky from sun.sun) and src/ui/saver-styles.js. `_openClock({kind})` opens the due saver or a pinned Preview; `_clockCheck` moves an unpinned one on (`_saverKind`); only Night Clock dims text or backlight. Settings → Screen Saver (`clockCard()`): saver cards, Start by itself, Start at set times, *A different saver by time* (`data-saver-rule` selects, act `saver`, in LOCKED_ACTS), *What it shows* for all, then a card per saver in use with Preview. Clock Mode renamed in every visible string (PG button, phone, clock tile, rail label, hint, Close); search finds the section as Clock Mode (`SECTION_ALSO`). Kiosk Satellite → *this display's kiosk app* in Settings, Backup and the timer choice (the Timer popup's own note still names it: not Settings). Demo `saver=`, `svtone=`, `svspot=`. test/release300-screensaver.test.js; checked every saver on wide, portrait, phone and Mini, Pixel Saver at night, and Settings on wide and phone) · *Opus*
- [x] 71b. Screen Saver, your changes (3.0.0; asked 2026-12-22 after reviewing 71. Profile `saver` v2 {kind none|clock|fruit|broker|pixel|custom, rules [{from,to,kind}], looks {fruit, broker, pixel, custom: time, face, dial, seconds, timeSize, textOpacity, pos + tone / accent, photo, photoLook}}; a new display: Data Broker (`defaultSaver`), an updating one: Night Clock with its old `clock.schedule` as the first window (`fromClock`, from the cleaned clock). Schedule windows now start and close their saver (`saverClock()` feeds windowStart/clockDue/holdsNative in index.js via `_sched()`); None as the usual saver or a window's starts nothing and never holds the kiosk's own; a tap with None shows Night Clock. Faces in each saver's style (`calmFace` for Bitten Fruit and Custom, `brokerFace`, `pixelFace` with `pixelDial()`, no Character on Pixel); Custom's photo through Night Clock's photo layer (`_flatPhoto(file, 'custom')`). Settings: savers → *(Name) Options* (`saver-edit` tabs when the Schedule uses several, `ctx.svEdit`) → Schedule → General Settings (Start by itself moved here; Start at set times gone); one Preview, `clockHeadAction()` in the page header. test/release300-screensaver.test.js; 838 pass; checked every saver with Digital, Big, Analog and Character in the demo, Custom with two accents, Settings on wide and phone. Then: Options only for the saver chosen at the top, none for None, no switcher row; photo upload on Custom only, an old Night Clock photo kept with Clear; the Character face button reads Bolt) · *Opus*
- [x] 72. Screen Saver: Photo Album: moved to the end of the roadmap on 2026-12-22, at your request, not built (plan and research in 72's notes) · *Opus*
- [x] 62. Vehicles: remote start and stop (3.0.0; all in the dashboard: no schedules, no 30-minute stop, no garage check, as you decided 2026-12-22. src/core/cars.js finds `stop` (a stop button), `extend` (any car button with *extend*) and `running` (a remote start status or engine sensor, never warnings or readings), `carControls()` says how this car starts (switch, button, or an integration action in `CAR_ACTIONS`: `kia_uvo.start_climate`/`stop_climate` with a length and temperature, profile `carStart` per car), `carRunning()`, `carStartCall()`. src/ui/vehicles.js `carStartChips()` on the card, Details and the hold menu; `carStartSheet()` for an action start. index.js `_carWatch()`/`_carCheck()`: *Starting…* until the car reports, at most 2 min, then started / didn't start / didn't answer. The start question's detail is `CAR_SAFETY`. Demo: the Family SUV has a status sensor, Remote stop and Extend, and starts 3 s after Start. test/release300-carstart.test.js. Read-only check on the real Home Assistant: a switch with Extend Time and a remote start status, and a switch with an engine sensor, are both found. Not yet started a real car) · *Opus*
- [x] 61. Announcements, through HA-nnounce (3.0.0; src/core/announce.js (detection by the `hannounce` service domain, `micSupport()`, `readInfo()`, `choiceTargets()`, `cleanSets()`, `annError()`), src/ui/announce.js (page, `annPickSheet()`, `annSettings()`), index.js `_annLoad/_annSay/_annReplay/_annRecord/_annStop/_annUpload/_annPick*`. Profile `announceMode`, `announceLast`; household `announceSets`; `announce` in SERVICES (new displays on, older ones off until switched on); nav label *Announce* (Starship cut *Announcements*). Demo `announce=1`; test/release300-announce.test.js. Checked wide, phone, mini, portrait light, Starship, insecure (text only), missing (Settings explains), voice with Chromium's fake microphone and text. Not yet a real recording on the tablet. **Changed 2026-12-22, your review:** the To card is a list of every speaker under its room heading (rooms aren't tappable), ticked one by one (`ann-sel`, saved as `announceLast {kind: 'pick'}`, none by default); saved groups on top tick their speakers (`ann-group`); **Save group** with 2+ ticked (`ann-group-new/save`, household `announceSets`); **Clear all**. Each speaker holds (`annSpeakerSheet`, sections `ann:<area>`): Rename (alias), Move within its room, Hide (profile `hidden.ann`; `annShown()` drops it from the page, groups and sends; Hidden Items restores it; the menu shows the entity ID). Room boxes (`ann-room`) tick a room's answering speakers. **Groups** heading; each group holds (`annGroupSheet`: Rename `ann-grp-ren`, Move in section `ann-groups`, Delete with a second tap carried on the button as `data-sure`, Edit speakers through `ann-set-edit`; a group ticked on the page follows its edit). On wide and portrait the talk card centers its parts; on wide it fills the height (`space-evenly`). Volume bar `data-ann-vol` beside the quick buttons). Settings → Announcements and Settings → Sports (Wrestling Tracker, repo `power-geek-tech/ha-wresting-tracker`) have **Install Integration** to the Marketplace) · *Opus*
- [x] 65. Tiles Home: + Alarm beside + Timer (3.0.0; **Alarm** chip in the Timer popup's header (Tiles' clock tile tap and Classic's clock card) and *Alarms* in the clock tile's hold menu. src/core/alarms.js (`cleanAlarm`, `alarmAutomation`, `nextRing`, `alarmPlaces`, `alarmsComing`), src/ui/alarms.js (`alarmsSheet`: list and form), index.js `_alarmSave/_alarmToggle/_alarmDelete`. Household `alarms`; each one a Home Assistant automation `pg_dash_alarm_<id>` written by an admin through `config/automation/config` (`callApi`), its on/off read from the automation; once-only alarms switch their automation off. Rings: HA-nnounce speakers (61's picker), Assist satellites with announce, `notify.mobile_app_*` (Android `channel: alarm_stream`, iOS critical). *For* a person, or everyone; the clock tile lists them by name. Kiosk Satellite: *This tablet's own alarms* → ks://alarms (its bridge can't set one; checked on .144). test/release300-alarms.test.js; demo flow checked at 1280×800 and phone. Not yet run against the real Home Assistant) · *Opus*

**For 3.1.0, easiest first** (added 2026-12-23, from your issue review and feature list; details under *73 to 83* below). **Release rule for this group:** every item goes on the branch `3.1.0`, one commit per item, with no version bump of its own; `package.json` says 3.1.0 and each item adds its lines to one `## 3.1.0 (unreleased)` CHANGELOG entry. Nothing is pushed, tagged or released until you say to publish it all as 3.1.0. **Published 2026-12-23** as v3.1.0 (you said publish, with the README's *What's new in 3.1.0* list and the How to use guide updated). *Investigate first* items stop for a decision before any code.

- [x] 81. Phone Home: adding a media player card does nothing (3.1.0; the phone's Home had no Speakers & TVs card (`HOME_DEFAULTS.phone`, `hasCard`/`mediaApart` ruled phones out), so a pick was saved and never drawn. Now `media` sits after `room` on a phone (old saved phone layouts get it there too); it shows only players the phone chose (not automatic, no Add box, as you decided), and a Custom Home room keeps them in its card as before. `homePlayers()` on a phone: automatic = none, so the picker no longer pre-ticks the room's busiest player (tapping it removed it) and has no Back to automatic. `renderPhoneHome` draws `mediaCard`. test/release310-phonemedia.test.js; 897 pass; checked in the phone demo: Add a card → A speaker or TV → pick, the card appears, play/pause works, still there after a reload) · *Sonnet*
- [x] 82. Phone Home: camera cards' hold menu, with *Hide from Home Screen* (3.1.0; the card's hold sat on the section, and a hold starting on a button inside a card is ignored, so the picture (all of the card on a phone) never held. `cameraCard()`'s picture now has `data-hold=<camera> data-sec=home-camera` (not while arranging), on every layout, as you agreed; the shared menu (`itemActions`/`menuSheet`) for `home-camera` adds Live view and Change camera (`home-cam-open`), and its only hide row is *Hide from Home Screen* → `hide-item` `home-cards` `card.camera`, no Move. The card's own menu (`homeCardSheet`, from the title) says Hide from Home Screen too. test/release310-phonecam.test.js; 901 pass; checked hold → menu → hide in the demo on phone and wide) · *Sonnet*
- [x] 74. Command Center: a color for every dock item, by position (3.1.0; `numberDock()` in src/ui/html.js gives every `.navbtn` in the dock `data-n` 0 to 5 in the order drawn (pages, Alerts, Settings, a phone's More and its scrolling bar; not the PG logo), called on `rail` in `_render()`; themes/command/theme.css colors `data-n` instead of `data-v`: red, blue, yellow, pink, green, white (236,238,252) for black. Tasks' gold is gone, as agreed. An alerting bell keeps its red. test/release310-dockcolors.test.js; 905 pass; checked wide, portrait, phone (More and scrolling) and a reordered dock) · *Sonnet*
- [x] 73. GitHub issues and requests (3.1.0; reviewed all 15 issues on 2026-12-23. **#15 fixed:** the Calendar card's inline min-height (layout height minus a fixed heading guess) pushed the bottom week off screen when the heading wrapped (many calendar chips; a portrait week title). Now no inline height: `.cal-month>.card{min-height:260px}`, portrait's calendar `.view` gets `height:100%`, and `.cal-month .cal-leg` is one sideways-scrolling line. test/release310-calfit.test.js; 908 pass; checked Month/Week/Day with 2 and 9 calendars at 1470×800, 1180×760, 820×1110, 1024×600, 800×480 and 1280×700: no page scroll, card above the dock. **Replies posted** (your approval): #15 fixed in the coming 3.1.0 (left open until it ships); #14 Search settings (3.0.0), #4 Browse by room/kind (3.0.0), #13 washers and dryers (3.0.0) and #12 (reporter confirmed) closed; #2 Custom saver's Show the time, Text strength, Position and Time size (3.0.0), left open for the looping video. #9 (Italian) and #10 (reply when item 80's Weather page is done; remote still Later) untouched) · *Opus*
- [x] 75. All Media Off, and include/exclude for every All Off (3.1.0; the lights, fans and shades part was already there from 3.0.0 (`allOffSkip`, used by every All off and the shades' Open all / Close all); `lightsIgnored` is only Around the house's count, left alone. `allOffSkip` now also keeps `media_player.*` ids (no new field). `mediaOffCalls()` in src/core/actions.js: players that are on and not held out get `turn_off`, else `media_stop`, else `media_pause` if playing; no Undo (turning on doesn't resume). The Media page's heading has an **All Media Off** chip (`media-off`, over `playerOrder()`, so hidden players and rooms switched off are left alone) only while it would switch something; `allOffRow()` gives players *Exclude from All Media Off* / *Include with All Media Off*. As you asked, the lights/fans/shades wording is now *Exclude from All off* / *Exclude from Open all and Close all*. test/release310-mediaoff.test.js; 912 pass; checked in the demo at wide (button, press, toast, hold menu), Mini and phone) · *Sonnet*
- [x] 76. Announcements: choosing a voice (3.1.0; HA-nnounce's hannounce/say and hannounce.announce take `tts_entity`, `language`, `tts_options` per message, winning over its options' house voice (`tts_voice`, not reported by hannounce/info; only its engine, `tts.engine`, now `info.ttsEngine`). Voices from HA core: `tts/engine/list`, `tts/engine/voices`. As you decided: picked on the page (a typed message's **Voice** chip) and in Settings → Announcements, kept per display (profile `announceVoice` {engine, language, voice, name}, null = house voice); the house voice stays admin-only in HA-nnounce's options, untouched. Popup `annVoiceSheet` (src/ui/announce.js): House voice, engine chips, language select, voices with a play button (sample on the ticked speakers, or the alarm's); an engine with no voices can't be picked unless it's the house engine (language only), since HA-nnounce would hand it the house voice. Alarms: `voice` per alarm, `alarm-voice` in the form, carried into the automation's hannounce.announce data. src/core/announce.js `cleanVoice/voiceData/readEngines/readVoices/pickLanguage/voiceSpot`. test/release310-voice.test.js; 918 pass; checked in the demo at wide, phone (412 and 360 wide: still fits), Mini, Settings and the alarm form. Not yet tried against a real engine's voice list) · *Opus*
- [x] 77. Security: Protect This House (3.1.0; src/core/protect.js: `protectTargets()` (house locks, access covers that can close, the alarm panel this display chose if it can arm, each car's `lock` not already a house lock), `protectChosen()`, `protectPlan(m, p, states)` → {go with `call`, skip with `why`: already/moving/offline/jammed/cant/code/alarm}; the only calls are lock.lock, cover.close_cover and alarm_arm_* (tested over every state). Profile `protect` {ids: null = house locks + garages/gates, arm: armed_away}; `cleanProtect`. Security's status card: **Protect This House** (`protect-ask`) only while `go` isn't empty; it always asks (`protectSheet()`: will do / Left alone with reasons) → `protect-go` → `_protect()`: sends, optimistic locking/closing, toast via `sentText()`, then after `PROTECT_CHECK_MS` (45 s) *Not secure yet: …* or *The house is protected*. Settings → Security → `protectCard()`: ticks by Locks / Garage doors & gates / Alarm (with *Arm as*) / Vehicles, acts `protect-pick`/`protect-arm` in LOCKED_ACTS. An alarm needing a PIN is skipped with a note, as agreed. Demo: `alarm_control_panel.house_alarm` (Home, Away, no code) and mock alarm_arm_*/alarm_disarm. test/release310-protect.test.js; 923 pass; checked wide, portrait, phone and Mini in the demo: button, question, press, everything locked/closed/armed away, button gone, Settings card. Not yet tried on a real lock or alarm) · *Opus*
- [x] 80. Climate and Weather as separate pages; the weather dock item shows the temperature (3.1.0; plan approved 2026-12-23 with its defaults: the *tap* popup is the one simplified (the Outside tile's hold is its source menu), Climate keeps its *Outside 41°* subtitle, the chart shows rain bars only when the hourly forecast has a chance of rain. `weather` page in `SERVICES`/`PAGES` after Climate (icon `cloudsun`), `PAGE_TILES.weather`; in `_tabs()` only while `m.weather` has one. src/ui/weather.js: `wxParts()` (shared pieces), `wxChart()` (still SVG: temperature area and line, rain bars, warmest/coolest, time ticks), `weatherSheet()` (Weather page on: basics with wind and humidity, 12 hours, 3 days, **Show More** → `nav weather`, sheet class `wx-lite`; page off: the full popup as before), `renderWeather()` (hero + stat tiles, Next 24 hours card with chart and hours, Next 7 days card; 2 columns on wide). Dock: `pill()` in `_render()` shows the rounded outside temperature (`.pill.wx-temp`), the icon when it isn't a number; Flat's color-by-kind gets `--k-weather`; Command Center colors it by position as before. Updates: navV 6 switches it on once for displays that show Climate; Kids' Room preset gets it, Guest doesn't; a saved page order gets Weather right after Climate (`PAGE_AFTER`), other missing pages still go last. Settings → Climate & Weather → Weather card has *Show Weather page*. test/release310-weatherpage.test.js; 931 pass; checked wide, compact, Mini, portrait, phone (scrolling bar and More), light with page colors, Command Center, Synthwave and Starship, and the popup on wide and phone) · *Opus*
- [x] 79. Calendar Card Pro: investigate (3.1.0; recommendation only, no code. **Keep PG Dash's own calendar; don't integrate or copy code; borrow a few ideas.** Findings and the ideas, for you to pick from, under *79* below) · *Opus*
- [x] 83. Custom YAML cards (3.1.0; you chose my recommendations 2026-12-23: our own YAML reader plus JSON, Copy from a dashboard later, Home only, anyone can add them (Interface lock blocks it). Profile `haCards` [{id, name, yaml}] (src/core/hacards.js, src/core/yaml.js), exported. Classic and phones: after Home's other cards in the last column (`hacards`, outside `HOME_DEFAULTS` so saved layouts don't change; hidden all at once via `card.hacards`; not on Compact or Mini, like the camera card). Tiles: kind `hacard` in a new *Other* group, *New Home Assistant card* first (`withHaNew`), default size Large. Editor `haEditSheet` (name, YAML, Preview with the live card, errors with the line); menu `haMenuSheet`/`haMenuRows` on the name strip (held, or ⋯): Edit, Add another, Delete with Undo, Hide from Home Screen. index.js `_mountHaCards`/`_buildHaCard`: `createCardElement`, `ll-rebuild`, not-installed message with `whenDefined`, `hass` on every update; `_down` ignores touches inside the card. HA theme variables set from PG Dash's (`HA_THEME_VARS`). One change from the plan: a card's more-info opens HA's own dialog (not PG Dash's popup), and the size isn't read from the card. Demo `hacard=1` (`custom:demo-lights-card` and one not installed). test/release310-hacards.test.js; 941 pass; checked in the demo at wide (dark and light), portrait, phone and Tiles: card drawn and themed, a tap toggles the light, a hold inside doesn't open PG Dash's menu, kept across redraws, menu, editor with preview and error, Add a card on Tiles. Not yet tried on a real Home Assistant with Marketplace cards) · *Opus*
- [x] 78. Family lists, chores and a coin flip (3.1.0; your answers 2026-12-23: build our own, names every phone sees (in the to-do item's description), Who's this? photos and no PIN, chores in this item, a Family page. Then, as you asked, **Tasks and Family are one page**: Tasks is renamed Family (page id, service, settings section and layouts stay `tasks`, so no display's setup changes), Settings → Tasks is Settings → Family, and nothing is shown twice: one set of list switches (Tasks'), and the chores list is the Today's chores card only, never also a list (in the page or in Settings). Home's to-do tile ticks with names too. src/core/family.js, src/ui/family.js (src/ui/tasks.js removed), src/ui/sound.js (WebAudio, no files); chores are the automation `pg_dash_chores`, read back from its variables; *Make the Chores list* runs Local To-do's setup. Profile `choresList`, `familyWho`, `sounds` (exported). Demo: names, comments, a chores automation it runs. test/release310-family.test.js; 951 tests pass; checked in the demo on wide, compact (light), Mini, portrait and phone: ticking with Who's this?, a comment, a new chore landing on today's list, and the coin. Not yet tried on a real Home Assistant: the automation's templates, and Local To-do's setup) · *Opus*
- [x] 84. Family: tap a person for Ring device (3.1.0; your answers 2026-12-23: per login, *Anyone can ring from this display* yes, ring on repeat until stopped or dismissed with a **10-minute** stop, alarm name fix yes. The map was already there (`personSheet`), and so was Settings → Family (78). src/core/ringdevice.js: `personRingDevices()` (person → mobile_app trackers → device → notify service by the device's original name, else the tracker's object id; HA's `source` first), `allRingDevices()` (admins, when none is linked), `canRing()`, `ringScript()` (script `pg_dash_find_device`, written once by an admin via `config/script/config`; only `notify.mobile_app_*` (checked by a template condition); each 30 s round is Android TTS on `alarm_stream_max` plus an `alarm_stream` persistent notification, or an iOS critical alert; waits for Found it (`mobile_app_notification_action`), an Android swipe (`mobile_app_notification_cleared`) or `pg_dash_ring_stop` (Stop runs the script with `action: stop`); ends at 600 s with `clear_notification` and `command_stop_tts`), `ringPhase()`. `ringBlock()` in src/ui/person.js, `ringCard()` in src/ui/family.js; index.js `_ringInfo/_ring/_ringSetup` (an admin's first ring rewrites a script with an older `pg_dash_v`). Household `ringDevice` {person: service} (per login), profile `ringAnyone` (not exported; `ring-setup`, `ring-anyone` in LOCKED_ACTS). `phoneNames()` in src/core/alarms.js fixes `alarmPlaces()`' renamed-phone names. Demo: every person's phone is a device, Alex has an iPhone, Mia also a tablet; mock script config and runs. test/release310-ringdevice.test.js; 978 pass; checked in the demo at wide and phone: Set up, pick, Ring, Ringing… and Stop, an iPhone's text, a non-admin on someone else's photo (nothing) and their own, Settings card. Not yet tried on a real phone: the script's templated triggers, and whether each round's sound lands as expected) · *Opus*
- [x] 87. Alarms: a typed or recorded message (3.1.0; asked for 2026-12-23. Message: The time (as before, and every saved alarm) | Type (≤300, read out and sent to phones) | Record (≤60 s, Announcements' recorder). A recording is uploaded on Save to HA's local media root (`/api/media_source/local_source/upload`, admin) as `pg-dash-alarm-<id>-<time>.<ext>`; speakers get HA-nnounce's `file` (the folder from `allowlist_external_dirs`, `mediaDir()`), Assist satellites `media_id` (media-source), phones the time. An old file is removed (`media_source/local_source/remove`) when replaced or the alarm is deleted. Alarm fields `say`, `message`, `sound` (src/core/alarms.js). Checked on your Home Assistant, read-only: `/media` is allowed, HA-nnounce has `file`, satellites take `media_id`. test/release310-alarmsay.test.js; 957 pass; recorded and saved in the demo with Chromium's fake microphone. Not yet rung on a real speaker or tablet) · *Opus*
- [x] 88. Tap the clock for Timer, Alarm and Stopwatch; pills on the clock card; a phone's new top (3.1.0; asked for and built 2026-12-23 without a plan stop, as you asked. Act `clock-tools` (the hero section, Tiles' clock (`cardreg` open), the phone's `ph-clock`) opens the last tab used (`_clockTab`, this session; Timer first, Alarm when timers are off). Tabs `clockTabs()` (src/ui/timers.js) at the top of the Timer popup (its Alarm chip gone), the Alarms list (not the form) and the new `stopwatchSheet()`. Stopwatch: src/core/stopwatch.js {run, acc, laps ≤99}, localStorage `pg-dash-stopwatch` (per display, not the profile, not exported), acts `sw-open/-go/-lap/-reset`; pills count up from `data-sw-from` on the 1 s tick, the popup's tenths from `data-sw-big` at 100 ms only while it's open and running (`_swFast`). Clock card: `homeTimers(ctx, {alarm})` is chips only on every layout (timers, stopwatch, `alarmPill()` in home.js, washers), nothing when nothing's going; the timer rows, Timer and Another timer buttons and `nextAlarmRow` are gone. `alarmPill`: this display's alarm clock or snooze, else the next HA alarm for its person (`alarmsComing`), none with Alarm clock → Off. Screen saver and Tiles' clock pills show the stopwatch. Phone: `ph-greet` across the top, sized by its length (`--n`, `100cqw / (n × --gw)`, 18 to 32 px; Starship .54, Synthwave .72), then `.ph-top`: date and clock (`ph-hi` button), birthday photos, PG button and mic; pills under it; the glance card no longer carries the alarm. test/release310-clocktools.test.js; 4 older tests updated for the change; 964 pass; checked in the demo at wide, Mini, tiny (960×480), portrait, Tiles, phone 412 and 360 (birthday, Starship, Synthwave): tap → popup, each tab, start, laps, pause, pills. Not yet on a real tablet) · *Opus*
- [x] 89. Locks and garage doors: Security's *Tap to lock* works, Lock/Unlock and Open/Close in the history popup, one *Locks & garage* line on Home (3.1.0; asked for and built 2026-12-23 without a plan stop. Security's Needs attention rows with an action carry Home's `fix` (`attnAct()` in src/ui/security.js), the rest open the device's history. `historyControl()` in src/ui/statehistory.js above the ranges: Lock / Unlock (`ask-unlock`), Close / Open (`ask-garage-open`) for access covers; unlocking and opening still ask, and the question comes back to the popup (also from the Locks & garage popup). Around the house (`statusCard()`): unlocked locks and open garage doors (Home's issues with action lock or close) fold into one `secureLine()` in src/ui/house.js, *2 locks unlocked · 1 garage open*; offline, jammed and the rest stay a row each. With one lock or garage door in the house (less those left out) the line is its Lock or Close; with more it opens `secureOnSheet()` (act `secure-on`), tiles like Lights on, a tap is `lock` / `garage-close`, the top chip `son-all` (*Lock all*, *Close all*, *Lock and close everything*) sends without asking, as Home's Lock and Close chips did. Hold → `secureOnMenu()`: History, and *Exclude from Home page monitor* (`son-exclude`), profile `secureIgnored` (locks and covers, exported); Settings → Security lists them (*Not watched on Home*, Watch again). test/release310-secure.test.js. Checked in the demo at wide and phone and the history popup; not yet on a real display) · *Opus*
- [x] 86. Home Assistant cards: *Copy from a dashboard* (3.1.0; you said go 2026-12-23 ("do them all", with 85). A **Copy from a dashboard** chip over the editor's YAML box opens sheet `hacard-copy` (src/ui/hacards.js `haCopySheet()`, the editor kept in `back` so Close returns to it with what was typed): `lovelace/dashboards/list` → `haDashboards()` (Overview, url_path null, first), then `lovelace/config` → `haDashCards()` (view and section cards, view by view; `custom:pg-dash-next` left out; strategy dashboards and views said, `config_not_found` too). A pick → `haCopyYaml()` (`writeYaml()`, new in src/core/yaml.js, round-trips through the reader) into the box with the preview. Acts `hacard-copy`, `-dash`, `-pick` in `LOCKED_ACTS`; new icon `copy`; nothing stored. Demo answers both messages. test/release310-hacopy.test.js; checked wide and phone, no console errors) · *Opus*
- [x] 85. Calendar ideas from 79 (3.1.0; you said go 2026-12-23 ("do them all"), all six built. src/core/calextras.js. **1 Add/edit/delete:** calendars keep `features`; + beside the views (an Event chip in the chips row on phone/Mini, where the + crowded the view switch), *Add an event* in a day's popup; sheet `cal-edit` (`calEditSheet`, draft read from `[data-ce]` by `_calDraftRead()`), Edit/Delete in the event popup where allowed (delete on a second tap; repeating: only this one / this and later via recurrence_id + THISANDFUTURE); `calendar/event/*` websocket messages through `_calSend()`. **2 Instant load:** localStorage `pg-dash-next-cal-cache` for Home's week and the page's last range. **3 To-dos:** `todoEvents()` from `this._todo`, dashed with a box, popup has Mark done (`cal-todo-done` → `_famTick`). **4 Photos:** household `calPeople`, Settings → Calendar → Photos (`cal-person`). **5 Forecast:** `dayForecast()`/`calWx()` in Week/Day heads, month cells and list dates. **6 Chips:** the legend became buttons (`cal-page-cal`, profile `calPageOff`, page only; legend as before under Interface lock); shown on phones too. Profile `calExtras {todos, wx}`: off for older displays, on for new. Acts locked except Mark done. Demo: Family features 7, School read only, Swim lessons repeating, `calx=0`, `calslow=1`. test/release310-calideas.test.js; the old legend checks in release2143 and release310-calfit now look for the chips. Checked wide week and month, phone week, settings; add, rename, delete, the to-do popup and the kept events on a slow load, no console errors. Not checked on a real calendar integration) · *Opus*
- [x] 90. A user's Facebook ideas, triaged (3.1.0; 2026-12-23, you said do what's easy and worth it. **Built:** the page helper or `?camera=` set to a camera's ID opens its live view (`_namedCamera`, `_askedCamera`, in `_followPageHelper`); **Ask before running** in the hold menu of scripts, scenes, toggles, switches (profile `askFirst`, checked in `_toggle`, `ask-first` locked); Security's lists hideable whole in Adjust (`hidden.security` ids `card.locks`, `card.doors_out`, `card.doors_in`, `card.safety`: no hyphens, ITEM_ID; `.security.onlycams`); Add a card's search matches entity IDs and every word; Up next tile shows up to 8, a column flex-wrap keeps whole rows, Small keeps the when on a second line, events ≥ 7 days away get *Wed 12/30* (US dates, by the language test); live tiles `fit_mode: cover` (not the popup); `_homeShape()` redraws Home 150 ms after a resize changes Tiles⇄Classic or the grid; Shades' heading gap 12 → 16px. test/release310-fbideas.test.js. **Not built, decided 2026-12-23:** both declined. You: no workarounds for one device; PG Dash stays plug and play, so an alarm without a code in HA should get one from its integration's developer. (a) a PG Dash PIN before disarming and siren control (an alarm with `code_format` already sends PG Dash to HA's own keypad; a PIN of ours would sit in `pg_dash_displays`, readable by any HA user, so it only stops someone at the tablet), with the same PIN as an option for Ask before running; (b) ha-fusion-style shortcut buttons (icon, state entity, any action): declined, a Home Assistant card (item 83) already does exactly that, on Home and in Tiles. **Already there:** Inside temperature in Tiles (Thermostat or Room reading cards, and the room card's 21°); the HA-locale date order is against the US-dates rule; the Shades card's bottom padding already equals its sides (20px, measured in their screenshot)) · *Opus*
- [x] 91. GitHub #19 and #20 (3.1.0; 2026-12-23. **#20** (Security's Tap to lock did nothing) was already item 89. **#19**, my choice as you said: the room tile (`room` in src/ui/tiles.js) Wide adds a `data-act="toggle"` chip per light that's on (not groups: `members`), Large one per available light, fan and switch (`.tt-pill.on`, `.tt-ctl`, Large's chips up to 238px, four rows); a tap toggles through `_toggle` (Ask before running applies), the tile's own tap still opens the room. Not built: sliding a chip to dim, covers and climate in the tile (the room page has them). test/release310-roomtile.test.js) · *Opus*
- [x] 92. Efficiency and leak audit (3.1.1, 2026-12-23, you asked for an audit; branch `audit-3.1.1`, not pushed. Measured in the demo with 3,600 extra entities: a Home redraw 12.2 → 1.1 ms, Climate/Security/Media about 9× faster, a rebuild 27.7 → 12.5 ms. Whole-house searches kept per `states` object in a WeakMap (`pgDashUpdate`, `allTeams`/`sportsSources`, `wrestlingTeams`/`wrestlingStatus`, `timerList`, `alarmPlaces`), `usDate()` in src/core/time.js for every date (one formatter per options), `dateIn()`'s formatter per time zone, `displayName()` memoized, `_haUse24()` per language. A removed card stops an alarm recording and its playback and frees the saver video; leaving Custom frees it too. Leaks: none found (8-minute soak flat, 50 remounts leave no subscriptions, 240 popup openings return to the same DOM). `test/release311.test.js`)
- [x] 93. Menu and settings wording, scaling removed, a smaller file, theme files capped (3.1.1, 2026-12-23, **published** as v3.1.1 with items 92 and 93 when you said do all of it: you said decide and build it, remove scaling, do the stylesheet and the bundle. Built: every proposal in item 93 below except 9's choice, which you made: scaling removed (`SCALING`, `clampZoom`, the slider and its handler, profile `zoom` now in `RETIRED`). The bundle: `scripts/lean.mjs` strips comments, indentation and blank lines (2,155 → 1,753 KB, 648 → 500 KB gzipped; checked by running every test against stripped sources: only six tests that read the source's comments or indentation differ). Theme files: `createThemeFiles().keep()` holds the theme on screen and the one before it. **Not built, measured instead:** the stylesheet split. The built-in themes are only about 36 KB of the 355 KB; rules for other themes and layouts are 944 of 3,828, and leaving them out made a full restyle 6.6 → 5.8 ms on a desktop, within the noise, for a refactor that risks a flash on every theme change. Decided against; see item 92)

**After 3.1.3, easiest first** (added and sorted 2026-12-24, from your list; details under *94 to 100* below. Normal rules: one item at a time, plan first, nothing pushed or released until you say). **2026-12-24, you said push through 94 to 99 without stopping and leave 100 (the Pixel) for later:** all on the branch `3.2.0`, one commit per item, `package.json` 3.2.0, test `test/release320.test.js`. **Published 2026-12-24 as v3.2.0** (you said publish).

- [x] 94. Find my phone: a spinner while it rings up, then *Now ringing* · *Sonnet* (3.2.0)
- [x] 95. Media page: group players by room (new setting, on by default, existing displays too) · *Sonnet* (3.2.0)
- [x] 96. Rooms page: a room with a photo drops its icon; an open door shows instead · *Sonnet* (3.2.0)
- [x] 97. Person popup: only that person's own devices, and why Bert shows yours (*investigate first*) · *Opus* (3.2.0)
- [x] 98. Tile Home: an Announcements tile with speaker-group shortcuts and Announce · *Sonnet* (3.2.0)
- [x] 99. Family on Home: find-a-person, call a device, a person's location, to-do and chores, plus ideas (*stop for a decision* on the suggestions) · *Opus* (3.2.0)
- [x] 100. Gesture navigation still sends a hold (Pixel pill), on every device · *Opus* (3.2.1, branch `100-gesture-strip`, not pushed; plan approved 2026-12-24. `inGestureStrip()` in src/core/gesture.js: a touch press in the bottom `GESTURE_STRIP` (24 CSS px) or below a bottom dock (`_dockBottom()`, not inside `#sheet-root`) sets `_edgeDown`; `_holdAfter()` starts no timer then, the contextmenu handler swallows it, and the timer also gives up when `document.hasFocus()` is false. Taps there still work. Side edges left alone (no back-swipe case seen). test/release321.test.js; checked in the demo with Playwright touches and `--sab` 40px to lift the dock like the HA app: the old build opened a speaker's menu from below the dock and from the strip, the new one doesn't; holds mid-screen and on the dock still work. Not yet checked in the HA app on the Pixel: needs the build installed)
- [x] 101. Announcements: start fresh after 15 minutes untouched, a default group per display, and a setting to turn it off · *Opus* (3.3.0, released 2026-12-24 from branch `3.3.0`; profile `announceClear` (0/5/15/30/60 min, 15 on new and existing displays, `cleanAnnClear()`) and `announceDefault` (a household group's id); `_annIdle()` in src/index.js runs with the idle check every 5 s and, after that long since `_lastTouch` and never mid-recording or sending, sets `announceLast` to `annIdleChoice()` (the default group's speakers minus hidden ones, or none) and drops typed text, chime and volume. Hold menu switch `ann-default` (locked); Settings → Announcements → On this display: Start fresh and Default group. test/release330.test.js; checked in the demo at 1280×800: menu switch, Settings rows, and the group ticked again after 16 idle minutes. Not on a real display)
- [x] 102. First install: does PG Dash make its own dashboard? (checked 2026-12-24, nothing to build: yes, since 2.14.1) · *Opus*
- [x] GitHub #24–#33 (3.3.0, released 2026-12-24, made outside this list, 2026-12-24; all ten answered and closed as fixed for 3.3.0): #33/#31b `lightsOn()` in src/ui/house.js skips lights hidden from their room and the Lights on tile uses it; #31a Wide Room tile chips one sideways-scrolling row, `.tt-pt` ellipsis; #32 Shades page names ellipsis; #29 Announcements talk card scrolls (Wide) or the view scrolls; #25 `.wdays` container queries drop `.lab` then `.wet`; #27 Security header counts only shown lists with status hidden, `pageLayoutRow()` gets Show hidden; #24 profile `upNextDate` (off/md/dm) in `whenText()`; #26 profile `roomsGray`; #28 `.cars` stretch (per-car rows already existed); #30 `.tt-av` faces open the person, Wide `tt-fam-w`; the mini map went to ROADMAP.md. Checked in the demo with screenshots; not on a real display. #9 and #22 (languages) stay open, on the roadmap
- [x] GitHub #34–#36 (3.4.0, released 2026-12-24, made outside this list, 2026-12-24, branch `github-34-36`): #35 tiles have places: `at` [col,row] per item (`cleanAt`), `placeTiles()`/`dropTile()` in src/core/tiles.js, `pinScreen()` and `places` in tileset.js, `_moveTile()` in index.js (placeholder `.tt-ghost`, amber `.no`), no `grid.most` cap in `tileFits`/`shownTiles`, Add a card's free places (`tile-add-cell`, `cellAt()`) and *needs 2×2* hint; #36 `tiles.indicator` labels/dots/none; #34 `_layout()` keeps the layout while the keyboard is open, tablets included. test/release340.test.js. Checked in the demo at 1280×800 (drags, swaps, a refused drop, Add a card, dots, the rename box with the window at 420 high); not yet on a real tablet.

**After 3.4.0** (added 2026-12-25 from the open GitHub issues. Normal rules: one item at a time, plan first, nothing pushed or released until you say)

- [x] 103. GitHub #38: a time zone choice per display (this device, or Home Assistant's), for the clock, greeting, day/night look, calendar, Up Next, alarms, history and hourly weather · *Opus* (3.5.0, released 2026-12-25 from branch `103-time-zone`, fast-forwarded into main; #38 answered and closed, #37 answered and left open; you chose default *Automatic* 2026-12-25. `src/core/zone.js` (`setZone`/`zoneFor`, `zHour`…`zDate`, quarter-hour offset cache); every local getter in src/ moved over by an acorn codemod, a test keeps them out; `dayOf()` for all-day dates; `_followZone()` re-anchors `_cal` days on a change. Checked in the demo `?tz=America/Los_Angeles` with the browser in New York: Home, phone, Month and Week, Settings. Not checked on a real away-from-home device)
- [x] GitHub #39 (3.6.0, made outside this list, released 2026-12-25 from main): Find a Device's *Select several* (`_findSel`, acts `find-select`/`find-pick`/`find-sel-clear`/`place-open-many`, `_placeMany()` in src/index.js, `pickRoomManySheet()` in src/ui/finder.js; on this display only) and `number`/`input_number` as room readings (`READING_KINDS` in src/core/finder.js). Phones: the Add button is also beside the search box, since `.settings-v` doesn't scroll there and the sticky bar can't stick. test/issue39.test.js. Checked in the demo at wide and phone. #39 closed; its room-picture request is #40, open: Plain or Photo (the area's picture in Home Assistant), no upload in PG Dash.
- [-] 104. GitHub #9, #22 and #37: interface languages (dropped from this list 2026-12-25: it's the roadmap's **Localization** project under *Next up*, languages included. **Rule:** any request for another language goes in ROADMAP.md's Localization entry, not on this list)

**After 3.6.0, easiest first** (added and sorted 2026-12-25, from your list; details under *105 to 111* below. Normal rules: one item at a time, plan first, nothing pushed or released until you say). **2026-12-25, you said this run is 3.7.0:** all on the branch `3.7.0`, one commit per item, `package.json` 3.7.0, test `test/release370.test.js`.

- [x] 105. Tile Home: the sports tile shows a logo or icon, not just a color · *Sonnet* (3.7.0; plan approved 2026-12-25 with the sport icons. `tlBadge()` and `tlCrest()` in src/ui/tiles.js: each side a logo or, with logos off, none or a broken one, the short name on a `--c` disc (as the Sports page's `sportsBadge`); `.tt-crest` the logos large and faint behind (static img, opacity only; one for a show, `wrestlingMark()`), else `.tt-spic` the sport's icon, hidden by `:has(img)` while a logo shows. `sportIcon()` in src/core/sports.js; new icons football, basketball, baseball, hockey, soccer. Large tiles: 76px badges, 64px score (`.tt-score>b`). No games: a faint trophy. Bye/nothing scheduled: no *vs* or opponent. Checked in the demo at 1280×800 Flat dark and light, logos on and off, and 768×1024 Synthwave with a broken logo; screenshots in ~/.cache/playwright-mcp/105-after-*.png. Not yet on a real TeamTracker install)
- [x] 106. Rooms page, Photos tiles: hide a room's name on its photo tile · *Sonnet* (3.7.0; plan approved 2026-12-25, per room. Profile `roomsNoName` (area ids, exported, cleaned to rooms that exist), hold-menu switch `room-name` (sections `rooms:*`, only with Photos and a picture; locked), `roomNameShown()` in src/ui/rooms.js: the name stays while moving tiles, and an unnamed tile keeps `aria-label`/`title`. Settings → Rooms *Names on photos* card with `room-names-all` (Undo in its toast). A room whose photo is gone gets the short tile with its name, as before (the item said large; Photos never gave plain rooms large tiles). Checked in the demo at 1280×800, 768×1024, 390×844 and 800×480: screenshots ~/.cache/playwright-mcp/106-*.png. Not on a real display)
- [x] 107. Weather: a short summary of the day, and warnings, in a day's popup (3.7.0; src/core/wxalerts.js, formats pinned in test/wxalerts.test.js; checked in the demo with made-up CAP Alerts sensors, not yet with a real warning)
- [x] 108. Tile Home: the clock tile follows the real daylight outside · *Sonnet* (3.7.0; plan approved 2026-12-25, the full sky in every theme. `daylight()` in src/core/daylight.js: phase from sun.sun's elevation (night below −5°, dawn/dusk below 7° by `rising`, else nearer sunrise or sunset), the arc from `next_rising`/`next_setting` (the one past is a day before the next), without an elevation 40 min either side, without sun.sun 6:30 to 19:30. `daySky()` in src/ui/tiles.js replaces `dayArc()` (which used fixed times): `.tt-sky <phase>` gradient, sun disc or crescent moon on its arc, a horizon glow, stars as background gradients (a 5-star layer twinkles, opacity only, `data-tfx=full` and motion on); the tile gets `sky-<phase>`, which sets its own `--ink`, `--ink2`, `--track`, `--glass-solid`. Tile effects Off keeps the plain tile. Demo `sun=day|dawn|dusk|night`. Checked in the demo at 1280×800 in Flat dark and light, Studio, Starship, Synthwave and Steampunk, each phase, and at 768×1024 stacked and the analog dial; screenshots ~/.cache/playwright-mcp/108-*.png. Not on a real tablet)
- [x] 112. GitHub #40: Tile Home room tiles can show the room's picture from Home Assistant (Plain / Photo) · *Sonnet* (3.7.0; you said decide and proceed 2026-12-25. Profile `tiles.roomPhoto` 'plain' (default) | 'photo' in `cleanTiles()`; Settings → Home Page *Room tiles* row (`tiles-set`), with Photo the *Gray when the lights are off* switch (the same `roomsGray` as the Rooms page). For 109 to reuse: `roomPicUrl()` (Home Assistant's `/original` → `/512x512`, outside https kept, nothing else) and `roomPicLayer(ctx, R)` in src/ui/tiles.js: `.tt-rph` img, lazy, under a fixed gradient scrim (`::after`, no blend; gray is a still grayscale like the Rooms page), `tt-pic` sets white ink; it takes the place of the lamp glow. A broken picture removes itself and `tt-pic`, and is remembered in `window.pgDashBadPics` so redraws don't fetch it again. Checked on your Home Assistant (read-only): area pictures are already `/512x512`, served without sign-in, `Cache-Control: public, max-age=2678400`. Demo `rphoto=1|gray|broken`. Checked in the demo at 1280×800 dark and light (small, wide, large tiles, gray, broken) and 768×1024, Settings clicked Plain/Photo; screenshots ~/.cache/playwright-mcp/112-*.png. Answer and close #40 when released. Not on a real display)
- [x] 109. Tile Home: room photos on thermostat and room temperature tiles, and a room readings tile · *Opus* (3.7.0; plan approved 2026-12-25, you chose the Room climate tile always shows its picture. `roomPhoto(ctx, rid, always)` in src/ui/tiles.js wraps 112's `roomPicLayer()` plus the gray rule; Thermostat and Room reading tiles use it with Settings → Home Page *Room photos* (was *Room tiles*, still `tiles.roomPhoto`, Plain default), the heat/cool tint class and breath stay over the picture. New card `roomclimate`, ids `rr~<area>`, sizes s/w/l, in Weather & climate, only rooms with readings: `roomReadings()` in src/core/roomclimate.js (the room's temperature `pg.temperature`, humidity `pg.humidity`, then air-quality and by-hand readings). Small: first reading large + two in words; Wide: chips `.tt-rr`; Large: a row per reading `.tt-rrl`. Tap: the room's sensor history at the first shown reading. Hold (`tileCardSheet`): History, Open the room, Readings switches `rr-show` (locked) in hide list `rr:<area>` (exported). test/release370.test.js. Checked in the demo at 1280×800 dark and light (Small, Wide, Large, with and without a picture, heating thermostat), 768×1024, the menu switch, a tap, Settings Plain/Photo; screenshots ~/.cache/playwright-mcp/109-*.png. Not on a real display)
- [x] 110. Custom photos on scene, script and automation shortcuts · *Opus* (3.7.0; you chose 2026-12-25: Home Assistant's image upload, admins only (it refuses anyone else), only the address kept. src/core/tilephotos.js (`PHOTO_DOMAINS` scene/script/automation/input_button, `cleanTilePhotos`, `tilePhotoOf` (this display's first, then the household's), `withTilePhoto`, `TILE_PHOTO_MAX` 40 each); profile `tilePhotos` (exported, synced) and household `tilePhotos` (`setTilePhotos()`); `shortcutPhoto()` in src/ui/tiles.js reuses item 112's `roomPicLayer` and scrim (`.tt-pic.tt-shot`, background icon hidden); `photoRows()` in the tile's hold menu: Add / Change photo, *Show on every display* (admin, moves it between the two), Remove photo with Undo; non-admins see who set it. index.js `_tilePhoto()` (768 px JPEG, served at 512×512), `_tilePhotoMove()`; acts in LOCKED_ACTS. Tiles only: Classic's Shortcuts card is rows. test/release370.test.js; 1112 pass. Checked in the demo at 1280×800 dark: upload through the menu, switch both ways, Remove and Undo, photo on a scene and an automation; a broken picture brings the icon back at once (fixed along the way). Phones and Mini don't use Tiles. Not yet tried on a real Home Assistant upload)
- [x] 111. Photos for lights, switches, fans and shades, and a Large / Small / Photo size for device tiles · *Opus* (3.7.0; plan approved 2026-12-25, you added Small with a round photo. Profile `deviceTiles` auto | large | small | smallphoto | photo (`cleanDeviceTiles()`: missing means a display from before, small if `roomTiles` was short, else large; `defaultProfile` auto; exported); `deviceTileSize(p, layout)` (auto: small on phone and Mini) in src/core/tilephotos.js, `deviceTiles(ctx)` {cls ' dt-s', photo(id)} in src/ui/home.js for the room popup, Home's room card, Custom Home rooms and the Shades page and card. Short tiles' CSS is now `.pg .tiles.dt-s` (was `.room-panel[data-tiles=short]`; the panel's `data-tiles` and its players are unchanged). Photos: `PHOTO_DOMAINS` + light, switch, fan, cover, `TILE_PHOTO_MAX` 100, `tilePhotoSrc()`; Classic tiles `devPic()` (`.tph` behind under a scrim, `ph-off` gray, the level a 5px bar; `.tph-r` round in `.ic`; a broken one removes itself, `pgDashBadPics`); Tile Home `devicePhoto()` on light, fan, shade and switch views (always, gray while off, `.tt-pic>.fill` a bar). `photoRows()` moved to src/ui/photorows.js (sheets.js can't import tiles.js: vehicles.js cycle) and is in `menuSheet()` for lights, fans, switches (not a washer's) and covers. Settings → Rooms *Device tiles* (Auto, Large, Small, Round, Photo). Demo `dtiles=`, `dphoto=1|broken`. test/release370.test.js; 1117 pass. Checked in the demo at 1280×800 dark (Classic Photo and Round, room popup Round, Tile Home) and light (Tile Home), 390×844 (Auto → Small popup, Settings row), 800×480 Mini (Round with a broken picture); screenshots ~/.cache/playwright-mcp/111-*.png. Not yet with a real Home Assistant upload or on a real display)

**After 3.7.0** (added 2026-12-25, from your list; details under *113 to 117* below; 120 to 124 from 117. Bug first, then easiest first. Normal rules: one item at a time, plan first, nothing pushed or released until you say)

- [x] 113. F150: Start spins on *Starting* forever and no other command works (*investigate first*: PG Dash or the integration) · *Opus* (investigated 2026-12-25, nothing built. A start from PG Dash watched live: the call reached Home Assistant and the truck reported running 33 s later. You put the first failure down to a data issue and said to disregard it. PG Dash's own hole, the *Starting…* check stopping when the card is taken off the page, is under *Found along the way*)
- [x] 114. GitHub demo: a made-up Announcements page, and every page turned on · *Sonnet* (3.7.0, demo only; plan approved 2026-12-25. Every other page already showed; Announce needs HA-nnounce, and the demo's stand-in (demo/mock-ha.js) was only on with `announce=1`. Now on unless `announce=0`, and demo/index.html seeds household `announceSets` *Downstairs* (living room TV, kitchen, office) and *Upstairs* (Mia's room, primary bedroom) on every reset, first-run setup included; a *Things to try* line. Not added: the Announcements tile to Tile Home's default tiles (it's in Add a card). test/demo.test.js. Checked in the demo at 1280×800 (a group, Text, Send: *Sent to Living Room TV and 2 more*) and 768×1024 portrait, and first-run setup has the page and groups. Screenshots ~/.cache/playwright-mcp/114-*.png. Publishes with the next push to main)
- [x] 115. First install: ask Light, Dark or Auto, then point to Settings → Appearance for more themes · *Sonnet* (3.7.0; plan approved 2026-12-25. New displays already started on Flat, Auto; now asked. Setup step `look` after `room`, before `preset` (`setupSteps()` in src/core/device.js; not on sync, upgrade or from Settings); `SETUP_LOOKS`, `setupPatch()` saves `theme`. src/ui/setup.js `LOOKS` (Auto/Dark/Light, cloudsun/moon/sun) and the hint naming Settings → Appearance. While setup is open the card shows the answer (`modeNow(this._setup?.look || p.theme, …)` in `_render()`). Step lists in followup5, followup13 and item50 tests updated; test/release370.test.js. Checked in the demo's first-run setup at 1280×800 (Dark previews at once, Finish saves `theme: 'dark'`, skin Flat), 390×844 and 800×1280; screenshots ~/.cache/playwright-mcp/115-*.png. docs/GET-TO-KNOW.md. Not on a real display)
- [x] 116. Look at the fork solacedesigns/pg-dash-next: what it changes and what's worth taking (*research, stop for a decision*) · *Opus* (findings 2026-12-25; you chose the three Media rows (item 118) and pages of Home Assistant cards made on the display (item 119))
- [x] 118. Media page, from the fork (item 116): a radio station's *Song - Artist* title split, full-screen artwork on a tap, album, label and year from the player's own attributes (credit solacedesigns) · *Opus* (3.7.0; you said go 2026-12-25. `radioTrack()` and `mediaRelease()` in src/core/model.js: radio only by `media_content_type` radio/channel or a `…://radio/`/`radio:` content id, split at the last spaced dash (a bare hyphen, as in *Jay-Z*, stays), `station` shown after *Now playing*; `release` {album, label, year} from `media_album_name`, `media_record_label`/`media_label`, `media_release_year`/`media_album_year`/`media_release_date`, no outside lookups (the fork's iTunes/MusicBrainz left out). Big player (Media page and the player popup): artwork is a button `artwork-open` → sheet `artwork` (`artworkSheet()` in src/ui/media.js), back to the player popup on close; `.bp-rel` one line with an ellipsis. Demo: the Kitchen's first two tracks carry a made-up album, label and year. test/item118.test.js; 1122 pass. Checked in the demo at 1280×800 dark, 390×844 phone and 800×480 Mini light; screenshots ~/.cache/playwright-mcp/118-*.png. Credited in CHANGELOG and README *Thanks*. Not on a real radio station or Music Assistant)
- [x] 119. Pages of Home Assistant cards, made on the display (from the fork's `custom_pages`, done our way; credit solacedesigns for the idea) · *Opus* (3.7.0; you said do it 2026-12-25. Profile `haPages` [{id `p…`, name ≤30, icon from `HA_PAGE_ICONS`, off}] (≤ `MAX_HA_PAGES` 6, exported); their cards stay in `haCards` with `page` (`cleanHaCards(v, pageIds)`: 12 for Home and 12 per page, a gone page's cards go); `homeHaCards()` now feeds Home, Tiles' list and `hasCard`. Page key `hp-<id>`: `pageEntry()`, `orderedPages()` (unplaced pages last), `hasService()` (on unless `off`), `cleanPageOrder(v, extra)`, `defaultPage` all know it. src/ui/hacards.js: `cardPageView()` (grid `minmax(min(100%,340px),1fr)`: one column on a phone, two on Mini, three at 1280; empty state; Add a card and page settings hidden under Interface lock), `ownPageSheet()` (sheet `hapage-edit`: name, icon, the `HA_PAGE_NOTES` disclaimer and the issues link when new; Delete when not), card menu on a page (section `page-ha`): Edit, Add another, Delete, Move up/down (`hacard-move`), Page settings. Acts `cpage-new/edit/icon/save/delete` (Undo restores pages, cards, order and default page), `toggle-page` flips `off`; all in LOCKED_ACTS. Settings → Layout & Pages: card *Pages of Home Assistant cards* (Open, Settings, Add a page) and a *Good to know* with the same notes. Missing custom cards: Home's existing message. Cards are built only while the page is open (hosts exist only then). Demo `cpage=1` (`view=hp-pnet`). test/item119.test.js, test/updates.test.js; 1127 pass. Checked in the demo at 1280×800 dark (page, Settings, every flow scripted: menu, move, make, icon, add a card, off/on, delete and Undo), 390×844 phone (page, new-page popup) and 800×480 Mini light; screenshots ~/.cache/playwright-mcp/119-*.png. Not on a real Home Assistant or an older WebView (the grid's `min()` needs Chromium 79+))
- [x] 117. Ideas from Dwain's Dashboard: its room layout, a Devices page, its Settings layout (*research, stop for a decision*) · *Opus* (findings 2026-12-25 under *117* below; you chose 120 to 124, the doorbell popup went to ROADMAP.md as a priority. Not wanted: the fixed room column, jumping to another room from the popup)
- [x] 120. Room popup: a setting to show the room's photo across the top, subtle, never taking over the popup · *Sonnet* (3.7.0, released on GitHub 2026-12-26; plan approved 2026-12-26, always in color, and a room without a picture looks as before. Profile `roomPopPhoto` (off, exported), Settings → Rooms *Room photo in the popup*. `roomPicUrl()`/`roomPicLayer()` moved to src/ui/roompic.js (sheets.js can't import tiles.js; the bundler allows no re-exports); its error handler also drops `rs-ph`. `roomSheet()` puts the layer in `.sheet-h.rs-ph`: out to the popup's edges (`.s-room` gets `overflow-x:hidden`, so no sideways scrolling), only as tall as the heading, a fixed scrim, white text and dark-glass buttons, the phone's grab handle kept above it, 22px below on every layout. Demo `popph=1` with `rphoto=1|broken`. test/item120.test.js; 1132 pass. Checked in the demo at 1280×800 Flat dark and light, and Studio; 768×1024, 390×844 and 800×480; a broken picture, the setting off, a room without a picture, and the Settings switch. Screenshots ~/.cache/playwright-mcp/120-*.png. Not on a real display)
- [x] 121. Find a Device: type filters, *On only* and *New devices* · *Sonnet* (3.7.0, released on GitHub 2026-12-26; you approved the plan's choices 2026-12-26, built in an Opus session. New is known from the device registry's `created_at` (seconds, 0 before HA 2024; `loadRegistries()` now keeps it): devices only, `list_for_display` has no entity dates. Profile `findSeen` (seconds, not exported, set only by **Mark all as seen**, act `find-seen` in LOCKED_ACTS); unset means the past `FIND_NEW_DAYS` 30. Pure parts in src/core/finder.js: `isOnNow()`, `newSince()`, `filterOn()`, `findFilter()`, `findKinds()` (only `SUPPORTED` kinds, so the row stays short), `newDeviceCount()`, and an `f` option on `findDevices()` (nothing typed: every match, not just what's missing) and `browseGroups()`. `findFilters()` in src/ui/finder.js, a sideways-scrolling `.find-filters` row; the Frequently Used list gives way while a filter is on. `_findF` {kinds, on, fresh} in index.js, reset with the search; acts `find-on`, `find-new`, `find-kind`, `find-fclear`. Fixed along the way: the *Checking what’s used most* state dropped Select several. Demo: Coffee Maker Plug and Washer dated 2 and 9 days ago. test/item121.test.js; 1139 pass. Checked in the demo at 1280×800, 390×844 and 800×480: New (2 devices), On only + Lights, Mark all as seen → *Nothing new since you last looked*; screenshots ~/.cache/playwright-mcp/121-*.png. Not on a real display; checked read-only on your Home Assistant that devices carry `created_at`)
- [x] Tile Home's Add a card shows entity IDs (made outside this list, asked for 2026-12-26; 3.7.0, released on GitHub 2026-12-26: `rowId()` inside each `.pick`'s text in `tileAddList()` (src/ui/tiles.js), only for cards whose id is an entity in `states`, off with `showIds`; `.pick>span>.row-id` in src/ui/styles.js puts it on its own line and wraps long IDs instead of cutting them. test/tileadd-ids.test.js. Checked in the demo `?home=tiles` at 1280×800, 768×1024 and 390×844; screenshots ~/.cache/playwright-mcp/tileadd-ids-*.png)
- [x] 122. Room popup: a room activity timeline, with a switch in Settings → Rooms to turn it off · *Opus* (3.7.0, released on GitHub 2026-12-26; plan approved 2026-12-26: on after an update too, temperature and humidity only, no button for Custom Home spaces. Profile `roomActivity` (true unless false, exported), Settings → Rooms *Room activity* (key `room-activity`). The model now keeps motion, occupancy and presence sensors per room (`R.motion`, `m.motion`; nothing else changes for them). Pure parts in src/core/roomactivity.js: `activitySpan()` (today, yesterday, 7 calendar days, in the display's time zone), `activityItems()` (the popup's shown devices and players, plus the room's locks, doors and windows, thermostats, motion and temperature/humidity sources), `activityMessages()` (one history request without attributes, one with attributes for thermostats' `hvac_action`, the logbook for all but readings), `activityEvents()` (states from before the span only set the start; in-between states dropped; motion bunched within `MOTION_BUNCH` 5 min, *Detected N times*; readings from `TEMP_STEP` 1° / `HUMIDITY_STEP` 5 %; heating or cooling runs from `HEAT_MIN` 10 min; players: Started playing / Turned on / Turned off, pause left out; who via `whoDid()`). Popup `{type: 'room-activity', room, span, more, back}` in src/ui/roomactivity.js: Today / Yesterday / 7 days, day headings, `ACTIVITY_PAGE` 40 rows then *Show more*, a failed load (Try again) and an empty span say different things. `_loadRoomActivity()` in src/index.js (cache `ra|room|span`, a minute). Button: `.rs-act` in the heading; on a phone `.rs-act-row` at the end of the panel instead, since the heading cut the room's name. Demo: a Living Room motion sensor with bursts, thermostats heating, light/fan/switch/player history and lights in the logbook (demo/mock-ha.js). test/item122.test.js; 1149 pass. Checked in the demo at 1280×800 (7 days, the heading with the room photo, Settings on/off), 390×844 (popup, the button at the end) and 800×480 Mini (Yesterday); screenshots ~/.cache/playwright-mcp/122-*.png. Checked read-only on your Home Assistant that a thermostat's history carries `hvac_action` and the logbook covers lights. Not on a real display; the 7-day load on a weak tablet isn't measured)
- [x] 123. Rooms: airing tips from CO₂, humidity and warmth · *Sonnet* (3.7.0, released on GitHub 2026-12-26, built in an Opus session; plan approved 2026-12-26, with humid judged by absolute humidity (g/m³ from temperature and RH, Magnus) rather than comparing percentages. Profile `airTips` (off, exported), Settings → Rooms *Airing tips* (key `air-tips`). src/core/airing.js: `airTip(m, R, unit)` → {kind, icon, text, short}, first that holds: stuffy (`roomCo2()`: the room's online `carbon_dioxide` air sensors in ppm, ≥ `AIR_CO2` 1200), warm (≥ `AIR_WARM` 26 °C / 79 °F, weather ≤ `AIR_COOLER` 2 °C / 4 °F cooler), humid (≥ `AIR_HUMID` 65 %, outside `absHumidity()` ≥ `AIR_DRIER` 1 g/m³ less). Outside from `outsideAir()`: the first weather entity that's not unavailable; the model now keeps its `humidity`. Popup: `.rs-tip` under the status in `.rs-title` (wraps on a phone, phone-styles.js); card: `roomCounts().tip`, a `tip` part in `roomLine()` right after what's open, kept when the line is cut, *All off* still said; card words *Stuffy/Warm/Humid: air it* (wraps on Mini). Demo `air=1` (Office CO₂ 1350, Bathroom 72 %, Leo's Room 80 °F). test/item123.test.js; 1159 pass. Checked in the demo at 1280×800 dark (cards, Bathroom popup), 390×844 light (Office popup) and 800×480 Mini (cards); screenshots ~/.cache/playwright-mcp/123-*.png. Not on a real display or a real CO₂ sensor)
- [x] 124. Rooms: a room's camera, from the room popup · *Sonnet* (3.7.0, released on GitHub 2026-12-26, built in an Opus session; plan approved 2026-12-26 with a switch, on by default. Profile `roomCamera` (true unless false, exported), Settings → Rooms *Room camera* (key `room-camera`). `roomCams(ctx, R)` in src/ui/sheets.js: the room's `R.cameras` through `arranged(p, 'cameras', …)` (Security's order and hide list), online only. `roomSheet()`: `.rs-cam` in the heading before Room activity; on a phone a `.rs-cam-row` chip (*Camera* / *N cameras*) in the end row `.rs-end-row` beside *Room activity* (phone-styles.js); not for Custom Home spaces. Act `room-cam`: one camera → `{type: 'camera', id, back: room}`; several → `{type: 'room-cams', room, back}` (`roomCamsSheet()`: names, *Live view*, IDs with showIds, no pictures), act `room-cam-pick` → camera with `back` the list, so closing steps back: camera → list → room. Not in LOCKED_ACTS (viewing changes nothing). Demo: Front Yard has two cameras, Backyard one. test/item124.test.js; 1164 pass. Checked in the demo at 1280×800 (heading, list, live view, Close and Done back to the list then the room, the stream gone after closing) and 390×844 (the end row); screenshots ~/.cache/playwright-mcp/124-*.png. Not on a real display or camera)
- [x] **3.7.0 released on GitHub 2026-12-26** from branch `item-111`, fast-forwarded into main, when you said so: items 111, 112 (GitHub #40, closed), 114, 115, 118 to 124 and the Add a card entity IDs. README *What's new in 3.7.0* and docs/GET-TO-KNOW.md updated. Not yet checked on your real displays
- [x] 3.7.1 (made outside this list, asked for 2026-12-26 on branch `3.7.1`; released on GitHub 2026-12-26): Room photo in the popup on and Device tiles **Round** (`smallphoto`) by default, once for displays saved before (profile `roomsV` 1: without it `roomPopPhoto` turns on and `deviceTiles` becomes `smallphoto` unless `photo`; later choices stand). A device's photo from its panel: holding a light, fan or shade in a room opens `lightSheet()`/`fanSheet()`/`coverSheet()`, not the hold menu, so `photoChips()` (src/ui/photorows.js, admins only, not under Interface lock, not garage doors or a washer's switch) adds Add/Change photo, Show on every display and Remove to their `sharedChips()` row. Hold menus offer photo rows for every `photoable` entity (scenes, scripts, automations, buttons). New photos go to the household (every display) unless the entity's photo was already kept to this display. Classic Home: `insidePic()` puts the Inside reading's room picture behind `.gt.in` (`gt-pic`, `gt-gray`) with `tiles.roomPhoto` 'photo' (Settings → Home Page → *Room photos*, `classicPhotoCard()` when Tiles isn't showing; Plain by default); `shortcutPic()` shows a shortcut's photo by Device tiles (`sc-r` round, `sc-pic` behind; `!important` radius beats Flat's). roompic.js's error handler also clears `gt-pic`/`sc-pic`. test/release371.test.js; item120, release370 and updates tests updated; 1171 pass. Checked in the demo at 1280×800: the Kitchen Ceiling panel upload, Classic Home's Inside photo and Round device photos (`rphoto=1&dphoto=1`), a script's hold menu photo, round and behind shortcut photos; screenshots ~/.cache/playwright-mcp/371-*.png. Not on a real display
- [x] 3.7.1, second batch (asked 2026-12-26, same branch; released on GitHub 2026-12-26): a room's All off takes its switches; appliances (fridge, freezer, ice maker, dishwasher, oven…) left out by name or ID, with Exclude / Include in All off in any room device's hold menu (profile `allOffKeep`); a room's cameras as snapshot tiles with hold menus; Announcements' Devices / Rooms (profile `annView`); no entity IDs on a room popup's sensors; the camera shortcut picker's lights with the room on the name's line; no line under the calendar choices in New event. Tests `test/release371b.test.js`.
- [x] 3.7.2 (asked 2026-12-26 on branch `3.7.2`; released on GitHub 2026-12-26): room photo choices linked (`photoLinkPatch`, marker `photoLinkV`); a phone's room popup without the icon under a photo, the name never cut off, Room activity in the heading; the Devices / Rooms bar fits its buttons; a phone turned in two steps no longer taken for the keyboard (`screenOrient`, re-measured after a turn).
- [x] 3.7.3 (asked 2026-12-26 on branch `3.7.3`; released on GitHub 2026-12-26): Check now refreshed a fork listed before PG Dash in the Marketplace (`pgDashRepo` now prefers the installed one, then power-geek-tech/pg-dash-next), rereads the update entity and waits up to 8 s.
- [x] 3.7.4 (asked 2026-12-26 on branch `3.7.4`; released on GitHub 2026-12-26): a phone's shortcuts past six in swipeable pages of `PHONE_SC_PAGE` with dots (`scPages()` in src/ui/home.js, `_scPage` kept across redraws, act `sc-page`); a phone's hidden Speakers & TVs card shown when a player is added (`_homePlayersSave()`), and `hasCard('media')` on a phone no longer needs it shown, so Add a card offers it; Classic Inside's heat/cool icon on a dark circle on photos; the demo's stand-in for Home Assistant's more-info panel (`haPanel` in demo/index.html). test/release374.test.js. Checked in the demo (phone 412×915, a CDP touch swipe; wide, Mini); not yet on the Pixel
- [x] 3.7.5 (asked 2026-12-26 on branch `3.7.5`; released on GitHub 2026-12-26): setup's photo questions (steps `photos`, `tiles`, `photoNames` after `look`; `setupPhotoPatch()` in src/core/profiles.js); profile `photoNames` (Settings → Rooms → Names on photos, Rooms and Tiles); a phone's Speakers & TVs as `playerListRow()` rows (src/ui/media.js); homeV 3 `withPhoneMedia()` shows a hidden phone media card that has players; Flat toasts use `--ink`; the photo circle 3px; demo photos in demo/scenes/ (not photos/: the local git exclude). test/release375.test.js. Checked in the demo and on a read-only snapshot of the real Home Assistant in a headless browser; not yet on the Pixel

**The order above is a suggestion, not a rule.** I may pick any item; when I don't, take the first one that isn't done. Items keep their numbers when the list is re-sorted. On 2026-12-18 it was sorted with what I marked top priority first, then quick items, then the heavier and research-first ones, with bugs before new features in each group. Then it was split by model, keeping that order. Item 14 is top priority but needs Opus, so it waits for round 2 unless I start it sooner. Items 14 to 39 came from a handoff brief on 2026-12-18 (see *Where items 14 to 39 came from* at the end). Why some items sit where they do:

- **10** comes first because the light and fan popups missing their ID is a reported bug.
- **23** comes before **24**, because 24 uses the on/off pattern 23 settles.
- **9** settles what a room card says before 3 makes some cards shorter, so the short tiles are sized for the final text.
- **10** changes the same menu as 2, and **2** comes before 5, which builds on the same "put this device here" idea.
- **29 to 32** are the Mini work, kept together. 29 and 30 both size popups, so do them one after the other.
- **4** comes before **6**, whose landscape-phone fixes must work with 4's Climate changes.
- **35** comes before **36**, which needs 35's timer sources.
- **37** is the roadmap's January 2027 *Calendar redesign*, and **38** is the roadmap's *Animated weather*.
- **7 and 8** are the biggest, so they're last. 8 builds on 7's theme format.
- **If a Sonnet item turns out harder than expected** (it goes in circles, or the cause stays unclear), stop and tell me, so I can switch that item to Opus.

## How to work through this list. Read this first.

**Do one item at a time.** Do not start the next item until I've reviewed the current one and said to go on. Do not batch items together, even small ones. If you notice something worth fixing outside the current item, add it to *Found along the way* at the bottom instead of fixing it now. For each item:

1. **Plan first.** Use plan mode, or set out the plan and wait if plan mode isn't on. Read the code the item touches, then give me a short plan: what you'll change, which files, which open questions you found, and what you'll do about each. Don't edit anything until I approve. If an item says *Stop for a decision*, stop there and wait.
2. **Build it** following the repository's rules (below). Use your todo list for the item's steps, so I can see progress.
3. **Prove it.** Add a test file named like the existing ones (for example `test/release2121.test.js` for 2.12.1), then run `npm test` and `npm run build`. Check the result in the demo (`/demo/?…` query options are in DEVELOPMENT.md) at the layouts the item affects. Serve the repository with any static server. Where the change is visual, take screenshots with `scripts/screenshots.mjs` or Playwright, look at them yourself, and tell me where they are.
4. **Finish the release locally.** Bump `version` in `package.json`, add a `CHANGELOG.md` entry in the existing plain-English voice, and update whichever guide in `docs/` the feature belongs to (and `ROADMAP.md` if it ticks something off). Update **Status** above. Then commit on a branch named for the item, including `dist/pg-dash-next.js`. **Don't push, tag or publish a GitHub release until I say so.** I test on my real displays first.
5. **Report and stop.** Tell me what changed, what you checked, anything you weren't sure about, and what's next on the list. Then wait. When I approve, I may `/clear` before the next item, so everything needed to continue has to be in this file and the commits.

If something in an item turns out to be wrong, impossible, or a bad idea once you've seen the code, say so and propose an alternative. Don't follow the item into a worse result.

### Repository rules to keep (from docs/DEVELOPMENT.md)

- **Bundler rules:** named relative imports and named exports only, no import cycles, and every top-level name unique across modules.
- **Nothing household-specific in code.** Tests and the demo use made-up houses only.
- **Everything is per display.** Renaming, moving and hiding are saved in the display's profile and never change Home Assistant. Item 2 adds the *one* deliberate exception: it's for admins only, and it needs confirmation.
- **Updates never undo anyone's setup.** A display must look and behave the same after updating until its user changes something.
- **New profile fields:** add each to `test/updates.test.js`, to `normalizeProfile()` handling, and to `PORTABLE` in `src/core/transfer.js` if it should export. Never rename or repurpose a field without reading the old form.
- **New settings:** add each to the right section in `SETTINGS_PAGES` and to `test/followup14.test.js`.
- **New service calls:** add a handler in `demo/mock-ha.js`.
- **Phone-only styles** go in `src/ui/phone-styles.js`, scoped to `.pg[data-layout=phone]`.
- **Browser floor:** Chrome/WebView 111, Safari 16.4. Don't use anything newer without saying so.
- **Safety rules stay tested:** an unanswering lock is never shown as locked; unlock, open, arm and disarm ask first unless that display switched it off; a garage, gate or door never moves on a tap; dual setpoints keep heat below cool by `setpointGap()`.
- **Motion rules for every theme:** movement stops for every `data-motion` except `on`, under an open panel and in Clock Mode, and with *Settings → Appearance → Animations* off or reduced motion. Every theme must look finished as a still picture.
- **Interface lock:** anything that changes the dashboard goes in `LOCKED_ACTS`.
- Keep the README short. Details go in the guides.
- **Code from other projects:** where an item names another project (a calendar card, a weather card, a timer card), check its license and whether it fits the bundler rules and the browser floor before copying anything. Borrowing ideas and looks is fine; copied code keeps its license notice.
- **A bug fix stays a bug fix.** Don't fold unrelated redesign or cleanup into it. Put what you notice under *Found along the way*.

---

## The list

The details are by number. The **Status** list's order is the suggested one.

### 0. Setup: point CLAUDE.md at this file

Do this before item 1, with no plan needed. Add this line near the top of `CLAUDE.md` in the repository root, creating the file if it doesn't exist:

> At the start of every session, if `PUNCH-LIST.md` exists, read it and continue from the first item in its Status list that isn't done, following its rules.

- If `CLAUDE.md` already exists, add only that line and change nothing else.
- If it exists but isn't tracked by git, leave it untracked. Otherwise, commit it.
- Mark this item done, then go straight on to planning item 1.

### 1. Make the background animation a little faster, in every theme that moves

Make each moving background about 20–25% faster. **Change only the speed.** Shapes, colors, blur, opacity, paths and keyframes stay exactly as they are.

- **Studio** (called Flat until 2.12.0): the wallpaper drift (`.blob` with `drift2` in `src/ui/styles.js`) goes from 22 s, 27 s and 31 s to about 17 s, 21 s and 24 s.
- **Steampunk:** the gears (`src/ui/steampunk-styles.js`) go from 240 s, 160 s and 100 s to 192 s, 128 s and 80 s. Keep the last two at exactly 16:10, the two lower gears' teeth, or they slip out of mesh.
- **Synthwave:** shorten the grid's `SQUARE_MS` in `src/ui/synthwave-scene.js` by the same proportion. The frame rate (`FRAME_MS`) stays as it is.
- **Flat** and **Starship** don't move, so leave them alone.

Keep every existing pause and stop rule: `data-motion` lite, still, off and static, an open sheet, Clock Mode, Animations off, and `prefers-reduced-motion`. Make sure the slow-display check still works for each theme. A faster loop shouldn't change its cost per frame, but confirm that.

*Why first:* it's tiny, and it confirms the one-item-then-stop rhythm works.

---

### 2. "Move to another room" in the press-and-hold menu

Add **Move to another room** to the existing press-and-hold menu for devices that can belong to a room. It opens one room picker.

- **By default, the move applies on this display only.** This is the existing `placed` correction that *Find a Device → Change its room* already uses (`_setChoice('placed', …)` in `src/index.js`). Reuse that, so both entry points share one sheet.
- **For Home Assistant admins** (`hass.user.is_admin`), there's a checkbox: **"Also move it in Home Assistant"**. The text under it says plainly that this changes the room in Home Assistant itself, so every dashboard, automation and voice assistant that uses rooms will see the change.
  - With the checkbox on, **confirm before applying**, with a clear "Move it in Home Assistant?" step that has Cancel and Move.
  - **Device or entity:** an entity often gets its room from its device. If the entity's device has other entities, ask which to move: *the whole device* (`config/device_registry/update`, `area_id`), which moves its N other entities too and names them, or *just this one* (`config/entity_registry/update`, `area_id`). If it has no device, update the entity.
  - After a move in Home Assistant succeeds, remove any per-display `placed` correction for that entity, so it doesn't hide the real change. If Home Assistant refuses, say so and change nothing.
- **For everyone else, there's no checkbox.** Put one quiet line in its place: *"Moving it in Home Assistant itself needs an administrator. Ask yours to do it."* Word it so it's helpful, not a warning.
- Add the new action to `LOCKED_ACTS`, and add the two registry calls to `demo/mock-ha.js`. In the demo, the user counts as an admin.

*Why here:* item 5 (the custom Home room) builds on the same "put this device here, on this display" idea, so get it settled first.

---

### 3. Rooms page: taller tiles only for rooms with photos

**First, check whether room photos exist yet.** In 2.11.0, "Photos of your rooms" is still only on the roadmap. If there's no *Use Home Assistant photo for room* option, build it first as part of this item. Read the `picture` from each area in Home Assistant's area registry, put one switch in Settings → Rooms, and have a room with no picture keep PG Dash's own tile. That's the roadmap's own description.

**Then the sizing:**

- With photos on, a room **with** a picture keeps the current large square tile, with its photo.
- A room **without** one, or every room when photos are off, gets a shorter tile (roughly half the height) with the same name, icon and counts, so more rooms fit on screen.
- Mixed rows shouldn't look ragged. Try having a photo tile span two rows of short tiles in a dense grid, so the floor stays a clean rectangle. Show me both that version and simple mixed heights, and I'll pick.
- Check every layout (wide, compact, mini, portrait and phone) and the arrange (wiggle) mode.
- The photos must load through Home Assistant with the right auth. Check how Home Assistant serves area pictures.

---

### 4. Climate on phones and mini displays: More button, draggable dial, and whole or half degrees

**4.1 A simpler card on small screens.** (This also covers item 16: on an Echo Show 5 today, a thermostat card is taller than the screen and gets split by its bottom edge. The simpler card must fit, see item 16's notes.) On the **Phone** and **Mini** layouts (including Mini's `tiny` variant, such as an Echo Show 5), each thermostat card shows the dial and its setpoint row by default. A **More** button expands the modes, the fan row and anything else below the dial. Remember open or closed per display, like the other fold states (`…Open` profile fields). Larger layouts stay as they are.

**4.2 The dial looks exactly the same.** Don't redesign it.

**4.3 Drag the setpoint knobs to change the temperature (Nest-style).** Make this work on every layout, since it's the same dial (`dial()` in `src/ui/climate.js`).

- **Freeze the scale while dragging.** The dial currently works out its min and max from the current values, so without this the scale would shift under the finger.
- Snap to the step chosen in 4.4, and clamp to the entity's `min_temp` and `max_temp`.
- Heat and cool knobs on a dual-setpoint thermostat can't cross. Keep `setpointGap()`.
- Show the new value live in the center while dragging.
- Give each knob a finger-sized hit area of about 44 px, larger than the drawn 13 px circle. Use `touch-action: none` on the knobs only, so the page still scrolls everywhere else.
- Starting a drag must cancel the card's press-and-hold timer.
- Keep the + and − buttons for precision and keyboard users. Make the knobs focusable, with arrow keys that step.
- Units: thermostats keep Home Assistant's values. Use `shownClimate()` for display.
- Unavailable or Off thermostats: no drag.

**Wait 0.9 seconds before sending, the same as + and −.** (Decided 2026-12-14; this was 5 seconds.)

- Send **one** `climate.set_temperature` 0.9 seconds after the finger lifts, not at the moment of release and not on every move. Nothing sends while the finger is down. Another drag or a tap on + or − within that time restarts the wait. Share the existing timer (`bump` in `src/index.js`) if it fits.
- While it waits, the dial and setpoint row show the new value with a subtle "about to send" cue. Incoming Home Assistant updates for that thermostat must not snap the knob back.
- Never lose a change. If the user leaves the page, the display goes to Clock Mode, the screen is hidden, or the card is removed, send at once.
- + and − keep today's behavior: they gather taps and send once, 0.9 seconds after the last one.

**4.4 New setting: whole or half degrees.** Add it to Settings → Climate & Weather. My suggested wording:

> **Temperature steps**: *Automatic* · *Whole degrees (68°)* · *Half degrees (67.5°)*
> "How thermostats show their temperature and setting, and how far one tap or drag step moves it."

- *Automatic* is the default and keeps today's behavior, so updates change nothing. It follows the thermostat's own `target_temp_step`.
- *Whole degrees* shows and steps by 1. *Half degrees* shows and steps by 0.5.
- If a thermostat only accepts whole degrees, *Half degrees* falls back to 1 for that thermostat, and the setting says so. Don't send values it would reject.
- It's per display, like the other formats.
- Tell me whether you think room readings on Climate should follow this setting too, before doing it.

---

### 5. Custom Home room: a canvas the user names and fills

Today a display with no Home room shows *Around the house* or *Speakers & TVs* in the room card's place (`houseSection()` in `src/ui/home.js`).

**Choosing it**

- In setup and Settings, the *None* room choice becomes **Custom (no single room)**, with the subtitle "Pick devices from any room". Update the setup text in `src/ui/setup.js`.
- **Choosing Custom shows a text field for the name**, in setup and in Settings: "What should this be called?". Examples in the placeholder could be *Garden*, *Doors* or *At a glance*. The name can be changed later, in Settings and from the card's press-and-hold menu.

**On Home**

- The card looks like it does for a real room. The eyebrow still says **This room**, and the custom name shows under it, where a room's name would (for example *Kitchen*).
- The card is a blank canvas the user fills:
  - It keeps **Add a speaker or TV** (the current players block).
  - It adds **Add devices**, which lists lights, fans, switches, covers (shades and blinds), locks, door and window contacts, and garage doors from anywhere in the house. It has a search and filters by kind, and should reuse Find a Device's search where possible.
- **This only changes the This room card.** Around the house and every other Home card still appear and work as they do now.
- **Phones get it too.**

**How to build it**

- Model it as a virtual room for this display, so the existing tile rendering, rename, hide, move/arrange, *All off* (lights and fans) and the room panel all work unchanged. Store the name and the chosen entity list in the profile.
- **Safety rules apply.** Locks ask before unlocking, garage doors never move on a tap, and contacts are status only.
- **Existing displays with no Home room must look the same after the update** until someone names the space or adds devices. Propose how in your plan.
- Build it so a later version could have several named sections. This partly delivers the roadmap's "Home sections you name and fill yourself".

**Roadmap only, don't build it.** While updating the docs for this item, add this to `ROADMAP.md` under *Later*: **Add a room from PG Dash.** Settings → *Add a room*, with a checkbox for admins to create it in Home Assistant too.

---

### 6. Landscape phones: a live session, with my phone

**Do this one with me present.** My phone is a **Pixel 11 Pro**. The Android tools are installed on this laptop, and the phone should already be reachable over **wireless adb**.

- **Connect.** Start with `adb devices`. If the phone isn't listed, ask me to check Wireless debugging on the phone, and use `adb connect` or `adb pair` with what it shows. Don't change any setting on the phone without asking.
- **Look.** Ask me to open PG Dash and turn the phone sideways. Then take screenshots yourself with `adb exec-out screencap -p > tmp/phone/<name>.png` and look at them. Keep `tmp/` out of commits.
- **Inspect.** If the PG Dash page is debuggable in the Companion app's WebView, forward its DevTools socket (`adb shell cat /proc/net/unix | grep devtools`, then `adb forward tcp:9222 localabstract:<socket>`). Read the live `data-layout`, the card's size and the safe-area insets from there. If it isn't debuggable, use screenshots plus PG Dash's Settings → About, which shows the layout, screen size and browser.
- **Try it.** You can test portrait and landscape yourself with `adb shell settings put system user_rotation 1` (with auto-rotate off). Put my rotation settings back the way they were when you finish.

**Background, before we look:** `autoLayout()` in `src/core/layout.js` already sends any landscape screen under 560 px tall to **Mini**, the Echo Show 5 layout, and to its `tiny` variant under 400 px. So a landscape phone should get Mini or tiny unless its profile has the layout forced to Phone. Reproduce my phone's size in the demo too (`layout=auto` and `layout=phone`), so you can try fixes without me.

**Goal:** a phone turned sideways should feel like a deliberate compact smart display, like an Echo Show 5, not the portrait phone layout stretched.

- Handle safe areas and notches (`env(safe-area-inset-*)`), browser chrome taking height, and the phone's pages and *More* menu.
- Tune `tiny` for about 330–400 px of height: density, what Home shows, and where navigation sits.
- The Climate changes from item 4 must work here.

Propose fixes from what we actually see, check them on my phone again, then finish the item.

---

### 7. Themes: built in, with large ones in their own file (revised 2026-12-19)

**What changed:** the original item 7 was a Theme Marketplace (browse, install and remove themes per display, stored in IndexedDB, refreshed after updates). Research in 7A (`docs/THEME-FILES.md`) found that the themes would ship in the release beside the main file anyway, so installing and removing them gains nothing. **The marketplace is dropped.** Every theme is in the theme picker for every display, as today. Studio stays built in, since every other theme draws over it.

What's still worth doing is keeping the main file small as themes get pictures. The three current themes are about 9 KB gzipped of 306 KB, too little to move. A theme with WebP or detailed SVG art is 50 to 300 KB, and 15 of them built in would add 1 to 3 MB that every display parses on every load.

**The rule** (in DEVELOPMENT.md → Themes): a theme that's only styles, under about 10 KB gzipped, stays in the main file. A theme with pictures, or anything bigger, goes in its own file.

**7C. Load large themes from their own file.** Build this with the first theme that needs it, then stop.

- The theme lives in `themes/<id>/` (styles plus pictures). The build turns it into `dist/pg-dash-theme-<id>.json`, released with the main file, so a theme always matches the PG Dash it runs with.
- The theme picker's name, note and small drawing stay built in, so the picker never needs to download anything.
- Choosing the theme fetches the file from beside the main file (`new URL(…, SCRIPT_URL)`) and lets the browser's own cache keep it. There's no install step, no IndexedDB and nothing to remove.
- While it loads, or if it can't load, the display shows Flat with a short note and **Retry**. Never silently.
- **First confirm** with a test release that the Home Assistant Marketplace copies the JSON files from `dist/`. Its docs say non-JS files in `dist/` are installed, but not whether the release's own asset wins. That test needs Anthony to install it. If it doesn't copy them, fall back to jsDelivr at the release tag (`cdn.jsdelivr.net/gh/power-geek-tech/pg-dash-next@v<version>/dist/…`, which allows CORS; GitHub release assets don't), and add the README privacy asterisk from `docs/THEME-FILES.md`.
- Theme files hold styles and pictures only, no script. Motion that needs code (Synthwave's grid, particles for snow, leaves or confetti) stays in the core and is turned on by the theme.
- Motion rules are applied by the core to the theme's `.ambient` layer and `.fx` elements, so a theme can't forget them. Add a test that checks every theme in `themes/` (scoping, no `@import` or outside `url()`, looping animations only on `.ambient` or `.fx`).
- The demo's `skin=` option keeps working, since the demo serves `dist/`.

---

### 8. Theme generation: new themes, scheduling and the birthday overlay

Build all of this **one sub-item at a time, stopping after each** like the main list: 8a → 8b → 8c → 8d, then one theme per round in 8e.

Every theme and overlay here is built in, following item 7's rule: styles-only themes in the main file, themes with pictures in their own file (7C). Its own settings live in **Settings → Appearance**, in a section that shows while the theme is chosen. Every one must look finished as a still picture, keep sizes and layouts unchanged, obey the motion rules, and come with a screenshot of Home from the demo (`scripts/screenshots.mjs`).

**8a. Theme scheduling** (this one is core, in Settings → Appearance). Users set up seasonal behavior once.

- Rules are a recurring date range plus a theme, for example *Christmas, Dec 1–Dec 31*. Ranges can wrap the year (Dec 15–Jan 5). Also support "nth weekday of a month" for holidays like Thanksgiving.
- Rules are in priority order, top wins. Outside every rule, the display uses its normal theme.
- Any theme can be scheduled.
- The example to support: Christmas Dec 1–31, then Winter until a date I choose.
- Changes happen at local midnight (Home Assistant's time zone) without a reload. Use the existing clock and time helpers.
- Schedules are probably per display, like the theme itself. If you think a household-wide schedule is worth it, propose it.
- Optional, if it's cheap: *Follow a Home Assistant helper*, where an `input_select` chooses the theme, so automations can drive it.

**8b. Seasonal themes:** Christmas, Halloween, Spring, Summer, Fall and Winter. Each is a **variant of Flat** that keeps Flat's light and dark modes, with a seasonal palette, a wallpaper layer, and **simple festive animation**. Flat has no wallpaper of its own since 2.12.0 (it hides the shared `.blob` layer), so each theme brings its own:

- **Christmas:** a string of lights around the screen's border that twinkle gently. Snow is optional.
- **Halloween:** something like drifting fog, the odd bat crossing, or a flickering jack-o'-lantern glow.
- **Spring:** drifting blossom petals.
- **Summer:** a warm sun shimmer by day, and fireflies in dark mode.
- **Fall:** falling leaves.
- **Winter:** *outdoor* winter, with a snowy landscape and falling snow.

Keep it gentle: decoration at the edges and behind the cards, never over controls or text. Use your judgment on the details. Each theme can offer settings such as animation on or off, or light colors.

**8c. Birthday overlay.** This is an **overlay that sits on top of whatever theme is showing**, not a full theme, so it works with any theme and with schedules.

- **The look:** a birthday party. Ribbons and streamers along the top, balloons in fun colors at the edges (drifting gently if animations are on), and a **"Happy Birthday" pennant banner with the person's name**, plus their photo. Add a brief confetti burst when the display wakes or Home opens, if it fits. Be creative, but keep the controls usable and readable.
- **Who:** recipients are a list. Each one is either a Home Assistant **person**, using their name and `entity_picture`, or a **typed name**, with an optional photo. That covers pets and anyone not in Home Assistant. For the photo, check Home Assistant's image upload, which it uses for person and area pictures, rather than storing images in the profile.
- **When:** each recipient has a date, an optional birth year (to show "turns 8"), and how long to celebrate: *the day*, *the weekend*, or *the week*. Optionally, import dates from a Home Assistant calendar named something like "Birthdays".
- **Settings:** a Birthday section in Settings → Appearance. It's per display, unless you propose sharing the recipient list with the household's other displays.

**8d. Theme naming and assets: rules for every theme.** Agree these with me before 8e.

- No franchise names, logos, characters, ships, helmets, fonts, sounds or quotes. The names should be original, but clearly evoke what they're inspired by. Use one consistent scheme. These are suggestions, so improve them:
  - Matrix-inspired: **Data Rain**
  - Anime-style: **Sakura City**
  - Nautical / beach house: **Beach House**
  - Mountain house: **Mountain Lodge**
  - Ski house: **Ski Chalet**. This is a *home* style, cozy and indoors: wood, a fireplace glow, a window onto the slopes. It's different from the outdoor Winter theme in 8b.
  - Star Wars-inspired: **Hyperspace**
  - Power Rangers-inspired: **Command Center**. Avoid "Morphin'", which is the franchise's own distinctive word.
  - Godzilla-inspired: **Kaiju Alert**
- Pack descriptions say things like "90s team-hero TV" or "space-opera dogfights", not the franchise name.
- **All art is original** (SVG or CSS made for PG Dash) or properly licensed with the license recorded with the theme. I don't have rights to any franchise imagery, so none goes in. Starship already works this way (an original take on a familiar look), so follow its lead.

**8e. Inspired themes, one per round:** Data Rain, Sakura City, Beach House, Mountain Lodge, Ski Chalet, Hyperspace, Command Center, then Kaiju Alert last.

For **Kaiju Alert**, the direction is modern Japanese disaster film, Shin Godzilla in *tone*, not a dinosaur skin:

- Government emergency-broadcast and crisis-room styling: J-Alert-style warning bars, red and amber alert typography, and bilingual-looking labels made from original text.
- Evacuation-map grids, an ash-gray sky, power lines and city skyline silhouettes.
- A distant, **original** creature silhouette in haze with a faint internal glow. It must not resemble Godzilla's specific design (no copied dorsal-plate pattern, head or tail shape).
- Optional slow motion effects: drifting ash, a flickering alert bar.

---

### 9. Rooms page: what each room card says

Today `roomCard()` in `src/ui/rooms.js` shows "3 of 7 lights on", "Lights off" or "No lights", then fans on, *Playing* and offline.

- **Lights:** show only how many are on, as "3 lights on" or "1 light on". Drop the total.
- **A room with no lights never says "No lights".** The card shows what the room does have, or nothing.
- **Switches:** add "2 switches on" or "1 switch on".
  - Count switch devices (kind `switch`) that this display shows in that room.
  - Hidden ones don't count, so someone can hide an always-on plug (a fridge, the network gear) to stop it being counted. Say that in the guide.
  - Scripts, scenes and helpers don't count.
- **Doors:** when a door contact in the room is open, show the open-door icon (`dooropen`) and "Door open", or "2 doors open".
  - Use the room's openings (kind `opening`) whose `where` is `outside` or `inside`.
  - Use Security's colors: red for a way into the house, amber for an inside door.
  - Offline contacts don't show here. Security already covers them.
- **In your plan, propose** whether open windows ("Window open") and an open garage door in the room should show too. My lean is yes, using the same rules.
- **Order on the card:** door open first, then lights, fans, switches, *Playing*, offline.
- **When nothing is on or open,** propose what to show. My suggestion: "All off" for a room that has lights, fans or switches, and nothing for a room that has none of those. The temperature still shows either way.
- **It has to fit the card,** including item 3's shorter tiles. Use at most two lines. If it still doesn't fit, keep door open and lights, and fold the rest into "+2 more".
- The lit glow stays tied to lights only.
- The page subtitle ("5 lights on in 3 rooms") and floor headings ("5 on") count lights only. Say in your plan whether they should count switches too.

**From the code (2.12.1):**

- `roomCounts()` calls `roomDeviceIds()` (`src/ui/home.js`) without its `all` argument, which leaves out every switch not added to the room by hand. `roomSheet()` in `src/ui/sheets.js` passes `true` and already counts "2 switches on", so match it.
- Rooms don't list their door contacts. They're in `m.openings`, and each one has a `room`. Security's colors are in `openingRow()` in `src/ui/security.js`.
- There's no separate Rooms guide. `docs/CUSTOMIZE.md` is the closest place for the note about hiding a plug.

---

### 10. Entity ID at the bottom of the press-and-hold menu

The goal is to identify a device quickly when troubleshooting.

- **At the very bottom of the press-and-hold popup** (`menuSheet()` in `src/ui/sheets.js`), show the item's real Home Assistant entity ID, for example `light.kitchen_island`.
  - Show the real ID even when the item has a name of its own on this display.
  - Center it, in small text, in the same faint color as the popup's hint text (`.hint`). It should be easy to read but not stand out.
  - Show it in the interface-lock version of the menu too.
- **For a room's menu,** show its area ID (for example "area: kitchen"). For an item PG Dash combines from several (such as a duplicated speaker), show the ID its controls use.
- **Where a popup lists several devices as rows to choose from,** show each row's own entity ID at the right end of that row, in the same faint color. I believe thermostats do this, and the room panel lists its lights and fans.
  - Find every popup like this and list them in your plan.
  - I'll confirm which ones get it.
- **Suggestions, include them unless you see a problem:**
  - Make the ID selectable, and let a tap copy it with a brief "Copied". The clipboard needs https, so fall back to selecting the text.
  - Add a setting, **Show entity IDs in menus**, in the most fitting Settings section. On by default.
- Check that it doesn't push the menu past the screen on Mini, `tiny` and phones.

**From the code (2.12.1):**

- `copyText()` in `src/index.js` already copies on plain http too, so selecting the text is only needed if that also fails.
- The menu's subtitle already shows the ID for an item with no room. Don't show it twice.
- The room panel (`roomSheet()`) draws lights and fans as tiles, not rows; only its sensors and players are rows. No popup that lists thermostats as rows turned up. To check: choosing a room's sensor (`room-sensor`), *Volume from*, grouping speakers, the speaker and TV lists, and the shortcut picker (`_renderSheet()` in `src/index.js` lists every popup).

**Done in 2.12.3:** the ID line at the bottom of `menuSheet()` (`menuIdLine()`, class `.menu-id`, both menus), tap to copy (`copy-id` in `_act()`, toast "Copied", selects the text if no clipboard works), and the setting `showIds` (Settings → This Device → Touch and lock, on by default). With it on, an item with no room says "No room" in the subtitle instead of its ID. Test: `test/release2123.test.js`.

**Still open: IDs at the right end of list rows.** Popups that list devices as rows, for me to pick from:
1. The room panel's sensor and player rows (`roomSheet()`, `src/ui/sheets.js`)
2. A room's temperature or humidity sensor choice (`roomSensorSheet()`, `src/ui/finder.js`)
3. *Volume from* (`volumeFromSheet()`, `src/ui/player.js`)
4. Grouping speakers (`groupSheet()`, `src/ui/player.js`)
5. Choosing a speaker or TV (`playerPickerSheet()`, `src/ui/player.js`)
6. The full speaker and TV list (`addPlayersList()`, `src/ui/playerlist.js`)
7. The shortcut picker (`pickerList()`, `src/ui/sheets.js`)
8. Find a Device's results (`findList()`, `src/ui/finder.js`)
9. Outside and Inside sources on Home (`sourceSheet()`, `src/ui/home.js`)
10. Hidden items (`hiddenSheet()`, `src/ui/arrange.js`)

The player info popup (`playerInfoSheet()`) already shows each copy's ID.

**Added 2026-12-18, from the handoff brief:**

- **Bug: the light popup has no ID.** Press and hold a light in a room and you get `lightSheet()` (and for a fan, `fanSheet()`) in `src/ui/sheets.js`, not `menuSheet()`. Those two never got `menuIdLine()`. Add it at the bottom of both, with the same `showIds` setting. Check `coverSheet()` and any other popup that acts on one item too.
**Done in 2.13.1:** the ID line at the bottom of `lightSheet()`, `fanSheet()` and `coverSheet()` (option `ids`), `contactSheet()` and `historySheet()`. Row IDs come from `rowId()` in `src/ui/html.js` (`<small class="row-id">`, faint, cut short at the right end; their own line under the name on phone, Mini and `tiny`). They're in lists 1 (the sensor rows only), 2, 3, 4, 5, 7 (lights only; the rest already showed their ID), 8, 9 (real entities only) and 10 (and Settings' hidden lists). List 6 already showed IDs. They're read-only, because rows are buttons already. Left out: the room panel's player rows (full player controls, and holding one shows the ID), and the person and weather popups (the user's call). `menuIdLine()` moved to `html.js`. Test: `test/release2131.test.js`.

- **The list rows: my answer is "every applicable popup".** The brief asks for the ID wherever a dashboard item is managed or acted on, so that means all ten lists above. In the plan, say if any of them shouldn't get it (for example, if it makes a row too crowded on a phone), and list any popup the audit finds that isn't on the list.

---

### 11. Skip the tutorial

- On the first-run Dashboard Tutorial (`src/ui/lesson.js`), add a small plain-text link, **Skip tutorial**, on every step.
  - Center it below the step's buttons, in link style (`linkbtn`), so it doesn't compete with *Next*.
- It goes straight to the dashboard and does what finishing does (`lesson-done` in `src/index.js` sets `learned`), so the tutorial doesn't come back.
- Next to the link, say briefly that the tutorial is always in Settings for later.
- **Only the tutorial can be skipped.** The device setup questions still run, because they choose this display's layout. If you think part of setup should be skippable too, say so in your plan.
- When the tutorial is reopened from Settings (`again` in its state) it already has a *Close* button, so don't add Skip there.

---

### 12. Climate: the Fan label beside its switch

On the thermostat card, the fan row (`.fanrow` in `src/ui/styles.js`, built in `thermostatCard()` in `src/ui/climate.js`) uses `justify-content: space-between`. That puts "Fan" at the far left and the Auto/On switch at the far right.

- Bring the label and the switch together. Choose the best layout, for example grouping them and centering them under the dial, lined up with the mode buttons above.
- Check every layout, Flat in dark and light, the other themes, and thermostats with 2, 3 and 4 fan modes (the row shows only for those).
- Remember that item 4 will move this row under *More* on phones and Mini.

---

### 13. Security: tap a lock, door or window for its history

Today the rows in Security's lists (locks and garage, outside doors and windows, inside doors) only respond to their buttons and to press-and-hold. *History & details* in the hold menu opens Home Assistant's own more-info.

- Tapping a row anywhere except its Lock, Unlock, Open or Close button opens a PG Dash history popup for that device.
- **A tap on the row must never lock, unlock, open or close anything.** The buttons keep their behavior and confirmations. Hold still opens the menu, and arrange mode still drags.
- **These devices are open or closed rather than numbers,** so I don't think a line graph is the best fit. My suggestion:
  - A summary at the top, such as "Opened 6 times today · longest 14 min".
  - A timeline bar for the chosen time span: green for closed or locked, amber or red for open or unlocked, gray for offline.
  - A list of changes, newest first, such as "Opened 7:42 pm · open for 3 min" and "Unlocked 6:10 pm · by Keypad".
  - Show who or what made each change when Home Assistant knows it (the logbook's user, or a lock's `changed_by`). If you'd present it another way, propose it.
- Reuse what `src/ui/history.js` and `src/core/history.js` already do for sensor history: the time spans, the fetching and the plain-SVG drawing, with no chart library. Ask Home Assistant only for this one device and time span.
- Keep a link to Home Assistant's own more-info (the existing *History & details*) inside the popup.
- I think the safety list (smoke, leak) and garage doors should open the same popup. Say in your plan if you agree.
- Check it on Mini and phones.

**From the code (2.12.1):**

- The rows are `lockRow()`, `garageRow()` and `openingRow()` in `src/ui/security.js`. An offline or jammed lock has a *View* button, which keeps its behavior too.
- The sensor history only handles numbers: `parseHistory()` turns any other state into a gap, and `historyMessage()` asks for no attributes, so `changed_by` doesn't arrive. `_loadHistory()` in `src/index.js` and the popup itself are tied to a room's sensors. Expect to share the time spans and caching, with a parser for states beside the one for numbers.
- *Who did it* needs a logbook request, which PG Dash doesn't make yet. Add it to `demo/mock-ha.js`, whose made-up history is also numbers only.

---

### 14. Phones sometimes load an old version of PG Dash (top priority)

**What I see:** on my phone, PG Dash sometimes goes back from the latest release to an old version. Reloading Settings a few times, or clearing the app's or browser's cache, brings the new one back for a while, but it keeps happening at random.

- **Fix the cause for good.** Clearing caches by hand is not a fix.
- **Look at every layer:** Home Assistant's service worker and its cache, the browser's or Companion app's own cache, the cache headers on `/local` and `/hacsfiles`, the URL the resource is loaded from (does it change with each version, for example HACS's `?hacstag=`?), and whether two different URLs for the same file can each keep their own copy.
- **From the code (2.13.0):** `freshenScript()` in `src/core/refresh.js` (*Refresh Dashboard*) already deletes the stored copy and fetches a fresh one, and its header comment explains the caching (`/local` is cached for a month, and the service worker keeps a day's copy). The fix probably belongs in how the file is loaded or checked on every start, not only when someone taps Refresh.
- Consider having PG Dash notice that it's older than what Home Assistant has, and refresh itself once at a quiet moment. Item 7.6's automatic reload is related, so don't build the same thing twice.
- **Prove it:** document the cause, the fix and how versions are kept from coming back. Test it with repeated fresh loads and return visits on a phone after a release.

---

### 15. Review someone else's version of PG Dash (dropped)

Dropped on 2026-12-18. I don't need it.

---

### 16. Climate: the bottom of the thermostat cards is cut off (folded into item 4)

**Folded into item 4 on 2026-12-18.** The page scrolls, so nothing is broken. Item 4.1's simpler Mini card, with the dial and setpoint row and a **More** button, makes the card fit the screen. When doing item 4, check that a Mini display such as an Echo Show 5 (960 × 480) shows each whole card without scrolling, with two thermostats side by side. The notes below are kept for that.

The bottom of the Climate page's thermostat cards is cut off, so the controls and status at the bottom can't be seen or used. **The photo** (taken 2026-12-16) is kept outside the repo, in `../pg-dash-notes/evidence/item16-climate-cut-off-echo-show-5.jpg`, because it shows my home. Don't commit it. What it shows:

- An **Echo Show 5** (960 × 480) in the **Mini** layout, with the side navigation and the Studio theme.
- **Two thermostats** side by side (*Downstairs* and *Upstairs*), each showing its name, humidity, the dial (*Fan running*, the temperature, *Heat to 64°*) and the *Heat to* row with − and +.
- **Both cards stop at the bottom edge of the screen, just under the *Heat to* row.** Everything under it is cut off: the mode buttons, and the fan row.
- **The page does scroll** (I checked on 2026-12-18), so nothing is out of reach. The problem is that a thermostat card is taller than the Mini screen, so its controls are split by the screen's bottom edge, and at first sight the card looks broken.

- Check the sizing, overflow and scrolling of the Climate page and its cards.
- Test with one, two, three and more thermostats, on every layout, in Flat dark and light.

---

### 17. Climate: thermostat names don't fill in on a friend's install

On a friend's Home Assistant, thermostat cards don't show their names automatically.

- **Their log** is kept on this laptop outside the repo, in `../pg-dash-notes/evidence/`, because it has their account and device details in it. Never commit it. I read it on 2026-12-18. It has warnings from other integrations, and nothing from PG Dash or about thermostats, so it doesn't show the cause.
- Follow how a thermostat gets its name in PG Dash: the device and entity registries, `friendly_name`, the device's name and any per-display name (`src/core/names.js`, and the climate part of `src/core/model.js`). Find which case leaves it empty. Likely suspects are an entity with no `friendly_name`, an entity whose name is only its device's name, and a thermostat with no device.
- Show the proper Home Assistant name, with a sensible fallback only when there truly isn't one.
- Add the case to the test fixture. If you need details from their install (the thermostat's integration, and what the registries say about it), tell me exactly what to ask them.
- Make sure my own Climate page doesn't change.

---

### 18. Security shows only 5 cameras

The Security page shows 5 cameras, but Home Assistant has more.

- **From the code (2.13.0):** nothing sets a limit of 5. `pickCameras()` in `src/core/model.js` drops a wall display's own front camera (any camera on a device that also has a `camera.*_screenshot`), and a camera's low-resolution channel when that camera has another one. Check those two rules first, then hidden items, the page layout, and anything that fails to render.
- List the camera entities in Home Assistant and compare them with what Security shows. Fix the cause, and say how many show afterwards.
- If the missing cameras turn out to be deliberately dropped (for example, as duplicates of the same camera), tell me rather than changing the rule.

---

### 19. Mini: "outside" and "inside" above the two temperatures

On the Mini layout's compact temperatures, put a small **outside** label above the outdoor temperature and **inside** above the indoor one, so the two can't be confused. Match the size and color of the other small labels. Check `tiny` too, and say if the phone's version would benefit as well.

---

### 20. Settings → Pages and Rooms: the first item becomes Devices only, at the bottom

The first item in the list combines Pages, Rooms and Devices. That repeats the separate switches for Pages and Rooms right below it.

- **What I'd like:** make that item **Devices** only, and move it to the bottom of the list.
- If you think a different arrangement would work better, propose it and wait. Don't choose it on your own.
- Updates mustn't change what a display shows.

---

### 21. Clock Mode: a setting to close it with a tap anywhere

Add a setting to Clock Mode: **Tap anywhere to close**.

- Taps on the quick-action buttons must still do their action and must never close Clock Mode. Define the area that doesn't close it clearly, and test it.
- **From the code (2.13.0):** today, tapping the clock *shows* the quick actions (Settings → Clock Mode → Quick actions says "tap the clock to show them"). In your plan, say how the two fit together, for example the first tap shows the actions and a tap outside them closes, and ask me before choosing.
- Off by default, so updates change nothing.

---

### 22. Clock Mode: whose calendar each event is from

Clock Mode's calendar doesn't show whose calendar an event belongs to. Add a small, clear marker, such as the person's or calendar's name, a photo, a color dot, or a mix. It must be readable in the compact widget and tell several household calendars apart. Propose the look in your plan. Item 37 may use the same marker on the Calendar page, so keep it reusable.

---

### 23. One clear on/off pattern for settings in press-and-hold menus

The press-and-hold menus show yes/no settings in different ways. **The example:** a camera's menu says *Show live view* and, separately, *Snapshot is on this display*, so it isn't obvious which one is active.

- Choose one pattern, for example a row with a switch that shows its state, like the ones in Settings, and use it in every press-and-hold menu that has one of these settings.
- List each menu and setting it changes in your plan.
- The menus' *actions* (Rename, Move, Hide) stay as they are. This is only for settings that are on or off.

---

### 24. Cameras: live or snapshot, in Settings too

2.13.0 added *Show live view* and *Show snapshot* to a camera's press-and-hold menu (`liveCameras` in the profile). To finish it:

- Use item 23's pattern in the menu.
- Add the same choice in Settings, for example a list of the cameras with a live/snapshot switch for each, in the section that fits best.
- The card must make it clear which mode it's in. It already shows *LIVE* or the time.

---

### 25. Cameras: *Change device* in the press-and-hold menu

Add **Change device** to a camera's press-and-hold menu. It opens a list of Home Assistant's cameras, and the one chosen replaces the camera in that spot.

- The list makes clear which camera is in that spot now.
- It's saved per display. Only that spot changes and refreshes, and the other camera cards are untouched.
- Decide in your plan what happens to the camera that was replaced (does it go back to the list of cameras, or get hidden?), and what *Change device* means for a camera that's in more than one place.
- Add the action to `LOCKED_ACTS`.

---

### 26. Light sliders in the accent color, with the bulb's real color still shown

Add an option for light sliders to use the accent color chosen in Appearance.

- With it on, a color bulb still shows its real color somewhere small and clear. My suggestion is the pencil (edit) icon, or something equally compact. The slider's accent color must not hide what color the bulb is.
- Off by default, so updates change nothing. Check every theme, and dark and light.

---

### 27. Phones: the Around the house cards sometimes overlap

On a phone, the top card in *Around the house* sometimes overlaps the middle one.

- Try every variable: screen sizes, portrait and landscape, long and short text, which cards show and in what order, themes, and the state changing while the page is open (a card appearing or growing).
- Find the cause. It's probably a height worked out once, or a fixed height that content outgrows. Fix it so the cards never overlap.
- Check the whole section stays stable on phones afterwards.

---

### 28. iOS: a Wyze camera's thumbnail doesn't show its snapshot (dropped)

Dropped on 2026-12-18. Wyze cameras don't provide a snapshot in Home Assistant itself, so it isn't a PG Dash problem. Tapping the camera for live video still works.

---

### 29. Mini: popups sized for the small screen

On the Mini layout, popups take up nearly the whole screen. Size them for the Mini screen: still readable and easy to use, with enough of the page showing around them. Check `tiny`, and every kind of popup.

---

### 30. Press-and-hold menus: dead space and scale, on every layout

Go through the press-and-hold menus and their submenus on every layout. Tidy the extra empty space and the uneven sizes, so they're compact and readable without feeling cramped, especially on small screens. Item 29 sizes popups on Mini, so do these two together and check one doesn't undo the other. Take before and after screenshots.

---

### 31. Mini: room cards without the dead space

On Mini, room cards have a lot of unused space. Tighten them so more rooms fit on screen, without making them harder to read or tap. Item 3 also resizes Rooms tiles, so say in your plan how the two fit.

---

### 32. Mini: Security shows more than one camera

Rework Security on Mini so more than one camera shows.

- **My preferred starting point:** two cameras side by side across the top, the other cameras under them, then the locks, and the doors and windows below.
- Check it on Mini and `tiny`, and with 1, 2, 3 and many cameras, and propose changes if it doesn't work in practice.

---

### 33. Home: media player cards with a power button and the full player

- When a media player is on, show a **power button** that turns it off. Only show it when turning off makes sense for that device and its state.
- Open the full player for **that** device, with more controls. To avoid opening it by accident, the whole card doesn't have to be the button: the album art and/or the title could be. Pick the clearest, most reliable target after looking at the card, and say why.
- The full player must be the one for the card that was tapped.

---

### 34. Flat: more color than black and white

Flat today is neutral surfaces with one accent (`src/ui/flat-styles.js`). Give it more intentional color, for more variety, clearer hierarchy, and telling states and kinds of devices apart, without making it busy or losing the clean flat look.

- Propose a palette and where each color goes, with screenshots of a few pages in dark and light, and wait for my pick before building it.
- If it changes how existing displays look, it needs to be a choice in Appearance, since updates never undo anyone's setup.

**Proposal (2026-12-18, waiting for a pick).** A new choice in *Appearance* for Flat: **Color: Neutral / By kind**. Neutral is today's look and stays the default. *By kind* gives each page and each kind of device one hue, used only on icons, the current page's pill and a thin edge, never as a background wash, so surfaces stay flat and neutral:

| Kind | Dark | Light | Where it shows |
|---|---|---|---|
| Home | blue (the accent) | deep blue | nav icon |
| Rooms, lights | amber (`--lit`) | deep amber | nav icon, room icons, floor-heading dot, lights (as today) |
| Climate | orange / sky (heat / cool) | deeper | nav icon, thermostats (as today) |
| Media | violet `#a78bfa` | `#7c3aed` | nav icon, player card's edge, its name and playing bars |
| Security | green `#22c55e` (red stays for trouble) | `#16a34a` | nav icon, a locked row's icon |
| Calendar | pink `#ec4899` | `#db2777` | nav icon |
| Tasks, fans | teal `#14b8a6` / `#2dd4bf` | `#0d9488` | nav icon, fan tiles |
| Switches, toggles | sky `#38bdf8` | `#0284c7` | switch tiles and shortcuts |
| Scenes / scripts | purple `#c084fc` / indigo `#818cf8` | `#9333ea` / `#4f46e5` | shortcut icons, even when off |

The current page's nav pill takes its page's color instead of the accent. Prototype CSS: `docs/roadmap/flat-color/proposal.css`. Screenshots in dark and light of Home, Rooms and Security: `docs/roadmap/flat-color/*.webp`. To build: a profile field (e.g. `flatColor: 'neutral' | 'kind'`, default neutral) as `data-palette` on `.pg`, with the rules moved into src/ui/flat-styles.js under `[data-palette=kind]`. Open questions for the pick: whether room icons should be amber or keep ink, and whether calendar event bars should use the calendar colors (they already do).

---

### 35. Timers in PG Dash

Build timers into PG Dash, so they feel like part of the dashboard rather than something you leave PG Dash for. [ha-simple-timer](https://github.com/ArikShemesh/ha-simple-timer) is the inspiration.

- Start with research: what ha-simple-timer does, which parts are worth having, its license, and which timer sources a display can use. There are two sources: Home Assistant's `timer.*` helpers, and Kiosk Satellite's own timers. Check what Kiosk Satellite offers for timers, and how PG Dash can reach them (`window.kioskSatellite`, as `src/core/backlight.js` does for the screen's brightness).
- Propose where timers live (Home, Clock Mode, a page of their own), and how to start, see and cancel them. Then wait for my go before building.

**Research (2026-12-18).**
- **ha-simple-timer** is a Home Assistant *integration* with its own card. It turns a switch, light, fan or climate on and off again when a countdown ends, with preset buttons (`[15, 30, 45, "1h"]`), a slider, scheduled starts, daily runtime and notifications. Its timers survive restarts because the integration holds them. **License: GPL-3.0** (its LICENSE file; the README wrongly says MIT). PG Dash is MIT, so borrow ideas only, no code.
- **Home Assistant `timer.*` helpers:** state `idle` / `active` / `paused`, attributes `duration`, `remaining`, `finishes_at`; services `timer.start` (with `duration`), `timer.pause`, `timer.cancel`, `timer.finish`, `timer.change`. They need a helper made in Home Assistant first, and nothing rings unless an automation does it.
- **Kiosk Satellite** has timers of its own, held in Home Assistant, shared between kiosks, set by voice or in its Timers view (`ks://timers`). Its page API (kiosksatellite.com/docs/js-api): `getTimers()`, `startTimer({hours, minutes, seconds, name})`, `controlTimer(id, action, {…})` (pause, resume, cancel, dismiss, set), and the `kiosksatellite:timers` event; voice timers also via `getVoiceTimers()` / `controlVoiceTimer()`. They ring on the kiosk. Alarms aren't in the API (only `ks://alarms`).

**Proposal (waiting for a go).**
1. **Sources:** on a Kiosk Satellite display, its own timers (start, pause, cancel and see them, ringing on the device, voice timers included). Everywhere, `timer.*` helpers that are running (see, pause, cancel; start one with a duration). A display with neither shows nothing new.
2. **Where:** (a) a **Timers** card on Home that appears only while a timer runs (name, big countdown, progress ring, Pause, +1 min, Cancel), like Around the house; (b) running timers as pills in **Clock Mode** under the time; (c) a **Timer** popup to start one: presets 1, 5, 10, 15, 30 min and 1 h, plus a custom wheel, and an optional name ("Pasta"). It opens from a new **Timer** shortcut, which can also be a Clock Mode quick action. No page of its own: they're short-lived, and a page would mostly be empty.
3. **Not in the first round:** ha-simple-timer's "turn this off in 30 min" for a device. Without an integration it can't survive the display reloading or going to sleep, so it would be unreliable. It could come later, through a `timer.*` helper plus an automation the user sets up, or by supporting ha-simple-timer's own entities if it's installed.
4. Item 36's default timer would be the preset the Timer popup opens on.

---

### 36. Settings: a default timer (after 35)

In Settings, add a default timer choice, like the existing *Alarm clock* choice (`alarmRow()` in `src/ui/settings.js`). The sources include Kiosk Satellite's timers and Home Assistant's timers, so each display can choose which one PG Dash uses. Per display, with *Automatic* as the default.

---

### 37. Calendar redesign

**Corrected 2026-12-18:** this item is the **Calendar page** only. Home's *Up next* card stays as it is. You chose a Google Calendar style month on tablets and computers and a list on phones and Mini.

This is the roadmap's January 2027 *Calendar redesign*. [Atomic Calendar Revive](https://github.com/totaldebug/atomic-calendar-revive) is the visual reference.

- Make the Home page's calendar look like the reference project's polished, easy-to-scan calendar.
- Then look at the Calendar page: which of its looks, interactions and approaches would make PG Dash's calendar nicer to look at and easier for people who aren't technical.
- Keep every bit of today's calendar data and behavior, and each display's choice of calendars. Use the roadmap's description (an agenda beside a smaller month grid, today's events visible without scrolling) as well.
- Check the license before reusing any code. Plan it in steps, and stop after each.

---

### 38. Weather: optional *Enhanced animations*

This is the roadmap's *Animated weather*. [cielo-weather-card](https://github.com/fabioscarparo/cielo-weather-card) is the reference.

- In **Settings → Climate & Weather**, add **Enhanced animations**. On: a richer animated weather card. Off (the default): today's card.
- The weather data must stay accurate. Measure the cost on a slow display, and follow every motion rule (the slow-display check, reduced motion, Clock Mode and open panels).
- Check the license before reusing code. Start with a short proposal and screenshots of the look.

---

### 39. Performance, storage and logging audit

Audit PG Dash and how it uses Home Assistant, for:

- memory that grows over time, or leaks
- polling or redrawing more than needed
- noisy or repeated messages in the browser console and Home Assistant's log
- data saved in Home Assistant that isn't needed and could make its storage grow

Cut or gate the noise, but keep the errors that someone can act on. Report what you found, what you changed, and numbers or tests that show normal behavior (memory over a long run, redraws per minute, the size of what's saved). Long-running tests in the demo count.

---

### 41. An update notice on the dashboard, with *Update now*

Added 2026-12-18. When the Marketplace's update entity for PG Dash says a newer version is ready (the same entity `installedVersion()` in `src/core/selfupdate.js` reads), show a small notice on Home, such as *PG Dash 2.15.0 is ready*.

- **Update now:** confirm once, then call `update.install` on that entity. Show *Installing…* while `in_progress`; item 14's reload then brings every display onto the new version. If Home Assistant refuses, say so.
- **What's new:** the release notes, from Home Assistant's `update/release_notes`.
- **Later:** hide the notice for that version on this display; the next version shows it again.
- **Admins only** (`hass.user.is_admin`), since installing needs an administrator. Other users see nothing, or at most one quiet line to ask their administrator. Decide which in the plan.
- A Settings switch to turn the notice off. Whether it starts on or off is a decision for the plan, given *updates never undo anyone's setup*.
- First confirm, read-only on the real Home Assistant, that PG Dash's Marketplace update entity supports `update.install`. If it doesn't, the button opens the Marketplace page instead.
- Add an `update.install` handler to `demo/mock-ha.js`, and a demo option that shows the notice.

---

### 42. Room popups: device tiles follow Room tiles

Added 2026-12-19. With **Settings → Rooms → Room tiles** on **Short** (item 3, `roomTiles`), tapping a room on the Rooms page opens its popup, but the device tiles in it (lights, fans, media players and every other kind it shows) stay full size. They should be short too. With Large or Photos, the popup keeps today's tiles. The popup mustn't have its own tile size that overrides this setting.

Check Short and the others, several rooms, lights, fans, players and the other kinds, and that the setting is still there after reopening a room and reloading.

---

### 43. The full player's artwork is cropped

Added 2026-12-19. On Home, tapping the art or title of something playing on a TV opens the full player (item 33's `playerSheet()`, which wraps `bigPlayer()`). Its square art shows only part of the image. Show the whole image, scaled down to fit the square without stretching it, and styled like the Home player card and the full player.

Check art of different shapes (wide, tall and square): the whole image shows, nothing stretches, overflows or breaks the layout, and the Home player card and the full player still work.

---

### 44. Security: *Live view* from the press-and-hold menu doesn't take effect

Added 2026-12-19, a bug in items 23 to 25. On Security, pressing and holding a camera and turning on *Live view* doesn't switch its card to live video. It keeps showing snapshots.

Follow the whole path: the menu switch, the saved setting (one camera's or every camera's), how Security picks live or snapshot, the redraw after the change, and anything cached or stale that keeps the snapshot. Reproduce it first.

- Turning on *Live view* reliably shows live video for that camera, and only that one.
- The card shows clearly which it is (item 24's *LIVE* or *Snapshot · time*).
- The choice is kept after leaving Security, coming back and reloading.
- Snapshot still works when chosen again.

Check more than one camera.

---

### 45. Security: doors, windows and safety sensors in the wrong section

Added 2026-12-19. **Research first, then stop for my decision.** Security sorts door and window contacts into *Outside doors* and *Inside doors*, and some land in the wrong one: a door that belongs outside shows as inside. Smoke, CO and leak sensors may have the same problem.

First find out whether Home Assistant itself can say which section each of these belongs in (outside or inside contacts, smoke, CO, leak), in a way PG Dash could use as the source of truth.

- **If it can:** report how, and how PG Dash should read it. Don't add a PG Dash control to move cards unless I approve one separately.
- **If it can't:** propose a PG Dash fix: press and hold a Security card, move it to another fitting section, and keep that choice through refreshes and reloads.

Report before building anything: whether Home Assistant can do it, the source of truth you'd recommend, the PG Dash design if it can't, and any concerns about compatibility, moving existing setups over, or settings already saved.

### 51. Sync with another: syncing reset both displays to an older layout

**From a user (2026-12-20, Facebook):** two displays, both with Home Room *Living room*: a Mac running Home Assistant in Safari (named *MacOS*, Computer, medium, about 1080 px) and a Samsung A11+ tablet (named *Tablet*, Android, Tablet, medium 10–11"). On the tablet they pressed Sync and picked the only choice, *Living room display (Android Tablet)*. **Both dashboards then went back to a previous layout**; they got it back only by importing a saved export (file or pasted text).

Find why syncing overwrote the display being synced *to* as well as this one, and with older settings: e.g. the chosen entry being a stale display rather than *MacOS*, the merge taking the older `updatedAt`, or the link writing the fresh profile over the shared one. Syncing must never change the chosen display's settings. Consider keeping a copy of both profiles before linking so a bad sync can be undone. Do this with item 52; they're likely the same cause.

### 52. Sync with another: the list of displays is wrong on each side

Same user and setup as item 51. **On the Mac**, Sync offered *MacOS (Computer)*, which is itself, and *New display (iPhone)*; the tablet wasn't there. **On the tablet**, it offered only *Living room display (Android Tablet)*: not *MacOS*, and not named *Tablet*.

So `syncChoices()` (src/core/device.js) seems to list the display itself, leftover displays (an unnamed iPhone, an old Android tablet entry) and default names instead of the names given in setup, and to miss displays that exist. Expected: every other set-up display, by its own name, with device and room, and never this one. Check how names reach the list since 2.34.0/2.34.1 (*a synced device's name is its own*), and whether old or half-set-up displays should be left out or labelled.

### 53. Import dashboard settings: *Choose file* offers only camera apps on an Android tablet

**From a user (2026-12-20, Facebook):** on their tablet (likely the Samsung A11+ from item 51), Settings → *Import dashboard settings* → *Choose file* offers only the camera apps, so a saved file can't be picked. Pasting the text works.

Likely cause: `_chooseFile()` in src/index.js makes an `<input type="file">` with no `accept`, and some Android browsers and the Home Assistant app then treat it as a photo pick. Try `accept=".json,application/json,text/plain"` (whatever the export's file type is) and check that the Files app shows on Android. If the Home Assistant companion app's WebView is the cause, say so; Paste text stays the fallback.

### 54. An automation can open a page on a display

**From a user (2026-12-20, Facebook):** "let an automation open a specific page on a specific display." When a camera detects a line crossing or the alarm triggers, the wall tablet should jump to Security on its own. Their old dashboard did this by loading a URL with the view name; PG Dash is one Lovelace view, so there's no URL or service to aim at.

**What they suggest:** the same pattern as Appearance → Theme schedule → *Follow a helper*: an `input_select` (or `input_text`) per display holding a page key (`security`, `home`, `media`, `climate`…). While it names a page, the display shows that page; empty, it's ignored. It works with **Return to Default Page**: the automation sets the helper, Security shows, and after the idle timeout it goes back. **Or** a URL parameter read on load (`?page=security`), which a kiosk browser (Fully Kiosk) can load on demand, at the cost of a reload. They'll test on a Fire-style Android tablet running Fully Kiosk.

To settle in the plan: the setting's place (Settings → Default Page?), whether the helper's *change* opens the page (so a person can still leave it) or the display stays while it's set, what Return to Default Page does when the helper still names the page (clear it? stay?), which values are accepted (page keys and names, any case), and doing `?page=` as well since it's small. Not the same as item 8a's helper, but reuse its code where it fits.

### 47. Home: shades as their own movable card

**From a user (2026-12-20):** "Covers & Blinds: can you make it a movable section like all the others? I have 5 of them and would like to place it separately from lights on the Home page's right column, above Shortcuts for example."

Today (2.27.0) shades on Home sit with the room's lights. Make them a Home section of their own that arrange mode can move and hide like the others, named from `coversName` (shades, blinds, covers, drapes). Decided 2026-12-20: it's a **new card**. Check wide, compact, Mini, portrait and phone.

### 48. Climate page: shortcuts

**From a user (2026-12-20):** "The new shades section is a nice touch, bravo! Any chance a user could remove it and add them inside the Climate panel?"

**Decided 2026-12-20:** not shades moved into Climate. Instead, Settings → Climate gets an **Add Shortcut** option; a shortcut can be a light, switch, fan or cover, and shows on the Climate page as a small card, kept light so it doesn't stress the screen. The Shades page stays as it is.

### 49. Home: a live energy meter or graph

**From a user (2026-12-20):** "A dynamic energy meter/graph would blend nice in the home screen, I would add it above the user presence tab."

A Home card showing power use now and a small graph, placed above the people (presence) card by default and movable like the others. Research first: what Home Assistant offers (the Energy dashboard's settings via `energy/get_prefs`, power sensors, solar and grid), how to pick the sensor when there's no energy setup, and the cost on weak tablets (see the low-power rules: small, no blending). **Waiting (2026-12-20):** we chat about it before any research or building. Then bring a plan and a mock-up.

---

**For items 42 to 45**, the report at the end of each also says what was looked at, the cause (or what the research found), what changed, what was checked and how it went, and what's still unchecked or needs my decision.

---

### 50. Setup: New Display or Sync With Another

**From GitHub issue 12 (2026-12-20):** the same phone at its local and Tailscale addresses, Chrome and Edge on one PC, and a tablet each started setup from step 1. 2.31.0's twin prompt (`twinsOf`) covers only the phone case, and only when `deviceMark()` matches.

**Decided with you 2026-12-20:** a display should keep the same settings however it's reached, and a copy is no answer, because it drifts as soon as one side changes. Setup's **first step** becomes a choice of two:

- **New display**: *Set up this screen on its own, with its own pages, rooms and look.* Then the setup and tutorial as today.
- **Sync with another**: *Share the settings of a display you've already set up. Pages, rooms, theme and shortcuts stay the same on both, and a change on one shows on the other. You'll still choose what kind of device this is.*

Sync then asks **Which display?**: the set-up displays, each with its device and room (e.g. *Kitchen · Android tablet*), newest first. A `twinsOf` match goes on top marked *Looks like this one*, so the 2.31.0 "Is this the …?" card folds into this step. Next come the device steps (system, type, size) and then the tutorial.

**Per device, not shared:** `os`, `deviceType`, `deviceSize`, plus `zoom`, `layout` and the dock settings. Everything else is shared. Keep these per device inside the shared profile in Home Assistant (e.g. `profile.devices[browserId]`), so each linked device keeps its own after a cache clear. `profile.seen` becomes per device too, so two devices on one profile don't keep overwriting it. Settings needs a way to see which devices share a display and to **Stop syncing** one (it becomes a copy). Reply on issue 12 when it ships.

### 55 to 58: from a second handoff (2026-12-21), for 3.0.0

**From** `../pg-dash-notes/PG-DASH-PUNCH-LIST (2).md` and `../pg-dash-notes/CLAUDE-CLI-PROMPT.md` (read both before starting). That list was written against the live 2.49.0 file (SHA-256 `7fd647b2ae5d9967b8a5b19d9073ab14e7b168ad60d989056f591d0ffc71e237`); confirm the repo's source matches or supersedes it first. Its items 1 to 4 are 55 to 58 here. They go into 3.0.0: nothing pushed or published (see RELEASE-3.0.md). Don't deploy to Home Assistant, restart it or touch live files. Keep each diff small. Don't commit until I say so.

**Its report asks for:** the files changed, what the change does, which tests and checks you actually ran and how they went, any blockers or assumptions, and for 58 your recommendation.

#### 55. Hold a preset, effect or color to add it to Home's Shortcuts

- In a color or effects light's panel (Effects pane: presets and effects; maybe the Color pane's swatches, since the list says "color/preset"), **holding** a preset or effect offers **Add to Home Shortcuts**. Tapping still applies it right away, as now.
- The shortcut has a clear name and icon. Tapping it applies that same setting to that same light. It's kept through reloads and profile reloads, in the profile's `shortcuts` (not browser-only state).
- Not offered where the light doesn't support that preset or effect.
- Duplicates: decide and document (no identical duplicates, or say how they show).

**Notes from a first look (2026-12-21, nothing built):** `effectsPane()`/`colorPane()` in src/ui/sheets.js (`data-act` `effect`, `lpreset`, `hs`; handled near `case 'effect'` in src/index.js). `profile.shortcuts` holds item ids, cleaned in src/core/profiles.js to `/^[a-z_]+\.[\w]+$/`, at most 24, and `shortcutsCard()`/`shortcutButton()` in src/ui/home.js read them from `m.entities`. The PTZ positions (src/core/ptz.js: ids `ptz.<cam>__<key>`, `ptzKey()`, `m.ptzItems`) are a model for virtual items: e.g. `lfx.<light>__<key>`, resolved against the light's own `effect_list` / preset select options, so nothing new needs storing. Holding goes through `[data-hold]` in `_down()` and `_openMenu()`.

#### 56. Tapping empty space ends Home's move mode

- While Home's items wiggle in move mode, a tap on empty background (nothing movable) ends move mode, like a phone's home screen.
- A tap on a movable item must not end it before a drag can start. Drag and reorder keep working; controls, popups and dialogs work as before.

#### 57. Device cards keep their set size

- Some light cards on Home grow a little taller than their neighbours when their text is longer.
- A card stays the size set in Settings; text wraps, is clamped or cut short inside it, never makes the card or its row taller, and never covers controls.
- Check short and long names side by side on each Home layout (wide, portrait, compact, Mini, `tiny`, phone).

#### 58. The RGB-control icon on light cards

- It's out of line, and holding a light already opens its color controls.
- **Don't change it yet.** Look at it and recommend removing it or keeping and fixing it, weighing discoverability, accessibility, touch use and consistency with the hold. Record the reasoning here, then wait for my OK.

### 59 and 60: added 2026-12-21

#### 59. Security: collapse Needs attention, and hide the whole card

**From you (2026-12-21):** on the Security page, the **Needs attention** card gets the same collapse/expand chevron as Locks & Garage and the cards below it, remembered the same way. Its press-and-hold menu (or page menu) also gets **Hide**, which hides the whole card. Hidden, it must show in Settings with a way to show it again: Settings already has **Hidden Items** (`hiddenPage` in src/ui/settings.js, `hiddenGroup()`); put it there, not in a new place. Check wide, compact, Mini, portrait and phone.

#### 60. Settings: review and tidy the page

**From you (2026-12-21):** look over the whole Settings page and see what can be cleaned up: settings for one thing spread across several sections (e.g. Hidden Items vs. *Hidden (N)* chips on Sports and elsewhere, Around the house in Home Page vs. Security), sections that would make more sense merged, moved or renamed. **Propose first** (a short list: what moves where and why, with before/after section lists), then wait for my OK before changing anything. Settings mustn't change on update in a way that loses anyone's choices: it's layout only, the stored settings stay.

**Proposal (2026-12-21, waiting for your OK; nothing changed yet).** Layout only, no stored field changes.

Before: **Device**: This Device, Find a Device, Pages & Rooms, Layout & Default Page, Appearance, Clock Mode, Hidden Items, Backup & Reset · **Pages & features**: Home Page … Alerts (11) · **Support**: About.
After: **This display**: This Device, Layout & Pages, Appearance, Clock Mode, Hidden Items · **Pages & features**: Home Page, Rooms, … Alerts (same 11) · **Tools & support**: Find a Device, Backup & Reset, About.

1. Hidden in one place: Hidden Items stays the full list, grouped by page with headings. The per-page *Hidden here* cards (Home, Rooms, Climate, Security) and Sports' *Hidden (N)* chip all become one row, *Hidden on this page (N) · Show*, opening the existing show-hidden sheet; every page section gets it when something's hidden (Media, Calendar, Tasks, Vehicles, Shades too).
2. Around the house: its three rows (Show, Detailed secure status, Open for something new) get their own card in Home Page; Security gets a one-line link to it. Doors & windows stays in Security (it decides alerts too).
3. Home Page in cards: Layout · Cards on Home (each card's switch, with its options under it when on: Up next → alarm and timer source, Energy → sensor, Camera → which camera, Sports → link to Sports) · Around the house · Room card (speakers and TVs, Add a speaker box) · Shortcuts.
4. One switch per Home card: Sports' *Sports card on Home* switch goes (it's in Cards on Home).
5. Layout & Pages: Layout & Default Page plus Pages & Rooms' page order and switches, plus *Scrolling navigation* (from This Device). Rooms on this display and Quick Setup move to Rooms (it already links there, and says they also apply to Climate and Media).
6. This Device slims down: Animation → Appearance; Dashboard Tutorial → About; Touch and lock becomes *Lock & IDs* (Interface lock, Show entity IDs).
7. Sports in three cards instead of one: Sources (TeamTracker and Wrestling Tracker switches, the note, logos), Sports page (show cards), Home's Sports card (teams, Show games).

### 61: added 2026-12-22

#### 61. Announcements, through HA-nnounce

**From you (2026-12-22):** support announcements with [HA-nnounce](https://github.com/fabioscarparo/ha-nnounce) (or build an equivalent native feature, whichever is better), so they feel like part of PG Dash. Pick speakers (saved groups if that makes sense), recorded voice and typed text. An *Announcements* page in the navigation only when the feature is on and HA-nnounce is installed; an Announcements section in Settings always, explaining what's needed and linking to the repository when it's missing. Account for microphone permission, HTTPS, supported speakers and the user's own HA-nnounce settings.

**Research (2026-12-22; nothing built). Stop for a decision on the questions at the end.**

*What HA-nnounce is.* v0.5.4 (MIT, HACS default store, HA 2026.11+, pre-1.0 and releasing often). A Python integration, domain `hannounce`: the browser records, Home Assistant runs it through ffmpeg (voice cleanup, loudness, chime, MP3), sets each speaker's volume or announcement volume, plays it as `media-source://hannounce/…`, waits, and puts volume and mute back. Quiet hours (cap volume or skip speakers; schedule, an entity, or `switch.*_ha_nnounce_quiet_hours`), TTS through HA's engine, `notify.*ha_nnounce`, optional Alexa (needs an external HTTPS URL), Labs intercom cameras. Its own `custom:hannounce-card` and sidebar panel load on every dashboard (`add_extra_js_url`).

*Already on your Home Assistant:* 0.5.4, 64 speakers in 16 areas (8 with no area), 5 speaker groups (Cast groups), TTS engine `tts.home_assistant_cloud`, chimes none/ding dong/soft/3 tones, volume 60, quiet hours off, intercom off. Its entities are prefixed `eq_closet_` (`switch.eq_closet_ha_nnounce_quiet_hours`), so **entity IDs can't be used to detect it**. Several speakers appear twice (Music Assistant and Cast copies of the same clock). Home Assistant is plain HTTP (`http://192.168.1.251:8123`, no external URL).

**Decision: support HA-nnounce; don't build a native one.** PG Dash is a card with no server side. Everything that makes announcements good (ffmpeg cleanup, chime mixing, volume set-and-restore per speaker, announcement volume on Sonos/Music Assistant, resume, quiet hours, Alexa delivery, cleanup after an hour) has to run in Home Assistant. A native PG Dash version could only do typed text through `tts.speak` with none of that, and a recording would need somewhere to live (the media upload API is admin-only and keeps files forever). Supporting it also gets its future fixes for free.

**Use its interfaces, not its card.** The card is HA-styled (`ha-form`, HA dialogs), doesn't follow PG Dash themes or layouts, and is ~157 KB already loaded. PG Dash draws its own page and talks to the same interfaces the card uses (checked in the source):

| Need | Interface | Notes |
|---|---|---|
| Is it there? | `hass.services.hannounce` exists, then WS `hannounce/info` | Service domain works for any user; `info` errors `not_set_up` if the entry isn't loaded |
| Speakers, settings | WS `hannounce/info` → `speakers[]` (`entity_id, name, area, area_id, area_icon, group, platform, available`), `defaults` (`volume, chime, max_duration, set_volume, voice_enhancement`), `chimes`, `quiet` (enabled, active, mode, start/end, switch entity), `tts.available`, `last` | Only the speakers the user allowed in its options: their settings are respected by construction |
| Typed text | WS `hannounce/say` {`message, targets[], volume?, chime?, tts_options?, force?`} (or the documented action `hannounce.announce` with `message`) | The action also takes area/floor/label targets |
| Recorded voice | `POST /api/hannounce/announce`, multipart: `audio` (webm/ogg/m4a/…), `targets` (comma list), `volume`, `chime` via `hass.fetchWithAuth` | Errors with codes: `no_voice`, `quiet_hours`, `too_large`, `no_targets` |
| Play again | WS `hannounce/replay` {`targets?`} | |
| Sent / done | WS `hannounce/subscribe` (event per announcement, for non-admins too) | |

Only the `hannounce.announce` action and its entities are documented; the WS commands and the upload are the card's own API and could change in a 0.x release. So: check the version from `update.*ha_nnounce` / `info`'s shape, fail with a plain message (*HA-nnounce changed; update PG Dash*), and keep text on the documented action if `say` ever disappears.

**Microphone and HTTPS (the big limitation).** Browsers allow the microphone only in a secure context: HTTPS with a trusted certificate, or `localhost`. **Over your `http://192.168.1.251:8123`, no display can record**; Fire tablets in Kiosk Satellite, Echo Shows and the Android app included. HA-nnounce's own card has the same limit and switches to Text mode. Also: a KS/WebView needs Android's RECORD_AUDIO and the WebView's permission prompt granted (untested); iOS asks each time the page loads unless allowed in Safari settings; self-signed certificates don't work for HA-nnounce's speakers. What PG Dash does: check `isSecureContext` and `navigator.mediaDevices`, show the mic only where it can work, otherwise Text with one line why (*Voice needs Home Assistant over HTTPS*) and a link in Settings. Practical alternatives: Nabu Casa remote URL or a real certificate (local HTTPS with a DNS name) for voice; text everywhere; the HA iOS app's intercom (HA-nnounce Labs) for voice from a phone over HTTP.

**Proposed shape (for your OK):**

1. **Settings → Announcements** (a section in *Pages & features*, always there). Missing: what it is, *Needs the HA-nnounce integration*, links to the repository and its HACS install button, and a note that PG Dash installs nothing. Installed: Announcements switch (adds the page), what this display can do (*Voice and text* / *Text only: Home Assistant isn't on HTTPS*), default mode, PG Dash's speaker sets (below), whether the speaker's volume is kept, and read-only rows for HA-nnounce's own settings (volume, chime, quiet hours now) with *Open HA-nnounce options*. Volume/chime defaults stay HA-nnounce's; the page can override per message, as its card does.
2. **The Announcements page** (`announce`, megaphone icon, in `PAGES`; in `_tabs()` only while on and `hannounce` is there, like Vehicles and Sports). Inspired by HA-nnounce's layout: speaker picker on top, a big hold-to-talk button (tap to start/stop, a countdown to `max_duration`, cancel), a keyboard toggle to Text with a text box and Send, and *Play again*. Status after sending from `subscribe` (*Sent to 4 speakers*, failures by name). A quiet-hours chip when active (with *Send anyway* = `force`). Mini and phone get the same in one column.
3. **Choosing speakers.** Area chips first (HA-nnounce's speakers grouped by `area`, *No area* last), *All*, then the speakers in a sheet like Find a Device's (search, checkboxes, unavailable greyed) since 64 is too many for chips; HA speaker groups listed as groups. The last choice is kept per display.
4. **Saved groups: yes, as PG Dash's own.** HA-nnounce has none (only areas, and HA/Cast groups as single speakers; its card remembers the last choice in localStorage). PG Dash saves named sets (*Upstairs*, *Kids' rooms*) in the household record so every display has them, shown as chips before the areas. Saved sets hold entity IDs; ones that vanish are skipped and noted.
5. **Later, not in this item:** an Announce shortcut on Home, *Announce here* in a speaker's hold menu, and an automation-triggered page (item 54 already lets an automation open one).

New profile fields: `announceOn`, `announceMode`, `announceLast` (per display); household `announceSets`. Mock `hannounce` service, WS replies and the upload in `demo/mock-ha.js`; demo `announce=1`. Tests for detection, the nav rule, the HTTPS rule, targets and saved sets.

**Questions for you:**

1. Page, as above, or a popup from Home and the dock (less to navigate, harder for 64 speakers)? I'd go page.
2. Saved speaker sets in the household (every display) or per display? I'd go household.
3. Should PG Dash ever change HA-nnounce's own options, or only show them and link? I'd show and link (they're Home Assistant-wide and admin-only).
4. Voice is unusable on your HTTP setup. Is it worth building now (it'll work for HTTPS users and once you add a certificate), or text first, voice second?

**Your answers (2026-12-22):** 1, a page. 2, saved speaker sets in the household. 3, show HA-nnounce's settings and link, never change them. 4, build voice and text together: voice shows only where the browser allows the microphone, text everywhere, so it works for people without HTTPS too.

**Making your Home Assistant HTTPS (your setup, not PG Dash work; nothing changed):**
- **Already there: Nabu Casa.** Remote UI is on and connected (`https://…ui.nabu.casa`). A display that opens PG Dash at that address has a secure context, so the microphone works today. But every display's traffic then goes out through Nabu Casa's relay: slower, and it stops when the internet is down.
- **Recommended: local HTTPS with a real certificate.** A domain (your own, or free DuckDNS), a Let's Encrypt certificate by DNS challenge (no port forwarding), and the *NGINX Home Assistant SSL proxy* add-on on port 443. A local DNS record points the name at 192.168.1.251, and `http: use_x_forwarded_for / trusted_proxies` goes in configuration.yaml. Displays then load `https://ha.<domain>/`, while port 8123 stays plain HTTP. HA-nnounce's local URL for the speakers stays `http://192.168.1.251:8123`: Cast speakers won't play from self-signed HTTPS, and HA-nnounce doesn't support it. Don't put the certificate on Home Assistant itself (`ssl_certificate`), which turns off plain HTTP for the speakers too.
- **Not a fix:** Chrome's *insecure origins treated as secure* flag works only in desktop or Android Chrome, not in a WebView (Kiosk Satellite, Fully Kiosk, the Companion app). Self-signed certificates bring warnings, and the WebViews refuse them.
- **Still to check on a tablet:** whether Kiosk Satellite grants the WebView's microphone request. It has its own microphone permission for its voice satellite, so probably yes.
- **Another way to speak text, without HA-nnounce:** Kiosk Satellite displays are Assist satellites (`assist_satellite.announce`), so text can be read out on the tablets themselves. That's not in this item; it might fit the speaker list later.

### 62 to 70: added 2026-12-22

Nothing built. Each one starts with its research, then a plan for your OK, as usual.

#### 62. Vehicles: remote start, a start time, a schedule and a stop failsafe

**From you:** remote start on a car's card where the integration allows it. Pick or type the next start time, and maybe a repeating schedule. A stop after 30 minutes as a failsafe, if that can be done. Show only the controls the car supports, and handle cars that are offline, commands they don't support, failed commands and the car's own run-time limits. Ask before starting, with a safety note (never in an enclosed space). Don't let schedules depend on the dashboard staying open. Write down what can be done and what it depends on.

**What exists:** the Vehicles page already has *Start* (asks first), found by name (`START_WORDS` in src/core/cars.js).

**Found on your Home Assistant (read only):**
- **FordPass (F-150):** `switch.*_ignition` (on starts the engine, off stops it), `sensor.*_remotestartstatus` (Inactive), `sensor.*_remotestartcountdown`, and `button.*_extendremotestart` (unavailable when not running). Ford ends a remote start after about 15 minutes and allows one extension.
- **Kia UVO:** no engine switch. Its actions include `kia_uvo.start_climate` and `stop_climate` (remote start is a climate start with a duration of 1 to 10 minutes and a temperature), plus `schedule_charging_and_climate`.
- **Mandi's car:** `switch.front_yard_mandi_s_car_remote_start`, so a third integration again names it differently.

**What's possible:**
- *Start now:* already there.
- *Start and stop:* separate commands for Ford (the switch's on and off) and Kia (start and stop climate). A start-only button gets no Stop.
- *The 30-minute failsafe:* both cars stop on their own sooner (about 15 minutes and at most 10), so the failsafe adds nothing for them. It only matters for an integration without a limit, and then it has to run in Home Assistant.
- *Start at a time, and repeating schedules:* a dashboard can't do these on its own, because a timer in the browser dies with the page. Options:
  - (a) PG Dash writes a Home Assistant automation through the same configuration API the automation editor uses. It needs an admin, but it's visible, editable and runs whether or not any display is open.
  - (b) The Scheduler integration (HACS; not installed on yours).
  - (c) Kia's own `schedule_charging_and_climate`, which the car keeps itself.
  
  Recommended: (a) for one-off starts and repeating ones, tagged so PG Dash can list and remove its own, with (c) offered where the car has it.
- *Result:* read back from `remotestartstatus` and the switch, saying *Started*, *Didn't start* or *Car didn't answer* (Ford can take a minute).

**Safety:** confirm every start with the note *Only start a vehicle outdoors, never in a garage or enclosed space*. Schedules show the same note once when made, and every scheduled start is shown on the car's card.

**Questions:** may PG Dash write Home Assistant automations for this (admin only)? Should a schedule skip when the car is home in the garage (a garage-door or zone check)?

**Your answers (2026-12-22):** yes to automations (admins only). Skip a scheduled start in the garage only if the system can tell: you expect people not to schedule one there anyway. So: skip, with a note on the card, only when there's clear evidence (a device tracker or zone for the car at home *and* a garage door closed and linked to that car). Otherwise run, and never guess from a name.

**Changed (2026-12-22):** no start times or schedules in PG Dash, so no automations for cars. Anyone who wants a schedule makes it in Home Assistant. The garage check went with them (it was for scheduled starts only). What's left is all in the dashboard: Start, Stop and Extend where the car's integration has them, the safety question, and reading back whether it worked. The 30-minute stop is dropped too (2026-12-22), and there's no garage check of any kind: the start question's safety note is enough.

#### 63. The PG button: a shortcut you choose

**From you:** the PG button on Home does what each display chooses: Clock Mode, open a page, or control any device the user may control, with the usual safety questions. Set in Settings, and by holding the button (*Change shortcut*).

**What exists:** the rail's PG button (`.logo`, src/index.js ~1527) opens Clock Mode, PG Dash's screensaver, so that stays the default. Home's shortcut picker (`pickerSheet` in src/ui/sheets.js) already lists every device and what it can do, and the safety checks (unlock, open, arm and disarm ask first; garage doors never move on a tap) can be reused.

**Plan sketch:** profile `pgButton` {kind: `clock` | `page` | `device` | `scene` | `script`, target, action}, normalized to `clock`. Settings → Layout & Pages gets a *PG button* row; holding the button opens its menu (*Change shortcut*, *Open Clock Mode*). The tap runs through the same handler as Home's shortcuts, so locking and the asking rules apply. Permissions: Home Assistant refuses calls a non-admin may not make, so PG Dash shows its usual failure message.

**Question:** on phones, where there's no rail, is there a PG button at all, or does this only apply to tablets?

**Your answer (2026-12-22):** only displays that have a PG button. Phones get no new button; the setting is shown only where the button exists.

#### 65. Tiles Home: *+ Alarm* beside *+ Timer*

**From you:** an Alarm button beside Timer on the Tiles Home. Try, in order: the device's own clock app, then Kiosk Satellite's alarms, then a Home Assistant alarm per person or per display. Write down the limits, how a user picks where the alarm rings, and what happens when the display or dashboard is offline.

**What exists:** PG Dash only shows the next alarm, from a `sensor.*_next_alarm` (profile `alarm`), on the clock card and in Clock Mode. Timers already go to Kiosk Satellite through `window.kioskSatellite` (`startTimer`) or to `timer.*` helpers.

**Findings:**
- **A device's own clock app:** a web page can't set one. Android allows it only for a native app (the `SET_ALARM` intent), and iOS has no way at all. The Companion app's notification commands can't set an alarm either, so this option is out.
- **Tablet check, done 2026-12-22 (.144, Kiosk Satellite 2026.12.28):** the bridge has no alarm methods. It has timers, voice timers, sounds, screen, screensaver, wake word, audio stream, device info and `ha` (createSocket, call, subscribe). So alarms can't be set from PG Dash; only `ks://alarms` (Kiosk Satellite's own alarm screen, already used by `_openAlarms()`) opens them. Also found: Kiosk Satellite serves Home Assistant from `http://127.0.0.1:2325`, which counts as a secure context, so `getUserMedia` exists, microphone permission is `prompt`, and MediaRecorder takes webm/opus and mp4 (matters for 61). `assist_satellite.announce` works on the tablet's satellite.
- **Kiosk Satellite:** it has alarms. On your displays it gives Home Assistant `sensor.*_next_alarm`, `binary_sensor.*_alarm_ringing` and Stop, Snooze and Skip next buttons, but no action to *set* one. Still to check: whether its JavaScript bridge (`window.kioskSatellite`) can create an alarm, the way it starts timers. List its methods on the .144 test tablet; that's the next step.
- **Home Assistant:** it has no alarm-clock feature. PG Dash could store alarms in the household and make an automation per alarm (as in 62) that rings the chosen speaker or display, or announces through HA-nnounce (61). That works with the dashboard closed. The cost: it needs an admin, and the alarm only rings through a speaker or kiosk.

**Picking where it rings:** *This display* (Kiosk Satellite only) or a speaker or display chosen from a list. With the display offline, a Kiosk Satellite alarm still rings, since the kiosk app runs it. A Home Assistant alarm rings as long as Home Assistant and the speaker are up.

#### 67. Clock Mode: more clock styles

**From you:** a large, easy-to-read clock inspired by Apple Home's big clock, and an analog watch face, perhaps with a playful character, in the spirit of a character watch. Original art, or public-domain figures only once checked. Keep the burn-in behavior.

**What exists:** Clock Mode (src/ui/clock.js, src/core/clock.js) has one digital face with sizes, position, photo, dimming and burn-in shift (`shift`). There's no style choice yet, so add `clock.face` (`digital` default | `big` | `analog` | `character`).

**Characters:** Mickey is out. Steamboat Willie entered the US public domain in 2024, but Disney's trademarks still cover Mickey as a mark, and outside the US the copyright differs. The same goes for most famous cartoon figures (Felix, Popeye). Use an original character drawn as SVG, whose arms are the hands. *Inspired by* Apple's big clock means the idea of huge numerals filling the screen, not Apple's font or layout. The burn-in shift moves every face, the analog hands are SVG turned with `transform`, and the seconds hand is optional (off with reduced motion).

#### 68. Tiles Home: choose the clock tile's look

**From you:** digital and analog styles for the clock tile, several of each where practical, separate from Clock Mode, sharing parts where that makes sense.

**What exists:** the clock tile (`clock` in src/ui/tiles.js) has one digital face plus the day arc, greeting and alarm lines. Plan: `tileClock` (per display), digital variants (large, with seconds, stacked) and analog variants (plain, numerals, minimal), with the analog face shared with 67. Do 67's analog face first, so 68 reuses it.

#### 69. Camera popups: your own shortcuts

**From you:** add buttons to a camera's popup (for example the porch light and the front door lock), saved for that camera, with the safety questions kept, and laid out well beside the live view on phones and large screens.

**What exists:** Home's Shortcuts and Climate's shortcuts (`climateShortcuts`) already pick devices and run them through the safety rules; the camera popup is `cameraSheet()` in src/ui/sheets.js; per-camera settings live in `ptzPresets` and `liveCameras`.

**Plan sketch:** a strip under the video (beside it on wide), *Add shortcut* using the shortcut picker, and holding a shortcut to remove or move it. Unlock still asks first.

**Question:** per display (as planned) or household, so the front door camera has them on every display?

**Your answer (2026-12-22):** every display, set by an admin. So household `camShortcuts` {cameraId: [item ids]}, editable only by admins (others see and use them; *Add shortcut* and hold options hidden). It also goes in `LOCKED_ACTS`.

**Done 2026-12-22.** You chose to include garages, doors and gates: a tap opens their panel (which asks before opening), never moves them. Locks lock at a tap, unlocking asks, and the confirm returns to the live view (`back` on the confirm sheet). `camShortcutsPart()` in src/ui/sheets.js (section `camsc:<object id>`), picker source `camera`, acts `cam-sc-add` (LOCKED_ACTS) and `cam-sc-run`, `setCamShortcuts()` in profiles.js, up to `CAM_SC_MAX` (8). Test: test/release300-camsc.test.js.

#### 70. Calendar ticker

**From you:** an optional ticker along the bottom with upcoming events, as an alternative to the events tile. On or off, with its own choice of calendars. Think about readability, long titles, date and time context, screen sizes, reduced motion and burn-in, and never cover the navigation or controls.

**What exists:** Up next (Home), the calendar tile, Clock Mode's events, `calendarsOff` and household `calColors`. Kaiju's ticker is decoration only.

**Plan sketch:** a strip above the dock or bottom bar (it takes its own space, so it covers nothing). Each event is shown as *Today 3:00 PM · Title* with its calendar's color dot, and long titles are cut at the end. It scrolls with `transform` only. With reduced motion or Animations off, it steps one event every 8 seconds instead of scrolling. Clock Mode keeps it out, and it moves slightly for burn-in. Calendars: *Same as Up next* (default) or chosen ones. Phones: off, or a single line without motion.

**Question:** in Clock Mode too (with burn-in shift), or only on the dashboard?

**Your answer (2026-12-22):** no, only on the dashboard. Clock Mode never shows it.

### 71: added 2026-12-22

#### 71. Clock Mode becomes Screen Saver

**From you (2026-12-22, do this first):** Settings → *Clock Mode* becomes **Screen Saver**. Clock Mode is retired as a name; it becomes the screen saver **Night Clock**, which behaves exactly as Clock Mode does now, with every option it has. Then a second screen saver, *the new screen saver being created from the punch list*, and **Photo Album**, showing photos Home Assistant has through a photo integration (research it). A **schedule** picks which screen saver shows when, for example Photo Album by day and Night Clock at night. Also: Settings mentions **Kiosk Satellite**; take that out now that PG Dash is public.

**What exists:** Clock Mode is `clockFace()`/`clockCard()` in src/ui/clock.js, profile `clock` (normalizeClock in src/core/clock.js: idle, schedule from/to, photo, faces, dial…), `_clockCheck()` and `_renderClock` in src/index.js, the PG button's default, `data-clock` for the motion rules. Item 63's PG button and 70's ticker refer to Clock Mode. ROADMAP.md → Later has *More screen savers* (Bitten Fruit, Data Broker, Pixel Saver) and *A screen saver schedule, with Clock Mode folded in*; this item does the second.

**Research (2026-12-22, on the real Home Assistant, read-only):** Home Assistant's media sources are the way in, not one integration each. `media_source/browse_media` lists them (here: Immich, My media, Image upload, Camera, UniFi Protect, AI images…); Immich gives `…|albums`, `…|favorites`, `…|people`, `…|tags`, then the photos (media_class `image`). `media_source/resolve_media` returns a **signed URL** (`?authSig=`) that a plain `<img>` loads without a token (the browse thumbnail needs the token, the signed one doesn't); the signature lasts 30 s by default, so resolve each photo just before showing it. A full-size Immich photo was about 280 KB. The same calls work for Google Photos, Synology Photos, a local `/media` folder and anything else that's a media source, so nothing is Immich-only. Not needed: Immich's own API key or URL.

**Your answers (2026-12-22):** build all three roadmap savers now, to ship with 3.0 ("have them look great and not look like AI slop"); Kiosk Satellite: **the name only**, the options stay ("this display's kiosk app"). Then: Photo Album moves to its own item, 72; do the rest of 71 in one go.

**Plan (OK'd 2026-12-22):** (1) Settings → **Screen Saver**; Clock Mode is renamed **Night Clock** everywhere people read it, unchanged otherwise; profile field `clock` keeps its name. (2) New profile `saver` {kind, rules: up to 4 {from, to, kind}}: the default saver plus time windows; Clock Mode's own *start on a schedule* stays and opens the saver due then; the PG button and the clock tile open the saver due now. (3) Photo Album → item 72. (4) Three original savers, built in, still frame, transform/opacity only: **Bitten Fruit** (calm, thin type, soft shifting gradient, time and a few essentials), **Data Broker** (bold rounded tiles, strong colors, big type: time, weather, next event), **Pixel Saver** (blocky landscape, sky follows the real time, drifting clouds, pixel clock; art drawn in code). (5) Kiosk Satellite → *this display's kiosk app* in Settings. (6) Tests, screenshots on every layout, docs, changelog, ROADMAP, not committed.

#### 72. Screen Saver: Photo Album (moved to the roadmap 2026-12-22)

**From you (2026-12-22, after the move):** maybe keep it simple with one album. With e.g. Immich in Home Assistant, the settings ask to pick an album and open a file-manager-style browser to choose the Immich album. Basic options: time on screen per photo, swipe to the previous or next photo, seamless transitions, and fill the empty space with a blur of the same photo or with several photos at once. If it's too heavy for the dashboard, delete the whole concept. **Claude researches this before anything is built** (weight on weak tablets especially).

**From you (2026-12-22, split from 71):** a Photo Album screen saver showing photos Home Assistant has through a photo integration; it's one of the savers the schedule can choose. Research is in 71's notes (media sources, signed URLs from `media_source/resolve_media`, tried on Immich). Plan sketch: choose albums or folders by browsing media sources in Settings; in order or shuffled, every 15 s to 5 min, fill or fit, optional time and date; resolve each photo just before it shows and preload the next; crossfade, slow drift only with motion on; the list refreshed hourly; an empty album says so and offers Night Clock. Check on the .144 tablet with the real Immich photos.

### 73 to 84: added 2026-12-23, for 3.1.0

**From you:** review the current code and the GitHub repository before changing anything. Use what's already built where possible, and fit new features into the existing design, settings and device-specific behavior. For *investigate first* items, work out what's practical and recommend an approach before committing to a complicated build. These should feel native to PG Dash without rebuilding what a good Home Assistant integration already provides. **When the group is finished:** summarize what changed, what was tested, which GitHub issues were updated, and what still needs a decision or more research (with the recommendation, dependencies and limitations for each research item).

#### 73. GitHub issues and feature requests

Check the repository for new and existing issues and requests.

- Investigate reported bugs and fix the ones still present.
- Review requests that may already be addressed.
- Where someone hasn't had a response and their issue or request is addressed, reply with a helpful explanation; if there's a setting, say where it is and how to use it.
- Update each issue's status: close completed ones, leave unresolved ones open or mark their progress.
- Don't tell anyone an issue is fixed until the behavior is verified in the current code or by testing.

**Note:** replies and closing are public. A fix made in this group isn't released until 3.1.0 is published, so show me the drafted replies first, and for fixes not yet released say *fixed in the coming 3.1.0* rather than *fixed*.

#### 74. Command Center theme: dock colors

Every dock item gets a color in Command Center. Colors go by **dock position**, not by page, so rearranging pages never puts two pages that shared a color side by side. Use the six hero colors: black, pink, blue, yellow, red, green. If black is too hard to see on the background, use white in its place. The colors must stay visible and the dock must still look good as pages are added, removed or reordered.

#### 75. All Media Off, and exclusions for every All Off

At the top of the Media page, an **All Media Off** button that turns off the relevant media players. Each media player's hold menu gets *Exclude from All Media Off* (when included) or *Include with All Media Off* (when excluded). Useful for smart photo frames and TVs that double as picture frames.

Apply the same idea to the other dashboard-wide All Off actions, such as All Lights Off: each applicable device gets a hold-menu option to include or exclude it from its action, and the choices persist. (What exists: `allOffSkip` and 3.0.6's `lightsIgnored`, *Exclude from Home page monitor*; check how they relate before adding fields.)

#### 76. Announcements: voice selection

Investigate whether HA-nnounce (https://github.com/fabioscarparo/ha-nnounce) supports choosing a voice. If it does, add controls to PG Dash's announcement settings to pick and test a voice. If the voices depend on the TTS provider, make that clear in the settings and work within what the integration supports.

#### 77. Security: Protect This House

On the Security page's All Secure card, a **Protect This House** button that sends the secure command to the chosen devices: lock the selected locks, close the selected garage doors, arm the security system if one is integrated and selected, and investigate whether supported vehicle integrations expose a suitable lock command. A section in Security settings chooses which eligible devices are included.

Work out the best way to identify supported devices and send the right commands. It must **only ever request a secure state** (lock, close, arm), never toggle anything into an insecure state. Account for unavailable devices and devices that can't do the action, and tell the user what happened. (The safety rules still apply: a garage never moves on a tap, so this asks first; arming asks first unless the display switched that off.)

#### 78. Family lists and chores: investigate first

A family section that works across all devices. Research before building. Options to review: HA Family Hub (https://github.com/JVarhol/HA-Family-Hub) and AlltagsHub (https://github.com/checkner89/alltagshub). Do either, or another Home Assistant integration, provide what's needed? Compare integrating with one against building it ourselves, and check whether either has code we could reuse under its license. A third-party integration is acceptable (like Sports and Announcements) if it's the best way to get reliable sync and these features. Explain limitations and dependencies before building.

- **Lists and activity:** several shared lists (grocery, household to-dos) that sync across devices. Use Home Assistant's people, with names and photos, to show who created, changed, checked off or commented on an item, where the solution supports it. For example, Zach adds cereal and his picture shows next to it; I check it off and it shows I completed it; a child completes a chore and everyone sees who.
- **Who's acting:** work out how to identify the person reliably on shared and personal devices. Don't assume a shared display knows who tapped; recommend a practical way to pick or identify the person when needed.
- **Recurring chores:** weekly schedules, a chore assigned to a person on chosen days. Family members mark them done, synced across devices. Include the important configuration in PG Dash if the chosen solution supports it.
- **Coin flip:** a small virtual coin in the family section. A tap lands it on heads or tails at random, with a nice animation, a subtle flipping sound and a landing sound. Quick and fun. (Motion rules still apply.)

**Findings (2026-12-23).**
- **HA Family Hub** (JVarhol, 234★, GPL-3.0, releases several times a week, 2026.12.4). A complete family dashboard of its own: 14 cards, chores with stars, rotation, approvals, rewards, goals, routines, meals, pantry, wish lists, timers, PIN sign-in on shared screens. Chores live behind its own websocket API (`family_hub/chores/list`, `complete`, `claim`, `approve`… 4,200 lines, no change notices and no documented promise it stays the same), and it fires `family_hub_chore_event`. On a shared screen the doer is whoever signed in with a PIN (an `elevation_token`), otherwise the display's login. Its lists are ordinary HA to-do lists. **Integrating:** possible, but we'd be a second front end for a large app that's moving fast and competes with PG Dash's own pages, and its API could break us at any release. **Code:** GPL-3.0, so nothing can be copied into MIT PG Dash.
- **AlltagsHub** (checkner89, 16★, Apache-2.0, 0.89, one developer, German first). A whole household app in HA's sidebar (chores, meals, money, cycle diary, pets…). Its outside surface is two to-do lists, two calendars and a few actions (`haushalt_planer.complete_task`, `add_task`, `add_shopping_item`), and direct calls from a user need its *unrestricted shared access*. Too young and too broad to build on. Apache-2.0 would allow reuse with its NOTICE, but nothing fits our no-dependency code.
- **ChoreOps** (the successor to KidsChores, 485★, GPL-3.0, 1.6.0 from Sept 2026). Chores only, with points, rotation, first-come, approvals and rewards. Everything is HA **sensors and button entities** plus actions, the most stable kind of thing to integrate. A good *optional* source later for families who want points; too much to require.
- **What HA itself gives us.** To-do lists (Local To-do and others) are shared by every user and device and update live (`todo/item/subscribe`, already used by the Tasks page). Items have no *who* field, but most lists (Local To-do, Google Tasks, CalDAV, Bring!) keep a **description**. PG Dash's own household store is `frontend/set_user_data`, so it belongs to one HA login: two phones on different logins don't share it. Anything that has to be shared between people's own phones must live in HA (a list, an item, an automation), not in our store. PG Dash already writes HA automations (alarms, 3.0), which needs an admin login.
- **Who's acting.** On a personal phone or tablet, the HA login → the `person` whose `user_id` matches: reliable, no question asked. On a shared display (the login isn't one person's, or several people use it): a **Who's this?** row of family photos, shown only when an action records a name (add, check off, comment). The choice is held ~1 minute, then forgotten. No PIN by default (a family honour system); an optional per-person PIN for checking off someone else's chore is possible later.

**Recommendation: build it ourselves on HA's own to-do lists, with no new integration required.**
1. **Family lists** (grocery, household…): any HA to-do lists the display picks, shown in the Family section with the person's photo beside each item. *Who* is kept in the item's description as a readable last line (`Added by Zach · Done by Anthony`), and comments as lines above it (`Zach: the big box`). That works in HA's own to-do card and every app too, and needs no extra storage. Lists without descriptions (the old Shopping List) work, just without names.
2. **Recurring chores**: defined in PG Dash (name, person, days, an optional time). PG Dash writes **one HA automation** that adds each day's chores to a Local To-do list *Chores* (due date, the person in the description), so chores appear even with every display off. Done = checked off, with who did it. Someone else can check off a child's chore (it says who did). No points, rewards or approvals in this item.
3. **Coin flip**: our own. A coin that spins (transform only), lands on heads or tails from `crypto.getRandomValues`, with a short flip sound and a landing *clink* made in code with WebAudio (no sound files), only after a tap. Reduced motion: it fades to the result. Sound follows a new *Sounds* switch (on by default).
4. **Later, optional:** ChoreOps support (its entities) for families who want points; nothing about it changes 1–3.

**Limits to tell users:** names need a list with descriptions; on a shared display without a Who's this? pick, an action shows the display's login; chore setup needs an admin login (it writes an automation), like alarms; changing a chore in HA's own to-do card won't change its schedule; descriptions show the *Added by* line in other apps.

**Decided 2026-12-23:** (a) build our own, (b) names in the description, (c) photos, no PIN, (d) chores now, (e) a Family page, then merged with Tasks.

**Decisions (asked):**
- (a) Build it ourselves on HA to-do lists (recommended), or integrate Family Hub?
- (b) Names in the item description (recommended), or show names only on PG Dash's own displays (simpler, but a phone on another login won't see them)?
- (c) Shared displays: Who's this? photos with no PIN (recommended), or a PIN per person?
- (d) Chores in this item, or lists and coin first with chores as their own item?
- (e) Where it lives: a **Family** page (lists, chores, coin, and 84's people) with a small Family card on Home (recommended), or all on Home?

#### 79. Calendar Card Pro: investigate

Look at Calendar Card Pro (https://github.com/alexpfau/calendar-card-pro). Could it improve PG Dash's calendar, or offer useful ideas or features? Should PG Dash integrate with it, take inspiration, reuse appropriately licensed code, or keep its own calendar? Recommend, with the tradeoffs. (PG Dash's calendar today: item 37's month and lists, 3.0.7's Day and Week.)

**Findings (2026-12-23).** Calendar Card Pro v7.1.0 (2026-12-20), MIT, ~1,400 stars, active. TypeScript on Lit 3 and dayjs, so it doesn't fit our no-dependencies bundler rules. Its main file is 1.0 MB, plus 0.8 MB for the editor and 0.5 MB for to-dos (our whole card is a fraction of that), which is too heavy for weak tablets. It has List, Columns, Grid (hours) and Month layouts, a toolbar for paging and showing or hiding calendars, adding and editing events in a popover, dated to-dos on their days and a to-do sidebar, weather beside dates or events, a person's photo per calendar, events cached so they show the moment the page opens, 41 languages, and a visual editor.

**Recommendation.**
- **Integrate (embed it as a card): no.** It would need the user to install it, it wouldn't follow our themes or layouts, and it duplicates our pages. If item 83 (custom YAML cards) is built, users could add it that way, and that covers anyone who wants it.
- **Reuse code: no.** MIT would allow it with the notice, but Lit, TypeScript and dayjs don't fit the bundler rules, and little would carry over without rewriting.
- **Keep our own calendar, and borrow ideas.** Ours already covers Day, Week, Month and phone/Mini lists with per-display calendars and colors. Worth taking, in my order of value:
  1. **Add an event from the Calendar page** (`calendar.create_event` where the calendar supports it; editing and deleting through HA's `calendar/event/update` and `calendar/event/delete` websocket calls, only where `supported_features` says so). The biggest gap. Needs its own item.
  2. **Show events instantly on load** from the last fetch kept on the display, refreshed after. Cheap and helps slow tablets.
  3. **Dated to-dos on their days** in the Calendar views (to-do items with a due date, from `todo.get_items`), checked off from there.
  4. **A person's photo for a calendar** in place of its color dot. Fits with item 84's Settings → Family.
  5. **Forecast beside each day** in Week and the lists (high/low and icon from the daily forecast we already fetch).
  6. **Show/hide calendars from the page itself** (a chip row), saved per display, instead of only in Settings.
- Each idea would be a new item; nothing is built from this one.

#### 80. Climate and Weather as separate pages

A user asked for Climate and Weather to be two pages, each with its own dock position.

- **Weather page:** start from the existing weather popup's information and layout. Consider graphs and tasteful animations that reflect the current weather, where the data supports them (low-power and motion rules apply).
- **Home's weather hold popup:** simplify it to the most useful basics, with a **Show More** shortcut at the bottom that opens the Weather page.
- **Weather dock item:** instead of an icon, the current outside temperature, with *Weather* under it, so a glance at the dock gives the temperature. Works with dock customization and with 74's position colors in Command Center. Handle a missing temperature gracefully.
- Updates never undo anyone's setup: work out how existing displays get the new page.

#### 81. Phone Home: adding a media player card does nothing

On a phone's Home: press and hold, choose *Add a Card*, pick a media player, and no card appears. Find and fix it. Verify the card appears, works, and stays on Home after a refresh.

#### 82. Phone Home: camera hold menu

Camera cards on a phone's Home have no hold popup. Give them the same relevant hold options as other camera cards, plus *Hide from Home Screen*, which takes it off Home without hiding the camera from the whole dashboard.

#### 83. Custom YAML cards: investigate first

Users may have integrations PG Dash doesn't support natively. Could PG Dash offer a custom card where the user enters raw Lovelace YAML to show a card from another integration or Marketplace project? Research: whether PG Dash can safely and reliably render existing Lovelace cards in its architecture; how the custom-card resources they need get installed and loaded; where these cards live and how users add and configure them; sizing, responsiveness and phone/tablet layouts; limitations and compatibility issues users would need to know. Recommend a practical approach before building. If full raw YAML isn't feasible, suggest the closest useful alternative.

**Findings (2026-12-23).**
- **It can be done, and PG Dash already does it.** The live camera (`_mountCameraStreams`) and the person/car map (`_mountMap`) are real HA cards made with `window.loadCardHelpers().createCardElement(config)`, put in a host marked `data-keep` so `morph()` leaves them alone on every redraw, and given `hass` on each update. A user's card would be mounted the same way.
- **Resources:** nothing for PG Dash to install or load. PG Dash runs inside a Lovelace dashboard, so HA has already loaded every resource the Marketplace (or the user) added. If a type isn't defined yet, `createCardElement` gives an error card and fires `ll-rebuild` once it is, so we rebuild then. If it's never installed, we show *This card isn't installed: custom:xyz* with a pointer to Settings → Marketplace. Kiosk Satellite runs the same HA frontend, so the same applies.
- **YAML:** HA gives cards no YAML parser, and we have no dependencies. Either we write a small parser for what card configs use (maps, lists, quoted and plain scalars, `[a, b]`/`{a: b}`, `|` blocks, comments) and also accept JSON, or we use HA's `ha-yaml-editor` when the browser has it. That one is loaded only once HA's own editor has been opened, so it's unreliable. **My recommendation is our own small parser**, tested against the example configs of common cards, with a clear error line and number when it can't read something (anchors and tags aren't supported).
- **Looks:** HA cards read HA theme variables (`--ha-card-background`, `--primary-text-color`, `--primary-color`, `--ha-card-border-radius` and others) and these pass into their shadow DOM. We set them from the PG Dash theme on the host, so a card looks close to its neighbors on every theme. Cards that hard-code colors won't match, and that's a limitation we document.
- **Size:** a card says what it wants through `getGridOptions()` (rows and columns, newer cards) or `getCardSize()` (older ones, ~50 px a unit). On Tiles we pick s, w or l from that; the user can change it like any tile, and anything taller scrolls inside the tile. Classic Home and phones use full width with the card's own height, capped at about a screen with the rest scrolling.
- **Taps and holds:** the card handles its own taps. Its `hass-more-info` events go up to HA's more-info dialog, so we catch them and open PG Dash's own popup when we have one for that entity, otherwise HA's. A hold that starts inside the card stays with the card, so PG Dash's menu (Edit, Resize, Hide, Remove) sits on a small title strip or a ⋯ corner button, and in Arrange mode the card's own touches are blocked so it can be moved.
- **Limits users should know:** PG Dash's safety rules don't apply inside these cards (a lock card unlocks without asking, a garage card moves on a tap), and the docs and editor say so. Heavy cards can slow weak tablets. Cards that need a Sections or Masonry parent, `card-mod`, or edit-mode only features may look off. Picture cards with `tap_action: navigate` take you out of PG Dash. *Interface lock* blocks adding and editing them, not using them.

**Proposed approach (to be approved before any code).**
1. A new card kind, **Home Assistant card** (`hacard`), in `CARD_REG` under a new *Other* group, so it's on the Add panel for Tiles and Classic Home and on phones. Each one is `{id, name, config}` in a profile field `haCards` (per display, exported with `PORTABLE`, `normalizeProfile`, test/updates.test.js), added with `LOCKED_ACTS`.
2. Adding it opens a popup with a **Name**, a monospaced **YAML box** (paste anything starting `type:`), and a **Preview** that mounts the card live under it, with any parse error and its line. Save puts it on Home.
3. **Also offer *Copy from a dashboard*** (my suggestion for the closest easy route): list the dashboards (`lovelace/dashboards/list`), read one (`lovelace/config`), and list its cards by type and title. Picking one fills the YAML box. Users can build the card in HA's own visual editor and bring it over without writing YAML. Optional; can come later.
4. Mounting as above (`data-keep`, `ll-rebuild`, `hass` passed down only to cards on screen), theme variables on the host, sizes from the card.
5. Demo: a fake `custom:demo-card` registered in demo/, plus a missing-type example. Tests for the parser, sizing and the profile field. Docs: a section in CUSTOMIZE.md with the limits.

**Decisions for you:**
- (a) Our own YAML parser plus JSON (recommended), or JSON only?
- (b) Copy from a dashboard in this item, or later?
- (c) Home only for now (recommended), or also as their own page?
- (d) Anyone on the display can add them (blocked by Interface lock), or admins only?

#### 84. Family: tap a person for their map and Ring device (investigate first)

Added 2026-12-23, for 3.1.0. Scale up the Family section on Home, starting a home for family features (chores and more come later; see 78).

- **Settings → Family:** a new Settings section for family features, starting with this one.
- **Tap a person's picture** in Home's Family section: a popup with their map, and a **Ring device** button for when they can't find their phone.
- **Ring device** uses the Home Assistant Companion app to make the device ring at full volume, even if it's silenced, where the platform allows it. Investigate how: which Companion app notification commands do this on Android and on iOS (for example an alarm-stream TTS or a critical notification), what each platform can and can't override (Do Not Disturb, silent mode, watches), and how to stop the ring.
- **Which device:** find the Companion app devices paired to each person's Home Assistant user (their `mobile_app` notify services and device trackers). Use a default device, and when the person has several (phone, tablet, watch), let them be chosen. Work out how that pairing is found reliably, what to do when there's none, and where the default is saved.
- **Who sees it:** admins can ring anyone's devices. Non-admins see Ring device only on their own picture, to find their own devices. For example, Zach signs in to Home Assistant on his PC: tapping his own face offers Ring device, tapping someone else's doesn't. Check how reliably PG Dash knows the signed-in user and whether they're an admin, and what a shared display signed in as one account should do.
- Nothing here may depend on the user's own Home Assistant setup; PG Dash is public.

Recommend an approach, with limitations and dependencies, before building.

**Investigation (2026-12-23), recommendation only, no code yet.**

*Already there:* tapping a face on Home opens `personSheet()` (src/ui/person.js) with place, phone status and HA's map card. Settings → Family exists since 78. So the new work is **Ring device** on that popup, plus a *Find my device* card in Settings → Family.

*How it rings* (Companion app notify commands, chosen per device by its registry `manufacturer`: Apple → iOS, else Android):
- **Android:** `message: TTS`, `data: {tts_text: "<name>, PG Dash is looking for this phone", media_stream: alarm_stream_max}`. This plays on the alarm stream at full volume and then puts the volume back. Silent and vibrate don't stop the alarm stream, and Do Not Disturb lets it through while DND allows alarms (Android's default). Alongside it, a notification with `channel: alarm_stream`, `priority: high`, `ttl: 0`, `tag: pg-dash-ring` and a *Found it* action, so the phone shows why it rang. **Stop:** `command_stop_tts` plus `clear_notification` on the tag. Optional: `command_ringer_mode` / `command_volume_level` need the app's DND permission, so leave them out.
- **iOS:** a critical alert, `push: {sound: {name: default, critical: 1, volume: 1.0}}`, `tag: pg-dash-ring`. It plays through silent and Focus *only if* the person allowed Critical Alerts for the HA app (iOS asks once; they can turn it off). It plays **once** (iOS has no looping sound from a push). **Stop:** `clear_notification` (removes it; the sound has already finished).
- **Watches:** Wear OS has its own `mobile_app_*` service and only buzzes (no alarm stream). An Apple Watch mirrors the iPhone's alert. Listed if found, labelled *buzzes only*.
- **Can't:** reach a phone that's off, offline, or has notifications for the HA app switched off; pick the sound on iOS. PG Dash will say *Sent* and nothing more, because the app doesn't report whether it rang. The popup's existing phone status warns first when the phone looks offline.
- **Repeat:** no auto-loop (it would need the display to stay open). The popup shows **Ring again** and **Stop** for 60 s after a ring.

*Which device* (no names guessed): person → `attributes.device_trackers` → trackers with platform `mobile_app` → their registry device → that device's notify service. The service is `mobile_app_<slug of the device's original name>`, so match the device's `name` (not `name_by_user`, which a rename changes); fall back to the tracker's object id. Fix along the way: `alarmPlaces()` matches `name_by_user` first, so a renamed phone gets a made-up name. **Default:** the tracker HA itself is using (`attributes.source`), else the first match. A person with several devices gets a chooser on Ring device. With none found: *No Home Assistant app linked to <name>*, plus, for admins, a pick from all `mobile_app_*` services. **Saved:** an override per person in the household (`ringDevice` {person: service}). That's HA user data, so it's **per login**, not shared with other logins. Shared would need an HA helper or an automation, as alarms do. I'd keep it per login.

*Who sees it:* `hass.user` (`id`, `is_admin`) is reliable: it's HA's own logged-in user, and person entities carry `user_id`. Admin: Ring device on everyone. Non-admin: only on the person whose `user_id` is their login. A shared display signed in as a household account (matches no person): nobody, unless an admin switches on **Settings → Family → Anyone can ring from this display** (per display, off by default, in `LOCKED_ACTS`). **Limitation:** this only decides what PG Dash shows. HA lets any user call any notify service, so it's a courtesy and not security, and the guide will say so.

*Dependencies:* only the HA Companion app; no integration. Demo: two made-up people with an Android and an iPhone, plus a mock `notify.mobile_app_*`. Untestable here: the real ring on each platform.

**Decisions for you:**
1. Is the default device per login (my pick), or shared by every login (needs a helper or automation)?
2. Should *Anyone can ring from this display* exist for shared household accounts, admin-only to switch on (my pick: yes)?
3. Android: TTS on the alarm stream plus a notification (my pick), or the notification's alarm-channel sound only (quieter, no speech)?
4. Should the `alarmPlaces()` name fix go in this item (my pick: yes, it's the same lookup)?

**Your answers (2026-12-23):** 1 per login; 2 yes; 3 *whatever finds the phone best, on repeat, and it doesn't stop until it's stopped from the dashboard or the person dismisses the alert on the phone*; 4 yes.

**Revised plan for 3 (waiting for your OK):** the Companion docs (notifications basic, critical, commands) describe no looping sound on either platform: each notification or TTS plays once. So the repeat has to come from Home Assistant, not the display (a display may close or sleep):
- An HA script `script.pg_dash_find_device`, written once by an admin through `config/script/config` (same route as the alarms' automations). Admins get *Set up Ring device* in the popup and in Settings → Family; non-admins see *An administrator needs to set up Ring device once*. A `v` variable lets a newer PG Dash rewrite an old script when an admin opens it.
- It runs `mode: parallel` with fields `service`, `platform`, `who`, `tag`. Each round sends the ring, then `wait_for_trigger` for ~30 s on: the phone's **Found it** button (`mobile_app_notification_action`, both platforms), the notification being swiped away (`mobile_app_notification_cleared`, Android only; iOS doesn't report a swipe, so on iPhone it's Found it or opening it), or a stop event. If nothing comes, it rings again. It ends with `clear_notification` and, on Android, `command_stop_tts`.
- Android round: speak *"<name>'s phone is here"* on `alarm_stream_max`, plus a `channel: alarm_stream`, `priority: high`, `ttl: 0`, `persistent` + `sticky` notification with Found it. iPhone round: a critical alert at volume 1.0 with Found it.
- **Stop** in the popup runs the same script with `action: stop`, which fires `pg_dash_ring_stop` for that tag. Any login can run a script, so it works for non-admins too. The popup shows *Ringing…* and Stop while the script is on for that device.
- Unchanged from the first plan: device lookup, per-login default (`ringDevice` in the household), *Anyone can ring from this display* (profile `ringAnyone`, admin-only, `LOCKED_ACTS`), and the `alarmPlaces()` name fix.
- **One question:** with no time limit, a phone that's off, or lost and dead, keeps getting a notification every 30 s until someone presses Stop. My pick is a safety stop after 1 hour, with the popup saying *Stopped after an hour*. The alternative is none, as you said.

#### 88. Tap the clock for Timer, Alarm and Stopwatch (added 2026-12-23, for 3.1.0)

Your words: have the clock on the home screen be a tappable item. When you tap it, a popup gives you options of timer, alarm and stopwatch; that's where you set them. If an active timer, alarm or stopwatch is going, a pill shows within the time card; if none are set, nothing is displayed. The same on mini displays; on phones some things may need to move. Move the PG button down a little and have the greeting always fill the very top of the dashboard, with a smaller font if it's too long to fit. Under that the date as it is now, and a clock: similar to the tablet's tile, modified for the space.

Built straight away, as asked (no plan stop). What it became is in the Status line above.

### 92. Efficiency and leak audit (done in 3.1.1)

See Status. The stylesheet (355 KB, 3,828 rules) is mostly the pages' and features' own styles: Starship, Synthwave and Flat's rules are about 36 KB. Parsing it takes about 7 ms on a desktop, once per page load. Splitting out the rules for other themes and layouts was measured in 93 and isn't worth it. The bundle is no longer full of comments (93). `buildModel()` still groups every entity by device for laundry and PTZ at each rebuild (about 1.6 ms of 12 on a desktop).

### 93. Menu and settings wording (done in 3.1.1)

Found in 92 by reading every Settings section and every press-and-hold menu in the demo. Each is a small text or order change; none changes a setting.

1. **Three rows called Move in one menu.** A door sensor's menu has *Move to…* (outside, inside, window), *Move to another room* and *Move* (its place in the list). Proposal: *Change type* (sub: *Outside door, inside door, window or not a door*), *Move to another room*, and *Reorder* for the last everywhere (menus, chips, Vehicles' hint "hold a car and choose Move"). The car part menu's *Move to Details* stays.
2. **The same section, two names, in one menu:** *In Outside doors & windows now* above *In Outside doors*. Use the section's name, *Outside doors*, in both.
3. **Rows in a different order from menu to menu.** *Exclude from All off* sits between the two Moves on a shortcut, between Rename and Move on a speaker; the Sports team menu puts *More settings* second where every other menu has it last. Proposal, every menu: actions · this display's switches (Show on Home, Ask before running, Exclude from All off) · Rename · Move to another room · Reorder · Hide or Remove · settings links last.
4. **Title Case where the rest is sentence case:** *Night Clock Options*, *General Settings*, *Quick Setup*, *Default Page* (also the row under it, so it reads twice), *Return to Default Page*, *Add Shortcut*, *Refresh Dashboard*, *Export Dashboard Settings*, *Import Dashboard Settings*, *Reset Dashboard to Factory Settings*, *Dashboard Tutorial*, *Install Integration*, *All Media Off* (beside *All off*, *All lights off*). Proposal: sentence case, as every other row (*Night Clock options*, *Return to default page*, *All media off*…). Proper names stay (Night Clock, Find a Device, Protect This House).
5. **Settings → Rooms' Turn all off** hides every room from this display; it reads like turning the lights off. Proposal: *Hide all* / *Show all*.
6. **Page menu links:** *Home settings* opens Home Page (a Home card's menu says *Home Page settings*), *Weather settings* opens Climate & Weather, *Announce settings* opens Announcements. Proposal: name the Settings section.
7. **Ask before running** on a toggle (input_boolean, switch) whose button says Turn on. Proposal: *Ask first* for every kind, sub *Are you sure? at every tap, on this display*.
8. **Small ones:** *Include with All Media Off* vs *Include in All off*; Vehicles' *2 of 2 shown* where every other list says *on this display*; About's *Active layout: Wide · set in Settings* (say *in Layout & Pages*); *the screensaver is set separately* in Layout & Pages (PG Dash's own is *screen saver* everywhere else; *screensaver* is kept for a kiosk app's); straight apostrophes in a few strings (*this room's devices*, *Home Assistant isn't changed* in the rename hint, History's *isn't reporting*, Alerts' *that's still happening*, first-run's *didn't work*) where the rest use ’.
9. **To consider removing:** the hidden *Size* (dashboard scaling) control: `SCALING` is off in src/ui/settings.js and its handler in src/index.js still runs for a control nobody sees. Keep it only if its redesign is planned.

**How it was built (3.1.1):** Reorder is the row and chip that change an item's place in a list (`data-act="move"`); **Move** stays where it opens a page's layout (Home's cards, thermostats, Sports), since nothing there moves to another room. Proper names stay in title case: Quick Setup, Dashboard Tutorial, Night Clock, Find a Device, Protect This House, and the Settings sections. The room menu's *Turn off lights and fans* stays: it says what it does.

### 94 to 100: added 2026-12-24

#### 94. Find my phone: spinner, then *Now ringing*

On the family locator's find button: after a press, show a spinning wheel while PG Dash reaches the device, and *Now ringing* once it answers. Check first what "answers" can mean: a Companion app notification call completes when Home Assistant hands it on, not when the phone rings, so the honest signal may be the service call resolving (or an error). Say which in the plan. Keep the spinner light (weak tablets: transform only) and stopped under reduced motion.

#### 95. Media page: group by room

A setting in Settings (the Media section) to group media players by room. **On by default, on new and existing installs** (you asked for this, an explicit exception to *updates never undo anyone's setup*; existing displays get it on once). On: players under room headings (by area; players with no room in a last group). Off: today's single list. Respect hidden players, player order and rooms switched off.

#### 96. Rooms page: photo rooms drop the icon, show an open door

When *Use Home Assistant photo for room* is on and the room has a photo, hide the room's icon. If that room has a door and it's open, show an open-door icon in the top-left corner instead; when it's closed, nothing shows. A room with no photo keeps its icon as today. Decide in the plan which doors count (outside and inside doors per `openingKind()`/`contactKinds`; not windows) and what shows for several doors.

#### 97. Person popup: only their own devices (investigate first)

The popup from tapping a person's photo lists several devices for some people. It should list only the devices assigned to that person in Home Assistant (the person's *Track device* list), and only those that support the action. Bert's popup shows devices that aren't his, including your phone. Two parts: **1.** find out on your Home Assistant why (read only) and tell me; **2.** fix the matching in PG Dash. Keep the fix generic, nothing built around one house.

**Done (3.2.0 branch, 2026-12-24).** Part 1 wasn't checked live: reading your Home Assistant from this session was refused by the permission check, so it still needs your OK. From the code, the popup's device chips are Ring device's (`ringBlock()`), and two things put other people's phones there: **(a)** for a person with no Companion app tracker in their *Track device* list (a router or GPS-only tracker, or none), `_ringInfo()` fell back to every `notify.mobile_app_*` phone for an admin (3.1.0's "pick the one to ring"), which is most likely Bert's case; **(b)** `personRingDevices()` matched a tracker's device to its notify service by the device's name first, so two devices with one name (two "Pixel 8"s) could both get the first one's service. Fixed: no fallback (the popup says to add a phone to the person's Track device list), a name shared by several devices goes by the tracker's object id instead, and watches (model or name *watch*/*Wear OS*) are left out. To confirm on your HA: look at `person.bert`'s `device_trackers` and each one's registry `platform`.

#### 98. Tile Home: Announcements tile

Let the tile Home add an Announcements tile: quick recalls for speaker groups and an Announce button, so announcing is one simple tap. Reuse item 76's announcements and the existing speaker groups.

#### 99. Family on Home

Expanded Home capabilities for family, on both Homes where it fits:
- a dedicated find button for a specific person;
- the to-do list, the chores list and similar lists;
- on the tile Home: a tile to call a specific device, and a tile that always shows a person's location.

**Also:** suggest other additions to either Home from the Family tile. **Stop for a decision** on the suggestions before building them.

**Built (3.2.0 branch, 2026-12-24), tile Home only:** `find~<person>` tiles (Find Mia: the person's Ring device phone; `find~<person>~<service>`: one phone of theirs), Small or Wide, tap rings and a second tap stops (`ring-go`/`ring-stop` now take `data-v`, the phone); the `person` tile in Wide (where, since, phone battery); `chores` tile (Wide/Large, today's board, `fam-tick`). To-do lists were already a tile (`todo`). **2026-12-24, you said build them all, and they're built** (Classic: `card.chores` and `card.todo`, hidden on every display until added (`homeV` 2), wide in the middle column, and Find in the Family card (`ring-find-open`, sheet `ring-find`); tiles `comings` (`src/core/comings.js`), `add~<todo>`, `message` (`_msgSend`, notify to each person's Ring device phone), `today~<person>`, and `people` in Large). Left out: the Assist mic on Quick add. What they were:

- **Classic Home:** a *Today's chores* card and a *To-do list* card, both hidden until added through Add a card (new Classic cards must not appear on existing displays), and a small phone button on each face in Classic's Family card for Find. Today Classic reaches Find through a tap on the face, then Ring.
- **Who came and went:** a tile with the last few arrivals and departures (Mia got home 3:42 PM), from the person entities' history.
- **Quick add to a list:** a tile with a text box (and the Assist mic where there is one) that adds to the shopping or to-do list in one step.
- **Message the family:** a tile that sends a short notification to chosen people's phones through `notify.mobile_app_*` (the same phones as Ring device).
- **Today for one person:** a tile with that person's events (by the Calendar page's photos, `calPeople`) and chores.
- **Family tile, Large:** each person with where they are and a Find button.

#### 100. Gesture navigation still sends a hold

Still happens on your Pixel after 3.1.3: swiping the gesture pill sends a hold to whatever item is under it. Investigate the cause, then fix it on every device. Ideas you gave: on a phone with the dock at the bottom, ignore touches under the dock; reserve the bottom strip of any phone screen for the system gesture. Check why 3.1.3's fix missed it first. Best done with you present (Pixel over wireless adb, as in item 6).

**Found 2026-12-24 on the Pixel 11 Pro** (gesture navigation, 1280×2856 at 3×, wireless adb at 192.168.1.124; pairing needed again that day). A touch recording (`getevent`) and a screen recording: every system swipe was short (home 162 and 328 ms, app switch 153 and 183 ms), well under `HOLD_MS` 480, and began at the very bottom edge (y 2816 to 2856 of 2856, the bottom 13 CSS px). The press landed on the Shortcuts card, which shows through the strip between the floating dock and the screen's edge (Lamps On). The hold menu was already open on the return. **Only in the Home Assistant app**: the same swipes on the demo in Chrome on the same phone opened nothing. Holding the swipe up for Recents opened a menu too. So the app's WebView gives the page a pointerdown and then nothing (no pointerup, no pointercancel), and the page isn't hidden or blurred in time (Recents keeps it visible), which is why 3.1.3's guards (`_holdAfter`: hidden, late, replaced; `_dropTouch` on visibilitychange, pagehide, blur, popstate) miss it. The app's WebView isn't debuggable (no DevTools socket), so its exact events weren't read.

### 101 and 102: added 2026-12-24

#### 101. Announcements: start fresh, and a default group

Clear the speakers ticked in the Announcements page after 15 minutes of inactivity, so whoever comes back later has a blank canvas; that nudges people to save groups for repeat sets. Let one group be the default: hold it, choose **Make default group**, and after 15 minutes of inactivity Announce ticks that group instead of clearing. Add settings to turn the timeout off entirely (it then works as now), and other options where they make sense. Say if it conflicts with anything.

**Built (branch `3.3.0`).** Decisions: inactivity means nobody touched the display (any page), as *Return to the default page* counts it. The timeout is per display: Never, 5, 15 (default, on existing displays too, as asked), 30 minutes or 1 hour. The default group is **per display** (groups are for every display, but the kitchen and the bedroom may want different defaults), a switch in the group's hold menu, and shown with Remove in Settings. Starting fresh also clears a typed message and that message's chime and volume. **Conflicts:** none in the code; two to know: with the timeout on Never, a default group has nothing to bring it back, so the switch says so; and a display used for other things all day keeps its ticked speakers until it's left alone for the whole time. Not added: putting the default back when the page opens (it'd undo a choice made a minute ago on another page).

#### 102. First install: an automatic dashboard

Double-check whether installing PG Dash for the first time can generate a new dashboard already configured with the code it needs.

**Checked: it already does, since 2.14.1** (`src/ui/firstrun.js`, `src/core/firstrun.js`, test/release2141.test.js). After the Marketplace install and a browser reload, an administrator opening any dashboard is asked **Set up PG Dash?**; **Set up** creates a storage dashboard (`pg-dash`, or `pg-dash-2`… if taken) with the README's panel view and `custom:pg-dash-next`, puts it first in the sidebar and opens it. It's asked once per user, and not where PG Dash is already on a dashboard or has saved displays. Limits: only administrators are asked (making a dashboard needs admin); the card's file loads only once a dashboard is open, so it can't appear on a Settings page or before the reload; a manual or YAML-mode install still uses the README's steps.

### 103. Time zone choice (GitHub #38), plan (2026-12-25, approved with default `auto`; built in 3.5.0)

Today about 270 places in 30 files read the browser's local time (`getHours()`, `getDate()`, `new Date(y, m, d)`, `toDateString()`); only theme schedules and birthdays use `hass.config.time_zone`.

- **New `src/core/zone.js`:** `setZone(tz)` set once per render (`''` = this device); `wallOf(d)` gives year, month, day, hour, minute, weekday in that zone (one cached `Intl.DateTimeFormat`, plain getters when the zone is the device's, so nothing changes or slows down there); `zonedDate(y, m, d, h, min)` gives the moment of a wall time in the zone (handles DST); `dayKey(d)` replaces `toDateString()` comparisons. `usDate()` adds `timeZone` to its options.
- **Move every call site over**, area by area: clock, Clock Mode and its schedule, greeting, phase and dark hours; calendar (calmonth, calextras, calendar.js, all-day `{date}` read as midnight in the zone); Up Next, alarms, timers; history graphs, hourly weather, sports, wrestling, savers, tiles. A test fails if a plain local getter is left in `src/` outside zone.js.
- **Setting:** profile `timeZone`: `auto` (follow the HA user profile's *Time zone* choice, `hass.locale.time_zone`: *server* → Home Assistant's, *local* → this device), `device` or `ha`. In Settings beside the clock format; exported; demo `tz=`.
- **Tests:** `test/release350.test.js`, run with the process in New York and Home Assistant in Chicago, including both DST changes and the midnight between them. 3.5.0 on branch `103-time-zone`.
- **Question:** default `auto` or `device`? `auto` only changes anything for someone whose HA profile already says *server* and whose device sits in another zone, which is the reporter's case; `device` is the strict "updates change nothing" reading.

### 105 to 111: added 2026-12-25

Sorted by how much new code each needs: 105 to 108 change one tile or popup each; 109 adds a tile; 110 needs a way to upload and keep photos that doesn't exist yet; 111 reuses 110's photos across every device tile, so it comes last.

**105. Sports tile logo.** On Home's tile view, the sports card shouldn't be just a color: show a graphic. Note: TeamTracker's team logos already show inside the tile's game rows (`badge()` in src/ui/tiles.js, `sportsLogos`); check what's drawn when there's no game or no logo, and give it the team's logo, the league's, or a sport icon.

**106. Hide the room name on photo tiles.** Rooms page, only while Room tiles is *Photos*, and only for a room with a photo: an option to hide its name on the tile (hold menu or Settings; per room or the whole house, your choice in the plan). If the photo is removed in Home Assistant, the tile goes back to a large tile with its name. There must always be some way to tell which room it is (for example the name on press-and-hold, or a small label).

**107. Weather day summary.** Tapping a day on the Weather page: add a brief summary such as *Sunny in the morning, clear skies in the afternoon*, plus anything important the user should know, like an emergency or a tornado warning. Check what Home Assistant gives: weather entities have no text summary, so it may be built from the hourly forecast; warnings need an alerts integration (NWS alerts, Meteoalarm and others), found automatically, with nothing shown when there isn't one.

**107, decided 2026-12-25:** the preferred alerts integration is **CAP Alerts** (github.com/seevee/cap_alerts, in the Marketplace; no API key or account; NWS, ECCC, MeteoAlarm, WMO's ~100 services, GDACS and more; one sensor per alert with `incident_platform_version`, `severity_normalized`, `event`, `headline`, `description`, `instruction`, `onset`, `expires`, `ends`, `web`). It's 0.x, so pin its format in tests. NWS Alerts and the built-in MeteoAlarm are also read when a house already has them, but only CAP Alerts is recommended. With no alerts integration found, Settings → Climate & Weather shows only what to do, with no mention of other pages: *Weather warnings: to see your weather service's warnings in PG Dash, install CAP Alerts from the Home Assistant Marketplace, then add it in Settings → Devices & services and choose your country's weather service. Your home location is filled in for you.* (link to the repo). Installed 2026-12-25 (v0.9.1, NWS, no alerts active then). **Formats, pinned from the sources** (CAP Alerts v0.9.1 `model.py`/`normalize.py`/`sensor.py`; NWS Alerts `coordinator.py`; MeteoAlarm's docs):
  - **CAP Alerts:** entity IDs carry the device's area prefix (`sensor.<area>_cap_alerts_nws_alert_count`), so never match on IDs. One `sensor` per alert: state = `severity_normalized` (`extreme`/`severe`/`moderate`/`minor`/`unknown`); attributes always `id`, `provider`, `phase` (`alert`/`update`/`cancel`/`expired`; skip the last two), `severity_normalized`, `icon`, `incident_platform_version`; when present `event`, `headline`, `description`, `instruction`, `sent`, `effective`, `onset`, `expires`, `ends` (NWS, ECCC only), `web`, `area_desc`, `stale` (only when true). Empty fields are left out. The count sensor (`active`, `upcoming`) has no `incident_platform_version`.
  - **NWS Alerts:** one sensor, state = count, attribute `Alerts`: a list of `{Event, ID, URL, Headline, Type, NWSCode, Status, Severity, Certainty, Sent, Onset, Expires, Ends, AreasAffected, Description, Instruction}`; it already drops alerts past `Ends` or `Expires`.
  - **MeteoAlarm:** `binary_sensor`, on while a warning stands; attributes of the most severe one: `awareness_level` (e.g. `3; orange; Severe`), `event`, `headline`, `description`, `instruction`, `onset`, `effective`, `expires`, `severity`.

**108. Clock tile daylight.** Tile Home's clock tile has a sun and its path to sunrise and sunset. Instead, the tile itself shows simulated daytime or nighttime following the real light outside (`sun.sun`): bright when it's light out, dark when it's dark, but clearly about outside and not just a black tile (a moon, stars, something creative). Keep it cheap on weak tablets: transform and opacity only, no blending.

**109. Room photos on temperature tiles.** On Tile Home, the thermostat and room temperature tiles show the room's photo when Home Assistant has one (your downstairs thermostat would show the family room, since that's its area). Text must stay readable on any photo. A new room temperature tile shows the room's photo, temperature and its other readings (humidity and so on); a tap opens the history and details; its hold menu has switches to show or hide each reading.

**110. Custom photos on shortcuts.** Shortcut tiles for automations, scripts, scenes and the like can get an uploaded photo. An admin can turn a photo on for all displays; for anyone else it stays on their own display, and two synced displays share it. Plan must settle where photos are kept (Home Assistant's own image upload, or the household data) and their size limits.

**111. Photos and sizes for device tiles.** Lights, switches, fans and shades can get a photo; an admin can have all displays show it. It shows wherever that one device has its own tile, anywhere on the dashboard. Also a size choice like Rooms' tiles: Large, Small or Photo (Photo with no photo stays Large). Why: on your tablet a room's light, fan, shade and switch cards are large, need scrolling and leave a lot of dead space.

**My view, as you asked:** not a bad idea, but the size choice is worth more than the photos and should come first in the item: Small alone fixes the scrolling and dead space for everyone, with no setup. Photos per device take an admin real time to set up, so keep them optional, and use the same picker and storage as 110. Also worth including: Small as the default on Mini and phones in room popups, decided in the plan.

### 112. GitHub #40: room pictures on Tile Home's room tiles (added 2026-12-25)

From your issue #40 (split out from #39). On a Tiles Home a room tile is plain black while nothing in the room is on. Add a setting like the Rooms page's *Room tiles*, for room tiles on a Tiles Home: **Plain** (default, as now, so updates change nothing) or **Photo**: a room with a picture in Home Assistant's area settings shows it behind the tile; rooms without one stay plain. The photo follows *Gray when the lights are off* (#26, profile `roomsGray`) like the Rooms page. No upload in PG Dash: the picture comes only from the area's Picture in Home Assistant. Text and chips get a fixed dark gradient scrim (no blend mode or filter, for weak tablets); load the picture at the tile's size and keep it cached across screens; a missing or broken picture falls back to plain. Sits before 109, which puts room photos on temperature tiles and should reuse this item's loading and scrim. Answer and close #40 when it's released.

### 113 to 117: added 2026-12-25

#### 113. F150 commands don't go through
About an hour before you added this (2026-12-25), you pressed Start on the F150 in PG Dash: the button spun and stayed on *Starting*, and other commands did nothing either. Find out whether it's PG Dash (the Vehicles card's command path, what it waits for before clearing *Starting*) or the vehicle integration (its entities, logs, an expired sign-in or rate limit). Check read-only on your Home Assistant: the integration's state, system log and the entities' history around that time. **Don't send any command to the truck** to test. Whatever the cause, PG Dash should never spin forever: a timeout and a plain message if the command isn't confirmed.

**Findings (2026-12-25, read-only).** The integration (FordPass) is loaded with nothing in the logs. The truck was remote-started twice that evening (about 9:15 pm and 9:45 pm local, the second ended when someone got in and drove), and each time its start switch and remote start status changed within seconds of a fresh report. A lock at 10:00 pm went *locking* then *locked* in 40 s. So the truck and integration answered; Home Assistant can't say who sent each start. PG Dash finds the truck correctly (start = the remote start switch, stop = the same switch, Extend, running = the switch). **The PG Dash hole:** the *Starting…* check runs only inside a redraw. Its 2-second timer is cleared when the card is taken off the page (Home Assistant redrawing the view, the app coming back from the background) and isn't restarted when it comes back; the redraw also returns before the check while a drag or slide is in progress. Reproduced in the demo: after taking the card out and putting it back, the timer is gone and *Starting…* clears only if something else redraws. While it shows, the car's Start/Stop/Extend are replaced by the disabled *Starting…* chip, so nothing else for that car can be pressed.

#### 114. GitHub demo: Announcements page and every page on
In the public demo, add a made-up Announcements page (fake speakers and groups, nothing real sent) so people can see it, and make sure every page is enabled in the demo. Nothing from your own Home Assistant.

#### 115. First install: Light, Dark or Auto
The default theme is Flat. During first setup, ask whether to use Light, Dark or Auto (Auto follows day and night), then tell them more themes are in Settings → Appearance. Existing displays unchanged.

#### 116. The fork solacedesigns/pg-dash-next
https://github.com/solacedesigns/pg-dash-next. You can't install it, so find out what it changes against ours (commits, diff, any notes), and what, if anything, is worth bringing in. Write up the findings and recommendations, then stop. Credit them for anything we take.

**Findings (2026-12-25).** MIT, like ours. 15 commits ahead of our 3.1.2 (its last merge from us), 44 behind. It's a rebranded "Solace" edition (`custom:pg-dash-solace`, own logo, own update entity, built as a second file), about 1,300 lines of source change. Most of it fits the owner's own house; a few pieces are generic:

| What | Where | Take? |
|---|---|---|
| Radio: a station's one ICY title (*Song - Artist*) split into song and artist, the station shown beside *Now playing* | `radioTrack()` in src/core/model.js | **Yes**, small and generic |
| Tap the big player's artwork for a full-screen picture with title and artist | `artOf()`, `artworkSheet()` in src/ui/media.js | **Yes**, small |
| Album, label and year under the title, from the player's own attributes (`media_album_name`, Music Assistant's label/year) | `playerRelease()` in src/core/release-metadata.js | **Yes**, local only |
| The same filled in from iTunes, then MusicBrainz, when missing | rest of release-metadata.js | **No** by default: sends what's playing to outside services, rate limits. At most an opt-in later |
| Lovelace cards on their own pages, from the card's YAML (`custom_pages`) | src/ui/custom-pages.js | **Your call**: a cheap first step toward the roadmap's *Pages you make yourself*, but YAML, not chosen on the display |
| Lovelace cards under Home (`home_cards`) | index.js | No: we have Home Assistant cards in Arrange Home (3.1.2) |
| Home carousel of TeamTracker cards; then moved to our Sports page | custom-pages.js | No: our Sports page replaced it, in their fork too |
| *Now Playing* card for the third-party Listening Habits card (`custom:lh-now-playing-card`, `sensor.now_playing`), detected vinyl/Shazam tracks on Media | src/core/now-playing.js | No: built around one integration in their house |
| Show/hide Home Assistant's sidebar with kiosk-mode's `disable_km` address flag | index.js `ha-sidebar-toggle` | No: we have `hideSidebar` (3.1.0, #18) |
| Theme files bundled into the main file for installs without them | themefile.js `embedded` | No: we chose jsDelivr in 7C; bundling makes the main file much larger |
| Own update entity and release metadata | selfupdate.js | No: only for their rebrand |
| Cameras ending in `_screen` no longer skipped | model.js | Maybe: check why we skip them; low priority |
| The page redraw keeps a `<details>`'s `open` | html.js `data-preserve-open` | No: we don't use `<details>` there |

**Recommendation:** one small item for the first three rows (Media page), credited to solacedesigns in the commit, CHANGELOG and README. Decide separately whether `custom_pages` goes into the roadmap entry.

#### 118. Media page, from the fork
The first three rows of item 116's table. Credit solacedesigns in the commit, CHANGELOG and README. No outside lookups.

#### 119. Pages of Home Assistant cards
Settings → Pages: *Add a page*, a name and an icon, then cards with the same sheet Home's Home Assistant cards use (paste YAML, or copy from a dashboard). Saved per display, exported. Decided 2026-12-25: Interface lock isn't a parental control, so a card's own buttons working under it is fine. The page settings carry a disclaimer: it may perform poorly on underpowered devices, it comes as is, Home Assistant's cards don't fully follow PG Dash's themes, and for something PG Dash doesn't support natively, open an issue on the repository. The same goes in Settings' Good to know. A missing custom card shows a clear message, as on Home. Small-screen layout: my choice. Build the cards only while their page is open, with a cap.

#### 117. Ideas from Dwain's Dashboard
https://github.com/dwainscheeren/dwains-dashboard-next. You like its room layout in particular. Look at: its room layout; whether a Devices page like Dwain's makes sense for PG Dash or isn't worth it; how its Settings page is laid out; anything else worth taking as an influence. Write it up with recommendations (no code copied; check its license before borrowing anything closer than ideas), then stop for a decision.

**Findings (2026-12-25).** Dwains Dashboard Next 1.19.0, MIT, TypeScript on Lit, a full dashboard strategy (not a card), Home Assistant 2026.5+. Read from its repo, docs and screenshots; ideas only, nothing copied.

*Its room layout.* A room list down the left (by floor; each card the name, temperature · humidity, count badges for lights on, motion, covers, the area photo, an icon bubble), and the room page beside it: a header with the area's photo, name, *24 devices*, quick tiles (*Lights 2 of 19 on* with a switch; *Covers* up/down, one per cover kind so blinds never move the garage), a camera button, *3 hidden unavailable*, and edit. Under it a group per kind (Lights, Covers, Scenes, Events…), each heading with its count and its own all-on/off or up/down. Phones: the photo header, each group a sideways-scrolling row, and a floating room switcher at the bottom. Also *Room activity* (a timeline: today, yesterday, 7 days) and *Air advice* (CO₂ ≥ 1200 ppm, humidity ≥ 65 %, warm and cooler outside).

| Idea | PG Dash now | Take? |
|---|---|---|
| The room's photo across the top of the room popup | Icon and name only; Rooms and Tile Home already show area pictures (`roomPicLayer()`) | **Yes**, small: static picture under the existing scrim, only when the room has one |
| A switch or up/down on each group's heading (*Lights 2 of 19 on* ⏻, *Shades* ↑↓, by cover kind) | Headings show the counts; one all-off in the header | **Yes**, small to medium; garage and gates never in a shades group |
| Go to the next room without closing the popup | Close, then tap another room | **Maybe**: a room chip in the popup's header opening a quick picker. Not a fixed room column: it costs ~300 px that tablets don't have |
| Room activity timeline | Per-device history (item 13) and the logbook already loaded | **Maybe, later**, its own item: medium, history requests are heavy on weak tablets, so only on demand |
| Air advice in a room | Readings only | **Maybe**, small; rules of thumb, off by default |
| Camera button in a room's header | Cameras only on Security | Maybe, small, rooms with a camera only |
| Count badges on room cards | `roomLine()` words (item 9) | No: the words were settled in item 9 |
| Sideways-scrolling groups on phones | Two-column grid | No: it hides devices off screen |
| *N hidden unavailable* button | *Show N offline* per group | No: we already have it |

*A Devices page.* Dwain's lists groups by kind (New devices, Maintenance, Energy, Lights, Switches, Covers, Climate, Cameras, People, Sensors…), each with a count; inside, devices by room with a per-room switch, search, *Active only* and an unavailable filter. In PG Dash most of it already lives elsewhere: Maintenance is the Alerts page (offline, low batteries, updates, repairs), Shades, Climate, Security and Media are pages by kind, and Find a Device searches every device by name, room or ID. **Recommendation: no Devices page.** If you want the rest, the cheap way is in Find a Device: kind chips (Lights, Switches, Sensors…), *On only*, and *New* (added since you last looked, to place or hide them).

*Its Settings layout.* Grouped rows (General, Dashboard layout, Advanced), each an icon in a colored circle, a title and a line under it, its state in a pill on the right, a chevron; changes wait for a Save button. PG Dash's Settings is already this shape (`SETTINGS_PAGES` groups, a state line per section, side by side on wide screens, search) and saves at once. **Recommendation: keep ours**; at most color each section's icon. No Save button: it loses changes on weak tablets that reload.

*Anything else worth a look.* A **doorbell popup** (a ring opens the camera on every display or wall tablets only, closes after 15–120 s, a pin keeps it open): PG Dash has none, **worth an item**. A per-entity **child lock** (chosen devices can't be controlled) next to our whole-display Interface lock: maybe. *Tapping a tile: open details or toggle*: we already split tap and hold. A screensaver **slideshow from Home Assistant's media**: overlaps the roadmap's picture in Clock Mode (#2). A 24-hour graph on sensor tiles: already on the 3.0 leftovers. Keyboard moving in edit mode (Tab, arrows, Escape): ours covers page order only; maybe for accessibility.

**Recommended items, if you agree:** (a) room popup: the room's photo on top and a switch or up/down on each group heading (Sonnet); (b) a doorbell popup (Opus, plan first); then, by your choice, (c) Find a Device kind chips, *On only* and *New*, (d) a room picker in the room popup, (e) Room activity, (f) Air advice.

#### 120. The room's photo at the top of the room popup
From item 117 (Dwain's room header), as a setting, off by default. The room's Home Assistant picture as a band behind the popup's heading only: short (about the heading's height), under a scrim so the name, status and buttons stay readable in every theme, never pushing the tiles down much. A subtle touch of personality, not a hero banner. Reuse `roomPicLayer()` and the broken-picture handling; rooms without a picture look as now. Static picture, nothing moving (weak tablets). Plan first.

#### 121. Find a Device: type filters, On only, New devices
From item 117 (Dwain's Devices page), instead of a Devices page. In Settings → Find a Device: chips for the kinds (Lights, Switches, Fans, Shades, Locks, Sensors…, only kinds the house has), *On only* (what's on, open or playing), and *New devices* (added since this display last looked, to place or hide them; work out in the plan how "new" is known: the entity registry's created time if Home Assistant gives one, else what this display has seen). Works with the search and *Select several*. Plan first.

#### 122. Room activity timeline
From item 117. A button in the room popup opens what happened in that room, newest first, grouped by day: *Today*, *Yesterday*, *7 days*. Lights, switches, fans, doors and windows, locks, motion, shades, media, heating and cooling, and readings. Who did it where Home Assistant knows (item 13's logbook and `whoDid`). Repeated motion from one sensor bunched (a few minutes apart), small reading changes left out (about 1°, 5 %), short heating cycles left out. Loads only when opened, only the room's shown devices, with *Show more*; a failed request and an empty day say different things. Reuse src/core/statehistory.js and `_loadStateHistory()` where they fit. A switch per display, on by default, in Settings → Rooms (*Room activity*, the same on/off switch as the page's other rows), confirmed by you 2026-12-26; off removes the button: loading only on demand already costs nothing until it's opened, so the setting is for weak tablets where an accidental tap would stall, and for displays that shouldn't show it. Plan first.

#### 123. Airing tips
From item 117. A short line under a room's readings in its popup, and on its Rooms page card, only when there's something to say: stuffy (CO₂ at or above about 1,200 ppm), humid (about 65 % or more, airing suggested only when it's drier outside), warm (about 26 °C / 79 °F or more and at least 2° cooler outside, from the weather). Never a popup, a sound or an alert. Rules of thumb, so a setting per display, off by default. Only rooms with those readings; nothing changes for houses without them. Plan first.

#### 124. A room's camera, from the room popup
From item 117. In a room with a camera (by its area), a small camera button in the room popup's heading, beside the existing buttons; a tap opens the same live-view popup Security uses (`cameraSheet()`), and closing it goes back to the room. Several cameras: the button opens a short pick list, or the first then the others in its popup, decide in the plan. Rooms without a camera show nothing. Nothing streams until it's tapped, and nothing else on the dashboard moves. Hidden cameras (Security's hide list) don't show. Plan first.

## Roadmap research notes

The roadmap's ideas from the 2026-12-18 brief. **These are for research and discussion only. Don't build any of them until I approve it as a punch-list item.** When one comes up, write up what you find and recommend, then stop.

- **Pages you make yourself** (roadmap: *Pages you make yourself*). For example, a Network page with Pi-hole's filtering and a UniFi Wi-Fi switch. Look at whether it's feasible, how it would be built, what makes it safe (which devices and actions a page could hold, and the interface lock), how it's set up, where it's saved, and how it sits beside the built-in pages without being fragile. Item 5's Custom Home room is a first step.
- **Arrange and resize cards freely** (roadmap). Look at [Panalume](https://github.com/leacho73/panalume)'s drag, resize and move. Check how it would keep responsive layouts working, save per display and per layout, stay accessible, and have a reliable *reset* to undo it.
- **Sports scores with TeamTracker** (roadmap). For displays whose Home Assistant has [TeamTracker](https://github.com/vasqued2/ha-teamtracker). Look at how its entities could be found, chosen, shown and hidden when it isn't installed, with the rest of PG Dash never depending on it.
- **Beta features** (roadmap). A *Beta* tab in Settings for trying newer, less-tested features, with the stable version as the default. Beta settings, controls and text show in the display's accent color where they'd otherwise be white. Look at how the feature flags are built, opting in and out, where it's saved, safe defaults, turning a beta feature off cleanly, and the labels.
- **Your settings follow you** (roadmap). Setup asks *Who are you?*, or recognizes the signed-in Home Assistant user. Settings are then saved per person through Home Assistant, so things I hide on my phone are also hidden on the tablet I use. A whole-house option with no person stays. Look at how the user is identified, secure storage, syncing, conflicts with per-display settings and layouts, privacy, moving existing displays over and opting out, and whether it can be done reliably. `src/core/profiles.js` already keeps profiles, and the existing `person` field is part of the picture.
- **More ways to personalize** (roadmap). Look at [myHA Theme Park](https://github.com/jingle-jew/mha-theme-park) for customization ideas per display: palettes, settings per display or layout, card shapes and surfaces, navigation styles, backgrounds, chart styles, subtle animation that respects reduced motion, and presets you can export and import. Pick only what fits PG Dash's design, accessibility and performance. Check the license before reusing code. Item 7's theme format may be the place for much of it.
- **Animation ideas** (no roadmap entry yet). Review the animated UI elements in [this post](https://x.com/Ethanm876/status/2133277869728301491). For each one, say what it does, where it could fit in PG Dash, what it costs in performance and accessibility, and whether it's worth exploring. A post on X may need me to open it, so ask if you can't read it.
- **Family location** (roadmap: *Better family location*). A reference picture I liked: the people listed beside a large map, with the selected person highlighted, and each person's home or away status and battery shown clearly. The same picture also had vehicle cards (battery, range, charging, climate, location), which fit the roadmap's Vehicles page. (The picture itself was lost in the handoff.)

## Where items 14 to 39 came from

A handoff brief dated 2026-12-18, numbered 1 to 36. The original is on this laptop outside the repo. Its numbers, for reference:

| Brief | Here | Brief | Here | Brief | Here |
|---|---|---|---|---|---|
| 1 | 14 | 13 | 37 | 25 | 20 |
| 2 | 15 | 14 | 22 | 26 | 38 |
| 3 | 35 | 15 | 24 | 27 | 39 |
| 4 | 36 | 16 | 28 | 28 | not PG Dash* |
| 5 | 10 | 17 | 25 | 29 | not PG Dash* |
| 6 | 29 | 18 | 18 | 30 to 36 | Roadmap research notes |
| 7 | 30 | 19 | 16 | | |
| 8 | 23 | 20 | 17 | | |
| 9 | 21 | 21 | 33 | | |
| 10 | 32 | 22 | 27 | | |
| 11 | 31 | 23 | 34 | | |
| 12 | 19 | 24 | 26 | | |

\* Brief items 28 (the UniFi doorbell-to-Sonos blueprint) and 29 (an entity ID naming cleanup in my own Home Assistant) aren't PG Dash work, so they're not tracked here.

---

## Found along the way

Things noticed while working on another item. Don't fix them unless I ask.

- The .144 Fire tablet loads two copies of PG Dash: `/local/pg-dash-next-2.11.0.js` and the HACS `/local/community/pg-dash-next/pg-dash-next.js` (2.13.0). The 2.11.0 file registers the card first, so that tablet runs 2.11.0. Remove the old `/local` resource in Home Assistant (Settings → Dashboards → Resources). This may be related to item 14. **Checked 2026-12-20: fixed.** Home Assistant now has one PG Dash resource (the Marketplace copy); the old `/local/pg-dash-next-2.11.0.js` file is still on disk but nothing loads it. The 100 old `/config/www/pg-dash-next-*.js` copies (0.1.0 to 2.11.0) were deleted 2026-12-20; nothing referenced them.
- *Play together* (`groupSheet()`, `src/ui/player.js`): each row's name sits in a `span.gt`, and `.gt` is also the class of the Around the house tiles, so the name gets drawn as a pill. Seen on Mini in item 10's screenshots. **Fixed in 2.47.0:** the name is a `span.t` now, like the other pick rows.
- Calendar colors come from a hash of the calendar's ID (`colorFor()`, `src/ui/home.js`, 8 colors), so two calendars can share one. The demo's Family and School both get `#e0679b`. Giving calendars distinct colors would change the Calendar page on update, so it's a decision for item 37. Found in item 22. Item 37 (2.14.3) left it as is; still your decision. **Fixed in 2.47.0:** `calendarColors()` in src/core/calcolors.js gives them in order of name; household `calColors` (Settings → Calendar → Colors) chooses one for every display.
- Mini (800×480): the clock card's timer row overlaps itself: the time (*22:59*) sits under the pause and +1 buttons. Seen in the demo while checking 8c, and it's the same without the birthday overlay. **Fixed in 2.47.0:** on Mini each timer is a chip (`miniTimers()` in src/ui/timers.js) that opens the Timer popup, which now lists the running timers with their controls.
- `test/demo.test.js`'s check (*the demo holds no outside address…*) fails: the Home Assistant card's mock answers in `demo/mock-ha.js:267-268` use `192.168.1.20`. Seen 2026-12-21 while finishing item 57; a made-up name such as `homeassistant.local` would pass. **Fixed in 3.0.0:** the test allows the About card's made-up LAN address (`http://192.168.1.20:8123`, `192.168.1.20/24`); checked 2026-12-24, all 8 demo tests pass.
- Wide, Steampunk, 1280×800: Up next in the first column is squeezed so its event's second line is cut off. It was the same before 2.42.0; seen while checking the new Home cards **Fixed in 2.46.2:** with under one event of room (a container query on `.agenda`), the next event shows alone on one line.

- 2026-12-22 (item 67): on Mini, Clock Mode's quick-action buttons sit at the left and Lights off is cut to *Light…*, while the hint takes the rest of the row (`.pg[data-layout=mini] .ck-ctl` nowrap). Seen at 800×480. **Fixed in 3.1.0 (2026-12-23, you asked):** on Mini the hint sits just above the buttons (absolute, `bottom:100%`), so the buttons are centered with their whole names.

- 2026-12-22 (item 68): the clock tile's existing Digital look at Wide size on a 1280×800 Standard grid: the date sits under the large time and the watching pills are cut off at the bottom (two pills plus an alarm don't fit 2×1). Same before 68; the new Stacked and dial looks use a side column with one pill instead. Not changed. **Fixed in 3.1.0 (2026-12-23, you asked):** Wide Digital is now the time (smaller, `clamp(52px,7.2vw,84px)`) beside the side column with the date, one alarm and one pill (`tt-dw`), as Stacked and the dials have.

- 2026-12-23 (while checking the item 68 fix): Classic Home at 1024×600 (Wide layout): the clock card's timer and washer pills overflow below the card onto the weather cards. **Fixed in 3.1.0 (2026-12-23, you asked):** the card's pills stay on one line (sideways when there are many), and under 700 px tall the Wide clock card's time, greeting and padding are smaller. (Wide on a 1024-wide screen is wider than the screen anyway; Auto picks Compact there.)

- 2026-12-25 (item 111): Tile Home's Shortcuts tile (`tt-sc`) in the headless demo at 1280×800 shows its buttons' icons but not their names, though the names are in the page with a normal color and size. Same before item 111. Not checked on a real browser; may be a headless drawing quirk.

- 2026-12-26 (item 122): `_loadStateHistory()` (src/index.js) finds people with `x.entity_id.startsWith('person.')` over `Object.values(hass.states)`, which throws if any state object has no `entity_id`. Home Assistant's always do; the demo's didn't for item 122's loader, which uses the state's key instead. Harmless on real installs.
- The model's weather entry converts its temperature with `units.chosen` (src/core/model.js, `weather.push`), while every other reading uses `units.temp`. The same in practice today (with *Auto* both leave the weather's own unit), but a weather entity in a unit other than Home Assistant's would show unconverted on an Auto display. Seen 2026-12-26 during item 123.

## Start now

Begin with the item I name, or else the first one in **Status** that isn't done. Read the code it touches, give me your short plan, and wait for me to say go.

- 2026-12-25 (item 113): a car's *Starting…* / *Stopping…* check runs only inside a redraw. `disconnectedCallback()` clears `_carTimer` and `connectedCallback()` doesn't restart it while `_carPending` holds a car, and `_render()` returns before `_carCheck()` while `_drag` is set. Then the 2-minute timeout isn't checked either, and the car's Start/Stop/Extend stay replaced by the disabled chip until something else redraws. Reproduced in the demo by taking the card out and putting it back. Fix when you want it: a timer per pending car that doesn't depend on redraws, restarted on reconnect, the check before the drag return, and a tap on *Starting…* to stop waiting.
