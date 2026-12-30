// Telegram mobile bridge. Launch parameters are navigation hints, never credentials.
const MiniApp = (() => {
  const active = location.pathname === '/telegram'
  const bot = document.documentElement.dataset.telegramBot
  const go = active && new URLSearchParams(location.search).get('go')
  let signed = active && document.documentElement.hasAttribute('data-telegram-login')
    ? new URLSearchParams(location.hash.slice(1)).get('tgWebAppData') : null
  const start = new URLSearchParams(location.search).get('tgWebAppStartParam')
    || new URLSearchParams(location.hash.slice(1)).get('tgWebAppStartParam') || ''
  function post(event, data = {}) {
    if (!active) return false
    try {
      const proxy = window.TelegramWebviewProxy
      if (typeof proxy?.postEvent !== 'function') return false
      proxy.postEvent(event, JSON.stringify(data))
      return true
    } catch { return false }
  }
  // Read only client capabilities before the launch hash is removed.
  function androidWindow() {
    if (!active || typeof window.TelegramWebviewProxy?.postEvent !== 'function') return
    const hash = new URLSearchParams(location.hash.slice(1))
    const param = key => hash.get(key) || new URLSearchParams(location.search).get(key)
    const platform = param('tgWebAppPlatform')
    const androidClient = platform ? /^android(_x)?$/.test(platform) : /Android/i.test(navigator.userAgent)
    if (!androidClient) return
    const modern = parseInt(param('tgWebAppVersion'),10) >= 8
    const root = document.documentElement
    root.classList.add('tg-android')
    let full = false
    function measure() {
      post('web_app_request_viewport')
      if (modern) {
        post('web_app_request_safe_area')
        post('web_app_request_content_safe_area')
      }
    }
    function receive(event, data) {
      if (!data || typeof data !== 'object') return
      if (event === 'viewport_changed') {
        if (data.is_state_stable === false || !Number.isFinite(data.height) || data.height <= 0) return
        root.style.setProperty('--tg-height',data.height+'px')
      } else if (event === 'safe_area_changed' || event === 'content_safe_area_changed') {
        const kind = event === 'safe_area_changed' ? 'safe' : 'content'
        for (const edge of ['top','bottom','left','right']) {
          const value = data[edge]
          if (Number.isFinite(value) && value >= 0)
            root.style.setProperty('--tg-'+kind+'-'+edge,value+'px')
        }
      } else if (event === 'fullscreen_changed') {
        full = data.is_fullscreen === true
        root.style.removeProperty('--tg-height')
        measure()
      } else if (event === 'fullscreen_failed') {
        if (data.error === 'ALREADY_FULLSCREEN') full = true
        else {
          post('web_app_expand')
          toast('تمام‌صفحه در دسترس نیست. پنجره را تا جای ممکن باز کردیم.')
        }
        measure()
      }
    }
    // Native Android delivers events through Telegram.WebView.receiveEvent.
    const telegram = window.Telegram ||= {}
    const bridge = telegram.WebView ||= {}
    const previous = bridge.receiveEvent
    bridge.receiveEvent = function(event, data) {
      receive(event, data)
      return previous?.apply(this, arguments)
    }
    return {
      start() {
        window.addEventListener('resize', () => {
          root.style.removeProperty('--tg-height')
          measure()
        })
        measure()
        if (modern) post('web_app_request_fullscreen')
      },
      toggle() {
        if (!modern) {
          post('web_app_expand')
          toast('برای تمام‌صفحه، تلگرام را به‌روز کن.')
          return
        }
        post(full ? 'web_app_exit_fullscreen' : 'web_app_request_fullscreen')
      }
    }
  }
  const android = androidWindow()
  if (active) {
    const match = /^room_([a-f0-9]{10})$/i.exec(start) || /^#invite=([a-f0-9]{10})$/i.exec(location.hash)
    // Do not retain Telegram launch data in a shared invitation or browser history.
    history.replaceState(null, '', '/telegram' + (start==='pilot'||go==='pilot'||new URLSearchParams(location.search).get('pilot')==='1'?'?pilot=1':'') + (match ? '#invite=' + match[1].toUpperCase() : ''))
    post('web_app_ready')
    post('web_app_expand')
    android?.start()
  }
  function link(code) {
    return active && bot ? 'https://t.me/' + bot + '?startapp=room_' + code : ''
  }
  function parse(url) {
    if (!bot || url.origin !== 'https://t.me' || url.pathname.toLowerCase() !== '/'+bot.toLowerCase()) return ''
    return /^room_([a-f0-9]{10})$/i.exec(url.searchParams.get('startapp') || '')?.[1].toUpperCase() || ''
  }
  function share(url, text) {
    return post('web_app_open_tg_link', {path_full:'/share/url?' + new URLSearchParams({url,text})})
  }
  async function login(button){
    if(!signed||button.disabled)return
    button.disabled=true
    try{
      const data=await requestGame('telegram',{initData:signed})
      signed=null
      netName=data.name
      await Journey.authenticated()
    }catch(e){netError(e)}finally{button.disabled=false}
  }
  function launch(){
    if(!active||inviteFromHash())return
    if(go==='solo'||go==='daily'){
      Journey.local('solo')
      if(go==='daily')document.getElementById('dailyTable').focus()
    }else if(go==='profile'){
      Journey.home()
      profilePage()
    }else if(go==='online'){
      connectRoom()
    }else if(go==='pilot'&&document.documentElement.hasAttribute('data-pilot'))Pilot.open()
  }
  return {link,parse,share,login,launch,android,canLogin:()=>!!signed,pilot:active && start==='pilot'}
})()

