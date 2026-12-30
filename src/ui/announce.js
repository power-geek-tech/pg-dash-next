// The Announcements page (3.0): speakers on top, a big talk button or a text box, HA-nnounce's options for this message, and Play again.
// Its popups: Choose speakers (and Save as a set). Settings → Announcements is annSettings(). Logic in src/core/announce.js; the calls
// to HA-nnounce in src/index.js. `ctx.ann` is the page's state: {status, info, error, rec, busy, result, text, volume, chime}.
import {integrationRow} from './integ.js';
import {volumeRow} from './player.js';
import {icon} from './icons.js';
import {esc, menuIdLine, menuSwitch} from './html.js';
import {closeX} from './sheets.js';
import {itemBits, sectionAttr} from './arrange.js';
import {roomTile, roomIcon} from './rooms.js';
import {arranged} from '../core/arrange.js';
import {ANN_HACS, ANN_REPO, ANN_TEXT_MAX, MIC_WHY, choiceTargets, annQuietLine, annSection, speakerAreas, speakerLabel, cleanVoice, voiceSpot, voiceWord, ANN_CLEAR_CHOICES, annClearLabel} from '../core/announce.js';

const annChimeName = c => ({none: 'No chime', ding_dong: 'Ding dong', soft: 'Soft', three_tone: '3 tones', custom: 'Your own'}[c] || c.replace(/_/g, ' '));
const annMmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const annHead = (sub = '') => `<div class="page-h"><h1>Announcements</h1>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}</div>`;

/** What this display can do, in a word for Settings and the page. */
export const annCanWord = can => (can === 'voice' ? 'Voice and text' : 'Text only');

/** The speakers ticked on this display (the last ones it sent to), or none. */
export const annChoice = ctx => ctx.p.announceLast || {kind: 'pick', ids: []};

export function renderAnnounce(ctx) {
  const a = ctx.ann || {}, info = a.info;
  if (!ctx.annInstalled) return `<div class="view" data-key="announce">${annHead()}<div class="empty">Announcements need the <b>HA-nnounce</b> integration in Home Assistant. <button class="chip" data-act="set-open" data-v="announce">${icon('settings')}How to add it</button></div></div>`;
  if (!info) {
    const body = a.status === 'error' ? `${esc(a.error || 'HA-nnounce didn’t answer.')} <button class="chip" data-act="ann-load">${icon('refresh')}Try again</button>` : 'Asking HA-nnounce for its speakers…';
    return `<div class="view" data-key="announce">${annHead()}<div class="empty">${body}</div></div>`;
  }
  const choice = annChoice(ctx), sets = ctx.annSets || [], t = choiceTargets(choice, info.speakers, sets);
  const quiet = annQuietLine(info.quiet), sub = [t.ids.length ? (t.ids.length === 1 ? '1 speaker' : `${t.ids.length} speakers`) : 'No speakers chosen', quiet].filter(Boolean).join(' · ');
  // A phone gets HA-nnounce's own card layout (3.0.1): groups, one row that opens the speaker picker, then the talk button, in one card.
  if (ctx.layout?.name === 'phone') return `<div class="view" data-key="announce">${annHead(sub)}<div class="ann ann-ph">${annTalkCard(ctx, a, info, t, annToCompact(ctx, choice, sets, t, info))}</div></div>`;
  return `<div class="view" data-key="announce">${annHead(sub)}<div class="ann">${annToCard(ctx, choice, sets, t, info)}${annTalkCard(ctx, a, info, t)}</div></div>`;
}

/** Saved groups as chips: a tap ticks their speakers; hold one to rename, move or delete it. Shared by both layouts. */
function annGroupChips(ctx, sets, t, info) {
  if (!sets.length) return '';
  const avail = new Set(info.speakers.filter(s => s.available).map(s => s.id)), same = (x, y) => x.length === y.length && x.every(id => y.includes(id));
  return `<div class="ann-groups" ${sectionAttr('ann-groups')}>${sets.map(g => { const ids = g.ids.filter(id => avail.has(id)), sel = ids.length > 0 && same(ids, t.ids), b = itemBits(ctx, 'ann-groups', g.id);
    return `<button class="chip tog ${sel ? 'on' : ''}${b.cls}" ${b.on ? '' : `data-act="ann-group" data-id="${esc(g.id)}"`} ${b.attrs} aria-pressed="${sel}">${icon('group')}${esc(g.name)}<small>${ids.length}</small></button>`; }).join('')}</div>`;
}

/** Save group (or its name box) for the speakers ticked now. */
function annSaveBits(a, t) {
  if (a.saving) return {btn: '', row: `<div class="ann-foot ann-naming"><div class="rename ann-save"><input class="field" data-ann-groupname maxlength="40" placeholder="Group name: Upstairs" autocomplete="off" value="${esc(a.groupName || '')}"><button class="btn" data-act="ann-group-cancel">Cancel</button><button class="btn primary" data-act="ann-group-save">Save</button></div></div>`};
  return {btn: t.ids.length > 1 ? `<button class="chip" data-act="ann-group-new">${icon('plus')}Save group</button>` : '', row: ''};
}

/** The phone's To: the groups, then one row naming who hears it that opens the speaker picker (search, by room, ticks). */
function annToCompact(ctx, choice, sets, t, info) {
  const a = ctx.ann || {}, names = t.ids.map(id => info.speakers.find(x => x.id === id)).filter(Boolean).map(sp => speakerLabel(sp, info.speakers));
  const set = choice.kind === 'set' && sets.find(g => g.id === choice.id);
  const summary = !names.length ? 'Choose speakers' : set ? set.name : names.length <= 2 ? names.join(', ') : `${names.slice(0, 2).join(', ')} +${names.length - 2}`;
  const total = info.speakers.filter(s => s.available).length, sv = annSaveBits(a, t);
  if (set || sets.some(g => g.ids.length === t.ids.length && g.ids.every(id => t.ids.includes(id)))) sv.btn = '';   // already a group
  const note = t.missing ? `<p class="hint">${t.missing === 1 ? 'One speaker is' : `${t.missing} speakers are`} no longer offered by HA-nnounce, so ${t.missing === 1 ? 'it’s' : 'they’re'} skipped.</p>` : '';
  const chips = annGroupChips(ctx, sets, t, info), strip = sv.btn ? (chips ? chips.replace(/<\/div>$/, `${sv.btn}</div>`) : `<div class="ann-groups">${sv.btn}</div>`) : chips;
  return `<div class="ann-pto">${strip}
    <div class="ann-prow${names.length ? ' sel' : ''}"><button class="ann-pmain" data-act="ann-pick" aria-haspopup="dialog" aria-label="${esc(`Speakers: ${names.length ? names.join(', ') : 'none chosen'}`)}">${icon('speaker')}<b>${esc(summary)}</b><small class="num">${t.ids.length}/${total}</small>${icon('down')}</button>${t.ids.length ? `<button class="ann-pclear" data-act="ann-clear" aria-label="Clear the speakers">${icon('x')}</button>` : ''}</div>
    ${sv.row}${note}</div>`;
}

