import { numbers, num, type } from './engine.js';
export const W = 14, H = 5.5, X0 = 3.9, X1 = 13.7;
let art = null; export const setArt = i => { art = i; };
let fpay = [2, 3]; export const setField = (a, b) => { fpay = [a, b]; };
export let sideOn = false; export const setSide = v => { sideOn = v; };
const WORD = { 2: '2', 3: '3', 4: '4', 5: '5', 6: 'SIX', 8: '8', 9: 'NINE', 10: '10', 11: '11', 12: '12' };
export function zones(mode) {
  const cl = mode === 'crapless', ns = numbers(mode), z = [], add = (key, x, y, w, h, o) => z.push({ key, x, y, w, h, cx: x + w * ((o && o.fx) || .5), cy: y + h * ((o && o.fy) || .5), ...(o || {}) });
  const left = cl ? X0 : X0 + 1.55, w = (X1 - left) / ns.length;
  if (!cl) add('dc', X0, .25, 1.45, 1.85, { fy: .78 });
  ns.forEach((n, i) => { const x = left + i * w; if (!cl) add('lay' + n, x, .25, w, .36, { fx: .84 }); add('buy' + n, x, cl ? .25 : .61, w, cl ? .45 : .36, { fx: .84 }); add('place' + n, x, cl ? .7 : .97, w, cl ? 1.4 : 1.13, { fx: .76, fy: .8 }); });
  add('come', X0, 2.2, X1 - X0, .76, { fx: .8 });
  add('field', X0, 3.04, X1 - X0, cl ? .84 : .68, { fx: .93 });
  if (!cl) add('dp', X0, 3.8, X1 - X0, .38, { fx: .8 });
  add('pass', X0, cl ? 3.96 : 4.26, X1 - X0, cl ? .74 : .58, { fx: .8 });
  const oy = cl ? 4.78 : 4.92, oh = 5.28 - oy;
  if (cl) add('po', X0, oy, X1 - X0, oh, { fx: .8 }); else { add('po', X0 + 4.95, oy, X1 - X0 - 4.95, oh, { fx: .62 }); add('dpo', X0, oy, 4.85, oh, { fx: .8 }); }
  add('any7', .3, .3, 3.3, .46, { fx: .88 });
  [[4, .3, .84], [6, 2, .84], [10, .3, 1.5], [8, 2, 1.5]].forEach(([n, x, y]) => add('hard' + n, x, y, 1.6, .6, { fx: .84 }));
  [['p2', 0], ['p3', 1], ['p11', 2], ['p12', 3]].forEach(([k, i]) => add(k, .3 + i * .835, 2.2, .795, .84, { fy: .72 }));
  [['anycraps', 0], ['ce', 1], ['horn', 2]].forEach(([k, i]) => add(k, .3 + i * 1.115, 3.12, 1.07, .6, { fy: .66 }));
  if (sideOn) { const l = cl ? ['sbSmall', 'sbAll', 'sbTall'] : ['sbSmall', 'sbAll', 'sbTall', 'sbFire'], bw = 2.24 / l.length; l.forEach((k, i) => add(k, 1.4 + i * bw, 3.8, bw - .04, .5, { fy: .78 })); add('moreside', 1.4, 4.98, 1.08, .32); add('hopbox', 2.52, 4.98, 1.08, .32); }
  else add('hopbox', 1.4, 4.98, 2.2, .32);
  return z;
}
/* where chips for a bet sit, including bets that have moved to a number */
export function spot(mode, key, zs) {
  const f = zs.find(z => z.key === key); if (f) return [f.cx, f.cy];
  const t = type(key), n = num(key), b = zs.find(z => z.key === 'place' + n);
  if (t === 'come') return [b.x + b.w * .24, b.y + b.h * .8]; if (t === 'co') return [b.x + b.w * .24, b.y + b.h * .8 - .5];
  const y = .25 + .36; if (t === 'dc') return [b.x + b.w * .2, y]; if (t === 'dco') return [b.x + b.w * .52, y];
  if (t === 'hop') { const z = zs.find(z => z.key === 'hopbox'), a = num(key) / 10 | 0, c = num(key) % 10, i = [...Array(21)].map((_, i) => i).find((i, _, l) => { let j = 0; for (let x = 1; x < 7; x++) for (let y = x; y < 7; y++) { if (j === i && x === a && y === c) return true; j++; } return false; }); return [z.x + .12 + i * (z.w - .24) / 20, z.y + .17]; }
  if (/^(sb|rep)/.test(key)) { const z = zs.find(z => z.key === 'moreside'), i = ['sbDD', 'sbHot', 'sbRide', 'sbSharp', 'rep2', 'rep3', 'rep4', 'rep5', 'rep6', 'rep8', 'rep9', 'rep10', 'rep11', 'rep12'].indexOf(key); return z ? [z.x + .12 + i * (z.w - .24) / 13, z.y + .17] : [1, 4]; }
  return [2, 4.5];
}
export function puck(mode, point, zs) { if (!point) return [X0 + .4, 2.58]; const b = zs.find(z => z.key === 'place' + point); return [b.x + b.w * .22, b.y + .27]; }
export function draw(g, S, mode) { /* S = pixels per unit */
  const cl = mode === 'crapless', ink = '#f6efdc', gold = '#f3c24d', red = '#ff6a55', zs = zones(mode);
  const felt = cl ? ['#114a80', '#092c50'] : ['#0b5c39', '#063a24'];
  const bg = g.createRadialGradient(W * S * .6, H * S * .5, S, W * S * .6, H * S * .5, W * S * .62); bg.addColorStop(0, felt[0]); bg.addColorStop(1, felt[1]); g.fillStyle = bg; g.fillRect(0, 0, W * S, H * S);
  for (let i = 0; i < 90000; i++) { g.fillStyle = i & 1 ? 'rgba(255,255,255,.022)' : 'rgba(0,0,0,.045)'; g.fillRect(Math.random() * W * S, Math.random() * H * S, 2, 2); }
  const text = (s, x, y, size, col, font, sq) => { g.save(); g.translate(x * S, y * S); if (sq) g.scale(sq, 1); g.fillStyle = col || ink; g.font = (font || '700 ') + size * S + 'px "Oswald","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
  const box = (z, col, lw) => { g.strokeStyle = col || 'rgba(246,239,220,.85)'; g.lineWidth = (lw || .022) * S; g.strokeRect(z.x * S, z.y * S, z.w * S, z.h * S); };
  const die = (n, x, y, s) => { g.fillStyle = '#c8142a'; g.beginPath(); g.roundRect((x - s / 2) * S, (y - s / 2) * S, s * S, s * S, s * S * .18); g.fill(); g.fillStyle = '#fff'; const p = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; for (const [a, b] of p) { g.beginPath(); g.arc((x + a * s * .27) * S, (y + b * s * .27) * S, s * .1 * S, 0, 7); g.fill(); } };
  for (const z of zs) {
    const t = type(z.key), n = num(z.key), mx = z.x + z.w / 2, my = z.y + z.h / 2;
    if (z.key === 'pass') { g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(z.x * S, z.y * S, z.w * S, z.h * S); }
    box(z);
    if (t === 'place') { if (cl && (n === 6 || n === 9)) { g.fillStyle = n === 6 ? red : gold; g.fillRect((mx - .17) * S, (z.y + z.h * .42 + .34) * S, .34 * S, .045 * S); } text(cl ? String(n) : WORD[n], z.x + z.w * .5, z.y + z.h * .42, !cl && (n === 6 || n === 9) ? .52 : .72, n === 6 || n === 8 ? red : gold); }
    else if (t === 'buy') text('BUY', z.x + z.w * .32, my, .19, ink, '600 '); else if (t === 'lay') text('LAY', z.x + z.w * .62, my, .17, 'rgba(246,239,220,.75)', '600 ');
    else if (t === 'hard') { die(n / 2, z.x + .32, z.y + .23, .34); die(n / 2, z.x + .72, z.y + .23, .34); text(n === 4 || n === 10 ? '7 to 1' : '9 to 1', z.x + .5, z.y + .52, .13, ink, '600 '); }
  }
  const at = k => zs.find(z => z.key === k), mid = k => { const z = at(k); return [z.x + z.w / 2, z.y + z.h / 2]; };
  if (!cl) { const z = at('dc'); text('DON\'T', z.x + z.w / 2, z.y + .4, .36, red); text('COME', z.x + z.w / 2, z.y + .8, .36, red); text('BAR 12', z.x + z.w / 2, z.y + 1.12, .16, ink, '600 '); }
  text('COME', mid('come')[0] - .4, mid('come')[1], .62, red);
  { const z = at('field'), y = z.y + z.h / 2; text('FIELD', z.x + .85, y, .4, gold); ['2', '3', '4', '9', '10', '11', '12'].forEach((s, i) => { const x = z.x + 2.3 + i * 1.02; text(s, x, y - (i % 6 ? 0 : .08), .42, ink); if (i % 6 === 0) { text(fpay[i ? 1 : 0] === 3 ? 'pays triple' : 'pays double', x, y + .22, .13, gold, '600 '); } }); }
  if (!cl) text('DON\'T PASS BAR 12', mid('dp')[0] - .6, mid('dp')[1] + .01, .27, ink);
  text(cl ? 'PASS LINE' : 'PASS LINE', mid('pass')[0] - .5, mid('pass')[1] + .01, .46, '#fff');
  text(cl ? 'ODDS BEHIND THE LINE' : 'PASS ODDS', at('po').x + at('po').w * .3, mid('po')[1], .2, gold, '600 '); if (!cl) text('DON\'T PASS ODDS', at('dpo').x + at('dpo').w * .36, mid('dpo')[1], .2, gold, '600 ');
  text('ANY 7 · 4 to 1', mid('any7')[0] - .3, mid('any7')[1], .26, red);
  [['p2', [1, 1], '30 to 1'], ['p3', [1, 2], '15 to 1'], ['p11', [5, 6], '15 to 1'], ['p12', [6, 6], '30 to 1']].forEach(([k, d, p]) => { const z = at(k); die(d[0], z.x + .23, z.y + .2, .25); die(d[1], z.x + .56, z.y + .2, .25); text(p, z.x + z.w / 2, z.y + .44, .14, ink, '600 '); });
  [['anycraps', 'CRAPS'], ['ce', 'C and E'], ['horn', 'HORN']].forEach(([k, s]) => text(s, mid(k)[0], at(k).y + .16, .17, ink, '600 '));
  { const z = at('hopbox'); text('HOP BETS', mid('hopbox')[0], mid('hopbox')[1] + .01, sideOn ? .2 : .24, gold); }
  if (sideOn) { text('MORE SIDE BETS', mid('moreside')[0], mid('moreside')[1] + .01, .125, ink, '600 '); [['sbSmall', 'SMALL'], ['sbAll', 'ALL'], ['sbTall', 'TALL'], ['sbFire', 'FIRE']].forEach(([k, s]) => { const z = at(k); if (z) text(s, mid(k)[0], z.y + .1, .15, k === 'sbFire' ? red : gold); }); }
  if (sideOn) { text('PIMP DADDY', 1.93, 4.64, .16, gold); text('CRAPS', 1.93, 4.83, .16, gold); }
  else { text('PIMP DADDY', 2.5, 4.02, .35, gold); text('CRAPS', 1.92, 4.5, .36, gold); }
  if (art) { const h = 1.62, w = h * art.width / art.height; g.imageSmoothingQuality = 'high'; g.drawImage(art, .24 * S, 3.76 * S, w * S, h * S); }
}
export const CHIPS = [[25000, '#0f6f78', '#fff'], [5000, '#8a4a22', '#f2d45c'], [1000, '#d08a1c', '#fff'], [500, '#6d3fae', '#f2d45c'], [100, '#1d1d20', '#e9e2d0'], [25, '#1c7f43', '#fff'], [5, '#b51f2b', '#fff'], [1, '#e9e4d8', '#3b66a8']];
export function chipsFor(amt) { const out = []; let a = Math.floor(amt); for (const c of CHIPS) while (a >= c[0] && out.length < 12) { out.push(c); a -= c[0]; } return out.length ? out : [CHIPS[CHIPS.length - 1]]; }
