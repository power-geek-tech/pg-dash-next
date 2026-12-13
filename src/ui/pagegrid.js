// A page drawn in this display's own arrangement (core/pagelayout.js). Each page describes its blocks:
//   {std: the standard columns, items: {id: {name, icon, sec, weight, px, half, empty}}}
// `sec` is the section it can be hidden from, `weight` its share of the width, `px` the width it keeps beside wider blocks, `half` may
// share a row in a list, and `empty` has nothing to show right now.
import {ownColumns} from '../core/pagelayout.js';

/**
 * The page in its own arrangement, or '' while that's the standard one, which the page draws itself. `draw(ids, last)` returns the
 * markup for blocks that sit together, top to bottom; `cls` is the page's usual grid class.
 */
export function pageGrid(ctx, page, blocks, cls, draw) {
  const own = ownColumns(ctx.p, page, ctx.layout?.name, blocks.std);
  if (!own) return '';
  const item = id => blocks.items[id], cols = own.map(c => c.filter(id => !item(id).empty));
  if (cols.length === 1) {
    const groups = [];
    for (let i = 0, ids = cols[0]; i < ids.length; i++) {
      const last = groups[groups.length - 1];
      if (item(ids[i]).half && ids[i + 1] && item(ids[i + 1]).half) { groups.push({half: true, ids: [ids[i]]}, {half: true, ids: [ids[i + 1]]}); i++; }
      else if (last && !last.half) last.ids.push(ids[i]); else groups.push({ids: [ids[i]]});
    }
    return `<div class="pgrid ${cls}" style="grid-template-columns:repeat(2,minmax(0,1fr))">${groups.map((g, i) => `<div class="pcol${g.half ? '' : ' full'}">${draw(g.ids, i === groups.length - 1)}</div>`).join('')}</div>`;
  }
  const used = cols.filter(c => c.length), narrow = c => c.every(id => item(id).px), some = used.some(c => !narrow(c));
  const width = c => (some && narrow(c) ? `${Math.max(...c.map(id => item(id).px))}px` : `minmax(0,${Math.max(...c.map(id => item(id).weight || 1))}fr)`);
  return `<div class="pgrid ${cls}" style="grid-template-columns:${used.map(width).join(' ')}">${used.map((c, i) => `<div class="pcol">${draw(c, i === used.length - 1)}</div>`).join('')}</div>`;
}

/** Splits blocks into runs of neighbors that share a card; `alone(id)` says which never do. */
export const cardRuns = (ids, alone) => ids.reduce((runs, id) => { const last = runs[runs.length - 1]; if (last && !alone(id) && !alone(last[0])) last.push(id); else runs.push([id]); return runs; }, []);
