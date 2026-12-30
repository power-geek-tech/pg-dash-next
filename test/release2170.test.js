// 2.17.0: the birthday overlay (item 8c). Pennants, balloons, streamers and confetti over any theme while someone's birthday is on,
// with their photo and name on Home and a line in Clock Mode. Recipients are per display: a Home Assistant person or a typed name.
import {renderDeep} from './settings-pages.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildModel} from '../src/core/model.js';
import {defaultProfile, normalizeProfile} from '../src/core/profiles.js';
import {exportSettings, readSettings, planImport} from '../src/core/transfer.js';
import {normalizeBirthdays, birthdayOffset, birthdaysNow, eventBirthday, namesText, birthdayLine, editBirthday, newBirthday, birthdayDate, BIRTHDAY_SPANS} from '../src/core/birthday.js';
import {bdGarland, bdDecor, bdConfetti, bdPhotos, BDAY_CSS} from '../src/ui/birthday.js';
import {renderHome} from '../src/ui/home.js';
import {renderPhoneHome} from '../src/ui/phone.js';
import {renderSettings} from '../src/ui/settings.js';
import {isLockedAct} from '../src/core/lock.js';
import {CSS} from '../src/ui/styles.js';

const TZ = 'America/New_York';
const on = (list, iso, x = {}) => birthdaysNow({list}, {now: new Date(iso), tz: TZ, ...x});
const mia = {id: 'b1', name: 'Mia', m: 5, d: 12, year: 2018, span: 'day'};

test('8c: displays saved before 2.17 have no birthdays, and nothing shows', () => {
  const old = defaultProfile('d'); delete old.birthdays;
  const p = normalizeProfile(old);
  assert.deepEqual(p.birthdays, {on: true, list: [], calendar: null});
  assert.deepEqual(birthdaysNow(p.birthdays, {now: new Date()}), []);
});

test('8c: a birthday shows on its day, in Home Assistant’s time zone, with the age', () => {
  assert.deepEqual(on([mia], '2026-05-12T16:00:00Z'), [{id: 'b1', name: 'Mia', photo: null, age: 8, off: 0}]);
  assert.deepEqual(on([mia], '2026-05-13T03:30:00Z').map(x => x.off), [0], 'still the 12th in New York');
  assert.deepEqual(on([mia], '2026-05-13T16:00:00Z'), []);
  assert.deepEqual(on([{...mia, year: null}], '2026-05-12T16:00:00Z')[0].age, null);
  assert.deepEqual(birthdaysNow({on: false, list: [mia]}, {now: new Date('2026-05-12T16:00:00Z'), tz: TZ}), [], 'switched off');
});

test('8c: 5 days is 2 either side, the week 3 either side, across the new year', () => {
  assert.deepEqual(BIRTHDAY_SPANS, {day: 0, weekend: 2, week: 3});
  const five = {...mia, span: 'weekend'}, week = {...mia, span: 'week'};
  assert.deepEqual(['2026-05-09', '2026-05-10', '2026-05-14', '2026-05-15'].map(d => on([five], `${d}T16:00:00Z`).length), [0, 1, 1, 0]);
  assert.deepEqual(['2026-05-08', '2026-05-09', '2026-05-15', '2026-05-16'].map(d => on([week], `${d}T16:00:00Z`).length), [0, 1, 1, 0]);
  const ny = {id: 'b2', name: 'Leo', m: 1, d: 1, year: 2020, span: 'week'};
  assert.deepEqual(on([ny], '2026-12-30T16:00:00Z')[0], {id: 'b2', name: 'Leo', photo: null, age: 7, off: -2}, 'turns 7 in two days');
  assert.equal(on([ny], '2027-01-03T16:00:00Z')[0].off, 2);
  assert.deepEqual(birthdayOffset({m: 2, d: 29}, {y: 2027, m: 2, d: 28}), {off: 0, y: 2027}, 'Feb 29 is Feb 28 in other years');
});

test('8c: a person uses their name and picture; the birthday itself comes first; three at most', () => {
  const people = {'person.mia': {name: 'Mia', picture: '/api/image/serve/x/512x512'}};
  const list = [{id: 'b1', person: 'person.mia', m: 5, d: 11, span: 'weekend'}, {id: 'b2', name: 'Biscuit', m: 5, d: 12}, {id: 'b3', person: 'person.gone', m: 5, d: 12}];
  const now = on(list, '2026-05-12T16:00:00Z', {people});
  assert.deepEqual(now.map(x => [x.name, x.off, x.photo]), [['Biscuit', 0, null], ['Mia', 1, '/api/image/serve/x/512x512']], 'a person no longer in Home Assistant is left out');
  assert.equal(namesText(now), 'Biscuit & Mia');
  assert.equal(namesText([{name: 'A'}, {name: 'B'}, {name: 'C'}]), 'A, B & C');
  assert.equal(on(Array.from({length: 5}, (_, i) => ({id: `b${i + 1}`, name: `N${i}`, m: 5, d: 12})), '2026-05-12T16:00:00Z').length, 3);
});

