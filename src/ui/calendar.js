// Calendar: the month with busy days marked, and the events of the chosen day (or what's coming up).
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText} from '../core/time.js';
import {colorFor} from './home.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';

const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** The 6-week grid (Sunday first) that shows `month` (any date in it). */
export function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  return Array.from({length: 42}, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * Days an event covers. Home Assistant's end is the first moment after the event, for timed and all-day events alike, so one
 * that ends at midnight isn't on the day that starts then. Without a usable end, the event is on the day it starts.
 */
export function eventDays(e) {
  const out = [], last = new Date(Math.max(+e.start, +e.end - 1 || 0));
  for (let d = startOfDay(e.start); d <= last && out.length < 62; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(dayKey(d));
  return out.length ? out : [dayKey(e.start)];
}

function dayLabel(d, now) {
  const diff = Math.round((startOfDay(d) - startOfDay(now)) / 864e5);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return d.toLocaleDateString('en-US', {weekday: 'long', month: 'short', day: 'numeric'});
}

function evRow(e, use24) {
  const time = e.allDay ? 'All day' : `${timeText(e.start, use24)} – ${timeText(e.end, use24)}`;
  return `<div class="ev" style="--c:${e.color}" data-key="ce-${esc(e.key)}"><span class="bar"></span><div><b>${esc(e.title)}</b><span>${esc(time)}${e.where ? ` · ${esc(e.where)}` : ''}</span></div><div class="when">${esc(e.calendar)}</div></div>`;
}

/** Calendar's blocks: the month, and the events. */
export function calendarBlocks({layout}) {
  const ids = ['card.month', 'card.events'], kind = layout?.name;
  return {items: {'card.month': {name: 'Month', icon: 'calendar', px: kind === 'mini' ? 240 : 330}, 'card.events': {name: 'Events', icon: 'tasks'}}, std: isStacked(kind) ? [ids] : padColumns(ids.map(id => [id]), kind === 'wide' ? 3 : 2)};
}

export function renderCalendar(ctx) {
  const {m, now, use24, cal} = ctx;
  const month = cal.month, grid = monthGrid(month);
  const byDay = new Map();
  for (const e of cal.events) for (const k of eventDays(e)) (byDay.get(k) || byDay.set(k, []).get(k)).push(e);
  const today = dayKey(now), sel = cal.day;
  let groups;
  if (sel) {
    const d = grid.find(x => dayKey(x) === sel) || now;
    groups = [[d, byDay.get(sel) || []]];
  } else {
    const thisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
    const from = thisMonth ? startOfDay(now) : new Date(month.getFullYear(), month.getMonth(), 1);
    groups = grid.filter(d => d >= from && (d.getMonth() === month.getMonth() || thisMonth)).map(d => [d, byDay.get(dayKey(d)) || []]).filter(([, evs]) => evs.length);
  }
  const used = [...new Set(cal.events.map(e => e.calendarId))];
  const legend = m.calendars.filter(c => used.includes(c.id));
  const monthCard = `<section class="card" data-key="cal-month"><div class="card-h"><h3>${month.toLocaleDateString('en-US', {month: 'long', year: 'numeric'})}</h3></div><div class="month">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(x => `<div class="dow">${x}</div>`).join('')}
      ${grid.map(d => { const k = dayKey(d); return `<button data-act="cal-day" data-v="${k}" class="${d.getMonth() !== month.getMonth() ? 'out' : ''} ${k === today ? 'today' : ''} ${byDay.has(k) ? 'has' : ''} ${k === sel ? 'picked' : ''}">${d.getDate()}</button>`; }).join('')}</div>
      ${legend.length ? `<div class="legend">${legend.map(c => `<div style="--c:${colorFor(c.id)}"><i></i>${esc(c.name)}</div>`).join('')}</div>` : ''}</section>`;
  const eventsCard = `<section class="card scroll" data-key="cal-list">${cal.loading && !cal.events.length ? '<div class="empty">Loading…</div>'
      : groups.length ? groups.map(([d, evs]) => `<div class="day"><h4>${esc(dayLabel(d, now))}</h4>${evs.length ? evs.map(e => evRow(e, use24)).join('') : '<div class="empty" style="padding:8px 4px">Nothing planned.</div>'}</div>`).join('')
      : `<div class="empty">${m.calendars.length ? 'Nothing on the calendar.' : 'No calendars in Home Assistant yet.'}</div>`}</section>`;
  return `<div class="view" data-key="calendar"><div class="page-h"><h1>Calendar</h1>
    <div class="end"><button class="iconbtn sm" data-act="cal-month" data-d="-1" aria-label="Previous month"><span style="display:grid;transform:scaleX(-1)">${icon('chev')}</span></button><button class="chip" data-act="cal-today">Today</button><button class="iconbtn sm" data-act="cal-month" data-d="1" aria-label="Next month">${icon('chev')}</button></div></div>
  ${pageGrid(ctx, 'calendar', calendarBlocks(ctx), 'cal', ids => ids.map(id => (id === 'card.month' ? monthCard : eventsCard)).join('')) || `<div class="cal">${monthCard}${eventsCard}</div>`}</div>`;
}
