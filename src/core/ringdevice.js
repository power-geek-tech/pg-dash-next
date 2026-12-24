// Ring device (3.1.0): make a person's phone ring when they can't find it, through the Home Assistant app.
// The Companion app plays a notification or spoken message once, so the repeat lives in Home Assistant: one script,
// written once by an admin, rings every RING_ROUND_S seconds until the phone's Found it, an Android swipe, Stop on a
// display, or RING_MAX_S. Android: speech on the alarm stream at full volume, then back, plus an alarm-channel
// notification; iPhone: a critical alert (only if Critical Alerts are allowed for the app). Watches aren't rung.
import {alarmSlug, phoneNames} from './alarms.js';

export const RING_SCRIPT_ID = 'pg_dash_find_device';
export const RING_SCRIPT = `script.${RING_SCRIPT_ID}`;
export const RING_V = 1;
export const RING_ROUND_S = 30;
export const RING_MAX_S = 600;
const SERVICE = /^mobile_app_[a-z0-9_]+$/;

export const ringTag = service => `pg-dash-ring-${service}`;
const platformOf = d => (/apple/i.test(d?.manufacturer || '') || /^(iphone|ipad)/i.test(d?.model || '') ? 'ios' : 'android');

/** Every phone with the Home Assistant app: [{service, name, platform}], by name. */
export function allRingDevices(services, devices = []) {
  const named = phoneNames(devices);
  return Object.keys(services?.notify || {}).filter(s => SERVICE.test(s)).map(service => {
    const n = named.get(service.slice(11));
    return {service, name: n?.label || service.slice(11).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()), platform: platformOf(n?.device)};
  }).sort((a, b) => a.name.localeCompare(b.name));
}

/** A watch with the app (Wear OS, Apple Watch) isn't rung: it's on the wrist, and it can't play the alarm sound. */
const isWatch = d => /watch|wear ?os/i.test(`${d?.model || ''} ${d?.name || ''} ${d?.name_by_user || ''}`);

/**
 * A person's own phones, never by guessing names: their device trackers from the app (platform mobile_app) → each
 * tracker's device → that device's notify service (by the device's original name, else the tracker's object id).
 * The one Home Assistant uses for their location comes first.
 */
export function personRingDevices(personId, {states = {}, registry = new Map(), devices = [], services = {}} = {}) {
  const a = states[personId]?.attributes || {}, notify = services?.notify || {};
  const trackers = (Array.isArray(a.device_trackers) ? a.device_trackers : []).filter(id => registry.get(id)?.platform === 'mobile_app');
  if (a.source && trackers.includes(a.source)) trackers.sort((x, y) => (y === a.source) - (x === a.source));
  const byId = new Map((devices || []).map(d => [d.id, d])), out = [], names = new Map();
  for (const d of devices || []) if (d.name) names.set(alarmSlug(d.name), (names.get(alarmSlug(d.name)) || 0) + 1);
  for (const t of trackers) {
    const d = byId.get(registry.get(t)?.device_id), byName = d?.name && `mobile_app_${alarmSlug(d.name)}`, byTracker = `mobile_app_${t.split('.')[1]}`;
    // Two devices with one name (two "Pixel 8"s) share that name's service, which may be the other one's: the tracker's own id goes first then (3.2.0).
    const shared = d?.name && names.get(alarmSlug(d.name)) > 1;
    const service = [shared ? byTracker : byName, shared ? null : byTracker, d?.name_by_user && `mobile_app_${alarmSlug(d.name_by_user)}`].find(s => s && SERVICE.test(s) && notify[s]);
    if (!service || out.some(x => x.service === service) || isWatch(d)) continue;
    out.push({service, name: d?.name_by_user || d?.name || states[t]?.attributes?.friendly_name || service.slice(11), platform: platformOf(d), tracker: t});
  }
  return out;
}

/** The phone Ring device uses: this login's choice for the person if it's still there, else the first. */
export function ringDefault(list, chosen) { return list.find(x => x.service === chosen) || list[0] || null; }

/**
 * Who sees Ring device on a person: admins on everyone; anyone else only on the person who is their login, or on
 * everyone on a display an admin opened up (`anyone`). Only what PG Dash shows: HA lets any login send notifications.
 */
export function canRing({admin = false, userId = null, anyone = false}, personUser) {
  return !!(admin || anyone || (userId && personUser && userId === personUser));
}

/** Is the script there? Any login can see and run it; only an admin can write it. */
export const ringScriptReady = states => !!states?.[RING_SCRIPT];
/** A script config (admins read it back) from an older PG Dash, to be written again. */
export const ringScriptOld = config => !!config && !(+config.variables?.pg_dash_v >= RING_V);

const RING_SAY = 'Here I am! {{ who }} is looking for this phone.';
const RING_FOUND = 'PG_DASH_FOUND_{{ tag }}';

