import {zDate, zDay, zMonth, zYear} from './zone.js';
// Pro wrestling on the Sports page and Home (2.49.0), read from the Wrestling Tracker integration's sensors (named Wrestling Events before its 0.4.2)
// (https://github.com/power-geek-tech/ha-wrestling-tracker, its docs/DATA_CONTRACT.md, schema 1). PG Dash only reads them.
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
const wrSeen = new WeakMap();   // states → what Wrestling Tracker has in them (3.1.1): read several times on every redraw, from thousands of entities
/** Wrestling Tracker's sensors and pictures in these states, found once for each set of states. */
function wrFound(states) {
  if (!states) return {img: wrImages([]), sensors: []};
  let v = wrSeen.get(states);
  if (!v) {
    const entries = Object.entries(states);
    wrSeen.set(states, v = {img: wrImages(entries), sensors: entries.filter(([id, s]) => isWrestling(id, s))});
  }
  return v;
}

/** A picture is only drawn from a web address, never anything that could run. */
const wrUrl = v => (typeof v === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(v) ? v : null);
/** A logo bundled with the integration, served by Home Assistant itself (show_logo_local). */
const wrBundledLogo = v => typeof v === 'string' && /^\/wrestling_events_static\/logos\/[a-z0-9_]+\.(png|svg|webp)$/.test(v) ? v : null;
/** An image entity's picture, through Home Assistant's image proxy (its token changes, so it's read from the state each time). */
const wrImageProxy = v => typeof v === 'string' && /^\/api\/image_proxy\/image\.[a-z0-9_]+\?token=[\w-]+(&[\w.=-]+)*$/.test(v) ? v : null;
/** A show filter key, as the integration's `show_key` (wwe_raw, wwe_smackdown, aew_dynamite…). */
export const WR_SHOW_KEY = /^[a-z0-9_]{1,60}$/;
const wrKey = v => (typeof v === 'string' && WR_SHOW_KEY.test(v) ? v : null);
/** An older integration (before show_key) still gets a key from the series' name, the integration's own way. */
const wrSeriesKey = (promo, series) => { const n = String(series || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, ''); return promo && n ? wrKey(`${promo}_${n}`) : null; };
/** The id of a card for one show (a Raw-only card): any section, alias or switch keeps it like an entity's. */
export const WR_SHOW_ID = 'wrestling_show.';
const wrAccent = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : null;

function wrDate(v) { const d = typeof v === 'string' ? new Date(v) : null; return d && !Number.isNaN(+d) ? d : null; }
/** A YYYY-MM-DD day as midnight on this display's clock. */
function wrDay(v) { const m = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); return m ? zDate(+m[1], +m[2] - 1, +m[3]) : null; }

/**
 * One show object as PG Dash keeps it: `at` is the bell time, or midnight of its day when the time isn't announced (`allDay`).
 * `result` and `video` are read only when spoiler protection is off.
 */
