// The Alarms popup (3.0, punch list 65), from Alarm beside Timer: the household's Home Assistant alarms, and a form to make or change one.
// On a Kiosk Satellite display it also opens the kiosk's own alarms (they ring on that tablet). Logic in src/core/alarms.js.
import {icon} from './icons.js';
import {esc} from './html.js';
import {closeX} from './sheets.js';
import {clockTabs} from './timers.js';
import {alarmDays, alarmOn, alarmTime, alarmWhere, alarmRings, nextRing, alarmSays, ALARM_TEXT_MAX, ALARM_REC_MAX} from '../core/alarms.js';
import {MIC_WHY} from '../core/announce.js';
import {voiceWord} from '../core/announce.js';
import {usDate} from '../core/time.js';
import {zDate, zDay, zMonth, zYear} from '../core/zone.js';

const alarmPeople = states => Object.keys(states || {}).filter(id => id.startsWith('person.')).map(id => ({id, name: states[id].attributes?.friendly_name || id.slice(7)})).sort((a, b) => a.name.localeCompare(b.name));

/** When it rings next, as a day: today, tomorrow, or the weekday. */
function ringDay(at, now) {
  const d = new Date(at), n = new Date(now), days = Math.round((zDate(zYear(d), zMonth(d), zDay(d)) - zDate(zYear(n), zMonth(n), zDay(n))) / 864e5);
  return days === 0 ? 'today' : days === 1 ? 'tomorrow' : usDate(d, {weekday: 'long'});
}

/** Every name an alarm's places go by: speakers (from HA-nnounce), tablets and phones. */
export function alarmNames(ctx) {
  const out = {};
  for (const s of ctx.ann?.info?.speakers || []) out[s.id] = s.name;
  for (const x of [...(ctx.alarmPlaces?.sats || []), ...(ctx.alarmPlaces?.phones || [])]) out[x.id] = x.name;
  return out;
}

export function alarmsSheet(ctx, s) {
  return s.draft ? alarmForm(ctx, s) : alarmList(ctx);
}

