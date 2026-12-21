import test from 'node:test';
import assert from 'node:assert/strict';
import {camStatus, CAM_STALL_MS, CAM_START_MS} from '../src/core/camstatus.js';

const cam = {available: true}, now = 100000;
test('camera popup status comes from real state', () => {
  assert.equal(camStatus({available: false}, true, {start: 0}, now).key, 'offline');
  assert.equal(camStatus(cam, false, {start: 0, frame: now}, now).key, 'nolink');
  assert.equal(camStatus(cam, true, {start: now - 1000}, now).key, 'connecting');
  assert.equal(camStatus(cam, true, {start: now - 5000, frame: now - 500}, now).key, 'live');
  assert.equal(camStatus(cam, true, {start: 0, frame: now - CAM_STALL_MS - 1}, now).key, 'stalled');
  assert.equal(camStatus(cam, true, {start: now - CAM_START_MS - 1}, now).key, 'nostream');
  assert.equal(camStatus(cam, true, {start: now, failed: true}, now).key, 'nostream');
});

test('the camera popup: its name, a colored badge, the stream only while the camera is there', async () => {
  const {buildModel} = await import('../src/core/model.js');
  const {defaultProfile} = await import('../src/core/profiles.js');
  const {cameraSheet} = await import('../src/ui/sheets.js');
  const states = {'camera.porch': {state: 'idle', attributes: {friendly_name: 'Porch', entity_picture: '/api/camera_proxy/camera.porch?token=a'}}};
  const m = buildModel({states, areas: [], devices: [], entities: [], floors: []});
  const c = {m, p: defaultProfile(), hassUrl: u => u, camTick: 1};
  const live = cameraSheet(c, 'camera.porch', camStatus(m.entities['camera.porch'], true, {start: now, frame: now}, now));
  assert.match(live, /<h2>Porch<\/h2>[\s\S]*class="cv" data-st="live"[\s\S]*data-camera-stream="camera.porch"[\s\S]*<i><\/i>Live</);
  m.entities['camera.porch'] = {...m.entities['camera.porch'], available: false};
  const off = cameraSheet(c, 'camera.porch', camStatus(m.entities['camera.porch'], true, {start: now}, now));
  assert.match(off, /data-st="offline"[\s\S]*Offline/);
  assert.doesNotMatch(off, /data-camera-stream/);
});

test('PTZ: Protect cameras with a patrol select get positions (Home first) and patrols; calls go to the right places', async () => {
  const {attachPtz, ptzKey, presetId, cleanPresets, presetProblem, ptzPresetCalls, ptzPatrolCalls} = await import('../src/core/ptz.js');
  const reg = new Map([['camera.yard', {device_id: 'd1', platform: 'unifiprotect'}], ['select.yard_ptz_patrol', {device_id: 'd1', platform: 'unifiprotect'}], ['switch.yard_tracking_person', {device_id: 'd1', platform: 'unifiprotect'}]]);
  const states = {'select.yard_ptz_patrol': {state: 'Sweep', attributes: {options: ['stop', 'Sweep']}}, 'switch.yard_tracking_person': {state: 'on', attributes: {}}};
  const ents = {'camera.yard': {id: 'camera.yard', kind: 'camera', platform: 'unifiprotect', device: 'd1'}, 'camera.door': {id: 'camera.door', kind: 'camera', platform: 'unifiprotect', device: 'd2'}};
  const items = attachPtz(ents, states, reg, {'camera.yard': ['Gate']}, {[presetId('camera.yard', 'Gate')]: 'Front gate'});
  const z = ents['camera.yard'].ptz;
  assert.deepEqual(z.presets.map(x => x.name), ['Home', 'Front gate']);
  assert.equal(z.patrol.active, 'Sweep');
  assert.equal(z.tracking.on, true);
  assert.equal(ents['camera.door'].ptz, undefined, 'no patrol select: not a PTZ camera');
  assert.equal(items['ptz.yard__gate'].value, 'Gate');
  assert.deepEqual(ptzPresetCalls(ents['camera.yard'], z.presets[1]), [{domain: 'unifiprotect', service: 'ptz_goto_preset', data: {device_id: 'd1', preset: 'Gate'}}]);
  assert.deepEqual(ptzPatrolCalls(ents['camera.yard'], z.patrol.stop)[0].data, {entity_id: 'select.yard_ptz_patrol', option: 'stop'});
  assert.match(ptzKey('★★'), /^n\w+$/);
  assert.deepEqual(cleanPresets({'camera.yard': [' Gate ', 'gate', 'Home', ''], bad: ['x']}), {'camera.yard': ['Gate']});
  assert.ok(presetProblem(['Gate'], 'GATE'));
  assert.equal(presetProblem(['Gate'], 'Shed'), null);
});
