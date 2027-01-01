// Turns Home Assistant names into short, human labels for tiles.
// "Kitchen Main Dimmer Kitchen Ceiling" in area Kitchen → "Ceiling".

const SEPARATORS = /\s+(?:Dimmer|Switch|Relay|Plug)\s+(?=\S)/i;

/** Removes the area's name (and its possessive form) from a label, if something meaningful is left. */
export function stripArea(label, areaName) {
  if (Array.isArray(areaName)) return areaName.reduce((out, a) => (out === label ? stripArea(label, a) : out), label);
  if (!label || !areaName) return label || '';
  const area = areaName.trim();
  const bare = area.replace(/['’]s\b/i, '');
  const variants = [...new Set([area, bare, `${bare}s`, `${bare}'s`])].filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]?"));
  const re = new RegExp(`(^|\\s)(?:${variants.join('|')})(?=\\s|$)`, 'i');
  // A separator left beside the removed name goes too (5.0.2, GitHub #77): "Living Room | Balcony door" → "Balcony door".
  let out = label.replace(re, ' ').replace(/\s{2,}/g, ' ').trim().replace(/^[|:–—·/,-]+\s*|\s*[|:–—·/,-]+$/g, '');
  if (out === label) {
    // An abbreviated room name at the start: "Guest Bed Reading Lamp" in "Guest Bedroom".
    const words = label.split(/\s+/);
    for (let k = words.length - 1; k >= 1; k--) {
      const lead = words.slice(0, k).join(' ');
      if (lead.length >= 5 && area.toLowerCase().startsWith(lead.toLowerCase())) { out = words.slice(k).join(' '); break; }
    }
  }
  return out.length >= 2 ? capitalize(out) : label;
}

/**
 * Best display name for an entity.
 * @param {object} p
 * @param {string} [p.friendly]  state.attributes.friendly_name
 * @param {string} [p.entityName] entity registry name (when has_entity_name)
 * @param {string} [p.override]  user-chosen alias — always wins
 * @param {string|string[]} [p.area] area name(s) — current name, original id-derived name, aliases — removed from the label
 */
const namesMade = new Map();   // the same names are worked out again at every rebuild (3.1.1), each with its own patterns: kept, up to a limit
export function displayName({friendly = '', entityName = '', override = '', area = ''}) {
  if (override) return override;
  const key = `${friendly}\u0001${entityName}\u0001${Array.isArray(area) ? area.join('\u0002') : area}`;
  if (namesMade.has(key)) return namesMade.get(key);
  if (namesMade.size >= 20000) namesMade.clear();
  const out = madeName(friendly, entityName, area);
  namesMade.set(key, out);
  return out;
}

function madeName(friendly, entityName, area) {
  let name = entityName || friendly;
  if (!entityName) {
    const parts = friendly.split(SEPARATORS);
    if (parts.length === 2 && parts[1].trim()) name = parts[1];     // "<device> Dimmer <entity>"
  }
  const dedupe = t => t.replace(/\b(\w+)(\s+\1\b)+/gi, '$1');   // "Sony Sony TV" → "Sony TV"
  return dedupe(stripArea(dedupe(name.trim()), area)) || friendly;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
