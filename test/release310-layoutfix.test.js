// 3.1.0: two layout fixes from Found along the way. The Digital clock tile at Wide size keeps the date, an alarm and a pill beside
// the time (they were cut off under it), and on Mini the screen saver's Tap anywhere hint sits above the buttons, so they keep the row.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {TILE_VIEWS} from '../src/ui/tiles.js';

const now = new Date(2026, 11, 22, 10, 42, 7);
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}});
const ctx = (tiles = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), room: 'den', homeStyle: 'tiles', tiles}), now, use24: false, states: {}, motion: {mode: 'on'}, issues: []});

test('Digital at Wide: the time beside a side column with the date, as Stacked has', () => {
  const v = TILE_VIEWS.clock(ctx(), 'clock', 'w');
  assert.match(v.cls, /^clk tt-dw( sky-\w+)?$/);   // 3.7.0: plus the sky's phase
  assert.match(v.body, /class="tt-clock num">10:42<small>AM<\/small><\/div><div class="tt-clk-side"><div class="tt-s">Tuesday, December 22<\/div>/);
  assert.doesNotMatch(TILE_VIEWS.clock(ctx(), 'clock', 'l').body, /tt-clk-side/, 'Large keeps its greeting and pills under the time');
  assert.doesNotMatch(TILE_VIEWS.clock(ctx(), 'clock', 's').body, /tt-clk-side|class="tt-s"/, 'Small is the time alone');
  const css = readFileSync(new URL('../src/ui/tile-styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.clk\.tt-w\.tt-dw\{flex-direction:row/);
});

test('Mini: the Tap anywhere hint sits above the buttons instead of taking their row', () => {
  const css = readFileSync(new URL('../src/ui/clock-styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.pg\[data-layout=mini\] \.ck-ctl \.ck-hint\{position:absolute;[^}]*bottom:100%/);
  assert.match(css, /\.pg\[data-layout=mini\] \.ck-ctl\{[^}]*position:relative/);
});

test('Classic’s clock card: its pills on one line, and a smaller time on a short screen, so they stay in the card', () => {
  const css = readFileSync(new URL('../src/ui/styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.a-clock \.tm-home\.tm-chips\{flex-wrap:nowrap;overflow-x:auto/);
  assert.match(css, /@media \(max-height:700px\)\{\s*\.pg\[data-layout=wide\] \.a-clock\.hero\{/);
});

test('GitHub #18: Home Assistant’s sidebar hidden on this display, the way its frontend does it; off until switched on', async () => {
  const {normalizeProfile, defaultProfile} = await import('../src/core/profiles.js');
  assert.equal(normalizeProfile({id: 'old'}).hideSidebar, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), hideSidebar: true}).hideSidebar, true);
  const idx = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(idx, /new CustomEvent\('hass-dock-sidebar', \{detail: \{dock: want\}, bubbles: true, composed: true\}\)/);
  assert.match(idx, /this\._profile\?\.hideSidebar \? 'always_hidden'/);
  assert.match(idx, /return this\._sidebarSync\(!on\)/, 'switched off: docked again');
});
