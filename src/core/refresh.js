// Refresh Dashboard: makes sure the next load gets PG Dash from Home Assistant, not from a copy kept on the device.
// Home Assistant lets browsers keep files in /local for a month without asking again, and its service worker (on https, and in
// kiosk apps that count the address as secure) keeps its own copy for a day. A plain reload goes through both, so a build
// replaced under the same name wouldn't show.

/** Where this script was loaded from, out of an error's stack: the one way that works for modules and plain scripts alike. */
export function scriptUrlOf(stack) {
  return String(stack || '').match(/(https?:\/\/[^\s()]+?\.js(?:\?[^\s():]*)?)(?::\d+)+/)?.[1] || null;
}

/**
 * Replaces the stored copies of the script with a fresh one. → false when Home Assistant doesn't answer: reloading then would
 * swap a working page for the browser's error page. Anything else that goes wrong still allows the reload.
 * @param {object} d  url (the script), origin (the page's), fetch, caches (undefined outside secure pages), wait (ms before giving up)
 */
export async function freshenScript({url, origin, fetch, caches, wait = 8000}) {
  const limit = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), wait))]);
  const own = !!url && url.startsWith(`${origin}/`);
  // HEAD isn't answered by the service worker, so this is Home Assistant itself. Any answer will do.
  try { await limit(fetch(own ? url : `${origin}/`, {method: 'HEAD', cache: 'no-store'})); } catch { return false; }
  if (!own) return true;
  try { for (const name of (await caches?.keys()) || []) await (await caches.open(name)).delete(url); } catch { /* no access: the next step still helps */ }
  // 'reload' goes to the server and stores the answer, which is what the page then loads.
  try { await limit(fetch(url, {cache: 'reload', credentials: 'same-origin'}).then(r => r.blob())); } catch { /* the reload asks again */ }
  return true;
}
