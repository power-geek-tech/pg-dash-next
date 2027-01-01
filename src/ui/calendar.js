// Calendar: a month like Google Calendar's on tablets and computers (events inside each day's box), and a list by day on phones
// and Mini. Day and Week (3.0.7) are a timeline under an all-day strip, or the list of those days on phones and Mini. A tap on a day or "+N more" lists its events; a tap on an event shows its details.
import {icon} from './icons.js';
import {esc} from './html.js';
import {timeText, usDate} from '../core/time.js';
import {colorFor, weatherIcon} from './home.js';
import {calCan, calWritable, dayForecast} from '../core/calextras.js';
import {monthWeeks, weekSegments, weekFit, monthCap, dayEvents, listDays, eventProgress, shortTime, lastDayOf, isBarEvent, calRange, timelineHours, dayBlocks, rangeDays, cleanCalView} from '../core/calmonth.js';
import {zDate, zDay, zMonth, zWeekday, zYear} from '../core/zone.js';

const dayKey = d => `${zYear(d)}-${zMonth(d)}-${zDay(d)}`;
const startOfDay = d => zDate(zYear(d), zMonth(d), zDay(d));
/** A calendar's person (Settings → Calendar → Photos), as a small round photo or initial; '' when it has none. */
function calFace(ctx, id, cls = '') {
  const who = ctx.calPeople?.[id], x = who && (ctx.m.people || []).find(p => p.id === who);
  if (!x) return '';
  const url = x.picture ? (ctx.hassUrl ? ctx.hassUrl(x.picture) : x.picture) : null;
  return `<span class="fam-face cal-face${cls ? ` ${cls}` : ''}" style="--c:${colorFor(x.id)}${url ? `;background-image:url('${esc(url)}')` : ''}" title="${esc(x.name)}" aria-hidden="true">${url ? '' : esc(x.name[0] || '?')}</span>`;
}

/** The day's forecast, small: its icon and high (and low, `lo`), when Settings → Calendar has it on and the forecast reaches the day. */
function calWx(ctx, d, lo = false) {
  if (!ctx.p?.calExtras?.wx) return '';
  const f = dayForecast(ctx.forecast?.daily, d);
  if (!f || f.hi == null) return '';
  return `<span class="cal-wx" title="${esc(`${f.condition || ''} ${f.hi}°${f.lo != null ? ` / ${f.lo}°` : ''}`.trim())}">${icon(weatherIcon(f.condition))}<span>${f.hi}°</span>${lo && f.lo != null ? `<em>${f.lo}°</em>` : ''}</span>`;
}

const todoCls = e => (e.todo ? ' todo' : '');

const calClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;   // sheets.js's closeX, without the import

/** The 6-week grid (Sunday first) that shows `month` (any date in it): the range the page loads events for. */
export function monthGrid(month) {
  const first = zDate(zYear(month), zMonth(month), 1);
  const start = zDate(zYear(first), zMonth(first), 1 - zWeekday(first));
  return Array.from({length: 42}, (_, i) => zDate(zYear(start), zMonth(start), zDay(start) + i));
}

/**
 * Days an event covers. Home Assistant's end is the first moment after the event, for timed and all-day events alike, so one
 * that ends at midnight isn't on the day that starts then. Without a usable end, the event is on the day it starts.
 */
export function eventDays(e) {
  const out = [], last = new Date(Math.max(+e.start, +e.end - 1 || 0));
  for (let d = startOfDay(e.start); d <= last && out.length < 62; d = zDate(zYear(d), zMonth(d), zDay(d) + 1)) out.push(dayKey(d));
  return out.length ? out : [dayKey(e.start)];
}

/** A day key ("2026-4-13", month from 0) back to its date. */
export const keyDay = k => { const [y, mo, d] = String(k).split('-').map(Number); return zDate(y, mo, d); };

/** The list view on phones and Mini; the month on every other layout. */
export const calListView = layout => layout?.name === 'phone' || layout?.name === 'mini';

const longDay = d => usDate(d, {weekday: 'long', month: 'long', day: 'numeric'});

