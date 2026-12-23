// 3.1.0, item 85: the Calendar ideas from item 79. Adding, changing and deleting events where a calendar allows it; the last events
// kept on the display; to-dos with a due date on their days; a person's photo for a calendar; the forecast beside each day; and
// chips that show or hide each calendar on the page only.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {calCan, calWritable, calDraft, draftOf, draftProblem, draftEvent, isoLocal, calCreateMsg, calUpdateMsg, calDeleteMsg, calError,
  calCacheRead, calCacheText, calCacheKey, todoEvents, dayForecast, cleanCalExtras, cleanCalPageOff, calPageShown, CAL_EXTRAS_NEW} from '../src/core/calextras.js';
import {renderCalendar, calDaySheet, calEventSheet, calEditSheet} from '../src/ui/calendar.js';
import {defaultProfile, normalizeProfile, normalizeHousehold} from '../src/core/profiles.js';
import {isLockedAct} from '../src/core/lock.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {buildModel} from '../src/core/model.js';

const INDEX = fs.readFileSync(new URL('../src/index.js', import.meta.url), 'utf8');
const MOCK = fs.readFileSync(new URL('../demo/mock-ha.js', import.meta.url), 'utf8');
const D = (d, h = 0, mi = 0) => new Date(2026, 4, d, h, mi);   // May 2026
const now = D(12, 9, 41);
const ev = (title, start, end, x = {}) => ({key: `k|${title}|${+start}`, title, start, end, allDay: false, where: '', description: '', calendar: 'Family', calendarId: 'calendar.family', color: '#e06c9f', uid: `u-${title}`, rid: null, ...x});
const events = [ev('Soccer', D(12, 16, 30), D(12, 18), {where: 'Park'}), ev('Swim', D(14, 10), D(14, 11), {uid: 'swim', rid: '20260514'}), ev('Picture day', D(13), D(14), {allDay: true, calendar: 'School', calendarId: 'calendar.school'})];
const m = {calendars: [{id: 'calendar.family', name: 'Family', features: 7}, {id: 'calendar.school', name: 'School', features: 0}], people: [{id: 'person.kit', name: 'Kit', picture: '/kit.jpg'}], todos: ['todo.chores'], entities: {'todo.chores': {name: 'Chores'}}};
const prof = o => ({...normalizeProfile(defaultProfile('d')), ...o});
const ctx = (name, x = {}) => ({m, p: prof({}), now, use24: false, events: [], layout: {name, width: 1280, height: 800}, hassUrl: u => `http://ha${u}`, calPeople: {},
  forecast: {daily: [{datetime: '2026-05-12T12:00:00Z', condition: 'sunny', temperature: 71.4, templow: 52}, {datetime: '2026-05-13T12:00:00Z', condition: 'rainy', temperature: 60}]},
  cal: {month: D(1), at: D(12), view: 'week', day: null, events, all: events, loading: false}, ...x});

test('what a calendar can do comes from its features; only those that take events are offered', () => {
  assert.ok(calCan(m, 'calendar.family', 'create') && calCan(m, 'calendar.family', 'update') && calCan(m, 'calendar.family', 'delete'));
  assert.ok(!calCan(m, 'calendar.school', 'create') && !calCan(m, 'calendar.nope', 'create'));
  assert.deepEqual(calWritable(m).map(c => c.id), ['calendar.family']);
  assert.deepEqual(calWritable(m, ['calendar.family']), [], 'one off on this display isn’t offered');
  const built = buildModel({areas: [], entities: [], states: {'calendar.home': {state: 'off', attributes: {friendly_name: 'Home', supported_features: 7}}}});
  assert.equal(built.calendars[0].features, 7);
});

test('the form: a new event at the next hour today, 9 to 10 another day; an event read back with its last day', () => {
  assert.deepEqual(calDraft('calendar.family', D(12), now), {cal: 'calendar.family', title: '', allDay: false, date: '2026-05-12', endDate: '2026-05-12', from: '10:00', to: '11:00', where: '', notes: '', range: ''});
  assert.equal(calDraft('c', D(15), now).from, '09:00');
  assert.equal(calDraft('c', D(12), D(12, 23, 10)).to, '23:59', 'late at night it still ends that day');
  const all = draftOf({...events[2], end: D(16)});
  assert.deepEqual([all.allDay, all.date, all.endDate], [true, '2026-05-13', '2026-05-15'], 'Home Assistant’s end is the day after');
  const t = draftOf(events[0]);
  assert.deepEqual([t.title, t.from, t.to, t.where], ['Soccer', '16:30', '18:00', 'Park']);
});

