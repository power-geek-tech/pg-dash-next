import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel, mediaKey} from '../src/core/model.js';
import {displayName, stripArea} from '../src/core/names.js';
import {findIssues} from '../src/core/issues.js';
import {autoLayout, resolveLayout} from '../src/core/layout.js';
import {fromDisplayRegistry} from '../src/core/hass.js';

const m = buildModel(ha);

test('names: device/entity doubling and area prefixes are removed', () => {
  assert.equal(m.entities['light.kitchen_ceiling'].name, 'Ceiling');
  assert.equal(displayName({friendly: 'Den Lamp Switch Den Lamp', area: 'Den'}), 'Lamp');
  assert.equal(stripArea("Sam's Room Lamp", "Sam's Room"), 'Lamp');
  assert.equal(stripArea('Kitchen', 'Kitchen'), 'Kitchen', 'never strips a name to nothing');
  assert.equal(displayName({friendly: 'X', override: 'My alias', area: 'Den'}), 'My alias');
});

test('rooms are grouped by floor in level order; floorless rooms are kept', () => {
  assert.deepEqual(m.floors.map(f => f.id), ['ground', 'up']);
  assert.deepEqual(m.floors[0].rooms, ['kitchen', 'den', 'main_bedroom', 'study']);
  assert.deepEqual(m.unassignedRooms, ['shed']);
});

test('kiosk screens, hidden and diagnostic entities never become devices', () => {
  assert.equal(m.entities['light.hallway_tablet_screen'], undefined);
  assert.equal(m.entities['light.secret'], undefined);
  assert.equal(m.entities['sensor.hallway_tablet_battery'], undefined);
  assert.deepEqual(m.rooms.kitchen.lights, ['light.kitchen_ceiling']);
});

test('lights know if they dim, have color, and are offline', () => {
  const lamp = m.entities['light.sams_lamp'], den = m.entities['light.den_lamp'], k = m.entities['light.kitchen_ceiling'];
  assert.equal(lamp.color, true);
  assert.equal(den.dimmable, false);
  assert.equal(den.available, false);
  assert.equal(k.brightness, 100);
});

test('dual-setpoint thermostats keep both setpoints', () => {
  const c = m.entities['climate.upstairs'];
  assert.deepEqual([c.mode, c.low, c.high, c.target, c.action], ['heat_cool', 67, 70.5, null, 'heating']);
});

test('one media tile per device, preferring the integration with something playing', () => {
  assert.ok(m.players.includes('media_player.den_tv_adb'));
  assert.equal(m.entities['media_player.den_tv'], undefined);
  assert.deepEqual(m.rooms.den.media, ['media_player.den_tv_adb']);
  assert.deepEqual(m.entities['media_player.den_tv_adb'].duplicates.sort(), ['media_player.den_tv', 'media_player.den_tv_2']);
  assert.equal(mediaKey('Game Room Nvidia Sheild'), mediaKey('Game Room Shield'));
  assert.equal(mediaKey('Game Room Shield TV Bridge'), 'game room shield');
  assert.equal(mediaKey('Kai s Room TV (AirPlay)'), mediaKey('Kai s Room TV'));
});

test('room temperature skips unknown readings, fridges and device internals', () => {
  assert.equal(m.rooms.sams_room.temperature, 68.4);
});

test('shortcut candidates come from scripts, scenes, buttons and toggles', () => {
  assert.deepEqual(m.shortcuts, ['input_boolean.guests', 'script.lights_out', 'scene.movie', 'button.doorbell_chime'], 'sorted by name');
  assert.deepEqual(m.deviceButtons, ['button.router_restart'], "a device's own buttons are kept apart");
  assert.equal(m.entities['scene.movie'].group, 'Scenes');
});

test('an offline lock is reported as unconfirmed, never as locked', () => {
  const issues = findIssues(m);
  assert.deepEqual(issues.map(i => i.key), ['offline:lock.back_door', 'unlocked:lock.front_door', 'garage:cover.garage']);
  assert.equal(m.entities['lock.back_door'].locked, null);
});

test('lights left on in common rooms only in the evening', () => {
  assert.equal(findIssues(m, {commonRooms: ['kitchen']}).some(i => i.key === 'common-lights'), false);
  const it = findIssues(m, {commonRooms: ['kitchen'], evening: true}).find(i => i.key === 'common-lights');
  assert.equal(it.title, '1 light on');
});

