// 3.0.0: Settings → Sports switches TeamTracker and Wrestling Tracker off on one display, and Wrestling Tracker 0.5.0's
// broadcast time, viewing guide and Attending in person (DATA_CONTRACT.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeProfile} from '../src/core/profiles.js';
import {allTeams, shownGames, sportsSources} from '../src/core/sports.js';
import {readShow, bellText} from '../src/core/wrestling.js';
import {teamSheet} from '../src/ui/sports.js';

const now = new Date(2026, 11, 21, 15, 0);
const iso = (d, h) => new Date(2026, 11, 21 + d, h).toISOString();
const day = d => { const x = new Date(2026, 11, 21 + d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const raw = {id: 'r1', promotion: 'wwe', promotion_name: 'WWE', name: 'RAW #1753', kind: 'weekly', series: 'RAW', show_key: 'wwe_raw', start: iso(0, 19), time_confirmed: true, date: day(0),
  broadcast_start: iso(0, 20), broadcast_channels: ['Netflix'], broadcast_source: 'https://www.tvmaze.com/episodes/1', watch_provider: 'WWE viewing guide', watch_url: 'https://www.wwe.com/watch',
  venue: 'Capital One Arena', city: 'Washington', venue_time: '7:30 PM ET', venue_status: 'rescheduled', ticket_url: 'https://tickets.example.com/raw', venue_source: 'https://smackdownonyou.example/raw',
  matches: [{title: null, participants: ['A', 'B'], text: 'A vs. B'}], match_count: 1, card_contains_results: false, notes: []};
const common = (role, scope) => ({wrestling_events_schema: 1, role, scope, promotion: scope, spoiler_protection: true, data_stale: false, attribution: 'TheSportsDB'});
const states = {
  'sensor.wrestling_wwe_next_show': {state: 'RAW #1753', attributes: {show: raw, ...common('next_show', 'wwe')}},
  'sensor.wrestling_wwe_upcoming_shows': {state: '1', attributes: {shows: [raw], ...common('upcoming_shows', 'wwe')}},
  'sensor.team_bills': {state: 'PRE', attributes: {team_abbr: 'BUF', team_name: 'Bills', opponent_abbr: 'MIA', opponent_name: 'Dolphins', league: 'NFL', date: iso(1, 13)}},
};

test('both integrations show by default, and either can be switched off on this display', () => {
  const p = normalizeProfile({});
  assert.equal(p.sportsTeamTracker, true); assert.equal(p.sportsWrestling, true);
  const kinds = q => allTeams(states, normalizeProfile(q)).map(g => g.kind === 'show' ? 'wr' : 'tt').sort().join();
  assert.equal(kinds({}), 'tt,wr');
  assert.equal(kinds({sportsWrestling: false}), 'tt');
  assert.equal(kinds({sportsTeamTracker: false}), 'wr');
  assert.equal(kinds({sportsTeamTracker: false, sportsWrestling: false}), '');
  assert.ok(shownGames(states, normalizeProfile({sportsWrestling: false}), now).every(g => g.kind !== 'show'));
  // Settings still knows both exist, so the switches stay to turn them back on.
  assert.deepEqual(sportsSources(states), {teams: true, wrestling: true});
});

test('0.5.0: the broadcast time is the show time; the bell time stays for Attending in person', () => {
  const sh = readShow(raw);
  assert.equal(+sh.at, +new Date(raw.broadcast_start)); assert.equal(sh.airs, true); assert.equal(+sh.bellAt, +new Date(raw.start));
  assert.match(bellText({state: 'PRE', at: sh.at, allDay: false, show: sh}, now), /^Airs in \d+ hours?$/);
  const old = readShow({...raw, broadcast_start: null});
  assert.equal(old.airs, false); assert.match(bellText({state: 'PRE', at: old.at, allDay: false, show: old}, now), /^Bell in/);
  assert.equal(readShow({...raw, card_contains_results: true}).cardHidden, true);
});

test('0.5.0: the show popup has where to watch and Attending in person', () => {
  const ctx = {states, p: normalizeProfile({}), now, layout: {name: 'wide'}};
  const html = teamSheet(ctx, 'sensor.wrestling_wwe_next_show');
  for (const t of ['Where to watch', 'WWE viewing guide', 'Airtime · TVmaze', 'Netflix', 'Attending in person', '7:30 PM ET', 'Rescheduled', 'Tickets', 'Organizer listing']) assert.ok(html.includes(t), t);
  assert.ok(!html.includes('javascript:'));
});

test('Settings → Sports: Install the integration while Wrestling Tracker is missing, gone once it’s there', async () => {
  const {SETTINGS_PAGES} = await import('../src/ui/settings.js');
  const page = st => SETTINGS_PAGES.sports[2]({p: normalizeProfile({}), layout: {name: 'wide', width: 1280, height: 800}, states: st, m: {rooms: {}, entities: {}}});
  const teamsOnly = page({'sensor.team_bills': states['sensor.team_bills']});
  // 4.1.0: the Integrations group says it isn't installed, beside its GitHub page and Marketplace entry
  assert.match(teamsOnly, /<b>Wrestling Tracker<\/b><span>Not installed[\s\S]*?hacs_repository\/\?owner=power-geek-tech&amp;repository=ha-wrestling-tracker&amp;category=integration[^>]*>[\s\S]*?Open in Marketplace/);
  assert.match(page({}), /<b>Wrestling Tracker<\/b><span>Not installed/);
  assert.ok(!page(states).includes('<b>Wrestling Tracker</b><span>Not installed'));
});