test('what’s wrong with the form, in words', () => {
  const d = calDraft('calendar.family', D(12), now);
  assert.equal(draftProblem(d), 'Give the event a name');
  assert.equal(draftProblem({...d, title: 'X', cal: null}), 'Choose a calendar');
  assert.equal(draftProblem({...d, title: 'X', to: '09:00'}), 'It has to end after it starts');
  assert.equal(draftProblem({...d, title: 'X', from: ''}), 'Choose the start and end times');
  assert.equal(draftProblem({...d, title: 'X', allDay: true, endDate: '2026-05-10'}), 'It can’t end before it starts');
  assert.equal(draftProblem({...d, title: 'X'}), null);
});

test('the messages: dates for all-day (the end the day after), times with the display’s offset, which one of a repeating event', () => {
  const d = {...calDraft('calendar.family', D(12), now), title: ' Bake sale ', where: 'Gym', notes: ''};
  const off = isoLocal(D(12, 10)).slice(-6);
  assert.match(off, /^[+-]\d\d:\d\d$/);
  assert.deepEqual(calCreateMsg(d), {type: 'calendar/event/create', entity_id: 'calendar.family', event: {summary: 'Bake sale', dtstart: `2026-05-12T10:00:00${off}`, dtend: `2026-05-12T11:00:00${off}`, location: 'Gym'}});
  assert.deepEqual(draftEvent({...d, allDay: true, endDate: '2026-05-13'}), {summary: 'Bake sale', dtstart: '2026-05-12', dtend: '2026-05-14', location: 'Gym'});
  assert.deepEqual(calUpdateMsg(events[0], d), {type: 'calendar/event/update', entity_id: 'calendar.family', uid: 'u-Soccer', event: calCreateMsg(d).event});
  assert.deepEqual(calUpdateMsg(events[1], {...d, range: 'THISANDFUTURE'}).recurrence_range, 'THISANDFUTURE');
  assert.equal(calUpdateMsg(events[1], d).recurrence_id, '20260514');
  assert.equal(calUpdateMsg(events[1], d).recurrence_range, undefined, 'only this one');
  assert.deepEqual(calDeleteMsg(events[0]), {type: 'calendar/event/delete', entity_id: 'calendar.family', uid: 'u-Soccer'});
  assert.deepEqual(calDeleteMsg(events[1], 'THISANDFUTURE'), {type: 'calendar/event/delete', entity_id: 'calendar.family', uid: 'swim', recurrence_id: '20260514', recurrence_range: 'THISANDFUTURE'});
  assert.equal(calError({message: 'Nope'}, 'added'), 'The event wasn’t added · Nope');
});

