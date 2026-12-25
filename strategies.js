import { SIDE, REPEAT } from './engine.js';
/* Every strategy is plain if/then rules, the same ones the builder makes, so any of them can be copied and changed. */
const R = (on, dos, ifs, x) => ({ on, ...(x || {}), ifs: ifs || [], dos });
const bet = (b, amt, unit) => ({ do: 'bet', bet: b, amt: amt === undefined ? 1 : amt, unit: unit || 'u' });
const mx = b => ({ do: 'bet', bet: b, amt: 1, unit: 'max' });
const down = b => ({ do: 'down', bet: b }), press = (b, amt) => ({ do: 'press', bet: b, amt: amt || 1, unit: 'u' });
const up = n => ({ do: 'up', amt: n || 1 }), back = n => ({ do: 'back', amt: n || 1 }), first = { do: 'first' };
const noneUp = b => ({ k: 'up', op: 'isnt', v: b }), C = (k, op, v) => ({ k, op, v });
const S = (id, name, about, rules, x) => ({ id, name, about, steps: [1], wrap: false, skipPoint: true, modes: 'both', rules, ...(x || {}) });
const reg = { modes: 'regular' }, cl = { modes: 'crapless' };
const passRule = R('comeout', [bet('pass')]), dpRule = R('comeout', [bet('dp')]);