const Pilot = (() => {
  const active = document.documentElement.hasAttribute('data-pilot') &&
    (new URLSearchParams(location.search).get('pilot')==='1' || MiniApp.pilot)
  const questions = [
    ['mode','کدوم حالت رو امتحان کردی؟',{solo:'تنهایی',group:'دورهمی',online:'آنلاین',daily:'میز امروز',none:'به بازی نرسیدم'}],
    ['stage','تا کجا پیش رفتی؟',{entry:'ورود',setup:'انتخاب بازی یا اتاق',playing:'وسط بازی',finished:'پایان مسابقه'}],
    ['issue','بیشتر کجا به مشکل خوردی؟',{none:'مشکلی نداشتم',login:'ورود یا ثبت‌نام',invite:'دعوت دوستان',rules:'قوانین بازی',screen:'خوانایی یا دکمه‌ها',speed:'سرعت بازی',network:'اتصال',save:'ذخیره یا ادامه',other:'مورد دیگر'}],
    ['again','باز هم بازی می‌کنی؟',{yes:'حتماً',maybe:'شاید',no:'بعید می‌دونم'}]
  ]
  let sent=false, busy=false
  const label='بازخورد بازی آزمایشی'
  function open(){
    if(!active)return
    if(sent)return popup('ممنون که بازی کردی','پاسخت ثبت شد.')
    if(busy)return
    popup(label,`<form id="pilotForm" class="net">
      <p>پاسخ دادن اختیاریه. فقط تعداد انتخاب‌ها رو می‌شماریم. نام، کد اتاق و شناسهٔ بازیکن همراه پاسخ ثبت نمی‌شن.</p>
      ${questions.map(([key,title,choices])=>`<label>${title}<select required name="${key}"><option value="">انتخاب کن</option>
      ${Object.entries(choices).map(([id,text])=>`<option value="${id}">${text}</option>`).join('')}</select></label>`).join('')}
      <button class="primary5">ارسال بازخورد</button><p role="status"></p></form>`)
    const form=document.getElementById('pilotForm')
    form.onsubmit=async event=>{
      event.preventDefault()
      if(busy||sent)return
      const button=form.querySelector('button')
      busy=button.disabled=true
      try {
        const r=await fetch('/api',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({op:'pilot',...Object.fromEntries(new FormData(form))}),signal:AbortSignal.timeout(10000)})
        if(!r.ok)throw Error()
        sent=true
        if(form.isConnected)open()
      } catch {
        if(form.isConnected)form.querySelector('[role=status]').textContent='ارسال تأیید نشد. اتصال و مهلت آزمایش رو بررسی کن.'
      } finally {busy=button.disabled=false}
    }
  }
  if(active)for(const id of ['entry','modes']){
    const button=document.createElement('button')
    button.className='path-text pilot-feedback'
    button.textContent=label
    button.onclick=open
    document.getElementById(id).append(button)
  }
  return {open,markup:()=>active?`<button class="hbtn sec" onclick="Pilot.open()">${label}</button>`:''}
})()

// No external assets, permission prompt or readiness request before opt-in.
if (document.documentElement.dataset.asr && window.isSecureContext &&
    navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode && window.AudioContext) {
  const row = document.createElement('div')
  row.style.width = '100%'
  row.innerHTML = `<label class="switch"><input type="checkbox" id="voiceCheck" aria-describedby="voiceHint">
    <span class="switch-track"><span class="switch-thumb"></span></span>فرمان صوتی</label>
    <small id="voiceHint" role="status">ندای میز · فقط هنگام نگه‌داشتن میکروفون، صدایت برای تشخیص فرمان به سرویس ارسال می‌شود.</small>`
  document.querySelector('.feedback-switches').append(row)
  const control = row.querySelector('input')
  const hint = row.querySelector('small')
  const note = hint.textContent
  let pending
  function disable(message = note) {
    pending?.abort()
    pending = null
    window.tableVoice?.stop()
    control.checked = false
    hint.textContent = message
    if (message !== note) toast(message)
  }
  const offline = 'اینترنت قطع است. با دکمه‌ها ادامه بده.'
  window.addEventListener('offline', () => { if (control.checked) disable(offline) })
  control.onchange = async () => {
    if (!control.checked) return disable()
    if (!navigator.onLine) return disable(offline)
    const request = pending = new AbortController()
    hint.textContent = 'در حال بررسی دسترسی به ندای میز…'
    const timer = setTimeout(() => request.abort(), 4000)
    try {
      const res = await fetch(document.documentElement.dataset.asr + '/ready',
        {signal:request.signal, credentials:'omit', cache:'no-store', redirect:'error'})
      if (!res.ok || (await res.text()).trim() !== 'ready') throw Error()
      if (!window.tableVoice) await import('/voice/controller.js')
      if (pending !== request || request.signal.aborted) throw Error()
      hint.textContent = note
      window.tableVoice.start(disable)
    } catch {
      if (pending === request) disable('ندای میز در دسترس نیست. بازی با دکمه‌ها ادامه دارد.')
    } finally {
      clearTimeout(timer)
      if (pending === request) pending = null
    }
  }
}
