import { Craps, numbers, num, type, proper, oddsMultiple, unitAmt, betName, hops, TRUE } from './engine.js';

export function rng(seed, stream) { /* sfc32: fast, long period, repeatable from a seed */
  let a = seed >>> 0, b = (stream ^ 0x9e3779b9) >>> 0, c = (Math.imul(stream + 1, 0x85ebca6b) ^ seed) >>> 0, d = 1;
  const f = () => { const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0; c = c << 21 | c >>> 11; c = c + t | 0; return t >>> 0; };
  for (let i = 0; i < 16; i++) f();
  return f;
}
const LIM = 4294967292; /* a multiple of 36, so every one of the 36 rolls is exactly as likely */
const isProp = k => /^(field|any|p\d|hard|horn|hop|ce|sb|rep)/.test(k), isOdds = k => /^(po|co|dpo|dco)/.test(k);

export class Player {
  constructor(sys, set) {
    this.sys = sys; this.set = set; this.g = new Craps(set.rules, set.bankroll); this.unit = set.unit; this.steps = sys.steps && sys.steps.length ? sys.steps : [1];
    this.on = {}; for (const r of sys.rules) (this.on[r.on] = this.on[r.on] || []).push(r);
    this.cache = {}; this.reset();
  }
  reset() { const g = this.g; g.bank = this.set.bankroll; g.point = 0; g.bets = {}; g.wagered = 0; g.newShooter(); this.i = 0; this.hits = 0; this.handRolls = 0; this.stop = ''; this.cur = null; this.started = false; }
  expand(b) {
    if (b === 'co' || b === 'dco') { const f = b === 'co' ? 'come' : 'dc', o = []; for (const k in this.g.bets) if (type(k) === f && num(k)) o.push(b + num(k)); return o; }
    if (this.cache[b]) return this.cache[b];
    const ns = numbers(this.g.rules.mode); let v;
    if (b === 'g:across') v = ns.map(n => 'place' + n); else if (b === 'g:p68') v = ['place6', 'place8']; else if (b === 'g:inside') v = [5, 6, 8, 9].map(n => 'place' + n);
    else if (b === 'g:outside') v = [4, 5, 9, 10].map(n => 'place' + n); else if (b.startsWith('g:hop')) v = hops(+b.slice(5)); else if (b === 'g:hards') v = ['hard4', 'hard6', 'hard8', 'hard10']; else v = [b];
    return this.cache[b] = v;
  }
  match(b, key) { return b === 'any' || (/^(come|dc|co|dco)$/.test(b) ? type(key) === b : this.expand(b).includes(key)); }
  /* bring a bet to a total, the way a dealer would want it */
  make(key, want) {
    const g = this.g, cur = g.bets[key] || 0, lim = g.limit(key);
    if (want > cur) {
      if (!lim) return;
      want = Math.min(want, lim, cur + g.bank);
      if (isOdds(key)) { const n = num(key) || g.point, lay = key[0] === 'd', t = TRUE[n], s = t === 1.5 ? (lay ? 3 : 2) : t === 1.2 ? (lay ? 6 : 5) : lay ? t : 1; const p = Math.floor(want / s + 1e-9) * s; if (p > 0) want = p; else want = Math.floor(want); }
      else { want = proper(key, want); if (g.rules.round) want = Math.floor(want); if (want < (isProp(key) ? 1 : g.rules.min)) return; }
      if (want <= cur) return;
      if (!g.set(key, want) && g.rules.vig === 'front') { /* leave room for the commission */ want = proper(key, want - g.vigOn(key, want) - 1); if (want > cur && want >= g.rules.min) g.set(key, want); }
    } else g.set(key, want);
  }
  size(key, a) {
    if (a.unit === 'max') return Infinity;
    if (a.unit === 'd') return a.amt;
    if (a.unit === 'x') { const n = num(key); return a.amt * (this.g.bets[{ po: 'pass', co: 'come' + n, dpo: 'dp', dco: 'dc' + n }[type(key)]] || 0); }
    return this.sizeAt(key, a.amt * this.steps[this.i]);
  }
  sizeAt(key, units) { const base = units * this.unit; return /^place/.test(key) ? unitAmt(key, base) : base; }
  ok(ifs) {
    const g = this.g;
    for (const c of ifs) {
      let x;
      if (c.k === 'up') { const ks = c.v === 'come' || c.v === 'dc' ? Object.keys(g.bets).filter(k => type(k) === c.v) : this.expand(c.v); const any = ks.some(k => g.bets[k]); if (any !== (c.op !== 'isnt')) return false; continue; }
      if (c.k === 'point') x = g.point; else if (c.k === 'comes' || c.k === 'dcs') { x = 0; const f = c.k === 'comes' ? 'come' : 'dc'; for (const k in g.bets) if (type(k) === f) x++; }
      else if (c.k === 'hits') x = this.hits; else if (c.k === 'rolls') x = this.handRolls; else if (c.k === 'profit') x = g.equity() - this.set.bankroll; else if (c.k === 'step') x = this.i + 1;
      const v = +c.v;
      if (!(c.op === 'eq' || c.op === 'is' ? x === v : c.op === 'isnt' ? x !== v : c.op === 'lt' ? x < v : c.op === 'gte' ? x >= v : c.op === 'odd' ? x % 2 === 1 : c.op === 'even' ? x % 2 === 0 : false)) return false;
    }
    return true;
  }
  act(dos) {
    const g = this.g;
    for (const a of dos) {
      if (a.do === 'up') { this.i += a.amt || 1; if (this.i >= this.steps.length) this.i = this.sys.wrap ? 0 : this.steps.length - 1; continue; }
      if (a.do === 'back') { this.i = Math.max(0, this.i - (a.amt || 1)); continue; }
      if (a.do === 'first') { this.i = 0; continue; }
      if (a.do === 'stop') { this.stop = 'rule'; continue; }
      if (a.do === 'down' && a.bet === 'all') { for (const k of Object.keys(g.bets)) g.set(k, 0); continue; }
      const keys = a.bet === 'this' ? (this.cur ? [this.cur] : []) : a.do === 'down' && (a.bet === 'come' || a.bet === 'dc') ? Object.keys(g.bets).filter(k => type(k) === a.bet) : this.expand(a.bet);
      for (const k of keys) {
        const cur = g.bets[k] || 0;
        if (a.do === 'down') { if (cur) g.set(k, 0); continue; }
        if (this.sys.skipPoint && g.point && num(k) === g.point && /^(place|buy)/.test(k)) continue;
        if (a.do === 'double') { if (cur) this.make(k, cur * 2); }
        else if (a.do === 'next') { /* press this one bet to the next amount in the bet sizes list, then back to the first */
          if (!cur) continue; let i = 0; for (let j = 0; j < this.steps.length; j++) if (this.sizeAt(k, this.steps[j]) <= cur + .01) i = j + 1;
          this.make(k, this.sizeAt(k, this.steps[i >= this.steps.length ? 0 : i]));
        }
        else if (a.do === 'press') this.make(k, cur + this.size(k, a));
        else { const w = this.size(k, a) / (a.bet.startsWith('g:hop') ? keys.length : 1); if (w !== cur && !(isOdds(k) && a.unit === 'max' && cur >= g.limit(k))) this.make(k, w); }
      }
    }
  }
  fire(on, test) { const rs = this.on[on]; if (!rs) return; for (const r of rs) if ((!test || test(r)) && this.ok(r.ifs)) this.act(r.dos); }
  before() {
    if (!this.started) { this.started = true; this.fire('start'); }
    if (this.set.side) for (const k of this.set.side) if (!this.g.bets[k] && this.g.limit(k)) this.make(k, this.set.sideAmt);
    this.fire('every'); this.fire(this.g.point ? 'pointon' : 'comeout');
  }
  after(r) {
    this.handRolls++;
    for (const e of r.events) {
      if (!e.res) continue; this.cur = e.key;
      if (e.res > 0) { if (/^(place|buy)/.test(e.key)) this.hits++; this.fire('win', x => this.match(x.bet, e.key)); } else this.fire('lose', x => this.match(x.bet, e.key));
    }
    this.cur = null; this.fire('number', x => +x.n === r.t);
    if (r.what === 'pointset') { this.fire('pointset'); } else if (r.what === 'pointmade') this.fire('pointmade'); else if (r.what === 'sevenout') { this.hits = 0; this.handRolls = 0; this.fire('sevenout'); }
  }
  /* Finish fairly: take down what a player may take down, then let bets that must stay play out */
  windUp() { const g = this.g; for (const k of Object.keys(g.bets)) if (/^(place|buy|hard|field|any|p\d|horn|hop|ce|come$|dc$)/.test(k)) g.set(k, 0); return Object.keys(g.bets).length > 0; }
}

