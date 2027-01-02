// Pop-up sheets: light detail, the whole room, alerts, and the shortcut picker.
import {airvacBusy, airvacStatus, airvacRoomText, vacuumButtons, VAC} from '../core/airvac.js';
import {icon, guessIcon} from './icons.js';
import {esc, entityIcon, glowOf, rgbToHs, menuIdLine, rowId, menuSwitch} from './html.js';
import {roomTiles, roomDeviceIds, roomLaundry, laundryRoomTile, alertRow, sceneChips, fanStatus, coverStatus, speedLabel, presetLabel, micClass, showsCard, homeCamId} from './home.js';
import {homeKind} from '../core/homelayout.js';
import {playerRow, volumeChoices, volumeRow, groupNote} from './player.js';
import {groupable} from '../core/groups.js';
import {REMOTE_NAMES} from '../core/remote.js';
import {playerOrder} from './media.js';
import {homePlayers, roomPlayersOn} from '../core/players.js';
import {itemBits, sectionAttr, sectionLabel, itemName} from './arrange.js';
import {roomIcon, washingText} from './rooms.js';
import {arranged, HOME_CARDS} from '../core/arrange.js';
import {MP, fanStep, browseSources, isHeldOut, isAppliance, helperChange} from '../core/actions.js';
import {COVER, countsAsLight} from '../core/model.js';
import {isLockedAct} from '../core/lock.js';
import {CONTACT_WORDS, CONTACT_SECTIONS, PLACEABLE} from '../core/finder.js';
import {roomSensors} from '../core/history.js';
import {roomOf} from '../core/spaces.js';
import {ptzSection, patrolSection} from '../core/ptz.js';
import {SWATCHES, fxId, plainEffect, isFxId, shortcutItem} from '../core/lightfx.js';
import {CAM_SC_MAX} from '../core/profiles.js';
import {deviceTileSize, tileOnlyPhoto} from '../core/tilephotos.js';
import {photoRows} from './photorows.js';
import {roomPicLayer} from './roompic.js';
import {airTip} from '../core/airing.js';
import {favEligible} from '../core/favorites.js';
import {stateKind} from '../core/statehistory.js';
import {amClimate, amClimateFan, amClimateFanValue} from './climate.js';
import {favStar, amHead, amSubHead, amGroup, amRow, amSwitch, amSlider, amUnitSlider, amSeg, amFxRow, amNote, amFoot, amWheel, DRILL_ACTS} from './actionmenu.js';

export const closeX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
/**
 * GitHub #41: a Close that stays in the popup's corner once it's scrolled past its heading, so a long popup closes without scrolling
 * back up. It takes no room (sticky, no height), shows only while the sheet has `data-scrolled`, and has its own dark circle, so it
 * reads over any theme's popup without a blur. Out of the tab order: the heading's own Close and Escape are still there.
 */
export const sheetFloatX = `<div class="sheet-fx"><button class="iconbtn" data-act="close-sheet" aria-label="Close" tabindex="-1">${icon('x')}</button></div>`;
const WHITES = [2200, 2700, 3500, 4500, 6000];

// Color swatches for one-tap color: [name, hue, saturation].
const HUE_MODE_RE = /^(hs|xy|rgb|rgbw|rgbww)$/;

/** The shared Rename · Move · Hide controls, plus Add to shortcuts, as a row of chips (where a richer panel opens on hold). */
function sharedChips(m, id, section, inShortcuts = null, locked = false, skip = null, pics = '', asks = null) {
  if (locked) return '';
  // Held out of All off (3.0.0): the same toggle as the hold menu's row, worded for what it is.
  const e = m.entities[id], shade = e?.kind === 'cover', out = skip?.includes(id);
  const allOff = skip && e ? `<button class="chip ghost" data-act="alloff-toggle" data-id="${esc(id)}" title="${esc(shade ? 'Open every one and Close every one leave it where it is' : 'All off, All lights off and the screen saver’s Lights off leave it on')}">${icon(out ? 'power' : 'hand')}${out ? (shade ? 'Include in Open all and Close all' : 'Include in All off') : (shade ? 'Exclude from Open all and Close all' : 'Exclude from All off')}</button>` : '';
  // 176: Ask before switching, as the hold menu's row, on/off as a chip (lights and fans).
  const ask = asks == null ? '' : `<button class="chip ghost${asks ? ' on' : ''}" data-act="ask-first" data-id="${esc(id)}" aria-pressed="${asks}" title="Are you sure? before a tap or a slider changes it, on this display">${icon('shield')}${asks ? 'Asks before switching' : 'Ask before switching'}</button>`;
  return `<div class="tools">${inShortcuts == null ? '' : `<button class="chip ghost" data-act="shortcut-toggle" data-id="${esc(id)}">${icon(inShortcuts ? 'check' : 'plus')}${inShortcuts ? 'In favorites' : 'Add to favorites'}</button>`}<button class="chip ghost" data-act="rename" data-id="${esc(id)}">${icon('pencil')}Rename</button>${e ? `<button class="chip ghost" data-act="icon-open" data-id="${esc(id)}">${icon('brush')}Change icon</button>` : ''}
    ${section ? `<button class="chip ghost" data-act="move" data-sec="${esc(section)}">${icon('grip')}Reorder</button><button class="chip ghost" data-act="hide-item" data-sec="${esc(section)}" data-id="${esc(id)}">${icon('eyeoff')}Hide from ${esc(sectionLabel(m, section))}</button>` : ''}${allOff}${ask}${pics}</div>`;
}

/** The panes a light's panel offers: White (shades of white), Color, and Effects (its effects and saved presets). */
export function lightTabs(e) {
  return [e.kelvinRange ? 'white' : null, e.hue ? 'color' : null, e.effects?.length || e.presetSelect ? 'effects' : null].filter(Boolean);
}

/** Current hue and saturation of a color light (from hs_color, else its RGB), or a warm default. */
function currentHs(e) {
  if (e.hs) return [Math.round(e.hs[0]), Math.round(e.hs[1])];
  if (e.rgb) return rgbToHs(e.rgb);
  return [30, 0];
}

/**
 * The light panel's tab: the one asked for, else what the light is doing (an effect, a color), else the first. Item 140: the panel
 * keeps the tab it opened on (index.js stores it), so a light turning off doesn't switch it from Color to White and resize the popup.
 */
export function lightPaneTab(e, tab) {
  const tabs = lightTabs(e), usingColor = e.on && HUE_MODE_RE.test(e.colorMode || '');
  return tabs.includes(tab) ? tab : (!plainEffect(e.effect) && tabs.includes('effects')) ? 'effects' : usingColor && tabs.includes('color') ? 'color' : tabs[0];
}

/**
 * A light's Color & effects page (4.1.0, from its Action Menu): the color wheel and the swatches, each swatch with a star of its own,
 * then Light level (Brightness first, then Hue and Saturation), then its whites within the light's own range and quick levels, and
 * Presets & effects as a page of its own (`s.tab === 'effects'`). A tap on a color, preset or effect applies it; a star only keeps it
 * on Home's Favorites. Holding one still opens its own menu (Rename, Apply now).
 */
const lightFoot = (e, p) => (p.showIds !== false ? amFoot(menuIdLine(e.id)) : '');

export function lightSheet(e, ctx, s = {}) {
  const {m, p} = ctx, locked = p.locked, id = esc(e.id), favs = p.shortcuts || [], name = p.aliases?.[e.id] || e.name;
  const tabs = lightTabs(e), effects = s.tab === 'effects' && tabs.includes('effects');
  const star = (kind, v, label) => (locked ? '' : favStar(fxId(e.id, kind, v), favs.includes(fxId(e.id, kind, v)), label, {cls: kind === 'color' ? 'am-swstar' : '', busy: !!ctx.favBusy?.has(`home|${fxId(e.id, kind, v)}`)}));
  if (effects) {
    const ps = e.presetSelect;
    const presets = ps ? ps.options.map(o => amFxRow({act: 'lpreset', attrs: `data-id="${id}" data-sel="${esc(ps.id)}" data-v="${esc(o)}"`, ic: 'sun', name: o, active: e.on && o === ps.current, hold: fxId(e.id, 'preset', o), star: star('preset', o, o)})).join('') : '';
    const fx = (e.effects || []).map(f => amFxRow({act: 'effect', attrs: `data-id="${id}" data-v="${esc(f)}"`, ic: 'sparkles', name: f, active: e.on && f === e.effect, hold: fxId(e.id, 'effect', f), star: star('effect', f, f)})).join('');
    return `${amSubHead('Presets & effects', name)}${amGroup(ps ? 'Presets' : '', presets)}${amGroup(e.effects?.length ? `Effects · ${e.effects.length}` : '', fx, e.effects?.length > 12 ? 'am-fxscroll' : '')}
      ${!e.available ? amNote('The light is offline: its presets and effects can still be kept on Favorites, and work once it’s back.') : ''}${lightFoot(e, p)}`;
  }
  const [h, sat] = currentHs(e), using = e.on && HUE_MODE_RE.test(e.colorMode || ''), pct = e.on ? (e.dimmable ? e.brightness || 100 : 100) : 0;
  const swatch = ([nm, sh, ss]) => `<div class="am-swslot"><button type="button" class="am-swatch" style="--c:hsl(${sh},100%,${100 - ss / 2}%)" data-act="hs" data-stay data-id="${id}" data-hold="${esc(fxId(e.id, 'color', nm))}" data-h="${sh}" data-s="${ss}" aria-label="${nm}" data-tip="${nm}" aria-pressed="${using && Math.abs(((h - sh + 540) % 360) - 180) < 10 && Math.abs(sat - ss) < 12 ? 'true' : 'false'}"></button>${star('color', nm, nm)}</div>`;
  const color = e.hue ? `${amWheel(e.id, h, sat)}<div class="am-sw" role="group" aria-label="Colors">${SWATCHES.map(swatch).join('')}</div>` : '';
  const level = (e.dimmable ? amSlider(e.id, 'Brightness', pct, pct ? `${pct}%` : 'Off', {tone: glowOf(e)}) : '')
    + (e.hue ? `<div class="gn am-ctl"><div class="am-ch"><span>Hue</span><b class="num" data-am-hue>${h}°</b></div><div class="cpick hue" data-cpick="hue" data-id="${id}" data-h="${h}" data-s="${sat}" style="--v:${(h / 360).toFixed(3)};--h:${h}" role="slider" tabindex="0" aria-label="Hue" aria-valuemin="0" aria-valuemax="359" aria-valuenow="${h}"><i></i></div></div>
      <div class="gn am-ctl"><div class="am-ch"><span>Saturation</span><b class="num" data-am-sat>${sat}%</b></div><div class="cpick sat" data-cpick="sat" data-id="${id}" data-h="${h}" data-s="${sat}" style="--v:${(sat / 100).toFixed(3)};--h:${h}" role="slider" tabindex="0" aria-label="Saturation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${sat}"><i></i></div></div>` : '');
  const whites = e.kelvinRange ? (() => {
    const [lo, hi] = e.kelvinRange, ks = [...new Set([lo, ...WHITES.filter(k => k > lo + 150 && k < hi - 150), hi].map(k => Math.round(k)))];
    const white = !HUE_MODE_RE.test(e.colorMode || '') && e.kelvin;
    // As approved: a slider across the light's own range; its usual whites stay as quick picks under it.
    const now = Math.round(Math.min(hi, Math.max(lo, white && e.on ? e.kelvin : (lo + hi) / 2)) / 50) * 50;
    return `${amUnitSlider(e.id, 'White temperature', {unit: 'kelvin', value: now, min: lo, max: hi, step: 50, text: white && e.on ? `${now} K` : `${lo}–${hi} K`, tone: glowOf({kelvin: now})}).replace('</div></div>', '</div>')}<div class="am-whites">${ks.map(k => `<button type="button" style="--c:rgb(${glowOf({kelvin: k})})" data-act="kelvin" data-stay data-id="${id}" data-k="${k}" aria-pressed="${white && e.on && Math.abs(e.kelvin - k) < 300 ? 'true' : 'false'}" aria-label="${k} K" data-tip="${k} K"></button>`).join('')}</div></div>`;
  })() : '';
  const quick = e.dimmable ? `<div class="gn am-ctl"><div class="am-ch"><span>Quick levels</span></div><div class="am-levels">${[10, 25, 50, 75, 100].map(v => `<button type="button" data-act="level" data-stay data-id="${id}" data-v="${v}" aria-pressed="${e.on && pct === v}">${v}%</button>`).join('')}</div></div>` : '';
  const fxRow = tabs.includes('effects') ? amRow('ltab', 'sparkles', 'Presets & effects', {chev: true, stay: true, value: e.on && !plainEffect(e.effect) ? e.effect : e.on && e.presetSelect?.current || '', attrs: 'data-v="effects"'}) : '';
  return `${amSubHead(e.hue ? 'Color & effects' : tabs.includes('white') ? 'White temperature' : 'Presets & effects', name)}${color}${amGroup('Light level', level)}${e.hue ? `<div class="am-preview" data-am-preview style="--c:hsl(${h},100%,${100 - sat / 2}%)" aria-hidden="true"></div>` : ''}${amGroup(e.hue ? 'More color controls' : '', whites + quick + fxRow)}
    ${!e.available ? amNote('The light is offline: colors can still be kept on Favorites.') : ''}${lightFoot(e, p)}`;
}

