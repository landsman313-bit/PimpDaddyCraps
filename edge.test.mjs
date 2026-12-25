import {Craps} from './engine.js';
// exact: for a lone bet, value from each state by solving over all 36 outcomes
function ev(rules,key,amt,point=0,setup){ // returns {ev,action}
 const mk=()=>{const g=new Craps({round:false,vig:'win',...rules},1e6);g.point=point;setup&&setup(g);if(!g.set(key,amt))throw key;return g};
 const memo={};const sig=g=>g.point+JSON.stringify(g.bets);
 function V(g){const s=sig(g);if(memo[s]!==undefined)return memo[s];let self=0,val=0;
  for(let a=1;a<7;a++)for(let b=1;b<7;b++){const h=new Craps(g.rules,1e6);h.point=g.point;h.bets={...g.bets};const bank0=h.bank;const e0=h.equity();const r=h.roll(a,b);if(/^(come|dc)/.test(key))h.point=g.point;const mine=r.events.length>0;const d=h.equity()-e0;
   if(mine||!Object.keys(h.bets).length)val+=d;else if(sig(h)===s)self++;else{ // point may toggle around place bets: treat place as only resolving on own events
     if(/^(place|buy|lay|hard)/.test(key))self++; else val+=V(h)}}
  return memo[s]=val/(36-self)}
 return -V(mk())/amt*100}
const T=[['pass regular',{} ,'pass',0,1.41],["dp",{},'dp',0,1.36],['field 3x',{},'field',0,2.78],['field 2x',{field12:2},'field',0,5.56],['field 3x on the 2',{field2:3,field12:2},'field',0,2.78],['field 3x both',{field2:3},'field',0,0],['any7',{},'any7',0,16.67],['anycraps',{},'anycraps',0,11.11],['p2',{},'p2',0,13.89],['p3',{},'p3',0,11.11],['horn',{},'horn',0,12.5],['ce',{},'ce',0,11.11],
['hop14',{},'hop14',0,11.11],['hop33',{},'hop33',0,13.89],['come',{},'come',6,1.41],['dc',{},'dc',6,1.36],['place6',{},'place6',5,1.52],['place5',{},'place5',6,4.0],['place4',{},'place4',6,6.67],['hard6',{},'hard6',5,9.09],['hard4',{},'hard4',5,11.11],['buy4 win',{},'buy4',5,1.67],['lay4 win',{},'lay4',5,1.67],['lay6',{},'lay6',5,2.27],
['crapless pass',{mode:'crapless'},'pass',0,5.38],['crapless come',{mode:'crapless'},'come',6,5.38],['cl place2',{mode:'crapless'},'place2',6,7.14],['cl place3',{mode:'crapless'},'place3',6,6.25],['cl place12',{mode:'crapless'},'place12',6,7.14],['cl buy2',{mode:'crapless'},'buy2',6,.71],['cl buy3',{mode:'crapless'},'buy3',6,1.25]];
let bad=0;for(const[n,r,k,p,x]of T){const v=ev(r,k,120,p);const ok=Math.abs(v-x)<.011;if(!ok)bad++;console.log(ok?'ok ':'BAD',n,v.toFixed(3),x)}
for(const m of['regular','crapless'])for(const n of m==='crapless'?[2,3,4,5,6,8,9,10,11,12]:[4,5,6,8,9,10]){for(const k of m==='regular'?['pass','dp']:['pass']){const g=new Craps({mode:m,round:false},1e6);g.set(k,120);g.point=n;const o=k==='pass'?'po':'dpo';const L=g.limit(o);if(!g.set(o,L))throw 1;let v=0;for(let a=1;a<7;a++)for(let b=1;b<7;b++){const h=new Craps(g.rules,1e6);h.point=n;h.bets={...g.bets};const e=h.roll(a,b).events.find(e=>e.key===o);if(e)v+=e.profit}if(Math.abs(v)>1e-6){bad++;console.log('odds not fair',m,n,k,v)}}}
console.log('bad',bad)
