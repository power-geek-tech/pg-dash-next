// PG News Feed (5.0, item 230): the calendar ticker grown into a household news crawl along the bottom of the dashboard.
// This file is pure: what the feed says, in what order, with a stable key per item. The strip itself is src/ui/newsfeed.js.
// Every source is data PG Dash already has (the clock, the weather it shows, Up next's events, today's chores, the Alerts
// definitions, chosen devices, TeamTracker and Wrestling sensors, and feeds Home Assistant reads). Nothing here fetches.
import {timeText, usDate} from './time.js';
import {zDate, zDay, zMonth, zYear} from './zone.js';
import {cleanTicker, tickerDay} from './ticker.js';

export const FEED_CATS = ['time', 'weather', 'alerts', 'calendar', 'chores', 'devices', 'sports', 'rss'];
export const FEED_SPEEDS = {slow: 28, normal: 40, fast: 60};   // px a second; normal is the ticker's old speed
export const FEED_WHEN = ['on', 'open', 'unlocked', 'low', 'always'];
export const FEED_MAX_DEVICES = 30, FEED_MAX_FEEDS = 12, FEED_MAX_REMOVED = 200, FEED_PER_FEED = 5, FEED_MAX_EVENTS = 20;
export const FEED_STALE_MS = 3 * 864e5;   // a headline older than three days isn't news

/** A new display's feed, and the first one an existing display gets: on, everything but devices and feeds, which only ever show once chosen. */
export const feedDefault = () => ({on: true, speed: 'normal', cats: Object.fromEntries(FEED_CATS.map(c => [c, true])), cals: null, devices: [], feeds: [], removed: [], battery: 20});

const okId = s => typeof s === 'string' && /^[a-z_]+\.[\w-]+$/.test(s);

/**
 * A saved feed, cleaned. A display saved before 5.0 has no `feed`: it gets one, switched on, with the calendar ticker's own
 * calendars carried over (`ticker`). That happens once: from then on the saved feed stands, including being switched off.
 */
export function cleanFeed(f, ticker = null) {
  const d = feedDefault();
  if (!f || typeof f !== 'object') return {...d, cals: cleanTicker(ticker).cals};
  const cats = Object.fromEntries(FEED_CATS.map(c => [c, f.cats?.[c] !== false]));
  const cals = Array.isArray(f.cals) ? [...new Set(f.cals.filter(s => typeof s === 'string' && /^calendar\.\w+$/.test(s)))].slice(0, 12) : null;
  const seen = new Set();
  const devices = (Array.isArray(f.devices) ? f.devices : []).filter(x => x && okId(x.id) && !seen.has(x.id) && seen.add(x.id))
    .map(x => ({id: x.id, when: FEED_WHEN.includes(x.when) ? x.when : defaultWhen(x.id)})).slice(0, FEED_MAX_DEVICES);
  const feeds = [...new Set((Array.isArray(f.feeds) ? f.feeds : []).filter(okId))].slice(0, FEED_MAX_FEEDS);
  const removed = [...new Set((Array.isArray(f.removed) ? f.removed : []).filter(s => typeof s === 'string' && s.length < 600 && /^(ent|ev|evs|chore|rss|safe):/.test(s)))].slice(-FEED_MAX_REMOVED);
  const battery = Number.isFinite(+f.battery) ? Math.max(5, Math.min(50, Math.round(+f.battery))) : d.battery;
  return {on: f.on !== false, speed: FEED_SPEEDS[f.speed] ? f.speed : 'normal', cats, cals, devices, feeds, removed, battery};
}

/** What counts as news for a chosen device, by its kind: a light that's on, a door that's open, a lock that's unlocked, a low battery. */
export function defaultWhen(id, s = null) {
  const d = String(id).split('.')[0], dc = s?.attributes?.device_class;
  if (d === 'lock') return 'unlocked';
  if (d === 'cover' || (d === 'binary_sensor' && ['door', 'window', 'garage_door', 'opening'].includes(dc))) return 'open';
  if (d === 'sensor' && dc === 'battery') return 'low';
  if (d === 'sensor' || d === 'input_number' || d === 'input_text' || d === 'input_select' || d === 'select') return 'always';
  return 'on';
}

