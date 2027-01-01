// Home Assistant cards on Home (3.1.0, item 83): the card as drawn on Classic's and a phone's Home and as a Tiles card, its editor and its
// menu. The card itself goes in a `.ha-host` (data-keep, so a redraw leaves it alone), made and fed by index.js `_mountHaCards()`.
// Touches inside the host belong to the card; PG Dash's menu is on the name strip above it, held or through its ⋯ button.
import {icon} from './icons.js';
import {esc} from './html.js';
import {itemBits} from './arrange.js';
import {isHidden, HOME_CARDS} from '../core/arrange.js';
import {haConfig, haCardName, haKey, haCardOf, HA_THEME_VARS, homeHaCards, pageHaCards, haPageKey, MAX_HA_CARDS, HA_PAGE_ICONS, HA_SCALES} from '../core/hacards.js';

const haCloseX = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
const haDots = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';

/** The host the card is mounted in. `draft` is the editor's preview, which reads the popup's YAML instead of a saved card's. */
export const haHost = (key, extra = '') => `<div class="ha-host" data-hacard="${esc(key)}" data-keep data-key="hah-${esc(key)}" style="${HA_THEME_VARS}"${extra}></div>`;

/** The strip over the card: its name, and the ⋯ that opens PG Dash's menu (not under Interface lock, whose menu would offer nothing). */
function haStrip(ctx, c, key, sec) {
  const name = haCardName(c, haConfig(c.yaml).config);
  return `<div class="ha-h"><b>${esc(name)}</b>${ctx.p.locked ? '' : `<button class="iconbtn sm ha-more" data-act="hacard-menu" data-id="${esc(key)}" data-sec="${esc(sec)}" aria-label="${esc(`${name}: options`)}">${haDots}</button>`}</div>`;
}

/**
 * One of Home's Home Assistant cards as a Home card of its own (item 229, GitHub #52), placed among PG Dash's in the arrangement. It's
 * marked `data-stable`, so a card coming or going above it, or its move to another column, keeps the Home Assistant card in it
 * (morph() in html.js). Held, or through its ⋯, it opens PG Dash's menu for it. `grid-area` places it on a portrait Home.
 */
export function haCardHome(ctx, key) {
  const c = haCardOf(ctx.p, key);
  if (!c || c.page) return '';
  const b = itemBits(ctx, 'home-ha', key);
  return `<section class="card hacard a-ha" ${b.attrs} data-key="hac-${esc(c.id)}" data-stable="hac-${esc(c.id)}" style="grid-area:ha-${esc(c.id)}">${haStrip(ctx, c, key, 'home-ha')}${haHost(key)}</section>`;
}

/** Home's Home Assistant cards that aren't hidden from Home on this display (each hides on its own since 5.0, item 229). */
export const homeHaShown = p => homeHaCards(p).filter(c => !isHidden(p, HOME_CARDS, `card.${haKey(c.id)}`));

/** A tall Compact's Home (item 170): the cards shown on Home, one under another, under the room's devices; each kept as on the other layouts. */
export function haCardsHome(ctx) {
  const list = homeHaShown(ctx.p);
  if (!list.length) return '';
  return `<div class="a-hacards hacards" data-key="hacards">${list.map(c => {
    const key = haKey(c.id), b = itemBits(ctx, 'home-ha', key);
    return `<section class="card hacard" ${b.attrs} data-key="hac-${esc(c.id)}" data-stable="hac-${esc(c.id)}">${haStrip(ctx, c, key, 'home-ha')}${haHost(key)}</section>`;
  }).join('')}</div>`;
}

/**
 * Home's Home Assistant cards in a popup (item 170, GitHub #54/#55): what Compact and Mini have no place for on Home, opened from the
 * notice at the foot of Shortcuts. Each card under its name, scrolling; a wider window shows them on Home.
 */
