// 2.49.0: pro wrestling from the Wrestling Tracker integration (its docs/DATA_CONTRACT.md, schema 1) on the Sports page and Home.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile} from '../src/core/profiles.js';
import {allTeams, shownGames, scheduleGroups, gameStatus, sportsSummary} from '../src/core/sports.js';
import {isWrestling, readShow, wrestlingTeams, wrestlingStatus, bellText} from '../src/core/wrestling.js';
import {renderSports, teamSheet, teamMenuSheet} from '../src/ui/sports.js';
import {sportsCard} from '../src/ui/home.js';
import {renderDeep as renderSettings} from './settings-pages.js';   // 4.1.0: a section and its pages

const now = new Date(2026, 11, 21, 15, 0);
const day = d => { const x = new Date(2026, 11, 21 + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const show = (id, name, d, h, more = {}) => ({id, promotion: 'wwe', promotion_name: 'WWE', name, kind: 'weekly', series: name.split(' #')[0], start: h == null ? null : new Date(2026, 11, 21 + d, h).toISOString(),
  date: day(d), time_confirmed: h != null, all_day: h == null, live_estimated: false, venue: 'Capital One Arena', city: 'Washington', country: 'United States',
  image: null, image_medium: null, promotion_logo: 'https://r2.thesportsdb.com/images/media/league/badge/x.png', url: 'https://www.thesportsdb.com/event/1', postponed: false,
  card_hidden_spoiler: false, matches: [], match_count: 0, notes: [], ...more});
const raw = show('1', 'RAW #1753', 0, null);
const nxt = show('2', 'NXT #869', 1, 20, {matches: [{title: 'NXT Title Match', participants: ['Grayson Waller (c)', 'Mason Rook'], text: 'Grayson Waller (c) vs. Mason Rook'},
  {title: null, participants: ['A', 'B'], text: 'A vs. B'}, {title: null, participants: ['C', 'D'], text: 'C vs. D'}, {title: null, participants: ['E', 'F'], text: 'E vs. F'}], match_count: 4});
const ple = show('3', 'Royal Rumble', 12, 19, {kind: 'special', image_medium: 'javascript:alert(1)', result: 'Spoiler!', video: 'https://youtu.be/x'});
const common = (role, scope, more = {}) => ({wrestling_events_schema: 1, role, scope, promotion: scope === 'all' ? null : scope, spoiler_protection: true, data_stale: false,
  attribution: 'Data provided by TheSportsDB (https://www.thesportsdb.com)', ...more});
const s = (state, attributes) => ({state, attributes});
const states = {
  'sensor.wrestling_wwe_next_show': s('RAW #1753', {friendly_name: 'Wrestling WWE Next show', show: raw, ...common('next_show', 'wwe')}),
  'sensor.wrestling_wwe_next_show_start': s('unknown', {time_confirmed: false, ...common('next_show_start', 'wwe')}),
  'sensor.wrestling_wwe_upcoming_shows': s('3', {shows: [raw, nxt, ple], ...common('upcoming_shows', 'wwe')}),
  'sensor.wrestling_aaa_next_show': s('unknown', {show: null, ...common('next_show', 'aaa')}),
  'sensor.wrestling_events_next_show': s('RAW #1753', {show: raw, ...common('next_show', 'all')}),
  'sensor.wrestling_events_data_status': s('rate_limited', {last_error: 'HTTP 429', ...common('status', 'all')}),
  'sensor.renamed_by_someone': s('x', {role: 'next_show'}),
};
const m = buildModel({states, areas: [], devices: [], entities: []});
const ctxOf = (p = {}, more = {}) => ({m, states, p: normalizeProfile({id: 'wr', navV: 5, homeV: 1, ...p}), layout: {name: 'wide'}, now, ...more});

test('the sensors are found by their schema attribute, one team per promotion, never the combined one twice', () => {
  assert.ok(isWrestling('sensor.anything', states['sensor.wrestling_wwe_next_show']));
  assert.ok(!isWrestling('sensor.renamed_by_someone', states['sensor.renamed_by_someone']));
  const teams = wrestlingTeams(states);
  assert.deepEqual(teams.map(g => g.id), ['sensor.wrestling_wwe_next_show', 'sensor.wrestling_aaa_next_show']);
  const [wwe, aaa] = teams;
  assert.equal(wwe.kind, 'show');
  assert.equal(wwe.team.name, 'WWE');
  assert.equal(wwe.team.color, '#e11d2e');
  assert.equal(wwe.state, 'PRE');
  assert.equal(wwe.shows.length, 3);
  assert.equal(aaa.state, 'NONE');
  assert.deepEqual(allTeams(states).map(g => g.id), teams.map(g => g.id));
  const only = Object.fromEntries(Object.entries(states).filter(([k]) => k.startsWith('sensor.wrestling_events')));
  assert.deepEqual(wrestlingTeams(only).map(g => g.id), ['sensor.wrestling_events_next_show'], 'the combined sensor when there is no other');
});

test('a show: the day only until the bell time is announced, no unsafe pictures, results only without spoiler protection', () => {
  const r = readShow(raw);
  assert.ok(r.allDay);
  assert.equal(+r.at, +new Date(2026, 11, 21));
  const p = readShow(ple);
  assert.equal(p.image, null, 'never a javascript: address');
  assert.equal(p.result, '');
  assert.equal(readShow(ple, false).result, 'Spoiler!');
  const [wwe] = wrestlingTeams(states);
  assert.equal(gameStatus(wwe, now), 'Today · time TBA');
  assert.equal(bellText(wwe, now), 'Bell time not announced yet');
  assert.equal(bellText({...wwe, at: new Date(2026, 11, 22, 20), allDay: false}, now), 'Bell tomorrow');
  assert.equal(bellText({...wwe, at: new Date(2026, 11, 21, 15, 45), allDay: false}, now), 'Bell in 45 min');
  assert.equal(bellText({...wwe, at: new Date(2026, 11, 24, 20), allDay: false}, now), 'Bell in 3 days');
});

test('the Sports page: a card per promotion with its matches, the Schedule lists each show, the details and the menu', () => {
  const html = renderSports(ctxOf());
  assert.match(html, /<span class="sub">Next: Today · time TBA · 2 promotions<\/span>/);
  assert.equal((html.match(/class="card sp-card wr-card/g) || []).length, 2);
  assert.match(html, /RAW #1753[\s\S]*Weekly TV[\s\S]*Bell time not announced yet[\s\S]*Capital One Arena[\s\S]*Card not announced yet/);
  assert.match(html, /data-act="team-open" data-id="sensor.wrestling_wwe_next_show" data-show="2"/, 'each show in the Schedule');
  assert.match(html, /Your promotions/);
  const groups = scheduleGroups(allTeams(states));
  assert.deepEqual(groups.find(g => g[0] === 'PRE')[2].map(g => g.show.name), ['RAW #1753', 'NXT #869', 'Royal Rumble']);
  const sheet = teamSheet(ctxOf(), 'sensor.wrestling_wwe_next_show', {show: '2'});
  assert.match(sheet, /<h2>NXT #869<\/h2>/);
  assert.match(sheet, /NXT Title Match[\s\S]*Grayson Waller \(c\) <i>vs<\/i> Mason Rook[\s\S]*E <i>vs<\/i> F/, 'every match in the details');
  assert.match(sheet, /Also coming up[\s\S]*RAW #1753[\s\S]*Royal Rumble/);
  assert.match(sheet, /Data provided by TheSportsDB/);
  assert.doesNotMatch(sheet, /Show results|Spoiler!/);
  assert.match(teamMenuSheet(ctxOf(), {id: 'sensor.wrestling_wwe_next_show'}), /Show details<span>RAW #1753 · Today · time TBA/);
});

test('results stay hidden until Show results is pressed, and only with spoiler protection off', () => {
  const open = {...states, 'sensor.wrestling_wwe_next_show': s('Royal Rumble', {show: ple, ...common('next_show', 'wwe', {spoiler_protection: false})})};
  const ctx = {...ctxOf(), states: open};
  const shut = teamSheet(ctx, 'sensor.wrestling_wwe_next_show', {});
  assert.match(shut, /data-act="show-reveal"/);
  assert.doesNotMatch(shut, /Spoiler!/);
  assert.match(teamSheet(ctx, 'sensor.wrestling_wwe_next_show', {reveal: true}), /Spoiler![\s\S]*Highlights/);
});

test('Home: the next show of each promotion, switched off per promotion, and its status in Settings', () => {
  const games = shownGames(states, {});
  assert.deepEqual(games.map(g => g.id), ['sensor.wrestling_wwe_next_show'], 'a promotion with nothing coming up stays off Home');
  assert.match(sportsCard(ctxOf()), /wr-row[\s\S]*RAW #1753[\s\S]*Today · time TBA<em>WWE<\/em>/);
  assert.equal(shownGames(states, {sportsOff: ['sensor.wrestling_wwe_next_show']}).length, 0);
  assert.equal(sportsSummary(allTeams(states), now), 'Next: Today · time TBA · 2 promotions');
  const set = renderSettings({...ctxOf(), section: 'sports', version: '9.9.9'});
  assert.match(set, /Wrestling Tracker:<\/b> TheSportsDB asked it to slow down[\s\S]*HTTP 429/);
  assert.match(set, /data-act="sports-team" data-v="sensor.wrestling_wwe_next_show"/);
  assert.deepEqual(wrestlingStatus(states), {state: 'rate_limited', error: 'HTTP 429'});
});

test('show art and color are separate from company badges, including an empty schedule', () => {
  const rawLogo = '/wrestling_events_static/logos/wwe_raw.png';
  const companyLogo = '/api/image_proxy/image.renamed_wwe_brand?token=abc123';
  const aaaLogo = 'https://r2.thesportsdb.com/images/media/league/badge/aaa.png';
  const nxtLogo = '/api/image_proxy/image.renamed_nxt?token=def456';
  const branded = {...states,
    'sensor.wrestling_wwe_next_show': s('RAW #1753', common('next_show', 'wwe', {show: {...raw, show_key: 'wwe_raw', show_logo_local: rawLogo, show_accent: '#e11d2e'}})),
    'sensor.wrestling_wwe_upcoming_shows': s('2', common('upcoming_shows', 'wwe', {shows: [raw, {...nxt, show_key: 'wwe_nxt', show_accent: '#d4d4d8'}]})),
    'sensor.wrestling_aaa_next_show': s('unknown', common('next_show', 'aaa', {show: null, promotion_logo: aaaLogo})),
    'image.renamed_brand': s('available', common('promotion_logo', 'wwe', {entity_picture: companyLogo})),
    'image.renamed_show': s('available', common('show_logo', 'wwe', {show_key: 'wwe_nxt', entity_picture: nxtLogo})),
  };
  const ctx = ctxOf({}, {states: branded});
  const [wwe, aaa] = wrestlingTeams(branded);
  assert.equal(wwe.team.logo, companyLogo);
  assert.equal(wwe.show.showLogo, rawLogo);
  assert.equal(aaa.team.logo, aaaLogo);
  const html = renderSports(ctx);
  assert.ok(html.includes(`src="${rawLogo}"`));
  assert.ok(html.includes(`class="wr-promo-mark" src="${companyLogo}"`));
  assert.ok(html.includes(`src="${aaaLogo}"`));
  const sheet = teamSheet(ctx, 'sensor.wrestling_wwe_next_show', {show: '2'});
  assert.ok(sheet.includes(`src="${nxtLogo}"`));
  assert.ok(sheet.includes('style="--tc:#d4d4d8"'));
  const hidden = renderSports(ctxOf({sportsLogos: false}, {states: branded}));
  assert.ok(!hidden.includes(rawLogo) && !hidden.includes(companyLogo));
  assert.equal(readShow({...raw, show_logo_local: '//other.example/x', show_accent: 'red; color:blue'}).showLogo, null);
  assert.equal(readShow({...raw, show_accent: 'red; color:blue'}).accent, null);
});
