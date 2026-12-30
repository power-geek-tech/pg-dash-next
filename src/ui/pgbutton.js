// The PG button's menu, picker rows and Settings row (punch list 63, 3.0.0). The choice itself is src/core/pgbutton.js.

import {icon} from './icons.js';
import {esc} from './html.js';
import {itemName} from './arrange.js';
import {pageEntry} from '../core/profiles.js';
import {pgAction, pgPickId} from '../core/pgbutton.js';
import {PG_LEAD} from './sheets.js';

/** What the button does now, in words: "Clock Mode", "Open Climate", or the device's name. */
export function pgLabel(m, p, tabs) {
  const a = pgAction(p.pgButton, m, tabs);
  if (a.act === 'nav') return `Open ${pageEntry(a.page, p)[1]}`;
  if (a.act === 'pg-run') return itemName(m, a.id);
  return 'Screen saver';
}

/** The PG button itself, as the rail and a phone's Home header draw it: a tap does the display's choice, a hold opens its menu. */
export function pgButton(m, p, tabs, {cls = '', still = false, key = ''} = {}) {
  const a = pgAction(p.pgButton, m, tabs), label = pgLabel(m, p, tabs);
  const act = a.act === 'nav' ? `data-act="nav" data-v="${a.page}"` : a.act === 'pg-run' ? `data-act="pg-run" data-id="${esc(a.id)}"` : 'data-act="clock"';
  return `<button class="logo${cls ? ` ${cls}` : ''}" ${still ? '' : `${act} data-hold="pg.button"`}${key ? ` data-key="${key}"` : ''} aria-label="${esc(a.act === 'clock' ? 'Start the screen saver' : `PG button: ${label}`)}" title="${esc(label)}"><b>PG</b></button>`;
}

/** Said when the choice is away for now, so the button opens Clock Mode until it's back; else ''. */
function pgAway(m, p, tabs) {
  const c = p.pgButton;
  if (c.kind === 'clock' || pgAction(c, m, tabs).act !== 'clock') return '';
  return c.kind === 'page' ? `${pageEntry(c.target, p)[1]} is off on this display, so it starts the screen saver until it’s back` : 'Its device isn’t in Home Assistant now, so it starts the screen saver until it’s back';
}

/** Holding the PG button. */
export function pgMenuSheet({m, p}, tabs) {
  const row = (attrs, i, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${label}<span>${sub}</span></button>`;
  const now = pgLabel(m, p, tabs), away = pgAway(m, p, tabs);
  return `<div class="sheet-h"><span class="iconbtn pg-mark" style="background:rgba(var(--glow),.2);color:var(--accent)"><b>PG</b></span><div><h2>PG button</h2><span>A tap: <b>${esc(now)}</b>${away ? ` · ${esc(away)}` : ''}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">
      ${row('data-act="pg-change"', 'pencil', 'Change shortcut', 'The screen saver, a page, or a device')}
      ${pgAction(p.pgButton, m, tabs).act === 'clock' ? '' : row('data-act="clock"', 'clock', 'Start the screen saver', 'Night Clock or another')}
      ${row('data-act="set-open" data-v="navigation"', 'settings', 'Layout & Pages settings', '')}
    </div>`;
}

/** The picker's own title and rows: Clock Mode, then this display's pages, above the usual devices. */
export function pgPicker({m, p}, tabs) {
  const chosen = pgPickId(p.pgButton);
  const pick = (id, ic, name, sub) => `<button class="pick ${id === chosen ? 'sel' : ''}" data-act="pick" data-id="${esc(id)}"><span class="ic">${ic}</span><span style="min-width:0"><b>${esc(name)}</b><small>${esc(sub)}</small></span><span class="st">${id === chosen ? icon('check') : ''}</span></button>`;
  const lead = pick('pg:clock', icon('clock'), 'Screen saver', 'Night Clock or another · the standard choice')
    + tabs.map(([k]) => { const [, name, ic] = pageEntry(k, p); return pick(`page:${k}`, icon(ic), `Open ${name}`, 'A page'); }).join('');
  return {title: 'PG button', note: `A tap: <b>${esc(pgLabel(m, p, tabs))}</b>`, lead, leadGroup: PG_LEAD, leadCount: tabs.length + 1, chosen: [chosen], source: 'pgbutton'};
}

/** Settings → Layout & Pages: the rail's button, or on a phone the one in Home's header (3.0.6). */
export function pgSettingsRow({m, p}, tabs) {
  const away = pgAway(m, p, tabs);
  return `<div class="set-row inline" data-key="pg-button"><div><b>PG button</b><span>What a tap on the PG logo does${away ? ` · ${esc(away)}` : ''} · or hold the button to change it</span></div><span class="pgs-val">${esc(pgLabel(m, p, tabs))}</span><button class="chip" data-act="pg-change">Change</button></div>`;
}

