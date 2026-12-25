/* Craps rules. No screen code here: the table and the simulator both use this file. */
export const WAYS = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };
export const TRUE = { 2: 6, 3: 3, 4: 2, 5: 1.5, 6: 1.2, 8: 1.2, 9: 1.5, 10: 2, 11: 3, 12: 6 };
export const PLACE = { 2: 5.5, 3: 2.75, 4: 1.8, 5: 1.4, 6: 7 / 6, 8: 7 / 6, 9: 1.4, 10: 1.8, 11: 2.75, 12: 5.5 };
export const REG = [4, 5, 6, 8, 9, 10], CRAPLESS = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
export const numbers = m => m === 'crapless' ? CRAPLESS : REG;
export const DEFAULT_RULES = { mode: 'regular', odds: '345', field2: 2, field12: 3, vig: 'win', round: true, workOnComeOut: false, side: true, sta: '34', min: 10, max: 5000 };
export function oddsMultiple(rules, n) {
  if (rules.odds === '345') return { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 }[n];
  return +rules.odds || 0;
}
const PROPS = {
  any7: { pay: 4, hit: t => t === 7 }, anycraps: { pay: 7, hit: t => t === 2 || t === 3 || t === 12 },
  p2: { pay: 30, hit: t => t === 2 }, p12: { pay: 30, hit: t => t === 12 }, p3: { pay: 15, hit: t => t === 3 }, p11: { pay: 15, hit: t => t === 11 }
};
/* Side bets. since7: bets that die on any 7. shooter: bets that ride until the shooter sevens out. */
export const SIDE = {
  sbAll: { name: 'All', kind: 'since7', about: 'Every number but 7 rolls before a 7' }, sbDD: { name: 'Different Doubles', kind: 'since7', about: 'Three or more different doubles before a 7' },
  sbFire: { name: 'Fire Bet', kind: 'shooter', about: 'The shooter makes four or more different points' }, sbHot: { name: 'Hot Hand', kind: 'since7', about: 'Nine or all ten numbers roll before a 7' },
  sbRide: { name: 'Ride the Line', kind: 'shooter', about: 'Pays on how many Pass Line wins the shooter has' }, sbSharp: { name: 'Sharp Shooter', kind: 'shooter', about: 'Pays on how many points the shooter makes' },
  sbSmall: { name: 'Small', kind: 'since7', about: '2, 3, 4, 5 and 6 all roll before a 7' }, sbTall: { name: 'Tall', kind: 'since7', about: '8, 9, 10, 11 and 12 all roll before a 7' }
};
export const REPEAT = { 2: [2, 40], 3: [3, 50], 4: [4, 65], 5: [5, 80], 6: [6, 90], 8: [6, 90], 9: [5, 80], 10: [4, 65], 11: [3, 50], 12: [2, 40] };
const DD = [-1, -1, -1, 4, 8, 15, 100], FIRE = [-1, -1, -1, -1, 24, 249, 999], RIDE = [-1, -1, 0, 1, 2, 4, 6, 8, 15, 20, 25, 50], SHARP = [-1, -1, -1, 5, 9, 19, 29, 49, 99, 199, 299];
export const isSide = k => /^(sb|rep)/.test(k), sideKind = k => k[0] === 'r' ? 'since7' : SIDE[k].kind;
const bits = m => { let c = 0; for (; m; m &= m - 1) c++; return c; }, LOW = 0b1111100, HIGH = 0b1111100000000;
export const HARD = { 4: 7, 6: 9, 8: 9, 10: 7 };
const PARTS = Object.create(null);
const parts = k => PARTS[k] || (PARTS[k] = [k.replace(/\d+$/, ''), +k.replace(/^\D+/, '') || 0]);
export const type = k => parts(k)[0], num = k => parts(k)[1];

export class Craps {
  constructor(rules, bank) { this.rules = { ...DEFAULT_RULES, ...rules }; this.bank = bank || 0; this.point = 0; this.bets = {}; this.sum = 0; this.events = []; this.wagered = 0; this.newShooter(); }
  new7() { this.seen = 0; this.dbl = 0; this.cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; this.n7 = 0; }
  newShooter() { this.new7(); this.sRolls = 0; this.pts = 0; this.wins = 0; this.made = 0; }
  r(x) { return this.rules.round ? Math.floor(x + 1e-9) : Math.round(x * 100) / 100; }
  get crapless() { return this.rules.mode === 'crapless'; }
  total() { let s = 0; for (const k in this.bets) s += this.bets[k]; return s; }
  equity() { return this.bank + this.total(); }
  vigOn(key, amt) { const n = num(key), base = type(key) === 'buy' ? amt : amt / TRUE[n]; const v = this.r(base * .05); return this.rules.round ? Math.max(1, v) : v; }
  working() { return this.point > 0 || this.rules.workOnComeOut; }

