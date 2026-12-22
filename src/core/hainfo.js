/**
 * Settings → About's Home Assistant card: versions and where Home Assistant lives, from the Supervisor's API (admins
 * only; it refuses anyone else) and Home Assistant's own URL settings. Installs without a Supervisor (Container, Core)
 * answer with an error, so they show only Core and the address from the URL.
 */
export const HA_INFO_MESSAGES = {
  info: {type: 'supervisor/api', endpoint: '/info', method: 'get'},
  net: {type: 'supervisor/api', endpoint: '/network/info', method: 'get'},
  url: {type: 'network/url'},
};

/** The host part of a URL, or '' if it isn't one. */
const hostOf = u => { try { return new URL(u).hostname; } catch { return ''; } };

/** IPv4 addresses of the connected interfaces, primary first, without their prefix length. */
export function haAddresses(net) {
  const ifs = (net?.interfaces || []).filter(i => i.enabled !== false && i.connected !== false).sort((a, b) => (b.primary ? 1 : 0) - (a.primary ? 1 : 0));
  return [...new Set(ifs.flatMap(i => i.ipv4?.address || []).map(a => String(a).split('/')[0]).filter(Boolean))];
}

/** The rows of the card, as [label, value]. `core`: hass.config.version. `res`: answers to HA_INFO_MESSAGES, null where refused. */
export function haInfoRows(core, res = {}) {
  const {info, net, url} = res || {}, ips = haAddresses(net), urlHost = hostOf(url?.internal);
  return [
    ['Core', core || info?.homeassistant || 'Unknown'],
    ...(info?.supervisor ? [['Supervisor', info.supervisor]] : []),
    ...(info?.operating_system ? [['Operating system', info.operating_system]] : []),
    ...(info?.hostname ? [['Host name', info.hostname]] : []),
    ...(ips.length ? [[ips.length > 1 ? 'IP addresses' : 'IP address', ips.join(', ')]] : urlHost ? [['Address', urlHost]] : []),
    ...(info?.channel ? [['Update channel', info.channel[0].toUpperCase() + info.channel.slice(1)]] : []),
  ];
}
