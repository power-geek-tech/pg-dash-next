// 2.13.6: Settings → Pages & Rooms (Settings → Rooms since punch list 60). Quick Setup's first row is Devices only, and the card sits at the bottom (item 20).
import test from 'node:test';
import assert from 'node:assert/strict';
import {ha} from './fixture.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {startQuick} from '../src/core/device.js';
import {withDraft, quickGroups} from '../src/core/quick.js';
import {renderSetup} from '../src/ui/setup.js';
import {allSettings, deep} from './settings-pages.js';

const m = buildModel(ha);
const p = normalizeProfile({...defaultProfile('d', 'kitchen'), os: 'android', deviceType: 'tablet', deviceSize: 'medium', preset: 'home'});
const settings = () => allSettings({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
const showPane = () => deep({m, p, layout: {name: 'wide', width: 1280, height: 800, zoom: 1}}, 'rooms');   // 4.1.0: Rooms and its pages

test('Quick Setup comes after the Rooms cards', () => {
  const pane = showPane();
  assert.ok(pane.indexOf('quick-card') > pane.indexOf('rooms-card'), 'Quick Setup is below Rooms');
  assert.ok(pane.indexOf('quick-card') > pane.indexOf('toggle-page'), 'and below the Rooms page switch');
});

test('its first row is Devices, counting the devices the review lists', () => {
  const items = quickGroups(p, m).flatMap(g => g.items);
  const row = showPane().match(/<b>Devices<\/b><span>([^<]*)<\/span>/);
  assert.ok(row, 'a Devices row');
  assert.match(row[1], new RegExp(`^${items.filter(i => i.on).length} of ${items.length} on`));
  assert.doesNotMatch(showPane(), /Pages, rooms and devices/);
});

test('the Settings list no longer says Quick Setup for this section', () => {
  assert.match(settings(), /<b>Rooms<\/b><small>\d+ rooms<\/small>/);
  assert.match(settings(), /<b>Layout & Pages<\/b><small>[^<]*\d+ pages · opens on/);
});

test('Adjust shows only devices, not the page and room switches above it', () => {
  const html = renderSetup(withDraft(startQuick(p, 'adjust'), p, m), {m, p});
  assert.match(html, /Devices on this display/);
  assert.match(html, /q-group/);
  assert.doesNotMatch(html, /data-k="page"|data-k="room"/);
});

test('choosing a preset still reviews pages, rooms and devices', () => {
  const s = withDraft({...startQuick(p), step: 'review', preset: 'guest'}, p, m);
  const html = renderSetup(s, {m, p});
  assert.match(html, /data-k="page"/);
  assert.match(html, /Devices/);
});
