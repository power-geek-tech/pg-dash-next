// Calendar: a month like Google Calendar's on tablets and computers (events inside each day's box), and a list by day on phones
// and Mini. A tap on a day or "+N more" lists its events; a tap on an event shows its details.
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText} from '../core/time.js';
import {colorFor} from './home.js';
import {monthWeeks, weekSegments, weekFit, monthCap, dayEvents, listDays, eventProgress, shortTime, lastDayOf, isBarEvent} from '../core/calmonth.js';

const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const calClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;   // sheets.js's closeX, without the import

/** The 6-week grid (Sunday first) that shows `month` (any date in it): the range the page loads events for. */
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

/** A day key ("2026-4-13", month from 0) back to its date. */
export const keyDay = k => { const [y, mo, d] = String(k).split('-').map(Number); return new Date(y, mo, d); };

/** The list view on phones and Mini; the month on every other layout. */
export const calListView = layout => layout?.name === 'phone' || layout?.name === 'mini';

const longDay = d => d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});

/** An event's time in words: "All day", "6:30 PM – 8:30 PM", or its days when it runs across several. */
export function eventWhen(e, use24) {
  const multi = +lastDayOf(e) !== +startOfDay(e.start), short = d => d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  if (e.allDay) return multi ? `${short(e.start)} – ${short(lastDayOf(e))}` : 'All day';
  if (multi) return `${short(e.start)}, ${timeText(e.start, use24)} – ${short(e.end)}, ${timeText(e.end, use24)}`;
  return `${timeText(e.start, use24)} – ${timeText(e.end, use24)}`;
}

/** One week row of the month: the day boxes behind, the events on top, and "+N more" where a day is full. */
function weekRow(ws, events, cap, {month, now, use24}) {
  const segs = weekSegments(events, ws), {shown, more} = weekFit(segs, cap), today = dayKey(now);
  const days = Array.from({length: 7}, (_, i) => new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i));
  const cells = days.map((d, i) => {
    const n = segs.filter(g => g.s <= i && g.l >= i).length;
    return `<button class="cm-day${d.getMonth() !== month.getMonth() ? ' out' : ''}${dayKey(d) === today ? ' today' : ''}" data-act="cal-day" data-v="${dayKey(d)}" aria-label="${esc(longDay(d))}${n ? `, ${n} event${n === 1 ? '' : 's'}` : ''}"><span class="cm-n">${d.getDate()}</span></button>`;
  }).join('');
  const evs = shown.map(g => {
    const e = g.e, pos = `grid-column:${g.s + 1}/${g.l + 2};grid-row:${g.k + 2}`, past = e.end <= now ? ' past' : '';
    if (g.bar) return `<button class="cm-e bar${g.fromBefore ? ' from' : ''}${g.goesOn ? ' on' : ''}${past}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}">${esc(e.title)}</button>`;
    return `<button class="cm-e timed${past}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}"><i></i><small>${esc(shortTime(e.start, use24))}</small><span>${esc(e.title)}</span></button>`;
  }).join('');
  const plus = more.map((n, i) => (n ? `<button class="cm-more" style="grid-column:${i + 1};grid-row:${cap + 1}" data-act="cal-day" data-v="${dayKey(days[i])}">+${n} more</button>` : '')).join('');
  return `<div class="cm-wk" style="grid-template-rows:30px repeat(${cap},22px)" data-key="cw-${dayKey(ws)}"><div class="cm-bg">${cells}</div>${evs}${plus}</div>`;
}

/** An event as a card, for the list view and the day popup. */
function eventCard(e, {now, use24}) {
  const pct = eventProgress(e, now), bar = isBarEvent(e);
  const sub = [eventWhen(e, use24), e.where, e.calendar].filter(Boolean).map(esc).join(' · ');
  return `<button class="cl-e${bar ? ' bar' : ''}${e.end <= now ? ' past' : ''}" style="--c:${e.color}" data-act="cal-event" data-v="${esc(e.key)}" data-key="ce-${esc(e.key)}"><b>${esc(e.title)}</b><span>${sub}</span>${pct != null ? `<span class="cl-prog"><i style="width:${Math.round(pct * 100)}%"></i></span>` : ''}</button>`;
}

