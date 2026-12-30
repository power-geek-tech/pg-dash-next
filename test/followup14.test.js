// Follow-up 14: Settings is an overview with a page per section. Every setting still has a home, and Back goes section → overview → Default Page.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha as house} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {resolveLayout} from '../src/core/layout.js';
import {backDepth, backStep} from '../src/core/phone.js';
import {renderSettings, settingsSplit, settingsRoom, SETTINGS_PAGES} from '../src/ui/settings.js';

const states = {...house.states, 'sensor.meter_power': {state: '900', attributes: {friendly_name: 'Meter', device_class: 'power', unit_of_measurement: 'W'}}, 'calendar.family': {state: 'off', attributes: {friendly_name: 'Family'}}, 'todo.chores': {state: '1', attributes: {friendly_name: 'Chores'}}, 'todo.groceries': {state: '2', attributes: {friendly_name: 'Groceries'}},
  'person.sam': {state: 'home', attributes: {friendly_name: 'Sam'}}, 'sensor.den_next_alarm': {state: 'unavailable', attributes: {device_class: 'timestamp'}}, 'timer.egg': {state: 'idle', attributes: {friendly_name: 'Egg'}}, 'input_text.tablet_page': {state: '', attributes: {friendly_name: 'Tablet page'}},
  'binary_sensor.kitchen_back_door': {state: 'off', attributes: {friendly_name: 'Back Door', device_class: 'door'}},
  'alarm_control_panel.home': {state: 'disarmed', attributes: {friendly_name: 'Alarm', supported_features: 3}}};
const m = buildModel({...house, states});
const phone = {width: 412, height: 915}, tablet = {width: 1280, height: 800}, portrait = {width: 600, height: 1024}, echo = {width: 788, height: 394};
const page = (section, size = phone, patch = {}, ctx = {}) => renderDeep({m, p: normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', ...patch}), section,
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
  // 4.1.0, as the approved settings shell: portrait displays 611 px and wider keep the list beside the open section too
  for (const size of [{width: 640, height: 1024}, {width: 768, height: 1024}, {width: 800, height: 1280}]) assert.equal(settingsSplit(resolveLayout(size)), true);
  // the width Settings has, not the screen's: a column of navigation beside it takes its share (a bar at the top or bottom takes none)
  for (const dock of ['bottom', 'top']) assert.equal(settingsSplit({...resolveLayout({width: 640, height: 1024}), dock}), true);
  for (const dock of ['left', 'right']) assert.equal(settingsSplit({...resolveLayout({width: 640, height: 1024}), dock}), false);
  assert.equal(settingsSplit({...resolveLayout({width: 768, height: 1024}), dock: 'left'}), true);
  assert.equal(settingsRoom({...resolveLayout({width: 1024, height: 768}), dock: 'left'}), 1024 - 76 - 14);
  assert.match(wide, /data-v="device" data-key="sl-device" aria-current="page"/);
  assert.match(wide, /data-key="sp-device"/);
  assert.match(page('media', tablet), /data-key="sp-media"/);
  assert.doesNotMatch(page('media', tablet), /Back to Settings/);
  assert.match(page('gone', phone), /set-link/, 'an unknown section is the overview');
});

