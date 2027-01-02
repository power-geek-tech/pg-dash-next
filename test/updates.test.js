// Updating (or going through an older version) never undoes what someone set up on a display.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createProfileStore, defaultProfile, normalizeProfile, mergeProfiles} from '../src/core/profiles.js';

// Every setting, each away from its default. The first test fails when a new one isn't added here.
const FULL = {
  id: 'd1', name: 'Hallway', os: 'android', deviceType: 'tablet', deviceSize: 'small', room: 'den', preset: 'bedroom', rooms: ['den', 'attic'], roomsOff: ['shed'], services: ['rooms', 'media'],
  effects: false,
  pageOrder: ['home', 'media', 'rooms', 'climate', 'weather', 'security', 'calendar', 'tasks', 'alerts', 'vehicles', 'covers', 'sports', 'announce'], shortcuts: ['script.lights_out', 'switch.kettle'], askFirst: ['script.lights_out'], climateShortcuts: ['fan.den', 'cover.den'], lightsIgnored: ['light.porch'], secureIgnored: ['lock.front'], safetyIgnored: ['binary_sensor.pond_level'], allOffKeep: ['switch.garage_freezer'], allOffSkip: ['light.den_lamp'], energy: 'sensor.house_power', roomPlayers: {den: ['media_player.den_tv', 'media_player.den_radio'], '': ['media_player.den_tv']}, mediaAdded: ['media_player.den_radio'],
  placed: {'switch.kettle': 'den'}, roomSensors: {'den|temperature': 'sensor.den_t'}, contactKinds: {'binary_sensor.hatch': 'outside'}, laundryPicks: {dev_wash: {status: 'sensor.wash_mode', time: 'none', kind: 'dryer'}}, aliases: {'light.den': 'Big Light'}, hidden: {'room:den': ['light.spare']}, order: {'room:den': ['light.b', 'light.a']},
  liveCameras: ['camera.yard'], camCols: '3', doorbell: {on: true, id: 'event.front_door', cam: 'camera.yard', secs: 30, buttons: ['lock.front'], custom: 'binary_sensor.side_door', customCam: 'camera.yard'}, roomTileSize: {kitchen: 'compact'}, ptzPresets: {'camera.yard': ['Gate', 'Shed']}, alarm: 'sensor.phone_next_alarm', timer: 'timer.kitchen', timerLast: 'timer.pasta', pageHelper: 'input_select.tablet_page', weather: 'weather.town', inside: 'sensor.den_t', alarmPanel: 'alarm_control_panel.house', protect: {ids: ['lock.front', 'alarm_control_panel.house'], arm: 'armed_home'}, confirmSecurity: false, showIds: false, statusCard: false, statusOpen: false, statusAuto: false, agendaOpen: false, shortcutsOpen: false, houseOpen: false, roomOpen: false, peopleOpen: false, energyOpen: false, shadesOpen: false, mediaOpen: false, mediaByRoom: false, cameraOpen: false, sportsOpen: false, homeCamera: 'camera.yard', sportsOff: ['sensor.herons', 'wrestling_show.wwe_raw'], wrShows: ['wwe_raw'], sportsWhen: 'gameday', sportsLogos: false, sportsTeamTracker: false, sportsWrestling: false, announceMode: 'text', announceLast: {kind: 'set', id: 's1'}, announceVoice: {engine: 'tts.piper', language: 'en-GB', voice: 'alba', name: 'Alba'}, announceClear: 30, announceDefault: 's1', climateOpen: true,
  vehicleKinds: {d4: 'car'}, volumeFrom: {'media_player.den_tv': 'media_player.bar'}, mediaActive: {added: {'media_player.den_tv': 1798000000000}, removed: {'media_player.bar': 'paused||'}}, homeLayout: {}, pageLayouts: {}, person: 'person.robin', calendarsOff: ['calendar.work'], calView: 'week', upNextDate: 'dm', roomsGray: true, roomIcons: 'icons', icons: {'light.den': 'lamp', 'switch.kettle': 'mdi:kettle'}, photoNames: false, roomPopPhoto: false, roomsV: 1, photoLinkV: 1, roomActivity: false, airTips: true, roomCamera: false, annView: 'rooms', findSeen: 1798000000, deviceTiles: 'photo', roomsNoName: ['den'], roomsColor: ['attic'], tilePhotos: {'scene.movie': '/api/image/serve/abc123/512x512'}, calExtras: {todos: true, wx: false}, calPageOff: ['calendar.home'], ticker: {on: true, cals: ['calendar.work']}, feed: {on: false, speed: 'fast', cats: {time: true, weather: true, alerts: true, calendar: true, chores: false, devices: true, sports: true, rss: false}, cals: ['calendar.work'], devices: [{id: 'light.den', when: 'always'}], feeds: ['event.news'], removed: ['ent:lock.front'], battery: 30}, ignored: ['battery|d9'], navV: 6, homeV: 2, layout: 'portrait', dock: 'top', dockWide: 'right', dockPhone: 'left', dockPhoneWide: 'right', navScroll: false, hideSidebar: true, pgButton: {kind: 'page', target: 'climate'}, timersOn: false, defaultPage: 'media', idleHome: 60, popupClose: 120, unitTemp: 'C', timeFormat: '24', timeZone: 'ha', unitMeasure: 'metric', tempStep: 'half',
  locked: true, learned: true, skin: 'starship', themeOpts: {christmas: {lights: 'steady', snow: 'on'}, winter: {snow: 'heavy'}, fall: {leaves: 'many'}, halloween: {bats: 'off'}}, themeSchedule: {on: true, rules: [{skin: 'synthwave', from: {m: 11, nth: 4, wd: 4}, to: {m: 11, nth: 4, wd: 4}}], helper: 'input_select.theme'}, themeHold: {over: 'synthwave'},
  haPages: [{id: 'pnet', name: 'Network', icon: 'bolt'}],
  haCards: [{id: 'c1', name: 'Plants', yaml: 'type: custom:plant-card\nentity: plant.fern'}, {id: 'c2', name: '', yaml: 'type: entities', page: 'pnet'}],
  birthdays: {on: false, list: [{id: 'b1', person: null, name: 'Biscuit', photo: '/api/image/serve/abc123/512x512', m: 2, d: 29, year: 2020, span: 'week'}], calendar: 'calendar.birthdays'}, theme: 'light', accent: 'mint', tint: 'blue', motion: 'off', animations: false, accentSliders: true, clockWeather: true, weatherFx: false, fxV: 1, motionV: 1, flatColor: 'kind', flatPhoto: '/api/image/serve/abc123/original', allSecure: 'row', houseAlerts: 'all', choresList: 'todo.house_jobs', choresMine: false, familyWho: 'ask', sounds: false, ringAnyone: true, coversName: 'drapes', coverSwipe: 'updown', mediaAdd: false, roomTiles: 'photos', homeStyle: 'tiles', tiles: {v: 1, sets: {s: [{id: 's1', name: 'Main', items: [{card: 'clock', size: 'l', keep: true, bg: 'night', digits: 'white'}, {card: 'light.desk', size: 's'}, {card: 'area.den', size: 's', line: 'status'}]}]}, space: 'compact', dim: 'up', fx: 'calm', urgent: false, finished: true, start: 'one', indicator: 'dots', roomPhoto: 'photo', seen: ['clock'], clock: 'numerals', clockSec: true, clockWx: true, roomStatus: true, layouts: 'one'}, watch: ['dev1'], carLow: 20, carHide: ['tires'], carFold: {'sensor.car_vin': 'main'}, secFold: ['doors-in'], carCard: {dev_car: {off: ['odometer'], on: ['binary_sensor.car_trunk']}}, carStart: {dev_car: {min: 15, temp: 70}}, spaces: [{id: 's1', name: 'Garden', items: ['light.porch']}], updateNotice: false, updateLater: '2.15.1', seen: 'Mozilla/#|390x844@3', usedAt: 77, interactedAt: 78, perf: 'low', rest: 30, deviceName: 'Sam’s phone', devices: {'b-tablet1': {at: 90, os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: null, learned: true, effects: true, perf: 'full', rest: 0}, 'b-gone01': {at: 80, gone: true}}, clock: {idle: 5, schedule: true, from: '21:30', to: '06:15', date: false, tapClose: true, photo: '/api/image/serve/abc123/original', photoLook: 'medium', shiftWhat: 'photo', face: 'analog', dial: 'minimal', seconds: true}, saver: {v: 2, kind: 'fruit', rules: [{from: '21:00', to: '07:00', kind: 'clock'}], looks: {fruit: {time: true, face: 'analog', dial: 'numerals', seconds: true, timeSize: 'l', textOpacity: 75, pos: 'c', tone: 'sea'}, broker: {time: false, face: 'big', dial: 'plain', seconds: false, timeSize: 'xl', textOpacity: 100, pos: 'tl', tone: 'grape'}, pixel: {time: true, face: 'analog', dial: 'plain', seconds: false, timeSize: 'm', textOpacity: 50, pos: 'tc'}, custom: {time: true, face: 'digital', dial: 'plain', seconds: false, timeSize: 'xl', textOpacity: 100, pos: 'bl', accent: 'mint', photo: '/api/image/serve/abc123/original', photoLook: 'weak', video: 'media-source://media_source/local/pg-dash-saver-m1x2.mp4', videoSound: true}}, nowPlaying: ['media_player.kitchen_speaker', 'media_player.den_tv']}, updatedAt: 100,
};
const full = normalizeProfile(FULL);
const strip = (p, keys) => Object.fromEntries(Object.entries(p).filter(([k]) => !keys.includes(k)));
const NEW_IN_2123 = ['showIds'], NEW_IN_211 = [...NEW_IN_2123, 'vehicleKinds', 'volumeFrom'], NEW_IN_28 = [...NEW_IN_211, 'placed', 'roomSensors', 'contactKinds', 'unitTemp', 'timeFormat', 'unitMeasure', 'learned'], NEW_IN_27 = ['roomPlayers', 'mediaAdded'];

