// Alerts: the house status page behind the navigation bell. Smoke, CO and leaks first (never ignorable), then issues
// grouped by room: offline devices, low batteries, a warm fridge or freezer, updates. Repairs, backups and add-on
// updates sit under "Home Assistant". Hold an issue to ignore it on this display; "Ignored issues" brings it back.
// A tap never acts on its own: it opens Home Assistant's own dialog (an update's Install or Skip) or page.
import {icon} from './icons.js';
import {esc} from './html.js';
import {ago} from './security.js';
import {HEALTH_TYPES, TYPE_RANK, SYSTEM_ROOM, describeKey} from '../core/health.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';

const alertsCloseX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const TYPE_ICON = {offline: 'wifioff', battery: 'battery', temp: 'thermo', update: 'download', repair: 'wrench', backup: 'archive'};
/** What a tap does: Home Assistant's page for repairs and backups (admins), else the entity's own dialog. */
const tapAttrs = i => (i.page ? `data-act="ha-page" data-path="${esc(i.page)}"` : i.entity ? `data-act="more" data-id="${esc(i.entity)}"` : '');

// The room is the heading above, so the line says only what's wrong: "Offline · not responding for 3 h".
export function issueLine(i, now) {
  const when = i.type === 'offline' && i.since ? ` for ${ago(i.since, +now)}` : '';
  // PG Dash's own sentences read on from the type ("Offline · not responding"); names such as "Kiosk Satellite" keep their capitals.
  const own = i.type !== 'update' && /^[A-Z][a-z]/.test(i.detail);
  return `${HEALTH_TYPES[i.type]} · ${own ? i.detail.charAt(0).toLowerCase() + i.detail.slice(1) : i.detail}${when}`;
}

function issueRow(i, now) {
  return `<button class="alert hs-row ${i.severity}" ${tapAttrs(i)} data-hold="issue:${esc(i.key)}" data-key="hs-${esc(i.key)}"
      aria-label="${esc(`${i.name}: ${HEALTH_TYPES[i.type]}${i.reading ? `, ${i.reading}` : ''}. Hold for options`)}">
    <span class="ic">${icon(TYPE_ICON[i.type])}</span><div><b>${esc(i.name)}</b><span>${esc(issueLine(i, now))}</span></div>
    ${i.reading ? `<span class="hs-read">${esc(i.reading)}</span>` : ''}</button>`;
}

/**
 * Issues under a heading per room: rooms A–Z, then "Home Assistant" (repairs, backups, add-on updates), then devices
 * with no room. Within a room, offline before low battery, then temperatures and updates.
 */
export function byRoom(list) {
  const rooms = new Map();
  const keyOf = i => (i.room ? `0${i.room}` : i.system ? '1' : '2');
  for (const i of list) { const k = keyOf(i); if (!rooms.has(k)) rooms.set(k, []); rooms.get(k).push(i); }
  return [...rooms].sort(([a], [b]) => a.localeCompare(b))
    .map(([k, items]) => [k[0] === '0' ? k.slice(1) : k === '1' ? SYSTEM_ROOM : 'No room', items.sort((x, y) => TYPE_RANK[x.type] - TYPE_RANK[y.type] || x.name.localeCompare(y.name))]);
}

function issueGroup(title, list, now) {
  // The room in large white type, then "3 issues" in the small section style. Ignored or cleared issues drop out of the count.
  return list.length ? `<div class="hs-room"><h3>${esc(title)}</h3><span class="sect-t">${list.length} issue${list.length === 1 ? '' : 's'}</span></div><div class="hs-list">${list.map(i => issueRow(i, now)).join('')}</div>` : '';
}

const issueBlock = i => (i.room ? 'card.rooms' : i.system ? 'card.system' : 'card.other');

/** Alerts' blocks: issues by room, Home Assistant's own, and devices with no room. Smoke, CO and leaks always stay on top. */
export function alertsBlocks({alerts, layout}) {
  const ids = ['card.rooms', 'card.system', 'card.other'], kind = layout?.name, empty = id => !alerts?.active?.some(i => issueBlock(i) === id);
  return {items: {'card.rooms': {name: 'Rooms', icon: 'grid', empty: empty('card.rooms')}, 'card.system': {name: SYSTEM_ROOM, icon: 'home', empty: empty('card.system')}, 'card.other': {name: 'No room', icon: 'wifioff', empty: empty('card.other')}},
    std: isStacked(kind) ? [ids] : padColumns([ids], kind === 'wide' ? 3 : 2)};
}

