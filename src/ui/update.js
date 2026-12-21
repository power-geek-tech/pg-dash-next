// The update notice on Home (item 41): "PG Dash 2.15.1 is ready", with Update now, What's new and Later, for administrators only.
// updateOffer() in src/core/selfupdate.js decides whether it shows; index.js installs it and loads the notes.
import {icon} from './icons.js';
import {esc} from './html.js';
import {notesHtml} from '../core/selfupdate.js';

const updX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;

/**
 * The chip in Home's clock card (and under a phone's greeting), beside where the alerts chip sits: small enough for every layout.
 * A tap opens What's new, with Later and Update now. While installing it only says so.
 */
export function updateNotice(ctx) {
  const u = ctx.update;
  if (!u) return '';
  if (u.installing) return `<span class="chip upd-chip busy" data-key="upd" role="status">${icon('download')}Installing ${esc(u.version)}…${u.percent != null ? ` ${u.percent}%` : ''}</span>`;
  return `<button class="chip upd-chip" data-act="update-notes" data-key="upd" aria-label="PG Dash ${esc(u.version)} is ready: what’s new, and Update now">${icon('download')}PG Dash ${esc(u.version)} is ready</button>`;
}

/** Update now asks once. */
export function updateAskSheet(ctx) {
  const u = ctx.updateAny || ctx.update;
  if (!u) return '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('download')}</span><div><h2>Install PG Dash ${esc(u.version)}?</h2><span>Home Assistant downloads it, then every display reloads onto it at a quiet moment.</span></div><span class="end">${updX}</span></div>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="update-install">Install</button></div>`;
}

/** What's new: Home Assistant's release notes for the version that's ready. */
export function updateNotesSheet(ctx, s) {
  const u = ctx.updateAny || ctx.update, v = u?.version || s.version || '';
  const body = s.notes ? `<div class="upd-notes">${notesHtml(s.notes)}</div>`
    : s.error ? `<div class="empty">Home Assistant didn’t send the release notes. ${s.url || u?.url ? `They’re also on GitHub: ${esc(s.url || u.url)}` : ''}</div>`
      : '<div class="empty" role="status">Loading the release notes…</div>';
  const go = !u ? '' : u.canInstall ? '<button class="btn primary" data-act="update-ask">Update now</button>' : `<button class="btn primary" data-act="more" data-id="${esc(u.id)}">Open in Home Assistant</button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('download')}</span><div><h2>PG Dash ${esc(v)} is ready</h2><span>${u ? `You have ${esc(u.installed)} · ` : ''}What’s new</span></div><span class="end">${updX}</span></div>
    ${body}
    ${u && !u.installing ? `<div class="sheet-actions"><button class="btn" data-act="update-later" data-v="${esc(u.version)}">Later</button>${go}</div>` : ''}`;
}

export const UPDATE_CSS = `
.upd-chip{display:inline-flex;margin-top:10px;margin-right:6px;border-color:rgba(var(--glow),.55);color:var(--accent);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
[data-layout=mini] .upd-chip{height:30px;margin-top:0;font-size:0;gap:0;padding:0 9px;flex:none}[data-layout=mini] .upd-chip svg{width:18px;height:18px}
.upd-chip.busy svg{animation:upd-pulse 1.6s ease-in-out infinite}
@keyframes upd-pulse{50%{opacity:.45}}
.pg:not([data-motion=on]) .upd-chip.busy svg{animation:none}
.upd-blink{animation:upd-blink 1.1s ease-in-out infinite}
@keyframes upd-blink{50%{opacity:.35}}
.set-row.inline.upd-row{flex-wrap:wrap;row-gap:10px}.pg .set-row.inline.upd-row>div:first-child{flex:1 1 220px;min-width:0}.upd-btns{display:flex;flex-wrap:wrap;gap:6px}
.upd-notes{max-height:min(60vh,520px);overflow:auto;font-size:14px;line-height:1.5}.upd-notes h3{font-size:15px;margin:12px 0 4px}.upd-notes ul{margin:4px 0;padding-left:20px}.upd-notes li{margin:4px 0}.upd-notes p{margin:6px 0}
`;
