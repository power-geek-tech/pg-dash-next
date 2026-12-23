// 3.1.0, GitHub #2: a looping video behind the Custom screen saver, from Home Assistant's media folder.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanSaver, saverPatch, isSaverVideo, saverVideoName, SAVER_VIDEO_MAX} from '../src/core/saver.js';
import {customBg} from '../src/ui/savers.js';
import {isLockedAct} from '../src/core/lock.js';

test('only a video PG Dash put in the media folder is kept; none for a display that never chose one', () => {
  assert.equal(cleanSaver({v: 2, kind: 'custom', rules: [], looks: {}}).looks.custom.video, null);
  const id = 'media-source://media_source/local/pg-dash-saver-m1x2.mp4';
  assert.equal(saverPatch(cleanSaver(null), 'look', {saver: 'custom', k: 'video', v: id}).looks.custom.video, id);
  for (const bad of ['media-source://media_source/local/holiday.mp4', 'https://example.com/pg-dash-saver-a.mp4', 'media-source://media_source/local/pg-dash-saver-a.exe', '']) assert.equal(isSaverVideo(bad), false, bad);
  assert.equal(saverPatch(cleanSaver(null), 'look', {saver: 'custom', k: 'video', v: null}).looks.custom.video, null);
});

test('its file name keeps the kind of video; Home Assistant’s upload limit', () => {
  assert.equal(saverVideoName({name: 'Beach.MOV'}, 36), 'pg-dash-saver-10.mov');
  assert.equal(saverVideoName({name: 'clip', type: 'video/webm'}, 36), 'pg-dash-saver-10.webm');
  assert.equal(saverVideoName({name: 'clip'}, 36), 'pg-dash-saver-10.mp4');
  assert.ok(isSaverVideo(`media-source://media_source/local/${saverVideoName({name: 'a.m4v'})}`));
  assert.equal(SAVER_VIDEO_MAX, 16 * 1024 * 1024);
});

test('with a video, no accent wash covers it; clearing it is locked like the photo', () => {
  assert.doesNotMatch(customBg({accent: 'snow', video: 'x'}), /cu-wash/);
  assert.match(customBg({accent: 'snow'}), /cu-wash/);
  assert.ok(isLockedAct('saver-video-clear'));
});

test('sound is off unless chosen; videos are kept short; the settings say it’s experimental', async () => {
  const {SAVER_VIDEO_SECONDS} = await import('../src/core/saver.js');
  assert.equal(SAVER_VIDEO_SECONDS, 60);
  assert.equal(cleanSaver(null).looks.custom.videoSound, false);
  assert.equal(saverPatch(cleanSaver(null), 'look', {saver: 'custom', k: 'videoSound', v: 'true'}).looks.custom.videoSound, true);
  assert.equal(saverPatch(cleanSaver(null), 'look', {saver: 'custom', k: 'videoSound', v: 'false'}).looks.custom.videoSound, false);
  const {readFileSync} = await import('node:fs');
  const src = readFileSync(new URL('../src/ui/clock.js', import.meta.url), 'utf8');
  assert.match(src, /Experimental/);
  assert.match(src, /not recommended for older or slower tablets/);
});
