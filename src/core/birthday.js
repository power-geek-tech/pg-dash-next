// Birthdays (profile `birthdays`, per display): a list of people to celebrate, and optionally a Home Assistant calendar of birthdays.
// While someone's celebration is on, the birthday overlay (src/ui/birthday.js) decorates the dashboard on top of whatever theme shows.
// Days are Home Assistant's (schedule.js dateIn), so a celebration starts and ends at the house's midnight, at the next redraw.
import {dateIn, MONTH_NAMES, WEEKDAY_NAMES} from './schedule.js';
import {zDate, zDay, zMonth, zWeekday, zYear} from './zone.js';

export const MAX_BIRTHDAYS = 30;
/** How long to celebrate, as days either side of the birthday: the day, a weekend (2 days either side), a week (3 either side). */
export const BIRTHDAY_SPANS = {day: 0, weekend: 2, week: 3};
export const SPAN_NAMES = {day: 'The day', weekend: '5 days (2 either side)', week: 'The week (3 either side)'};
/** How long "Show it now" in Settings shows the overlay for. */
export const PREVIEW_MS = 60000;

const bdInt = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const bdText = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
// A photo: Home Assistant's own (/api/image/serve/…, as person and area pictures use) or a web address. No data: URLs, so the profile stays small.
const bdPhoto = v => (typeof v === 'string' && /^(\/api\/image\/serve\/[\w-]+\/[\w-]+|\/local\/[\w./-]+|https?:\/\/\S+)$/.test(v.trim()) && v.length <= 500 ? v.trim() : null);

/** One recipient, cleaned, or null: a Home Assistant person or a typed name, with a month and day that exist (Feb 29 is allowed). */
function bdEntry(e, i) {
  if (!e || typeof e !== 'object' || !bdInt(e.m, 1, 12) || !bdInt(e.d, 1, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][e.m - 1])) return null;
  const person = typeof e.person === 'string' && e.person.startsWith('person.') ? e.person : null, name = bdText(e.name, 40);
  return {id: typeof e.id === 'string' && /^b\d{1,6}$/.test(e.id) ? e.id : `b${i + 1}`, person, name: person ? '' : name, photo: person ? null : bdPhoto(e.photo),
    m: e.m, d: e.d, year: bdInt(e.year, 1900, 2100) ? e.year : null, span: Object.hasOwn(BIRTHDAY_SPANS, e.span) ? e.span : 'day'};
}

/** The saved birthdays, cleaned. Missing (every profile before 2.17) is an empty list, on, with no calendar: nothing shows until someone is added. */
export function normalizeBirthdays(b) {
  const seen = new Set();
  const list = (Array.isArray(b?.list) ? b.list : []).map(bdEntry).filter(Boolean).map(e => {
    let id = e.id; for (let n = 1; seen.has(id); n++) id = `b${n}`;
    seen.add(id); return {...e, id};
  }).slice(0, MAX_BIRTHDAYS);
  return {on: b?.on !== false, list, calendar: typeof b?.calendar === 'string' && b.calendar.startsWith('calendar.') ? b.calendar : null};
}

const bdDayNo = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
const bdLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

/** Days from the nearest birthday to today (-3 means it's in 3 days, 2 means it was 2 days ago), with the year it falls in. Feb 29 is Feb 28 in other years. */
export function birthdayOffset({m, d}, today) {
  let best = null;
  for (const y of [today.y - 1, today.y, today.y + 1]) {
    const dd = m === 2 && d === 29 && !bdLeap(y) ? 28 : d, off = bdDayNo(today.y, today.m, today.d) - bdDayNo(y, m, dd);
    if (!best || Math.abs(off) < Math.abs(best.off)) best = {off, y};
  }
  return best;
}

/**
 * A calendar event that names a birthday: its name, from the title ("Mia's birthday", "Birthday: Leo", "Sam 🎂"), and the birth year
 * when the title or description has one in brackets ("Mia's birthday (2018)"). Only all-day events count. Null for anything else.
 */
