// Home Assistant cards on Home (3.1.0, item 83): the card as drawn on Classic's and a phone's Home and as a Tiles card, its editor and its
// menu. The card itself goes in a `.ha-host` (data-keep, so a redraw leaves it alone), made and fed by index.js `_mountHaCards()`.
// Touches inside the host belong to the card; PG Dash's menu is on the name strip above it, held or through its ⋯ button.
import {icon} from './icons.js';
import {esc} from './html.js';
import {haConfig, haCardName, haKey, haCardOf, HA_THEME_VARS} from '../core/hacards.js';

const haCloseX = `<span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span>`;
const haDots = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></svg>';

/** The host the card is mounted in. `draft` is the editor's preview, which reads the popup's YAML instead of a saved card's. */
export const haHost = (key, extra = '') => `<div class="ha-host" data-hacard="${esc(key)}" data-keep data-key="hah-${esc(key)}" style="${HA_THEME_VARS}"${extra}></div>`;

/** The strip over the card: its name, and the ⋯ that opens PG Dash's menu (not under Interface lock, whose menu would offer nothing). */
function haStrip(ctx, c, key, sec) {
  const name = haCardName(c, haConfig(c.yaml).config);
  return `<div class="ha-h"><b>${esc(name)}</b>${ctx.p.locked ? '' : `<button class="iconbtn sm ha-more" data-act="hacard-menu" data-id="${esc(key)}" data-sec="${esc(sec)}" aria-label="${esc(`${name}: options`)}">${haDots}</button>`}</div>`;
}

/** Classic's and a phone's Home: this display's cards, one under another, in the one Home card place `hacards`. */
export function haCardsHome(ctx) {
  const list = ctx.p.haCards || [];
  if (!list.length) return '';
  return `<div class="a-hacards hacards" data-key="hacards">${list.map(c => {
    const key = haKey(c.id);
    return `<section class="card hacard" data-hold="${esc(key)}" data-sec="home-ha" data-key="hac-${esc(c.id)}">${haStrip(ctx, c, key, 'home-ha')}${haHost(key)}</section>`;
  }).join('')}</div>`;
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
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('layout')}</span><div><h2>${s.id ? 'Edit card' : 'A Home Assistant card'}</h2><span>Any Lovelace card, in YAML · on this display’s Home</span></div>${haCloseX}</div>
    <div class="sect-t">Name</div><input class="field ha-name" data-ha-name value="${esc(s.name || '')}" maxlength="60" placeholder="Optional" autocomplete="off" aria-label="Name">
    <div class="sect-t ha-yt">YAML<button class="chip" data-act="hacard-copy">${icon('copy')}Copy from a dashboard</button></div><textarea class="field ha-yaml" data-ha-yaml spellcheck="false" autocapitalize="off" autocomplete="off" rows="10" aria-label="The card’s YAML" placeholder="type: custom:mushroom-light-card&#10;entity: light.lamp">${esc(s.yaml || '')}</textarea>
    ${err}
    <p class="hint">Paste a card’s YAML from its documentation, or from a dashboard: its ⋮ → Edit → Show code editor. A custom card must be installed in Home Assistant first, from Settings → Marketplace. PG Dash’s safety questions don’t cover these cards: a lock card unlocks without asking.</p>
    ${s.shown != null && !r?.error ? `<div class="sect-t">Preview</div><div class="ha-pv card">${haHost('draft')}</div>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="hacard-preview">${icon('refresh')}Preview</button><button class="btn primary" data-act="hacard-save">${icon('check')}${s.id ? 'Save' : 'Add to Home'}</button></div>`;
}

/** Holding a card on Classic's or a phone's Home, or its ⋯: edit, delete, hide them all from Home. */
export function haMenuSheet(ctx, s) {
  const c = haCardOf(ctx.p, s.id), name = c ? haCardName(c, haConfig(c.yaml).config) : 'Home Assistant card';
  const row = (attrs, ic, label, sub = '') => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('layout')}</span><div><h2>${esc(name)}</h2><span>Home Assistant card on Home</span></div>${haCloseX}</div>
    <div class="actions-list">${haMenuRows(s.id, row)}
      ${row('data-act="home-arrange"', 'grip', 'Move', 'Every Home Assistant card, as one card · on Home')}
      ${row('data-act="hide-item" data-sec="home-cards" data-id="card.hacards"', 'eyeoff', 'Hide from Home Screen', 'Every Home Assistant card · show them again from Add a card')}
      ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
    </div>`;
}

/** Edit, Add another and Delete: in Classic's menu and in the Tiles card's. */
export function haMenuRows(key, row) {
  return row(`data-act="hacard-edit" data-id="${esc(key)}"`, 'pencil', 'Edit card', 'Its name and YAML')
    + row('data-act="hacard-new"', 'plus', 'Add another', 'A Home Assistant card')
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

export const HA_STYLES = `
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
.ha-name{width:100%;box-sizing:border-box}
.ha-yaml{padding:12px 14px;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;min-height:180px;width:100%;resize:vertical;white-space:pre;tab-size:2;box-sizing:border-box}
.ha-err{display:flex;gap:8px;align-items:center;color:var(--bad);font-size:13px;margin:8px 0 0}
.ha-err svg{width:18px;height:18px;flex:none}
.ha-yt{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ha-yt .chip{text-transform:none;letter-spacing:0}
.ha-cp-note{margin:12px 2px}
.ha-pv{padding:10px;max-height:50vh;overflow:auto}
`;
