// Follow-up 4: dashboard scaling is switched off; a saved scale must not reach the layout.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {resolveLayout, SCALING} from '../src/core/layout.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {allSettings} from './settings-pages.js';

const house = {areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}};

test('a saved scale is ignored: same layout, size and factor as 100%', () => {
  assert.equal(SCALING, false);
  for (const [width, height] of [[1280, 800], [640, 1024], [960, 480], [412, 915]]) for (const zoom of [70, 85, 130, 140]) {
    assert.deepEqual(resolveLayout({width, height, zoom}), resolveLayout({width, height}));
    assert.equal(resolveLayout({width, height, zoom}).zoom, 1);
  }
});

test('the saved scale and every other preference stay in the profile', () => {
  const saved = {...defaultProfile('d', 'kitchen'), name: 'Wall', zoom: 130, dock: 'top', theme: 'dark', accent: 'mint', layout: 'portrait', aliases: {'light.a': 'Lamp'}};
  assert.deepEqual(normalizeProfile(saved), saved);
});

test('Settings has no size control and keeps the rest of Layout', () => {
  const p = {...defaultProfile('d'), zoom: 130};
  const html = allSettings({m: buildModel(house), p, layout: resolveLayout({width: 640, height: 1024, zoom: p.zoom}), household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
  assert.doesNotMatch(html, /data-set="zoom"|<b>Size<\/b>|130%/);
  assert.match(html, /now 640×1024, portrait/);
  assert.match(html, /data-k="dock"/);
});
