// Calendar ideas from item 79 (3.1.0, item 85), no DOM here:
//  1. adding, changing and deleting events, through Home Assistant's calendar/event/* messages, where a calendar allows it;
//  2. the last events kept on this display, shown the moment the page opens and refreshed after;
//  3. to-dos with a due date, on their days;
//  4. a person's photo for a calendar (household `calPeople`, read in src/ui/calendar.js);
//  5. the forecast beside each day;
//  6. showing and hiding calendars from the page itself (profile `calPageOff`).

/** A calendar entity's supported_features: CalendarEntityFeature in Home Assistant. */
export const CAL_CREATE = 1, CAL_DELETE = 2, CAL_UPDATE = 4;
const CAL_CAN = {create: CAL_CREATE, delete: CAL_DELETE, update: CAL_UPDATE};

/** Can this calendar do it? `m.calendars` keeps each one's features. */
export function calCan(m, id, what) {
  const c = (m?.calendars || []).find(x => x.id === id);
  return !!c && ((c.features || 0) & CAL_CAN[what]) !== 0;
}

/** Calendars this display shows that take new events. */
export const calWritable = (m, off = []) => (m?.calendars || []).filter(c => !off.includes(c.id) && ((c.features || 0) & CAL_CREATE));

const pad2 = n => String(n).padStart(2, '0');
/** A date as an <input type=date>'s value, in the display's time. */
export const ymdOf = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const hmOf = d => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const dayFrom = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const atTime = (day, hm) => { const m = /^(\d{1,2}):(\d{2})$/.exec(hm || ''); return day && m && +m[1] < 24 && +m[2] < 60 ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), +m[1], +m[2]) : null; };

/** A time with the display's offset, as Home Assistant reads one: 2026-12-23T16:30:00-05:00. */
export function isoLocal(d) {
  const off = -d.getTimezoneOffset(), sign = off < 0 ? '-' : '+', a = Math.abs(off);
  return `${ymdOf(d)}T${hmOf(d)}:00${sign}${pad2(Math.floor(a / 60))}:${pad2(a % 60)}`;
}

/**
 * A new event's form: on `day` (the day looked at, or today), at the next whole hour for an hour when it's today, else 9 to 10.
 * {cal, title, allDay, date, endDate, from, to, where, notes, range}.
 */
export function calDraft(cal, day, now = new Date()) {
  const d = day || now, today = ymdOf(d) === ymdOf(now);
  const h = today ? Math.min(23, now.getHours() + 1) : 9;
  return {cal, title: '', allDay: false, date: ymdOf(d), endDate: ymdOf(d), from: `${pad2(h)}:00`, to: h === 23 ? '23:59' : `${pad2(h + 1)}:00`, where: '', notes: '', range: ''};
}

/** The form for an event already on the calendar. An all-day event's end is the day after, in Home Assistant; the form shows its last day. */
export function draftOf(e) {
  const last = e.allDay ? new Date(e.end.getFullYear(), e.end.getMonth(), e.end.getDate() - 1) : e.end;
  return {cal: e.calendarId, title: e.title === 'Busy' && !e.uid ? '' : e.title, allDay: !!e.allDay, date: ymdOf(e.start), endDate: ymdOf(last < e.start ? e.start : last),
    from: hmOf(e.start), to: hmOf(e.end), where: e.where || '', notes: e.description || '', range: ''};
}

/** What's wrong with the form, in words, or null. */
export function draftProblem(d) {
  if (!String(d?.title || '').trim()) return 'Give the event a name';
  if (!d.cal) return 'Choose a calendar';
  const start = dayFrom(d.date);
  if (!start) return 'Choose the day';
  if (d.allDay) { const end = dayFrom(d.endDate) || start; return end < start ? 'It can’t end before it starts' : null; }
  const a = atTime(start, d.from), b = atTime(start, d.to);
  if (!a || !b) return 'Choose the start and end times';
  return b <= a ? 'It has to end after it starts' : null;
}

/** The event as calendar/event/create and /update take it: dtstart and dtend (an all-day end is the day after its last day). */
export function draftEvent(d) {
  const start = dayFrom(d.date), out = {summary: String(d.title).trim().slice(0, 255)};
  if (d.allDay) {
    const last = dayFrom(d.endDate) || start;
    Object.assign(out, {dtstart: ymdOf(start), dtend: ymdOf(new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1))});
  } else Object.assign(out, {dtstart: isoLocal(atTime(start, d.from)), dtend: isoLocal(atTime(start, d.to))});
  const where = String(d.where || '').trim(), notes = String(d.notes || '').trim();
  if (where) out.location = where.slice(0, 255);
  if (notes) out.description = notes.slice(0, 2000);
  return out;
}

/** Only this one of a repeating event (its recurrence_id), or it and the ones after (THISANDFUTURE); the whole event when it doesn't repeat. */
function calWhich(e, range) {
  return e.rid ? {recurrence_id: e.rid, ...(range === 'THISANDFUTURE' ? {recurrence_range: 'THISANDFUTURE'} : {})} : {};
}

