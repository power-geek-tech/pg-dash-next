// 3.1.0, GitHub #16: washers and dryers found by their cycle (Whirlpool and Maytag name devices as their owners do), one tile each in
// their room's panel under Laundry, with the door and when the last load finished, and the sensors put there by hand folded into it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {fromDisplayRegistry} from '../src/core/hass.js';
import {laundryDevices, laundryPhase, laundryLabel, laundryRoomText} from '../src/core/laundry.js';
import {roomSheet} from '../src/ui/sheets.js';
import {roomLaundry, laundryRoomTile} from '../src/ui/home.js';
import {demoHouse} from '../demo/house.js';

const AT = new Date(2026, 4, 12, 9, 41);
const house = () => { const h = demoHouse(AT); return {states: h.states, areas: h.areas, floors: h.floors, devices: h.devices, entities: fromDisplayRegistry(h.display)}; };

test('Whirlpool’s states: running, idle, paused and errors, with their words', () => {
  for (const [v, ph, label] of [['running_maincycle', 'running', 'Running'], ['cycle_spinning', 'running', 'Spinning'], ['running_postcycle', 'running', 'Finishing'],
    ['standby', 'idle', 'Ready'], ['setting', 'idle', 'Ready'], ['delay_countdown', 'idle', 'Delayed start'], ['door_open', 'idle', 'Door open'],
    ['smart_grid_pause', 'paused', 'Paused'], ['complete', 'finished', 'Finished'], ['power_failure', 'error', 'Error'], ['hard_stop_or_error', 'error', 'Error']]) {
    assert.equal(laundryPhase(v), ph, v);
    assert.equal(laundryLabel(v, ph), label, v);
  }
});

test('found by its State’s cycle choices when its name doesn’t say washer; a dehumidifier’s Drying isn’t laundry', () => {
  const states = {
    'sensor.big_load_state': {state: 'standby', attributes: {friendly_name: 'Big Load State', options: ['standby', 'cycle_washing', 'cycle_spinning', 'complete']}, last_changed: AT.toISOString()},
    'sensor.basement_state': {state: 'off', attributes: {friendly_name: 'Basement State', options: ['off', 'drying']}, last_changed: AT.toISOString()},
  };
  const registry = new Map([['sensor.big_load_state', {device_id: 'd1'}], ['sensor.basement_state', {device_id: 'd2'}]]);
  const devices = new Map([['d1', {name: 'Big Load', manufacturer: 'Whirlpool'}], ['d2', {name: 'Basement', manufacturer: 'Acme'}]]);
  assert.deepEqual(laundryDevices(states, registry, devices).map(a => [a.name, a.kind, a.phase]), [['Big Load', 'washer', 'idle']]);
});

test('the room panel: one Laundry group with every washer and dryer, door and last load in the line, hand-added sensors folded in', () => {
  const ha = house(), m = buildModel(ha, {now: +AT}), big = m.laundry.find(a => a.id === 'dev_big_load');
  assert.deepEqual([big.kind, big.phase, big.door, big.doorOpen, big.power], ['washer', 'idle', 'binary_sensor.big_load_door', true, null]);
  assert.equal(big.lastEnd, +AT - 3 * 3600e3);
  assert.equal(laundryRoomText(big, () => '6:41 AM'), 'Ready · door open · last done 6:41 AM');
  const ctx = {m, p: normalizeProfile({id: 'v'}), states: ha.states, now: AT, use24: false, issues: []};
  const html = roomSheet(ctx, 'garage');
  const group = html.slice(html.indexOf('data-key="rs-laundry"'), html.indexOf('data-key="rs-Switches"') > 0 ? html.indexOf('data-key="rs-Switches"') : undefined);
  for (const n of ['Washer', 'Dryer', 'Big Load']) assert.match(group, new RegExp(`<b>${n}</b>`), n);
  assert.match(group, /Laundry<span class="n">1 running/);
  assert.doesNotMatch(html.slice(html.indexOf('rs-Switches')), /<b>(Washer|Dryer)<\/b>/, 'not under Switches as well');
  assert.match(laundryRoomTile(big, false, AT), /data-act="state-history" data-id="sensor.big_load_state"/, 'a tap opens its cycles');
  // A sensor of its put in the room by hand is a line no more: the tile has it.
  const R = {...m.rooms.garage, id: 'garage', readings: ['sensor.big_load_state']};
  assert.equal(roomLaundry(m, R, []).length, 3);
  assert.deepEqual(roomLaundry(m, R, ['switch.washer_power', 'switch.dryer_power']).map(a => a.id), ['dev_big_load'], 'those with a Power switch show through it');
});
