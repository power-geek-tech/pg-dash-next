// The rail's PG button (punch list 63, 3.0.0): a hidden bonus shortcut, chosen per display. Clock Mode unless the display picks
// a page or a device. Since 3.0.6 a phone has one too, in Home's header.

/** What a PG button may control: what Home's shortcuts can run, plus locks (a tap locks, and unlocking asks first). */
export const PG_DOMAINS = ['light', 'fan', 'switch', 'input_boolean', 'automation', 'script', 'scene', 'button', 'input_button', 'cover', 'lock'];

export const PG_CLOCK = {kind: 'clock', target: null};

/** A saved choice, cleaned: anything missing or unknown is Clock Mode, so older displays keep what they had. `pages`: every page's key. */
export function cleanPgButton(v, pages) {
  if (!v || typeof v !== 'object') return PG_CLOCK;
  const t = typeof v.target === 'string' ? v.target : '';
  if (v.kind === 'page' && pages.includes(t)) return {kind: 'page', target: t};
  if (v.kind === 'device' && /^[a-z_]+\.[\w]+$/.test(t) && PG_DOMAINS.includes(t.split('.')[0])) return {kind: 'device', target: t};
  return PG_CLOCK;
}

/**
 * What a tap does now: `{act: 'clock'}`, `{act: 'nav', page}` or `{act: 'pg-run', id}`. A page that's off on this display,
 * or a device Home Assistant no longer has, falls back to Clock Mode until it's back. `tabs` are the pages in the navigation.
 */
export function pgAction(pb, m, tabs) {
  const c = pb || PG_CLOCK;
  if (c.kind === 'page' && tabs.some(([k]) => k === c.target)) return {act: 'nav', page: c.target};
  if (c.kind === 'device' && m?.entities?.[c.target]) return {act: 'pg-run', id: c.target};
  return {act: 'clock'};
}

/** The id the picker uses for each choice: `pg:clock`, `page:<page>`, or the entity id. */
export const pgPickId = c => (c.kind === 'clock' ? 'pg:clock' : c.kind === 'page' ? `page:${c.target}` : c.target);

export function pgFromPick(id, pages) {
  if (id === 'pg:clock') return PG_CLOCK;
  if (id.startsWith('page:')) return cleanPgButton({kind: 'page', target: id.slice(5)}, pages);
  return cleanPgButton({kind: 'device', target: id}, pages);
}
