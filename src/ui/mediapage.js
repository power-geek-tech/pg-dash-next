// The Media page (5.1 redesign, from the owner's approved design): the chosen player large, artwork first, beside the Active
// players; Media Favorites below. Its popups: Start Media, a favorite's player picker and Action Menu, and a TV with no remote.
// Which players are active, and for how long, is core/mediaactive.js; favorites and where they can play, core/mediafavs.js.
// Every control here uses the acts the rest of PG Dash uses (media, mpower, vol-step, mute, group-open, remote-open, browse…),
// so the Action Menu, Home's players and the remote all behave the same. Volume always goes to the player chosen in Volume from.
import {icon} from './icons.js';
import {esc} from './html.js';
import {MP, mediaProgress, browseSources, volumeControl, volumePlayer, mediaOffCalls} from '../core/actions.js';
import {isOff, devIcon, volumeChoices, groupNote} from './player.js';
import {groupable} from '../core/groups.js';
import {amHead, amGroup, amRow, amNote, amFoot, amSubHead} from './actionmenu.js';
import {favIsApp, favVerb, favKind, favTitle, platformLabel} from '../core/mediafavs.js';

const mxTime = s => (s == null ? '' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);
/** "Living Room · TV": the room, then the player, unless its name already says the room. */
export function mxWhere(m, e) {
  const r = m.rooms[e.room]?.name;
  return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} · ${e.name}` : e.name;
}
const mxStateWord = e => (!e.available ? 'Isn’t responding' : e.state === 'playing' ? 'Playing' : e.state === 'buffering' ? 'Loading' : e.state === 'paused' ? 'Paused' : isOff(e) ? 'Off' : 'Ready');
const mxHeroWord = e => (!e.available ? 'Isn’t responding' : e.state === 'playing' ? 'Playing now' : e.state === 'buffering' ? 'Loading' : e.state === 'paused' ? 'Paused' : isOff(e) ? 'Player off' : 'Ready');
const mxCanPlay = e => !!(e.ctl?.play?.features & (MP.pause | MP.play));
const mxLive = e => e.state === 'playing' || e.state === 'buffering';

/** The remote's button, or, for a TV Home Assistant gives no remote, one that says why (mx-noremote). */
function mxRemoteBtn(e) {
  if (e.remote) return `<button class="mx-pill" data-act="remote-open" data-id="${esc(e.id)}">${icon('remote')}Remote</button>`;
  return devIcon(e) === 'tv' ? `<button class="mx-pill" data-act="mx-noremote" data-id="${esc(e.id)}">${icon('remote')}Remote</button>` : '';
}

/**
 * The volume, as the approved design draws it: its icon, the word, a thin slider and the level. It's the player chosen in Volume from
 * while that's on (volumePlayer), by name; a player that only steps gets − and +, one that only mutes gets its mute, and one with
 * neither gets nothing. `tap`: a tap on the slider sets the level (the large player); elsewhere it takes a sideways drag.
 */
export function mxVolume(m, shown, {tap = false, label = true} = {}) {
  if (!shown.available || isOff(shown)) return '';
  const e = volumePlayer(m, shown), {kind, mute} = volumeControl(e), id = esc(e.id), other = e !== shown;
  if (!kind && !mute) return '';
  const what = other ? `${e.name} volume` : `${mxWhere(m, shown)} volume`;
  const word = label ? `<span class="mx-vw">${other ? esc(e.name) : 'Volume'}</span>` : '';
  const muteBtn = mute ? `<button class="mx-vi${e.muted ? ' on' : ''}" data-act="mute" data-id="${id}" aria-pressed="${!!e.muted}" aria-label="${e.muted ? 'Unmute' : 'Mute'} ${esc(e.name)}">${icon(e.muted ? 'volOff' : 'vol')}</button>` : `<span class="mx-vi" aria-hidden="true">${icon('vol')}</span>`;
  if (kind === 'level') {
    const v = e.muted ? 0 : e.volume;
    return `<div class="mx-vol">${muteBtn}${word}<div class="hslider mx-range${e.muted ? ' muted' : ''}" data-vol="${id}" ${tap ? 'data-tap="1"' : ''} style="--v:${v}" role="slider" tabindex="0" aria-label="${esc(what)}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(e.volume * 100)}"><i></i></div><span class="mx-vp num">${e.muted ? 'Muted' : `${Math.round(e.volume * 100)}%`}</span></div>`;
  }
  if (kind === 'step') {
    const b = (v, ic) => `<button class="mx-step" data-act="vol-step" data-id="${id}" data-v="${v}" aria-label="${esc(what)} ${v}">${icon(ic)}</button>`;
    return `<div class="mx-vol step">${muteBtn}${word}${b('down', 'minus')}${b('up', 'plus')}${e.muted ? '<span class="mx-vp">Muted</span>' : ''}</div>`;
  }
  return `<div class="mx-vol step">${muteBtn}${word}<span class="mx-vp">${e.muted ? 'Muted' : 'Mute only'}</span></div>`;
}

/** The line under the artist: the album, the station or app, the input, or who it's playing together with. */
function mxHeroDetail(m, e) {
  const mates = (e.group || []).filter(id => id !== e.id).map(id => m.entities[id]).filter(Boolean);
  if (mates.length) return `Playing together · ${[e, ...mates].map(x => m.rooms[x.room]?.name || x.name).join(', ')}`;
  const rel = e.title && e.release ? [e.release.album, e.release.label, e.release.year].filter(Boolean).join(' · ') : '';
  const parts = [rel || e.station, e.app && e.app !== e.title ? e.app : '', e.input && e.input !== e.app ? e.input : ''].filter(Boolean);
  return [...new Set(parts)].join(' · ');
}

/** The large player: the chosen one's artwork, what's on, its position, transport, Remote, Source and Group, then its volume. */
export function mxHero(e, ctx) {
  const {m, p, hassUrl, now} = ctx, id = esc(e.id), art = e.picture && e.available && !isOff(e) ? hassUrl(e.picture) : null;
  const prog = e.available && !isOff(e) ? mediaProgress(e, now) : null, pos = prog != null ? prog * e.duration : null;
  const can = bit => !!(e.ctl?.play?.features & bit), off = isOff(e) || !e.available;
  const title = !e.available ? `${e.name} isn’t responding` : isOff(e) ? 'Nothing playing' : e.title || e.app || (mxLive(e) ? 'Playing' : 'Nothing playing');
  const artist = !e.available ? 'Check it in Home Assistant' : isOff(e) ? (e.features & MP.on ? 'Turn it on to choose something' : 'It’s off') : e.title ? e.artist || '' : browseSources(e).length ? 'Choose something to play' : '';
  const cover = art ? `<button class="mx-cover" data-act="artwork-open" data-id="${id}" aria-label="Show the artwork full screen"><img src="${esc(art)}" alt="${esc(e.title ? `Artwork for ${e.title}` : 'Artwork')}" decoding="async"></button>`
    : `<div class="mx-cover ph" aria-hidden="true">${icon(devIcon(e))}</div>`;
  const seek = prog != null
    ? `<div class="mx-prog scrub num"><span>${mxTime(pos)}</span>${e.ctl?.seek ? `<div class="hslider mx-range seek" data-seek="${id}" data-dur="${e.duration}" style="--v:${prog.toFixed(4)}" role="slider" tabindex="0" aria-label="Playback position" aria-valuemin="0" aria-valuemax="${Math.round(e.duration)}" aria-valuenow="${Math.round(pos)}" aria-valuetext="${mxTime(pos)} of ${mxTime(e.duration)}"><i></i></div>` : `<div class="mx-bar"><i style="--p:${(prog * 100).toFixed(1)}%"></i></div>`}<span>${mxTime(e.duration)}</span></div>`
    : '<div class="mx-prog mx-none" aria-hidden="true"><span>—</span><div class="mx-bar"></div><span>—</span></div>';
  const transport = off
    ? (e.available && e.features & MP.on ? `<button class="mx-primary" data-act="mpower" data-id="${id}" data-v="on">${icon('power')}Turn on</button>` : '')
    : `<button class="mx-round" data-act="media" data-cmd="prev" data-id="${id}" aria-label="Previous" ${can(MP.prev) ? '' : 'disabled'}>${icon('prev')}</button>
      <button class="mx-round big" data-act="media" data-cmd="toggle" data-id="${id}" aria-label="${e.state === 'playing' ? 'Pause' : 'Play'}" ${can(MP.pause) || can(MP.play) ? '' : 'disabled'}>${icon(e.state === 'playing' ? 'pause' : 'play')}</button>
      <button class="mx-round" data-act="media" data-cmd="next" data-id="${id}" aria-label="Next" ${can(MP.next) ? '' : 'disabled'}>${icon('next')}</button>`;
  const source = e.available && !isOff(e) && e.ctl?.source ? `<button class="mx-pill" data-act="media-pick-open" data-id="${id}" data-k="source" aria-label="Source: ${esc(e.ctl.source.now || 'choose')}">${icon('input')}Source</button>` : '';
  const group = e.available && (e.group.length || groupable(m, e, ctx.mxPlayers || []).length) ? `<button class="mx-pill${e.group.length ? ' lit' : ''}" data-act="group-open" data-id="${id}">${icon('group')}${e.group.length ? `${e.group.length} together` : 'Group'}</button>` : '';
  const browse = e.available && browseSources(e).length ? `<button class="mx-pill" data-act="browse" data-id="${id}">Browse media${icon('library')}</button>` : '';
  const vfrom = !p.locked && e.available && (e.volumeFrom || volumeControl(e).kind !== 'level') && volumeChoices(m, e).length ? `<button class="mx-pill" data-act="volume-from-open" data-id="${id}">${icon('vol')}${esc(e.volumeFrom && m.entities[e.volumeFrom] ? `Volume from ${m.entities[e.volumeFrom].name}` : 'Volume from')}</button>` : '';
  const detail = e.available && !isOff(e) ? mxHeroDetail(m, e) : m.rooms[e.room]?.name ? `${m.rooms[e.room].name} ${devIcon(e) === 'tv' ? 'TV' : 'speaker'}` : '';
  return `<section class="mx-hero${art ? '' : ' no-art'}" data-key="mxh-${id}" ${art ? `style="--art:url('${esc(art)}')"` : ''} aria-label="Now playing on ${esc(mxWhere(m, e))}">
    <div class="mx-in">
      <div class="mx-htop"><span class="mx-live${mxLive(e) ? '' : ' dim'}">${esc(mxHeroWord(e))}</span><button class="mx-pill mx-dots" data-act="mx-menu" data-id="${id}" aria-label="More for ${esc(mxWhere(m, e))}">•••</button></div>
      <div class="mx-hc">${cover}<div class="mx-meta" data-hold="${id}" data-sec="players"><div class="mx-room">${esc(mxWhere(m, e))}</div><h2 class="mx-title">${esc(title)}</h2>${artist ? `<div class="mx-artist">${esc(artist)}</div>` : ''}${detail ? `<div class="mx-detail">${esc(detail)}</div>` : ''}</div></div>
      ${seek}
      <div class="mx-acts">${transport}<span class="mx-sp"></span>${mxRemoteBtn(e)}${source}${group}</div>
      <div class="mx-acts mx-vrow">${mxVolume(m, e, {tap: true})}${browse}${vfrom}</div>
    </div></section>`;
}

/** Nothing active: an inviting Start Media, in the large player's place. */
const mxHeroBlank = () => `<section class="mx-hero mx-blank" data-key="mxh-none"><div class="mx-empty"><strong>Ready when you are</strong>Choose a player and find something you love.<button class="mx-primary" data-act="mx-start">${icon('plus')}Start Media</button></div></section>`;

/** One Active player: its artwork, where it is, what's on and its state; play or pause (or Turn on); its volume and Remove. */
function mxActiveRow(e, ctx, sel) {
  const {m, hassUrl} = ctx, id = esc(e.id), art = e.picture && e.available && !isOff(e) ? hassUrl(e.picture) : null, where = mxWhere(m, e);
  const grouped = (e.group || []).length > 1;
  const btn = e.available && !isOff(e) && mxCanPlay(e) ? `<button class="mx-mini" data-act="media" data-cmd="toggle" data-id="${id}" aria-label="${e.state === 'playing' ? 'Pause' : 'Play'} ${esc(where)}">${icon(e.state === 'playing' ? 'pause' : 'play')}</button>`
    : e.available && isOff(e) && e.features & MP.on ? `<button class="mx-mini" data-act="mpower" data-id="${id}" data-v="on" aria-label="Turn on ${esc(where)}">${icon('power')}</button>` : '<span></span>';
  const desc = !e.available ? 'Isn’t responding' : isOff(e) ? 'Nothing playing' : e.title || e.app || (mxLive(e) ? 'Playing' : 'Nothing playing');
  return `<div class="mx-row${sel ? ' sel' : ''}" data-key="mxr-${id}">
      <div class="mx-pick" role="button" tabindex="0" data-act="sel-player" data-id="${id}" data-hold="${id}" data-sec="players" aria-pressed="${sel}" aria-label="${esc(`${where}: ${desc}, ${mxStateWord(e)}`)}">
        ${art ? `<img class="mx-thumb" src="${esc(art)}" alt="" decoding="async" loading="lazy">` : `<span class="mx-thumb ph">${icon(devIcon(e))}</span>`}
        <span class="mx-pt"><b>${esc(where)}</b><span class="mx-pdesc">${esc(desc)}</span><span class="mx-st${e.state === 'playing' ? '' : ' dim'}">${e.state === 'playing' ? '● ' : ''}${esc(mxStateWord(e))}</span>${grouped ? `<span class="mx-grp">${icon('group')}Grouped · ${esc(groupNote(m, e) || 'together')}</span>` : ''}</span>
      </div>${btn}
      <div class="mx-extra">${mxVolume(m, e, {label: false})}<button class="mx-x" data-act="mx-remove" data-id="${id}" aria-label="Remove ${esc(where)} from Active Players" title="Remove from Active Players">${icon('x')}</button></div>
    </div>`;
}

/** The Active players card: its heading and Start Media, the list (or what to do when it's empty), and the hint under it. */
function mxActiveCard(ctx, active, sel) {
  const n = active.length;
  return `<section class="mx-side card" data-key="players"><div class="mx-shead"><div><h2>Active players</h2><span>${n ? `${n} ${n === 1 ? 'player' : 'players'} ready` : 'Ready around your home'}</span></div><button class="mx-start" data-act="mx-start">${icon('plus')}Start Media</button></div>
    <div class="mx-list">${n ? active.map(({e}) => mxActiveRow(e, ctx, e.id === sel?.id)).join('') : '<div class="mx-blankrow">Nothing active right now. Choose Start Media to pick a player.</div>'}</div>
    <div class="mx-note">Choose a player to bring its controls into focus.</div></section>`;
}

/** A favorite's artwork: its own picture (signed when Home Assistant serves it), else the app's or the kind's. */
export function favArt(f, ctx, cls = 'mx-fimg') {
  const url = f.art || f.thumb, shown = url && (url.startsWith('/') ? ctx.mxThumbs?.[url] : url);
  if (shown) return `<div class="${cls}"><img src="${esc(ctx.hassUrl(shown))}" alt="" decoding="async" loading="lazy"></div>`;
  if (favIsApp(f)) {
    const t = favTitle(f), yt = /youtube/i.test(t);
    return `<div class="${cls} mx-app"><span><span class="mx-badge${yt ? ' yt' : ''}">${yt ? icon('play') : esc(t.slice(0, 1).toUpperCase())}</span><span class="mx-appn">${esc(t)}</span></span></div>`;
  }
  return `<div class="${cls} mx-app ph">${icon(f.mclass === 'movie' || f.mclass === 'tv_show' || f.mclass === 'episode' ? 'film' : f.mclass === 'channel' || f.mclass === 'podcast' ? 'radio' : 'music')}</div>`;
}

function mxFavCard(f, ctx) {
  const id = esc(f.id), t = favTitle(f);
  return `<div class="mx-fav" data-key="mxf-${id}" data-hold="mfav:${id}" data-sec="mfav">
      <button class="mx-fmain" data-act="mx-fav" data-v="${id}" aria-label="${esc(`${favVerb(f)} ${t}: choose where`)}">${favArt(f, ctx)}<strong>${esc(t)}</strong><small>${esc(favKind(f))}</small></button>
      <button class="mx-fmenu" data-act="mx-fav-menu" data-v="${id}" aria-label="Options for ${esc(t)}">•••</button></div>`;
}

/** Media Favorites: the shelf, Add favorites, and the hint under it. */
function mxFavShelf(ctx) {
  const list = ctx.mediaFavs || [], locked = ctx.p.locked;
  return `<div class="mx-sect" data-key="mx-favh"><div><h2>Media Favorites <span class="mx-spark" aria-hidden="true">✦</span></h2><p>Your favorite music and apps, ready in any room</p></div>${locked ? '' : `<button class="mx-pill big" data-act="mx-fav-add">${icon('plus')}Add favorites</button>`}</div>
    ${list.length ? `<div class="mx-favs" data-key="mx-favs">${list.map(f => mxFavCard(f, ctx)).join('')}</div><p class="mx-tip">Tap a favorite to choose where to play it. Use ••• for more options.</p>`
      : `<p class="mx-tip mx-nofav">No favorites yet.${locked ? '' : ' Choose Add favorites, then ☆ on anything you’d like to keep here.'}</p>`}`;
}

/**
 * The page. `ctx.mxActive`: the Active players from activePlayers(); `ctx.mxSel`: the one shown large (or null). `list`: every player
 * this display uses (for the counts, All media off and grouping). `grid`: the display's own arrangement of the two cards, if any.
 */
export function mxMediaPage(ctx, list, grid = null) {
  const {m, p} = ctx, active = ctx.mxActive || [], sel = ctx.mxSel || null;
  const offline = m.offlinePlayers.filter(id => list.every(e => e.id !== id) && (p.mediaAdded || []).includes(id)).length;
  const playing = list.filter(e => e.state === 'playing').length;
  const off = mediaOffCalls(list, p.allOffSkip).count;
  const hero = sel ? mxHero(sel, ctx) : mxHeroBlank(), side = mxActiveCard(ctx, active, sel);
  const cards = grid ? grid(id => (id === 'card.player' ? hero : side)) : '';
  return `<div class="view mx" data-key="media">
    <div class="mx-top"><div><div class="mx-eyebrow">Your home, in harmony</div><h1>Media</h1><div class="mx-sub">${playing} playing · ${active.length} active · ${list.length} Media Player${list.length === 1 ? '' : 's'}${offline ? ` · ${offline} offline` : ''}</div></div>${off ? `<button class="mx-pill big" data-act="media-off">${icon('power')}All media off</button>` : ''}</div>
    <div class="mx-over"><h2>Now playing</h2><span class="mx-count">Selected player</span></div>
    ${cards || `<div class="mx-grid">${hero}${side}</div>`}
    ${mxFavShelf(ctx)}</div>`;
}

// ── Popups ─────────────────────────────────────────────────────────────────

const mxClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const mxSheetHead = (ic, title, sub) => `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div style="min-width:0"><h2>${esc(title)}</h2>${sub ? `<span>${esc(sub)}</span>` : ''}</div><span class="end">${mxClose}</span></div>`;

/**
 * Start Media: the players that aren't active, by room, this display's room first. Picking one lists it and shows it large; nothing
 * is sent to it (it's turned on, or given something to play, from the large player).
 */
export function startMediaSheet(ctx, players, activeIds) {
  const {m, p} = ctx, rest = players.filter(e => !activeIds.has(e.id));
  const order = [p.room, ...m.floors.flatMap(f => f.rooms), ...m.unassignedRooms];
  const rooms = [...new Set([...order.filter(r => rest.some(e => e.room === r)), ...rest.map(e => e.room).filter(r => r && !order.includes(r))])];
  const row = e => `<button class="pick mx-choice" data-act="mx-add" data-id="${esc(e.id)}"><span class="ic">${icon(devIcon(e))}</span><span class="t"><b>${esc(e.name)}</b><small>${esc(!e.available ? 'Isn’t responding' : isOff(e) ? 'Off' : e.state === 'paused' ? `Paused${e.title ? ` · ${e.title}` : ''}` : 'Ready')}</small></span><span class="st">${icon('chev')}</span></button>`;
  const groups = rooms.map(r => [r === p.room ? `In ${m.rooms[r]?.name || 'this room'} · this display’s room` : m.rooms[r]?.name || 'Other', rest.filter(e => e.room === r)]);
  const loose = rest.filter(e => !e.room || !m.rooms[e.room]);
  if (loose.length) groups.push(['No room', loose]);
  return `${mxSheetHead('plus', 'Start Media', 'Choose a room')}
    <div class="picker players-pick">${groups.length ? groups.map(([t, es]) => `<div class="sect-t">${esc(t)}</div>${es.map(row).join('')}`).join('') : '<p class="hint">Every player this display uses is already active.</p>'}</div>
    <p class="hint">It joins Active players so you can turn it on, pick a source, use its remote or browse. Nothing plays until you choose.</p>`;
}

/** A TV Home Assistant gives no remote: what PG Dash can use, and where to set it up. */
export function noRemoteSheet(ctx, e) {
  return `${mxSheetHead('remote', 'Remote', mxWhere(ctx.m, e))}
    <p class="set-note">Home Assistant doesn’t offer a remote for ${esc(e.name)}, so PG Dash has nothing to send its keys to.</p>
    <p class="set-note">PG Dash uses the remote of Apple TV, Roku, Android TV Remote (Google TV and Android TV), PG Android TV Ultimate, Samsung and Sony Bravia TVs, and the keys of Android TV (ADB) and LG webOS. Add the TV’s integration in Home Assistant, in the same device as this player, and its Remote appears here.</p>
    <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="more" data-id="${esc(e.id)}">Home Assistant details</button></div>`;
}

/**
 * A favorite's player picker: every player it could go to, the ones PG Dash can vouch for ticked when they were last used, and
 * why any other can't be chosen. `s`: {fav, picked: Set, checked, busy, results}. `targets` from favTargets().
 */
export function favPlaySheet(ctx, s, targets, plan) {
  const {m} = ctx, f = s.fav, verb = favVerb(f), app = favIsApp(f);
  const row = t => {
    const e = t.e, on = s.picked.has(e.id), ok = t.status === 'ok';
    return `<button class="pick mx-choice${on && ok ? ' sel' : ''}" data-act="mx-fav-pick" data-id="${esc(e.id)}" ${ok && !s.busy ? '' : 'disabled'} aria-pressed="${on && ok}"><span class="ic">${icon(devIcon(e))}</span><span class="t"><b>${esc(mxWhere(m, e))}</b><small>${esc([isOff(e) ? 'Off' : e.state === 'playing' ? 'Playing' : 'Available', t.why].filter(Boolean).join(' · '))}</small></span><span class="st">${t.status === 'check' ? '<span class="ring-spin"></span>' : on && ok ? icon('check') : ''}</span></button>`;
  };
  const okOnes = targets.filter(t => t.status === 'ok'), others = targets.filter(t => t.status !== 'ok');
  const picked = okOnes.filter(t => s.picked.has(t.e.id));
  const note = picked.length > 1 ? (f.kind === 'source' ? 'Each one opens it on its own.' : plan?.together ? `They’ll play together as one ${platformLabel(f.platform)} group.` : 'They can’t group, so each plays it on its own, not in step.') : '';
  const results = (s.results || []).map(r => `<div class="mx-res${r.ok ? '' : ' bad'}">${icon(r.ok ? 'check' : 'alert')}<span>${esc(r.what)}${r.ok ? '' : ` · ${r.error || 'Home Assistant said no'}`}</span></div>`).join('');
  return `${mxSheetHead(app ? 'apps' : 'music', `${verb} ${favTitle(f)}`, app ? 'Choose your TVs' : 'Choose your speakers')}
    <div class="mx-intro">${favArt(f, ctx, 'mx-pa')}<div><strong>${esc(favTitle(f))}</strong><small>${esc(favKind(f))}${f.platform ? ` · ${esc(platformLabel(f.platform))}` : ''}</small></div></div>
    <div class="picker players-pick mx-devs">${okOnes.length ? `<div class="sect-t">${app ? 'Can open it' : 'Can play it'}</div>${okOnes.map(row).join('')}` : `<p class="hint">No player here can ${verb.toLowerCase()} this that PG Dash can be sure of.</p>`}
      ${others.length ? `<div class="sect-t">Can’t confirm</div>${others.map(row).join('')}` : ''}</div>
    ${note ? `<p class="hint">${esc(note)}</p>` : ''}${results ? `<div class="mx-results">${results}</div>` : ''}
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="mx-fav-go" ${picked.length && !s.busy ? '' : 'disabled'}>${s.busy ? `${app ? 'Opening' : 'Starting'}…` : `${verb} now`}</button></div>`;
}

/** A favorite's Action Menu: play, then rename, artwork, its place on the shelf, and remove. Its source is never changed. */
export function favMenuSheet(ctx, f, at, count) {
  const v = `data-v="${esc(f.id)}"`, locked = ctx.p.locked, t = favTitle(f);
  const sub = [favKind(f), f.platform ? platformLabel(f.platform) : ''].filter(Boolean).join(' · ');
  const head = amHead({ic: favIsApp(f) ? icon('apps') : icon('music'), title: t, sub});
  const play = amRow('mx-fav', favIsApp(f) ? 'apps' : 'play', `${favVerb(f)} on…`, {sub: 'Choose players', chev: true, stay: true, attrs: v});
  if (locked) return `${head}<div class="mx-intro">${favArt(f, ctx, 'mx-pa')}<div><strong>${esc(t)}</strong><small>${esc(sub)}</small></div></div>${amGroup('', play)}${amNote(`${icon('lock')} Interface lock is on, so favorites can’t be changed.`)}${amFoot()}`;
  const org = amRow('mx-fav-rename', 'pencil', 'Rename', {value: f.name ? 'Chosen here' : '', chev: true, stay: true, attrs: v})
    + amRow('mx-fav-art', 'image', 'Change artwork', {value: f.art ? 'Chosen here' : 'Its own', chev: true, stay: true, attrs: v})
    + (at > 0 ? amRow('mx-fav-move', 'back', 'Move earlier', {stay: true, attrs: `${v} data-by="-1"`}) : '')
    + (at < count - 1 ? amRow('mx-fav-move', 'chev', 'Move later', {stay: true, attrs: `${v} data-by="1"`}) : '');
  return `${head}<div class="mx-intro">${favArt(f, ctx, 'mx-pa')}<div><strong>${esc(t)}</strong><small>${esc(sub)}</small></div></div>${amGroup('', play)}${amGroup('Organize', org)}
    ${amGroup('', amRow('mx-fav-remove', 'trash', 'Remove from Media Favorites', {sub: 'On every display of this login · what it plays isn’t touched', danger: true, attrs: v}))}${amFoot()}`;
}

/** Rename a favorite: a name of its own, or back to the one its library gives it. */
export function favRenameSheet(f) {
  return `${amSubHead('Rename', f.title)}<label class="am-field"><span class="am-flabel">Name</span><input class="field" data-mxfav-name value="${esc(favTitle(f))}" maxlength="60" placeholder="${esc(f.title)}" autocomplete="off"></label>
    ${f.name ? amNote(`<button class="linkbtn" data-act="mx-fav-name" data-v="${esc(f.id)}" data-reset="1">Use “${esc(f.title)}” again</button>`) : ''}
    <div class="am-bar"><button class="btn" data-act="sheet-back">Cancel</button><button class="btn primary" data-act="mx-fav-name" data-v="${esc(f.id)}">Save</button></div>`;
}

/** Change a favorite's artwork: a picture's address (on the web, or in Home Assistant's /local folder), or its own again. */
export function favArtSheet(f, ctx) {
  return `${amSubHead('Change artwork', favTitle(f))}<div class="mx-intro">${favArt(f, ctx, 'mx-pa')}<div><strong>${esc(favTitle(f))}</strong><small>${f.art ? 'A picture chosen here' : 'Its own artwork'}</small></div></div>
    <label class="am-field"><span class="am-flabel">Picture address</span><input class="field" data-mxfav-art value="${esc(f.art || '')}" placeholder="https://… or /local/…" autocomplete="off" inputmode="url"></label>
    ${amNote('Use an address that starts with https:// or a picture in Home Assistant’s www folder (/local/…). The item itself doesn’t change.')}
    <div class="am-bar">${f.art ? `<button class="btn" data-act="mx-fav-setart" data-v="${esc(f.id)}" data-reset="1">Use its own</button>` : '<button class="btn" data-act="sheet-back">Cancel</button>'}<button class="btn primary" data-act="mx-fav-setart" data-v="${esc(f.id)}">Save</button></div>`;
}

/** Add favorites: choose a player to browse (music and apps come from each player's own libraries) or whose sources to pick from. */
export function favAddSheet(ctx, players, selId) {
  const {m} = ctx, can = players.filter(e => e.available && (browseSources(e).length || e.ctl?.source || (e.copies || []).some(c => c.inputs?.length && c.features & MP.source)));
  const first = [...can].sort((a, b) => (b.id === selId) - (a.id === selId));
  const row = e => {
    const lib = browseSources(e).map(x => x.label), src = e.ctl?.source || (e.copies || []).some(c => c.inputs?.length && c.features & MP.source);
    return `<div class="mx-addrow"><span class="ic">${icon(devIcon(e))}</span><span class="t"><b>${esc(mxWhere(m, e))}</b><small>${esc([...lib, src ? 'Apps & inputs' : ''].filter(Boolean).join(' · '))}</small></span>
      <span class="mx-addb">${lib.length ? `<button class="chip" data-act="browse" data-id="${esc(e.id)}" data-fav="1">${icon('library')}Browse</button>` : ''}${src ? `<button class="chip" data-act="media-pick-open" data-id="${esc(e.id)}" data-k="source" data-fav="1">${icon('apps')}Apps</button>` : ''}</span></div>`;
  };
  return `${mxSheetHead('star', 'Add Media Favorites', 'Find something you love')}
    <p class="set-note">Choose where to look, then ☆ on anything you’d like on the Media page. Each player shows its own libraries, apps and inputs.</p>
    <div class="mx-adds">${first.length ? first.map(row).join('') : '<p class="hint">None of this display’s players offer a library or a list of apps that PG Dash can use.</p>'}</div>`;
}
