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
  return card('Refresh', row('refresh-page', 'refresh', 'Refresh Dashboard', 'Reloads the page with the latest version · keeps your settings'))
    + card('Backup', row('export-open', 'download', 'Export Dashboard Settings', 'Saves this display’s settings to a file')
      + row('import-open', 'upload', 'Import Dashboard Settings', 'Replaces this display’s settings with a saved file'))
    + card('Reset', row('reset-ask', 'alert', 'Reset Dashboard to Factory Settings', 'Erases this display’s settings and starts setup again', 'danger'));
}

/** The two reset prompts. They never depend on Settings → Security → Confirm sensitive security actions. */
export function resetSheet(s) {
  return s.step === 2
    ? `${backupHead('alert', 'Erase this device’s settings?', '', true)}
    <p class="fix">This permanently erases this device’s PG Dash customizations, including its theme, shortcuts, names, order and hidden items. It can’t be undone, and you’ll need to go through first-run setup again. Home Assistant and your other displays aren’t changed.</p>
    <div class="sheet-actions" data-key="reset-2"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn danger" data-act="reset-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Resetting…' : 'Reset Dashboard'}</button></div>`
    : `${backupHead('alert', 'Are you sure?', 'This resets PG Dash on this device to its factory settings.', true)}
    <p class="fix">To keep a copy of how it’s set up now, cancel and choose Export Dashboard Settings first.</p>
    <div class="sheet-actions" data-key="reset-1"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="reset-next">Continue</button></div>`;
}

/** `can`: {save, share} says what this browser can do with a file. */
export function exportSheet(s, {displays, own, can}) {
  const list = Object.values(displays).sort((a, b) => (b.id === own) - (a.id === own) || a.name.localeCompare(b.name));
  return `${backupHead('download', 'Export Dashboard Settings', 'Theme, rooms, names, order, hidden items, shortcuts and pages')}
    ${list.length > 1 ? `<div class="set-row"><div><b>Display</b><span>Any display that uses this Home Assistant account</span></div><select class="field" data-export-id aria-label="Display to export">${list.map(p => `<option value="${esc(p.id)}" ${p.id === s.id ? 'selected' : ''}>${esc(p.name)}${p.id === own ? ' (this one)' : ''}</option>`).join('')}</select></div>` : ''}
    <p class="fix">The file lists names of your rooms, devices and people. It has no passwords, PINs or sign-in details.</p>
    ${can.save ? '' : `<p class="fix"><b>This display’s kiosk app can’t save files from a page.</b> Open PG Dash on a phone or computer with the same Home Assistant account, and export this display from there. Or copy the settings as text here.</p>`}
    <div class="sheet-actions"><button class="btn" data-act="export-copy">Copy as text</button>${can.share ? '<button class="btn" data-act="export-share">Share</button>' : ''}${can.save ? `<button class="btn primary" data-act="export-save">${icon('download')}Save file</button>` : ''}</div>`;
}

const SETTING_WORDS = {dock: 'navigation position (upright)', dockWide: 'navigation position (landscape)', dockPhone: 'navigation position (phone)', dockPhoneWide: 'navigation position (phone, landscape)', defaultPage: 'default page', idleHome: 'return time', skin: 'theme', theme: 'mode', accent: 'accent', tint: 'background', alarm: 'alarm clock', alarmPanel: 'alarm panel', person: 'primary user', layout: 'layout', motion: 'background motion'};

/** Choosing a file, then what it would change. `plan` is planImport()'s answer for the file in `s.file`; `skins` and `layouts` name the themes and layouts. */
export function importSheet(s, {m, p, plan, skins, layouts}) {
  if (!s.file) return `${backupHead('upload', 'Import Dashboard Settings', 'From a file exported on this or another device')}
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
      ${row('Shortcuts', String(q.shortcuts.length))}${row('Renamed items', String(Object.keys(q.aliases).length))}${row('Hidden items', String(hiddenCount))}${row('Pages', String(q.services.length + 1))}
    </div>
    ${notes.map(n => `<p class="hint import-note">${icon('alert')}<span>${n}</span></p>`).join('')}
    ${d.layout ? `<div class="set-row"><div><b>Layout and motion</b><span>${s.fit ? `From the file: ${layouts[d.layout] || 'Auto'}${d.animations === false ? ', animations off' : ''}` : `This display keeps its own: ${layouts[p.layout] || 'Auto'}`}</span></div>
      <div class="seg" role="group" aria-label="Layout and motion"><button data-act="import-fit" data-v="" aria-pressed="${!s.fit}">Keep</button><button data-act="import-fit" data-v="1" aria-pressed="${!!s.fit}">Use file’s</button></div></div>` : ''}
    <p class="fix"><b>This replaces this display’s own customization.</b> Its system, device type and size stay as they are.</p>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="import-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Importing…' : 'Import'}</button></div>`;
}