/** A house: one Home Assistant account, and displays with storage of their own. */
function house() {
  let saved = null;
  const connection = {sendMessagePromise: async m => (m.type === 'frontend/get_user_data' ? {value: structuredClone(saved)} : (saved = structuredClone(m.value), null))};
  const disk = () => { const m = new Map(); return {m, getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k)}; };
  return {connection, disk, remote: () => saved, setRemote: v => { saved = structuredClone(v); },
    /** What an older PG Dash did on loading: every profile written back, here and in Home Assistant, without the fields it didn't know. */
    oldVersion(local, gone, edit = null) {
      const read = JSON.parse(local.getItem('pg-dash:displays')), out = Object.fromEntries(Object.entries(read).map(([id, p]) => [id, {...strip(p, gone), ...(edit && id === 'd1' ? edit : {})}]));
      local.setItem('pg-dash:displays', JSON.stringify(out));
      saved = {v: 1, displays: structuredClone(out), household: saved?.household || null};
    }};
}
const start = async (h, local, now = () => 200) => { const store = createProfileStore({connection: h.connection, local, now}); await store.load(); return store; };
const setUp = async (h, patch = FULL) => { const local = h.disk(); local.setItem('pg-dash:display-id', patch.id); const s = await start(h, local); await s.save({...s.current(), ...patch}); return local; };
const same = (a, b) => assert.deepEqual({...a, updatedAt: 0}, {...b, updatedAt: 0});