/** An event's time in words: "All day", "6:30 PM – 8:30 PM", or its days when it runs across several. */
export function eventWhen(e, use24) {
  const multi = +lastDayOf(e) !== +startOfDay(e.start), short = d => usDate(d, {month: 'short', day: 'numeric'});
  if (e.allDay) return multi ? `${short(e.start)} – ${short(lastDayOf(e))}` : 'All day';
  if (multi) return `${short(e.start)}, ${timeText(e.start, use24)} – ${short(e.end)}, ${timeText(e.end, use24)}`;
  return `${timeText(e.start, use24)} – ${timeText(e.end, use24)}`;
}

/** One week row of the month: the day boxes behind, the events on top, and "+N more" where a day is full. */
function weekRow(ws, events, cap, ctx) {
  const {month, now, use24} = ctx;
  const segs = weekSegments(events, ws), {shown, more} = weekFit(segs, cap), today = dayKey(now);
  const days = Array.from({length: 7}, (_, i) => zDate(zYear(ws), zMonth(ws), zDay(ws) + i));
  const cells = days.map((d, i) => {
    const n = segs.filter(g => g.s <= i && g.l >= i).length;
    return `<button class="cm-day${zMonth(d) !== zMonth(month) ? ' out' : ''}${dayKey(d) === today ? ' today' : ''}" data-act="cal-day" data-v="${dayKey(d)}" aria-label="${esc(longDay(d))}${n ? `, ${n} event${n === 1 ? '' : 's'}` : ''}"><span class="cm-n">${zDay(d)}</span>${calWx(ctx, d)}</button>`;
  }).join('');
  const evs = shown.map(g => {
    const e = g.e, pos = `grid-column:${g.s + 1}/${g.l + 2};grid-row:${g.k + 2}`, past = e.end <= now ? ' past' : '';
    if (g.bar) return `<button class="cm-e bar${g.fromBefore ? ' from' : ''}${g.goesOn ? ' on' : ''}${past}${todoCls(e)}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}">${calFace(ctx, e.calendarId, 'xs')}${esc(e.title)}</button>`;
    return `<button class="cm-e timed${past}${todoCls(e)}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}">${calFace(ctx, e.calendarId, 'xs') || '<i></i>'}<small>${esc(shortTime(e.start, use24))}</small><span>${esc(e.title)}</span></button>`;
  }).join('');
  const plus = more.map((n, i) => (n ? `<button class="cm-more" style="grid-column:${i + 1};grid-row:${cap + 1}" data-act="cal-day" data-v="${dayKey(days[i])}">+${n} more</button>` : '')).join('');
  return `<div class="cm-wk" style="grid-template-rows:30px repeat(${cap},22px)" data-key="cw-${dayKey(ws)}"><div class="cm-bg">${cells}</div>${evs}${plus}</div>`;
}

/** An event as a card, for the list view and the day popup. */
function eventCard(e, ctx) {
  const {now, use24} = ctx, pct = eventProgress(e, now), bar = isBarEvent(e);
  const sub = [eventWhen(e, use24), e.where, e.calendar].filter(Boolean).map(esc).join(' · ');
  return `<button class="cl-e${bar ? ' bar' : ''}${e.end <= now ? ' past' : ''}${todoCls(e)}" style="--c:${e.color}" data-act="cal-event" data-v="${esc(e.key)}" data-key="ce-${esc(e.key)}"><b>${calFace(ctx, e.calendarId, 'xs')}${esc(e.title)}</b><span>${sub}</span>${pct != null ? `<span class="cl-prog"><i style="width:${Math.round(pct * 100)}%"></i></span>` : ''}</button>`;
}

function calListCard(ctx, events) {
  const {cal, now} = ctx, today = dayKey(now), view = cleanCalView(cal.view), r = calRange(view, cal.at || cal.month);
  const days = view === 'month' ? listDays(events, cal.month, now) : rangeDays(events, r.from, r.to, now);
  const rows = days.map(([d, evs]) => {
    const isToday = dayKey(d) === today;
    return `<div class="cl-day${isToday ? ' today' : ''}" data-key="cd-${dayKey(d)}"><div class="cl-date"><small>${isToday ? 'Today' : esc(usDate(d, {weekday: 'short'}))}</small><b>${zDay(d)}</b>${calWx(ctx, d, true)}</div><div class="cl-evs">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : `<div class="cl-none">Nothing planned${isToday ? ' today' : ''}</div>`}</div></div>`;
  }).join('');
  return `<section class="card scroll cl" data-key="cal-list">${rows || `<div class="empty">Nothing else this ${view === 'week' ? 'week' : 'month'}.</div>`}</section>`;
}

