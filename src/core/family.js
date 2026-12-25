// The Family page (3.1.0, punch list 78): shared lists and recurring chores on Home Assistant's own to-do lists, and a coin.
// Who did what is kept in each to-do item's description, as lines anyone can read in any app, so every phone and display sees it
// whatever Home Assistant login it uses. It's the Tasks page, renamed and grown: its page id is still `tasks`. Chores are one Home Assistant automation that adds each day's chores to a to-do list.

import {arranged} from './arrange.js';
import {zDay, zMonth, zYear} from './zone.js';

/** todo supported_features: what a list can hold besides a name (Home Assistant's TodoListEntityFeature). */
export const TODO_DUE_DATE = 16, TODO_DUE_TIME = 32, TODO_NOTE = 64;
/** The chores automation's id in Home Assistant's automation editor: one for the household. */
export const CHORES_AUTO_ID = 'pg_dash_chores';
export const MAX_CHORES = 60;
/** How long a shared display remembers who picked their photo, from their last action. */
export const ACTOR_MS = 60000;

const VERBS = ['Added', 'Changed', 'Done'];
const META_RE = /^(?:Added|Changed|Done) by [^·\n]+(?: · (?:Added|Changed|Done) by [^·\n]+)*$/;
const FOR_RE = /^For (.{1,60})$/;
const FAM_WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const noteLines = d => String(d || '').replace(/\r/g, '').split('\n');
const famClip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

/** The household's people for these lists: id, full name and the short name notes use (first name, unless two share it). */
export function familyPeople(states) {
  const all = Object.keys(states || {}).filter(id => id.startsWith('person.')).map(id => ({id, name: String(states[id].attributes?.friendly_name || id.slice(7)), user: states[id].attributes?.user_id || null, picture: states[id].attributes?.entity_picture || null}));
  const first = x => x.name.split(/\s+/)[0];
  return all.map(x => ({...x, short: all.filter(y => first(y).toLowerCase() === first(x).toLowerCase()).length > 1 ? x.name : first(x)}))
    .sort((a, b) => a.name.localeCompare(b.name));
}
/** A name written in a note → that person, by short or full name, any case. */
export function personNamed(name, people) {
  const n = String(name || '').trim().toLowerCase();
  return n ? people.find(x => x.short.toLowerCase() === n || x.name.toLowerCase() === n) || null : null;
}

/** What PG Dash wrote in an item's description: {added, changed, done} names, `for` (a chore's person), comments, and the rest as notes. */
export function readNote(desc, people = []) {
  const ls = noteLines(desc).map(l => l.trimEnd());
  while (ls.length && !ls[ls.length - 1]) ls.pop();
  const out = {added: null, changed: null, done: null, for: null, comments: [], notes: []};
  if (ls.length && META_RE.test(ls[ls.length - 1])) {
    for (const part of ls.pop().split(' · ')) { const [verb, ...rest] = part.split(' by '); out[verb.toLowerCase()] = rest.join(' by ').trim(); }
  }
  for (const l of ls) {
    const f = !out.for && l.match(FOR_RE), c = l.match(/^([^:]{1,40}): (.+)$/);
    if (f) out.for = f[1].trim();
    else if (c && personNamed(c[1], people)) out.comments.push({who: c[1].trim(), text: c[2]});
    else if (l.trim()) out.notes.push(l);
  }
  return out;
}

/** A description with PG Dash's last line changed: `patch` sets names (a string) or takes them out (null). Everything else is kept as it was. */
export function withMeta(desc, patch) {
  const ls = noteLines(desc);
  while (ls.length && !ls[ls.length - 1].trim()) ls.pop();
  const had = ls.length && META_RE.test(ls[ls.length - 1].trimEnd()) ? readNote(ls.pop()) : {};
  const meta = VERBS.map(v => [v, v.toLowerCase() in patch ? patch[v.toLowerCase()] : had[v.toLowerCase()]]).filter(([, n]) => n).map(([v, n]) => `${v} by ${famClip(n, 40).replace(/·/g, '-')}`).join(' · ');
  return [...ls, ...(meta ? [meta] : [])].join('\n');
}
/** A comment, as `Name: text`, above PG Dash's last line; with no name it's a plain note. */
export function withComment(desc, who, text) {
  const t = famClip(text, 200);
  if (!t) return String(desc || '');
  const ls = noteLines(desc);
  while (ls.length && !ls[ls.length - 1].trim()) ls.pop();
  const meta = ls.length && META_RE.test(ls[ls.length - 1].trimEnd()) ? [ls.pop()] : [];
  return [...ls.filter((l, i) => l.trim() || i), who ? `${famClip(who, 40).replace(/:/g, '')}: ${t}` : t, ...meta].join('\n');
}