  /* Largest allowed total for a bet right now; 0 means it cannot be made. why() gives the reason. */
  limit(key) {
    const t = type(key), n = num(key), b = this.bets, R = this.rules;
    if (this.crapless && /^(dp|dpo|dc|dco|lay)$/.test(t) ) return 0;
    if (isSide(key)) return !R.side || (this.crapless && sideKind(key) === 'shooter') || (sideKind(key) === 'shooter' ? this.sRolls : this.n7) ? 0 : R.max;
    if (t === 'pass' || t === 'dp') return this.point ? 0 : R.max;
    if (t === 'come' && !n || t === 'dc' && !n) return this.point ? R.max : 0;
    if ((t === 'come' || t === 'dc') && n) return 0;
    if (t === 'po') return this.point ? this.r((b.pass || 0) * oddsMultiple(R, this.point)) : 0;
    if (t === 'co') return this.r((b['come' + n] || 0) * oddsMultiple(R, n));
    if (t === 'dpo') return this.point ? this.r((b.dp || 0) * oddsMultiple(R, this.point) * TRUE[this.point]) : 0;
    if (t === 'dco') return this.r((b['dc' + n] || 0) * oddsMultiple(R, n) * TRUE[n]);
    return R.max;
  }
  why(key) {
    const t = type(key), n = num(key);
    if (isSide(key)) return !this.rules.side ? 'Turn on side bets first.' : this.crapless && sideKind(key) === 'shooter' ? 'That side bet is only offered on regular craps.' : sideKind(key) === 'shooter' ? 'That one goes down before a new shooter\'s first roll. Wait for the next seven out.' : 'That one goes down before the first roll after a 7.';
    if (this.crapless && /^(dp|dpo|dc|dco|lay)$/.test(t)) return 'There are no don\'t bets in crapless craps.';
    if (t === 'pass' || t === 'dp') return 'Line bets go down on the come out roll, before there is a point.';
    if ((t === 'come' || t === 'dc') && !n) return 'Come bets open once there is a point.';
    if (t === 'po') return this.point ? (this.bets.pass ? 'That is the most odds this table allows.' : 'Odds need a Pass Line bet in front of them.') : 'Odds open once there is a point.';
    if (t === 'dpo') return this.point ? (this.bets.dp ? 'That is the most odds this table allows.' : 'Odds need a Don\'t Pass bet first.') : 'Odds open once there is a point.';
    return 'That is over the table maximum.';
  }
  locked(key) { const t = type(key), n = num(key); if (isSide(key)) return (sideKind(key) === 'shooter' ? this.sRolls : this.n7) > 0; return (t === 'pass' && this.point > 0) || (t === 'come' && n > 0); }
  /* set a bet to an exact total. returns true if anything changed */
  set(key, amt) {
    const cur = this.bets[key] || 0; amt = Math.round(amt * 100) / 100;
    if (amt === cur || amt < 0) return false;
    if (amt < cur && this.locked(key)) return false;
    if (amt > cur) { if (amt > this.limit(key) + 1e-9) return false; }
    let cost = amt - cur;
    if (this.rules.vig === 'front' && /^(buy|lay)/.test(key)) cost += (amt ? this.vigOn(key, amt) : 0) - (cur ? this.vigOn(key, cur) : 0);
    if (cost > this.bank + 1e-9) return false;
    this.bank -= cost;
    if (amt) this.bets[key] = amt; else delete this.bets[key];
    return true;
  }
  /* res: 1 win, -1 loss, 0 push or returned. stays: the stake is left on the layout */
  _end(key, res, profit, stays) {
    const amt = this.bets[key];
    if (res) this.wagered += amt;
    if (res > 0) { this.bank += profit; if (!stays) { this.bank += amt; delete this.bets[key]; } }
    else if (res < 0) { delete this.bets[key]; profit = -amt; }
    else { this.bank += amt; delete this.bets[key]; profit = 0; }
    this.events.push({ key, res, amt, profit, stays: !!stays });
  }
  roll(a, b) {
    const t = a + b, hard = a === b, B = this.bets, comeOut = !this.point, on = this.working(), cl = this.crapless, R = this.rules;
    this.events = []; const point = this.point;
    this.sRolls++; this.n7++; if (t !== 7) { this.seen |= 1 << t; this.cnt[t]++; if (hard) this.dbl |= 1 << a; }
    if (comeOut ? t === 7 || (!cl && t === 11) : t === point) this.wins++; if (!comeOut && t === point) { this.made++; this.pts |= 1 << t; }
    const out7 = !comeOut && t === 7;
    for (const k of Object.keys(B)) {
      const amt = B[k]; if (amt === undefined) continue; const ty = type(k), n = num(k);
      switch (ty) {
        case 'sbSmall': case 'sbTall': case 'sbAll': { const m = ty === 'sbSmall' ? LOW : ty === 'sbTall' ? HIGH : LOW | HIGH; if (t === 7) this._end(k, -1); else if ((this.seen & m) === m) this._end(k, 1, amt * (ty === 'sbAll' ? (R.sta === '30' ? 150 : 175) : R.sta === '30' ? 30 : 34)); break; }
        case 'sbHot': { const c = bits(this.seen); if (c === 10) this._end(k, 1, amt * 80); else if (t === 7) this._end(k, c === 9 ? 1 : -1, amt * 20); break; }
        case 'sbDD': { const c = bits(this.dbl), p = DD[c]; if (c === 6 || t === 7) this._end(k, p > 0 ? 1 : -1, amt * p); break; }
        case 'sbFire': { const c = bits(this.pts), p = FIRE[c]; if (c === 6 || out7) this._end(k, p > 0 ? 1 : -1, amt * p); break; }
        case 'sbRide': if (out7) { const p = RIDE[Math.min(11, this.wins)]; this._end(k, Math.sign(p), amt * p); } break;
        case 'sbSharp': if (out7) { const p = SHARP[Math.min(10, this.made)]; this._end(k, Math.sign(p), amt * p); } break;
        case 'rep': if (t === 7) this._end(k, -1); else if (t === n && this.cnt[n] === REPEAT[n][0]) this._end(k, 1, amt * REPEAT[n][1]); break;
        case 'pass':
          if (comeOut) { if (t === 7 || (!cl && t === 11)) this._end(k, 1, amt); else if (!cl && (t < 4 || t === 12)) this._end(k, -1); }
          else if (t === point) this._end(k, 1, amt); else if (t === 7) this._end(k, -1);
          break;
        case 'po': if (t === point) this._end(k, 1, this.r(amt * TRUE[point])); else if (t === 7) this._end(k, -1); break;
        case 'dp':
          if (comeOut) { if (t === 7 || t === 11) this._end(k, -1); else if (t === 2 || t === 3) this._end(k, 1, amt); else if (t === 12) this._end(k, 0); }
          else if (t === 7) this._end(k, 1, amt); else if (t === point) this._end(k, -1);
          break;
        case 'dpo': if (t === 7) this._end(k, 1, this.r(amt / TRUE[point])); else if (t === point) this._end(k, -1); break;
        case 'co': if (t === n) this._end(k, on ? 1 : 0, this.r(amt * TRUE[n])); else if (t === 7) this._end(k, on ? -1 : 0); break;
        case 'dco': if (t === 7) this._end(k, 1, this.r(amt / TRUE[n])); else if (t === n) this._end(k, -1); break;
        case 'come': if (n) { if (t === n) this._end(k, 1, amt); else if (t === 7) this._end(k, -1); } break;
        case 'dc': if (n) { if (t === 7) this._end(k, 1, amt); else if (t === n) this._end(k, -1); } break;
        case 'place': if (on) { if (t === n) this._end(k, 1, this.r(amt * PLACE[n]), true); else if (t === 7) this._end(k, -1); } break;
        case 'buy': if (on) {
          if (t === n) { let p = this.r(amt * TRUE[n]); const v = this.vigOn(k, amt); p -= v; this._end(k, 1, p, true); } /* paid on the win, or again to keep the bet up */
          else if (t === 7) this._end(k, -1); } break;
        case 'lay': if (t === 7) this._end(k, 1, this.r(amt / TRUE[n]) - this.vigOn(k, amt), true); else if (t === n) this._end(k, -1); break;
        case 'hard': if (on) { if (t === n && hard) this._end(k, 1, amt * HARD[n], true); else if (t === 7 || t === n) this._end(k, -1); } break;
        case 'field': if (t === 2) this._end(k, 1, amt * (R.field2 || 2)); else if (t === 12) this._end(k, 1, amt * R.field12); else if (t < 5 || (t > 8 && t < 12)) this._end(k, 1, amt); else this._end(k, -1); break;
        case 'horn': { const q = amt / 4; if (t === 2 || t === 12) this._end(k, 1, this.r(q * 30 - 3 * q)); else if (t === 3 || t === 11) this._end(k, 1, this.r(q * 15 - 3 * q)); else this._end(k, -1); break; }
        case 'ce': { const h = amt / 2; if (t === 2 || t === 3 || t === 12) this._end(k, 1, this.r(h * 7 - h)); else if (t === 11) this._end(k, 1, this.r(h * 15 - h)); else this._end(k, -1); break; }
        case 'hop': { const x = n / 10 | 0, y = n % 10; this._end(k, (a === x && b === y) || (a === y && b === x) ? 1 : -1, amt * (x === y ? 30 : 15)); break; }
        default: { const p = PROPS[k]; if (p) this._end(k, p.hit(t) ? 1 : -1, amt * p.pay); }
      }
    }
    /* bets in the come and don't come boxes, after the numbers are settled */
    if (B.come) { if (t === 7 || (!cl && t === 11)) this._end('come', 1, B.come); else if (!cl && (t < 4 || t === 12)) this._end('come', -1); else { B['come' + t] = (B['come' + t] || 0) + B.come; delete B.come; } }
    if (B.dc) { if (t === 7 || t === 11) this._end('dc', -1); else if (t < 4) this._end('dc', 1, B.dc); else if (t === 12) this._end('dc', 0); else { B['dc' + t] = (B['dc' + t] || 0) + B.dc; delete B.dc; } }
    let what = '';
    if (comeOut) { if (cl ? t !== 7 : (t > 3 && t < 11 && t !== 7)) { this.point = t; what = 'pointset'; } }
    else if (t === point) { this.point = 0; what = 'pointmade'; } else if (t === 7) { this.point = 0; what = 'sevenout'; }
    if (out7) this.newShooter(); else if (t === 7) this.new7();
    return { t, a, b, hard, comeOut, oldPoint: point, what, events: this.events };
  }
}
export const hops = t => { const o = []; for (let x = 1; x < 7; x++) for (let y = x; y < 7; y++) if (x + y === t) o.push('hop' + x + y); return o; };
/* Chips that make a bet pay in full */
export function step(key) {
  const t = type(key), n = num(key);
  if (t === 'place') return n === 6 || n === 8 ? 6 : n === 2 || n === 12 ? 2 : n === 3 || n === 11 ? 4 : 5;
  if (t === 'horn') return 4; if (t === 'ce') return 2;
  return 1;
}
export function proper(key, amt, up) { const s = step(key); return (up ? Math.ceil(amt / s - 1e-9) : Math.floor(amt / s + 1e-9)) * s; }
/* What a number of betting units comes to on a bet. Rounds up to an amount the house can pay in full: a $5 unit is $5 on the 4, 5, 9 and 10 and $6 on the 6 and 8. */
export function unitAmt(key, amt, point) {
  const t = type(key), n = num(key) || point;
  if (t === 'place') return proper(key, n === 6 || n === 8 ? amt * 1.2 : amt, true);
  const s = t === 'po' || t === 'co' ? (n === 5 || n === 9 ? 2 : n === 6 || n === 8 ? 5 : 1) : t === 'dpo' || t === 'dco' ? (n === 5 || n === 9 ? 3 : n === 6 || n === 8 ? 6 : TRUE[n] || 1) : step(key);
  return Math.ceil(amt / s - 1e-9) * s;
}
const NAMES = { pass: 'Pass Line', po: 'Pass odds', dp: 'Don\'t Pass', dpo: 'Don\'t Pass odds', come: 'Come', dc: 'Don\'t Come', field: 'Field', any7: 'Any 7', anycraps: 'Any Craps', p2: 'Aces (2)', p3: 'Ace Deuce (3)', p11: 'Yo (11)', p12: 'Boxcars (12)', horn: 'Horn', ce: 'C and E' };
export function betName(k) {
  if (NAMES[k]) return NAMES[k]; if (SIDE[k]) return SIDE[k].name; const n = num(k); if (type(k) === 'rep') return 'Repeat the ' + n + ', ' + REPEAT[n][0] + ' times'; if (type(k) === 'hop') return 'Hop ' + (n / 10 | 0) + ' and ' + n % 10;
  return { come: 'Come on ', co: 'Come odds on ', dc: 'Don\'t Come on ', dco: 'Don\'t Come odds on ', place: 'Place ', buy: 'Buy ', lay: 'Lay ', hard: 'Hard ' }[type(k)] + n;
}
