// 2.16.0: theme scheduling (item 8a). Rules of a recurring date range and a theme, top wins; an input_select can name the theme.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile, SKINS} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {shownSkin, dateIn, endDay, ruleOn, rangeText, editRule, shiftRule, newRule, normalizeSchedule, helperSkin} from '../src/core/schedule.js';
import {renderSettings, SKIN_INFO} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';

const names = Object.fromEntries(SKINS.map(k => [k, SKIN_INFO[k][0]]));
const TZ = 'America/New_York';
const at = iso => new Date(iso);
const shown = (p, iso, states = {}) => shownSkin(p, {now: at(iso), tz: TZ, states, names}).skin;
// The example from the item: Christmas Dec 1–31, then Winter until a chosen date. Winter stands in for a theme 8b adds.
const xmas = {skin: 'synthwave', from: {m: 12, d: 1}, to: {m: 12, d: 31}}, winter = {skin: 'studio', from: {m: 12, d: 1}, to: {m: 3, d: 20}};
const thanks = {skin: 'starship', from: {m: 11, nth: 4, wd: 4}, to: {m: 11, nth: 4, wd: 4}};
const prof = (rules, helper = null) => normalizeProfile({...defaultProfile('d'), themeSchedule: {rules, helper}});

test('8a: displays saved before 2.16 have no schedule on and show their own theme (since 2.21: the seasonal rules, switched off)', () => {
  const old = {...defaultProfile('d'), skin: 'starship'}; delete old.themeSchedule;
  const p = normalizeProfile(old);
  assert.equal(p.themeSchedule.on, false);
  assert.equal(p.themeSchedule.helper, null);
  assert.equal(shown(p, '2026-12-25T12:00:00Z'), 'starship');
});

test('8a: Christmas then Winter, top wins, wrapping the new year', () => {
  const p = prof([xmas, winter]);
  assert.equal(shown(p, '2026-11-30T17:00:00Z'), 'flat');
  assert.equal(shown(p, '2026-12-01T17:00:00Z'), 'synthwave');
  assert.equal(shown(p, '2026-12-31T17:00:00Z'), 'synthwave');
  assert.equal(shown(p, '2027-01-01T17:00:00Z'), 'studio');
  assert.equal(shown(p, '2027-03-20T17:00:00Z'), 'studio');
  assert.equal(shown(p, '2027-03-21T17:00:00Z'), 'flat');
  assert.equal(shown(prof([winter, xmas]), '2026-12-25T17:00:00Z'), 'studio', 'order decides');
});

test('8a: the day is Home Assistant\'s: midnight in its time zone, not the browser\'s', () => {
  const p = prof([xmas]);
  assert.equal(shown(p, '2026-12-01T04:59:00Z'), 'flat', '11:59 pm Nov 30 in New York');
  assert.equal(shown(p, '2026-12-01T05:00:00Z'), 'synthwave', 'midnight in New York');
  assert.deepEqual(dateIn(at('2026-12-01T05:00:00Z'), 'Asia/Tokyo'), {y: 2026, m: 12, d: 1});
  assert.deepEqual(dateIn(at('2026-06-15T12:00:00Z'), 'Not/AZone'), (d => ({y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate()}))(at('2026-06-15T12:00:00Z')));
});

test('8a: nth weekday of a month, for holidays like Thanksgiving', () => {
  assert.equal(endDay({m: 11, nth: 4, wd: 4}, 2026), 26);
  assert.equal(endDay({m: 11, nth: 4, wd: 4}, 2027), 25);
  assert.equal(endDay({m: 5, nth: -1, wd: 1}, 2027), 31, 'Memorial Day: last Monday of May');
  assert.equal(endDay({m: 2, nth: 5, wd: 0}, 2027), 28, 'no fifth Sunday: the last one');
  assert.equal(endDay({m: 2, d: 31}, 2027), 28);
  const p = prof([thanks]);
  assert.equal(shown(p, '2026-11-26T17:00:00Z'), 'starship');
  assert.equal(shown(p, '2026-11-27T17:00:00Z'), 'flat');
  assert.equal(ruleOn(thanks, {y: 2027, m: 11, d: 25}), true);
  assert.equal(rangeText(thanks), 'Fourth Thursday of November');
  assert.equal(rangeText(xmas), 'Dec 1 to Dec 31');
});