/** Devices or Rooms (3.7.1): how the speakers are offered, kept per display (profile `annView`). */
const annViewSeg = (p, act = 'ann-view') => `<div class="seg ann-view" role="tablist">${[['devices', 'Devices'], ['rooms', 'Rooms']].map(([v, t]) => `<button data-act="${act}" data-v="${v}" role="tab" aria-pressed="${(p.annView || 'devices') === v}">${t}</button>`).join('')}</div>`;

/**
 * The Rooms view (3.7.1): a tile for each room with speakers, at the Rooms page's tile size (Settings → Rooms → Room tiles) and with
 * its photo when that's Photos; a tap ticks every speaker in it that answers, or unticks them once all are. `act`: ann-room on the
 * page, ann-tick-room in Choose speakers. Speakers with no area share a plain tile.
 */
export function annRoomTiles(ctx, speakers, on, act = 'ann-room') {
  const {m, p, hassUrl = u => u} = ctx, avail = new Set(speakers.filter(s => s.available).map(s => s.id));
  const tiles = speakerAreas(speakers).map(ar => {
    const real = ar.id && m?.rooms?.[ar.id], R = real || {id: ar.id, name: ar.name}, can = ar.ids.filter(id => avail.has(id));
    const all = can.length > 0 && can.every(id => on.has(id)), some = !all && can.some(id => on.has(id)), n = ar.ids.length;
    const tile = real ? roomTile(p, R) : p.roomTiles === 'large' ? 'large' : 'short';
    const bg = tile === 'photo' ? `<span class="rc-ph" style="background-image:url('${esc(hassUrl(R.picture))}')"></span>` : '';
    const say = `${some ? `${can.filter(id => on.has(id)).length} of ${n}` : n} speaker${n === 1 ? '' : 's'}`;
    return `<button class="rc ann-rc${all ? ' lit sel' : ''}${tile === 'large' ? '' : ` ${tile}`}" data-act="${act}" data-v="${esc(ar.id)}" role="checkbox" aria-checked="${all ? 'true' : some ? 'mixed' : 'false'}" ${can.length ? '' : 'disabled'} data-key="ann-rc-${esc(ar.id || 'none')}">
      ${bg}<span class="row">${tile === 'photo' ? '<span></span>' : `<span class="ric">${icon(roomIcon(R.name))}</span>`}<span class="ann-box">${all ? icon('check') : some ? icon('minus') : ''}</span></span>
      <b>${esc(R.name)}</b><small class="rc-line">${esc(can.length ? say : 'Not answering')}</small></button>`;
  }).join('');
  return tiles ? `<div class="rooms ann-rooms" data-tiles="${esc(p.roomTiles || 'large')}"${p.roomsGray ? ' data-gray' : ''}>${tiles}</div>` : '';
}

/**
 * Who hears it: every speaker HA-nnounce offers, under its room, each one ticked on its own (a room is only a heading: tapping it
 * never picks the whole room). Saved groups sit on top and tick their speakers; Save group names the ones ticked now; Clear all.
 */
function annToCard(ctx, choice, sets, t, info) {
  const a = ctx.ann || {}, on = new Set(t.ids);
  const avail = new Set(info.speakers.filter(s => s.available).map(s => s.id));
  // Saved groups, under their own heading: a tap ticks their speakers; hold one to rename, move or delete it.
  const groups = sets.length ? `<div class="sect-t">Groups</div>${annGroupChips(ctx, sets, t, info)}` : '';
  // Each speaker holds for Rename, Move (within its room) and Hide (hidden: not on this display's page, groups or sends).
  const rows = speakerAreas(info.speakers).map(ar => { const sec = annSection(ar.id), can = ar.ids.filter(id => avail.has(id)), all = can.length > 0 && can.every(id => on.has(id)), some = !all && can.some(id => on.has(id));
    // The room's own box ticks (or unticks) every speaker in it that answers; it's only ticked once all of them are.
    return `<button class="sect-t ann-room${all ? ' sel' : ''}" data-act="ann-room" data-v="${esc(ar.id)}" role="checkbox" aria-checked="${all ? 'true' : some ? 'mixed' : 'false'}" ${can.length ? '' : 'disabled'}><span class="ann-box">${all ? icon('check') : some ? icon('minus') : ''}</span>${esc(ar.name)}</button><div class="ann-spk" ${sectionAttr(sec)}>${arranged(ctx.p, sec, ar.ids).map(id => info.speakers.find(x => x.id === id)).map(sp => {
    const sel = on.has(sp.id), b = itemBits(ctx, sec, sp.id, {grip: true}), dis = !sp.available && !b.on;
    return `<div class="ann-sp ${sel ? 'sel' : ''}${dis ? ' off' : ''}${b.cls}" ${b.on || dis ? '' : `data-act="ann-sel" data-id="${esc(sp.id)}"`} ${b.attrs} role="checkbox" tabindex="0" aria-checked="${sel}" aria-disabled="${dis}">${b.badge}<span class="ann-box">${sel ? icon('check') : ''}</span><span class="ann-nm"><b>${esc(speakerLabel(sp, info.speakers))}</b>${sp.available ? '' : '<small>Unavailable</small>'}</span>${b.on ? b.grip : icon(sp.group ? 'group' : 'speaker')}</div>`;
  }).join('')}</div>`; }).join('');
  const sv = annSaveBits(a, t);
  const note = t.missing ? `<p class="hint">${t.missing === 1 ? 'One speaker is' : `${t.missing} speakers are`} no longer offered by HA-nnounce, so ${t.missing === 1 ? 'it’s' : 'they’re'} skipped.</p>` : '';
  // Save group sits beside Clear all in the heading; naming the group opens right under it (3.0.0).
  const saveBtn = sv.btn, nameRow = sv.row;
  return `<section class="card ann-to" data-key="ann-to"><div class="card-h"><h3>To</h3><span class="sub">${t.ids.length ? `${t.ids.length} chosen` : 'Tap the speakers to send to'}</span><span class="end ann-hbtns">${saveBtn}${t.ids.length ? `<button class="chip" data-act="ann-clear">${icon('x')}Clear all</button>` : ''}</span></div>
    ${nameRow}${groups}${info.speakers.length ? annViewSeg(ctx.p) : ''}${ctx.p.annView === 'rooms' && info.speakers.length ? annRoomTiles(ctx, info.speakers, on) : `<div class="ann-list">${rows || '<div class="empty">HA-nnounce offers no speakers. Choose which ones it may use in its options in Home Assistant.</div>'}</div>`}${note}</section>`;
}

