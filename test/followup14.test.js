// Follow-up 14: Settings is an overview with a page per section. Every setting still has a home, and Back goes section → overview → Default Page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {backDepth, backStep} from '../src/core/phone.js';
import {renderSettings, settingsSplit, SETTINGS_PAGES} from '../src/ui/settings.js';

const states = {...house.states, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}, 'todo.chores': {state: '1', attributes: {friendly_name: 'Chores'}},
  'person.sam': {state: 'home', attributes: {friendly_name: 'Sam'}}, 'sensor.den_next_alarm': {state: 'unavailable', attributes: {device_class: 'timestamp'}}, 'timer.egg': {state: 'idle', attributes: {friendly_name: 'Egg'}},
  'binary_sensor.kitchen_back_door': {state: 'off', attributes: {friendly_name: 'Back Door', device_class: 'door'}},
  'alarm_control_panel.home': {state: 'disarmed', attributes: {friendly_name: 'Alarm', supported_features: 3}}};
const m = buildModel({...house, states});
const phone = {width: 412, height: 915}, tablet = {width: 1280, height: 800}, portrait = {width: 640, height: 1024}, echo = {width: 788, height: 394};
const page = (section, size = phone, patch = {}, ctx = {}) => renderSettings({m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...patch}), section,
  layout: resolveLayout(size), household: {hidden: []}, states, synced: true, version: '9.9.9', browser: null, kiosk: true, find: {m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), ...patch}), states, registry: new Map(house.entities.map(e => [e.entity_id, e])), devices: house.devices, areas: house.areas}, ...ctx});

test('the overview opens every section; on a wide screen the list stays beside the open one', () => {
  for (const size of [phone, portrait, echo]) {
    assert.equal(settingsSplit(resolveLayout(size)), false);
    const html = page(null, size);
    assert.deepEqual([...html.matchAll(/data-act="set-open" data-v="(\w+)"/g)].map(x => x[1]), Object.keys(SETTINGS_PAGES));
    assert.doesNotMatch(html, /set-row/, 'no controls on the overview');
    assert.match(page('media', size), /aria-label="Back to Settings"/);
    assert.doesNotMatch(page('media', size), /set-link/);
  }
  const wide = page(null, tablet);
  assert.equal(settingsSplit(resolveLayout(tablet)), true);
  assert.match(wide, /data-v="device" data-key="sl-device" aria-current="page"/);
  assert.match(wide, /data-key="sp-device"/);
  assert.match(page('media', tablet), /data-key="sp-media"/);
  assert.doesNotMatch(page('media', tablet), /Back to Settings/);
  assert.match(page('gone', phone), /set-link/, 'an unknown section is the overview');
});

