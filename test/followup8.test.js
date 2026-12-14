// Follow-up 8: themes. Flat stays the default; choosing another leaves Flat's own settings as they were.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SKINS, defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {STARSHIP_CSS} from '../src/ui/starship-styles.js';
import {SYNTHWAVE_CSS} from '../src/ui/synthwave-styles.js';
import {STEAMPUNK_CSS, gearImage} from '../src/ui/steampunk-styles.js';
import {FLAT_CSS} from '../src/ui/flat-styles.js';
import {gridLines, createScene} from '../src/ui/synthwave-scene.js';

test('Flat is the default, for new displays, ones saved before themes, and unknown themes', () => {
  assert.equal(defaultProfile('a').skin, 'flat');
  assert.equal(normalizeProfile({id: 'a', theme: 'light', accent: 'mint', tint: 'blue'}).skin, 'flat');
  for (const skin of ['vaporwave', '', null, 3, {}]) assert.equal(normalizeProfile({id: 'a', skin}).skin, 'flat');
  for (const skin of SKINS) assert.equal(normalizeProfile({id: 'a', skin}).skin, skin);
});

test('going to Starship and back keeps Flat\'s mode, accent, background and motion', () => {
  const look = {theme: 'light', accent: 'iris', tint: 'purple', motion: 'off'};
  const away = normalizeProfile(JSON.parse(JSON.stringify({...normalizeProfile({id: 'a', ...look}), skin: 'starship'})));
  const back = normalizeProfile({...away, skin: 'flat'});
  for (const [k, v] of Object.entries(look)) { assert.equal(away[k], v); assert.equal(back[k], v); }
});

const rules = css => [...css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/url\("[^"]*"\)/g, 'url()').replace(/@keyframes [\w-]+\{(?:[^{}]*\{[^{}]*\})*\}/g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
for (const [skin, css] of [['flat', FLAT_CSS], ['starship', STARSHIP_CSS], ['synthwave', SYNTHWAVE_CSS], ['steampunk', STEAMPUNK_CSS]]) test(`every ${skin} rule is scoped to it, and none downloads or blurs`, () => {
  for (const [, sel] of rules(css)) {
    let depth = 0, part = '';
    const parts = [];
    for (const ch of sel.trim()) { if (ch === '(') depth++; if (ch === ')') depth--; if (ch === ',' && !depth) { parts.push(part); part = ''; } else part += ch; }
    for (const s of [...parts, part]) assert.ok(s.trim().startsWith(`.pg[data-skin=${skin}]`), s);
  }
  assert.doesNotMatch(css, /url\((?!"data:)|@import|@font-face|blur\(|color-mix|undefined|NaN/);
  if (skin !== 'steampunk') assert.doesNotMatch(css, /animation:|@keyframes/);
});

test('a gear\'s tooth points right, so the two at the bottom left mesh', () => {
  const d = gearImage(16, 5).match(/ d='M([^Z]+)Z/)[1].split('L').map(p => p.split(' ').map(Number));
  assert.equal(d.length, 64);
  const tip = d.filter(([x]) => x > 8.5);
  assert.equal(tip.length, 2);
  assert.ok(Math.abs(tip[0][1] + tip[1][1]) < .02);
});

test('the grid\'s lines come nearer, stay on the floor and are few', () => {
  for (const phase of [0, .3, .7, .99]) {
    const l = gridLines(phase);
    assert.ok(l.length > 5 && l.length <= 40);
    assert.ok(l.every(([y]) => y > 0 && y <= 1.02));
  }
  assert.ok(gridLines(.5).at(-1)[0] < gridLines(.5)[0][0]);
  assert.ok(gridLines(.6)[0][0] > gridLines(.4)[0][0]);
});

test('the scene asks for frames only while it may move, and never when animations are off', () => {
  const ctx = new Proxy({}, {get: (t, k) => k in t ? t[k] : () => ({addColorStop() {}}), set: (t, k, v) => { t[k] = v; return true; }});
  const made = [], el = () => { const c = {width: 0, height: 0, getContext: () => ctx, remove() { c.gone = true; }}; made.push(c); return c; };
  const host = {ownerDocument: {createElement: el}, clientWidth: 800, clientHeight: 500, append() {}};
  const queue = [], old = [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame];
  globalThis.requestAnimationFrame = f => queue.push(f); globalThis.cancelAnimationFrame = () => { queue.length = 0; };
  try {
    let moving = false;
    const s = createScene(host, () => moving);
    s.sync();
    assert.equal(queue.length, 0); assert.deepEqual([made[0].width, made[0].height, made[1].height], [800, 500, 200]);
    moving = true; s.sync(); s.sync(); assert.equal(queue.length, 1);
    queue.shift()(100); assert.equal(queue.length, 1);
    moving = false; queue.shift()(200); assert.equal(queue.length, 0);
    moving = true; s.sync(); s.remove(); assert.equal(queue.length, 0); assert.ok(made.every(c => c.gone));
  } finally { [globalThis.requestAnimationFrame, globalThis.cancelAnimationFrame] = old; }
});