function calListCard(ctx, events) {
  const {cal, now} = ctx, today = dayKey(now);
  const rows = listDays(events, cal.month, now).map(([d, evs]) => {
    const isToday = dayKey(d) === today;
    return `<div class="cl-day${isToday ? ' today' : ''}" data-key="cd-${dayKey(d)}"><div class="cl-date"><small>${isToday ? 'Today' : esc(d.toLocaleDateString('en-US', {weekday: 'short'}))}</small><b>${d.getDate()}</b></div><div class="cl-evs">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : '<div class="cl-none">Nothing planned today</div>'}</div></div>`;
  }).join('');
  return `<section class="card scroll cl" data-key="cal-list">${rows || '<div class="empty">Nothing else this month.</div>'}</section>`;
}

function calMonthCard(ctx, events) {
  const {cal, layout} = ctx, weeks = monthWeeks(cal.month), cap = monthCap(layout?.height, weeks.length, layout?.name);
  const tall = layout?.height ? Math.max(260, layout.height - (layout.name === 'portrait' ? 210 : 120) + 30) : 0;   // fills the screen where the page doesn't
  return `<section class="card cm" data-key="cal-month"${tall ? ` style="min-height:${tall}px"` : ''}><div class="cm-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div>${x}</div>`).join('')}</div>
    <div class="cm-weeks">${weeks.map(ws => weekRow(ws, events, cap, {...ctx, month: cal.month})).join('')}</div></section>`;
}

export function renderCalendar(ctx) {
  const {m, cal} = ctx, month = cal.month, list = calListView(ctx.layout);
  const used = [...new Set(cal.events.map(e => e.calendarId))], legend = m.calendars.filter(c => used.includes(c.id));
  const chips = legend.length > 1 ? `<div class="cal-leg">${legend.map(c => `<span style="--c:${c.color || colorFor(c.id)}"><i></i>${esc(c.name)}</span>`).join('')}</div>` : '';
  const body = !m.calendars.length ? '<section class="card"><div class="empty">No calendars in Home Assistant yet.</div></section>'
    : cal.loading && !cal.events.length && list ? '<section class="card"><div class="empty">Loading…</div></section>'
    : list ? calListCard(ctx, cal.events) : calMonthCard(ctx, cal.events);
  return `<div class="view" data-key="calendar"><div class="cal-page${list ? ' cal-list' : ' cal-month'}"><div class="page-h cal-h"><h1>${esc(month.toLocaleDateString('en-US', {month: 'long', year: 'numeric'}))}</h1>${list ? '' : chips}
    <div class="end"><button class="iconbtn sm" data-act="cal-month" data-d="-1" aria-label="Previous month"><span style="display:grid;transform:scaleX(-1)">${icon('chev')}</span></button><button class="chip" data-act="cal-today">Today</button><button class="iconbtn sm" data-act="cal-month" data-d="1" aria-label="Next month">${icon('chev')}</button></div></div>
  ${body}</div></div>`;
}

/** A day's events, from a tap on its box or its "+N more". */
export function calDaySheet(ctx, s) {
  const d = keyDay(s.day), evs = dayEvents(ctx.cal.events, d);
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('calendar')}</span><div><h2>${esc(longDay(d))}</h2><span>${evs.length ? `${evs.length} event${evs.length === 1 ? '' : 's'}` : 'Nothing planned'}</span></div><span class="end">${calClose}</span></div>
    <div class="cl-evs cal-day-list">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : '<div class="cl-none">Nothing on the calendar this day.</div>'}</div>`;
}

/** An event's details: when, where, whose calendar, and its description. '' when it's gone (another month, or deleted). */
export function calEventSheet(ctx, s) {
  const e = ctx.cal.events.find(x => x.key === s.key) || (ctx.events || []).find(x => x.key === s.key) || (ctx.tickerEvents || []).find(x => x.key === s.key);
  if (!e) return '';
  const line = (ic, text) => `<div class="ce-line">${icon(ic)}<span>${text}</span></div>`;
  const day = +lastDayOf(e) === +startOfDay(e.start) ? longDay(e.start) : '';
  return `<div class="sheet-h ce-h" style="--c:${e.color}"><span class="ce-sw"></span><div><h2>${esc(e.title)}</h2><span>${esc([day, eventWhen(e, ctx.use24)].filter(Boolean).join(' · '))}</span></div><span class="end">${calClose}</span></div>
    <div class="ce-body">${e.where ? line('pin', esc(e.where)) : ''}${line('calendar', `<i class="cal-dot" style="--c:${e.color}"></i>${esc(e.calendar)}`)}
    ${e.description ? `<p class="ce-desc">${esc(e.description)}</p>` : ''}</div>`;
}
