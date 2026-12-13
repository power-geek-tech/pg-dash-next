// The Synthwave theme's background: a dusk sky, a striped sun behind hills and a neon grid running toward you.
// Two canvases. The picture (sky, sun, hills, floor and the grid's fixed lines) is drawn once per size; only the grid's
// crossing lines move, on a canvas the size of the floor, about 24 times a second. With nothing allowed to move it's one still
// picture. A canvas rather than a grid tilted in 3D with CSS, which needs more graphics memory than small displays have.

const HORIZON = 0.6, SQUARE_MS = 2600, FRAME_MS = 40, NEAR = 3;
const STARS = [[.06, .3], [.12, .12], [.22, .22], [.31, .07], [.38, .27], [.47, .13], [.58, .2], [.67, .33], [.74, .08], [.83, .26], [.9, .14], [.96, .35]];
const HILLS = [.5, .25, .62, .2, .55, .4, .72, .78, .7, .48, .66, .22, .58, .3, .5];

/** Where the grid's crossing lines are, `phase` (0–1) of a square nearer: [distance below the horizon 0–1, thickness 0–1], nearest first. */
export function gridLines(phase, near = NEAR) {
  const out = [];
  for (let z = near - phase; out.length < 40; z++) {
    const y = near / z;
    if (y <= 1.02) out.push([y, y]);
    if (near / z - near / (z + 1) < 0.006) break;
  }
  return out;
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}

function drawPicture(ctx, w, h) {
  const top = Math.round(h * HORIZON), u = Math.min(w, h) / 100, deep = h - top, mid = w / 2;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, top, [[0, '#0b0220'], [.45, '#220a4d'], [.75, '#5a1878'], [.92, '#b52a7c'], [1, '#ff7a59']]);
  ctx.fillRect(0, 0, w, top);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (const [x, y] of STARS) ctx.fillRect(x * w, y * h, Math.max(1.5, .35 * u), Math.max(1.5, .35 * u));
  // the sun: a disc with gaps that widen toward the horizon
  const r = 24 * u, cy = top - 12 * u;
  ctx.save();
  ctx.beginPath(); ctx.arc(mid, cy, r, 0, 2 * Math.PI); ctx.clip();
  ctx.fillStyle = gradient(ctx, 0, cy - r, 0, cy + r, [[0, '#fff08a'], [.35, '#ffb347'], [.65, '#ff5f86'], [1, '#d41f84']]);
  let y = cy - r, band = r;
  for (let i = 0; i < 6; i++) { ctx.fillRect(mid - r, y, 2 * r, band); y += band + (1 + i * .55) * u; band = Math.max(1.5 * u, 4.6 * u - i * .6 * u); }
  ctx.restore();
  ctx.fillStyle = '#1b0838';
  ctx.beginPath(); ctx.moveTo(0, top + 1);
  HILLS.forEach((v, i) => ctx.lineTo(i / (HILLS.length - 1) * w, top - (1 - v) * 11 * u));
  ctx.lineTo(w, top + 1); ctx.fill();
  // the floor, and its lines toward you: thin wedges, wider up close
  ctx.fillStyle = gradient(ctx, 0, top, 0, h, [[0, '#3a0f56'], [.3, '#1a0536'], [1, '#12002b']]);
  ctx.fillRect(0, top, w, deep);
  ctx.fillStyle = 'rgba(255,56,170,.75)';
  const square = 17 * u, reach = Math.ceil(mid / square * 9);
  for (let k = -reach; k <= reach; k++) { const x = mid + k * square; ctx.beginPath(); ctx.moveTo(mid + k * square / 10, top); ctx.lineTo(x + .3 * u, h); ctx.lineTo(x - .3 * u, h); ctx.fill(); }
  ctx.fillStyle = '#ff6fae';
  ctx.fillRect(0, top, w, Math.max(1.5, .3 * u));
}

function drawGrid(ctx, w, deep, u, phase) {
  ctx.clearRect(0, 0, w, deep);
  ctx.fillStyle = 'rgba(255,56,170,.75)';
  for (const [y, t] of gridLines(phase)) { const thick = Math.max(.75, .6 * u * t); ctx.fillRect(0, y * deep - thick / 2, w, thick); }
}

/**
 * Draws the scene in `host`. `moves()` is asked before every frame: once it says no, the grid stops where it is and no more
 * frames are requested until sync() is called. sync() also redraws after a change of size.
 */
export function createScene(host, moves) {
  const doc = host.ownerDocument, pic = doc.createElement('canvas'), grid = doc.createElement('canvas');
  pic.className = 'scene'; grid.className = 'scene grid';
  host.append(pic, grid);
  let w = 0, h = 0, raf = 0, last = 0, phase = 0;
  const gctx = grid.getContext('2d');
  const paint = () => drawGrid(gctx, w, grid.height, Math.min(w, h) / 100, phase);
  const frame = t => {
    raf = 0;
    if (!moves()) return;
    raf = requestAnimationFrame(frame);
    const dt = t - last;
    if (dt < FRAME_MS) return;
    last = t;
    phase = (phase + Math.min(dt, 200) / SQUARE_MS) % 1;   // after a pause it carries on from where it stopped
    paint();
  };
  return {
    sync() {
      const nw = host.clientWidth, nh = host.clientHeight;
      if (!nw || !nh) return;
      if (nw !== w || nh !== h) {
        w = pic.width = grid.width = nw; h = pic.height = nh;
        grid.height = nh - Math.round(nh * HORIZON);
        drawPicture(pic.getContext('2d'), w, h);
        paint();
      }
      if (!raf && moves()) raf = requestAnimationFrame(frame);
    },
    remove() { cancelAnimationFrame(raf); raf = 0; pic.remove(); grid.remove(); },
  };
}
