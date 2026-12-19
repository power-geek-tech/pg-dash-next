// 2.14.5 (item 4): thermostats fold their modes behind More on Phone and Mini, the dial's knobs drag, and Temperature steps.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {displayUnits, shownClimate, climateGrid, halfFallsBack} from '../src/core/units.js';
import {bumpSetpoint, dragSetpoint, setpointGap} from '../src/core/actions.js';
import {renderClimate, dial, dialFrame, dialValue} from '../src/ui/climate.js';
import {allSettings} from './settings-pages.js';

const F = (o = {}) => ({id: 'climate.t', unit: 'F', show: 'F', step: 1, min: 50, max: 90, mode: 'heat_cool', low: 66, high: 72, current: 68.4, available: true, ...o});
const C = (o = {}) => ({id: 'climate.c', unit: 'C', show: 'C', step: 0.5, min: 7, max: 35, mode: 'heat', target: 21.5, current: 21.3, available: true, ...o});
const prof = o => normalizeProfile({...defaultProfile('t', 'den'), ...o});
const model = p => buildModel(ha, {units: displayUnits(p, {unit_system: {temperature: '°F'}})});
const climate = p => renderClimate({m: model(p), p, weather: null, arrange: null, units: {temp: 'F'}});

test('Temperature steps: Automatic changes nothing, whole and half set the step, never finer than the thermostat takes', () => {
  assert.equal(climateGrid(F()), 1);
  assert.equal(climateGrid(C()), 0.5);
  assert.equal(climateGrid(F({show: 'C'})), 0.5, 'a converting display keeps 0.5 °C');
  assert.equal(climateGrid(C({pick: 'whole'})), 1);
  assert.equal(climateGrid(F({step: 0.1, pick: 'half'})), 0.5);
  assert.equal(climateGrid(F({pick: 'half'})), 1, 'a whole-degree thermostat stays at 1');
  assert.ok(halfFallsBack(F({pick: 'half'})));
  assert.ok(!halfFallsBack(C({pick: 'half'})) && !halfFallsBack(F({pick: 'whole'})) && !halfFallsBack(F()));
  const plain = C();
  assert.equal(shownClimate(plain), plain, 'Automatic draws the entity as it is');
  const whole = shownClimate(C({pick: 'whole'}));
  assert.deepEqual([whole.target, whole.current, whole.step], [22, 21, 1]);
  const half = shownClimate(F({step: 0.1, pick: 'half', current: 68.4, low: 66.2}));
  assert.deepEqual([half.current, half.low], [68.5, 66]);
});

test('Temperature steps: +/− moves by the step shown, to a setting the thermostat has', () => {
  assert.deepEqual(bumpSetpoint(C({pick: 'whole'}), 'target', 1), {target: 23}, '21.5 shows as 22, so + gives 23');
  assert.deepEqual(bumpSetpoint(C({pick: 'whole', target: 22}), 'target', -1), {target: 21});
  assert.deepEqual(bumpSetpoint(F({step: 0.1, pick: 'half', mode: 'heat', target: 68}), 'target', 1), {target: 68.5});
  assert.deepEqual(bumpSetpoint(F({pick: 'half', mode: 'heat', target: 68}), 'target', 1), {target: 69}, 'falls back to whole degrees');
  assert.deepEqual(bumpSetpoint(C(), 'target', 1), {target: 22}, 'Automatic as before');
  // Whole degrees on a 0.5 °C thermostat keeps a whole degree between heat and cool.
  assert.deepEqual(bumpSetpoint(C({pick: 'whole', mode: 'heat_cool', low: 20, high: 22}), 'low', 1), {low: 21});
  assert.deepEqual(bumpSetpoint(C({pick: 'whole', mode: 'heat_cool', low: 21, high: 22}), 'low', 1), {low: 21});
});

test('dragging: snaps to the step, stays within limits, and heat and cool never cross', () => {
  assert.deepEqual(dragSetpoint(F(), 'low', 67.6), {low: 68});
  assert.deepEqual(dragSetpoint(F(), 'low', 80), {low: 72 - setpointGap(F())}, 'heat stops short of cool');
  assert.deepEqual(dragSetpoint(F(), 'high', 40), {high: 66 + setpointGap(F())}, 'cool stops short of heat');
  assert.deepEqual(dragSetpoint(F({mode: 'heat', target: 68, low: null, high: null}), 'target', 120), {target: 90});
  assert.deepEqual(dragSetpoint(F({mode: 'heat', target: 68, low: null, high: null}), 'target', 10), {target: 50});
  assert.deepEqual(dragSetpoint(C(), 'target', 22.3), {target: 22.5});
  assert.deepEqual(dragSetpoint(C({pick: 'whole'}), 'target', 22.3), {target: 22});
  // A °F thermostat on a °C display: the value is shown in °C, sent in °F.
  assert.deepEqual(dragSetpoint(F({show: 'C', mode: 'heat', target: 68, low: null, high: null}), 'target', 21), {target: 70});
});

