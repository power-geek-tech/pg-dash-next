// 3.5.0 (GitHub #38): a display can follow Home Assistant's time zone instead of the device's. The device here is in New York and
// Home Assistant in Chicago, an hour behind; both changes of clocks are covered.
process.env.TZ = 'America/New_York';
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {setZone, shownZone, zoneFor, zoneNames, zDate, zHour, zDay, zWeekday, zDayKey, zStartOfDay, zOffsetMinutes} from '../src/core/zone.js';
import {clockParts, whenText, eventTimes, usDate, dayOf} from '../src/core/time.js';
import {monthGrid} from '../src/ui/calendar.js';
import {timeLabels} from '../src/ui/history.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings} from '../src/core/transfer.js';
import {resolveLayout} from '../src/core/layout.js';
import {renderSettings} from '../src/ui/settings.js';

const CHI = 'America/Chicago';
const hassIn = (tz, choice = 'local') => ({config: {time_zone: tz}, locale: {time_zone: choice}});
const inChicago = fn => { setZone(CHI); try { fn(); } finally { setZone(''); } };

test('Automatic follows the Home Assistant profile; This device and Home Assistant are fixed', () => {
  assert.equal(zoneFor('auto', hassIn(CHI, 'server')), CHI);
  assert.equal(zoneFor('auto', hassIn(CHI, 'local')), '');
  assert.equal(zoneFor(undefined, hassIn(CHI, 'server')), CHI, 'a profile saved before 3.5.0 is Automatic');
  assert.equal(zoneFor('device', hassIn(CHI, 'server')), '');
  assert.equal(zoneFor('ha', hassIn(CHI, 'local')), CHI);
  assert.equal(zoneFor('ha', {}), '', 'no Home Assistant zone: the device');
  assert.equal(setZone('America/New_York'), '', 'the device’s own zone is the plain path');
  assert.equal(setZone('Not/AZone'), '', 'an unknown zone is ignored');
  assert.equal(setZone(CHI), CHI); setZone('');
  assert.equal(shownZone(), '');
});

test('wall times in Home Assistant’s zone, across both changes of clocks', () => {
  inChicago(() => {
    const at = new Date('2026-07-01T04:30:00Z');   // 12:30 AM in New York, 11:30 PM June 30 in Chicago
    assert.deepEqual([zHour(at), zDay(at), zWeekday(at), zOffsetMinutes(at)], [23, 30, 2, -300]);
    assert.equal(zDate(2026, 0, 32).toISOString(), '2026-02-01T06:00:00.000Z', 'days roll over as new Date does');
    assert.equal(zDate(2026, 2, 8, 2, 30).toISOString(), '2026-03-08T08:30:00.000Z', 'a skipped time lands after the gap');
    assert.equal(zDate(2026, 10, 1, 1, 30).toISOString(), '2026-11-01T06:30:00.000Z', 'a repeated time is the first');
    assert.equal(zDate(2026, 2, 8, 12).toISOString(), '2026-03-08T17:00:00.000Z', 'after the change: CDT');
    assert.equal(zStartOfDay(new Date('2026-11-01T20:00:00Z')).toISOString(), '2026-11-01T05:00:00.000Z');
    assert.equal(zDayKey(new Date('2026-07-01T04:30:00Z')), zDayKey(new Date('2026-06-30T15:00:00Z')));
  });
  const at = new Date('2026-07-01T04:30:00Z');
  assert.deepEqual([zHour(at), zDay(at)], [0, 1], 'on the device’s own zone, the device’s clock');
});

test('the clock, Up Next and dates read the house’s time', () => {
  const now = new Date('2026-12-25T15:05:00Z');   // 10:05 AM New York, 9:05 AM Chicago
  assert.equal(clockParts(now).time, '10:05');
  inChicago(() => {
    assert.deepEqual(clockParts(now), {time: '9:05', ampm: 'AM', locale: undefined});
    assert.equal(clockParts(now, true).time, '09:05');
    assert.equal(usDate(new Date('2026-12-26T04:30:00Z'), {weekday: 'long'}), 'Friday', '10:30 PM Friday in Chicago, Saturday in New York');
    const late = {start: new Date('2026-12-26T05:30:00Z'), end: new Date('2026-12-26T06:00:00Z'), allDay: false};   // 11:30 PM Chicago, 12:30 AM Saturday in New York
    assert.equal(whenText(late, now), '11:30 PM', 'today in Chicago, so no weekday');
    const ev = eventTimes({start: {date: '2026-12-26'}, end: {date: '2026-12-27'}});
    assert.equal(ev.start.toISOString(), '2026-12-26T06:00:00.000Z', 'an all-day event starts at midnight in Chicago');
    assert.equal(dayOf('2026-03-08').toISOString(), '2026-03-08T06:00:00.000Z');
  });
});

