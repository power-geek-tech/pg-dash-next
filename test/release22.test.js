// 2.2: the next event on a collapsed Up next, Status opening for something new, speaker groups, and hiding any Home card.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {createAttention, newAttention, seenAll} from '../src/core/attention.js';
import {groupable, joinCalls, unjoinCalls} from '../src/core/groups.js';
import {keepHidden} from '../src/core/homelayout.js';
import {hidePatch, hiddenIn} from '../src/core/arrange.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {renderHome, homeCardSheet} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {renderMedia} from '../src/ui/media.js';
import {groupSheet} from '../src/ui/player.js';

const MIN = 60000, lock = {key: 'unlocked:lock.a', severity: 'warn'}, door = {key: 'open:binary_sensor.b', severity: 'warn'}, smoke = {key: 'safety:x', severity: 'bad'}, lights = {key: 'common-lights', severity: 'info'};

test('Status opens for something new after a minute, at once for smoke, and never for what was there', () => {
  const st = createAttention();
  assert.deepEqual(newAttention(st, [lock], 0), [], 'already there the first time');
  assert.deepEqual(newAttention(st, [lock], 10 * MIN), []);
  assert.deepEqual(newAttention(st, [lock, door, lights], 11 * MIN), []);
  assert.deepEqual(newAttention(st, [lock, door, lights], 12 * MIN), [door.key], 'lights left on don’t count');
  assert.deepEqual(newAttention(st, [lock, door, smoke], 12 * MIN + 1), [door.key, smoke.key]);
  seenAll(st, [lock, door, smoke], 13 * MIN);
  assert.deepEqual(newAttention(st, [lock, door, smoke], 20 * MIN), [], 'collapsed by hand');
  assert.deepEqual(newAttention(st, [], 21 * MIN), []);
  assert.deepEqual([newAttention(st, [lock], 21.5 * MIN), newAttention(st, [lock], 24 * MIN)], [[], []], 'a blink is the same one');
  newAttention(st, [], 25 * MIN); newAttention(st, [], 27.1 * MIN); newAttention(st, [lock], 28 * MIN);
  assert.deepEqual(newAttention(st, [lock], 29 * MIN), [lock.key], 'unlocked again later is new');
  assert.deepEqual(newAttention(st, [], 29.1 * MIN), [], 'dealt with: collapsed again');
  assert.deepEqual(newAttention(createAttention({[lock.key]: 0}), [lock], 60 * MIN), [], 'what was seen survives a reload');
});

const s = (state, attributes = {}) => ({state, attributes}), GROUP = 524288;
function speakers(groups = {}) {
  const P = {}, entities = [], add = (id, platform, room, x = {}) => { P[id] = s('idle', {friendly_name: 'Speaker', supported_features: 1 | 4 | 16384 | GROUP, volume_level: .3, group_members: groups[id] || [id], ...x}); entities.push({entity_id: id, platform, area_id: room}); };
  add('media_player.den', 'sonos', 'den'); add('media_player.den_ma', 'music_assistant', 'den'); add('media_player.lounge', 'sonos', 'lounge'); add('media_player.porch', 'sonos', 'porch');
  add('media_player.bath', 'music_assistant', 'bath'); add('media_player.hall', 'music_assistant', 'hall'); add('media_player.tv', 'roku', 'attic', {supported_features: 1 | 16384});
  return buildModel({areas: ['den', 'lounge', 'porch', 'bath', 'hall', 'attic'].map(x => ({area_id: x, name: x[0].toUpperCase() + x.slice(1)})), entities, states: P});
}
const ids = l => l.map(x => x.id).sort();

test('groups: only players of one integration, through the copies that can', () => {
  const m = speakers(), E = m.entities, all = m.players.map(id => E[id]);
  assert.deepEqual(ids(groupable(m, E['media_player.den'], all)), ['media_player.lounge', 'media_player.porch'], 'not a speaker that only Music Assistant has in common');
  assert.deepEqual(ids(groupable(m, E['media_player.bath'], all)), ['media_player.hall']);
  assert.deepEqual(ids(groupable(m, E['media_player.lounge'], all)), ['media_player.den', 'media_player.porch']);
  assert.deepEqual(groupable(m, E['media_player.tv'], all), []);
  assert.deepEqual(joinCalls(m, E['media_player.den'], E['media_player.lounge'])[0], {domain: 'media_player', service: 'join', data: {entity_id: 'media_player.den', group_members: ['media_player.lounge']}});
  assert.deepEqual(joinCalls(m, E['media_player.bath'], E['media_player.hall'])[0].data, {entity_id: 'media_player.bath', group_members: ['media_player.hall']});
  assert.deepEqual(joinCalls(m, E['media_player.lounge'], E['media_player.tv']), []);
});