/** The talk button or the text box, the message's options and what happened. */
function annTalkCard(ctx, a, info, t, top = '') {
  const can = ctx.annCan, voice = can === 'voice' && (a.mode || ctx.p.announceMode) === 'voice';   // a.mode: switched on the page just now
  const none = !t.ids.length, busy = !!a.busy, rec = a.rec;
  // A phone (3.0.3) keeps the card one height: what happened takes the place of the small line under the talk button (or the count under the
  // text box), and Play the last one again is a button beside Voice and Text, as on HA-nnounce's own card.
  const phone = ctx.layout?.name === 'phone', r = a.result;
  const resultIn = (cls) => `<span class="${cls} ann-result ${r.ok ? 'ok' : 'bad'}" role="status">${icon(r.ok ? 'check' : 'alert')} ${esc(r.text)}${r.code === 'quiet_hours' && !voice ? ` <button class="chip" data-act="ann-say" data-force="1">Send anyway</button>` : ''}</span>`;
  const modes = `<div class="seg ann-mode"><button data-act="ann-mode" data-v="voice" aria-pressed="${voice}" ${can === 'voice' ? '' : 'disabled'}>${icon('mic')}Voice</button><button data-act="ann-mode" data-v="text" aria-pressed="${!voice}">${icon('keyboard')}Text</button></div>`;
  const why = can !== 'voice' ? `<p class="hint">${icon('micoff')} ${esc(MIC_WHY[can] || MIC_WHY.nomic)}</p>` : a.denied ? `<p class="hint cv-err">${icon('micoff')} ${esc(MIC_WHY.denied)}</p>` : '';
  let main;
  if (voice) {
    const max = info.defaults.maxDuration, left = rec ? Math.max(0, max - (ctx.now - rec.start) / 1000) : max;
    const label = busy ? 'Sending…' : rec ? 'Tap to send' : none ? 'Choose a speaker first' : 'Tap to talk';
    main = `<div class="ann-voice"><button class="ann-talk ${rec ? 'on-air' : ''}" data-act="ann-rec" ${none || busy ? 'disabled' : ''} aria-label="${esc(label)}">${icon(rec ? 'stop' : 'mic')}</button>
      <b class="ann-label">${esc(label)}</b>${phone && r && !rec ? resultIn('ann-left') : `<span class="ann-left" data-ann-left="${rec ? rec.start + max * 1000 : ''}">${rec ? `${annMmss(left)} left` : `Up to ${annMmss(max)}`}</span>`}
      ${rec ? `<button class="btn" data-act="ann-cancel">Cancel</button>` : ''}</div>`;
  } else {
    const n = (a.text || '').length;
    main = `<div class="ann-text"><textarea class="field" data-ann-text maxlength="${ANN_TEXT_MAX}" rows="3" placeholder="Dinner’s ready" ${info.tts ? '' : 'disabled'}>${esc(a.text || '')}</textarea>
      <div class="ann-send">${phone && r && info.tts ? resultIn('hint') : `<span class="hint">${info.tts ? `${n} / ${ANN_TEXT_MAX}` : 'Home Assistant has no text-to-speech engine set up, so typed messages can’t be read out.'}</span>`}
      <button class="btn primary" data-act="ann-say" ${none || busy || !n || !info.tts ? 'disabled' : ''}>${icon('megaphone')}${busy ? 'Sending…' : 'Send'}</button></div></div>`;
  }
  const result = r && !phone ? `<p class="ann-result ${r.ok ? 'ok' : 'bad'}" role="status">${icon(r.ok ? 'check' : 'alert')} ${esc(r.text)}${r.code === 'quiet_hours' && !voice ? ` <button class="chip" data-act="ann-say" data-force="1">Send anyway</button>` : ''}</p>` : '';
  const canAgain = !!(info.last || r?.ok), dis = none || busy ? 'disabled' : '';
  if (phone) {
    const again = canAgain ? `<button class="iconbtn ann-again" data-act="ann-replay" ${dis} aria-label="Play the last one again" title="Play the last one again">${icon('replay')}</button>` : '';
    return `<section class="card ann-talkcard" data-key="ann-talk">${top}<div class="ann-mrow">${modes}${again}</div>${why}${main}${annOptsRow(a, info, true, voice ? undefined : ctx.p.announceVoice || null)}</section>`;
  }
  const again = canAgain ? `<button class="chip" data-act="ann-replay" ${dis}>${icon('repeat')}Play the last one again</button>` : '';
  return `<section class="card ann-talkcard" data-key="ann-talk">${top}${modes}${why}${main}${result}${annOptsRow(a, info, false, voice ? undefined : ctx.p.announceVoice || null)}<div class="ann-foot">${again}</div></section>`;
}

/** This message's chime and volume; Default is HA-nnounce's own setting. A typed message also shows its voice (3.1.0; `vc` undefined: a recording, none; null: the house voice). */
function annOptsRow(a, info, short = false, vc) {
  const d = info.defaults, vol = a.volume ?? null, chime = a.chime ?? null;
  const v = (val, name) => `<button data-act="ann-opt" data-k="volume" data-v="${val ?? ''}" aria-pressed="${vol === val}">${name}</button>`;
  const c = (val, name) => `<button data-act="ann-opt" data-k="chime" data-v="${val ?? ''}" aria-pressed="${chime === val}">${esc(name)}</button>`;
  // A phone (3.0.2): one row of short choices each, the default named in the label.
  const dVol = d.setVolume && d.volume != null ? `${d.volume}%` : '';
  const cName = x => (short && x === 'none' ? 'None' : annChimeName(x));
  const cLab = short ? `Chime<span> · Default: ${esc(annChimeName(d.chime))}</span>` : 'Chime', vLab = short ? `Volume${dVol ? `<span> · Default: ${dVol}</span>` : ''}` : 'Volume';
  return `<div class="ann-opts${short ? ' short' : ''}"><div><small>${cLab}</small><div class="seg">${c(null, short ? 'Default' : `Default (${annChimeName(d.chime)})`)}${info.chimes.filter(x => x !== d.chime).map(x => c(x, cName(x))).join('')}</div></div>
    <div><small>${vLab}</small><div class="seg">${v(null, short ? 'Default' : dVol ? `Default (${dVol})` : 'Default')}${v('keep', short ? 'As is' : 'As it is')}${[30, 60, 90].filter(x => x !== d.volume).map(x => v(x, `${x}%`)).join('')}</div>
      <div class="ann-vol">${icon('vol')}<input type="range" min="5" max="100" step="5" value="${typeof vol === 'number' ? vol : d.volume ?? 60}" data-ann-vol aria-label="Volume"><b data-ann-volnum>${vol === 'keep' ? 'As it is' : `${typeof vol === 'number' ? vol : d.volume ?? 60}%`}</b></div></div>${vc !== undefined && info.tts ? `<div class="ann-vpick"><small>Voice</small><button class="chip" data-act="ann-voice" aria-haspopup="dialog">${icon('megaphone')}${esc(voiceWord(vc))}${icon('down')}</button></div>` : ''}</div>`;
}

