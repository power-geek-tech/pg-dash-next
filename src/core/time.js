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

/** "Now", "3:30 PM", "Tue 9:00 AM", "All day", "Tue · All day". */
export function whenText(ev, now = new Date(), use24 = false) {
  const start = ev.start, end = ev.end;
  if (start <= now && end > now) return ev.allDay ? 'All day' : 'Now';   // ongoing (multi-day all-day events too)
  const sameDay = start.toDateString() === now.toDateString();
  const day = sameDay ? '' : start.toLocaleDateString('en-US', {weekday: 'short'});
  if (ev.allDay) return day ? `${day} · All day` : 'All day';
  return `${day ? day + ' ' : ''}${timeText(start, use24)}`;
}

/** "Saturday 6:30 AM" — the weekday, never a date (an alarm is always within the week). */
export function alarmWhen(at, use24 = false) {
  return `${at.toLocaleDateString('en-US', {weekday: 'long'})} ${timeText(at, use24)}`;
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
