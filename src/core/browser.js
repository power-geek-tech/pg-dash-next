// Which browser engine a display runs, shown in Settings → About to help with troubleshooting.
//
// PG Dash has no minimum browser version. Wall displays often run older, lower-powered devices and
// WebViews, so favor broadly supported JavaScript and CSS, check browser support before adopting newer
// features or dependencies, and flag significant compatibility tradeoffs when they come up.

/**
 * @param {string} ua            navigator.userAgent
 * @param {{brands?: {brand: string, version: string}[]}} [uaData]  navigator.userAgentData, where offered
 * @returns {{name: string, version: number|null}}
 */
export function browserInfo(ua = '', uaData = null) {
  const brands = uaData?.brands || [];
  const brand = n => brands.find(b => b.brand === n);
  const webview = brand('Android WebView') || (/; wv\)/.test(ua) && /Chrome\/\d/.test(ua) ? {version: ua.match(/Chrome\/(\d+)/)[1]} : null);
  const chromium = brand('Chromium') || brand('Google Chrome') || brand('Microsoft Edge');
  const m = ua.match(/(?:Chrome|CriOS)\/(\d+)/);
  const version = Number(webview?.version || chromium?.version || (m && !/Firefox|FxiOS/.test(ua) ? m[1] : 0)) || null;
  // Apps on iPhone and iPad (the Companion app) show pages in iOS's own web view, which has no version but the system's.
  const ios = ua.match(/(?:iPhone|iPad|iPod).*? OS (\d+)_/);
  const safari = ua.match(/Version\/(\d+).*Safari\//);
  if (ios && !version && !/FxiOS/.test(ua)) return safari ? {name: 'Safari', version: +safari[1]} : {name: 'iOS WebView', version: +ios[1]};
  if (!version && !safari && /Macintosh/.test(ua) && /AppleWebKit/.test(ua)) return {name: 'WebKit WebView', version: null};
  const name = webview ? 'Android WebView' : /Edg\//.test(ua) ? 'Edge' : version ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Unknown browser';
  return {name, version: version || (name === 'Safari' && safari ? +safari[1] : name === 'Firefox' ? +ua.match(/Firefox\/(\d+)/)[1] || null : null)};
}