const hourLabel = (h, use24) => (use24 ? `${String(h).padStart(2, '0')}:00` : `${h % 12 || 12} ${h < 12 || h === 24 ? 'AM' : 'PM'}`);

/** Day and Week on tablets and computers: the days across the top, the all-day strip, then the timeline (it scrolls when it's taller). */
function calTimeCard(ctx, events) {
  const {cal, layout, now, use24} = ctx, view = cleanCalView(cal.view), r = calRange(view, cal.at), n = view === 'day' ? 1 : 7;
  const days = Array.from({length: n}, (_, i) => zDate(zYear(r.from), zMonth(r.from), zDay(r.from) + i)), today = dayKey(now);
  // The all-day strip: a week's bars in lanes as on the month, or one day's bars one under another; three rows, then "+N more".
  const segs = n === 7 ? weekSegments(events, r.from).filter(g => g.bar)
    : dayEvents(events, r.from).filter(isBarEvent).map((e, k) => ({e, s: 0, l: 0, k, bar: true, fromBefore: startOfDay(e.start) < r.from, goesOn: lastDayOf(e) > r.from}));
  const rowsUsed = segs.reduce((a, g) => Math.max(a, g.k + 1), 0), cap = Math.min(3, rowsUsed), {shown, more} = cap ? weekFit(segs, cap) : {shown: [], more: []};
  const bars = shown.map(g => `<button class="cm-e bar${g.fromBefore ? ' from' : ''}${g.goesOn ? ' on' : ''}${g.e.end <= now ? ' past' : ''}${todoCls(g.e)}" style="--c:${g.e.color};grid-column:${g.s + 2}/${g.l + 3};grid-row:${g.k + 1}" data-act="cal-event" data-v="${esc(g.e.key)}" title="${esc(g.e.title)}">${calFace(ctx, g.e.calendarId, 'xs')}${esc(g.e.title)}</button>`).join('')
    + more.map((m, i) => (m && i < n ? `<button class="cm-more" style="grid-column:${i + 2};grid-row:${cap}" data-act="cal-day" data-v="${dayKey(days[i])}">+${m} more</button>` : '')).join('');
  const cols = `grid-template-columns:52px repeat(${n},minmax(0,1fr))`;
  const head = days.map(d => `<button class="ct-d${dayKey(d) === today ? ' today' : ''}" data-act="cal-day" data-v="${dayKey(d)}" aria-label="${esc(longDay(d))}"><small>${esc(usDate(d, {weekday: 'short'}))}</small><b>${zDay(d)}</b>${calWx(ctx, d, view === 'day')}</button>`).join('');
  const hrs = timelineHours(events, r.from, r.to), span = hrs.to - hrs.from, mins = span * 60;
  const chrome = (layout?.name === 'portrait' ? 210 : 120) + 56 + (cap ? cap * 24 + 8 : 0);
  const hourPx = Math.max(34, Math.floor(((layout?.height || 800) - chrome) / span));
  const pct = m => `${(((m - hrs.from * 60) / mins) * 100).toFixed(3)}%`;
  const columns = days.map(d => {
    const blocks = dayBlocks(events, d).filter(b => b.b > hrs.from * 60 && b.a < hrs.to * 60).map(b => {
      const e = b.e, a = Math.max(b.a, hrs.from * 60), z = Math.min(b.b, hrs.to * 60), tall = (z - a) / 60 * hourPx >= 38;
      return `<button class="ct-e${e.end <= now ? ' past' : ''}${tall ? ' tall' : ''}${todoCls(e)}" style="--c:${e.color};top:${pct(a)};height:${(((z - a) / mins) * 100).toFixed(3)}%;left:${((b.col / b.cols) * 100).toFixed(2)}%;width:${(100 / b.cols).toFixed(2)}%" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}"><b>${esc(e.title)}</b><small>${esc(view === 'day' ? [eventWhen(e, use24), e.where].filter(Boolean).join(' · ') : shortTime(e.start, use24))}</small></button>`;
    }).join('');
    const nowM = (now - startOfDay(now)) / 6e4, line = dayKey(d) === today && nowM >= hrs.from * 60 && nowM < hrs.to * 60 ? `<i class="ct-now" style="top:${pct(nowM)}"></i>` : '';
    return `<div class="ct-col${dayKey(d) === today ? ' today' : ''}">${blocks}${line}</div>`;
  }).join('');
  const labels = Array.from({length: span}, (_, i) => `<span style="top:${((i / span) * 100).toFixed(3)}%">${i ? hourLabel(hrs.from + i, use24) : ''}</span>`).join('');
  return `<section class="card ct ct-${view}" data-key="cal-time-${view}"><div class="ct-head" style="${cols}"><div></div>${head}</div>
    ${cap ? `<div class="ct-all" style="${cols};grid-template-rows:repeat(${cap},22px)">${bars}</div>` : ''}
    <div class="ct-body" data-key="ct-body-${dayKey(r.from)}"><div class="ct-grid" style="${cols};height:${span * hourPx}px;--hrs:${span}"><div class="ct-hrs">${labels}</div>${columns}</div></div></section>`;
}