export function playSession(p, next, set, track) {
  p.reset(); const g = p.g; let rolls = 0, shooters = 0, peak = set.bankroll, dd = 0, idle = 0, why = 'time', winding = false;
  for (;;) {
    if (!winding) {
      p.before();
      if (p.stop) { why = p.stop; winding = true; }
      else if (!Object.keys(g.bets).length) { if (g.bank < Math.min(set.unit, set.rules.min)) { why = 'broke'; break; } if (++idle > 300) { why = 'idle'; break; } } else idle = 0;
    }
    if (winding && !p.windUp()) break;
    let x; do x = next(); while (x >= LIM); x %= 36;
    const before = track && track.log ? { bets: { ...g.bets }, eq: g.equity(), point: g.point } : null;
    const r = g.roll((x / 6 | 0) + 1, x % 6 + 1);
    if (!winding) { rolls++; p.after(r); } 
    if (r.what === 'sevenout') shooters++;
    const eq = g.equity(); if (eq > peak) peak = eq; else if (peak - eq > dd) dd = peak - eq;
    if (before && track.log.length < track.max) track.log.push({ n: track.log.length + 1, a: r.a, b: r.b, t: r.t, point: before.point, what: r.what, bets: before.bets, events: r.events.map(e => ({ ...e })), net: Math.round((eq - before.eq) * 100) / 100, eq, winding });
    if (!winding) {
      const at = set.lengthBy === 'shooters' ? shooters : rolls;
      if (track && track.path && at % track.every === 0) track.path(at / track.every, eq);
      if (set.goal && eq >= set.bankroll + set.goal) { why = 'goal'; winding = true; }
      else if (set.stop && eq <= set.bankroll - set.stop) { why = 'stop'; winding = true; }
      else if (at >= set.length || rolls > 1e6) winding = true;
    }
  }
  const end = Math.round(g.equity() * 100) / 100;
  if (why === 'time' && end < Math.min(set.unit, set.rules.min)) why = 'broke';
  return { net: Math.round((end - set.bankroll) * 100) / 100, rolls, shooters, dd, why, wagered: g.wagered };
}

