// Washers and dryers (3.0.0, GitHub issue 13). Integrations split an appliance over several entities: LG ThinQ gives
// a Power switch, a Current status sensor and a Remaining time sensor; SmartThinQ a main sensor with run_state and
// remain_time attributes; SmartThings a machine state, a job state and a completion time; Home Connect an operation
// state and a remaining program time. The Power switch alone can read Off while a cycle runs, so the status decides
// what the dashboard says. Only what the appliance reports is shown: no time left without a time sensor. No DOM here.

const OFF = new Set(['unavailable', 'unknown', '']);
const APPLIANCE = /\b(washer|dryer|washing machine|clothes dryer|tumble dryer|wash ?tower|wash ?combo|washer ?dryer|laundry)\b/i;
const NOT_APPLIANCE = /\b(dish ?washer|pressure washer|window washer|washer fluid)\b/i;
const STATUS_WORDS = /\b(current status|run state|job state|machine state|operation state|status|state|cycle|phase)\b/i;
const NOT_STATUS = /\b(remote|door|lock|error|delay|total|cycles|energy|power|water|detergent|softener|tub|wifi|signal|course|program(me)? name|spin speed|temperature)\b/i;
const TIME_WORDS = /\b(remain(ing)?|time left|completion|finish(es)?|end time|ends?)\b/i;
const NOT_TIME = /\b(total|delay(ed)?|initial|cycles?)\b/i;
const LAUNDRY_CYCLE = /^(cycle_(washing|spinning|rinsing|soaking|filling)|running_(main|post)cycle|wrinkle_?(care|prevent))$/i;

/** Its words: the entity's name and the end of its id, for matching. */
const lwords = (id, s) => `${s?.attributes?.friendly_name || ''} ${id.split('.')[1].replace(/_/g, ' ')}`.toLowerCase();

/** What a status value means: 'running', 'paused', 'finished', 'idle', 'off' or 'error'. */
export function laundryPhase(value) {
  const v = String(value ?? '').split('.').pop().replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim().toLowerCase();
  if (!v || OFF.has(v)) return null;
  if (/^(off|power ?off|inactive|sleep|disconnected|not connected)$/.test(v)) return 'off';
  if (/\b(error|fail(ed|ure)?|fault)\b|^hard stop/.test(v)) return 'error';
  if (/\bpaus/.test(v)) return 'paused';
  // Whirlpool and Maytag (GitHub #16): states that aren't a cycle running
  if (/^(setting|delay countdown|smart delay|door open|system initialize|demo mode|customer focus mode|life test|(service|factory) diagnostic mode)$/.test(v)) return 'idle';
  if (/^(end|ended|finish(ed)?|complete(d)?|done|cycle (complete|finished))$|\b(wash|dry(ing)?) (is )?complete\b/.test(v)) return 'finished';
  if (/^(initial|ready|standby|stop|stopped|idle|on|none|reserved|delay(ed)?( start| end)?|programmed|waiting|wait|not running)$/.test(v)) return 'idle';
  return 'running';
}

const LABELS = {run: 'Running', running: 'Running', wash: 'Washing', washing: 'Washing', rinse: 'Rinsing', spin: 'Spinning', dry: 'Drying', drying: 'Drying',
  cooling: 'Cooling', 'cool down': 'Cooling', cooldown: 'Cooling', detecting: 'Detecting', soak: 'Soaking', prewash: 'Prewash', 'pre wash': 'Prewash',
  'wrinkle care': 'Wrinkle care', 'wrinkle prevent': 'Wrinkle care', steam: 'Steaming', refreshing: 'Refreshing', end: 'Finished', finish: 'Finished', reserved: 'Delayed start',
  // Whirlpool and Maytag
  'running maincycle': 'Running', 'running postcycle': 'Finishing', 'cycle filling': 'Filling', 'cycle rinsing': 'Rinsing', 'cycle sensing': 'Sensing',
  'cycle soaking': 'Soaking', 'cycle spinning': 'Spinning', 'cycle washing': 'Washing', 'delay countdown': 'Delayed start', 'smart delay': 'Delayed start', 'door open': 'Door open', setting: 'Ready'};

