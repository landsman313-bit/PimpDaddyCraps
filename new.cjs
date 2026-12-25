const CL=async p=>{for(const f of p.frames())await f.evaluate(()=>{const d=document.querySelector('#dlg');d&&d.open&&d.close()})};const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});const U='file://'+process.cwd()+'/Pimp%20Daddy%20Craps.html';
const p=await b.newPage({viewport:{width:1366,height:860}});const E=[];p.on('pageerror',e=>E.push(e.stack.slice(0,400)));await p.route(/^https?:/,r=>r.abort());await p.goto(U);await p.waitForTimeout(2000);await CL(p);
const T=(n,ok,x)=>console.log(ok?'pass':'FAIL',n,ok?'':JSON.stringify(x));
const B=()=>p.evaluate(()=>({...__craps.g.bets}));
const one=async(m)=>p.evaluate(m=>{__craps.g.bets={};__craps.g.point=0;__craps.g.bank=1e7;const o={};for(const n of m)__craps.bet('place'+n);return {...__craps.g.bets}},m);
let r=await one([4,5,6,8,9,10]);T('$5 units',JSON.stringify(r)==='{"place4":5,"place5":5,"place6":6,"place8":6,"place9":5,"place10":5}',r);
await p.click('[data-u="2"]');r=await one([4,6]);T('2 units',r.place4===10&&r.place6===12,r);await p.click('[data-u="1"]');
for(const[v,six]of[[10,12],[15,18],[25,30],[100,120],[1000,1200],[5000,6000]]){await p.selectOption('#stk',String(v));if(await p.locator('#dy').isVisible())await p.click('#dy');r=await one([4,8]);T('$'+v+' table',r.place4===v&&r.place8===six,r)}
await p.screenshot({path:'n0.png'});
await p.selectOption('#stk','other');await p.fill('#kV','37500');await p.click('#kY');r=await one([4,8]);T('other amount',r.place4===37500&&r.place8===45000,r);
await p.evaluate(()=>{__craps.g.bets={};__craps.g.bank=1000;__craps.paint()});await p.selectOption('#stk','100');T('buy in offer',await p.locator('#dy').isVisible());await p.screenshot({path:'n1.png'});await p.click('#dy');T('bank',await p.textContent('#bank')==='$10,000',await p.textContent('#bank'));
await p.selectOption('#stk','5');r=await p.evaluate(()=>{const c=__craps;c.g.bets={};c.g.point=0;c.bet('pass');c.g.point=5;c.bet('po');const a=c.g.bets.po;c.g.bets.po&&c.g.set('po',0);c.g.point=6;c.bet('po');const z=c.g.bets.po;return[a,z]});T('odds units',r[0]===6&&r[1]===5,r);
await p.evaluate(()=>{const g=__craps.g;g.bets={};g.point=0;g.newShooter();__craps.paint()});
await p.click('#uD');await p.click('[data-c="25"]');r=await one([4,6]);T('dollars',r.place4===25&&r.place6===30,r);await p.click('#uU');
// hops
await p.evaluate(()=>{const g=__craps.g;g.bets={};g.bank=1000;__craps.paint()});await p.click('[data-hop="hop23"]');await p.click('[data-hop="hop33"]');await p.click('[data-hop="hop46,hop55"]');r=await B();T('hop clicks',Object.keys(r).length===4&&r.hop23===5,r);
await p.click('[data-hop="hop23"]');r=await B();T('hop adds',r.hop23===10,r);
let bk=await p.evaluate(()=>{const c=__craps,b=c.g.equity();c.settle(2,3,b);return c.g.equity()-b});T('hop 2 and 3 pays 15 to 1, others lose',bk===150-15,bk);
bk=await p.evaluate(()=>{const c=__craps;c.g.bets={hop33:5};const b=c.g.equity();c.settle(3,3,b);return c.g.equity()-b});T('hop 3 and 3 pays 30 to 1',bk===150,bk);
// sides
await p.evaluate(()=>{const g=__craps.g;g.bets={};g.point=0;g.newShooter();__craps.paint()});T('side hidden first',await p.locator('[data-side]').count()===0);await p.check('#sideC');T('side buttons',await p.locator('[data-side]').count()===18,await p.locator('[data-side]').count());
for(const k of['sbSmall','sbTall','sbAll','sbFire'])await p.click(`[data-side=${k}]`);await p.waitForTimeout(400);await p.screenshot({path:'n2.png'});
r=await p.evaluate(()=>{const c=__craps,o=[];for(const[a,b]of[[1,1],[1,2],[2,2],[2,3]])c.settle(a,b,c.g.equity());o.push(!!c.g.bets.sbSmall);const q=c.g.equity();c.settle(3,3,q);o.push(!c.g.bets.sbSmall,c.g.equity()-q);return o});T('small wins on last number',r[0]&&r[1]&&r[2]===170,r);
await p.click('[data-view=props]');await p.waitForTimeout(1200);await p.screenshot({path:'n3.png'});await p.evaluate(()=>document.querySelector('#sideG').scrollIntoView());await p.screenshot({path:'n4.png'});
r=await p.evaluate(()=>{const c=__craps;c.g.set('sbTall',0);return c.g.bets.sbTall});T('live side bet stays',r===5,r);
await p.evaluate(()=>{const g=__craps.g;g.bets={};g.point=0;g.newShooter();__craps.paint()});
await p.uncheck('#sideC');T('side off',await p.locator('[data-side]').count()===0);await p.check('#sideC');
await p.click('#mC');await p.waitForTimeout(500);if(await p.locator('#dy').isVisible())await p.click('#dy');await p.waitForTimeout(700);T('crapless no fire',await p.locator('[data-side=sbFire]').count()===0);await p.click('[data-view=whole]');await p.waitForTimeout(1200);await p.screenshot({path:'n5.png'});await p.click('#mR');
// field setting
for(const[a,b,two,twelve]of[[2,2,10,10],[2,3,10,15],[3,2,15,10],[3,3,15,15]]){await p.click('#set');await p.selectOption('#sF2',String(a));await p.selectOption('#sF',String(b));await p.click('#sOk');r=await p.evaluate(()=>{const c=__craps,o=[];for(const d of[1,6]){c.g.bets={field:5};c.g.point=0;const q=c.g.equity();c.settle(d,d,q);o.push(c.g.equity()-q)}c.g.bets={};c.g.point=0;c.paint();return o});T('field '+a+'x and '+b+'x',r[0]===two&&r[1]===twelve,r)}
await p.click('[data-tab=help]');T('guide field edge',/3 to 1 on the 2, 3 to 1 on the 120%/.test(await p.textContent('#help')),(await p.textContent('#help')).match(/Field.{60}/));await p.click('[data-tab=play]');await p.waitForTimeout(600);await p.screenshot({path:'n9.png'});
// sim
await p.click('[data-tab=sim]');await p.selectOption('#zK','25');T('sim unit',await p.inputValue('#zU')==='25',await p.inputValue('#zU'));T('unit note',/\$25 on the 4, 5, 9 and 10, and \$30/.test(await p.textContent('#zUn')));await p.fill('#zB','2500');await p.check('#zX');await p.check('[data-zs=sbFire]');await p.check('[data-zs=sbAll]');await p.fill('#zN','2000');await p.screenshot({path:'n6.png'});await p.click('#zGo');await p.waitForSelector('#rX',{timeout:90000});const tx=await p.textContent('#res');T('sim names side bets',/\$5 each on All, Fire Bet|\$5 each on/.test(tx),tx.slice(0,300));
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#rX')]);await d.saveAs('n.xlsx');
await p.click('[data-tab=help]');T('side table',/Repeater, 6 or 8/.test(await p.textContent('#help')));
const q=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});q.on('pageerror',e=>E.push(e.stack));await q.route(/^https?:/,r=>r.abort());await q.goto(U);await q.waitForTimeout(1500);await CL(q);await q.check('#sideC');T('phone width',await q.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=0);await q.evaluate(()=>scrollTo(0,0));await q.screenshot({path:'n7.png'});await q.evaluate(()=>document.querySelector('#hopD').scrollIntoView());await q.screenshot({path:'n8.png'});
T('no errors',!E.length,E);await b.close()})().catch(e=>{console.log(e);process.exit(1)})