const GONE = new Set(['unavailable', 'unknown', '', undefined, null]);
const ON_STATES = new Set(['on', 'open', 'opening', 'unlocked', 'playing', 'heat', 'cool', 'heat_cool', 'auto', 'dry', 'fan_only', 'cleaning', 'running', 'home']);

/** Whether a chosen device's state is worth a line now, by its rule. */
export function deviceNews(s, when, battery = 20) {
  if (!s || GONE.has(s.state)) return false;
  if (when === 'always') return true;
  if (when === 'low') { const v = parseFloat(s.state); return Number.isFinite(v) && v < battery; }
  if (when === 'unlocked') return s.state === 'unlocked' || s.state === 'open' || s.state === 'unlocking';
  if (when === 'open') return s.state === 'open' || s.state === 'opening' || s.state === 'on';
  return ON_STATES.has(s.state);
}

// ── headlines: through Home Assistant only (the owner's choice, 2027-01-01) ──

/** Text from a feed, as text: tags gone, the common entities decoded, spaces tidied, at most `n` characters. Never HTML. */
export function feedText(v, n = 160) {
  if (typeof v !== 'string') return '';
  const ENT = {amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', '#39': "'", hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“'};
  const s = v.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+\d*);/gi, (m, e) => {
      if (e[0] === '#') { const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1); return c > 31 && c < 0x110000 ? String.fromCodePoint(c) : ' '; }
      return ENT[e.toLowerCase()] ?? m;
    }).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

/** A link a headline may open: http or https only, or null. */
export function feedLink(v) {
  if (typeof v !== 'string' || v.length > 2000) return null;
  try { const u = new URL(v.trim()); return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null; } catch { return null; }
}

/** Home Assistant's Feedreader (an event entity per feed, its newest entry) or the Feedparser sensor (its `entries`): or null. */
export function feedKind(id, s) {
  if (!s?.attributes) return null;
  if (id.startsWith('event.') && (s.attributes.event_types || []).includes('feedreader')) return 'feedreader';
  if (id.startsWith('sensor.') && Array.isArray(s.attributes.entries)) return 'feedparser';
  return null;
}

/** Every feed Home Assistant reads, for Settings: [{id, name, kind}]. */
export const allFeeds = states => Object.entries(states || {}).map(([id, s]) => ({id, s, kind: feedKind(id, s)})).filter(x => x.kind)
  .map(x => ({id: x.id, kind: x.kind, name: feedText(x.s.attributes.friendly_name || x.id, 60)})).sort((a, b) => a.name.localeCompare(b.name));

const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };

/** A feed's headlines now: [{title, link, at, id}], newest first as the feed gives them, at most FEED_PER_FEED. */
export function feedHeadlines(id, s, now = Date.now()) {
  const kind = feedKind(id, s);
  if (!kind || GONE.has(s.state)) return [];
  const a = s.attributes, fresh = t => !t || Number.isNaN(+t) || now - +t < FEED_STALE_MS;
  const rows = kind === 'feedreader' ? [{title: a.title, link: a.link, at: new Date(s.state)}]
    : a.entries.slice(0, 40).map(e => (e && typeof e === 'object' ? {title: e.title, link: e.link, at: e.published ? new Date(e.published) : null} : null)).filter(Boolean);
  const out = [];
  for (const r of rows) {
    const title = feedText(r.title, 140), link = feedLink(r.link);
    if (!title || !fresh(r.at)) continue;
    out.push({title, link, at: r.at && !Number.isNaN(+r.at) ? r.at : null, id: hash(link || title)});
    if (out.length >= FEED_PER_FEED) break;
  }
  return out;
}

// ── the items ──

const PRIO = {alert: 0, safety: 0, live: 1, time: 2, weather: 3, event: 4, chore: 5, device: 6, game: 7, rss: 8};
const sameDay = (a, b) => zYear(a) === zYear(b) && zMonth(a) === zMonth(b) && zDay(a) === zDay(b);

