// A table belongs to the Tehran civil day on which it started, even after resume.
// The Gregorian YYYYMMDD integer is the public seed. No device clock offset, UID,
// locale, player profile or cosmetic setting participates in the random streams.
const DailyTable = (() => {
  const calendar=new Intl.DateTimeFormat('en-CA',{
    timeZone:'Asia/Tehran',calendar:'gregory',numberingSystem:'latn',
    year:'numeric',month:'2-digit',day:'2-digit'
  })
  function today(now=Date.now()){
    const fields=Object.fromEntries(calendar.formatToParts(now).map(p=>[p.type,p.value]))
    return Number(fields.year+fields.month+fields.day)
  }
  function epoch(key){
    return Date.UTC(Math.floor(key/10000),Math.floor(key/100)%100-1,key%100)
  }
  function valid(key){
    return Number.isInteger(key)&&key>=20000101&&key<30000101&&today(epoch(key))===key
  }
  function lineup(colors,shapes){
    return ['شما','پریسا','کاوه','نیلوفر'].map((name,i)=>({
      name,isBot:i>0,style:[1,8,9,10][i],level:1,color:colors[i],shape:shapes[i]
    }))
  }
  // Derive records from the vault's history so backup, merge and retry are atomic.
  function record(history,key=today()){
    const days=new Set()
    let wealth=null,turns=null
    for(const row of Object.values(history)){
      if(!valid(row.daily)||!row.players?.length)continue
      days.add(epoch(row.daily))
      if(row.daily!==key)continue
      const human=row.players[0]
      wealth=wealth===null?human.wealth:Math.max(wealth,human.wealth)
      if(human.won)turns=Math.min(turns??Infinity,row.turns)
    }
    let streak=0
    const day=86400000
    for(let t=epoch(key)-(days.has(epoch(key))?0:day);days.has(t);t-=day)streak++
    return {wealth,turns,streak}
  }
  function refresh(store,fmt){
    const key=today()
    const {wealth,turns,streak}=record(store.history,key)
    const open=Object.values(store.games).some(g=>g.report?.daily===key)
    document.getElementById('dailyAction').textContent=open?'ادامه':wealth===null?'شروع':'دوباره'
    document.getElementById('dailyStreak').textContent=fmt(streak)+' روز پیاپی'
    document.getElementById('dailyRecord').textContent=wealth===null?'۸ دور با ۳ ربات · تاس متوازن · به وقت تهران':
      (turns===null?'باخت':'برد در '+fmt(turns)+' نوبت')+' · بیشترین ثروت '+fmt(wealth)+' هزار تومان'
  }
  return {today,valid,lineup,record,refresh}
})()
