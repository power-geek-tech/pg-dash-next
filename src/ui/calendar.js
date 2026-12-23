// Calendar: a month like Google Calendar's on tablets and computers (events inside each day's box), and a list by day on phones
// and Mini. Day and Week (3.0.7) are a timeline under an all-day strip, or the list of those days on phones and Mini. A tap on a day or "+N more" lists its events; a tap on an event shows its details.
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText} from '../core/time.js';
import {colorFor} from './home.js';
import {monthWeeks, weekSegments, weekFit, monthCap, dayEvents, listDays, eventProgress, shortTime, lastDayOf, isBarEvent, calRange, timelineHours, dayBlocks, rangeDays, cleanCalView} from '../core/calmonth.js';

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
  const {cal, now} = ctx, today = dayKey(now), view = cleanCalView(cal.view), r = calRange(view, cal.at || cal.month);
  const days = view === 'month' ? listDays(events, cal.month, now) : rangeDays(events, r.from, r.to, now);
  const rows = days.map(([d, evs]) => {
    const isToday = dayKey(d) === today;
    return `<div class="cl-day${isToday ? ' today' : ''}" data-key="cd-${dayKey(d)}"><div class="cl-date"><small>${isToday ? 'Today' : esc(d.toLocaleDateString('en-US', {weekday: 'short'}))}</small><b>${d.getDate()}</b></div><div class="cl-evs">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : `<div class="cl-none">Nothing planned${isToday ? ' today' : ''}</div>`}</div></div>`;
  }).join('');
  return `<section class="card scroll cl" data-key="cal-list">${rows || `<div class="empty">Nothing else this ${view === 'week' ? 'week' : 'month'}.</div>`}</section>`;
}

const hourLabel = (h, use24) => (use24 ? `${String(h).padStart(2, '0')}:00` : `${h % 12 || 12} ${h < 12 || h === 24 ? 'AM' : 'PM'}`);

/** Day and Week on tablets and computers: the days across the top, the all-day strip, then the timeline (it scrolls when it's taller). */
function calTimeCard(ctx, events) {
  const {cal, layout, now, use24} = ctx, view = cleanCalView(cal.view), r = calRange(view, cal.at), n = view === 'day' ? 1 : 7;
  const days = Array.from({length: n}, (_, i) => new Date(r.from.getFullYear(), r.from.getMonth(), r.from.getDate() + i)), today = dayKey(now);
  // The all-day strip: a week's bars in lanes as on the month, or one day's bars one under another; three rows, then "+N more".
  const segs = n === 7 ? weekSegments(events, r.from).filter(g => g.bar)
    : dayEvents(events, r.from).filter(isBarEvent).map((e, k) => ({e, s: 0, l: 0, k, bar: true, fromBefore: startOfDay(e.start) < r.from, goesOn: lastDayOf(e) > r.from}));
  const rowsUsed = segs.reduce((a, g) => Math.max(a, g.k + 1), 0), cap = Math.min(3, rowsUsed), {shown, more} = cap ? weekFit(segs, cap) : {shown: [], more: []};
  const bars = shown.map(g => `<button class="cm-e bar${g.fromBefore ? ' from' : ''}${g.goesOn ? ' on' : ''}${g.e.end <= now ? ' past' : ''}" style="--c:${g.e.color};grid-column:${g.s + 2}/${g.l + 3};grid-row:${g.k + 1}" data-act="cal-event" data-v="${esc(g.e.key)}" title="${esc(g.e.title)}">${esc(g.e.title)}</button>`).join('')
    + more.map((m, i) => (m && i < n ? `<button class="cm-more" style="grid-column:${i + 2};grid-row:${cap}" data-act="cal-day" data-v="${dayKey(days[i])}">+${m} more</button>` : '')).join('');
  const cols = `grid-template-columns:52px repeat(${n},minmax(0,1fr))`;
  const head = days.map(d => `<button class="ct-d${dayKey(d) === today ? ' today' : ''}" data-act="cal-day" data-v="${dayKey(d)}" aria-label="${esc(longDay(d))}"><small>${esc(d.toLocaleDateString('en-US', {weekday: 'short'}))}</small><b>${d.getDate()}</b></button>`).join('');
  const hrs = timelineHours(events, r.from, r.to), span = hrs.to - hrs.from, mins = span * 60;
  const chrome = (layout?.name === 'portrait' ? 210 : 120) + 56 + (cap ? cap * 24 + 8 : 0);
  const hourPx = Math.max(34, Math.floor(((layout?.height || 800) - chrome) / span));
  const pct = m => `${(((m - hrs.from * 60) / mins) * 100).toFixed(3)}%`;
  const columns = days.map(d => {
    const blocks = dayBlocks(events, d).filter(b => b.b > hrs.from * 60 && b.a < hrs.to * 60).map(b => {
      const e = b.e, a = Math.max(b.a, hrs.from * 60), z = Math.min(b.b, hrs.to * 60), tall = (z - a) / 60 * hourPx >= 38;
      return `<button class="ct-e${e.end <= now ? ' past' : ''}${tall ? ' tall' : ''}" style="--c:${e.color};top:${pct(a)};height:${(((z - a) / mins) * 100).toFixed(3)}%;left:${((b.col / b.cols) * 100).toFixed(2)}%;width:${(100 / b.cols).toFixed(2)}%" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}"><b>${esc(e.title)}</b><small>${esc(view === 'day' ? [eventWhen(e, use24), e.where].filter(Boolean).join(' · ') : shortTime(e.start, use24))}</small></button>`;
    }).join('');
    const nowM = (now - startOfDay(now)) / 6e4, line = dayKey(d) === today && nowM >= hrs.from * 60 && nowM < hrs.to * 60 ? `<i class="ct-now" style="top:${pct(nowM)}"></i>` : '';
    return `<div class="ct-col${dayKey(d) === today ? ' today' : ''}">${blocks}${line}</div>`;
  }).join('');
  const labels = Array.from({length: span}, (_, i) => `<span style="top:${((i / span) * 100).toFixed(3)}%">${i ? hourLabel(hrs.from + i, use24) : ''}</span>`).join('');
  const tall = layout?.height ? Math.max(260, layout.height - (layout.name === 'portrait' ? 210 : 120) + 30) : 0;
  return `<section class="card ct ct-${view}" data-key="cal-time-${view}"${tall ? ` style="min-height:${tall}px"` : ''}><div class="ct-head" style="${cols}"><div></div>${head}</div>
    ${cap ? `<div class="ct-all" style="${cols};grid-template-rows:repeat(${cap},22px)">${bars}</div>` : ''}
    <div class="ct-body" data-key="ct-body-${dayKey(r.from)}"><div class="ct-grid" style="${cols};height:${span * hourPx}px;--hrs:${span}"><div class="ct-hrs">${labels}</div>${columns}</div></div></section>`;
}

