// Item 228: performance fixes from 221's findings. The weather sky asks for a frame only when it paints; the now-playing equalizer
// is drawn (it was a row of 0×0 boxes animating on the main thread) and moves only when the display moves; no file theme animates
// a mask or background position continuously, which repainted the whole layer every frame.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createSky} from '../src/ui/skyscape.js';
import {DEMO_CSS} from '../src/ui/demo-styles.js';

// A pretend browser: a clock, a screen refreshing at `hz`, timers, and a canvas that accepts any drawing.
function fakeBrowser(hz) {
  let now = 0, id = 0, rafs = [], timers = [];
  const any = new Proxy(function () {}, {get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : any), apply: () => any, set: () => true});
  const canvas = () => ({width: 0, height: 0, dataset: {}, getContext: () => any, remove() {}, set className(v) {}});
  const g = globalThis, saved = {};
  const stubs = {
    document: {createElement: canvas}, OffscreenCanvas: function () { return canvas(); }, Image: function () { return {}; },
    DOMMatrix: function () { return any; }, ResizeObserver: class { observe() {} disconnect() {} }, IntersectionObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame: f => { rafs.push(f); return ++id; }, cancelAnimationFrame: () => {},
    setTimeout: (f, ms) => { timers.push({f, at: now + ms, id: ++id}); return id; }, clearTimeout: t => { timers = timers.filter(x => x.id !== t); },
    performance: {now: () => now}, window: {devicePixelRatio: 1},
  };
  for (const k of Object.keys(stubs)) { saved[k] = Object.getOwnPropertyDescriptor(g, k); Object.defineProperty(g, k, {value: stubs[k], configurable: true, writable: true}); }
  let asked = 0;
  return {
    run(ms) {   // runs the screen for ms: timers as they fall due, then a frame at each refresh for whoever asked
      const step = 1000 / hz;
      for (let t = now + step; t <= ms + 1e-9; t += step) {
        for (;;) { const due = timers.filter(x => x.at <= t).sort((a, b) => a.at - b.at)[0]; if (!due) break; timers = timers.filter(x => x !== due); now = due.at; due.f(); }
        now = t; const fs_ = rafs; rafs = []; asked += fs_.length; for (const f of fs_) f(t);
      }
      return asked;
    },
    restore() { for (const [k, d] of Object.entries(saved)) d ? Object.defineProperty(g, k, d) : delete g[k]; },
  };
}
const host = () => ({clientWidth: 300, clientHeight: 180, dataset: {sky: 'rain'}, isConnected: true, append() {}});

for (const hz of [60, 120]) test(`228.3: at ${hz} Hz the sky still paints about 30 times a second, and asks for no other frames`, () => {
  const b = fakeBrowser(hz);
  try {
    const sky = createSky(host(), () => true);
    const before = b.run(0);
    const frames = b.run(3000) - before;
    // every frame asked for paints: about 30 a second whatever the refresh rate (120 Hz used to ask for 120)
    assert.ok(frames >= 84 && frames <= 95, `${frames} frames in 3 s`);
    sky.remove();
    const after = b.run(4000);
    assert.equal(b.run(5000), after, 'removed, it asks for nothing');
  } finally { b.restore(); }
});

test('228.3: a sky that stops moving (Clock Mode, a popup, motion off) asks for no frames until sync()', () => {
  const b = fakeBrowser(60);
  try {
    let moving = true; const sky = createSky(host(), () => moving);
    b.run(1000); moving = false; const n = b.run(1100);
    assert.equal(b.run(3000), n, 'resting');
    moving = true; sky.sync(); assert.ok(b.run(4000) > n + 25, 'and starts again');
    sky.remove();
  } finally { b.restore(); }
});

test('228.2: the equalizer is drawn in now playing, and moves only while the display moves, no popup is open and Clock Mode is down', () => {
  assert.match(DEMO_CSS, /\.np \.src \.eq\{display:inline-flex/, 'beats .np span{display:block}');
  const runs = DEMO_CSS.match(/[^}]*\{[^}]*animation:eq [^}]*\}/g) || [];
  assert.ok(runs.length, 'it still animates');
  for (const r of runs) assert.match(r, /steps\(3,jump-none\)/, 'hopping, so the screen isn’t redrawn every frame');
  for (const r of runs) assert.match(r, /\.pg\[data-motion=on\]:not\(\[data-sheet\]\):not\(\[data-clock\]\) \.eq i\{/, r);
});

test('228.1/228.4: no file theme animates a mask or background position smoothly (only stepped sprites remain)', () => {
  for (const t of fs.readdirSync('themes')) {
    const css = fs.readFileSync(`themes/${t}/theme.css`, 'utf8');
    for (const [, name, body] of css.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
      assert.doesNotMatch(body, /mask-position/, `${t}: ${name}`);
      if (/background-position/.test(body)) assert.match(css, new RegExp(`\\b${name} [\\d.][^;}]*(steps\\(|step-end|step-start)`), `${t}: ${name} is a stepped sprite`);
    }
  }
});

test('228: Tile View’s own animations rest under Clock Mode, as the themes and the equalizer do', async () => {
  const {TILE_CSS} = await import('../src/ui/tile-styles.js');
  const moving = TILE_CSS.match(/[^}]*\{[^}]*animation:tt(eq|breath|blink|fan|ken|rise)[^}]*\}/g) || [];
  assert.ok(moving.length >= 5, 'found');
  for (const r of moving) assert.match(r, /:not\(\[data-clock\]\)/, r.slice(0, 120));
});

// Device test 2026-12-31: Christmas's snow stuttered on two weak tablets while its moving layers were masks over a fill; the flakes
// are now a picture in the snow's color, so no layer that moves carries a mask. Same look: the same boxes, travel and opacity.
test('228: Christmas snow moves a picture, not a mask', () => {
  const css = fs.readFileSync(new URL('../themes/christmas/theme.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const snow = css.split('}').filter(r => /\.th-c::(before|after)/.test(r));
  assert.ok(snow.some(r => /animation:christmas-snow1/.test(r)) && snow.some(r => /animation:christmas-snow2/.test(r)));
  for (const r of snow) assert.doesNotMatch(r, /mask/, r);
  assert.match(css, /\.th-c::before,[^{]*\.th-c::after\{[^}]*background-image:url\(snow\.svg\)/);
  assert.match(css, /data-theme=light\] \.th-c::after\{background-image:url\(snow-light\.svg\)/);
  assert.ok(fs.existsSync(new URL('../themes/christmas/snow-light.svg', import.meta.url)));
});