/** Holding a saved group on the page: Rename, Move, Delete. Groups are for every display. */
export function annGroupSheet(ctx, s) {
  const g = (ctx.annSets || []).find(x => x.id === s.id);
  if (!g) return '';
  const names = g.ids.map(id => ctx.ann?.info?.speakers.find(x => x.id === id)?.name).filter(Boolean);
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('group')}</span><div><h2>${esc(g.name)}</h2><span>${esc(names.join(', ') || 'No speakers on this display')}</span></div><span class="end">${closeX}</span></div>`;
  if (s.renaming) return `${head}<div class="sect-t">Group name</div>
    <div class="rename"><input class="field" data-ann-grpname value="${esc(g.name)}" maxlength="40" autocomplete="off"><button class="btn primary" data-act="ann-grp-rename" data-id="${esc(g.id)}">Save</button></div>
    <p class="hint">For every display in the house.</p>`;
  if (ctx.p.locked) return `${head}<p class="hint">${icon('lock')} Interface lock is on, so this can’t be renamed, moved or deleted. Turn it off in Settings.</p>`;
  const row = (act, i, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  const def = ctx.p.announceDefault === g.id, mins = ctx.p.announceClear;
  return `${head}<div class="actions-list">
    ${menuSwitch('ann-default', 'check', 'Default group', mins ? `This display ticks it again after ${annClearLabel(mins)} untouched` : 'Used once Start fresh is on in Settings → Announcements', def, `data-id="${esc(g.id)}"`)}
    ${row('ann-set-edit', 'speaker', 'Edit speakers', `${g.ids.length === 1 ? '1 speaker' : `${g.ids.length} speakers`} · every display`, `data-id="${esc(g.id)}"`)}
    ${row('ann-grp-ren', 'pencil', 'Rename', 'Every display', `data-id="${esc(g.id)}"`)}
    ${ctx.annSets.length > 1 ? row('move', 'grip', 'Reorder', 'In the groups · every display', 'data-sec="ann-groups"') : ''}
    ${row('ann-grp-del', 'trash', s.sure ? 'Tap again to delete' : 'Delete group', 'Every display · the speakers stay', `data-id="${esc(g.id)}"${s.sure ? ' data-sure="1"' : ''}`)}
  </div>`;
}

/** Holding a speaker on the page: Rename (this display), Move within its room, Hide from this display. */
export function annSpeakerSheet(ctx, s) {
  const sp = ctx.ann?.info?.speakers.find(x => x.id === s.id);
  if (!sp) return '';
  const alias = ctx.p.aliases?.[s.id], head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(sp.group ? 'group' : 'speaker')}</span><div><h2>${esc(sp.name)}</h2><span>${esc([sp.area || 'No area', alias ? `Home Assistant name: ${s.haName}` : ''].filter(Boolean).join(' · '))}</span></div>${closeX}</div>`;
  const idLine = menuIdLine(s.id);
  if (s.renaming) return `${head}<div class="sect-t">Name on this display</div>
    <div class="rename"><input class="field" data-alias-input value="${esc(alias || sp.name)}" maxlength="60" placeholder="${esc(s.haName)}" autocomplete="off"><button class="btn primary" data-act="alias-save" data-id="${esc(s.id)}">Save</button></div>
    <p class="hint">Only this display uses this name. Home Assistant isn't changed.${alias ? ` <button class="linkbtn" data-act="alias-reset" data-id="${esc(s.id)}">Use “${esc(s.haName)}” again</button>` : ''}</p>${idLine}`;
  const row = (act, i, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  if (ctx.p.locked) return `${head}<p class="hint">${icon('lock')} Interface lock is on, so this can’t be renamed, moved or hidden. Turn it off in Settings.</p>${idLine}`;
  const many = (ctx.ann.info.speakers.filter(x => (x.areaId || '') === (sp.areaId || '')).length > 1);
  // 4.1.0: the speaker's own volume (what an announcement plays at), as its player card has it, and its Home Assistant details.
  const pl = ctx.m?.entities?.[s.id], vol = pl?.kind === 'media' ? volumeRow(pl, {m: ctx.m, labels: true}) : '';
  const ctl = vol ? `<div class="am-sec"><div class="sect-t am-gt">Controls</div><div class="actions-list am-grp"><div class="gn am-ctl am-vol"><div class="am-ch"><span>Volume</span></div>${vol.replace(/<button /g, '<button data-stay ')}</div></div></div>` : '';
  return `${head}${ctl}<div class="actions-list">
    ${row('ann-rename', 'pencil', 'Rename', alias ? 'Alias set · this display only' : 'On this display only', `data-id="${esc(s.id)}" data-sec="${esc(s.section)}"`)}
    ${many ? row('move', 'grip', 'Reorder', `In ${sp.area || 'No area'}`, `data-sec="${esc(s.section)}"`) : ''}
    ${row('hide-item', 'eyeoff', 'Hide', 'From Announcements on this display · it gets no announcements from here', `data-sec="ann" data-id="${esc(s.id)}"`)}
    ${pl ? row('more', 'home', 'Home Assistant details', 'Its own panel', `data-id="${esc(s.id)}"`) : ''}
  </div>${idLine}`;
}