/** A fan's panel: speed (a slider, steps or percent), presets, oscillation and direction — whichever it supports. */
export function fanSheet(e, m, section, {inShortcuts = null, locked = false, ids = false, skip = null, pics = '', asks = null} = {}) {
  const room = m.rooms[e.room]?.name || '', n = e.speeds, id = esc(e.id), step = fanStep(e);
  const frac = e.on ? (n ? step / n : 1) : 0;
  const steps = !n ? [] : n <= 6 ? [...Array(n)].map((_, i) => [i + 1, speedLabel(e, i + 1)]) : [25, 50, 75, 100].map(p => [Math.max(1, Math.round(p * n / 100)), `${p}%`]);
  const speedOn = v => e.on && !e.preset && step === v;
  return `<div class="sheet-h"><span class="iconbtn fanic ${e.on ? 'on' : ''}" style="background:rgba(120,200,255,.2);color:rgb(120,200,255);--spd:${Math.max(1, Math.round(frac * 4))}">${icon('fan')}</span>
      <div><h2>${esc(e.name)}</h2><span>${esc(room)}${room ? ' · ' : ''}${esc(fanStatus(e))}</span></div><span class="end">${closeX}</span></div>
    <div class="light-detail">
      ${n ? `<div class="vslider" data-vs="${id}" style="--v:${frac};--tglow:120,200,255"><i></i>${icon('fan')}<span class="val num">${e.on ? esc(speedLabel(e, step)) : 'Off'}</span></div>` : '<div></div>'}
      <div class="lpane">
        ${steps.length ? `<div class="sect-t">Speed</div><div class="levels"><button class="chip tog ${e.on ? '' : 'on'}" data-act="fan-speed" data-id="${id}" data-v="0">Off</button>${steps.map(([v, l]) => `<button class="chip tog ${speedOn(v) ? 'on' : ''}" data-act="fan-speed" data-id="${id}" data-v="${v}">${esc(l)}</button>`).join('')}</div>` : ''}
        ${e.presets?.length ? `<div class="sect-t">Modes</div><div class="levels">${e.presets.map(p => `<button class="chip tog ${e.on && p === e.preset ? 'on' : ''}" data-act="fan-preset" data-id="${id}" data-v="${esc(p)}">${esc(presetLabel(p))}</button>`).join('')}</div>` : ''}
        ${e.oscillating != null || e.direction ? `<div class="sect-t">Air</div><div class="levels">
          ${e.oscillating != null ? `<button class="chip tog ${e.oscillating ? 'on' : ''}" data-act="fan-osc" data-id="${id}" aria-pressed="${e.oscillating}">${icon('swing')}Oscillate</button>` : ''}
          ${e.direction ? `<div class="seg" style="margin:0"><button data-act="fan-dir" data-id="${id}" data-v="forward" aria-pressed="${e.direction !== 'reverse'}">${icon('rotate')}Forward</button><button data-act="fan-dir" data-id="${id}" data-v="reverse" aria-pressed="${e.direction === 'reverse'}">Reverse</button></div>` : ''}</div>` : ''}
        <div class="sheet-actions" style="justify-content:flex-start;flex-wrap:wrap">
          <button class="btn ${e.on ? '' : 'primary'}" data-act="toggle" data-id="${id}">${icon('power')}${e.on ? 'Turn off' : 'Turn on'}</button>
          <button class="btn" data-act="more" data-id="${id}">More settings</button>
        </div>
        ${sharedChips(m, e.id, section, inShortcuts, locked, skip, pics, asks)}
      </div>
    </div>${ids ? menuIdLine(e.id) : ''}`;
}

/**
 * GitHub #60: whether a garage, gate or door asks before it opens, said where it's opened. With Settings → Security's confirmation on
 * every one asks; with it off, this display can still make this one ask (askFirst, as a switch's Ask before switching does).
 */
function coverAsks(e, asks) {
  if (asks === 'security') return `<p class="hint cover-asks">${icon('shield')}Open asks first · Settings → Security</p>`;
  return `<button class="chip ghost cover-asks" data-act="ask-first" data-id="${esc(e.id)}" aria-pressed="${!!asks}">${icon(asks ? 'check' : 'shield')}Ask before opening</button>`;
}