test('every setting is covered here, and comes back from storage as it was saved', () => {
  const d = defaultProfile('x'), plain = ['navV', 'homeV', 'fxV', 'motionV', 'roomsV', 'photoLinkV', 'homeLayout', 'pageLayouts'];   // the two layouts have tests of their own
  for (const k of Object.keys(d)) { assert.ok(k in FULL, `${k} is missing from this test`); if (!plain.includes(k)) assert.notDeepEqual(full[k], d[k], `${k} should differ from its default here`); }
  for (const k of Object.keys(FULL)) if (!['clock', ...plain].includes(k)) assert.deepEqual(full[k], FULL[k], k);
  assert.deepEqual(normalizeProfile(structuredClone(full)), full);
});

test('updating from 2.7.0 and 2.4.2 keeps every setting they had', async () => {
  for (const gone of [NEW_IN_28, [...NEW_IN_28, ...NEW_IN_27]]) {
    const h = house(), local = h.disk(), old = {...strip(full, gone), pin: ''};
    local.setItem('pg-dash:display-id', 'd1'); local.setItem('pg-dash:displays', JSON.stringify({d1: old})); h.setRemote({v: 1, displays: {d1: old}});
    const p = (await start(h, local)).current();
    for (const k of Object.keys(strip(old, ['pin']))) assert.deepEqual(p[k], full[k], k);
    assert.equal(p.learned, true, 'and no first-time lesson');
  }
});

