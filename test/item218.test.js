// 218 (GitHub #76): a clock tile's own background (Sky, Always night, Plain) and digits (Automatic, White, Black).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {cleanTiles, TILE_EDITS} from '../src/core/tileset.js';
import {isLockedAct} from '../src/core/lock.js';
import {TILE_VIEWS, tileGroup} from '../src/ui/tiles.js';

const NOW = Date.UTC(2027, 0, 1, 17, 0);
const day = {'sun.sun': {state: 'above_horizon', attributes: {elevation: 35, next_rising: new Date(NOW + 20 * 36e5).toISOString(), next_setting: new Date(NOW + 3 * 36e5).toISOString()}}};
const ctx = (item, st = day) => ({m: buildModel({areas: [], states: st, entities: []}), p: normalizeProfile(defaultProfile('d')), now: new Date(NOW), states: st, hassUrl: u => u, layout: {name: 'wide'}, tileItem: item, tileKey: 'clock', events: []});
const view = (item, z = 'l') => TILE_VIEWS.clock(ctx({card: 'clock', size: z, ...item}), 'clock', z);

test('218: the fields are kept only when they are real choices, so an update changes nothing', () => {
  const t = cleanTiles({v: 1, sets: {s: [{id: 's1', name: 'Main', items: [{card: 'clock', size: 'l', bg: 'night', digits: 'white'}]}, {id: 's2', name: 'More', items: [{card: 'clock', size: 's', bg: 'pink', digits: 'red'}]}]}});
  const [a, b] = t.sets.s.map(x => x.items[0]);
  assert.equal(a.bg, 'night'); assert.equal(a.digits, 'white');
  assert.ok(!('bg' in b) && !('digits' in b));
});

test('218: the edits set a choice and go back to the default by leaving the field out', () => {
  const sc = [{id: 's1', name: 'Main', items: [{card: 'clock', size: 'l'}]}];
  const p = TILE_EDITS.bg(sc, {screen: 0, i: 0, bg: 'plain'});
  assert.equal(p[0].items[0].bg, 'plain');
  assert.ok(!('bg' in TILE_EDITS.bg(p, {screen: 0, i: 0, bg: 'sky'})[0].items[0]));
  const d = TILE_EDITS.digits(sc, {screen: 0, i: 0, digits: 'black'});
  assert.equal(d[0].items[0].digits, 'black');
  assert.ok(!('digits' in TILE_EDITS.digits(d, {screen: 0, i: 0, digits: 'auto'})[0].items[0]));
});

test('218: Sky is as before, Always night is the night sky by day, Plain has no sky', () => {
  assert.match(view({}).cls, /sky-day/);
  const n = view({bg: 'night'});
  assert.match(n.cls, /sky-night/); assert.match(n.body, /tt-sky night/); assert.match(n.body, /class="moon"/);
  const p = view({bg: 'plain'});
  assert.doesNotMatch(p.cls, /sky-/); assert.doesNotMatch(p.body, /tt-sky/);
});

test('218: the digits color goes on the tile, over any background', () => {
  assert.match(view({digits: 'white'}).cls, /tt-ink-white/);
  assert.match(view({bg: 'plain', digits: 'black'}).cls, /tt-ink-black/);
  assert.doesNotMatch(view({}).cls, /tt-ink/);
});

test('218: This tile has Background and Digits on a clock only, and the interface lock keeps them', () => {
  assert.ok(isLockedAct('tile-bg') && isLockedAct('tile-digits'));
  const tiles = {v: 1, sets: {l: [{id: 's1', name: 'Main', items: [{card: 'clock', size: 'l', bg: 'night'}]}]}};
  const c = {...ctx(null), p: normalizeProfile({...defaultProfile('d'), homeStyle: 'tiles', tiles}), layout: {name: 'wide', cols: 4}};
  const html = tileGroup(c, '0:0');
  assert.match(html, /data-act="tile-bg"[^>]*data-z="night"[^>]*aria-pressed="true"/);
  assert.match(html, /data-act="tile-digits"[^>]*data-z="auto"[^>]*aria-pressed="true"/);
});
