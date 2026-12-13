// Picks a layout from the card's own size (not the browser's), so it works in kiosk WebViews,
// Echo Shows and rotated tablets.

// Dashboard scaling (Settings → Layout → Size) is switched off until its control is redesigned: every display
// renders at 100%. A display's saved `zoom` stays in its profile, unused. `true` brings back the slider and the saved scale.
export const SCALING = false;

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
 * Resolves the layout for a display profile. `zoom` is a percentage (100 = no scaling), ignored while scaling is off. `scale` is the
 * automatic enlargement for high-resolution computers (uiScale in device.js) and always applies.
 */
export function resolveLayout({width, height, layout = 'auto', zoom = 100, scaling = SCALING, deviceType = null, scale = 1}) {
  const z = (scaling ? clampZoom(zoom) / 100 : 1) * scale;
  const w = width / z, h = height / z;
  const name = LAYOUTS.includes(layout) ? layout : autoLayout(w, h, deviceType);
  return {name, width: Math.round(w), height: Math.round(h), zoom: z, tiny: name === 'mini' && h < 400};
}

export function clampZoom(zoom) {
  const n = Number(zoom);
  return Number.isFinite(n) ? Math.min(140, Math.max(70, Math.round(n))) : 100;
}