function calMonthCard(ctx, events) {
  const {cal, layout} = ctx, weeks = monthWeeks(cal.month), cap = monthCap(layout?.height, weeks.length, layout?.name);
  // The card fills what's left under the heading by CSS (.cal-month), however tall the heading is (GitHub #15).
  return `<section class="card cm" data-key="cal-month"><div class="cm-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div>${x}</div>`).join('')}</div>
    <div class="cm-weeks">${weeks.map(ws => weekRow(ws, events, cap, {...ctx, month: cal.month})).join('')}</div></section>`;
}

/** The heading: "December 2026", "Dec 20 – 26, 2026", or "Wednesday, December 23". */
export function calTitle(view, at, now = new Date()) {
  if (view === 'day') return usDate(at, {weekday: 'long', month: 'long', day: 'numeric', ...(zYear(at) !== zYear(now) ? {year: 'numeric'} : {})});
  if (view === 'week') {
    const {from} = calRange('week', at), to = zDate(zYear(from), zMonth(from), zDay(from) + 6), mo = d => usDate(d, {month: 'short'});
    if (zYear(from) !== zYear(to)) return `${mo(from)} ${zDay(from)}, ${zYear(from)} – ${mo(to)} ${zDay(to)}, ${zYear(to)}`;
    return `${mo(from)} ${zDay(from)} – ${zMonth(from) === zMonth(to) ? '' : `${mo(to)} `}${zDay(to)}, ${zYear(to)}`;
  }
  return usDate(at, {month: 'long', year: 'numeric'});
}

export function renderCalendar(ctx) {
  const {m, cal} = ctx, month = cal.month, list = calListView(ctx.layout), view = cleanCalView(cal.view), at = cal.at || month;
  // Adding an event (item 85): a + beside the views; on phones and Mini, where that row is full, an Event chip first in the chips row.
  const canAdd = calWritable(m, ctx.p.calendarsOff).length && !ctx.p.locked, addChip = `<button class="chip cal-add-chip" data-act="cal-add">${icon('plus')}Event</button>`;
  const chipRow = calChips(ctx), chips = list && canAdd ? (chipRow ? chipRow.replace('aria-label="Calendars on this page">', `aria-label="Calendars on this page">${addChip}`) : `<div class="cal-leg cal-chips">${addChip}</div>`) : chipRow;
  const body = !m.calendars.length ? '<section class="card"><div class="empty">No calendars in Home Assistant yet.</div></section>'
    : cal.loading && !cal.events.length && list ? '<section class="card"><div class="empty">Loading…</div></section>'
    : list ? calListCard(ctx, cal.events) : view === 'month' ? calMonthCard(ctx, cal.events) : calTimeCard({...ctx, cal: {...cal, at}}, cal.events);
  const word = {day: 'day', week: 'week', month: 'month'}[view];
  const seg = `<div class="seg cal-seg" role="group" aria-label="Calendar view">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month']].map(([v, t]) => `<button data-act="cal-view" data-v="${v}" aria-pressed="${v === view}">${t}</button>`).join('')}</div>`;
  return `<div class="view" data-key="calendar"><div class="cal-page${list ? ' cal-list' : ' cal-month'} cal-v-${view}"><div class="page-h cal-h"><h1>${esc(calTitle(view, at, ctx.now || new Date()))}</h1>${list ? '' : chips}
    <div class="end">${canAdd && !list ? `<button class="iconbtn sm cal-add" data-act="cal-add" aria-label="Add an event">${icon('plus')}</button>` : ''}${seg}<button class="iconbtn sm" data-act="cal-month" data-d="-1" aria-label="Previous ${word}"><span style="display:grid;transform:scaleX(-1)">${icon('chev')}</span></button><button class="chip" data-act="cal-today">Today</button><button class="iconbtn sm" data-act="cal-month" data-d="1" aria-label="Next ${word}">${icon('chev')}</button></div></div>
  ${list ? chips : ''}${body}</div></div>`;
}

