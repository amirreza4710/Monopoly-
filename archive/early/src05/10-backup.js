const categories={games:'مسابقات',profiles:'پروفایل‌ها',presets:'قوانین شخصی',history:'تاریخچه و آمار',awards:'دستاوردها',settings:'تنظیمات ظاهری'};
const preferences=()=>({theme:Settings.theme,sound:Settings.sound,speed:Settings.speed,boardSize:Settings.boardSize});
function backupPage(){
 const rows=Object.entries(categories).map(([k,t])=>{
  const data=k==='settings'?{app:{name:'تم، صدا، اندازه و سرعت'}}:db[k];
  const entries=Object.entries(data);if(!entries.length)return '';
  return `<article><label><input type="checkbox" checked onchange="this.closest('article').querySelectorAll('[data-pack]').forEach(x=>x.checked=this.checked)"> <b>${t}</b></label>
  ${entries.map(([id,v])=>`<label class="pack"><input checked type="checkbox" data-pack="${k}" value="${id}"> ${esc(v.state?.title||v.title||v.name||db.profiles[id]?.name||'بازیکن')} ${v.time?' · '+date5(v.time):''}</label>`).join('')}</article>`
 }).join('');
 popup('پشتیبان آفلاین',`<p>برای انتقال کامل، همهٔ موارد را انتخاب کنید. فایل را در جای مطمئن نگه دارید.</p>
 <div class="rail"><button onclick="export5(true)">خروجی کامل</button><button onclick="export5(false)">خروجی انتخابی</button><button class="primary5" onclick="el('file5').click()">ورود فایل</button></div>
 <input hidden id="file5" type="file" accept=".json" onchange="readBackup(this)">${rows}`)
}
function pack(full){
 const data={...db,settings:{app:preferences()}};
 if(full)return copy(data);
 const part={};
 for(const x of document.querySelectorAll('[data-pack]:checked')){
   const k=x.dataset.pack;(part[k]??={})[x.value]=data[k][x.value];
 }
 return copy(part)
}
function export5(full){
 const data=pack(full);if(!Object.keys(data).length)return alert('یک مورد را انتخاب کنید.');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'board5',data})],{type:'application/json'}));
 a.download='monopoly-05-'+Date.now()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function require5(ok){if(!ok)throw Error('invalid')}
