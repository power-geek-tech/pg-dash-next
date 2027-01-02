// Media: the chosen speaker or TV large, with transport, volume and power; every player in a list beside it.
import {icon} from './icons.js';
import {esc} from './html.js';
import {mediaProgress, MP, browseSources, volumeControl, volumePlayer, mediaOffCalls} from '../core/actions.js';
import {REMOTE_NAMES} from '../core/remote.js';
import {volumeRow, isOff, volumeChoices} from './player.js';
import {arranged} from '../core/arrange.js';
import {playerOn, playersOn} from '../core/players.js';
import {groupable} from '../core/groups.js';
import {groupNote} from './player.js';
import {itemBits, sectionAttr, settingsLink} from './arrange.js';
import {padColumns, isStacked} from '../core/pagelayout.js';
import {pageGrid} from './pagegrid.js';
import {shownRooms} from '../core/quick.js';
import {mxMediaPage} from './mediapage.js';
import {noteActivity, activePlayers, pickActive} from '../core/mediaactive.js';

const ACTIVITY = {playing: 0, paused: 1, on: 2, idle: 2, buffering: 0, standby: 3, off: 4, unavailable: 5, unknown: 5};
export const mmss = s => (s == null ? '' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);

/**
 * Players in list order. Until this display has its own order: playing, paused, on, then off, by name.
 * Once arranged, the saved order holds (so the list doesn't jump around when something starts playing).
 */
export function playerOrder(m, p) {
  const natural = (p ? playersOn(p, m) : m.players).map(id => m.entities[id])
    .sort((a, b) => ((ACTIVITY[a.state] ?? 2) - (ACTIVITY[b.state] ?? 2)) || a.name.localeCompare(b.name)).map(e => e.id);
  return (p ? arranged(p, 'players', natural) : natural).map(id => m.entities[id]);
}

/** The player to show large: the one picked, else something playing in this display's room, else anything playing. */
export function pickPlayer(m, selected, roomId, p) {
  const list = playerOrder(m, p), picked = list.find(e => e.id === selected);
  if (picked) return picked;
  return list.find(e => e.room === roomId && e.state === 'playing') || list.find(e => e.state === 'playing')
    || list.find(e => e.room === roomId && e.available && !isOff(e)) || list[0] || null;
}

function artOf(e, hassUrl, cls = 'art') {
  if (e.picture) return `<div class="${cls}" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>`;
  return `<div class="${cls} ph">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>`;
}

/** The playing track's artwork, full screen (item 118, from solacedesigns/pg-dash-next). */
export function artworkSheet(e, {hassUrl}) {
  return `<button class="iconbtn art-x" data-act="close-sheet" aria-label="Close">${icon('x')}</button>
    <img class="art-big" src="${esc(hassUrl(e.picture))}" draggable="false" alt="${esc(e.title ? `Artwork for ${e.title}` : 'Artwork')}">
    ${e.title ? `<div class="art-cap"><b>${esc(e.title)}</b>${e.artist ? `<span>${esc(e.artist)}</span>` : ''}</div>` : ''}`;
}

/** Shuffle or Repeat: lit while it's on, with what it's set to written underneath. */
const modeButton = (act, e, on, ic, label) => `<button class="mode ${on ? 'on' : ''}" data-act="media-${act}" data-id="${esc(e.id)}" data-key="md-${act}" aria-pressed="${on}" aria-label="${label}"><span class="iconbtn">${icon(ic)}</span><small>${label}</small></button>`;
/** The player's input, app or sound mode, as a chip that opens the list. */
const pickChip = (e, kind) => (e.ctl[kind] ? `<button class="chip ghost" data-act="media-pick-open" data-id="${esc(e.id)}" data-k="${kind}">${icon(kind === 'sound' ? 'speaker' : 'input')}<span class="pc">${esc(e.ctl[kind].now || (kind === 'sound' ? 'Sound mode' : 'Source'))}</span></button>` : '');

