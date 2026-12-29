const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const url=require('url').pathToFileURL(path.resolve('مونوپولی ۰.۵.۰.html')).href;
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(5000);const errors=[];
const ev=(f,...args)=>p.evaluate(f,...args),click=s=>p.click(s),shot=n=>p.screenshot({path:'tests05/'+n+'.png'});
p.on('pageerror',e=>{console.log(e.message,e.stack.slice(0,200));errors.push(e.message)});
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,120))});
p.on('dialog',d=>d.accept());
try{
await p.context().setOffline(true);await p.goto(url);
await shot('setup');
await click('.nav5 button');await click('#sheet5 .primary5');await p.fill('[name=nickname]','امیر');await click('#sheet5 .primary5');await ev(()=>dismiss());
await click('#addBot');await ev(()=>{pickProfile(0,Object.keys(db.profiles)[0]);hotseatChk.checked=false;Settings.setSpeed(1);Settings.setSound(false)});
await click('.rule5 button');await p.fill('[name=preset]','خانوادگی');await click('#sheet5 .primary5');await click('.setup-buttons button:last-child');
await ev(()=>{G.players[0].diceBag=[[1,2]]});await click('#board .hub-actions .go');await p.waitForFunction(()=>!!G.pending);
await p.waitForTimeout(450);await shot('buy');console.log(await ev(()=>[G.title,G.pending,db.games[G.id]?.state.pending,db.profiles]));
await p.reload();await click('.resume-btn');await ev(()=>resolveBuy(true));console.log('auction',await ev(()=>G.auction?.turnIdx));await p.fill('#auctionBid','450');await ev(()=>submitBid());await p.reload();await click('.resume-btn');console.log('restore',await ev(()=>[G.auction?.currentBid,G.auction?.turnIdx]));await shot('auction');
await ev(()=>{passBid()});await p.waitForTimeout(900);await shot('game');
console.log('state',await ev(()=>[G.phase,G.current,G.players.map(p=>p.money),BOARD[3].owner]));
assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