/** A shade, blind, awning or other cover: only the buttons it supports, and a slider where it can stop part way. Opening a garage, gate or door asks first. */
export function coverSheet(e, m, section, {locked = false, ids = false, skip = null, pics = '', asks = 'security'} = {}) {
  const f = e.features || 0, id = esc(e.id), room = m.rooms[e.room]?.name || '', at = e.state === 'closed' ? 0 : e.position ?? (e.state === 'open' ? 100 : 0), slides = (f & COVER.position) && !e.access;
  const btn = (bit, attrs, ic, label, off = false) => (f & bit ? `<button class="btn" ${attrs} ${off ? 'disabled' : ''}>${icon(ic)}${label}</button>` : '');
  const main = [btn(COVER.open, e.access ? `data-act="ask-garage-open" data-id="${id}"` : `data-act="cover" data-id="${id}" data-v="open"`, 'upload', 'Open', e.state === 'open' && (e.position == null || e.position >= 100)),
    btn(COVER.stop, `data-act="cover" data-id="${id}" data-v="stop"`, 'stop', 'Stop'), btn(COVER.close, `data-act="cover" data-id="${id}" data-v="close"`, 'download', 'Close', e.state === 'closed')].join('');
  const tilt = [btn(COVER.tiltOpen, `data-act="cover-tilt" data-id="${id}" data-v="open"`, 'sun', 'Open slats'), btn(COVER.tiltStop, `data-act="cover-tilt" data-id="${id}" data-v="stop"`, 'stop', 'Stop'), btn(COVER.tiltClose, `data-act="cover-tilt" data-id="${id}" data-v="close"`, 'moon', 'Close slats')].join('');
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${entityIcon(e)}</span><div><h2>${esc(e.name)}</h2><span>${esc(room)}${room ? ' · ' : ''}${esc(coverStatus(e))}</span></div><span class="end">${closeX}</span></div>
    <div class="light-detail">
      ${slides ? `<div class="vslider" data-vs="${id}" style="--v:${at / 100};--tglow:150,190,235"><i></i>${icon('blinds')}<span class="val num">${at ? `${Math.round(at)}%` : 'Closed'}</span></div>` : '<div></div>'}
      <div class="lpane">
        <div class="cover-btns">${main || '<p class="hint">Home Assistant offers no open or close for this one.</p>'}</div>
        ${e.access && main && !locked ? coverAsks(e, asks) : ''}
        ${tilt ? `<div class="sect-t">Slats</div><div class="cover-btns">${tilt}</div>` : ''}
        <div class="sheet-actions" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn" data-act="more" data-id="${id}">More settings</button></div>
        ${sharedChips(m, e.id, section, null, locked, e.access ? null : skip, pics)}
      </div>
    </div>${ids ? menuIdLine(e.id) : ''}`;
}

/** Things you can do with this particular item, shown first in its hold menu: [act, icon, label, detail, attrs]. */
// `tile` (3.0): held on a Tiles card, as 'screen:index'. It adds what Classic offers in the place a thing is held (a camera's Live view,
// a room's sensor history) and Change, which shows another camera or speaker in the same tile.
function itemActions(ctx, id, section, tile = null) {
  const {m} = ctx, out = [], q = v => esc(v);
  const pz = m.ptzItems?.[id];
  if (pz) {   // a PTZ camera's position or patrol (ptz.js)
    const active = pz.kind === 'patrol' && m.entities[pz.cam]?.ptz?.patrol.active === pz.value;
    out.push(pz.kind === 'preset' ? ['ptz-go', pz.home ? 'home' : 'pin', 'Go to this position', 'The camera turns there now', `data-id="${q(id)}"`]
      : active ? ['ptz-stop', 'stop', 'Stop patrol', 'The camera stays where it is', `data-id="${q(pz.cam)}"`] : ['ptz-patrol', 'rotate', 'Start patrol', 'Set up in UniFi Protect', `data-id="${q(id)}"`]);
    return out;
  }
  const fx = m.fxItem?.(id);
  if (fx) {   // a light's effect, preset or color (lightfx.js): apply it, and put it on Home's shortcuts from the light's panel
    if (fx.available) out.push(['fx-run', fx.kind === 'color' ? 'brush' : 'sparkles', 'Apply now', `On ${itemName(m, fx.light)}`, `data-id="${q(id)}"`]);
    if (section !== 'shortcuts') out.push(['shortcut-toggle', 'sparkle', 'Add to Home Favorites', 'On this display’s Home', `data-id="${q(id)}"`, (ctx.p.shortcuts || []).includes(id)]);
    return out;
  }
  if (id.startsWith('area.')) {
    const roomId = id.slice(5), on = roomDeviceIds(ctx, roomId).some(x => m.entities[x]?.on && ['light', 'fan'].includes(m.entities[x].kind));
    if ((section?.startsWith('climate:') || tile) && roomSensors(m, roomId).length) out.push(['sensor-history', 'thermo', 'View sensor history', 'Temperature and humidity graphs', `data-room="${q(roomId)}"`]);
    out.push(['open-room', 'grid', 'Open room', 'Lights, fans and media', `data-room="${q(roomId)}"`]);
    // Rooms page with photo tiles (3.7.0): this room's name on its photo, on this display. Only while it has a photo.
    if (section?.startsWith('rooms:') && ctx.p.roomTiles === 'photos' && roomOf(ctx, roomId)?.picture) {
      const shown = !(ctx.p.roomsNoName || []).includes(roomId);
      out.push(['room-name', 'eye', 'Show name on photo', shown ? 'Shown on this display' : 'Hidden on this display · holding the room still names it', `data-room="${q(roomId)}"`, shown]);
    }
    // GitHub #42: with Gray when off, this room can stay in color on this display (a catch-all room, say). Only while it has a photo.
    if (ctx.p.roomsGray && roomOf(ctx, roomId)?.picture) {
      const gray = !(ctx.p.roomsColor || []).includes(roomId);
      out.push(['room-gray', 'sun', 'Gray when the lights are off', gray ? 'This room’s photo, on this display' : 'Off · this room’s photo stays in color', `data-room="${q(roomId)}"`, gray]);
    }
    if (on) out.push(['room-off', 'power', 'Turn off lights and fans', 'In this room', `data-room="${q(roomId)}"`]);
    return out;
  }
  const e = m.entities[id];
  if (!e) return out;
  const idA = `data-id="${q(id)}"`;
  // A Custom Home room's device can be taken off it from here too (space-toggle), not only from Add devices.
  const rm = section?.startsWith('room:pg~') ? ['space-toggle', 'minus', 'Remove from this card', 'Add it again with Add devices', idA] : null;
  // Scenes, scripts, toggles, lights and fans can go on this display's Home shortcuts from wherever they're held.
  const inSc = (ctx.p.shortcuts || []).includes(id);
  const sc = section !== 'shortcuts' && (e.kind === 'action' || e.kind === 'light' || e.kind === 'fan' || e.kind === 'switch')
    ? ['shortcut-toggle', 'sparkle', 'On Home’s favorites', 'On this display’s Home', idA, inSc] : null;
  if (!e.available) return [sc, rm].filter(Boolean);
  const asks = ctx.p.confirmSecurity === false ? '' : 'Asks first';
  if (e.kind === 'action') out.push(e.domain === 'input_boolean' ? ['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA] : ['run', 'sparkle', 'Run now', '', idA]);
  else if (e.kind === 'switch' || e.kind === 'automation') out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  // Ask before running (3.1.0): a script, scene, toggle or switch that shouldn't run at one tap on a wall display asks "Are you sure?" first.
  if (e.kind === 'cover' && e.access && !asks) out.push(['ask-first', 'shield', 'Ask before opening', 'Are you sure? before it opens, on this display', idA, (ctx.p.askFirst || []).includes(id)]);   // GitHub #60
  if (['action', 'switch', 'automation'].includes(e.kind)) out.push(['ask-first', 'shield', e.kind === 'switch' || e.domain === 'input_boolean' ? 'Ask before switching' : 'Ask before running', 'Are you sure? at every tap, on this display', idA, (ctx.p.askFirst || []).includes(id)]);
  else if (e.kind === 'opening') out.push(['contact-open', 'door', 'Change type', `Now: ${CONTACT_WORDS[e.where]?.[0] || 'Outside door'}`, idA]);
  else if (e.kind === 'light') {
    if (e.hue) out.push(['color', 'brush', 'Color & effects', '', idA]);
    if (e.dimmable || e.color) out.push(['light-sheet', 'sun', e.hue ? 'Brightness' : 'Brightness & white', '', idA]);
    out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  }
  else if (e.kind === 'fan') {
    if (e.speeds || e.presets?.length || e.oscillating != null || e.direction) out.push(['fan-sheet', 'fan', 'Speed & settings', '', idA]);
    out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  }
  else if (e.kind === 'media') {
    const off = e.state === 'off' || e.state === 'standby';
    if (section === 'home-media') out.push(['home-change', 'swap', 'Change media player', 'Show another speaker or TV here', idA]);
    if (!off && e.features & (MP.pause | MP.play)) out.push(['media', e.state === 'playing' ? 'pause' : 'play', e.state === 'playing' ? 'Pause' : 'Play', '', `${idA} data-cmd="toggle"`]);
    if (browseSources(e).length) out.push(['browse', 'library', 'Browse media', `Play something on ${e.name}`, idA]);
    if (off && e.features & MP.on) out.push(['mpower', 'power', 'Turn on', '', `${idA} data-v="on"`]);
    if (!off && e.features & MP.off) out.push(['mpower', 'power', 'Turn off', '', `${idA} data-v="off"`]);
    if (volumeChoices(m, e).length) out.push(['volume-from-open', 'vol', 'Volume from', e.volumeFrom ? m.entities[e.volumeFrom].name : 'Its own', idA]);
    // 5.1 Media: on the Media page, an Active player can leave the list; nothing is sent to it.
    if (ctx.mxActiveIds?.has(id)) out.push(['mx-remove', 'x', 'Remove from Active Players', 'Playback doesn’t change', idA]);
    if (tile) { if (m.mediaAll.some(x => x.id !== id && m.entities[x.id])) out.push(['tile-change', 'swap', 'Change media player', 'Show another one in this tile', `data-v="${q(tile)}"`]); }
    else if (section !== 'home-media') {
      const onHome = homePlayers(ctx).ids.includes(id);
      out.push(['home-player-toggle', 'home', 'Show on Home', 'On this display’s Home', idA, onHome]);
    }
  } else if (e.kind === 'lock' && !e.jammed && e.locked != null) out.push(e.locked ? ['ask-unlock', 'unlock', 'Unlock', asks, idA] : ['lock', 'lock', 'Lock', '', idA]);
  else if (e.kind === 'cover') out.push(e.state === 'closed' ? ['ask-garage-open', 'garage', 'Open', asks, idA] : ['garage-close', 'garage', 'Close', '', idA]);
  else if (e.kind === 'camera') {
    out.push(['cam-open', 'camera', 'Watch live video', 'Large, with its status', idA]);
    if (section === 'cameras' || section === 'home-camera' || tile) {
      const live = (ctx.p.liveCameras || []).includes(id);
      out.push(['cam-live', 'camera', 'Live view', 'Moving picture on this display · off shows a snapshot', idA, live]);
    }
    const first = arranged(ctx.p, 'cameras', m.cameras.filter(c => m.entities[c]?.available))[0];
    if (section === 'cameras' && first !== id) out.push(['cam-primary', 'grid', 'Make main view', 'Show it large at the top', idA]);
    if (tile && m.cameras.some(c => c !== id && m.entities[c])) out.push(['tile-change', 'swap', 'Change camera', 'Show another one in this tile', `data-v="${q(tile)}"`]);
    if (section === 'cameras' && m.cameras.some(c => c !== id && m.entities[c]?.available)) out.push(['cam-change', 'swap', 'Change camera', 'Show another one in this spot', idA]);
    // Home's camera card (3.1.0): another camera there, from Home's own picker.
    if (section === 'home-camera' && m.cameras.filter(c => m.entities[c]).length > 1) out.push(['home-cam-open', 'swap', 'Change camera', 'Show another one on Home', '']);
    if (section === 'cameras' && homeKind(ctx.layout?.name)) out.push(['home-cam-toggle', 'home', 'Show on Home', 'A card of its own on this display’s Home', idA, showsCard(ctx.p, 'camera') && homeCamId(ctx) === id]);
  }
  if (e.kind === 'light' || e.kind === 'fan') out.push(['ask-first', 'shield', 'Ask before switching', 'Are you sure? before a tap or a slider changes it, on this display', idA, (ctx.p.askFirst || []).includes(id)]);   // 176
  if (sc) out.push(sc);
  if (rm) out.push(rm);
  return out;
}

// The Action Menu's groups (4.1.0): which of an item's own rows go under Device options rather than Controls, and which keep the
// menu open (a switch or a choice shows its change in place). Favorites is the header's star now, and a light's or fan's
// brightness, speed and the rest are in the menu itself, so their old rows go.
const DEVICE_OPTS = new Set(['volume-from-open', 'contact-open', 'home-player-toggle', 'home-cam-toggle', 'cam-primary', 'cam-change', 'tile-change', 'home-change', 'home-cam-open', 'room-name', 'room-gray', 'cam-favs']);
const AM_DROP = new Set(['shortcut-toggle', 'light-sheet', 'fan-sheet', 'toggle']);
const AM_STAY = new Set(['media', 'cam-live', 'home-player-toggle', 'home-cam-toggle', 'room-name', 'room-gray', 'ask-first', 'alloff-toggle']);

/** What a device is doing, for the header: "On · 70%", "Locked", "Playing". Empty when there's nothing useful to say. */
const AM_HISTORY = {lock: 'Lock history', garage: 'Door history', opening: 'Door history', safety: 'Alarm history'};
const AM_HVAC = {heat_cool: 'Auto', auto: 'Auto', heat: 'Heat', cool: 'Cool', off: 'Off', dry: 'Dry', fan_only: 'Fan'};
/** The swatch nearest a color light's hue and saturation, when it's showing a color: its name for the menu's Color & effects row. */
export function nearSwatch(e) {
  if (!e?.on || !HUE_MODE_RE.test(e.colorMode || '')) return null;
  const [h, s] = currentHs(e), d = ([, sh, ss]) => Math.min(Math.abs(sh - h), 360 - Math.abs(sh - h)) / 180 + Math.abs(ss - s) / 100;
  const best = SWATCHES.reduce((a, b) => (d(b) < d(a) ? b : a));
  return d(best) < 0.3 ? best : null;
}

export function amState(e) {
  if (!e || e.available === false) return e ? 'Offline' : '';
  if (e.kind === 'light') return e.on ? [e.dimmable ? `${e.brightness || 100}%` : 'On', !plainEffect(e.effect) ? e.effect : ''].filter(Boolean).join(' · ').replace(/^(\d)/, 'On · $1') : 'Off';
  if (e.kind === 'fan') return fanStatus(e);
  if (e.kind === 'cover') return coverStatus(e);
  if (e.kind === 'climate') { const c = e.show && e.show !== e.unit ? null : e.current; return [c != null ? `${Math.round(c)}°${e.unit || ''}` : '', AM_HVAC[e.mode] || ''].filter(Boolean).join(' · '); }
  if (e.kind === 'lock') return e.jammed ? 'Jammed' : e.locked == null ? '' : e.locked ? 'Locked' : 'Unlocked';
  if (e.kind === 'switch' || e.kind === 'automation' || e.domain === 'input_boolean') return e.on ? (e.kind === 'automation' ? 'Enabled' : 'On') : (e.kind === 'automation' ? 'Disabled' : 'Off');
  if (e.kind === 'helper' && e.secret) return e.value ? 'Hidden' : '';
  if (e.kind === 'helper') return e.value && e.value !== 'unknown' ? `${e.value}${e.unit ? ` ${e.unit}` : ''}` : '';
  if (e.kind === 'media') {
    const st = e.state === 'playing' ? 'Playing' : e.state === 'paused' ? 'Paused' : e.state === 'off' || e.state === 'standby' ? 'Off' : e.state === 'idle' ? 'Idle' : '';
    return st && st !== 'Off' && e.volume != null ? `${st} · ${e.muted ? 'Muted' : `${Math.round(e.volume * 100)}%`}` : st;
  }
  return '';
}

/** A light's, fan's or shade's controls, in the menu itself: power, then its level, then what else it supports. Null for anything else. */
function amControls(e, ctx = null) {
  const idA = `data-id="${esc(e.id)}"`;
  if (e.kind === 'light') {
    const pct = e.on ? (e.dimmable ? e.brightness || 100 : 100) : 0, tabs = lightTabs(e);
    const what = e.hue ? 'Color & effects' : tabs.includes('white') ? (tabs.includes('effects') ? 'White & effects' : 'White temperature') : 'Presets & effects';
    const value = e.on && !plainEffect(e.effect) ? e.effect : e.on && e.presetSelect?.current ? e.presetSelect.current : e.on && e.kelvin && !HUE_MODE_RE.test(e.colorMode || '') ? `${Math.round(e.kelvin / 100) * 100} K` : nearSwatch(e)?.[0] || '';
    return amSwitch('toggle', 'power', 'Power', e.on, {attrs: idA})
      + (e.dimmable ? amSlider(e.id, 'Brightness', pct, pct ? `${pct}%` : 'Off', {tone: glowOf(e)}) : '')
      + (tabs.length ? amRow('color', e.hue ? 'palette' : tabs.includes('white') ? 'sun' : 'sparkles', what, {chev: true, stay: true, value, attrs: `${idA} data-v="${e.hue ? 'color' : tabs[0]}"`}) : '');
  }
  if (e.kind === 'fan') {
    const n = e.speeds, step = fanStep(e), frac = e.on ? (n ? step / n : 1) : 0;
    return amSwitch('toggle', 'power', 'Power', e.on, {attrs: idA})
      + (n ? amSlider(e.id, 'Speed', frac * 100, e.on ? speedLabel(e, step) : 'Off', {tone: '120,200,255', step: Math.max(1, Math.round(100 / n))}) : '')
      + (e.presets?.length ? amSeg('Mode', e.presets.map(p => ['fan-preset', `${idA} data-v="${esc(p)}"`, presetLabel(p), e.on && p === e.preset])) : '')
      + (e.oscillating != null ? amSwitch('fan-osc', 'swing', 'Oscillation', e.oscillating, {attrs: idA}) : '')
      + (e.direction ? amSeg('Direction', [['fan-dir', `${idA} data-v="forward"`, 'Forward', e.direction !== 'reverse'], ['fan-dir', `${idA} data-v="reverse"`, 'Reverse', e.direction === 'reverse']]) : '');
  }
  if (e.kind === 'climate') {
    const fan = amClimateFanValue(e);
    return (amClimate(e) + (fan ? amRow('am-sub', 'fan', 'Fan & presets', {chev: true, stay: true, value: fan.trim(), attrs: 'data-v="climfan"'}) : '')) || null;
  }
  if (e.kind === 'media' && ctx) return amMedia(e, ctx);
  if (e.kind === 'helper') return amHelper(e);
  if (e.kind === 'cover' && !e.access) {
    const f = e.features || 0, at = e.state === 'closed' ? 0 : e.position ?? (e.state === 'open' ? 100 : 0);
    const b = (bit, act, v, text, off) => (f & bit ? [[act, `${idA} data-v="${v}"`, text, false, off]] : []);
    const main = [...b(COVER.open, 'cover', 'open', 'Open', e.state === 'open' && (e.position == null || e.position >= 100)), ...b(COVER.stop, 'cover', 'stop', 'Stop'), ...b(COVER.close, 'cover', 'close', 'Close', e.state === 'closed')];
    const tilt = [...b(COVER.tiltOpen, 'cover-tilt', 'open', 'Open'), ...b(COVER.tiltStop, 'cover-tilt', 'stop', 'Stop'), ...b(COVER.tiltClose, 'cover-tilt', 'close', 'Close')];
    return (f & COVER.position ? amSlider(e.id, 'Position', at, at ? `${Math.round(at)}%` : 'Closed', {tone: '150,190,235'}) : '') + amSeg('Control', main) + amSeg('Slats', tilt);
  }
  return null;
}

/**
 * 4.1.0: a helper's own control, compact, in its Action Menu: a number or a counter steps by its own step inside its own range (a
 * counter can also go back to where it started), a choice list picks one (more than eight open a list of their own), and a text or a
 * date is edited in a field of its own.
 */
const HELPER_SEG_MAX = 8;
export function amHelper(e) {
  const idA = `data-id="${esc(e.id)}"`;
  if (e.domain === 'input_number' || e.domain === 'counter') {
    if (e.num == null) return null;
    const btn = (by, ic, label) => `<button type="button" class="iconbtn" data-act="helper-step" ${idA} data-by="${by}" data-stay aria-label="${label}" data-tip="${label}"${helperChange(e, 'step', by).calls.length ? '' : ' disabled'}>${icon(ic)}</button>`;
    const range = e.min != null && e.max != null ? `${e.min}–${e.max}${e.unit ? ` ${e.unit}` : ''}` : '';
    return `<div class="gn am-ctl am-stepper"><div class="am-ch"><span>${e.domain === 'counter' ? 'Count' : 'Value'}${range ? `<small>${esc(range)}</small>` : ''}</span></div><div class="am-step">${btn(-1, 'minus', 'Lower')}<b class="num" aria-live="polite">${esc(String(e.num))}${e.unit ? ` ${esc(e.unit)}` : ''}</b>${btn(1, 'plus', 'Raise')}</div></div>`
      + (e.domain === 'counter' ? amRow('helper-reset', 'rotate', 'Reset', {value: e.initial != null ? `To ${e.initial}` : '', stay: true, attrs: idA}) : '');
  }
  if (e.domain === 'input_select' && e.options.length) {
    return e.options.length <= HELPER_SEG_MAX ? amSeg('Choice', e.options.map(o => ['helper-pick', `${idA} data-v="${esc(o)}"`, o, o === e.value]))
      : amRow('am-sub', 'apps', 'Choice', {value: e.value || '', chev: true, stay: true, attrs: 'data-v="hpick"'});
  }
  // 4.1.0: a text or a date is edited in place, with the browser's own field, and saved with Save (or Enter). The field keeps the
  // helper's own limits: a text's length (and its pattern, checked on Save), a date's date and/or time. A password helper's field
  // starts empty and never shows what it holds. Offline: read only.
  if (e.domain === 'input_text') {
    const lim = `${e.lenMin ? `${e.lenMin}–` : 'Up to '}${e.lenMax ?? 100} characters`;
    const field = e.available ? `<input class="field" data-helper-input data-key="hin-${esc(e.id)}" type="${e.secret ? 'password' : 'text'}" value="${e.secret ? '' : esc(e.value === 'unknown' ? '' : e.value || '')}" maxlength="${e.lenMax ?? 100}"${e.lenMin ? ` minlength="${e.lenMin}"` : ''} placeholder="${e.secret ? 'New value' : 'Empty'}" autocomplete="off" spellcheck="false" aria-label="Text">` : '';
    return `<div class="gn am-ctl am-hedit"><div class="am-ch"><span>Text<small>${esc(lim)}</small></span>${field ? '' : `<b>${esc(e.secret ? 'Hidden' : e.value || '—')}</b>`}</div>${field ? `<div class="am-hrow">${field}<button type="button" class="btn" data-act="helper-text" data-id="${esc(e.id)}" data-stay>Save</button></div>` : ''}</div>`;
  }
  if (e.domain === 'input_datetime') {
    const kind = e.hasDate && e.hasTime ? 'datetime-local' : e.hasTime ? 'time' : 'date', label = e.hasDate && !e.hasTime ? 'Date' : e.hasTime && !e.hasDate ? 'Time' : 'Date and time';
    const v = /^\d|^$/.test(e.value || '') ? (e.value || '').replace(' ', 'T') : '';
    const field = e.available ? `<input class="field" data-helper-input data-key="hin-${esc(e.id)}" type="${kind}" value="${esc(v)}"${e.hasTime ? ' step="1"' : ''} aria-label="${label}">` : '';
    return `<div class="gn am-ctl am-hedit"><div class="am-ch"><span>${label}</span>${field ? '' : `<b>${esc(e.value || '—')}</b>`}</div>${field ? `<div class="am-hrow">${field}<button type="button" class="btn" data-act="helper-date" data-id="${esc(e.id)}" data-stay>Save</button></div>` : ''}</div>`;
  }
  return null;
}
/** A long choice list's own page: every option, the current one marked; a tap picks it and the page stays. */
function amHelperPick(e) {
  return e.options.map(o => amFxRow({act: 'helper-pick', attrs: `data-id="${esc(e.id)}" data-v="${esc(o)}"`, ic: o === e.value ? 'check' : 'circle', name: o, active: o === e.value})).join('');
}

/**
 * 4.1.0: a speaker's or TV's own controls in its Action Menu, from what Home Assistant says it supports (nothing is offered that it
 * can't do): power, Previous · Play/Pause · Next, its volume (a slider, or − and + for one that can only step, with mute; a TV set to
 * a sound bar's volume shows and changes that one, as its card does), then Source, Sound mode, Play together and Remote, each opening
 * the page the full player uses, with Back to here. The full player is a row away.
 */
function amMedia(e, ctx) {
  const {m, p} = ctx, idA = `data-id="${esc(e.id)}"`, P = m.entities[m.playerOf?.[e.id]] || e, f = e.features || 0;
  const off = e.state === 'off' || e.state === 'standby';
  const power = f & (MP.on | MP.off) ? amSwitch('mpower', 'power', 'Power', !off, {attrs: `${idA} data-v="${off ? 'on' : 'off'}"`, disabled: off ? !(f & MP.on) : !(f & MP.off)}) : '';
  if (off) return power || null;
  const playing = e.state === 'playing', can = bit => !!(f & bit);
  const tb = (cmd, ic, label, ok) => `<button type="button" class="iconbtn${cmd === 'toggle' ? ' playbtn am-play' : ''}" data-act="media" data-cmd="${cmd}" ${idA} data-stay aria-label="${label}" data-tip="${label}"${ok ? '' : ' disabled'}>${icon(ic)}</button>`;
  const transport = can(MP.play) || can(MP.pause) || can(MP.next) || can(MP.prev)
    ? `<div class="gn am-ctl am-tp"><div class="am-ch"><span>${esc(e.title || e.app || (playing ? 'Playing' : e.state === 'paused' ? 'Paused' : 'Nothing playing'))}</span>${e.title && e.artist ? `<b class="val">${esc(e.artist)}</b>` : ''}</div>
      <div class="am-tpb">${tb('prev', 'prev', 'Previous', can(MP.prev))}${tb('toggle', playing ? 'pause' : 'play', playing ? 'Pause' : 'Play', can(playing ? MP.pause : MP.play))}${tb('next', 'next', 'Next', can(MP.next))}</div></div>` : '';
  const vol = volumeRow(e, {m, labels: true});
  const volume = vol ? `<div class="gn am-ctl am-vol"><div class="am-ch"><span>${e.volumeFrom && m.entities[e.volumeFrom] ? `Volume · ${esc(m.entities[e.volumeFrom].name)}` : 'Volume'}</span></div>${vol.replace(/<button /g, '<button data-stay ')}</div>` : '';
  const c = P.ctl || {}, k = P.id === e.id ? idA : `data-id="${esc(P.id)}"`;
  const pick = (kind, ic, label) => (c[kind] ? amRow('media-pick-open', ic, label, {value: c[kind].now || 'Choose', chev: true, stay: true, attrs: `${k} data-k="${kind}"`}) : '');
  const others = groupable(m, P, playerOrder(m, p));
  const group = P.group?.length || others.length ? amRow('group-open', 'group', 'Play together', {value: P.group?.length ? groupNote(m, P) : `${others.length} can join`, chev: true, stay: true, attrs: k}) : '';
  const remote = P.remote ? amRow('remote-open', 'remote', 'Virtual remote', {value: REMOTE_NAMES[P.remote.platform] || '', chev: true, stay: true, attrs: k}) : '';
  return power + transport + volume + pick('source', 'input', 'Source') + pick('sound', 'speaker', 'Sound mode') + group + remote
    + amRow('player-open', 'music', 'Open player', {sub: 'Art, progress and every control', chev: true, stay: true, attrs: k}) || null;
}

/**
 * The Action Menu for one thing (4.1.0; the shared press-and-hold menu before it): its header (icon, name, room and state, the
 * Favorites star where it can be one), then Controls, Device options, Organization (Rename, Appearance, Move, Hide), Behavior and
 * More, each only when it has something. Rename, Appearance, Move and Hide open a page of their own (`s.sub`, `s.renaming`), and
 * Back comes back here. `s.haName` is Home Assistant's own name, shown whenever an alias is set so a renamed item never hides what it is.
 */
export function menuSheet(ctx, s) {
  const {m, p} = ctx, id = s.id, isArea = id.startsWith('area.');
  const pz = m.ptzItems?.[id];   // a PTZ camera's position or patrol
  const fx = !pz && m.fxItem?.(id);   // a light's effect, preset or color (lightfx.js)
  const sensor = !isArea && !m.entities[id] ? m.sensors?.[id] || m.readings?.[id] || m.sensorItem?.(id) : null;   // a room sensor, held in the history panel; any sensor shortcut (item 167)
  const e = isArea ? null : m.entities[id] || sensor;
  const alias = p.aliases[id], name = itemName(m, id), title = alias || name;
  const roomName = isArea ? '' : m.rooms[e?.room]?.name || '';
  const ic = pz ? icon(pz.kind === 'patrol' ? 'rotate' : pz.home ? 'home' : 'pin') : fx ? icon(fx.kind === 'color' ? 'brush' : 'sparkles') : isArea ? icon(roomIcon(name)) : sensor ? (sensor.kind === 'reading' ? entityIcon(sensor) : icon(sensor.kind === 'humidity' ? 'droplet' : 'thermo')) : e?.kind === 'climate' ? icon('thermo') : e?.kind === 'camera' || String(id).startsWith('camera.') ? icon('camera') : entityIcon(e || {id});
  const tone = e?.kind === 'light' && e.on ? `background:rgba(${glowOf(e)},.22);color:rgb(${glowOf(e)})` : 'background:rgba(var(--glow),.16);color:var(--accent)';
  // The real ID at the foot, for troubleshooting (Settings → This Device). With it on, an item with no room says so instead of showing its ID twice.
  const idLine = p.showIds && !pz && !fx ? menuIdLine(id) : '';
  const where = fx ? `${{effect: 'Effect', preset: 'Preset', color: 'Color'}[fx.kind]} on ${itemName(m, fx.light)}` : pz ? `${pz.kind === 'patrol' ? 'Patrol' : 'Position'} on ${itemName(m, pz.cam)}`
    : isArea ? 'Room' : [roomName, amState(e)].filter(Boolean).join(' · ') || (idLine ? 'No room' : id);
  const sub = alias ? `${where} · ${fx ? 'default name' : pz ? 'UniFi Protect name' : 'Home Assistant name'}: ${s.haName}` : where;
  const favs = p.shortcuts || [];
  const star = !p.locked && (e || fx) && favEligible(m, id, favs) ? favStar(id, favs.includes(id), title, {busy: !!ctx.favBusy?.has(`home|${id}`)}) : '';
  const head = amHead({ic, iconStyle: tone, title, sub, star});
  const foot = amFoot(idLine || (p.locked ? '<span>Interface locked</span>' : ''));
  const idA = `data-id="${esc(id)}"`, user = ctx.userName || 'this user';

  if (s.renaming) {
    const scopes = [['local', 'This display', 'Only this display uses this name.']];
    if (ctx.admin) scopes.push(['all', ctx.sharedOk ? 'Every display, on every account' : `Every display signed in as ${user}`, `The same name on each of them${ctx.sharedOk ? ', as each comes online' : ''}. Nothing else on them changes.`]);
    if (s.haRenamable) scopes.push(['ha', 'Home Assistant & every display', 'Its name in Home Assistant itself, for everyone. Automations keep working and its ID stays the same.']);
    // 4.1.0: with Home Assistant chosen, its device can take the name too (the device's own name in Home Assistant; its ID stays too)
    const dev = s.haRenamable && s.haDevice ? `<label class="am-check" data-am-dev><input type="checkbox" data-am-device value="${esc(s.haDevice.id)}"><span><b>Also rename its device</b><small>${esc(`“${s.haDevice.name}” in Home Assistant’s device list`)}</small></span></label>` : '';
    return `${amSubHead('Rename', title)}<label class="am-field"><span class="am-flabel">Name</span><input class="field" data-alias-input value="${esc(title)}" maxlength="60" placeholder="${esc(s.haName)}" autocomplete="off"></label>
      ${scopes.length > 1 ? `<div class="sect-t am-gt">Apply change to</div><div class="am-scope" role="radiogroup" aria-label="Apply change to">${scopes.map(([v, a, b], i) => `<label><input type="radio" name="am-scope" value="${v}"${i ? '' : ' checked'}><span><b>${esc(a)}</b><small>${esc(b)}</small></span></label>`).join('')}</div>` : amNote('Only this display uses this name. Home Assistant isn’t changed.')}
      ${dev}
      ${alias ? amNote(`<button class="linkbtn" data-act="alias-reset" ${idA}>Use “${esc(s.haName)}” again</button>`) : ''}
      ${s.haRenamable ? amNote('Home Assistant entity IDs stay unchanged. Registry changes are administrator-only.') : ''}
      <div class="am-bar"><button class="btn" data-act="sheet-back">Cancel</button><button class="btn primary" data-act="alias-save" ${idA}>Save changes</button></div>`;
  }

  const sec = s.section, shortcut = sec === 'shortcuts', homeMedia = sec === 'home-media', climateSc = sec === 'climate-sc', homeCam = sec === 'home-camera', camSc = !!sec?.startsWith('camsc:');
  const own = itemActions(ctx, id, sec, s.tile || null).filter(a => !p.locked || !isLockedAct(a[0]));
  const live = e && !isArea && !sensor && e.available !== false && amControls(e, ctx);
  const tupleRow = a => {
    const [act, i, label, sub2, attrs = '', on] = a;
    if (on != null) return amSwitch(act, i, label, on, {sub: sub2, attrs});
    return amRow(act, i, label, {value: DRILL_ACTS.has(act) ? '' : sub2, sub: DRILL_ACTS.has(act) ? sub2 : '', chev: DRILL_ACTS.has(act), stay: AM_STAY.has(act) || DRILL_ACTS.has(act), attrs});
  };
  const ownRows = own.filter(a => (!AM_DROP.has(a[0]) || (a[0] === 'toggle' && !live)) && !(live && a[0] === 'color') && !(live && e.kind === 'media' && (a[0] === 'media' || a[0] === 'mpower')));   // the live controls have their own Color & effects row
  // A switch, an automation or a toggle helper: its Turn on and Turn off as one switch, which stays to show the change.
  const power = !live && e && own.find(a => a[0] === 'toggle') ? amSwitch('toggle', 'power', e.kind === 'automation' ? 'Enabled' : 'Power', !!e.on, {attrs: idA}) : '';
  // What it did, and when: with its controls, named for what it is (as approved: Lock history, Garage history …).
  const hk = e && !sensor && stateKind(e);
  const history = hk ? amRow('state-history', 'history', AM_HISTORY[hk] || 'History', {chev: true, stay: true, attrs: idA}) : '';
  // A thermostat's Temperature history (4.1.0): its room's temperature graph when the room has a sensor PG Dash reads, else Home
  // Assistant's own history of the thermostat (its details dialog), never a page with nothing on it.
  const temps = e?.kind === 'climate' && e.room && roomSensors(m, e.room, p).some(x => x.kind === 'temperature');
  const tempHistory = e?.kind === 'climate' ? (temps ? amRow('sensor-history', 'history', 'Temperature history', {value: m.rooms[e.room]?.name || '', chev: true, stay: true, attrs: `data-room="${esc(e.room)}" data-kind="temperature"`})
    : amRow('more', 'history', 'Temperature history', {sub: 'In Home Assistant’s details', chev: true, attrs: idA})) : '';
  const controls = (live || '') + power + ownRows.filter(a => !DEVICE_OPTS.has(a[0]) && a[0] !== 'ask-first' && a[0] !== 'space-toggle' && a[0] !== 'toggle').map(tupleRow).join('') + history + tempHistory;
  // A camera's favorites (179): everyone sees them, an administrator can change them.
  const camFavs = e?.kind === 'camera' && !p.locked && (camScIds(ctx, id).length || ctx.admin) ? amRow('am-sub', 'star', 'Camera favorites', {chev: true, stay: true, value: `${camScIds(ctx, id).length}`, attrs: 'data-v="camfav"'}) : '';
  const options = ownRows.filter(a => DEVICE_OPTS.has(a[0])).map(tupleRow).join('') + camFavs + (shortcut && !p.locked ? amRow('add-sc', 'plus', 'Add more favorites', {sub: 'Scripts, scenes, lights & more', chev: true, stay: true}) : '');
  const details = e && !own.some(a => a[0] === 'more') ? amRow('more', e.kind === 'opening' || e.kind === 'safety' || sensor ? 'clock' : 'home', e.kind === 'opening' || e.kind === 'safety' || sensor ? 'History & details' : 'Home Assistant details', {chev: true, attrs: idA}) : '';
  const more = details;
  if (p.locked) return `${head}${amGroup('Controls', controls)}${amGroup('More', more)}${amNote(`${icon('lock')} Interface lock is on, so this can’t be renamed, moved or hidden. Turn it off in Settings.`)}${foot}`;

  // Organization's pages: what Appearance, Move and Hide hold for this item. A page with nothing on it isn't offered.
  const pics = !isArea && !sensor && e && !e.laundry && !tileOnlyPhoto(id) ? photoRows(ctx, id) : '';   // GitHub #43: those are a tile's own menu's
  const iconRow = e && !isArea && !sensor && !e.laundry ? amRow('icon-open', ICON_CHOICES.includes(e.pgIcon) ? e.pgIcon : 'brush', 'Change icon', {value: e.pgIcon ? 'Chosen here' : 'Default', chev: true, stay: true, attrs: idA}) : '';
  const camOrder = camSc && ctx.admin && camScIds(ctx, `camera.${sec.slice(6)}`).length > 1;
  const moveRows = [
    camSc ? (camOrder ? amRow('move', 'grip', 'Reorder', {sub: 'In this camera’s favorites · every display', attrs: `data-sec="${esc(sec)}"`}) : '')
      : sec === 'thermostats' ? amRow('page-arrange', 'grip', 'Reorder', {sub: 'On the Climate page', attrs: 'data-v="climate"'})
      : sec && !homeCam && !(homeMedia && homePlayers(ctx).ids.length < 2) ? amRow('move', 'grip', 'Reorder', {sub: `In ${shortcut ? 'the favorites' : sectionLabel(m, sec)}`, attrs: `data-sec="${esc(sec)}"`}) : '',
    !isArea && (PLACEABLE.has(id.split('.')[0]) || id.startsWith('media_player.')) ? amRow('place-open', 'home', 'Move to another room', {value: roomName ? `Now in ${roomName}` : 'Choose its room', chev: true, stay: true, attrs: idA}) : '',
  ].join('');
  const hideRow = camSc ? (ctx.admin ? amRow('hide-item', 'eyeoff', 'Remove from this camera', {sub: 'On every display · an admin can add it again', attrs: `data-sec="${esc(sec)}" ${idA}`}) : '')
    : homeCam ? amRow('hide-item', 'eyeoff', 'Hide from Home Screen', {sub: 'It stays on Security · show it again in Settings → Home Page', attrs: `data-sec="${HOME_CARDS}" data-id="card.camera"`})
    : pz && pz.kind === 'preset' && !pz.home ? amRow('hide-item', 'trash', 'Remove position', {sub: 'Only from this display · add it again any time', attrs: `${idA} data-sec="${esc(sec)}"`})
    : sec && !shortcut ? amRow('hide-item', 'eyeoff', climateSc ? 'Remove from Climate' : homeMedia ? 'Remove from Home' : `Hide from ${sectionLabel(m, sec)}`, {sub: climateSc ? 'You can add it again' : homeMedia ? 'Add it back with + Add' : sec === 'players' ? 'Everywhere on this display' : sec.startsWith('sensors:') ? 'And leave it out of the room’s reading' : 'On this display · bring it back from Hidden items', attrs: `data-sec="${esc(sec)}" ${idA}`}) : '';
  // Hide on every display of this login (admins): the same section, on each of them. Sections that are a display's own list (its
  // favorites, Home's players, a camera's favorites, PTZ positions) aren't offered.
  // 4.1.0: with Home Assistant's system data, on every account's displays too (each as it comes online).
  const hideAll = ctx.admin && sec && !shortcut && !homeMedia && !climateSc && !homeCam && !camSc && !pz && ((ctx.displayCount || 0) > 1 || ctx.sharedOk)
    ? amRow('hide-all', 'monitor', ctx.sharedOk ? 'Hide on every display, on every account' : `Hide on every display signed in as ${user}`, {sub: ctx.sharedOk ? `From ${sectionLabel(m, sec)} · each display as it comes online` : `From ${sectionLabel(m, sec)}, on ${ctx.displayCount} displays`, attrs: `data-sec="${esc(sec)}" ${idA}`}) : '';
  const hideRows = hideRow + hideAll;
  if (s.sub === 'appearance') return `${amSubHead('Appearance', title)}${amGroup('', iconRow + pics)}${foot}`;
  if (s.sub === 'move') return `${amSubHead('Move', title)}${amGroup('', moveRows)}${foot}`;
  if (s.sub === 'hide') return `${amSubHead('Hide', title)}${amGroup('', hideRows)}${amNote('Hiding only takes it off this part of PG Dash. It stays in Home Assistant, and Favorites, All off and the rest are unchanged.')}${foot}`;
  if (s.sub === 'camfav' && e?.kind === 'camera') return camFavPage(ctx, s, e, title) + foot;
  if (s.sub === 'hpick' && e?.kind === 'helper') return `${amSubHead('Choice', title)}${amGroup('', amHelperPick(e))}${foot}`;
  if (s.sub === 'climfan' && e?.kind === 'climate') return `${amSubHead('Fan & presets', title)}${amGroup('', amClimateFan(e))}${foot}`;
  if (s.sub === 'tile' && s.tile) return `${amSubHead('This tile', title)}<!--am-tile-group-->${foot}`;
  // 4.1.0: Every display (administrators, with more than one display on this login): one setting of this item at a time, copied from
  // this display onto each of them. Reordering stays each display's own; hiding is on Hide.
  const syncRows = ctx.admin && !p.locked && e && !isArea && ((ctx.displayCount || 0) > 1 || ctx.sharedOk) ? amSyncRows(ctx, e, {own, favs, fx: !!fx, movable: !!moveRows, roomName}) : '';
  if (s.sub === 'sync' && syncRows) return `${amSubHead('Every display', title)}${amNote(`Choose one setting to copy from this display to ${ctx.sharedOk ? 'every display, on every account (each as it comes online)' : `every display signed in as ${esc(user)}`}. Everything else on them stays as it is.`)}${amGroup('', syncRows)}${hideAll ? amGroup('', hideAll) : ''}${amNote('Reordering stays each display’s own.')}${foot}`;   // the card fills in the tile's own rows (tiles.js)

  const sub1 = (v, ic2, label, value = '') => amRow('am-sub', ic2, label, {chev: true, stay: true, value, attrs: `data-v="${v}"`});
  const rm = own.find(a => a[0] === 'space-toggle');
  const org = amRow('rename', 'pencil', 'Rename', {value: alias ? 'Renamed here' : '', chev: true, stay: true, attrs: idA})
    + (iconRow || pics ? sub1('appearance', 'shapes', 'Appearance', e?.pgIcon ? 'Custom icon' : '') : '')
    + (moveRows ? sub1('move', 'move', 'Move', roomName) : '')
    + (hideRows ? sub1('hide', 'eyeoff', 'Hide') : '')
    + (s.tile && !p.locked ? sub1('tile', 'grid', 'This tile') : '')
    + (syncRows ? sub1('sync', 'monitor', 'Every display', ctx.sharedOk ? 'All accounts' : `${ctx.displayCount}`) : '')
    + (rm ? tupleRow(rm) : '');
  const behavior = own.filter(a => a[0] === 'ask-first').map(a => amSwitch(a[0], a[1], a[2], a[5], {attrs: a[4]})).join('') + amAllOff(e, p) + amMonitor(e, p)
    + (e?.kind === 'climate' ? amRow('set-open', 'settings', 'Climate & Weather settings', {chev: true, attrs: 'data-v="climate"'}) : '');
  return `${head}${amGroup('Controls', controls)}${amGroup('Device options', options)}${amGroup('Organization', org)}${amGroup('Behavior', behavior)}${amGroup('More', more)}${foot}`;
}

/** A camera's favorites (179) as a list: a row runs it (a lock still asks before it unlocks); an administrator's star keeps or drops it, for every display. */
function camFavPage(ctx, s, cam, title) {
  const {m, p} = ctx, ids = camScIds(ctx, cam.id), admin = !!ctx.admin && !p.locked, seen = [...new Set([...(s.seen || []), ...ids])].filter(id => m.entities[id]);
  const rows = (admin ? seen : ids).map(id => {
    const x = m.entities[id], nm = p.aliases?.[id] || (x.kind === 'light' ? x.name : x.fullName || x.name);
    return amFxRow({act: 'cam-sc-run', attrs: `data-id="${esc(id)}"`, ic: x.kind === 'lock' ? 'lock' : x.kind === 'cover' ? 'garage' : x.kind === 'light' ? 'bulb' : x.kind === 'fan' ? 'fan' : 'sparkle', name: nm, sub: m.rooms[x.room]?.name || '', stay: false,
      star: admin ? favStar(id, ids.includes(id), nm, {scope: `cam:${cam.id}`, busy: !!ctx.favBusy?.has(`cam:${cam.id}|${id}`)}) : ''});
  }).join('');
  return `${amSubHead('Camera favorites', title)}${amGroup('Shared camera favorites', rows || '')}${!rows ? amNote('No favorites on this camera yet.') : ''}
    ${admin ? `${amNote('Stars update shared camera favorites on managed displays.')}${amGroup('', ids.length < CAM_SC_MAX ? amRow('cam-sc-add', 'plus', 'Add camera favorite', {chev: true, stay: true, attrs: `data-id="${esc(cam.id)}"`}) : '')}` : ''}`;
}

/** Behavior: whether All off (All media off for a speaker or TV, Open all and Close all for a shade) includes it, as a switch. */
function amAllOff(e, p) {
  if (e?.id?.startsWith('media_player.')) return amSwitch('alloff-toggle', 'power', 'Include in All media off', !(p.allOffSkip || []).includes(e.id), {attrs: `data-id="${esc(e.id)}"`});
  if (!e?.id || !(e.kind === 'light' || e.kind === 'fan' || (e.kind === 'switch' && !e.laundry) || (e.kind === 'cover' && !e.access))) return '';
  const out = isHeldOut(p, e), shade = e.kind === 'cover';
  return amSwitch('alloff-toggle', 'power', shade ? 'Include in Open all and Close all' : 'Include in All Off', !out,
    {sub: out && isAppliance(e) && !(p.allOffSkip || []).includes(e.id) ? 'An appliance: left on by All off unless you include it' : '', attrs: `data-id="${esc(e.id)}"`});
}

/** Behavior: whether Around the house counts it (Lights on, and Locks & garage), on this display. Not All off, not Protect. */
/** The Every display page's rows: each setting this item has, with this display's value; a tap copies it to the others. */
function amSyncRows(ctx, e, {own, favs, fx, movable, roomName}) {
  const {m, p} = ctx, id = e.id, idA = `data-id="${esc(id)}"`;
  const row = (prop, ic, label, value, extra = '') => amRow('prop-all', ic, label, {value, sub: 'Copy to every display', attrs: `${idA} data-prop="${prop}"${extra}`});
  // Favorites, as approved: put it on every display, or take it off every display (each display's own order is kept)
  const favPair = (fid, name) => amRow('prop-all', 'star', `Favorite on every display${name ? `: ${name}` : ''}`, {sub: 'Added at the end where there’s room', attrs: `${idA} data-prop="fav" data-on="1"${fid ? ` data-fid="${esc(fid)}"` : ''}`})
    + amRow('prop-all', 'staroff', `Remove from every display${name ? `: ${name}` : ''}`, {sub: 'Every other favorite stays', attrs: `${idA} data-prop="fav" data-on="0"${fid ? ` data-fid="${esc(fid)}"` : ''}`});
  const lightFavs = e.kind === 'light' ? (favs || []).filter(x => isFxId(x) && shortcutItem(m, x)?.light === id) : [];
  return [
    favEligible(m, id, favs) ? favPair('', '') : '',
    ...lightFavs.map(x => favPair(x, shortcutItem(m, x)?.name || x)),
    fx ? '' : row('name', 'pencil', 'Name', p.aliases?.[id] ? `“${p.aliases[id]}”` : 'Home Assistant’s'),
    fx || e.laundry ? '' : row('icon', 'shapes', 'Icon', p.icons?.[id] ? 'Chosen here' : 'Default'),
    movable && PLACEABLE.has(id.split('.')[0]) ? row('place', 'move', 'Room in PG Dash', p.placed?.[id] != null ? roomName || 'Chosen here' : 'From Home Assistant') : '',
    own.some(a => a[0] === 'ask-first') ? row('ask', 'shield', 'Ask before', (p.askFirst || []).includes(id) ? 'On' : 'Off') : '',
    amAllOff(e, p) ? row('alloff', 'power', id.startsWith('media_player.') ? 'Include in All media off' : e.kind === 'cover' ? 'Include in Open all and Close all' : 'Include in All Off', isHeldOut(p, e) ? 'Off' : 'On') : '',
    e.kind === 'light' && countsAsLight(e) && e.room ? row('monitor', 'eye', 'Include in Home monitor', (p.lightsIgnored || []).includes(id) ? 'Off' : 'On') : '',
    e.kind === 'lock' || (e.kind === 'cover' && e.access) ? row('watch', 'eye', 'Include in Home monitor', (p.secureIgnored || []).includes(id) ? 'Off' : 'On') : '',
    e.kind === 'safety' ? row('safety', 'eye', 'Alert on this display', (p.safetyIgnored || []).includes(id) ? 'Off' : 'On') : '',
    // 4.1.0: a door or window's type, and a TV's volume from a sound bar, as this display has them
    e.kind === 'opening' ? row('contact', 'door', 'Door or window type', p.contactKinds?.[id] ? CONTACT_WORDS[p.contactKinds[id]]?.[0] || 'Chosen here' : 'Automatic') : '',
    e.kind === 'media' && volumeChoices(m, e).length ? row('volume', 'vol', 'Volume from', e.volumeFrom ? m.entities[e.volumeFrom]?.name || 'Chosen here' : 'Its own') : '',
  ].join('');
}

function amMonitor(e, p) {
  if (e?.kind === 'light' && countsAsLight(e) && e.room) { const out = (p.lightsIgnored || []).includes(e.id); return amSwitch(out ? 'lon-include' : 'lon-exclude', 'eye', 'Include in Home monitor', !out, {attrs: `data-id="${esc(e.id)}"`}); }
  if (e?.kind === 'lock' || (e?.kind === 'cover' && e.access)) { const out = (p.secureIgnored || []).includes(e.id); return amSwitch('son-exclude', 'eye', 'Include in Home monitor', !out, {attrs: `data-id="${esc(e.id)}"`}); }
  // 257: a smoke, CO, gas or leak sensor off Home's alerts (Around the house); Security, Alerts and the News Feed keep it
  if (e?.kind === 'safety') { const out = (p.safetyIgnored || []).includes(e.id); return amSwitch('safe-exclude', 'eye', 'Alert on this display', !out, {sub: out ? 'Off · Security and Alerts still list it' : 'On Home and the bell · off, Security and Alerts still list it', attrs: `data-id="${esc(e.id)}"`}); }
  return '';
}

const ROOM_PLAYERS = 3;   // a room panel folds the rest away

/**
 * A room's full panel: Lights, then Fans, then Scenes and Media (the speakers and TVs on in Settings → Media), each under its own heading. Lights and fans
 * keep this display's order and hiding (the same section as the room's tiles on Home).
 */
export function roomSheet(ctx, roomId, {showOffline = false, showPlayers = false} = {}) {
  const {m} = ctx, R = roomOf(ctx, roomId);
  if (!R) return '';
  const sec = `room:${roomId}`, ids = roomDeviceIds(ctx, roomId, true);
  const lights = ids.filter(id => m.entities[id].kind === 'light'), fans = ids.filter(id => m.entities[id].kind === 'fan');
  const allSwitches = ids.filter(id => m.entities[id].kind === 'switch'), washSw = allSwitches.filter(id => m.entities[id].laundry), switches = allSwitches.filter(id => !m.entities[id].laundry), covers = ids.filter(id => m.entities[id].kind === 'cover');
  const appl = ids.filter(id => ['humidifier', 'vacuum'].includes(m.entities[id].kind)), applOn = appl.filter(id => m.entities[id].available && airvacBusy(m.entities[id])).length;
  const locks = ids.filter(id => m.entities[id].kind === 'lock'), doors = ids.filter(id => m.entities[id].kind === 'opening');
  const switchesOn = switches.filter(id => m.entities[id].on).length, coversOpen = covers.filter(id => ['open', 'opening'].includes(m.entities[id].state)).length;
  // Washers and dryers (GitHub #16): one tile each, and the sensors put here by hand for them fold into it
  const wash = R.space ? [] : roomLaundry(m, {...R, id: roomId}, ids), washSensors = new Set(wash.flatMap(a => a.sensors || []));
  const lines = arranged(ctx.p, sec, (R.readings || []).filter(id => m.readings[id] && !washSensors.has(id)));
  const washing = R.space ? [] : roomLaundry(m, {...R, id: roomId}).filter(a => a.phase === 'running');   // GitHub #58
  const real = lights.map(id => m.entities[id]).filter(countsAsLight);
  const lightsOn = real.filter(e => e.on).length, fansOn = fans.filter(id => m.entities[id].on).length;
  const players = R.space ? [] : roomPlayersOn(ctx.p, m, roomId), few = players.length > ROOM_PLAYERS + 1 && !showPlayers ? players.slice(0, ROOM_PLAYERS) : players;
  const scenes = arranged(ctx.p, `scenes:${roomId}`, (R.scenes || []).filter(id => m.entities[id])).length || ctx.arrange === `scenes:${roomId}` ? sceneChips(ctx, roomId) : '';
  // All off (3.7.1: switches too, but not appliances or anything held out)
  // Item 140: a room that has something All off could turn off keeps the button's space while nothing is on, so the heading
  // (and a long name that wraps beside it) doesn't change height when a light comes on. The space is empty, not a faded button.
  const hasOff = real.length + fans.length > 0 || switches.some(id => !isHeldOut(ctx.p, m.entities[id]));
  const anyOn = lightsOn + fansOn > 0 || switches.some(id => m.entities[id].on && !m.entities[id].laundry && !isHeldOut(ctx.p, m.entities[id]));
  const cols = n => (n > 2 ? 3 : 2);
    // Device tiles (item 111): Small and Small with photos make the panel's tiles short; the players follow, as with Short before.
  const tsize = deviceTileSize(ctx.p, ctx.layout?.name), short = tsize === 'small' || tsize === 'smallphoto', dts = short ? ' dt-s' : '';
  // Offline devices fold away behind "N offline" (all show while arranging), so working ones stay on top.
  const arranging = ctx.arrange === sec;
  const group = (title, sub, list) => {
    const off = list.filter(id => !m.entities[id].available), fold = !arranging && off.length > 1;
    const shown = fold && !showOffline ? list.filter(id => m.entities[id].available) : list;
    return `<div class="rs-group" data-key="rs-${title}"><div class="sect-t">${title}<span class="n">${esc(sub)}</span></div>
    ${shown.length ? `<div class="tiles${dts}" ${sectionAttr(sec)} style="grid-template-columns:repeat(${cols(list.length)},1fr)">${roomTiles(ctx, roomId, shown).join('')}</div>` : ''}
    ${fold ? `<button class="chip ghost more-off" data-act="room-offline" aria-expanded="${showOffline}">${icon(showOffline ? 'minus' : 'plus')}${showOffline ? 'Hide' : 'Show'} ${off.length} offline</button>` : ''}</div>`;
  };
  const own = R.space ? R.items.length : R.lights.length + R.fans.length + (R.switches || []).length + (R.appliances || []).length + (R.covers || []).filter(id => !m.entities[id].access).length;
  const nothing = !ids.length && !lines.length && !wash.length ? `<div class="empty">${own ? 'Everything here is hidden on this display.' : R.space ? 'Nothing added yet. Hold the card on Home and choose Add devices.' : 'No lights, fans, switches or shades in this room.'}</div>` : '';
  const status = [lightsOn ? `${lightsOn} light${lightsOn === 1 ? '' : 's'} on` : '', fansOn ? `${fansOn} fan${fansOn === 1 ? '' : 's'} on` : '', switchesOn ? `${switchesOn} switch${switchesOn === 1 ? '' : 'es'} on` : '', coversOpen ? `${coversOpen} open` : '', washing.length ? washingText(washing) : '', airvacRoomText(appl.map(id => m.entities[id]))].filter(Boolean).join(' · ') || 'Everything is off';
  // The room's readings sit at the right of the title line: temperature at the title's size, humidity under it.
  // Each opens that reading's history graph.
  const rd = (kind, v, text, cls) => `<button class="${cls}" data-act="sensor-history" data-room="${esc(roomId)}" data-kind="${kind}" aria-label="${kind === 'humidity' ? 'Humidity' : 'Temperature'} ${esc(v)}: show history">${esc(text)}</button>`;
  const tv = `${Math.round(R.temperature)}°`, hv = `${Math.round(R.humidity)}%`;
  const reads = R.temperature != null || R.humidity != null ? `<div class="rs-read">${R.temperature != null ? rd('temperature', tv, tv, 'rs-t num') : ''}${R.humidity != null ? rd('humidity', hv, `${hv} humidity`, 'rs-h') : ''}</div>` : '';
  // Room photo in the popup (item 120): the room's picture as a band behind this heading only; no picture, the heading as before.
  const pic = ctx.p.roomPopPhoto ? roomPicLayer(ctx, R) : '';
  // Room activity (item 122): a clock button, for real rooms, while the display hasn't turned it off. Nothing loads until it's tapped.
  // On a phone the heading has no room for it (the room's name would be cut), so it's a button at the end of the panel there.
  const hasAct = ctx.p.roomActivity !== false && !R.space, phone = ctx.layout?.name === 'phone';
  // Room activity is a clock button in the heading on every layout (3.7.1: phones too, in place of a chip at the end).
  const actBtn = hasAct ? `<button class="iconbtn rs-act" data-act="room-activity" data-room="${esc(roomId)}" aria-label="Room activity" title="Room activity">${icon('clock')}</button>` : '';
  // A room's camera (item 124): its cameras as Security shows them (not hidden, online), while the display hasn't turned it off.
  // In the heading beside Room activity; on a phone, beside it at the end of the panel. Nothing streams until one is opened.
  const cams = ctx.p.roomCamera !== false && !R.space ? roomCams(ctx, R) : [];
  const camLabel = cams.length === 1 ? `Camera: ${itemName(m, cams[0])}` : `Cameras (${cams.length})`;
  const camBtn = cams.length && !phone ? `<button class="iconbtn rs-cam" data-act="room-cam" data-room="${esc(roomId)}" aria-label="${esc(camLabel)}" title="${esc(camLabel)}">${icon('camera')}</button>` : '';
  const camChip = cams.length && phone ? `<button class="chip ghost rs-cam-row" data-act="room-cam" data-room="${esc(roomId)}">${icon('camera')}${cams.length === 1 ? 'Camera' : `${cams.length} cameras`}</button>` : '';
  const actRow = camChip ? `<div class="rs-group rs-end-row" data-key="rs-activity">${camChip}</div>` : '';
  // Airing tips (item 123): one quiet line under the status, only when the display turned them on and there's something to say.
  const tip = ctx.p.airTips ? airTip(m, R, ctx.units?.temp) : null;
  const tipLine = tip ? `<span class="rs-tip" data-tip="${tip.kind}">${icon(tip.icon)}${esc(tip.text)}</span>` : '';
  return `<div class="sheet-h${pic ? ' rs-ph' : ''}">${pic}${pic ? '' : `<span class="iconbtn" style="background:var(--track)">${icon(roomIcon(R.name))}</span>`}<div class="rs-title"><h2>${esc(R.name)}</h2><span>${esc(status)}</span>${tipLine}</div>${reads}<span class="end" style="display:flex;gap:8px">${camBtn}${actBtn}${anyOn ? `<button class="chip rs-off" data-act="room-off" data-room="${esc(roomId)}" aria-label="Turn off the lights and fans" title="Lights and fans">${icon('power')}<span class="lbl">All off</span></button>` : hasOff ? `<span class="chip rs-off rs-keep" aria-hidden="true">${icon('power')}<span class="lbl">All off</span></span>` : ''}${closeX}</span></div>
    <div class="room-panel" data-tiles="${short ? 'short' : 'large'}">
      ${lights.length ? group('Lights', real.length ? `${lightsOn} of ${real.length} on` : '', lights) : ''}
      ${fans.length ? group('Fans', fansOn ? `${fansOn} on` : 'Off', fans) : ''}
      ${wash.length || washSw.length ? `<div class="rs-group" data-key="rs-laundry"><div class="sect-t">Laundry<span class="n">${esc((n => (n ? `${n} running` : 'Not running'))(wash.filter(a => a.phase === 'running').length + washSw.filter(id => m.laundry?.find(a => a.id === m.entities[id].laundry)?.phase === 'running').length))}</span></div><div class="tiles${dts}" ${washSw.length ? sectionAttr(sec) : ''} style="grid-template-columns:repeat(${cols(wash.length + washSw.length)},1fr)">${roomTiles(ctx, roomId, washSw).join('')}${wash.map(a => laundryRoomTile(a, ctx.use24, ctx.now)).join('')}</div></div>` : ''}
      ${switches.length ? group('Switches', switchesOn ? `${switchesOn} on` : 'Off', switches) : ''}
      ${appl.length ? group('Appliances', applOn ? `${applOn} running` : 'Not running', appl) : ''}
      ${covers.length ? group('Shades & covers', coversOpen ? `${coversOpen} open` : 'Closed', covers) : ''}
      ${locks.length ? group('Locks', (n => (n ? `${n} unlocked` : 'Locked'))(locks.filter(id => m.entities[id].locked !== true).length), locks) : ''}
      ${doors.length ? group('Doors & windows', (n => (n ? `${n} open` : 'Closed'))(doors.filter(id => m.entities[id].open || !m.entities[id].available).length), doors) : ''}
      ${nothing}
      ${lines.length ? `<div class="rs-group" data-key="rs-lines"><div class="sect-t">Sensors</div><div class="rs-lines" ${sectionAttr(sec)}>${lines.map(id => { const x = m.readings[id], b = itemBits(ctx, sec, id); return `<button class="page-row${x.lit ? ' lit' : ''}${b.cls}" ${b.on ? '' : `data-act="more" data-id="${esc(id)}"`} ${b.attrs} data-key="rl-${esc(id)}${b.on ? '-mv' : ''}">${b.badge}<span class="ic">${entityIcon(x)}</span><b>${esc(x.name)}</b><small class="num">${esc(x.text)}</small></button>`; }).join('')}</div></div>` : ''}
      ${scenes ? `<div class="rs-group" data-key="rs-scenes"><div class="sect-t">Scenes</div>${scenes}</div>` : ''}
      ${players.length ? `<div class="rs-group rs-media" data-key="rs-media"><div class="sect-t">Media</div>${few.map(e => playerRow(e, ctx, {hold: `data-hold="${esc(e.id)}" data-sec="players"`, multi: short || players.length > 1, roomId})).join('')}
        ${players.length > ROOM_PLAYERS + 1 ? `<button class="chip ghost more-off" data-act="room-players" aria-expanded="${showPlayers}">${icon(showPlayers ? 'minus' : 'plus')}${showPlayers ? 'Show fewer' : `Show ${players.length - few.length} more`}</button>` : ''}</div>` : ''}
      ${actRow}
    </div>`;
}

/**
 * A humidifier's or dehumidifier's popup (item 164): on and off, the humidity now and the target (− and +, in its own steps and
 * range), and its modes. A robot vacuum's: what it's doing and its battery, Start or Pause, Dock and Locate as it allows, and its
 * fan speeds. Every button is a Home Assistant call; nothing here changes the dashboard.
 */
export function airvacSheet(ctx, id) {
  const e = ctx.m.entities[id];
  if (!e) return '';
  const R = ctx.m.rooms[e.room], text = airvacStatus(e), busy = e.available && airvacBusy(e);
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:${busy ? 'color-mix(in srgb,var(--accent) 20%,transparent);color:var(--accent)' : 'var(--track)'}">${entityIcon(e)}</span><div><h2>${esc(e.name)}</h2><span>${esc([text, R?.name].filter(Boolean).join(' · '))}</span></div><span class="end">${closeX}</span></div>`;
  if (!e.available) return `${head}<div class="empty">Home Assistant can’t reach it right now.</div>`;
  const chips = (what, list, now) => `<div class="chips av-chips">${list.map(v => `<button class="chip${v === now ? ' accent' : ''}" data-act="airvac-set" data-id="${esc(id)}" data-what="${what}" data-v="${esc(v)}" aria-pressed="${v === now}">${esc(String(v).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()))}</button>`).join('')}</div>`;
  if (e.kind === 'humidifier') {
    const t = e.target, step = (dir, ic, label) => `<button class="iconbtn" data-act="airvac-set" data-id="${esc(id)}" data-what="target" data-v="${t == null ? '' : t + dir * e.step}" aria-label="${label}"${t == null || (dir < 0 ? t <= e.min : t >= e.max) ? ' disabled' : ''}>${icon(ic)}</button>`;
    return `${head}
    ${e.tankFull ? `<p class="av-note">${icon('alert')}The water tank is full: empty it to keep ${e.dry ? 'drying' : 'running'}.</p>` : ''}
    <div class="av-read"><div><small>Now</small><b class="num">${e.current != null ? `${Math.round(e.current)}%` : '–'}</b></div>
      <div class="av-target"><small>${e.dry ? 'Dry to' : 'Target'}</small><span class="av-step">${step(-1, 'minus', 'Lower the target')}<b class="num">${t != null ? `${Math.round(t)}%` : '–'}</b>${step(1, 'plus', 'Raise the target')}</span></div></div>
    ${e.modes.length ? `<div class="sect-t">Mode</div>${chips('mode', e.modes, e.mode)}` : ''}
    <div class="sheet-actions"><button class="btn${e.on ? '' : ' primary'}" data-act="airvac-set" data-id="${esc(id)}" data-what="${e.on ? 'off' : 'on'}">${icon('power')}${e.on ? 'Turn off' : 'Turn on'}</button></div>`;
  }
  const btns = vacuumButtons(e);
  return `${head}
    ${e.error ? `<p class="av-note">${icon('alert')}${esc(e.error)}</p>` : ''}
    ${e.battery != null ? `<div class="av-batt"><span class="av-bar"><i style="width:${Math.max(0, Math.min(100, e.battery))}%"></i></span><b class="num">${Math.round(e.battery)}%</b></div>` : ''}
    ${e.fanSpeeds.length && (e.features & VAC.fanSpeed) ? `<div class="sect-t">Suction</div>${chips('fan', e.fanSpeeds, e.fanSpeed)}` : ''}
    ${btns.length ? `<div class="sheet-actions av-acts">${btns.map(([w, label, ic], i) => `<button class="btn${i === 0 ? ' primary' : ''}" data-act="airvac-set" data-id="${esc(id)}" data-what="${w}">${icon(ic)}${label}</button>`).join('')}</div>` : '<div class="empty">This vacuum takes no commands from Home Assistant.</div>'}`;
}