export function haCardsSheet(ctx) {
  const list = homeHaShown(ctx.p), name = {compact: 'Compact', mini: 'Mini'}[ctx.layout?.name];
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('grid')}</span><div><h2>Home Assistant cards</h2><span>${list.length} on Home${name ? ` · not shown in ${name}` : ''}</span></div>${haCloseX}</div>`;
  const cards = list.map(c => `<section class="card hacard"><div class="ha-h"><b>${esc(haCardName(c, haConfig(c.yaml).config))}</b></div>${haHost(haKey(c.id))}</section>`).join('');
  return `${head}<div class="hac-sheet">${cards || '<div class="empty">No Home Assistant cards on Home.</div>'}</div>
    <p class="hint">${icon('info')} A wider window shows them on Home. <button class="linkbtn" data-act="set-open" data-v="navigation">Layout &amp; Pages</button></p>`;
}

/** Its Tiles picture: the strip and the card, which scrolls inside the tile when it's taller. */
export function haTileView(ctx, key) {
  const c = haCardOf(ctx.p, key);
  if (!c) return null;
  const name = haCardName(c, haConfig(c.yaml).config);
  return {cls: 'tt-ha', label: `${name}: Home Assistant card`, body: `${haStrip(ctx, c, key, `tiles:${ctx.tileAt ?? ''}`)}${haHost(key)}`};
}

/**
 * The editor: a name, the YAML and a preview of the real card under it. `s` is the sheet: {id (null for a new one), name, yaml,
 * shown (the YAML the preview has), err, tile (the screen a new Tiles card goes to)}.
 */
export function haEditSheet(ctx, s) {
  const r = s.err ? s.err : s.shown != null ? haConfig(s.shown) : null;
  const err = r?.error ? `<p class="ha-err" role="alert">${icon('alert')}${r.line ? `Line ${r.line}: ` : ''}${esc(r.error)}</p>` : '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('layout')}</span><div><h2>${s.id ? 'Edit card' : 'A Home Assistant card'}</h2><span>Any Lovelace card, in YAML · ${s.page ? `on ${esc(ctx.p.haPages?.find(x => x.id === s.page)?.name || 'its page')}` : 'on this display’s Home'}</span></div>${haCloseX}</div>
    <div class="sect-t">Name</div><input class="field ha-name" data-ha-name value="${esc(s.name || '')}" maxlength="60" placeholder="Optional" autocomplete="off" aria-label="Name">
    <div class="sect-t ha-yt">YAML<button class="chip" data-act="hacard-copy">${icon('copy')}Copy from a dashboard</button></div><textarea class="field ha-yaml" data-ha-yaml spellcheck="false" autocapitalize="off" autocomplete="off" rows="10" aria-label="The card’s YAML" placeholder="type: custom:mushroom-light-card&#10;entity: light.lamp">${esc(s.yaml || '')}</textarea>
    ${err}
    <p class="hint">Paste a card’s YAML from its documentation, or from a dashboard: its ⋮ → Edit → Show code editor. A custom card must be installed in Home Assistant first, from Settings → Marketplace. PG Dash’s safety questions don’t cover these cards: a lock card unlocks without asking.</p>
    ${s.page ? haLookRows(s) : ''}
    ${s.shown != null && !r?.error ? `<div class="sect-t">Preview</div><div class="ha-pv card">${haHost('draft')}</div>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="hacard-preview">${icon('refresh')}Preview</button><button class="btn primary" data-act="hacard-save">${icon('check')}${s.id ? 'Save' : s.page ? 'Add to the page' : 'Add to Home'}</button></div>`;
}

function haLookRows(s) {
  const seg = (act, list, now) => `<div class="seg">${list.map(([v, label]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${v === now}">${label}</button>`).join('')}</div>`;
  return `<div class="sect-t">Width</div>${seg('hacard-fill', [['', 'One column'], ['1', 'Fill the page']], s.fill ? '1' : '')}
    <div class="sect-t">Size</div>${seg('hacard-scale', [['', 'Auto'], ...HA_SCALES.map(n => [String(n), `${n}%`])], String(s.scale || ''))}`;
}

/** Holding a card on Classic's or a phone's Home, or its ⋯: edit, delete, hide them all from Home. */
export function haMenuSheet(ctx, s) {
  const c = haCardOf(ctx.p, s.id), name = c ? haCardName(c, haConfig(c.yaml).config) : 'Home Assistant card';
  const row = (attrs, ic, label, sub = '') => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  if (c?.page) {   // on a page of its own (item 119): moved up and down within it
    const list = pageHaCards(ctx.p, c.page), at = list.findIndex(x => x.id === c.id), pg = ctx.p.haPages?.find(x => x.id === c.page);
    return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('layout')}</span><div><h2>${esc(name)}</h2><span>Home Assistant card on ${esc(pg?.name || 'a page')}</span></div>${haCloseX}</div>
    <div class="actions-list">${haMenuRows(s.id, row, c.page)}
      ${at > 0 ? row(`data-act="hacard-move" data-id="${esc(s.id)}" data-v="-1"`, 'up', 'Move up', 'Earlier on the page') : ''}
      ${at < list.length - 1 ? row(`data-act="hacard-move" data-id="${esc(s.id)}" data-v="1"`, 'down', 'Move down', 'Later on the page') : ''}
      ${row(`data-act="cpage-edit" data-id="${esc(c.page)}"`, 'settings', 'Page settings', 'Its name and icon')}
    </div>`;
  }
  // On Home (item 229): a card of its own. Move up and Move down pass the card next to it in its column (s.up, s.down: index.js
  // works them out from the arrangement); Move opens Arrange Home. Where Home's cards can't be arranged (Compact, Mini), the up and down
  // follow the order they're drawn in, as before. Hide hides only this card.
  const key = s.id, hid = `card.${key}`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('layout')}</span><div><h2>${esc(name)}</h2><span>Home Assistant card on Home</span></div>${haCloseX}</div>
    <div class="actions-list">${haMenuRows(key, row)}
      ${s.up ? row(`data-act="hacard-move" data-id="${esc(key)}" data-v="-1"`, 'up', 'Move up', `Above ${s.up}`) : ''}
      ${s.down ? row(`data-act="hacard-move" data-id="${esc(key)}" data-v="1"`, 'down', 'Move down', `Below ${s.down}`) : ''}
      ${s.arrange ? row('data-act="home-arrange"', 'grip', 'Move', 'To another column or place · on Home') : ''}
      ${row(`data-act="hide-item" data-sec="home-cards" data-id="${esc(hid)}"`, 'eyeoff', 'Hide from Home Screen', 'Only this card · show it again from Add a card')}
      ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
    </div>`;
}

/** Edit, Add another and Delete: in Classic's menu and in the Tiles card's. */
export function haMenuRows(key, row, page = null) {
  return row(`data-act="hacard-edit" data-id="${esc(key)}"`, 'pencil', 'Edit card', 'Its name and YAML')
    + row(`data-act="hacard-new"${page ? ` data-page="${esc(page)}"` : ''}`, 'plus', 'Add another', 'A Home Assistant card')
    + row(`data-act="hacard-delete" data-id="${esc(key)}"`, 'trash', 'Delete card', 'From this display · Undo for a moment after');
}

/**
 * Copy from a dashboard (item 86): the dashboards, then one dashboard's cards view by view; picking one fills the editor's YAML box.
 * `s`: {dashes (null while loading, 'error', or haDashboards()), path (the open dashboard, undefined for the list), title,
 * cards (null while loading, {error}, or haDashCards())}. Its Close goes back to the editor, as it was.
 */
export function haCopySheet(ctx, s) {
  const open = s.path !== undefined;
  const head = `<div class="sheet-h">${open ? `<button class="iconbtn" data-act="hacard-copy" aria-label="All dashboards">${icon('back')}</button>` : `<span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('copy')}</span>`}<div><h2>${open ? esc(s.title) : 'Copy from a dashboard'}</h2><span>${open ? 'Pick a card · its YAML goes in the box' : 'Your Home Assistant dashboards'}</span></div>${haCloseX}</div>`;
  const note = t => `<p class="hint ha-cp-note">${t}</p>`;
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  if (!open) {
    if (s.dashes == null) return `${head}${note('Loading the dashboards…')}`;
    if (s.dashes === 'error') return `${head}${note('Home Assistant didn’t give the list of dashboards. Paste the YAML instead: on the dashboard, a card’s ⋮ → Edit → Show code editor.')}`;
    return `${head}<div class="actions-list">${s.dashes.map(d => row(`data-act="hacard-copy-dash" data-v="${esc(d.path ?? '')}" data-name="${esc(d.title)}"`, 'layout', d.title, d.mode === 'yaml' ? 'Written in YAML' : d.path ? `/${d.path}` : 'The default dashboard')).join('')}</div>`;
  }
  const c = s.cards;
  if (c == null) return `${head}${note('Loading its cards…')}`;
  if (c.error) return `${head}${note(esc(c.error))}`;
  if (c.strategy) return `${head}${note('Home Assistant makes this dashboard by itself, so it has no cards of its own to copy. Take control of it in Home Assistant (its ⋮ → Edit dashboard) and its cards show here.')}`;
  if (!c.views.length) return `${head}${note('This dashboard has no cards.')}`;
  return `${head}${c.views.map(v => `<div class="sect-t">${esc(v.view)}</div>${v.strategy && !v.cards.length ? note('Made by Home Assistant itself: no cards to copy.') : `<div class="actions-list">${v.cards.map(x => row(`data-act="hacard-copy-pick" data-v="${x.n}"`, 'layout', x.name, [x.type.replace(/^custom:/, ''), x.what].filter(Boolean).join(' · '))).join('')}</div>`}`).join('')}`;
}

// ── Pages of Home Assistant cards (item 119) ──────────────────────────────

/** What a page of cards comes with: shown when one is made and in Settings → Layout & Pages' Good to know. */
export const HA_PAGE_NOTES = [
  ['They come as is.', 'The cards are Home Assistant’s, or a custom card’s, not PG Dash’s. How they work is up to each card.'],
  ['They can be slow on an older display.', 'Every card runs on this display, so several, or heavy custom cards, can make an underpowered tablet or phone sluggish. PG Dash makes a page’s cards only while the page is open.'],
  ['They don’t fully follow the theme.', 'The cards take PG Dash’s colors where they can, but their shapes, fonts and controls stay Home Assistant’s.'],
  ['Interface lock doesn’t cover them.', 'It hides PG Dash’s menus, but a card’s own buttons keep working, and PG Dash’s safety questions don’t ask first.'],
];
export const ISSUES_URL = 'https://github.com/power-geek-tech/pg-dash-next/issues';
export const haPageAsk = `Is it for something PG Dash doesn’t support yet? <a href="${ISSUES_URL}" target="_blank" rel="noopener">Open an issue on GitHub</a> and it may become part of PG Dash.`;

/** The page itself: its cards in a grid (one column on a phone, two on Mini, more on wider screens), or how to add the first. */
export function cardPageView(ctx, pg) {
  const {p} = ctx, list = pageHaCards(p, pg.id), locked = p.locked, key = haPageKey(pg.id);
  const add = locked || list.length >= MAX_HA_CARDS ? '' : `<button class="chip" data-act="hacard-new" data-page="${esc(pg.id)}">${icon('plus')}Add a card</button>`;
  const end = locked ? '' : `<span class="end">${add}<button class="iconbtn" data-act="cpage-edit" data-id="${esc(pg.id)}" aria-label="${esc(`${pg.name}: page settings`)}">${icon('settings')}</button></span>`;
  const body = list.length ? `<div class="hp-grid" data-key="hpg-${esc(pg.id)}">${list.map(c => {
    const k = haKey(c.id);
    const look = `${c.fill ? ' fill' : ''}${c.scale ? ' scaled' : ''}`, size = c.scale ? ` style="--ha-scale:${c.scale / 100}"` : '';
    return `<section class="card hacard${look}"${size} data-hold="${esc(k)}" data-sec="page-ha" data-key="hac-${esc(c.id)}">${haStrip(ctx, c, k, 'page-ha')}${haHost(k)}</section>`;
  }).join('')}</div>`
    : `<div class="empty hp-empty">${icon(pg.icon)}<div>${locked ? 'No cards on this page yet. Turn off Interface lock to add one.' : 'No cards yet. Add any Lovelace card in YAML, or copy one from a dashboard.'}</div>${add}</div>`;
  return `<div class="view hp-view" data-key="${esc(key)}"><div class="page-h"><h1>${esc(pg.name)}</h1><span class="sub">${list.length === 1 ? '1 Home Assistant card' : `${list.length} Home Assistant cards`}</span>${end}</div>${body}</div>`;
}

/** Making or changing a page: its name and icon, what it comes with, and (for one that exists) Delete. `s`: {id, name, icon}. */
export function ownPageSheet(ctx, s) {
  const icons = HA_PAGE_ICONS.map(ic => `<button class="iconbtn hp-ic" data-act="cpage-icon" data-v="${ic}" aria-label="${ic}" aria-pressed="${s.icon === ic}">${icon(ic)}</button>`).join('');
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(s.icon || 'layout')}</span><div><h2>${s.id ? 'Page settings' : 'A page of Home Assistant cards'}</h2><span>On this display, with the other pages</span></div>${haCloseX}</div>
    <div class="sect-t">Name</div><input class="field hp-name" data-hp-name value="${esc(s.name || '')}" maxlength="30" placeholder="Network" autocomplete="off" aria-label="Page name">
    <div class="sect-t">Icon</div><div class="hp-icons" role="group" aria-label="Icon">${icons}</div>
    ${s.id ? '' : `<ul class="set-info hp-notes">${HA_PAGE_NOTES.map(([b, t]) => `<li><b>${b}</b> ${t}</li>`).join('')}<li>${haPageAsk}</li></ul>`}
    <div class="sheet-actions">${s.id ? `<button class="btn" data-act="cpage-delete" data-id="${esc(s.id)}">${icon('trash')}Delete page</button>` : ''}<button class="btn primary" data-act="cpage-save">${icon('check')}${s.id ? 'Save' : 'Make the page'}</button></div>`;
}

export const HA_STYLES = `
.hp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:var(--gap,14px);align-items:start;min-width:0}
.hp-grid>.hacard{max-height:calc(100vh - 120px)}
.hp-grid>.hacard.fill{grid-column:1/-1}
.hp-grid>.hacard>.ha-host{--ha-zoom:var(--z,1)}
.hp-grid>.hacard.scaled>.ha-host{--ha-zoom:var(--ha-scale);zoom:calc(var(--ha-scale) / var(--z,1))}
/* The height left under the page's and the card's headings, for cards that can fit it; --clanradar-page-height is Clan Radar's. */
.pg:not([data-layout=phone]) .hp-grid>.hacard.fill>.ha-host{--pg-card-height:calc((var(--pg-h,100vh) - 234px * var(--z,1)) / var(--ha-zoom));--clanradar-page-height:var(--pg-card-height)}
.hp-empty{display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center}
.hp-empty>svg{width:36px;height:36px;opacity:.6}
.hp-name{width:100%;box-sizing:border-box}
.hp-icons{display:flex;flex-wrap:wrap;gap:8px}
.hp-icons .hp-ic[aria-pressed=true]{background:rgba(var(--glow),.25);color:var(--accent);box-shadow:inset 0 0 0 2px var(--accent)}
.hp-notes{margin:14px 0 4px}
.hp-notes a{color:var(--accent)}
.hp-rb{display:flex!important;align-items:center;gap:8px}
.hp-rb>svg{width:18px;height:18px;flex:none}
.hp-acts{display:flex;gap:8px;flex:none}
.hacards{display:flex;flex-direction:column;gap:var(--gap,14px);min-width:0}
.hacard{padding:10px 12px 12px;min-width:0;max-height:calc(100vh - 140px);display:flex;flex-direction:column}
.ha-h{display:flex;align-items:center;gap:8px;min-height:32px;flex:none}
.ha-h b{flex:1;min-width:0;font-size:15px;font-weight:700;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ha-more{flex:none;color:var(--ink2)}
.ha-host{display:block;min-width:0;min-height:40px;overflow:auto;overscroll-behavior:contain;color:var(--ink)}
.hacard>.ha-host{flex:1 1 auto}
.ha-host>*{display:block}
.ha-msg{display:flex;gap:10px;align-items:flex-start;padding:12px;border-radius:12px;background:var(--track);color:var(--ink2);font-size:13px;line-height:1.4}
.ha-msg b{color:var(--ink);display:block}
.ha-msg svg{flex:none;width:20px;height:20px;color:var(--warn)}
.tt.tt-ha{display:flex;flex-direction:column;padding:6px 8px 8px;text-align:left;cursor:default}
.tt.tt-ha>.ha-host{flex:1 1 0;min-height:0}
.wiggle .ha-host,.tt-addp .ha-host{pointer-events:none}
.hacard.wiggle{animation-name:wig-s}
.ha-name{width:100%;box-sizing:border-box}
.ha-yaml{padding:12px 14px;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;min-height:180px;width:100%;resize:vertical;white-space:pre;tab-size:2;box-sizing:border-box}
.ha-err{display:flex;gap:8px;align-items:center;color:var(--bad);font-size:13px;margin:8px 0 0}
.ha-err svg{width:18px;height:18px;flex:none}
.ha-yt{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ha-yt .chip{text-transform:none;letter-spacing:0}
.ha-cp-note{margin:12px 2px}
.ha-pv{padding:10px;max-height:50vh;overflow:auto}
`;