test('the page: + beside the views, or an Event chip on phones; none under Interface lock or with no calendar that takes events', () => {
  assert.match(renderCalendar(ctx('wide')), /class="iconbtn sm cal-add" data-act="cal-add"/);
  const ph = renderCalendar(ctx('phone'));
  assert.doesNotMatch(ph, /iconbtn sm cal-add/);
  assert.match(ph, /cal-chips"[^>]*><button class="chip cal-add-chip" data-act="cal-add">/);
  assert.doesNotMatch(renderCalendar(ctx('wide', {p: prof({locked: true})})), /data-act="cal-add"/);
  assert.doesNotMatch(renderCalendar(ctx('wide', {m: {...m, calendars: [m.calendars[1]]}})), /data-act="cal-add"/);
  assert.match(calDaySheet(ctx('wide'), {day: '2026-4-12'}), /data-act="cal-add" data-v="2026-4-12"/);
});

test('an event’s popup: Edit and Delete where its calendar allows; a second tap deletes; a repeating one asks which', () => {
  const html = calEventSheet(ctx('wide'), {key: events[0].key});
  assert.match(html, /data-act="cal-delete"[^>]*data-sure="one"[^>]*>.*Delete<\/button>/);
  assert.match(html, /data-act="cal-edit" data-v="k\|Soccer/);
  assert.match(calEventSheet(ctx('wide'), {key: events[0].key, sure: 'one'}), /btn danger" data-act="cal-delete"[^>]*data-sure="go"[^>]*>.*Tap again to delete/);
  const rep = calEventSheet(ctx('wide'), {key: events[1].key});
  assert.match(rep, /Delete this one/);
  assert.match(rep, /data-range="THISANDFUTURE"[^>]*>.*This and later/);
  assert.match(rep, /Repeats/);
  assert.doesNotMatch(calEventSheet(ctx('wide'), {key: events[2].key}), /cal-edit|cal-delete/, 'School is read only');
  assert.doesNotMatch(calEventSheet(ctx('wide', {p: prof({locked: true})}), {key: events[0].key}), /cal-edit|cal-delete/);
  assert.doesNotMatch(calEventSheet(ctx('wide'), {key: events[0].key}).replace(/data-act="close-sheet"/, ''), /undefined/);
});

test('the editor: name, the calendars to choose from, all day or times, where, notes, and which of a repeating event', () => {
  const s = {key: null, draft: calDraft('calendar.family', D(12), now), err: null};
  const html = calEditSheet(ctx('wide'), s);
  assert.match(html, /<h2>New event<\/h2><span>Family<\/span>/, 'one calendar takes events: it’s named, not chosen');
  for (const k of ['title', 'date', 'from', 'to', 'where', 'notes']) assert.match(html, new RegExp(`data-ce="${k}"`), k);
  assert.doesNotMatch(html, /data-ce="endDate"/);
  const all = calEditSheet(ctx('wide'), {...s, draft: {...s.draft, allDay: true}});
  assert.match(all, /data-ce="endDate"/);
  assert.doesNotMatch(all, /data-ce="from"/);
  const two = {...m, calendars: [m.calendars[0], {id: 'calendar.work', name: 'Work', features: 1}]};
  assert.match(calEditSheet(ctx('wide', {m: two}), s), /data-act="cal-edit-set" data-k="cal" data-v="calendar.work"/);
  assert.match(calEditSheet(ctx('wide'), {...s, key: 'k', rid: true}), /data-k="range" data-v="THISANDFUTURE"/);
  assert.match(calEditSheet(ctx('wide'), {...s, err: 'Give the event a name'}), /role="alert">.*Give the event a name/);
  assert.match(calEditSheet(ctx('wide'), {...s, busy: true}), /data-act="cal-edit-save" disabled>.*Saving…/);
});

test('kept on the display: packed and read back, damage ignored, one range for the page', () => {
  const text = calCacheText({home: events, page: {key: calCacheKey('week', D(10)), events}});
  const back = calCacheRead(text);
  assert.equal(back.home.length, 3);
  assert.ok(back.home[0].start instanceof Date && +back.home[0].start === +events[0].start);
  assert.equal(back.page.key, 'week|2026-05-10');
  assert.deepEqual(calCacheRead('{oops'), {home: [], page: null});
  assert.deepEqual(calCacheRead(JSON.stringify({home: [{start: 'x'}, null], page: {key: 3}})), {home: [], page: null});
  assert.ok(JSON.parse(calCacheText({home: [{...events[0], description: 'x'.repeat(5000)}]})).home[0].description.length <= 600);
  assert.match(INDEX, /localStorage\.setItem\(CAL_CACHE_KEY/);
  assert.match(INDEX, /kept\?\.key === key && kept\.events\.length \? \{events: kept\.events\}/, 'the page shows them while it loads');
});

test('to-dos with a due date: open ones only, a day all day and a time half an hour, tapped to mark done', () => {
  const todo = {'todo.chores': [{uid: 'a', summary: 'Vacuum', status: 'needs_action', due: '2026-05-12'}, {uid: 'b', summary: 'Done', status: 'completed', due: '2026-05-12'},
    {uid: 'c', summary: 'No date', status: 'needs_action'}, {uid: 'd', summary: 'Call', status: 'needs_action', due: '2026-05-13T15:00:00-04:00', description: 'For Kit'}], 'todo.other': [{uid: 'x', summary: 'Hidden list', due: '2026-05-12'}]};
  const t = todoEvents(todo, ['todo.chores'], id => (id === 'todo.chores' ? 'Chores' : id));
  assert.deepEqual(t.map(e => [e.title, e.allDay, e.calendar, e.key]), [['Vacuum', true, 'Chores', 'todo|todo.chores|a'], ['Call', false, 'Chores', 'todo|todo.chores|d']]);
  assert.equal(+t[0].end - +t[0].start, 864e5);
  assert.equal(+t[1].end - +t[1].start, 30 * 6e4);
  const c = ctx('phone', {cal: {...ctx('phone').cal, events: [...events, t[0]], all: [...events, t[0]]}});
  assert.match(renderCalendar(c), /class="cl-e bar todo"/);
  const sheet = calEventSheet(c, {key: t[0].key});
  assert.match(sheet, /data-act="cal-todo-done" data-id="todo.chores" data-uid="a"/);
  assert.match(sheet, /Due · /);
  assert.doesNotMatch(sheet, /cal-edit|cal-delete/);
});

test('a person’s photo for a calendar, in place of its dot; their initial without a picture', () => {
  const c = ctx('wide', {calPeople: {'calendar.family': 'person.kit'}});
  const html = renderCalendar(c);
  assert.match(html, /data-v="calendar.family"[^>]*><span class="fam-face cal-face"[^>]*background-image:url\('http:\/\/ha\/kit.jpg'\)/);
  assert.match(calEventSheet(c, {key: events[0].key}), /fam-face cal-face/);
  const noPic = renderCalendar(ctx('wide', {calPeople: {'calendar.family': 'person.kit'}, m: {...m, people: [{id: 'person.kit', name: 'Kit'}]}}));
  assert.match(noPic, /fam-face cal-face"[^>]*>K<\/span>/);
  assert.equal(normalizeHousehold({calPeople: {'calendar.a': 'person.b', 'calendar.x': 'light.y', bad: 'person.z'}}).calPeople['calendar.a'], 'person.b');
  assert.deepEqual(Object.keys(normalizeHousehold({calPeople: {'calendar.a': 'person.b', 'calendar.x': 'light.y'}}).calPeople), ['calendar.a']);
});

test('the forecast beside each day, when it reaches it and the display has it on', () => {
  assert.deepEqual(dayForecast(ctx('wide').forecast.daily, D(12)), {condition: 'sunny', hi: 71, lo: 52});
  assert.deepEqual(dayForecast(ctx('wide').forecast.daily, D(13)), {condition: 'rainy', hi: 60, lo: null});
  assert.equal(dayForecast(ctx('wide').forecast.daily, D(20)), null);
  const wk = renderCalendar(ctx('wide'));
  assert.match(wk, /class="ct-d today"[^>]*>.*<span class="cal-wx"[^>]*>.*<span>71°<\/span>/);
  assert.match(renderCalendar(ctx('phone')), /cl-date">.*<span>71°<\/span><em>52°<\/em>/);
  assert.match(renderCalendar(ctx('wide', {cal: {...ctx('wide').cal, view: 'month'}})), /cm-n">12<\/span><span class="cal-wx"/);
  assert.doesNotMatch(renderCalendar(ctx('wide', {p: prof({calExtras: {todos: true, wx: false}})})), /cal-wx/);
});

test('chips show or hide each calendar on the page only; legend as before under Interface lock', () => {
  const html = renderCalendar(ctx('wide', {p: prof({calPageOff: ['calendar.school']})}));
  assert.match(html, /<button class="" style="--c:[^"]*" data-act="cal-page-cal" data-v="calendar.family" aria-pressed="true">/);
  assert.match(html, /<button class="off" [^>]*data-v="calendar.school" aria-pressed="false">/);
  assert.deepEqual(calPageShown(events, ['calendar.school']).map(e => e.title), ['Soccer', 'Swim']);
  const locked = renderCalendar(ctx('wide', {p: prof({locked: true})}));
  assert.doesNotMatch(locked, /cal-page-cal/);
  assert.match(locked, /class="cal-leg"><span/);
  assert.match(INDEX, /calPageShown\(all, p\.calPageOff\)/);
});

test('saved per display: off for a display saved before 3.1.0, on for a new one; exported; locked', () => {
  assert.deepEqual(normalizeProfile({id: 'old'}).calExtras, {todos: false, wx: false});
  assert.deepEqual(normalizeProfile(defaultProfile('n')).calExtras, CAL_EXTRAS_NEW);
  assert.deepEqual(cleanCalExtras({todos: true, wx: 'yes'}), {todos: true, wx: false});
  assert.deepEqual(cleanCalPageOff(['calendar.a', 'calendar.a', 'todo.b', 'light.c', 4]), ['calendar.a', 'todo.b']);
  const p = normalizeProfile({...defaultProfile('d'), calExtras: {todos: true, wx: false}, calPageOff: ['calendar.a']});
  const back = planImport(readSettings(exportSettings(p, {})), p);
  const got = back.profile || back.patch || back;
  assert.ok(JSON.stringify(got).includes('"calPageOff":["calendar.a"]'), 'exported and read back');
  for (const a of ['cal-add', 'cal-edit', 'cal-edit-set', 'cal-edit-save', 'cal-delete', 'cal-page-cal', 'cal-extra', 'cal-person']) assert.ok(isLockedAct(a), a);
  assert.ok(!isLockedAct('cal-todo-done'), 'ticking off a to-do is using it, as on the Family page');
});

test('the demo answers adding, changing and deleting, and refuses a read-only calendar', () => {
  for (const t of ['calendar/event/create', 'calendar/event/update', 'calendar/event/delete']) assert.match(MOCK, new RegExp(`'${t}':`), t);
  assert.match(MOCK, /calCheck/);
});
