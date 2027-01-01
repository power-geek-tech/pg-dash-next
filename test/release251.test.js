// 2.5.1: one Around the house card everywhere, Family collapses and fills its card, and only a hold presses anything in.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, homeCardName, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';

const s = (state, attributes) => ({state, attributes});
const states = {'person.kit': s('home', {friendly_name: 'Kit'}), 'person.lee': s('not_home', {friendly_name: 'Lee'}), 'light.lamp': s('on', {friendly_name: 'Lamp'}), 'media_player.tv': s('playing', {friendly_name: 'TV', media_title: 'A Song'}), 'lock.front': s('locked', {friendly_name: 'Front Door'})};
const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: Object.keys(states).filter(id => !/person|lock/.test(id)).map(entity_id => ({entity_id, area_id: 'den'})), states});
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now: new Date(2026, 11, 13, 9, 0), use24: false, arrange: null, events: [], states, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u,
  layout: {name}, weather: null, kioskName: null, ...x});
const draw = (p, name, x) => (name === 'phone' ? renderPhoneHome : renderHome)(ctx(p, name, x));
const times = (h, t) => h.split(t).length - 1;

test('Around the house is one card on every kind of Home: secure, lights, music', () => {
  for (const name of ['wide', 'portrait', 'phone']) for (const room of ['den', null]) {
    const h = draw({room}, name);
    assert.equal(times(h, 'Around the house</h'), 1, `${name} ${room}`);
    for (const k of ['lights', 'media']) assert.equal(times(h, `data-key="ph-row-${k}"`), 1, `${name} ${room} ${k}`);
    assert.equal(times(h, 'data-key="st-ok"'), 1, `${name} ${room}: All secure in the title line (2.15.8)`);
    assert.doesNotMatch(h, /<h3>Status/);
  }
  const issues = [1, 2, 3, 4, 5].map(i => ({key: `lock.${i}`, title: `Door ${i}`, detail: 'Unlocked', severity: 'warn'}));
  assert.match(draw({}, 'phone', {issues}), /data-act="alerts"[^]*3 more need attention/);   // 217: the rest are one line that opens Needs attention
  assert.match(draw({}, 'wide', {issues}), /Door 5[\s\S]*ph-row-lights/);
});

test('with no Home room the room card keeps the players; fixed layouts and a hidden card keep the house lines in it', () => {
  const own = {room: null, hidden: {'home-cards': ['card.media']}};   // since 2.42.0 the players are a card of their own unless that's hidden
  assert.match(draw(own, 'wide'), /Media<\/h2>/);
  assert.equal(homeCardName(ctx(own), 'room'), 'Media');
  assert.match(draw({room: null}, 'wide'), /a-media[\s\S]*<h3>Media<\/h3>/);
  assert.doesNotMatch(draw({room: null}, 'wide'), /data-key="house"/, 'the room card had only the players left');
  assert.equal(homeCardName(ctx({room: null, statusCard: false}), 'room'), 'Around the house');
  for (const h of [draw({room: null}, 'mini'), draw({room: null, statusCard: false}, 'wide')]) assert.match(h, /data-key="house"[\s\S]*ph-row-lights/);
});

test('a phone’s old separate card is dropped from what was saved', () => {
  const p = normalizeProfile({...defaultProfile('d'), hidden: {'home-cards': ['card.house', 'card.sc']}, homeLayout: {phone: ['house', 'sc', 'glance', 'status', 'agenda', 'people']}});
  assert.deepEqual([p.hidden, p.homeLayout], [{'home-cards': ['card.sc']}, {phone: ['sc', 'glance', 'status', 'camera', 'agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'room', 'media', 'hacards']}]);
  assert.deepEqual(normalizeProfile({...defaultProfile('d'), hidden: {'home-cards': ['card.house']}}).hidden, {});
});

test('Family collapses, still says who is home, and travels in an export', () => {
  for (const name of ['wide', 'portrait', 'phone']) {
    assert.match(draw({}, name), /class="people" style="--n:2"/);
    const shut = draw({peopleOpen: false}, name);
    assert.match(shut, /a-people folded[\s\S]*Family[\s\S]*1 of 2 home[\s\S]*Expand Family/);
    assert.doesNotMatch(shut, /class="people"/);
  }
  assert.match(homeCardSheet(ctx(), 'people'), /data-k="peopleOpen" data-v="false"/);
  const p = normalizeProfile({...defaultProfile('a'), peopleOpen: false});
  assert.equal(planImport(readSettings(exportSettings(p)).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile.peopleOpen, false);
});

test('no card, row or tile moves on a tap: only real buttons have a pressed look', () => {
  const dir = new URL('../src/ui/', import.meta.url), ok = /^(\.navbtn|\.chip|\.iconbtn|\.playbtn|\.keypad button|\.ct-sw button|\.btn|\.logo|\.mode)\b/;
  for (const f of readdirSync(dir).filter(f => f.endsWith('styles.js'))) for (const [, sel] of readFileSync(new URL(f, dir), 'utf8').matchAll(/^([^\n{]*:active[^\n{]*)\{[^}]*scale/gm)) assert.match(sel, ok, `${f}: ${sel}`);
});
