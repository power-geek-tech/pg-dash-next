// 2.48.0: the Sports page, a card per TeamTracker team like Climate's thermostats, with the Schedule, a game's details and the hold menus.
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {normalizeProfile, enabledPages} from '../src/core/profiles.js';
import {hidePatch} from '../src/core/arrange.js';
import {readGame, pageTeams, scheduleGroups, startsIn, sportsSummary, startWord, whenParts} from '../src/core/sports.js';
import {isLockedAct} from '../src/core/lock.js';
import {renderSports, sportsBlocks, teamSheet, teamMenuSheet} from '../src/ui/sports.js';
import {pageMenuSheet, canAdjust} from '../src/ui/pages.js';
import {arrangeBar} from '../src/ui/arrange.js';
import {homeCardSheet} from '../src/ui/home.js';

const now = new Date(2026, 11, 20, 15, 0);
const s = (state, attributes = {}) => ({state, attributes});
const tt = (state, abbr, more = {}) => s(state, {friendly_name: abbr, sport: 'football', league: 'DFL', team_abbr: abbr, team_name: `${abbr} Team`, opponent_abbr: 'OPP', opponent_name: 'Opponents', team_homeaway: 'home', team_colors: ['#1f6feb', '#fff'], ...more});
const states = {
  'light.den_lamp': s('on', {friendly_name: 'Den Lamp'}),
  'sensor.otters': tt('POST', 'OTT', {team_score: '24', opponent_score: '27', team_winner: false, opponent_winner: true, date: new Date(+now - 864e5).toISOString(), venue: 'Tidewater Park'}),
  'sensor.comets': tt('PRE', 'COM', {team_homeaway: 'away', tv_network: 'DTV', odds: 'COM -3.5', overunder: 44.5, date: new Date(+now + 3 * 36e5 + 20 * 6e4).toISOString()}),
  'sensor.herons': tt('IN', 'HER', {team_score: '21', opponent_score: '17', clock: 'Q3 · 8:42', team_id: '11', opponent_id: '22', possession: '11', last_play: 'A pass for 12 yards.',
    down_distance_text: '2nd & 7', team_win_probability: 0.64, team_record: '9-4', date: new Date(+now - 90 * 6e4).toISOString()}),
  'sensor.bye': tt('BYE', 'BYE'),
  'sensor.not_a_team': s('3', {friendly_name: 'Not a team', team_abbr: 'X'}),
};
const m = buildModel({states, areas: [], devices: [], entities: []});
const ctxOf = (p = {}, more = {}) => ({m, states, p: normalizeProfile({id: 'sp', navV: 5, homeV: 1, ...p}), layout: {name: 'wide'}, now, ...more});

