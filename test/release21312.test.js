// 2.13.12: Appearance → Accent-colored light sliders (item 26). Off by default; the bulb's own color stays on its icon and paintbrush.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';
import {lightTile} from '../src/ui/home.js';
import {CSS} from '../src/ui/styles.js';

test('off by default, and older profiles read as off', () => {
  assert.equal(defaultProfile('d').accentSliders, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), accentSliders: undefined}).accentSliders, false);
  assert.equal(normalizeProfile({...defaultProfile('d'), accentSliders: 'true'}).accentSliders, false, 'only a real true counts');
  assert.equal(normalizeProfile({...defaultProfile('d'), accentSliders: true}).accentSliders, true);
});

test('it travels in an export', () => {
  const p = normalizeProfile({...defaultProfile('d'), accentSliders: true});
  assert.equal(readSettings(exportSettings(p)).file.settings.accentSliders, true);
});

test('a light tile carries its bulb’s color twice: the fill’s, and its own for the icon', () => {
  const html = lightTile({id: 'light.x', name: 'X', available: true, on: true, dimmable: true, brightness: 50, hue: true, rgb: [255, 0, 0]});
  assert.match(html, /class="tile lt on/);
  assert.match(html, /--tglow:255,0,0;--bulb:255,0,0/);
  assert.match(html, /class="cbtn"[^>]*style="--c:rgb\(255,0,0\)"/, 'the paintbrush ring keeps the real color');
});

test('with it on, lights fill in the accent and the icon keeps the bulb’s color, in every theme', () => {
  assert.match(CSS, /\.pg\[data-sliders=accent\] \.lt\{--tglow:var\(--glow\)!important\}/);
  assert.match(CSS, /\.pg\[data-sliders=accent\] \.tile\.lt\.on \.ic\{color:rgb\(var\(--bulb\)\)\}/);
});
