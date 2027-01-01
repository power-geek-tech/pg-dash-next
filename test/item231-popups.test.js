import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {popupCloses, POPUP_IDLE_MS} from '../src/core/popups.js';

const idle = (sheet, o = {}) => popupCloses(sheet, {why: 'idle', quietMs: POPUP_IDLE_MS, ...o});

test('231: a room popup or Action Menu left alone for a minute closes; touched more recently, it stays', () => {
  for (const type of ['room', 'item', 'pg-menu', 'light', 'history', 'weather']) assert.equal(idle({type}), true, type);
  assert.equal(idle({type: 'room'}, {quietMs: POPUP_IDLE_MS - 1}), false);
  assert.equal(popupCloses(null, {why: 'idle', quietMs: 1e9}), false);
});

test('231: what the quiet minute leaves open: a live camera, a Home Assistant page, a voice request, a doorbell ring', () => {
  for (const type of ['camera', 'hapage', 'mic', 'ann-voice']) assert.equal(idle({type}), false, type);
  assert.equal(idle({type: 'bell', bell: {at: 1}}), false);
});

test('231: a screensaver starting closes any popup, the watched ones too, but never half-typed work or a ring', () => {
  for (const type of ['room', 'item', 'camera', 'hapage']) assert.equal(popupCloses({type}, {why: 'saver'}), true, type);
  assert.equal(popupCloses({type: 'item', renaming: true}, {why: 'saver', editing: true}), false);
  assert.equal(popupCloses({type: 'camera', bell: {at: 1}}, {why: 'saver'}), false);
  assert.equal(popupCloses({type: 'room'}, {why: 'saver', busy: true}), false);
  assert.equal(idle({type: 'room'}, {editing: true}), false);
  assert.equal(idle({type: 'room'}, {busy: true}), false);
});

test('231: the card checks every few seconds, and both screensavers close the popup first', () => {
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /this\._idleCheck\(\); this\._popupCheck\(\);/);
  assert.match(src, /_onSaverStart = \(\) => \{ this\._nativeSaver = true; this\._closePopup\('saver'\)/);
  assert.match(src, /if \(!tapped\) this\._closePopup\('saver'\);/);
});

test('242: Close popups is a setting of each display: its time, Off, and kept through storage and import', async () => {
  const {normalizeProfile, defaultProfile, POPUP_CHOICES} = await import('../src/core/profiles.js');
  const {allSettings} = await import('./settings-pages.js');
  const {buildModel} = await import('../src/core/model.js');
  const {resolveLayout} = await import('../src/core/layout.js');
  assert.equal(defaultProfile('d', 'den').popupClose, 60);
  assert.deepEqual(POPUP_CHOICES, [0, 30, 60, 120, 300]);
  assert.equal(normalizeProfile({id: 'a', popupClose: '300'}).popupClose, 300);
  assert.equal(normalizeProfile({id: 'a', popupClose: 0}).popupClose, 0);
  assert.equal(normalizeProfile({id: 'a', popupClose: 7}).popupClose, 60, 'an unknown time falls back to a minute');
  assert.equal(normalizeProfile({id: 'a'}).popupClose, 60, 'a 4.x display gets the minute it had in 242');
  // The time it sets, and Off: then only a screensaver closes it.
  const room = {type: 'room'};
  assert.equal(popupCloses(room, {why: 'idle', quietMs: 90000, idleMs: 120000}), false);
  assert.equal(popupCloses(room, {why: 'idle', quietMs: 120000, idleMs: 120000}), true);
  assert.equal(popupCloses(room, {why: 'idle', quietMs: 3600000, idleMs: 0}), false);
  assert.equal(popupCloses(room, {why: 'saver', idleMs: 0}), true);
  // The row, beside Return to the default page.
  const html = p => allSettings({m: buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}}), p: normalizeProfile({id: 'd', ...p}), layout: resolveLayout({width: 1280, height: 800}), household: {hidden: []}, states: {}});
  assert.match(html({}), /<b>Return to the default page<\/b>[\s\S]*?<b>Close popups<\/b><span>After 1 min without a tap · cameras, voice and typing stay open · the screen saver closes them too/);
  assert.match(html({popupClose: 0}), /<b>Close popups<\/b><span>Stay open until closed · the screen saver closes them too/);
  assert.match(html({}), /data-k="popupClose"/);
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /\['idleHome', 'popupClose', 'carLow', 'announceClear'\]\.includes/, 'saved as a number');
  assert.match(src, /idleMs: idle === undefined \? undefined : idle \* 1000/);
  const tr = readFileSync(new URL('../src/core/transfer.js', import.meta.url), 'utf8');
  assert.match(tr, /popupClose: aNumber/);
  assert.match(tr, /'idleHome', 'popupClose'/, 'an import with a time this version lacks keeps the current one');
});
