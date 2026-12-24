// Time-of-day helpers: wallpaper phase, greeting, clock and agenda formatting.

export function phaseOf(hour) { return hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk'; }
export function greetingOf(hour) { return hour < 5 ? 'Good Night' : hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : hour < 21 ? 'Good Evening' : 'Good Night'; }
/** "Good Afternoon, Sam!", or "Good Afternoon!" with nobody named. */
export function greetingFor(hour, name) {
  const first = String(name || '').trim().split(/\s+/)[0];
  return `${greetingOf(hour)}${first ? `, ${first}` : ''}!`;
}
export function isEvening(hour) { return hour >= 18 || hour < 5; }

/** {time: '10:05', ampm: 'AM'} or {time: '22:05', ampm: ''} — follows the HA user's 12/24 h setting. */
export function clockParts(d, use24 = false, locale) {
  if (use24) return {time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, ampm: ''};
  const h = d.getHours() % 12 || 12;
  return {time: `${h}:${String(d.getMinutes()).padStart(2, '0')}`, ampm: d.getHours() < 12 ? 'AM' : 'PM', locale};
}

export function timeText(d, use24 = false) { const c = clockParts(d, use24); return c.ampm ? `${c.time} ${c.ampm}` : c.time; }

// One formatter for each set of options (3.1.1): making one is slow, and toLocaleDateString makes a new one at every call, so a
// month of days on the Calendar page made dozens on every redraw. Made again after the browser's time zone changes (a phone that
// traveled), checked at most once a minute.
const US_FORMATS = new Map();
let usZone = '', usZoneAt = 0;
/** The same text as `d.toLocaleDateString('en-US', opts)` (or the time and date-and-time versions, with those options). */
export function usDate(d, opts) {
  if (!(d instanceof Date) || Number.isNaN(+d)) return new Date(d).toLocaleDateString('en-US', opts);   // 'Invalid Date', as before
  const now = Date.now();
  if (now - usZoneAt > 60e3) {
    usZoneAt = now;
    const y = new Date(now).getFullYear(), zone = `${new Date(y, 0, 1).getTimezoneOffset()}|${new Date(y, 6, 1).getTimezoneOffset()}`;
    if (zone !== usZone) { usZone = zone; US_FORMATS.clear(); }
  }
  const key = JSON.stringify(opts);
  let f = US_FORMATS.get(key);
  if (!f) US_FORMATS.set(key, f = new Intl.DateTimeFormat('en-US', opts));
  return f.format(d);
}

/**
 * A Home Assistant calendar event's start, end and whether it's all day. {date} is a whole day here, {dateTime} a moment.
 * null without a usable start; without a usable end, an all-day event lasts the day and a timed one is just its start.
 */
export function eventTimes(e) {
  const when = t => { const d = t?.dateTime ? new Date(t.dateTime) : t?.date ? new Date(`${t.date}T00:00:00`) : null; return d && !Number.isNaN(+d) ? d : null; };
  const start = when(e?.start), allDay = !e?.start?.dateTime;
  if (!start) return null;
  const end = when(e.end);
  return {start, allDay, end: end && end > start ? end : allDay ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1) : start};
}

/** "Now", "3:30 PM", "Tue 9:00 AM", "All day", "Tue · All day". `date` (GitHub #24, profile `upNextDate`): 'md' or 'dm' puts the date
 * after the weekday on every day but today ("Sun 12/27", "Sun 27/12"). */
export function whenText(ev, now = new Date(), use24 = false, date = 'off') {
  const start = ev.start, end = ev.end;
  if (start <= now && end > now) return ev.allDay ? 'All day' : 'Now';   // ongoing (multi-day all-day events too)
  const sameDay = start.toDateString() === now.toDateString();
  // A week or more away the weekday is today's again, so the date follows it, written the US way like every date (3.1.0): "Thu 12/31"
  const far = start - new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7) >= 0;
  const md = date === 'md' || date === 'dm' ? (date === 'md' ? `${start.getMonth() + 1}/${start.getDate()}` : `${start.getDate()}/${start.getMonth() + 1}`) : null;
  const day = sameDay ? '' : md ? `${usDate(start, {weekday: 'short'})} ${md}` : usDate(start, far ? {weekday: 'short', month: 'numeric', day: 'numeric'} : {weekday: 'short'}).replace(',', '');
  if (ev.allDay) return day ? `${day} · All day` : 'All day';
  return `${day ? day + ' ' : ''}${timeText(start, use24)}`;
}

/** "Saturday 6:30 AM" — the weekday, never a date (an alarm is always within the week). */
export function alarmWhen(at, use24 = false) {
  return `${usDate(at, {weekday: 'long'})} ${timeText(at, use24)}`;
}

/** "in 45 min", "in 7 h 5 min", "in 2 days". */
export function untilText(at, now = new Date()) {
  const mins = Math.max(0, Math.round((at - now) / 6e4));
  if (mins < 60) return `in ${mins} min`;
  if (mins < 48 * 60) return `in ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  return `in ${Math.round(mins / 1440)} days`;
}

/** "just now", "12 min ago", "3 h ago", "2 days ago". */
export function agoText(at, now = new Date()) {
  const mins = Math.max(0, Math.round((now - at) / 6e4));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 48 * 60) return `${Math.floor(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
}
