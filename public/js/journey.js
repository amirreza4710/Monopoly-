// Keep the choice of route separate from the match state and random streams.
function createJourney(game){
  const byId=id=>document.getElementById(id)
  const card=document.querySelector('.setup-card')
  const roster=/** @type {HTMLElement} */ (card.querySelector('.roster'))
  const levelSelect=/** @type {HTMLSelectElement} */ (byId('levelAll'))
  const matchTitle=/** @type {HTMLInputElement} */ (byId('matchTitle'))
  const library=/** @type {HTMLDialogElement} */ (byId('library'))
  const handoff=/** @type {HTMLInputElement} */ (byId('hotseatChk'))
  const fastEnd=/** @type {HTMLInputElement} */ (byId('fastEndChk'))
  const paceByMode={solo:false,group:false}
  const preview=document.documentElement.hasAttribute('data-preview')
  let mode='', destination='home', interaction=0, alias=''
  function page(id){
    interaction++
    for(const section of document.querySelectorAll('.path-page'))section.toggleAttribute('hidden',section.id!==id)
    byId('accountBtn').hidden=id!=='modes'
    byId('setupError').textContent=''
    card.scrollTop=0
    const title=byId(id).querySelector('h2')
    title.tabIndex=-1
    title.focus({preventScroll:true})
  }
  function invite(){
    const invited=!!game.invitation()
    const button=byId('onlineBtn')
    byId('entryTitle').textContent=invited?'به بازی دعوت شدی':'پای میز خوش اومدی'
    byId('entryNote').textContent=preview?'پیش‌نمایش با نام آزمایشی · بدون رمز عبور':invited?'برای پیوستن به اتاق دوستت وارد شو.':'وارد شو یا برای اولین بازی‌ات حساب بساز.'
    button.querySelector('small').textContent=preview?'دیدن مسیر آزمایشی ساخت و ورود به اتاق':invited?'پیوستن به اتاق دعوت‌شده':'اتاق بساز یا با کد دعوت وارد شو'
    if(invited)byId('soloMode').before(button)
    else byId('groupMode').after(button)
  }
  function home(){
    invite()
    const name=game.name()||alias
    byId('modeTitle').textContent=name?name+'، با کی بازی می‌کنی؟':'با کی بازی می‌کنی؟'
    byId('accountAction').textContent=game.name()?'خروج از حساب':'بازگشت به ورود'
    page('modes')
  }
  function auth(signup,online=false){
    interaction++
    destination=online||game.invitation()?'room':'home'
    if(!preview)return game.login(signup)
    game.popup(signup?'ثبت‌نام آزمایشی':'ورود آزمایشی',
      '<form id="demoForm" class="path-page auth-form"><div class="intro"></div><p>فقط یک نام برای این بازی انتخاب کن. حسابی ساخته نمی‌شود.</p><label>نام بازیکن<input required maxlength="20" autocomplete="off" placeholder="نام دلخواه"></label><button class="path-main">ادامه</button></form>')
    const form=byId('demoForm')
    form.onsubmit=e=>{
      e.preventDefault()
      alias=form.querySelector('input').value.trim()
      if(!alias){form.querySelector('input').focus();return}
      game.dismiss()
      home()
    }
  }
  async function authenticated(){
    home()
    if(destination==='room'||game.invitation())await game.lobby()
    else game.dismiss()
  }
  async function account(reopen=false){
    try{
      if(game.name())await game.logout()
      alias=''
      invite()
      page('entry')
      if(reopen)auth(false)
    }catch(e){game.error(e)}
  }
  function network(){
    if(preview)return game.connect()
    if(!game.name())return auth(false,true)
    destination='room'
    game.connect()
  }
  function local(kind){
    if(mode)paceByMode[mode]=fastEnd.checked
    mode=kind
    fastEnd.checked=paceByMode[mode]
    game.summary()
    byId('localPath').dataset.kind=mode
    matchTitle.value=''
    if(mode==='group')handoff.checked=true
    byId('handoffOption').hidden=mode==='solo'
    byId(mode==='solo'?'soloPace':'groupPace').append(byId('pace'))
    game.preset(mode==='solo'?'solo':'all-humans')
    if(mode==='solo'&&(game.name()||alias)){
      const me=game.players()[0]
      const name=game.name()||alias
      if(!game.players().some(p=>p.name===name))me.name=name
    }
    levelSelect.value='1'
    configure()
  }
  function configure(){
    const solo=mode==='solo'
    roster.hidden=false
    roster.firstElementChild.toggleAttribute('hidden',solo)
    byId('editor').hidden=true
    byId('pathActions').hidden=false
    if(solo)game.daily()
    byId('levelBox').hidden=!solo
    byId('soloPace').hidden=!solo
    byId('playerCount').hidden=solo
    byId('advancedRules').removeAttribute('open')
    byId('customize').hidden=!solo
    byId('pathTitle').textContent=solo?'چند رقیب می‌خوای؟':'چند نفرید؟'
    byId('pathHint').textContent=solo?'تعداد و مهارت ربات‌ها رو انتخاب کن.':'هر نوبت، گوشی رو به نفر بعدی بده.'
    byId('pathNext').textContent=solo?'شروع بازی':'انتخاب نام و مهره‌ها'
    game.render()
    page('localPath')
  }
  function edit(){
    roster.hidden=true
    byId('editor').hidden=false
    byId('pathActions').hidden=true
    byId('levelBox').hidden=true
    byId('soloPace').hidden=true
    byId('playerCount').hidden=true
    byId('pathTitle').textContent=mode==='solo'?'مهره‌ات رو انتخاب کن':'هر نفر یک مهره'
    byId('pathHint').textContent='برای تغییر مهره، روی آن بزن.'
    page('localPath')
  }
  function level(value){
    for(const p of game.players())if(p.isBot)p.level=Number(value)
    game.render()
  }
  function back(){
    if(byId('editor').hidden)return home()
    const levels=new Set(game.players().filter(p=>p.isBot).map(p=>p.level??1))
    levelSelect.value=levels.size===1?String([...levels][0]):''
    configure()
  }
  function boot(){
    invite()
    library.addEventListener('click',event=>{
      if(event.target instanceof Element && event.target.closest('button'))library.close()
    },true)
    const select=levelSelect
    select.add(new Option('ترکیبی',''))
    select.options[0].disabled=true
    game.skills.forEach((label,i)=>select.add(new Option(label,String(i))))
    window.addEventListener('hashchange',invite)
    if(!game.invitation()&&byId('resumeRow').childElementCount)home()
    const ticket=interaction
    if(!preview)game.me().then(user=>{
      if(ticket!==interaction||!user.name||game.running())return
      game.identify(user.name)
      home()
    }).catch(()=>{}) // Offline play must remain available.
  }
  boot()
  return {auth,authenticated,account,home,local,edit,level,network,back,invite,
    next:()=>mode==='solo'?game.start():edit()}
}