test('8a: a helper that names a theme wins; any other option leaves it to the rules', () => {
  const p = prof([xmas], 'input_select.theme');
  const st = v => ({'input_select.theme': {state: v}});
  assert.equal(shown(p, '2026-12-10T17:00:00Z', st('Starship')), 'starship');
  assert.equal(shown(p, '2026-06-10T17:00:00Z', st('starship')), 'starship');
  assert.equal(shown(p, '2026-12-10T17:00:00Z', st('Automatic')), 'synthwave');
  assert.equal(shown(p, '2026-06-10T17:00:00Z', {}), 'flat', 'helper gone');
  assert.equal(helperSkin('nope', names), null);
  assert.equal(normalizeSchedule({helper: 'sensor.x'}).helper, null);
});

test('8a: broken rules and unknown themes are dropped; editing keeps the rest valid', () => {
  const p = prof([xmas, {skin: 'nope', from: {m: 1, d: 1}, to: {m: 1, d: 2}}, {skin: 'flat', from: {m: 13, d: 1}, to: {m: 1, d: 2}}]);
  assert.equal(p.themeSchedule.rules.length, 1);
  let s = editRule(p.themeSchedule, 0, 'from.kind', 'nth');
  assert.deepEqual(s.rules[0].from, {m: 12, nth: 1, wd: 4});
  s = editRule(s, 0, 'from.wd', '1');
  assert.equal(s.rules[0].from.wd, 1);
  s = editRule(s, 0, 'from.kind', 'date');
  assert.ok(Number.isInteger(s.rules[0].from.d));
  assert.deepEqual(editRule(s, 0, 'to.m', '14'), s, 'a month that isn\'t one changes nothing');
  s = editRule(s, 0, 'skin', 'studio');
  assert.equal(s.rules[0].skin, 'studio');
  const two = {rules: [xmas, winter], helper: null};
  assert.deepEqual(shiftRule(two, 1, -1).rules, [winter, xmas]);
  assert.deepEqual(shiftRule(two, 0, -1).rules, [xmas, winter]);
  assert.deepEqual(shiftRule(two, 0, 0).rules, [winter]);
  assert.notEqual(newRule({skin: 'flat'}, SKINS).skin, 'flat');
});

test('8a: the schedule is exported and comes back', () => {
  const p = prof([xmas, thanks], 'input_select.theme');
  const has = {entity: () => true, device: () => true, area: () => true};
  const back = planImport(readSettings(exportSettings(p, {version: '2.16.0'})).file, normalizeProfile(defaultProfile('e')), has).profile;
  assert.deepEqual(back.themeSchedule, p.themeSchedule);
});

test('8a: Settings → Appearance has the Theme schedule card, with today\'s rule and the helper', () => {
  const p = prof([xmas, thanks], 'input_select.theme');
  const states = {'input_select.theme': {state: 'Automatic', attributes: {friendly_name: 'House theme'}}};
  const html = renderDeep({m: buildModel({areas: [], entities: [], states: {}}), p, now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [],
    skinNow: {skin: 'synthwave', by: 'rule', rule: 0}});
  assert.match(html, /Theme schedule/);
  assert.match(html, /Now Synthwave, from rule 1/);
  assert.match(html, /1\. Synthwave · today/);
  assert.match(html, /data-sched="1" data-f="from.nth"/);
  assert.match(html, /data-set="themeHelper"[\s\S]*House theme/);
  assert.match(html, /data-act="sched-move" data-i="0" data-v="-1"[^>]*disabled/);
  assert.ok(isLockedAct('sched-add') && isLockedAct('sched-move'));
});
