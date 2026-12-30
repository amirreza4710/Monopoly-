import './intents.js'

const css = document.createElement('link')
css.rel = 'stylesheet'
css.href = '/voice/voice.css'
document.head.append(css)
const mic = document.createElement('button')
mic.type = 'button'
mic.id = 'tableMic'
mic.title = 'ندای میز · نگه دار و بگو'
mic.setAttribute('aria-label',mic.title)
mic.innerHTML = '<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="8.5" y="2" width="7" height="13" rx="3.5"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-3 0h6"/></svg>'
const card = document.createElement('dialog')
card.id = 'voiceCard'
card.setAttribute('aria-labelledby','voiceTitle')
card.innerHTML = `<small>ندای میز</small><h2 id="voiceTitle"></h2><p></p>
  <div><button class="pbtn sec" autofocus>لغو</button><button class="pbtn go">تأیید</button></div>`
document.body.append(card)
const labels = {
  ROLL_DICE:'پرتاب تاس', BUY_PROPERTY:'خرید ملک', START_AUCTION:'به مزایده بگذار',
  PASS_BID:'انصراف از مزایده', END_TURN:'پایان نوبت', SHOW_STATS:'آمار',
  OPEN_PANEL:'باز کردن پنل', CLOSE_PANEL:'بستن پنل', FULL_VIEW:'نمای کامل', TOGGLE_VIEW:'نمای سه‌بعدی'
}
let enabled = false, task, disable
const visibleModal = '.modal-overlay:not(.hidden):not(#auctionModal),dialog[open]:not(#voiceCard)'
function snapshot() {
  if (!enabled || !running || document.hidden || G.over || G.paused || G.rolling ||
      G.animating || G.pendingOffer || !el('hotseatGate').classList.contains('hidden') ||
      document.querySelector(visibleModal) || !el('setup').classList.contains('hidden')) return
  const a = G.auction
  const actor = a ? a.order[a.turnIdx] : G.current
  const player = G.players[actor]
  if (!player || player.bankrupt || player.isBot || (netGame() && actor !== online.seat)) return
  const phase = a ? 'auction' : G.pending?.type === 'buy' ? 'buy' : G.phase
  const pos = a?.pos ?? G.pending?.pos
  return {phase,pos,actor,turn:G.turn,current:G.current,cash:player.money,price:BOARD[pos]?.price,
    auctions:G.auctionEnabled,bid:a?.currentBid,leader:a?.highestBidder,index:a?.turnIdx,
    min:a?.minIncrement,room:online?.code,version:online?.version,epoch,gen:animGen}
}
function current(t) {
  return t && task === t && !netBusy && t.players === G.players && JSON.stringify(snapshot()) === t.key
}
function release(t) {
  clearTimeout(t.limit)
  t.stream?.getTracks().forEach(track => {track.onended = null; track.stop()})
  t.input?.disconnect()
  t.input = null
  t.node?.disconnect()
  if (t.node) { t.node.onprocessorerror = t.node.port.onmessage = null; t.node.port.close() }
  if (t.ctx) t.ctx.onstatechange = null
  if (t.ctx && t.ctx.state !== 'closed') t.ctx.close().catch(()=>{})
  t.ctx = t.stream = t.node = null
}
function cancel() {
  const t = task
  if (!t) return
  task = null
  clearTimeout(t.timeout)
  t.controller.abort()
  release(t)
  t.samples?.fill(0)
  delete mic.dataset.status
  mic.setAttribute('aria-pressed','false')
  if (card.open) card.close()
  card.querySelector('p').textContent = ''
}
function sync() {
  if (task && !current(task)) cancel()
  const s = snapshot()
  const root = view3D ? '#card3d' : !el('focusBuy').hidden ? '#focusBuy' : '#board'
  const selector = s?.phase === 'auction' ? '#auctionModal .modal-actions' :
    root + (s?.phase === 'buy' ? ' .pcard-actions' : ' .hub-actions')
  const box = s && document.querySelector(selector)
  if (!box) {
    cancel()
    mic.remove()
  } else if (mic.parentNode !== box) {
    cancel()
    // The 3D renderer mirrors the center markup. Only one live mic is allowed.
    box.querySelector('#tableMic')?.remove()
    const anchor = box.querySelector('[onclick="doRoll()"],[onclick="endTurn()"]')
    if (anchor) anchor.after(mic)
    else box.append(mic)
  }
}
const observer = new MutationObserver(sync)
function start(off) {
  disable = off
  enabled = true
  for (const node of document.querySelectorAll('.modal-overlay,#hotseatGate,#setup,dialog:not(#voiceCard),#card3d,#focusBuy,#board')) {
    observer.observe(node,{attributes:true,attributeFilter:['hidden','class','open'],childList:true})
  }
  sync()
}
function stop() {
  enabled = false
  observer.disconnect()
  cancel()
  mic.remove()
}
window.tableVoice = {start,stop,cancel,sync}
for (const name of ['pagehide','blur','offline']) window.addEventListener(name,cancel)
document.addEventListener('visibilitychange',sync)
document.addEventListener('pointerdown', e => {
  if (task && !mic.contains(e.target) && !card.contains(e.target)) cancel()
},true)
card.querySelector('.sec').onclick = cancel
card.oncancel = cancel
card.querySelector('.go').onclick = () => {
  if (task?.stage === 'confirm' && card.open) execute(task)
}