function alarmList(ctx) {
  const admin = !!ctx.user?.is_admin, alarms = ctx.alarms || [], names = alarmNames(ctx), now = ctx.now;
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('bell')}</span><div><h2>Alarms</h2><span>${alarms.length ? `${alarms.length} in the house` : 'None yet'}</span></div><span class="end">${closeX}</span></div>${clockTabs(ctx, 'alarm')}`;
  const ks = ctx.kiosk ? `<button class="pick al-ks" data-act="alarms-ks"><span class="ic">${icon('tablet')}</span><span style="min-width:0"><b>This tablet’s own alarms</b><small>Set in Kiosk Satellite; they ring here even with PG Dash closed</small></span><span class="end">${icon('chev')}</span></button>` : '';
  const people = Object.fromEntries(alarmPeople(ctx.states).map(x => [x.id, x.name]));
  const row = a => {
    const on = alarmOn(a, ctx.states), at = nextRing(a, now, on);
    const sub = [alarmDays(a.days), a.person ? `For ${people[a.person] || 'someone'}` : 'Everyone', alarmWhere(a, names), a.say === 'rec' && a.sound ? 'Recorded message' : a.say === 'text' && a.message ? 'Own message' : ''].filter(Boolean).join(' · ');
    return `<div class="al-row${on ? '' : ' off'}"><button class="al-main" ${admin ? `data-act="alarm-edit" data-id="${esc(a.id)}"` : 'disabled'}>
      <b class="num">${esc(alarmTime(a.time, ctx.use24))}</b><span><b>${esc(a.name || 'Alarm')}</b><small>${esc(sub)}${at ? ` · ${esc(ringDay(at, now))}` : ''}</small></span></button>
      ${admin ? `<button class="set-switch" data-act="alarm-on" data-id="${esc(a.id)}" role="switch" aria-checked="${on}" aria-label="${esc(a.name || 'Alarm')} ${esc(alarmTime(a.time, ctx.use24))}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button>` : ''}</div>`;
  };
  const add = admin ? `<div class="sheet-actions"><button class="btn primary" data-act="alarm-new">${icon('plus')}New alarm</button></div>`
    : `<p class="hint">${icon('info')} Only an administrator can make or change Home Assistant alarms${ctx.kiosk ? '. This tablet’s own alarms are yours to set above.' : '.'}</p>`;
  const why = '<p class="hint">These are Home Assistant alarms: they ring on the speakers, tablets and phones you choose, whether or not a dashboard is open, as long as Home Assistant is running. A phone or tablet’s own alarm clock can’t be set from a web page.</p>';
  return `${head}${ks}<div class="al-list">${alarms.map(row).join('') || (ks ? '' : '<div class="empty">No alarms yet.</div>')}</div>${add}${why}`;
}

function alarmForm(ctx, s) {
  const d = s.draft, places = ctx.alarmPlaces || {sats: [], phones: []}, names = alarmNames(ctx), people = alarmPeople(ctx.states);
  const head = `<div class="sheet-h"><button class="iconbtn" data-act="alarm-back" aria-label="Back">${icon('back')}</button><div><h2>${s.edit ? 'Change alarm' : 'New alarm'}</h2><span>Home Assistant alarm · every display</span></div><span class="end">${closeX}</span></div>`;
  const tog = (act, id, on, name, ic) => `<button class="chip tog ${on ? 'on' : ''}" data-act="${act}" data-v="${esc(String(id))}" aria-pressed="${on}">${ic ? icon(ic) : ''}${esc(name)}</button>`;
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((n, i) => `<button class="al-day ${d.days.includes(i) ? 'on' : ''}" data-act="alarm-day" data-v="${i}" aria-pressed="${d.days.includes(i)}" aria-label="${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][i]}">${n}</button>`).join('');
  const speakers = ctx.annInstalled ? `<div class="set-row inline"><div><b>Speakers</b><span>${d.speakers.length ? esc(alarmWhere({...d, sats: [], phones: []}, names)) : 'None · through HA-nnounce'}</span></div><button class="chip" data-act="alarm-speakers">${icon('speaker')}Choose</button></div>`
    : '<div class="set-row"><div><b>Speakers</b><span>Add the HA-nnounce integration to ring on speakers (Settings → Announcements)</span></div></div>';
  // The voice its speakers read it in (3.1.0): HA-nnounce's house voice unless one is chosen for this alarm.
  const voice = ctx.annInstalled && d.speakers.length ? `<div class="set-row inline"><div><b>Voice</b><span>${esc(voiceWord(d.voice))} · on the speakers</span></div><button class="chip" data-act="alarm-voice">${icon('megaphone')}Choose</button></div>` : '';
  const sats = places.sats.length ? `<div class="al-sect"><small>Tablets</small><div class="ann-chips">${places.sats.map(x => tog('alarm-sat', x.id, d.sats.includes(x.id), x.name, 'tablet')).join('')}</div></div>` : '';
  const phones = places.phones.length ? `<div class="al-sect"><small>Phones · through the Home Assistant app</small><div class="ann-chips">${places.phones.map(x => tog('alarm-phone', x.id, d.phones.includes(x.id), x.name, 'phone')).join('')}</div>
    <p class="hint">Android rings it on the alarm channel, even on silent. An iPhone needs Critical Alerts allowed for the Home Assistant app.</p></div>` : '';
  const ok = alarmRings(d) && /^\d\d:\d\d$/.test(d.time) && alarmSays(d, !!s.rec?.blob);
  return `${head}<div class="al-form">
    <div class="al-top"><input class="field al-time num" type="time" data-alarm-time value="${esc(d.time)}" aria-label="Time"><input class="field" data-alarm-name maxlength="40" placeholder="Name (optional): Wake up" value="${esc(d.name)}" aria-label="Name"></div>
    ${sayCard(ctx, s)}
    <div class="al-sect"><small>Repeat ${d.days.length ? `· ${esc(alarmDays(d.days))}` : '· none: rings once'}</small><div class="al-days">${days}</div></div>
    <div class="set-row"><div><b>For</b><span>Shown on this person’s displays, or on every display</span></div><select class="field" data-alarm-person aria-label="For"><option value="">Everyone</option>${people.map(x => `<option value="${esc(x.id)}" ${d.person === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
    ${speakers}${voice}${sats}${phones}
    <div class="set-row"><div><b>Rings</b><span>Each time it’s read out, 30 seconds apart</span></div><div class="seg">${[1, 3, 5].map(n => `<button data-act="alarm-repeat" data-v="${n}" aria-pressed="${d.repeat === n}">${n === 1 ? 'Once' : `${n} times`}</button>`).join('')}</div></div>
    ${s.error ? `<p class="hint cv-err">${icon('alert')} ${esc(s.error)}</p>` : ''}
    <div class="sheet-actions">${s.edit ? `<button class="btn" data-act="alarm-del" data-id="${esc(s.edit)}">${icon('trash')}Delete</button>` : ''}<button class="btn primary" data-act="alarm-save" ${ok && !s.busy ? '' : 'disabled'}>${s.busy ? 'Saving…' : 'Save'}</button></div>
    ${ok ? '' : `<p class="hint">${!alarmSays(d, !!s.rec?.blob) ? (d.say === 'text' ? 'Type the message, or choose The time.' : 'Record the message, or choose The time.') : 'Choose a time and at least one place for it to ring.'}</p>`}
  </div>`;
}

/**
 * What the alarm says (3.1.0): its name and the time, a typed message, or a recording. `s.rec` is the recorder:
 * {on, left} while recording, {blob, url, ext} once there's a new one. A recording needs the microphone and Home Assistant's media folder.
 */
function sayCard(ctx, s) {
  const d = s.draft, r = s.rec || {}, why = ctx.annCan !== 'voice' ? MIC_WHY[ctx.annCan] : r.denied ? MIC_WHY.denied : !ctx.mediaDir ? 'Home Assistant has no media folder PG Dash can save a recording in.' : '';
  const seg = `<div class="seg">${[['time', 'The time'], ['text', 'Type'], ['rec', 'Record']].map(([v, n]) => `<button data-act="alarm-say" data-v="${v}" aria-pressed="${d.say === v}">${n}</button>`).join('')}</div>`;
  let body = '';
  if (d.say === 'time') body = `<p class="hint">It says ${d.name ? 'its name and ' : ''}the time: “${esc(d.name ? `${d.name}. ` : '')}It’s ${esc(alarmTime(d.time, ctx.use24))}.”</p>`;
  else if (d.say === 'text') body = `<textarea class="field al-msg" data-alarm-message maxlength="${ALARM_TEXT_MAX}" rows="2" placeholder="Good morning! Time to get up for school." aria-label="Message">${esc(d.message)}</textarea><p class="hint">Read out on the speakers and tablets, and sent to the phones.</p>`;
  else {
    const has = r.blob || (d.sound && !r.cleared);
    body = why ? `<p class="hint">${icon('alert')} ${esc(why)}</p>`
      : r.on ? `<div class="al-rec on"><button class="btn primary" data-act="alarm-rec" aria-label="Stop recording">${icon('stop')}Stop</button><span data-alarm-left class="num">${Math.ceil(r.left ?? ALARM_REC_MAX)} s left</span></div>`
      : `<div class="al-rec">${has ? `<button class="btn" data-act="alarm-rec-play">${icon('play')}Play</button>` : ''}<button class="btn${has ? '' : ' primary'}" data-act="alarm-rec">${icon('mic')}${has ? 'Record again' : 'Record'}</button>${has ? `<button class="iconbtn" data-act="alarm-rec-clear" aria-label="Remove the recording">${icon('trash')}</button>` : ''}</div>
        <p class="hint">Up to ${ALARM_REC_MAX} seconds. It plays on the speakers and tablets; phones show the time.${r.blob ? ' Saved with the alarm.' : ''}</p>`;
  }
  return `<div class="al-sect"><small>Message</small>${seg}${body}</div>`;
}

export const ALARMS_CSS = `
.al-msg{width:100%;min-height:64px;margin-top:8px;resize:vertical;font:inherit}
.al-rec{display:flex;align-items:center;gap:10px;margin-top:8px}.al-rec.on span{color:var(--ink2)}
.al-sect .seg{margin-top:2px}
.al-list{display:flex;flex-direction:column;gap:8px;margin:6px 0 4px}
.al-row{display:flex;align-items:center;gap:10px;padding:6px 8px 6px 4px;border-radius:16px;background:var(--track)}
.al-row.off .al-main{opacity:.55}
.al-main{flex:1;min-width:0;display:flex;align-items:center;gap:14px;background:none;border:0;color:inherit;text-align:left;padding:8px 10px;cursor:pointer;font:inherit}
.al-main:disabled{cursor:default}
.al-main>b{font-size:26px;font-weight:700;min-width:5.2ch}
.al-main>span{display:flex;flex-direction:column;min-width:0}.al-main small{color:var(--ink3);font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.al-ks{width:100%;margin-bottom:6px}
.al-form{display:flex;flex-direction:column;gap:12px}
.al-top{display:flex;gap:10px}.al-top .field{min-width:0}.al-top .al-time{flex:none;width:9.5em;font-size:22px;font-weight:700}.al-top .field:last-child{flex:1}
.al-sect small{display:block;color:var(--ink3);font-size:12px;margin:0 0 6px}
.al-days{display:flex;gap:6px}
.al-day{width:42px;height:42px;border-radius:50%;border:1px solid var(--stroke);background:var(--track);color:var(--ink2);font:inherit;font-weight:700;cursor:pointer}
.al-day.on{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.55);color:var(--accent)}
.al-form select.field{max-width:50%}
`;