/** Choose speakers: search, every speaker by area with a check, Use these, and Save as a set. */
export function annPickSheet(ctx, s) {
  const info = ctx.ann?.info;
  if (!info) return '';
  const chosen = new Set(s.ids || []), q = (s.q || '').trim().toLowerCase(), moving = ctx.arrange?.startsWith('ann:');
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('speaker')}</span><div><h2>${s.edit || s.create ? 'Speaker group' : 'Choose speakers'}</h2><span><b>${chosen.size}</b> chosen</span></div><span class="end">${closeX}</span></div>
    ${moving ? `<p class="hint ann-moving">${icon('grip')} Drag a speaker by its handle to move it within its room.</p>` : `<label class="search">${icon('search')}<input data-ann-search type="search" placeholder="Search speakers" value="${esc(s.q || '')}"></label>`}
    ${moving || !info.speakers.length ? '' : annViewSeg(ctx.p)}
    ${!moving && ctx.p.annView === 'rooms' && !q ? annRoomTiles(ctx, info.speakers, chosen, 'ann-tick-room') : `<div class="ann-list" data-ann-list>${annPickList(info.speakers, chosen, q, ctx)}</div>`}
    ${moving ? '<div class="rename ann-save"><button class="btn primary" data-act="arrange-done" style="flex:1;justify-content:center">Done</button></div>' : `<div class="rename ann-save">${s.forAlarm ? '<span class="hint" style="flex:1">The alarm is read out on these, with HA-nnounce’s chime.</span>' : `<input class="field" data-ann-setname value="${esc(s.name || '')}" maxlength="40" placeholder="${s.edit || s.create ? 'Name: Upstairs' : 'Save as a group (optional): Upstairs'}" autocomplete="off">`}
      ${s.edit ? `<button class="btn" data-act="ann-set-del" data-id="${esc(s.edit)}">${icon('trash')}Delete</button>` : ''}
      <button class="btn primary" data-act="ann-pick-done" ${chosen.size ? '' : 'disabled'}>${s.edit || s.create ? 'Save group' : s.forAlarm ? 'Done' : 'Use these'}</button></div>`}
    ${moving ? '' : s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : s.forAlarm ? '' : '<p class="hint">A named group is saved for every display in the house.</p>'}`;
}

export function annPickList(speakers, chosen, q, ctx = {}) {
  const moving = ctx.arrange?.startsWith('ann:'), match = s => moving || !q || `${s.name} ${s.area || ''} ${s.id}`.toLowerCase().includes(q);
  const groups = speakerAreas(speakers).map(a => [a, (ctx.p ? arranged(ctx.p, annSection(a.id), a.ids) : a.ids).map(id => speakers.find(x => x.id === id)).filter(Boolean).filter(match)]).filter(([, l]) => l.length);
  if (!groups.length) return `<div class="empty">${q ? 'Nothing matches.' : 'HA-nnounce offers no speakers. Choose which ones it may use in its options in Home Assistant.'}</div>`;
  // Each speaker holds for Rename, Move and Hide, as on the page (3.0.2); Move wiggles its room here, dragged by the grip so the list still scrolls.
  return groups.map(([a, list]) => { const sec = annSection(a.id);
    return `<div class="sect-t">${esc(a.name)}</div><div class="picker" ${sectionAttr(sec)}>${list.map(sp => { const on = chosen.has(sp.id), b = itemBits(ctx, sec, sp.id, {grip: true});
      const inner = `<span class="ic">${icon(sp.group ? 'group' : 'speaker')}</span><span style="min-width:0"><b>${esc(speakerLabel(sp, speakers))}</b><small>${esc(sp.available ? sp.id : 'Unavailable')}</small></span>`;
      return b.on ? `<div class="pick${on ? ' sel' : ''}${b.cls}" ${b.attrs}>${inner}${b.grip}</div>`
        : `<button class="pick ${on ? 'sel' : ''}${sp.available ? '' : ' off'}" ${sp.available ? 'data-act="ann-tick"' : 'aria-disabled="true"'} data-id="${esc(sp.id)}" ${b.attrs} aria-pressed="${on}">${inner}${on ? `<span class="end">${icon('check')}</span>` : ''}</button>`; }).join('')}</div>`; }).join('');
}

// Piper names its languages en_GB; Intl wants en-GB.
const langName = l => { try { return new Intl.DisplayNames([navigator.language || 'en'], {type: 'language'}).of(l.replace(/_/g, '-')) || l; } catch { return l; } };

/**
 * The voice typed messages are read in (3.1.0), for this display or (forAlarm) for one alarm. The house voice is HA-nnounce's own,
 * set in its options by an administrator: nothing here changes it. The voices come from each text-to-speech engine in Home Assistant;
 * an engine that lists none reads in its own, so another such engine can't be picked (HA-nnounce would hand it the house voice).
 */
export function annVoiceSheet(ctx, s) {
  const info = ctx.ann?.info;
  if (!info) return '';
  const tts = ctx.annTts || {}, engines = tts.engines || [], house = info.ttsEngine;
  const cur = cleanVoice(s.forAlarm ? s.back?.draft?.voice : ctx.p.announceVoice);
  const n = s.forAlarm ? s.back?.draft?.speakers?.length || 0 : ctx.annTargetN || 0;
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('megaphone')}</span><div><h2>Voice</h2><span>${s.forAlarm ? 'For this alarm' : 'For typed messages on this display'}</span></div><span class="end">${closeX}</span></div>`;
  const engName = id => engines.find(e => e.id === id)?.name || id || 'Home Assistant';
  const tkey = (e, l, v) => `${e || ''}|${l || ''}|${v || ''}`;
  const play = (attrs, k, label) => `<button class="ann-pclear" data-act="ann-voice-test" ${attrs} ${!s.testing ? '' : 'disabled'} aria-label="${esc(`Hear ${label} on this display`)}" title="Hear it on this display">${icon(s.testing === k ? 'refresh' : 'play')}</button>`;
  const row = (sel, attrs, k, name, sub) => `<div class="ann-prow ann-vrow${sel ? ' sel' : ''}"><button class="ann-pmain" data-act="ann-voice-pick" ${attrs} aria-pressed="${sel}">${icon(sel ? 'check' : 'megaphone')}<b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</button>${play(attrs, k, name)}</div>`;
  const houseRow = row(!cur, 'data-house="1"', '|||', 'House voice', `HA-nnounce’s own · ${engName(house)}`);
  let body;
  if (tts.status === 'error') body = `<div class="empty">Home Assistant didn’t list its text-to-speech engines. <button class="chip" data-act="ann-voice-reload">${icon('refresh')}Try again</button></div>`;
  else if (!tts.engines) body = '<div class="empty">Asking Home Assistant for its voices…</div>';
  else {
    const {eng, lang, key} = voiceSpot(engines, s, house, ctx.hassLang, ctx.country), voices = eng ? tts.voices?.[key] : [];
    const chips = engines.length > 1 ? `<div class="sect-t">Engine</div><div class="ann-chips">${engines.map(e => `<button class="chip tog ${e.id === eng?.id ? 'on' : ''}" data-act="ann-voice-engine" data-v="${esc(e.id)}" aria-pressed="${e.id === eng?.id}">${esc(e.name)}${e.id === house ? '<small> · house</small>' : ''}</button>`).join('')}</div>` : '';
    const langs = eng && eng.languages.length > 1 ? `<div class="set-row"><div><b>Language</b><span>The voices ${esc(eng.name)} has for it</span></div><select class="field" data-ann-vlang aria-label="Language">${eng.languages.map(l => `<option value="${esc(l)}" ${l === lang ? 'selected' : ''}>${esc(langName(l))}</option>`).join('')}</select></div>` : '';
    const at = (v, nm) => `data-engine="${esc(eng.id)}" data-lang="${esc(lang || '')}" data-voice="${esc(v || '')}" data-name="${esc(nm)}"`;
    let list;
    if (!eng) list = '<div class="empty">Home Assistant has no text-to-speech engine set up.</div>';
    else if (voices === undefined || voices === 'loading') list = `<div class="empty">Asking ${esc(eng.name)} for its voices…</div>`;
    else if (voices === 'error') list = `<div class="empty">${esc(eng.name)} didn’t list its voices. <button class="chip" data-act="ann-voice-reload">${icon('refresh')}Try again</button></div>`;
    else if (!voices.length) list = eng.id === house && lang && eng.languages.length > 1
      ? `<p class="hint">${esc(eng.name)} has no voices to choose from: it reads in its own. A language can be picked.</p>${row(!!cur && cur.engine === eng.id && cur.language === lang && !cur.voice, at('', langName(lang)), tkey(eng.id, lang, ''), langName(lang), `${eng.name} · its own voice`)}`
      : `<p class="hint">${esc(eng.name)} has no voices to choose from${eng.id === house ? ': the house voice is it.' : ', so it can’t be picked here.'}</p>`;
    else list = voices.map(v => row(!!cur && cur.engine === eng.id && cur.voice === v.id && (cur.language || '') === (lang || ''), at(v.id, v.name), tkey(eng.id, lang, v.id), v.name, eng.id === house ? '' : eng.name)).join('');
    body = `${chips}${langs}<div class="sect-t">Voices</div><div class="ann-vlist">${list}</div>`;
  }
  const hint = `<p class="hint">${icon('info')} The play button reads a short sample on this display${n ? '; where it can’t, on the ticked speakers' : ''}.</p>`;   // 196
  const res = s.result ? `<p class="ann-result ${s.result.ok ? 'ok' : 'bad'}" role="status">${icon(s.result.ok ? 'check' : 'alert')} ${esc(s.result.text)}</p>` : '';
  return `${head}${houseRow}${body}${hint}${res}
    <p class="hint">Voices come from each text-to-speech engine in Home Assistant, so which ones there are depends on the engines set up. ${s.forAlarm ? 'The alarm keeps this voice.' : 'This display keeps this voice until it’s changed here.'} The house voice is set by an administrator in HA-nnounce’s options and isn’t changed here.</p>
    <div class="sheet-actions"><button class="btn primary" data-act="ann-voice-done">Done</button></div>`;
}