test('every setting has its place', () => {
  const HOMES = {
    device: ['data-set="name"', 'data-set="room"', 'data-set="person"', 'data-k="deviceSize"', 'data-act="device-edit"', 'data-k="unitTemp"', 'data-k="timeFormat"', 'data-k="timeZone"', 'data-k="unitMeasure"', 'data-k="locked"', 'data-k="showIds"'],
    navigation: ['data-k="hideSidebar"', 'data-k="layout"', 'data-k="navScroll"', 'data-act="toggle-page" data-v="rooms"', 'data-act="toggle-page" data-v="alerts"', 'data-k="dock"', 'data-k="dockWide"', 'data-set="defaultPage"', 'data-k="idleHome"', 'data-set="pageHelper"', 'data-act="pg-change"'],
    look: ['data-k="skin"', 'data-k="animations"', 'data-k="theme"', 'data-k="accent"', 'data-k="tint"', 'data-k="accentSliders"', 'data-act="th-preview"', 'data-act="th-group"', 'data-act="sched-on"', 'data-act="sched-add"', 'data-act="bday-add"', 'data-act="bday-preview"', 'data-act="bday-set"'],
    clock: ['data-act="saver" data-op="kind"', ...['idle', 'date', 'weather', 'events', 'tapClose', 'dim', 'shift', 'face'].map(k => `data-act="clock-set" data-k="${k}"`), 'clock-actions', 'data-saver-rule="0:from"', 'data-saver-rule="0:to"', 'data-saver-rule="0:kind"', 'data-op="add"'],
    hidden: ['data-act="unhide-item"', 'data-act="unhide"'],
    home: ['data-key="home-style"', 'data-k="statusCard"', 'data-k="allSecure"', 'data-k="timersOn"', 'add-sc', 'home-add', 'data-set="alarm"', 'data-set="timer"', 'data-k="energy"', 'data-set="energy"'],
    rooms: ['data-act="toggle-page" data-v="rooms"', 'data-k="roomTiles"', 'data-k="deviceTiles"', 'data-key="layout-rooms"', 'quick-adjust', 'quick-preset', 'data-k="room"', 'data-k="rooms"'],
    climate: ['data-v="climate"', 'climate-sc-add', 'data-sec="thermostats"', 'data-act="reading-open"', 'data-act="clock-set" data-k="weather"', 'data-k="tempStep"'],
    covers: ['data-v="covers"', 'data-k="coversName"', 'data-k="coverSwipe"'],
    media: ['data-v="media"', 'data-k="mediaByRoom"', 'player-add-open', 'data-sec="players"', 'data-hold="player.media_player.'],
    security: ['data-v="security"', 'data-k="confirmSecurity"', 'data-set="alarmPanel"', 'data-act="contact-open"', 'data-act="protect-pick"'],
    calendar: ['data-v="calendar"', 'data-act="toggle-cal"', 'data-act="clock-set" data-k="events"', 'data-act="ticker-on"', 'data-act="cal-extra" data-k="todos"', 'data-act="cal-extra" data-k="wx"', 'data-act="cal-person"', 'data-k="upNextDate"'],
    tasks: ['data-v="tasks"', 'data-sec="todos"', 'data-set="choresList"', 'data-k="familyWho"', 'data-k="sounds"'],
    vehicles: ['data-v="vehicles"'],
    sports: ['TeamTracker'],
    announce: ['HA-nnounce'],
    alerts: ['data-v="alerts"', 'show-ignored'],
    find: ['data-find-search', 'data-find-list'],
    backup: ['refresh-page', 'export-open', 'import-open', 'reset-ask'],
    about: ['9.9.9', 'lesson-open-again', 'Selected in setup', 'Display ID', 'data-k="updateNotice"'],
  };
  assert.deepEqual(Object.keys(HOMES), Object.keys(SETTINGS_PAGES));
  // Studio is the theme with every Appearance setting (Flat has no background, so no tint or background motion).
  const patch = {skin: 'studio', hidden: {cameras: ['camera.x']}, ignored: ['offline|d1'], clock: {schedule: true, from: '22:00', to: '06:00'}, saver: {kind: 'clock', rules: [{from: '22:00', to: '06:00', kind: 'clock'}]}, themeSchedule: {on: true, rules: [], helper: null}};
  for (const [id, wants] of Object.entries(HOMES)) for (const w of wants) assert.ok(page(id, portrait, patch, {household: {hidden: ['light.secret']}}).includes(w), `${id}: ${w}`);
  // Custom (no single room): its name and Add devices sit under the Home room choice (2.15.0, item 5).
  for (const w of ['data-set="spaceName"', 'data-act="space-add"']) assert.ok(page('device', portrait, {room: null}).includes(w), `device: ${w}`);
  // A display set to a person: Everyone's chores on Home (item 146).
  assert.ok(page('tasks', portrait, {person: 'person.sam'}).includes('data-k="choresMine"'), 'tasks: choresMine');
});

test('what is hidden shows with its feature, and all of it under Hidden Items', () => {
  // Each page's section has one row, Hidden on this page, whose Show opens the Hidden list for its sections (punch list 60).
  const hidden = {cameras: ['camera.x'], 'room:kitchen': ['light.kitchen_ceiling'], 'room:den': ['light.den_lamp']}, ids = html => [...html.matchAll(/unhide-item" data-sec="([^"]+)"/g)].map(x => x[1]);
  const shows = html => [...html.matchAll(/show-hidden" data-sec="([^"]+)"/g)].map(x => x[1]);
  assert.deepEqual(shows(page('security', phone, {hidden})), ['cameras']);
  assert.deepEqual(shows(page('home', phone, {hidden})), ['room:kitchen'], 'only the Home room’s');
  assert.deepEqual(ids(page('security', phone, {hidden})), [], 'the items themselves are listed in Hidden Items');
  assert.equal(ids(page('hidden', phone, {hidden})).length, 3);
  assert.match(page(null, phone, {hidden}), /Hidden Items<\/b><small>3 items/);
});

test('a page that is off says so and keeps its settings in reach', () => {
  const off = {services: ['rooms']};
  assert.match(page(null, phone, off), /Media<\/b><small>Page off/);
  assert.match(page('tasks', phone, off), /aria-checked="false" aria-label="Family page"[\s\S]*Off on this display[\s\S]*data-sec="todos"/);
});

test('Settings → Family has Ring device, its admin switch only for admins (3.1.0 item 84)', () => {
  const ringFor = () => ({can: true, ready: true, list: [], pick: null});
  assert.match(page('tasks', tablet, {}, {ringFor, user: {is_admin: true}}), /data-key="fam-ring"[\s\S]*data-act="ring-anyone"/);
  assert.doesNotMatch(page('tasks', tablet, {}, {ringFor, user: {is_admin: false}}), /ring-anyone/);
});

test('Back leaves a panel, then the section, then Settings', () => {
  const at = {view: 'settings', section: 'backup', sheet: {type: 'reset'}};
  assert.equal(backDepth(at), 3); assert.equal(backStep(at), 'close-sheet');
  assert.equal(backDepth({...at, sheet: null}), 2); assert.equal(backStep({...at, sheet: null}), 'settings');
  assert.equal(backDepth({view: 'settings'}), 1); assert.equal(backStep({view: 'settings'}), 'base');
  assert.equal(backDepth({view: 'home', section: 'backup'}), 0, 'a section only counts while Settings is open');
});
