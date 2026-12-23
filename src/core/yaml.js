// A small YAML reader for Lovelace card configs (3.1.0, item 83), since PG Dash has no dependencies and Home Assistant gives cards no
// parser. It reads what card configs use: maps, lists (also at their key's indent), plain, quoted and numeric scalars, true/false/null,
// one-line or multi-line [a, b] and {a: b}, | and > blocks, and comments. JSON works too. Anchors, aliases, tags and documents don't:
// they give an error with the line, as anything else it can't read does.

const Y_NUM = /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;
const Y_KEY = /^("(?:[^"\\]|\\.)*"|'(?:[^']|'')*'|[^\s#'"{[\]},&*!|>%@`-][^#]*?|-[^\s#][^#]*?)\s*:(?:\s+|$)(.*)$/;

class YamlError extends Error {
  constructor(message, line) { super(message); this.line = line; }
}

/** A plain scalar as YAML 1.2's core schema reads it. */
function yPlain(s) {
  if (s === '' || s === '~' || /^(null|Null|NULL)$/.test(s)) return null;
  if (/^(true|True|TRUE)$/.test(s)) return true;
  if (/^(false|False|FALSE)$/.test(s)) return false;
  if (Y_NUM.test(s)) return Number(s);
  if (/^0x[0-9a-fA-F]+$/.test(s)) return parseInt(s, 16);
  return s;
}

/** Cuts a comment off the end of a line: a # after a space, outside quotes. */
function yUncomment(s) {
  let q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; continue; }
    if ((c === '"' || c === "'") && (i === 0 || /[\s[{,:]/.test(s[i - 1]))) q = c;
    else if (c === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i).trimEnd();
  }
  return s.trimEnd();
}

function yUnquote(s, line) {
  if (s[0] === "'") {
    if (!/^'(?:[^']|'')*'$/.test(s)) throw new YamlError('A quote isn’t closed', line);
    return s.slice(1, -1).replace(/''/g, "'");
  }
  if (!/^"(?:[^"\\]|\\.)*"$/.test(s)) throw new YamlError('A quote isn’t closed', line);
  try { return JSON.parse(s.replace(/\\(?!["\\/bfnrtu])/g, '\\\\').replace(/\t/g, '\\t')); } catch { throw new YamlError('A quoted text has a broken \\ escape', line); }
}

/** One value on a line: quoted, flow ([..] or {..}) or plain. */
function yScalar(s, line) {
  if (!s) return null;
  if (/^[&*!]/.test(s)) throw new YamlError('Anchors (&), aliases (*) and tags (!) aren’t supported', line);
  if (s[0] === '"' || s[0] === "'") return yUnquote(s, line);
  if (s[0] === '[' || s[0] === '{') return yFlow(s, line);
  return yPlain(s);
}

/** [a, b] and {a: b, c: [d]}, nested. */
function yFlow(src, line) {
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
  const fail = msg => { throw new YamlError(msg, line); };
  const str = () => {
    const q = src[i], start = i++;
    for (; i < src.length; i++) {
      if (q === '"' && src[i] === '\\') { i++; continue; }
      if (src[i] === q) { if (q === "'" && src[i + 1] === "'") { i++; continue; } break; }
    }
    if (i >= src.length) fail('A quote isn’t closed');
    return yUnquote(src.slice(start, ++i), line);
  };
  const word = stop => { const start = i; while (i < src.length && !stop.test(src[i]) && !(src[i] === ':' && /[\s,\]}]/.test(src[i + 1] || ' '))) i++; return src.slice(start, i).trim(); };
  const value = () => {
    ws();
    if (src[i] === '[') {
      i++; const out = [];
      for (;;) { ws(); if (src[i] === ']') { i++; return out; } out.push(value()); ws(); if (src[i] === ',') i++; else if (src[i] !== ']') fail('A list in [ ] isn’t closed'); }
    }
    if (src[i] === '{') {
      i++; const out = {};
      for (;;) {
        ws(); if (src[i] === '}') { i++; return out; }
        const k = src[i] === '"' || src[i] === "'" ? str() : word(/[,}]/);
        ws(); if (src[i] !== ':') fail('A map in { } needs key: value');
        i++; out[k] = value(); ws();
        if (src[i] === ',') i++; else if (src[i] !== '}') fail('A map in { } isn’t closed');
      }
    }
    if (src[i] === '"' || src[i] === "'") return str();
    if (i >= src.length) fail('Something is missing at the end of the line');
    return yPlain(word(/[,\]}]/));
  };
  const v = value(); ws();
  if (i < src.length) fail('There’s more after a closing bracket');
  return v;
}

/** Reads YAML (or JSON) into a value; throws a YamlError with the 1-based line where it went wrong. */
export function parseYaml(text) {
  const src = String(text ?? '').replace(/\r\n?/g, '\n');
  const t = src.trim();
  if (t[0] === '{' || t[0] === '[') { try { return JSON.parse(t); } catch { /* flow YAML, read below */ } }
  const raw = src.split('\n');
  let at = 0;
  const lineOf = k => k + 1;
  const indentOf = s => s.length - s.trimStart().length;
  const blank = s => !s.trim() || s.trim()[0] === '#';
  // The next line that holds something, as {k, ind, text}; a virtual line (the rest of a "- key: v") wins while set.
  let virtual = null;
  const peek = () => {
    if (virtual) return virtual;
    while (at < raw.length && blank(raw[at])) at++;
    if (at >= raw.length) return null;
    const s = raw[at];
    if (/^\s*\t/.test(s)) throw new YamlError('Use spaces to indent, not tabs', lineOf(at));
    if (/^(---|\.\.\.)(\s|$)/.test(s)) { if (at === 0 || raw.slice(0, at).every(blank)) { at++; return peek(); } throw new YamlError('Only one card at a time: there’s a second --- document', lineOf(at)); }
    return {k: at, ind: indentOf(s), text: yUncomment(s.trim())};
  };
  const take = () => { if (virtual) virtual = null; else at++; };
  const isItem = l => l.text === '-' || l.text.startsWith('- ');

  // A | or > block: every line after this one more indented than `ind`, blank ones included.
  const blockScalar = (head, ind, k) => {
    const m = /^([|>])([-+]?)\s*$/.exec(head);
    if (!m) throw new YamlError('A | or > block takes nothing after it on its line', lineOf(k));
    const lines = [];
    while (at < raw.length && (!raw[at].trim() || indentOf(raw[at]) > ind)) lines.push(raw[at++]);
    while (lines.length && !lines[lines.length - 1].trim() && m[2] !== '+') lines.pop();
    const pad = Math.min(...lines.filter(s => s.trim()).map(indentOf), Infinity);
    const body = lines.map(s => s.slice(Number.isFinite(pad) ? pad : 0));
    const out = m[1] === '|' ? body.join('\n') : body.reduce((acc, s, n) => (n === 0 ? s : acc + (!s.trim() || !body[n - 1].trim() ? '\n' : ' ') + s), '').replace(/\n /g, '\n');
    return m[2] === '-' ? out : `${out}\n`;
  };

  // A value after "key:" or "- ": a block scalar, a flow that may go on over the next lines, or a scalar.
  const inline = (rest, ind, k) => {
    if (rest[0] === '|' || rest[0] === '>') return blockScalar(rest, ind, k);
    if ((rest[0] === '[' || rest[0] === '{') && !yBalanced(rest)) {
      let s = rest;
      while (at < raw.length && !yBalanced(s)) s += ` ${yUncomment(raw[at++].trim())}`;
      return yFlow(s, lineOf(k));
    }
    return yScalar(rest, lineOf(k));
  };

  const block = ind => { const l = peek(); return isItem(l) ? seq(l.ind) : map(l.ind); };

  // What follows "key:" with nothing after it: a deeper block, a list at the key's own indent, or nothing.
  const under = ind => {
    const n = peek();
    if (n && n.ind > ind) return block(n.ind);
    if (n && n.ind === ind && isItem(n)) return seq(ind);
    return null;
  };

  function map(ind) {
    const out = {};
    for (let l = peek(); l && l.ind === ind && !isItem(l); l = peek()) {
      if (/^[&*!]/.test(l.text)) throw new YamlError('Anchors (&), aliases (*) and tags (!) aren’t supported', lineOf(l.k));
      const m = Y_KEY.exec(l.text);
      if (!m) throw new YamlError(l.text.includes(':') ? 'A key needs a space after its colon' : 'Expected key: value here', lineOf(l.k));
      const key = m[1][0] === '"' || m[1][0] === "'" ? yUnquote(m[1], lineOf(l.k)) : m[1].trim();
      take();
      const rest = m[2].trim();
      if (/^[&*!]/.test(rest)) throw new YamlError('Anchors (&), aliases (*) and tags (!) aren’t supported', lineOf(l.k));
      out[key] = rest ? inline(rest, ind, l.k) : under(ind);
    }
    const n = peek();
    if (n && n.ind > ind) throw new YamlError('This line is indented more than the one above it', lineOf(n.k));
    return out;
  }

  function seq(ind) {
    const out = [];
    for (let l = peek(); l && l.ind === ind && isItem(l); l = peek()) {
      const rest = l.text.slice(1).trimStart(), inner = ind + (l.text.length - rest.length);
      take();
      if (!rest) { const n = peek(); out.push(n && n.ind > ind ? block(n.ind) : null); continue; }
      if (isItem({text: rest}) || (Y_KEY.test(rest) && rest[0] !== '[' && rest[0] !== '{')) {
        virtual = {k: l.k, ind: inner, text: rest};
        out.push(isItem(virtual) ? seq(inner) : map(inner));
        continue;
      }
      out.push(inline(rest, ind, l.k));
    }
    const n = peek();
    if (n && n.ind > ind) throw new YamlError('This line is indented more than the one above it', lineOf(n.k));
    return out;
  }

  const first = peek();
  if (!first) return null;
  if (first.ind > 0 && !isItem(first) && !Y_KEY.test(first.text)) return yScalar(first.text, lineOf(first.k));
  const v = isItem(first) || Y_KEY.test(first.text) ? block(first.ind) : (take(), yScalar(first.text, lineOf(first.k)));
  const left = peek();
  if (left) throw new YamlError(left.ind < first.ind ? 'This line is indented less than the first line' : 'Expected key: value here', lineOf(left.k));
  return v;
}

/** Are the brackets in a flow value closed (outside quotes)? */
function yBalanced(s) {
  let d = 0, q = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '[' || c === '{') d++;
    else if (c === ']' || c === '}') d--;
  }
  return d <= 0 && !q;
}

/** {value} or {error, line}: for the editor, which shows the line. */
export function readYaml(text) {
  try { return {value: parseYaml(text)}; } catch (err) {
    if (err instanceof YamlError) return {error: err.message, line: err.line};
    return {error: String(err?.message || err), line: null};
  }
}

// Writing (3.1.0, item 86): a card's config from a dashboard, as YAML the reader above reads back the same. Block style, two spaces,
// list items at their key's indent as Home Assistant's code editor writes them; strings quoted only when they'd read as something else.
const YW_SAFE = /^[^\s#'"{[\]},&*!|>%@`?:-][^#]*$/;

function ywScalar(v) {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'boolean') return String(v);
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'null';
  const s = String(v);
  const plain = s === s.trim() && s !== '' && YW_SAFE.test(s) && !/:\s|:$|\s#/.test(s) && yPlain(s) === s && !s.includes('\n');
  return plain ? s : JSON.stringify(s);
}

