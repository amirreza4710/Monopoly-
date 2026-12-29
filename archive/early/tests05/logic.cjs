const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const url=f=>require('url').pathToFileURL(path.resolve('مونوپولی '+f+'.html')).href;
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true});
try{
const p=await b.newPage();p.setDefaultTimeout(4500);
const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());p.on('console',m=>console.log(m.text().slice(0,120)));
await p.context().setOffline(true);
const run=(f,...args)=>p.evaluate(f,...args);
const base=()=>{hotseatChk.checked=false;Settings.setSound(false);startGame();const a=G.players[0],b=G.players[1];a.pos=1;landOn(a);resolveBuy(false);a.pos=3;landOn(a);resolveBuy(false);buildHouse(3);b.pos=3;landOn(b);mortgageProp(1);unmortgageProp(1);sendToJail(b);return [a.money,b.money,b.pos,b.jail,BOARD[3].houses,BOARD[1].mortgaged]};
await p.goto(url('۰.۴.۰'));const before=await run(base),old=await run(()=>localStorage.getItem('mono_save_v1'));
await p.goto(url('۰.۵.۰'));const legacy=await run(()=>!!localStorage.getItem('mono_save_v1'));console.log('shared across paths',legacy);
assert.deepEqual(await run(base),before);console.log('parity',before);
await run(d=>{newGame();localStorage.setItem('mono_save_v1',d);legacy5();if(Object.keys(db.games).length!==2||localStorage.getItem('mono_save_v1')!==d)throw Error('legacy');dismiss()},old);
await run(async()=>{
 const ok=(x,m)=>{if(!x)throw Error(m);console.log('PASS '+m)};
 window.fresh=(r={},num=2)=>{
 if(running)newGame();dismiss();usePreset('all-humans');while(playerConfig.length<num)addPlayerRow();hotseatChk.checked=false;useRules({...defaults,...r});Settings.setSpeed(1);startGame();return G.players
 };
 const [a,b]=fresh({income:77,luxury:0,cash:2100,bonus:310,fee:22,jail:2,rent:1.5,build:2,trade:false,auction:false,pot:true});
 a.pos=39;movePlayer(a,2);ok(a.money===2410,'start+cash');resolveCard(a,CHANCE.find(c=>c.goToStart),'chance');ok(a.money===2720,'start card');
 a.pos=4;landOn(a);ok(a.money===2643&&G.pot===77,'tax');a.pos=20;landOn(a);ok(a.money===2720&&G.pot===0&&BOARD[38].amount===0,'parking');
 sendToJail(a);payToLeaveJail();ok(!a.jail&&a.money===2698,'voluntary fee');
 sendToJail(a);a.jailTurns=1;a.diceBag=[[1,2]];await doRoll();ok(!a.jail&&a.money===2676,'forced release');
 if(G.pending)resolveBuy(true);ok(!G.auction&&!canTradeNow()&&GROUPS.brown.houseCost===100,'rule toggles');
 for(const rent of [.5,1,1.5,3]){setRules({...G.rules,rent});BOARD[5].owner=0;ok(calcRent(BOARD[5],5,null,2)===50*rent,'rent '+rent)}
 let bag=new Set;for(let i=0;i<36;i++)bag.add(rollDiceFor(a).join(','));ok(bag.size===36,'36 dice pairs');
 let [x,y]=fresh({end:'time',limit:30},4);G.current=1;lastTick=performance.now()-720000;tick();const left=G.remaining;pause5();lastTick-=600000;tick();ok(Math.abs(left-1080000)<50&&Math.abs(left-G.remaining)<50,'active time only');unpause5();lastTick=performance.now()-1080001;endTurn();stopActivity();ok(G.expired&&G.current===2&&!G.over,'finish current round');saveGame();const timed=G.id;newGame();resumeGame(timed);stopActivity();endTurn();stopActivity();endTurn();ok(G.over&&G.winners.length===4,'restored last round + tie');
 [x,y]=fresh({end:'rounds',limit:1});x.money=300;BOARD[5].owner=BOARD[15].owner=0;BOARD[15].mortgaged=true;
 const prop=BOARD.find(c=>c.price===200&&c.group);prop.owner=0;prop.houses=5;
 console.log('worth '+score(x));ok(score(x)[0]===1290&&redeemCost(BOARD[15])===110,'net worth incl hotel');x.money-=200;ok(score(x)[0]===1090,'1090 fixture');
 endTurn();endTurn();ok(G.over&&G.winners[0]===1,'round cap');
 [x,y]=fresh();const equal=()=>{x.money=y.money=5000;x.money+=score(y)[0]-score(x)[0]};
 BOARD[1].owner=0;BOARD[1].houses=5;BOARD[3].owner=1;BOARD[3].houses=4;equal();ok(compareScore(x,y)<0,'hotel');
 BOARD[1].houses=3;BOARD[3].houses=2;equal();ok(compareScore(x,y)<0,'houses');
 BOARD[3].houses=3;BOARD[5].owner=0;equal();ok(compareScore(x,y)<0,'deeds');BOARD[39].owner=1;equal();ok(compareScore(x,y)<0&&x.money>y.money,'cash');
 [x,y]=fresh();Settings.setSpeed(1);x.diceBag=[[1,2]];doRoll();const rid=G.id;await sleep(325);newGame();resumeGame(rid);await sleep(950);
 ok(G.players[0].pos===3&&G.players[0].stats.rolls===1&&G.pending?.pos===3,'mid roll recovery');
 const stored=localStorage.getItem(vaultKey),orig=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw Error()};ok(!saveGame()&&!el('saveNotice').hidden&&localStorage.getItem(vaultKey)===stored,'storage failure');Storage.prototype.setItem=orig;
 [x,y]=fresh();y.isBot=true;BOARD[1].owner=1;
 let tested=0;
 for(let style=0;style<7;style++)for(let level=0;level<4;level++){
 Object.assign(y,{style,level});const bid=botMaxBid(y,BOARD[3]);if(bid<0||bid>y.money||typeof botWantsToBuy(y,BOARD[3])!=='boolean')throw Error('bot');
 const res=botEvalTrade(y,x,[1],[],0,60,false,false);if(!Number.isFinite(res.delta))throw Error('eval');tested++
 }
 ok(tested===28,'all buyer + auction + trade combinations');
 const offer={fromId:0,toId:1,give:[],get:[1],giveMoney:300,getMoney:0,giveCard:false,getCard:false};
 ok(counter5(offer,{delta:-40})&&G.pendingOffer.getMoney===350,'counter');
 const id=G.id;newGame();resumeGame(id);respondOffer(false);ok(BOARD[1].owner===1&&G.players[0].money===1500&&!G.pendingOffer,'counter refused');counter5(offer,{delta:-40});newGame();resumeGame(id);respondOffer(true);respondOffer(true);
 ok(BOARD[1].owner===0&&G.players[0].money===1150&&G.players[1].money===1850,'counter once');
 [x,y]=fresh({},8);x.bankrupt=true;y.isBot=true;endTurn();await sleep(550);ok(G.animating||G.players.some(p=>p.stats.rolls),'spectator bot runs');finishNow();const frozen=JSON.stringify(G);await sleep(750);ok(G.over&&JSON.stringify(G)===frozen,'immediate end moving');
 [x,y]=fresh({},3);x.bankrupt=true;y.isBot=true;G.current=1;startAuction(1);finishNow();await sleep(500);ok(!G.auction&&G.over&&G.winners.length===2,'immediate end auction');
 [x,y]=fresh();x.bankrupt=true;y.isBot=true;endTurn();ok(G.over&&G.winners[0]===1,'sole survivor');
 [x,y]=fresh();const pid=uid();db.profiles[pid]={name:'تست',icon:icons5[0],shape:'car',color:PALETTE[0]};x.profile=pid;x.stats.trades=1;x.money=1800;finishMatch('آزمون');ok(db.awards[pid].includes('اولین معامله'),'profile awards');
 for(const cash of [1500,1600]){[x,y]=fresh({cash});x.profile=pid;x.money+=20;G.title='دور '+cash;finishMatch('آزمون')}
 records(pid);ok(document.querySelectorAll('.rulesDetail').length===2&&el('sheet5').textContent.includes('۳ بازی'),'rule groups');
 const hist=copy(db.history);previewBackup({history:hist});import5();ok(Object.keys(db.history).length===Object.keys(hist).length,'duplicate results');
 [x,y]=fresh({end:'time',limit:30},4);G.players.forEach(p=>p.isBot=false);G.current=1;y.diceBag=[[1,2],[3,3]];G.remaining=1;lastTick-=100;tick();await doRoll();ok(G.expired&&G.pending&&G.doubles===1,'last round double');resolveBuy(true);const last=G.id;auctionBid.value=450;submitBid();auctionBid.value=500;verifyBackup({format:'board5',data:pack(true)});newGame();resumeGame(last);ok(G.auction.currentBid===450&&G.auction.turnIdx===2,'unconfirmed bid ignored');inspect5(1);dismiss();passBid();passBid();passBid();ok(G.phase==='idle'&&G.current===1&&G.doubles===1,'extra roll after auction');await doRoll();if(G.pending)resolveBuy(false);endTurn();endTurn();endTurn();ok(G.over&&G.round===1,'last round completed after double + auction');
 [x,y]=fresh();x.profile=pid;G.turn=45;saveGame();const pack1=pack(true);
 const saved=copy(db.games[G.id]);saved.state.turn=32;
 const importOne=mode=>{previewBackup({games:{[G.id]:saved}});el('pick0').value=mode;import5()};
 importOne('skip');ok(db.games[G.id].state.turn===45,'skip');importOne('both');ok(Object.values(db.games).some(v=>v.state.turn===32)&&db.games[G.id].state.turn===45,'both');importOne('take');ok(db.games[G.id].state.turn===32,'replace');
 newGame();db=emptyDB();commit(db);previewBackup(verifyBackup({format:'board5',data:pack1}));import5();
 ok(Object.keys(db.games).length===Object.keys(pack1.games).length&&db.profiles[pid]&&db.awards[pid],'full backup');
 const current=JSON.stringify(db);let invalid=false;try{verifyBackup({format:'board5',data:{games:{[G.id]:{}}}})}catch{invalid=true}ok(invalid&&current===JSON.stringify(db),'malformed backup');
 db=emptyDB();previewBackup({games:{[G.id]:saved}});import5();resumeGame(G.id);
 ok(G.players[0].profile===null&&G.turn===32&&G.players[0].money===1500,'guest import');
});
assert.deepEqual(errors,[]);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

