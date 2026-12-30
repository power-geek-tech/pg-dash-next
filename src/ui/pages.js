// Adjusting any page's layout: what blocks each page has, the board they're dragged on, the menu for holding an open part of a page,
// and the row in Settings. Home's own cards are in home.js; the board looks the same.
import {icon} from './icons.js';
import {esc} from './html.js';
import {arrangeBlocks, ownColumns} from '../core/pagelayout.js';
import {homeKind, homeMoved} from '../core/homelayout.js';
import {hasService, pageEntry} from '../core/profiles.js';
import {roomsBlocks} from './rooms.js';
import {climateBlocks} from './climate.js';
import {mediaBlocks} from './media.js';
import {securityBlocks, SEC_CARDS, SUMMARY} from './security.js';
import {tasksBlocks} from './family.js';
import {alertsBlocks} from './alerts.js';
import {sportsBlocks} from './sports.js';

const PAGE_BLOCKS = {rooms: roomsBlocks, climate: climateBlocks, media: mediaBlocks, security: securityBlocks, tasks: tasksBlocks, sports: sportsBlocks, alerts: alertsBlocks};
/** Which of Settings' sections belongs to a page. */
const pageInfo = (page, p) => pageEntry(page, p);

export const pageBlocks = (ctx, page) => PAGE_BLOCKS[page](ctx);
/** Can this page be adjusted on this display now? It takes two blocks, and Home's is fixed on short landscape screens. */
export const canAdjust = (ctx, page) => (page === 'home' ? !!homeKind(ctx.layout?.name) : !!PAGE_BLOCKS[page] && hasService(ctx.p, page) && pageBlocks(ctx, page).std.flat().length > 1);
const isAdjusted = (ctx, page) => (page === 'home' ? homeMoved(ctx.p, homeKind(ctx.layout.name)) : !!ownColumns(ctx.p, page, ctx.layout.name, pageBlocks(ctx, page).std));
const adjustAct = page => (page === 'home' ? 'data-act="home-arrange"' : `data-act="page-arrange" data-v="${page}"`);
const resetAct = page => (page === 'home' ? 'data-act="home-reset"' : `data-act="page-reset" data-v="${page}"`);

/** A page while it's being arranged: every block the same size, in the page's columns (or one list). index.js reads the order back from here. */
export function arrangePage(ctx, page) {
  const {std, items} = pageBlocks(ctx, page), cols = arrangeBlocks(ctx.p.pageLayouts?.[page]?.[ctx.layout.name], std), name = pageInfo(page, ctx.p)[1];
  const block = id => { const b = items[id]; return `<div class="hcard wiggle" data-move="${esc(id)}" data-key="pb-${esc(id)}">${b.sec ? `<span class="rm" data-act="hide-item" data-sec="${b.sec}" data-id="${esc(b.hide || id)}" role="button" aria-label="Hide ${esc(b.name)}">${icon('minus')}</span>` : ''}<span class="ic">${icon(b.icon)}</span><b>${esc(b.name)}</b><span class="gp">${icon('grip')}</span></div>`; };
  return `<div class="view homearr" data-key="arr-${page}"><div class="page-h"><h1>Adjust ${esc(name)}</h1><span class="sub">${cols.length > 1 ? 'Drag to any column · an empty one gives its space to the others' : 'Drag into order'}</span>${isAdjusted(ctx, page) ? `<span class="end"><button class="chip" ${resetAct(page)}>${icon('refresh')}Standard layout</button></span>` : ''}</div>
    <div class="hcols" data-cards data-n="${cols.length}">${cols.map((c, i) => `<div class="hcol" data-section="page:${page}" data-key="pcol-${i}">${c.map(block).join('')}</div>`).join('')}</div></div>`;
}

/** The menu for holding an open part of a page. */
/** A page's settings link names the section it opens, where that isn't the page's own name. */
const PAGE_SECTIONS = {home: 'Home Page', climate: 'Climate & Weather', weather: 'Climate & Weather', announce: 'Announcements'};

export function pageMenuSheet(ctx, page) {
  const [, name, ic] = pageInfo(page, ctx.p), can = canAdjust(ctx, page);
  const row = (attrs, i, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div><h2>${esc(name)}</h2><span>Page on this display</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">
      ${page === 'home' && !ctx.p.locked ? row('data-act="classic-add"', 'plus', 'Add a card', 'Hidden cards, a camera, a speaker or TV, a favorite') : ''}
      ${can ? row(adjustAct(page), 'grip', 'Adjust layout', 'Move things around') : ''}
      ${can && isAdjusted(ctx, page) ? row(resetAct(page), 'refresh', 'Standard layout', 'Put everything back') : ''}
      ${page === 'security' && securityBlocks(ctx).std.flat().includes(SUMMARY) ? row(`data-act="hide-item" data-sec="${SEC_CARDS}" data-id="${SUMMARY}"`, 'eyeoff', 'Hide security status', 'Settings → Hidden Items brings it back') : ''}
      ${row(`data-act="set-open" data-v="${page}"`, 'settings', `${esc(PAGE_SECTIONS[page] || name)} settings`, '')}
    </div>`;
}

/** Settings: this page's layout, with Adjust and Reset. `why` says why it can't be adjusted here. */
export function pageLayoutRow(ctx, page, why = 'One card · nothing to move', help = '') {
  const can = canAdjust(ctx, page), moved = can && isAdjusted(ctx, page);
  // GitHub #27: Security's parts hidden with Adjust layout come back from here, where someone looking for them is.
  const gone = page === 'security' ? ((ctx.p.hidden || {})[SEC_CARDS] || []).length : 0;
  const show = gone ? `<button class="chip" data-act="show-hidden" data-sec="${SEC_CARDS}">${icon('eyeoff')}Show hidden (${gone})</button>` : '';
  return `<div class="set-row inline" data-key="layout-${page}"><div><b>Page layout</b><span>${help && can ? help : can ? `${moved ? 'Your own arrangement' : 'Standard'} · or hold an open part of the page` : gone ? `${gone === 1 ? 'A part' : `${gone} parts`} of the page hidden here` : why}</span></div>${help && can ? `<span class="pgs-val">${moved ? 'Your own' : 'Standard'}</span>` : ''}${can || gone ? `<span class="row-end">${show}${moved ? `<button class="chip ghost" ${resetAct(page)}>Reset</button>` : ''}${can ? `<button class="chip" ${adjustAct(page)}>${icon('grip')}Adjust</button>` : ''}</span>` : ''}</div>`;
}
