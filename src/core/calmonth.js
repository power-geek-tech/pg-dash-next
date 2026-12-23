// The Calendar page's month view and list view, as data: which weeks a month shows, where each event sits in a week (its lane),
// what fits in a day's box, and the days of the list. Nothing here draws.

const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayDiff = (a, b) => Math.round((sod(a) - sod(b)) / 864e5);

/** The last day an event is on: Home Assistant's end is the first moment after it, so one ending at midnight isn't on the next day. */
export const lastDayOf = e => sod(new Date(Math.max(+e.start, +e.end - 1 || 0)));

/** Does it show as a bar (all day, or across days) rather than a timed line? */
export const isBarEvent = e => !!e.allDay || dayDiff(lastDayOf(e), e.start) > 0;

/** The Sundays that start each week the month shows: five, or six when the month needs them. */
export function monthWeeks(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1), start = addDays(first, -first.getDay());
  const out = [];
  for (let w = 0; w < 6; w++) { const ws = addDays(start, 7 * w); if (w && ws.getMonth() !== month.getMonth()) break; out.push(ws); }
  return out;
}

/**
 * One week's events as segments {e, s, l, k, bar}: the first and last day (0 to 6) it covers in this week, and its lane (row).
 * Bars come first and longest first, like Google Calendar, so a multi-day event keeps one row across the week.
 */
export function weekSegments(events, weekStart) {
  const weekEnd = addDays(weekStart, 6);
  const segs = events.filter(e => sod(e.start) <= weekEnd && lastDayOf(e) >= weekStart).map(e => ({
    e, s: Math.max(0, dayDiff(e.start, weekStart)), l: Math.min(6, dayDiff(lastDayOf(e), weekStart)), bar: isBarEvent(e),
    fromBefore: sod(e.start) < weekStart, goesOn: lastDayOf(e) > weekEnd,
  })).sort((a, b) => (b.bar - a.bar) || (a.s - b.s) || ((b.l - b.s) - (a.l - a.s)) || (a.e.start - b.e.start));
  const lanes = [];
  for (const g of segs) {
    let k = 0;
    while ((lanes[k] || []).some(x => !(x.l < g.s || x.s > g.l))) k++;
    (lanes[k] ||= []).push(g);
    g.k = k;
  }
  return segs;
}

/**
 * What a week shows with `cap` rows of events per day: the segments that fit, and each day's "+N more" (0 when everything fits).
 * A day with more than `cap` events gives its last row to "+N more", so a bar crossing such a day waits for a row above it.
 */
export function weekFit(segs, cap) {
  const count = Array.from({length: 7}, (_, i) => segs.filter(g => g.s <= i && g.l >= i).length);
  const over = i => count[i] > cap;
  const fits = g => g.k < cap - 1 || (g.k === cap - 1 && !Array.from({length: g.l - g.s + 1}, (_, j) => over(g.s + j)).some(Boolean));
  const shown = segs.filter(fits);
  const more = count.map((n, i) => (over(i) ? n - shown.filter(g => g.s <= i && g.l >= i).length : 0));
  return {shown, more};
}

/** How many rows of events a day's box has room for, from the card's height in CSS pixels and the number of weeks. */
export function monthCap(height, weeks, layout) {
  const chrome = layout === 'portrait' ? 210 : 120;   // the page heading, the weekday row, and portrait's bottom bar
  const week = ((height || 800) - chrome) / Math.max(1, weeks);
  return Math.max(1, Math.min(8, Math.floor((week - 32) / 24)));
}

/** One day's events: bars first, then by start. */
export const dayEvents = (events, day) => events.filter(e => sod(e.start) <= sod(day) && lastDayOf(e) >= sod(day))
  .sort((a, b) => (isBarEvent(b) - isBarEvent(a)) || (a.start - b.start));

/**
 * The list view's days, [[date, events]]: from today (this month) or the 1st (another month) to the end of the loaded events,
 * only days with something on, except today, which always shows.
 */
export function listDays(events, month, now) {
  const thisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const from = thisMonth ? sod(now) : new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Map();
  if (thisMonth) days.set(+from, [from, []]);
  for (const e of events) {
    if (lastDayOf(e) < from) continue;
    for (let d = sod(e.start) < from ? from : sod(e.start), n = 0; d <= lastDayOf(e) && n < 62; d = addDays(d, 1), n++) {
      (days.get(+d) || days.set(+d, [d, []]).get(+d))[1].push(e);
    }
  }
  return [...days.values()].sort((a, b) => a[0] - b[0]).map(([d, evs]) => [d, evs.sort((a, b) => (isBarEvent(b) - isBarEvent(a)) || (a.start - b.start))]);
}

