// Section 3: fans with all their controls, color lights, and the room panel's ordering.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {fanSpeedCalls, fanPresetCalls, fanOscillateCalls, fanDirectionCalls, colorCalls, effectCalls, presetCalls} from '../src/core/actions.js';
import {fanStatus} from '../src/ui/home.js';
import {hsToRgb, rgbToHs} from '../src/ui/html.js';

const s = (state, attributes = {}) => ({state, attributes});
const house = {
  areas: [{area_id: 'kai', name: "Kai's Room"}, {area_id: 'den', name: 'Den'}],
  devices: [{id: 'd-tuya', name: "Kai's Room Ceiling Fan", area_id: 'kai'}, {id: 'd-wled', name: 'Spider Lamp', area_id: 'kai'}],
  entities: [
    {entity_id: 'fan.kai_onoff', device_id: 'd-tuya', platform: 'switch_as_x'},
    {entity_id: 'fan.kai_mqtt', platform: 'mqtt'},                 // the full-featured copy, no area
    {entity_id: 'fan.den_fan', area_id: 'den'},
    {entity_id: 'fan.lonely', platform: 'template'},                 // no area and no namesake: left out of rooms
    {entity_id: 'light.spider', device_id: 'd-wled'},
    {entity_id: 'select.spider_preset', device_id: 'd-wled'},
  ],
  states: {
    'fan.kai_onoff': s('on', {friendly_name: "Kai's Room Ceiling Fan", supported_features: 48}),
    'fan.kai_mqtt': s('on', {friendly_name: "Kai's Room Ceiling Fan", supported_features: 57, percentage_step: 1, percentage: 100, preset_modes: ['turtle', 'low', 'high'], preset_mode: 'high'}),
    'fan.den_fan': s('on', {friendly_name: 'Den Fan', supported_features: 1 | 2 | 4 | 48, percentage_step: 25, percentage: 50, oscillating: true, direction: 'reverse'}),
    'fan.lonely': s('off', {friendly_name: 'Garage Fan', supported_features: 48}),
    'light.spider': s('on', {friendly_name: 'Spider Lamp', supported_color_modes: ['rgb'], color_mode: 'rgb', rgb_color: [255, 0, 0], hs_color: [0, 100], effect_list: ['Solid', 'Rainbow'], effect: 'Rainbow', brightness: 255}),
    'select.spider_preset': s('unknown', {friendly_name: 'Spider Lamp Preset', options: ['Blends', 'Sleep']}),
  },
};
const m = buildModel(house);

test('a fan set up twice shows once, as the copy with the most controls, under the room name', () => {
  assert.deepEqual(m.rooms.kai.fans, ['fan.kai_mqtt']);
  assert.equal(m.entities['fan.kai_onoff'], undefined);
  const f = m.entities['fan.kai_mqtt'];
  assert.equal(f.room, 'kai');
  assert.equal(f.name, 'Ceiling Fan');
  assert.deepEqual(f.presets, ['turtle', 'low', 'high']);
  assert.equal(f.speeds, 100);
  assert.equal(fanStatus(f), 'High');
  assert.ok(m.entities['fan.lonely'] && !m.entities['fan.lonely'].room, 'a fan with no namesake stays out of rooms');
});

test('fans know which controls they support', () => {
  const d = m.entities['fan.den_fan'];
  assert.equal(d.speeds, 4);
  assert.equal(d.oscillating, true);
  assert.equal(d.direction, 'reverse');
  assert.equal(fanStatus(d), 'Medium');
  assert.equal(m.entities['fan.kai_mqtt'].oscillating, null, 'no oscillation control unless supported');
  assert.deepEqual(fanPresetCalls(d, 'low')[0], {domain: 'fan', service: 'set_preset_mode', data: {entity_id: 'fan.den_fan', preset_mode: 'low'}});
  assert.deepEqual(fanOscillateCalls(d, false)[0].data, {entity_id: 'fan.den_fan', oscillating: false});
  assert.deepEqual(fanDirectionCalls(d, 'forward')[0].data, {entity_id: 'fan.den_fan', direction: 'forward'});
  assert.deepEqual(fanSpeedCalls(m.entities['fan.kai_mqtt'], 40)[0].data, {entity_id: 'fan.kai_mqtt', percentage: 40}, 'many-step fans set by percent');
});

test('color lights: full color, effects and the device presets', () => {
  const l = m.entities['light.spider'];
  assert.equal(l.hue, true);
  assert.deepEqual(l.effects, ['Solid', 'Rainbow']);
  assert.equal(l.effect, 'Rainbow');
  assert.deepEqual(l.presetSelect, {id: 'select.spider_preset', options: ['Blends', 'Sleep'], current: null});
  assert.equal(m.entities['select.spider_preset'], undefined, 'the preset select is part of the light, not a device of its own');
  assert.deepEqual(colorCalls(l, 370, 120)[0].data, {entity_id: 'light.spider', hs_color: [10, 100]});
  assert.deepEqual(effectCalls(l, 'Solid')[0].data, {entity_id: 'light.spider', effect: 'Solid'});
  assert.deepEqual(presetCalls('select.spider_preset', 'Sleep')[0], {domain: 'select', service: 'select_option', data: {entity_id: 'select.spider_preset', option: 'Sleep'}});
  assert.deepEqual(hsToRgb(0, 100), [255, 0, 0]);
  assert.deepEqual(hsToRgb(120, 0), [255, 255, 255]);
  assert.deepEqual(rgbToHs([0, 0, 255]), [240, 100]);
});