test('8c: the line under the greeting', () => {
  const now = new Date(2026, 4, 12, 9);
  assert.equal(birthdayLine({age: 8, off: 0}, now), 'Turns 8 today');
  assert.equal(birthdayLine({age: 8, off: 1}, now), 'Turned 8 yesterday');
  assert.equal(birthdayLine({age: 8, off: -1}, now), 'Turns 8 tomorrow');
  assert.equal(birthdayLine({age: 8, off: 2}, now), 'Turned 8 on Sunday');
  assert.equal(birthdayLine({age: null, off: 0}, now), 'Birthday today');
  assert.equal(birthdayLine({age: null, off: -3}, now), 'Birthday on Friday');
  assert.equal(birthdayDate(mia), 'May 12, 2018');
});

test('8c: a birthdays calendar: all-day events, the name from the title, a year in brackets', () => {
  assert.deepEqual(eventBirthday({allDay: true, title: 'Mia’s birthday (2018)'}), {name: 'Mia', year: 2018});
  assert.deepEqual(eventBirthday({allDay: true, title: 'Birthday: Leo 🎂'}), {name: 'Leo', year: null});
  assert.deepEqual(eventBirthday({allDay: true, title: "Grandma's Bday", description: 'born (1950)'}), {name: 'Grandma', year: 1950});
  assert.equal(eventBirthday({allDay: false, title: 'Mia’s birthday party'}), null, 'a party at 3 PM is not the birthday');
  const events = [{allDay: true, title: 'Mia’s birthday (2018)', start: new Date(2026, 4, 12), calendarId: 'calendar.birthdays'},
    {allDay: true, title: 'Leo’s birthday', start: new Date(2026, 4, 13), calendarId: 'calendar.birthdays'},
    {allDay: true, title: 'Sam’s birthday', start: new Date(2026, 4, 12), calendarId: 'calendar.other'}];
  const b = {list: [], calendar: 'calendar.birthdays'};
  assert.deepEqual(birthdaysNow(b, {now: new Date(2026, 4, 12, 12), events}).map(x => [x.name, x.age]), [['Mia', 8]]);
  assert.deepEqual(birthdaysNow({...b, list: [mia]}, {now: new Date(2026, 4, 12, 12), events}).map(x => x.name), ['Mia'], 'listed already: once');
  assert.deepEqual(birthdaysNow({list: []}, {now: new Date(2026, 4, 12, 12), events}), [], 'no calendar chosen');
});

test('8c: Show it now previews the first person, or an example', () => {
  assert.deepEqual(birthdaysNow({list: []}, {now: new Date(), preview: true}).map(x => x.name), ['Sam']);
  assert.deepEqual(birthdaysNow({on: false, list: [{...mia, m: 1, d: 1}]}, {now: new Date(2026, 5, 5), preview: true}).map(x => [x.name, x.age]), [['Mia', 8]]);
});

test('8c: saving cleans what can’t be right, and edits from Settings', () => {
  const b = normalizeBirthdays({on: 'yes', list: [{m: 2, d: 30, name: 'X'}, {m: 13, d: 1}, {name: '  Biscuit  ', m: 2, d: 29, year: 1800, span: 'month', photo: 'data:image/png;base64,AAAA'},
    {person: 'person.mia', name: 'ignored', photo: 'https://x/y.png', m: 5, d: 12}], calendar: 'sensor.x'});
  assert.deepEqual(b, {on: true, calendar: null, list: [{id: 'b3', person: null, name: 'Biscuit', photo: null, m: 2, d: 29, year: null, span: 'day'},
    {id: 'b4', person: 'person.mia', name: '', photo: null, m: 5, d: 12, year: null, span: 'day'}]});
  assert.equal(normalizeBirthdays({list: [{id: 'b1', m: 1, d: 1, photo: '/api/image/serve/abc/512x512'}]}).list[0].photo, '/api/image/serve/abc/512x512');
  let s = newBirthday({list: []}, {people: ['person.mia'], now: new Date(2026, 4, 12, 12)});
  assert.deepEqual(s.list, [{id: 'b1', person: 'person.mia', name: '', photo: null, m: 5, d: 12, year: null, span: 'day'}]);
  s = newBirthday(s, {people: ['person.mia'], now: new Date(2026, 4, 12, 12)});
  assert.equal(s.list[1].person, null, 'everyone listed: a typed name');
  s = editBirthday(s, 'b2', 'name', 'Biscuit');
  s = editBirthday(s, 'b2', 'm', '3'); s = editBirthday(s, 'b2', 'd', '31'); s = editBirthday(s, 'b2', 'm', '2');
  assert.deepEqual([s.list[1].m, s.list[1].d], [2, 29], 'Mar 31 moved to February is Feb 29');
  s = editBirthday(s, 'b2', 'year', '2021'); s = editBirthday(s, 'b2', 'span', 'week'); s = editBirthday(s, 'b2', 'photo', '/api/image/serve/p/512x512');
  assert.deepEqual(s.list[1], {id: 'b2', person: null, name: 'Biscuit', photo: '/api/image/serve/p/512x512', m: 2, d: 29, year: 2021, span: 'week'});
  assert.equal(editBirthday(s, 'b2', 'year', '').list[1].year, null);
  assert.equal(editBirthday(s, 'b1', 'who', '').list[0].person, null);
  assert.deepEqual(editBirthday(s, 'b1', 'remove').list.map(e => e.id), ['b2']);
  assert.deepEqual(editBirthday(s, 'nope', 'remove'), s);
});