export const calCreateMsg = d => ({type: 'calendar/event/create', entity_id: d.cal, event: draftEvent(d)});
export const calUpdateMsg = (e, d) => ({type: 'calendar/event/update', entity_id: e.calendarId, uid: e.uid, ...calWhich(e, d.range), event: draftEvent(d)});
export const calDeleteMsg = (e, range = '') => ({type: 'calendar/event/delete', entity_id: e.calendarId, uid: e.uid, ...calWhich(e, range)});

/** Home Assistant's error, as a line for the toast. */
export function calError(err, what) {
  const msg = String(err?.message || err?.code || '').trim();
  return `The event wasn’t ${what}${msg ? ` · ${msg.slice(0, 120)}` : ''}`;
}

// ── 2. Kept on this display ──────────────────────────────────────────────────────────────────────────────────────────
export const CAL_CACHE_KEY = 'pg-dash-next-cal-cache';
const CAL_CACHE_MAX = 400;

/** Events as JSON can hold them (dates as numbers), with long notes cut. */
export function calPack(events) {
  return (events || []).slice(0, CAL_CACHE_MAX).map(e => ({...e, start: +e.start, end: +e.end, description: String(e.description || '').slice(0, 600)}));
}

/** Kept events back as the page uses them; [] for anything damaged. */
export function calUnpack(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(e => e && typeof e === 'object' && Number.isFinite(e.start) && Number.isFinite(e.end) && typeof e.key === 'string' && typeof e.calendarId === 'string')
    .map(e => ({...e, start: new Date(e.start), end: new Date(e.end)}));
}

/** What the Calendar page loaded: the view and its first day, so only the same range is shown from it. */
export const calCacheKey = (view, from) => `${view}|${ymdOf(from)}`;

/** The cache as read: {home: [events], page: {key, events}}; empty when there's none. */
export function calCacheRead(text) {
  let v = null;
  try { v = JSON.parse(text || 'null'); } catch { /* damaged */ }
  return {home: calUnpack(v?.home), page: typeof v?.page?.key === 'string' ? {key: v.page.key, events: calUnpack(v.page.events)} : null};
}

export const calCacheText = c => JSON.stringify({home: calPack(c.home), page: c.page ? {key: c.page.key, events: calPack(c.page.events)} : null});

// ── 3. To-dos on their days ──────────────────────────────────────────────────────────────────────────────────────────
export const TODO_COLOR = '#8b93a7';

/**
 * Open to-dos with a due date, as calendar entries: an all-day one for a due date, half an hour for a due time. `lists` are the to-do
 * lists the display shows, `todo` their items (todo/item/subscribe), `name` gives a list's name.
 */
export function todoEvents(todo, lists, name = id => id) {
  const out = [];
  for (const list of lists || []) {
    for (const it of todo?.[list] || []) {
      if (!it || it.status === 'completed' || typeof it.due !== 'string' || !it.uid) continue;
      const day = dayFrom(it.due), at = day ? null : new Date(it.due);
      if (!day && Number.isNaN(+at)) continue;
      const start = day || at, end = day ? new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1) : new Date(+at + 30 * 6e4);
      out.push({start, end, allDay: !!day, key: `todo|${list}|${it.uid}`, title: String(it.summary || 'To-do'), where: '', description: String(it.description || ''),
        calendar: name(list), calendarId: list, color: TODO_COLOR, todo: {list, uid: it.uid}});
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

// ── 5. The forecast beside a day ────────────────────────────────────────────────────────────────────────────────────
/** The daily forecast's entry for this day: {condition, hi, lo}, or null when the forecast doesn't reach it. */
export function dayForecast(daily, day) {
  const key = ymdOf(day);
  const f = (daily || []).find(x => x?.datetime && ymdOf(new Date(x.datetime)) === key);
  if (!f) return null;
  const n = v => (Number.isFinite(+v) && v !== null && v !== '' ? Math.round(+v) : null);
  return {condition: f.condition || null, hi: n(f.temperature), lo: n(f.templow)};
}

// ── Profile and household fields ────────────────────────────────────────────────────────────────────────────────────
/**
 * calExtras {todos, wx}: to-dos and the forecast on the Calendar page. A display saved before 3.1.0 has neither until it's switched on
 * (updates never change a display's look); a new display has both.
 */
export const CAL_EXTRAS_NEW = {todos: true, wx: true};
export function cleanCalExtras(v) {
  return v && typeof v === 'object' && !Array.isArray(v) ? {todos: v.todos === true, wx: v.wx === true} : {todos: false, wx: false};
}

/** calPageOff: calendars hidden from the Calendar page with its chips (Home's Up next still has them). */
export const cleanCalPageOff = v => (Array.isArray(v) ? [...new Set(v.filter(s => typeof s === 'string' && /^(calendar|todo)\.\w+$/.test(s)))].slice(0, 100) : []);

/** The page's events: without those hidden by its chips. */
export const calPageShown = (events, off) => (off?.length ? events.filter(e => !off.includes(e.calendarId)) : events);