test('layout follows the shape of the screen', () => {
  assert.equal(autoLayout(1280, 800), 'wide');
  assert.equal(autoLayout(1024, 600), 'compact');
  assert.equal(autoLayout(853, 533), 'mini');
  assert.equal(autoLayout(960, 480), 'mini');
  assert.equal(autoLayout(800, 1280), 'portrait');
  assert.equal(autoLayout(390, 844), 'phone');
  assert.equal(resolveLayout({width: 1280, height: 800, scale: 1.3}).name, 'compact', 'a computer enlarged by its scale gets a denser layout');
  assert.equal(resolveLayout({width: 640, height: 320}).tiny, true);
  assert.equal(resolveLayout({width: 1280, height: 800, layout: 'portrait'}).name, 'portrait');
});

test('entity registry short keys are expanded', () => {
  const out = fromDisplayRegistry({entity_categories: {0: 'config', 1: 'diagnostic'}, entities: [{ei: 'light.a', di: 'd', ai: 'k', en: 'A', hn: true, ec: 1, hb: true}]});
  assert.deepEqual(out[0], {entity_id: 'light.a', device_id: 'd', area_id: 'k', name: 'A', has_entity_name: true, platform: null, entity_category: 'diagnostic', hidden: true, labels: []});
});

test('a light group goes to the room its lamps share, next to the lamps', () => {
  const g = m.entities['light.reading_lamps'];
  assert.equal(g.room, 'main_bedroom');
  assert.deepEqual(g.members, ['light.main_left_lamp', 'light.main_right_lamp']);
  assert.deepEqual(m.rooms.main_bedroom.lights, ['light.main_left_lamp', 'light.main_right_lamp', 'light.reading_lamps']);
  assert.equal(m.entities['light.main_left_lamp'].group, 'light.reading_lamps');
});

test("a renamed room's old name is stripped from device names too", () => {
  assert.equal(m.entities['light.study_ceiling'].name, 'Ceiling Light');
  assert.equal(m.entities['media_player.garage_sony_tv'].name, 'Sony TV', 'repeated words collapse after the room is removed');
});

test('a Music Assistant copy merges with the native player of the same model in the room', () => {
  const sonos = m.entities['media_player.kitchen_player'];
  assert.ok(m.players.includes('media_player.kitchen_player'), 'the native integration is the one shown');
  assert.deepEqual(sonos.duplicates, ['media_player.ma_player']);
  assert.equal(sonos.title, 'A Song', "the playing copy's track is shown");
  assert.ok(m.players.includes('media_player.kitchen_speaker'), 'a different model in the same room stays separate');
});

test('offline players are listed apart, not dropped', () => {
  assert.deepEqual(m.offlinePlayers, ['media_player.den_hub']);
  assert.equal(m.players.includes('media_player.den_hub'), false);
});

test('the household hidden list removes devices everywhere', () => {
  const h = buildModel(ha, {hidden: ['light.study_ceiling', 'media_player.kitchen_speaker']});
  assert.deepEqual(h.rooms.study.lights, []);
  assert.equal(h.players.includes('media_player.kitchen_speaker'), false);
});

test('an abbreviated room name is stripped; shortcuts keep the full name', () => {
  assert.equal(stripArea('Guest Bed Reading Lamp', 'Guest Bedroom'), 'Reading Lamp');
  assert.equal(stripArea('Guestbook Lamp', 'Guest Bedroom'), 'Guestbook Lamp', 'only whole words');
  assert.equal(m.entities['light.sams_lamp'].fullName, "Sam's Room Lamp");
});

test('doors: outside vs inside, appliances left out, names cleaned up', async () => {
  const {openingKind, openingName} = await import('../src/core/model.js');
  assert.equal(openingKind('binary_sensor.patio_door_contact', 'Patio Door Contact', 'door'), 'outside');
  assert.equal(openingKind('binary_sensor.garage_status', 'Garage Door Opener Status', 'garage_door'), 'outside');
  assert.equal(openingKind('binary_sensor.kids_door', "Kid's Room Door", 'door'), 'inside');
  assert.equal(openingKind('binary_sensor.fridge_door', 'Icebox Fridge door', 'door'), null);
  assert.equal(openingKind('binary_sensor.den_window', 'Den Window', 'window'), 'window');
  assert.equal(openingName('Cellar Door Sensor Window/door is open'), 'Cellar Door');
  assert.equal(openingName('Hall Closet Door Contact Door'), 'Hall Closet Door');
});