/** PG Dash's line icons that make sense for a device (item 147), in the order the picker shows them. */
export const ICON_CHOICES = ['bulb', 'lamp', 'desk', 'ceiling', 'chandelier', 'fan', 'plug', 'power', 'tv', 'monitor', 'speaker', 'music', 'radio', 'film', 'game', 'remote',
  'camera', 'lock', 'unlock', 'door', 'dooropen', 'window', 'garage', 'blinds', 'shade', 'drapes', 'thermo', 'flame', 'snow', 'droplet', 'wind', 'vacuum', 'washer', 'dryer',
  'bed', 'sofa', 'bath', 'utensils', 'closet', 'stairs', 'tree', 'sun', 'moon', 'sparkles', 'heart', 'bell', 'car', 'bolt', 'battery', 'phone', 'tablet', 'gauge', 'home'];

/**
 * Change icon (item 147): PG Dash's line icons, and inside Home Assistant any of its own (mdi:), by name. On this display only; Default
 * goes back to the icon PG Dash would draw. Home Assistant is never changed.
 */
export function iconSheet(ctx, s, haIcons = false) {
  const e = ctx.m.entities[s.id];
  if (!e) return '';
  const now = e.pgIcon || '', mdi = now.startsWith('mdi:') ? now : '';
  const cell = (v, inner, label) => `<button class="ic-pick${now === v ? ' on' : ''}" data-act="icon-set" data-id="${esc(e.id)}" data-v="${esc(v)}" aria-label="${esc(label)}" aria-pressed="${now === v}" title="${esc(label)}">${inner}</button>`;
  // 4.1.0: an administrator picks where an icon goes first: this display, every display of the login, or Home Assistant (its mdi: icons
  // only: the line icons are PG Dash's own). Tapping an icon then applies it there.
  const user = ctx.userName || 'this user', scopes = [['local', 'This display', 'Only this display shows this icon.']];
  if (ctx.admin && !ctx.p.locked) scopes.push(['all', ctx.sharedOk ? 'Every display, on every account' : `Every display signed in as ${user}`, `The same icon on each of them${ctx.sharedOk ? ', as each comes online' : ''}. Nothing else on them changes.`]);
  if (ctx.admin && !ctx.p.locked && s.haRenamable) scopes.push(['ha', 'Home Assistant & every display', 'Its icon in Home Assistant itself, for everyone (a Home Assistant icon, or Default). Its ID stays the same.']);
  const scopeBox = scopes.length > 1 ? `<div class="sect-t am-gt">Apply change to</div><div class="am-scope" role="radiogroup" aria-label="Apply change to">${scopes.map(([v, a, b], i) => `<label><input type="radio" name="am-scope" value="${v}"${(s.scope || 'local') === v || (!i && !scopes.some(x => x[0] === s.scope)) ? ' checked' : ''}><span><b>${esc(a)}</b><small>${esc(b)}</small></span></label>`).join('')}</div>` : '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${entityIcon(e)}</span><div><h2>Change icon</h2><span>${esc(e.name)}${scopes.length > 1 ? '' : ' · on this display only'}</span></div><span class="end">${closeX}</span></div>
    ${scopeBox}
    <div class="ic-grid" role="group" aria-label="Icons">${cell('', icon(guessIcon({...e, pgIcon: null})), 'Default')}${ICON_CHOICES.map(n => cell(n, icon(n), n)).join('')}</div>
    ${haIcons ? `<div class="sect-t">Home Assistant icon</div><div class="ic-mdi"><label class="search">${mdi ? `<ha-icon icon="${esc(mdi)}"></ha-icon>` : icon('search')}<input data-icon-mdi type="text" placeholder="mdi:lamp" aria-label="Home Assistant icon name" autocomplete="off" spellcheck="false" value="${esc(mdi)}"></label><button class="btn" data-act="icon-set" data-id="${esc(e.id)}" data-v="mdi">Use</button></div>` : ''}`;
}

/** "Are you sure?" for things that open the house up: unlocking, opening the garage, disarming or arming (see sensitiveAction). */
export function confirmSheet({title, detail, ok, ic = 'alert'}) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>${esc(detail || '')}</span></div><span class="end">${closeX}</span></div>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="confirm">${esc(ok)}</button></div>`;
}

