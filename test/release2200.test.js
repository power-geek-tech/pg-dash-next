// 2.20.0: the rest of the seasonal themes (item 8b): Spring, Summer, Fall and Halloween, each Flat underneath and in a file of its own.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultProfile, normalizeProfile, SKINS, MODE_SKINS, MOVING_SKINS} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {FILE_SKINS, SEASON_SKINS, THEME_OPTS, normalizeThemeOpts, themeOptsOf, themeFull} from '../src/core/themefile.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings, SKIN_INFO} from '../src/ui/settings.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const V = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const NEW = {spring: {petals: 'gentle'}, summer: {shimmer: 'on', fireflies: 'on'}, fall: {leaves: 'gentle'}, halloween: {fog: 'on', bats: 'on'}};

test('Spring, Summer, Fall and Halloween are seasonal themes in their own files, with Flat’s modes, and they move', () => {
  for (const id of Object.keys(NEW)) {
    for (const list of [SKINS, MODE_SKINS, MOVING_SKINS, FILE_SKINS, SEASON_SKINS]) assert.ok(list.includes(id), id);
    assert.ok(SKIN_INFO[id][0] && SKIN_INFO[id][2].startsWith('<rect'), `${id}: a name and a drawing for the picker`);
    const shipped = JSON.parse(fs.readFileSync(path.join(root, `dist/pg-dash-theme-${id}.json`), 'utf8'));
    assert.equal(shipped.id, id);
    assert.equal(shipped.version, V);
    assert.ok(shipped.css.includes('data-theme=light'), `${id}: has a light mode`);
    for (const [k, , choices] of THEME_OPTS[id]) for (const [v] of choices.slice(1)) assert.ok(shipped.css.includes(`data-t-${k}=${v}`) || shipped.css.includes(`data-t-${k}=`), `${id}: styles read ${k}`);
  }
});

test('their settings start at the defaults, are cleaned, kept per display and exported; older displays keep their theme', () => {
  const old = defaultProfile('d'); delete old.themeOpts;
  const p = normalizeProfile({...old, skin: 'winter'});
  assert.equal(p.skin, 'winter');
  for (const [id, want] of Object.entries(NEW)) assert.deepEqual(themeOptsOf(p.themeOpts, id), want, id);
  assert.deepEqual(normalizeThemeOpts({halloween: {fog: 'off', bats: 'maybe'}, fall: {leaves: 'many'}}), {fall: {leaves: 'many'}, halloween: {fog: 'off'}});
  const q = normalizeProfile({...defaultProfile('d'), themeOpts: {summer: {fireflies: 'off'}, spring: {petals: 'off'}}});
  assert.deepEqual(readSettings(exportSettings(q)).file.settings.themeOpts, {spring: {petals: 'off'}, summer: {fireflies: 'off'}});
});

test('Settings → Appearance shows each theme’s own settings while it’s chosen', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const look = skin => renderDeep({m, p: normalizeProfile({...defaultProfile('d'), skin}), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});
  for (const [id, want] of Object.entries(NEW)) {
    const html = look(id);
    assert.match(html, new RegExp(`data-key="look-theme"[^]*data-v="${id}" aria-pressed="true"`));
    assert.doesNotMatch(html, /data-act="topt"/, id);
    assert.deepEqual(themeFull(id), want, `${id}: every effect, as drawn`);
  }
});