test('a page that loads an older version once, on this display, undoes nothing', async () => {
  for (const gone of [NEW_IN_28, [...NEW_IN_28, ...NEW_IN_27]]) {
    const h = house(), local = await setUp(h);
    h.oldVersion(local, gone);
    const s = await start(h, local);
    same(s.current(), full);
    same(h.remote().displays.d1, full);
  }
});
test('a change made in the older version stands, and the newer settings come back beside it', async () => {
  const h = house(), local = await setUp(h);
  h.oldVersion(local, [...NEW_IN_28, ...NEW_IN_27], {name: 'Landing', shortcuts: [], updatedAt: 300});
  same((await start(h, local)).current(), {...full, name: 'Landing', shortcuts: []});
});
test('a factory reset isn’t undone, here or in an older version', async () => {
  const h = house(), local = await setUp(h), s = await start(h, local, () => 400);
  await s.replace(defaultProfile('d1'));
  const p = (await start(h, local)).current(); assert.deepEqual([p.name, p.placed, p.learned, p.shortcuts], ['New display', {}, false, []]);
  const h2 = house(), l2 = await setUp(h2);
  h2.oldVersion(l2, NEW_IN_28, {...strip(defaultProfile('d1'), NEW_IN_28), updatedAt: 300});
  assert.deepEqual((await start(h2, l2)).current().placed, {});
});
test('another display still on an older version doesn’t undo this one’s settings', async () => {
  const h = house(), a = await setUp(h), b = await setUp(h, {...FULL, id: 'd2', name: 'Porch'});
  await start(h, b);
  h.oldVersion(b, [...NEW_IN_28, ...NEW_IN_27]);
  same((await start(h, a)).current(), full); same(h.remote().displays.d1, full);
  same((await start(h, b)).current(), {...full, id: 'd2', name: 'Porch'});
});

test('settings from a newer version pass through this one untouched, even when something is changed here', async () => {
  const h = house(), future = {...full, nightlight: {on: true, rooms: ['den']}, greeting: 'Ahoy', pin: '1234'}, local = h.disk();
  local.setItem('pg-dash:display-id', 'd1'); h.setRemote({v: 1, displays: {d1: future}});
  const s = await start(h, local);
  await s.save({...s.current(), name: 'Attic'});
  const p = h.remote().displays.d1;
  assert.deepEqual([p.name, p.nightlight, p.greeting, 'pin' in p], ['Attic', {on: true, rooms: ['den']}, 'Ahoy', false]);
});
test('of two copies of the same edit, the complete one is used', () => {
  same(mergeProfiles({d1: strip(full, NEW_IN_28)}, {d1: full}).d1, full); same(mergeProfiles({d1: full}, {d1: strip(full, NEW_IN_28)}).d1, full);
});
test('damaged or blocked storage doesn’t stop a display', async () => {
  const h = house(), local = await setUp(h);
  local.setItem('pg-dash:own', '{broken'); same((await start(h, local)).current(), full);
  local.setItem('pg-dash:displays', '{broken'); same((await start(h, local)).current(), full);
  const blocked = {getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); }};
  await assert.doesNotReject(start(h, {getItem: () => null, setItem: blocked.setItem}));
});