/**
 * The chips over the page (item 85): each calendar this display has on, and To-dos when they're shown, tapped to hide or show it on
 * this page only (profile calPageOff). Two or more, or none. Under Interface lock they're the legend they were, of those with events.
 */
export const CAL_CHIPS_MAX = 4;

/** What the page's chips choose from: each calendar this display has on, and To-dos when they're shown. */
function calPageItems(ctx) {
  const {m, p, cal} = ctx, off = p.calendarsOff || [];
  const used = new Set((cal.all || cal.events).map(e => e.calendarId));
  const todoLists = p.calExtras?.todos ? (m.todos || []).filter(id => used.has(id)) : [];
  return {used, items: [...m.calendars.filter(c => !off.includes(c.id)).map(c => ({id: c.id, name: c.name, color: c.color || colorFor(c.id)})),
    ...todoLists.map(id => ({id, name: m.entities?.[id]?.name || 'To-dos', color: 'var(--ink3)', todo: true}))]};
}

/** The Calendars button's list (GitHub #15): a switch for each, on this page only, and Show all. */
export function calPickSheet(ctx) {
  const hid = ctx.p.calPageOff || [], {items} = calPageItems(ctx), shown = items.filter(x => !hid.includes(x.id)).length;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('calendar')}</span><div><h2>Calendars</h2><span>${shown} of ${items.length} on this page</span></div><span class="end">${calClose}</span></div>
    <div class="cal-pick">${items.map(x => {
      const on = !hid.includes(x.id);
      return `<button class="set-row inline cal-pick-row" style="--c:${x.color}" data-act="cal-page-cal" data-v="${esc(x.id)}" role="switch" aria-checked="${on}"><div class="cal-pick-n">${calFace(ctx, x.id) || `<i class="${x.todo ? 'td' : ''}"></i>`}<b>${esc(x.name)}</b>${!x.todo && !calCan(ctx.m, x.id, 'create') ? '<small class="cal-ro">View only</small>' : ''}</div><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
    }).join('')}</div>
    ${shown < items.length ? '<div class="sheet-actions"><button class="btn" data-act="cal-page-all">Show all</button></div>' : ''}`;
}

function calChips(ctx) {
  const {p} = ctx, hid = p.calPageOff || [], {used, items} = calPageItems(ctx);
  if (p.locked) {
    const legend = items.filter(x => used.has(x.id) && !hid.includes(x.id));
    return legend.length > 1 ? `<div class="cal-leg">${legend.map(x => `<span style="--c:${x.color}">${calFace(ctx, x.id) || '<i></i>'}${esc(x.name)}</span>`).join('')}</div>` : '';
  }
  if (items.length < 2) return '';
  // GitHub #15: past CAL_CHIPS_MAX, one Calendars button opening the list (calPickSheet), as a row of many chips runs off a laptop's screen.
  if (items.length > CAL_CHIPS_MAX) {
    const shown = items.filter(x => !hid.includes(x.id)).length;
    return `<div class="cal-leg cal-chips" role="group" aria-label="Calendars on this page"><button class="cal-pick-btn" data-act="cal-pick" aria-haspopup="dialog">${icon('calendar')}Calendars<span>${shown === items.length ? 'All' : `${shown} of ${items.length}`}</span>${icon('chev')}</button></div>`;
  }
  return `<div class="cal-leg cal-chips" role="group" aria-label="Calendars on this page">${items.map(x => {
    const on = !hid.includes(x.id);
    return `<button class="${on ? '' : 'off'}${x.todo ? ' td' : ''}" style="--c:${x.color}" data-act="cal-page-cal" data-v="${esc(x.id)}" aria-pressed="${on}">${calFace(ctx, x.id) || '<i></i>'}${esc(x.name)}</button>`;
  }).join('')}</div>`;
}

/** A day's events, from a tap on its box or its "+N more". */
export function calDaySheet(ctx, s) {
  const d = keyDay(s.day), evs = dayEvents(ctx.cal.events, d);
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('calendar')}</span><div><h2>${esc(longDay(d))}</h2><span>${evs.length ? `${evs.length} event${evs.length === 1 ? '' : 's'}` : 'Nothing planned'}</span></div><span class="end">${calClose}</span></div>
    <div class="cl-evs cal-day-list">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : '<div class="cl-none">Nothing on the calendar this day.</div>'}</div>
    ${calWritable(ctx.m, ctx.p.calendarsOff).length && !ctx.p.locked ? `<div class="sheet-actions"><button class="btn primary" data-act="cal-add" data-v="${esc(s.day)}">${icon('plus')}Add an event</button></div>` : ''}`;
}

/** An event's details: when, where, whose calendar, and its description. '' when it's gone (another month, or deleted). */
export function calEventSheet(ctx, s) {
  const e = ctx.cal.events.find(x => x.key === s.key) || (ctx.events || []).find(x => x.key === s.key) || (ctx.tickerEvents || []).find(x => x.key === s.key);
  if (!e) return '';
  const line = (ic, text) => `<div class="ce-line">${icon(ic)}<span>${text}</span></div>`;
  const day = +lastDayOf(e) === +startOfDay(e.start) ? longDay(e.start) : '';
  const head = `<div class="sheet-h ce-h" style="--c:${e.color}"><span class="ce-sw"></span><div><h2>${esc(e.title)}</h2><span>${esc([e.todo ? 'Due' : '', day, e.todo && e.allDay ? '' : eventWhen(e, ctx.use24)].filter(Boolean).join(' · '))}</span></div><span class="end">${calClose}</span></div>`;
  if (e.todo) {   // a to-do on its due day (item 85): its list, its note, and Done
    return `${head}<div class="ce-body">${line('tasks', esc(e.calendar))}${e.description ? `<p class="ce-desc">${esc(e.description)}</p>` : ''}</div>
      <div class="sheet-actions"><button class="btn primary" data-act="cal-todo-done" data-id="${esc(e.todo.list)}" data-uid="${esc(e.todo.uid)}">${icon('check')}Mark done</button></div>`;
  }
  const face = calFace(ctx, e.calendarId);
  const canEdit = !ctx.p?.locked && e.uid && calCan(ctx.m, e.calendarId, 'update'), canDel = !ctx.p?.locked && e.uid && calCan(ctx.m, e.calendarId, 'delete');
  const sure = s.sure, del = !canDel ? '' : !e.rid
    ? `<button class="btn${sure === 'one' ? ' danger' : ''}" data-act="cal-delete" data-v="${esc(e.key)}" data-sure="${sure === 'one' ? 'go' : 'one'}">${icon('trash')}${sure === 'one' ? 'Tap again to delete' : 'Delete'}</button>`
    : `<button class="btn${sure === 'one' ? ' danger' : ''}" data-act="cal-delete" data-v="${esc(e.key)}" data-sure="${sure === 'one' ? 'go' : 'one'}">${icon('trash')}${sure === 'one' ? 'Tap again: this one' : 'Delete this one'}</button><button class="btn${sure === 'later' ? ' danger' : ''}" data-act="cal-delete" data-v="${esc(e.key)}" data-range="THISANDFUTURE" data-sure="${sure === 'later' ? 'go' : 'later'}">${icon('trash')}${sure === 'later' ? 'Tap again: and later' : 'This and later'}</button>`;
  return `${head}
    <div class="ce-body">${e.where ? line('pin', esc(e.where)) : ''}${line('calendar', `${face || `<i class="cal-dot" style="--c:${e.color}"></i>`}${esc(e.calendar)}`)}${e.rid ? line('repeat', 'Repeats') : ''}
    ${e.description ? `<p class="ce-desc">${esc(e.description)}</p>` : ''}</div>
    ${!ctx.p?.locked && !canEdit && !canDel ? `<p class="ce-ro">${calCan(ctx.m, e.calendarId, 'create') ? 'Home Assistant can add events to this calendar but can’t change or delete them.' : 'Home Assistant can show this calendar’s events but can’t change them. Its integration decides that.'}</p>` : ''}
    ${canEdit || del ? `<div class="sheet-actions ce-acts">${del}${canEdit ? `<button class="btn primary" data-act="cal-edit" data-v="${esc(e.key)}">${icon('pencil')}Edit</button>` : ''}</div>` : ''}`;
}

/**
 * Adding or changing an event (item 85). `s`: {key (null for a new one), draft (calDraft/draftOf), err, rid (it repeats), back}.
 * Only calendars that take new events are offered for a new one; a changed event stays on its own calendar.
 */
export function calEditSheet(ctx, s) {
  const d = s.draft, cals = s.key ? ctx.m.calendars.filter(c => c.id === d.cal) : calWritable(ctx.m, ctx.p.calendarsOff);
  const inp = (k, type, extra = '') => `<input class="field" type="${type}" data-ce="${k}" value="${esc(d[k] || '')}"${extra} aria-label="${esc({title: 'Name', date: 'Day', endDate: 'Last day', from: 'Starts', to: 'Ends', where: 'Where'}[k] || k)}">`;
  const calPick = cals.length > 1 ? `<div class="sect-t">Calendar</div><div class="ce-cals">${cals.map(c => `<button class="chip${c.id === d.cal ? ' lit' : ''}" data-act="cal-edit-set" data-k="cal" data-v="${esc(c.id)}" aria-pressed="${c.id === d.cal}" style="--c:${c.color || colorFor(c.id)}">${calFace(ctx, c.id) || '<i class="cal-dot"></i>'}${esc(c.name)}</button>`).join('')}</div>` : '';
  const when = d.allDay
    ? `<div class="ce-row"><label><span>From</span>${inp('date', 'date')}</label><label><span>To</span>${inp('endDate', 'date')}</label></div>`
    : `<div class="ce-row"><label><span>Day</span>${inp('date', 'date')}</label><label><span>Starts</span>${inp('from', 'time')}</label><label><span>Ends</span>${inp('to', 'time')}</label></div>`;
  const range = s.rid ? `<div class="set-row inline"><div><b>Change</b><span>It repeats</span></div><div class="seg">${[['', 'Only this one'], ['THISANDFUTURE', 'This and later']].map(([v, t]) => `<button data-act="cal-edit-set" data-k="range" data-v="${v}" aria-pressed="${(d.range || '') === v}">${t}</button>`).join('')}</div></div>` : '';
  const one = cals.length === 1 ? cals[0] : null;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('calendar')}</span><div><h2>${s.key ? 'Edit event' : 'New event'}</h2><span>${esc(one ? one.name : 'On a Home Assistant calendar')}</span></div><span class="end">${calClose}</span></div>
    <div class="sect-t">Name</div>${inp('title', 'text', ' maxlength="255" autocomplete="off" placeholder="What’s happening"')}
    ${calPick}
    <div class="set-row inline ce-allday"><div><b>All day</b></div><button class="set-switch" data-act="cal-edit-set" data-k="allDay" data-v="${!d.allDay}" role="switch" aria-checked="${!!d.allDay}" aria-label="All day"><span class="switch ${d.allDay ? 'on' : ''}"><i></i></span></button></div>
    ${when}
    <div class="sect-t">Where</div>${inp('where', 'text', ' maxlength="255" autocomplete="off" placeholder="Optional"')}
    <div class="sect-t">Notes</div><textarea class="field ce-notes" data-ce="notes" rows="3" maxlength="2000" placeholder="Optional" aria-label="Notes">${esc(d.notes || '')}</textarea>
    ${range}
    ${s.err ? `<p class="ha-err" role="alert">${icon('alert')}${esc(s.err)}</p>` : ''}
    <div class="sheet-actions"><button class="btn primary" data-act="cal-edit-save"${s.busy ? ' disabled' : ''}>${icon('check')}${s.busy ? 'Saving…' : s.key ? 'Save' : 'Add event'}</button></div>`;
}

