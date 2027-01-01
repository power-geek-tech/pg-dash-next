// 3.0.0, item 70: the calendar ticker, a strip along the bottom with what's coming up. Since 5.0 (item 230) it's the News Feed's calendar
// part: the strip, its Settings page and the migration are tested in item230-newsfeed.test.js. What stays here is the events it reads.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {cleanTicker, tickerCals, tickerEvents, tickerDay, tickerShift, TICKER_MAX, TICKER_OFF} from '../src/core/ticker.js';
import {feedItems, feedDefault} from '../src/core/newsfeed.js';
import {calEventSheet} from '../src/ui/calendar.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';

const ha = {...house, states: {...house.states, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}, 'calendar.school': {state: 'off', attributes: {friendly_name: 'School'}}}};
const m = buildModel(ha);
const prof = (patch = {}) => normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch});
const NOW = new Date(2026, 11, 22, 9, 0);   // a Tuesday
const at = (d, h, min = 0) => new Date(2026, 11, 22 + d, h, min);
const ev = (title, start, hours = 1, extra = {}) => ({key: `calendar.family|${title}`, title, start, end: new Date(+start + hours * 3600e3), calendarId: 'calendar.family', calendar: 'Family', color: '#3fae7a', ...extra});

test('off on every display until it is switched on, and an older display keeps it off', () => {
  assert.deepEqual(defaultProfile('d', 'kitchen').ticker, TICKER_OFF);
  const {ticker: _gone, ...older} = defaultProfile('d', 'kitchen');
  assert.deepEqual(normalizeProfile(older).ticker, TICKER_OFF);
  for (const bad of [null, 'on', 3, {on: 'yes'}, {on: 1}]) assert.equal(cleanTicker(bad).on, false, JSON.stringify(bad));
  assert.deepEqual(cleanTicker({on: true, cals: ['calendar.family', 'nope', 'calendar.family', 7]}), {on: true, cals: ['calendar.family']});
  assert.deepEqual(prof({ticker: {on: true, cals: null}}).ticker, {on: true, cals: null});
});

test('Same as Up next, or its own calendars, including ones off on this display', () => {
  assert.equal(tickerCals({on: true, cals: null}, m.calendars), null);
  assert.deepEqual(tickerCals({on: true, cals: ['calendar.school', 'calendar.gone']}, m.calendars), ['calendar.school']);
  // The card asks for its own calendars, whatever calendarsOff says.
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /const cals = ids \? ids\.slice\(0, 12\)/);
});

test('only what is not over yet, soonest first, at most twenty', () => {
  const list = [ev('Later', at(2, 9)), ev('Past', at(0, 6)), ev('Soon', at(0, 10)), ev('Going on', at(0, 8, 30))];
  assert.deepEqual(tickerEvents(list, NOW).map(e => e.title), ['Going on', 'Soon', 'Later']);
  assert.equal(tickerEvents(Array.from({length: 40}, (_, i) => ev(`E${i}`, at(0, 10 + i / 4))), NOW).length, TICKER_MAX);
});

const tickerWhen = (e, now, use24) => feedItems({...feedDefault(), cats: {calendar: true}}, {now, use24, events: [e]}).find(x => x.kind === 'event').lead;
test('each event says its day and time: Now, Today, Tomorrow, a weekday', () => {
  assert.equal(tickerWhen(ev('A', at(0, 8, 30)), NOW, false), 'Now');
  assert.equal(tickerWhen(ev('B', at(0, 15)), NOW, false), 'Today 3:00 PM');
  assert.equal(tickerWhen(ev('C', at(1, 18, 30)), NOW, true), 'Tomorrow 18:30');
  assert.equal(tickerWhen(ev('D', at(3, 9)), NOW, false), 'Fri 9:00 AM');
  assert.equal(tickerWhen(ev('E', at(1, 0), 24, {allDay: true}), NOW), 'Tomorrow');
  assert.equal(tickerDay(ev('F', at(0, 0), 48, {allDay: true}), NOW), 'Today', 'an all-day event already going');
});

test('burn-in: the strip shifts a few pixels every few minutes', () => {
  const spots = new Set(Array.from({length: 6}, (_, i) => String(tickerShift(i * 180000))));
  assert.ok(spots.size > 3);
  for (let i = 0; i < 6; i++) for (const v of tickerShift(i * 180000)) assert.ok(Math.abs(v) <= 3);
});

test('tapping an event opens its details from the ticker’s own events', () => {
  const e = ev('Swim', at(1, 10), 1, {key: 'calendar.school|Swim', where: 'Pool'});
  const html = calEventSheet({cal: {events: []}, events: [], tickerEvents: [e], use24: false}, {key: 'calendar.school|Swim'});
  assert.match(html, /Swim/);
  assert.match(html, /Pool/);
});

test('it exports, and an import keeps only the calendars this house has', () => {
  const file = readSettings(exportSettings(prof({ticker: {on: true, cals: ['calendar.school']}}))).file;
  assert.deepEqual(file.settings.ticker, {on: true, cals: ['calendar.school']});
  const has = {area: () => true, entity: id => id !== 'calendar.school'};
  assert.deepEqual(planImport(file, prof(), has).profile.ticker, {on: true, cals: null}, 'none here: Same as Home');
});
