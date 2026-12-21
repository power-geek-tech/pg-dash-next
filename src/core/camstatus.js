// The live camera popup's status (2.43.0): what the badge says, from what's really happening. Nothing here is simulated:
// the camera's state in Home Assistant, this display's link to Home Assistant, and the frames the player has shown.

/** How long without a new frame before a playing stream counts as stalled, and how long to wait for a first frame. */
export const CAM_STALL_MS = 4000, CAM_START_MS = 20000;

/**
 * `e`: the camera entity (available, picture); `link`: false when this display has lost Home Assistant (or the network);
 * `w`: the popup's watch: {start, frame (time of the last new frame), failed (the player reported an error)}; `now`.
 * Returns {key, label, detail}; key is one of live, connecting, stalled, nostream, nolink, offline.
 */
export function camStatus(e, link, w, now) {
  if (!e || !e.available) return {key: 'offline', label: 'Offline', detail: 'Home Assistant can’t reach this camera'};
  if (!link) return {key: 'nolink', label: 'No connection', detail: 'This display lost its connection to Home Assistant'};
  if (w.frame && now - w.frame <= CAM_STALL_MS) return {key: 'live', label: 'Live', detail: 'Live video'};
  if (w.failed || (!w.frame && now - w.start > CAM_START_MS)) return {key: 'nostream', label: 'Snapshot', detail: 'Live video isn’t coming through · showing the latest picture'};
  if (w.frame) return {key: 'stalled', label: 'Reconnecting', detail: 'The video stopped · weak signal or the camera is busy'};
  return {key: 'connecting', label: 'Connecting', detail: 'Starting the live video'};
}

/**
 * One look at the player Home Assistant drew inside `host` (through its shadow roots): {frame, failed}. A video counts a
 * frame only when its time moved since the last look (`last` holds that time); a motion-JPEG stream (camera_proxy_stream), once it
 * has drawn. A still picture or poster never counts.
 */
export function probeStream(host, last) {
  let video = null, img = null, alert = false;
  const walk = (n, depth) => {
    if (!n || depth > 14 || video) return;
    for (const c of n.children || []) {
      const t = c.tagName;
      if (t === 'VIDEO') { video = c; return; }
      if (t === 'IMG' && !img && /camera_proxy_stream|mjpeg/i.test(c.src || '')) img = c;   // a still or poster isn't live video
      if (t === 'HA-ALERT' || t === 'HUI-WARNING') alert = true;
      walk(c, depth + 1);
      if (c.shadowRoot) walk(c.shadowRoot, depth + 1);
      if (video) return;
    }
  };
  walk(host, 0);
  if (video) {
    if (video.error) return {frame: false, failed: true};
    const t = video.currentTime, moved = t !== last.time && !video.paused && video.readyState >= 2;
    last.time = t;
    return {frame: moved, failed: false};
  }
  if (img && img.complete && img.naturalWidth > 0) return {frame: true, failed: false};
  return {frame: false, failed: alert};
}
