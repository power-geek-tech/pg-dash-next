// 3.1.0, punch list 87: an alarm says the time, a typed message, or a recording kept in Home Assistant's media folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanAlarm, alarmAutomation, alarmMessage, alarmSays, alarmSoundName, alarmSoundId, mediaDir} from '../src/core/alarms.js';
import {alarmsSheet} from '../src/ui/alarms.js';

const base = {id: 'a1', time: '07:00', name: 'Wake up', days: [1], speakers: ['media_player.kitchen'], sats: ['assist_satellite.hall'], phones: ['mobile_app_pixel']};
const ring = a => alarmAutomation(cleanAlarm(a)).actions;

test('the time, as before, unless it says something else', () => {
  const a = cleanAlarm(base);
  assert.deepEqual([a.say, a.message, a.sound], ['time', '', null], 'an alarm saved before 3.1.0 says the time');
  assert.equal(alarmMessage(a), 'Wake up. It’s 7:00 AM.');
  const [sp, sat, ph] = ring(base);
  assert.equal(sp.data.message, 'Wake up. It’s 7:00 AM.');
  assert.equal(sat.data.message, 'Wake up. It’s 7:00 AM.');
  assert.equal(ph.data.message, 'Wake up. It’s 7:00 AM.');
});

test('a typed message is read out and sent to phones', () => {
  const [sp, sat, ph] = ring({...base, say: 'text', message: '  Good   morning! School day. '});
  assert.equal(sp.data.message, 'Good morning! School day.');
  assert.equal(sat.data.message, 'Good morning! School day.');
  assert.equal(ph.data.message, 'Good morning! School day.');
  assert.equal(cleanAlarm({...base, say: 'text', message: 'x'.repeat(400)}).message.length, 300);
  assert.equal(alarmSays(cleanAlarm({...base, say: 'text'})), false, 'no text, nothing to save');
});

test('a recording plays on speakers by its file and on tablets by its media address; phones get the time', () => {
  const name = alarmSoundName('a1', 'webm', 36 ** 3);
  assert.equal(name, 'pg-dash-alarm-a1-1000.webm');
  const [sp, sat, ph] = ring({...base, say: 'rec', sound: {name, dir: '/media'}, chime: 'soft', voice: {engine: 'tts.x', language: 'en', voice: 'v', name: 'V'}});
  assert.deepEqual(sp.data, {file: '/media/pg-dash-alarm-a1-1000.webm', chime: 'soft'}, 'HA-nnounce takes a file or a message, not both, and no voice');
  assert.deepEqual(sat.data, {media_id: 'media-source://media_source/local/pg-dash-alarm-a1-1000.webm'});
  assert.equal(ph.data.message, 'Wake up. It’s 7:00 AM.');
  assert.equal(alarmSoundId({name}), 'media-source://media_source/local/pg-dash-alarm-a1-1000.webm');
  assert.equal(alarmSays(cleanAlarm({...base, say: 'rec'})), false);
  assert.equal(alarmSays(cleanAlarm({...base, say: 'rec'}), true), true, 'a new one, not saved yet');
});

test('only PG Dash’s own file names and plain folders are kept', () => {
  assert.equal(cleanAlarm({...base, sound: {name: '../secrets.yaml', dir: '/media'}}).sound, null);
  assert.equal(cleanAlarm({...base, sound: {name: 'pg-dash-alarm-a1-1.webm', dir: '/media/../config'}}).sound, null);
  assert.equal(cleanAlarm({...base, sound: {name: 'pg-dash-alarm-a1-1.exe', dir: '/media'}}).sound, null);
  assert.deepEqual(cleanAlarm({...base, sound: {name: 'pg-dash-alarm-a1-1.m4a', dir: '/config/media'}}).sound, {name: 'pg-dash-alarm-a1-1.m4a', dir: '/config/media'});
});

test('the media folder is the one Home Assistant allows for files', () => {
  assert.equal(mediaDir({allowlist_external_dirs: ['/config/www', '/media']}), '/media');
  assert.equal(mediaDir({allowlist_external_dirs: ['/config/www', '/config/media/']}), '/config/media');
  assert.equal(mediaDir({allowlist_external_dirs: ['/config/www']}), null);
  assert.equal(mediaDir(null), null);
});

test('the form: three choices; recording needs the microphone and the media folder', () => {
  const ctx = {user: {is_admin: true}, states: {}, alarmPlaces: {sats: [], phones: []}, annCan: 'voice', mediaDir: '/media', use24: false};
  const draft = {...cleanAlarm(base), say: 'rec'}, form = x => alarmsSheet({...ctx, ...x}, {type: 'alarms', draft: {...draft, ...x.draft}, rec: x.rec});
  assert.match(form({}), /data-act="alarm-say" data-v="time"[\s\S]*data-v="text"[\s\S]*data-v="rec" aria-pressed="true"/);
  assert.match(form({}), /data-act="alarm-rec"/);
  assert.match(form({}), /data-act="alarm-save" disabled/, 'nothing recorded yet');
  assert.match(form({rec: {blob: {}, url: 'blob:x'}}), /data-act="alarm-rec-play"[\s\S]*Record again/);
  assert.doesNotMatch(form({rec: {blob: {}, url: 'blob:x'}}), /data-act="alarm-save" disabled/);
  assert.match(form({rec: {on: true, left: 42}}), /Stop[\s\S]*42 s left/);
  assert.match(form({annCan: 'insecure'}), /Voice needs Home Assistant over HTTPS/);
  assert.match(form({mediaDir: null}), /no media folder/);
  assert.match(form({draft: {say: 'text', message: ''}}), /data-alarm-message/);
});
