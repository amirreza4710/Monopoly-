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
function screenNet(title,html,auth=false){
 popup(title,`<section class="net ${auth?'auth-form':''}"><div class="intro">${auth?'':`<img src="/icon.png" alt=""><div><b>مونوپولی آنلاین</b><small>${netName?'بازیکن · '+esc(netName):'با دوستانت، از هر کجا'}</small></div>`}</div>${html}<p id="netError" class="failure" role="alert"></p></section>`)
}
function loginNet(signup=false){
 netName=''
 screenNet(signup?'ثبت‌نام':'ورود به بازی',`${!signup&&MiniApp.canLogin()?'<button class="primary5" id="tgLogin" onclick="MiniApp.login(this)">ورود با تلگرام</button><small>حساب مستقلی با نام مستعار ساخته می‌شود. شناسهٔ عددی تلگرام برای ورود ذخیره می‌شود. برای حساب قبلی از فرم زیر استفاده کن.</small>':''}<form onsubmit="enterNet(event,'${signup?'register':'login'}')">
 <label>نام کاربری<input name="name" required dir="auto" minlength="3" maxlength="20" autocomplete="username" placeholder="نام فارسی یا لاتین، عدد یا زیرخط"></label>
 <label>رمز عبور<input type="password" name="password" required minlength="10" maxlength="128" autocomplete="${signup?'new':'current'}-password" placeholder="حداقل ۱۰ نویسه"></label>
 ${signup?'<label>تکرار رمز عبور<input type="password" name="repeat" required autocomplete="new-password"></label><small>نام کاربری برای هم‌بازی‌ها نمایش داده می‌شود. بازیابی رمز فعلاً در دسترس نیست.</small>':''}
 <button class="primary5">${signup?'ساخت حساب':'ورود'}</button></form>
 <button onclick="loginNet(${!signup})">${signup?'قبلاً ثبت‌نام کرده‌ام':'ساخت حساب جدید'}</button>`,true)
}
async function enterNet(e,op){
 e.preventDefault()
 const f=e.target,button=f.querySelector('button'),data=Object.fromEntries(new FormData(f))
 if(op==='register'&&data.password!==data.repeat){el('netError').textContent='تکرار رمز یکسان نیست.';return}
 delete data.repeat;button.disabled=true
 try{netName=(await requestGame(op,data)).name;f.reset();await Journey.authenticated()}catch(err){netError(err)}finally{button.disabled=false}
}
const demoOnly=document.documentElement.hasAttribute('data-preview')
async function connectRoom(){
 if(demoOnly)return lobbyNet()
 try{netName=(await requestGame('me')).name||'';if(netName)await lobbyNet();else Journey.auth(false,true)}catch(e){netError(e)}
}
async function lobbyNet(){
 const {rooms}=demoOnly?{rooms:[]}:await requestGame('list')
 screenNet('اتاق‌های بازی',`${demoOnly?'<small>مسیر آزمایشی است. اتاق واقعی ساخته نمی‌شود. برای امتحان کردن دعوت، کد ABC1234567 را بزن.</small>':''}<button id="joinChoice" ${inviteFromHash()?'hidden':''} onclick="this.hidden=true;el('joinForm').hidden=false;el('joinForm').elements.code.focus()">کد دعوت دارم</button>
 <form id="joinForm" ${inviteFromHash()?'':'hidden'} onsubmit="joinNet(event)"><label>کد یا لینک دعوت<input name="code" dir="ltr" maxlength="512" value="${inviteFromHash()}" autocomplete="off" required placeholder="کد ۱۰ کاراکتری یا لینک دعوت"></label><button class="primary5">پیوستن به اتاق</button></form>
 <button onclick="makeNet()">＋ ساخت اتاق خصوصی</button>
 ${rooms.length?'<b>اتاق‌های من</b><div class="recent">'+rooms.map(r=>`<button onclick="openNet('join',{code:'${r.code}'})"><bdi>${r.code}</bdi> · ${r.done?'نتیجه':r.started?'ادامه بازی':'اتاق انتظار'}</button>`).join('')+'</div>':''}
 ${demoOnly?'':'<button onclick="Journey.account(true)">خروج از حساب</button>'}`)
}
function normalizeInvite(value){
 return value.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16))
  .replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g,'').toUpperCase()
}
function inviteFromHash(hash=location.hash){
 const code=normalizeInvite(new URLSearchParams(hash.slice(1)).get('invite')||'')
 return /^[A-F0-9]{10}$/.test(code)?code:''
}
window.addEventListener('hashchange',event=>{
 const field=el('sheet5').querySelector('.net input[name=code]')
 if(!field)return
 const code=inviteFromHash()
 if(code||field.value===inviteFromHash(new URL(event.oldURL).hash)){
  if(code){el('joinForm').hidden=false;el('joinChoice').hidden=true}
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
  return MiniApp.parse(url)
 }catch{}
 return ''
}
async function shareInvite(kind){
 const code=online.code
 const url=MiniApp.link(code)||location.origin+'/#invite='+encodeURIComponent(code)
 const text='بیا با هم مونوپولی بازی کنیم!\nکد دعوت اتاق: '+code+'\nلینک بازی:'
 const message=text+'\n'+url
 const status=el('inviteStatus'),field=el('inviteManual')
 status.textContent=''
 field.hidden=true
 if(kind==='room'&&MiniApp.share(url,text))return
 if(kind==='room'&&navigator.share){
  try{
   await navigator.share({title:'دعوت به مونوپولی ایرانی',text,url})
   return
  }catch(e){
   if(e.name==='AbortError'||!status.isConnected)return
  }
 }
 const value=kind==='room'?message:kind==='link'?url:code
 try{
  await navigator.clipboard.writeText(value)
  status.textContent=kind==='room'?'لینک و کد کپی شدند. پیام را برای دوستانتان بفرستید.':kind==='link'?'لینک کپی شد.':'کد کپی شد.'
 }catch{
  if(!status.isConnected)return
  field.hidden=false
  field.value=value
  field.focus()
  field.select()
  status.textContent='متن انتخاب‌شده را دستی کپی کنید.'
 }
}
function joinNet(e){
 e.preventDefault()
 const code=parseInvite(e.target.elements.code.value)
 if(!/^[A-F0-9]{10}$/.test(code)){
  el('netError').textContent='لینک دعوت همین سایت یا کد ۱۰ کاراکتری با ارقام و حروف A تا F را وارد کنید.'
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
 if(demoOnly){
  if(op==='join'&&data.code!=='ABC1234567'){
   el('netError').textContent='برای این نمونه از کد ABC1234567 استفاده کن.'
   return
  }
  const message=op==='create'?'برای میز '+fmt(data.cap)+' نفره، لینک یا کد دعوت را برای دوستانت می‌فرستی.':'بعد از پیوستن، منتظر شروع بازی از طرف میزبان می‌مانی.'
  screenNet('نمونهٔ اتاق انتظار',`<bdi class="code">ABC1234567</bdi><p>${message}</p><small>این کد نمونه است و امکان بازی آنلاین در این پیش‌نمایش وجود ندارد.</small><button onclick="connectRoom()">بازگشت به اتاق‌ها</button>`)
  return
 }
 if(netBusy)return
 netBusy=true
 try{const room=await requestGame(op,data);epoch++;showNet(room);watchNet(epoch)
  if(inviteFromHash()){
   history.replaceState(history.state,'',location.pathname+location.search)
   Journey.invite()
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
 window.tableVoice?.cancel()
 const before=online;online=room
 if(!room.save){
  screenNet('اتاق انتظار',`<div class="inviteBox">
  <small>کد دعوت اتاق</small>
  <div class="code" id="inviteCode">${room.code}</div>
  <button class="primary5" id="shareRoom" onclick="shareInvite('room')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg>اشتراک‌گذاری اتاق</button>
  <div class="pair"><button onclick="shareInvite('code')">کپی کد دعوت</button>
  <button onclick="shareInvite('link')">کپی لینک</button></div>
  <textarea id="inviteManual" dir="auto" rows="4" readonly hidden aria-label="متن دعوت برای کپی دستی" onclick="this.select()"></textarea>
  <p id="inviteStatus" role="status"></p>
  <small>لینک و کد را فقط برای هم‌بازی‌ها بفرستید.</small></div>
  <small><span id="netStatus">متصل</span> · ${fmt(room.names.length)} از ${fmt(room.cap)} نفر · ${room.rounds?fmt(room.rounds)+' دور':'تا آخرین نفر'}</small>
  ${room.names.map((name,i)=>`<div class="seat" style="--seat:${PALETTE[i]}">${esc(name)}${i===0?' · میزبان':''}${i===room.seat?' · شما':''}</div>`).join('')}
  ${room.host?`<button class="primary5" onclick="sendNet('start')" ${room.names.length<2?'disabled':''}>شروع مسابقه</button>`:'<small>منتظر شروع بازی توسط میزبان…</small>'}
  <button onclick="exitNet();connectRoom()">بازگشت به فهرست</button>`)
  return
 }
 if(!before?.save){
  boardEvents.reset();dismiss();stopActivity();el('setup').classList.add('hidden');ensureDefs();ensureAudio()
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
 if(before?.code===room.code && room.version>before.version){
  for(const event of save.notices||[])if(event.version>before.version)boardEvents.add(event)
 }
 if(before?.save&&before.code===room.code&&room.version>before.version){
  const old=before.save.state
  const changed=fn=>G.players.some((p,i)=>fn(p,old.players[i]))
  if(G.over&&!old.over)cue('victory')
  else if(G.auction&&!old.auction)cue('auction')
  else if(changed((p,q)=>(p.stats.purchases||0)>(q.stats.purchases||0)))cue('buy')
  else if(changed((p,q)=>(p.stats.income||0)>(q.stats.income||0)))cue('rent')
  else if(changed((p,q)=>p.stats.rolls>q.stats.rolls))cue('dice')
  else if(old.current!==G.current)cue('turn')
 }
}
async function sendNet(op,value){
 window.tableVoice?.cancel()
 if(netBusy||!online)return
 const token=epoch;netBusy=true
 try{
  const room=await requestGame(op,{value,code:online.code,version:online.version})
  if(epoch===token)showNet(room)
 }catch(e){if(epoch===token){netError(e);if(el('auctionError'))el('auctionError').textContent=e.message}}
 finally{netBusy=false}
}
function exitNet(){
 window.tableVoice?.cancel()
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

function rematchRoom(){
 if(!netGame()||!G.over)return
 const {cap,rounds}=online
 exitNet()
 makeNet()
 const form=el('sheet5').querySelector('form')
 form.elements.cap.value=cap
 form.elements.rounds.value=rounds
}
