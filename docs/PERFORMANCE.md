# Measuring PG Dash's performance

PG Dash runs on everything from a fast laptop to an old wall tablet, so a change that looks free on one can cost a weak display dearly. The scripts in `scripts/bench/` measure the real card, in the demo's made-up house, the same way every time, so a fix can be checked before and after and one release compared with the next. They are development tools only: nothing here is installed, shipped or run by `npm test`.

## What you need

- **Node 20 or later**, as for the rest of the repository.
- **Playwright's `playwright-core`** and a **Chromium** it can drive. Neither is a dependency of the project: point at an installed copy with `PLAYWRIGHT=/path/to/playwright-core/index.mjs` and `CHROMIUM=/path/to/chrome`, as `npm run settings:visual` does. Without `CHROMIUM`, Playwright's own Chromium is used.
- **Linux** for the CPU figures: they come from `/proc/<pid>/stat` of the browser and every process under it. On another system the other figures still work and CPU reads 0.
- **A built card:** the scripts serve the repository themselves and load `dist/pg-dash-next.js`, so run `npm run build` after changing the source.

```sh
export PLAYWRIGHT=/path/to/playwright-core/index.mjs CHROMIUM=/path/to/chrome
npm run build
node scripts/bench/bench.mjs                                   # the six-way comparison, about 4 minutes
node scripts/bench/compare.mjs tmp/bench/<commit>-desktop.json
```

Each script starts its own local server on a free port (`PORT` to choose one), and stops it when done.

## The scripts

| Script | What it tells you |
|---|---|
| `bench.mjs` | The main measurement: CPU, main-thread work, frame pacing, layers, start-up and a short trace, for each configuration. Writes a JSON file. |
| `compare.mjs` | One result file as a table, or two side by side with the change in each figure (`--md` for Markdown). |
| `animations.mjs` | Every animation running in the card, what it animates and where, and Chrome's verdict: on the compositor (GPU), or ticking on the main thread, and why. |
| `paints.mjs` | What paints, invalidates or recalculates style each second, by element, and what keeps asking for frames. |
| `hacards.mjs` | Whether Home's embedded Home Assistant cards survive state changes, a redraw, a card above them coming and going, and a page change, or get rebuilt. |
| `micro.mjs` | How long the card's own work takes in the page: a model rebuild, a redraw, an unchanged redraw, the context, the visibility check per entity; the stylesheet's size. |
| `../soak.mjs` | A long run with a busy, large home: rebuilds, memory, subscriptions and console messages minute by minute, then 50 remounts. Serve the repository on port 8765 first (see DEVELOPMENT.md). |

## The configurations

