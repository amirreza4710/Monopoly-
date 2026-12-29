// Only the resolved payment is recorded. Nothing here rolls dice or updates a player.
const Story = (() => {
  const navy='#102d43', deep='#0b2136', paper='#ffebc5', brass='#e7b568', jade='#80d8c4'
  const number=n=>Number(n).toLocaleString('fa-IR')
  const day=t=>new Date(t).toLocaleDateString('fa-IR',{timeZone:'Asia/Tehran'})
  let imageURL='',pending,active=''
  function clear(){
    if(imageURL)URL.revokeObjectURL(imageURL)
    active=imageURL='';pending=null
  }
  function summary({players,winners,tiles,report,turn,seed,mode,finish}){
    const winnersList=players.filter(p=>winners.includes(p.id))
    const champ=winnersList[0]||players[0]
    /** @type {Array<[string, (player:any)=>number, string]>} */
    const titles=[
      ['امپراتور اجاره',p=>p.stats.income||0,'هزار تومان'],
      ['معمار شهر',p=>p.buildings,'واحد ساخت'],
      ['شکارچی مزایده',p=>report.bids?.[p.id]||0,'برد'],
      ['استاد معامله',p=>p.stats.trades||0,'معامله'],
      ['سنددار شهر',p=>p.properties,'ملک']
    ]
    const stars=titles.map(([title,metric,unit])=>{
      const best=players.reduce((a,b)=>metric(b)>metric(a)?b:a,champ)
      return {title,best,value:metric(best),unit}
    }).filter(t=>t.value>0)
    const title=winnersList.length>1?'برد مشترک':stars.find(t=>t.best===champ)?.title||'صدرنشین میز'
    const star=stars.find(t=>!winners.includes(t.best.id))||stars.find(t=>t.title!==title)
    const rent=report.rent
    const best=rent?.amount>0?tiles[rent.pos]:tiles.filter(t=>t.price&&t.owner!=null).sort((a,b)=>b.price-a.price)[0]
    const landmark=best?best.name:'هنوز ملکی خریداری نشده'
    const record=rent?.amount>0?
      players[rent.from].name+' به '+players[rent.to].name+' · '+number(rent.amount)+' هزار تومان':'اجاره‌ای ثبت نشد'
    return {title,champ:winnersList.map(p=>p.name).join(' و ')||'پایان مسابقه',
      wealth:number(champ.net)+' هزار تومان',star:star?star.title+' · '+star.best.name+' · '+number(star.value)+' '+star.unit:finish,
      best,landmark,record,heading:rent?.amount?'ملک با بیشترین اجاره':'گران‌ترین ملک خریداری‌شده',
      turn:number(turn),mode,finish,date:day(report.ended||Date.now()),
      seed:seed==null?'بازی آنلاین':'دانهٔ '+number(seed),daily:report.daily}
  }
  async function draw(data,scene){
    const canvas=document.createElement('canvas')
    canvas.width=1080;canvas.height=1350
    const ctx=canvas.getContext('2d')
    await Promise.allSettled([document.fonts.load('700 44px Vazirmatn','میز ۱۲۳'),document.fonts.load('72px Lalezar','برنده')])
    const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
    const edge=(x,y,w,h,size=2)=>{ctx.lineWidth=size;ctx.strokeStyle=brass;ctx.strokeRect(x,y,w,h)}
    function text(value,y,size,color=paper,x=540,width=894,display=false){
      ctx.direction='rtl';ctx.textAlign='center';ctx.fillStyle=color
      const font=display?'px Lalezar, Vazirmatn':'px Vazirmatn'
      const weight=display?'400 ':'700 '
      const clean=String(value).replace(/[\n\r\u202a-\u202e\u2066-\u2069]/g,' ')
      ctx.font=weight+size+font
      const ratio=width/Math.max(1,ctx.measureText(clean).width)
      if(ratio<1)ctx.font=weight+Math.max(26,Math.floor(size*ratio))+font
      ctx.fillText(clean,x,y,width)
    }
    rect(0,0,1080,1350,deep)
    rect(31,31,1018,1288,navy)
    edge(27,27,1026,1296,5);edge(44,44,992,1262)
    for(const x of [62,1018])for(const y of [62,1288]){
      ctx.save();ctx.translate(x,y);edge(-17,-17,34,34,3);ctx.rotate(Math.PI/4);edge(-17,-17,34,34,3);ctx.restore()
    }
    for(const x of [145,935]){
      rect(x-58,110,116,5,brass);rect(x-40,122,80,3,brass)
      for(let i=-2;i<=2;i++)rect(x+13*i,136,4,116,brass)
      rect(x-43,260,86,5,brass);rect(x-56,272,112,6,brass)
    }
    text(data.daily?'مونوپولی ایرانی   •   میز امروز':'مونوپولی ایرانی',117,45,jade,540,630,true)
    text(data.title,207,77,brass,540,650,true)
    text(data.champ,292,62,paper,540,655)
    text('ثروت خالص   '+data.wealth,353,37)
    const art=new Image()
    const svg=scene(data.best?.pos??11).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="416" ')
    art.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await art.decode()
    ctx.drawImage(art,81,400,918,318)
    edge(80,399,920,320,3)
    text(data.best?data.heading:'نمای یادبود تخت جمشید',778,32,jade)
    text(data.landmark,851,58,paper,540,890,true)
    rect(81,888,918,134,paper)
    text('سنگین‌ترین اجاره',936,32,navy)
    text(data.record,996,42,deep,540,855)
    text(data.star,1093,41,brass)
    text(data.mode+'   •   '+data.turn+' نوبت   •   '+data.finish,1165,35)
    rect(165,1202,750,2,brass)
    text(data.date+'   •   '+data.seed,1269,34,jade)
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('png')),'image/png'))
  }
  function markup(){
    return '<section class="story"><button class="story-preview" onclick="Story.expand()" aria-label="بزرگ‌نمایی کارت نتیجه" disabled><img alt="کارت نتیجه"></button>'+
      '<button class="hbtn go" disabled onclick="Story.share()">اشتراک‌گذاری کارت</button>'+
      '<button class="hbtn sec" disabled onclick="Story.download()">دریافت تصویر</button><small role="status">در حال آماده‌سازی کارت…</small></section>'
  }
  function status(message){
    document.querySelectorAll('.story small').forEach(el=>el.textContent=message)
  }
  function mount(key,data,scene){
    if(active!==key){
      clear();active=key
      pending=draw(summary(data),scene)
    }
    pending.then(blob=>{
      if(key!==active)return
      if(!imageURL)imageURL=URL.createObjectURL(blob)
      document.querySelectorAll('.story img').forEach(img=>img.setAttribute('src',imageURL))
      document.querySelectorAll('.story button').forEach(b=>b.removeAttribute('disabled'))
      status('')
    }).catch(()=>{if(key===active){clear();status('کارت آماده نشد. دوباره صفحهٔ نتیجه را باز کن.')}})
  }
  function expand(){
    const modal=document.getElementById('storyZoom')
    modal.querySelector('img').src=imageURL
    if(modal instanceof HTMLDialogElement)modal.showModal()
  }
  function download(){
    if(!imageURL)return
    const link=document.createElement('a')
    link.href=imageURL;link.download='monopoly-result.png';link.click()
  }
  async function share(){
    if(!imageURL)return
    const file=new File([await pending],'monopoly-result.png',{type:'image/png'})
    try{
      if(navigator.share&&navigator.canShare?.({files:[file]})){
        await navigator.share({title:'نتیجهٔ مونوپولی ایرانی',files:[file]})
        return
      }
      if(navigator.clipboard?.write&&window.ClipboardItem){
        await navigator.clipboard.write([new ClipboardItem({'image/png':file})])
        status('تصویر کپی شد. در پیام‌رسان بچسبان.')
        return
      }
    }catch(error){if(error.name==='AbortError')return}
    download();status('تصویر را از پوشهٔ دانلود بفرست.')
  }
  return {summary,markup,mount,expand,download,share,clear}
})()