/** Opens the list of speakers to play together with. Not shown when there's nothing it could group with. */
const groupChip = (m, p, e) => (e.group.length || groupable(m, e, playerOrder(m, p)).length ? `<button class="chip ghost ${e.group.length ? 'lit' : ''}" data-act="group-open" data-id="${esc(e.id)}">${icon('group')}${e.group.length ? `${e.group.length} together` : 'Group'}</button>` : '');

/** For a TV without a volume slider of its own: whose volume to show here. Once chosen, it says whose. */
const volumeChip = (m, p, e) => (!p.locked && (e.volumeFrom || volumeControl(e).kind !== 'level') && volumeChoices(m, e).length ? `<button class="chip ghost" data-act="volume-from-open" data-id="${esc(e.id)}">${icon('vol')}<span class="pc">${esc(e.volumeFrom ? `Volume: ${m.entities[e.volumeFrom].name}` : 'Volume from')}</span></button>` : '');

function bigPlayer(e, {hassUrl, now, m, p}) {
  const room = m.rooms[e.room]?.name;
  const head = `<div class="eyebrow">${esc([room, e.name].filter(Boolean).join(' · '))}</div>`;
  if (!e.available) return `${head}<div class="bp-empty">${icon('alert')}<div>${esc(e.name)} isn’t responding</div></div>`;
  if (isOff(e)) return `${head}<div class="bp-empty">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}<div>${esc(e.name)} is off</div>
    ${e.features & MP.on ? `<button class="btn primary" data-act="mpower" data-id="${esc(e.id)}" data-v="on">${icon('power')}Turn on</button>` : ''}</div>`;
  const prog = mediaProgress(e, now);
  const pos = prog != null ? prog * e.duration : null;
  const ctl = e.ctl, can = bit => !!(ctl.play.features & bit), active = ['playing', 'paused', 'buffering'].includes(e.state);
  return `${e.picture ? `<div class="bg" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>` : ''}${head}
    <div class="bp-top">${e.picture ? `<button class="art art-open" style="background-image:url('${esc(hassUrl(e.picture))}')" data-act="artwork-open" data-id="${esc(e.id)}" aria-label="Show the artwork full screen"></button>` : artOf(e, hassUrl)}
      <div class="meta"><div class="eyebrow" style="color:var(--accent)">${esc([e.state === 'playing' ? 'Now playing' : e.state === 'paused' ? 'Paused' : 'On', e.station].filter(Boolean).join(' · '))}</div>
        <h2>${esc(e.title || e.app || (e.state === 'playing' ? 'Playing' : 'Nothing playing'))}</h2><div class="artist">${esc(e.title ? e.artist || '' : '')}</div>
        ${e.title && e.release ? `<div class="bp-rel">${esc([e.release.album, e.release.label, e.release.year].filter(Boolean).join(' · '))}</div>` : ''}
        <div class="groups">${e.remote ? `<button class="chip ghost" data-act="remote-open" data-id="${esc(e.id)}">${icon('remote')}Remote</button>` : ''}${e.features & MP.off ? `<button class="chip ghost" data-act="mpower" data-id="${esc(e.id)}" data-v="off">${icon('power')}Turn off</button>` : ''}${active && ctl.stop ? `<button class="chip ghost" data-act="media-stop" data-id="${esc(e.id)}">${icon('stop')}Stop</button>` : ''}${groupChip(m, p, e)}${pickChip(e, 'source')}${pickChip(e, 'sound')}${volumeChip(m, p, e)}${browseSources(e).length ? `<button class="chip ghost" data-act="browse" data-id="${esc(e.id)}">${icon('library')}Browse</button>` : ''}<button class="chip ghost" data-act="more" data-id="${esc(e.id)}">More</button></div></div></div>
    ${prog != null ? `<div class="scrub num"><span>${mmss(pos)}</span>${ctl.seek ? `<div class="hslider seek" data-seek="${esc(e.id)}" data-dur="${e.duration}" style="--v:${prog.toFixed(4)}" role="slider" aria-label="Position" aria-valuemin="0" aria-valuemax="${Math.round(e.duration)}" aria-valuenow="${Math.round(pos)}" aria-valuetext="${mmss(pos)} of ${mmss(e.duration)}"><i></i></div>` : `<div class="prog"><i style="--p:${(prog * 100).toFixed(1)}%"></i></div>`}<span>${mmss(e.duration)}</span></div>` : '<div class="scrub-gap"></div>'}
    <div class="transport">
      ${ctl.shuffle ? modeButton('shuffle', e, ctl.shuffle.on, 'shuffle', ctl.shuffle.on ? 'Shuffle on' : 'Shuffle off') : ''}
      <button class="iconbtn" data-act="media" data-cmd="prev" data-id="${esc(e.id)}" aria-label="Previous" ${can(MP.prev) ? '' : 'disabled'}>${icon('prev')}</button>
      <button class="playbtn" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" aria-label="${e.state === 'playing' ? 'Pause' : 'Play'}" ${can(MP.pause) || can(MP.play) ? '' : 'disabled'}>${icon(e.state === 'playing' ? 'pause' : 'play')}</button>
      <button class="iconbtn" data-act="media" data-cmd="next" data-id="${esc(e.id)}" aria-label="Next" ${can(MP.next) ? '' : 'disabled'}>${icon('next')}</button>
      ${ctl.repeat ? modeButton('repeat', e, ctl.repeat.mode !== 'off', ctl.repeat.mode === 'one' ? 'repeat1' : 'repeat', {off: 'Repeat off', all: 'Repeat all', one: 'Repeat one'}[ctl.repeat.mode]) : ''}</div>
    <div class="vol">${volumeRow(e, {tapSet: true, big: true, m})}</div>`;
}

