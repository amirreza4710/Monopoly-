const {chromium}=require('playwright-core'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({offline:true,hasTouch:true}),errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,180))});p.setDefaultTimeout(9000);
const ev=f=>p.evaluate(f);
await p.goto(require('url').pathToFileURL(require('path').resolve('مونوپولی ۰.۵.۰.html')).href);
await ev(()=>{window.ok=(v,m)=>{if(!v)throw Error(m)};hotseatChk.checked=false;chooseHumans(8);Settings.setSpeed(.5);startGame()});
for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[768,1024],[1024,768],[667,375],[1920,1080]]){
await p.setViewportSize({width,height});await p.waitForTimeout(300);
await ev(()=>{
const r=board.getBoundingClientRect(),w=boardWrap.getBoundingClientRect(),btn=board.querySelector('.hub-actions .go').getBoundingClientRect();
ok(r.left>=w.left-1&&r.top>=w.top-1&&r.right<=w.right+1&&r.bottom<=w.bottom+1&&btn.width>0&&btn.bottom<w.bottom,'layout '+innerWidth+' '+JSON.stringify([r,w,btn]));
});
console.log('PASS 2D',width);
}
await p.setViewportSize({width:1366,height:768});
await ev(()=>{
for(let i=0;i<70;i++)log('خبر '+i);newsList.scrollTop=240;const top=newsList.scrollTop;log('تازه');render();ok(newsList.scrollTop>top&&newsList.firstChild.textContent==='تازه','news history');refreshNews();ok(newsList.scrollTop===0,'latest');changeNewsOrder(document.querySelector('.news-head button:last-child'));log('آخر');ok(atLatest(newsList)&&newsList.lastChild.textContent==='آخر','asc');
for(let i=0;i<8;i++){G.players[i].pos=25;onCellClick(25);ok(board.querySelector('.pcard').textContent.includes(BOARD[25].name),'info');closeCard()}
const [a,b]=G.players;b.isBot=true;b.pos=3;focusLanding(b);ok(!focusNode,'bot');BOARD[3].owner=0;focusLanding(b);ok(focusNode,'rent');resetFocus();openTrade();ok(!tradeModal.classList.contains('hidden'),'trade');closeTrade();
for(let style=0;style<7;style++)for(let level=0;level<4;level++){
 Object.assign(b,{style,level,money:1500});for(const pos of [1,3])Object.assign(BOARD[pos],{owner:1,houses:0});
 botBuildHouses(b);ok(BOARD[1].houses+BOARD[3].houses===10&&b.money===1000,'build')
}
console.log('PASS news, 8 cards, bot focus, trade, 28 builds');
toggle3D()
});
await p.waitForTimeout(900);
await ev(async()=>{
openTrade();ok(!tradeModal.classList.contains('hidden'),'trade 3D');closeTrade();
G.players[0].pos=0;G.players[0].diceBag=[[2,3]];await doRoll();ok(G.pending&&focusNode,'focus 3D');ok(G.dice.join()==='2,3','dice')
});
await p.waitForTimeout(480);await p.screenshot({path:'tests05/focus.png'});
await ev(()=>togglePanel(true));await p.setViewportSize({width:390,height:844});await p.waitForTimeout(480);
await p.screenshot({path:'tests05/mobile.png'});await ev(()=>{ok(G.pending.pos===5,'resize');togglePanel(false)});
await p.tap('#card3d .buy');await ev(()=>ok(BOARD[5].owner===0,'touch purchase'));
assert.deepEqual(errors,[]);console.log('PASS turn retained after rotation, touch buy')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

