// 3.0.7: the Calendar page's Day, Week and Month views, saved per display; a timeline on tablets and computers, lists on phones and Mini.
import test from 'node:test';
import assert from 'node:assert/strict';
import {calRange, calStep, cleanCalView, timelineHours, dayBlocks, rangeDays} from '../src/core/calmonth.js';
import {renderCalendar, calTitle} from '../src/ui/calendar.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';

const D = (d, h = 0, mi = 0) => new Date(2026, 4, d, h, mi);   // May 2026: the 1st is a Friday, the 10th a Sunday
const now = D(12, 9, 41);
const ev = (title, start, end, x = {}) => ({key: `k|${title}|${+start}`, title, start, end, allDay: false, where: '', calendar: 'Family', calendarId: 'calendar.family', color: '#e06c9f', ...x});
const events = [
  ev('Soccer practice', D(12, 16, 30), D(12, 18), {where: 'Riverside Park'}), ev('Lunch', D(12, 12), D(12, 13)), ev('Call', D(12, 12, 30), D(12, 13, 30)),
  ev('Picture day', D(13), D(14), {allDay: true}), ev('Book club', D(15, 19), D(15, 21)),
];
const m = {calendars: [{id: 'calendar.family', name: 'Family'}]};
const ctx = (name, view, at = D(12)) => ({m, p: {}, now, use24: false, events: [], layout: {name, width: 1280, height: 800}, cal: {month: D(1), at, view, day: null, events, loading: false}});

test('every display stays on Month until it chooses another view, and keeps its choice', () => {
  assert.equal(defaultProfile('x').calView, 'month');
  assert.equal(normalizeProfile({id: 'a'}).calView, 'month');
  assert.equal(normalizeProfile({id: 'a', calView: 'week'}).calView, 'week');
  assert.equal(normalizeProfile({id: 'a', calView: 'year'}).calView, 'month');
  assert.equal(cleanCalView(undefined), 'month');
});

test('each view loads its own days, and the arrows move a day, a week or a month', () => {
  assert.deepEqual(calRange('day', D(12, 15)), {from: D(12), to: D(13)});
  assert.deepEqual(calRange('week', D(12)), {from: D(10), to: D(17)});
  assert.deepEqual(calRange('month', D(12)), {from: new Date(2026, 3, 26), to: new Date(2026, 5, 7)});
  assert.deepEqual(calStep('day', D(12), -1), D(11));
  assert.deepEqual(calStep('week', D(12), 1), D(19));
  assert.deepEqual(calStep('month', D(12), 1), new Date(2026, 5, 1));
  assert.deepEqual(calStep('month', new Date(2026, 0, 31), 1), new Date(2026, 1, 1));   // never skips February
});

test('the timeline is 6 AM to 10 PM, widened to take in an earlier or later event', () => {
  assert.deepEqual(timelineHours(events, D(10), D(17)), {from: 6, to: 22});
  assert.deepEqual(timelineHours([ev('Flight', D(12, 4, 45), D(12, 6)), ev('Shift', D(12, 21), D(12, 23, 15))], D(10), D(17)), {from: 4, to: 24});
  assert.deepEqual(timelineHours([ev('Late', D(12, 22), D(13))], D(12), D(13)), {from: 6, to: 24});
  assert.deepEqual(timelineHours([ev('Elsewhere', D(20, 3), D(20, 4))], D(10), D(17)), {from: 6, to: 22});   // another week's event changes nothing
});

test('events that overlap sit side by side; all-day ones stay off the timeline', () => {
  const b = dayBlocks(events, D(12));
  assert.deepEqual(b.map(x => [x.e.title, x.col, x.cols]), [['Lunch', 0, 2], ['Call', 1, 2], ['Soccer practice', 0, 1]]);
  assert.equal(dayBlocks(events, D(13)).length, 0);
  assert.equal(dayBlocks([ev('Quick', D(12, 9), D(12, 9, 5))], D(12))[0].b - 9 * 60, 20);   // a short event stays tappable
});

test('Week on a tablet: seven days, the all-day strip, the timeline, and the time now on today', () => {
  const html = renderCalendar(ctx('wide', 'week'));
  assert.match(html, /<h1>May 10 – 16, 2026<\/h1>/);
  assert.equal((html.match(/class="ct-d/g) || []).length, 7);
  assert.match(html, /ct-all[^>]*>.*Picture day/s);
  assert.equal((html.match(/class="ct-e/g) || []).length, 4);
  assert.match(html, /class="ct-now"/);
  assert.match(html, /data-act="cal-view" data-v="week" aria-pressed="true"/);
  assert.match(html, /aria-label="Next week"/);
});

test('Day on a tablet: one column, with where it is', () => {
  const html = renderCalendar(ctx('compact', 'day'));
  assert.match(html, /<h1>Tuesday, May 12<\/h1>/);
  assert.equal((html.match(/class="ct-d/g) || []).length, 1);
  assert.match(html, /4:30 PM – 6:00 PM · Riverside Park/);
  assert.match(html, /aria-label="Previous day"/);
});

test('phones and Mini show lists in every view', () => {
  for (const name of ['phone', 'mini']) {
    const week = renderCalendar(ctx(name, 'week')), day = renderCalendar(ctx(name, 'day', D(14)));
    assert.match(week, /data-key="cal-list"/);
    assert.doesNotMatch(week, /class="card ct/);
    assert.deepEqual(rangeDays(events, D(10), D(17), now).map(([d]) => d.getDate()), [12, 13, 15]);
    assert.match(day, /data-key="cd-2026-4-14"/);
    assert.match(day, /Nothing planned</);   // a quiet day still shows, and isn't called today
  }
});

test('Month is the page as before', () => {
  const html = renderCalendar(ctx('wide', 'month'));
  assert.match(html, /class="card cm"/);
  assert.match(html, /<h1>May 2026<\/h1>/);
  assert.equal(calTitle('week', new Date(2026, 11, 30)), 'Dec 27, 2026 – Jan 2, 2027');
  assert.equal(calTitle('week', D(31)), 'May 31 – Jun 6, 2026');
});
