// Security: camera snapshots, the alarm panel, locks, garage doors, outside doors, inside doors and safety sensors.
// An offline lock or door is "unknown", never "locked" or "closed".
import {icon} from './icons.js';
import {esc} from './html.js';
import {alarmModes} from '../core/actions.js';
import {arranged, isHidden} from '../core/arrange.js';
import {securityLists} from '../core/quick.js';
import {lockSettling} from '../core/issues.js';
import {stateKind} from '../core/statehistory.js';
import {itemBits, sectionAttr} from './arrange.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid, cardRuns} from './pagegrid.js';
import {protectPlan, planLine, SKIP_TEXT, customMode, customPlan, protectStatus} from '../core/protect.js';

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

/** Home Assistant's card for a camera's live video: picture-entity with camera_view live. Name and state are off (the tile
 * shows its own), and taps reach the tile underneath. Its plain picture card ignores camera_view and draws nothing. */
// `fill`: a tile's live picture is cropped to fill it, as its snapshot is (3.1.0), with HA's fit_mode; the popup shows all of it.
export const liveCameraCard = (id, fill = false) => ({type: 'picture-entity', entity: id, camera_view: 'live', show_name: false, show_state: false, tap_action: {action: 'none'}, hold_action: {action: 'none'}, ...(fill ? {fit_mode: 'cover'} : {})});

function camTile(e, ctx) {
  const {hassUrl, camTick} = ctx, b = itemBits(ctx, 'cameras', e.id);
  const live = (ctx.p.liveCameras || []).includes(e.id);
  const src = e.picture ? `${hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${camTick}` : '';
  return `<button class="cam${b.cls}" ${b.on ? '' : `data-act="cam-open" data-id="${esc(e.id)}"`} ${b.attrs} data-key="cam-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
    <span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
    ${live ? `<span class="cam-stream" data-camera-stream="${esc(e.id)}" data-keep></span>` : ''}
    ${live ? '<span class="ts live"><i></i>LIVE</span>' : ''}
    <span class="lbl">${esc(e.name)}</span></button>`;
}

// Each row takes `b` = itemBits(): hold for the menu, or a grip to drag while its section is arranged.
// A tap anywhere on a row but its buttons opens the device's history (statehistory.js); not while arranging.
const rowOpen = (cls, e, b, key) => `<div class="lockrow ${cls}${b.cls}" ${b.on ? '' : `data-act="state-history" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(`${e.fullName || e.name}: history`)}"`} ${b.attrs} data-key="${key}-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}`;
const rowEnd = (b, buttons) => `${b.on ? b.grip : buttons}</div>`;

function lockRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Offline · can’t confirm it’s locked</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  if (e.jammed) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Jammed · check the door</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  const busy = e.state === 'locking' || e.state === 'unlocking';
  return `${rowOpen(`${e.locked ? 'ok' : 'bad'} ${busy ? 'busy' : ''}`, e, b, 'lr')}<span class="ic">${icon(e.locked ? 'lock' : 'unlock')}</span>
    <div><b>${esc(e.fullName)}</b><span>${busy ? (e.state === 'locking' ? 'Locking…' : 'Unlocking…') : e.locked ? 'Locked' : 'Unlocked'}</span></div>
    ${rowEnd(b, `<button class="chip ${e.locked ? '' : 'accent'}" data-act="${e.locked ? 'ask-unlock' : 'lock'}" data-id="${esc(e.id)}">${e.locked ? 'Unlock' : 'Lock'}</button>`)}`;
}

/** GitHub #62: Close all under the Shutters list, while two or more of those it shows are open. Only ever closes, like the rows. */
export function openShutters(ctx, ids) {
  return arranged(ctx.p, 'shutters', ids).map(id => ctx.m.entities[id]).filter(e => e?.available && !['closed', 'closing'].includes(e.state));
}
function closeAllShutters(ctx, ids) {
  const n = openShutters(ctx, ids).length;
  return n > 1 && !ctx.arrange ? `<button class="chip sec-all" data-act="shutters-close-all">${icon('shutter')}Close all ${n}</button>` : '';
}

/** 183: a shutter, with how far it's open; Close when it's open, else its popup. */
function shutterRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'sh')}<span class="ic">${icon('shutter')}</span><div><b>${esc(e.fullName)}</b><span>Offline</span></div>${rowEnd(b, '')}`;
  const open = e.state !== 'closed', moving = e.state === 'opening' || e.state === 'closing', pct = e.position;
  const word = moving ? (e.state === 'opening' ? 'Opening…' : 'Closing…') : !open ? 'Closed' : pct != null && pct < 100 ? `${pct}% open` : 'Open';
  return `${rowOpen(`${open ? 'warn' : 'ok'} ${moving ? 'busy' : ''}`, e, b, 'sh')}<span class="ic">${icon('shutter')}</span>
    <div><b>${esc(e.fullName)}</b><span>${word}</span></div>
    ${rowEnd(b, `<button class="chip ${open ? 'accent' : ''}" data-act="${open ? 'shutter-close' : 'shutter-open'}" data-id="${esc(e.id)}">${open ? 'Close' : 'Adjust'}</button>`)}`;
}

function garageRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'gr')}<span class="ic">${icon('garage')}</span><div><b>${esc(e.fullName)}</b><span>Offline · can’t confirm it’s closed</span></div>${rowEnd(b, '')}`;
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
  const state = !e.available ? "Offline · can’t confirm it’s closed" : open ? 'Open' : 'Closed';
  const since = open && e.since ? `<span class="open-for" title="Open for ${ago(e.since, now)}">${ago(e.since, now)}</span>` : '';
  return `${rowOpen(`opening ${cls}${inside ? ' inside' : ''}`, e, b, 'op')}<span class="ic">${icon(ic)}</span>
    <div><b>${esc(e.name)}</b><span>${state}</span></div>${rowEnd(b, since)}`;
}

/** A Security list as this display arranges it: `section`'s ids in order, each rendered by `row(e, bits)`. */
function secList(ctx, section, ids, row) {
  const shown = arranged(ctx.p, section, ids);
  if ((ctx.p.secFold || []).includes(section)) return shown.length ? ' ' : '';   // folded: only its title shows
  return shown.length ? `<div class="locks" ${sectionAttr(section)}>${shown.map(id => row(ctx.m.entities[id], itemBits(ctx, section, id, {grip: true}))).join('')}</div>` : '';
}

/**
 * A list's title, which folds it (issue 11: the alarm, locks and garage at hand, the rest out of the way). Folded, it says how many
 * there are and how many need a look: unlocked, open, offline or detected.
 */
function foldTitle(ctx, sec, label, ids, needs) {
  const open = !(ctx.p.secFold || []).includes(sec), E = id => ctx.m.entities[id], shown = arranged(ctx.p, sec, ids).map(E), bad = shown.filter(needs).length;
  const tag = bad ? ` <span>${bad} ${sec === 'safety' ? 'alert' : sec === 'locks' ? 'not secure' : 'open'}</span>` : open ? '' : '<span class="n">All clear</span>';
  return `<button class="sect-t sect-count sec-fold" data-act="sec-fold" data-v="${sec}" aria-expanded="${open}"><b>${label}${open ? '' : `<span class="n">${shown.length}</span>`}</b><i>${tag}${icon(open ? 'up' : 'down')}</i></button>`;
}

const CAMS = 'card.cameras';
/** Security status (the shield, the alarm panel and what needs attention) can be hidden on a display (item 59): it's kept in `hidden.security`. */
export const SEC_CARDS = 'security', SUMMARY = 'card.summary';
const summaryShown = p => !isHidden(p, SEC_CARDS, SUMMARY);
const shownCameras = ({m, p}) => arranged(p, 'cameras', m.cameras.filter(id => m.entities[id]?.available)).map(id => m.entities[id]);

/** Security's blocks: the cameras, the summary (with the alarm panel and what needs attention), and each list that has something in it. */
export function securityBlocks(ctx) {
  const {m, p, layout} = ctx, {locks, outside, inside, safety, shutters} = securityLists(m), cams = shownCameras(ctx).length ? [CAMS] : [];
  const lists = [...(summaryShown(p) ? [SUMMARY] : []), ...[['locks', locks], ['shutters', shutters], ['doors-out', outside], ['doors-in', inside], ['safety', safety]].filter(([sec, ids]) => !isHidden(p, SEC_CARDS, `card.${sec.replace('-', '_')}`) && arranged(p, sec, ids).length).map(([sec]) => `card.${sec}`)];
  return {items: {[CAMS]: {name: 'Cameras', icon: 'camera', weight: 1.55}, [SUMMARY]: {name: 'Security status', icon: 'shield', sec: SEC_CARDS}, 'card.locks': {name: 'Locks & garage', icon: 'lock', sec: SEC_CARDS}, 'card.shutters': {name: 'Shutters', icon: 'shutter', sec: SEC_CARDS}, 'card.doors-out': {name: 'Outside doors & windows', icon: 'door', sec: SEC_CARDS, hide: 'card.doors_out'},
    'card.doors-in': {name: 'Inside doors', icon: 'dooropen', sec: SEC_CARDS, hide: 'card.doors_in'}, 'card.safety': {name: 'Smoke, CO & leaks', icon: 'flame', sec: SEC_CARDS}},
  std: isStacked(layout?.name) ? [[...cams, ...lists]] : padColumns([cams, lists].filter(c => c.length), layout?.name === 'wide' ? 3 : 2)};
}

// Needs attention (3.1.0): a row that says Tap to lock or Tap to close does it (Home's Lock and Close chips' 'fix'); the rest open the device's history.
function attnAct(i, m) {
  if (i.action === 'lock' || i.action === 'close') return `data-act="fix" data-issue="${esc(i.key)}" role="button" tabindex="0"`;
  const e = m.entities[i.entities?.[0]];
  return e && stateKind(e) ? `data-act="state-history" data-id="${esc(e.id)}" role="button" tabindex="0"` : '';
}

export function renderSecurity(ctx) {
  const {m, issues, now} = ctx;
  const E = id => m.entities[id];
  const cams = shownCameras(ctx);
  // The alarm panel only when this display has chosen one in Settings (Security → Alarm panel).
  const panel = ctx.p.alarmPanel && m.alarmPanels.includes(ctx.p.alarmPanel) ? E(ctx.p.alarmPanel) : null;
  const {locks: lockIds, outside, inside, safety, shutters} = securityLists(m), locks = lockIds.filter(id => E(id).kind === 'lock');
  const insideShown = arranged(ctx.p, 'doors-in', inside).map(E);
  const lockRows = secList(ctx, 'locks', lockIds, (e, b) => (e.kind === 'lock' ? lockRow(e, b) : garageRow(e, b)));
  const outRows = secList(ctx, 'doors-out', outside, (e, b) => openingRow(e, now, b));
  const shutRows = secList(ctx, 'shutters', shutters, (e, b) => shutterRow(e, b));
  const safeRows = secList(ctx, 'safety', safety, (e, b) => `${rowOpen(e.alarm || !e.available ? 'bad' : 'ok', e, b, 'sf')}<span class="ic">${icon(e.alarm ? 'alert' : 'check')}</span><div><b>${esc(e.fullName)}</b><span>${!e.available ? 'Offline' : e.alarm ? 'Detected!' : 'Clear'}</span></div>${rowEnd(b, '')}`);
  const real = issues.filter(i => !i.key.startsWith('common'));
  const modes = panel ? alarmModes(panel) : [];
  const sumOpen = !(ctx.p.secFold || []).includes('summary');
  const hero = `<div class="sec-hero"><span class="shield ${real.length ? 'warn' : 'ok'}">${icon(real.length ? 'shieldalert' : 'shield')}</span>
    <div><h2>${real.length ? `${real.length} need${real.length === 1 ? 's' : ''} attention` : lockSettling(ctx.m) || 'All secure'}</h2><span>${panel ? `${esc(panel.fullName)} · ${esc(ALARM_TEXT[panel.state] || panel.state)}` : `${locks.length} lock${locks.length === 1 ? '' : 's'} · ${outside.length} outside door${outside.length === 1 ? '' : 's'}`}</span></div>
    <button class="iconbtn sec-hfold" data-act="sec-fold" data-v="summary" aria-expanded="${sumOpen}" aria-label="${sumOpen ? 'Collapse' : 'Expand'} security status">${icon(sumOpen ? 'up' : 'down')}</button></div>`;
  const panelCtl = panel && panel.available && modes.length > 1
    ? `<div class="seg alarmseg">${modes.map(([st, label]) => `<button data-act="ask-alarm" data-id="${esc(panel.id)}" data-v="${st}" aria-pressed="${panel.state === st}">${esc(label)}</button>`).join('')}</div>` : '';
  // Protect This House (3.1.0): only while something this display chose would lock, close or arm. Always asks first.
  const protect = customMode(ctx.p) ? customProtectButton(ctx) : (ctx.states ? protectPlan(m, ctx.p, ctx.states).go.length : 0)
    ? `<button class="btn primary sec-protect" data-act="protect-ask" data-key="sec-protect">${icon('shield')}Protect This House</button>` : '';
  const parts = {
    [SUMMARY]: !summaryShown(ctx.p) ? '' : !sumOpen ? hero : `${hero}${protect}${panelCtl}
    ${real.length ? `<div class="status" style="margin-bottom:6px">${real.map(i => `<div class="alert ${i.severity}" ${attnAct(i, m)} data-key="si-${esc(i.key)}"><span class="ic">${icon(i.severity === 'bad' ? 'shieldalert' : 'alert')}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div></div>`).join('')}</div>` : ''}`,
    'card.locks': lockRows ? `${foldTitle(ctx, 'locks', 'Locks &amp; garage', lockIds, e => !e.available || e.jammed || (e.kind === 'lock' ? !e.locked : e.state !== 'closed'))}${lockRows.trim()}` : '',
    'card.shutters': shutRows ? `${foldTitle(ctx, 'shutters', 'Shutters', shutters, e => !e.available || e.state !== 'closed')}${shutRows.trim()}${shutRows.trim() ? closeAllShutters(ctx, shutters) : ''}` : '',
    'card.doors-out': outRows ? `${foldTitle(ctx, 'doors-out', 'Outside doors &amp; windows', outside, e => !e.available || e.open)}${outRows.trim()}` : '',
    'card.doors-in': insideShown.length ? `${foldTitle(ctx, 'doors-in', 'Inside doors', inside, e => e.available && e.open)}${secList(ctx, 'doors-in', inside, (e, b) => openingRow(e, now, b)).trim()}` : '',
    'card.safety': safeRows ? `${foldTitle(ctx, 'safety', 'Smoke, CO &amp; leaks', safety, e => e.alarm || !e.available)}${safeRows.trim()}` : '',
  };
  // Lists that are neighbors share one card, as they all do in the standard layout.
  const listCards = (ids, key) => { const html = ids.map(id => parts[id]).filter(Boolean); return html.length ? `<section class="card scroll" data-key="${key}">${html.join('\n    ')}</section>` : ''; };
  const blocks = securityBlocks(ctx), shown = blocks.std.flat().filter(id => id !== CAMS);   // without what's hidden whole (3.1.0)
  const only = !!cams.length && !shown.some(id => parts[id]), grid = camGrid(ctx, cams.length, only);
  const cameras = cams.length ? `<div class="cams" data-n="${cams.length > 5 ? 'many' : cams.length}"${grid ? ` data-cols="${grid.cols}" style="--cc:${grid.cols};--cr:${grid.rows}"` : ''} data-key="cams" ${sectionAttr('cameras')}>${cams.map(e => camTile(e, ctx)).join('')}</div>` : '';
  const own = pageGrid(ctx, 'security', blocks, 'security', ids => cardRuns(ids, id => id === CAMS).map(run => (run[0] === CAMS ? cameras : listCards(run, `sec-${run[0].slice(5)}`))).join(''));
  // GitHub #27: with Security status hidden, the header counts only what the lists left on the page show, so a warning is never one the page can't show.
  const listIds = {'card.locks': ['locks', lockIds], 'card.shutters': ['shutters', shutters], 'card.doors-out': ['doors-out', outside], 'card.doors-in': ['doors-in', inside], 'card.safety': ['safety', safety]};
  const seen = summaryShown(ctx.p) ? null : new Set(shown.flatMap(id => (listIds[id] ? arranged(ctx.p, ...listIds[id]) : [])));
  const said = seen ? real.filter(i => (i.entities || []).some(id => seen.has(id))) : real;
  return `<div class="view" data-key="security"><div class="page-h"><h1>Security</h1><span class="sub">${said.length ? `${said.length} item${said.length > 1 ? 's need' : ' needs'} attention` : seen && real.length ? '' : 'Everything is secure'}</span></div>
    ${own || `<div class="security ${cams.length ? (only ? 'onlycams' : '') : 'nocams'}">${cameras}${listCards(shown, 'sec-list')}</div>`}</div>`;
}

/**
 * Protect This House in custom mode (4.1.0): hidden only while the chosen status is known and says protected. While a press waits
 * for it the button says Securing… and can't be pressed again; after a wait with no protected status it says so. When the status
 * isn't known, or the setup isn't finished, the button stays, and says why (it never runs without a way to check).
 */
export function customProtectButton(ctx) {
  const st = protectStatus(ctx.p, ctx.states, ctx.connected !== false), pend = ctx.protectPending, plan = customPlan(ctx.p, ctx.states);
  if (st === 'protected' && !pend) return '';
  const note = t => `<p class="sec-pnote" role="status">${icon('alert')}${esc(t)}</p>`;
  if (pend) return `<button class="btn primary sec-protect" disabled aria-busy="true" data-key="sec-protect">${icon('shield')}Securing…</button>${note('Request sent · waiting for Home Assistant to say the house is protected')}`;
  const why = plan.why || (st === 'unknown' ? 'The protection status isn’t available right now, so PG Dash can’t tell whether the house is protected' : ctx.protectNote === 'unverified' ? 'Not confirmed: the request was sent, but the status still doesn’t say protected' : ctx.protectNote === 'failed' ? 'Home Assistant didn’t run it · try again' : '');
  return `<button class="btn primary sec-protect" ${plan.call ? 'data-act="protect-ask"' : 'disabled'} data-key="sec-protect">${icon('shield')}Protect This House</button>${why ? note(why) : ''}${plan.call ? '' : `<button class="chip sec-pset" data-act="set-open" data-v="security">${icon('settings')}Set up in Settings</button>`}`;
}

/** The question for custom mode: which script or scene runs. Always asked, whatever Confirm sensitive actions says. */
function customProtectSheet(ctx) {
  const plan = customPlan(ctx.p, ctx.states);
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)">${icon('shield')}</span><div><h2>Protect This House?</h2>
      <span>${plan.call ? `Runs ${esc(plan.name)} in Home Assistant. It does what that ${plan.call.domain} does, so make sure nothing is in the way of a closing door.` : esc(plan.why)}</span></div>
      <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button>${plan.call ? `<button class="btn primary" data-act="protect-go">${icon('shield')}Protect</button>` : ''}</div>`;
}