test('8c: birthdays export and come back; changing them is locked with the interface', () => {
  const p = normalizeProfile({...defaultProfile('d'), birthdays: {list: [mia], calendar: 'calendar.birthdays'}});
  const has = {entity: () => true, device: () => true, area: () => true};
  const back = planImport(readSettings(exportSettings(p, {version: '2.17.0'})).file, normalizeProfile(defaultProfile('e')), has).profile;
  assert.deepEqual(back.birthdays, p.birthdays);
  for (const a of ['bday-add', 'bday-set', 'bday-del', 'bday-photo-del']) assert.ok(isLockedAct(a), a);
  assert.ok(!isLockedAct('bday-preview'), 'trying it changes nothing');
});

test('8c: the decorations are drawn, the same every time, and never take a tap', () => {
  const g = bdGarland(1180);
  assert.equal(g, bdGarland(1180), 'a redraw changes nothing');
  assert.equal([...g.matchAll(/<text[^>]*>([A-Z])<\/text>/g)].map(x => x[1]).join(''), 'HAPPYBIRTHDAY');
  assert.doesNotMatch(bdGarland(200), /<text/, 'too narrow for the words: plain pennants');
  assert.equal(bdDecor({name: 'phone'}, 412), '', 'a phone’s garland is a strip on Home');
  assert.match(bdDecor({name: 'wide'}, 1180), /bd-garland[^]*bd-streamers[^]*bd-balloons/);
  assert.doesNotMatch(bdDecor({name: 'mini'}, 700), /bd-balloons/);
  assert.equal((bdConfetti(800).match(/<i /g) || []).length, 70);
  assert.match(BDAY_CSS, /#bday-root\{[^}]*pointer-events:none/);
  assert.ok(CSS.includes(BDAY_CSS), 'in the stylesheet');
  // Moves only with data-motion=on, never under a panel or in Clock Mode, and the confetti only then.
  for (const r of BDAY_CSS.match(/[^\n}]*animation:bd(Sway|Bob)[^\n]*/g)) assert.match(r, /\.pg\[data-motion=on\]:not\(\[data-sheet\]\):not\(\[data-clock\]\)/);
  assert.match(BDAY_CSS, /\.pg:not\(\[data-motion=on\]\) \.bd-burst\{display:none\}/);
  assert.match(bdPhotos([{name: 'mia', photo: null, age: 8}]), /<b>M<\/b><\/span><em class="num">8<\/em>/);
  assert.match(bdPhotos([{name: 'A', photo: '/p"x'}]), /src="\/p&quot;x"/, 'escaped');
});

test('8c: Home’s greeting, date line and photos; the phone’s strip; Settings', () => {
  const m = buildModel({areas: [], entities: [], states: {}});
  const bday = [{id: 'b1', name: 'Mia', photo: null, age: 8, off: 0}];
  const ctx = (layout, bd) => ({m, p: normalizeProfile(defaultProfile('d')), now: new Date(2026, 4, 12, 9), use24: false, arrange: null, events: [], states: {}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, layout: {name: layout, width: 412}, weather: null, kioskName: null, bday: bd});
  const home = renderHome(ctx('wide', bday));
  assert.match(home, /<section class="card hero[^]*bd-photos[^]*Happy Birthday, Mia![^]*<b class="bd-when">Turns 8 today<\/b> · Tuesday, May 12/);
  assert.doesNotMatch(renderHome(ctx('wide', [])), /bd-|Happy Birthday/);
  const phone = renderPhoneHome(ctx('phone', bday));
  assert.match(phone, /bd-strip[^]*ph-head[^]*Happy Birthday, Mia![^]*bd-photos[^]*Turns 8 today<\/b> · Tue, May 12/);
  const p = normalizeProfile({...defaultProfile('d'), birthdays: {list: [mia, {id: 'b2', name: 'Biscuit', m: 1, d: 1}]}});
  const html = renderDeep({m, p, now: new Date(), use24: false, section: 'look', layout: {name: 'wide', width: 1280, height: 800, zoom: 1}, household: {hidden: []}, states: {'calendar.birthdays': {state: 'off', attributes: {friendly_name: 'Birthdays'}}}, issues: [], alerts: {count: 0}, mic: {status: 'none'}, hassUrl: u => u, events: [], bday});
  assert.match(html, /Birthdays[^]*Mia now/);
  assert.match(html, /Mia · celebrating now[^]*May 12, 2018 · The day/);
  assert.match(html, /data-bd="b2" data-f="name" value="Biscuit"/);
  assert.match(html, /data-bd-photo="b2"/);
  assert.match(html, /data-set="bdayCalendar"[^]*Birthdays<\/option>/);
});
