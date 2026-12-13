// When a collapsed Status card opens by itself: something needs attention that wasn't there when it was collapsed.
// It goes back to collapsed once that's dealt with, or when someone collapses it again. The choice saved for the display never changes.

const SETTLE = 60000;        // a door someone is walking through, or a lock that blinks offline, isn't news
const FORGET = 2 * 60000;    // one that comes right back (Home Assistant restarting) is still the same one

const worth = issues => issues.filter(i => i.severity !== 'info').map(i => i.key);

/** `seen`: {key: when it was last there}, as saved by this display, or null the first time. */
export function createAttention(seen = null) { return {seen, since: new Map()}; }

/** Collapsed by hand: everything there now has been seen. */
export function seenAll(st, issues, now) { st.seen = Object.fromEntries(worth(issues).map(k => [k, now])); }

/** The keys that should hold the card open. Smoke, CO and leaks count at once; the rest after a minute. */
export function newAttention(st, issues, now) {
  const keys = worth(issues);
  if (!st.seen) seenAll(st, issues, now);
  for (const k of [...st.since.keys()]) if (!keys.includes(k)) st.since.delete(k);
  for (const k of keys) if (!st.since.has(k)) st.since.set(k, now);
  for (const k of Object.keys(st.seen)) if (keys.includes(k)) st.seen[k] = now; else if (now - st.seen[k] > FORGET) delete st.seen[k];
  return keys.filter(k => !(k in st.seen) && (k.startsWith('safety:') || now - st.since.get(k) >= SETTLE));
}
