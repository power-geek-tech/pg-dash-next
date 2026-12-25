import {timeText, usDate} from './time.js';
import {wrestlingTeams, showGame} from './wrestling.js';
import {zDate, zDay, zMonth, zYear} from './zone.js';

// Sports scores on Home (2.42.0): your teams' games, read from the TeamTracker integration's sensors
// (https://github.com/vasqued2/ha-teamtracker). PG Dash only reads them: it installs nothing and asks no one else for
// scores, and with no TeamTracker sensors there's no card. Each sensor follows one team; its state is PRE (a game is
// coming), IN (on now), POST (just played), BYE or NOT_FOUND, and its attributes carry the teams, scores and clock.

/** Is this a TeamTracker sensor? It's known by its attributes, which no other integration has together. */
export const isTeamTracker = (id, s) => id.startsWith('sensor.') && !!s?.attributes && typeof s.attributes.team_abbr === 'string' && 'opponent_abbr' in s.attributes && 'league' in s.attributes;

const spNum = v => (v === null || v === undefined || v === '' || Number.isNaN(+v) ? null : +v);
const spColor = v => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : null);
/** A logo is only drawn from a web address, never anything that could run. */
const spLogo = v => (typeof v === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : null);
function spSide(a, k) {
  const colors = Array.isArray(a[`${k}_colors`]) ? a[`${k}_colors`] : [];
  return {abbr: String(a[`${k}_abbr`] || '').slice(0, 6) || '?', name: String(a[`${k}_name`] || a[`${k}_abbr`] || ''), logo: spLogo(a[`${k}_logo`]), color: spColor(colors[0]),
    score: spNum(a[`${k}_score`]), winner: a[`${k}_winner`] === true, record: typeof a[`${k}_record`] === 'string' ? a[`${k}_record`] : '', rank: spNum(a[`${k}_rank`])};
}

/** One sensor as a game: {id, state, league, team, opp, home, at, clock, tv, venue, name}. */
export function readGame(id, s) {
  const a = s.attributes, at = a.date ? new Date(a.date) : null;
  return {id, state: ['PRE', 'IN', 'POST', 'BYE'].includes(s.state) ? s.state : 'NONE', league: String(a.league || ''), sport: String(a.sport || ''),
    team: spSide(a, 'team'), opp: spSide(a, 'opponent'), home: a.team_homeaway !== 'away', at: at && !Number.isNaN(+at) ? at : null,
    clock: typeof a.clock === 'string' ? a.clock : '', tv: typeof a.tv_network === 'string' ? a.tv_network : '', venue: typeof a.venue === 'string' ? a.venue : '',
    name: String(a.friendly_name || a.team_name || a.team_abbr), ...gameExtras(a)};
}

const spText = (v, n = 160) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : '');
const spProb = v => { const n = spNum(v); return n == null ? null : Math.max(0, Math.min(1, n > 1 ? n / 100 : n)); };
/**
 * The rest of what TeamTracker tells about a game, for the Sports page (2.48.0): who has the ball, the last play, the down and
 * distance, each side's chance of winning, the betting line, the stadium's town and the event's name. Each is empty when not given.
 */
function gameExtras(a) {
  const pos = a.possession == null ? '' : String(a.possession);
  return {ball: !pos ? null : pos === String(a.team_id ?? '\u0000') ? 'team' : pos === String(a.opponent_id ?? '\u0000') ? 'opp' : null,
    lastPlay: spText(a.last_play, 220), down: spText(a.down_distance_text, 60), odds: spText(a.odds, 40), overUnder: spNum(a.overunder),
    winProb: spProb(a.team_win_probability), oppProb: spProb(a.opponent_win_probability), location: spText(a.location, 80), event: spText(a.event_name, 80),
    period: spNum(a.quarter), timeouts: [spNum(a.team_timeouts), spNum(a.opponent_timeouts)], kickoffIn: spText(a.kickoff_in, 40)};
}

const spSameDay = (a, b) => zYear(a) === zYear(b) && zMonth(a) === zMonth(b) && zDay(a) === zDay(b);
/** Game day: on now, starting today, or started in the last 16 hours (so it ended in about the last 12). */
export const gameDay = (g, now) => g.state === 'IN' || (g.state === 'PRE' && !!g.at && spSameDay(g.at, now)) || (g.state === 'POST' && (!g.at || +now - +g.at < 12 * 36e5 + 4 * 36e5));