const P = { bet: 'g:across' }, K = { skipPoint: false, group: 'Online and social media' };
export const BUILTIN = [
  S('oscar1326', '1 3 2 6 on the Pass Line', 'Bet 1, 3, 2, then 6 units as you win. Any loss, or finishing all four, goes back to 1 unit.', [passRule, R('win', [up()], [], { bet: 'pass' }), R('lose', [first], [], { bet: 'pass' })], { steps: [1, 3, 2, 6], wrap: true }),
  S('molly', '3 Point Molly', 'Pass Line with full odds, then Come bets with full odds until three numbers are working.', [passRule, R('pointon', [mx('po'), mx('co')]), R('pointon', [bet('come')], [C('comes', 'lt', 2)])]),
  S('dolly', '3 Point Dolly', 'The Molly turned around: Don\'t Pass and two Don\'t Come bets, all with full odds.', [dpRule, R('pointon', [mx('dpo'), mx('dco')]), R('pointon', [bet('dc')], [C('dcs', 'lt', 2)])], reg),
  S('across', 'Across the board', 'Once there is a point, place every number and leave them up until a seven.', [R('pointon', [bet('g:across')], [noneUp('g:across')])], { skipPoint: false }),
  S('dalembert', 'D\'Alembert on the Pass Line', 'Add one unit after a loss and take one off after a win.', [passRule, R('lose', [up()], [], { bet: 'pass' }), R('win', [back()], [], { bet: 'pass' })], { steps: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] }),
  S('doctor', 'Dice Doctor', 'A Field progression. Move up a step on every win and go back to the start on any loss.', [R('every', [bet('field')]), R('win', [up()], [], { bet: 'field' }), R('lose', [first], [], { bet: 'field' })], { steps: [1, 2, 1.5, 3, 2.5, 5] }),
  S('doey', 'Doey Don\'t', 'Pass and Don\'t Pass together so they cancel, with full odds behind the Pass Line.', [R('comeout', [bet('pass'), bet('dp')]), R('pointon', [mx('po')])], reg),
  S('dpflat', 'Don\'t Pass, no odds', 'One flat bet against the shooter on every come out.', [dpRule], reg),
  S('dpodds', 'Don\'t Pass with full odds', 'Bet against the shooter and lay the most odds allowed.', [dpRule, R('pointon', [mx('dpo')])], reg),
  S('extremes', 'Extremes', 'Place the 2, 3, 11 and 12, which only crapless tables offer, and leave them up.', [R('pointon', [bet('place2'), bet('place3'), bet('place11'), bet('place12')], [noneUp('place2'), noneUp('place3'), noneUp('place11'), noneUp('place12')])], { ...cl, skipPoint: false }),
  S('fibonacci', 'Fibonacci on the Pass Line', 'Move one step up the series after a loss and two steps back after a win.', [passRule, R('lose', [up()], [], { bet: 'pass' }), R('win', [back(2)], [], { bet: 'pass' })], { steps: [1, 1, 2, 3, 5, 8, 13, 21, 34, 55] }),
  S('field', 'Field every roll', 'One unit on the Field on every single roll.', [R('every', [bet('field')])]),
  S('hammer', 'Hammerlock', 'Pass and Don\'t Pass together with odds laid, plus the 6 and 8. After a hit go to the inside numbers at one unit, then take everything down.', [R('comeout', [bet('pass'), bet('dp')]), R('pointon', [mx('dpo')]), R('pointset', [bet('g:p68', 2)], [C('hits', 'eq', 0)]), R('win', [bet('g:inside', 1)], [C('hits', 'eq', 1)], { bet: 'g:across' }), R('win', [down('g:across')], [C('hits', 'gte', 2)], { bet: 'g:across' })], { ...reg, skipPoint: false }),
  S('hardways', 'Hardways', 'All four hardways at half a unit each while a point is on.', [R('pointon', [bet('g:hards', .5)])]),
  S('inside', 'Inside numbers', 'Place the 5, 6, 8 and 9 once there is a point and leave them up.', [R('pointon', [bet('g:inside')], [noneUp('g:inside')])], { skipPoint: false }),
  S('iron', 'Iron Cross', 'Place the 5, 6 and 8 and bet the Field every roll, so only a 7 loses.', [R('pointon', [bet('place5'), bet('g:p68'), bet('field')])], { skipPoint: false }),
  S('lay410', 'Lay the 4 and 10', 'Bet that a 7 comes before the 4 or 10, laying four units on each.', [R('every', [bet('lay4', 4), bet('lay10', 4)])], reg),
  S('martingaledp', 'Martingale on the Don\'t Pass', 'Double the Don\'t Pass bet after every loss and start over after a win.', [dpRule, R('lose', [up()], [], { bet: 'dp' }), R('win', [first], [], { bet: 'dp' })], { ...reg, steps: [1, 2, 4, 8, 16, 32, 64, 128, 256] }),
  S('martingale', 'Martingale on the Pass Line', 'Double the Pass Line bet after every loss and start over after a win.', [passRule, R('lose', [up()], [], { bet: 'pass' }), R('win', [first], [], { bet: 'pass' })], { steps: [1, 2, 4, 8, 16, 32, 64, 128, 256] }),
  S('paroli', 'Paroli on the Pass Line', 'Double after each win, up to three wins in a row, then start over.', [passRule, R('win', [up()], [], { bet: 'pass' }), R('lose', [first], [], { bet: 'pass' })], { steps: [1, 2, 4], wrap: true }),
  S('passflat', 'Pass Line, no odds', 'One flat bet on every come out. The simplest way to play.', [passRule]),
  S('pass68', 'Pass Line and place the 6 and 8', 'Pass Line with full odds, plus the 6 and 8 whenever they are not the point.', [passRule, R('pointon', [mx('po'), bet('g:p68')])]),
  S('pass1x', 'Pass Line with single odds', 'Pass Line backed with odds equal to the bet.', [passRule, R('pointon', [bet('po', 1, 'x')])]),
  S('passodds', 'Pass Line with full odds', 'Pass Line backed with the most odds allowed. The lowest cost per dollar bet.', [passRule, R('pointon', [mx('po')])]),
  S('place68', 'Place the 6 and 8', 'Place both once there is a point and leave them up until a seven.', [R('pointon', [bet('g:p68')], [noneUp('g:p68')])], { skipPoint: false }),
  S('onehit', 'Place the 6 and 8, one hit and down', 'Take both bets down after the first win and wait for the next point.', [R('pointset', [bet('g:p68')]), R('win', [down('g:p68')], [], { bet: 'g:p68' })], { skipPoint: false }),
  S('presscollect', 'Press and collect', 'Place the 6 and 8. Press a unit on one hit, collect on the next, and keep going.', [R('pointset', [bet('g:p68')], [noneUp('g:p68')]), R('win', [press('this')], [C('hits', 'odd', 0)], { bet: 'g:p68' })], { skipPoint: false }),
  S('regress', 'Regression', 'Start with three units on the 6 and 8. After the first hit drop to one unit each and let them ride.', [R('pointset', [bet('g:p68', 3)], [noneUp('g:p68')]), R('win', [bet('g:p68', 1)], [C('hits', 'eq', 1)], { bet: 'g:p68' })], { skipPoint: false }),
  S('risk12', 'Risk 12', 'Pass Line and Field on the come out, then the 6 and 8 only while the session is not behind.', [R('comeout', [bet('pass'), bet('field')]), R('pointset', [bet('g:p68')], [C('profit', 'gte', 0)])])
].map(s => ({ ...s, group: 'Classic' })).concat([
  S('91in2', '$91 in 2', 'Two and a half units on the 6 and 8, up to four units after a hit, then across the board after the second.', [R('pointset', [bet('g:p68', 2.5)], [noneUp('g:across')]), R('win', [bet('g:p68', 4)], [C('hits', 'eq', 1)], P), R('win', [bet('g:across', 1.5)], [C('hits', 'eq', 2)], P)], K),
  S('3rx', '3RX', 'The 6 and 8 with a Field bet, then drop to the inside numbers after two hits.', [R('pointon', [bet('g:p68', 3.5), bet('field', 2.5)], [C('hits', 'lt', 2)]), R('win', [bet('g:inside')], [C('hits', 'eq', 2)], P)], K),
  S('40to96', '40 to 96', 'The 6 and 8, press both, then across the board on the second hit. Press every other hit after that.', [R('pointset', [bet('g:p68', 1.5)], [noneUp('g:across')]), R('win', [bet('g:p68', 2.5)], [C('hits', 'eq', 1)], P), R('win', [bet('g:across', 1.5)], [C('hits', 'eq', 2)], P), R('win', [press('this')], [C('hits', 'gte', 3), C('hits', 'even', 0)], P)], K),
  S('apr', 'APR', 'Across the board, press everything on the first hit, then drop to one unit each and collect.', [R('pointset', [bet('g:across', 1.5)], [noneUp('g:across')]), R('win', [bet('g:across', 2)], [C('hits', 'eq', 1)], P), R('win', [bet('g:across', 1)], [C('hits', 'eq', 2)], P)], K),
  S('arnold', 'The Arnold', 'One unit on the Pass Line, four units on one Don\'t Come after the point, and a Come bet every roll.', [passRule, R('pointset', [bet('dc', 4)]), R('pointon', [bet('come')])], { ...K, modes: 'regular' }),
  S('funnel', 'Funnel Press', 'Across the board. Every hit on the 4, 5, 9 or 10 presses the 6 and 8 one unit.', [R('pointset', [bet('g:across')], [noneUp('g:across')]), R('win', [press('g:p68')], [], { bet: 'g:outside' })], K),
  S('ironT', 'Iron T Regression', 'Big 6 and 8 with a Field bet. After one hit on the 6 or 8, cut everything in half.', [R('pointon', [bet('g:p68', 5), bet('field', 2)], [C('hits', 'eq', 0)]), R('pointon', [bet('g:p68', 2.5), bet('field', 1)], [C('hits', 'gte', 1)])], K),
  S('ppr', 'Press Press Regress', 'Inside numbers that press on the first and second hits, drop back on the third, and repeat.', [R('pointset', [bet('g:inside')], [noneUp('g:inside')]), R('win', [up(), bet('g:inside')], [], { bet: 'g:inside' }), R('sevenout', [first])], { ...K, steps: [1.5, 2, 2.5], wrap: true }),
  S('quarter', 'Quarter Pounder with Ease', 'Five units on the 6 and 8, a Field bet, and hop the 5s. After two hits drop to one unit inside, then press and collect.', [R('pointon', [bet('g:p68', 5), bet('field', 3.5), bet('g:hop5', 1)], [C('hits', 'lt', 2)]), R('win', [bet('g:inside', 1)], [C('hits', 'eq', 2)], P), R('win', [press('this', .5)], [C('hits', 'eq', 3)], P), R('win', [{ do: 'double', bet: 'this' }], [C('hits', 'eq', 4)], P), R('win', [press('this')], [C('hits', 'gte', 5), C('hits', 'even', 0)], P)], K),
  S('skill66', 'Skill 66', '$66 inside at a $10 unit, press to $88 on the first hit, drop to $44 on the second, then press and collect.', [R('pointset', [bet('g:inside', 1.5)], [noneUp('g:inside')]), R('win', [bet('g:inside', 2)], [C('hits', 'eq', 1)], P), R('win', [bet('g:inside', 1)], [C('hits', 'eq', 2)], P), R('win', [press('this')], [C('hits', 'gte', 3), C('hits', 'odd', 0)], P)], K),
  S('squeeze', 'Squeeze Play', '$66 inside, add the 4 and 10 on the first hit, press inside on the second, drop to $64 across on the third.', [R('pointset', [bet('g:inside', 1.5)], [noneUp('g:across')]), R('win', [bet('place4'), bet('place10')], [C('hits', 'eq', 1)], P), R('win', [bet('g:inside', 2)], [C('hits', 'eq', 2)], P), R('win', [bet('g:across', 1)], [C('hits', 'eq', 3)], P), R('win', [press('this')], [C('hits', 'gte', 4), C('hits', 'even', 0)], P)], K),
  S('triplelux', 'Triple Lux Power Press', 'Put the winnings back on the 6 or 8 for three hits in a row, about $12 to $30 to $66 to $150, then collect and start over.', [R('pointset', [bet('g:p68')], [noneUp('g:p68')]), R('win', [{ do: 'next', bet: 'this' }], [], { bet: 'g:p68' })], { ...K, steps: [1, 2.5, 5.5, 12.5] }),
  S('ultimate66', 'Ultimate 66', '$66 inside. A hit on the 6 or 8 presses both, a hit on the 5 or 9 presses both, then let it ride.', [R('pointset', [bet('g:inside', 1.5)], [noneUp('g:inside')]), R('win', [bet('g:p68', 2.5)], [], { bet: 'g:p68' }), R('win', [bet('place5', 2.5), bet('place9', 2.5)], [], { bet: 'place5' }), R('win', [bet('place5', 2.5), bet('place9', 2.5)], [], { bet: 'place9' })], K)
]).sort((a, b) => a.name.replace(/^(The |\$)/, '').localeCompare(b.name.replace(/^(The |\$)/, ''), 'en', { numeric: true }));

