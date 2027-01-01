// A stand-in for Home Assistant: holds the demo house's state in memory and answers what PG Dash asks.
// Service calls change that state the way Home Assistant and the devices would. It opens no connection of any kind,
// and reloading the page starts the house afresh.
import {QUEUES, LIBRARY, DEMO_TODO, demoEvents} from './house.js';

const START_QUEUE = {'media_player.living_room_tv': 'show', 'media_player.kitchen_speaker': 'morning', 'media_player.primary_bedroom_speaker': 'sleep',
  'media_player.office_speaker': 'jazz', 'media_player.mias_room_speaker': 'kids'};
// When the things that aren't on the display are used, for Find a Device's Frequently Used: [hour on, hour off] for each day.
const USED_AT = {'switch.patio_heater': [[7, 7.5], [18.5, 21]], 'script.dinner_is_ready': [[18.2, 18.21]]};
function usedWeek(hours, from, to) {
  const out = [{s: 'off', lu: from / 1000}], day = new Date(from);
  for (day.setHours(0, 0, 0, 0); +day <= to; day.setDate(day.getDate() + 1)) for (const span of hours) span.forEach((h, i) => { const t = +day + h * 36e5; if (t > from && t < to) out.push({s: i ? 'off' : 'on', lu: t / 1000}); });
  return out;
}
// Made-up history for locks, garage doors, and doors and windows: closed or locked most of the time, opened for a few minutes
// every few hours, the same on every load. Smoke, CO and leak sensors stay clear. Ends in the state they're in now.
const AT_REST = {lock: ['locked', 'unlocked'], cover: ['closed', 'open'], binary_sensor: ['off', 'on'], light: ['off', 'on'], fan: ['off', 'on'], switch: ['off', 'on'], media_player: ['off', 'playing']};
function openedWeek(id, s, from, to) {
  const [rest, act] = AT_REST[id.split('.')[0]], quiet = /smoke|leak|moisture|_co$|carbon|gas/.test(`${id} ${s?.attributes?.device_class || ''}`);
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32, out = [{s: rest, lu: from / 1000}];
  const nowAt = Math.min(to, Date.parse(s?.last_changed) || to);
  if (!quiet) for (let t = from + rnd() * 5 * 36e5; t < nowAt - 40 * 60e3; t += (2 + rnd() * 6) * 36e5) {
    const len = (1 + rnd() * 18) * 60e3, by = id.startsWith('lock.') && rnd() < 0.4 ? {a: {changed_by: 'Keypad'}} : {};
    out.push({s: act, lu: t / 1000, ...by}, {s: rest, lu: (t + len) / 1000});
  }
  if (s && out[out.length - 1].s !== s.state) out.push({s: s.state, lu: nowAt / 1000});
  return out;
}
// A thermostat's made-up week (item 122): idle most of the time, heating for 15 to 45 minutes every few hours, with a few
// short cycles the room activity leaves out. Asked with attributes, each row carries `hvac_action`.
// Motion in bursts (item 122): two to five detections a minute or two apart, every hour or few, so the activity bunches them.
function motionWeek(id, from, to) {
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 5);
  const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32, out = [{s: 'off', lu: from / 1000}];
  for (let t = from + rnd() * 2 * 36e5; t < to - 10 * 60e3; t += (1 + rnd() * 3) * 36e5) {
    for (let i = 0, n = 2 + Math.floor(rnd() * 4), at = t; i < n; i++, at += (1 + rnd() * 2) * 60e3) out.push({s: 'on', lu: at / 1000}, {s: 'off', lu: (at + 30e3) / 1000});
  }
  return out;
}
function heatWeek(id, s, from, to) {
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 11);
  const rnd = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32, mode = s?.state || 'heat', out = [{s: mode, a: {hvac_action: 'idle'}, lu: from / 1000}];
  for (let t = from + rnd() * 3 * 36e5; t < to - 60 * 60e3; t += (2 + rnd() * 4) * 36e5) {
    const len = (rnd() < 0.3 ? 4 : 15 + rnd() * 30) * 60e3;
    out.push({s: mode, a: {hvac_action: 'heating'}, lu: t / 1000}, {s: mode, a: {hvac_action: 'idle'}, lu: (t + len) / 1000});
  }
  return out;
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * @param {ReturnType<import('./house.js').demoHouse>} house
 * @param {object} [o]
 * @param {() => void} [o.onChange]  called after every change of state
 * @param {() => number} [o.clock]  the time in ms
 * @param {(fn: () => void, ms: number) => void} [o.later]  setTimeout, replaceable in tests
 */
