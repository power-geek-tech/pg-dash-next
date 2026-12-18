// 2.13.8: Clock Mode says whose calendar each event is from, with a dot and a short name (item 22).
import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarShortName, calendarMark, severalCalendars} from '../src/ui/calmark.js';
import {clockFace} from '../src/ui/clock.js';
import {defaultClock} from '../src/core/clock.js';
import {CSS} from '../src/ui/styles.js';

const now = new Date(2026, 11, 18, 20, 0);
const ev = (cal, title, h) => ({key: `${cal}|${title}`, title, calendar: cal === 'calendar.mia' ? 'Mia’s Calendar' : 'Family', calendarId: cal, color: cal === 'calendar.mia' ? '#4a9eff' : '#3fae7a',
  start: new Date(2026, 11, 19, h), end: new Date(2026, 11, 19, h + 1), allDay: false});
const events = [ev('calendar.mia', 'Soccer practice', 9), ev('calendar.family', 'Dinner', 18)];
const m = {entities: {}, rooms: {}, people: [], calendars: [{id: 'calendar.family', name: 'Family'}, {id: 'calendar.mia', name: 'Mia’s Calendar'}]};
const face = (p = {}, layout = {name: 'wide'}) => clockFace({m, states: {}, p: {services: ['calendar'], calendarsOff: [], alarm: 'off', clock: defaultClock(), ...p}, now, use24: false, weather: null, events, layout});

test('short names: without "calendar" or a trailing possessive, at most 12 characters', () => {
  assert.equal(calendarShortName('Mia’s Calendar'), 'Mia');
  assert.equal(calendarShortName("Leo's calendar"), 'Leo');
  assert.equal(calendarShortName('Family'), 'Family');
  assert.equal(calendarShortName('Calendar'), 'Calendar');
  assert.equal(calendarShortName('Neighborhood Association'), 'Neighborhoo…');
});

test('with several calendars on, each event gets its calendar’s dot and short name', () => {
  const html = face();
  assert.match(html, /cal-dot" style="--c:#4a9eff"[^>]*><\/i><b>Soccer practice<\/b><small class="cal-tag" title="Mia’s Calendar">Mia<\/small>/);
  assert.match(html, /--c:#3fae7a[\s\S]*<b>Dinner<\/b><small class="cal-tag"[^>]*>Family</);
});

test('with one calendar on, Clock Mode looks as it did', () => {
  const html = face({calendarsOff: ['calendar.mia']});
  assert.doesNotMatch(html, /cal-dot|cal-tag/);
  assert.equal(severalCalendars(m, {calendarsOff: ['calendar.family']}), false);
  assert.equal(severalCalendars(m, {}), true);
});

test('the marker is one reusable piece, and names are escaped', () => {
  const {dot, tag} = calendarMark({calendar: '<b>x</b>', color: '#fff'});
  assert.match(dot, /^<i class="cal-dot"/);
  assert.doesNotMatch(tag, /<b>x/);
});

test('the time column still lines up, and on phones the name sits under the title', () => {
  assert.match(CSS, /\.ck-events>div>\.num\{[^}]*min-width:7\.2em/);
  assert.doesNotMatch(CSS, /\.ck-events span\{/, 'a rule for every span would size the tag like the time');
  assert.match(CSS, /\.pg\[data-layout=phone\] \.ck-events \.cal-tag\{grid-column:3/);
});
