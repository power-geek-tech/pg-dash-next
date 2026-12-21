// 2.40.0: Sync with another offers to delete this device's old displays (issue 12), and Flat takes a background photo of your own.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {leftovers, leftoversFor, setupSteps, setupPick} from '../src/core/device.js';
import {renderSetup} from '../src/ui/setup.js';
import {section} from './settings-pages.js';

const m = buildModel({areas: [], entities: [], states: {}});
const tablet = {...defaultProfile('d1'), name: 'Old tablet', os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'mine', updatedAt: 5};
const shared = {...defaultProfile('d2'), name: 'Casa mia', os: 'computer', deviceType: 'computer', deviceSize: 'fhd', seen: 'mine', updatedAt: 9, devices: {b1: {at: 9, seen: 'phone'}}};
const stranger = {...defaultProfile('d3'), name: 'Kitchen', os: 'android', deviceType: 'tablet', deviceSize: 'medium', seen: 'other', updatedAt: 7};

test('this device’s old displays are found, but not one another device still syncs with, nor another device’s', () => {
  assert.deepEqual(leftovers({d1: tablet, d2: shared, d3: stranger}, 'new', 'mine').map(o => o.id), ['d1']);
  assert.deepEqual(leftovers({d1: tablet}, 'd1', 'mine'), [], 'not this display itself');
  assert.deepEqual(leftovers({d1: tablet}, 'new', null), []);
});

test('Sync with another asks about them last, unless the old display is the one it syncs with', () => {
  const s = {start: 'sync', others: [{id: 'd1'}, {id: 'd3'}], mine: [{id: 'd1', name: 'Old tablet', words: 'Android tablet', at: 5}], syncWith: 'd3', os: 'computer', deviceType: 'computer', deviceSize: 'fhd', step: 'deviceSize', deviceName: 'PC'};
  assert.equal(setupSteps(s).at(-1), 'leftover');
  assert.deepEqual(leftoversFor({...s, syncWith: 'd1'}), []);
  assert.ok(!setupSteps({...s, syncWith: 'd1'}).includes('leftover'));
  const at = {...s, step: 'leftover'}, html = renderSetup(at, {m});
  assert.match(html, /Delete it/); assert.match(html, /Keep it/); assert.match(html, /Old tablet/);
  assert.match(renderSetup(setupPick(at, 'delete'), {m}), /data-v="delete" aria-pressed="true"/);
  assert.match(renderSetup({...at, mine: [...at.mine, {id: 'd4', name: 'Old phone'}]}, {m}), /Delete them/);
  assert.equal(setupSteps({...s, start: 'new'}).includes('leftover'), false, 'a new display isn’t asked');
});

test('Flat’s background photo: only an uploaded image’s address is kept, and Settings offers Upload or Clear', () => {
  assert.equal(normalizeProfile({flatPhoto: '/api/image/serve/abc123/original'}).flatPhoto, '/api/image/serve/abc123/original');
  for (const bad of ['https://x.test/a.jpg', 'javascript:alert(1)', '/api/image/serve/a")/original', 5]) assert.equal(normalizeProfile({flatPhoto: bad}).flatPhoto, null);
  const look = p => section({m, p: normalizeProfile({...defaultProfile('d'), ...p})}, 'look');
  assert.match(look({}), /Upload a background photo/); assert.doesNotMatch(look({}), /Clear background/);
  const set = look({flatPhoto: '/api/image/serve/abc123/original'});
  assert.match(set, /data-act="flat-photo-clear"/); assert.doesNotMatch(set, /Upload a background photo/);
  assert.doesNotMatch(look({skin: 'studio'}), /background photo/i, 'Flat only');
  const src = readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
  assert.match(src, /skin === 'flat' && p\.flatPhoto/, 'not on the themes drawn over Flat');
});