test('the dial: the scale freezes while dragging, the angle maps back to a value, and the knobs are big and focusable', () => {
  const e = F(), frame = dialFrame(e);
  assert.deepEqual(frame, {min: 55, max: 85});
  assert.equal(dialValue(150 + 118 * Math.cos(135 * Math.PI / 180), 150 + 118 * Math.sin(135 * Math.PI / 180), frame), 55, 'start of the arc');
  assert.ok(Math.abs(dialValue(150, 32, frame) - 70) < 1e-9, 'the top is the middle');
  assert.equal(dialValue(150, 290, frame) === 55 || dialValue(150, 290, frame) === 85, true, 'the gap at the bottom goes to an end');
  assert.equal(dialValue(140, 290, frame), 55);
  assert.equal(dialValue(160, 290, frame), 85);
  // Dragged near the end, the scale would widen; a frozen one keeps the knob under the finger.
  const far = F({high: 84});
  assert.notDeepEqual(dialFrame(far), frame);
  const at = h => (h.match(/data-knob="high"[^>]*/) ? h.match(/<circle class="knob" cx="([\d.]+)" cy="([\d.]+)" r="36" fill="transparent" data-knob="high"/).slice(1) : null);
  assert.notDeepEqual(at(dial(far)), at(dial(far, frame)));
  const html = dial(e);
  assert.equal((html.match(/class="knob"/g) || []).length, 2);
  assert.match(html, /data-knob="low"[^>]*tabindex="0" role="slider" aria-label="Heat to"/);
  assert.equal((dial(F({mode: 'off'})).match(/class="knob"/g) || []).length, 0, 'an Off thermostat has nothing to drag');
  assert.equal((dial(F({available: false})).match(/class="knob"/g) || []).length, 0);
});

test('Phone and Mini: the modes and fan row fold behind More, remembered per display; other layouts draw the same card', () => {
  const closed = climate(prof({}));
  assert.match(closed, /class="chip ts-more" data-act="climate-more" aria-expanded="false"/);
  assert.match(closed, /<div class="ts-fold"><div class="seg modes">/);
  assert.doesNotMatch(closed, /class="card tstat[^"]* open"/);
  const open = climate(prof({climateOpen: true}));
  assert.match(open, /class="card tstat[^"]* open"/);
  assert.match(open, />Less</);
});

test('a setpoint about to be sent shows as waiting', () => {
  const p = prof({}), m = model(p);
  const id = m.climates[0];
  assert.match(renderClimate({m, p, weather: null, arrange: null, climateUi: {wait: new Set([id])}}), /class="card tstat[^"]* wait"/);
  assert.doesNotMatch(renderClimate({m, p, weather: null, arrange: null, climateUi: {wait: new Set()}}), /class="card tstat[^"]* wait"/);
});

test('profile: climateOpen and tempStep default to today, read back, and travel', () => {
  const d = defaultProfile('x', 'den');
  assert.equal(d.climateOpen, false);
  assert.equal(d.tempStep, 'auto');
  assert.equal(normalizeProfile({tempStep: 'tenths'}).tempStep, 'auto');
  assert.equal(normalizeProfile({tempStep: 'half'}).tempStep, 'half');
  const p = prof({tempStep: 'whole', climateOpen: true});
  const {file} = readSettings(exportSettings(p));
  assert.equal(file.settings.tempStep, 'whole');
  assert.equal(file.settings.climateOpen, true);
  const has = {entity: () => true, area: () => true, device: () => true};
  const {profile} = planImport(file, prof({}), has);
  assert.equal(profile.tempStep, 'whole');
  assert.equal(profile.climateOpen, true);
  // The model carries the pick onto each thermostat.
  const m = model(prof({tempStep: 'half'}));
  assert.equal(m.entities[m.climates[0]].pick, 'half');
  assert.equal(model(prof({})).entities[m.climates[0]].pick, null);
});

test('Settings → Climate & Weather: Temperature steps, naming a thermostat that only takes whole degrees', () => {
  const html = allSettings({m: model(prof({tempStep: 'half'})), p: prof({tempStep: 'half'})}, 'climate');
  assert.match(html, /Temperature steps/);
  assert.match(html, /data-k="tempStep" data-v="half" aria-pressed="true">Half degrees \(67\.5°\)/);
  assert.match(html, /only takes whole degrees, so it stays at 1°/);
  assert.match(allSettings({m: model(prof({})), p: prof({})}, 'climate'), /how far one tap or drag step moves it/);
});
