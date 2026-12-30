// 3.0 (item 69): a camera popup's own shortcuts, set by an admin for every display (household camShortcuts). Taps keep the
// safety rules: a lock locks, unlocking asks first, and a garage or gate opens its own panel instead of moving.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoHouse} from '../demo/house.js';
import {mockHomeAssistant} from '../demo/mock-ha.js';
import {buildModel} from '../src/core/model.js';
import {loadRegistries} from '../src/core/hass.js';
import {defaultProfile, normalizeProfile, normalizeHousehold, CAM_SC_MAX} from '../src/core/profiles.js';
import {cameraSheet, menuSheet, pickerSheet, pickerList, camScIds} from '../src/ui/sheets.js';
import {isLockedAct} from '../src/core/lock.js';
import {menuAll} from './am-pages.js';

const T0 = new Date(2026, 11, 22, 18, 0), CAM = 'camera.front_porch', SC = ['light.porch_light', 'lock.front_door', 'cover.garage_door'];
async function demo() {
  const ha = mockHomeAssistant(demoHouse(T0), {clock: () => +T0, later: () => {}});
  const reg = await loadRegistries(ha.hass.connection);
  return buildModel({states: ha.hass.states, ...reg});
}
const ctxOf = (m, {admin = true, locked = false, arrange = null, list = SC} = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), locked}), admin, arrange,
  camShortcuts: {[CAM]: list}, hassUrl: u => u, layout: {name: 'wide'}});
const st = {key: 'live', label: 'Live', detail: 'Live'};

test('household camShortcuts are cleaned: cameras only, known kinds, no repeats, at most CAM_SC_MAX', () => {
  const h = normalizeHousehold({camShortcuts: {[CAM]: ['light.a', 'light.a', 'lock.b', 'sensor.x', 7, ...Array.from({length: 12}, (_, i) => `switch.s${i}`)], 'light.nope': ['light.a'], 'camera.empty': []}});
  assert.deepEqual(Object.keys(h.camShortcuts), [CAM]);
  assert.equal(h.camShortcuts[CAM].length, CAM_SC_MAX);
  assert.deepEqual(h.camShortcuts[CAM].slice(0, 2), ['light.a', 'lock.b']);
  assert.deepEqual(normalizeHousehold({}).camShortcuts, {}, 'nothing saved: nothing shown');
});

test('the popup shows the shortcuts beside the video, with states for the lock and garage', async () => {
  const m = await demo(), ids = SC.filter(id => m.entities[id]);
  assert.equal(ids.length, 3, 'demo has the porch light, a lock and a garage');
  const html = cameraSheet(ctxOf(m, {list: ids}), CAM, st);
  assert.match(html, /cv-body[^"]*has-side/);
  assert.match(html, /data-section="camsc:front_porch"/);
  for (const id of ids) assert.match(html, new RegExp(`data-act="cam-sc-run"[^>]*data-id="${id.replace('.', '\\.')}"`));
  assert.match(html, /<small>Locked<\/small>/);
  assert.match(html, /<small>Closed<\/small>/);
  assert.match(html, /data-act="cam-sc-add"/, 'admins can add');
});

test('only admins see Add shortcut, and Move and Remove in the hold menu', async () => {
  const m = await demo(), ids = SC.filter(id => m.entities[id]);
  const user = cameraSheet(ctxOf(m, {admin: false, list: ids}), CAM, st);
  assert.doesNotMatch(user, /cam-sc-add/);
  assert.match(user, /cam-sc-run/, 'but they can use them');
  assert.equal(cameraSheet(ctxOf(m, {admin: false, list: []}), CAM, st).includes('cv-sc'), false, 'no strip at all when empty');
  assert.doesNotMatch(cameraSheet(ctxOf(m, {locked: true, list: ids}), CAM, st), /cam-sc-add/, 'nor with Interface lock on');
  const menu = admin => menuAll(ctxOf(m, {admin, list: ids}), {type: 'item', id: 'lock.front_door', section: 'camsc:front_porch', haName: 'Front Door'});
  assert.match(menu(true), /Remove from this camera/);
  assert.match(menu(true), /data-act="move"/);
  assert.doesNotMatch(menu(false), /Remove from this camera|data-act="move"|data-act="hide-item"/);
  assert.ok(isLockedAct('cam-sc-add'), 'adding is in LOCKED_ACTS');
  assert.ok(!isLockedAct('cam-sc-run'), 'using one is a device control');
});

test('the picker offers locks, garages and gates, scenes and scripts', async () => {
  const m = await demo();
  const html = pickerSheet(m, [], 'Lights', '', {title: 'Camera shortcuts', note: '', source: 'camera'});
  for (const g of ['Lights', 'Locks', 'Garage &amp; gates', 'Scenes', 'Scripts']) assert.match(html, new RegExp(`data-g="${g}"`));
  assert.match(pickerList(m, [], 'Garage & gates', '', false, 'camera'), /cover\.garage_door/);
  assert.doesNotMatch(pickerList(m, [], 'Shades', '', false, 'camera'), /cover\.garage_door/, 'a garage is not a shade');
  assert.match(pickerList(m, [], 'Locks', '', false, 'camera'), /lock\.front_door/);
  assert.deepEqual(camScIds({m, camShortcuts: {[CAM]: ['light.gone', 'lock.front_door']}}, CAM), ['lock.front_door'], 'a device Home Assistant lost is skipped');
});

test('taps go through the safety rules', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), run = src.slice(src.indexOf("case 'cam-sc-run'"), src.indexOf("case 'climate-sc-add'"));
  assert.match(run, /this\._sensitive\(e, 'unlock'\)/, 'unlocking asks first');
  assert.match(run, /e\.access\) \{ this\._openCover\(e\)/, 'a garage or gate opens its panel');
  assert.match(src, /case 'cam-sc-add':[\s\S]{0,120}is_admin/, 'add checks admin');
});