/** The full player for one speaker or TV, as a popup: opened from its card on Home or in a room. The same controls as Media's large player. */
export function playerSheet(e, ctx) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</span><div><h2>${esc(e.name)}</h2><span>${esc(ctx.m.rooms[e.room]?.name || 'Media Players')}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="bigplayer sheet-player" data-key="sp-${esc(e.id)}">${bigPlayer(e, ctx)}</div>`;
}

/**
 * The player popup never scrolls (3.10.1): its artwork takes the height that's left once the title, buttons, position, transport
 * and volume are laid out, from FIT_ART_MIN up to FIT_ART_MAX or the popup's width. Tried at its largest, then shrunk by however
 * much the popup would scroll. Saved on the popup itself (`--sp-art`, class `sp-fit`), which outlives a redraw. Not on Mini,
 * where the artwork sits beside the title.
 */
export const FIT_ART_MIN = 72, FIT_ART_MAX = 360;
export function fitPlayerSheet(sheet) {
  const sp = sheet?.querySelector('.sheet-player'), art = sp?.querySelector('.bp-top .art'), pg = sheet?.closest('.pg');
  if (!art || pg?.dataset.layout === 'mini') { sheet?.classList.remove('sp-fit'); sheet?.style.removeProperty('--sp-art'); return; }
  const pad = parseFloat(getComputedStyle(sp).paddingLeft) + parseFloat(getComputedStyle(sp).paddingRight) || 0;
  const top = Math.max(FIT_ART_MIN, Math.min(FIT_ART_MAX, Math.floor(sp.clientWidth - pad)));
  sheet.classList.add('sp-fit');
  sheet.style.setProperty('--sp-art', `${top}px`);
  const over = sheet.scrollHeight - sheet.clientHeight;
  if (over > 0) sheet.style.setProperty('--sp-art', `${Math.max(FIT_ART_MIN, top - over)}px`);
}

/**
 * Media's large player on a wide screen (5.0.3): its card is as tall as the page, so the artwork takes what's left once the rest
 * is laid out, from BP_ART_MIN up to BP_ART_MAX, and the volume stays in the card with the News Feed showing or a short screen.
 * Tried at its largest, then shrunk by however far the volume reaches past the card's padding. Measured again only when the
 * card's size, its player or its words change. On the card (`--bp-art`, class `bp-fit`); other layouts keep their own sizes.
 */
export const BP_ART_MIN = 96, BP_ART_MAX = 300;
export function fitBigPlayer(view) {
  const card = view?.querySelector('section.bigplayer'), art = card?.querySelector('.bp-top .art'), vol = card?.querySelector('.vol');
  if (!card) return;
  if (!art || !vol || card.closest('.pg')?.dataset.layout !== 'wide' || !card.clientHeight) {
    card.classList.remove('bp-fit'); card.style.removeProperty('--bp-art'); card._fit = ''; return;
  }
  const key = `${card.clientWidth}x${card.clientHeight}|${card.dataset.key}|${card.querySelector('.meta')?.textContent}`;
  if (card._fit === key) return;
  card.classList.add('bp-fit');
  card.style.setProperty('--bp-art', `${BP_ART_MAX}px`);
  const over = vol.getBoundingClientRect().bottom - (card.getBoundingClientRect().bottom - (parseFloat(getComputedStyle(card).paddingBottom) || 0));
  if (over > 0) card.style.setProperty('--bp-art', `${Math.max(BP_ART_MIN, Math.floor(BP_ART_MAX - over))}px`);
  card._fit = key;
}

/**
 * The remote (3.1.0, GitHub #10): arrows round OK, then Back and Home, and play or pause and the volume where the player has them.
 * Keys go to the TV's or box's own remote (core/remote.js). Big targets, so it works by thumb on a phone.
 */
export function remoteSheet(e, ctx) {
  const k = (key, ic, label, cls = '') => `<button class="rc-k${cls}" data-act="rc-key" data-id="${esc(e.id)}" data-k="${key}" aria-label="${label}">${ic}</button>`;
  const arrow = deg => `<span style="display:grid;transform:rotate(${deg}deg)">${icon('chev')}</span>`;
  const play = e.ctl?.play && (e.ctl.play.features & (MP.pause | MP.play));
  // 5.1: the volume keys and Mute go where this display's Volume from points (a sound bar), as the player's own slider does; while
  // that one is off, to the TV itself. A player that only steps gets − and +; one that only mutes, Mute.
  const v = ctx?.m ? volumePlayer(ctx.m, e) : e, vc = volumeControl(v), vid = esc(v.id), whose = v === e ? 'Volume' : `${esc(v.name)} volume`;
  const extras = [
    play ? `<button class="rc-b" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" aria-label="Play or pause">${icon(e.state === 'playing' ? 'pause' : 'play')}</button>` : '',
    vc.kind ? `<button class="rc-b" data-act="vol-step" data-v="down" data-id="${vid}" aria-label="${whose} down">${icon('vol')}<b>−</b></button>` : '',
    vc.mute ? `<button class="rc-b" data-act="mute" data-id="${vid}" aria-pressed="${!!v.muted}" aria-label="${v.muted ? 'Unmute' : 'Mute'} ${esc(v.name)}">${icon(v.muted ? 'volOff' : 'vol')}<span>${v.muted ? 'Unmute' : 'Mute'}</span></button>` : '',
    vc.kind ? `<button class="rc-b" data-act="vol-step" data-v="up" data-id="${vid}" aria-label="${whose} up">${icon('vol')}<b>+</b></button>` : '',
  ].join('');
  const vnote = v !== e && (vc.kind || vc.mute) ? `<p class="hint rc-vfrom">Volume: ${esc(v.name)}</p>` : '';
  return `<div class="sheet-h"><button class="iconbtn" data-act="close-sheet" aria-label="Back">${icon('back')}</button><div><h2>${esc(e.name)}</h2><span>Remote · ${esc(REMOTE_NAMES[e.remote?.platform] || 'TV')}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="rmt" data-key="rmt-${esc(e.id)}">
      <div class="rc-pad">${k('up', arrow(-90), 'Up', ' u')}${k('left', arrow(180), 'Left', ' l')}${k('ok', '<b>OK</b>', 'OK', ' ok')}${k('right', arrow(0), 'Right', ' r')}${k('down', arrow(90), 'Down', ' d')}</div>
      <div class="rc-row">${k('back', `${icon('back')}<span>Back</span>`, 'Back', ' w')}${k('home', `${icon('home')}<span>Home</span>`, 'Home', ' w')}</div>
      ${extras ? `<div class="rc-row">${extras}</div>` : ''}${vnote}
    </div>`;
}

