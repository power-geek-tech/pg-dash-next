// 3.1.0, punch list 78: the Family page (Tasks merged into it): lists with who did what, recurring chores, Who's this?, and a coin.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readNote, withMeta, withComment, familyPeople, personNamed, actorNow, choresListId, familyListIds, cleanChore, cleanChores, choreDays,
  choresAutomation, choresFrom, choreBoard, familyAddCalls, familyTickCalls, familyCommentCalls, coinSide, TODO_NOTE} from '../src/core/family.js';
import {renderTasks, choresSheet, famWhoSheet, FAMILY_CSS} from '../src/ui/family.js';
import {normalizeProfile, defaultProfile, PAGES} from '../src/core/profiles.js';
import {exportSettings} from '../src/core/transfer.js';

const states = {
  'person.zach': {state: 'home', attributes: {friendly_name: 'Zach Doe', user_id: 'u-zach'}},
  'person.ann': {state: 'home', attributes: {friendly_name: 'Ann Doe'}},
  'person.ann_lee': {state: 'not_home', attributes: {friendly_name: 'Ann Lee'}},
};
const people = familyPeople(states);
const list = (id, name, features = 127) => ({id, name, fullName: name, kind: 'todo', features});
const m = {todos: ['todo.groceries', 'todo.chores', 'todo.jobs'], entities: {'todo.groceries': list('todo.groceries', 'Groceries'), 'todo.chores': list('todo.chores', 'Chores'), 'todo.jobs': list('todo.jobs', 'Jobs', 15)}, people: []};

test('names are short unless two people share a first name, and found either way', () => {
  assert.deepEqual(people.map(x => x.short), ['Ann Doe', 'Ann Lee', 'Zach']);
  assert.equal(personNamed('zach', people).id, 'person.zach');
  assert.equal(personNamed('Zach Doe', people).id, 'person.zach');
  assert.equal(personNamed('Ann', people), null, 'ambiguous: no one');
});

test('who did what is a readable last line, and the rest of the description is kept', () => {
  let d = withMeta('2 x 1 l', {added: 'Zach'});
  assert.equal(d, '2 x 1 l\nAdded by Zach');
  d = withComment(d, 'Zach', 'the big box');
  d = withMeta(d, {done: 'Ann Lee'});
  assert.equal(d, '2 x 1 l\nZach: the big box\nAdded by Zach · Done by Ann Lee');
  const n = readNote(d, people);
  assert.deepEqual([n.added, n.done, n.notes, n.comments], ['Zach', 'Ann Lee', ['2 x 1 l'], [{who: 'Zach', text: 'the big box'}]]);
  assert.equal(withMeta(d, {done: null}), '2 x 1 l\nZach: the big box\nAdded by Zach', 'unticking takes the name off');
  assert.deepEqual(readNote('Note: call first', people).notes, ['Note: call first'], 'a colon line from someone who isn’t a person stays a note');
  assert.equal(readNote('For Zach\nDone by Zach', people).for, 'Zach');
});

test('calls: names go in only on lists that keep notes', () => {
  const zach = people.find(x => x.short === 'Zach');
  assert.deepEqual(familyAddCalls('todo.groceries', ' Milk ', {who: zach, note: true})[0].data, {entity_id: 'todo.groceries', item: 'Milk', description: 'Added by Zach'});
  assert.deepEqual(familyAddCalls('todo.jobs', 'Milk', {who: zach, note: false})[0].data, {entity_id: 'todo.jobs', item: 'Milk'});
  const tick = familyTickCalls('todo.groceries', {uid: 'u1', status: 'needs_action', description: 'Added by Ann Doe'}, {who: zach, note: true})[0].data;
  assert.deepEqual(tick, {entity_id: 'todo.groceries', item: 'u1', status: 'completed', description: 'Added by Ann Doe · Done by Zach'});
  assert.equal(familyTickCalls('todo.jobs', {uid: 'u1', status: 'needs_action'}, {who: zach, note: false})[0].data.description, undefined);
  assert.deepEqual(familyCommentCalls('todo.groceries', {uid: 'u1', description: ''}, '  ', zach), [], 'an empty comment sends nothing');
});

