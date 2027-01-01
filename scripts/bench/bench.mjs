// PG Dash performance bench (items 221 and 233). Runs the demo's made-up house in each configuration with the same viewport,
// timing and Chromium, and measures CPU, main-thread work, frame pacing, layers, start-up and a short trace.
//
//   PLAYWRIGHT=/path/to/playwright-core/index.mjs CHROMIUM=/path/to/chrome node scripts/bench/bench.mjs
//
// Writes one JSON file (OUT, default tmp/bench/<commit>-<profile>.json): {meta, results}. Compare two with compare.mjs.
// Everything is in docs/PERFORMANCE.md. Options (environment):
//   CONFIGS  which configurations, comma-separated (default A,B,C,D,E,F, the six-way comparison); a letter below or a
//            demo query of your own, such as 'skin=winter'
//   PROFILE  'desktop' (default: the real GPU, 1512×982 at 2×, a 14" MacBook Pro's default) or 'weak' (a weak-tablet
//            stand-in: software GPU, CPU slowed 4×, 1280×800 at 1×; simulated, never a real device)
//   W, H, DPR, GPU=0|1, THROTTLE (CPU slowdown while measuring), LOADTHROTTLE (also while loading), UNCAPPED=1 (no vsync)
//   SETTLE (s before measuring, 6), WIN (s of CPU, 15), FWIN (s of frame pacing, 5), TRACE (s of trace, 5), REPS (1)
//   PAD      extra made-up entities, for a large home (0)    CLOCK=1  measure with Clock Mode open
//   STATICCAM=0  keep the demo cameras' animation           URLX     extra demo query for every configuration
import {env, chromium, exe, serve, demoUrl, stillCameras, cardReady, chromeArgs, treeCpu, cpuPercent, machine, save} from './lib.mjs';

/**
 * The six-way comparison (A to F) and two more: Tile or Classic Home, Dead End ’77 (the costliest theme) or Flat, the strip along the
 * bottom on or off. Since 5.0 (item 230) that strip is the News Feed, on by default, so the off ones say feed=off; ticker=on stays for
 * builds before 5.0, where it turned the calendar ticker on (a newer build ignores it, an older one ignores feed=off).
 */
export const CONFIGS = {
  A: 'home=tiles&skin=sakura&ticker=on', B: 'home=tiles&skin=sakura&feed=off', C: 'home=tiles&skin=flat&ticker=on', D: 'home=tiles&skin=flat&feed=off',
  E: 'skin=sakura&ticker=on', F: 'skin=flat&feed=off', G: 'skin=sakura&feed=off', H: 'skin=flat&ticker=on',
};
const PROFILES = {desktop: {W: 1512, H: 982, DPR: 2, GPU: true, THROTTLE: 0}, weak: {W: 1280, H: 800, DPR: 1, GPU: false, THROTTLE: 4}};
const prof = PROFILES[env.PROFILE || 'desktop'];
if (!prof) throw new Error(`PROFILE must be ${Object.keys(PROFILES).join(' or ')}`);
const num = (k, d) => (env[k] != null && env[k] !== '' ? +env[k] : d);
const W = num('W', prof.W), H = num('H', prof.H), DPR = num('DPR', prof.DPR), GPU = env.GPU != null ? env.GPU !== '0' : prof.GPU, THROTTLE = num('THROTTLE', prof.THROTTLE);
const SETTLE = num('SETTLE', 6), WIN = num('WIN', 15), FWIN = num('FWIN', 5), TRACE = num('TRACE', 5), PAD = num('PAD', 0), REPS = num('REPS', 1);
const pick = (env.CONFIGS || 'A,B,C,D,E,F').split(',').map(s => s.trim()).filter(Boolean);
const tag = `pgbench${process.pid}`, args = chromeArgs(tag, {gpu: GPU});
const TRACED = ['Paint', 'PaintImage', 'RasterTask', 'Layout', 'UpdateLayoutTree', 'PrePaint', 'Layerize', 'UpdateLayer', 'FunctionCall', 'TimerFire', 'FireAnimationFrame', 'Commit',
  'ProxyMain::BeginMainFrame', 'DrawFrame', 'SkiaOutputSurfaceImplOnGpu::SwapBuffers', 'Decode Image', 'ImageDecodeTask'];

