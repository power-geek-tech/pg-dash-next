// 2.28.1: the first paint is this display's theme, not the bare Studio styles under every theme
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cachedProfile, startLook, normalizeProfile} from '../src/core/profiles.js';

const store = data => ({getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; }});
const noon = new Date(2026, 11, 20, 12), names = {flat: 'Flat', studio: 'Studio', christmas: 'Christmas', synthwave: 'Synthwave'};

test('a new device starts on Flat, in the browser’s mode', () => {
  assert.equal(cachedProfile(store({})), null);
  assert.deepEqual(startLook(null, {prefersDark: false, now: noon}), {skin: 'flat', theme: 'light', accent: 'blue', tint: 'auto', palette: 'neutral', phase: startLook(null, {now: noon}).phase});
  assert.equal(startLook(null, {prefersDark: true, now: noon}).theme, 'dark');
});

test('a display with a kept profile starts in its own theme', () => {
  const p = {...normalizeProfile({}, 'd1'), skin: 'studio', theme: 'light', accent: 'green', tint: 'blue', flatColor: 'kind'};
  const local = store({'pg-dash:display-id': 'd1', 'pg-dash:own': JSON.stringify(p)});
  const look = startLook(cachedProfile(local), {now: noon});
  assert.deepEqual([look.skin, look.theme, look.accent, look.tint, look.palette], ['studio', 'light', 'green', 'blue', 'kind']);
  // only the shared copy: still read; a copy kept for another display isn't used
  assert.equal(cachedProfile(store({'pg-dash:display-id': 'd1', 'pg-dash:displays': JSON.stringify({d1: p})})).skin, 'studio');
  assert.equal(cachedProfile(store({'pg-dash:display-id': 'd2', 'pg-dash:own': JSON.stringify(p)})), null);
  assert.equal(cachedProfile(store({'pg-dash:display-id': 'd1', 'pg-dash:own': '{broken'})), null);
});

test('the same rules as the render: seasonal themes are Flat underneath, Auto follows the sun or the browser, fixed-mode themes are dark', () => {
  const base = normalizeProfile({}, 'd1');
  assert.equal(startLook({...base, skin: 'christmas'}, {now: noon}).skin, 'flat');
  assert.equal(startLook({...base, skin: 'synthwave', theme: 'light'}, {now: noon}).theme, 'dark');
  assert.equal(startLook({...base, theme: 'auto'}, {prefersDark: true, states: {'sun.sun': {state: 'above_horizon'}}, now: noon}).theme, 'light');
  assert.equal(startLook({...base, theme: 'auto'}, {prefersDark: false, now: noon}).theme, 'light');
  const helper = {...base, themeSchedule: {on: true, rules: [], helper: 'input_select.theme'}};
  assert.equal(startLook(helper, {states: {'input_select.theme': {state: 'Studio'}}, names, now: noon}).skin, 'studio');
});

test('the card’s first markup carries the start look, and nothing moves before the first render', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  const first = src.slice(src.indexOf('connectedCallback() {'), src.indexOf('Reading your home'));
  assert.match(first, /startLook\(cachedProfile\(\)/);
  for (const a of ['skin', 'theme', 'accent', 'tint', 'palette', 'phase']) assert.match(first, new RegExp(`data-${a}="\\$\\{`));
  assert.match(first, /data-motion="still"/);
  assert.doesNotMatch(first, /data-accent="amber"/);
});