test('the month grid and graph labels follow the zone', () => {
  inChicago(() => {
    const g = monthGrid(new Date('2026-03-15T17:00:00Z'));
    assert.equal(g.length, 42);
    assert.equal(g[0].toISOString(), '2026-03-01T06:00:00.000Z', 'Sunday March 1, midnight in Chicago');
    assert.equal(g[7].toISOString(), '2026-03-08T06:00:00.000Z');
    assert.equal(g[8].toISOString(), '2026-03-09T05:00:00.000Z', 'midnight after the change of clocks');
    const start = +new Date('2026-12-25T13:30:00Z'), end = start + 864e5;   // 7:30 AM Chicago
    assert.deepEqual(timeLabels(start, end, 24).map(x => x[1]), ['12 PM', '6 PM', '12 AM', '6 AM']);
  });
});

test('the setting is saved, checked, exported and shown in Settings', () => {
  assert.equal(normalizeProfile(defaultProfile('d', 'kitchen')).timeZone, 'auto');
  assert.equal(normalizeProfile({...defaultProfile('d', 'kitchen'), timeZone: 'mars'}).timeZone, 'auto');
  assert.equal(normalizeProfile({...defaultProfile('d', 'kitchen'), timeZone: 'ha'}).timeZone, 'ha');
  assert.equal(JSON.parse(exportSettings({...defaultProfile('d', 'kitchen'), timeZone: 'device'})).settings?.timeZone ?? JSON.parse(exportSettings({...defaultProfile('d', 'kitchen'), timeZone: 'device'})).timeZone, 'device');
  const m = buildModel(house);
  const page = (patch, zones) => renderDeep({m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch}), section: 'device', layout: resolveLayout({width: 1280, height: 800}), household: {hidden: []},
    states: house.states, synced: true, version: '9.9.9', browser: null, kiosk: true, zones,
    find: {m, p: normalizeProfile(defaultProfile('d', 'kitchen')), states: house.states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas}});
  const away = zoneNames(hassIn(CHI, 'server'));
  assert.deepEqual(away, {device: 'New York', ha: 'Chicago', same: false, server: true});
  assert.match(page({}, away), /Follows your Home Assistant profile: Home Assistant’s \(Chicago\)/);
  assert.match(page({timeZone: 'device'}, away), /This device’s \(New York\) on this display/);
  assert.match(page({}, zoneNames(hassIn('America/New_York'))), /Same as Home Assistant \(New York\)/);
  assert.match(page({}, away), /data-k="timeZone" data-v="auto" aria-pressed="true"/);
});

test('no code reads the device’s clock directly any more', () => {
  const LOCAL = /\.(getHours|getMinutes|getSeconds|getDate|getDay|getMonth|getFullYear|setHours|setMinutes|setDate|setMonth|setFullYear|toDateString|toLocaleTimeString|toLocaleDateString)\(|new Date\([^()]*,|T00:00:00/;
  const ALLOWED = {'src/core/zone.js': Infinity, 'src/core/time.js': 2};   // usDate's check for a device that changed zones
  const files = [];
  const list = d => { for (const e of fs.readdirSync(d, {withFileTypes: true})) { const p = path.join(d, e.name); if (e.isDirectory()) list(p); else if (p.endsWith('.js')) files.push(p); } };
  list('src');
  for (const f of files) {
    const hits = fs.readFileSync(f, 'utf8').split('\n').filter(l => LOCAL.test(l) && !/^\s*(\/\/|\/?\*)/.test(l));
    assert.ok(hits.length <= (ALLOWED[f] ?? 0), `${f}: ${hits.join('\n')}`);
  }
});
