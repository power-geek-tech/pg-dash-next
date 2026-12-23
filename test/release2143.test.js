// 2.14.3: the Calendar page as a month like Google Calendar's on tablets and computers, a list by day on phones and Mini,
// and popups for a day and for an event (item 37).
import test from 'node:test';
import assert from 'node:assert/strict';
import {monthWeeks, weekSegments, weekFit, monthCap, dayEvents, listDays, eventProgress, shortTime, isBarEvent} from '../src/core/calmonth.js';
import {renderCalendar, calDaySheet, calEventSheet, calListView, eventWhen, keyDay} from '../src/ui/calendar.js';
import {pageBlocks, canAdjust} from '../src/ui/pages.js';

const D = (d, h = 0, mi = 0) => new Date(2026, 4, d, h, mi);   // May 2026: the 1st is a Friday
const now = D(12, 9, 41);
const ev = (title, start, end, x = {}) => ({key: `k|${title}|${+start}`, title, start, end, allDay: false, where: '', calendar: 'Family', calendarId: 'calendar.family', color: '#e06c9f', ...x});
const day = (title, from, to, x) => ev(title, D(from), D(to), {allDay: true, ...x});
const events = [
  ev('Soccer practice', D(12, 16, 30), D(12, 18), {where: 'Riverside Park', description: 'Bring shin guards.'}),
  ev('Lunch', D(12, 12), D(12, 13)), ev('Gym', D(12, 7), D(12, 8)), ev('Planning', D(12, 13), D(12, 14), {calendar: 'Work', calendarId: 'calendar.work', color: '#10b981'}),
  day('Picture day', 13, 14), day('Conference', 19, 22), day('School holiday', 28, 33, {calendar: 'School', calendarId: 'calendar.school'}),
];
const m = {calendars: [{id: 'calendar.family', name: 'Family'}, {id: 'calendar.work', name: 'Work'}, {id: 'calendar.school', name: 'School'}]};
const ctx = (name, x = {}) => ({m, p: {}, now, use24: false, events: [], layout: {name, width: 1280, height: 800}, cal: {month: D(1), day: null, events, loading: false}, ...x});

test('a month shows five weeks when it fits, six when it needs them', () => {
  assert.equal(monthWeeks(D(1)).length, 6, 'May 2026 starts on a Friday and runs into a sixth week');
  assert.equal(monthWeeks(new Date(2026, 1, 1)).length, 4, 'February 2026 starts on Sunday: exactly four weeks');
  assert.equal(monthWeeks(new Date(2026, 5, 1)).length, 5);
  assert.equal(monthWeeks(D(1))[0].getDay(), 0, 'weeks start on Sunday');
});

test('a multi-day event keeps one row across the week and carries on into the next', () => {
  const wk = weekSegments(events, D(24)), hol = wk.find(g => g.e.title === 'School holiday');
  assert.deepEqual([hol.s, hol.l, hol.k, hol.bar, hol.goesOn, hol.fromBefore], [4, 6, 0, true, true, false]);
  const next = weekSegments(events, D(31)).find(g => g.e.title === 'School holiday');
  assert.deepEqual([next.s, next.l, next.fromBefore, next.goesOn], [0, 1, true, false], 'ends on the 1st: HA’s end is the morning after');
  assert.equal(isBarEvent(events[0]), false);
});

test('bars come first; a full day gives its last row to "+N more"', () => {
  const segs = weekSegments(events, D(10));
  assert.equal(segs[0].e.title, 'Picture day');
  const {shown, more} = weekFit(segs, 3);
  assert.equal(more[2], 2, 'the 12th has four events and room for three rows: two show, then +2 more');
  assert.equal(shown.filter(g => g.s === 2).length, 2);
  assert.deepEqual(weekFit(segs, 5).more, [0, 0, 0, 0, 0, 0, 0], 'with room for all, nothing is hidden');
  assert.equal(monthCap(800, 6, 'wide'), 3);
  assert.ok(monthCap(1280, 6, 'portrait') > monthCap(800, 6, 'wide'), 'portrait boxes are taller');
  assert.equal(monthCap(200, 6, 'wide'), 1, 'never less than one row');
});

test('the list starts today, always shows today, and shows only days with something on after it', () => {
  const days = listDays([day('Picture day', 13, 14)], D(1), now);
  assert.deepEqual(days.map(([d, e]) => [d.getDate(), e.length]), [[12, 0], [13, 1]], 'today shows with nothing planned');
  const all = listDays(events, D(1), now);
  assert.equal(all[0][1][0].title, 'Gym', 'today’s events in order, earlier ones too (dimmed)');
  assert.equal(all.filter(([d]) => d.getMonth() === 4 && d.getDate() >= 28).length, 4, 'a multi-day event is on each of its days');
  assert.equal(listDays(events, new Date(2026, 5, 1), now)[0][0].getDate(), 1, 'another month starts on its 1st, not today');
});

