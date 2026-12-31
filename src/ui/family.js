// The Family page (3.1.0, punch list 78; it was Tasks, and keeps its page id `tasks`, place, order and arrangement): who's home,
// today's chores by person, the household's to-do lists with who did what, and a coin to flip. Its popups: an item's details and comments, Who's this? on a shared display, and the chores editor.
// Logic in src/core/family.js.
import {icon} from './icons.js';
import {esc} from './html.js';
import {closeX} from './sheets.js';
import {avatar, colorFor} from './home.js';
import {settingsLink} from './arrange.js';
import {TODO} from '../core/actions.js';
import {dealBlocks, padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';
import {TODO_NOTE, readNote, choreBoard, choreDays, choresListId, familyListIds, familyPeople, loginPerson, displayPerson, homeChoresPerson, mineBoard} from '../core/family.js';
import {dayOf, usDate} from '../core/time.js';
import {cardHold} from './cards.js';
import {ringBlock} from './person.js';
import {zDate, zDay, zMonth, zWeekday, zYear} from '../core/zone.js';

const FAM_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** A small round photo (or initial) for a person in a list; null shows nothing. */
export function face(x, hassUrl, cls = '') {
  if (!x) return '';
  const pic = x.picture ? ` style="--c:${colorFor(x.id)};background-image:url('${esc(hassUrl(x.picture))}')"` : ` style="--c:${colorFor(x.id)}"`;
  return `<span class="fam-face${cls ? ` ${cls}` : ''}"${pic} title="${esc(x.name)}" aria-hidden="true">${x.picture ? '' : esc(x.name[0] || '?')}</span>`;
}

/** When a list item is due, as Tasks said it: Overdue, Due today, Due tomorrow, Due Mon, Dec 28. */
function famDue(due, now) {
  if (!due) return '';
  const d = (due.length <= 10 ? dayOf(due) : new Date(due));
  if (Number.isNaN(+d)) return '';
  const days = Math.round((zDate(zYear(d), zMonth(d), zDay(d)) - zDate(zYear(now), zMonth(now), zDay(now))) / 864e5);
  return days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${usDate(d, {weekday: 'short', month: 'short', day: 'numeric'})}`;
}
const famTime = (d, use24) => usDate(d, {hour: 'numeric', minute: '2-digit', hourCycle: use24 ? 'h23' : 'h12'}).replace(':00 ', ' ');

/** What the Family page draws: ctx.fam is built in src/index.js (people, the chores list, the lists, who's acting). */
export function famInfo(ctx) {
  const {m, p, states, user} = ctx, people = familyPeople(states);
  return {people, chores: choresListId(m, p), lists: familyListIds(m, p), login: loginPerson(people, user?.id)};
}

function row(ctx, list, item, {who = null, sub = '', done = item.status === 'completed', late = false}) {
  const e = ctx.m.entities[list], can = e && (e.features & TODO.update);
  return `<div class="fam-row${done ? ' done' : ''}${late ? ' late' : ''}" data-key="fr-${esc(item.uid)}">
    <button class="fam-tick" ${can ? `data-act="fam-tick" data-id="${esc(list)}" data-uid="${esc(item.uid)}"` : 'disabled'} role="checkbox" aria-checked="${done}" aria-label="${esc(item.summary)}"><span class="box">${icon('check')}</span></button>
    <button class="fam-body" data-act="fam-item" data-id="${esc(list)}" data-uid="${esc(item.uid)}"><span class="t">${esc(item.summary)}</span>${sub ? `<small>${sub}</small>` : ''}</button>
    ${face(who, ctx.hassUrl)}</div>`;
}

/** `home`: on Home, a display set to a person shows their chores and Anyone's (item 146); the Family page shows everyone's. */
function choresCard(ctx, fam, home = false) {
  const who = home ? homeChoresPerson(ctx) : null, admin = !!ctx.user?.is_admin, list = fam.chores, items = list ? ctx.todo[list] : null;
  const edit = admin ? `<span class="end"><button class="chip ghost" data-act="chores-open" style="height:30px;padding:0 12px">${icon('pencil')}Chores</button></span>` : '';
  if (!list) {
    return `<section class="card fam-chores" data-key="fam-chores"><div class="card-h"><h3>Chores</h3></div>
      <div class="empty">${admin ? `Chores on chosen days, for each person, ticked off by whoever does them.<br><button class="btn primary" data-act="chores-open" style="margin-top:10px">${icon('plus')}Set up chores</button>` : 'No chores yet. An administrator can set them up on this page or in Settings → Family.'}</div></section>`;
  }
  const board = mineBoard(choreBoard(items || [], ctx.now, fam.people), who), all = board.flatMap(g => g.rows), done = all.filter(r => r.done).length;
  const group = g => `<div class="fam-group"><div class="fam-who">${g.person ? face(g.person, ctx.hassUrl, 'lg') : `<span class="fam-face lg any">${icon('people')}</span>`}<b>${esc(g.person?.short || 'Anyone')}</b><small>${g.rows.filter(r => r.done).length} of ${g.rows.length}</small></div>
    ${g.rows.map(r => row(ctx, list, (items || []).find(i => i.uid === r.uid), {who: r.done ? r.by : null, done: r.done, late: r.late,
      sub: esc(r.done ? (r.byName ? `Done by ${r.byName}` : 'Done') : r.late ? `Overdue · ${FAM_DAYS[zWeekday(dayOf(r.day))]}` : r.at ? `By ${famTime(r.at, ctx.use24)}` : '')})).join('')}</div>`;
  return `<section class="card fam-chores scroll" data-key="fam-chores"><div class="card-h"><h3>${who ? esc(`${who.short}’s chores`) : 'Today’s chores'}</h3><span class="sub">${items ? (all.length ? `${done} of ${all.length} done` : 'None today') : ''}</span>${edit}</div>
    ${!items ? '<div class="empty">Loading…</div>' : board.length ? board.map(group).join('') : `<div class="empty">${who ? esc(`Nothing for ${who.short} today.`) : 'Nothing to do today.'}</div>`}</section>`;
}

function famListCard(ctx, fam, id) {
  const e = ctx.m.entities[id], items = ctx.todo[id];
  if (!e) return '';
  const open = (items || []).filter(i => i.status !== 'completed'), done = (items || []).filter(i => i.status === 'completed');
  const sub = i => {
    const n = readNote(i.description, fam.people), who = n.done && i.status === 'completed' ? n.done : n.added;
    return [i.due && i.status !== 'completed' ? esc(famDue(String(i.due), ctx.now)) : '', who ? esc(i.status === 'completed' && n.done ? `Done by ${n.done}` : who) : '', n.notes[0] ? esc(n.notes[0]) : '', n.comments.length ? `${icon('talk')}${n.comments.length}` : ''].filter(Boolean).join(' · ');
  };
  const whoOf = i => { const n = readNote(i.description, fam.people); return fam.people.find(x => x.short === (i.status === 'completed' && n.done ? n.done : n.added)) || null; };
  const canAdd = e.features & TODO.create, canClear = e.features & TODO.remove;
  return `<section class="card fam-list scroll" data-key="fam-l-${esc(id)}"><div class="card-h"><h3>${esc(e.fullName)}</h3><span class="sub">${items ? `${open.length} left` : ''}</span>
      ${canClear && done.length ? `<span class="end"><button class="chip ghost" data-act="todo-clear" data-id="${esc(id)}" style="height:30px;padding:0 12px">Clear done</button></span>` : ''}</div>
    ${canAdd ? `<form class="tadd" data-fam-add="${esc(id)}"><input class="field" name="item" placeholder="Add to ${esc(e.fullName)}" aria-label="${esc(`Add to ${e.fullName}`)}" autocomplete="off" maxlength="200"><button class="iconbtn sm" aria-label="Add">${icon('plus')}</button></form>` : ''}
    ${!items ? '<div class="empty">Loading…</div>' : !items.length ? '<div class="empty">Nothing on this list.</div>' : [...open, ...done].map(i => row(ctx, id, i, {who: whoOf(i), sub: sub(i)})).join('')}
  </section>`;
}

/** The coin: it spins and lands (transform only), or fades to its side with motion off. `ctx.coin` is {side, n}. */
/**
 * Classic Home's Today's chores and To-do list cards (3.2.0): the Family page's own cards, held like any Home card. The to-do card is
 * the first list on this display's Family page.
 */
export function homeFamCard(ctx, id) {
  const fam = ctx.fam || famInfo(ctx), html = id === 'chores' ? choresCard(ctx, fam, true) : fam.lists[0] ? famListCard(ctx, fam, fam.lists[0]) : '';
  return html.replace(/^<section class="card ([^"]*)" data-key="([^"]*)"/, (_, cls, key) => `<section class="card ${cls} h-fam" data-key="home-${key}"${cardHold(ctx, id)}`);
}

/** Find a phone (3.2.0), from Classic's Family card: each person this login may ring, with their Ring button. */
export function findSheet(ctx) {
  const rows = ctx.m.people.map(x => [x, ctx.ringFor(x.id)]).filter(([, r]) => r?.can && r.ready && r.list.length);
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('phone')}</span><div><h2>Find a phone</h2><span>Rings until it’s found, Stop, or 10 minutes</span></div><span class="end">${closeX}</span></div>
    <div class="find-list">${rows.map(([x, r]) => `<div class="find-who">${face(x, ctx.hassUrl, 'lg')}<b>${esc(x.name)}</b></div>${ringBlock(x, r)}`).join('') || '<div class="empty">Nobody here has a phone to ring.</div>'}</div>`;
}

export function coinCard(ctx) {
  const c = ctx.coin || {side: 'heads', n: 0}, go = c.n > 0;
  return `<section class="card fam-coin" data-key="fam-coin"><div class="card-h"><h3>Coin flip</h3></div>
    <button class="coin-stage" data-act="coin-flip" aria-label="Flip a coin">
      <span class="coin ${c.side}${go ? ' go' : ''}" data-key="coin-${c.n}"><i class="cf h">${icon('home')}<b>Heads</b></i><i class="cf t">${icon('sparkle')}<b>Tails</b></i></span>
    </button>
    <p class="coin-res${go ? ' go' : ''}" data-key="coin-r-${c.n}" aria-live="polite">${go ? (c.side === 'heads' ? 'Heads!' : 'Tails!') : 'Tap the coin to flip it'}</p></section>`;
}

function homeCard(ctx) {
  const {m} = ctx;
  return m.people.length ? `<section class="card fam-home" data-key="fam-home"><div class="card-h"><h3>Who’s home</h3><span class="sub">${m.people.filter(x => x.home).length} of ${m.people.length} home</span></div>
    <div class="people" style="--n:${m.people.length}">${m.people.map(x => avatar(x, ctx.hassUrl, 'person')).join('')}</div></section>` : '';
}

/** The page's blocks, for its arrangement (hold the page to move them): who's home, chores, each list (hidden from section todos), the coin. */
export function tasksBlocks(ctx) {
  const fam = ctx.fam || famInfo(ctx), ids = ['fam-home', 'fam-chores', ...fam.lists, 'fam-coin'];
  const items = {'fam-home': {name: 'Who’s home', icon: 'people', empty: !ctx.m.people.length}, 'fam-chores': {name: 'Chores', icon: 'tasks'}, 'fam-coin': {name: 'Coin flip', icon: 'sparkle', half: true},
    ...Object.fromEntries(fam.lists.map(id => [id, {name: ctx.m.entities[id].fullName, icon: 'tasks', sec: 'todos'}]))};
  return {items, std: isStacked(ctx.layout?.name) ? [ids] : padColumns(dealBlocks(ids, 3), 3)};
}

export function renderTasks(ctx) {
  const fam = ctx.fam || famInfo(ctx), c = {...ctx, fam};
  const actor = ctx.famActor ? fam.people.find(x => x.id === ctx.famActor) : null;
  const end = actor ? `<span class="end"><button class="chip" data-act="fam-who-forget" aria-label="${esc(`Acting as ${actor.name}: tap to forget`)}">${face(actor, ctx.hassUrl)}${esc(actor.short)}${icon('x')}</button></span>` : '';
  const block = id => (id === 'fam-home' ? homeCard(c) : id === 'fam-chores' ? choresCard(c, fam) : id === 'fam-coin' ? coinCard(c) : famListCard(c, fam, id));
  const none = !ctx.m.todos.length ? `<section class="card"><div class="card-h"><h3>Lists</h3></div><div class="empty">Add a to-do list in Home Assistant (Settings → Devices &amp; services → Add integration → <b>Local To-do</b>, or Shopping List, Todoist, Google Tasks…) and it shows here on every display.</div></section>`
    : !fam.lists.length && ctx.m.todos.some(id => id !== fam.chores) ? `<section class="card"><div class="card-h"><h3>Lists</h3></div><div class="empty">No to-do lists are on for this display. ${settingsLink('tasks', 'Choose lists')}</div></section>` : '';
  const left = fam.lists.reduce((n, id) => n + (ctx.m.entities[id]?.left || 0), 0);
  const sub = fam.lists.length ? `${left} to do across ${fam.lists.length} list${fam.lists.length === 1 ? '' : 's'}` : 'Lists, chores and a coin';
  const grid = pageGrid(c, 'tasks', tasksBlocks(c), 'fam', ids => ids.map(block).join(''));
  return `<div class="view" data-key="tasks"><div class="page-h"><h1>Family</h1><span class="sub">${esc(sub)}</span>${end}</div>
    ${grid || `<div class="fam">${homeCard(c)}${choresCard(c, fam)}${fam.lists.map(id => famListCard(c, fam, id)).join('')}${none}${coinCard(c)}</div>`}</div>`;
}

// ── popups ──

/** An item's details: who added it and who finished it, its notes, comments, and adding one. */
export function famItemSheet(ctx, s) {
  const fam = ctx.fam || famInfo(ctx), e = ctx.m.entities[s.id], item = (ctx.todo[s.id] || []).find(i => i.uid === s.uid);
  if (!e || !item) return `<div class="sheet-h"><div><h2>Gone</h2><span>Someone took it off the list</span></div><span class="end">${closeX}</span></div>`;
  const n = readNote(item.description, fam.people), by = name => fam.people.find(x => x.short === name) || null, note = e.features & TODO_NOTE;
  const who = [['Added by', n.added], ['For', n.for], ['Changed by', n.changed], ['Done by', item.status === 'completed' ? n.done : null]].filter(([, v]) => v)
    .map(([k, v]) => `<div class="fam-meta">${face(by(v), ctx.hassUrl)}<span>${k} <b>${esc(v)}</b></span></div>`).join('');
  const comments = n.comments.map(c => `<div class="fam-cm">${face(by(c.who), ctx.hassUrl)}<span><b>${esc(c.who)}</b> ${esc(c.text)}</span></div>`).join('');
  const done = item.status === 'completed';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('tasks')}</span><div><h2>${esc(item.summary)}</h2><span>${esc(e.fullName)}${item.due ? ` · due ${esc(String(item.due).slice(0, 10))}` : ''}</span></div><span class="end">${closeX}</span></div>
    ${who ? `<div class="fam-metas">${who}</div>` : ''}
    ${n.notes.length ? `<p class="fam-notes">${n.notes.map(esc).join('<br>')}</p>` : ''}
    ${comments ? `<div class="fam-cms">${comments}</div>` : ''}
    ${note && (e.features & TODO.update) ? `<form class="tadd" data-fam-comment="${esc(s.id)}" data-uid="${esc(item.uid)}"><input class="field" name="c" placeholder="Add a comment" aria-label="Add a comment" autocomplete="off" maxlength="200"><button class="iconbtn sm" aria-label="Add the comment">${icon('talk')}</button></form>`
      : '<p class="hint">This list can’t keep notes, so names and comments can’t be added to it. Home Assistant’s Local To-do lists can.</p>'}
    <div class="sheet-actions">${e.features & TODO.remove ? `<button class="btn" data-act="fam-del" data-id="${esc(s.id)}" data-uid="${esc(item.uid)}">${icon('trash')}${s.sure ? 'Tap again to delete' : 'Delete'}</button>` : ''}
      ${e.features & TODO.update ? `<button class="btn primary" data-act="fam-tick" data-id="${esc(s.id)}" data-uid="${esc(item.uid)}">${icon('check')}${done ? 'Not done' : 'Done'}</button>` : ''}</div>`;
}

/** Who's this? on a shared display: everyone's photo. The pick is remembered for a minute after each action. */
export function famWhoSheet(ctx) {
  const fam = ctx.fam || famInfo(ctx);
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('people')}</span><div><h2>Who’s this?</h2><span>So everyone sees who did it</span></div><span class="end">${closeX}</span></div>
    <div class="fam-pick">${fam.people.map(x => `<button class="fam-pick-p" data-act="fam-who-pick" data-id="${esc(x.id)}">${face(x, ctx.hassUrl, 'xl')}<b>${esc(x.short)}</b></button>`).join('')}</div>
    <div class="sheet-actions"><button class="btn" data-act="fam-who-pick" data-id="">Skip: no name</button></div>`;
}

