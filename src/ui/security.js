// Security: camera snapshots, the alarm panel, locks, garage doors, outside doors, inside doors and safety sensors.
// An offline lock or door is "unknown", never "locked" or "closed".
import {timeText} from '../core/time.js';
import {icon} from './icons.js';
import {esc} from './html.js';
import {alarmModes} from '../core/actions.js';
import {arranged} from '../core/arrange.js';
import {securityLists} from '../core/quick.js';
import {itemBits, sectionAttr} from './arrange.js';

const ALARM_TEXT = {disarmed: 'Disarmed', armed_home: 'Armed home', armed_away: 'Armed away', armed_night: 'Armed night', armed_vacation: 'Armed vacation',
  arming: 'Arming…', pending: 'Entry delay', triggered: 'Triggered!', disarming: 'Disarming…'};
// How long something has been open: "just now", "12 min", "2 h 5 min", "3 d".
export const ago = (t, now) => {
  const mins = Math.max(0, Math.floor((now - t) / 6e4));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min`;
  if (mins < 1440) return `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  return `${Math.floor(mins / 1440)} d`;
};

function camTile(e, ctx) {
  const {hassUrl, now, camTick} = ctx, b = itemBits(ctx, 'cameras', e.id);
  const src = e.picture ? `${hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${camTick}` : '';
  return `<button class="cam${b.cls}" ${b.on ? '' : `data-act="more" data-id="${esc(e.id)}"`} ${b.attrs} data-key="cam-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
    <span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
    <span class="ts">${timeText(now, ctx.use24)}</span>
    <span class="lbl">${esc(e.name)}<small>Tap for live video</small></span></button>`;
}

// Each row takes `b` = itemBits(): hold for the menu, or a grip to drag while its section is arranged.
const rowOpen = (cls, e, b, key) => `<div class="lockrow ${cls}${b.cls}" ${b.attrs} data-key="${key}-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}`;
const rowEnd = (b, buttons) => `${b.on ? b.grip : buttons}</div>`;

function lockRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Offline · can't confirm it's locked</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  if (e.jammed) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Jammed · check the door</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  const busy = e.state === 'locking' || e.state === 'unlocking';
  return `${rowOpen(`${e.locked ? 'ok' : 'bad'} ${busy ? 'busy' : ''}`, e, b, 'lr')}<span class="ic">${icon(e.locked ? 'lock' : 'unlock')}</span>
    <div><b>${esc(e.fullName)}</b><span>${busy ? (e.state === 'locking' ? 'Locking…' : 'Unlocking…') : e.locked ? 'Locked' : 'Unlocked'}</span></div>
    ${rowEnd(b, `<button class="chip ${e.locked ? '' : 'accent'}" data-act="${e.locked ? 'ask-unlock' : 'lock'}" data-id="${esc(e.id)}">${e.locked ? 'Unlock' : 'Lock'}</button>`)}`;
}

function garageRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'gr')}<span class="ic">${icon('garage')}</span><div><b>${esc(e.fullName)}</b><span>Offline · can't confirm it's closed</span></div>${rowEnd(b, '')}`;
  const open = e.state !== 'closed', moving = e.state === 'opening' || e.state === 'closing';
  return `${rowOpen(`${open ? 'bad' : 'ok'} ${moving ? 'busy' : ''}`, e, b, 'gr')}<span class="ic">${icon('garage')}</span>
    <div><b>${esc(e.fullName)}</b><span>${moving ? (e.state === 'opening' ? 'Opening…' : 'Closing…') : open ? 'Open' : 'Closed'}</span></div>
    ${rowEnd(b, `<button class="chip ${open ? 'accent' : ''}" data-act="${open ? 'garage-close' : 'ask-garage-open'}" data-id="${esc(e.id)}">${open ? 'Close' : 'Open'}</button>`)}`;
}

// Doors and windows: closed is a shut door in green; open is an open door in amber (inside) or red (outside, a way
// into the house) with how long it's been open; offline is gray and never reads as closed.
export function openingRow(e, now, b) {
  const inside = e.where === 'inside', open = e.available && e.open;
  const cls = !e.available ? `unknown${inside ? '' : ' bad'}` : open ? `open${inside ? '' : ' bad'}` : 'ok';
  const ic = e.where === 'window' ? 'window' : open ? 'dooropen' : 'door';
  const state = !e.available ? "Offline · can't confirm it's closed" : open ? 'Open' : 'Closed';
  const since = open && e.since ? `<span class="open-for" title="Open for ${ago(e.since, now)}">${ago(e.since, now)}</span>` : '';
  return `${rowOpen(`opening ${cls}${inside ? ' inside' : ''}`, e, b, 'op')}<span class="ic">${icon(ic)}</span>
    <div><b>${esc(e.name)}</b><span>${state}</span></div>${rowEnd(b, since)}`;
}

/** A Security list as this display arranges it: `section`'s ids in order, each rendered by `row(e, bits)`. */
function secList(ctx, section, ids, row) {
  const shown = arranged(ctx.p, section, ids);
  return shown.length ? `<div class="locks" ${sectionAttr(section)}>${shown.map(id => row(ctx.m.entities[id], itemBits(ctx, section, id, {grip: true}))).join('')}</div>` : '';
}

export function renderSecurity(ctx) {
  const {m, issues, now} = ctx;
  const E = id => m.entities[id];
  const cams = arranged(ctx.p, 'cameras', m.cameras.filter(id => E(id)?.available)).map(E);
  // The alarm panel only when this display has chosen one in Settings (Security → Alarm panel).
  const panel = ctx.p.alarmPanel && m.alarmPanels.includes(ctx.p.alarmPanel) ? E(ctx.p.alarmPanel) : null;
  const {locks: lockIds, outside, inside, safety} = securityLists(m), locks = lockIds.filter(id => E(id).kind === 'lock');
  const insideShown = arranged(ctx.p, 'doors-in', inside).map(E);
  const lockRows = secList(ctx, 'locks', lockIds, (e, b) => (e.kind === 'lock' ? lockRow(e, b) : garageRow(e, b)));
  const outRows = secList(ctx, 'doors-out', outside, (e, b) => openingRow(e, now, b));
  const safeRows = secList(ctx, 'safety', safety, (e, b) => `${rowOpen(e.alarm || !e.available ? 'bad' : 'ok', e, b, 'sf')}<span class="ic">${icon(e.alarm ? 'alert' : 'check')}</span><div><b>${esc(e.fullName)}</b><span>${!e.available ? 'Offline' : e.alarm ? 'Detected!' : 'Clear'}</span></div>${rowEnd(b, '')}`);
  const real = issues.filter(i => !i.key.startsWith('common'));
  const insideOpenCount = insideShown.filter(o => o.open).length;
  const modes = panel ? alarmModes(panel) : [];
  const hero = `<div class="sec-hero"><span class="shield ${real.length ? 'warn' : 'ok'}">${icon(real.length ? 'shieldalert' : 'shield')}</span>
    <div><h2>${real.length ? `${real.length} need${real.length === 1 ? 's' : ''} attention` : 'All secure'}</h2><span>${panel ? `${esc(panel.fullName)} · ${esc(ALARM_TEXT[panel.state] || panel.state)}` : `${locks.length} lock${locks.length === 1 ? '' : 's'} · ${outside.length} outside door${outside.length === 1 ? '' : 's'}`}</span></div></div>`;
  const panelCtl = panel && panel.available && modes.length > 1
    ? `<div class="seg alarmseg">${modes.map(([st, label]) => `<button data-act="ask-alarm" data-id="${esc(panel.id)}" data-v="${st}" aria-pressed="${panel.state === st}">${esc(label)}</button>`).join('')}</div>` : '';
  const list = `<section class="card scroll" data-key="sec-list">${hero}${panelCtl}
    ${real.length ? `<div class="status" style="margin-bottom:6px">${real.map(i => `<div class="alert ${i.severity}" data-key="si-${esc(i.key)}"><span class="ic">${icon(i.severity === 'bad' ? 'shieldalert' : 'alert')}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div></div>`).join('')}</div>` : ''}
    ${lockRows ? `<div class="sect-t">Locks &amp; garage</div>${lockRows}` : ''}
    ${outRows ? `<div class="sect-t">Outside doors &amp; windows</div>${outRows}` : ''}
    ${insideShown.length ? `<div class="sect-t sect-count">Inside doors${insideOpenCount ? ` <span>${insideOpenCount} open</span>` : ''}</div>${secList(ctx, 'doors-in', inside, (e, b) => openingRow(e, now, b))}` : ''}
    ${safeRows ? `<div class="sect-t">Smoke, CO &amp; leaks</div>${safeRows}` : ''}
  </section>`;
  return `<div class="view" data-key="security"><div class="page-h"><h1>Security</h1><span class="sub">${real.length ? `${real.length} item${real.length > 1 ? 's need' : ' needs'} attention` : 'Everything is secure'}</span></div>
    <div class="security ${cams.length ? '' : 'nocams'}">${cams.length ? `<div class="cams" data-n="${Math.min(cams.length, 5)}" ${sectionAttr('cameras')}>${cams.slice(0, 5).map(e => camTile(e, ctx)).join('')}</div>` : ''}${list}</div></div>`;
}
