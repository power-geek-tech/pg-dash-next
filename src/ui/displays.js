// Item 182: This Device → Manage displays: this Home Assistant login's displays, to rename, tidy up and share by a setup link.
import {icon} from './icons.js';
import {esc} from './html.js';
import {hasDevice, deviceLabel} from '../core/device.js';
import {usDate} from '../core/time.js';

/** The displays to list: set up ones and this one, newest use first. `live`: the devices still on it. */
export function displayRows(displays, ownId) {
  return Object.values(displays || {}).filter(p => p && (p.id === ownId || hasDevice(p))).map(p => {
    const live = Object.values(p.devices || {}).filter(e => !e.gone);
    const used = Math.max(+p.usedAt || 0, ...live.map(e => +e.usedAt || 0)) || +p.updatedAt || 0;
    const own = p.id === ownId;   // this one is in use here, synced or not
    // 225: Last used is real use only (a tap, a key, the wheel), never the display just being open or changed from elsewhere.
    const last = Math.max(+p.interactedAt || 0, ...live.map(e => +e.interactedAt || 0)) || null;
    return {id: p.id, name: p.name || 'Display', words: deviceLabel(p) || '', own, live: Math.max(live.length, own ? 1 : 0), used: own ? Math.max(used, Date.now()) : used,
      last: own ? Date.now() : last};
  }).sort((a, b) => b.own - a.own || b.used - a.used);
}

/** 225: *Last used: Dec 31, 2026*, or *not recorded yet* before anyone has used it by hand since 5.0. */
export const lastUsed = t => `Last used: ${t ? usDate(new Date(t), {month: 'short', day: 'numeric', year: 'numeric'}) : 'not recorded yet'}`;

/** A display nobody uses: no device on it any more (this one never counts). Only these can be deleted here. */
export const canDelete = r => !r.own && r.live === 0;

/** The address that opens this dashboard on a new browser and offers to join display `id` (Sync with another). */
export function setupLink(loc, id) {
  return `${loc.origin}${loc.pathname}?display=${encodeURIComponent(id)}`;
}

export function displaysSheet(rows, {ask = null, loc, admin = false} = {}) {
  const when = lastUsed;
  const row = r => `<div class="dsp-row${r.own ? ' own' : ''}" data-key="dsp-${esc(r.id)}">
      <div class="dsp-t"><input class="field dsp-name" data-disp-name="${esc(r.id)}" value="${esc(r.name)}" maxlength="40" aria-label="Name of ${esc(r.name)}">
        <small>${r.own ? '<b>This display</b> · ' : ''}${esc([r.words, r.live ? `${r.live} ${r.live === 1 ? 'device' : 'devices'}` : 'no device', when(r.last)].filter(Boolean).join(' · '))}</small></div>
      <div class="dsp-acts"><button class="chip" data-act="copy-id" data-v="${esc(setupLink(loc, r.id))}" title="A new browser that opens it is offered this display">${icon('copy')}Setup link</button>
        ${admin && canDelete(r) ? `<button class="chip${ask === r.id ? ' danger' : ''}" data-act="disp-del" data-v="${esc(r.id)}">${ask === r.id ? 'Tap again to delete' : 'Delete'}</button>` : ''}</div></div>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('tablet')}</span><div><h2>Manage displays</h2><span>Made with this Home Assistant login · each keeps its own pages, rooms and look</span></div>
      <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="dsp-list">${rows.map(row).join('')}</div>
    <p class="note"><span>Want several devices to look the same? Give one display a name, such as <b>Family</b>. Then on each device, choose <b>Sync with another</b> or open that display’s setup link. A display still in use on a device can’t be deleted${admin ? '' : ', and only an administrator can delete one'}.</span></p>
    <div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}

/**
 * Settings → This Device → Manage displays (4.1.0): the same displays as the popup above, as rows of the settings page. Each can be
 * renamed and has its setup link; an administrator can delete one no device uses, asked first with its name, and cancel.
 */
export function displaysPane(rows, {ask = null, loc, admin = false} = {}) {
  const when = lastUsed;
  const row = r => `<div class="set-row dsp-prow${r.own ? ' own' : ''}" data-key="dspp-${esc(r.id)}"><div><b>${esc(r.name)}</b><span>${r.own ? 'This display · ' : ''}${esc([r.words, r.live ? `${r.live} ${r.live === 1 ? 'device' : 'devices'}` : 'no device', when(r.last)].filter(Boolean).join(' · '))}</span></div>
      <input class="field dsp-name" data-disp-name="${esc(r.id)}" value="${esc(r.name)}" maxlength="40" aria-label="Name of ${esc(r.name)}">
      <div class="row-chips"><button class="chip" data-act="copy-id" data-v="${esc(setupLink(loc, r.id))}" aria-label="Copy the setup link for ${esc(r.name)}">${icon('copy')}Setup link</button>
        ${admin && canDelete(r) && ask !== r.id ? `<button class="chip danger" data-act="disp-del" data-v="${esc(r.id)}">Delete</button>` : ''}</div>
      ${admin && ask === r.id ? `<div class="dsp-ask" role="alert"><b>Delete ${esc(r.name)}?</b> Only this unused display’s settings go. Home Assistant, its devices and every other display stay as they are.
        <div class="row-chips"><button class="chip" data-act="disp-cancel">Cancel</button><button class="chip danger" data-act="disp-del" data-v="${esc(r.id)}">Delete display</button></div></div>` : ''}</div>`;
  return `<section class="card" data-key="dsp-pane"><div class="card-h"><h3>Displays</h3><span class="sub">This Home Assistant login</span></div>
      <p class="set-note">Each display keeps its own pages, rooms and look. To make devices match, use Sync with another, or open a display’s setup link on the device. A display in use can’t be deleted${admin ? '' : ', and only an administrator can delete one'}.</p>
      ${rows.map(row).join('')}</section>`;
}

export const DISPLAYS_CSS = `
.settings-v .dsp-prow .dsp-name{width:min(52%,260px)}
.settings-v .dsp-ask{flex-basis:100%;padding:10px 12px;border-radius:10px;border-left:3px solid var(--bad,#e5484d);background:color-mix(in srgb,var(--bad,#e5484d) 10%,transparent);font-size:13.5px;color:var(--ink)}
.settings-v .dsp-ask .row-chips{margin-top:8px;justify-content:flex-start}
.settings-v .chip.danger{color:var(--bad,#e5484d)}
#sheet-root .dsp-list{display:flex;flex-direction:column;gap:8px}
.setup-link{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:12px;background:color-mix(in srgb,var(--accent) 16%,var(--track));margin:0 0 12px}.setup-link svg.i{width:20px;height:20px;color:var(--accent);flex:none}
#sheet-root .dsp-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:14px;background:var(--track);flex-wrap:wrap}
#sheet-root .dsp-row.own{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--accent) 45%,transparent)}
#sheet-root .dsp-t{flex:1 1 220px;min-width:0;display:flex;flex-direction:column;gap:4px}
#sheet-root .dsp-name{width:100%;max-width:340px}#sheet-root .dsp-t small{color:var(--ink2)}
#sheet-root .dsp-acts{display:flex;gap:6px;flex-wrap:wrap}
#sheet-root .dsp-acts .chip.danger{background:color-mix(in srgb,var(--bad,#e5484d) 22%,var(--track));color:var(--ink)}
`;