test('who’s acting: a phone uses its login, a shared display asks, and a pick lasts a minute', () => {
  const now = 1e6;
  assert.equal(actorNow({mode: 'auto', phone: true, people, userId: 'u-zach', now}).id, 'person.zach');
  assert.equal(actorNow({mode: 'auto', phone: false, people, userId: 'u-zach', now}), undefined, 'a tablet asks even on a person’s login');
  assert.equal(actorNow({mode: 'login', people, userId: 'u-zach', now}).id, 'person.zach');
  assert.equal(actorNow({mode: 'login', people, userId: 'u-kiosk', now}), undefined, 'a login that isn’t a person asks');
  assert.equal(actorNow({mode: 'ask', phone: true, people, userId: 'u-zach', picked: {id: 'person.ann', until: now + 5}, now}).id, 'person.ann');
  assert.equal(actorNow({mode: 'ask', people, picked: {id: null, until: now + 5}, now}), null, 'skipped: no name');
  assert.equal(actorNow({mode: 'ask', people, picked: {id: 'person.ann', until: now - 1}, now}), undefined, 'a pick runs out');
});

test('merged page: the chores list is the chores card and never also a list', () => {
  const p = normalizeProfile({id: 'd'});
  assert.equal(choresListId(m, p), 'todo.chores', 'the list called Chores');
  assert.deepEqual(familyListIds(m, p), ['todo.groceries', 'todo.jobs']);
  assert.deepEqual(familyListIds(m, {...p, choresList: 'todo.jobs'}), ['todo.groceries', 'todo.chores']);
  assert.equal(choresListId(m, {...p, choresList: 'off'}), null);
  assert.deepEqual(familyListIds(m, {...p, hidden: {todos: ['todo.jobs']}}), ['todo.groceries'], 'Tasks’ list switches still decide');
  assert.deepEqual(PAGES.find(([k]) => k === 'tasks'), ['tasks', 'Family', 'people'], 'Tasks is Family: same id, so saved pages, order and layouts carry over');
  assert.equal(PAGES.filter(([, n]) => n === 'Family' || n === 'Tasks').length, 1);
  const html = renderTasks({m, p, now: new Date(2026, 11, 23, 9), todo: {'todo.chores': [], 'todo.groceries': [], 'todo.jobs': []}, states, user: {id: 'u-zach', is_admin: true}, hassUrl: u => u, layout: {name: 'wide'}, use24: false});
  assert.match(html, /<h1>Family<\/h1>/);
  assert.equal((html.match(/data-key="fam-l-todo\.chores"/g) || []).length, 0);
  assert.equal((html.match(/data-key="fam-chores"/g) || []).length, 1);
  assert.match(html, /data-fam-add="todo\.groceries"/);
});

test('chores: cleaned, said in words, and written as one automation that any administrator reads back', () => {
  assert.equal(cleanChore({name: ' ', days: [1]}), null);
  assert.equal(cleanChore({name: 'Dishes', days: []}), null);
  assert.deepEqual(cleanChore({id: 'c1', name: 'Dishes', who: 'person.zach', days: [5, 1, 1, 9], time: '25:00'}), {id: 'c1', name: 'Dishes', who: 'person.zach', days: [1, 5], time: null});
  assert.deepEqual([choreDays([0, 1, 2, 3, 4, 5, 6]), choreDays([1, 2, 3, 4, 5]), choreDays([0, 6]), choreDays([1, 3])], ['Every day', 'Weekdays', 'Weekends', 'Mon, Wed']);
  const chores = cleanChores([{id: 'a', name: 'Dishes', who: 'person.zach', days: [1], time: '18:30'}, {id: 'b', name: 'Bins', days: [1, 4]}]);
  const auto = choresAutomation(chores, {list: 'todo.chores', people, timed: true});
  assert.deepEqual(auto.variables.pg_days['1'], [{name: 'Dishes', note: 'For Zach', at: '18:30:00'}, {name: 'Bins', note: '', at: ''}]);
  assert.deepEqual(auto.variables.pg_days['0'], []);
  assert.deepEqual(auto.triggers.map(t => t.id), ['day', 'start']);
  assert.equal(auto.actions[0].then[0].action, 'todo.remove_completed_items', 'yesterday’s finished chores go at midnight only');
  assert.match(JSON.stringify(auto), /select\('match', today\)/, 'nothing already on the list for today is added again');
  assert.equal(choresAutomation(chores, {list: 'todo.chores', people, timed: false}).variables.pg_days['1'][0].at, '', 'a list without times gets dates only');
  assert.deepEqual(choresFrom(auto), chores);
});

