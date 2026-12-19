// Theme scheduling (profile `themeSchedule`): rules of a recurring date range and a theme, top wins, and optionally an input_select
// helper that names the theme, so automations can drive it. Outside every rule the display shows its own theme (`skin`).
// Days are Home Assistant's: the date is read in its time zone, so a theme changes at the house's midnight, at the next redraw.

export const MAX_THEME_RULES = 20;
export const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const NTH_NAMES = {1: 'First', 2: 'Second', 3: 'Third', 4: 'Fourth', 5: 'Fifth', '-1': 'Last'};

const intIn = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;

/** One end of a range: a date ({m, d}) or the nth weekday of a month ({m, nth, wd}; nth -1 is the last). Anything else is null. */
function cleanEnd(e) {
  if (!e || typeof e !== 'object' || !intIn(e.m, 1, 12)) return null;
  if (e.nth != null) return intIn(e.wd, 0, 6) && [1, 2, 3, 4, 5, -1].includes(e.nth) ? {m: e.m, nth: e.nth, wd: e.wd} : null;
  return intIn(e.d, 1, 31) ? {m: e.m, d: e.d} : null;
}

/**
 * The saved schedule, cleaned: broken ends drop their rule, and so does a theme not in `skins` (when given; profiles.js passes SKINS).
 * Missing (every profile before 2.16) is an empty one.
 */
export function normalizeSchedule(s, skins) {
  const rules = (Array.isArray(s?.rules) ? s.rules : []).map(r => {
    const from = cleanEnd(r?.from), to = cleanEnd(r?.to);
    return r && typeof r.skin === 'string' && (!skins || skins.includes(r.skin)) && from && to ? {skin: r.skin, from, to} : null;
  }).filter(Boolean).slice(0, MAX_THEME_RULES);
  const helper = typeof s?.helper === 'string' && s.helper.startsWith('input_select.') ? s.helper : null;
  return {rules, helper};
}

/** Today's year, month and day where the house is (`tz`, Home Assistant's time zone); the browser's own if that's missing or unknown. */
export function dateIn(now, tz) {
  if (tz) {
    try {
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric'}).formatToParts(now).map(x => [x.type, x.value]));
      return {y: +parts.year, m: +parts.month, d: +parts.day};
    } catch { /* not a time zone this browser knows */ }
  }
  return {y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate()};
}

const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** The day of the month an end falls on in year `y` (a 31st in a shorter month is its last day; a fifth weekday that isn't there is the last). */
export function endDay(e, y) {
  const len = daysIn(y, e.m);
  if (e.nth == null) return Math.min(e.d, len);
  if (e.nth === -1) { const last = new Date(Date.UTC(y, e.m - 1, len)).getUTCDay(); return len - ((last - e.wd + 7) % 7); }
  const first = new Date(Date.UTC(y, e.m - 1, 1)).getUTCDay(), d = 1 + ((e.wd - first + 7) % 7) + 7 * (e.nth - 1);
  return d > len ? d - 7 : d;
}

const key = (m, d) => m * 100 + d;

/** Is the date in the rule's range? A range whose end comes before its start wraps the new year (Dec 15 to Jan 5). */
export function ruleOn(r, {y, m, d}) {
  const today = key(m, d), from = key(r.from.m, endDay(r.from, y)), to = key(r.to.m, endDay(r.to, y));
  return from <= to ? today >= from && today <= to : today >= from || today <= to;
}

/** The theme a helper's state names: a theme's id or its name (`names`: id → name, one per theme), any case. Anything else names none. */
export function helperSkin(state, names = {}) {
  const s = String(state ?? '').trim().toLowerCase();
  return Object.keys(names).find(k => k === s || String(names[k]).toLowerCase() === s) || null;
}

/**
 * The theme the display shows now and why: {skin, by: 'helper' | 'rule' | null, rule (its index)}. The helper wins while it names a
 * theme, then the first rule whose range holds today, then the display's own theme.
 */
export function shownSkin(p, {now = new Date(), tz, states = {}, names = {}} = {}) {
  const s = normalizeSchedule(p.themeSchedule, Object.keys(names).length ? Object.keys(names) : null);
  const fromHelper = s.helper && helperSkin(states[s.helper]?.state, names);
  if (fromHelper) return {skin: fromHelper, by: 'helper', rule: -1};
  const today = dateIn(now, tz), i = s.rules.findIndex(r => ruleOn(r, today));
  return i >= 0 ? {skin: s.rules[i].skin, by: 'rule', rule: i} : {skin: p.skin, by: null, rule: -1};
}

/** An end in words: "Dec 1", "4th Thursday of November". */
export function endText(e) {
  return e.nth == null ? `${MONTH_NAMES[e.m - 1].slice(0, 3)} ${e.d}` : `${NTH_NAMES[e.nth]} ${WEEKDAY_NAMES[e.wd]} of ${MONTH_NAMES[e.m - 1]}`;
}

/** A rule's range in words: "Dec 1 to Dec 31", or just one end when they're the same day. */
export function rangeText(r) {
  const a = endText(r.from), b = endText(r.to);
  return a === b ? a : `${a} to ${b}`;
}

/** A new rule to add: Dec 1 to Dec 31, in a theme other than the display's own (`skins`, the themes there are). */
export function newRule(p, skins) {
  return {skin: skins.find(k => k !== p.skin) || skins[0], from: {m: 12, d: 1}, to: {m: 12, d: 31}};
}

/**
 * One change to the schedule, from Settings: `field` is `skin`, `from.kind` / `to.kind` (`date` or `nth`), `from.m`, `from.d`, `from.nth`,
 * `from.wd` and the same for `to`. Returns the new schedule; a value that doesn't fit leaves it as it was.
 */
export function editRule(s, i, field, value) {
  const sched = normalizeSchedule(s), r = sched.rules[i];
  if (!r) return sched;
  const [part, k] = field.split('.');
  let next = r;
  if (field === 'skin') next = {...r, skin: value};
  else if ((part === 'from' || part === 'to') && k === 'kind') {
    const e = r[part];
    next = {...r, [part]: value === 'nth' ? {m: e.m, nth: e.nth ?? 1, wd: e.wd ?? 4} : {m: e.m, d: e.d ?? endDay(e, new Date().getFullYear())}};
  } else if (part === 'from' || part === 'to') next = {...r, [part]: {...r[part], [k]: +value}};
  const rules = sched.rules.map((x, j) => (j === i ? next : x));
  const clean = normalizeSchedule({...sched, rules});
  return clean.rules.length === sched.rules.length ? clean : sched;
}

/** Moves rule `i` up (-1) or down (+1), or removes it (0). */
export function shiftRule(s, i, by) {
  const rules = [...normalizeSchedule(s).rules];
  if (!rules[i]) return normalizeSchedule(s);
  if (by === 0) rules.splice(i, 1);
  else if (rules[i + by]) [rules[i], rules[i + by]] = [rules[i + by], rules[i]];
  return {...normalizeSchedule(s), rules};
}