export function readShow(o, spoilers = true, imageForShow) {
  if (!o || typeof o !== 'object' || !o.id) return null;
  // Wrestling Tracker 0.5.0: a separately sourced airtime (TVmaze or TV listings) is what the show's time means on a screen; the bell
  // time stays for Attending in person.
  // A postponed show (0.5.1) keeps its day but not its old times, as the integration's own card shows it: no countdown to a time that's gone.
  const held = o.postponed === true, start = o.time_confirmed && !held ? wrDate(o.start) : null, air = held ? null : wrDate(o.broadcast_start), at = air || start || wrDay(o.date);
  const matches = (Array.isArray(o.matches) ? o.matches : []).slice(0, 40).map(x => ({title: wrText(x?.title, 120),
    sides: (Array.isArray(x?.participants) ? x.participants : []).map(t => wrText(t, 120)).filter(Boolean).slice(0, 12), text: wrText(x?.text, 300)})).filter(x => x.sides.length || x.text);
  // A key from the series only for an integration from before show_key, and only for weekly TV: a one-off special is no show to follow.
  const promo = String(o.promotion || ''), key = 'show_key' in o ? wrKey(o.show_key) : o.kind === 'weekly' ? wrSeriesKey(promo, o.series) : null;
  return {id: String(o.id), key, name: wrText(o.name, 120) || 'Show', kind: WR_KINDS[o.kind] ? o.kind : 'weekly', series: wrText(o.series, 60), promo: String(o.promotion || ''),
    promoName: wrText(o.promotion_name, 40) || String(o.promotion || '').toUpperCase(), at, allDay: !air && !start, airs: !!air, bellAt: start, live: o.live_estimated === true, postponed: o.postponed === true,
    venue: wrText(o.venue, 100), city: wrText(o.city, 100), country: wrText(o.country, 60), image: wrUrl(o.image_medium) || wrUrl(o.image), logo: wrUrl(o.promotion_logo),
    showLogo: imageForShow?.(promo, key) || wrBundledLogo(o.show_logo_local) || wrUrl(o.show_logo),
    accent: wrAccent(o.show_accent), url: wrUrl(o.url), matches, notes: (Array.isArray(o.notes) ? o.notes : []).map(t => wrText(t, 600)).filter(Boolean).slice(0, 8), cardHidden: o.card_hidden_spoiler === true || o.card_contains_results === true,
    channels: (Array.isArray(o.broadcast_channels) ? o.broadcast_channels : []).map(t => wrText(t, 60)).filter(Boolean).slice(0, 8),
    watch: wrText(o.watch_provider, 80), watchUrl: wrUrl(o.watch_url), watchSchedule: wrText(o.watch_schedule, 120), airSource: wrUrl(o.broadcast_source),
    // venue_status as the integration writes it, except its British spelling of canceled, which PG Dash says the American way.
    venueTime: wrText(o.venue_time, 80), venueStatus: wrText(o.venue_status, 40).replace(/^cancel+ed$/i, 'canceled'), venueSource: wrUrl(o.venue_source), tickets: wrUrl(o.ticket_url),
    result: spoilers ? '' : wrText(o.result, 4000), video: spoilers ? null : wrUrl(o.video)};
}

/** The primary mark for the show. The promotion's badge remains separate. */
export function wrestlingMark(g) {
  const logo = g.show?.showLogo || g.showLogo || null, color = g.show?.accent || g.showAccent || null, abbr = g.showLabel ? g.showLabel.slice(0, 6) : g.team.abbr;
  if (!logo && !color && abbr === g.team.abbr) return g.team;
  return {...g.team, abbr, logo: logo || g.team.logo, color: color || g.team.color};
}
/** Is the card's main picture the show's own logo (so the company's badge goes beside the promotion's name)? */
export const wrShowArt = g => { const l = wrestlingMark(g).logo; return !!l && l !== g.team.logo; };

const wrState = sh => (!sh ? 'NONE' : sh.live ? 'IN' : 'PRE');
const WR_SIDE = {abbr: '', name: '', logo: null, color: null, score: null, winner: false, record: '', rank: null};
/**
 * A show in the same shape as a TeamTracker game (src/core/sports.js), so the Sports page, its Schedule, Home's card and their
 * settings take both: `kind` 'show', the promotion as the team, nobody as the opponent, and the show itself in `show`.
 */
export function showGame(base, sh) {
  return {...base, state: wrState(sh), at: sh?.at || null, allDay: !!sh?.allDay, show: sh, venue: sh?.venue || '', location: [sh?.city, sh?.country].filter(Boolean).join(', ')};
}