function execute(t) {
  if (!current(t)) return cancel()
  const op = t.action.intent
  cancel()
  switch (op) {
    case 'ROLL_DICE': return doRoll()
    case 'BUY_PROPERTY': return resolveBuy(false)
    case 'START_AUCTION': return resolveBuy(true)
    case 'PASS_BID': return passBid()
    case 'END_TURN': return endTurn()
    case 'OPEN_PANEL': return togglePanel(false)
    case 'CLOSE_PANEL': return togglePanel(true)
    case 'SHOW_STATS': return openStats()
    case 'TOGGLE_VIEW': if (!view3D) toggle3D(); break
    case 'FULL_VIEW': if (view3D) resetCamera(); else Settings.setBoardSize(100); break
  }
}
function present(t,result) {
  if (!current(t)) return cancelIfSame(t)
  const s = snapshot()
  t.action = window.voicePolicy.plan(result,s)
  if (!t.action) {
    cancel()
    toast('فرمان روشن نیست یا الان نمی‌شود انجامش داد.')
    return
  }
  if (!t.action.confirm) return execute(t)
  t.stage = 'confirm'
  delete mic.dataset.status
  const op = t.action.intent
  const money = n => fmt(n) + ' هزار تومان'
  const name = BOARD[s.pos]?.name
  let detail = G.players[s.actor].name
  if (op === 'BUY_PROPERTY') detail += ' · ' + name + ' · ' + money(s.price)
  if (op === 'START_AUCTION') detail += ' · ' + name + ' · قیمت ملک ' + money(s.price)
  if (op === 'PASS_BID') detail += ' · ' + name + ' · ' +
    (s.bid ? 'بالاترین پیشنهاد ' + money(s.bid) : 'پیشنهاد پایه ' + money(s.min))
  card.querySelector('h2').textContent = labels[op]
  card.querySelector('p').textContent = detail
  card.showModal()
  t.timeout = setTimeout(()=>cancelIfSame(t),15000)
}
function cancelIfSame(t) { if (task === t) cancel() }

