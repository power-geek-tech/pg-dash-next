// A third-party integration's two links (4.1.0), the same everywhere in Settings: its GitHub page and its Marketplace entry (My Home
// Assistant opens the user's own Home Assistant on it). Shown whether it's installed or not. No DOM here beyond the markup.
import {icon} from './icons.js';
import {esc} from './html.js';

const integLink = (href, ic, label) => `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener">${icon(ic)}${label}</a>`;
/**
 * `links`: for an integration built into Home Assistant (5.0, item 230: Feedreader), which has no GitHub project or Marketplace entry,
 * its documentation and My Home Assistant's Add integration page take their places, in the same two chips.
 */
export const integrationRow = (name, repo, hacs, note = '', links = null) => `<div class="set-row inline pgs-integ" data-key="integ-${name.toLowerCase().replace(/[^a-z]+/g, '-')}"><div><b>${esc(name)}</b>${note ? `<span>${note}</span>` : ''}</div><span class="row-chips">${integLink(repo, links ? 'info' : 'github', links?.repo || 'GitHub')}${integLink(hacs, 'hass', links?.hacs || 'Open in Marketplace')}</span></div>`;