/**
 * Why the Home microphone button is unavailable on this display, and what's needed. If the switch turns up while
 * the panel is open, it says so and offers the toggle there.
 */
export function micSheet(mic) {
  const na = mic.status === 'unavailable';
  const head = `<div class="sheet-h"><span class="iconbtn vmic ${micClass(mic)}">${icon(mic.status === 'live' ? 'mic' : 'micoff')}</span><div><h2>${na ? 'Microphone unavailable' : mic.status === 'live' ? 'Microphone on' : 'Microphone muted'}</h2><span>${esc(na ? mic.why : 'This display can control its voice assistant now.')}</span></div><span class="end">${closeX}</span></div>`;
  return na ? `${head}${mic.fix ? `<p class="fix">${esc(mic.fix)}</p>` : ''}<div class="sheet-actions"><button class="btn" data-act="close-sheet">OK</button></div>`
    : `${head}<div class="sheet-actions"><button class="btn" data-act="close-sheet">Close</button><button class="btn primary" data-act="mic">${mic.status === 'live' ? 'Mute microphone' : 'Unmute microphone'}</button></div>`;
}

export function alertsSheet(issues) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon('alert')}</span><div><h2>Needs attention</h2><span>${issues.length} item${issues.length === 1 ? '' : 's'}</span></div><span class="end">${closeX}</span></div>
    <div class="status">${issues.map(alertRow).join('') || '<div class="empty">All clear.</div>'}</div>`;
}

export const PICKER_GROUPS = ['Scripts', 'Scenes', 'Toggles', 'Lights', 'Switches', 'Buttons', 'Device buttons'];

/**
 * The shortcut picker. The list part is re-rendered on its own while typing in the search box. `pick` adapts it for another
 * list (Clock Mode's quick actions): its title, its count and an entry of its own to put first.
 */
export function pickerSheet(m, chosen, group, query, pick = null, ids = false) {
  const src = pick ? pick.source || null : 'shortcuts', GROUPS = src === 'climate' ? CLIMATE_PICKS : src === 'camera' ? CAM_PICKS : src === 'pgbutton' ? PG_PICKS : src === 'lightmon' ? ['Lights'] : src === 'safetymon' ? ['Safety sensors'] : src === 'feed' ? FEED_PICKS : src === 'shortcuts' ? SC_PICKS : PICKER_GROUPS;
  const counts = Object.fromEntries(GROUPS.map(g => [g, g === pick?.leadGroup ? pick.leadCount : pickerItems(m, g, '', src).length]));
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('plus')}</span><div><h2>${pick ? esc(pick.title) : 'Add favorites'}</h2><span>${pick ? pick.note : `<b>${chosen.length}</b> on this display`}</span></div><span class="end"><button class="btn primary" data-act="close-sheet" style="height:44px">Done</button></span></div>
    <div class="picker-top"><div class="seg picker-tabs" style="margin:0">${GROUPS.filter(g => counts[g]).map(g => `<button data-act="pgroup" data-g="${esc(g)}" aria-pressed="${g === group}">${esc(g === 'Device buttons' ? 'More' : g)} <span style="opacity:.5">${counts[g]}</span></button>`).join('')}</div>
      <label class="search">${icon('search')}<input data-picker-search type="search" placeholder="Search all" value="${esc(query)}"></label></div>
    <div class="picker" data-picker-list>${query || (pick?.leadGroup && pick.leadGroup !== group) ? '' : pick?.lead || ''}${pickerList(m, chosen, group, query, ids, src)}</div>`;
}