async function begin(pointer) {
  const s = snapshot()
  if (!s || task || netBusy) return
  const t = task = {pointer,key:JSON.stringify(s),players:G.players,controller:new AbortController(),
    stage:'opening',samples:new Int16Array(96000),size:0}
  mic.dataset.status = 'opening'
  mic.setAttribute('aria-pressed','true')
  t.limit = setTimeout(()=>{
    if (task === t) disable('میکروفون آماده نشد. با دکمه‌ها ادامه بده.')
  },15000)
  try {
    const ctx = t.ctx = new AudioContext()
    const resume = ctx.resume()
    const permission = navigator.mediaDevices.getUserMedia({audio:{channelCount:1},video:false})
    permission.then(stream=>{
      if (task === t && t.stage === 'opening') t.stream = stream
      else stream.getTracks().forEach(track=>track.stop())
    },()=>{})
    await Promise.all([resume,permission,ctx.audioWorklet.addModule('/voice/pcm.js')])
    if (!current(t)) return cancelIfSame(t)
    if (ctx.state !== 'running') throw Error()
    ctx.onstatechange = () => {
      if (task === t && ctx.state !== 'running') cancel()
    }
    const input = t.input = ctx.createMediaStreamSource(t.stream)
    const node = t.node = new AudioWorkletNode(ctx,'table-pcm',{numberOfOutputs:0,channelCount:1,channelCountMode:'explicit'})
    node.onprocessorerror = () => {
      if (task === t) disable('ضبط متوقف شد. با دکمه‌ها ادامه بده.')
    }
    t.stream.getTracks().forEach(track=>track.onended=()=>cancelIfSame(t))
    node.port.onmessage = ({data}) => {
      if (t.stage !== 'recording' || task !== t) return
      for (const sample of data) {
        t.samples[2400+t.size++] = Math.max(-32768,Math.min(32767,Math.round(sample*32768)))
        if (t.size === 88000) { finish(pointer); break }
      }
    }
    input.connect(node)
    t.stage = mic.dataset.status = 'recording'
    clearTimeout(t.limit)
    t.limit = setTimeout(()=>finish(pointer),5500)
  } catch {
    if (task === t) disable('مجوز میکروفون را بررسی کن. با دکمه‌ها ادامه بده.')
  }
}
async function finish(pointer) {
  const t = task
  if (!t || t.pointer !== pointer || !['opening','recording'].includes(t.stage)) return
  if (!current(t) || t.size < 1600) return cancel()
  t.stage = mic.dataset.status = 'sending'
  release(t)
  const timer = setTimeout(()=>t.controller.abort(),4000)
  try {
    const res = await fetch(document.documentElement.dataset.asr + '/transcribe?profile=monopoly',{
      method:'POST',headers:{'Content-Type':'application/octet-stream'},
      body:t.samples.subarray(0,t.size+8000),credentials:'omit',cache:'no-store',
      redirect:'error',signal:t.controller.signal
    })
    if (res.status === 429) return disable('سهمیهٔ این دقیقه تمام شد. با دکمه‌ها ادامه بده.')
    if (!res.ok) throw Error()
    const result = await res.json()
    if (task === t && !t.controller.signal.aborted) present(t,result)
  } catch {
    if (task === t) disable('ندای میز قطع شد. بازی با دکمه‌ها ادامه دارد.')
  } finally {
    clearTimeout(timer)
    t.samples.fill(0)
  }
}
mic.oncontextmenu = e=>e.preventDefault()
mic.onpointerdown = e=>{
  if (e.button || !e.isPrimary || task) return
  e.preventDefault()
  try { mic.setPointerCapture(e.pointerId) } catch { return }
  begin(e.pointerId)
}
mic.onpointerup = e=>finish(e.pointerId)
mic.onpointercancel = cancel
mic.onlostpointercapture = ()=>{ if (task?.stage === 'recording' || task?.stage === 'opening') cancel() }
mic.onkeydown = e=>{
  if (e.key === 'Escape') cancel()
  if (['Enter',' '].includes(e.key)) {e.preventDefault(); if (!e.repeat) begin('keyboard')}
}
mic.onkeyup = e=>{if (['Enter',' '].includes(e.key)) finish('keyboard')}
mic.onblur = ()=>{if (task?.pointer === 'keyboard' && task.stage !== 'confirm') cancel()}
