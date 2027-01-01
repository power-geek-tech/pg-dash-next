// Settings → Backup & Reset: its cards, the two reset prompts, and the export and import panels.
import {icon} from './icons.js';
import {esc} from './html.js';
import {OS_NAMES, TYPE_NAMES, sizeInfo} from '../core/device.js';
import {usDate} from '../core/time.js';

const backupClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const backupHead = (ic, title, sub, warn = false) => `<div class="sheet-h"><span class="iconbtn" style="${warn ? 'background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)' : 'background:rgba(var(--glow),.2);color:var(--accent)'}">${icon(ic)}</span><div><h2>${title}</h2>${sub ? `<span>${sub}</span>` : ''}</div><span class="end">${backupClose}</span></div>`;
const fileDate = t => (t ? usDate(new Date(t), {month: 'short', day: 'numeric', year: 'numeric'}) : '');
const counted = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function backupCard() {
  const row = (act, ic, label, sub, cls = '') => `<button class="gn ${cls}" data-act="${act}"><span class="st" style="background:var(--track)">${icon(ic)}</span><span class="bk"><b>${label}</b><small>${sub}</small></span></button>`;
  const card = (title, rows) => `<section class="card">
        <div class="card-h"><h3>${title}</h3></div>
        <div class="actions-list backup-list">${rows}</div>
      </section>`;
  return card('Maintenance', row('refresh-page', 'refresh', 'Refresh the dashboard', 'Reloads the page with the latest version · keeps your settings')
      + row('check-open', 'check', 'Check this display', 'Looks for settings that point at what’s gone · changes nothing by itself'))
    + card('Backup', row('export-open', 'download', 'Export settings', 'Saves this display’s settings to a file')
      + row('import-open', 'upload', 'Import settings', 'Replaces this display’s settings with a saved file'))
    + card('Reset', row('reset-ask', 'alert', 'Reset to factory settings', 'Erases this display’s settings and starts setup again', 'danger'));
}

