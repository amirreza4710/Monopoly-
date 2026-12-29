const el=id=>document.getElementById(id);
const uid=()=>crypto.randomUUID();
const defaults={cash:1500,bonus:200,rent:1,build:1,income:200,luxury:100,jail:3,fee:50,auction:true,trade:true,fair:true,pot:false,end:'last',limit:30};
const fields=[
 ['cash','سرمایهٔ اولیه',1,100000],['bonus','جایزهٔ عبور از شروع',0,10000],
 ['rent','ضریب اجاره',.5,3,.1],['build','ضریب هزینهٔ ساخت',.1,5,.1],
 ['income','مالیات درآمد',0,10000],['luxury','مالیات تجملات',0,10000],
 ['jail','تعداد نوبت زندان',1,20],['fee','هزینهٔ آزادی',0,10000],
 ['limit','دقیقه یا تعداد دور',1,999]
];
const labels={auction:'مزایده',trade:'معامله',fair:'تاس متوازن',pot:'پرداخت صندوق مالیات به مسافر پارک'};
let rules={...defaults},running=false,lastTick=0;
const costs=Object.fromEntries(Object.entries(GROUPS).map(([k,v])=>[k,v.houseCost]));
function setRules(r){
 G.rules={...defaults,...r};
 G.startMoney=r.cash;G.rentMult=r.rent;G.auctionEnabled=r.auction;G.fairDice=r.fair;
 BOARD[4].amount=r.income; BOARD[38].amount=r.luxury;
 for(const [k,cost] of Object.entries(costs))GROUPS[k].houseCost=Math.round(cost*r.build);
 DESCS.go='پاداش عبور از شروع '+fmt(r.bonus)+' هزار تومان';
 DESCS.parking=r.pot?'دریافت مالیات‌های جمع‌شده':'استراحت در پارک';
}
function initMatch(){
 const r=activeRules();
 setRules(r);
 Object.assign(G,{id:uid(),title:el('matchTitle').value.trim()||playerConfig.map(p=>p.name).join('، '),turn:1,round:1,pot:0,remaining:r.limit*60000,expired:false,paused:false,botTradeCooldown:0,finish:null,winners:[],focus:null});
 running=true;lastTick=performance.now();
}
function activeRules(){
 const r={...rules,fair:el('fairDiceChk').checked,auction:el('auctionChk').checked};
 if(el('fastEndChk').checked)Object.assign(r,{cash:1000,rent:1.5});
 return r;
}
function useRules(r){
 rules={...r};el('fairDiceChk').checked=r.fair;el('auctionChk').checked=r.auction;el('fastEndChk').checked=false;
 ruleSummary();
}
function ruleSummary(){
 const r=activeRules();
 el('ruleSummary').textContent='سرمایه '+fmt(r.cash)+'  ·  اجاره ×'+fmt(r.rent)+'  ·  '+(r.end==='last'?'تا آخرین نفر':fmt(r.limit)+(r.end==='time'?' دقیقه':' دور'));
}
function rulesPage(r=activeRules()){
 const presets=Object.entries(db.presets);
 popup('قوانین مسابقه',`<div class="rail"><button onclick="rulesPage(defaults)">کلاسیک</button><button onclick="rulesPage({...defaults,cash:1000,rent:1.5})">سریع</button>${presets.map(([id,v])=>`<button onclick="rulesPage(db.presets['${id}'].rules)">${esc(v.name)}</button>`).join('')}</div>
 <p class="hint">مبالغ به هزار تومان است. برای غیرفعال‌کردن هر مالیات، عدد صفر را وارد کنید.</p>
 <form onsubmit="storeRules(event)"><div class="grid5">${fields.map(([k,title,min,max,step=1])=>`<label>${title}<input required type="number" name="${k}" min="${min}" max="${max}" step="${step}" value="${r[k]}"></label>`).join('')}
 <label>پایان بازی<select name="end" onchange="this.form.elements.limit.disabled=this.value==='last'">${options(['تا آخرین نفر','زمان فعال','تعداد دور'],['last','time','rounds'],r.end)}</select></label>
 ${Object.entries(labels).map(([k,t])=>`<label><input type="checkbox" name="${k}" ${r[k]?'checked':''}> ${t}</label>`).join('')}</div>
 <input name="preset" placeholder="نام برای ذخیرهٔ قوانین (اختیاری)" maxlength="40">
 <button class="primary5">اعمال قوانین</button></form>`);
 el('sheet5').querySelector('[name=limit]').disabled=r.end==='last';
}
function storeRules(e){
 e.preventDefault();const f=e.target.elements,r={...defaults,end:f.end.value};
 for(const [k] of fields)r[k]=Number(f[k].value)||0;
 if(r.end==='last')r.limit=30;
 for(const k in labels)r[k]=f[k].checked;
 const name=f.preset.value.trim();
 if(name){const id=Object.keys(db.presets).find(i=>db.presets[i].name===name)||uid();
 if(!commit({...db,presets:{...db.presets,[id]:{name,rules:r}}}))return}
 useRules(r);dismiss();
}
function redeemCost(c){return Math.ceil(c.price*55/100)}
function score(p){
 const own=BOARD.filter(c=>c.owner===p.id);
 let net=p.money,houses=0,hotels=0;
 for(const c of own){
   net+=c.price-(c.mortgaged?redeemCost(c):0);
   if(c.houses){net+=GROUPS[c.group].houseCost*c.houses;if(c.houses===5)hotels++;else houses+=c.houses}
 }
 return [net,hotels,houses,own.length,p.money];
}
function compareScore(a,b){
 const x=score(a),y=score(b);
 for(let i=0;i<x.length;i++)if(x[i]!==y[i])return y[i]-x[i];
 return 0;
}
function spectating(){return running&&!G.over&&G.players.length&&!humansAliveCount()}
function finishMatch(reason){
 if(G.over)return;
 const alive=G.players.filter(p=>!p.bankrupt).sort(compareScore);
 G.winners=alive.filter(p=>compareScore(p,alive[0])===0).map(p=>p.id);
 G.finish=reason;G.over=true;G.animating=false;G.rolling=false;rollBase=null;G.paused=false;G.pending=G.pendingOffer=G.card=G.auction=null;
 stopActivity();resetFocus();hideAuctionModal();el('offerModal').classList.add('hidden');
 log('🏆 '+champions());archiveMatch();
}
function champions(){return G.winners.map(id=>G.players[id].name).join(' و ')+(G.winners.length>1?' • برد مشترک':' • برنده')}
function checkWin(){
 if(G.players.filter(p=>!p.bankrupt).length<=1)finishMatch('پایان رقابت');
}
function finishNow(){if(spectating()){finishMatch('پایان فوری');render()}}
function podium(){
 return `<div class="hub"><div class="hub-logo">🏆 ${esc(champions())}</div><b>${esc(G.finish)} · ثروت خالص</b>
 ${G.players.filter(p=>!p.bankrupt).sort(compareScore).map(p=>`<div class="pchip" style="--pc:${p.color}">${esc(p.name)} · ${fmt(score(p)[0])}</div>`).join('')}
 <button class="hbtn go" onclick="newGame()">بازگشت به خانه</button></div>`;
}
function tick(){
 const now=performance.now(),dt=now-lastTick;lastTick=now;
 if(!running||G.over||G.paused||document.hidden||el('break5').open||G.rules.end!=='time'||G.expired)return;
 G.remaining=Math.max(0,G.remaining-dt);
 if(!G.remaining){G.expired=true;log('زمان تمام شد؛ دور جاری را کامل کنید.');saveGame()}
}
function clockText(){
 const sec=Math.ceil(G.remaining/1000);
 return 'دور '+fmt(G.round)+(G.rules.end==='rounds'?' از '+fmt(G.rules.limit):G.rules.end==='time'?G.expired?' • دور آخر':' • '+fmt(Math.floor(sec/60))+':'+String(sec%60).padStart(2,'0').replace(/\d/g,x=>'۰۱۲۳۴۵۶۷۸۹'[x]):'');
}
function refreshClock(){
 const bar=el('clock5');if(bar&&running)bar.textContent=clockText();
 el('stop5').hidden=!spectating();
}
setInterval(()=>{tick();refreshClock()},300);
function paused5(){return document.hidden||el('break5').open||G.paused}
function pause5(){
 if(!running||G.over)return;tick();saveGame();el('break5').showModal();
}
function unpause5(){el('break5').close();lastTick=performance.now();if(running)scheduleBot()}
function stopActivity(){
 animGen++;botGen++;clearTimeout(botTimer);clearTimeout(auctionBotTimer);tradeState=null;
}
document.addEventListener('visibilitychange',()=>{lastTick=performance.now();if(document.hidden)saveGame();else if(running)scheduleBot()});
window.addEventListener('pagehide',()=>saveGame());
setInterval(()=>{if(running&&!G.over&&!paused5()&&G.rules.end==='time')saveGame()},5000);

