// Follow-up 4: dashboard scaling was switched off, and in 3.1.1 removed: a scale saved before then is dropped.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {resolveLayout} from '../src/core/layout.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {allSettings} from './settings-pages.js';

const house = {areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {}};

test('a saved scale is ignored: same layout, size and factor as 100%', () => {
  for (const [width, height] of [[1280, 800], [640, 1024], [960, 480], [412, 915]]) for (const zoom of [70, 85, 130, 140]) {
    assert.deepEqual(resolveLayout({width, height, zoom}), resolveLayout({width, height}));
    assert.equal(resolveLayout({width, height, zoom}).zoom, 1);
  }
});

test('a scale saved before 3.1.1 is dropped, and every other preference stays in the profile', () => {
  const saved = {...defaultProfile('d', 'kitchen'), name: 'Wall', dock: 'top', theme: 'dark', accent: 'mint', layout: 'portrait', aliases: {'light.a': 'Lamp'}};
  assert.equal('zoom' in saved, false);
  assert.deepEqual(normalizeProfile({...saved, zoom: 130}), saved);
});

test('Settings has no size control and keeps the rest of Layout', () => {
  const p = {...defaultProfile('d'), zoom: 130};
  const html = allSettings({m: buildModel(house), p, layout: resolveLayout({width: 640, height: 1024}), household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
  assert.doesNotMatch(html, /data-set="zoom"|<b>Size<\/b>|130%/);
  assert.match(html, /now 640×1024, portrait/);
  assert.match(html, /data-k="dock"/);
});