const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
const integer5=n=>Number.isSafeInteger(n)&&n>=0;
function checkRules(r){
 require5(['last','time','rounds'].includes(r.end));
 for(const [k,,min,max,step] of fields)require5((k==='limit'&&r.end==='last'&&r[k]===undefined)||(Number.isFinite(r[k])&&r[k]>=min&&r[k]<=max&&(step||integer5(r[k]))));
 for(const k in labels)require5(typeof r[k]==='boolean');
}
function verifyGame(s,id){
 const g=s.state,n=g.players.length;
 const player=i=>integer5(i)&&i<n,cell=i=>integer5(i)&&i<40;
 require5(g.id===id&&Array.isArray(g.players)&&n>=2&&n<=8&&player(g.current)&&integer5(g.round)&&integer5(g.turn)&&Number.isFinite(s.time)&&typeof g.title==='string'&&!g.over);
 checkRules(g.rules);
 require5(s.board.length===40&&s.board.every(([o,h,m])=>(o===null||player(o))&&integer5(h)&&h<=5&&typeof m==='boolean'));
 require5(s.random.length===2&&s.random.every(Number.isInteger)&&Array.isArray(g.log)&&Number.isFinite(g.remaining));
 g.players.forEach((p,i)=>require5(p.id===i&&cell(p.pos)&&integer5(p.money)&&typeof p.name==='string'&&PALETTE.includes(p.color)&&SHAPES.includes(p.shape)&&(!p.profile||validId(p.profile))&&p.stats&&Array.isArray(p.jailFreeCards)&&(!p.isBot||integer5(p.style)&&p.style<7&&integer5(p.level)&&p.level<4)));
 for(const k of ['chance','cc'])require5(Array.isArray(g.decks[k])&&g.decks[k].every(c=>(k==='chance'?CHANCE:CC).some(v=>JSON.stringify(v)===JSON.stringify(c))));
 const pair=d=>Array.isArray(d)&&d.length===2&&d.every(x=>integer5(x)&&x>=1&&x<=6);
 require5(g.log.every(m=>typeof m==='string')&&g.jailFreeHeld&&['idle','rolled','auction',undefined].includes(g.phase));
 for(const p of g.players)require5((!p.diceBag||Array.isArray(p.diceBag)&&p.diceBag.every(pair))&&integer5(p.stats.rolls)&&p.jailFreeCards.every(k=>['cc','chance'].includes(k)));
 s.board.forEach(([o,h,m],i)=>require5((o===null||BOARD[i].price)&&(!h||o!==null&&BOARD[i].t==='prop')));
 if(g.card)require5(cell(g.card.pos));
 if(g.pending)require5(g.pending.type==='buy'&&cell(g.pending.pos)&&BOARD[g.pending.pos].price&&s.board[g.pending.pos][0]===null);
 if(g.dice||g.rolling)require5(g.dice.length===2&&g.dice.every(x=>integer5(x)&&x>=1&&x<=6));
 if(g.auction){
  const a=g.auction;
  require5(Array.isArray(a.order)&&Array.isArray(a.active)&&integer5(a.turnIdx)&&a.minIncrement>0&&integer5(a.minIncrement)&&a.order.every(i=>!g.players[i].isBot||integer5(a.botMaxBids[i])));
  require5(cell(a.pos)&&a.order.every(player)&&a.active.every(player)&&a.active.includes(a.order[a.turnIdx])&&integer5(a.currentBid)&&a.botMaxBids&&Array.isArray(a.history)&&(a.highestBidder===null||player(a.highestBidder)));
 }
 if(g.pendingOffer){const o=g.pendingOffer;require5(player(o.fromId)&&player(o.toId)&&o.give.every(cell)&&o.get.every(cell)&&integer5(o.giveMoney)&&integer5(o.getMoney))}
}
function verifyBackup(input){
 require5(input.format==='board5'&&input.data&&Object.keys(input.data).length);
 for(const [k,list] of Object.entries(input.data)){
  require5(Object.hasOwn(categories,k)&&list&&typeof list==='object'&&!Array.isArray(list));
  for(const [id,v] of Object.entries(list)){
   require5(k==='settings'?id==='app':validId(id));
   if(k==='games')verifyGame(v,id);
   if(k==='profiles')require5(typeof v.name==='string'&&icons5.includes(v.icon)&&PALETTE.includes(v.color)&&SHAPES.includes(v.shape));
   if(k==='awards')require5(Array.isArray(v)&&v.every(x=>typeof x==='string'));
   if(k==='history'){checkRules(v.rules);require5(typeof v.title==='string'&&Number.isFinite(v.time)&&Array.isArray(v.players)&&v.players.length>=2&&v.players.every(p=>typeof p.name==='string'&&integer5(p.stats.rolls)&&Number.isFinite(p.wealth)&&(!p.profile||validId(p.profile))))}
   if(k==='presets'){require5(typeof v.name==='string');checkRules(v.rules)}
   if(k==='settings')require5(THEMES.some(t=>t.id===v.theme)&&Number.isFinite(v.speed)&&v.speed>=.5&&v.speed<=10&&Number.isFinite(v.boardSize)&&v.boardSize>=.6&&v.boardSize<=2&&typeof v.sound==='boolean');
  }
 }
 return input.data;
}
let previewRows=[];
async function readBackup(input){
 try{previewBackup(verifyBackup(JSON.parse(await input.files[0].text())))}
 catch{input.value='';alert('فایل ناقص یا ناسازگار است. اطلاعات فعلی حفظ شد.')}
}
function previewBackup(data){
 previewRows=[];
 let html='';
 for(const [k,list] of Object.entries(data))for(const [id,v] of Object.entries(list)){
   const prev=k==='settings'?preferences():db[k][id];
   const index=previewRows.push({k,id,v})-1;
   const describe=x=>k==='games'?esc(x.state.title)+' · نوبت '+fmt(x.state.turn)+' · '+date5(x.time):k==='settings'?esc(THEMES.find(t=>t.id===x.theme)?.name)+' · '+fmt(x.boardSize*100)+'٪':k==='awards'?x.map(esc).join('، '):esc(x.name||x.title)+(x.rules?ruleDetails(x.rules):'')+(x.time?' · '+date5(x.time):'');
   html+=`<article><b>${categories[k]}</b><p>پشتیبان · ${describe(v)}</p>${prev?'<p>دستگاه · '+describe(prev)+'</p>':''}
    <select id="pick${index}">${prev?'<option value="skip">حفظ نسخهٔ دستگاه</option><option value="take">جایگزینی با پشتیبان</option>'+(['games','presets','profiles'].includes(k)?'<option value="both">نگهداری هر دو</option>':''):'<option value="take">افزودن</option><option value="skip">صرف‌نظر</option>'}</select></article>`;
 }
 popup('مقایسه و بازیابی',html+'<button class="primary5" onclick="import5()">تأیید انتخاب‌ها</button>')
}
function import5(){
 const next=copy(db),remap={};let prefs;
 const rows=previewRows.map((x,i)=>({...x,choice:el('pick'+i).value}));
 for(const x of rows)if(x.k==='profiles'&&x.choice==='both')remap[x.id]=uid();
 for(const {k,id,v,choice} of rows){
  if(choice==='skip')continue;
  if(k==='settings'){prefs=v;continue}
  const key=remap[id]||(choice==='both'?uid():id),value=copy(v);
  if(k==='games'){value.state.id=key;if(choice==='both')value.state.title+=' · کپی'}
  if(choice==='both'&&['profiles','presets'].includes(k))value.name+=' · کپی';
  if(k==='games'||k==='history')for(const p of (value.state||value).players){
   if(p.profile)p.profile=remap[p.profile]||p.profile;
   if(k==='games'&&!next.profiles[p.profile]&&!rows.some(x=>x.k==='profiles'&&(remap[x.id]||x.id)===p.profile&&x.choice!=='skip'))p.profile=null;
  }
  next[k][key]=value;
 }
 if(!commit(next))return alert('فضای کافی برای بازیابی وجود ندارد.');
 if(prefs){for(const k of Object.keys(preferences()))Settings[k]=prefs[k];Settings.save();Settings.apply(false)}
 dismiss();refreshResumeRow();renderPlayerRows();toast('بازیابی انجام شد')
}