/* Menus for the builder */
export const TRIGGERS = [['comeout', 'Before a come out roll'], ['pointon', 'Before a roll while the point is on'], ['every', 'Before every roll'], ['pointset', 'Right after a point is set'], ['pointmade', 'When the point is made'], ['sevenout', 'When the shooter sevens out'], ['win', 'When this bet wins:'], ['lose', 'When this bet loses:'], ['number', 'When this number rolls:'], ['start', 'Once, at the start of the session']];
export const CONDS = [['comes', 'Come bets out'], ['dcs', 'Don\'t Come bets out'], ['hits', 'Place wins by this shooter'], ['point', 'The point'], ['profit', 'Session profit in dollars'], ['rolls', 'Rolls by this shooter'], ['step', 'Bet size step'], ['up', 'A bet that is working']];
export const ACTIONS = [['bet', 'Bet'], ['press', 'Raise by'], ['next', 'Press to the next bet size'], ['double', 'Double'], ['down', 'Take down'], ['up', 'Move up in the bet sizes'], ['back', 'Move back in the bet sizes'], ['first', 'Go to the first bet size'], ['stop', 'End the session']];
export function targets(mode, use) {
  const ns = mode === 'regular' ? [4, 5, 6, 8, 9, 10] : [2, 3, 4, 5, 6, 8, 9, 10, 11, 12], out = [];
  const g = (name, list) => out.push([name, list]);
  if (use === 'event') g('Most used', [['this', 'The bet that just won or lost']]);
  const line = [['pass', 'Pass Line'], ['po', 'Pass odds'], ['come', 'Come'], ['co', 'Odds on every Come bet']];
  if (mode !== 'crapless') line.push(['dp', 'Don\'t Pass'], ['dpo', 'Don\'t Pass odds'], ['dc', 'Don\'t Come'], ['dco', 'Odds on every Don\'t Come bet']);
  g('Line bets', line.sort((a, b) => a[1].localeCompare(b[1])));
  g('Groups', [['g:across', 'Place all numbers'], ['g:hards', 'All hardways'], ['g:inside', 'Place inside (5, 6, 8, 9)'], ['g:outside', 'Place outside (4, 5, 9, 10)'], ['g:p68', 'Place the 6 and 8'], ...(use === 'down' ? [['all', 'Everything that can come down']] : []), ...(use === 'when' ? [['any', 'Any bet']] : [])]);
  g('Place', ns.map(n => ['place' + n, 'Place the ' + n])); g('Buy', ns.map(n => ['buy' + n, 'Buy the ' + n]));
  if (mode !== 'crapless') g('Lay', ns.map(n => ['lay' + n, 'Lay the ' + n]));
  g('Hop', [4, 5, 6, 7, 8, 9, 10].map(n => ['g:hop' + n, 'Hop the ' + n + 's']));
  const sb = Object.keys(SIDE).filter(k => mode === 'regular' || SIDE[k].kind === 'since7').map(k => [k, SIDE[k].name]).concat(Object.keys(REPEAT).map(n => ['rep' + n, 'Repeat the ' + n + ', ' + REPEAT[n][0] + ' times'])); g('Side bets', sb);
  g('One roll and hardways', [['p2', 'Aces (2)'], ['p3', 'Ace Deuce (3)'], ['anycraps', 'Any Craps'], ['any7', 'Any 7'], ['p12', 'Boxcars (12)'], ['ce', 'C and E'], ['field', 'Field'], ['hard4', 'Hard 4'], ['hard6', 'Hard 6'], ['hard8', 'Hard 8'], ['hard10', 'Hard 10'], ['horn', 'Horn'], ['p11', 'Yo (11)']]);
  return out;
}