export const REMOTE_CSS = `
.rmt{display:flex;flex-direction:column;align-items:center;gap:18px;padding:6px 0 10px}
.rc-pad{display:grid;grid-template-columns:repeat(3,76px);grid-template-rows:repeat(3,76px);gap:8px;padding:12px;border-radius:50%;background:var(--track)}
.rc-k{display:grid;place-items:center;padding:0;line-height:1;border-radius:50%;background:var(--tile);border:1px solid var(--stroke);color:var(--ink);touch-action:manipulation}
.rc-k:active{background:rgba(var(--glow),.25)}
.rc-k svg.i{width:26px;height:26px}
.rc-k.u{grid-area:1/2}.rc-k.l{grid-area:2/1}.rc-k.ok{grid-area:2/2;background:var(--accent);color:var(--accent-ink);border-color:transparent}.rc-k.r{grid-area:2/3}.rc-k.d{grid-area:3/2}
.rc-k.ok b{font-size:18px;font-weight:700}
.rc-row{display:flex;gap:12px;justify-content:center;flex-wrap:wrap}
.rc-k.w{border-radius:99px;display:flex;gap:8px;padding:0 22px;height:52px;font-size:15px;font-weight:600}
.rc-k.w svg.i{width:20px;height:20px}
.rc-b{display:flex;align-items:center;gap:4px;height:52px;min-width:64px;justify-content:center;padding:0 16px;border-radius:99px;background:var(--tile);border:1px solid var(--stroke);color:var(--ink);font-size:18px}
.rc-b svg.i{width:20px;height:20px}
.rc-b span{font-size:14px;font-weight:600;margin-left:4px}
.rc-vfrom{margin:0;text-align:center}
.rc-b:active{background:rgba(var(--glow),.25)}
.pg[data-layout=mini] .rc-pad{grid-template-columns:repeat(3,58px);grid-template-rows:repeat(3,58px)}
`;

