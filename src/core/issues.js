// "Needs attention" rules for the Home page and the Good Night check.
// Safety rule: a lock that isn't answering is reported as unconfirmed, never as locked.

// An outside door or window left open this long is worth a mention.
const OPEN_TOO_LONG = 10 * 60000;
// A lock still locking or unlocking this long is no longer just moving (3.0, audit finding 2).
export const LOCK_SETTLE = 2 * 60000;
const MOVING = new Set(['locking', 'unlocking', 'opening']);
const settling = (e, now) => e.kind === 'lock' && e.available && !e.jammed && e.locked == null && MOVING.has(e.state) && !(e.since && now - e.since > LOCK_SETTLE);

/** 'Locking…' or 'Unlocking…' while a lock is still moving (not yet an issue), else ''. Home and Security say this in place of All secure. */
export function lockSettling(model, now = Date.now()) {
  const m = Object.values(model.entities).filter(e => settling(e, now));
  return !m.length ? '' : m.some(e => e.state !== 'locking') ? 'Unlocking…' : 'Locking…';
}

/**
 * @param {ReturnType<import('./model.js').buildModel>} model
 * @param {object} [opts]
 * @param {string[]} [opts.commonRooms] rooms whose lights count as "left on in common areas"
 * @param {boolean} [opts.evening] include the lights-left-on rule
 * @param {(id:string) => boolean} [opts.hidden] a smoke, CO or leak sensor hidden from Security on this display: not reported as offline (an alarm always is)
 * @returns {Array<{key:string, severity:'bad'|'warn'|'info', title:string, detail:string, action?:string, entities:string[]}>}
 */
// Anything but closed (or on its way there) is open, as Security's garage row says: a stopped, half-open door included.
const garageOpen = e => e.state !== 'closed' && e.state !== 'closing';

/**
 * 257: Home's copy of the issues. A smoke, CO, gas or leak sensor this display leaves out of Home's alerts (`profile.safetyIgnored`,
 * such as a leak sensor watching a pond's water level) loses its alarm and its offline line there. The Security page and the News Feed
 * keep the full list; the Alerts page lists it quietly and the bell doesn't count it (5.1.3, `splitSafety()`).
 */
export function homeIssues(issues, ignored) {
  if (!ignored?.length) return issues;
  const out = new Set(ignored);
  return issues.filter(i => !((i.key.startsWith('safety:') || i.key.startsWith('safety-offline:')) && out.has(i.entities[0])));
}

/** 5.1.3: the Alerts page's smoke, CO and leak alarms: `safety` the bell counts, `quiet` the ones this display doesn't alert on, still listed. */
export function splitSafety(issues, ignored) {
  const out = new Set(ignored || []), alarms = issues.filter(i => i.key.startsWith('safety:'));
  return {safety: alarms.filter(i => !out.has(i.entities?.[0])), quiet: alarms.filter(i => out.has(i.entities?.[0]))};
}

/** 257: the left-out safety sensors that are going off now, so Home never says All secure over them. */
export const ignoredAlarms = (model, ignored) => (ignored || []).map(id => model.entities[id]).filter(e => e?.kind === 'safety' && e.alarm);

