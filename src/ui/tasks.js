// Tasks: Home Assistant to-do lists (Local To-do, Shopping list, Todoist, Google Tasks…). Tick, add and clear items.
import {icon} from './icons.js';
import {settingsLink} from './arrange.js';
import {esc} from './html.js';
import {TODO} from '../core/actions.js';
import {arranged} from '../core/arrange.js';
import {dealBlocks, padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';

function dueText(due, now) {
  if (!due) return '';
  const d = new Date(due.length <= 10 ? `${due}T00:00:00` : due);
  if (Number.isNaN(+d)) return '';
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}`;
}

function listCard(e, items, now) {
  const open = (items || []).filter(i => i.status !== 'completed'), done = (items || []).filter(i => i.status === 'completed');
  const canAdd = e.features & TODO.create, canEdit = e.features & TODO.update, canClear = e.features & TODO.remove;
  const row = i => `<button class="task ${i.status === 'completed' ? 'done' : ''}" ${canEdit ? `data-act="todo-tick" data-id="${esc(e.id)}" data-uid="${esc(i.uid)}"` : 'disabled'} data-key="t-${esc(i.uid)}">
    <span class="box">${icon('check')}</span><span><span class="t">${esc(i.summary)}</span>${i.due && i.status !== 'completed' ? `<small>${esc(dueText(i.due, now))}</small>` : ''}</span></button>`;
  return `<section class="card scroll tlist" data-key="tl-${esc(e.id)}"><div class="card-h"><h3>${esc(e.fullName)}</h3><span class="sub">${items ? `${open.length} left` : ''}</span>
      ${canClear && done.length ? `<span class="end"><button class="chip ghost" data-act="todo-clear" data-id="${esc(e.id)}" style="height:30px;padding:0 12px">Clear done</button></span>` : ''}</div>
    ${canAdd ? `<form class="tadd" data-todo-add="${esc(e.id)}"><input class="field" name="item" placeholder="Add an item" aria-label="${esc(`Add an item to ${e.fullName}`)}" autocomplete="off" maxlength="200"><button class="iconbtn sm" aria-label="Add">${icon('plus')}</button></form>` : ''}
    ${!items ? '<div class="empty">Loading…</div>' : !items.length ? '<div class="empty">Nothing on this list.</div>' : open.map(row).join('') + done.map(row).join('')}
  </section>`;
}

const shownLists = (m, p) => arranged(p || {}, 'todos', m.todos).map(id => m.entities[id]).filter(Boolean);

/** Tasks' blocks: each to-do list. */
export function tasksBlocks({m, p, layout}) {
  const lists = shownLists(m, p), ids = lists.map(e => e.id);
  return {items: Object.fromEntries(lists.map(e => [e.id, {name: e.fullName, icon: 'tasks', sec: 'todos'}])), std: isStacked(layout?.name) ? [ids] : padColumns(dealBlocks(ids, 3), 3)};
}

export function renderTasks(ctx) {
  const {m, p, now, todo} = ctx, lists = shownLists(m, p), list = e => listCard(e, todo[e.id], now);
  if (!lists.length && m.todos.length) return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1></div><div class="empty">No to-do lists are on for this display. ${settingsLink('tasks', 'Choose lists')}</div></div>`;
  if (!lists.length) return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1><span class="sub">No to-do lists yet</span></div>
    <section class="card tasks-empty"><span class="shield ok">${icon('tasks')}</span><div><h2>Add a to-do list in Home Assistant</h2>
      <p>PG Dash (Next) shows every Home Assistant to-do list here: chores, groceries, anything. To make one, open Home Assistant → Settings → Devices &amp; services → Add integration, and choose <b>Local To-do</b> (or Shopping List, Todoist, Google Tasks…). It appears here on every display.</p></div></section></div>`;
  const left = lists.reduce((n, e) => n + (e.left || 0), 0);
  return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1><span class="sub">${left} to do across ${lists.length} list${lists.length > 1 ? 's' : ''}</span></div>
    ${pageGrid(ctx, 'tasks', tasksBlocks(ctx), 'tasks', ids => ids.map(id => list(m.entities[id])).join('')) || `<div class="tasks" style="--n:${Math.min(lists.length, 3)}">${lists.map(list).join('')}</div>`}</div>`;
}
