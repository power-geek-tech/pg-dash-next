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
- [-] 15. Review someone else's version of PG Dash (dropped 2026-12-18: not needed)
- [-] 16. Climate: the bottom of the thermostat cards is cut off (folded into item 4 on 2026-12-18)
- [-] 28. iOS: a Wyze camera's thumbnail doesn't show its snapshot (dropped 2026-12-18: Wyze cameras don't provide a snapshot in Home Assistant, so there's nothing for PG Dash to show)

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
- Wide, Steampunk, 1280×800: Up next in the first column is squeezed so its event's second line is cut off. It was the same before 2.42.0; seen while checking the new Home cards **Fixed in 2.46.2:** with under one event of room (a container query on `.agenda`), the next event shows alone on one line.

## Start now

Begin with the item I name, or else the first one in **Status** that isn't done. Read the code it touches, give me your short plan, and wait for me to say go.
