// 3.1.0, item 73 (GitHub #15): the Calendar page's card fills what's left under its heading, so a heading that wraps
// (many calendars, a long week title in portrait) never pushes the bottom week off the screen or scrolls the page.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderCalendar} from '../src/ui/calendar.js';

const D = (d, h = 0) => new Date(2026, 4, d, h);
const cals = ['Family', 'School', 'Work', 'Soccer', 'Holidays', 'Birthdays', 'Trash day', 'Mia', 'Leo'].map(n => ({id: `calendar.${n.toLowerCase().replace(/ /g, '_')}`, name: n}));
const events = cals.map((c, i) => ({key: `k${i}`, title: `Event ${i}`, start: D(4 + i, 10), end: D(4 + i, 11), allDay: false, where: '', calendar: c.name, calendarId: c.id, color: '#4a8'}));
const ctx = (name, view) => ({m: {calendars: cals}, p: {}, now: D(12, 9), use24: false, events: [], layout: {name, width: 1280, height: 800}, cal: {month: D(1), at: D(12), view, day: null, events, loading: false}});

test('no fixed height on the month or timeline card, at any layout or view', () => {
  for (const name of ['wide', 'compact', 'portrait']) for (const view of ['month', 'week', 'day']) {
    const html = renderCalendar(ctx(name, view));
    assert.match(html, /class="cal-page cal-month/, `${name} ${view}`);
    assert.doesNotMatch(html, /<section class="card (cm|ct)[^"]*"[^>]*style="min-height/, `${name} ${view}`);
  }
});

test('every calendar keeps its chip in the heading', () => {
  const html = renderCalendar(ctx('wide', 'month'));
  assert.equal((html.match(/<button class="" style="--c:[^"]+" data-act="cal-page-cal"[^>]*><i><\/i>/g) || []).length, 9);   // tappable since item 85
});

test('the CSS fills the space under the heading and keeps the chips on one line', () => {
  const css = readFileSync(new URL('../src/ui/demo-styles.js', import.meta.url), 'utf8');
  assert.match(css, /\.cal-month\{height:calc\(100% - 4px\)\}/);
  assert.match(css, /\.cal-month>\.card\{min-height:260px\}/);
  assert.match(css, /\[data-layout=portrait\] #view>\.view\[data-key=calendar\]\{height:100%\}/);
  assert.match(css, /\.cal-month \.cal-leg\{flex:1 1 0;flex-wrap:nowrap;overflow-x:auto/);
});
