// A third-party integration's two links (4.1.0), the same everywhere in Settings: its GitHub page and its Marketplace entry (My Home
// Assistant opens the user's own Home Assistant on it). Shown whether it's installed or not. No DOM here beyond the markup.
import {icon} from './icons.js';
import {esc} from './html.js';

const integLink = (href, ic, label) => `<a class="chip" href="${esc(href)}" target="_blank" rel="noopener">${icon(ic)}${label}</a>`;
export const integrationRow = (name, repo, hacs, note = '') => `<div class="set-row inline pgs-integ" data-key="integ-${name.toLowerCase().replace(/[^a-z]+/g, '-')}"><div><b>${esc(name)}</b>${note ? `<span>${note}</span>` : ''}</div><span class="row-chips">${integLink(repo, 'github', 'GitHub')}${integLink(hacs, 'hass', 'Open in Marketplace')}</span></div>`;
