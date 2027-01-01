// Fixes from the first GitHub reports on 5.0.0: #82 (the tile menu's Move row), #83 (hidden timers, a new alarm's time), #77 (shutters).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {idleHelpers, timerList, timerTarget} from '../src/core/timers.js';
import {alarmStartTime} from '../src/core/alarms.js';
import {roomStatus} from '../src/ui/rooms.js';
import {tileGroup} from '../src/ui/tiles.js';

const timers = {
  'timer.kitchen': {state: 'idle', attributes: {friendly_name: 'Kitchen'}},
  'timer.yard_reset': {state: 'idle', attributes: {friendly_name: 'Aardvark yard reset'}},
  'timer.camera_follow': {state: 'active', attributes: {friendly_name: 'Camera follow', finishes_at: new Date(Date.now() + 6e4).toISOString(), duration: '0:05:00'}},
};
const hidden = new Set(['timer.yard_reset', 'timer.camera_follow']);

test('#83: timer helpers hidden in Home Assistant are left out of the Timer dialog and the running timers', () => {
  assert.deepEqual(idleHelpers(timers).map(h => h.id), ['timer.yard_reset', 'timer.kitchen']);
  assert.deepEqual(idleHelpers(timers, hidden).map(h => h.id), ['timer.kitchen']);
  assert.equal(timerList(timers).length, 1);
  assert.equal(timerList(timers, null, Date.now(), hidden).length, 0);
  assert.deepEqual(timerTarget(null, timers, false, hidden), {src: 'ha', id: 'timer.kitchen'});
  assert.deepEqual(timerTarget(null, timers, false), {src: 'ha', id: 'timer.yard_reset'}, 'as before without the registry');
  assert.deepEqual(timerTarget('timer.yard_reset', timers, false, hidden), {src: 'ha', id: 'timer.yard_reset'}, 'chosen by hand in Settings: kept');
  assert.equal(timerTarget(null, {'timer.yard_reset': timers['timer.yard_reset']}, false, hidden), null);
});

test('#83: a new alarm starts at the next 5 minutes, not 07:00', () => {
  assert.equal(alarmStartTime(14, 3), '14:05');
  assert.equal(alarmStartTime(14, 5), '14:10');
  assert.equal(alarmStartTime(9, 57), '10:00');
  assert.equal(alarmStartTime(23, 58), '00:00');
  assert.equal(alarmStartTime(0, 0), '00:05');
});

test('#77: an open shutter says Shutter, with the shutter icon; mixed kinds stay shades', () => {
  const st = {
    'cover.balcony': {state: 'open', attributes: {friendly_name: 'Balcony', device_class: 'shutter', current_position: 100}},
  };
  const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], states: st, config: {unit_system: {temperature: '°C'}}, entities: Object.keys(st).map(entity_id => ({entity_id, area_id: 'den'}))});
  const c = {m, p: normalizeProfile(defaultProfile('d')), now: Date.now(), states: st, hassUrl: u => u, layout: {name: 'wide'}, events: []};
  const line = roomStatus(c, m.rooms.den, {shades: true}).find(x => x.to === 'shades');
  assert.equal(line.text, 'Shutter open'); assert.equal(line.ic, 'shutter');
  const st2 = {...st, 'cover.den_shade': {state: 'open', attributes: {friendly_name: 'Den Shade'}}};
  const m2 = buildModel({areas: [{area_id: 'den', name: 'Den'}], states: st2, config: {unit_system: {temperature: '°C'}}, entities: Object.keys(st2).map(entity_id => ({entity_id, area_id: 'den'}))});
  const line2 = roomStatus({...c, m: m2, states: st2}, m2.rooms.den, {shades: true}).find(x => x.to === 'shades');
  assert.equal(line2.text, '2 shades open'); assert.equal(line2.ic, 'shade');
});

test('#82: the tile menu\'s Move choices sit under their label, as Background and Digits do, so they never cover it', () => {
  const tiles = {v: 1, sets: {l: [{id: 's1', name: 'Main', items: [{card: 'clock', size: 'l'}]}, {id: 's2', name: 'System And Network', items: []}, {id: 's3', name: 'House', items: []}]}};
  const c = {m: buildModel({areas: [], states: {}, entities: []}), p: normalizeProfile({...defaultProfile('d'), homeStyle: 'tiles', tiles}), now: new Date(), states: {}, hassUrl: u => u, layout: {name: 'wide', cols: 4}, events: []};
  const html = tileGroup(c, '0:0');
  assert.match(html, /<div class="gn am-ctl"><div class="am-ch"><span>Move<\/span><\/div><div class="seg am-seg">/);
  assert.match(html, /data-act="tile-move"[^>]*data-by="-1"[^>]*disabled/);
  assert.match(html, />To System And Network</);
});