/**
 * Every TeamTracker sensor Home Assistant has, as games, in the order they were found (for Settings), then each wrestling
 * promotion the Wrestling Tracker integration follows, as a game whose `kind` is 'show' (src/core/wrestling.js, 2.49.0).
 */
const ttSeen = new WeakMap();   // states → its TeamTracker sensors (3.1.1): looked for several times on every redraw, among thousands of entities
const ttFound = states => {
  if (!states) return [];
  let v = ttSeen.get(states);
  if (!v) ttSeen.set(states, v = Object.entries(states).filter(([id, s]) => isTeamTracker(id, s)));
  return v;
};

export function allTeams(states, p = {}) {
  return [...(p.sportsTeamTracker === false ? [] : ttFound(states).map(([id, s]) => readGame(id, s))),
    ...(p.sportsWrestling === false ? [] : wrestlingTeams(states, p))];
}

/** Which of the two integrations Home Assistant has, whatever this display shows (3.0.0: Settings → Sports switches each off). */
export function sportsSources(states) {
  return {teams: ttFound(states).length > 0, wrestling: wrestlingTeams(states).length > 0};
}

const SP_RANK = {IN: 0, PRE: 1, POST: 2, BYE: 3, NONE: 4};
/**
 * The games Home shows: teams switched off in Settings are left out, and so is a team with nothing scheduled.
 * On now first, then the next to start, then the latest results. With `sportsWhen` 'gameday', only what's on today.
 */
export function shownGames(states, p, now = new Date()) {
  const off = new Set(p.sportsOff || []);
  const seen = new Set();   // a show that both its promotion's row and a show card would list is there once (3.0.0)
  return allTeams(states, p).filter(g => !off.has(g.id) && g.state !== 'NONE' && (p.sportsWhen !== 'gameday' || gameDay(g, now)))
    .sort((a, b) => SP_RANK[a.state] - SP_RANK[b.state] || (a.state === 'POST' ? +(b.at || 0) - +(a.at || 0) : +(a.at || 0) - +(b.at || 0)))
    .filter(g => !g.show || (!seen.has(g.show.id) && seen.add(g.show.id)));
}

/** How a game stands, in a few words: the clock while it's on, when it starts, or how it ended. */
export function gameStatus(g, now, {use24 = false} = {}) {
  if (g.state === 'IN') return g.clock || 'On now';
  if (g.state === 'BYE') return 'Bye week';
  if (g.state === 'POST') {
    const t = g.team.score, o = g.opp.score, res = g.team.winner ? 'Won' : g.opp.winner ? 'Lost' : t != null && o != null && t === o ? 'Tied' : '';
    return ['Final', res].filter(Boolean).join(' · ');
  }
  if (g.state === 'NONE') return 'Nothing scheduled';
  if (!g.at) return 'Coming up';
  const time = g.allDay ? 'time TBA' : timeText(g.at, use24);
  const days = Math.round((zDate(zYear(g.at), zMonth(g.at), zDay(g.at)) - zDate(zYear(now), zMonth(now), zDay(now))) / 864e5);
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days > 1 && days < 7 ? usDate(g.at, {weekday: 'long'}) : usDate(g.at, {weekday: 'short', month: 'short', day: 'numeric'});
  return `${day} · ${time}`;
}

/**
 * The Sports page's teams (2.48.0): every TeamTracker team, hidden ones left out, in this display's order once it has one; until then
 * the games on now first, then the next to start, then the latest results, and teams with nothing scheduled last.
 */
export function pageTeams(states, p = {}, arrange = (sec, ids) => ids) {
  const games = allTeams(states, p).sort((a, b) => SP_RANK[a.state] - SP_RANK[b.state] || (a.state === 'POST' ? +(b.at || 0) - +(a.at || 0) : +(a.at || 0) - +(b.at || 0)));
  const by = new Map(games.map(g => [g.id, g]));
  return arrange('teams', games.map(g => g.id)).map(id => by.get(id)).filter(Boolean);
}

/** The Schedule card's groups, by when: on now, coming up (soonest first) and results (latest first). Byes and teams with nothing say so last. */
export function scheduleGroups(games) {
  games = scheduleItems(games);
  const of = st => games.filter(g => g.state === st);
  return [['IN', 'On now', of('IN')], ['PRE', 'Coming up', of('PRE').sort((a, b) => +(a.at || 0) - +(b.at || 0))],
    ['POST', 'Results', of('POST').sort((a, b) => +(b.at || 0) - +(a.at || 0))], ['BYE', 'Off this week', games.filter(g => g.state === 'BYE' || g.state === 'NONE')]].filter(x => x[2].length);
}

