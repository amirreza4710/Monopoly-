// Presentation only. Every event contains a resolved outcome, never a deck or a seed.
function createBoardEvents(ui){
  const layer=document.getElementById('eventLayer')
  const pending=[]
  let timer, current=null
  const captions={
    c3:'جریمهٔ رانندگی',c4:'جایزهٔ سفر مشهد',c6:'جایزهٔ خوش‌شانسی',
    c7:'تعمیر خودرو',c10:'وام بانک',c14:'پرداخت به هم‌بازی‌ها',c15:'تعمیر خانه‌ها و هتل‌ها',
    k1:'ارثیه',k2:'هزینهٔ درمان',k3:'فروش سهام',k4:'جایزهٔ قرعه‌کشی',
    k5:'جریمهٔ پارک',k6:'عیدی نوروز',k7:'شهریهٔ دانشگاه',k9:'کمک به خیریه',k14:'جایزه از هم‌بازی‌ها'
  }
  function describe(event){
    const {kind,amount,card,pos}=event
    const cell=ui.tile(pos)
    const outcomes={
      pass:['go','عبور از شروع','پاداش یک دور کامل'],
      go:['go','خانهٔ شروع','پاداش رسیدن به شروع'],
      backStart:['go','خانهٔ شروع','حرکت رو به عقب','بدون پاداش'],
      tax:['tax',cell.name,'پرداخت مالیات'],
      visit:['jail','بازدید از زندان','فقط برای ملاقات','آزاد است'],
      gotojail:['gotojail','برو به زندان','بدون پاداش شروع','انتقال به زندان'],
      triple:['dice','سه جفت پیاپی','پایان حرکت','انتقال به زندان'],
      doubles:['dice','خروج از زندان','تاس جفت آمد','آزادی بدون پرداخت'],
      stay:['jail','زندان','تاس جفت نیامد','در زندان ماند'],
      fee:['jail','وثیقهٔ زندان',event.bankrupt?'پرداخت بخشی از وثیقه':'پرداخت وثیقه و آزادی'],
      free:['jail','کارت آزادی','کارت استفاده شد','آزادی از زندان'],
      park:['parking','پارک شهر',amount===undefined?'استراحت در پارک':'دریافت صندوق مالیات','بدون پرداخت'],
      noDraw:[cell.t,cell.name,'فرود با کارت حرکت','بدون کارت تازه'],
      rent:[cell.t==='prop'?'trade':cell.t,cell.name,'اجاره پس از جابه‌جایی']
    }
    if(kind!=='card')return outcomes[kind]
    const c=ui.card(card)
    const title=card.startsWith('c')?['chance','کارت شانس']:['cc','صندوق همیاری']
    let detail=captions[card],effect=''
    if(c.jail){detail='بدون عبور از شروع';effect='انتقال به زندان'}
    else if(c.jailFree){detail='برای خروج از زندان نگه دار';effect='کارت آزادی دریافت شد'}
    else if(c.thenMoney)detail='سفر به '+cell.name+' و پرداخت هزینه'
    else if(c.back){detail=ui.fmt(c.back)+' خانه به عقب';effect=cell.name}
    else if(c.repairs&&!amount&&!event.bankrupt){detail='ملکی نیاز به تعمیر ندارد';effect='بدون هزینه'}
    else if(c.payEach||c.collectEach)detail+=' · نفری '+ui.fmt(c.payEach||c.collectEach)+' هزار'
    else if(!detail){
      detail=c.nearestRRDouble?'در صورت اجاره، دو برابر':c.nearestUtility10x?'در صورت اجاره، ۱۰ برابر تاس':'حرکت روی تخته'
      effect='حرکت به '+cell.name
    }
    return [...title,detail,effect]
  }
  function present(event){
    const p=ui.player(event.player)
    const [icon,title,detail,status]=describe(event)
    const amount=event.amount
    const money=typeof amount==='number' && !(amount===0 && status)
    const positive=amount>0||['doubles','free'].includes(event.kind)||['k15','c16'].includes(event.card)
    const negative=amount<0||event.bankrupt||['tax','stay'].includes(event.kind)
    const jail=['gotojail','triple'].includes(event.kind)||['c5','k8'].includes(event.card)
    const tone=positive?'gain':negative?'loss':'move'
    const sign=amount>0?'+':amount<0?'−':''
    const value=money?'<bdi dir="ltr">'+sign+ui.fmt(Math.abs(amount))+'</bdi> هزار تومان':ui.esc(status)
    const role=p.isBot?'ربات':ui.opponent(p)?'رقیب':ui.shared()?'بازیکن':p.name==='شما'?'':'شما'
    const button=document.createElement('button')
    button.id='eventCard'
    button.className=tone+(event.short?' compact-event':'')
    button.title='بستن رویداد'
    button.innerHTML=`
      <span class="event-who">${ui.token(p)}<bdi>${ui.esc(p.name)}</bdi>${role?'<small>'+role+'</small>':''}</span>
      ${ui.hero(event)}
      <span class="event-close" aria-hidden="true">${ui.icon('close')}</span>
      <span class="event-heading">${ui.icon(icon)}${ui.esc(title)}</span>
      <span class="event-detail">${ui.esc(detail)}</span>
      <strong>${value}${event.bankrupt?' · ورشکستگی':''}</strong>`
    button.onclick=()=>{if(layer.firstChild===button)next()}
    layer.replaceChildren(button)
    if(!event.heard){
      event.heard=true
      const sound=jail?'jail':negative?'tax':positive?'coin':event.card?'card':null
      if(sound&&event.kind!=='rent')ui.sound(sound,event.short)
    }
    const duration=event.short?{1:1150,2:1450,3:1800,5:2400}:{1:1900,2:2450,3:3200,5:4400}
    timer=setTimeout(next,duration[ui.speed()]||3000)
  }
  function sync(){
    if(!current&&!pending.length)return
    if(document.hidden||document.querySelector('#hotseatGate:not(.hidden),.modal-overlay:not(.hidden),dialog[open]')){
      clearTimeout(timer)
      layer.replaceChildren()
      return
    }
    if(layer.firstChild)return
    current ||= pending.shift()
    present(current)
  }
  function next(){
    clearTimeout(timer)
    current=null
    layer.replaceChildren()
    sync()
  }
  function reset(){
    pending.length=0
    next()
  }
  const observer=new MutationObserver(sync)
  for(const el of document.querySelectorAll('#hotseatGate,.modal-overlay,dialog')){
    observer.observe(el,{attributes:true,attributeFilter:['class','open']})
  }
  document.addEventListener('visibilitychange',sync)
  function add(event){
    const p=ui.player(event.player)
    if(!p)return
    pending.push({...event,short:!!p.isBot||ui.opponent(p)})
    queueMicrotask(sync)
  }
  return {add,reset,sync}
}