/** The person this Home Assistant login belongs to, if any. */
export function loginPerson(people, userId) { return userId ? people.find(x => x.user === userId) || null : null; }
/**
 * Who's acting, for a note that names them: the login's person on a personal device; on a shared one, the photo picked in the last minute.
 * `undefined` means ask (Who's this?); null means no one (skipped). `familyWho`: auto (phones use the login, other displays ask), login, ask.
 */
export function actorNow({mode = 'auto', phone = false, people = [], userId = null, picked = null, now = Date.now()}) {
  const own = loginPerson(people, userId);
  if (own && (mode === 'login' || (mode === 'auto' && phone))) return own;
  if (picked && picked.until > now) return picked.id ? people.find(x => x.id === picked.id) || null : null;
  return undefined;
}

/** The to-do list that holds chores: the display's choice, else one called Chores. 'off' turns chores off on this display. */
export function choresListId(m, p) {
  if (p.choresList === 'off') return null;
  if (p.choresList && m.todos.includes(p.choresList)) return p.choresList;
  return m.todos.find(id => /^chores?$/i.test(String(m.entities[id]?.name || '').trim())) || (m.todos.includes('todo.chores') ? 'todo.chores' : null);
}
/** The lists on the Family page: the to-do lists this display shows (Settings → Family, hold to hide or move), but the chores one, which is the chores card. */
export function familyListIds(m, p) {
  const chores = choresListId(m, p);
  return arranged(p || {}, 'todos', m.todos).filter(id => id !== chores && m.entities[id]);
}

// ── chores ──

const CHORE_TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
/** One chore as saved: {id, name, who (a person, or null for anyone), days (0 Sunday … 6), time 'HH:MM' or null}. */
export function cleanChore(c) {
  if (!c || typeof c !== 'object') return null;
  const name = famClip(c.name, 60), days = [...new Set((Array.isArray(c.days) ? c.days : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d < 7))].sort();
  if (!name || !days.length) return null;
  return {id: /^[\w-]{1,24}$/.test(c.id) ? c.id : Math.random().toString(36).slice(2, 10), name, who: /^person\.\w+$/.test(c.who) ? c.who : null, days, time: CHORE_TIME_RE.test(c.time) ? c.time : null};
}
export const cleanChores = list => (Array.isArray(list) ? list : []).map(cleanChore).filter(Boolean).slice(0, MAX_CHORES);

/** Its days in a few words: Every day, Weekdays, Weekends, or Mon, Wed, Fri. */
export function choreDays(days) {
  const d = [...days].sort().join();
  return d === '0,1,2,3,4,5,6' ? 'Every day' : d === '1,2,3,4,5' ? 'Weekdays' : d === '0,6' ? 'Weekends' : days.map(i => FAM_WD[i][0].toUpperCase() + FAM_WD[i].slice(1)).join(', ');
}

/**
 * The automation that adds each day's chores to the list, a minute after midnight and when Home Assistant starts (and when PG Dash runs it
 * after a change). At midnight it first clears the list's finished items, yesterday's. A chore already on the list for today isn't added twice.
 * The chores themselves ride along in `pg_dash`, so any administrator's PG Dash can read them back.
 */
export function choresAutomation(chores, {list, people = [], timed = false}) {
  const name = id => people.find(x => x.id === id)?.short || null;
  const byday = Object.fromEntries(FAM_WD.map((_, d) => [String(d), chores.filter(c => c.days.includes(d)).map(c => ({name: c.name, note: c.who && name(c.who) ? `For ${name(c.who)}` : '', at: timed && c.time ? `${c.time}:00` : ''}))]));
  const add = due => ({action: 'todo.add_item', target: {entity_id: '{{ pg_list }}'}, data: {item: '{{ repeat.item.name }}', description: '{{ repeat.item.note }}', ...due}});
  return {
    alias: 'PG Dash chores',
    description: 'Made by PG Dash. Adds each day’s chores to the to-do list. Change the chores in PG Dash (Family page, or Settings → Family), so every display keeps the same list.',
    mode: 'queued',
    triggers: [{trigger: 'time', at: '00:01:00', id: 'day'}, {trigger: 'homeassistant', event: 'start', id: 'start'}],
    conditions: [],
    variables: {pg_dash: {v: 1, list, chores}, pg_list: list, pg_days: byday},
    actions: [
      {if: [{condition: 'trigger', id: 'day'}], then: [{action: 'todo.remove_completed_items', target: {entity_id: '{{ pg_list }}'}, continue_on_error: true}]},
      {action: 'todo.get_items', target: {entity_id: '{{ pg_list }}'}, data: {status: ['needs_action', 'completed']}, response_variable: 'have'},
      {variables: {today: "{{ now().strftime('%Y-%m-%d') }}"}},
      {repeat: {for_each: '{{ pg_days[(now().isoweekday() % 7) | string] }}', sequence: [{if: [{condition: 'template',
        value_template: "{{ have[pg_list]['items'] | selectattr('summary', 'eq', repeat.item.name) | selectattr('due', 'defined') | map(attribute='due') | select('match', today) | list | count == 0 }}"}],
      then: [{if: [{condition: 'template', value_template: '{{ repeat.item.at != "" }}'}], then: [add({due_datetime: "{{ today ~ ' ' ~ repeat.item.at }}"})], else: [add({due_date: '{{ today }}'})]}]}]}},
    ],
  };
}
/** The chores an automation PG Dash wrote holds. */
export const choresFrom = config => cleanChores(config?.variables?.pg_dash?.chores);

