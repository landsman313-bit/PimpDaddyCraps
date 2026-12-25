import {BUILTIN} from './strategies.js';import {Batch,sample} from './sim.js';import {betName} from './engine.js';
const f=x=>x.toFixed(2).padStart(9);
for(const mode of['regular','crapless']){const set={rules:{mode,odds:'345',field12:3,vig:'win',round:true,min:10,max:5000},bankroll:1000,unit:10,length:200,lengthBy:'rolls',goal:0,stop:0};console.log(mode,'       mean   margin    cost%  ahead broke  wagered');
for(const s of BUILTIN){if(s.modes!=='both'&&s.modes!==mode)continue;const t=Date.now();const b=new Batch(s,set,7);b.run(4000);const r=b.result();console.log(s.name.padEnd(40),f(r.mean),f(r.margin),f(r.cost),(r.ahead*100).toFixed(0).padStart(5),(r.why.broke/r.n*100).toFixed(1).padStart(6),f(r.wagered),r.why.idle?'IDLE '+r.why.idle:'',Date.now()-t+'ms')}}
const set={rules:{mode:'regular',odds:'345',field12:3,vig:'win',round:true,min:10,max:5000},bankroll:1000,unit:10,length:200,lengthBy:'rolls'};
for(const id of['quarter','triplelux','ppr','squeeze']){console.log('\n'+id);for(const l of sample(BUILTIN.find(s=>s.id===id),set,5,26).log)console.log(l.n,`${l.a}+${l.b}=${l.t}`.padEnd(7),'pt',l.point,Object.entries(l.bets).map(([k,v])=>k+' '+v).join(', '),'=>',l.net,l.what)}
