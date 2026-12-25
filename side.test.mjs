import {Craps} from './engine.js';import {rng} from './sim.js';
// each bet on every shooter / every fresh 7, real engine
const pub={sbSmall:7.76,sbTall:7.76,sbAll:7.46,sbDD:27.92,sbFire:20.76,sbHot:18.02,sbRide:9.28,sbSharp:21.87,rep2:16.33,rep3:20.31,rep4:18.52,rep5:17.06,rep6:19.74,rep8:19.74,rep9:17.06,rep10:18.52,rep11:20.31,rep12:16.33};
const g=new Craps({mode:'regular',min:1},1e12),next=rng(+process.argv[2]||5,1),st={},hist={fire:{},n:0};for(const k in pub)st[k]=[0,0,0];
const N=30e6;for(let i=0;i<N;i++){for(const k in pub)if(!g.bets[k]&&g.limit(k))g.set(k,1);let x;do x=next();while(x>=4294967292);x%=36;const p=g.pts;const r=g.roll((x/6|0)+1,x%6+1);for(const e of r.events){const s=st[e.key];s[0]++;s[1]+=e.profit;s[2]+=e.profit*e.profit;if(e.key==='sbFire'){hist.n++;hist.fire[e.res>0?e.profit:'lose']=(hist.fire[e.res>0?e.profit:'lose']||0)+1}}}
let bad=0;for(const k in pub){const[n,a,b]=st[k],m=-a/n*100,se=Math.sqrt(b/n-(a/n)**2)/Math.sqrt(n)*100,z=(m-pub[k])/se;if(Math.abs(z)>3.3)bad++;console.log(k.padEnd(8),m.toFixed(2),'published',pub[k],'error',se.toFixed(2),Math.abs(z)>3.3?'BAD':'')}
console.log('fire P4,P5,P6',[24,249,999].map(p=>((hist.fire[p]||0)/hist.n).toFixed(6)),'published .008798 .001640 .000162','bad',bad);