`bench.mjs` runs, by default, the **six-way comparison** that item 221 established. Tile View and Classic Home, the costliest theme (Dead End ’77, `skin=sakura`) and the plainest (Flat), with and without the strip along the bottom (the calendar ticker before 5.0, the News Feed since; the configurations without it say `feed=off`, which an older build ignores, and `ticker=on` turns an older build's ticker on):

| | Home | Theme | Ticker / News Feed |
|---|---|---|---|
| A | Tiles | Dead End ’77 | on |
| B | Tiles | Dead End ’77 | |
| C | Tiles | Flat | on |
| D | Tiles | Flat | |
| E | Classic | Dead End ’77 | on |
| F | Classic | Flat | |
| G | Classic | Dead End ’77 | (not in the default six) |
| H | Classic | Flat | on (not in the default six) |

Choose with `CONFIGS=A,C,G`, or give any demo query of your own: `CONFIGS='skin=winter,skin=fall'` measures two themes. Every configuration uses the same demo house, viewport, timing and Chromium.

## How a configuration is measured

1. A fresh browser loads the demo with no setup and no demo bar, and waits until the card has drawn a page (*ready*, also the page's own DOMContentLoaded and load times, network requests and bytes).
2. It waits `SETTLE` seconds (6) for start-up work and theme files to finish.
3. **CPU and main thread**, for `WIN` seconds (15), with nothing of the bench's own asking for frames: CPU time of every Chromium process (renderer, GPU process and the rest), Chrome's main-thread task, script, style and layout time, how many style and layout passes ran, and how many times the card rebuilt (`_refresh`), redrew (`_render`) or changed its DOM.
4. **Frame pacing**, in a separate window of `FWIN` seconds (5): a `requestAnimationFrame` probe records every frame interval. It runs apart from step 3 because the probe itself asks for a frame every vsync, which adds main-thread work; 221's first figures included it and were corrected.
5. **Layers** (Chrome's compositor layer count) and a **trace** of `TRACE` seconds (5): paint, raster, layerize, layer updates, timers, animation frames, commits, frames drawn and dropped, GPU buffer swaps.

`REPS=2` repeats every configuration; `compare.mjs` averages the runs. In 221, two runs of the same build agreed within about 2 to 6 points of CPU; a smaller difference isn't a change.

## What the figures mean

| Figure | Meaning | Lower is better? |
|---|---|---|
| `cpu` | Percent of one CPU core, all Chromium processes together (`cpuBy`: by process type; `renderer` is the page, `gpu-process` the compositor and GPU work). 100 = one full core. | yes |
| `mainMsPerS` | Milliseconds of main-thread work per second; at 1000 the main thread never rests. A slower CPU multiplies it. | yes |
| `stylesPerS`, `layoutsPerS` | Style recalculations and layouts per second. On an idle page with nothing moving these should be near 0; 60 or 120 means something is animating on the main thread every frame. | yes |
| `trace.Layerize`, `trace.Paint`, `trace.RasterTask` | ms per second spent building layers, painting and rasterizing. A theme animating `background-position` or `mask-position` shows up here. | yes |
| `frames.fps`, `p50`, `p95`, `p99`, `max` | Frame rate and frame intervals (ms). At 60 Hz a frame is 16.7 ms; `over20pct` is the share of frames that took longer than 20 ms, `over34` how many took longer than two frames. | fps higher, the rest lower |
| `layers` | Compositor layers. Each costs GPU memory; many moving layers cost main-thread time in every frame. | yes |
| `ready` | ms from navigation to the first drawn page. Includes the demo's own start-up. | yes |
| `longTasks`, `loadLongTasks` | Main-thread tasks over 50 ms while measuring, and while loading: `[start ms, duration ms]`. | fewer |
| `anims`, `skies` | Animations running in the card, and weather-sky painters alive. | – |
| `heapMB`, `nodes`, `listeners` | JavaScript memory, DOM nodes and event listeners at the end. For leaks, use `soak.mjs`. | steady |
| `counts` | The card's rebuilds, redraws and DOM changes while measuring. The demo changes some states on its own, so these aren't 0. | – |

Each result file starts with `meta`: the PG Dash version and commit (with `dirty` when `src/`, `dist/`, `themes/` or `demo/` had uncommitted changes), when `dist/` was built, Chromium's version, the GPU renderer string, CPU model and threads, memory, operating system, the profile, viewport, throttling and timing. `compare.mjs` prints any difference in these first: a change of Chromium, GPU or viewport can explain a difference on its own.

## Hardware acceleration, CPU slowdown and viewports

- **The GPU is used** (`--enable-gpu --ignore-gpu-blocklist`): headless Chromium otherwise draws in software, which makes compositor work look like main-thread work and every theme look far costlier than it is. Check `meta.renderer` names your real GPU (221: *Mesa Intel Iris Xe*), not *SwiftShader*.
- **Profiles:** `PROFILE=desktop` (the default) is the real GPU at **1512×982, 2× pixel density** (a 14" MacBook Pro's default resolution). `PROFILE=weak` is a **weak-tablet stand-in**: software GPU, CPU slowed 4×, 1280×800 at 1×. Any of `W`, `H`, `DPR`, `GPU=0|1`, `THROTTLE` overrides the profile. 221 also measured 1920×1080, 1024×768, 768×1024, 390×844 at 3×, 800×1280 and 600×1024.
- **`THROTTLE=4`** slows the page's CPU four times while measuring (Chrome's CPU throttling); `LOADTHROTTLE` does the same while loading. `UNCAPPED=1` turns off vsync and the frame-rate limit, to see whether a page could keep up with a faster display.
- **Throttling and the weak profile are simulations.** They're a stress test, not a device: never report them as what a real tablet, an Echo Show or a 120 Hz MacBook Pro does. In particular a 4× slowdown is *not* the same as a 120 Hz display; it only shows which work would no longer fit in a shorter frame. Result files mark them `simulated: true`, and `compare.mjs` shows *(simulated)*. Keep real-hardware results apart from simulated ones, and say which is which.
- **Real hardware:** run a test build on the display itself and watch it, or connect Chrome's remote debugging to an Android tablet or Kiosk Satellite (`chrome://inspect`) and use the Performance panel. Physical-device results come from that, never from these scripts.

## The demo

- **The house** is `demo/house.js`, the same made-up home the screenshots use: about 200 entities. `PAD=3600` adds 3,600 made-up sensors to every update, about the size of a large real home (221: +4 points of CPU).
- **The demo's cameras** are animated SVGs; no real camera is. With the animation, Tile View looked about twice as costly as it is, so the benches serve them still. `STATICCAM=0` keeps the animation.
- **The demo keeps changing a few states** (a timer, a washer, the media), as a lived-in home does; that's why `counts` isn't 0 on an idle page.
- **`URLX`** adds a demo query to every configuration, such as `URLX=hwx=1` (Classic Home's Time card with the weather). `CLOCK=1` measures with Clock Mode open.
- **Known demo quirks:** `cams=0` still gives three cameras; `fx=0` doesn't switch the weather sky off, because `normalizeProfile()` honours `weatherFx` only with `fxV ≥ 1`.

## Comparing builds and releases

The figures only compare fairly on the same machine, the same Chromium and the same profile. To compare two builds:

```sh
git checkout v4.0.4 && npm run build && OUT=tmp/bench/v4.0.4.json node scripts/bench/bench.mjs
git checkout -                 && npm run build && OUT=tmp/bench/now.json    node scripts/bench/bench.mjs
node scripts/bench/compare.mjs tmp/bench/v4.0.4.json tmp/bench/now.json
```

`REPS=2` (or more) for anything you'll act on. Keep the result files of each release (the project keeps its own baselines outside the repository) so the next release can be compared with them on the same machine.

**Before and after a fix** (as 228 must): run the same configurations on the commit before the fix and after it, then compare. Also run each modified theme on its own (`CONFIGS='skin=<theme>'`), and the `weak` profile, and check the look hasn't changed with screenshots.

## Known limits

- Headless Chromium on a laptop isn't a wall tablet: different GPU, driver, memory, display refresh and no real touch. These scripts find costly work and show whether a change removes it; they don't predict a device's frame rate.
- CPU figures are Linux-only.
- The trace window is short (5 s); a rare hitch can be missed. `soak.mjs` covers long runs.
- `animations.mjs` reports Chrome's composite-failure reason as a number: a bit field from Chromium's `CompositorAnimations::FailureReason`; look the bits up in Chromium's source. Unsupported properties are named beside it.
- `hacards.mjs` measures the demo's stand-in Home Assistant cards, not real ones.

## A light regression check (proposed, not added)

`npm test` stays fast and deterministic, so no timing-based check is in it. A cheap check that wouldn't be flaky could count things rather than time them: on Classic Home and Tile View with Flat, after settling, **no running animation ticking on the main thread, no weather-sky painter asking for frames while it isn't painting, and style recalculations near 0 per second** on an idle page. Each of 221's three findings would have failed it. It needs a browser, so it would run beside `npm run settings:visual`, not in `npm test`. Not added: to be discussed first.
