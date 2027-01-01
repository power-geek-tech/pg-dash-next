// Performance mode's Rest when idle (232): CPU and frames of one setup awake, then resting, then awake again after a touch, and whether
// waking is instant (the theme's animations resume from where they held, not from the start). Run: node scripts/bench/rest.mjs [query]
// Env: WIN seconds per window (default 15), SETTLE (6), GPU=0 for software drawing. Demo house only; nothing real is touched.
import {env, chromium, exe, serve, demoUrl, stillCameras, cardReady, chromeArgs, treeCpu, cpuPercent} from './lib.mjs';

const q = process.argv[2] || 'home=tiles&skin=sakura&ticker=on', WIN = +(env.WIN || 15), SETTLE = +(env.SETTLE || 6), tag = `pgrest${process.pid}`;
const {base, close} = await serve();
const browser = await chromium.launch({executablePath: exe, args: chromeArgs(tag)});
const page = await (await browser.newContext({viewport: {width: 1280, height: 800}})).newPage(), errs = [];
await stillCameras(page);
page.on('pageerror', e => errs.push(e.message));
await page.goto(demoUrl(base, q));
await cardReady(page);
await page.evaluate(() => { const c = window.__card; c._save({perf: 'balanced', effects: true, rest: 5}); });
await page.waitForTimeout(SETTLE * 1000);

const frames = () => page.evaluate(s => new Promise(r => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < s * 1000) requestAnimationFrame(f); else r(n); }; requestAnimationFrame(f); }), 2);
const anim = () => page.evaluate(() => { const a = window.__card.shadowRoot.getAnimations ? window.__card.shadowRoot.getAnimations() : [];
  return {running: a.filter(x => x.playState === 'running').length, paused: a.filter(x => x.playState === 'paused').length, t: Math.round(a.find(x => x.effect?.target?.classList?.contains('th-n') || x.playState)?.currentTime || 0)}; });
const state = () => page.evaluate(() => ({motion: window.__card.shadowRoot.querySelector('.pg')?.dataset.motion, rest: !!window.__card._rest}));
async function window_(name) {
  const c0 = treeCpu(tag), w0 = Date.now();
  await page.waitForTimeout(WIN * 1000);
  const cpu = cpuPercent(c0, treeCpu(tag), (Date.now() - w0) / 1000);
  return {name, ...(await state()), cpu: cpu.total, ...(await anim())};
}

const out = [await window_('awake')];
await page.evaluate(() => { const c = window.__card; c._lastTouch = Date.now() - 6 * 60000; c._restCheck(); });   // as if 6 minutes had gone by untouched
const held = await anim();
out.push(await window_('resting'));
const still = await anim();
await page.mouse.move(5, 5); await page.mouse.down(); await page.mouse.up();   // a touch on the display's edge
const woke = await state(), after = await anim();
out.push(await window_('awake again'));
console.table(out);
console.log('held from', held.t, 'ms · still at', still.t, 'ms after', WIN, 's of rest · woke', JSON.stringify(woke), 'resuming at', after.t, 'ms');
console.log('errors:', errs.length ? errs : 'none');
await browser.close(); close();
