// The logo's own curves, flattened to points, for the last picture of the film: logga.json
import { readFileSync, writeFileSync } from 'node:fs'; import { logoBox, logoLetters } from '../../../apps/learner/src/design/logo.ts';
const mark = JSON.parse(readFileSync(new URL('marke.json', import.meta.url), 'utf8'));
function flat(d, n = 14) { const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g); const out = []; let i = 0, c = '', x = 0, y = 0, sx = 0, sy = 0, cur = null, px = 0, py = 0; const num = () => Number(t[i++]);
  while (i < t.length) { if (/[a-zA-Z]/.test(t[i])) c = t[i++]; const r = c === c.toLowerCase() && c !== 'z'; const ox = r ? x : 0, oy = r ? y : 0;
    switch (c.toUpperCase()) { case 'M': x = num() + ox; y = num() + oy; sx = x; sy = y; cur = [[x, y]]; out.push(cur); c = r ? 'l' : 'L'; break; case 'L': x = num() + ox; y = num() + oy; cur.push([x, y]); break; case 'H': x = num() + ox; cur.push([x, y]); break; case 'V': y = num() + oy; cur.push([x, y]); break;
      case 'C': { const a = [num() + ox, num() + oy, num() + ox, num() + oy, num() + ox, num() + oy]; for (let k = 1; k <= n; k++) { const q = k / n, p = 1 - q; cur.push([p ** 3 * x + 3 * p * p * q * a[0] + 3 * p * q * q * a[2] + q ** 3 * a[4], p ** 3 * y + 3 * p * p * q * a[1] + 3 * p * q * q * a[3] + q ** 3 * a[5]]); } px = a[2]; py = a[3]; x = a[4]; y = a[5]; break; }
      case 'Q': { const a = [num() + ox, num() + oy, num() + ox, num() + oy]; for (let k = 1; k <= n; k++) { const q = k / n, p = 1 - q; cur.push([p * p * x + 2 * p * q * a[0] + q * q * a[2], p * p * y + 2 * p * q * a[1] + q * q * a[3]]); } x = a[2]; y = a[3]; break; }
      case 'Z': x = sx; y = sy; break; default: throw new Error(c + ' in ' + d.slice(0, 40)); } }
  return out.filter((l) => l.length > 2); }
const j = { box: logoBox, mark: Object.fromEntries(Object.entries(mark).map(([k, d]) => [k, flat(d, 40)])), letters: logoLetters.map((l) => ({ letter: l.letter, word: l.word, loops: flat(l.outline) })) };
writeFileSync(new URL('logga.json', import.meta.url), JSON.stringify(j)); console.log(JSON.stringify(j.box), j.letters.map((l) => l.letter + l.loops.length).join(' '), Object.entries(j.mark).map(([k, l]) => k + l.length).join(' '));
