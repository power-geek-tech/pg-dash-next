// 2.21.0: the theme schedule has an on/off switch and comes with the seasonal rules: Winter, Spring, Summer, Halloween, Fall, Christmas.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile, SKINS} from '../src/core/profiles.js';
import {DEFAULT_THEME_RULES, normalizeSchedule, shownSkin, shiftRule} from '../src/core/schedule.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';

const at = (p, y, m, d) => shownSkin(p, {now: new Date(y, m - 1, d, 12)}).skin;
const on = p => normalizeProfile({...p, themeSchedule: {...p.themeSchedule, on: true}});

test('the seasonal rules give a theme for every day of the year, Halloween ahead of Fall', () => {
  const p = on(defaultProfile('d'));
  const want = [[1, 1, 'winter'], [3, 19, 'winter'], [3, 20, 'spring'], [6, 20, 'spring'], [6, 21, 'summer'], [9, 21, 'summer'], [9, 22, 'fall'],
    [9, 30, 'fall'], [10, 1, 'halloween'], [10, 31, 'halloween'], [11, 1, 'fall'], [11, 30, 'fall'], [12, 1, 'christmas'], [12, 31, 'christmas']];
  for (const [m, d, skin] of want) assert.equal(at(p, 2027, m, d), skin, `${m}/${d}`);
  for (const r of DEFAULT_THEME_RULES) assert.ok(SKINS.includes(r.skin));
  for (let t = Date.UTC(2028, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) { const d = new Date(t); assert.equal(shownSkin(p, {now: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 12)}).by, 'rule', d.toISOString()); }
});

test('a fresh display has them switched off, and shows its own theme', () => {
  const p = normalizeProfile(defaultProfile('d'));
  assert.equal(p.themeSchedule.on, false);
  assert.equal(p.themeSchedule.rules.length, 6);
  assert.equal(at(p, 2027, 10, 15), 'flat');
});

test('displays saved before 2.21: an empty schedule gets the rules, switched off; one already in use stays on, as it was', () => {
  const empty = normalizeProfile({...defaultProfile('d'), skin: 'studio', themeSchedule: {rules: [], helper: null}});
  assert.deepEqual(empty.themeSchedule.rules, DEFAULT_THEME_RULES);
  assert.equal(empty.themeSchedule.on, false);
  assert.equal(at(empty, 2027, 10, 15), 'studio', 'nothing changes on update');
  const mine = [{skin: 'synthwave', from: {m: 7, d: 4}, to: {m: 7, d: 4}}];
  const used = normalizeProfile({...defaultProfile('d'), themeSchedule: {rules: mine, helper: null}});
  assert.deepEqual(used.themeSchedule, {on: true, rules: mine, helper: null});
  assert.equal(at(used, 2027, 7, 4), 'synthwave');
  const helper = normalizeProfile({...defaultProfile('d'), themeSchedule: {rules: [], helper: 'input_select.theme'}});
  assert.deepEqual(helper.themeSchedule, {on: true, rules: [], helper: 'input_select.theme'}, 'a helper keeps working, with no rules added');
});

test('off means nothing applies, the helper included; rules can still be changed and removed, and stay removed', () => {
  const states = {'input_select.theme': {state: 'Starship'}}, names = Object.fromEntries(SKINS.map(k => [k, k[0].toUpperCase() + k.slice(1)]));
  const p = normalizeProfile({...defaultProfile('d'), themeSchedule: {on: false, rules: DEFAULT_THEME_RULES, helper: 'input_select.theme'}});
  assert.equal(shownSkin(p, {now: new Date(2027, 9, 10), states, names}).skin, 'flat');
  assert.equal(shownSkin(on(p), {now: new Date(2027, 9, 10), states, names}).skin, 'starship');
  let s = on(p).themeSchedule;
  for (let i = 0; i < 6; i++) s = shiftRule(s, 0, 0);
  const q = normalizeProfile({...defaultProfile('d'), themeSchedule: s});
  assert.deepEqual(q.themeSchedule.rules, [], 'emptied by hand stays empty');
  assert.equal(q.themeSchedule.on, true);
  assert.deepEqual(readSettings(exportSettings(q)).file.settings.themeSchedule, q.themeSchedule, 'exported as it is');
  assert.equal(normalizeSchedule({on: false, rules: []}).rules.length, 0);
});

test('Settings: the switch, then the rules only while it’s on', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const look = sched => renderDeep({m, p: normalizeProfile({...defaultProfile('d'), themeSchedule: sched}), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});
  const off = look(undefined);
  assert.match(off, /data-act="sched-on" data-v="true" role="switch" aria-checked="false"/);
  assert.doesNotMatch(off, /data-act="sched-add"|data-sched="0"/);
  const shown = look({on: true, rules: DEFAULT_THEME_RULES, helper: null});
  assert.match(shown, /aria-checked="true" aria-label="Theme schedule"/);
  assert.match(shown, /1\. Winter[^]*2\. Spring[^]*3\. Summer[^]*4\. Halloween[^]*5\. Fall[^]*6\. Christmas/);
  assert.match(shown, /data-act="sched-move" data-i="5" data-v="0"/, 'each can be removed');
  assert.doesNotMatch(shown, /sched-defaults/);
  assert.match(look({on: true, rules: [], helper: null}), /data-act="sched-defaults"/, 'emptied: the seasonal rules can come back');
  for (const a of ['sched-on', 'sched-defaults']) assert.ok(isLockedAct(a), a);
});