/** The status in words, as the appliance says it: "Rinsing", "Spinning". */
export function laundryLabel(value, phase) {
  const v = String(value ?? '').split('.').pop().replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').trim().toLowerCase();
  if (phase === 'finished') return 'Finished';
  if (phase === 'paused') return 'Paused';
  if (phase === 'off') return 'Off';
  if (phase === 'error') return 'Error';
  if (LABELS[v]) return LABELS[v];
  if (phase === 'idle') return /delay|reserved|programmed/.test(v) ? 'Delayed start' : 'Ready';
  return v ? v[0].toUpperCase() + v.slice(1) : 'Running';
}

/** Minutes from "1:05", "1:05:30", "45" (with its unit) or a duration sensor's state. Null when it isn't a duration. */
export function durationMs(s) {
  const v = String(s?.state ?? '').trim(), a = s?.attributes || {}, u = String(a.unit_of_measurement || '').toLowerCase();
  const hms = v.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (hms) return ((+hms[1] * 60 + +hms[2]) * 60 + (+hms[3] || 0)) * 1000;
  const n = Number(v);
  if (v === '' || !Number.isFinite(n)) return null;
  const per = {s: 1e3, sec: 1e3, seconds: 1e3, min: 6e4, minutes: 6e4, m: 6e4, h: 36e5, hours: 36e5, hr: 36e5, d: 864e5, days: 864e5}[u];
  if (per) return n * per;
  return a.device_class === 'duration' ? n * 6e4 : null;
}

/** When a cycle ends: from a timestamp, or a time left counted from when it was last reported. Null when it can't say. */
export function laundryEnd(s, now = Date.now()) {
  if (!s || OFF.has(s.state)) return null;
  if (s.attributes?.device_class === 'timestamp') { const t = Date.parse(s.state); return Number.isFinite(t) ? t : null; }
  const d = durationMs(s);
  if (d == null) return null;
  const at = Date.parse(s.last_updated || s.last_changed);
  return (Number.isFinite(at) ? at : now) + d;
}

/**
 * Every washer and dryer: [{id (device), name, kind 'washer'|'dryer', room, status, time, power, phase, label, endsAt, since}].
 * An appliance is a device whose name or model says washer or dryer (not a dishwasher) with a status sensor. `devices` is the
 * device registry as a Map, `registry` the entity registry as a Map, `roomOf(entityId)` the room it's in.
 */