/** Media's blocks: the large player, and the list of speakers and TVs. */
/**
 * Media's list by room (3.2.0, Settings → Media → Group by room): [room id, heading, players], rooms in the Rooms page's
 * order, then any other room by name, then those in no room. Within each, the list's own order. One group with no room
 * needs no heading, so it gives null.
 */
export function playersByRoom(m, p, list) {
  const order = shownRooms(p, m).flatMap(([, , rs]) => rs), at = r => { const i = order.indexOf(r); return i < 0 ? order.length : i; };
  const by = new Map();
  for (const e of list) { const r = m.rooms[e.room] ? e.room : ''; if (!by.has(r)) by.set(r, []); by.get(r).push(e); }
  const out = [...by].map(([r, es]) => [r || 'none', r ? m.rooms[r].name : 'No room', es]);
  out.sort((a, b) => (a[0] === 'none') - (b[0] === 'none') || at(a[0]) - at(b[0]) || a[1].localeCompare(b[1]));
  return out.length === 1 && out[0][0] === 'none' ? null : out;
}

export function mediaBlocks({layout}) {
  const ids = ['card.player', 'card.players'];
  return {items: {'card.player': {name: 'Large player', icon: 'music', weight: 1.35}, 'card.players': {name: 'Media Players', icon: 'speaker'}},
    std: isStacked(layout?.name) ? [ids] : padColumns(ids.map(id => [id]), layout?.name === 'wide' ? 3 : 2)};
}

/**
 * One speaker or TV as a row: its artwork, name, room and what's on, with play/pause and, while it plays, its volume. The Media page's
 * list (tap to show it in the large player) and, since 3.7.5, a phone's Speakers & TVs card on Home (tap for its player, hold for its menu,
 * volume whenever it's on), which shows the room only when the player's name doesn't already say it.
 */