/** The chores editor (administrators): the list, and a form for one. `s` is {chores, loading, error, draft, edit, busy}. */
export function choresSheet(ctx, s) {
  const fam = ctx.fam || famInfo(ctx), admin = !!ctx.user?.is_admin;
  if (!admin) return `<div class="sheet-h"><div><h2>Chores</h2></div><span class="end">${closeX}</span></div><p class="hint">${icon('info')} Only an administrator can set up chores: PG Dash writes them as a Home Assistant automation.</p>`;
  if (s.draft) return choreForm(ctx, s, fam);
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('tasks')}</span><div><h2>Chores</h2><span>${s.loading ? 'Loading…' : `${(s.chores || []).length} chore${(s.chores || []).length === 1 ? '' : 's'} · every display`}</span></div><span class="end">${closeX}</span></div>`;
  if (!fam.chores) {
    return `${head}<p class="hint">Chores go on a Home Assistant to-do list called <b>Chores</b>, so every phone and display sees them. There isn’t one yet.</p>
      ${s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : ''}
      <div class="sheet-actions"><button class="btn primary" data-act="fam-make-list" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Making it…' : `${icon('plus')}Make the Chores list`}</button></div>
      <p class="hint">Or choose another list in Settings → Family.</p>`;
  }
  const names = Object.fromEntries(fam.people.map(x => [x.id, x.short]));
  const rows = (s.chores || []).map(c => `<div class="al-row"><button class="al-main" data-act="chore-edit" data-id="${esc(c.id)}">${face(fam.people.find(x => x.id === c.who), ctx.hassUrl, 'lg') || `<span class="fam-face lg any">${icon('people')}</span>`}
    <span><b>${esc(c.name)}</b><small>${esc([c.who ? names[c.who] || 'Someone' : 'Anyone', choreDays(c.days), c.time ? `by ${famTime(zDate(2000, 0, 1, ...c.time.split(':').map(Number)), ctx.use24)}` : ''].filter(Boolean).join(' · '))}</small></span></button></div>`).join('');
  return `${head}${s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : ''}
    <div class="al-list">${s.loading ? '' : rows || '<div class="empty">No chores yet.</div>'}</div>
    <div class="sheet-actions"><button class="btn primary" data-act="chore-new" ${s.loading ? 'disabled' : ''}>${icon('plus')}New chore</button></div>
    <p class="hint">Each day’s chores are added to ${esc(ctx.m.entities[fam.chores]?.fullName || 'the list')} a minute after midnight, by a Home Assistant automation, whether or not a display is on. Finished ones are cleared the next night.</p>`;
}

function choreForm(ctx, s, fam) {
  const d = s.draft, ok = !!String(d.name || '').trim() && d.days.length;
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((n, i) => `<button class="al-day ${d.days.includes(i) ? 'on' : ''}" data-act="chore-day" data-v="${i}" aria-pressed="${d.days.includes(i)}" aria-label="${FAM_DAYS[i]}">${n}</button>`).join('');
  return `<div class="sheet-h"><button class="iconbtn" data-act="chores-open" aria-label="Back">${icon('back')}</button><div><h2>${s.edit ? 'Change chore' : 'New chore'}</h2><span>Every display</span></div><span class="end">${closeX}</span></div>
    <div class="al-form">
      <input class="field" data-chore-name maxlength="60" placeholder="Chore: Feed the cat" value="${esc(d.name)}" aria-label="Chore">
      <div class="set-row"><div><b>For</b><span>Who it’s for, or anyone</span></div><select class="field" data-chore-who aria-label="For"><option value="">Anyone</option>${fam.people.map(x => `<option value="${esc(x.id)}" ${d.who === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      <div class="al-sect"><small>Days${d.days.length ? ` · ${esc(choreDays(d.days))}` : ''}</small><div class="al-days">${days}</div></div>
      <div class="set-row"><div><b>Done by</b><span>Optional: a time it’s due on those days</span></div><input class="field num" type="time" data-chore-time value="${esc(d.time || '')}" aria-label="Due by"></div>
      ${s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : ''}
      <div class="sheet-actions">${s.edit ? `<button class="btn" data-act="chore-del" data-id="${esc(s.edit)}">${icon('trash')}${s.sure ? 'Tap again to delete' : 'Delete'}</button>` : ''}<button class="btn primary" data-act="chore-save" ${ok && !s.busy ? '' : 'disabled'}>${s.busy ? 'Saving…' : 'Save'}</button></div>
      ${ok ? '' : '<p class="hint">Give it a name and at least one day.</p>'}
    </div>`;
}

/**
 * Settings → Family (was Tasks): the page, which lists (Tasks' switches, section todos), the chores list and chores, who's acting, sounds.
 * `listRows` draws the list switches with Settings' own rows.
 */
export function familySettings(ctx, {setCard, pageCard, listRows, subRow}) {
  const {m, p} = ctx, fam = famInfo(ctx), admin = !!ctx.user?.is_admin;
  const choice = `<select class="field" data-set="choresList" aria-label="Chores list"><option value="" ${!p.choresList ? 'selected' : ''}>Automatic: the list called Chores</option>${m.todos.map(id => `<option value="${esc(id)}" ${p.choresList === id ? 'selected' : ''}>${esc(m.entities[id].fullName)}</option>`).join('')}<option value="off" ${p.choresList === 'off' ? 'selected' : ''}>None on this display</option></select>`;
  const seg = (k, cur, choices) => `<div class="seg">${choices.map(([v, n]) => `<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;
  const rows = listRows(m.todos.filter(id => id !== fam.chores));
  // 197: four cards in reading order: the page; lists and chores together; this display (names, sounds); Ring device.
  const sub = t => `<div class="fam-sub">${t}</div>`;
  const lists = rows.html ? `<div class="page-list cols">${rows.html}</div><p class="set-note">On every display · the chores list is under Chores</p>` : '<div class="empty">No to-do lists in Home Assistant yet. Add one with the Local To-do integration.</div>';
  // 4.1.0 (the approved redesign): the page here; the lists, chores, people and sounds on pages of their own.
  const chores = `<div class="set-row"><div><b>Chores list</b><span>${fam.chores ? esc(m.entities[fam.chores]?.fullName || fam.chores) : 'None yet'}</span></div>${choice}</div>
        <div class="set-row inline"><div><b>Who does what</b><span>${admin ? 'On which days · every display' : 'Only an administrator can change them'}</span></div>${admin ? `<button class="chip" data-act="chores-open">${icon('pencil')}Change</button>` : ''}</div>${choresMineRow(ctx)}`;
  const who = `<div class="set-row"><div><b>Who’s using it</b><span>${p.familyWho === 'login' ? 'Always this login' : p.familyWho === 'ask' ? 'Asks each time' : 'Phones use their login, others ask'}${fam.login ? esc(` · this login is ${fam.login.name}`) : ' · this login isn’t a person, so it asks'}</span></div>${seg('familyWho', p.familyWho, [['auto', 'Automatic'], ['login', 'This login'], ['ask', 'Always ask']])}</div>`;
  const sounds = `<div class="set-row inline"><div><b>Coin flip sounds</b><span>The flip and the landing</span></div><button class="set-switch" data-act="set" data-k="sounds" data-v="${!p.sounds}" role="switch" aria-checked="${p.sounds}" aria-label="Coin flip sounds"><span class="switch ${p.sounds ? 'on' : ''}"><i></i></span></button></div>`;
  if (!subRow) return pageCard(ctx, 'tasks') + setCard('Lists & chores', `${sub(`To-do lists${rows.sub ? ` · ${rows.sub}` : ''}`)}${lists}${sub('Chores')}${chores}`, {key: 'fam-lists'}) + setCard('On this display', who + sounds, {key: 'fam-who'}) + ringCard(ctx, setCard);
  if (ctx.sub === 'lists') return setCard('Lists', lists, {key: 'fam-lists'});
  if (ctx.sub === 'chores') return setCard('Chores', chores, {key: 'fam-chores'});
  if (ctx.sub === 'people') return setCard('On this display', who, {key: 'fam-who'}) + ringCard(ctx, setCard);
  if (ctx.sub === 'activity') return setCard('Activity', sounds, {key: 'fam-sounds'});
  const nLists = m.todos.filter(id => id !== fam.chores).length;
  return pageCard(ctx, 'tasks')
    + setCard('Lists & chores', `${subRow('lists', 'To-do lists', rows.sub.replace(' on this display', '') || (nLists ? `${nLists}` : 'None'))}
        ${subRow('chores', 'Chores', fam.chores ? m.entities[fam.chores]?.name || 'Chores' : 'None')}`, {key: 'fam-root-lists'})
    + setCard('Family & activity', `${subRow('people', 'People', m.people.length ? `${m.people.length} ${m.people.length === 1 ? 'person' : 'people'}` : 'None')}
        ${subRow('activity', 'Activity & sounds', p.sounds ? 'Sounds on' : 'Sounds off')}`, {key: 'fam-root-people'});
}

/** Settings → Family → Chores (item 146): on a display set to a person, whether Home shows everyone's chores. */
function choresMineRow(ctx) {
  const who = displayPerson(ctx), all = ctx.p.choresMine === false;
  return who ? `<div class="set-row inline"><div><b>Everyone’s chores on Home</b><span>${all ? 'Every person’s' : esc(`Off · only ${who.short}’s and Anyone’s`)}</span></div><button class="set-switch" data-act="set" data-k="choresMine" data-v="${all}" role="switch" aria-checked="${all}" aria-label="Everyone’s chores on Home"><span class="switch ${all ? 'on' : ''}"><i></i></span></button></div>` : '';
}
// Ring device (3.1.0): set up once, who sees it on this display, and this login's phone for each person with several.
function ringCard(ctx, setCard) {
  if (!ctx.ringFor || !ctx.m.people.length) return '';
  const {p} = ctx, admin = !!ctx.user?.is_admin, info = ctx.m.people.map(x => [x, ctx.ringFor(x.id)]), any = info[0][1];
  const setup = any.ready ? '<div class="set-row inline"><div><b>Ready</b><span>Tap a person’s photo on Home, then Ring. It rings every 30 seconds until Found it on the phone, Stop here, or 10 minutes.</span></div></div>'
    : `<div class="set-row inline"><div><b>Not set up yet</b><span>${admin ? 'Adds the PG Dash: Ring device script, once for all displays' : 'An administrator sets it up once'}</span></div>${admin ? `<button class="chip" data-act="ring-setup">${icon('plus')}Set up</button>` : ''}</div>`;
  const anyone = admin ? `<div class="set-row inline"><div><b>Anyone can ring from this display</b><span>${p.ringAnyone ? 'Ring device on everyone’s photo, whoever is signed in' : 'Off: admins, or a person on their own photo'} · for shared logins</span></div><button class="set-switch" data-act="ring-anyone" role="switch" aria-checked="${p.ringAnyone}" aria-label="Anyone can ring from this display"><span class="switch ${p.ringAnyone ? 'on' : ''}"><i></i></span></button></div>` : '';
  const many = info.filter(([, r]) => r.can && r.list.length > 1);
  const picks = (many.length ? '<div class="fam-sub">Which phone rings · this login</div>' : '') + many.map(([x, r]) => `<div class="set-row"><div><b>${esc(x.name)}</b><span>${r.list.length} phones</span></div><div class="seg">${r.list.map(d => `<button data-act="ring-pick" data-id="${esc(x.id)}" data-v="${esc(d.service)}" aria-pressed="${r.pick?.service === d.service}">${esc(d.name)}</button>`).join('')}</div></div>`).join('');
  return setCard('Ring device', `${setup}${anyone}${picks}<p class="set-note">Rings phones with the Home Assistant app: at full volume on Android, and on iPhone where Critical Alerts are allowed. Not a phone that’s off.</p>`, {key: 'fam-ring'});
}

export const FAMILY_CSS = `
.fam-find{height:30px;padding:0 12px;margin-left:auto;margin-right:6px}.find-who{display:flex;align-items:center;gap:10px;margin:4px 0 8px}.find-who b{font-size:15px}.find-list .pring+.find-who,.find-list .pring-devs+.find-who{margin-top:14px}
.fam{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:var(--gap,16px);align-items:start}
.fam>*{min-width:0}
.fam-home,.fam-coin{grid-column:1/-1}
.fam-home .people{--max:60px}.pg:is([data-layout=mini],[data-layout=tiny]) .fam-home .people{--max:40px}
.pg[data-layout=wide] .fam-coin,.pg[data-layout=compact] .fam-coin{grid-column:auto}
.fam-group+.fam-group{margin-top:10px}
.fam-sub{font-size:12px;font-weight:650;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3);margin:14px 0 6px}.card>.fam-sub:first-of-type{margin-top:2px}
.fam-who{display:flex;align-items:center;gap:10px;margin:2px 0 4px}.fam-who b{font-size:15px}.fam-who small{color:var(--ink3);margin-left:auto}
.fam-row{display:flex;align-items:center;gap:4px;border-radius:14px;transition:opacity .3s}
.fam-row.done{opacity:.55}.fam-row.done .t{text-decoration:line-through}
.fam-row.late small{color:var(--warn,#e8a23a)}
.fam-tick{background:none;border:0;padding:10px 6px 10px 8px;cursor:pointer;color:inherit}.fam-tick[disabled]{cursor:default}
.fam-tick .box{width:24px;height:24px;border-radius:8px;border:2px solid var(--ink3);display:grid;place-items:center;transition:all .3s var(--spring)}
.fam-tick .box svg.i{width:15px;height:15px;stroke-width:3;opacity:0;transform:scale(.4);transition:all .3s var(--spring)}
.fam-row.done .box{background:var(--accent);border-color:var(--accent);color:#fff}.fam-row.done .box svg.i{opacity:1;transform:none}
.fam-body{flex:1;min-width:0;display:flex;flex-direction:column;background:none;border:0;color:inherit;text-align:left;padding:9px 4px;cursor:pointer;font:inherit;font-size:14.5px;font-weight:550}
.fam-body .t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fam-body small{color:var(--ink3);font-size:12.5px;font-weight:500;display:flex;align-items:center;gap:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fam-body small svg.i{width:13px;height:13px}
.fam-face{flex:none;width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;font-size:12px;font-weight:700;color:#fff;background:linear-gradient(140deg,var(--c),color-mix(in srgb,var(--c) 55%,#000)) center/cover no-repeat}
.fam-face[style*="background-image"]{background-size:cover;background-position:center}
.fam-face.lg{width:34px;height:34px;font-size:14px}.fam-face.xl{width:72px;height:72px;font-size:28px}
.fam-face.any{background:var(--track);color:var(--ink2)}.fam-face.any svg.i{width:18px;height:18px}
.al-main>.fam-face{display:inline-grid;flex-direction:initial}
.chip .fam-face{width:22px;height:22px;font-size:10px}
.fam-metas,.fam-cms{display:flex;flex-direction:column;gap:8px;margin:4px 0 12px}
.fam-meta,.fam-cm{display:flex;align-items:center;gap:10px;font-size:14px}.fam-cm{align-items:flex-start}.fam-cm span{padding-top:4px}
.fam-notes{margin:0 0 12px;color:var(--ink2);font-size:14px;line-height:1.5}
.fam-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:12px;margin:8px 0 4px}
.fam-pick-p{display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 6px;border-radius:18px;border:1px solid var(--stroke);background:var(--track);color:inherit;font:inherit;cursor:pointer}
.fam-coin{display:flex;flex-direction:column;align-items:center}
.coin-stage{background:none;border:0;padding:20px 0 6px;cursor:pointer;perspective:600px}
.coin{display:block;position:relative;width:120px;height:120px;transform-style:preserve-3d}
.coin.tails{transform:rotateY(180deg)}
.cf{position:absolute;inset:0;border-radius:50%;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-style:normal;color:#6a4a12;
  background:radial-gradient(circle at 34% 30%,#fff1c2,#e6b54a 58%,#b07d24);box-shadow:inset 0 0 0 5px rgba(120,80,20,.28),inset 0 0 0 9px rgba(255,240,200,.35)}
.cf svg.i{width:38px;height:38px;stroke-width:2.2}.cf b{font-size:12px;letter-spacing:.06em;text-transform:uppercase}
.cf.t{transform:rotateY(180deg)}
.coin.go.heads{animation:coin-h 1.1s cubic-bezier(.25,.75,.35,1) both}
.coin.go.tails{animation:coin-t 1.1s cubic-bezier(.25,.75,.35,1) both}
@keyframes coin-h{0%{transform:translateY(0) rotateY(0)}45%{transform:translateY(-56px) rotateY(1080deg)}100%{transform:translateY(0) rotateY(1800deg)}}
@keyframes coin-t{0%{transform:translateY(0) rotateY(0)}45%{transform:translateY(-56px) rotateY(1170deg)}100%{transform:translateY(0) rotateY(1980deg)}}
.coin-res{margin:4px 0 6px;font-size:18px;font-weight:700;min-height:1.4em}
.coin-res.go{animation:coin-in .25s 1.05s both}
@keyframes coin-in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
.pg:not([data-motion=on]) .coin.go{animation:coin-fade .3s both}
.pg:not([data-motion=on]) .coin-res.go{animation:coin-fade .2s .25s both}
@keyframes coin-fade{from{opacity:0}to{opacity:1}}
`;
