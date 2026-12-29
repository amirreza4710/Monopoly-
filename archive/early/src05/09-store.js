const vaultKey='mono.local.5';
const emptyDB=()=>({profiles:{},games:{},presets:{},history:{},awards:{}});
let db=emptyDB(),storageBlocked=false;
try{const saved=localStorage.getItem(vaultKey);if(saved)db=JSON.parse(saved)}
catch{storageBlocked=true}
function commit(next){
 try{
  if(storageBlocked)throw Error();
  localStorage.setItem(vaultKey,JSON.stringify(next));db=next;
  el('saveNotice').hidden=true;return true;
 }catch{
  el('saveNotice').hidden=false;return false;
 }
}
const copy=x=>JSON.parse(JSON.stringify(x,(_,v)=>v instanceof Set?[...v]:v));
let rollBase=null;
function snapshot(){
 const state=copy(rollBase||G);
 state.remaining=G.remaining;state.expired=G.expired;
 return {state,time:Date.now(),board:BOARD.map(c=>[c.owner??null,c.houses||0,!!c.mortgaged]),random:[rngGame.state(),rngBot.state()]};
}
function saveGame(){
 if(!running||G.over||!G.players.length)return;
 const save=snapshot();
 return commit({...db,games:{...db.games,[G.id]:save}});
}
function archiveMatch(){
 let next=copy(db);delete next.games[G.id];
 const rules={...G.rules};if(rules.end==='last')delete rules.limit;
 next.history[G.id]={title:G.title,time:Date.now(),rules,reason:G.finish,players:G.players.map(p=>({
 name:p.name,profile:p.profile,won:G.winners.includes(p.id),wealth:score(p)[0],stats:p.stats,bankrupt:p.bankrupt
 }))};
 for(const p of next.history[G.id].players){
  if(!p.profile||!next.profiles[p.profile])continue;
  const earned=[...(p.won?['اولین برد']:[]),...(p.stats.trades?['اولین معامله']:[]),...(p.stats.hotel?['هتل‌دار']:[]),...(p.stats.purchases?['اولین خرید']:[])];
  next.awards[p.profile]=[...new Set([...(next.awards[p.profile]||[]),...earned])];
 }
 commit(next);
}
function resumeGame(id){
 if(!db.games[id])return;const s=copy(db.games[id]);
 stopActivity();dismiss();rollBase=null;resetFocus();
 Object.assign(G,{phase:"idle",cardClosed:false,hotseat:false,log:[]},s.state,{id,paused:false,animating:false,over:false});
 G.players.forEach(p=>{if(!db.profiles[p.profile])p.profile=null});
 if(G.auction)G.auction.active=new Set(G.auction.active);
 setRules(G.rules);
 s.board.forEach(([owner,houses,mortgaged],i)=>Object.assign(BOARD[i],{owner:owner??undefined,houses,mortgaged}));
 rngGame=mulberry32(s.random[0]);rngBot=mulberry32(s.random[1]);running=true;lastTick=performance.now();
 el('setup').classList.add('hidden');document.querySelector('#panel .news')?.remove();
 ensureDefs();ensureAudio();refreshClock();
 if(G.pendingOffer){render();showOfferModal(G.pendingOffer)}
 else if(G.auction){render();continueAuction()}
 else if(G.rolling){doRoll(true)}
 else if(shouldShowGate(G.current))showHotseatGate(G.current);
 else render();
}
function refreshResumeRow(){
 const s=Object.values(db.games).sort((a,b)=>b.time-a.time)[0],row=el('resumeRow');
 row.classList.toggle('hidden',!s);
 row.innerHTML=s?`<button class="resume-btn" onclick="resumeGame('${s.state.id}')">ادامهٔ ${esc(s.state.title)} · نوبت ${fmt(s.state.turn)}</button>`:'';
}
function popup(title,content){
 const box=el('sheet5');
 box.innerHTML=`<header><strong>${esc(title)}</strong><button type="button" aria-label="بستن" onclick="dismiss()">✕</button></header><div class="sheetBody">${content}</div>`;
 if(!box.open)box.showModal();
}
function dismiss(){el('sheet5').close()}
function options(names,values,current){
 return names.map((n,i)=>`<option value="${esc(values[i])}" ${values[i]===current?'selected':''}>${esc(n)}</option>`).join('');
}
const date5=t=>new Date(t).toLocaleString('fa-IR');
function savesPage(){
 const games=Object.values(db.games).sort((a,b)=>b.time-a.time);
 let old=false;try{old=!!localStorage.getItem('mono_save_v1')}catch{}
 popup('مسابقه‌های ذخیره‌شده',games.map(({state:g,time})=>`<article><b>${esc(g.title)}</b><p>${date5(time)} · نوبت ${fmt(g.turn)} · ${esc(g.players[g.current].name)}</p>
 <button class="primary5" onclick="resumeGame('${g.id}')">ادامه</button> <button onclick="removeGame('${g.id}')">حذف</button></article>`).join('')+(games.length?'':'<p>هنوز مسابقه‌ای ذخیره نشده است.</p>')+(old?'<button onclick="legacy5()">کپی آخرین ذخیرهٔ قابل دسترس ۰.۴.۰</button>':''));
}
function removeGame(id){
 if(!confirm('این ذخیره حذف شود؟'))return;
 const next=copy(db);delete next.games[id];if(commit(next)){refreshResumeRow();savesPage()}
}
function legacy5(){
 try{
 const d=JSON.parse(localStorage.getItem('mono_save_v1'));
 if(!d||d.v!==1||!confirm('تصمیم‌های نیمه‌تمام و دوبل‌های نسخهٔ قدیم قابل بازیابی نیستند. یک کپی ایجاد شود؟'))return;
 const id=uid(),r={...defaults,cash:d.startMoney,rent:d.rentMult,auction:d.auctionEnabled,fair:d.fairDice};
 const state={...d,id,rules:r,round:1,turn:1,title:'بازی قبلی ۰.۴.۰',remaining:1800000,pot:0,expired:false,dice:null,doubles:0,card:null,pending:null,auction:null,pendingOffer:null,rolling:false,botTradeCooldown:0};
 delete state.board;
 state.players.forEach(p=>Object.assign(p,{style:1,level:1,profile:null}));
 const game={state,board:d.board.map(c=>[c.o,c.h,!!c.m]),random:[d.seed,d.seed^12345],time:Date.now()};
 verifyGame(game,id);
 if(commit({...db,games:{...db.games,[id]:game}})){refreshResumeRow();savesPage()}
 }catch{alert('ذخیرهٔ قبلی قابل خواندن نیست.')}
}
const icons5=['🌙','🦊','🦁','🌻','🐬','🦉','🪐','🏔️','🐼','🎯','🍒','🦋'];
function profilePage(){
 popup('بازیکنان و رکوردها',`<button class="primary5" onclick="editProfile()">＋ پروفایل جدید</button>
 ${Object.entries(db.profiles).map(([id,p])=>`<article><div class="row5"><b>${esc(p.icon)} ${esc(p.name)}</b><button onclick="editProfile('${id}')">ویرایش</button><button onclick="records('${id}')">کارنامه</button></div></article>`).join('')||'<p class="hint">برای نگهداری سابقه، پروفایل بسازید و هنگام شروع، آن را از ردیف بازیکن انتخاب کنید.</p>'}`);
}
function editProfile(id=uid()){
 const p=db.profiles[id]||{name:'',shape:SHAPES[0],color:PALETTE[0]};
 popup('مشخصات بازیکن',`<form onsubmit="saveProfile(event,'${id}')"><label>نام<input name="nickname" maxlength="20" required value="${esc(p.name)}"></label>
 <div class="grid5"><label>تصویر<select name="icon">${options(icons5,icons5,p.icon)}</select></label><label>مهرهٔ محبوب<select name="shape">${options(SHAPES.map(k=>SHAPE_NAMES[k]),SHAPES,p.shape)}</select></label></div>
 <div class="rail">${PALETTE.map(c=>`<label class="sw5" style="background:${c}"><input type="radio" name="color" value="${c}" ${c===p.color?'checked':''}></label>`).join('')}</div>
 <button class="primary5">ذخیرهٔ پروفایل</button></form>`)
}
function saveProfile(e,id){
 e.preventDefault();const p=Object.fromEntries(new FormData(e.target));p.name=p.nickname.trim();delete p.nickname;
 if(!p.name)return;
 if(commit({...db,profiles:{...db.profiles,[id]:p}})){
 playerConfig.forEach((x,i)=>{if(x.profile===id)pickProfile(i,id)});renderPlayerRows();profilePage()}
}
function pickProfile(i,id){
 const p=playerConfig[i],v=db.profiles[id];p.profile=v?id:null;
 if(v){
  p.name=v.name;
  for(const k of ['shape','color'])if(!playerConfig.some(q=>q!==p&&q[k]===v[k]))p[k]=v[k];
 }
 renderPlayerRows()
}
function ruleDetails(r){
 const end=r.end==='last'?'تا آخرین نفر':fmt(r.limit)+(r.end==='rounds'?' دور':' دقیقه');
 return '<details class="rulesDetail"><summary>'+end+' · جزئیات قوانین</summary>'+fields.filter(([k])=>k!=='limit').map(([k,l])=>l+' '+fmt(r[k])).concat(Object.entries(labels).map(([k,l])=>l+(r[k]?' فعال':' غیرفعال'))).join(' · ')+'</details>';
}
function records(id){
 const rows=Object.values(db.history).sort((a,b)=>b.time-a.time).flatMap(h=>h.players.filter(p=>p.profile===id).map(p=>({...p,h})));
 const groups=new Map();
 for(const p of rows){
  const key=JSON.stringify(Object.entries(p.h.rules).sort());
  if(!groups.has(key)||groups.get(key).wealth<p.wealth)groups.set(key,p)
 }
 const wins=rows.filter(p=>p.won).length;
 popup('کارنامهٔ '+db.profiles[id].name,`<article>${fmt(rows.length)} بازی · ${fmt(wins)} برد · ${fmt(Math.round(wins*100/(rows.length||1)))}٪ پیروزی
 <p>${(db.awards[id]||[]).map(v=>'🏅 '+esc(v)).join(' · ')||'هنوز دستاوردی ثبت نشده است.'}</p></article>
 <h3>بیشترین ثروت به تفکیک قوانین</h3>${[...groups.values()].map(p=>`<article>${esc(p.h.title)} · سرمایه ${fmt(p.h.rules.cash)} · اجاره ×${fmt(p.h.rules.rent)}<b> · ${fmt(p.wealth)}</b>${ruleDetails(p.h.rules)}</article>`).join('')}
 <h3>تاریخچهٔ مسابقات</h3>${rows.map(p=>`<article>${esc(p.h.title)} · ${date5(p.h.time)}<p>${p.won?'برد':'باخت'} · ثروت ${fmt(p.wealth)} · پرتاب ${fmt(p.stats.rolls)} · معامله ${fmt(p.stats.trades||0)} · اجارهٔ دریافتی ${fmt(p.stats.income||0)}</p></article>`).join('')}`)
}