/** The integration's logo images, found by their attributes (role, promotion, show_key) so renamed entities keep working. */
function wrImages(entries) {
  const promotion = new Map(), show = new Map(), names = new Map();
  for (const [id, s] of entries) {
    const a = s?.attributes;
    if (!id.startsWith('image.') || a?.wrestling_events_schema !== WR_SCHEMA || s.state === 'unavailable' || typeof a.promotion !== 'string') continue;
    const url = wrImageProxy(a.entity_picture);
    if (a.role === 'promotion_logo' && url) promotion.set(a.promotion, url);
    if (a.role === 'show_logo' && wrKey(a.show_key)) {
      if (url) show.set(`${a.promotion}:${a.show_key}`, url);
      names.set(a.show_key, {promo: a.promotion, name: wrText(a.friendly_name, 80)});
    }
  }
  return {promotion, show, names, forShow: (promo, key) => (key ? show.get(`${promo}:${key}`) || null : null)};
}

/** A show's name for the selector: its series as the shows write it (RAW, SmackDown, NXT), else the logo's name, else its key. */
function wrShowLabel(key, promo, promoName, shows, img) {
  const sh = shows.find(x => x.key === key && x.series);
  if (sh) return sh.series;
  const n = img?.name?.replace(/\s+logo$/i, '').replace(new RegExp(`^${(promoName || promo).replace(/[^\w ]/g, '')}\\s+`, 'i'), '').trim();
  if (n) return n;
  const t = key.startsWith(`${promo}_`) ? key.slice(promo.length + 1) : key;
  return t.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
}

const wrSoonest = list => [...new Map(list.map(x => [x.id, x])).values()].sort((a, b) => +(a.at || Infinity) - +(b.at || Infinity));

/**
 * Each promotion's next show, as a game: one per next_show sensor with a promotion's scope. The combined "all" sensor counts
 * only when there's no other, so a show is never there twice. Then a card for each show this display added (`p.wrShows`, 3.0.0):
 * only that show's episodes, from the promotion's list and `next_by_show` (a series' next episode when the capped list skips it).
 */
export function wrestlingTeams(states, p = {}) {
  const {img, sensors} = wrFound(states);
  const all = sensors.filter(([, s]) => s.attributes.wrestling_events_schema >= WR_SCHEMA);
  const next = all.filter(([, s]) => s.attributes.role === 'next_show'), scoped = next.filter(([, s]) => s.attributes.scope !== 'all');
  const lists = new Map(all.filter(([, s]) => s.attributes.role === 'upcoming_shows').map(([, s]) => [s.attributes.scope, s.attributes]));
  const promos = (scoped.length ? scoped : next).map(([id, s]) => {
    const a = s.attributes, spoilers = a.spoiler_protection !== false, read = o => readShow(o, spoilers, img.forShow), sh = read(a.show), key = String(a.promotion || a.scope || '');
    const up = lists.get(a.scope), shows = (Array.isArray(up?.shows) ? up.shows : []).map(read).filter(Boolean);
    if (sh && !shows.some(x => x.id === sh.id)) shows.unshift(sh);
    const byShow = Object.values(up?.next_by_show && typeof up.next_by_show === 'object' ? up.next_by_show : {}).slice(0, 40).map(read).filter(Boolean);
    const name = sh?.promoName || shows[0]?.promoName || wrText(a.promotion_name, 40) || (key && key !== 'all' ? key.toUpperCase() : 'Wrestling');
    const team = {...WR_SIDE, abbr: name.slice(0, 6), name, logo: img.promotion.get(sh?.promo || key) || sh?.logo || shows[0]?.logo || wrUrl(a.promotion_logo), color: WR_COLORS[key] || null};
    // The shows this promotion has, for the selector: from its episodes and from its show logo images (a show with nothing scheduled).
    const eps = [...shows, ...byShow], keys = new Set(eps.map(x => x.key).filter(Boolean));
    for (const [k, v] of img.names) if (v.promo === key) keys.add(k);
    const catalog = [...keys].map(k => ({key: k, label: wrShowLabel(k, key, name, eps, img.names.get(k))}));
    const base = {id, kind: 'show', league: 'Wrestling', sport: 'wrestling', promo: key, team, opp: {...WR_SIDE}, home: true, clock: '', tv: '', name,
      shows, byShow, catalog, spoilers, stale: a.data_stale === true, attribution: wrText(a.attribution, 200), ball: null, lastPlay: '', down: '', odds: '', overUnder: null, winProb: null,
      oppProb: null, event: '', period: null, timeouts: [null, null], kickoffIn: ''};
    return showGame(base, sh);
  });
  const cards = (Array.isArray(p?.wrShows) ? p.wrShows : []).map(k => {
    const g = promos.find(x => x.catalog.some(c => c.key === k));
    if (!g) return null;
    const label = g.catalog.find(c => c.key === k).label, eps = wrSoonest([...g.shows, ...g.byShow].filter(x => x.key === k));
    const promo = eps[0]?.promo || g.promo, base = {...g, id: `${WR_SHOW_ID}${k}`, entity: g.id, showKey: k, showLabel: label, label: `${g.team.name} ${label}`, shows: eps,
      showLogo: img.forShow(promo, k) || eps.find(x => x.showLogo)?.showLogo || null, showAccent: eps.find(x => x.accent)?.accent || null, catalog: []};
    return showGame(base, eps[0] || null);
  }).filter(Boolean);
  return [...promos, ...cards];
}