export function renderAlerts(ctx) {
  const {alerts, now} = ctx, {safety, active} = alerts, ignoredN = ctx.p.ignored.length;
  const n = alerts.count;
  // 5.1.3: a sensor this display doesn't alert on (257) is still listed, quietly and last, and the bell doesn't count it.
  const quiet = alerts.quiet || [], sRow = (i, q) => `<div class="alert${q ? '' : ' bad'}" data-key="hs-${esc(i.key)}"><span class="ic">${icon('alert')}</span><div><b>${esc(i.title)}</b><span>${esc(q ? `${i.detail} · Not alerting on this display` : i.detail)}</span></div></div>`;
  const safe = safety.length + quiet.length ? `<div class="sect-t">Smoke, CO &amp; leaks</div><div class="status">${safety.map(i => sRow(i, false)).join('')}${quiet.map(i => sRow(i, true)).join('')}</div>` : '';
  const ignoredBtn = `<button class="chip" data-act="show-ignored">${icon('belloff')}Ignored issues${ignoredN ? ` (${ignoredN})` : ''}</button>`;
  const groups = list => byRoom(list).map(([room, l]) => issueGroup(room, l, now)).join('');
  const hint = '<p class="hint hs-hint">Tap an issue to open it in Home Assistant: nothing is installed or changed until you choose there. Hold an issue to ignore it on this display.</p>';
  const body = n ? `${safe}${groups(active)}${hint}`
    : `${safe}<div class="allgood hs-clear"><span class="ic">${icon('check')}</span><div><b>Nothing needs attention</b><div>No offline devices, low batteries, updates or repairs${ignoredN ? `. ${ignoredN} ignored on this display.` : '.'}</div></div></div>`;
  const own = active.length ? pageGrid(ctx, 'alerts', alertsBlocks(ctx), 'issues', (ids, last) => `<section class="card scroll hs-card" data-key="hs-${ids[0].slice(5)}">${ids.map(id => groups(active.filter(i => issueBlock(i) === id))).join('')}${last ? hint : ''}</section>`) : '';
  return `<div class="view alerts-v" data-key="alerts"><div class="page-h"><h1>Alerts</h1><span class="sub">${n ? `${n} need${n === 1 ? 's' : ''} attention` : 'All clear'}</span><span class="end">${ignoredBtn}</span></div>
    ${own ? `${safe ? `<section class="card hs-top" data-key="hs-top">${safe}</section>` : ''}${own}` : `<section class="card scroll hs-card" data-key="hs-card">${body}</section>`}</div>`;
}

/** The press-and-hold menu for one issue, in the shared menu's style. */
export function issueMenuSheet(ctx, key) {
  const i = ctx.alerts.all.find(x => x.key === key);
  if (!i) return '';
  const what = HEALTH_TYPES[i.type].toLowerCase();
  const sub = i.type === 'battery' ? 'Its low battery on this display · offline still alerts'
    : i.type === 'offline' ? 'Its offline alert on this display · low battery still alerts'
    : i.type === 'update' ? 'This update on this display · newer ones still alert' : `This ${what} alert on this display`;
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--${i.severity === 'bad' ? 'bad' : 'warn'}) 18%,transparent);color:var(--${i.severity === 'bad' ? 'bad' : 'warn'})">${icon(TYPE_ICON[i.type])}</span>
      <div><h2>${esc(i.name)}</h2><span>${esc([HEALTH_TYPES[i.type], i.reading, i.room].filter(Boolean).join(' · '))}</span></div><span class="end">${alertsCloseX}</span></div>
    <div class="actions-list">
      ${row('ignore-issue', 'belloff', 'Ignore this issue', sub, `data-issue="${esc(i.key)}"`)}
      ${i.page ? row('ha-page', i.type === 'backup' ? 'archive' : 'wrench', i.type === 'backup' ? 'Open Backups' : 'Open Repairs', 'Home Assistant', `data-path="${esc(i.page)}"`)
    : i.type === 'update' ? row('more', 'download', 'Review update', 'Install or skip in Home Assistant', `data-id="${esc(i.entity)}"`)
    : i.entity ? row('more', 'settings', 'More settings', 'Home Assistant', `data-id="${esc(i.entity)}"`) : ''}
    </div>`;
}

/** Ignored issues on this display, each with "Alert again". Ones still happening say so. */
export function ignoredSheet(ctx) {
  const {alerts, devices} = ctx, activeKeys = new Set(alerts.all.map(i => i.key));
  const rows = ctx.p.ignored.map(k => { const issue = alerts.all.find(i => i.key === k), d = describeKey(k, devices, ctx.states || {}); return {key: k, ...d, name: issue?.name || d.name, now: activeKeys.has(k), issue}; })
    .sort((a, b) => (b.now - a.now) || a.name.localeCompare(b.name));
  const status = r => (r.now ? `${r.label}${r.issue?.reading ? ` · ${r.issue.reading}` : ''} · happening now` : `${r.label} · not happening now`);
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('belloff')}</span><div><h2>Ignored issues</h2><span>On this display only</span></div><span class="end">${alertsCloseX}</span></div>
    ${rows.length ? `<div class="hidden-list">${rows.map(r => `<div class="gn ign-row" data-key="ign-${esc(r.key)}"><span class="st" style="background:var(--track)">${icon(TYPE_ICON[r.type] || 'alert')}</span>
        <span class="ign-t"><b>${esc(r.name)}</b><small class="${r.now ? 'now' : ''}">${esc(status(r))}</small></span>
        <button class="chip" data-act="restore-issue" data-issue="${esc(r.key)}">${icon('bell')}Alert again</button></div>`).join('')}</div>
      <p class="hint">An issue that's still happening comes back right away. One that has cleared alerts again the next time it happens.</p>`
    : '<div class="empty">Nothing is ignored on this display. Hold an issue on the Alerts page to ignore it.</div>'}`;
}

const HA_PAGES = {'/config': ['Home Assistant Settings', 'settings'], '/config/repairs': ['Repairs', 'wrench'], '/config/backup/overview': ['Backups', 'archive'], '/config/integrations/integration/hannounce': ['HA-nnounce', 'megaphone']};

/**
 * One of Home Assistant's own pages (Repairs, Backups) in a pop-up over PG Dash, so a kiosk never strands anyone in
 * HA's settings: close it to come back. HA lays the page out for a narrow screen at this width (no sidebar).
 * Loaded only while open: closing the sheet removes the frame and HA's connection with it.
 */
export function haPageSheet(s) {
  const [title, ic] = HA_PAGES[s.path] || ['Home Assistant', 'settings'];
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>Home Assistant · nothing changes until you choose</span></div><span class="end">${alertsCloseX}</span></div>
    <div class="hapage" data-keep data-key="hap-${esc(s.path)}"><iframe src="${esc(s.path)}" title="${esc(title)} in Home Assistant"></iframe></div>`;
}
