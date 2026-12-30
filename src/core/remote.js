// A remote for TVs and streaming boxes (3.1.0, GitHub #10): arrows, OK, Back and Home, sent the way each integration takes them.
// Most give the TV or box a `remote` entity on the same device (Apple TV, Roku, Android TV Remote for Google TV and Android TV,
// Samsung, Sony Bravia), which takes remote.send_command with its own key names. Android TV over ADB (Fire TV too) and LG webOS
// have no remote entity: their media player takes androidtv.adb_command and webostv.button. No DOM here.

/** Each integration's names for the keys, in the order up, down, left, right, ok, back, home. */
const RC_KEYS = ['up', 'down', 'left', 'right', 'ok', 'back', 'home'];
const REMOTE_KEYS = {
  apple_tv: ['up', 'down', 'left', 'right', 'select', 'menu', 'home'],
  roku: ['up', 'down', 'left', 'right', 'select', 'back', 'home'],
  androidtv_remote: ['DPAD_UP', 'DPAD_DOWN', 'DPAD_LEFT', 'DPAD_RIGHT', 'DPAD_CENTER', 'BACK', 'HOME'],
  pg_android_tv_ultimate: ['DPAD_UP', 'DPAD_DOWN', 'DPAD_LEFT', 'DPAD_RIGHT', 'DPAD_CENTER', 'BACK', 'HOME'],   // 4.1.0: PG Android TV Ultimate's remote entity
  samsungtv: ['KEY_UP', 'KEY_DOWN', 'KEY_LEFT', 'KEY_RIGHT', 'KEY_ENTER', 'KEY_RETURN', 'KEY_HOME'],
  braviatv: ['Up', 'Down', 'Left', 'Right', 'Confirm', 'Return', 'Home'],
  androidtv: ['UP', 'DOWN', 'LEFT', 'RIGHT', 'CENTER', 'BACK', 'HOME'],   // ADB: androidtv.adb_command
  webostv: ['UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER', 'BACK', 'HOME'],   // webostv.button
};
export const REMOTE_PLATFORMS = Object.keys(REMOTE_KEYS);

/** Every remote on a device, once per model: device → {id, platform}. `registry` is the entity registry as a Map. */
export function remoteIndex(registry, states) {
  const out = new Map();
  for (const [id, r] of registry) if (id.startsWith('remote.') && r.device_id && REMOTE_KEYS[r.platform] && states[id] && !out.has(r.device_id)) out.set(r.device_id, {id, platform: r.platform});
  return out;
}

/** The remote for a media player, or null: {id (the entity the keys go to), platform, via 'remote'|'adb'|'webos'}. `idx` from remoteIndex(). */
export function remoteFor(mediaId, registry, idx) {
  const reg = registry.get(mediaId), own = reg?.platform;
  if (own === 'androidtv') return {id: mediaId, platform: own, via: 'adb'};
  if (own === 'webostv') return {id: mediaId, platform: own, via: 'webos'};
  const r = reg?.device_id && idx.get(reg.device_id);
  return r ? {...r, via: 'remote'} : null;
}

/** The call for a key ('up', 'down', 'left', 'right', 'ok', 'back', 'home'), or null for one the remote doesn't know. */
export function remoteCall(r, key) {
  const i = RC_KEYS.indexOf(key), name = r && REMOTE_KEYS[r.platform]?.[i];
  if (!name) return null;
  if (r.via === 'adb') return {domain: 'androidtv', service: 'adb_command', data: {entity_id: r.id, command: name}};
  if (r.via === 'webos') return {domain: 'webostv', service: 'button', data: {entity_id: r.id, button: name}};
  return {domain: 'remote', service: 'send_command', data: {entity_id: r.id, command: name}};
}

/** What a remote is called in the popup's line: "Apple TV remote". */
export const REMOTE_NAMES = {apple_tv: 'Apple TV', roku: 'Roku', androidtv_remote: 'Android TV Remote', pg_android_tv_ultimate: 'PG Android TV Ultimate', samsungtv: 'Samsung', braviatv: 'Sony Bravia', androidtv: 'Android TV (ADB)', webostv: 'LG webOS'};