/** The Schedule's rows: a game each, and for a wrestling promotion each of its upcoming shows (at most 6), as games of their own. */
export const scheduleItems = games => { const seen = new Set();   // a show on its promotion's card and a show card is one row (3.0.0)
  return games.flatMap(g => (g.kind === 'show' && g.shows.length ? g.shows.slice(0, 6).filter(sh => !seen.has(sh.id) && seen.add(sh.id)).map(sh => showGame(g, sh)) : [g])); };

/** How long until a game starts, in a few words: "in 45 min", "in 3 h 10 min", "in 2 days". Empty once it's started or unknown. */
export function startsIn(g, now) {
  if (g.state !== 'PRE' || !g.at) return '';
  if (g.allDay) { const d = Math.round((zDate(zYear(g.at), zMonth(g.at), zDay(g.at)) - zDate(zYear(now), zMonth(now), zDay(now))) / 864e5); return d <= 0 ? '' : d === 1 ? 'tomorrow' : `in ${d} days`; }
  const min = Math.round((+g.at - +now) / 6e4);
  if (min <= 0) return 'Starting';
  if (min < 60) return `in ${min} min`;
  if (min < 24 * 60) { const h = Math.floor(min / 60), m = min % 60; return `in ${h} h${m && h < 10 ? ` ${m} min` : ''}`; }
  const days = Math.round(min / 1440);
  return days < 14 ? `in ${days} days` : days < 60 ? `in ${Math.round(days / 7)} weeks` : `in ${Math.round(days / 30.4)} months`;
}

const SP_START_WORDS = {hockey: 'Puck drop', basketball: 'Tipoff', football: 'Kickoff', soccer: 'Kickoff', rugby: 'Kickoff', australian_football: 'Bounce', baseball: 'First pitch', softball: 'First pitch', volleyball: 'First serve', tennis: 'First serve', golf: 'Tee off', racing: 'Green flag', mma: 'Fight', wrestling: 'Bell', cricket: 'First ball'};
/** The line icon for a game's sport (TeamTracker's `sport`), or the trophy for any other sport and for shows (3.7.0). */
const SPORT_ICONS = {football: 'football', american_football: 'football', basketball: 'basketball', baseball: 'baseball', softball: 'baseball', hockey: 'hockey', ice_hockey: 'hockey', soccer: 'soccer'};
export const sportIcon = g => (g?.kind === 'show' ? 'trophy' : SPORT_ICONS[String(g?.sport || '').toLowerCase().replace(/[\s-]+/g, '_')] || 'trophy');
/** What a game's start is called in its sport: Puck drop, Tipoff, Kickoff, First pitch… or Starts. */
export const startWord = g => SP_START_WORDS[String(g.sport || '').toLowerCase().replace(/[\s-]+/g, '_')] || 'Starts';

/** When a game is, in parts for the card's middle: the day (Today, Tomorrow, a weekday or a short weekday), a date past this week, and the time. */
export function whenParts(g, now, use24 = false) {
  if (!g.at) return {day: 'Soon', date: '', time: ''};
  const days = Math.round((zDate(zYear(g.at), zMonth(g.at), zDay(g.at)) - zDate(zYear(now), zMonth(now), zDay(now))) / 864e5);
  const day = days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : days === -1 ? 'Yesterday' : usDate(g.at, {weekday: 'long'});
  return {day, date: days > 6 || days < -1 ? usDate(g.at, {month: 'short', day: 'numeric'}) : '', time: g.allDay ? 'Time TBA' : timeText(g.at, use24)};
}

/** The page's subtitle: games on now, when the next starts, and how many teams and wrestling promotions. */
export function sportsSummary(games, now, opts) {
  const on = games.filter(g => g.state === 'IN').length, next = games.filter(g => g.state === 'PRE' && g.at).sort((a, b) => +a.at - +b.at)[0];
  const w = games.filter(g => g.kind === 'show' && !g.showKey).length, c = games.filter(g => g.showKey).length, t = games.length - w - c;
  return [on ? `${on} on now` : '', next ? `Next: ${gameStatus(next, now, opts)}` : '', t || (!w && !c) ? `${t} team${t === 1 ? '' : 's'}` : '', w ? `${w} promotion${w === 1 ? '' : 's'}` : '', c ? `${c} show${c === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
}
