// Keeping a display on the PG Dash that Home Assistant has installed (item 14).
// Two things put an old version on screen:
//  1. Two dashboard resources load PG Dash (say an old /local/pg-dash-next.js beside the Marketplace's /hacsfiles copy). Both
//     load, the first to finish defines the card and the other is ignored, so which version shows changes from load to load.
//     Refreshing can't fix that: the old file is still on disk. Alerts names the extra resource so it can be removed.
//  2. A copy kept on the device (the browser's cache, or the service worker's) outlives an update. When PG Dash's update entity
//     says a newer version is installed, the display refreshes its copies and reloads once, at a quiet moment.

export const cleanVersion = v => String(v ?? '').trim().replace(/^v/i, '');

/** < 0 when a is older than b. Missing parts count as 0; anything after a "-" is ignored. */
export function compareVersions(a, b) {
  const parts = v => cleanVersion(v).split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

const PG_DASH = /pg[\s_-]*dash[\s_-]*\(?\s*next/i;

/** The version of PG Dash Home Assistant has installed, from its update entity (the Marketplace's), or null. */
export function installedVersion(states) {
  for (const [id, s] of Object.entries(states || {})) {
    if (!id.startsWith('update.')) continue;
    const a = s?.attributes || {};
    if (PG_DASH.test(`${id} ${a.title || ''} ${a.friendly_name || ''}`) && a.installed_version) return cleanVersion(a.installed_version);
  }
  return null;
}

/** The dashboard resources that load PG Dash, from lovelace/resources. */
export const pgDashResources = list => (list || []).filter(r => /\/pg-dash-next[^/]*\.js(\?|$)/i.test(String(r?.url || '')));

export const HEAL_KEY = 'pg-dash-next:heal';
export const HEAL_GAP = 30 * 60000;   // one automatic reload per installed version in this long: a copy that won't freshen can't loop

/**
 * What to do about the version this display runs.
 * @param {object} d  running (this build), installed (update entity), resources (PG Dash's), last ({to, at} from HEAL_KEY), now
 * @returns {{reload: boolean, issues: object[]}}  issues are repair-shaped, for Alerts
 */
export function healPlan({running, installed, resources = [], last = null, now = Date.now()}) {
  const issues = [];
  if (resources.length > 1) {
    issues.push({domain: 'pg_dash', issue_id: 'two_copies', severity: 'error', page: '/config/lovelace/resources',
      title: 'PG Dash is set up twice', detail: `Remove all but one in Settings → Dashboards → Resources: ${resources.map(r => r.url).join(' · ')}`});
  }
  const old = !!installed && compareVersions(running, installed) < 0;
  const tried = !!last && last.to === installed && now - (last.at || 0) < HEAL_GAP;
  if (old && tried) {
    issues.push({domain: 'pg_dash', issue_id: 'old_copy', severity: 'error', page: '/config/lovelace/resources',
      title: `This display runs PG Dash ${cleanVersion(running)}`, detail: `Home Assistant has ${installed}. Refreshing didn't help, so an older copy is still being loaded.`});
  }
  return {reload: old && !tried, issues};
}

/** The absolute addresses to refresh before reloading: every PG Dash resource, and the copy that's running. */
export function healUrls(resources, running, origin) {
  const urls = new Set();
  for (const r of resources || []) { try { urls.add(new URL(r.url, `${origin}/`).href); } catch { /* not an address */ } }
  if (running) urls.add(running);
  return [...urls];
}