test('progress, short times and times in words', () => {
  assert.equal(eventProgress(ev('x', D(12, 9), D(12, 10)), D(12, 9, 30)), 0.5);
  assert.equal(eventProgress(events[0], now), null, 'not started');
  assert.equal(eventProgress(day('x', 12, 13), now), null, 'all day: no bar');
  assert.deepEqual([shortTime(D(1, 18, 30)), shortTime(D(1, 10)), shortTime(D(1, 0, 5)), shortTime(D(1, 18, 30), true)], ['6:30p', '10a', '12:05a', '18:30']);
  assert.equal(eventWhen(day('x', 12, 13)), 'All day');
  assert.equal(eventWhen(day('Conference', 19, 22)), 'May 19 – May 21');
  assert.match(eventWhen(events[0]), /^4:30\sPM – 6:00\sPM$/);
});

test('tablets and computers get the month; phones and Mini get the list', () => {
  for (const name of ['wide', 'compact', 'portrait']) {
    const html = renderCalendar(ctx(name));
    assert.ok(!calListView({name}) && /class="card cm"/.test(html) && !/cal-list"/.test(html), name);
    assert.match(html, /<h1>May 2026<\/h1>/);
    assert.match(html, /cm-day today" data-act="cal-day" data-v="2026-4-12"/);
    assert.match(html, /cm-e bar[^"]*" style="--c:#e06c9f;grid-column:5\/8;grid-row:2" data-act="cal-event"/, 'School holiday from Thursday to Saturday');
    assert.match(html, /class="cal-leg cal-chips"/, 'several calendars: chips for each (tappable since 3.1.0)');
  }
  assert.match(renderCalendar(ctx('wide')), /data-act="cal-day" data-v="2026-4-12">\+2 more</);
  for (const name of ['mini', 'phone']) {
    const html = renderCalendar(ctx(name));
    assert.ok(calListView({name}) && /data-key="cal-list"/.test(html) && !/class="card cm"/.test(html), name);
    assert.match(html, /cl-day today"[\s\S]*<small>Today<\/small><b>12<\/b>/);
    assert.match(html, /cl-e past"[^>]*data-act="cal-event"[^>]*><b>Gym<\/b>/, 'ended today: dimmed, not hidden');
  }
});

test('empty and loading', () => {
  assert.match(renderCalendar(ctx('wide', {m: {calendars: []}})), /No calendars in Home Assistant yet/);
  assert.match(renderCalendar(ctx('phone', {cal: {month: D(1), events: [], loading: true}})), /Loading…/);
  assert.match(renderCalendar(ctx('phone', {cal: {month: D(1), events: [], loading: false}})), /Nothing planned today/);
});

test('a day’s popup lists its events; an event’s popup has its details', () => {
  assert.equal(+keyDay('2026-4-12'), +D(12));
  assert.equal(dayEvents(events, D(12)).length, 4);
  const sheet = calDaySheet(ctx('wide'), {day: '2026-4-12'});
  assert.match(sheet, /<h2>Tuesday, May 12<\/h2><span>4 events<\/span>/);
  assert.equal(sheet.split('data-act="cal-event"').length - 1, 4);
  assert.match(calDaySheet(ctx('wide'), {day: '2026-4-11'}), /Nothing on the calendar this day/);
  const info = calEventSheet(ctx('wide'), {key: events[0].key});
  assert.match(info, /<h2>Soccer practice<\/h2><span>Tuesday, May 12 · 4:30\sPM – 6:00\sPM<\/span>/);
  assert.match(info, /Riverside Park[\s\S]*Family[\s\S]*<p class="ce-desc">Bring shin guards.<\/p>/);
  assert.equal(calEventSheet(ctx('wide'), {key: 'gone'}), '', 'gone after a refresh: the popup closes');
  assert.match(calEventSheet(ctx('wide', {cal: {month: D(1), events: [ev('<x>', D(1), D(2), {description: '<b>'})]}}), {key: `k|<x>|${+D(1)}`}), /&lt;x&gt;[\s\S]*&lt;b&gt;/);
});

test('the page is one block now, so it has nothing to arrange', () => {
  const c = {...ctx('wide'), p: {services: ['calendar']}};
  assert.equal(canAdjust(c, 'calendar'), false);
  assert.throws(() => pageBlocks(c, 'calendar'));
});