/**
 * What the feed shows, in order: [{key, kind, icon, lead, text, tone?, color?, tap, hold}]. `tap` is {act, id?, v?, uid?, href?};
 * `hold` the keys Remove from dashboard can leave out (the first is the default). `src` holds what this display already has:
 * {now, use24, weather: {entity, hi, lo}, events, chores: [{person, rows}], choresList, issues, states, games, gameStatus, entityName, entityIcon, readingText}.
 */
export function feedItems(feed, src) {
  if (!feed?.on) return [];
  const f = feed, cat = c => f.cats?.[c] !== false, out = [], removed = new Set(f.removed || []), now = src.now || new Date();
  const gone = (...keys) => keys.some(k => removed.has(k));
  const ent = id => `ent:${id}`;

  if (cat('time')) out.push({key: 'time', kind: 'time', icon: 'clock', lead: timeText(now, src.use24), text: usDate(now, {weekday: 'long', month: 'long', day: 'numeric'}), hold: []});

  const w = src.weather?.entity;
  if (cat('weather') && w && !GONE.has(w.state) && w.temperature != null) {
    const hl = src.weather.hi != null && src.weather.lo != null ? ` · H ${Math.round(src.weather.hi)}° L ${Math.round(src.weather.lo)}°` : '';
    out.push({key: 'wx', kind: 'weather', icon: src.weatherIcon?.(w.state) || 'cloudsun', lead: `${Math.round(w.temperature)}°`, text: `${src.weatherLabel?.(w.state) || w.state}${hl}`, tap: {act: 'weather', id: w.id}, hold: []});
  }

  // Smoke, CO, gas and leaks show while the feed is on, even with Alerts hidden; other alerts can be removed or hidden. 257: one sensor's
  // alarms leave only by their own key (`safe:<id>`, its Remove), never by the device's `ent:` key or Home's Excluded safety sensors.
  for (const i of src.issues || []) {
    if (i.severity === 'info' || !i.entities?.length) continue;
    const id = i.entities[0], safety = i.key.startsWith('safety:');
    if (safety ? gone(`safe:${id}`) : !cat('alerts') || gone(ent(id))) continue;
    out.push({key: `alert:${i.key}`, kind: safety ? 'safety' : 'alert', icon: safety ? 'alert' : src.entityIcon?.(id) || 'alert', lead: i.title, text: safety ? i.detail : '', tone: i.severity === 'bad' ? 'bad' : 'warn', tap: {act: 'more', id}, hold: safety ? [`safe:${id}`, ent(id)] : [ent(id)]});
  }

  // Live games lead the routine items: a score changing is news. Games later today and finished ones come after.
  const games = cat('sports') ? (src.games || []).filter(g => !gone(ent(g.id))) : [];
  const gameItem = g => {
    const st = src.gameStatus ? src.gameStatus(g, now) : '', show = g.kind === 'show';
    const score = !show && (g.state === 'IN' || g.state === 'POST') && g.team?.score != null && g.opp?.score != null;
    const lead = show ? g.show?.name || g.team?.name || 'Show' : score ? `${g.team.name} ${g.team.score}, ${g.opp.name} ${g.opp.score}` : `${g.team?.name || ''}${g.opp?.name ? ` ${g.home ? 'vs' : 'at'} ${g.opp.name}` : ''}`;
    return {key: `game:${g.id}${show ? `:${g.show?.id || ''}` : ''}`, kind: g.state === 'IN' ? 'live' : 'game', icon: src.sportIcon?.(g) || 'trophy', lead, text: st, tap: {act: 'team-open', id: g.id}, hold: [ent(g.id)]};
  };
  for (const g of games) if (g.state === 'IN') out.push(gameItem(g));

  if (cat('calendar')) {
    for (const e of (src.events || []).slice(0, FEED_MAX_EVENTS)) {
      const series = e.uid ? `evs:${e.calendarId}|${e.uid}` : `evs:${e.calendarId}|${e.title}`;
      if (gone(`ev:${e.key}`, series)) continue;
      const day = tickerDay(e, now), when = e.allDay || day === 'Now' ? day : `${day} ${timeText(e.start, src.use24)}`;
      out.push({key: `cal:${e.key}`, kind: 'event', icon: 'calendar', color: e.color || null, lead: when, text: e.title, tap: {act: 'cal-event', v: e.key}, hold: e.rid ? [`ev:${e.key}`, series] : [`ev:${e.key}`]});
    }
  }

  if (cat('chores') && src.choresList) {
    for (const g of src.chores || []) {
      for (const r of g.rows) {
        if (r.done || !r.summary || gone(`chore:${r.summary.toLowerCase()}`)) continue;
        out.push({key: `chore:${r.uid}`, kind: 'chore', icon: 'tasks', lead: g.person?.short || g.person?.name || 'Anyone', text: r.late ? `${r.summary} · overdue` : r.summary, tap: {act: 'fam-item', id: src.choresList, uid: r.uid}, hold: [`chore:${r.summary.toLowerCase()}`]});
      }
    }
  }

  if (cat('devices')) {
    const alerted = new Set(out.filter(x => x.kind === 'alert' || x.kind === 'safety').flatMap(x => x.hold));
    for (const d of f.devices || []) {
      const s = src.states?.[d.id];
      if (gone(ent(d.id)) || alerted.has(ent(d.id)) || !deviceNews(s, d.when, f.battery)) continue;
      const word = src.readingText ? src.readingText(s) : s.state;
      out.push({key: `dev:${d.id}`, kind: 'device', icon: src.entityIcon?.(d.id) || 'bulb', lead: src.entityName?.(d.id) || s.attributes?.friendly_name || d.id, text: feedCap(word), tap: {act: 'more', id: d.id}, hold: [ent(d.id)]});
    }
  }

  for (const g of games) if (g.state !== 'IN' && g.state !== 'BYE' && g.state !== 'NONE' && (g.state !== 'PRE' || (g.at && sameDay(g.at, now)) || g.kind === 'show')) out.push(gameItem(g));

  if (cat('rss')) {
    for (const id of f.feeds || []) {
      const s = src.states?.[id], source = feedText(s?.attributes?.friendly_name || '', 40);
      for (const h of feedHeadlines(id, s, +now)) {
        const k = `rss:${h.link || h.title}`;
        if (gone(k, ent(id))) continue;
        out.push({key: `rss:${id}:${h.id}`, kind: 'rss', icon: 'news', lead: source, text: h.title, tap: h.link ? {href: h.link} : null, hold: [k, ent(id)]});
      }
    }
  }

  const seen = new Set();
  return out.filter(x => !seen.has(x.key) && seen.add(x.key)).map((x, i) => ({...x, order: i}))
    .sort((a, b) => PRIO[a.kind] - PRIO[b.kind] || a.order - b.order).map(({order, ...x}) => x);
}

