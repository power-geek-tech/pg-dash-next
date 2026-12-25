// Zero-dependency bundler for PG Dash (Next).
// Follows `import {a, b} from './x.js'` from src/index.js, orders modules so dependencies come first,
// strips import/export syntax and wraps everything in one IIFE: dist/pg-dash-next.js (one file, as the Marketplace expects).
// Rules for src/: relative named imports only, no default exports, no `export {…}` lists,
// and top-level names must be unique across modules (checked below).
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {buildThemes} from './themes.mjs';
import {leanCode} from './lean.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const entry = path.join(root, 'src/index.js');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const IMPORT = /^import\s*\{[^}]*\}\s*from\s*'(\.{1,2}\/[^']+)';?\s*$/gm;
const DECL = /^(?:export\s+)?(?:const|let|class|function|async\s+function)\s+([A-Za-z_$][\w$]*)/gm;

const order = [], seen = new Set();
function visit(file, trail = []) {
  if (seen.has(file)) return;
  if (trail.includes(file)) throw new Error(`Import cycle: ${[...trail, file].map(f => path.relative(root, f)).join(' → ')}`);
  const code = fs.readFileSync(file, 'utf8');
  if (/^export\s+(default|\{)/m.test(code)) throw new Error(`${path.relative(root, file)}: use named \`export const/function/class\` only`);
  for (const [, rel] of code.matchAll(IMPORT)) visit(path.resolve(path.dirname(file), rel), [...trail, file]);
  seen.add(file);
  order.push({file, code});
}
visit(entry);

const owners = new Map();
for (const {file, code} of order) for (const [, name] of code.matchAll(DECL)) {
  if (owners.has(name)) throw new Error(`Top-level name "${name}" is declared in both ${owners.get(name)} and ${path.relative(root, file)}`);
  owners.set(name, path.relative(root, file));
}

// Each module without its comments, indentation and blank lines (3.1.1, scripts/lean.mjs); its name stays, to find it in the file.
const body = order.map(({file, code}) =>
  `// ── ${path.relative(root, file)}\n` + leanCode(code.replace(IMPORT, '').replace(/^export\s+/gm, '')).trim()).join('\n');
const banner = `// PG Dash (Next) v${pkg.version} · Copyright (c) 2026 Power Geek Technologies · MIT license · https://github.com/power-geek-tech/pg-dash-next\n// "PG Dash" and "Power Geek Technologies" are names of Power Geek Technologies. Copies must keep this notice and the license; forks must use a different name.\n// Built from src/ by scripts/build.mjs, without the comments: read and edit the sources, not this file.\n`;
// ASCII-only output: non-ASCII characters (°, ·, “…”) become \u escapes, so the file is correct whatever charset it's served with.
const ascii = s => s.replace(/[^\x00-\x7f]/g, c => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const out = ascii(`${banner}(() => {\n'use strict';\nconst PG_DASH_VERSION = '${pkg.version}';\n${body}\n})();\n`);

fs.mkdirSync(path.join(root, 'dist'), {recursive: true});
const dest = path.join(root, 'dist/pg-dash-next.js');
fs.writeFileSync(dest, out);
execFileSync(process.execPath, ['--check', dest], {stdio: 'inherit'});
// Themes in their own file (item 7C): themes/<id>/theme.css, with the pictures it names inlined → dist/pg-dash-theme-<id>.json.
fs.rmSync(path.join(root, 'dist/pg-dash-theme-probe.json'), {force: true});   // 2.16.1's Marketplace test, done
const themes = buildThemes(path.join(root, 'themes'), pkg.version);
for (const t of themes) fs.writeFileSync(path.join(root, `dist/pg-dash-theme-${t.id}.json`), JSON.stringify(t) + '\n');
console.log(`Built dist/pg-dash-next.js · v${pkg.version} · ${order.length} modules · ${(out.length / 1024).toFixed(1)} KB`);
for (const t of themes) console.log(`Built dist/pg-dash-theme-${t.id}.json · ${(t.css.length / 1024).toFixed(1)} KB`);