export function findIssues(model, {commonRooms = [], evening = false, now = Date.now(), hidden = () => false} = {}) {
  const out = [];
  // A garage door often has both an opener (cover) and a contact sensor. When they share a name, the opener's
  // row (which can close it) stands for both.
  const garageNames = new Set(Object.values(model.entities)
    .filter(e => e.kind === 'cover' && e.deviceClass === 'garage' && e.available && garageOpen(e))
    .map(e => e.fullName.toLowerCase()));
  // An opener that isn't answering is fine when its own contact sensor (same name) says closed.
  const closedByContact = new Set(Object.values(model.entities)
    .filter(e => e.kind === 'opening' && e.available && !e.open).map(e => e.name.toLowerCase()));
  for (const e of Object.values(model.entities)) {
    if (e.kind === 'lock') {
      if (!e.available) out.push({key: `offline:${e.id}`, severity: 'bad', title: `${e.name} offline`, detail: "Can’t confirm it’s locked", entities: [e.id]});
      else if (e.jammed) out.push({key: `jammed:${e.id}`, severity: 'bad', title: `${e.name} jammed`, detail: 'Check the door', entities: [e.id]});
      else if (e.locked === false) out.push({key: `unlocked:${e.id}`, severity: 'warn', title: `${e.name} unlocked`, detail: 'Tap to lock', action: 'lock', entities: [e.id]});
      else if (e.locked == null && !settling(e, now)) {
        // Neither locked nor unlocked: open, stuck locking or unlocking, or a state we don't know. Never counted as locked.
        const stuck = MOVING.has(e.state) && e.state !== 'opening';
        out.push(e.state === 'open' || e.state === 'opening'
          ? {key: `unconfirmed:${e.id}`, severity: 'warn', title: `${e.name} open`, detail: 'Tap to lock', action: 'lock', entities: [e.id]}
          : {key: `unconfirmed:${e.id}`, severity: 'warn', title: `${e.name} not confirmed`, detail: stuck ? `Still ${e.state} after 2 min` : "Can’t confirm it’s locked", entities: [e.id]});
      }
    } else if (e.kind === 'safety' && e.alarm) {
      const what = {smoke: 'Smoke', carbon_monoxide: 'Carbon monoxide', gas: 'Gas', moisture: 'Water leak'}[e.deviceClass] || 'Alarm';
      out.push({key: `safety:${e.id}`, severity: 'bad', title: `${what} detected`, detail: e.fullName, entities: [e.id]});
    } else if (e.kind === 'safety' && !e.available && !hidden(e.id)) {
      // 217 (GitHub #73): a smoke, CO or leak sensor that isn't answering can't warn anyone, so Home and Security never say All secure
      // while it's out, as a lock that isn't answering is never called locked. Its key isn't `safety:` (that's an alarm going off).
      const what = {smoke: 'smoke', carbon_monoxide: 'carbon monoxide', gas: 'gas', moisture: 'a leak'}[e.deviceClass] || 'an alarm';
      out.push({key: `safety-offline:${e.id}`, severity: 'bad', title: `${e.fullName} offline`, detail: `Can’t report ${what}`, entities: [e.id]});
    } else if (e.kind === 'opening' && e.where !== 'inside' && e.available && e.open && e.since && now - e.since > OPEN_TOO_LONG && !garageNames.has(e.name.toLowerCase())) {
      out.push({key: `open:${e.id}`, severity: 'warn', title: `${e.name} open`, detail: `Open for ${Math.floor((now - e.since) / 6e4)} min`, entities: [e.id]});
    } else if (e.kind === 'cover' && e.deviceClass === 'garage' && e.available && garageOpen(e)) {
      out.push({key: `garage:${e.id}`, severity: 'warn', title: `${e.fullName} open`, detail: 'Tap to close', action: 'close', entities: [e.id]});
    } else if (e.kind === 'cover' && e.deviceClass === 'garage' && !e.available && !closedByContact.has(e.fullName.toLowerCase())) {
      // Like a lock: an opener that isn't answering can't be called closed, so Home never says "All secure · garage closed".
      out.push({key: `garage-offline:${e.id}`, severity: 'warn', title: `${e.fullName} offline`, detail: "Can’t confirm it’s closed", entities: [e.id]});
    }
  }
  if (evening && commonRooms.length) {
    const on = commonRooms.flatMap(r => model.rooms[r]?.lights || []).filter(id => model.entities[id]?.on);
    if (on.length) {
      const names = [...new Set(on.map(id => model.rooms[model.entities[id].room].name))];
      out.push({key: 'common-lights', severity: 'info', title: `${on.length} light${on.length > 1 ? 's' : ''} on`,
        detail: names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : ''), action: 'turn_off', entities: on});
    }
  }
  const rank = {bad: 0, warn: 1, info: 2};
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
}