export const CAL_EXTRA_STYLES = `
.cal-chips button{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--tile);border:1px solid var(--stroke);color:var(--ink2);flex:none;min-height:28px}
.cal-chips button i{width:8px;height:8px;border-radius:50%;background:var(--c)}
.cal-chips button.off{opacity:.45;text-decoration:line-through}
.cal-chips button.off i{background:transparent;box-shadow:inset 0 0 0 1.5px var(--c)}
.cal-chips button.td i{border-radius:2px}
.cal-list>.cal-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:-4px 0 10px}
.cal-list>.cal-chips::-webkit-scrollbar{display:none}
.cal-chips .cal-pick-btn{gap:6px;color:var(--ink)}
.cal-chips .cal-pick-btn span{color:var(--ink2);font-weight:500}
.cal-chips .cal-pick-btn svg.i{width:15px;height:15px;flex:none}
.cal-pick{display:flex;flex-direction:column;gap:6px;overflow-y:auto;min-height:0}
.cal-pick-row{width:100%;text-align:left;font:inherit;color:inherit}
.cal-pick-n{display:flex;align-items:center;gap:10px;min-width:0}
.cal-pick-n b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cal-pick-n i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--c)}
.cal-pick-n i.td{border-radius:2px}
.cal-chips .cal-add-chip{color:var(--accent);border-color:rgba(var(--glow),.45);gap:4px}
.cal-chips .cal-add-chip svg.i{width:15px;height:15px}
.cal-face{width:16px;height:16px;font-size:9px;flex:none}
.cal-face.xs{width:14px;height:14px;font-size:8px;margin-right:4px;vertical-align:-2px}
.cal-ro{flex:none;font-size:12px;color:var(--ink3);white-space:nowrap}
.ce-ro{margin:4px 0 0;font-size:13px;color:var(--ink3)}
.ce-line .cal-face{width:20px;height:20px;font-size:10px;margin-right:8px;vertical-align:-5px}
.cm-e.bar .cal-face{box-shadow:0 0 0 1.5px rgba(255,255,255,.7)}
.cal-wx{display:inline-flex;align-items:center;gap:2px;font-size:11px;font-weight:600;color:var(--ink2);line-height:1}
.cal-wx svg.i{width:14px;height:14px}
.cal-wx em{font-style:normal;color:var(--ink3);margin-left:3px}
.cm-day .cal-wx{position:absolute;top:6px;right:6px}
.ct-d .cal-wx{margin-top:3px}
.cl-date .cal-wx{flex-direction:column;gap:1px;margin-top:6px}
.cl-date .cal-wx em{margin:0}
.cm-e.todo.bar,.cl-e.todo.bar{background:transparent;color:var(--ink);border:1.5px dashed var(--ink3)}
.cl-e.todo.bar b{color:var(--ink)}.cl-e.todo.bar>span{color:var(--ink2)}
.cm-e.todo.bar::before,.cl-e.todo b::before{content:'';display:inline-block;width:9px;height:9px;border:1.5px solid currentColor;border-radius:3px;margin-right:5px;vertical-align:-1px;opacity:.8}
.ct-e.todo{border-style:dashed}
.ce-acts{flex-wrap:wrap}
.cm-day{position:relative}
.ce-cals{display:flex;gap:8px;flex-wrap:wrap}
.ce-cals .cal-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c)}
.ce-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:10px}
.ce-row label{flex:1 1 120px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;font-weight:650;color:var(--ink2)}
.ce-row .field,[data-ce]{width:100%;box-sizing:border-box}
.ce-notes{resize:vertical;min-height:70px;font:inherit}
`;
