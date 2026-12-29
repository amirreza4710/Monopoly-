const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'offline05-')),file=path.join(dir,'game.html');
fs.copyFileSync('مونوپولی ۰.۵.۰.html',file);
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const errors=[];
const page=async()=>{const p=await b.newPage({viewport:{width:1024,height:768},offline:true});
p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{console.log(d.message());d.accept()});p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())});p.setDefaultTimeout(10000);
await p.goto(require('url').pathToFileURL(file).href);return p};
const p=await page(),ev=f=>p.evaluate(f);
p.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,120))});
await p.click('#addBot');
await ev(async()=>{
 const ok=window.ok=(v,s)=>{if(!v)throw Error(s);console.log('PASS '+s)};
 chooseHumans(1);while(playerConfig.length<8)addPlayerRow();playerConfig[1].style=7;
 hotseatChk.checked=false;Settings.setSpeed(.5);useRules({...defaults,trade:false,end:'rounds',limit:1});startGame();playDiceSound();await document.fonts.ready;
 ok(audioCtx&&[...document.fonts].some(f=>f.status==='loaded'),'local audio + font');
 ok(G.players.filter(x=>x.isBot).length===7,'seven bots');
 const [a,b]=G.players;window.botstyle=b.style;
 a.diceBag=[[3,4]];G.decks.chance.push(CHANCE[1]);await doRoll();
 ok(G.pending?.pos===1&&wrap5.classList.contains('focusing'),'chance move');
 resolveBuy(true);ok(G.auction?.pos===1&&wrap5.classList.contains('focusing'),'auction focus');
 const prev=JSON.stringify(copy(G.auction));toggle3D();ok(view3D&&prev===JSON.stringify(copy(G.auction)),'shared 3D auction');toggle3D();
 auctionBid.value=450;submitBid();
});
const style=await ev(()=>botstyle);await p.reload();await p.click('.resume-btn');assert.equal(await ev(()=>G.players[1].style),style);
await p.waitForFunction(()=>!G.auction,null,{timeout:18000});
await ev(()=>{console.log([G.players[0].money,BOARD[1].owner,G.log.slice(0,7)].join(' '));if(BOARD[1].owner!==0||G.players[0].money!==1250)throw Error('purchase');endTurn()});
await p.waitForFunction(()=>G.over,null,{timeout:60000});
console.log('8 player result',await ev(()=>[G.turn,G.winners,G.players.map(p=>score(p)[0])]));
await ev(()=>{newGame();usePreset('all-humans');chooseHumans(2);hotseatChk.checked=false;useRules({...defaults,end:'rounds',limit:1});startGame();G.players.forEach(x=>x.diceBag=[[1,2]])});
for(let i=0;i<2;i++)await ev(async()=>{await doRoll();if(G.pending)resolveBuy(false);endTurn()});
const hist=await ev(()=>{if(!G.over||Object.keys(db.history).length!==2)throw Error('two');newGame();backupPage();return db.history});
const downloading=p.waitForEvent('download');await ev(()=>export5(true));const dl=await downloading;
const q=await page();await q.evaluate(()=>backupPage());await q.setInputFiles('#file5',await dl.path());await q.click('#sheet5 .primary5');assert.deepEqual(await q.evaluate(()=>db.history),hist);
console.log('PASS two games transferred to new context');
assert.deepEqual(errors,[]);
}finally{await b.close();fs.unlinkSync(file);fs.rmdirSync(dir)}
})().catch(e=>{console.error(e);process.exitCode=1})
