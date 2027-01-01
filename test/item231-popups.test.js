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