export function pickerList(m, chosen, group, query, ids = false, source = null) {
  const items = pickerItems(m, query ? null : group, query, source);
  if (!items.length) return `<div class="empty">${query ? 'Nothing matches.' : 'Nothing here.'}</div>`;
  const star = source === 'shortcuts' || source === 'camera';
  return items.map(e => {
    const on = chosen.includes(e.id);
    // 3.7.1: a light's room follows its name on the same line (each in its own size and color), and the second line is its ID, as for
    // switches and fans; no ID squeezed in at the right.
    const room = e.kind === 'light' && !query ? m.rooms[e.room]?.name || '' : '';
    // 4.1.0: in the Favorites pickers (Home's, a camera's) the mark is the Action Menu's star, gold while it's a favorite.
    return `<button class="pick ${on ? 'sel' : ''}${star ? ' pk-fav' : ''}" data-act="pick" data-id="${esc(e.id)}"${star ? ` aria-pressed="${on}"` : ''}><span class="ic">${entityIcon(e)}</span><span style="min-width:0"><b>${esc(e.name)}${room ? `<small class="pk-room">${esc(room)}</small>` : ''}</b>${room && !ids ? '' : `<small>${esc(query ? `${e.group} · ${e.id}` : e.id)}</small>`}</span><span class="st${star ? ` pk-star${on ? ' on' : ''}` : ''}">${star ? icon('star') : on ? icon('check') : ''}</span></button>`;
  }).join('');
}