/**
 * Protect This House's question (3.1.0): what it will lock, close and arm, and what it leaves alone and why. It always asks,
 * since it moves garage doors and can arm the alarm; drawn from the states now, so a door closed meanwhile drops off the list.
 */
export function protectSheet(ctx) {
  if (customMode(ctx.p)) return customProtectSheet(ctx);
  const {go, skip} = protectPlan(ctx.m, ctx.p, ctx.states);
  const row = (ic, cls, text, sub = '') => `<div class="lockrow ${cls}"><span class="ic">${icon(ic)}</span><div><b>${esc(text)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`;
  const ic = x => (x.kind === 'cover' ? 'garage' : x.kind === 'alarm' ? 'shield' : x.kind === 'carlock' ? 'car' : 'lock');
  const garage = go.some(x => x.kind === 'cover');
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--accent) 18%,transparent);color:var(--accent)">${icon('shield')}</span><div><h2>Protect This House?</h2>
      <span>${go.length ? `Are you sure?${garage ? ' Make sure nothing is under the garage door.' : ''}` : 'Everything chosen is already secure.'}</span></div>
      <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${go.length ? `<div class="locks protect-list">${go.map(x => row(ic(x), 'ok', planLine(x))).join('')}</div>` : ''}
    ${skip.length ? `<div class="sect-t">Left alone</div><div class="locks protect-list">${skip.map(x => row(ic(x), x.why === 'already' || x.why === 'moving' ? '' : 'bad', x.name, SKIP_TEXT[x.why])).join('')}</div>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button>${go.length ? `<button class="btn primary" data-act="protect-go">${icon('shield')}Protect</button>` : ''}</div>`;
}

/** Columns for 'auto' with the cameras alone on the page (GitHub #21): 4 → 2×2, 6 → 3×2, 9 → 3×3; a portrait screen, two across. */
export function autoCamCols(n, portrait = false) {
  if (n <= 1) return 1;
  if (portrait) return 2;
  return n <= 4 ? 2 : n <= 9 ? 3 : 4;
}
/**
 * The camera grid, when it isn't the standard one: {cols, rows}. A chosen number of columns on any tablet or desktop layout; Automatic
 * only once the cameras have the page to themselves. The tiles keep the camera's 16:9. Mini and phones keep their own grid.
 */
export function camGrid(ctx, n, only) {
  const name = ctx.layout?.name;
  if (!n || !['wide', 'compact', 'portrait'].includes(name)) return null;
  const set = ctx.p.camCols && ctx.p.camCols !== 'auto' ? +ctx.p.camCols : null;
  if (!set && !only) return null;
  const cols = Math.min(n, set || autoCamCols(n, name === 'portrait'));
  return {cols, rows: Math.ceil(n / cols)};
}