export function eventBirthday(e) {
  if (!e?.allDay || typeof e.title !== 'string') return null;
  const year = +((e.title + ' ' + (e.description || '')).match(/\((\d{4})\)/)?.[1] || 0);
  const name = e.title.replace(/\(\d{4}\)/g, '').replace(/[\u{1F300}-\u{1FAFF}☀-➿️]/gu, '')
    .replace(/\b(happy\s+)?(birthday|bday|b-day)\b\s*:?/gi, '').replace(/['’]s\b/g, '').replace(/[-–:·|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return name ? {name: name.slice(0, 40), year: bdInt(year, 1900, 2100) ? year : null} : null;
}

/**
 * Who is being celebrated today: [{id, name, photo, age, off}] (off as birthdayOffset), the birthday's own day first, then the nearest.
 * `people` gives a person's name and picture ({id: {name, picture}}); `events` are the birthday calendar's (eventTimes form).
 * `preview` (Settings → Show it now) shows the first in the list, or an example, as if today were the birthday.
 */
export function birthdaysNow(b, {now = new Date(), tz, people = {}, events = [], preview = false} = {}) {
  const s = normalizeBirthdays(b), today = dateIn(now, tz), out = [];
  if (!s.on && !preview) return out;
  for (const e of s.list) {
    const who = e.person ? people[e.person] : null, name = e.person ? who?.name : e.name;
    if (!name) continue;
    const at = birthdayOffset(e, today);
    if (Math.abs(at.off) > BIRTHDAY_SPANS[e.span]) continue;
    out.push({id: e.id, name, photo: e.person ? who?.picture || null : e.photo, age: e.year && at.y - e.year > 0 ? at.y - e.year : null, off: at.off});
  }
  const t = bdDayNo(today.y, today.m, today.d);
  for (const ev of s.calendar ? events : []) {
    if (ev.calendarId && ev.calendarId !== s.calendar) continue;
    const hit = eventBirthday(ev), st = ev.start && new Date(ev.start);
    if (!hit || !st) continue;
    const off = t - bdDayNo(zYear(st), zMonth(st) + 1, zDay(st));   // all-day starts are local dates
    if (off !== 0 || out.some(x => x.name.toLowerCase() === hit.name.toLowerCase())) continue;
    out.push({id: `cal-${hit.name}`, name: hit.name, photo: null, age: hit.year && today.y - hit.year > 0 ? today.y - hit.year : null, off: 0});
  }
  if (preview && !out.length) {
    const e = s.list[0], who = e?.person ? people[e.person] : null;
    out.push({id: 'preview', name: (e?.person ? who?.name : e?.name) || 'Sam', photo: e ? (e.person ? who?.picture || null : e.photo) : null, age: e?.year ? today.y - e.year : null, off: 0});
  }
  return out.sort((a, b) => Math.abs(a.off) - Math.abs(b.off) || a.off - b.off).slice(0, 3);
}

/** Names together: "Mia", "Mia & Leo", "Mia, Leo & Sam". */
export function namesText(list) {
  const n = list.map(x => x.name);
  return n.length < 2 ? n[0] || '' : `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}`;
}

/** The line under the greeting for the first one: "Turns 8 today", "Turned 8 yesterday", "Turns 8 on Saturday", "Birthday today". */
export function birthdayLine(x, now = new Date()) {
  if (!x) return '';
  const day = zDate(zYear(now), zMonth(now), zDay(now) - x.off), wd = WEEKDAY_NAMES[zWeekday(day)];
  const when = x.off === 0 ? 'today' : x.off === 1 ? 'yesterday' : x.off === -1 ? 'tomorrow' : `on ${wd}`;
  if (x.age) return `${x.off > 0 ? 'Turned' : 'Turns'} ${x.age} ${when}`;
  return x.off === 0 ? 'Birthday today' : x.off > 0 ? `Birthday was ${when}` : `Birthday ${when}`;
}

/** A recipient's date in words: "May 12, 2018" or "May 12". */
export const birthdayDate = e => `${MONTH_NAMES[e.m - 1].slice(0, 3)} ${e.d}${e.year ? `, ${e.year}` : ''}`;

/** A new recipient: the first household person not on the list, else a typed name; today's date where the house is. */
export function newBirthday(b, {people = [], now = new Date(), tz} = {}) {
  const s = normalizeBirthdays(b), t = dateIn(now, tz), taken = new Set(s.list.map(e => e.person));
  const person = people.find(id => !taken.has(id)) || null;
  let n = s.list.length + 1; while (s.list.some(e => e.id === `b${n}`)) n++;
  return {...s, list: [...s.list, {id: `b${n}`, person, name: '', photo: null, m: t.m, d: t.d, year: null, span: 'day'}]};
}

/**
 * One change from Settings to recipient `id`: `who` (a person's id, or '' for a typed name), `name`, `photo`, `m`, `d`, `year`
 * ('' clears it), `span`, or `remove`. A value that doesn't fit leaves the list as it was. Feb 30 becomes Feb 29.
 */
export function editBirthday(b, id, field, value) {
  const s = normalizeBirthdays(b), i = s.list.findIndex(e => e.id === id);
  if (i < 0) return s;
  if (field === 'remove') return {...s, list: s.list.filter(e => e.id !== id)};
  const e = s.list[i];
  let next = e;
  if (field === 'who') next = value ? {...e, person: value, name: '', photo: null} : {...e, person: null};
  else if (field === 'name' || field === 'photo') next = {...e, [field]: value};
  else if (field === 'year') next = {...e, year: value === '' || value == null ? null : +value};
  else if (field === 'm') { const m = +value; next = {...e, m, d: Math.min(e.d, [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1] || e.d)}; }
  else if (field === 'd') next = {...e, d: +value};
  else if (field === 'span') next = {...e, span: value};
  const clean = normalizeBirthdays({...s, list: s.list.map((x, j) => (j === i ? next : x))});
  return clean.list.length === s.list.length ? clean : s;
}
