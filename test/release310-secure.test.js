// 3.1.0 item 89: Security's Tap to lock does it; Lock/Unlock and Open/Close in the history popup; Around the house's one
// Locks & garage line, its popup with Lock all, and leaving one out of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {findIssues} from '../src/core/issues.js';
import {statusCard} from '../src/ui/home.js';
import {secureOn, secureLine, secureOnSheet, secureOnMenu} from '../src/ui/house.js';
import {renderSecurity} from '../src/ui/security.js';
import {historyControl} from '../src/ui/statehistory.js';
import {exportSettings, readSettings} from '../src/core/transfer.js';

const s = (state, attributes = {}) => ({state, attributes, last_changed: new Date(Date.now() - 3600e3).toISOString()});
const states = {
  'lock.front': s('unlocked', {friendly_name: 'Front Door'}),
  'lock.back': s('locked', {friendly_name: 'Back Door'}),
  'lock.side': s('unavailable', {friendly_name: 'Side Door'}),
  'cover.garage': s('open', {friendly_name: 'Garage Door', device_class: 'garage', supported_features: 3}),
};
const build = st => buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(st).map(entity_id => ({entity_id, area_id: 'den'})), states: st});
const m = build(states);
const prof = (p = {}) => normalizeProfile({...defaultProfile('d'), services: ['security', 'rooms'], ...p});
const ctx = (p = {}, mm = m) => ({m: mm, p: prof(p), states, issues: findIssues(mm), layout: {name: 'wide', width: 1280, height: 800}, arrange: null, now: new Date(), hassUrl: u => u, camTick: 0, use24: false});

test('Around the house: one Locks & garage line in place of a row per unlocked lock or open garage', () => {
  const h = statusCard(ctx());
  assert.match(h, /data-act="secure-on" data-key="ph-row-secure"[^]*1&nbsp;lock&nbsp;unlocked · 1&nbsp;garage&nbsp;open/);
  assert.doesNotMatch(h, /data-issue="unlocked:lock\.front"|data-issue="garage:cover\.garage"/);
  assert.match(h, /Side Door offline/);   // the rest stay a row each
  assert.deepEqual(secureOn(ctx()).map(e => e.id).sort(), ['cover.garage', 'lock.front']);
});

test('one lock or garage door in the house: the line is its button', () => {
  const one = build({'lock.front': states['lock.front']});
  assert.match(secureLine(ctx({}, one)), /data-act="lock" data-id="lock\.front"[^]*Front&nbsp;Door&nbsp;unlocked[^]*Tap to lock/);
  const gar = build({'cover.garage': states['cover.garage']});
  assert.match(secureLine(ctx({}, gar)), /data-act="garage-close" data-id="cover\.garage"[^]*Tap to close/);
  // the others left out count as not there
  assert.match(secureLine(ctx({secureIgnored: ['lock.back', 'lock.side', 'cover.garage']})), /data-act="lock" data-id="lock\.front"/);
});

test('the popup: tap one to lock or close it, Lock and close everything, hold for the menu', () => {
  const h = secureOnSheet(ctx(), {ids: ['lock.back']});
  assert.match(h, /data-act="son-all"[^>]*>[^]*Lock and close everything/);
  assert.match(h, /data-act="lock" data-id="lock\.front" data-hold="lock\.front" data-sec="secure-on"/);
  assert.match(h, /data-act="garage-close" data-id="cover\.garage"/);
  assert.match(h, /aria-disabled="true" data-hold="lock\.back"[^]*Locked/);   // locked since it opened: stays, can't be tapped
  assert.match(secureOnSheet(ctx({secureIgnored: ['cover.garage']}), {}), /Lock it/);
  assert.match(secureOnMenu(ctx(), 'lock.front'), /data-act="son-exclude"[^]*Exclude from Home page monitor/);
  assert.match(secureOnMenu(ctx({secureIgnored: ['lock.front']}), 'lock.front'), /Include in Home page monitor/);
  assert.match(secureOnMenu(ctx(), 'lock.front'), /data-act="state-history"/);
  assert.equal(secureLine(ctx({secureIgnored: ['lock.front', 'cover.garage']})), '');
});

test('Security: Tap to lock and Tap to close rows act; the others open history', () => {
  const h = renderSecurity(ctx());
  assert.match(h, /data-act="fix" data-issue="unlocked:lock\.front"[^>]*data-key="si-unlocked:lock\.front"[^]*Tap to lock/);
  assert.match(h, /data-act="fix" data-issue="garage:cover\.garage"/);
  assert.match(h, /data-act="state-history" data-id="lock\.side"[^>]*data-key="si-offline:lock\.side"/);
});

test('the history popup has Lock or Unlock, Close or Open', () => {
  const E = id => m.entities[id];
  assert.match(historyControl(E('lock.front')), /data-act="lock"[^]*Lock/);
  assert.match(historyControl(E('lock.back')), /data-act="ask-unlock"[^]*Unlock/);
  assert.match(historyControl(E('cover.garage')), /data-act="garage-close"[^]*Close/);
  assert.equal(historyControl(E('lock.side')), '');
  assert.match(historyControl(build({'cover.garage': s('closed', {device_class: 'garage'})}).entities['cover.garage']), /data-act="ask-garage-open"/);
});

test('secureIgnored: locks and covers only, exported', () => {
  assert.deepEqual(prof().secureIgnored, []);
  assert.deepEqual(prof({secureIgnored: ['lock.a', 'lock.a', 'light.b', 'cover.g']}).secureIgnored, ['lock.a', 'cover.g']);
  const file = exportSettings(prof({secureIgnored: ['lock.front']}));
  assert.deepEqual(readSettings(typeof file === 'string' ? file : JSON.stringify(file)).file.settings.secureIgnored, ['lock.front']);
});