export function mockHomeAssistant(house, {onChange = () => {}, clock = Date.now, later = (fn, ms) => setTimeout(fn, ms), dark = true, announce = false, calDelay = 0} = {}) {
  const now = new Date(clock());
  const before = new Map();    // a light's brightness or a fan's speed before it was switched off
  const queue = new Map(Object.entries(START_QUEUE).map(([id, name]) => [id, {name, at: 0}]));
  const todoSubs = new Map();
  const events = new Map(), live = new Set();   // registry event listeners; every open subscription
  const track = stop => { const token = {}; live.add(token); return () => { live.delete(token); stop(); }; };
  let stamp = 0;
  const get = id => house.states[id];
  const ids = domain => Object.keys(house.states).filter(id => id.startsWith(`${domain}.`));

  function set(id, state, attrs = {}) {
    const old = get(id);
    if (!old) return;
    stamp = Math.max(stamp + 1, clock());   // each change has its own time, so PG Dash sees it as confirmed
    const at = new Date(stamp).toISOString(), next = state ?? old.state;
    house.states = {...house.states, [id]: {...old, state: next, attributes: {...old.attributes, ...attrs}, last_changed: next === old.state ? old.last_changed : at, last_updated: at}};
  }
  const changed = () => { hass.states = house.states; onChange(); };
  const soon = (fn, ms) => later(() => { fn(); changed(); }, ms);
  const durationOf = v => String(v).split(':').map(Number).reduce((n, x) => n * 60 + x, 0), hmsOf = s => `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const timerEnd = (id, ends) => soon(() => { const a = get(id).attributes; if (get(id).state === 'active' && Date.parse(a.finishes_at) <= clock() + 500) set(id, 'idle', {finishes_at: null, remaining: a.duration}); }, Math.max(0, ends - clock()));

  // ── lights and fans ──
  function lightOn(id, d = {}) {
    const a = get(id).attributes, dims = a.supported_color_modes?.some(m => m !== 'onoff');
    const pct = d.brightness_pct ?? (d.brightness != null ? d.brightness / 2.55 : null);
    if (pct != null && pct <= 0) return lightOff(id);
    set(id, 'on', {...(dims ? {brightness: pct != null ? Math.round(pct * 2.55) : a.brightness || before.get(id) || 204} : {}),
      ...(d.hs_color ? {hs_color: d.hs_color, color_temp_kelvin: null, color_mode: 'hs'} : {}),
      ...(d.color_temp_kelvin ? {color_temp_kelvin: d.color_temp_kelvin, hs_color: null, color_mode: 'color_temp'} : {}),
      ...(d.effect ? {effect: d.effect} : {})});
  }
  function lightOff(id) {
    const b = get(id).attributes.brightness;
    if (b) before.set(id, b);
    set(id, 'off', 'brightness' in get(id).attributes ? {brightness: null} : {});
  }
  function fanOn(id, pct) {
    const a = get(id).attributes, step = a.percentage_step || 100;
    set(id, 'on', {percentage: Math.round(pct || a.percentage || before.get(id) || Math.max(step, 50)), ...(pct && a.preset_mode ? {preset_mode: null} : {})});
  }
  function fanOff(id) {
    const p = get(id).attributes.percentage;
    if (p) before.set(id, p);
    set(id, 'off', {percentage: 0, ...(get(id).attributes.preset_mode ? {preset_mode: null} : {})});
  }

  // ── thermostats: the equipment runs only when the room is outside the setpoints ──
  function runHvac(id, state, attrs = {}) {
    const s = get(id), mode = state ?? s.state, a = {...s.attributes, ...attrs}, t = a.current_temperature;
    const heat = mode === 'heat' ? a.temperature : mode === 'heat_cool' ? a.target_temp_low : null;
    const cool = mode === 'cool' ? a.temperature : mode === 'heat_cool' ? a.target_temp_high : null;
    set(id, mode, {...attrs, hvac_action: mode === 'off' ? 'off' : heat != null && t < heat ? 'heating' : cool != null && t > cool ? 'cooling' : 'idle'});
  }
  function hvacMode(id, mode) {
    const a = get(id).attributes, mid = a.temperature ?? a.target_temp_low ?? a.current_temperature;
    runHvac(id, mode, mode === 'heat_cool' ? {temperature: null, target_temp_low: a.target_temp_low ?? mid, target_temp_high: a.target_temp_high ?? mid + 6}
      : mode === 'off' ? {} : {temperature: mode === 'cool' ? a.temperature ?? a.target_temp_high ?? mid : mid, target_temp_low: null, target_temp_high: null});
  }
  /** A running thermostat moves its room one degree; its area's sensor follows. */
  function drift() {
    let moved = false;
    for (const id of ids('climate')) {
      const {hvac_action: act, current_temperature: t} = get(id).attributes;
      if (act !== 'heating' && act !== 'cooling') continue;
      const next = t + (act === 'heating' ? 1 : -1), area = house.display.entities.find(e => e.ei === id)?.ai;
      runHvac(id, null, {current_temperature: next});
      set(`sensor.${area}_temperature`, String(next));
      moved = true;
    }
    return moved;
  }

  // ── media ──
  const position = id => { const {state, attributes: a} = get(id); return clamp((a.media_position || 0) + (state === 'playing' ? (clock() - Date.parse(a.media_position_updated_at)) / 1000 : 0), 0, a.media_duration || 0); };
  function play(id, name = queue.get(id)?.name || 'morning', at = 0) {
    const list = QUEUES[name], i = (at + list.length) % list.length, t = list[i];
    queue.set(id, {name, at: i});
    set(id, 'playing', {media_title: t.title, media_artist: t.artist, media_album_name: t.album || null, media_record_label: t.label || null, media_release_year: t.year || null, entity_picture: t.art, media_duration: t.length, media_position: 0, media_position_updated_at: new Date(clock()).toISOString(),
      volume_level: get(id).attributes.volume_level ?? 0.25, is_volume_muted: get(id).attributes.is_volume_muted ?? false});
  }
  const hold = (id, state) => set(id, state, {media_position: position(id), media_position_updated_at: new Date(clock()).toISOString()});
  const resume = id => (get(id).attributes.media_title ? hold(id, 'playing') : play(id));
  const pause = id => { if (get(id).state === 'playing') hold(id, 'paused'); };
  const skip = (id, by) => { const q = queue.get(id); play(id, q.name, q.at + (by < 0 && position(id) > 5 ? 0 : by)); };
  const mediaOff = id => set(id, 'off', {media_title: null, media_artist: null, entity_picture: null, media_duration: null, media_position: null});
  const volume = (id, v) => set(id, null, {volume_level: Math.round(clamp(v, 0, 1) * 100) / 100});
  /** When a track ends, the next one starts. */
  function nextTracks() {
    const done = ids('media_player').filter(id => get(id).state === 'playing' && get(id).attributes.media_duration && position(id) >= get(id).attributes.media_duration);
    done.forEach(id => skip(id, 1));
    return done.length > 0;
  }

  // ── what the made-up scenes and scripts do ──
  const allLightsOff = keep => ids('light').filter(id => get(id).state === 'on' && !keep?.includes(id)).forEach(lightOff);
  const lockUp = () => { ids('lock').forEach(id => set(id, 'locked')); set('cover.garage_door', 'closed'); };
  const RUN = {
    'script.good_night': () => { allLightsOff(); lightOn('light.leos_room_night_light', {brightness_pct: 15, hs_color: [28, 80]}); ids('media_player').forEach(pause); lockUp(); },
    'script.leaving_home': () => { allLightsOff(['light.porch_light']); ids('fan').filter(id => get(id).state === 'on').forEach(fanOff); ids('media_player').filter(id => get(id).state !== 'off').forEach(mediaOff); lockUp(); },
    'script.movie_time': () => { RUN['scene.living_room_movie_night'](); pause('media_player.kitchen_speaker'); resume('media_player.living_room_tv'); },
    'script.wake_up': () => { lightOn('light.primary_bedroom_ceiling', {brightness_pct: 40, color_temp_kelvin: 2700}); lightOn('light.kitchen_ceiling', {brightness_pct: 80}); play('media_player.kitchen_speaker', 'morning'); },
    'script.kids_bedtime': () => { ['light.mias_room_lamp', 'light.mias_room_ceiling', 'light.leos_room_ceiling'].forEach(lightOff); lightOn('light.leos_room_night_light', {brightness_pct: 15, hs_color: [28, 80]}); play('media_player.mias_room_speaker', 'sleep'); volume('media_player.mias_room_speaker', 0.1); },
    'script.dinner_is_ready': () => { lightOn('light.dining_room_chandelier', {brightness_pct: 80}); pause('media_player.living_room_tv'); },
    'scene.living_room_movie_night': () => { ['light.living_room_ceiling', 'light.living_room_reading_lamp'].forEach(lightOff); lightOn('light.living_room_floor_lamp', {brightness_pct: 15, hs_color: [28, 80]}); lightOn('light.living_room_accent', {brightness_pct: 25, hs_color: [262, 75]}); },
    'scene.living_room_bright': () => { lightOn('light.living_room_ceiling', {brightness_pct: 100, color_temp_kelvin: 4000}); ['light.living_room_floor_lamp', 'light.living_room_reading_lamp'].forEach(id => lightOn(id, {brightness_pct: 100})); },
    'scene.dining_room_dinner': () => { lightOn('light.dining_room_chandelier', {brightness_pct: 45}); lightOn('light.kitchen_pendants', {brightness_pct: 35}); play('media_player.kitchen_speaker', 'jazz'); },
    'scene.primary_bedroom_relax': () => { lightOff('light.primary_bedroom_ceiling'); lightOn('light.primary_bedroom_bedside_lamps', {brightness_pct: 25, color_temp_kelvin: 2200}); },
  };

  // ── to-do lists ──
  const todo = Object.fromEntries(Object.entries(DEMO_TODO).map(([id, items]) => [id, items.map(([summary, done, dueIn, description], i) => ({uid: `${id}-${i}`, summary, status: done ? 'completed' : 'needs_action',
    ...(dueIn != null ? {due: localDay(new Date(+now + dueIn * 864e5))} : {}), ...(description ? {description} : {})}))]));
  function localDay(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
  // The chores automation (Family page, 3.1.0): PG Dash writes it; the demo keeps one ready, and Run adds today's chores as Home Assistant would.
  const demoChores = [{id: 'c1', name: 'Take out recycling', who: 'person.leo', days: [1, 4], time: null}, {id: 'c2', name: 'Feed the cat', who: 'person.mia', days: [0, 1, 2, 3, 4, 5, 6], time: '08:00'},
    {id: 'c3', name: 'Unload the dishwasher', who: 'person.mia', days: [1, 2, 3, 4, 5], time: null}, {id: 'c4', name: 'Wipe the counters', who: null, days: [0, 1, 2, 3, 4, 5, 6], time: '20:00'}];
  function runChores(cfg) {
    const v = cfg?.variables || {}, list = v.pg_list, today = localDay(new Date(clock()));
    if (!todo[list]) return;
    const have = todo[list], adds = (v.pg_days?.[String(new Date(clock()).getDay())] || []).filter(c => !have.some(x => x.summary === c.name && String(x.due || '').startsWith(today)));
    saveTodo(list, [...have, ...adds.map((c, i) => ({uid: `${list}-${clock()}-${i}`, summary: c.name, status: 'needs_action', due: c.at ? `${today}T${c.at}` : today, ...(c.note ? {description: c.note} : {})}))]);
  }
  function saveTodo(id, items) {
    todo[id] = items;
    set(id, String(items.filter(x => x.status !== 'completed').length));
    todoSubs.get(id)?.forEach(cb => cb({items}));
  }

  // ── shades and the garage door: they take a moment, and Stop leaves them where they are ──
  const moves = new Map();
  function moveCover(id, to) {
    const at = get(id).attributes.current_position, run = {};
    if (at === to) return;
    moves.set(id, run);
    set(id, to > (at ?? (get(id).state === 'closed' ? 0 : 100)) || (at == null && to === 100) ? 'opening' : 'closing');
    soon(() => { if (moves.get(id) !== run) return; moves.delete(id); set(id, to ? 'open' : 'closed', at == null ? {} : {current_position: to}); }, 2500);
  }
  function stopCover(id) {
    if (!moves.delete(id)) return;
    const a = get(id).attributes;
    set(id, a.current_position === 0 && get(id).state === 'closing' ? 'closed' : 'open', a.current_position == null ? {} : {current_position: a.current_position || 50});
  }

  const onOff = {turn_on: id => set(id, 'on'), turn_off: id => set(id, 'off'), toggle: id => set(id, get(id).state === 'on' ? 'off' : 'on')};
  // PG Dash's own update (the demo's update=1): install shows progress, then the new version is installed.
  function installUpdate(id) {
    const v = get(id).attributes.latest_version;
    set(id, 'on', {in_progress: true, update_percentage: 0});
    for (const [ms, pct] of [[700, 40], [1400, 80]]) soon(() => set(id, 'on', {update_percentage: pct}), ms);
    // As Home Assistant's Marketplace does: the new version shows at 90 %, before the resource moves to its address (item 222).
    soon(() => set(id, 'off', {update_percentage: 90, installed_version: v}), 1800);
    soon(() => set(id, 'off', {in_progress: false, update_percentage: null}), 2200);
  }

  const keys = [];   // remote keys sent, for tests
  const SERVICES = {
    update: {install: installUpdate},
    // Check now in Settings → About: with update=check the Marketplace "finds" the newer version (demo_next) a moment later.
    homeassistant: {update_entity: id => { const n = get(id).attributes.demo_next; if (n) soon(() => set(id, 'on', {latest_version: n, demo_next: null}), 800); }},
    light: {turn_on: lightOn, turn_off: lightOff, toggle: id => (get(id).state === 'on' ? lightOff(id) : lightOn(id))},
    fan: {turn_on: (id, d) => fanOn(id, d.percentage), turn_off: fanOff, toggle: id => (get(id).state === 'on' ? fanOff(id) : fanOn(id)),
      set_percentage: (id, d) => (d.percentage ? fanOn(id, d.percentage) : fanOff(id)), set_preset_mode: (id, d) => { fanOn(id); set(id, 'on', {preset_mode: d.preset_mode}); },
      oscillate: (id, d) => set(id, null, {oscillating: d.oscillating}), set_direction: (id, d) => set(id, null, {direction: d.direction})},
    // Item 164: a dehumidifier and a robot vacuum. The vacuum's run is made up: it cleans, then comes home after a minute.
    humidifier: {turn_on: id => set(id, 'on', {action: 'drying'}), turn_off: id => set(id, 'off', {action: 'off'}), toggle: id => set(id, get(id).state === 'on' ? 'off' : 'on'),
      set_humidity: (id, d) => set(id, null, {humidity: d.humidity}), set_mode: (id, d) => set(id, null, {mode: d.mode})},
    vacuum: {start: id => { set(id, 'cleaning'); soon(() => get(id).state === 'cleaning' && set(id, 'returning'), 60e3); soon(() => get(id).state === 'returning' && set(id, 'docked'), 75e3); },
      pause: id => set(id, 'paused'), stop: id => set(id, 'idle'), return_to_base: id => { set(id, 'returning'); soon(() => get(id).state === 'returning' && set(id, 'docked'), 15e3); },
      locate: () => {}, set_fan_speed: (id, d) => set(id, null, {fan_speed: d.fan_speed})},
    input_boolean: onOff, switch: onOff,
    // Timer helpers: start (or resume), pause, cancel, and change (one more minute). One that runs out goes back to idle.
    input_select: {select_option: (id, d) => set(id, String(d.option))},   // what an automation does to a helper (punch list 54)
    select: {select_option: (id, d) => set(id, String(d.option))},   // a PTZ camera's patrol
    input_text: {set_value: (id, d) => set(id, String(d.value ?? ''))},
    input_number: {set_value: (id, d) => set(id, String(d.value))},
    input_datetime: {set_datetime: (id, d) => set(id, String(d.datetime ?? d.time ?? d.date ?? ''))},
    input_button: {press: id => set(id, new Date(clock()).toISOString())},
    automation: {...onOff, trigger: id => runChores(get(id)?.attributes?.demo_config)},
    counter: {increment: id => set(id, String(+get(id).state + 1)), decrement: id => set(id, String(+get(id).state - 1)), reset: id => set(id, String(get(id).attributes.initial ?? 0))},
    timer: {
      start: (id, d) => { const a = get(id).attributes, left = d.duration ? durationOf(d.duration) : get(id).state === 'paused' ? durationOf(a.remaining) : durationOf(a.duration), ends = clock() + left * 1000;
        set(id, 'active', {finishes_at: new Date(ends).toISOString(), remaining: a.remaining, ...(d.duration ? {duration: d.duration} : {})}); timerEnd(id, ends); },
      pause: id => { const a = get(id).attributes, left = Math.max(0, Math.round((Date.parse(a.finishes_at) - clock()) / 1000)); set(id, 'paused', {remaining: hmsOf(left), finishes_at: null}); },
      cancel: id => set(id, 'idle', {finishes_at: null, remaining: get(id).attributes.duration}),
      change: (id, d) => { const a = get(id).attributes, ends = Date.parse(a.finishes_at) + durationOf(d.duration) * 1000; set(id, null, {finishes_at: new Date(ends).toISOString()}); timerEnd(id, ends); },
    },
    script: {turn_on: id => { set(id, 'on'); RUN[id]?.(); soon(() => set(id, 'off'), 1200); }},
    scene: {turn_on: id => { set(id, new Date(clock()).toISOString()); RUN[id]?.(); }},
    button: {press: id => {
      set(id, new Date(clock()).toISOString());
      // A car's remote start answers a few seconds later, as real ones do.
      const status = id.replace(/^button\./, 'sensor.').replace(/_(remote_start|remote_stop)$/, '_remote_start_status');
      if (/_remote_start_status$/.test(status) && get(status)) later(() => { set(status, id.endsWith('_remote_stop') ? 'Inactive' : 'Active'); changed(); }, 3000);
    }},
    climate: {set_hvac_mode: (id, d) => hvacMode(id, d.hvac_mode), set_fan_mode: (id, d) => set(id, null, {fan_mode: d.fan_mode}),
      set_temperature: (id, d) => runHvac(id, null, d.target_temp_low != null ? {target_temp_low: d.target_temp_low, target_temp_high: d.target_temp_high} : {temperature: d.temperature})},
    // An alarm panel: arming takes a moment, as real ones do (no exit delay worth waiting for in a demo).
    alarm_control_panel: Object.fromEntries([...['home', 'away', 'night', 'vacation'].map(k => [`alarm_arm_${k}`, id => { set(id, 'arming'); soon(() => set(id, `armed_${k}`), 1500); }]), ['alarm_disarm', id => set(id, 'disarmed')]]),
    lock: {lock: id => { set(id, 'locking'); soon(() => set(id, 'locked'), 900); }, unlock: id => { set(id, 'unlocking'); soon(() => set(id, 'unlocked'), 900); }},
    cover: {open_cover: id => moveCover(id, 100), close_cover: id => moveCover(id, 0), set_cover_position: (id, d) => moveCover(id, d.position), stop_cover: stopCover,
      open_cover_tilt: id => set(id, null, {current_tilt_position: 100}), close_cover_tilt: id => set(id, null, {current_tilt_position: 0}), stop_cover_tilt: () => {}},
    // The Living Room TV's remote (3.1.0, GitHub #10): the keys reach the box; the drawing has nothing to move.
    remote: {send_command: (id, data) => { keys.push(data.command); }, turn_on: () => {}, turn_off: () => {}},
    media_player: {media_play: resume, media_pause: pause, media_play_pause: id => (get(id).state === 'playing' ? pause(id) : resume(id)),
      media_next_track: id => skip(id, 1), media_previous_track: id => skip(id, -1),
      volume_set: (id, d) => volume(id, d.volume_level), volume_up: id => volume(id, (get(id).attributes.volume_level || 0) + 0.05), volume_down: id => volume(id, (get(id).attributes.volume_level || 0) - 0.05),
      volume_mute: (id, d) => set(id, null, {is_volume_muted: d.is_volume_muted}),
      shuffle_set: (id, d) => set(id, null, {shuffle: d.shuffle}), repeat_set: (id, d) => set(id, null, {repeat: d.repeat}),
      media_seek: (id, d) => set(id, null, {media_position: d.seek_position, media_position_updated_at: new Date(clock()).toISOString()}),
      media_stop: id => set(id, 'idle', {media_title: null, media_artist: null, entity_picture: null, media_duration: null, media_position: null}),
      join: (id, d) => { const all = [...new Set([id, ...d.group_members])], {media_title, media_artist, entity_picture, media_duration, media_position, media_position_updated_at} = get(id).attributes;
        for (const x of all) set(x, x === id ? null : get(id).state, {group_members: all, ...(x === id ? {} : {media_title, media_artist, entity_picture, media_duration, media_position, media_position_updated_at, volume_level: get(x).attributes.volume_level ?? 0.25})}); },
      unjoin: id => { const rest = (get(id).attributes.group_members || []).filter(x => x !== id); set(id, 'idle', {group_members: [id], media_title: null, media_artist: null, entity_picture: null, media_duration: null, media_position: null}); for (const x of rest) set(x, null, {group_members: rest}); },
      select_source: (id, d) => set(id, null, {source: d.source}),
      turn_on: id => set(id, 'idle', {volume_level: get(id).attributes.volume_level ?? 0.25, is_volume_muted: false}), turn_off: mediaOff,
      play_media: (id, d) => play(id, QUEUES[d.media_content_id] ? d.media_content_id : undefined)},
    todo: {update_item: (id, d) => saveTodo(id, todo[id].map(x => (x.uid === d.item || x.summary === d.item ? {...x, ...(d.status ? {status: d.status} : {}), ...(d.rename ? {summary: d.rename} : {}), ...('description' in d ? {description: d.description} : {})} : x))),
      add_item: (id, d) => saveTodo(id, [...todo[id], {uid: `${id}-${clock()}-${todo[id].length}`, summary: d.item, status: 'needs_action', ...(d.description ? {description: d.description} : {}), ...(d.due_date || d.due_datetime ? {due: d.due_date || String(d.due_datetime).replace(' ', 'T')} : {})}]),
      remove_item: (id, d) => saveTodo(id, todo[id].filter(x => ![].concat(d.item).includes(x.uid))),
      remove_completed_items: id => saveTodo(id, todo[id].filter(x => x.status !== 'completed'))},
  };

  async function callService(domain, service, data = {}) {
    if (domain === 'script' && service === 'pg_dash_find_device') return ringDemo(data);
    if (domain === 'notify' && hass.services.notify[service]) { sent.push({notify: service, ...data}); return; }   // a message to a phone: kept, nothing is sent
    if (domain === 'script' && service === 'turn_on' && data.entity_id === 'script.pg_dash_find_device') { await new Promise(go => setTimeout(go, 1200)); return ringDemo(data.variables || {}); }   // a moment, like a real ring starting
    const run = SERVICES[domain]?.[service];
    if (domain === 'unifiprotect' && service === 'ptz_goto_preset') return;   // the drawing can't turn; Home Assistant answers the same
    if (!run) throw new Error(`the demo house has no ${domain}.${service}`);
    for (const id of [].concat(data.entity_id || [])) if (get(id)) run(id, data);
    changed();
  }

  // ── what PG Dash reads ──
  const hourly = Array.from({length: 24}, (_, i) => ({datetime: new Date(+now + i * 3600e3).toISOString(), condition: i < 5 ? 'partlycloudy' : i < 9 ? 'sunny' : i < 14 ? 'clear-night' : 'cloudy',
    temperature: Math.round(61 + 6 * Math.sin((i - 2) / 24 * Math.PI * 2)), precipitation_probability: i > 16 ? 30 : 0}));
  const daily = Array.from({length: 7}, (_, i) => ({datetime: new Date(+now + i * 864e5).toISOString(), condition: ['partlycloudy', 'sunny', 'rainy', 'cloudy', 'sunny', 'sunny', 'partlycloudy'][i],
    temperature: [66, 70, 58, 62, 68, 71, 69][i], templow: [48, 51, 47, 45, 49, 52, 50][i], precipitation_probability: [10, 0, 80, 20, 0, 0, 10][i]}));

  /** A believable past for a sensor: a daily swing that ends at its reading now. */
  function trips(id, s, from, to) {
    const sum = [...id].reduce((x, ch) => x + ch.charCodeAt(0), 0), now = s?.state || 'home', h = 36e5, shift = (sum % 7) * .35 * h, at = t => Math.max(from, to - t - shift) / 1000, n = sum % 3;
    const day = [[['home', 20 * h], ['not_home', 9 * h], ['Work', 8.6 * h], ['not_home', 1.2 * h]], [['home', 20 * h], ['not_home', 7.5 * h], ['School', 7.2 * h], ['not_home', .8 * h]], [['home', 20 * h], ['not_home', 3 * h], ['home', 1.4 * h]]][n];
    return [...day.map(([st, t]) => ({s: st, lu: at(t)})), {s: now, lu: at(n === 2 ? 1.4 * h : .5 * h)}];
  }
  function history({entity_ids: list, start_time, end_time}) {
    const from = Date.parse(start_time), to = Date.parse(end_time), out = {};
    for (const id of list) {
      const s = get(id);
      if (id.startsWith('person.')) { out[id] = trips(id, s, from, to); continue; }   // Who came and went (3.2.0): a made-up day
      if (USED_AT[id]) { out[id] = usedWeek(USED_AT[id], from, to); continue; }
      if (id.startsWith('climate.')) { out[id] = heatWeek(id, s, from, to); continue; }
      if (s?.attributes?.device_class === 'motion') { out[id] = motionWeek(id, from, to); continue; }
      if (AT_REST[id.split('.')[0]] && isNaN(Number(s?.state))) { out[id] = openedWeek(id, s, from, to); continue; }
      const v = Number(s?.state), power = s?.attributes.device_class === 'power', size = s?.attributes.device_class === 'humidity' ? 4 : power ? Math.abs(v) * 0.45 : 2;
      const wave = t => Math.sin((t / 864e5) * 2 * Math.PI) + 0.35 * Math.sin((t / 864e5) * 10 * Math.PI + id.length);
      out[id] = [];
      for (let t = from; t <= to; t += (power ? 5 : 20) * 60e3) out[id].push({s: (power ? Math.max(0, v + (wave(t * 6) - wave(to * 6)) * size) : v + (wave(t) - wave(to)) * size).toFixed(power ? 2 : 1), lu: t / 1000});
    }
    return out;
  }

  const media = new Map();   // name → a blob address, for alarm recordings
  // Calendars (3.1.0): each one's events, made once so adding, changing and deleting stay until a reload. Every event has a uid.
  const calStore = new Map();
  const calOf = id => calStore.get(id) || calStore.set(id, demoEvents(id, now).map((e, i) => ({uid: `${id}-${i}`, ...e}))).get(id);
  const calWhen = v => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? {date: v} : {dateTime: new Date(v).toISOString()});
  const calEv = (ev, uid) => ({uid, summary: ev.summary, location: ev.location || '', description: ev.description || '', start: calWhen(ev.dtstart), end: calWhen(ev.dtend)});
  const calHits = (list, {uid, recurrence_id: rid, recurrence_range: range}) => {
    const first = rid && list.find(e => e.uid === uid && e.recurrence_id === rid), at = e => new Date(e.start.dateTime || `${e.start.date}T00:00:00`);
    return list.filter(e => e.uid === uid && (!rid || e.recurrence_id === rid || (range === 'THISANDFUTURE' && first && at(e) >= at(first))));
  };
  const calCheck = id => { if (!(get(id)?.attributes.supported_features & 1)) { const e = new Error('This calendar can’t be changed'); e.code = 'not_supported'; throw e; } };
  // Two Kiosk Satellite tablets with their alarm actions (item 169): alarm_list answers, alarm_skip skips one alarm's next ring.
  const ksDay = (d, hm) => { const [h, m] = hm.split(':').map(Number), t = new Date(); t.setHours(h, m, 0, 0); if (t <= Date.now()) t.setDate(t.getDate() + 1); return t; };
  const ksNext = (a, from) => { const t = new Date(from); for (let i = 0; i < 8; i++, t.setDate(t.getDate() + 1)) if (t > Date.now() && (!a.days.length || a.days.includes(['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][t.getDay()]))) return t; return null; };
  const ksAl = {
    ks_bedroom_tablet: [['w1', 'Wake up', '06:30'], ['w2', 'Snooze buster', '06:45'], ['w3', 'Out of bed', '07:00'], ['w4', 'Saturday run', '08:00', ['sat']], ['w5', 'Nap', '14:00', [], false]],
    ks_living_room_display: [['l1', 'Bins out', '19:30', ['tue']]],
  };
  for (const [node, list] of Object.entries(ksAl)) ksAl[node] = list.map(([alarm_id, label, time, days = ['mon', 'tue', 'wed', 'thu', 'fri'], enabled = true]) => {
    const a = {alarm_id, label, time, days, enabled, skipped_ring: null};
    a.next_ring = enabled ? ksNext(a, ksDay(0, time))?.toISOString() || null : null;
    return a;
  });
  const ksCall = msg => {
    const m = /^(\w+)_alarm_(list|skip)$/.exec(msg.service), list = m && ksAl[m[1]];
    if (!list) throw {code: 'not_found', message: `Action esphome.${msg.service} not found`};
    if (m[2] === 'list') return {context: {}, response: {alarms: list.map(a => ({...a}))}};
    const a = list.find(x => x.alarm_id === msg.service_data?.alarm_id);
    if (!a || !a.enabled || !a.next_ring) throw {code: 'service_validation_error', message: 'No alarm has that id, or it is off'};
    if (!(a.skipped_ring && Date.parse(a.skipped_ring) > Date.now())) {   // pressed twice skips one ring
      const was = new Date(a.next_ring), after = new Date(was); after.setDate(after.getDate() + 1);
      a.skipped_ring = a.next_ring;
      a.next_ring = a.days.length ? ksNext(a, after)?.toISOString() || null : null;
      if (!a.days.length) a.enabled = false;
    }
    return {context: {}, response: {...a}};
  };
  const sysData = new Map(), sysSubs = new Map();   // 4.1.0: system data
  const ANSWERS = {
    call_service: msg => { if (msg.domain === 'esphome') return ksCall(msg); throw {code: 'not_supported', message: 'The demo answers only esphome actions here'}; },
    'calendar/event/create': ({entity_id, event}) => { calCheck(entity_id); calOf(entity_id).push(calEv(event, `demo-new-${Date.now()}`)); sent.push({calendar: 'create', entity_id, event}); return null; },
    'calendar/event/update': msg => {
      calCheck(msg.entity_id);
      const list = calOf(msg.entity_id), hits = calHits(list, msg);
      if (!hits.length) throw new Error('Event not found');
      // One event (or one of a repeating one) takes the new times; this-and-later keeps each one's own day, with the new name and notes.
      for (const e of hits) { const n = calEv(msg.event, e.uid); Object.assign(e, hits.length > 1 ? {summary: n.summary, location: n.location, description: n.description} : n); }
      sent.push({calendar: 'update', ...msg});
      return null;
    },
    'calendar/event/delete': msg => {
      calCheck(msg.entity_id);
      const list = calOf(msg.entity_id), hits = new Set(calHits(list, msg));
      if (!hits.size) throw new Error('Event not found');
      calStore.set(msg.entity_id, list.filter(e => !hits.has(e)));
      sent.push({calendar: 'delete', ...msg});
      return null;
    },
    'media_source/local_source/remove': msg => { media.delete(String(msg.media_content_id).split('/').pop()); return null; },
    'media_source/resolve_media': msg => { const name = String(msg.media_content_id).split('/').pop(), url = media.get(name); if (!url) throw new Error('not found'); return {url, mime_type: /\.(mp4|m4v|mov)$/.test(name) ? 'video/mp4' : /^pg-dash-saver-/.test(name) ? 'video/webm' : 'audio/webm'}; },
    // Check now: the Marketplace's Refresh information. With update=check it "finds" the newer version (demo_next).
    'marketplace/repositories/list': () => [{id: '1', full_name: 'power-geek-tech/pg-dash-next', file_name: 'pg-dash-next.js', installed: true}],
    'marketplace/repository/refresh': () => { const id = 'update.pg_dash_next', n = get(id)?.attributes.demo_next; if (n) { set(id, 'on', {latest_version: n, demo_next: null}); changed(); } return null; },
    'update/release_notes': msg => get(msg.entity_id)?.attributes.demo_notes ?? null,
    'config/area_registry/list': () => house.areas, 'config/floor_registry/list': () => house.floors, 'config/device_registry/list': () => house.devices,
    'config/entity_registry/list_for_display': () => house.display, 'config/label_registry/list': () => house.labels || [],
    'frontend/get_user_data': () => ({value: null}), 'frontend/set_user_data': () => null,
    // 4.1.0: Home Assistant's system data (2025.12+): anyone reads it, only an administrator writes it. In memory, for this page only.
    'frontend/get_system_data': msg => ({value: sysData.get(msg.key) ?? null}),
    'frontend/set_system_data': msg => { sysData.set(msg.key, msg.value); for (const cb of sysSubs.get(msg.key) || []) later(() => cb({value: msg.value}), 10); return null; },
    'supervisor/api': msg => ({'/info': {supervisor: '2026.12.4', homeassistant: '2026.12.3', operating_system: 'Home Assistant OS 18.4', hostname: 'homeassistant', channel: 'stable'},
      '/network/info': {interfaces: [{interface: 'eth0', enabled: true, connected: true, primary: true, ipv4: {address: ['192.168.1.20/24']}}]}})[msg.endpoint] ?? null,
    'network/url': () => ({internal: 'http://192.168.1.20:8123', external: null, cloud: null}),
    'repairs/list_issues': () => ({issues: []}), 'auth/sign_path': msg => ({path: msg.path}),
    'history/history_during_period': history,
    // Copy from a dashboard (3.1.0): two dashboards besides the default one, which Home Assistant makes itself (no config saved).
    'lovelace/dashboards/list': () => [
      {id: 'house', url_path: 'house-tablet', title: 'House tablet', icon: 'mdi:tablet', mode: 'storage', require_admin: false, show_in_sidebar: true},
      {id: 'energy_yaml', url_path: 'energy-yaml', title: 'Energy (YAML)', icon: 'mdi:flash', mode: 'yaml', require_admin: false, show_in_sidebar: true}],
    'lovelace/config': ({url_path}) => {
      if (!url_path) { const e = new Error('No config found.'); e.code = 'config_not_found'; throw e; }
      if (url_path === 'energy-yaml') return {strategy: {type: 'energy'}};
      return {title: 'House tablet', views: [
        {title: 'Home', cards: [
          {type: 'custom:demo-lights-card', entities: ['light.living_room_ceiling', {entity: 'light.living_room_floor_lamp', name: 'Floor lamp'}]},
          {type: 'thermostat', entity: 'climate.downstairs'},
          {type: 'custom:pg-dash-next'},
          {type: 'vertical-stack', cards: [{type: 'markdown', content: '## Welcome\nHave a *good* day.'}, {type: 'tile', entity: 'lock.front_door'}]}]},
        {title: 'Outside', type: 'sections', sections: [{type: 'grid', cards: [{type: 'heading', heading: 'Yard'}, {type: 'weather-forecast', entity: 'weather.home', name: 'Forecast', show_forecast: true}]}]}]};
    },
    // The Energy dashboard's settings: the grid's and the solar panels' power sensors (in two of the shapes Home Assistant has used).
    'energy/get_prefs': () => ({energy_sources: [{type: 'grid', flow_from: [{stat_energy_from: 'sensor.grid_energy'}], power: [{stat_rate: 'sensor.house_grid_power'}]}, {type: 'solar', stat_energy_from: 'sensor.solar_energy', stat_rate: 'sensor.solar_power'}], device_consumption: []}),
    // Who made each change to a lock or garage door: a person for most, the evening lock-up automation for some locks. A door sensor's logbook names no one.
    'logbook/get_events': ({entity_ids: list, start_time, end_time}) => list.filter(id => /^(lock|cover|light|fan|switch)\./.test(id)).flatMap(id => (history({entity_ids: [id], start_time, end_time})[id] || []).slice(1).map((r, i) => ({
      when: r.lu, state: r.s, entity_id: id, ...(id.startsWith('lock.') && r.s === 'locked' && i % 3 === 1 ? {context_name: 'Evening lock-up', context_domain: 'automation'} : i % 2 ? {} : {context_user_id: i % 4 ? 'user_alex' : 'user_sam'})}))),
    // Moving a device or an entity to another area (Find a Device and the press-and-hold menu, for admins).
    'config/area_registry/update': ({area_id, name}) => { const a = house.areas.find(x => x.area_id === area_id); if (!a) throw new Error('Area not found'); if (name) a.name = name; return {...a}; },   // item 203
    'config/device_registry/update': ({device_id, area_id}) => {
      const d = house.devices.find(x => x.id === device_id);
      if (!d) throw new Error('Device not found');
      if (area_id !== undefined) d.area_id = area_id;
      return {...d};
    },
    'config/entity_registry/update': ({entity_id, area_id, name}) => {
      const e = house.display.entities.find(x => x.ei === entity_id);
      if (!e) throw new Error('Entity not found');
      if (area_id !== undefined) { if (area_id) e.ai = area_id; else delete e.ai; }
      const st = house.states[entity_id];   // item 203: Rename in Home Assistant
      if (name && st) { house.states[entity_id] = {...st, attributes: {...st.attributes, friendly_name: name}}; changed(); }
      return {entity_entry: {entity_id, area_id: e.ai || null, device_id: e.di || null}};
    },
    'media_player/browse_media': () => ({title: 'Library', media_class: 'directory', can_expand: true, can_play: false,
      children: LIBRARY.map(x => ({title: x.title, media_content_id: x.id, media_content_type: 'playlist', media_class: x.cls, can_expand: false, can_play: true, thumbnail: x.art}))}),
  };

  // HA-nnounce (on in the demo page unless announce=0): its speakers are the house's media players, by area; what's sent is only remembered (sent), nothing plays.
  const annSubs = new Set(), sent = [];
  const TTS_VOICES = {'tts.demo': {'en-US': [{voice_id: 'JennyNeural', name: 'Jenny'}, {voice_id: 'GuyNeural', name: 'Guy'}, {voice_id: 'AriaNeural', name: 'Aria'}], 'en-GB': [{voice_id: 'SoniaNeural', name: 'Sonia'}, {voice_id: 'RyanNeural', name: 'Ryan'}], 'de-DE': [{voice_id: 'KatjaNeural', name: 'Katja'}]},
    'tts.piper': {'en-GB': [{voice_id: 'en_GB-alba-medium', name: 'Alba'}, {voice_id: 'en_GB-northern_english_male-medium', name: 'Northern English male'}], 'en-US': [{voice_id: 'en_US-lessac-medium', name: 'Lessac'}]},
    'tts.google_translate_en_com': {}};
  const annSpeakers = () => Object.keys(house.states).filter(id => id.startsWith('media_player.')).map(id => {
    const e = house.display.entities.find(x => x.ei === id), a = house.areas.find(x => x.area_id === (e?.ai || house.devices.find(d => d.id === e?.di)?.area_id));
    return {entity_id: id, name: house.states[id].attributes.friendly_name || id, area: a?.name || null, area_id: a?.area_id || null, area_icon: null, group: false, platform: 'cast', available: house.states[id].state !== 'unavailable'};
  });
  const annSend = (source, targets, text) => {
    const ann = {id: `a${sent.length + 1}`, targets, duration: source === 'tts' ? 2.4 : 3.1, source, created: new Date(clock()).toISOString()};
    sent.push({...ann, text});
    later(() => { for (const cb of annSubs) cb(ann); }, 30);
    return ann;
  };
  if (announce) Object.assign(ANSWERS, {
    'hannounce/info': () => ({speakers: annSpeakers(), defaults: {set_volume: true, volume: 60, chime: 'ding_dong', max_duration: 60, voice_enhancement: true}, chimes: ['none', 'ding_dong', 'soft', 'three_tone'],
      quiet: {enabled: false, active: false, mode: 'cap_volume', start: '22:00', end: '07:00'}, tts: {available: true, engine: 'tts.demo'}, intercom: {enabled: false}, last: sent.at(-1) || null}),
    'hannounce/say': msg => { if (msg.tts_entity && !TTS_VOICES[msg.tts_entity]) throw Object.assign(new Error('No such engine'), {code: 'tts_unavailable'}); return {...annSend('tts', msg.targets, msg.message), targets: msg.targets, voice: msg.tts_options?.voice || null}; },
    // Home Assistant's text-to-speech engines and their voices (3.1.0): a made-up cloud engine, Piper, and one with no voices to pick.
    'tts/engine/list': () => ({providers: [{engine_id: 'tts.demo', name: 'Demo Cloud', supported_languages: ['en-US', 'en-GB', 'de-DE']}, {engine_id: 'tts.piper', name: 'Piper', supported_languages: ['en-GB', 'en-US']}, {engine_id: 'tts.google_translate_en_com', name: 'Google Translate', supported_languages: ['en', 'de', 'fr']}]}),
    'tts/engine/voices': msg => ({voices: TTS_VOICES[msg.engine_id]?.[msg.language] || null}),
    'hannounce/replay': msg => { if (!sent.length) throw Object.assign(new Error('Nothing to replay'), {code: 'not_found'}); return {...annSend(sent.at(-1).source, msg.targets || sent.at(-1).targets), targets: msg.targets || sent.at(-1).targets}; },
  });
  if (announce) SERVICES.hannounce = {announce: () => {}, replay: () => {}};

  const uploads = new Map([['demophoto', 'clock-photo.svg'], ['demodev1', 'photos/front-yard.webp'], ['demodev2', 'clock-photo.svg'], ['demodev3', 'photos/backyard.webp'], ['demobad', 'no-such-photo.jpg'],
    ...['ceiling-light', 'floor-lamp', 'pendants', 'chandelier', 'desk-lamp', 'bedside-lamps', 'ceiling-fan', 'bedroom-fan', 'shades', 'blinds', 'coffee-maker', 'thermostat', 'laundry'].map(n => [`demoph-${n}`, `photos/${n}.webp`])]);   // the demo house's device photos (3.7.5; real photos since 237)   // ckphoto=1: Clock Mode's background photo, as if uploaded; dphoto=1: device photos
  const hass = {
    config: {version: '2026.12.3', allowlist_external_dirs: ['/config/www', '/media'], unit_system: {temperature: '°F', length: 'mi', wind_speed: 'mph', pressure: 'psi', accumulated_precipitation: 'in'}, time_zone: 'America/New_York'},
    states: house.states, themes: {darkMode: dark}, locale: {time_format: '12', language: 'en'}, language: 'en',
    user: {id: 'user_sam', is_admin: true, name: 'Sam Rivera'}, callService,
    // Uploaded pictures (Settings → Birthdays) stay in this page: /api/image/serve/<id>/… is drawn from the file itself.
    hassUrl: u => (uploads.get(String(u).split('/')[4]) || u),
    fetchWithAuth: async (path, init = {}) => {
      if (announce && path === '/api/hannounce/announce' && init.method === 'POST') {
        const targets = String(init.body.get('targets') || '').split(',').filter(Boolean);
        if (!init.body.get('audio')?.size) return new Response(JSON.stringify({code: 'no_audio', message: 'No audio received'}), {status: 400});
        return new Response(JSON.stringify({...annSend('upload', targets), targets}), {status: 200, headers: {'content-type': 'application/json'}});
      }
      // An alarm's recorded message (3.1.0) goes into Home Assistant's media folder: the demo keeps it in the page.
      if (path === '/api/media_source/local_source/upload' && init.method === 'POST') {
        const file = init.body.get('file');
        media.set(file.name, URL.createObjectURL(file));
        return new Response(JSON.stringify({media_content_id: `media-source://media_source/local/${file.name}`}), {status: 200, headers: {'content-type': 'application/json'}});
      }
      if (path !== '/api/image/upload' || init.method !== 'POST') return new Response('', {status: 404});
      const id = `demo${uploads.size + 1}`, file = init.body.get('file');
      uploads.set(id, await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); }));   // the demo page allows data: pictures only
      return new Response(JSON.stringify({id, filesize: 1}), {status: 200, headers: {'content-type': 'application/json'}});
    },
    callApi: async (method, path, body) => {
      // The automation editor's API (Alarms, punch list 65): saving makes the automation's entity, deleting removes it.
      const scr = path.match(/^config\/script\/config\/(\w+)$/);
      if (scr) {
        const ent = `script.${scr[1]}`;
        if (method === 'POST') { house.states[ent] = {state: 'off', last_changed: new Date(clock()).toISOString(), last_updated: new Date(clock()).toISOString(), attributes: {friendly_name: body?.alias || scr[1], current: 0, demo_config: body}}; changed(); return {result: 'ok'}; }
        if (method === 'DELETE') { delete house.states[ent]; changed(); return {result: 'ok'}; }
        if (!house.states[ent]) throw Object.assign(new Error('Resource not found'), {status_code: 404});
        return house.states[ent].attributes.demo_config;
      }
      const auto = path.match(/^config\/automation\/config\/(\w+)$/);
      if (auto) {
        const id = auto[1], ent = Object.keys(house.states).find(e => e.startsWith('automation.') && house.states[e].attributes.id === id) || `automation.${id}`;
        if (method === 'POST') { house.states[ent] = {state: house.states[ent]?.state || 'on', last_changed: new Date(clock()).toISOString(), last_updated: new Date(clock()).toISOString(), attributes: {id, friendly_name: body?.alias || id, demo_config: body}}; changed(); return {result: 'ok'}; }
        if (method === 'DELETE') { delete house.states[ent]; changed(); return {result: 'ok'}; }
        if (id === 'pg_dash_chores' && !house.states[ent]) return {variables: {pg_dash: {v: 1, list: 'todo.chores', chores: demoChores}}};
        return house.states[ent]?.attributes.demo_config || null;
      }
      if (path === 'config/config_entries/flow') return {flow_id: 'demo-flow', type: 'form', step_id: 'user'};   // Make the Chores list: the demo has one already
      if (path.startsWith('config/config_entries/flow/')) return {type: 'create_entry'};
      const m = path.match(/^calendars\/([^?]+)\?(.*)/);
      if (!m) return [];
      if (calDelay) await new Promise(ok => setTimeout(ok, calDelay));   // calslow=1: a slow Home Assistant, to see the kept events first
      const q = new URLSearchParams(m[2]), from = new Date(q.get('start')), to = new Date(q.get('end'));
      const at = t => new Date(t.dateTime || `${t.date}T00:00:00`);
      return calOf(m[1]).filter(e => at(e.end) > from && at(e.start) < to);
    },
    connection: {
      sendMessagePromise: async msg => {
        if (!ANSWERS[msg.type]) throw new Error(`The demo doesn't answer ${msg.type}`);
        return ANSWERS[msg.type](msg);
      },
      subscribeMessage: async (cb, msg) => {
        if (msg.type === 'weather/subscribe_forecast') { later(() => cb({forecast: msg.forecast_type === 'daily' ? daily : hourly}), 20); return track(() => {}); }
        if (msg.type === 'hannounce/subscribe') { annSubs.add(cb); return track(() => annSubs.delete(cb)); }
        if (msg.type === 'frontend/subscribe_system_data') { const set = sysSubs.get(msg.key) || sysSubs.set(msg.key, new Set()).get(msg.key); set.add(cb); later(() => cb({value: sysData.get(msg.key) ?? null}), 20); return track(() => set.delete(cb)); }
        if (msg.type !== 'todo/item/subscribe') return track(() => {});
        const subs = todoSubs.get(msg.entity_id) || todoSubs.set(msg.entity_id, new Set()).get(msg.entity_id);
        subs.add(cb);
        later(() => cb({items: todo[msg.entity_id] || []}), 20);
        return track(() => subs.delete(cb));
      },
      // Registry events: the demo's registries never change, but fireEvent() lets a test say they did.
      subscribeEvents: async (cb, type) => { const set = events.get(type) || events.set(type, new Set()).get(type); set.add(cb); return track(() => set.delete(cb)); },
      fireEvent: type => { for (const cb of events.get(type) || []) cb({event_type: type}); },
      /** How many subscriptions are open now: a removed card should leave none. */
      liveSubscriptions: () => live.size,
    },
  };

  // Ring device (3.1.0): the script PG Dash writes. Saving it makes its entity; a ring keeps it on until Stop or 10 minutes.
  const rings = new Map();
  function ringDemo(data) {
    const ent = 'script.pg_dash_find_device', st = house.states[ent];
    if (!st) throw new Error('the demo house has no script.pg_dash_find_device');
    clearTimeout(rings.get(data.tag));
    if (data.action === 'stop') rings.delete(data.tag);
    else { sent.push({ring: data}); rings.set(data.tag, setTimeout(() => { rings.delete(data.tag); ringSet(); }, 600e3)); }
    ringSet();
  }
  function ringSet() {
    const ent = 'script.pg_dash_find_device', st = house.states[ent];
    if (st) house.states[ent] = {...st, state: rings.size ? 'on' : 'off', last_updated: new Date(clock()).toISOString(), attributes: {...st.attributes, current: rings.size}};
    changed();
  }
  hass.services = {notify: {mobile_app_sams_phone: {}, mobile_app_alexs_phone: {}, mobile_app_mias_phone: {}, mobile_app_leos_phone: {}, mobile_app_mias_tablet: {}}, script: {pg_dash_find_device: {}}, esphome: Object.fromEntries(Object.keys(ksAl).flatMap(n => [[`${n}_alarm_list`, {}], [`${n}_alarm_skip`, {}]]))};

  // HA-nnounce also gives Alarms somewhere to ring besides speakers: a kitchen display's Assist satellite and two phones with the app.
  if (announce) {
    hass.services = {...hass.services, hannounce: {announce: {}, replay: {}}, notify: {...hass.services.notify, mobile_app_jordans_phone: {}}, assist_satellite: {announce: {}}};
    house.states['assist_satellite.kitchen_display'] = {state: 'idle', last_changed: now.toISOString(), last_updated: now.toISOString(), attributes: {friendly_name: 'Kitchen Display Assist satellite', supported_features: 3}};
  }
  return {hass, services: SERVICES, position, announced: sent, remoteKeys: keys,
    /** Time passing: call it every second or so. `warm` also lets running thermostats move their rooms. */
    tick({warm = false} = {}) { const a = nextTracks(), b = warm && drift(); if (a || b) changed(); }};
}