/** Item 180: what Check this display found. Item 216 (#72): every item is listed, so nothing is removed unseen; a long list scrolls inside its row. */
export function checkSheet(lines) {
  const row = l => `<div class="chk-row" data-kind="${l.kind}"><span class="chk-ic">${icon(l.kind === 'fix' ? 'alert' : 'info')}</span><div class="chk-t"><b>${esc(l.title)}</b><small>${esc(l.detail)}</small>
      ${l.items?.length ? `<ul class="chk-items">${l.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>
      ${l.id === 'gone' ? '<button class="chip" data-act="check-fix">Remove missing</button>' : l.section ? `<button class="chip" data-act="set-open" data-v="${esc(l.section)}">Open</button>` : ''}</div>`;
  const fixes = lines.filter(l => l.kind === 'fix').length;
  return `${backupHead('check', 'Check this display', lines.length ? `${counted(fixes, 'thing')} to fix${lines.length > fixes ? ` · ${counted(lines.length - fixes, 'note')}` : ''}` : 'All good')}
    ${lines.length ? `<div class="chk-list">${lines.map(row).join('')}</div>` : `<div class="empty">${icon('check')}<div>Nothing to fix · every setting points at something Home Assistant has</div></div>`}
    <div class="sheet-actions"><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}

export const CHECK_CSS = `
#sheet-root .chk-list{display:flex;flex-direction:column;gap:8px}
#sheet-root .chk-row{display:flex;align-items:flex-start;gap:12px;padding:12px;border-radius:14px;background:var(--track)}
#sheet-root .chk-ic svg.i{width:22px;height:22px;color:var(--warn)}#sheet-root .chk-row[data-kind=warn] .chk-ic svg.i{color:var(--ink2)}
#sheet-root .chk-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}#sheet-root .chk-t small{color:var(--ink2)}
#sheet-root .chk-items{margin:6px 0 0;padding-left:18px;color:var(--ink2);font-size:13px;overflow-wrap:anywhere;max-height:240px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
#sheet-root .chk-row .chip{flex:none}
`;

/** The two reset prompts. They never depend on Settings → Security → Confirm sensitive security actions. */
export function resetSheet(s) {
  return s.step === 2
    ? `${backupHead('alert', 'Erase this device’s settings?', '', true)}
    <p class="fix">This permanently erases this device’s PG Dash customizations, including its theme, favorites, names, order and hidden items. It can’t be undone, and you’ll need to go through first-run setup again. Home Assistant and your other displays aren’t changed.</p>
    <div class="sheet-actions" data-key="reset-2"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn danger" data-act="reset-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Resetting…' : 'Reset Dashboard'}</button></div>`
    : `${backupHead('alert', 'Are you sure?', 'This resets PG Dash on this device to its factory settings.', true)}
    <p class="fix">To keep a copy of how it’s set up now, cancel and choose Export settings first.</p>
    <div class="sheet-actions" data-key="reset-1"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="reset-next">Continue</button></div>`;
}

/** `can`: {save, share, secure} says what this browser can do with a file (secure: false on a plain http:// address, GitHub #48). */
export function exportSheet(s, {displays, own, can}) {
  const list = Object.values(displays).sort((a, b) => (b.id === own) - (a.id === own) || a.name.localeCompare(b.name));
  return `${backupHead('download', 'Export settings', 'Theme, rooms, names, order, hidden items, favorites and pages')}
    ${list.length > 1 ? `<div class="set-row"><div><b>Display</b><span>Any display that uses this Home Assistant account</span></div><select class="field" data-export-id aria-label="Display to export">${list.map(p => `<option value="${esc(p.id)}" ${p.id === s.id ? 'selected' : ''}>${esc(p.name)}${p.id === own ? ' (this one)' : ''}</option>`).join('')}</select></div>` : ''}
    <p class="fix">The file lists names of your rooms, devices and people. It has no passwords, PINs or sign-in details.</p>
    ${can.save ? '' : `<p class="fix"><b>This display’s kiosk app can’t save files from a page.</b> Open PG Dash on a phone or computer with the same Home Assistant account, and export this display from there. Or copy the settings as text here.</p>`}
    ${s.tried && !can.secure ? `<p class="fix" data-key="export-http"><b>Nothing downloaded?</b> On an http:// address, Chrome can block files a page makes. Open the file in a new tab and save it from there, copy the settings as text, or open Home Assistant over https.</p><div class="sheet-actions"><button class="btn" data-act="export-tab">Open in a new tab</button></div>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="export-copy">Copy as text</button>${can.share ? '<button class="btn" data-act="export-share">Share</button>' : ''}${can.save ? `<button class="btn primary" data-act="export-save">${icon('download')}Save file</button>` : ''}</div>`;
}

const SETTING_WORDS = {dock: 'dock position (upright)', dockWide: 'dock position (landscape)', dockPhone: 'dock position (phone)', dockPhoneWide: 'dock position (phone, landscape)', defaultPage: 'default page', idleHome: 'return time', popupClose: 'popup close time', skin: 'theme', theme: 'mode', accent: 'accent', tint: 'background', alarm: 'alarm clock', alarmPanel: 'alarm panel', person: 'primary user', layout: 'layout', motion: 'background motion'};

/** Choosing a file, then what it would change. `plan` is planImport()'s answer for the file in `s.file`; `skins` and `layouts` name the themes and layouts. */
export function importSheet(s, {m, p, plan, skins, layouts}) {
  if (!s.file) return `${backupHead('upload', 'Import settings', 'From a file exported on this or another device')}
    <p class="fix">Importing <b>replaces this display’s own customization</b>. You’ll see what’s in the file before anything changes.</p>
    <p class="fix">If this device can’t open the file, open it on another device, copy its text, and choose <b>Paste text</b>.</p>
    ${s.error ? `<div class="alert bad import-error" role="alert"><span class="ic">${icon('alert')}</span><div><b>${esc(s.error)}</b><span>Your current settings haven’t changed.</span></div></div>` : ''}
    ${s.paste ? `<textarea class="field import-text" data-import-text placeholder="Paste the copied settings here" aria-label="Settings as text" spellcheck="false" autocomplete="off"></textarea>` : ''}
    <div class="sheet-actions"><button class="btn ${s.paste ? 'primary' : ''}" data-act="${s.paste ? 'import-text' : 'import-paste'}">${s.paste ? 'Use this text' : 'Paste text'}</button><button class="btn ${s.paste ? '' : 'primary'}" data-act="import-file">${icon('upload')}Choose file</button></div>`;
  const d = s.file.device, q = plan.profile, hiddenCount = Object.values(q.hidden).reduce((n, ids) => n + ids.length, 0);
  const z = sizeInfo(d.os, d.deviceSize), from = [OS_NAMES[d.os], TYPE_NAMES[d.deviceType], z?.label].filter(Boolean).join(' · ');
  const notes = [
    plan.missing ? `${counted(plan.missing, 'item isn’t', 'items aren’t')} in this Home Assistant and will be left out.` : '',
    plan.unsupported.length ? `Not available in this version, so this display keeps its own: ${plan.unsupported.map(k => SETTING_WORDS[k]).join(', ')}.` : '',
    p.confirmSecurity && !q.confirmSecurity ? 'Confirmations are off in this file: unlocking and opening won’t ask “Are you sure?”.' : '',
  ].filter(Boolean);
  const row = (a, b) => `<div><span>${a}</span><b>${esc(b)}</b></div>`;
  return `${backupHead('upload', `Import “${esc(s.file.settings.name || 'these settings')}”?`, esc([from, fileDate(s.file.exportedAt)].filter(Boolean).join(' · ')))}
    <div class="import-sum">
      ${row('Theme', skins[q.skin]?.[0] || q.skin)}${row('Home room', m.rooms[q.room]?.name || 'None')}
      ${row('Favorites', String(q.shortcuts.length))}${row('Renamed items', String(Object.keys(q.aliases).length))}${row('Hidden items', String(hiddenCount))}${row('Pages', String(q.services.length + 1))}
    </div>
    ${notes.map(n => `<p class="hint import-note">${icon('alert')}<span>${n}</span></p>`).join('')}
    ${d.layout ? `<div class="set-row"><div><b>Layout and motion</b><span>${s.fit ? `From the file: ${layouts[d.layout] || 'Auto'}${d.animations === false ? ', animations off' : ''}` : `This display keeps its own: ${layouts[p.layout] || 'Auto'}`}</span></div>
      <div class="seg" role="group" aria-label="Layout and motion"><button data-act="import-fit" data-v="" aria-pressed="${!s.fit}">Keep</button><button data-act="import-fit" data-v="1" aria-pressed="${!!s.fit}">Use file’s</button></div></div>` : ''}
    <p class="fix"><b>This replaces this display’s own customization.</b> Its system, device type and size stay as they are.</p>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="import-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Importing…' : 'Import'}</button></div>`;
}