function ywKey(k) {
  return /^[A-Za-z_][\w.-]*$/.test(k) && yPlain(k) === k ? k : JSON.stringify(k);
}

function ywLines(v, ind) {
  const pad = ' '.repeat(ind);
  if (Array.isArray(v)) {
    if (!v.length) return null;
    return v.map(x => {
      if (x && typeof x === 'object' && (Array.isArray(x) ? x.length : Object.keys(x).length)) {
        const inner = ywLines(x, ind + 2);
        return `${pad}- ${inner.slice(ind + 2)}`;
      }
      return `${pad}- ${ywInline(x)}`;
    }).join('\n');
  }
  const keys = Object.keys(v);
  if (!keys.length) return null;
  return keys.map(k => {
    const x = v[k];
    if (x && typeof x === 'object') {
      const inner = ywLines(x, Array.isArray(x) ? ind : ind + 2);
      return inner == null ? `${pad}${ywKey(k)}: ${Array.isArray(x) ? '[]' : '{}'}` : `${pad}${ywKey(k)}:\n${inner}`;
    }
    if (typeof x === 'string' && x.includes('\n')) {
      const body = x.replace(/\n$/, '').split('\n').map(l => (l ? `${pad}  ${l}` : '')).join('\n');
      return /^\s/.test(x) ? `${pad}${ywKey(k)}: ${ywScalar(x)}` : `${pad}${ywKey(k)}: |${x.endsWith('\n') ? '' : '-'}\n${body}`;
    }
    return `${pad}${ywKey(k)}: ${ywScalar(x)}`;
  }).join('\n');
}

const ywInline = x => (Array.isArray(x) ? '[]' : x && typeof x === 'object' ? '{}' : ywScalar(x));

/** A config as YAML text, ending in a newline. */
export function writeYaml(v) {
  if (!v || typeof v !== 'object') return `${ywScalar(v)}\n`;
  return `${ywLines(v, 0) ?? (Array.isArray(v) ? '[]' : '{}')}\n`;
}