const PTS = 40, KEEP = 2000;
export class Batch {
  constructor(sys, set, seed) {
    this.p = new Player(sys, set); this.sys = sys; this.setx = set; this.seed = seed; this.n = 0; this.mean = 0; this.m2 = 0; this.wagered = 0; this.rolls = 0; this.ddSum = 0; this.ddMax = 0; this.ahead = 0; this.even = 0; this.net = 0;
    this.why = { time: 0, goal: 0, stop: 0, broke: 0, rule: 0, idle: 0 }; this.nets = []; this.chunk = null; this.paths = []; this.rows = []; this.every = Math.max(1, Math.ceil(set.length / PTS));
  }
  run(k) {
    for (let j = 0; j < k; j++) {
      const s = this.n; let path = null, track = null;
      if (s < KEEP) { path = [this.setx.bankroll]; track = { every: this.every, path: (i, v) => { path[i] = v; } }; }
      const r = playSession(this.p, rng(this.seed, s), this.setx, track);
      if (path) { const last = this.setx.bankroll + r.net, m = Math.floor(this.setx.length / this.every); const full = []; let v = this.setx.bankroll; for (let i = 0; i <= m; i++) { if (path[i] !== undefined) v = path[i]; else if (i >= path.length) v = last; full.push(v - this.setx.bankroll); } this.paths.push(full); }
      if (s % 65536 === 0) { this.chunk = new Float32Array(65536); this.nets.push(this.chunk); } this.chunk[s % 65536] = r.net;
      if (s < 50000) this.rows.push([r.net, r.rolls, r.shooters, Math.round(r.dd * 100) / 100, r.wagered, r.why]);
      this.n++; const d = r.net - this.mean; this.mean += d / this.n; this.m2 += d * (r.net - this.mean);
      this.net += r.net; this.wagered += r.wagered; this.rolls += r.rolls; this.ddSum += r.dd; if (r.dd > this.ddMax) this.ddMax = r.dd; if (r.net > 0) this.ahead++; else if (r.net === 0) this.even++; this.why[r.why]++;
    }
  }
  result() {
    const n = this.n, all = new Float32Array(n); this.nets.forEach((c, i) => all.set(i === this.nets.length - 1 ? c.subarray(0, n - i * 65536) : c, i * 65536)); all.sort();
    const q = p => all[Math.min(n - 1, Math.floor(p * n))], sd = n > 1 ? Math.sqrt(this.m2 / (n - 1)) : 0;
    const lo = all[0], hi = all[n - 1], clipLo = q(.005), clipHi = q(.995); let w = (clipHi - clipLo) / 30 || 1; const mag = Math.pow(10, Math.floor(Math.log10(w))); w = [1, 2, 2.5, 5, 10].map(x => x * mag).find(x => x >= w - 1e-9); w = Math.max(w, 1);
    const from = Math.floor(clipLo / w) * w, bins = Math.max(1, Math.floor((clipHi - from) / w) + 1), hist = new Array(bins).fill(0); for (let i = 0; i < n; i++) hist[Math.max(0, Math.min(bins - 1, Math.floor((all[i] - from) / w + 1e-6)))]++;
    const m = this.paths[0].length, fan = { every: this.every, lo: [], mid: [], hi: [] };
    for (let i = 0; i < m; i++) { const c = this.paths.map(p => p[i]).sort((a, b) => a - b); fan.lo.push(c[Math.floor(c.length * .1)]); fan.mid.push(c[Math.floor(c.length * .5)]); fan.hi.push(c[Math.min(c.length - 1, Math.floor(c.length * .9))]); }
    return { id: this.sys.id, name: this.sys.name, n, mean: this.mean, sd, margin: 1.96 * sd / Math.sqrt(n), median: q(.5), p5: q(.05), p95: q(.95), best: hi, worst: lo, ahead: this.ahead / n, evenShare: this.even / n, why: this.why, ddAvg: this.ddSum / n, ddMax: this.ddMax, wagered: this.wagered / n, cost: this.wagered ? -this.net / this.wagered * 100 : 0, rolls: this.rolls / n, hist: { from, w, bins: hist }, fan, rows: this.rows };
  }
}
export function sample(sys, set, seed, max) { const track = { log: [], max: max || 80, every: 1e9, path() {} }; const r = playSession(new Player(sys, set), rng(seed, 0), set, track); return { ...r, log: track.log }; }