/** Adds `n` made-up entities to every update the card gets (in the states, not the registries), as a large home has. */
function padStates(n) {
  const card = window.__card, extra = {};
  for (let i = 0; i < n; i++) extra[`sensor.extra_${i}`] = {entity_id: `sensor.extra_${i}`, state: '1', attributes: {friendly_name: `Extra ${i}`}, last_changed: '', last_updated: ''};
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(card), 'hass').set; let from, merged;
  Object.defineProperty(card, 'hass', {configurable: true, get() { return this._hass; }, set(h) { if (h.states !== from) { from = h.states; merged = {...h.states, ...extra}; } setter.call(this, {...h, states: merged}); }});
  card.hass = card._hass;
}

async function measure(base, name, q) {
  const browser = await chromium.launch({executablePath: exe, args});
  const ctx = await browser.newContext({viewport: {width: W, height: H}, deviceScaleFactor: DPR});
  const page = await ctx.newPage(), errs = [];
  await stillCameras(page);
  page.on('pageerror', e => errs.push(e.message));
  await page.addInitScript(() => {
    window.__lt = [];
    try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({type: 'longtask', buffered: true}); } catch {}
  });
  let bytes = 0, reqs = 0;
  page.on('response', async r => { reqs++; try { bytes += (await r.body()).length; } catch {} });
  if (env.LOADTHROTTLE) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', {rate: +env.LOADTHROTTLE});
  const t0 = Date.now();
  await page.goto(demoUrl(base, q));
  await cardReady(page);
  const ready = Date.now() - t0;
  const nav = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return {dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd)}; });
  if (PAD) await page.evaluate(padStates, PAD);
  if (env.CLOCK) await page.evaluate(() => window.__card._openClock({tapped: true}));
  await page.waitForTimeout(SETTLE * 1000);

  // 1. CPU and main-thread work, with nothing of the bench's own asking for frames.
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  if (THROTTLE) await cdp.send('Emulation.setCPUThrottlingRate', {rate: THROTTLE});
  const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const m0 = await metrics(), ltBefore = await page.evaluate(() => window.__lt.length);
  await page.evaluate(() => {
    const card = window.__card; window.__cnt = {render: 0, refresh: 0, mut: 0};
    for (const k of ['_render', '_refresh']) { const f = card[k].bind(card); card[k] = (...a) => { window.__cnt[k.slice(1)]++; return f(...a); }; }
    window.__mo = new MutationObserver(l => { window.__cnt.mut += l.length; });
    window.__mo.observe(card.shadowRoot, {subtree: true, childList: true, attributes: true, characterData: true});
  });
  const c0 = treeCpu(tag), w0 = Date.now();
  await page.waitForTimeout(WIN * 1000);
  const c1 = treeCpu(tag), secs = (Date.now() - w0) / 1000, m1 = await metrics();

  // 2. Frame pacing, in a window of its own (a requestAnimationFrame probe asks for a frame every vsync, which costs work itself).
  await page.evaluate(() => { window.__f = []; let last = performance.now(); const tick = t => { window.__f.push(t - last); last = t; window.__fr = requestAnimationFrame(tick); }; window.__fr = requestAnimationFrame(tick); });
  await page.waitForTimeout(FWIN * 1000);
  const stats = await page.evaluate(ltBefore => {
    cancelAnimationFrame(window.__fr); window.__mo.disconnect();
    const f = window.__f.slice(2).sort((a, b) => a - b), n = f.length, mean = f.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(f.reduce((a, b) => a + (b - mean) ** 2, 0) / n), q = p => f[Math.min(n - 1, Math.floor(p * n))];
    const sr = window.__card.shadowRoot, pg = sr.querySelector('.pg');
    let anims = -1; try { anims = sr.getAnimations({subtree: true}).filter(a => a.playState === 'running').length; } catch {}
    return {frames: {fps: +(1000 / mean).toFixed(1), p50: +q(.5).toFixed(1), p95: +q(.95).toFixed(1), p99: +q(.99).toFixed(1), max: +f[n - 1].toFixed(1), sd: +sd.toFixed(2),
      over20pct: +(100 * f.filter(x => x > 20).length / n).toFixed(1), over34: f.filter(x => x > 34).length, n},
    longTasks: window.__lt.slice(ltBefore), loadLongTasks: window.__lt.slice(0, ltBefore), dom: sr.querySelectorAll('*').length, anims,
    counts: window.__cnt, motion: pg?.dataset.motion, layout: pg?.dataset.layout, skies: (window.__card._skies || []).length};
  }, ltBefore);
  const perS = k => +(((m1[k] || 0) - (m0[k] || 0)) * 1000 / secs).toFixed(1);   // ms of that work per second of wall time
  const rate = k => +(((m1[k] || 0) - (m0[k] || 0)) / secs).toFixed(2);

  // 3. Compositor layers, then a short trace: paint, raster, layerize, GPU swaps and what became of each frame.
  let layers = null;
  try { await cdp.send('LayerTree.enable'); layers = await new Promise(res => { cdp.once('LayerTree.layerTreeDidChange', e => res(e.layers?.length ?? null)); setTimeout(() => res(null), 3000); }); await cdp.send('LayerTree.disable'); } catch {}
  const ev = [];
  cdp.on('Tracing.dataCollected', e => ev.push(...e.value));
  await cdp.send('Tracing.start', {transferMode: 'ReportEvents', traceConfig: {includedCategories: ['devtools.timeline', 'disabled-by-default-devtools.timeline.frame', 'blink', 'cc', 'gpu', 'viz', 'benchmark']}});
  await page.waitForTimeout(TRACE * 1000);
  const done = new Promise(r => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.end'); await done;
  const sum = {}, cnt = {}, outcomes = {};
  for (const e of ev) {
    if (/DroppedFrame|DrawFrame/.test(e.name)) outcomes[e.name] = (outcomes[e.name] || 0) + 1;
    if (e.ph === 'X' && e.dur) { sum[e.name] = (sum[e.name] || 0) + e.dur / 1000; cnt[e.name] = (cnt[e.name] || 0) + 1; }
    if (e.name === 'PipelineReporter' && e.ph === 'b' && e.args?.chrome_frame_reporter) { const s = e.args.chrome_frame_reporter.state; outcomes[s] = (outcomes[s] || 0) + 1; }
  }
  const trace = Object.fromEntries(TRACED.filter(k => sum[k]).map(k => [k, {msPerS: +(sum[k] / TRACE).toFixed(1), perS: +(cnt[k] / TRACE).toFixed(0)}]));
  await browser.close();
  const cpu = cpuPercent(c0, c1, secs);
  return {name, q, ready, nav, net: {reqs, kb: Math.round(bytes / 1024)}, cpu: cpu.total, cpuBy: cpu.byType,
    mainMsPerS: perS('TaskDuration'), scriptMsPerS: perS('ScriptDuration'), layoutMsPerS: perS('LayoutDuration'), styleMsPerS: perS('RecalcStyleDuration'),
    layoutsPerS: rate('LayoutCount'), stylesPerS: rate('RecalcStyleCount'), heapMB: +((m1.JSHeapUsedSize || 0) / 1e6).toFixed(1), nodes: m1.Nodes, listeners: m1.JSEventListeners,
    layers, ...stats, trace, outcomes, errors: errs.slice(0, 3)};
}

