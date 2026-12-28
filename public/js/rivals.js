// Additional strategy IDs follow the original eight; no random draws here.
const Rivals = (() => {
  const types = [
    ['بازاری محتاط','M3 7h18v13H3zM3 7l14-4v4m4 5h-7v4h7'],
    ['بسازبفروش ریسکی','M3 21h18M5 21V8l7-5 7 5v13M9 11h1m4 0h1m-6 4h1m4 0h1'],
    ['معامله‌گر چانه‌زن','M3 7h17l-4-4m5 14H4l4 4M4 10v3m16-2v3']
  ]
  const lines = {
    jail:['وثیقه‌ام رو کنار گذاشتم.','ساخت‌وسازم خوابید!','با یه کارت آزادم، کی داره؟'],
    paid:['خوب شد نقد داشتم.','اجاره‌ات از ساخت گرون‌تر شد!','یه تخفیف برای همسایه؟'],
    rent:['اینم پشتوانهٔ دور بعد.','خرج طبقهٔ بعدی جور شد.','حالا دستم برای معامله بازه.'],
    win:['زیر سقف بودجه خریدم.','کلیدش رو بدین، وقت ساختنه.','این یکی به قیمتش می‌ارزید.'],
    lost:['بیشترش نمی‌صرفید.','حیف، براش نقشه داشتم.','با این قیمت مال شما!'],
    group:['حالا خیالم از این ردیف راحته.','ردیف کامل شد، بریم سر ساخت!','آخرین تکه هم جور شد.'],
    buy:['پولم جای خوبی نشست.','این‌جا جای یه هتله.','این سند برگ برنده‌مه.']
  }
  const index=p=>p.style-8
  function controls(root,players,choose){
    const bots=players.filter(p=>p.isBot)
    root.replaceChildren()
    types.forEach(([name,d],i)=>{
      const button=document.createElement('button')
      const on=bots.length>0&&bots.every(p=>p.style===i+8)
      button.type='button'
      button.setAttribute('aria-pressed',String(on))
      button.innerHTML='<svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>'+name
      button.onclick=()=>choose(on?1:i+8)
      root.append(button)
    })
  }
  function strategy(p,full,owned,block){
    if(p.style===8)return full?.3:0
    if(p.style===9)return full?.7:.32
    if(p.style===10)return full?.5:owned||block?.36:.05
    return 0
  }
  function reactions(ui){
    const bar=document.getElementById('rivalLine')
    const layer=document.getElementById('eventLayer')
    let next=0,timer,pending
    function reset(){
      clearTimeout(timer);bar.hidden=true;pending=null;next=0
    }
    function flush(){
      if(!pending||layer.childElementCount)return
      const item=pending
      pending=null
      if(!ui.allowed()||performance.now()>item.until)return
      bar.textContent=item.text
      bar.hidden=false
      next=performance.now()+6500
      timer=setTimeout(()=>bar.hidden=true,2400)
    }
    new MutationObserver(flush).observe(layer,{childList:true})
    function say(p,kind){
      if(!p?.isBot||!ui.allowed()||performance.now()<next||pending)return
      const line=lines[kind]?.[index(p)]
      if(!line)return
      pending={text:p.name+' · '+line,until:performance.now()+15000}
      queueMicrotask(flush)
    }
    function acquired(p,c){
      if(!p.isBot)return
      const group=ui.tiles().filter(t=>t.group&&t.group===c.group)
      if(group.length&&group.every(t=>t.owner===p.id))say(p,'group')
      else if(c.price>=250||c.t==='rr'||group.filter(t=>t.owner===p.id).length>1)say(p,'buy')
    }
    return {reset,say,acquired}
  }
  return {names:types.map(t=>t[0]),controls,strategy,reactions}
})()