export function laundryDevices(states, registry, devices, roomOf = () => null, now = Date.now()) {
  const byDevice = new Map();
  for (const [id, s] of Object.entries(states || {})) {
    const reg = registry.get(id);
    if (!reg?.device_id) continue;
    if (!byDevice.has(reg.device_id)) byDevice.set(reg.device_id, []);
    byDevice.get(reg.device_id).push({id, s, reg});
  }
  const out = [];
  for (const [dev, list] of byDevice) {
    const d = devices.get(dev) || {}, dname = `${d.name_by_user || ''} ${d.name || ''} ${d.model || ''}`;
    if (NOT_APPLIANCE.test(dname)) continue;
    const sensors = list.filter(x => x.id.startsWith('sensor.'));
    // Named washer or dryer, or (GitHub #16, Whirlpool's own names are the owner's) a state sensor whose choices are a laundry cycle's
    const opts = x => (Array.isArray(x.s.attributes?.options) ? x.s.attributes.options.map(String) : []);
    const cycleSensor = sensors.find(x => opts(x).some(o => LAUNDRY_CYCLE.test(o)) || (opts(x).some(o => /^rins(e|ing)$/i.test(o)) && opts(x).some(o => /^spin(ning)?$/i.test(o))));
    if (!APPLIANCE.test(dname) && !cycleSensor && !sensors.some(x => /\b(washer|dryer)\b/.test(lwords(x.id, x.s)) && STATUS_WORDS.test(lwords(x.id, x.s)))) continue;
    // The status: a sensor named for it whose value means something; SmartThinQ's main sensor carries run_state.
    const statusOf = x => x.s.attributes?.run_state ?? x.s.state;
    const status = sensors.filter(x => STATUS_WORDS.test(lwords(x.id, x.s)) && !NOT_STATUS.test(lwords(x.id, x.s)) && !x.reg.entity_category)
      .sort((a, b) => rank(a) - rank(b))[0] || sensors.find(x => x.s.attributes?.run_state != null);
    if (!status) continue;
    const time = sensors.find(x => TIME_WORDS.test(lwords(x.id, x.s)) && !NOT_TIME.test(lwords(x.id, x.s)) && (x.s.attributes?.device_class === 'timestamp' || durationMs(x.s) != null || OFF.has(x.s.state)));
    const power = list.find(x => x.id.startsWith('switch.') && /\bpower\b/.test(lwords(x.id, x.s)))?.id || list.find(x => x.id.startsWith('switch.') && !x.reg.entity_category)?.id || null;
    const raw = statusOf(status), phase = OFF.has(String(status.s.state)) && status.s.attributes?.run_state == null ? null : laundryPhase(raw);
    let endsAt = null;
    if (phase === 'running' || phase === 'paused') {
      endsAt = time ? laundryEnd(time.s, now) : null;
      const rt = status.s.attributes?.remain_time;   // SmartThinQ: "0:45"
      if (endsAt == null && rt != null) { const ms = durationMs({state: rt}); if (ms != null) endsAt = (Date.parse(status.s.last_updated) || now) + ms; }
      if (endsAt != null && endsAt < now - 6e4 && phase === 'running') endsAt = null;   // a time left that has already run out says nothing
    }
    const words = `${dname} ${lwords(status.id, status.s)}`;
    const kind = /\bdryer\b/i.test(words) && !/\bwasher\b|washing/i.test(words) ? 'dryer' : 'washer';
    // Its door, where the appliance reports one; and when its last cycle ended, from a finish-time sensor that's in the past
    const door = list.find(x => x.id.startsWith('binary_sensor.') && (x.s.attributes?.device_class === 'door' || /\bdoor\b|\blid\b/.test(lwords(x.id, x.s))));
    const endT = time?.s.attributes?.device_class === 'timestamp' ? Date.parse(time.s.state) : NaN;
    out.push({id: dev, name: d.name_by_user || d.name || (kind === 'dryer' ? 'Dryer' : 'Washer'), kind, room: roomOf(power || status.id), status: status.id, time: time?.id || null, power,
      phase, label: phase ? laundryLabel(raw, phase) : 'Not reporting', endsAt, since: Date.parse(status.s.last_changed) || null,
      door: door?.id || null, doorOpen: door ? door.s.state === 'on' : null, lastEnd: Number.isFinite(endT) && endT <= now ? endT : null, sensors: list.map(x => x.id)});
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}
// The likeliest status sensor first: "current status" and "run state" over a plain "state".
const rank = x => { const w = lwords(x.id, x.s); return /current status|run state|job state|operation state/.test(w) ? 0 : /machine state/.test(w) ? 1 : 2; };

/** "Rinsing · done 8:39 AM", "Finished 7:31 AM", "Off". `fmt(ms)` writes a time of day. */
export function laundryText(a, fmt) {
  if (a.phase === 'finished') return a.since ? `Finished ${fmt(a.since)}` : 'Finished';
  if ((a.phase === 'running' || a.phase === 'paused') && a.endsAt) return `${a.label} · done ${fmt(a.endsAt)}`;
  return a.label;
}

/**
 * The tile's line in a room's panel (GitHub #16): what it's doing, then its door where it has one, or when it last finished when it's
 * idle: "Ready · door open", "Ready · last done Tue 3:12 PM". `fmt(ms)` writes a day and time.
 */
export function laundryRoomText(a, fmt) {
  const main = laundryText(a, fmt), idle = a.phase === 'idle' || a.phase === 'off';
  const door = a.doorOpen === true && !/door open/i.test(main) ? 'door open' : '';
  const last = idle && a.lastEnd ? `last done ${fmt(a.lastEnd)}` : '';
  return [main, door, last].filter(Boolean).join(' · ');
}

/** Worth a line on Home: running, paused, finished (until it's emptied or switched off) or showing an error. */
export const laundryBusy = a => ['running', 'paused', 'finished', 'error'].includes(a.phase);