const feedCap = s => (typeof s === 'string' && s ? s[0].toUpperCase() + s.slice(1) : String(s ?? ''));

/** The calendars the feed reads: its own choice (carried over from the ticker), or null for Up next's. */
export const feedCals = (f, calendars = []) => (f?.cals ? f.cals.filter(id => calendars.some(c => c.id === id)) : null);

/** Where the feed can be: never on a phone or a Mini display (the owner's call, 2027-01-01), never in Clock Mode or setup. */
export const feedShows = layout => !!layout && layout.name !== 'phone' && layout.name !== 'mini' && !layout.tiny;

/** A removed item's name in Settings → News Feed → Removed, from its key and what's known about it now. */
export function removedName(key, {entityName = id => id, events = []} = {}) {
  const [kind, ...rest] = key.split(':'), v = rest.join(':');
  if (kind === 'ent') return {name: entityName(v), what: 'Device or alert'};
  if (kind === 'safe') return {name: entityName(v), what: 'Smoke, CO, gas or leak alarms'};   // 257
  if (kind === 'chore') return {name: feedCap(v), what: 'Chore'};
  if (kind === 'rss') return {name: v.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60), what: 'Headline'};
  if (kind === 'evs') { const [cal, ...t] = v.split('|'), e = events.find(x => `${x.calendarId}|${x.uid || x.title}` === v); return {name: e?.title || t.join('|') || cal, what: 'Repeating event · every time'}; }
  if (kind === 'ev') { const e = events.find(x => x.key === v); return {name: e?.title || v.split('|')[1] || 'Event', what: 'Event'}; }
  return {name: v, what: ''};
}