/** Settings → Announcements: always there. Without HA-nnounce it says what's needed; with it, this display's choices and HA-nnounce's own. */
export function annSettings(ctx, {setCard, pageCard, setRow, subRow, pageRows}) {
  const {p} = ctx, a = ctx.ann || {}, info = a.info;
  const about = `<p class="set-note">Plays your voice or a typed message on your speakers through the <b>HA-nnounce</b> integration. PG Dash installs nothing and keeps no recordings; HA-nnounce handles the chime, volume and quiet hours.</p>`;
  // 4.1.0: HA-nnounce's GitHub and Marketplace links, at the bottom whether it's installed or not.
  const integ = setCard('Integration', integrationRow('HA-nnounce', ANN_REPO, ANN_HACS, ctx.annInstalled ? 'Plays announcements on your speakers' : 'Not installed · install it, set it up in Devices &amp; services, then choose its speakers'), {key: 'ann-integ'});
  if (!ctx.annInstalled && subRow && ctx.sub) return setCard('', '<div class="empty">HA-nnounce isn’t installed in Home Assistant yet.</div>', {key: 'ann-set'}) + integ;
  if (!ctx.annInstalled) return setCard('Announcements', `${about}<div class="empty">HA-nnounce isn’t installed in Home Assistant. Install it from the Marketplace, set it up in Settings → Devices &amp; services, choose the speakers it may use, then come back: the Announcements page shows up here.</div>`, {key: 'ann-set'}) + integ;   // 4.1.0: Open in Marketplace, in Integration below, installs it
  const can = ctx.annCan;
  const why = can === 'voice' ? 'This browser can record' : MIC_WHY[can] || MIC_WHY.nomic;
  const mode = `<div class="set-row"><div><b>Start with</b><span>${can === 'voice' ? 'Which one the page opens in' : 'Voice comes back where the microphone works'}</span></div>
    <div class="seg"><button data-act="set" data-k="announceMode" data-v="voice" aria-pressed="${p.announceMode !== 'text'}">Voice</button><button data-act="set" data-k="announceMode" data-v="text" aria-pressed="${p.announceMode === 'text'}">Text</button></div></div>`;
  const vrow = `<div class="set-row inline"><div><b>Voice for typed messages</b><span>${esc(voiceWord(p.announceVoice))} · this display</span></div><button class="chip" data-act="ann-voice" ${info?.tts ? '' : 'disabled'}>${icon('megaphone')}Change</button></div>`;
  const sets = ctx.annSets || [], defG = sets.find(g => g.id === p.announceDefault), mins = p.announceClear;
  // Start fresh (3.3.0): the ticked speakers clear, or go back to the default group, once the display is left alone.
  const fresh = `<div class="set-row"><div><b>Start fresh</b><span>${mins ? `After ${annClearLabel(mins)} idle, ${defG ? `the speakers go back to ${esc(defG.name)}` : 'speakers and text clear'}` : 'The ticked speakers stay until changed'}</span></div>
    <div class="seg">${ANN_CLEAR_CHOICES.map(v => `<button data-act="set" data-k="announceClear" data-v="${v}" aria-pressed="${mins === v}">${annClearLabel(v)}</button>`).join('')}</div></div>
    <div class="set-row inline"><div><b>Default group</b><span>${defG ? `${esc(defG.name)} · ticked again each time it starts fresh` : sets.length ? 'None · hold a group to choose' : 'None · save a speaker group first, then hold it on the page'}</span></div>${defG ? `<button class="chip" data-act="ann-default" data-id="${esc(defG.id)}">${icon('trash')}Remove</button>` : ''}</div>`;
  const here = setCard('On this display', `${setRow('Can send', `${annCanWord(can)} · ${why}`)}${mode}${vrow}${fresh}`, {key: 'ann-here'});
  const setList = setCard('Speaker groups', `<p class="set-note">A tap ticks the group’s speakers · every display · <b>Save group</b> on the page, or here</p>
    ${sets.map(s => `<div class="set-row inline"><div><b>${esc(s.name)}</b><span>${s.ids.length === 1 ? '1 speaker' : `${s.ids.length} speakers`}${s.id === p.announceDefault ? ' · default on this display' : ''}</span></div><button class="chip" data-act="ann-set-edit" data-id="${esc(s.id)}">${icon('pencil')}Change</button></div>`).join('')}
    <div class="set-row inline"><div><b>New group</b><span>Choose speakers and give them a name</span></div><button class="chip" data-act="ann-set-edit" ${info ? '' : 'disabled'}>${icon('plus')}New group</button></div>`, {key: 'ann-sets'});
  // 196: only what can be changed from here. Quiet hours is HA-nnounce's own switch; its volume, chime, longest recording and
  // speakers are in its options, an administrator's to change in Home Assistant (the button below).
  let theirs;
  if (info) {
    const q = info.quiet, qs = ctx.annQuiet, on = qs ? ctx.states?.[qs]?.state === 'on' : !!q.enabled;
    const when = `${q.start && q.end ? `${q.start}–${q.end}` : 'On a schedule'} · ${q.mode === 'skip' ? 'speakers skipped' : 'volume turned down'}${q.active ? ' · now' : ''}`;
    theirs = qs ? `<div class="set-row inline"><div><b>Quiet hours</b><span>${on ? when : 'Off · every announcement plays at its volume'}</span></div>
          <button class="set-switch" data-act="ann-quiet" data-id="${esc(qs)}" role="switch" aria-checked="${on}" aria-label="Quiet hours"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`
      : setRow('Quiet hours', !q.enabled ? 'Off' : when);
  } else theirs = `<div class="empty">${a.status === 'error' ? esc(a.error || 'HA-nnounce didn’t answer.') : 'Asking HA-nnounce…'} <button class="chip" data-act="ann-load">${icon('refresh')}Try again</button></div>`;
  const open = ctx.user?.is_admin ? `<button class="chip" data-act="ha-page" data-path="/config/integrations/integration/hannounce">${icon('settings')}Open HA-nnounce’s options</button>` : '<span class="hint">An administrator changes these in Home Assistant.</span>';
  const ha = setCard('HA-nnounce’s settings', `<p class="set-note">Whole house · its chime, volume, longest recording and speakers are in its options</p>${theirs}<div class="ann-links">${open}</div>`, {key: 'ann-theirs'});
  // The bottom card, a "Good to know" list as Sports and Vehicles end (3.0.0; the same markup as settings.js's infoList).
  const good = `<ul class="set-info"><li><b>Through HA-nnounce.</b> Announcements play your voice or a typed message on your speakers through the free HA-nnounce integration.</li>
    <li><b>PG Dash installs nothing and keeps no recordings.</b> HA-nnounce cleans up the sound, adds its chime, sets each speaker’s volume and puts it back, and follows its quiet hours.</li>
    <li><b>Any media player can be picked.</b> “Every speaker” sends only to the ones HA-nnounce chooses by itself; TVs and other players are sent to only when you pick them.</li></ul>`;
  if (!subRow) return pageCard(ctx, 'announce') + here + setList + ha + setCard('Good to know', good, {key: 'ann-about'}) + integ;
  if (ctx.sub === 'groups') return setList;
  if (ctx.sub === 'hannounce') return ha + setCard('Good to know', good, {key: 'ann-about'}) + integ;
  // 4.1.0 (the approved redesign): the page and this display's choices here; speaker groups and HA-nnounce's own settings a page further in.
  return setCard('Page', `${pageRows(ctx, 'announce')}${setRow('Can send', `${annCanWord(can)} · ${why}`)}${mode}${vrow}`, {key: 'ann-here'})
    + setCard('Speakers', `${subRow('groups', 'Speaker groups', sets.length ? `${sets.length} ${sets.length === 1 ? 'group' : 'groups'}` : 'None')}${fresh}`, {key: 'ann-speakers'})
    + setCard('Integration', subRow('hannounce', 'HA-nnounce settings', 'House-wide'), {key: 'ann-integ-link'});
}

