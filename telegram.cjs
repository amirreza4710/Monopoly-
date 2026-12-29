'use strict'
const {createHmac,timingSafeEqual,randomBytes}=require('node:crypto')
const {readFileSync}=require('node:fs')
const hmac=(key,data)=>createHmac('sha256',key).update(data).digest()
const webhookKey=token=>hmac(token,'monopoly-telegram-webhook-v1').toString('hex')
const commands=[
 ['start','خوش‌آمد و منوی بازی'],['play','شروع بازی'],['online','اتاق‌های آنلاین'],
 ['daily','چالش هشت دوری امروز'],['invite','دعوت دوست به اتاق'],['profile','سوابق روی این دستگاه'],
 ['help','راهنمای بازی'],['feedback','ثبت بازخورد'],['settings','اعلان نوبت'],['support','حمایت از بازی']
].map(([command,description])=>({command,description}))

function verifyInit(raw,token,now=Math.floor(Date.now()/1000)){
 if(!token || typeof raw!=='string'||!raw||raw.length>4096)return
 const params=new URLSearchParams(raw)
 if(new Set(params.keys()).size!==params.size)return
 const hash=params.get('hash')
 if(!/^[a-f0-9]{64}$/.test(hash||''))return
 params.delete('hash')
 params.sort()
 const check=Array.from(params,([key,value])=>key+'='+value).join('\n')
 if(!timingSafeEqual(hmac(hmac('WebAppData',token),check),Buffer.from(hash,'hex')))return
 const date=Number(params.get('auth_date'))
 if(!Number.isSafeInteger(date)||now-date>300||date>now+30)return
 let user
 try{user=JSON.parse(params.get('user'))}catch{return}
 if(!Number.isSafeInteger(user?.id)||user.id<=0||user.is_bot)return
 return {id:user.id,hash,expires:date+300}
}

function client(token){
 return async(method,body)=>{
  const multipart=body instanceof FormData
  const response=await fetch('https://api.telegram.org/bot'+token+'/'+method,{
   method:'POST',headers:multipart?{}:{'content-type':'application/json'},
   body:multipart?body:JSON.stringify(body),signal:AbortSignal.timeout(8000)
  })
  const result=await response.json()
  if(!result.ok)throw Object.assign(Error('Telegram request failed'),{status:result.error_code})
  return result.result
 }
}