const {base, close} = await serve();
const probe = await chromium.launch({executablePath: exe, args: chromeArgs(`${tag}m`, {gpu: GPU})});
const meta = {...await machine(probe, {gpu: GPU, simulated: THROTTLE > 1 || !GPU}), profile: env.PROFILE || 'desktop',
  viewport: {W, H, DPR}, throttle: THROTTLE, loadThrottle: +(env.LOADTHROTTLE || 0), uncapped: !!env.UNCAPPED, staticCameras: env.STATICCAM !== '0',
  timing: {SETTLE, WIN, FWIN, TRACE}, pad: PAD, clock: !!env.CLOCK, urlx: env.URLX || '', configs: Object.fromEntries(pick.map(k => [k, CONFIGS[k] || k]))};
await probe.close();
console.error(`PG Dash ${meta.version} @ ${meta.commit}${meta.dirty ? ' (uncommitted changes)' : ''} · Chromium ${meta.chromium} · ${meta.renderer} · ${W}×${H}@${DPR}${THROTTLE ? ` · CPU ÷${THROTTLE}` : ''}${meta.simulated ? ' · SIMULATED' : ''}`);
const results = [];
try {
  for (let rep = 0; rep < REPS; rep++) for (const k of pick) {
    const r = {...await measure(base, k, CONFIGS[k] || k), rep};
    results.push(r);
    console.error(`${k} rep ${rep}: ${r.cpu}% CPU · main ${r.mainMsPerS} ms/s · ${r.frames.fps} fps (p99 ${r.frames.p99} ms) · ready ${r.ready} ms${r.errors.length ? ` · ERRORS: ${r.errors.join(' | ')}` : ''}`);
  }
} finally { await close(); }
save(env.OUT || `tmp/bench/${meta.commit}-${meta.profile}.json`, {format: 'pg-dash-bench', formatVersion: 1, meta, results});
