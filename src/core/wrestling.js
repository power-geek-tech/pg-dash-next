// Pro wrestling on the Sports page and Home (2.49.0), read from the Wrestling Events integration's sensors
// (https://github.com/power-geek-tech/ha-wrestling-events, its docs/DATA_CONTRACT.md, schema 1). PG Dash only reads them.
// A sensor is known by its `wrestling_events_schema` attribute, never its entity ID, and says what it is with `role` and
// `scope` (a promotion key, or "all"). Each promotion's next_show sensor is one "team" for the Sports page: its card, its
// Schedule rows (from the same promotion's upcoming_shows list), its press-and-hold menu and its switch on Home's card.
// The shows carry no results: those exist only when spoiler protection is off, and PG Dash shows them only on a tap.

const WR_SCHEMA = 1;
/** Each promotion's color, as the integration's own card draws it. Others use the theme's accent. */
const WR_COLORS = {wwe: '#e11d2e', aew: '#c9a227', tna: '#3b6fe0', njpw: '#d4d4d8', roh: '#a3233a', aaa: '#ef4444', cmll: '#2b7de9', stardom: '#ec4899',
  ajpw: '#f97316', ddt: '#8b5cf6', dragon_gate: '#eab308', gcw: '#a1a1aa', revpro: '#dc2626', mlp: '#e11d48'};
export const WR_KINDS = {weekly: 'Weekly TV', tour: 'Tour', special: 'Major event'};

/** Is this one of the integration's sensors (any role)? */
export const isWrestling = (id, s) => id.startsWith('sensor.') && Number.isInteger(s?.attributes?.wrestling_events_schema) && typeof s.attributes.role === 'string';

const wrText = (v, n = 160) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : '');
/** A picture is only drawn from a web address, never anything that could run. */
const wrUrl = v => (typeof v === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : null);
function wrDate(v) { const d = typeof v === 'string' ? new Date(v) : null; return d && !Number.isNaN(+d) ? d : null; }
/** A YYYY-MM-DD day as midnight on this display's clock. */
function wrDay(v) { const m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }

/**
 * One show object as PG Dash keeps it: `at` is the bell time, or midnight of its day when the time isn't announced (`allDay`).
 * `result` and `video` are read only when spoiler protection is off.
 */
export function readShow(o, spoilers = true) {
  if (!o || typeof o !== 'object' || !o.id) return null;
  const start = o.time_confirmed ? wrDate(o.start) : null, at = start || wrDay(o.date);
  const matches = (Array.isArray(o.matches) ? o.matches : []).slice(0, 40).map(x => ({title: wrText(x?.title, 120),
    sides: (Array.isArray(x?.participants) ? x.participants : []).map(t => wrText(t, 120)).filter(Boolean).slice(0, 12), text: wrText(x?.text, 300)})).filter(x => x.sides.length || x.text);
  return {id: String(o.id), name: wrText(o.name, 120) || 'Show', kind: WR_KINDS[o.kind] ? o.kind : 'weekly', series: wrText(o.series, 60), promo: String(o.promotion || ''),
    promoName: wrText(o.promotion_name, 40) || String(o.promotion || '').toUpperCase(), at, allDay: !start, live: o.live_estimated === true, postponed: o.postponed === true,
    venue: wrText(o.venue, 100), city: wrText(o.city, 100), country: wrText(o.country, 60), image: wrUrl(o.image_medium) || wrUrl(o.image), logo: wrUrl(o.promotion_logo),
    url: wrUrl(o.url), matches, notes: (Array.isArray(o.notes) ? o.notes : []).map(t => wrText(t, 600)).filter(Boolean).slice(0, 8), cardHidden: o.card_hidden_spoiler === true,
    result: spoilers ? '' : wrText(o.result, 4000), video: spoilers ? null : wrUrl(o.video)};
}