export const ANNOUNCE_CSS = `
.ann-vpick{grid-column:1/-1}.ann-vpick small{display:block;margin-bottom:6px}.ann-vpick .chip{max-width:100%}
.ann-vlist{display:grid;gap:8px}.ann-vlist+.ann-result{margin-top:12px}.ann-vrow .ann-pmain>small{flex:none;max-width:40%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ann-vrow+.sect-t,.ann-vrow+.ann-chips{margin-top:14px}.ann-vrow .ann-pclear:disabled{opacity:.4;cursor:default}
.ann{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:var(--gap);align-items:start}
.pg:is([data-layout=phone],[data-layout=mini],[data-layout=portrait]) .ann{grid-template-columns:minmax(0,1fr)}
.ann-chips,.ann-groups{display:flex;flex-wrap:wrap;gap:8px}
.ann-groups{margin:0 0 6px}.ann-to .ann-groups{margin-bottom:14px}
.ann-pto{display:grid;gap:10px;margin:0 0 14px;padding:0 0 14px;border-bottom:1px solid var(--stroke)}
.ann-pto .ann-groups{flex-wrap:nowrap;overflow-x:auto;margin:0;padding-bottom:2px;scrollbar-width:none}.ann-pto .ann-groups::-webkit-scrollbar{display:none}
.ann-pto .ann-groups>.chip{flex:none}
.ann-prow{display:flex;align-items:stretch;width:100%;min-height:52px;border:1px solid var(--stroke);border-radius:14px;background:var(--tile);overflow:hidden}
.ann-pmain{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:0 14px;border:0;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.ann-pmain>b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}.ann-pmain>small{color:var(--ink3)}.ann-pmain>.i{flex:none;color:var(--ink3)}
.ann-prow.sel .ann-pmain>.i:first-child{color:var(--accent)}
.ann-pclear{flex:none;width:48px;display:grid;place-items:center;border:0;border-left:1px solid var(--stroke);background:none;color:var(--ink2);cursor:pointer}
.ann-pacts{display:flex;gap:8px;justify-content:flex-end}.ann-pto .ann-naming{margin:0}
.ann-ph .ann-talkcard .ann-mode{margin:0 auto}
/* A phone (3.0.2): the card fills the screen between the heading and the bar, exactly, so the page never slides a few pixels;
   the talk button scales with the screen's height and the room left over sits around it. */
.pg[data-layout=phone] .view[data-key=announce]{display:flex;flex-direction:column;min-height:100%;box-sizing:border-box}
.pg[data-layout=phone] .ann-ph{flex:1;min-height:0;min-width:0;display:flex;flex-direction:column}
.pg[data-layout=phone] .ann-ph .ann-talkcard>*{min-width:0;max-width:100%}
.pg[data-layout=phone] .ann-ph>.ann-talkcard{flex:1;display:flex;flex-direction:column;width:100%;min-width:0;box-sizing:border-box;--ann-mic:clamp(84px,calc((var(--pg-h,844px) - 560px) * .4),132px)}
.pg[data-layout=phone] .ann-ph .ann-voice{flex:1;justify-content:center}
.pg[data-layout=phone] .ann-ph .ann-talk{width:var(--ann-mic);height:var(--ann-mic)}.pg[data-layout=phone] .ann-ph .ann-talk .i{width:calc(var(--ann-mic) * .41);height:calc(var(--ann-mic) * .41)}
.pg[data-layout=phone] .ann-ph .ann-foot:empty{display:none}
.ann-mrow{position:relative;display:flex;justify-content:center}
.ann-mrow>.ann-again{position:absolute;right:0;top:50%;transform:translateY(-50%)}.ann-mrow>.ann-again:disabled{opacity:.4}
.ann-ph .ann-voice>.ann-result{justify-content:center;text-align:center;font-size:13px;min-height:1.4em;max-width:100%}
.ann-ph .ann-send>.ann-result{flex:1;min-width:0;font-size:13px;flex-wrap:nowrap;align-items:flex-start}.ann-ph .ann-send>.ann-result>.i{margin-top:1px}
@media (max-height:800px){
  .pg[data-layout=phone] .ann-ph>.ann-talkcard{gap:8px;padding-top:12px;padding-bottom:12px}
  .pg[data-layout=phone] .ann-ph .ann-pto{margin-bottom:6px;padding-bottom:10px;gap:8px}
  .pg[data-layout=phone] .ann-ph .ann-voice{padding:0;gap:4px}
  .pg[data-layout=phone] .ann-ph .ann-opts{gap:10px;padding-top:0}
  .pg[data-layout=phone] .ann-ph .ann-opts small{margin-bottom:6px}
  .pg[data-layout=phone] .ann-ph .ann-opts .seg>button{min-height:36px}
  .pg[data-layout=phone] .ann-ph .ann-vol{margin-top:8px}
}
.ann-room{display:flex;align-items:center;gap:10px;width:100%;background:none;border:0;padding:0;color:var(--ink3);font:inherit;cursor:pointer;text-align:left}
.ann-room:disabled{cursor:default;opacity:.6}.ann-room .ann-box{width:20px;height:20px;border-radius:6px}.ann-room.sel .ann-box,.ann-room[aria-checked=mixed] .ann-box{background:var(--accent);border-color:var(--accent);color:#fff}
.ann-vol{display:flex;align-items:center;gap:10px;margin-top:10px;max-width:420px}.ann-vol input{flex:1;accent-color:var(--accent)}.ann-vol b{min-width:64px;text-align:right;font-size:14px}.ann-vol>.i{width:18px;height:18px;color:var(--ink3)}.ann-groups small{margin-left:6px;opacity:.6;font-weight:600}
.ann-to .ann-list .sect-t{margin:14px 0 6px}.ann-to .ann-list .sect-t:first-child{margin-top:4px}
/* Wide: the page doesn't scroll; the To card runs to the bottom of the screen and its list scrolls inside it, so every bit of
   height shows speakers (a fixed max-height left dead space under the list). The talk card keeps its own height. */
.pg[data-layout=wide] .view[data-key=announce]{display:flex;flex-direction:column;overflow:hidden}
.pg[data-layout=wide] .view[data-key=announce]>.page-h{flex:none}
.pg[data-layout=wide] .ann{flex:1;min-height:0;align-items:stretch}.pg[data-layout=wide] .ann>.ann-talkcard{align-self:start}
.pg[data-layout=wide] .ann-to{display:flex;flex-direction:column;min-height:0}
.pg[data-layout=wide] .ann-to .ann-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;margin-right:-8px;padding-right:8px;scrollbar-width:thin}
.ann-hbtns{display:flex;gap:8px}.ann-naming{margin:0 0 12px}
.ann-spk{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.ann-sp{display:flex;align-items:center;gap:10px;min-height:48px;padding:6px 12px;border-radius:14px;border:1px solid var(--stroke);background:var(--track);color:inherit;font:inherit;text-align:left;cursor:pointer}
.ann-sp.off{opacity:.45;cursor:default}.ann-sp{position:relative;user-select:none;-webkit-user-select:none}
.ann-sp.sel{background:rgba(var(--glow),.16);border-color:rgba(var(--glow),.5)}
.ann-sp>.i{flex:none;width:18px;height:18px;color:var(--ink3)}
.ann-nm{flex:1;min-width:0;display:flex;flex-direction:column}.ann-nm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14.5px}.ann-nm small{color:var(--ink3);font-size:12px}
.ann-box{flex:none;width:22px;height:22px;border-radius:7px;border:2px solid var(--ink3);display:grid;place-items:center}
.ann-sp.sel .ann-box{background:var(--accent);border-color:var(--accent);color:#fff}.ann-box .i{width:15px;height:15px}
.ann-chips .chip .i{width:16px;height:16px}
.ann-talkcard{display:flex;flex-direction:column;gap:14px}
/* A tablet: the talk card holds everything in the middle, the buttons under it too; on its side, both cards fill the screen's height and the talk card spreads its parts evenly. */
.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard{align-items:center;text-align:center}
.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard .ann-opts{align-items:center;width:100%}
.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard .ann-opts>div{display:flex;flex-direction:column;align-items:center;width:100%}
.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard .ann-vol{width:100%;margin-inline:auto;padding-left:30px;box-sizing:border-box}.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard .ann-vol b{min-width:48px;text-align:left}   /* the number's width matched on the icon's side, so the bar sits in the middle */
.pg:is([data-layout=wide],[data-layout=portrait]) .ann-talkcard .ann-text{width:100%;text-align:left}
.pg[data-layout=wide] .ann{align-items:stretch}
.pg[data-layout=wide] .ann-talkcard{min-height:min(calc(100vh - 96px),100%);justify-content:space-evenly}
/* GitHub #29: on a short window the talk card scrolls inside itself (Wide), or the page scrolls (the other layouts), so Voice stays reachable. */
.pg[data-layout=wide] .ann>.ann-talkcard{max-height:100%;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}
.pg:not([data-layout=wide]) #view>.view[data-key=announce]{overflow-y:auto;overflow-x:hidden;scrollbar-width:none}
.ann-mode{align-self:center}
.ann-mode button .i{width:16px;height:16px;margin-right:6px;vertical-align:-3px}
.ann-voice{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 0}
.ann-talk{width:132px;height:132px;border-radius:50%;border:0;background:var(--accent);color:#fff;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 0 rgba(var(--glow),.4)}
.ann-talk .i{width:54px;height:54px}
.ann-talk:disabled{cursor:default;background:#6b7280;background:color-mix(in srgb,var(--accent) 40%,#6b7280);color:rgba(255,255,255,.7)}   /* solid, never see-through */
.ann-talk.on-air{background:var(--warn)}
.pg[data-motion=on] .ann-talk.on-air{animation:ann-pulse 1.4s ease-out infinite}
@keyframes ann-pulse{50%{transform:scale(1.05)}}
.pg[data-layout=mini] .ann-talk{width:104px;height:104px}.pg[data-layout=mini] .ann-talk .i{width:42px;height:42px}
.ann-label{font-size:17px}
.ann-left{font-size:13px;color:var(--ink3);font-variant-numeric:tabular-nums}
.ann-text textarea{width:100%;box-sizing:border-box;min-height:96px;resize:vertical;font:inherit;padding:12px}
.ann-send{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px}
.ann-result{margin:0;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:14px}
.ann-result .i{width:18px;height:18px;flex:none}
.ann-result.ok{color:var(--good,var(--accent))}.ann-result.bad{color:var(--warn)}
.ann-opts{display:flex;flex-direction:column;gap:10px}
.ann-opts small{display:block;color:var(--ink3);font-size:12px;margin:0 0 4px}
.ann-opts .seg{flex-wrap:wrap}
.ann-foot{display:flex;gap:8px;flex-wrap:wrap}
.ann-links{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
.ann-links a{text-decoration:none}.ann-links a.chip{color:inherit}
a.btn,a.chip{text-decoration:none}a.chip{color:inherit}
.ann-to .ann-foot{margin-top:12px}
.ann-save{margin-top:10px}
#sheet-root .sheet.s-ann-pick .ann-list{max-height:min(52vh,460px);overflow-y:auto;overscroll-behavior:contain}
#sheet-root .sheet.s-ann-pick .ann-list .picker{max-height:none;overflow:visible}   /* one list scrolls, wherever the finger lands */
#sheet-root .sheet.s-ann-pick .pick.off{opacity:.5;cursor:default}   /* unavailable: can't be ticked, still held for its menu */
#sheet-root .sheet.s-ann-pick .pick.wiggle{display:flex;align-items:center;gap:12px}.ann-moving{display:flex;align-items:center;gap:8px;margin:0 0 10px}
.ann-list .sect-t{margin:12px 0 6px}.ann-list .sect-t:first-child{margin-top:4px}
.ann-opts .seg{display:flex;flex-wrap:wrap;width:fit-content;max-width:100%}
/* A phone: each option row an even grid of two, full width, so nothing is left alone on a line (3.0.2) */
.pg[data-layout=phone] .ann-opts{gap:16px;padding-top:6px}
.pg[data-layout=phone] .ann-opts small{font-size:13px;font-weight:600;margin:0 0 8px 2px}
.pg[data-layout=phone] .ann-opts .seg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;width:100%;box-sizing:border-box}
.pg[data-layout=phone] .ann-opts.short .seg{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);grid-template-columns:none}
.pg[data-layout=phone] .ann-opts.short .seg>button:last-child:nth-child(odd){grid-column:auto}
.ann-opts small>span{font-weight:400;color:var(--ink3)}
.pg[data-layout=phone] .ann-opts .seg>button{min-width:0;min-height:40px;padding:0 8px;justify-content:center;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .ann-opts .seg>button:last-child:nth-child(odd){grid-column:1/-1}
.pg[data-layout=phone] .ann-vol{max-width:none;margin-top:12px;padding:0 2px}
`;
