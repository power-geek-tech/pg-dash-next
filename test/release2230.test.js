// 2.23.0: the inspired themes (item 8e): Data Rain, Sakura City, Beach House, Mountain Lodge, Ski Chalet, Hyperspace, Command Center
// and Kaiju Alert. Each is Flat underneath, in a file of its own, with colors of its own.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {defaultProfile, normalizeProfile, SKINS, MODE_SKINS, MOVING_SKINS} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {FILE_SKINS, SEASON_SKINS, INSPIRED_SKINS, OVER_FLAT_SKINS, THEME_OPTS, normalizeThemeOpts, themeOptsOf, themeFull} from '../src/core/themefile.js';
import {normalizeSchedule, shownSkin} from '../src/core/schedule.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings, SKIN_INFO} from '../src/ui/settings.js';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const V = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const NEW = {datarain: {rain: 'gentle'}, sakura: {rain: 'on'}, beach: {waves: 'on', gulls: 'on'}, lodge: {mist: 'on'}, chalet: {fire: 'flicker', snow: 'on'},
  hyperspace: {stars: 'cruise'}, command: {lights: 'blink'}, kaiju: {alert: 'flicker', ash: 'on'}};
const NAMES = {datarain: 'Data Rain', sakura: 'Dead End ’77', beach: 'Beach House', lodge: 'Mountain Lodge', chalet: 'Ski Chalet', hyperspace: 'Hyperspace', command: 'Command Center', kaiju: 'Kaiju Alert'};
const m = buildModel({areas: [], entities: [], states: {}});
const look = p => renderDeep({m, p, now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});

test('all eight are themes in their own files, drawn over Flat, and they move; only Beach House follows the Mode', () => {
  assert.deepEqual(INSPIRED_SKINS, Object.keys(NEW));
  for (const id of INSPIRED_SKINS) {
    for (const list of [SKINS, MOVING_SKINS, FILE_SKINS, OVER_FLAT_SKINS]) assert.ok(list.includes(id), id);
    assert.ok(!SEASON_SKINS.includes(id), `${id}: not seasonal`);
    assert.equal(MODE_SKINS.includes(id), id === 'beach', `${id}: mode`);   // Dead End ’77 (id sakura) always dark since 2.25.5 (a night picture)
    assert.equal(SKIN_INFO[id][0], NAMES[id]);
    assert.ok(/^<(rect|image) /.test(SKIN_INFO[id][2]), `${id}: a drawing for the picker`);   // Kaiju's is a small copy of its photo (2.25.2)
    const shipped = JSON.parse(fs.readFileSync(path.join(root, `dist/pg-dash-theme-${id}.json`), 'utf8'));
    assert.equal(shipped.id, id);
    assert.equal(shipped.version, V);
    assert.ok(!/url\(\s*(?!['"]?data:)/.test(shipped.css), `${id}: pictures inlined`);
    assert.ok(shipped.css.includes(`.pg[data-season=${id}][data-skin][data-accent]{`), `${id}: its own colors, over Flat's accents`);
    assert.ok(/--accent:#/.test(shipped.css));
    if (MODE_SKINS.includes(id)) assert.ok(shipped.css.includes('data-theme=light'), `${id}: has a light mode`);
    for (const [k, , choices] of THEME_OPTS[id]) for (const [v] of choices.slice(1)) assert.ok(shipped.css.includes(`data-t-${k}=${v}`), `${id}: styles read ${k}=${v}`);
  }
});

test('no franchise names anywhere in what ships', () => {
  const words = /matrix|godzilla|power ranger|morphin|star wars|jedi|millennium|anime studio|j-alert/i;
  for (const id of INSPIRED_SKINS) {
    assert.ok(!words.test(fs.readFileSync(path.join(root, `dist/pg-dash-theme-${id}.json`), 'utf8').replace(/;base64,[\w+/=]+/g, '')), id);   // a photo's bytes can spell anything
    assert.ok(!words.test(SKIN_INFO[id].slice(0, 2).join(' ')), id);
  }
});

test('their settings start at the defaults, are cleaned, kept per display and exported; a schedule can pick them', () => {
  const p = normalizeProfile({...defaultProfile('d'), skin: 'kaiju'});
  assert.equal(p.skin, 'kaiju');
  for (const [id, want] of Object.entries(NEW)) assert.deepEqual(themeOptsOf(p.themeOpts, id), want, id);
  assert.deepEqual(normalizeThemeOpts({kaiju: {alert: 'off', ash: 'maybe'}, chalet: {fire: 'steady'}}), {chalet: {fire: 'steady'}, kaiju: {alert: 'off'}});
  const q = normalizeProfile({...defaultProfile('d'), themeOpts: {hyperspace: {stars: 'jump'}, datarain: {rain: 'off'}}});
  assert.deepEqual(readSettings(exportSettings(q)).file.settings.themeOpts, {datarain: {rain: 'off'}, hyperspace: {stars: 'jump'}});
  const sched = normalizeSchedule({on: true, rules: [{skin: 'chalet', from: {m: 12, d: 20}, to: {m: 1, d: 5}}]}, SKINS);
  assert.equal(sched.rules.length, 1);
  assert.equal(shownSkin({skin: 'flat', themeSchedule: sched}, {now: new Date(2026, 11, 25, 12)}).skin, 'chalet');
});

test('Settings → Appearance: each theme’s own settings; no Accent or Color for them, Mode only where it applies', () => {
  for (const [id, want] of Object.entries(NEW)) {
    const html = look(normalizeProfile({...defaultProfile('d'), skin: id}));
    assert.match(html, new RegExp(`data-v="${id}" aria-pressed="true"`));
    assert.doesNotMatch(html, /data-act="topt"/, id);
    assert.deepEqual(themeFull(id), want, `${id}: every effect, as drawn`);
    assert.doesNotMatch(html, /data-k="accent"/, `${id}: no accent`);
    assert.doesNotMatch(html, /data-k="flatColor"/, `${id}: no Color`);
    assert.equal(/data-k="theme"/.test(html), MODE_SKINS.includes(id), `${id}: mode`);
  }
  assert.match(look(normalizeProfile({...defaultProfile('d'), skin: 'flat'})), /data-k="accent"/);
});
