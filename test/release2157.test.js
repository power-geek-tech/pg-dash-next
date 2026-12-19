// 2.15.7: Enhanced animations on by default, and switched on once for displays that update; the phone's Around the house rows keep their gap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {PHONE_CSS} from '../src/ui/phone-styles.js';

test('Enhanced animations: on for new displays', () => {
  assert.equal(defaultProfile('d').weatherFx, true);
  assert.equal(normalizeProfile(defaultProfile('d')).weatherFx, true);
});

test('Enhanced animations: a display saved before 2.15.7 has it switched on once, even if it was off', () => {
  const old = {...defaultProfile('d'), weatherFx: false}; delete old.fxV;
  const now = normalizeProfile(old);
  assert.equal(now.weatherFx, true);
  assert.equal(now.fxV, 1);
  assert.equal(normalizeProfile({...now, weatherFx: false}).weatherFx, false, 'turned off after the update: stays off');
  assert.equal(normalizeProfile(normalizeProfile({...now, weatherFx: false})).weatherFx, false, 'and through another reload');
});

test('Enhanced animations: an import keeps the choice it carries', () => {
  const p = normalizeProfile({...defaultProfile('d'), weatherFx: false});
  const has = {entity: () => true, device: () => true, area: () => true};
  assert.equal(planImport(readSettings(exportSettings(p, {version: '2.15.7'})).file, normalizeProfile(defaultProfile('e')), has).profile.weatherFx, false);
});

test("phone: All secure and the lights line don't touch", () => {
  assert.match(PHONE_CSS, /\.ph-rows\+\.ph-rows\{margin-top:8px\}/);
});