const wrState = sh => (!sh ? 'NONE' : sh.live ? 'IN' : 'PRE');
const WR_SIDE = {abbr: '', name: '', logo: null, color: null, score: null, winner: false, record: '', rank: null};
/**
 * A show in the same shape as a TeamTracker game (src/core/sports.js), so the Sports page, its Schedule, Home's card and their
 * settings take both: `kind` 'show', the promotion as the team, nobody as the opponent, and the show itself in `show`.
 */
export function showGame(base, sh) {
  return {...base, state: wrState(sh), at: sh?.at || null, allDay: !!sh?.allDay, show: sh, venue: sh?.venue || '', location: [sh?.city, sh?.country].filter(Boolean).join(', ')};
}

/**
 * Each promotion's next show, as a game: one per next_show sensor with a promotion's scope. The combined "all" sensor counts
 * only when there's no other, so a show is never there twice.
 */
export function wrestlingTeams(states) {
  const all = Object.entries(states || {}).filter(([id, s]) => isWrestling(id, s) && s.attributes.wrestling_events_schema >= WR_SCHEMA);
  const next = all.filter(([, s]) => s.attributes.role === 'next_show'), scoped = next.filter(([, s]) => s.attributes.scope !== 'all');
  const lists = new Map(all.filter(([, s]) => s.attributes.role === 'upcoming_shows').map(([, s]) => [s.attributes.scope, s.attributes]));
  return (scoped.length ? scoped : next).map(([id, s]) => {
    const a = s.attributes, spoilers = a.spoiler_protection !== false, sh = readShow(a.show, spoilers), key = String(a.promotion || a.scope || '');
    const up = lists.get(a.scope), shows = (Array.isArray(up?.shows) ? up.shows : []).map(o => readShow(o, spoilers)).filter(Boolean);
    if (sh && !shows.some(x => x.id === sh.id)) shows.unshift(sh);
    const name = sh?.promoName || shows[0]?.promoName || (key && key !== 'all' ? key.toUpperCase() : 'Wrestling');
    const team = {...WR_SIDE, abbr: name.slice(0, 6), name, logo: sh?.logo || shows[0]?.logo || null, color: WR_COLORS[key] || null};
    const base = {id, kind: 'show', league: 'Wrestling', sport: 'wrestling', promo: key, team, opp: {...WR_SIDE}, home: true, clock: '', tv: '', name,
      shows, spoilers, stale: a.data_stale === true, attribution: wrText(a.attribution, 200), ball: null, lastPlay: '', down: '', odds: '', overUnder: null, winProb: null,
      oppProb: null, event: '', period: null, timeouts: [null, null], kickoffIn: ''};
    return showGame(base, sh);
  });
}

/** The integration's data status (role "status"): ok, loading, rate_limited, error or invalid_key, with its last error. Null without one. */
export function wrestlingStatus(states) {
  const e = Object.entries(states || {}).find(([id, s]) => isWrestling(id, s) && s.attributes.role === 'status');
  return e ? {state: String(e[1].state), error: wrText(e[1].attributes.last_error, 200)} : null;
}

/** The bell, in words: "Bell in 45 min", "Bell tomorrow", "Bell in 3 days", "On now"; with no time yet, the day and "time TBA". */
export function bellText(g, now) {
  if (g.state === 'IN') return 'On now';
  if (g.state !== 'PRE' || !g.at) return 'Nothing scheduled';
  if (g.show?.postponed) return 'Postponed';
  const days = Math.round((new Date(g.at.getFullYear(), g.at.getMonth(), g.at.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  if (g.allDay) return days <= 0 ? 'Bell time not announced yet' : days === 1 ? 'Tomorrow · time TBA' : `In ${days} days · time TBA`;
  const min = Math.round((+g.at - +now) / 6e4);
  if (min <= 0) return 'Bell any minute';
  if (min < 60) return `Bell in ${min} min`;
  if (min < 24 * 60) { const h = Math.round(min / 60); return `Bell in ${h} hour${h === 1 ? '' : 's'}`; }
  return days <= 1 ? 'Bell tomorrow' : days < 60 ? `Bell in ${days} days` : `Bell in ${Math.round(days / 30.4)} months`;
}