function createBot({db,token,origin,bot,pilotActive,call=client(token)}){
 const sql=q=>db.prepare(q)
 db.exec(`
 CREATE TABLE IF NOT EXISTS tg_accounts(tid INTEGER PRIMARY KEY,uid INTEGER UNIQUE NOT NULL REFERENCES accounts(id));
 CREATE TABLE IF NOT EXISTS tg_optin(tid INTEGER PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS tg_used(hash TEXT PRIMARY KEY,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tg_updates(id INTEGER PRIMARY KEY,seen INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS tg_feedback(choice TEXT PRIMARY KEY,total INTEGER NOT NULL);
 `)
 // Called inside the same transaction as the session insertion.
 function login(raw){
  const valid=verifyInit(raw,token)
  const denied=()=>Object.assign(Error('ورود تلگرام معتبر نیست. بازی را از داخل ربات دوباره باز کن.'),{status:401})
  if(!valid)throw denied()
  sql('DELETE FROM tg_used WHERE expires<?').run(Math.floor(Date.now()/1000))
  if(!sql('INSERT OR IGNORE INTO tg_used VALUES(?,?)').run(valid.hash,valid.expires).changes)throw denied()
  const existing=sql('SELECT id,name FROM accounts JOIN tg_accounts ON uid=id WHERE tid=?').get(valid.id)
  if(existing)return existing
  // A random public alias avoids disclosing the Telegram ID or matching an existing username.
  const name='بازیکن_'+randomBytes(5).toString('hex')
  const id=sql('INSERT INTO accounts(name,salt,pass) VALUES(?,?,?)').run(name,randomBytes(16).toString('hex'),randomBytes(64)).lastInsertRowid
  sql('INSERT INTO tg_accounts VALUES(?,?)').run(valid.id,id)
  return {id,name}
 }
 const app=(text,go='')=>({text,web_app:{url:origin+'/telegram'+(go?'?go='+go:'')}})
 const action=(text,callback_data)=>({text,callback_data})
 const menu=()=>[
  [app('🎮 بازی کن')],
  [app('🤖 تنهایی','solo'),app('🌐 اتاق آنلاین','online')],
  [app('🔥 میز امروز','daily'),app('🏆 سوابق من','profile')],
  [action('دعوت دوستان','invite'),action('راهنما','help')],
  [action('بازخورد','feedback'),action('اعلان‌ها','settings')],
  [action('حمایت از بازی','support'),action('دربارهٔ بازی','about')]
 ]
 const send=(chat_id,text,inline_keyboard=menu())=>call('sendMessage',{chat_id,text,reply_markup:{inline_keyboard}})
 async function respond(update){
  const cb=update.callback_query,m=cb?.message||update.message
  const from=cb?.from||m?.from
  if(!m||m.chat?.type!=='private'||!Number.isSafeInteger(from?.id)||m.chat.id!==from.id||from.is_bot)return
  const id=from.id
  // Ignore historical commands on first activation. A new callback may target an old menu.
  if(!cb&&m.date&&m.date*1000<Date.now()-300000)return
  if(!cb&&!m.text?.startsWith("/"))return
  const cmd=cb?cb.data:(m.text||'').split(/[ @]/)[0].replace(/^\//,'')
  if(cb)await call('answerCallbackQuery',{callback_query_id:cb.id}).catch(()=>{})
  const back=[action('بازگشت به منو','menu')]
  if(cmd==='start'){
   const name=String(from.first_name||'دوست من').replace(/[\r\n\u202a-\u202e]/g,' ').slice(0,40)
   const caption='🎲 '+name+'، پای میز مونوپولی ایرانی خوش اومدی!\n\nاز ۲۸ ملک روی تخته، اول کجا رو می‌خری؟ با ربات‌ها معامله کن یا دوستات رو به یه اتاق خصوصی دعوت کن.\n\nامروز با کی بازی می‌کنی؟'
   const form=new FormData()
   form.set('chat_id',String(id));form.set('caption',caption)
   form.set('reply_markup',JSON.stringify({inline_keyboard:menu()}))
   form.set('animation',new Blob([readFileSync(__dirname+'/public/welcome.mp4')],{type:'video/mp4'}),'welcome.mp4')
   return call('sendAnimation',form).catch(()=>send(id,caption))
  }
  if(cmd==='settings'||cmd==='notify_on'||cmd==='notify_off'){
   if(cb&&cmd==='notify_on')sql('INSERT OR IGNORE INTO tg_optin VALUES(?)').run(id)
   if(cb&&cmd==='notify_off')sql('DELETE FROM tg_optin WHERE tid=?').run(id)
   const on=!!sql('SELECT 1 FROM tg_optin WHERE tid=?').get(id)
   return send(id,'اعلان نوبت '+(on?'روشن':'خاموش')+' است. فقط برای مسابقه‌هایی که با حساب تلگرام بازی می‌کنی. هر زمان بخوای می‌تونی خاموشش کنی.',[[action(on?'خاموش کن':'فعال کن',on?'notify_off':'notify_on')],back])
  }
  if(cmd==='feedback')return send(id,'بیشتر کدوم بخش رو بهتر کنیم؟ فقط تعداد انتخاب‌ها ثبت می‌شه.',[
    [action('دعوت','vote_invite'),action('تخته','vote_board'),action('سرعت','vote_speed')],
    ...(pilotActive()?[[app('فرم آزمایشی','pilot')]]:[]),back])
  if(cb&&/^vote_(invite|board|speed)$/.test(cmd)){
   sql('INSERT INTO tg_feedback VALUES(?,1) ON CONFLICT(choice) DO UPDATE SET total=total+1').run(cmd.slice(5))
   return send(id,'ممنون که برای بهتر شدن بازی وقت گذاشتی.',[back])
  }
  if(cmd==='support')return send(id,'با معرفی بازی به دوستات از توسعه‌اش حمایت کن. بازی رایگانه.',[
    [{text:'معرفی بازی',url:'https://t.me/share/url?url='+encodeURIComponent('https://t.me/'+bot+'?startapp')}],back])
  if(cmd==='about')return send(id,'مونوپولی ایرانی، بازی فارسی برای ۲ تا ۸ نفر با الهام از معماری ایران. با میزبانی گردو کلاد.',[back])
  if(cmd==='help')return send(id,'تاس بنداز و ملک آزاد رو بخر یا به مزایده بذار. با کامل کردن گروه رنگی می‌تونی بسازی. برای بازی با دوستان از اتاق آنلاین استفاده کن.\n\nورود تلگرام اختیاریه و یک حساب جدا با نام مستعار می‌سازه. شناسهٔ عددی برای ورود نگهداری می‌شه. نام تلگرام و شماره تلفن روی تخته نمایش داده نمی‌شن.',[back])
  const routes=new Map([
    ['play',['شروع بازی','']],['online',['اتاق‌های من','online']],['profile',['سوابق روی همین دستگاه','profile']],
    ['daily',['میز امروز','daily']],['invite',['ساخت اتاق و ارسال دعوت','online']]
  ])
  if(routes.has(cmd)){
   const [label,go]=routes.get(cmd)
   return send(id,cmd==='invite'?'وارد حساب شو، اتاق خصوصی بساز و «اشتراک‌گذاری اتاق» رو بزن.':label,[[app(label,go)],back])
  }
  return send(id,'کدوم مسیر رو انتخاب می‌کنی؟')
 }
 async function receive(update){
  if(!Number.isSafeInteger(update?.update_id))return
  const now=Date.now()
  sql('DELETE FROM tg_updates WHERE seen<?').run(now-2*86400000)
  if(!sql('INSERT OR IGNORE INTO tg_updates VALUES(?,?)').run(update.update_id,now).changes)return
  try{await respond(update)}catch(e){
   if(e.status===403)return
   sql('DELETE FROM tg_updates WHERE id=?').run(update.update_id)
   throw Error('Telegram delivery failed')
  }
 }
 const last=new Map()
 async function turn(uid,code){
  const row=sql('SELECT tid FROM tg_accounts JOIN tg_optin USING(tid) WHERE uid=?').get(uid)
  if(!row)return
  const now=Date.now()
  for(const [key,t] of last)if(now-t>30000)last.delete(key)
  if(last.has(uid))return
  last.set(uid,now)
  await send(row.tid,'🎲 نوبت توئه! دوستات منتظر حرکت بعدی‌ات هستن.',[
   [{text:'بازگشت به اتاق',url:'https://t.me/'+bot+'?startapp=room_'+code}],
   [action('خاموش کردن اعلان‌ها','notify_off')]
  ]).catch(e=>{if(e.status===403)sql('DELETE FROM tg_optin WHERE tid=?').run(row.tid)})
 }
 function authorized(header){
  const key=webhookKey(token)
  return typeof header==='string'&&Buffer.byteLength(header)===key.length&&timingSafeEqual(Buffer.from(header),Buffer.from(key))
 }
 return {login,receive,authorized,turn}
}
module.exports={createBot,client,commands,webhookKey,verifyInit}

// Explicit post-deployment operation. Never register a test server or replace another webhook.
if(require.main===module&&process.argv[2]==='configure'){
 ;(async()=>{
  const token=process.env.TELEGRAM_BOT_TOKEN?.trim()
  const name=process.env.TELEGRAM_BOT_NAME
  const base='https://monopoly.gerdoo.app/telegram'
  const url=base+'/webhook'
  if(!token||!name||process.env.LOCAL_TEST==='1')throw Error()
  const call=client(token)
  const me=await call('getMe')
  if(me.username!==name||name!=='monopoly_irani_bot')throw Error()
  const prior=await call('getWebhookInfo')
  if(prior.url&&prior.url!==url)throw Error()
  const page=await fetch(base,{signal:AbortSignal.timeout(8000)})
  if(!page.ok||!(await page.text()).includes('data-telegram-login'))throw Error()
  await call('setWebhook',{url,secret_token:webhookKey(token),allowed_updates:['message','callback_query'],max_connections:4})
  await call('setMyCommands',{commands})
  const hook=await call('getWebhookInfo')
  console.log('Webhook active:',hook.url===url,'Commands:',(await call('getMyCommands')).length)
 })().catch(()=>{console.error('Bot configuration incomplete. Verify deployment, bot identity and current webhook.');process.exitCode=1})
}
