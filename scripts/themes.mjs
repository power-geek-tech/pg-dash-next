// Theme files (item 7C, docs/THEME-FILES.md): each themes/<id>/theme.css becomes {id, version, css}, with every picture it names
// by a plain file name (url(lights.svg)) inlined as a data: address (its own parentheses escaped, so the only url( left is the data: one). Comments go. Anything else in url(), and @import, is refused.
import fs from 'node:fs';
import path from 'node:path';

const TYPES = {svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg', avif: 'image/avif'};

/** One theme's CSS, ready to ship. Throws on anything a theme file mustn't hold. */
export function themeCss(dir) {
  const id = path.basename(dir), css = fs.readFileSync(path.join(dir, 'theme.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@import/i.test(css)) throw new Error(`themes/${id}: no @import`);
  const used = new Map();
  const out = css.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (_, q, name) => {
    if (!/^[\w.-]+$/.test(name) || !TYPES[name.split('.').pop()]) throw new Error(`themes/${id}: url(${name}) must name a picture in the theme's folder`);
    if (!used.has(name)) {
      const file = fs.readFileSync(path.join(dir, name)), ext = name.split('.').pop();
      used.set(name, ext === 'svg' ? `"data:image/svg+xml,${encodeURIComponent(file.toString('utf8').trim()).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%22/g, "'").replace(/\(/g, '%28').replace(/\)/g, '%29')}"`
        : `"data:${TYPES[ext]};base64,${file.toString('base64')}"`);
    }
    return `url(${used.get(name)})`;
  });
  return out.replace(/\n\s*/g, '\n').trim();
}

/** Every theme under `root`, sorted by id. */
export function buildThemes(root, version) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name).sort()
    .map(id => ({id, version, css: themeCss(path.join(root, id))}));
}
