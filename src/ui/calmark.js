// Whose calendar an event is from: a dot in the calendar's color and a short name. Clock Mode uses it; the Calendar page can too.
import {esc} from './html.js';

/** A calendar's name, short enough for a tag: "Mia's Calendar" → "Mia", "Family calendar" → "Family". At most 12 characters. */
export function calendarShortName(name) {
  const s = String(name || '').replace(/\bcalendar\b/gi, '').replace(/['’]s\s*$/i, '').replace(/\s+/g, ' ').trim() || String(name || '').trim();
  return s.length > 12 ? `${s.slice(0, 11).trimEnd()}…` : s;
}

/** Does this display show events from more than one calendar? With just one, there is nothing to tell apart. */
export function severalCalendars(m, p) {
  const off = p.calendarsOff || [];
  return (m.calendars || []).filter(c => !off.includes(c.id)).length > 1;
}

/** The marker's two parts for an event ({calendar, color}): the dot goes before the title, the tag after it. */
export function calendarMark(e) {
  return {
    dot: `<i class="cal-dot" style="--c:${esc(e.color || 'currentColor')}" aria-hidden="true"></i>`,
    tag: `<small class="cal-tag" title="${esc(e.calendar || '')}">${esc(calendarShortName(e.calendar))}</small>`,
  };
}
