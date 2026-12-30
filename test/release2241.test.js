// 2.24.1: a theme picked while the theme schedule shows another one shows at once, until the schedule's own choice changes.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {shownSkin, holdFor} from '../src/core/schedule.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {buildModel} from '../src/core/model.js';
import {renderSettings} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';

const XMAS = {on: true, rules: [{skin: 'christmas', from: {m: 12, d: 1}, to: {m: 12, d: 31}}], helper: null};
const DEC = {now: new Date(2026, 11, 19, 12)}, JAN = {now: new Date(2027, 0, 1, 12)}, NEXT_DEC = {now: new Date(2027, 11, 5, 12)};
const prof = extra => normalizeProfile({...defaultProfile('d'), themeSchedule: XMAS, ...extra});

test('before: the schedule wins over the theme picked; with the hold, the pick shows', () => {
  assert.equal(shownSkin(prof({skin: 'kaiju'}), DEC).skin, 'christmas');
  const now = shownSkin(prof({skin: 'kaiju', themeHold: {over: 'christmas'}}), DEC);
  assert.deepEqual(now, {skin: 'kaiju', by: 'pick', rule: 0, held: 'christmas'});
});

test('the hold lapses when the schedule’s choice changes, or the schedule is switched off', () => {
  const p = prof({skin: 'kaiju', themeHold: {over: 'christmas'}});
  assert.equal(shownSkin(p, JAN).by, null, 'January: no rule, the display’s own theme');
  assert.equal(shownSkin(p, JAN).skin, 'kaiju');
  assert.equal(shownSkin({...p, themeSchedule: {...XMAS, on: false}}, DEC).by, null);
  const other = {...p, themeSchedule: {...XMAS, rules: [{skin: 'winter', from: {m: 12, d: 1}, to: {m: 12, d: 31}}]}};
  assert.equal(shownSkin(other, DEC).skin, 'winter', 'a rule now showing another theme takes over');
});

test('picking: a hold only when the schedule is choosing another theme', () => {
  assert.deepEqual(holdFor({skin: 'christmas', by: 'rule', rule: 0}, 'kaiju'), {over: 'christmas'});
  assert.equal(holdFor({skin: 'christmas', by: 'rule', rule: 0}, 'christmas'), null, 'picking the scheduled theme is no hold');
  assert.equal(holdFor({skin: 'flat', by: null, rule: -1}, 'kaiju'), null, 'no schedule choice today');
  assert.deepEqual(holdFor({skin: 'kaiju', by: 'pick', rule: 0, held: 'christmas'}, 'beach'), {over: 'christmas'}, 'a second pick keeps holding the same choice');
  assert.equal(holdFor({skin: 'kaiju', by: 'pick', rule: 0, held: 'christmas'}, 'christmas'), null, 'picking it back ends the hold');
  assert.equal(normalizeProfile({...defaultProfile('d'), themeHold: {over: 'nope'}}).themeHold, null);
  assert.equal(defaultProfile('d').themeHold, null);
  assert.ok(!('themeHold' in readSettings(exportSettings(prof({skin: 'kaiju', themeHold: {over: 'christmas'}}))).file.settings), 'it belongs to the display, and isn’t exported');
});

test('Settings says the pick is showing, with Back to the schedule (locked like the other schedule buttons)', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const p = prof({skin: 'kaiju', themeHold: {over: 'christmas'}});
  const html = renderDeep({m, p, skinNow: shownSkin(p, DEC), now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday: [], themeFile: () => 'ready'});
  assert.match(html, /Showing your pick, Kaiju Alert/);
  assert.match(html, /Christmas comes back when the schedule changes/);
  assert.match(html, /data-act="sched-resume"/);
  assert.ok(isLockedAct('sched-resume'));
});
