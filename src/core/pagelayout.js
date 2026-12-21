// Where the blocks of each page sit on a display (Home has its own file, homelayout.js). A page's blocks are its thermostats, lists,
// floors and so on; which ones there are can change, so an arrangement is read against the page's standard one every time it's drawn.
// Saved per page and per kind of layout, as columns of block ids: {climate: {wide: [['climate.up'], ['card.rooms'], ['climate.down']]}}.
export const LAYOUT_PAGES = ['rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'sports', 'alerts'];
const LAYOUT_KINDS = ['wide', 'compact', 'mini', 'portrait', 'phone'], BLOCK_ID = /^[a-z_]+\.[\w-]+$/, MOST_COLUMNS = 4;

/** Cleans what's saved: known pages and layouts, up to four columns, every block once. */
export function normalizePageLayouts(v) {
  const out = {}, isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!isMap(v)) return out;
  for (const page of LAYOUT_PAGES) for (const kind of LAYOUT_KINDS) {
    const cols = isMap(v[page]) && v[page][kind], seen = new Set();
    if (!Array.isArray(cols)) continue;
    const clean = cols.slice(0, MOST_COLUMNS).map(c => (Array.isArray(c) ? c : []).filter(id => typeof id === 'string' && BLOCK_ID.test(id) && !seen.has(id) && seen.add(id)).slice(0, 100));
    if (seen.size) (out[page] ||= {})[kind] = clean;
  }
  return out;
}

/** The columns to draw: the saved ones, without blocks that aren't here now. A block that's new goes where the standard layout has it. */
export function arrangeBlocks(saved, std) {
  if (!saved) return std;
  const here = new Set(std.flat()), seen = new Set(), out = std.map(() => []);
  saved.forEach((col, i) => col.forEach(id => { if (here.has(id) && !seen.has(id)) { seen.add(id); out[Math.min(i, out.length - 1)].push(id); } }));
  std.forEach((col, i) => col.forEach(id => { if (!seen.has(id)) out[i].push(id); }));
  return out;
}
const sameColumns = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** This display's columns for a page, or null while they're the standard ones. */
export function ownColumns(p, page, layoutName, std) {
  const saved = p?.pageLayouts?.[page]?.[layoutName], cols = saved && arrangeBlocks(saved, std);
  return cols && !sameColumns(cols, std) ? cols : null;
}

/** Profile patch for a page's new columns; null (or the standard ones) goes back to standard. Blocks that aren't here now keep their place. */
export function pageLayoutPatch(p, page, layoutName, cols, std) {
  const {[layoutName]: saved, ...others} = p.pageLayouts?.[page] || {}, pageLayouts = {...p.pageLayouts};
  if (cols && !sameColumns(cols, std)) {
    const on = new Set(cols.flat()), next = cols.map(c => [...c]);
    (saved || []).forEach((col, i) => col.forEach((id, at) => { if (!on.has(id)) { const c = next[Math.min(i, next.length - 1)]; c.splice(Math.min(at, c.length), 0, id); } }));
    others[layoutName] = next;
  }
  if (Object.keys(others).length) pageLayouts[page] = others; else delete pageLayouts[page];
  return {pageLayouts};
}

/** Blocks dealt across `n` columns in reading order. */
export const dealBlocks = (ids, n) => Array.from({length: n}, (_, c) => ids.filter((_id, i) => i % n === c));
/** Columns filled up with empty ones to drag into. */
export const padColumns = (cols, n) => [...cols, ...Array.from({length: Math.max(0, n - cols.length)}, () => [])];
/** Does this layout stack a page in one list, top to bottom? */
export const isStacked = layoutName => layoutName === 'portrait' || layoutName === 'phone';