function calMonthCard(ctx, events) {
  const {cal, layout} = ctx, weeks = monthWeeks(cal.month), cap = monthCap(layout?.height, weeks.length, layout?.name);
  const tall = layout?.height ? Math.max(260, layout.height - (layout.name === 'portrait' ? 210 : 120) + 30) : 0;   // fills the screen where the page doesn't
  return `<section class="card cm" data-key="cal-month"${tall ? ` style="min-height:${tall}px"` : ''}><div class="cm-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div>${x}</div>`).join('')}</div>
    <div class="cm-weeks">${weeks.map(ws => weekRow(ws, events, cap, {...ctx, month: cal.month})).join('')}</div></section>`;
}

/** The heading: "December 2026", "Dec 20 – 26, 2026", or "Wednesday, December 23". */
export function calTitle(view, at) {
  if (view === 'day') return at.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric', ...(at.getFullYear() !== new Date().getFullYear() ? {year: 'numeric'} : {})});
  if (view === 'week') {
    const {from} = calRange('week', at), to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6), mo = d => d.toLocaleDateString('en-US', {month: 'short'});
    if (from.getFullYear() !== to.getFullYear()) return `${mo(from)} ${from.getDate()}, ${from.getFullYear()} – ${mo(to)} ${to.getDate()}, ${to.getFullYear()}`;
    return `${mo(from)} ${from.getDate()} – ${from.getMonth() === to.getMonth() ? '' : `${mo(to)} `}${to.getDate()}, ${to.getFullYear()}`;
  }
  return at.toLocaleDateString('en-US', {month: 'long', year: 'numeric'});
}

export function renderCalendar(ctx) {
  const {m, cal} = ctx, month = cal.month, list = calListView(ctx.layout), view = cleanCalView(cal.view), at = cal.at || month;
  const used = [...new Set(cal.events.map(e => e.calendarId))], legend = m.calendars.filter(c => used.includes(c.id));
  const chips = legend.length > 1 ? `<div class="cal-leg">${legend.map(c => `<span style="--c:${c.color || colorFor(c.id)}"><i></i>${esc(c.name)}</span>`).join('')}</div>` : '';
  const body = !m.calendars.length ? '<section class="card"><div class="empty">No calendars in Home Assistant yet.</div></section>'
    : cal.loading && !cal.events.length && list ? '<section class="card"><div class="empty">Loading…</div></section>'
    : list ? calListCard(ctx, cal.events) : view === 'month' ? calMonthCard(ctx, cal.events) : calTimeCard({...ctx, cal: {...cal, at}}, cal.events);
  const word = {day: 'day', week: 'week', month: 'month'}[view];
  const seg = `<div class="seg cal-seg" role="group" aria-label="Calendar view">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month']].map(([v, t]) => `<button data-act="cal-view" data-v="${v}" aria-pressed="${v === view}">${t}</button>`).join('')}</div>`;
  return `<div class="view" data-key="calendar"><div class="cal-page${list ? ' cal-list' : ' cal-month'} cal-v-${view}"><div class="page-h cal-h"><h1>${esc(calTitle(view, at))}</h1>${list ? '' : chips}
    <div class="end">${seg}<button class="iconbtn sm" data-act="cal-month" data-d="-1" aria-label="Previous ${word}"><span style="display:grid;transform:scaleX(-1)">${icon('chev')}</span></button><button class="chip" data-act="cal-today">Today</button><button class="iconbtn sm" data-act="cal-month" data-d="1" aria-label="Next ${word}">${icon('chev')}</button></div></div>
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
