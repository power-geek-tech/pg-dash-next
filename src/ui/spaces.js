// The Custom Home room's popups (item 5): Add devices, with a search and kind filters, and naming the card.
import {icon} from './icons.js';
import {esc, entityIcon} from './html.js';
import {findDevices} from '../core/finder.js';
import {spaceChoices, SPACE_FILTERS} from '../core/spaces.js';

const spaceX = `<button class="iconbtn sm" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
export const SPACE_PLACEHOLDER = 'Garden, Doors or At a glance';

/** The list part of Add devices, redrawn on its own while typing. Find a Device's search finds the matches. */
export function spaceAddList(ctx, {q = '', kind = 'all'} = {}) {
  const items = new Set(ctx.p.spaces?.[0]?.items || []);
  const found = q.trim() && ctx.find ? findDevices(ctx.find, q, {limit: 200}) : null;
  const groups = spaceChoices(ctx.m, {q, kind, found});
  if (!groups.length) return `<div class="empty">${q.trim() ? `Nothing to add matches “${esc(q)}”.` : 'Nothing of this kind in Home Assistant.'}</div>`;
  const row = e => {
    const on = items.has(e.id);
    return `<button class="pick ${on ? 'sel' : ''}" data-act="space-toggle" data-id="${esc(e.id)}" data-key="sp-${esc(e.id)}" aria-pressed="${on}"><span class="ic">${e.kind === 'opening' ? icon(e.where === 'window' ? 'window' : 'door') : entityIcon(e)}</span><span class="t"><b>${esc(e.fullName || e.name)}</b><small>${esc(kindWord(e))}${e.available ? '' : ' · Offline'}</small></span><span class="st">${on ? icon('check') : icon('plus')}</span></button>`;
  };
  return groups.map(g => `<div class="sect-t">${esc(g.room)}</div>${g.items.map(row).join('')}`).join('');
}

const kindWord = e => (e.kind === 'cover' ? (e.access ? 'Garage door' : 'Shade') : e.kind === 'opening' ? (e.where === 'window' ? 'Window' : 'Door') : {light: 'Light', fan: 'Fan', switch: 'Switch', lock: 'Lock'}[e.kind] || '');

/** Add devices: what's on the card is checked; a tap adds or takes away. */
export function spaceAddSheet(ctx, s) {
  const space = ctx.p.spaces?.[0], n = space?.items.length || 0;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('plus')}</span><div><h2>Add devices</h2><span>${esc(space?.name.trim() || 'Custom')} · ${n ? `${n} added` : 'from any room'}</span></div><span class="end">${spaceX}</span></div>
    <label class="search">${icon('search')}<input data-space-search type="search" placeholder="Device, room or entity ID" aria-label="Search devices" autocomplete="off" value="${esc(s.q || '')}"></label>
    <div class="chips space-kinds">${SPACE_FILTERS.map(([id, label]) => `<button class="chip" data-act="space-kind" data-v="${id}" aria-pressed="${(s.kind || 'all') === id}">${esc(label)}</button>`).join('')}</div>
    <div class="players-pick space-list" data-space-list>${spaceAddList(ctx, s)}</div>
    <div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}

/** The name field: setup, Settings and the card's Rename use the same words. */
export function spaceNameInput(name, attrs) {
  return `<input class="field" ${attrs} value="${esc(name || '')}" maxlength="60" placeholder="${esc(SPACE_PLACEHOLDER)}" autocomplete="off" aria-label="What should this be called?">`;
}

export function spaceNameSheet(ctx) {
  const name = ctx.p.spaces?.[0]?.name || '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('pencil')}</span><div><h2>What should this be called?</h2><span>The name under “This room” on Home</span></div><span class="end">${spaceX}</span></div>
    <div class="rename">${spaceNameInput(name, 'data-space-name')}<button class="btn primary" data-act="space-name-save">Save</button></div>
    <p class="hint">Only this display uses this name.</p>`;
}
