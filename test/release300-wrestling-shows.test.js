// 3.0.0: cards for single wrestling shows (a Raw-only card), show logos and company badges found from Wrestling Tracker's image
// entities by their attributes (DATA_CONTRACT.md 0.4.1), next_by_show for a series the capped list leaves out.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {shownGames, scheduleItems} from '../src/core/sports.js';
import {wrestlingTeams, wrestlingMark, readShow} from '../src/core/wrestling.js';
import {renderSports, sportsGames, teamSheet, teamMenuSheet} from '../src/ui/sports.js';
import {renderDeep as renderSettings} from './settings-pages.js';   // 4.1.0: a section and its pages
import {hiddenSheet} from '../src/ui/arrange.js';
import {isLockedAct} from '../src/core/lock.js';

const now = new Date(2026, 11, 21, 15, 0);
const day = d => { const x = new Date(2026, 11, 21 + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const show = (id, name, d, h, more = {}) => ({id, promotion: 'wwe', promotion_name: 'WWE', name, kind: 'weekly', series: name.split(' #')[0], start: h == null ? null : new Date(2026, 11, 21 + d, h).toISOString(),
  date: day(d), time_confirmed: h != null, all_day: h == null, live_estimated: false, venue: 'Arena', city: 'Town', country: 'United States', image: null, image_medium: null,
  promotion_logo: 'https://r2.thesportsdb.com/badge/wwe.png', show_logo: null, show_logo_local: null, url: null, postponed: false, card_hidden_spoiler: false, matches: [], match_count: 0, notes: [], ...more});
const raw = show('r1', 'RAW #1753', 0, 20, {show_key: 'wwe_raw', show_accent: '#e11d2e', show_logo_local: '/wrestling_events_static/logos/wwe_raw.png',
  matches: [{title: 'Main Event', participants: ['A', 'B'], text: 'A vs. B'}], match_count: 1, result: 'A won', video: 'https://youtu.be/x'});
const raw2 = show('r2', 'RAW #1754', 7, 20, {show_key: 'wwe_raw', show_accent: '#e11d2e'});
const sd = show('s1', 'SmackDown #1320', 4, null, {show_key: 'wwe_smackdown', show_accent: '#1d4ed8', show_logo: 'https://commons.wikimedia.org/sd.svg'});
// NXT's next episode is past the capped list: only next_by_show has it.
const nxt = show('n1', 'NXT #870', 8, 20, {show_key: 'wwe_nxt', show_accent: '#d4d4d8'});
const common = (role, scope, more = {}) => ({wrestling_events_schema: 1, role, scope, promotion: scope === 'all' ? null : scope, spoiler_protection: false, data_stale: false, attribution: 'TheSportsDB', ...more});
const s = (state, attributes) => ({state, attributes});
const RAW_PIC = '/api/image_proxy/image.my_monday_show?token=abc123', WWE_PIC = '/api/image_proxy/image.renamed_company?token=def456', AAA_PIC = '/api/image_proxy/image.aaa_badge_x?token=0f0f';
const states = {
  'sensor.wrestling_wwe_next_show': s('RAW #1753', {show: raw, ...common('next_show', 'wwe')}),
  'sensor.wrestling_wwe_upcoming_shows': s('3', {shows: [raw, sd, raw2], next_by_show: {wwe_nxt: nxt}, ...common('upcoming_shows', 'wwe')}),
  'sensor.wrestling_aaa_next_show': s('unknown', {show: null, promotion_name: 'AAA', ...common('next_show', 'aaa')}),
  // renamed image entities: found by role, promotion and show_key, never by their ids
  'image.renamed_company': s('2026-12-21', {entity_picture: WWE_PIC, friendly_name: 'WWE Company Logo', ...common('promotion_logo', 'wwe')}),
  'image.my_monday_show': s('2026-12-21', {entity_picture: RAW_PIC, friendly_name: 'WWE Raw Logo', show_key: 'wwe_raw', ...common('show_logo', 'wwe')}),
  'image.aaa_badge_x': s('2026-12-21', {entity_picture: AAA_PIC, ...common('promotion_logo', 'aaa')}),
  'image.wwe_evolve': s('2026-12-21', {entity_picture: 'javascript:alert(1)', friendly_name: 'WWE Evolve Logo', show_key: 'wwe_evolve', ...common('show_logo', 'wwe')}),
};
const m = buildModel({states, areas: [], devices: [], entities: []});
const ctxOf = (p = {}, more = {}) => ({m, states, p: normalizeProfile({id: 'wr', navV: 5, homeV: 1, ...p}), layout: {name: 'wide'}, now, ...more});

test('a Raw-only card beside a separate SmackDown card, with the promotion card kept', () => {
  const p = {wrShows: ['wwe_raw', 'wwe_smackdown']}, teams = wrestlingTeams(states, p);
  assert.deepEqual(teams.map(g => g.id), ['sensor.wrestling_wwe_next_show', 'sensor.wrestling_aaa_next_show', 'wrestling_show.wwe_raw', 'wrestling_show.wwe_smackdown']);
  const rawCard = teams[2], sdCard = teams[3];
  assert.deepEqual(rawCard.shows.map(x => x.id), ['r1', 'r2']);   // only Raw: no NXT, no SmackDown
  assert.equal(rawCard.show.name, 'RAW #1753');
  assert.equal(rawCard.entity, 'sensor.wrestling_wwe_next_show');
  assert.deepEqual(sdCard.shows.map(x => x.id), ['s1']);
  // each looks its own: its logo and accent; the company badge stays the team's
  assert.equal(wrestlingMark(rawCard).logo, RAW_PIC);   // the image entity first, ahead of show_logo_local
  assert.equal(wrestlingMark(rawCard).color, '#e11d2e');
  assert.equal(wrestlingMark(sdCard).logo, 'https://commons.wikimedia.org/sd.svg');
  assert.equal(wrestlingMark(sdCard).color, '#1d4ed8');
  assert.equal(rawCard.team.logo, WWE_PIC);
  const html = renderSports(ctxOf(p));
  assert.ok(html.includes('data-id="wrestling_show.wwe_raw"') && html.includes('data-id="wrestling_show.wwe_smackdown"'));
  assert.ok(html.includes(`src="${RAW_PIC}"`) && html.includes(`class="wr-promo-mark" src="${WWE_PIC}"`));
  assert.ok(html.includes('--tc:#1d4ed8'));
  assert.match(html, /Time TBA/);   // SmackDown's untimed episode
  // the Schedule lists each show once though two cards hold it
  assert.equal(scheduleItems(teams).filter(g => g.show?.id === 'r1').length, 1);
  // Home: Raw once, from either card
  assert.equal(shownGames(states, normalizeProfile({id: 'x', ...p}), now).filter(g => g.show?.id === 'r1').length, 1);
  // with the promotion card off Home, the Raw card still brings Raw there
  assert.ok(shownGames(states, normalizeProfile({id: 'x', ...p, sportsOff: ['sensor.wrestling_wwe_next_show']}), now).some(g => g.id === 'wrestling_show.wwe_raw'));
});

test('next_by_show: a series past the capped list still gets its card', () => {
  const [g] = wrestlingTeams(states, {wrShows: ['wwe_nxt']}).filter(x => x.showKey);
  assert.equal(g.show.id, 'n1');
  assert.equal(g.showLabel, 'NXT');
  assert.ok(!wrestlingTeams(states)[0].shows.some(x => x.id === 'n1'));   // the promotion card keeps the capped list
});

test('a promotion with no shows keeps its company logo; a show with no logo uses the company badge', () => {
  const aaa = wrestlingTeams(states).find(g => g.promo === 'aaa');
  assert.equal(aaa.state, 'NONE');
  assert.equal(aaa.team.logo, AAA_PIC);
  assert.ok(renderSports(ctxOf()).includes(`src="${AAA_PIC}"`));
  const plain = readShow(show('x', 'Main Event #5', 2, 20, {show_key: 'wwe_main_event'}));
  const g = {team: {abbr: 'WWE', logo: WWE_PIC, color: '#e11d2e'}, show: plain};
  assert.equal(wrestlingMark(g).logo, WWE_PIC);
  // a show card with nothing scheduled: its logo image (an unsafe one is never drawn) and the promotion's name
  const evolve = wrestlingTeams(states, {wrShows: ['wwe_evolve']}).find(x => x.showKey);
  assert.equal(evolve.state, 'NONE');
  assert.equal(evolve.showLabel, 'Evolve');
  assert.ok(!renderSports(ctxOf({wrShows: ['wwe_evolve']})).includes('javascript:'));
});

test('a renamed company or show image entity still renders, and older integrations keep working', () => {
  const moved = Object.fromEntries(Object.entries(states).map(([k, v]) => [k.replace('image.renamed_company', 'image.totally_new').replace('image.my_monday_show', 'image.zzz'),
    v.attributes.entity_picture ? {...v, attributes: {...v.attributes, entity_picture: v.attributes.entity_picture.replace('renamed_company', 'totally_new').replace('my_monday_show', 'zzz')}} : v]));
  const g = wrestlingTeams(moved, {wrShows: ['wwe_raw']}).find(x => x.showKey);
  assert.equal(g.team.logo, '/api/image_proxy/image.totally_new?token=def456');
  assert.equal(wrestlingMark(g).logo, '/api/image_proxy/image.zzz?token=abc123');
  // without image entities: show_logo_local, then show_logo, then the promotion's badge
  const noImages = Object.fromEntries(Object.entries(states).filter(([k]) => !k.startsWith('image.')));
  assert.equal(wrestlingMark(wrestlingTeams(noImages, {wrShows: ['wwe_raw']}).find(x => x.showKey)).logo, '/wrestling_events_static/logos/wwe_raw.png');
  // 0.2-era shows: no show_key, no next_by_show: a key from the series, and a card still works
  const old = {...noImages, 'sensor.wrestling_wwe_upcoming_shows': s('2', {shows: [raw, sd].map(({show_key, show_accent, show_logo, show_logo_local, ...o}) => o), ...common('upcoming_shows', 'wwe')}),
    'sensor.wrestling_wwe_next_show': s('RAW', {show: (({show_key, ...o}) => o)(raw), ...common('next_show', 'wwe')})};
  const w = wrestlingTeams(old)[0];
  assert.deepEqual(w.catalog.map(c => c.key), ['wwe_raw', 'wwe_smackdown']);
  const oldSpecial = readShow((({show_key, ...o}) => o)(show('p', 'Royal Rumble', 9, 19, {kind: 'special', series: 'Royal Rumble'})));
  assert.equal(oldSpecial.key, null);   // a one-off special is no show to follow
  assert.equal(readShow(show('q', 'Royal Rumble', 9, 19, {kind: 'special', show_key: null})).key, null);
  assert.deepEqual(wrestlingTeams(old, {wrShows: ['wwe_raw']}).find(x => x.showKey).shows.map(x => x.id), ['r1']);
});

test('Team logos off hides the show logo and the company badge', () => {
  const html = renderSports(ctxOf({wrShows: ['wwe_raw', 'wwe_smackdown'], sportsLogos: false}));
  for (const src of [RAW_PIC, WWE_PIC, AAA_PIC, '/wrestling_events_static/', 'commons.wikimedia.org']) assert.ok(!html.includes(src), src);
  assert.ok(html.includes('<b>RAW</b>') || html.includes('>RAW<'));   // its short name on its color, distinct from WWE's
});

test('results stay hidden until Show results is pressed, on a show card too', () => {
  const ctx = ctxOf({wrShows: ['wwe_raw']});
  const closed = teamSheet(ctx, 'wrestling_show.wwe_raw', {});
  assert.ok(closed.includes('data-act="show-reveal"') && !closed.includes('A won') && !closed.includes('youtu.be'));
  assert.ok(!renderSports(ctx).includes('A won'));
  const open = teamSheet(ctx, 'wrestling_show.wwe_raw', {reveal: true});
  assert.ok(open.includes('A won') && open.includes('youtu.be'));
  assert.ok(closed.includes('data-act="more" data-id="sensor.wrestling_wwe_next_show"'));   // its sensor in Home Assistant
  // with spoiler protection on, nothing to reveal at all
  const prot = Object.fromEntries(Object.entries(states).map(([k, v]) => [k, k.startsWith('sensor.') ? {...v, attributes: {...v.attributes, spoiler_protection: true}} : v]));
  assert.ok(!teamSheet({...ctx, states: prot}, 'wrestling_show.wwe_raw', {reveal: true}).includes('A won'));
});

test('the show selector: the promotion menu and Settings → Sports, saved, locked and named when hidden', () => {
  const menu = teamMenuSheet(ctxOf(), {id: 'sensor.wrestling_wwe_next_show'});
  assert.match(menu, /Cards for each show/);
  for (const k of ['wwe_raw', 'wwe_smackdown', 'wwe_nxt', 'wwe_evolve']) assert.ok(menu.includes(`data-act="wr-show-card" data-v="${k}"`), k);
  const own = teamMenuSheet(ctxOf({wrShows: ['wwe_raw']}), {id: 'wrestling_show.wwe_raw'});
  assert.match(own, /data-act="wr-show-card" data-v="wwe_raw" data-key="wrs-wwe_raw" role="switch" aria-checked="true"/);
  assert.ok(!teamMenuSheet(ctxOf({locked: true}), {id: 'sensor.wrestling_wwe_next_show'}).includes('wr-show-card'));
  assert.ok(isLockedAct('wr-show-card'));
  const set = renderSettings({...ctxOf(), section: 'sports', version: '9.9.9'});
  assert.match(set, /Wrestling show cards/);
  assert.match(set, /data-act="wr-show-card" data-v="wwe_raw"/);
  assert.deepEqual(normalizeProfile({id: 'x', wrShows: ['wwe_raw', 'wwe_raw', 'BAD key', 7]}).wrShows, ['wwe_raw']);
  assert.ok(hiddenSheet(ctxOf({wrShows: ['wwe_raw'], hidden: {teams: ['wrestling_show.wwe_raw']}}), 'teams').includes('WWE RAW'));
});

test('an existing promotion-wide layout is unchanged, and show cards join it after the saved order', () => {
  const saved = {order: {teams: ['sensor.wrestling_aaa_next_show', 'sensor.wrestling_wwe_next_show']}, aliases: {'sensor.wrestling_wwe_next_show': 'Wrestling'}};
  const before = renderSports(ctxOf(saved));
  const ids = q => sportsGames(ctxOf(q)).map(g => g.id);
  assert.deepEqual(ids(saved), ['sensor.wrestling_aaa_next_show', 'sensor.wrestling_wwe_next_show']);
  assert.match(before, /Wrestling/);
  assert.ok(!before.includes('wrestling_show.'));
  // normalizing an older profile adds no show cards
  assert.deepEqual(normalizeProfile({id: 'old', ...saved}).wrShows || [], []);
  const after = ids({...saved, wrShows: ['wwe_raw']});
  assert.deepEqual(after, ['sensor.wrestling_aaa_next_show', 'sensor.wrestling_wwe_next_show', 'wrestling_show.wwe_raw']);
});
