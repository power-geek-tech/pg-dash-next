// Picks a layout from the card's own size (not the browser's), so it works in kiosk WebViews,
// Echo Shows and rotated tablets.

export const LAYOUTS = ['wide', 'compact', 'mini', 'portrait', 'phone'];

/**
 * @param {number} w CSS px width of the card  @param {number} h CSS px height
 * @param {string|null} [deviceType] from the device profile: a phone held upright keeps the phone layout on a wider screen
 * (large phones, folding phones, small display-size settings), up to 720 px
 */
export function autoLayout(w, h, deviceType = null) {
  if (!(w > 0 && h > 0)) return 'wide';
  if (w < h) return w < (deviceType === 'phone' ? 720 : 560) ? 'phone' : 'portrait';
  if (h < 560) return 'mini';           // Echo Show 5 / Show 8 at 1.5× density
  if (h < 700 || w < 1100) return 'compact';
  return 'wide';                         // 1280×800 tablets and larger
}

/**
 * Resolves the layout for a display profile. `scale` is the automatic enlargement for high-resolution computers (uiScale in
 * device.js); the layout's `zoom` is that scale (1 everywhere else). Dashboard scaling by hand was removed in 3.1.1.
 */
export function resolveLayout({width, height, layout = 'auto', deviceType = null, scale = 1}) {
  const z = scale;
  const w = width / z, h = height / z;
  const name = LAYOUTS.includes(layout) ? layout : autoLayout(w, h, deviceType);
  return {name, width: Math.round(w), height: Math.round(h), zoom: z, tiny: name === 'mini' && h < 400};
}