/** How far along an event is right now, 0 to 1, or null when it isn't on now or is all day. */
export function eventProgress(e, now) {
  if (e.allDay || !(e.start <= now && e.end > now)) return null;
  return Math.min(1, Math.max(0, (now - e.start) / (e.end - e.start)));
}

/** "6:30p", "10a": the month view's short time. */
export function shortTime(d, use24 = false) {
  if (use24) return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const h = d.getHours() % 12 || 12, m = d.getMinutes();
  return `${h}${m ? `:${String(m).padStart(2, '0')}` : ''}${d.getHours() < 12 ? 'a' : 'p'}`;
}

// Day and Week views (3.0.7): the range each view shows, how far the arrows move, the hours the timeline shows, and where each
// timed event sits in its day's column. Bars (all day, or across days) go in the strip above the timeline, not on it.

/** The Calendar page's views; Month is the default and what every display had before 3.0.7. */
export const CAL_VIEWS = ['day', 'week', 'month'];
export const cleanCalView = v => (CAL_VIEWS.includes(v) ? v : 'month');

/** The days a view shows around `at`: {from, to}, `to` the first day after. Month is its 6-week grid. */
export function calRange(view, at) {
  if (view === 'day') return {from: sod(at), to: addDays(at, 1)};
  if (view === 'week') { const from = addDays(at, -at.getDay()); return {from, to: addDays(from, 7)}; }
  const first = new Date(at.getFullYear(), at.getMonth(), 1), from = addDays(first, -first.getDay());
  return {from, to: addDays(from, 42)};
}

/** The day the view shows after the arrows move `d` (1 or -1): a day, a week, or the 1st of the next month. */
export function calStep(view, at, d) {
  if (view === 'day') return addDays(at, d);
  if (view === 'week') return addDays(at, 7 * d);
  return new Date(at.getFullYear(), at.getMonth() + d, 1);
}

/** Events shown on the timeline: timed, and within one day. */
const onTimeline = e => !isBarEvent(e);

/** The hours the timeline shows: 6 AM to 10 PM, widened to the whole hour around any timed event outside them. */
export function timelineHours(events, from, to) {
  let a = 6, b = 22;
  for (const e of events) {
    if (!onTimeline(e) || sod(e.start) < sod(from) || sod(e.start) >= sod(to)) continue;
    a = Math.min(a, e.start.getHours());
    const end = new Date(Math.max(+e.start, +e.end)), endDay = dayDiff(end, e.start) > 0;
    b = Math.max(b, endDay ? 24 : end.getHours() + (end.getMinutes() || end.getSeconds() ? 1 : 0));
  }
  return {from: a, to: Math.min(24, Math.max(b, a + 1))};
}

/**
 * One day's timed events as blocks {e, a, b, col, cols}: start and end in minutes from midnight (at least 20 minutes tall, so
 * a short event stays tappable), and side-by-side columns where they overlap, as in Google Calendar.
 */
export function dayBlocks(events, day) {
  const d0 = sod(day);
  const blocks = events.filter(e => onTimeline(e) && +sod(e.start) === +d0).map(e => {
    const a = (e.start - d0) / 6e4, b = Math.min(1440, Math.max(a + 20, (e.end - d0) / 6e4));
    return {e, a, b};
  }).sort((x, y) => (x.a - y.a) || (y.b - x.b));
  let group = [], end = -1;
  const close = () => {
    const cols = [];
    for (const g of group) { let c = 0; while (cols[c] > g.a) c++; cols[c] = g.b; g.col = c; }
    for (const g of group) g.cols = cols.length;
    group = [];
  };
  for (const g of blocks) { if (g.a >= end) { close(); end = -1; } group.push(g); end = Math.max(end, g.b); }
  close();
  return blocks;
}

/** The list view's days between `from` and `to` (exclusive): days with something on, and today or a single day always. */
export function rangeDays(events, from, to, now) {
  const days = new Map(), put = d => days.get(+d) || days.set(+d, [d, []]).get(+d);
  const last = addDays(to, -1);
  if (dayDiff(to, from) === 1) put(sod(from));
  if (sod(now) >= sod(from) && sod(now) <= last) put(sod(now));
  for (const e of events) {
    for (let d = sod(e.start) < sod(from) ? sod(from) : sod(e.start), n = 0; d <= lastDayOf(e) && d <= last && n < 62; d = addDays(d, 1), n++) put(d)[1].push(e);
  }
  return [...days.values()].sort((a, b) => a[0] - b[0]).map(([d, evs]) => [d, evs.sort((a, b) => (isBarEvent(b) - isBarEvent(a)) || (a.start - b.start))]);
}
