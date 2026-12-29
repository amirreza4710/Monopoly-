const personalities=['محافظه‌کار','متعادل','تهاجمی','معامله‌گر','سرمایه‌گذار','غیرقابل‌پیش‌بینی','انحصارشکن','تصادفی'];
const skills=['آسان','معمولی','سخت','حرفه‌ای'];
const lineup=['پریسا','آرش','کاوه','نیلوفر','بهرام','لیلا','سینا'];
function playerTools(p,i){
 if(!p.isBot)return `<select class="playerTools" aria-label="پروفایل بازیکن" onchange="pickProfile(${i},this.value)"><option value="">مهمان</option>${Object.entries(db.profiles).map(([id,v])=>`<option value="${id}" ${p.profile===id?'selected':''}>${esc(v.icon)} ${esc(v.name)}</option>`).join('')}</select>`;
 return `<div class="playerTools airow"><select aria-label="ربات آماده" onchange="presetBot(${i},this.value)"><option value="">ربات آماده</option>${options(lineup,[0,1,2,3,4,5,6],null)}</select>
 <select aria-label="شخصیت" onchange="playerConfig[${i}].style=+this.value">${options(personalities,[0,1,2,3,4,5,6,7],p.style??1)}</select>
 <select aria-label="دشواری" onchange="playerConfig[${i}].level=+this.value">${options(skills,[0,1,2,3],p.level??1)}</select></div>`
}
function presetBot(i,v){
 if(v==='')return;
 const bot=playerConfig[i],name=lineup[v];
 Object.assign(bot,{style:+v,level:[0,1,2,3,3,1,2][v],name:playerConfig.some(p=>p!==bot&&p.name===name)?name+' '+fmt(i+1):name});
 renderPlayerRows();
}
function reserve5(p){
 const style=[1.7,1,.46,.92,.85,.35+(p.mood??.5)*1.45,1][p.style]??1;
 return Math.round(Math.min(G.startMoney*.25,150*G.startMoney/1500)*style*(p.level===0?.35:1))
}
function buildReturn(c){return (c.rent[c.houses+1]-c.rent[c.houses]*(c.houses?1:2))*G.rentMult/GROUPS[c.group].houseCost}
function budget5(p,cell){
 const set=BOARD.filter(c=>c.group&&c.group===cell.group);
 const owned=set.filter(c=>c.owner===p.id).length;
 const full=set.length&&owned===set.length-1;
 const block=set.length&&G.players.some(q=>q!==p&&!q.bankrupt&&set.filter(c=>c.owner===q.id).length===set.length-1);
 let weight=1;
 if(p.level>0)weight+=full?.55:owned?.16:0;
 if(p.level>=2){
  const yields=BOARD.filter(c=>canBuildOn(p,c)).map(buildReturn);
  const roi=cell.rent?cell.rent[0]*G.rentMult/cell.price:.12;
  weight+=Math.min(.25,roi*2)-(!full&&Math.max(0,...yields)>.16?.24:0);
 }
 if(p.level===3){
  const deals=BOARD.some(c=>c.owner!=null&&c.owner!==p.id&&c.group&&BOARD.filter(x=>x.group===c.group&&x.owner!==p.id).length===1);
  weight+=block?.24:deals&&!full?-.13:.07;
 }
 weight+=[-.13,0,full?.55:.23,.08,owned?.2:-.05,(p.mood??.5)-.5,block?.72:0][p.style]||0;
 const floor=full&&p.style!==0?.25:1;
 return Math.max(0,Math.min(Math.floor(cell.price*weight),p.money-Math.floor(reserve5(p)*floor)));
}
function counter5(o,res){
 if(!Number.isFinite(res.delta)||res.delta< -Math.max(150,G.startMoney*.3)||!o.get.length&&!o.give.length)return false;
 const increase=Math.max(10,Math.ceil((-res.delta+1)/8.5)*10);
 const net=o.giveMoney-o.getMoney+increase;
 const counter={fromId:o.toId,toId:o.fromId,give:o.get,get:o.give,giveCard:o.getCard,getCard:o.giveCard,
  giveMoney:Math.max(0,-net),getMoney:Math.max(0,net),counter:true};
 if(!validateTradeNow(counter))return false;
 log('پیشنهاد متقابل '+G.players[o.toId].name);
 showOfferModal(counter);return true
}

