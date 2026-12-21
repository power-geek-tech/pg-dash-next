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