/** Home's own shortcuts: the usual groups, and any sensor to read at a glance (item 167). */
const SC_PICKS = [...PICKER_GROUPS, 'Sensors'];

/** The Climate page's shortcut picker (2.37.0): only what a tap turns on or off, or opens and closes. */
const CLIMATE_PICKS = ['Lights', 'Fans', 'Switches', 'Shades'];
const CLIMATE_KIND = {light: 'Lights', fan: 'Fans', switch: 'Switches', cover: 'Shades'};
const FEED_PICKS = ['Lights', 'Switches', 'Fans', 'Locks', 'Garage & gates', 'Doors & windows', 'Shades', 'Sensors'];
const FEED_KIND = {light: 'Lights', switch: 'Switches', fan: 'Fans', lock: 'Locks', cover: 'Shades', opening: 'Doors & windows'};
const CAM_PICKS = ['Lights', 'Switches', 'Fans', 'Shades', 'Garage & gates', 'Locks', 'Scenes', 'Scripts'];
const CAM_KIND = {...CLIMATE_KIND, lock: 'Locks'};
/** The PG button's picker (3.0.0): Clock Mode and the pages (its own rows, `pick.lead`), Home's shortcut groups, and locks (a tap locks; unlocking asks first). */
export const PG_LEAD = 'Clock & pages';
const PG_PICKS = [PG_LEAD, ...PICKER_GROUPS, 'Locks'];