/** A date as Home Assistant's to-do lists write it: YYYY-MM-DD in local time. */
export const famDay = d => `${zYear(d)}-${String(zMonth(d) + 1).padStart(2, '0')}-${String(zDay(d)).padStart(2, '0')}`;

/**
 * Today's chores from the list, by person: what's due today, anything left from an earlier day (open, or finished since midnight), and items with no date.
 * Items for later days are left out. Each group is {person (or null for anyone), rows}.
 */
export function choreBoard(items, now, people) {
  const today = famDay(now), groups = new Map();
  for (const i of items || []) {
    const due = typeof i.due === 'string' ? i.due : '', day = due.slice(0, 10), done = i.status === 'completed', note = readNote(i.description, people);
    if (day && day > today) continue;
    // Finished chores stay until the automation clears them a minute after midnight, so one still here was finished today, whatever its day.
    const who = personNamed(note.for, people), key = who?.id || '';
    const at = due.length > 10 ? new Date(due) : null;
    const row = {uid: i.uid, summary: i.summary, done, day, at: at && !Number.isNaN(+at) ? at : null, late: !done && !!day && day < today, by: personNamed(note.done, people), byName: note.done, note};
    if (!groups.has(key)) groups.set(key, {person: who, rows: []});
    groups.get(key).rows.push(row);
  }
  const order = g => (g.person ? people.indexOf(g.person) : people.length);
  const sortRows = rows => rows.sort((a, b) => a.done - b.done || b.late - a.late || (a.at || 0) - (b.at || 0) || a.summary.localeCompare(b.summary));
  return [...groups.values()].sort((a, b) => order(a) - order(b)).map(g => ({...g, rows: sortRows(g.rows)}));
}

// ── calls ──

const famCall = (domain, service, data) => ({domain, service, data});
/** Adding to a list, with who added it where the list keeps a description. */
export function familyAddCalls(list, text, {who = null, note = false} = {}) {
  const t = famClip(text, 200);
  return t ? [famCall('todo', 'add_item', {entity_id: list, item: t, ...(note && who ? {description: `Added by ${who.short}`} : {})})] : [];
}
/** Ticking an item off (or back on), with who did it. Taking the tick off takes their name off too. */
export function familyTickCalls(list, item, {who = null, note = false} = {}) {
  const done = item.status !== 'completed';
  return [famCall('todo', 'update_item', {entity_id: list, item: item.uid, status: done ? 'completed' : 'needs_action',
    ...(note && (who || readNote(item.description).done) ? {description: withMeta(item.description, {done: done && who ? who.short : null})} : {})})];
}
export function familyCommentCalls(list, item, text, who = null) {
  const d = withComment(item.description, who?.short || null, text);
  return d === String(item.description || '') ? [] : [famCall('todo', 'update_item', {entity_id: list, item: item.uid, description: d})];
}
export const familyRemoveCalls = (list, item) => [famCall('todo', 'remove_item', {entity_id: list, item: item.uid})];

/** Heads or tails, from the browser's random numbers where it has them. */
export function coinSide(rand = null) {
  if (rand) return rand() < 0.5 ? 'heads' : 'tails';
  const c = globalThis.crypto;
  if (c?.getRandomValues) { const a = new Uint8Array(1); c.getRandomValues(a); return a[0] & 1 ? 'tails' : 'heads'; }
  return Math.random() < 0.5 ? 'heads' : 'tails';
}
