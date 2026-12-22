// 3.0.0: Security status (the Needs attention card) collapses like the lists below it, and can be hidden and brought back (item 59).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, defaultProfile} from '../src/core/profiles.js';
import {renderSecurity, securityBlocks} from '../src/ui/security.js';
import {pageMenuSheet, arrangePage} from '../src/ui/pages.js';
import {itemName, sectionLabel, arrangeBar} from '../src/ui/arrange.js';
import {hidePatch} from '../src/core/arrange.js';
import {allSettings} from './settings-pages.js';

const s = (state, attributes) => ({state, attributes, last_changed: new Date().toISOString()});
const m = buildModel({areas: [], entities: [], states: {
  'lock.front': s('unlocked', {friendly_name: 'Front door'}),
  'camera.yard': s('idle', {friendly_name: 'Yard', entity_picture: '/api/camera_proxy/camera.yard?token=a'}),
}});
const prof = x => normalizeProfile({...defaultProfile('d'), ...x});
const issues = [{key: 'lock-front', severity: 'bad', title: 'Front door unlocked', detail: 'Since 6pm'}];
const wide = {name: 'wide', width: 1280, height: 800, zoom: 1};
const ctx = (p, layout = wide) => ({m, p, layout, issues, now: new Date(2026, 11, 21, 18), arrange: null, hassUrl: u => u, camTick: 1, states: {}});

test('open, the card has a chevron and lists what needs attention; collapsed, only the shield line', () => {
  const open = renderSecurity(ctx(prof({})));
  assert.match(open, /class="iconbtn sec-hfold" data-act="sec-fold" data-v="summary" aria-expanded="true"/);
  assert.match(open, /Front door unlocked/);
  const folded = renderSecurity(ctx(prof({secFold: ['summary']})));
  assert.match(folded, /1 needs attention<\/h2>/);
  assert.match(folded, /data-v="summary" aria-expanded="false"/);
  assert.doesNotMatch(folded, /Front door unlocked/);
  assert.match(folded, /Locks &amp; garage/);   // the lists are untouched
});

test('the fold is remembered like the other lists', () => {
  assert.deepEqual(prof({secFold: ['summary', 'locks', 'nope']}).secFold, ['summary', 'locks']);
});

test('the page menu hides it; hidden, it leaves the page, the menu and the layout, and Hidden Items lists it', () => {
  assert.match(pageMenuSheet(ctx(prof({})), 'security'), /data-act="hide-item" data-sec="security" data-id="card.summary"[^>]*>[\s\S]*?Hide security status/);
  const p = prof(hidePatch(prof({}), 'security', 'card.summary', true));
  assert.deepEqual(p.hidden.security, ['card.summary']);
  const html = renderSecurity(ctx(p));
  assert.doesNotMatch(html, /sec-hero/);
  assert.match(html, /Locks &amp; garage/);
  assert.doesNotMatch(pageMenuSheet(ctx(p), 'security'), /Hide security status/);
  assert.ok(!securityBlocks(ctx(p)).std.flat().includes('card.summary'));
  assert.equal(itemName(m, 'card.summary'), 'Security status');
  assert.equal(sectionLabel(m, 'security'), 'Security');
  const set = allSettings({m, p, layout: wide, household: {hidden: []}, states: {}, synced: true, version: 't', browser: null});
  assert.match(set, /<span>Security status<\/span>/);
  assert.match(set, /data-act="unhide-item"[^>]*(data-sec="security"[^>]*data-id="card.summary"|data-id="card.summary"[^>]*data-sec="security")/);
});

test('Adjust layout gives it a hide badge, and the bar counts it once hidden', () => {
  assert.match(arrangePage(ctx(prof({})), 'security'), /data-act="hide-item" data-sec="security" data-id="card.summary"/);
  const p = prof({hidden: {security: ['card.summary']}});
  assert.match(arrangeBar({...ctx(p), arrange: 'page:security'}), /data-act="show-hidden" data-sec="security"[^>]*>[\s\S]*?Hidden \(1\)/);
});

test('with nothing else on the page, hiding it leaves no empty card, on every layout', () => {
  const bare = buildModel({areas: [], entities: [], states: {}});
  for (const name of ['wide', 'compact', 'portrait', 'mini', 'phone']) {
    const html = renderSecurity({...ctx(prof({hidden: {security: ['card.summary']}}), {...wide, name}), m: bare});
    assert.doesNotMatch(html, /<section class="card scroll"[^>]*><\/section>/, name);
  }
});
