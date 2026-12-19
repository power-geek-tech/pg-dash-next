// 2.15.8: with nothing needing attention, All secure is a chip in Around the house's title line instead of a row of its own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {statusCard} from '../src/ui/home.js';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';

const m = buildModel({areas: [], entities: [], states: {}});
const ctx = (patch = {}, issues = []) => ({m, p: normalizeProfile({...defaultProfile('d'), ...patch}), issues, states: {}, layout: {name: 'phone'}});

test('All secure: a chip in the title line that opens Security, and no row', () => {
  const c = statusCard(ctx());
  assert.match(c, /<div class="card-h st-h">[\s\S]*<button class="st-ok" data-act="nav" data-v="security"[^>]*>[\s\S]*All secure<\/span><\/button>/);
  assert.doesNotMatch(c, /ph-row-security/);
  assert.match(c, /aria-label="All secure: Nothing needs attention\. Open Security"/);
});

test('All secure: gone when something needs attention, or with Security off', () => {
  const c = statusCard(ctx({}, [{key: 'lock.1', title: 'Door 1', detail: 'Unlocked', severity: 'warn'}]));
  assert.doesNotMatch(c, /st-ok/);
  assert.match(c, /Door 1/);
  assert.doesNotMatch(statusCard(ctx({services: ['rooms']})), /st-ok|All secure/);
});

test('All secure: still there with the card folded', () => {
  assert.match(statusCard(ctx({statusOpen: false})), /st-ok/);
});

test('2.15.9: Settings → Security switches All secure between the title line and its own row', async () => {
  assert.equal(defaultProfile('d').allSecure, 'chip');
  const old = {...defaultProfile('d')}; delete old.allSecure;
  assert.equal(normalizeProfile(old).allSecure, 'chip', 'displays from 2.15.8 keep the chip');
  assert.equal(normalizeProfile({...old, allSecure: 'banner'}).allSecure, 'chip');
  const row = statusCard(ctx({allSecure: 'row'}));
  assert.match(row, /data-key="ph-row-security"[\s\S]*All secure/);
  assert.doesNotMatch(row, /st-ok/);
  assert.doesNotMatch(statusCard(ctx({allSecure: 'row'}, [{key: 'lock.1', title: 'Door 1', detail: 'Unlocked', severity: 'warn'}])), /All secure/);
  const {exportSettings, readSettings, planImport} = await import('../src/core/transfer.js');
  const has = {entity: () => true, device: () => true, area: () => true};
  assert.equal(planImport(readSettings(exportSettings(normalizeProfile({...old, allSecure: 'row'}), {version: '2.15.9'})).file, normalizeProfile(defaultProfile('e')), has).profile.allSecure, 'row');
});
