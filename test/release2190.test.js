// 2.19.0: the Winter theme (item 8b), the second seasonal theme in a file of its own: Flat underneath, a snowy night (or a pale
// winter morning in light mode) with peaks, hills and pines along the bottom and snow falling behind the cards.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultProfile, normalizeProfile, SKINS, MODE_SKINS, MOVING_SKINS} from '../src/core/profiles.js';
import {normalizeSchedule, shownSkin} from '../src/core/schedule.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {FILE_SKINS, SEASON_SKINS, normalizeThemeOpts, themeOptsOf} from '../src/core/themefile.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings, SKIN_INFO} from '../src/ui/settings.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const V = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;

test('Winter is a seasonal theme in its own file, with Flat’s modes and accents, and it moves', () => {
  for (const list of [SKINS, MODE_SKINS, MOVING_SKINS, FILE_SKINS, SEASON_SKINS]) assert.ok(list.includes('winter'));
  assert.equal(SKIN_INFO.winter[0], 'Winter');
  const shipped = JSON.parse(fs.readFileSync(path.join(root, 'dist/pg-dash-theme-winter.json'), 'utf8'));
  assert.equal(shipped.id, 'winter');
  assert.equal(shipped.version, V);
  for (const k of ['data-t-snow=heavy', 'data-t-snow=off', 'data-theme=light', 'data:image/svg+xml']) assert.ok(shipped.css.includes(k), k);
});

test('Winter’s Snowfall: Gentle by default, kept per display and exported; older displays keep their theme', () => {
  const old = defaultProfile('d'); delete old.themeOpts;
  const p = normalizeProfile({...old, skin: 'christmas'});
  assert.equal(p.skin, 'christmas', 'nothing changes on update');
  assert.deepEqual(themeOptsOf(p.themeOpts, 'winter'), {snow: 'gentle'});
  assert.deepEqual(normalizeThemeOpts({winter: {snow: 'blizzard'}, christmas: {snow: 'on'}}), {christmas: {snow: 'on'}});
  const q = normalizeProfile({...defaultProfile('d'), themeOpts: {winter: {snow: 'off'}}});
  assert.deepEqual(readSettings(exportSettings(q)).file.settings.themeOpts, {winter: {snow: 'off'}});
});

test('The example schedule: Christmas in December, then Winter until a chosen date', () => {
  const s = normalizeSchedule({rules: [{skin: 'christmas', from: {m: 12, d: 1}, to: {m: 12, d: 31}}, {skin: 'winter', from: {m: 12, d: 1}, to: {m: 3, d: 1}}]}, SKINS);
  const p = normalizeProfile({...defaultProfile('d'), themeSchedule: s});
  assert.equal(shownSkin(p, {now: new Date(2026, 11, 19, 12)}).skin, 'christmas');
  assert.equal(shownSkin(p, {now: new Date(2027, 0, 12, 12)}).skin, 'winter');
  assert.equal(shownSkin(p, {now: new Date(2027, 2, 2, 12)}).skin, 'flat');
});

test('Settings → Appearance shows Winter’s Snowfall while it’s chosen', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const html = renderDeep({m, p: normalizeProfile({...defaultProfile('d'), skin: 'winter'}), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});
  assert.match(html, /data-key="look-theme"[^]*data-v="winter" aria-pressed="true"/);
  assert.doesNotMatch(html, /Snowfall/, 'since 2.25.0 the snow falls by Animation alone');
  assert.match(html, /data-k="theme"/, 'Mode, as on Flat');
});