test('groups: joined through the leader, shown on Media, left one at a time', () => {
  const g = ['media_player.den', 'media_player.lounge'], m = speakers({[g[0]]: g, [g[1]]: g}), E = m.entities, all = m.players.map(id => E[id]);
  assert.deepEqual([E[g[0]].group, E[g[1]].group, E['media_player.porch'].group], [g, g, []]);
  assert.deepEqual(joinCalls(m, E[g[1]], E['media_player.porch'])[0].data, {entity_id: 'media_player.den', group_members: ['media_player.lounge', 'media_player.porch']});
  assert.deepEqual(unjoinCalls(E[g[1]])[0].data, {entity_id: 'media_player.lounge'});
  const html = renderMedia({m, p: normalizeProfile(defaultProfile('d')), selPlayer: g[0], hassUrl: u => u, now: 0, arrange: null});
  assert.match(html, /data-act="group-open"[\s\S]*2 together/);
  assert.match(html, /With Lounge/);
  const sheet = groupSheet(m, E[g[0]], groupable(m, E[g[0]], all));
  assert.match(sheet, /This player[\s\S]*data-v="media_player.lounge" aria-pressed="true"[\s\S]*data-v="media_player.porch" aria-pressed="false"/);
  assert.equal((sheet.match(/data-vol=/g) || []).length, 2, 'volume for those playing together');
  assert.match(sheet, /group-clear/);
});

const m = buildModel({areas: [{area_id: 'den', name: 'Den'}], entities: [], states: {'person.kit': s('home', {friendly_name: 'Kit'}), 'calendar.home': s('off', {friendly_name: 'Home'})}});
const now = new Date(2026, 11, 13, 9, 0), ev = (key, title, h, x = {}) => ({key, title, calendar: 'Home', color: '#fff', start: new Date(2026, 11, 13, h), end: new Date(2026, 11, 13, h + 1), ...x});
const ctx = (p = {}, name = 'wide', x = {}) => ({m, p: normalizeProfile({...defaultProfile('d'), ...p}), now, use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name}, weather: null, kioskName: null, ...x});

test('a collapsed Up next shows no event at all, only how many there are; open, it lists every one', () => {
  const events = [ev('a', 'Winter break', 0, {allDay: true, end: new Date(2026, 11, 20)}), ev('b', 'Kids pickup', 14), ev('c', 'Dinner', 18), ev('z', 'Breakfast', 7)];   // breakfast is over
  for (const [name, render] of [['wide', renderHome], ['phone', renderPhoneHome]]) {
    const shut = render(ctx({agendaOpen: false}, name, {events})), open = render(ctx({}, name, {events}));
    assert.doesNotMatch(shut, /class="ev"|Winter break|Kids pickup|Dinner/, name);
    assert.match(shut, /<h3>Up next<\/h3><span class="fold-n num" aria-label="3 events">3</, name);
    assert.equal((open.match(/class="ev"/g) || []).length, 3, 'the same three');
    assert.match(open, /<h3>Up next<\/h3><span class="fold-n num" hidden>/, name);
    assert.match(render(ctx({agendaOpen: false}, name, {events: events.slice(1, 2)})), /aria-label="1 event">1</);
    assert.match(render(ctx({agendaOpen: false}, name)), /<h3>Up next<\/h3><span class="fold-n num" hidden>/, 'nothing coming up, no number');
  }
});

test('any Home card can be hidden, keeps its place, and travels in an export', () => {
  const sec = 'home-cards', hide = (p, ...cards) => cards.reduce((q, c) => ({...q, ...hidePatch(q, sec, `card.${c}`, true)}), normalizeProfile({...defaultProfile('d'), ...p}));
  const p = hide({}, 'sc', 'status');
  assert.deepEqual([p.statusCard, p.hidden[sec], hiddenIn(p, sec)], [false, ['card.camera', 'card.chores', 'card.todo', 'card.sc'], ['card.camera', 'card.chores', 'card.todo', 'card.sc', 'card.status']]);
  assert.equal(hidePatch(p, sec, 'card.status', false).statusCard, true);
  const html = renderHome(ctx(p));
  assert.doesNotMatch(html, /a-sc|a-status/);
  assert.match(html, /home view own" data-key="home" style="grid-template-columns:minmax\(300px,1fr\) minmax\(420px,1.5fr\)"/, 'its column gives up its space');
  assert.match(renderHome(ctx(p, 'mini')), /a-sc/, 'fixed layouts keep every card');
  const none = hide({}, 'clock', 'agenda', 'people', 'room', 'sc', 'status', 'glance', 'house', 'media');
  for (const h of [renderHome(ctx(none)), renderPhoneHome(ctx(none, 'phone'))]) assert.match(h, /Every card is hidden[\s\S]*set-open/);
  assert.match(homeCardSheet(ctx(), 'sc'), /data-act="hide-item" data-sec="home-cards" data-id="card.sc"/);
  assert.deepEqual(keepHidden('wide', [['clock', 'agenda'], ['room'], ['status', 'sc']], [['agenda', 'clock'], ['room'], ['sc']]), [['agenda', 'clock'], ['room'], ['status', 'sc']]);
  assert.deepEqual(keepHidden('phone', ['glance', 'status', 'sc', 'house', 'agenda'], [['agenda', 'glance', 'sc', 'house']]), ['agenda', 'status', 'glance', 'sc', 'house']);
  const next = planImport(readSettings(exportSettings({...p, statusAuto: false})).file, normalizeProfile(defaultProfile('b')), {entity: () => true, area: () => true, device: () => true}).profile;
  assert.deepEqual([next.hidden, next.statusAuto], [p.hidden, false]);
});
