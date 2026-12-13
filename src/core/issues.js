// "Needs attention" rules for the Home page and the Good Night check.
// Safety rule: a lock that isn't answering is reported as unconfirmed, never as locked.

// An outside door or window left open this long is worth a mention.
const OPEN_TOO_LONG = 10 * 60000;

/**
 * @param {ReturnType<import('./model.js').buildModel>} model
 * @param {object} [opts]
 * @param {string[]} [opts.commonRooms] rooms whose lights count as "left on in common areas"
 * @param {boolean} [opts.evening] include the lights-left-on rule
 * @returns {Array<{key:string, severity:'bad'|'warn'|'info', title:string, detail:string, action?:string, entities:string[]}>}
 */
export function findIssues(model, {commonRooms = [], evening = false, now = Date.now()} = {}) {
  const out = [];
  // A garage door often has both an opener (cover) and a contact sensor. When they share a name, the opener's
  // row (which can close it) stands for both.
  const garageNames = new Set(Object.values(model.entities)
    .filter(e => e.kind === 'cover' && e.deviceClass === 'garage' && e.available && (e.state === 'open' || e.state === 'opening'))
    .map(e => e.fullName.toLowerCase()));
  for (const e of Object.values(model.entities)) {
    if (e.kind === 'lock') {
      if (!e.available) out.push({key: `offline:${e.id}`, severity: 'bad', title: `${e.name} offline`, detail: "Can't confirm it's locked", entities: [e.id]});
      else if (e.jammed) out.push({key: `jammed:${e.id}`, severity: 'bad', title: `${e.name} jammed`, detail: 'Check the door', entities: [e.id]});
      else if (e.locked === false) out.push({key: `unlocked:${e.id}`, severity: 'warn', title: `${e.name} unlocked`, detail: 'Tap to lock', action: 'lock', entities: [e.id]});
    } else if (e.kind === 'safety' && e.alarm) {
      const what = {smoke: 'Smoke', carbon_monoxide: 'Carbon monoxide', gas: 'Gas', moisture: 'Water leak'}[e.deviceClass] || 'Alarm';
      out.push({key: `safety:${e.id}`, severity: 'bad', title: `${what} detected`, detail: e.fullName, entities: [e.id]});
    } else if (e.kind === 'opening' && e.where !== 'inside' && e.available && e.open && e.since && now - e.since > OPEN_TOO_LONG && !garageNames.has(e.name.toLowerCase())) {
      out.push({key: `open:${e.id}`, severity: 'warn', title: `${e.name} open`, detail: `Open for ${Math.floor((now - e.since) / 6e4)} min`, entities: [e.id]});
    } else if (e.kind === 'cover' && e.deviceClass === 'garage' && e.available && (e.state === 'open' || e.state === 'opening')) {
      out.push({key: `garage:${e.id}`, severity: 'warn', title: `${e.fullName} open`, detail: 'Tap to close', action: 'close', entities: [e.id]});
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