/** The script Ring device writes (config/script/config/pg_dash_find_device). Only ever rings notify.mobile_app_*. */
export function ringScript() {
  const svc = '{{ svc }}';
  const note = {title: 'Find my phone', message: '{{ who }} is looking for this phone. Tap Found it to stop.'};
  return {
    alias: 'PG Dash: Ring device', icon: 'mdi:cellphone-sound', mode: 'parallel', max: 20,
    description: 'Made by PG Dash (Next) for Ring device on a person. It rings a phone with the Home Assistant app until Found it, Stop on a display, or 10 minutes. Changing it here may stop Ring device working.',
    fields: {
      service: {description: 'notify.mobile_app_… service, without notify.', example: 'mobile_app_pixel_8'},
      platform: {description: 'ios or android', example: 'android'}, who: {description: 'Who is looking', example: 'Sam'},
      tag: {description: 'Notification tag', example: 'pg-dash-ring-mobile_app_pixel_8'}, action: {description: 'ring or stop', example: 'ring'},
    },
    variables: {pg_dash_v: RING_V},
    sequence: [
      {condition: 'template', value_template: "{{ service is defined and service is match('mobile_app_[a-z0-9_]+$') and tag is defined }}"},
      {if: [{condition: 'template', value_template: "{{ action | default('ring') == 'stop' }}"}],
        then: [{event: 'pg_dash_ring_stop', event_data: {tag: '{{ tag }}'}}, {stop: 'Stopped from a display'}]},
      {variables: {svc: 'notify.{{ service }}', ends: `{{ now().timestamp() + ${RING_MAX_S} }}`}},
      {repeat: {
        sequence: [
          {if: [{condition: 'template', value_template: "{{ platform | default('android') == 'ios' }}"}],
            then: [{action: svc, data: {...note, data: {tag: '{{ tag }}', push: {sound: {name: 'default', critical: 1, volume: 1.0}, 'interruption-level': 'critical'}, actions: [{action: RING_FOUND, title: 'Found it'}]}}}],
            else: [
              {action: svc, data: {...note, data: {tag: '{{ tag }}', channel: 'alarm_stream', priority: 'high', ttl: 0, persistent: true, sticky: 'true', actions: [{action: RING_FOUND, title: 'Found it'}]}}},
              {action: svc, data: {message: 'TTS', data: {tts_text: RING_SAY, media_stream: 'alarm_stream_max'}}},
            ]},
          {wait_for_trigger: [
            {trigger: 'event', event_type: 'mobile_app_notification_action', event_data: {action: RING_FOUND}},
            {trigger: 'event', event_type: 'mobile_app_notification_cleared', event_data: {tag: '{{ tag }}'}},
            {trigger: 'event', event_type: 'pg_dash_ring_stop', event_data: {tag: '{{ tag }}'}},
          ], timeout: {seconds: RING_ROUND_S}, continue_on_timeout: true},
        ],
        until: [{condition: 'template', value_template: '{{ wait.trigger is not none or now().timestamp() >= ends | float(0) }}'}],
      }},
      {action: svc, data: {message: 'clear_notification', data: {tag: '{{ tag }}'}}, continue_on_error: true},
      {if: [{condition: 'template', value_template: "{{ platform | default('android') != 'ios' }}"}],
        then: [{action: svc, data: {message: 'command_stop_tts'}, continue_on_error: true}]},
    ],
  };
}

/**
 * The script call that starts or stops a ring. A ring goes through script.turn_on (3.2.0), which Home Assistant answers
 * as soon as the script is running and has sent its first ring; calling script.<id> itself waits until the ring ends.
 * Stop is quick either way. Nothing tells a display when the phone itself rings, so "Now ringing" means Home Assistant
 * started the ring.
 */
export function ringCall(dev, who, action = 'ring') {
  const v = {service: dev.service, platform: dev.platform === 'ios' ? 'ios' : 'android', who: String(who || 'Someone').slice(0, 40), tag: ringTag(dev.service), action};
  return action === 'stop' ? ['script', RING_SCRIPT_ID, v] : ['script', 'turn_on', {entity_id: RING_SCRIPT, variables: v}];
}

/** How long a display waits for Home Assistant to start a ring before saying it didn't answer. */
export const RING_WAIT_MS = 15000;

/**
 * A ring this display started: 'calling' while Home Assistant is asked (3.2.0); 'ringing' while the script runs and it's under RING_MAX_S old; then 'timeout' (it ran
 * the full time) or 'ended' (Found it, a swipe, or Stop); null when there's none.
 */
export function ringPhase(rings, service, states, now = Date.now()) {
  const r = rings?.[service];
  if (!r) return null;
  if (r.calling) return 'calling';
  if (r.stopped) return 'ended';
  if (now - r.at >= RING_MAX_S * 1000) return 'timeout';
  // The script turns on a moment after the call; until then (or if it never shows) count it as ringing for a few seconds.
  const on = states?.[RING_SCRIPT]?.state === 'on';
  return on || now - r.at < 8000 ? 'ringing' : 'ended';
}