function pickerItems(m, group, query, source = null) {
  const q = (query || '').trim().toLowerCase();
  if (source === 'climate') {
    return Object.values(m.entities).filter(e => CLIMATE_KIND[e.kind] && !(e.kind === 'cover' && e.access))   // never a garage, gate or door
      .map(e => ({...e, name: e.kind === 'light' ? e.name : e.fullName || e.name, group: CLIMATE_KIND[e.kind]}))
      .filter(e => (!group || e.group === group) && (!q || `${m.rooms[e.room]?.name || ''} ${e.name}`.toLowerCase().includes(q) || e.id.includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  if (source === 'camera') {   // a camera popup's: what a tap runs, locks, and garages and gates (their tap opens their panel)
    const own = Object.values(m.entities).filter(e => CAM_KIND[e.kind]).map(e => ({...e, name: e.kind === 'light' ? e.name : e.fullName || e.name, group: e.kind === 'cover' && e.access ? 'Garage & gates' : CAM_KIND[e.kind]}));
    const acts = m.shortcuts.map(id => m.entities[id]).filter(e => e && ['scene', 'script'].includes(e.id.split('.')[0])).map(e => ({...e, name: e.fullName || e.name}));
    return [...own, ...acts].filter(e => (!group || e.group === group) && (!q || `${m.rooms[e.room]?.name || ''} ${e.name}`.toLowerCase().includes(q) || e.id.includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  if (source === 'feed') {   // the News Feed's devices (230): what can be on, open or unlocked, and any sensor (a battery, a reading)
    const own = Object.values(m.entities).filter(e => FEED_KIND[e.kind] && !e.members).map(e => ({...e, name: e.kind === 'light' ? e.name : e.fullName || e.name, group: e.kind === 'cover' && e.access ? 'Garage & gates' : FEED_KIND[e.kind]}));
    const sens = (m.sensorList?.() || []).filter(s => !m.entities[s.id]).map(s => ({...s, name: s.fullName, group: 'Sensors'}));
    return [...own, ...sens].filter(e => (!group || e.group === group) && (!q || `${m.rooms[e.room]?.name || ''} ${e.name}`.toLowerCase().includes(q) || e.id.includes(q)))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  if (source === 'safetymon') {   // 257: Settings → Home Page → Around the house → Excluded safety sensors: every smoke, CO, gas and leak sensor
    return (m.safety || []).map(id => m.entities[id]).filter(Boolean).map(e => ({...e, name: e.fullName || e.name, group: 'Safety sensors'}))
      .filter(e => !q || `${m.rooms[e.room]?.name || ''} ${e.name}`.toLowerCase().includes(q) || e.id.includes(q))
      .sort((a, b) => a.name.localeCompare(b.name));
  }
  if (source === 'lightmon') {   // Settings → Rooms → Lights (3.0.6): the lights Around the house can count, groups aside
    return Object.values(m.entities).filter(e => e.kind === 'light' && countsAsLight(e) && e.room).map(e => ({...e, group: 'Lights'}))
      .filter(e => !q || `${m.rooms[e.room]?.name || ''} ${e.name}`.toLowerCase().includes(q) || e.id.includes(q))
      .sort((a, b) => (m.rooms[a.room]?.name || '').localeCompare(m.rooms[b.room]?.name || '') || a.name.localeCompare(b.name));
  }
  if (source === 'pgbutton') {
    const locks = Object.values(m.entities).filter(e => e.kind === 'lock').map(e => ({...e, name: e.fullName || e.name, group: 'Locks'})).sort((a, b) => a.name.localeCompare(b.name));
    if (group === PG_LEAD) return [];
    return [...(group === 'Locks' ? [] : pickerItems(m, group, query)), ...locks].filter(e => (!group || (e.kind === 'light' ? group === 'Lights' : e.group === group))
      && (!q || `${e.kind === 'light' && m.rooms[e.room] ? `${m.rooms[e.room].name} ` : ''}${e.name}`.toLowerCase().includes(q) || e.id.includes(q)));
  }
  if (source === 'shortcuts') {   // item 167: Home's shortcuts can be any sensor too, read-only, after the rest
    const sens = group && group !== 'Sensors' ? [] : (m.sensorList?.() || []).filter(s => !m.entities[s.id]).map(s => ({...s, name: s.fullName, group: 'Sensors'}))
      .filter(s => !q || `${m.rooms[s.room]?.name || ''} ${s.name}`.toLowerCase().includes(q) || s.id.includes(q));
    return group === 'Sensors' ? sens : [...pickerItems(m, group, query), ...sens];
  }
  const lights = Object.values(m.entities).filter(e => e.kind === 'light').sort((a, b) => a.name.localeCompare(b.name));
  const roomOf = e => (e.kind === 'light' && m.rooms[e.room] ? `${m.rooms[e.room].name} ` : '');
  const named = e => e && {...e, name: e.kind === 'light' ? e.name : e.fullName || e.name};
  return [...m.shortcuts.map(id => named(m.entities[id])), ...lights, ...(m.switches || []).map(id => named(m.entities[id])), ...m.deviceButtons.map(id => named(m.entities[id]))].filter(e => e
    && (!group || (e.kind === 'light' ? group === 'Lights' : e.group === group))
    && (!q || `${roomOf(e)}${e.name}`.toLowerCase().includes(q) || e.id.includes(q)));
}

/**
 * A camera's live view (2.43.0): drawn as on Security, large, with its name and a badge from `st` (camStatus() in
 * src/core/camstatus.js): Live, Connecting, Reconnecting, Snapshot, No connection or Offline, each in its own color. The
 * snapshot sits under the video, so it shows until the first frame and whenever the video can't come through.
 */
/** A room's cameras (item 124): in its area, as Security shows them (Security's order, its hidden ones left out, offline ones too). */
export function roomCams({m, p}, R) {
  return arranged(p, 'cameras', R?.cameras || []).filter(id => m.entities[id]?.kind === 'camera' && m.entities[id].available);
}

/**
 * Several cameras in a room (item 124; 3.7.1 as pictures): each camera's snapshot with its name, as on Security and Tiles, to pick
 * one; a tap opens its live view, a hold its menu (Security's, section `cameras`). Snapshots only: nothing streams until one is opened.
 */
export function roomCamsSheet(ctx, roomId) {
  const {m, hassUrl = u => u, camTick = 0} = ctx, R = m.rooms[roomId], ids = R ? roomCams(ctx, R) : [];
  if (!ids.length) return '';
  const tile = id => {
    const e = m.entities[id], b = itemBits(ctx, 'cameras', id), src = e.picture ? `${hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${camTick}` : '';
    return `<button class="cam" data-act="room-cam-pick" data-id="${esc(id)}" ${b.attrs} data-key="rc-cam-${esc(id)}" aria-label="${esc(itemName(m, id))}: live view">
      <span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
      <span class="lbl">${esc(itemName(m, id))}</span></button>`;
  };
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('camera')}</span><div><h2>Cameras</h2><span>${esc(R.name)} · tap one for live video</span></div><span class="end">${closeX}</span></div>
    <div class="room-cams">${ids.map(tile).join('')}</div>`;
}

export function cameraSheet(ctx, id, st, moving = null) {
  const {m, p} = ctx, e = m.entities[id];
  if (e?.kind !== 'camera') return '';
  const name = itemName(m, id), room = m.rooms[e.room]?.name, area = room && room !== name ? room : '';
  const src = e.picture ? `${ctx.hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${ctx.camTick || 0}` : '';
  const side = `${e.ptz ? ptzPart(ctx, e, moving) : ''}${camShortcutsPart(ctx, e)}`;
  const retry = ['stalled', 'nostream'].includes(st.key) ? '<button class="btn" data-act="cam-retry">Try again</button>' : '';
  return `<div class="sheet-h"><span class="iconbtn cv-ic" data-st="${st.key}">${icon('camera')}</span><div><h2>${esc(name)}</h2><span>${esc(area ? `${area} · ` : '')}<b class="cv-word" data-st="${st.key}">${esc(st.detail)}</b></span></div><span class="end">${closeX}</span></div>
    <div class="cv-body${e.ptz ? ' has-ptz' : ''}${side ? ' has-side' : ''}"><div class="cv" data-st="${st.key}" data-key="cv-${esc(id)}">
      <span class="nofeed">${icon('camera')}</span>${src && e.available ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
      ${e.available ? `<span class="cam-stream" data-camera-stream="${esc(id)}" data-keep></span>` : ''}
      <span class="cv-st" role="status" aria-live="polite"><i></i>${esc(st.label)}</span>
      <span class="lbl">${esc(name)}</span></div>
    ${side ? `<div class="cv-side">${side}</div>` : ''}</div>
    ${p.showIds ? menuIdLine(id) : ''}
    <div class="sheet-actions">${retry}<button class="btn" data-act="more" data-id="${esc(id)}">Open in Home Assistant</button><button class="btn primary" data-act="close-sheet">Done</button></div>`;
}

/**
 * A PTZ camera's controls in its live view (2.44.0, ptz.js): its positions (Home, then the names saved on this display),
 * its patrols from UniFi Protect with the one running lit, and person tracking. Each position and patrol holds for the
 * standard menu (rename, move, hide or remove). `moving`: the position just tapped, lit for a moment: Home Assistant
 * doesn't report where the camera points, so nothing claims it has arrived.
 */
function ptzPart(ctx, e, moving) {
  const {p} = ctx, z = e.ptz, off = !e.available;
  const chips = (sec, list, chip) => `<div class="rscenes cv-chips" ${sectionAttr(sec)}>${arranged(p, sec, list.map(x => x.id)).map(id => chip(list.find(x => x.id === id), itemBits(ctx, sec, id))).join('')}</div>`;
  const hiddenN = sec => (p.hidden?.[sec] || []).length;
  const hid = sec => (hiddenN(sec) && !p.locked ? `<button class="chip ghost" data-act="show-hidden" data-sec="${esc(sec)}">${icon('eyeoff')}Hidden (${hiddenN(sec)})</button>` : '');
  const ps = ptzSection(e.id), pt = patrolSection(e.id);
  const preset = (x, b) => `<button class="chip${x.id === moving ? ' on' : ''}${b.cls}" ${b.on ? '' : `data-act="ptz-go" data-id="${esc(x.id)}"`} ${b.attrs} ${off ? 'disabled' : ''} data-key="pz-${esc(x.id)}${b.on ? '-mv' : ''}">${b.badge}${icon(x.home ? 'home' : 'pin')}${esc(x.name)}${x.id === moving ? '<small> · moving</small>' : ''}</button>`;
  const patrol = (x, b) => { const on = z.patrol.active === x.value; return `<button class="chip${on ? ' on' : ''}${b.cls}" ${b.on ? '' : `data-act="${on ? 'ptz-stop' : 'ptz-patrol'}" data-id="${esc(on ? e.id : x.id)}"`} aria-pressed="${on}" ${b.attrs} ${off || !z.patrol.available ? 'disabled' : ''} data-key="pp-${esc(x.id)}${b.on ? '-mv' : ''}">${b.badge}${icon(on ? 'stop' : 'rotate')}${esc(x.name)}${on ? '<small> · patrolling</small>' : ''}</button>`; };
  const add = p.locked ? '' : `<button class="chip ghost" data-act="ptz-add" data-id="${esc(e.id)}">${icon('plus')}Add position</button>`;
  return `<div class="cv-ptz" data-key="cv-ptz">
    <div class="sect-t">Positions</div>${chips(ps, z.presets, preset)}<div class="cv-more">${add}${hid(ps)}</div>
    ${z.patrols.length ? `<div class="sect-t">Patrols</div>${chips(pt, z.patrols, patrol)}${hid(pt) ? `<div class="cv-more">${hid(pt)}</div>` : ''}` : ''}
    ${z.tracking ? `<div class="actions-list cv-track">${menuSwitch('ptz-track', 'people', 'Follow people', z.tracking.available ? 'The camera turns to keep a person in view' : 'Not answering right now', z.tracking.on, `data-id="${esc(e.id)}"${z.tracking.available ? '' : ' disabled'}`)}</div>` : ''}
  </div>`;
}

/** A camera popup's shortcuts (3.0): its own, the same on every display (household camShortcuts), in the arrange section `camsc:<object id>`. */
export const camScSection = cam => `camsc:${cam.split('.')[1]}`;
export const camScIds = (ctx, cam) => (ctx.camShortcuts?.[cam] || []).filter(id => ctx.m.entities[id]);

/**
 * The shortcuts under the live view (beside it on wider screens). A tap does what it does on Home, through the same safety
 * rules: a lock locks and unlocking asks first; a garage, gate or door opens its own panel, never moving at a tap. Only an
 * admin sees Add shortcut, and Move and Remove when holding one; everyone else just uses them.
 */
function camShortcutsPart(ctx, cam) {
  const {m, p} = ctx, ids = camScIds(ctx, cam.id), admin = !!ctx.admin && !p.locked, sec = camScSection(cam.id);
  if (!ids.length && !admin) return '';
  const add = admin && ids.length < CAM_SC_MAX && ctx.arrange !== sec ? `<button class="chip ghost" data-act="cam-sc-add" data-id="${esc(cam.id)}">${icon('plus')}Add favorite</button>` : '';
  return `<div class="cv-sc csc" data-key="cv-sc">${ids.length ? `<div class="sect-t">Favorites</div><div class="shortcuts csc-list" ${sectionAttr(sec)}>${ids.map(id => camShortcut(ctx, sec, m.entities[id])).join('')}</div>` : ''}${add ? `<div class="cv-more">${add}</div>` : ''}</div>`;
}

/** Item 179: the doorbell's buttons, this display's choice, under its camera; a tap runs them as a camera favorite's would. */
export function bellButtonsPart(ctx) {
  const ids = (ctx.p.doorbell?.buttons || []).filter(id => ctx.m.entities[id]);
  return ids.length ? `<div class="cv-sc csc bell-sc" data-key="bell-sc"><div class="csc-list shortcuts">${ids.map(id => camShortcut(ctx, 'bell-sc', ctx.m.entities[id])).join('')}</div></div>` : '';
}

const CAM_SC_STATE = {locked: 'Locked', unlocked: 'Unlocked', locking: 'Locking…', unlocking: 'Unlocking…', jammed: 'Jammed', open: 'Open', closed: 'Closed', opening: 'Opening…', closing: 'Closing…'};
function camShortcut(ctx, sec, e) {
  const b = itemBits(ctx, sec, e.id), key = `cvsc-${esc(e.id)}`, safety = e.kind === 'lock' || (e.kind === 'cover' && e.access);
  const small = safety ? CAM_SC_STATE[e.state] || 'Unknown' : ctx.m.rooms[e.room]?.name || '';
  const on = e.kind === 'cover' ? !e.access && e.available && e.state !== 'closed' : e.kind !== 'lock' && e.on;
  const text = sm => `<span class="ic">${entityIcon(e)}</span><span><b>${esc(ctx.p.aliases?.[e.id] || (e.kind === 'light' ? e.name : e.fullName || e.name))}</b><small>${esc(sm)}</small></span>`;
  if (b.on) return `<div class="sc${b.cls}" ${b.attrs} data-key="${key}-mv">${b.badge}${text(small)}</div>`;
  if (e.available === false) return `<button class="sc unavail" ${b.attrs} data-key="${key}">${text('Offline')}</button>`;
  return `<button class="sc ${on ? (e.kind === 'light' ? 'on lit' : 'on') : ''}" data-act="cam-sc-run" ${b.attrs} data-id="${esc(e.id)}" data-key="${key}">${text(small)}</button>`;
}

/** Adding a position to a PTZ camera: its name as saved in UniFi Protect, which Home Assistant can't list. */
export function ptzAddSheet(ctx, s) {
  const e = ctx.m.entities[s.cam];
  if (!e?.ptz) return '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('pin')}</span><div><h2>Add a position</h2><span>${esc(itemName(ctx.m, e.id))}</span></div><span class="end">${closeX}</span></div>
    <div class="sect-t">Name in UniFi Protect</div>
    <div class="rename"><input class="field" data-ptz-input value="${esc(s.value || '')}" maxlength="60" placeholder="Front gate" autocomplete="off">
      <button class="btn primary" data-act="ptz-add-save" data-id="${esc(e.id)}">Add</button></div>
    ${s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : ''}
    <p class="hint">Save the position in the UniFi Protect app first, then type its name exactly as it’s spelled there: Home Assistant can move the camera to it but can’t list them. The button is added on this display only. Tap it to check it works.</p>`;
}

/**
 * 4.1.0: Favorites on every display (administrators): this display's favorites, one row each; choosing one opens its Every display
 * page, where it's added to or removed from every display of this login. Nothing else on them changes.
 */
export function favScopeSheet(ctx) {
  const {m, p} = ctx, ids = (p.shortcuts || []).filter(x => shortcutItem(m, x));
  const rows = ids.map(x => { const it = shortcutItem(m, x), e = m.entities[it.light || x] || null; return amRow('fav-scope-item', it.light ? 'sparkles' : e ? (ICON_CHOICES.includes(e.pgIcon) ? e.pgIcon : 'star') : 'star', p.aliases?.[x] || it.name || x, {chev: true, stay: true, attrs: `data-id="${esc(it.light || x)}" data-fid="${esc(x)}"`}); }).join('');
  return `${amSubHead('Favorites on every display', 'Favorites')}${amNote(`Choose one favorite to add to or remove from ${ctx.sharedOk ? 'every display, on every account' : `every display signed in as ${esc(ctx.userName || 'this user')}`}. Other settings stay as they are.`)}${amGroup('', rows)}${!rows ? amNote('No favorites on this display yet.') : ''}${amFoot('Administrator')}`;
}