export function playerListRow(e, ctx, {sec = 'players', act = 'sel-player', picked = false, room = true, vol = 'playing'} = {}) {
  const {m, hassUrl} = ctx, b = itemBits(ctx, sec, e.id, {grip: true}), on = e.available && !isOff(e);
  const roomName = room ? m.rooms[e.room]?.name : '';
  const where = roomName && !(vol === 'on' && e.name.toLowerCase().includes(roomName.toLowerCase())) ? roomName : '';
  const showVol = !b.on && (vol === 'on' ? on : e.state === 'playing' || e.state === 'buffering');
  return `<div role="button" tabindex="0" class="player ${picked ? 'picked' : ''}${b.cls}" ${b.on ? '' : `data-act="${act}" data-id="${esc(e.id)}"`} ${b.attrs} data-key="pl-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
        ${on ? artOf(e, hassUrl) : `<div class="art off">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>`}
        <div style="min-width:0"><b>${esc(e.name)}</b><span>${e.state === 'playing' ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}${esc([where, ...(!e.available ? ["Isn’t responding"] : isOff(e) ? ['Off'] : [e.title || e.app || (e.state === 'playing' ? 'Playing' : 'On'), e.title ? e.artist : '', e.state === 'paused' ? 'Paused' : '', groupNote(m, e)])].filter(Boolean).join(' · '))}</span></div>
        ${b.on ? b.grip : on && e.ctl.play.features & (MP.pause | MP.play) ? `<span class="iconbtn sm" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(`${e.state === 'playing' ? 'Pause' : 'Play'} ${e.name}`)}">${icon(e.state === 'playing' ? 'pause' : 'play')}</span>` : ''}${showVol ? volumeRow(e, {labels: true, m}) : ''}</div>`;
}

/** The Media page as it was before 5.1's redesign, while the display reorders its players (Reorder, from a player's Action Menu). */
function arrangeMedia(ctx) {
  const {m, p} = ctx, list = playerOrder(m, p), sel = pickPlayer(m, ctx.selPlayer, p.room, p);
  return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1><span class="sub">Drag to reorder · the order Home and All media off use</span></div><div class="media"><section class="card scroll" data-key="players"><div class="card-h"><h3>Media Players</h3></div><div class="players" ${sectionAttr('players')}>
      ${list.map(e => playerListRow(e, ctx, {picked: e.id === sel?.id})).join('')}</div></section></div></div>`;
}

/**
 * The Media page (5.1 redesign, src/ui/mediapage.js): the chosen player large beside the Active players, Media Favorites below.
 * A display with its own arrangement of the two cards (Adjust layout) keeps it. Nothing at all to show: says why.
 */
export function renderMedia(ctx) {
  const {m, p} = ctx;
  if (ctx.arrange === 'players') return arrangeMedia(ctx);
  const list = playerOrder(m, p);
  if (!list.length && !(ctx.mediaFavs || []).length) return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1></div><div class="empty">${m.players.length ? `No speakers or TVs are on for this display, or their rooms are off. ${settingsLink('media', 'Media')}` : 'No speakers or TVs found in Home Assistant.'}</div></div>`;
  const grid = draw => pageGrid(ctx, 'media', mediaBlocks(ctx), 'media mx-pgrid', ids => ids.map(draw).join(''));
  // The card works these out for every render (index.js _mxCtx, with what it has seen); drawn on its own (tests), from Home Assistant's times.
  const now = +ctx.now || 0, mxActive = ctx.mxActive || activePlayers(list, {seen: noteActivity({}, list, now).seen, store: p.mediaActive, now, roomId: p.room});
  const mxSel = ctx.mxActive ? ctx.mxSel || null : pickActive(mxActive, ctx.selPlayer, p.room);
  return mxMediaPage({...ctx, mxPlayers: list, mxActive, mxSel}, list, grid);
}
