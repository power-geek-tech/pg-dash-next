// The system's own swipes (item 100): Android's home pill and app switch, iOS's home bar. They start at the screen's bottom edge, and
// Home Assistant's Android app can give the page the touch and then never say the system took it (no pointerup, no pointercancel,
// the page still visible in Recents), so a hold timer would run out and open a menu. A press there starts no hold; a tap still works.

// The bottom strip, in CSS pixels. A Pixel's swipes began in its last 13.
export const GESTURE_STRIP = 24;

// Whether a finger's press starts where the system's swipes do: in the bottom strip, or below a dock that sits at the bottom
// (cards show through the gap between a floating dock and the edge). Mouse and pen presses never count.
export function inGestureStrip({y, height, touch = true, dockBottom = null}) {
  if (!touch || !(height > 0)) return false;
  if (y >= height - GESTURE_STRIP) return true;
  return dockBottom != null && y > dockBottom;
}