test('every setting has its place', () => {
  const HOMES = {
    device: ['data-set="name"', 'data-set="room"', 'data-set="person"', 'data-set="deviceSize"', 'data-act="device-edit"', 'data-k="unitTemp"', 'data-k="timeFormat"', 'data-k="unitMeasure"', 'data-k="locked"', 'data-k="showIds"', 'data-k="navScroll"', 'lesson-open-again'],
    find: ['data-find-search', 'data-find-list'],
    show: ['quick-adjust', 'quick-preset', 'data-act="toggle-page" data-v="rooms"', 'data-act="toggle-page" data-v="alerts"', 'data-k="room"', 'data-k="rooms"'],
    navigation: ['data-k="layout"', 'data-k="dock"', 'data-k="dockWide"', 'data-set="defaultPage"', 'data-k="idleHome"'],
    look: ['data-k="skin"', 'data-k="theme"', 'data-k="accent"', 'data-k="tint"', 'data-k="animations"', 'data-k="accentSliders"', 'data-k="motion"', 'data-act="sched-on"', 'data-act="sched-add"', 'data-act="bday-add"', 'data-act="bday-preview"', 'data-act="bday-set"'],
    clock: ['data-act="clock"', ...['idle', 'schedule', 'date', 'weather', 'events', 'tapClose', 'dim', 'shift'].map(k => `data-act="clock-set" data-k="${k}"`), 'clock-actions', 'data-clock="from"', 'data-clock="to"'],
    hidden: ['data-act="unhide-item"', 'data-act="unhide"'],
    backup: ['refresh-page', 'export-open', 'import-open', 'reset-ask'],
    home: ['data-k="statusCard"', 'data-k="allSecure"', 'data-k="timersOn"', 'add-sc', 'home-add', 'data-set="alarm"', 'data-set="timer"'],
    rooms: ['data-act="toggle-page" data-v="rooms"', 'data-k="roomTiles"', 'data-key="layout-rooms"', 'data-act="set-open" data-v="show"'],
    climate: ['data-v="climate"', 'data-sec="thermostats"', 'data-act="reading-open"', 'data-act="clock-set" data-k="weather"', 'data-k="weatherFx"', 'data-k="tempStep"'],
    media: ['data-v="media"', 'player-add-open', 'data-sec="players"', 'data-hold="player.media_player.'],
    security: ['data-v="security"', 'data-k="confirmSecurity"', 'data-set="alarmPanel"', 'data-act="contact-open"'],
    calendar: ['data-v="calendar"', 'data-act="toggle-cal"', 'data-act="clock-set" data-k="events"'],
    tasks: ['data-v="tasks"', 'data-sec="todos"'],
    alerts: ['data-v="alerts"', 'show-ignored'],
    about: ['9.9.9', 'Selected in setup', 'Display ID', 'data-k="updateNotice"'],
  };
  assert.deepEqual(Object.keys(HOMES), Object.keys(SETTINGS_PAGES));
  // Studio is the theme with every Appearance setting (Flat has no background, so no tint or background motion).
  const patch = {skin: 'studio', hidden: {cameras: ['camera.x']}, ignored: ['offline|d1'], clock: {schedule: true, from: '22:00', to: '06:00'}, themeSchedule: {on: true, rules: [], helper: null}};
  for (const [id, wants] of Object.entries(HOMES)) for (const w of wants) assert.ok(page(id, portrait, patch, {household: {hidden: ['light.secret']}}).includes(w), `${id}: ${w}`);
  // Custom (no single room): its name and Add devices sit under the Home room choice (2.15.0, item 5).
  for (const w of ['data-set="spaceName"', 'data-act="space-add"']) assert.ok(page('device', portrait, {room: null}).includes(w), `device: ${w}`);
  // A theme's own settings show while it's chosen (2.18.0: Christmas's lights and snow).
  for (const w of ['data-act="topt" data-k="christmas.lights"', 'data-act="topt" data-k="christmas.snow"']) assert.ok(page('look', portrait, {skin: 'christmas'}).includes(w), `look: ${w}`);
  assert.ok(page('look', portrait, {skin: 'winter'}).includes('data-act="topt" data-k="winter.snow"'), 'look: winter.snow');
  for (const k of ['spring.petals', 'summer.shimmer', 'summer.fireflies', 'fall.leaves', 'halloween.fog', 'halloween.bats']) assert.ok(page('look', portrait, {skin: k.split('.')[0]}).includes(`data-act="topt" data-k="${k}"`), `look: ${k}`);
});

test('what is hidden shows with its feature, and all of it under Hidden Items', () => {
  const hidden = {cameras: ['camera.x'], 'room:kitchen': ['light.kitchen_ceiling'], 'room:den': ['light.den_lamp']}, ids = html => [...html.matchAll(/unhide-item" data-sec="([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual(ids(page('security', phone, {hidden})), ['cameras']);
  assert.deepEqual(ids(page('home', phone, {hidden})), ['room:kitchen'], 'only the Home room’s');
  assert.equal(ids(page('hidden', phone, {hidden})).length, 3);
  assert.match(page(null, phone, {hidden}), /Hidden Items<\/b><small>3 items/);
});

test('a page that is off says so and keeps its settings in reach', () => {
  const off = {services: ['rooms']};
  assert.match(page(null, phone, off), /Media<\/b><small>Page off/);
  assert.match(page('tasks', phone, off), /aria-checked="false" aria-label="Tasks page"[\s\S]*Off on this display[\s\S]*data-sec="todos"/);
});

test('Back leaves a panel, then the section, then Settings', () => {
  const at = {view: 'settings', section: 'backup', sheet: {type: 'reset'}};
  assert.equal(backDepth(at), 3); assert.equal(backStep(at), 'close-sheet');
  assert.equal(backDepth({...at, sheet: null}), 2); assert.equal(backStep({...at, sheet: null}), 'settings');
  assert.equal(backDepth({view: 'settings'}), 1); assert.equal(backStep({view: 'settings'}), 'base');
  assert.equal(backDepth({view: 'home', section: 'backup'}), 0, 'a section only counts while Settings is open');
});