test('the page: on now first, then the next to start, then results; TeamTracker sensors only', () => {
  const ids = pageTeams(states, {}).map(g => g.id);
  assert.deepEqual(ids, ['sensor.herons', 'sensor.comets', 'sensor.otters', 'sensor.bye']);
  const html = renderSports(ctxOf());
  assert.match(html, /<h1>Sports<\/h1><span class="sub">1 on now · Next: Today · 6:20 PM · 4 teams<\/span>/);
  assert.equal((html.match(/class="card sp-card/g) || []).length, 4);
  assert.match(html, /sp-card s-in" data-hold="sensor.herons" data-sec="teams" data-act="team-open"/);
  assert.match(html, /sp-live/);
  assert.match(html, /A pass for 12 yards\./);
  assert.match(html, /sp-ball/, 'the team with the ball');
  assert.match(html, /HER <b class="num">64%<\/b>[\s\S]*<b class="num">36%<\/b> OPP/);
  assert.match(html, /class="card scroll sp-sched"/);
  assert.match(html, /On now[\s\S]*Coming up[\s\S]*Results[\s\S]*Off this week/);
  assert.match(html, /sp-srow s-post" data-act="team-open" data-id="sensor.otters" data-hold="sensor.otters" data-sec="teams"/);
  assert.doesNotMatch(html, /not_a_team/);
});

test('the rest of what TeamTracker gives, read safely', () => {
  const g = readGame('sensor.herons', states['sensor.herons']);
  assert.deepEqual([g.ball, g.down, g.winProb, g.lastPlay], ['team', '2nd & 7', 0.64, 'A pass for 12 yards.']);
  const pct = readGame('sensor.x', tt('IN', 'X', {team_win_probability: 71, possession: '9', team_id: '1', opponent_id: '9'}));
  assert.deepEqual([pct.winProb, pct.ball], [0.71, 'opp']);
  const none = readGame('sensor.y', tt('PRE', 'Y', {possession: null, last_play: 42}));
  assert.deepEqual([none.ball, none.lastPlay, none.odds, none.overUnder], [null, '', '', null]);
  assert.equal(startsIn(readGame('c', states['sensor.comets']), now), 'in 3 h 20 min');
  assert.equal(startsIn({state: 'PRE', at: new Date(+now + 25 * 6e4)}, now), 'in 25 min');
  assert.equal(startsIn({state: 'PRE', at: new Date(+now + 3 * 864e5)}, now), 'in 3 days');
  assert.equal(startsIn({state: 'IN', at: now}, now), '');
  assert.deepEqual(scheduleGroups(pageTeams(states, {})).map(x => x[1]), ['On now', 'Coming up', 'Results', 'Off this week']);
  assert.equal(sportsSummary([], now), '0 teams');
});

test('hiding, renaming and the order this display chose', () => {
  const p = {...hidePatch(normalizeProfile({id: 'sp'}), 'teams', 'sensor.otters', true), aliases: {'sensor.comets': 'Our Comets'}, order: {teams: ['sensor.bye', 'sensor.comets']}};
  const html = renderSports(ctxOf(p));
  assert.doesNotMatch(html, /sensor\.otters/);
  assert.match(html, /<b>Our Comets</, 'your team’s name on its card');
  assert.ok(html.indexOf('spc-sensor.bye') < html.indexOf('spc-sensor.comets') && html.indexOf('spc-sensor.comets') < html.indexOf('spc-sensor.herons'));
  const all = Object.keys(states).filter(k => k.startsWith('sensor.') && k !== 'sensor.not_a_team');
  const none = renderSports(ctxOf({hidden: {teams: all}}));
  assert.match(none, /Every team is hidden on this display[\s\S]*data-act="show-hidden" data-sec="teams"/);
  const empty = renderSports({...ctxOf(), states: {'light.den_lamp': states['light.den_lamp']}});
  assert.match(empty, /No TeamTracker or Wrestling Tracker sensors in Home Assistant[\s\S]*data-v="sports"/);
});

test('the hold menu: the game, then Rename, Move, Home’s card, Hide and settings; locked shows only the game', () => {
  const menu = teamMenuSheet(ctxOf(), {id: 'sensor.comets'});
  for (const act of ['team-open', 'more', 'team-rename', 'page-arrange', 'sports-team', 'hide-item', 'set-open']) assert.match(menu, new RegExp(`data-act="${act}"`), act);
  assert.match(menu, /data-act="hide-item" data-id="sensor.comets" data-sec="teams"/);
  assert.match(menu, /role="switch" aria-checked="true"/);
  const renaming = teamMenuSheet(ctxOf({aliases: {'sensor.comets': 'Ours'}}), {id: 'sensor.comets', renaming: true});
  assert.match(renaming, /data-alias-input value="Ours"/);
  assert.match(renaming, /data-act="alias-reset" data-id="sensor.comets"/);
  const locked = teamMenuSheet(ctxOf({locked: true}), {id: 'sensor.comets'});
  assert.doesNotMatch(locked, /team-rename|hide-item|page-arrange/);
  assert.match(locked, /team-open/);
  assert.ok(isLockedAct('team-rename'));
  assert.equal(teamMenuSheet(ctxOf(), {id: 'sensor.gone'}), '');
});

test('a game’s details: the score large, what’s going on, where to watch, Home’s switch and Home Assistant', () => {
  const live = teamSheet(ctxOf(), 'sensor.herons');
  assert.match(live, /HER Team vs Opponents/);
  assert.match(live, /sp-badge lg/);
  assert.match(live, /Last play/);
  assert.match(live, /data-act="more" data-id="sensor.herons"/);
  const pre = teamSheet(ctxOf(), 'sensor.comets');
  assert.match(pre, /COM Team at Opponents/);
  assert.match(pre, /<span>Line<\/span><b>COM -3.5<\/b>/);
  assert.match(pre, /<span>Over\/under<\/span><b>44.5<\/b>/);
  assert.match(pre, /<span>Kickoff<\/span><b>in 3 h 20 min<\/b>/);
  assert.equal(teamSheet(ctxOf(), 'sensor.gone'), '');
});

test('the page in the navigation, its layout and the page menu', () => {
  assert.ok(enabledPages(normalizeProfile({id: 'a'})).some(([k]) => k === 'sports'));
  assert.ok(normalizeProfile({id: 'a', services: ['rooms'], navV: 4}).services.includes('sports'), 'on once for displays saved before it');
  assert.ok(!normalizeProfile({id: 'a', services: ['rooms'], navV: 5}).services.includes('sports'), 'after that, their choice stands');
  const ctx = ctxOf();
  const {std, items} = sportsBlocks(ctx);
  assert.equal(std.length, 3);
  assert.deepEqual(std[2], ['card.sched']);
  assert.equal(items['sensor.herons'].sec, 'teams');
  assert.ok(canAdjust(ctx, 'sports'));
  assert.match(pageMenuSheet(ctx, 'sports'), /data-act="page-arrange" data-v="sports"/);
  assert.match(arrangeBar({...ctxOf({hidden: {teams: ['sensor.bye']}}), arrange: 'page:sports'}), /Hidden \(1\)/);
  assert.match(homeCardSheet({...ctx, layout: {name: 'wide'}}, 'sports'), /data-act="nav" data-v="sports"/);
});

test('the card as in the concept: logos large and faint behind, the day and time in the middle, what’s next under the line', () => {
  assert.deepEqual(['hockey', 'basketball', 'football', 'baseball', 'cricket', 'curling'].map(sport => startWord({sport})), ['Puck drop', 'Tipoff', 'Kickoff', 'First pitch', 'First ball', 'Starts']);
  const at = d => ({state: 'PRE', at: d});
  assert.deepEqual(whenParts(at(new Date(2026, 11, 20, 19, 0)), now), {day: 'Today', date: '', time: '7:00 PM'});
  assert.deepEqual(whenParts(at(new Date(2026, 11, 21, 19, 0)), now).day, 'Tomorrow');
  assert.deepEqual(whenParts(at(new Date(2026, 11, 25, 13, 0)), now), {day: 'Friday', date: '', time: '1:00 PM'});
  assert.deepEqual(whenParts(at(new Date(2027, 1, 28, 14, 0)), now), {day: 'Sunday', date: 'Feb 28', time: '2:00 PM'});
  assert.equal(startsIn(at(new Date(+now + 21 * 864e5)), now), 'in 3 weeks');
  assert.equal(startsIn(at(new Date(+now + 70 * 864e5)), now), 'in 2 months');
  const logo = 'https://example.invalid/a.png', st = {...states, 'sensor.comets': tt('PRE', 'COM', {sport: 'hockey', team_logo: logo, opponent_logo: logo, venue: 'Ice Hall', location: 'Northtown', odds: 'COM -1.5', overunder: 6.5, tv_network: 'DTV',
    date: new Date(+now + 2 * 864e5).toISOString()})};
  const html = renderSports({...ctxOf(), states: st}), card = html.slice(html.indexOf('spc-sensor.comets'), html.indexOf('</section>', html.indexOf('spc-sensor.comets')));
  assert.match(card, /class="sp-ghost" aria-hidden="true"><img class="g0"[^>]+><img class="g1"/);
  assert.match(card, /sp-badge has-logo/);
  assert.match(card, /<small class="sp-at">vs<\/small><b class="sp-day">Tuesday<\/b><span class="sp-time num">3:00 PM<\/span>/);
  assert.match(card, /<b class="sp-next">Puck drop in 2 days<\/b><span>Ice Hall<\/span><span>Northtown<\/span>/);
  assert.match(card, /<span class="sp-odds">COM -1.5<\/span><span>O\/U: 6.5<\/span><span class="sp-tv">DTV<\/span>/);
  assert.doesNotMatch(renderSports({...ctxOf({sportsLogos: false}), states: st}), /sp-ghost|has-logo/, 'Team logos off: the colored circles, nothing behind');
  assert.match(html, /spc-sensor.otters[\s\S]*?<b class="sp-res-lost">Lost<\/b>/);
});