/** A show card's name where only its id is known (the Hidden list): the promotion and the show, as the cards say them. */
export function wrestlingShowName(states, id, p = {}) {
  const k = id.slice(WR_SHOW_ID.length), g = wrestlingTeams(states, {...p, wrShows: [k]}).find(x => x.id === id);
  return g ? g.label : k.replace(/_/g, ' ').toUpperCase();
}

/** The integration's data status (role "status"): ok, loading, rate_limited, error or invalid_key, with its last error. Null without one. */
export function wrestlingStatus(states) {
  const e = wrFound(states).sensors.find(([, s]) => s.attributes.role === 'status');
  return e ? {state: String(e[1].state), error: wrText(e[1].attributes.last_error, 200)} : null;
}

/**
 * Wrestling Tracker 0.5.1: a postponed show, or an arena that reports the event canceled or postponed, keeps its place in the list
 * but its old in-person time no longer counts (the integration's next-show-start sensor and calendars skip it, its own card hides the
 * event time and tickets). The TV broadcast, when it has its own time, still airs.
 */
export const venueOnHold = sh => !!sh && (sh.postponed || sh.venueStatus === 'canceled' || sh.venueStatus === 'postponed');

/** The bell, in words: "Bell in 45 min", "Bell tomorrow", "Bell in 3 days", "On now"; with no time yet, the day and "time TBA". */
export function bellText(g, now) {
  if (g.state === 'IN') return 'On now';
  if (g.state !== 'PRE' || !g.at) return 'Nothing scheduled';
  if (g.show?.postponed) return 'Postponed';
  if (venueOnHold(g.show) && !g.show.airs) return `Venue ${g.show.venueStatus}`;   // no broadcast time of its own: nothing to count down to
  const days = Math.round((zDate(zYear(g.at), zMonth(g.at), zDay(g.at)) - zDate(zYear(now), zMonth(now), zDay(now))) / 864e5);
  if (g.allDay) return days <= 0 ? 'Bell time not announced yet' : days === 1 ? 'Tomorrow · time TBA' : `In ${days} days · time TBA`;
  const min = Math.round((+g.at - +now) / 6e4), w = g.show?.airs ? 'Airs' : 'Bell';   // a broadcast time (0.5.0) airs; a bell rings
  if (min <= 0) return `${w} any minute`;
  if (min < 60) return `${w} in ${min} min`;
  if (min < 24 * 60) { const h = Math.round(min / 60); return `${w} in ${h} hour${h === 1 ? '' : 's'}`; }
  return days <= 1 ? `${w} tomorrow` : days < 60 ? `${w} in ${days} days` : `${w} in ${Math.round(days / 30.4)} months`;
}
