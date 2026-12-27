'use strict'
let online=null,netName='',netTimer,netBusy=false,epoch=0
function netGame(){return !!online?.save}
function waitingOnline(){
 const name=G.players[G.pendingOffer?.toId??G.current]?.name
 return `<div class="thinking">منتظر ${esc(name)}…</div>`
}
async function requestGame(op,data={}){
 const response=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,op}),signal:AbortSignal.timeout(12000)})
 if(!response.headers.get('content-type')?.includes('application/json'))throw Error('پاسخ سرور دریافت نشد.')
 const json=await response.json()
 if(!response.ok)throw Object.assign(Error(json.error),{status:response.status})
 return json
}
function netError(e){
 const msg=e.status?e.message:'ارتباط برقرار نشد. اینترنت را بررسی کنید.'
 if(el('sheet5').open&&el('netError'))el('netError').textContent=msg
 else toast(msg,'error')
}
function screenNet(title,html){
 popup(title,`<section class="net"><div class="intro"><img src="/icon.png" alt=""><div><b>مونوپولی آنلاین</b><small>${netName?'بازیکن · '+esc(netName):'با دوستانت، از هر کجا'}</small></div></div>${html}<p id="netError" class="failure" role="alert"></p></section>`)
}
function loginNet(signup=false){
 netName=''
 screenNet(signup?'ثبت‌نام':'ورود به بازی',`<form onsubmit="enterNet(event,'${signup?'register':'login'}')">
 <label>نام کاربری<input name="name" required dir="auto" minlength="3" maxlength="20" autocomplete="username" placeholder="نام فارسی یا لاتین، عدد یا زیرخط"></label>
 <label>رمز عبور<input type="password" name="password" required minlength="10" maxlength="128" autocomplete="${signup?'new':'current'}-password" placeholder="حداقل ۱۰ نویسه"></label>
 ${signup?'<label>تکرار رمز عبور<input type="password" name="repeat" required autocomplete="new-password"></label><small>نام کاربری برای هم‌بازی‌ها نمایش داده می‌شود. بازیابی رمز فعلاً در دسترس نیست.</small>':''}
 <button class="primary5">${signup?'ساخت حساب':'ورود'}</button></form>
 <button onclick="loginNet(${!signup})">${signup?'قبلاً ثبت‌نام کرده‌ام':'ساخت حساب جدید'}</button>`)
}
async function enterNet(e,op){
 e.preventDefault()
 const f=e.target,button=f.querySelector('button'),data=Object.fromEntries(new FormData(f))
 if(op==='register'&&data.password!==data.repeat){el('netError').textContent='تکرار رمز یکسان نیست.';return}
 delete data.repeat;button.disabled=true
 try{netName=(await requestGame(op,data)).name;f.reset();await lobbyNet()}catch(err){netError(err)}finally{button.disabled=false}
}
async function connectRoom(){
 try{netName=(await requestGame('me')).name||'';if(netName)await lobbyNet();else loginNet()}catch(e){netError(e)}
}
async function lobbyNet(){
 const {rooms}=await requestGame('list')
 screenNet('اتاق‌های بازی',`<form onsubmit="joinNet(event)"><label>کد یا لینک دعوت<input name="code" dir="ltr" maxlength="512" value="${inviteFromHash()}" autocomplete="off" required placeholder="کد ۱۰ کاراکتری یا لینک دعوت"></label><button class="primary5">پیوستن به اتاق</button></form>
 <button onclick="makeNet()">＋ ساخت اتاق خصوصی</button>
 ${rooms.length?'<b>اتاق‌های من</b><div class="recent">'+rooms.map(r=>`<button onclick="openNet('join',{code:'${r.code}'})"><bdi>${r.code}</bdi> · ${r.done?'نتیجه':r.started?'ادامه بازی':'اتاق انتظار'}</button>`).join('')+'</div>':''}
 <button onclick="requestGame('logout').then(()=>loginNet()).catch(netError)">خروج از حساب</button>`)
}
function normalizeInvite(value){
 return value.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
  .replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').toUpperCase()
}
function inviteFromHash(hash=location.hash){
 const code=normalizeInvite(new URLSearchParams(hash.slice(1)).get('invite')||'')
 return /^[A-Z0-9]{10}$/.test(code)?code:''
}
function markInvite(){
 const hint=el('onlineBtn')?.querySelector('small')
 if(hint)hint.textContent=inviteFromHash()?'دعوت به اتاق':'ورود یا ثبت‌نام'
}
markInvite()
window.addEventListener('hashchange',event=>{
 markInvite()
 const field=el('sheet5').querySelector('.net input[name=code]')
 if(!field)return
 const code=inviteFromHash()
 if(code||field.value===inviteFromHash(new URL(event.oldURL).hash)){
  field.value=code
  el('netError').textContent=''
 }
})
function parseInvite(value){
 const raw=value.trim()
 if(!/^https?:\/\//i.test(raw))return normalizeInvite(raw)
 try{
  const url=new URL(raw)
  if(url.origin===location.origin&&url.pathname==='/')return inviteFromHash(url.hash)
 }catch{}
 return ''
}
async function shareInvite(button,link){
 const code=online.code
 const value=link?location.origin+'/#invite='+encodeURIComponent(code):code
 try{
  if(link&&navigator.share){
   await navigator.share({title:'دعوت به مونوپولی ایرانی',url:value})
   return
  }
 }catch(e){if(e.name==='AbortError')return}
 try{
  await navigator.clipboard.writeText(value)
  button.textContent=link?'لینک کپی شد':'کد کپی شد'
 }catch{
  if(!button.isConnected)return
  const field=el('inviteManual')
  field.hidden=false
  field.value=value
  field.focus()
  field.select()
  el('netError').textContent='متن انتخاب‌شده را دستی کپی کنید.'
 }
}
function joinNet(e){
 e.preventDefault()
 const code=parseInvite(e.target.elements.code.value)
 if(!/^[A-Z0-9]{10}$/.test(code)){
  el('netError').textContent='لینک دعوت همین سایت یا کد ۱۰ کاراکتری شامل حروف انگلیسی و رقم را وارد کنید.'
  return
 }
 openNet('join',{code})
}
function makeNet(){
 screenNet('اتاق جدید',`<form onsubmit="event.preventDefault();openNet('create',{cap:+this.cap.value,rounds:+this.rounds.value})">
 <label>ظرفیت اتاق<select name="cap">${options([2,3,4,5,6,7,8].map(fmt),[2,3,4,5,6,7,8],4)}</select></label>
 <label>پایان بازی<select name="rounds">${options(['تا آخرین بازیکن','۱ دور آزمایشی','۵ دور','۱۰ دور','۲۰ دور','۵۰ دور'],[0,1,5,10,20,50],10)}</select></label>
 <small>قوانین کلاسیک · بازیکنان انسانی · امکان ادامه در دستگاه دیگر با همین حساب</small>
 <button class="primary5">ساخت اتاق</button></form><button onclick="connectRoom()">بازگشت</button>`)
}
async function openNet(op,data){
 if(netBusy)return
 netBusy=true
 try{const room=await requestGame(op,data);epoch++;showNet(room);watchNet(epoch)
  if(inviteFromHash()){
   history.replaceState(history.state,'',location.pathname+location.search)
   markInvite()
  }}
 catch(e){if(e.status===401)loginNet();netError(e)}finally{netBusy=false}
}
function watchNet(token){
 clearTimeout(netTimer)
 if(!online||epoch!==token||online.save?.state.over)return
 netTimer=setTimeout(async()=>{
  if(!online||epoch!==token)return
  if(!netBusy)try{
   const r=await requestGame('poll',{code:online.code,version:online.version})
   if(online&&epoch===token&&!netBusy&&!r.same&&r.version>online.version)showNet(r)
   if(el('netStatus'))el('netStatus').textContent='متصل'
  }catch(e){
   if(epoch!==token)return
   if(e.status===401){exitNet();loginNet();return}
   if(el('netStatus'))el('netStatus').textContent='اتصال مجدد…'
  }
  if(epoch===token)watchNet(token)
 },document.hidden?6000:1400)
}
function showNet(room){
 const before=online;online=room
 if(!room.save){
  screenNet('اتاق انتظار',`<p>کد زیر را فقط برای هم‌بازی‌ها بفرستید.</p><div class="code" id="inviteCode">${room.code}</div>
  <div class="pair"><button onclick="shareInvite(this,false)">کپی کد دعوت</button>
  <button onclick="shareInvite(this,true)">${navigator.share?'اشتراک لینک':'کپی لینک'}</button></div>
  <input id="inviteManual" dir="ltr" readonly hidden aria-label="متن دعوت برای کپی دستی" onclick="this.select()">
  <small><span id="netStatus">متصل</span> · ${fmt(room.names.length)} از ${fmt(room.cap)} نفر · ${room.rounds?fmt(room.rounds)+' دور':'تا آخرین نفر'}</small>
  ${room.names.map((name,i)=>`<div class="seat" style="--seat:${PALETTE[i]}">${esc(name)}${i===0?' · میزبان':''}${i===room.seat?' · شما':''}</div>`).join('')}
  ${room.host?`<button class="primary5" onclick="sendNet('start')" ${room.names.length<2?'disabled':''}>شروع مسابقه</button>`:'<small>منتظر شروع بازی توسط میزبان…</small>'}
  <button onclick="exitNet();connectRoom()">بازگشت به فهرست</button>`)
  return
 }
 if(!before?.save){
  dismiss();stopActivity();el('setup').classList.add('hidden');ensureDefs();ensureAudio()
 }
 resetFocus();closeTrade();hideAuctionModal();el('offerModal').classList.add('hidden')
 const save=room.save
 Object.assign(G,structuredClone(save.state))
 if(G.auction)G.auction.active=new Set(G.auction.active)
 setRules(G.rules)
 save.board.forEach(([owner,houses,mortgaged],i)=>Object.assign(BOARD[i],{owner:owner??undefined,houses,mortgaged}))
 running=true;lastTick=performance.now()
 const news=el('newsList'),stay=news&&!atLatest(news),distance=stay?news.scrollHeight-news.scrollTop:0
 render();refreshNews()
 if(stay&&el('newsList'))el('newsList').scrollTop=el('newsList').scrollHeight-distance
 if(G.auction)renderAuctionModal()
 if(G.pendingOffer?.toId===room.seat)showOfferModal(G.pendingOffer)
 if(G.pending&&room.seat===G.current)focus5(G.pending.pos)
 if(before?.save&&G.dice&&G.players[G.current].stats.rolls>before.save.state.players[G.current].stats.rolls)playDiceSound()
}
async function sendNet(op,value){
 if(netBusy||!online)return
 const token=epoch;netBusy=true
 try{
  const room=await requestGame(op,{value,code:online.code,version:online.version})
  if(epoch===token)showNet(room)
 }catch(e){if(epoch===token){netError(e);if(el('auctionError'))el('auctionError').textContent=e.message}}
 finally{netBusy=false}
}
function exitNet(){
 epoch++;clearTimeout(netTimer)
 if(netGame()){running=false;localHome()}
 online=null;dismiss()
}
el('sheet5').addEventListener('close',()=>{if(online&&!netGame()&&!el('sheet5').open)exitNet()})
const localHome=newGame,localSave=saveGame,localPause=pause5,renderLocalPanel=renderPanel
newGame=function(){if(netGame())exitNet();else localHome()}
pause5=function(){if(netGame()){exitNet();connectRoom()}else localPause()}
saveGame=function(){if(!netGame())return localSave()}
renderPanel=function(){
 renderLocalPanel()
 if(netGame()){
 const bar=el('panel').querySelector('.bar5')
 if(bar){const tag=document.createElement('div');tag.className='onlineTag';tag.innerHTML=`<span id="netStatus">متصل</span> · ${esc(netName)} · ${online.code}`;bar.after(tag)}
 }
}
for(const op of ['doRoll','resolveBuy','endTurn','buildHouse','mortgageProp','unmortgageProp','useJailFreeCard','payToLeaveJail','respondOffer','submitBid','passBid','proposeTrade']){
 const old=window[op]
 window[op]=function(...args){
  if(!netGame())return old(...args)
  let value=args[0]
  if(op==='submitBid')value=Number(el('auctionBid').value)
  if(op==='proposeTrade'){
   if(!tradeState)return
   value={...tradeState,toId:tradeState.targetId,give:[...tradeState.give],get:[...tradeState.get]}
  }
  return sendNet(op,value)
 }
}