test('today’s board: by person, overdue first, later days left out, and who did it', () => {
  const items = [
    {uid: '1', summary: 'Dishes', status: 'completed', due: '2026-12-23', description: 'For Zach\nDone by Ann Doe'},
    {uid: '2', summary: 'Bins', status: 'needs_action', due: '2026-12-21', description: 'For Zach'},
    {uid: '3', summary: 'Tomorrow', status: 'needs_action', due: '2026-12-24'},
    {uid: '4', summary: 'Counters', status: 'needs_action', due: '2026-12-23T20:00:00-05:00'},
    {uid: '5', summary: 'Old done', status: 'completed', due: '2026-12-20', description: 'Done by Zach'},
  ];
  const b = choreBoard(items, new Date(2026, 11, 23, 9), people);
  assert.deepEqual(b.map(g => [g.person?.short || 'Anyone', g.rows.map(r => r.summary)]), [['Zach', ['Bins', 'Dishes']], ['Anyone', ['Counters', 'Old done']]]);
  assert.equal(b[0].rows[0].late, true);
  assert.equal(b[0].rows[1].by.short, 'Ann Doe');
});

test('popups: Who’s this? lists everyone with a skip; chores are for administrators', () => {
  const ctx = {m, p: normalizeProfile({id: 'd'}), states, user: {is_admin: false}, hassUrl: u => u, todo: {}, now: new Date()};
  const who = famWhoSheet(ctx);
  assert.equal((who.match(/data-act="fam-who-pick" data-id="person\./g) || []).length, 3);
  assert.match(who, /data-act="fam-who-pick" data-id=""/);
  assert.match(choresSheet(ctx, {type: 'chores'}), /Only an administrator/);
  assert.match(choresSheet({...ctx, user: {is_admin: true}}, {type: 'chores', chores: []}), /data-act="chore-new"/);
  assert.match(choresSheet({...ctx, user: {is_admin: true}, m: {...m, todos: ['todo.groceries']}}, {type: 'chores', chores: []}), /data-act="fam-make-list"/);
});

test('the coin: random sides, and still with motion off', () => {
  assert.equal(coinSide(() => 0.1), 'heads');
  assert.equal(coinSide(() => 0.9), 'tails');
  assert.ok(['heads', 'tails'].includes(coinSide()));
  assert.match(FAMILY_CSS, /\.pg:not\(\[data-motion=on\]\) \.coin\.go\{animation:coin-fade/);
  for (const k of FAMILY_CSS.match(/@keyframes coin-[ht]\{[^@]*/g)) assert.doesNotMatch(k, /filter|blend|background/, 'transform only');
});

test('its settings: defaults, cleaning, and they travel', () => {
  const d = defaultProfile('d');
  assert.deepEqual([d.choresList, d.familyWho, d.sounds], [null, 'auto', true]);
  const p = normalizeProfile({id: 'd', choresList: 'bad id', familyWho: 'whoever', sounds: false});
  assert.deepEqual([p.choresList, p.familyWho, p.sounds], [null, 'auto', false]);
  assert.equal(normalizeProfile({id: 'd', choresList: 'off'}).choresList, 'off');
  const out = JSON.parse(exportSettings(normalizeProfile({id: 'd', choresList: 'todo.jobs', familyWho: 'ask', sounds: false}))).settings;
  assert.deepEqual([out.choresList, out.familyWho, out.sounds], ['todo.jobs', 'ask', false]);
  assert.equal(TODO_NOTE, 64);
});
