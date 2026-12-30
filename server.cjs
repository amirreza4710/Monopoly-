'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {DatabaseSync}=require('node:sqlite'),crypto=require('node:crypto'),game=require('./game.cjs')
const scrypt=require('node:util').promisify(crypto.scrypt)
const dir=process.env.DATA_DIR||'/data',port=Number(process.env.PORT||8080)
const local=process.env.LOCAL_TEST==='1'
const previewHost=local && process.env.CODEX_PREVIEW_HOST
const origin=previewHost?'https://'+previewHost:local?'http://127.0.0.1:'+port:'https://monopoly.gerdoo.app'
if(!local&&!fs.readFileSync('/proc/self/mountinfo','utf8').split('\n').some(row=>row.split(' ')[4]===dir))throw Error('Persistent disk is not mounted')
fs.mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(path.join(dir,'game.sqlite'))
db.exec(`PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS accounts(id INTEGER PRIMARY KEY, name TEXT UNIQUE NOT NULL,salt TEXT NOT NULL, pass BLOB NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY, uid INTEGER REFERENCES accounts(id), expiry INTEGER);
CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY,host INTEGER REFERENCES accounts(id),cap INTEGER, rounds INTEGER,version INTEGER DEFAULT 1,save TEXT,updated INTEGER);
CREATE TABLE IF NOT EXISTS seats(code TEXT REFERENCES rooms(code) ON DELETE CASCADE,uid INTEGER REFERENCES accounts(id),seat INTEGER,PRIMARY KEY(code,uid),UNIQUE(code,seat));
CREATE INDEX IF NOT EXISTS by_player ON seats(uid);`)
const get=(q,...p)=>db.prepare(q).get(...p),all=(q,...p)=>db.prepare(q).all(...p),run=(q,...p)=>db.prepare(q).run(...p)
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const need=(ok,status=400,msg='درخواست معتبر نیست')=>{if(!ok)throw Object.assign(new Error(msg),{status})}
const cookie=local?'testsid':'__Host-monopoly',ttl=7*86400
function send(res,data,status=200){res.writeHead(status,{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
const limits=new Map()
function limit(key,n){
 const now=Date.now();let v=limits.get(key)
 if(!v||v.end<now)limits.set(key,v={end:now+60000,count:0})
 need(++v.count<=n,429,'درخواست زیاد است. یک دقیقه بعد دوباره تلاش کنید.')
}
setInterval(()=>{for(const [k,v] of limits)if(Date.now()>v.end)limits.delete(k);run('DELETE FROM sessions WHERE expiry<?',Date.now())},60000).unref()
// Separate pilot opt-in and aggregate counters. No per-player response rows.
const pilotUntil=Date.parse(process.env.PILOT_UNTIL||'')
const pilotActive=()=>Date.now()<pilotUntil
const bot=process.env.TELEGRAM_BOT_NAME||''
if(bot&&!/^[a-z][a-z0-9_]{1,28}bot$/i.test(bot))throw Error('Invalid TELEGRAM_BOT_NAME')
const pilotFields={
 mode:['solo','group','online','daily','none'],
 stage:['entry','setup','playing','finished'],
 issue:['none','login','invite','rules','screen','speed','network','save','other'],
 again:['yes','maybe','no']
}
// A separate file per campaign keeps the game database and old surveys intact.
const pilotDb=pilotActive()?new DatabaseSync(path.join(dir,'pilot-'+pilotUntil+'.sqlite')):null
if(pilotDb)pilotDb.exec('CREATE TABLE IF NOT EXISTS pilot_counts(field TEXT,choice TEXT,total INTEGER NOT NULL,PRIMARY KEY(field,choice))')
function pilotResponse(b,ip){
 need(pilotDb&&pilotActive(),404)
 limit('pilot:'+ip,30)
 const fields=Object.entries(pilotFields)
 need(Object.keys(b).length===fields.length+1&&fields.every(([field,list])=>list.includes(b[field])))
 const statement=pilotDb.prepare('INSERT INTO pilot_counts VALUES(?,?,1) ON CONFLICT(field,choice) DO UPDATE SET total=total+1')
 pilotDb.exec('BEGIN IMMEDIATE')
 try{
  for(const [field] of fields)statement.run(field,b[field])
  pilotDb.exec('COMMIT')
 }catch(e){pilotDb.exec('ROLLBACK');throw e}
 return {ok:true}
}
const botToken=process.env.TELEGRAM_BOT_TOKEN?.trim()
const telegram=bot&&botToken?require('./telegram.cjs').createBot({db,token:botToken,origin,bot,pilotActive}):null
let inFlight=0
async function auth(b,res,previous){
 const name=typeof b.name==='string'?b.name.normalize('NFKC').trim().toLowerCase():''
 need(/^[\p{L}\p{N}_]{3,20}$/u.test(name),400,'نام کاربری باید ۳ تا ۲۰ حرف، عدد یا زیرخط باشد.')
 need(typeof b.password==='string'&&b.password.length>=10&&b.password.length<=128,400,'رمز باید ۱۰ تا ۱۲۸ نویسه باشد.')
 limit('user:'+name,10);need(inFlight<2,429,'کمی بعد دوباره تلاش کنید.')
 let u=get('SELECT * FROM accounts WHERE name=?',name)
 const salt=u?.salt||crypto.randomBytes(16).toString('hex')
 let key
 inFlight++
 try{key=await scrypt(b.password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})}finally{inFlight--}
 if(b.op==='register'){
  need(run('INSERT OR IGNORE INTO accounts(name,salt,pass) VALUES(?,?,?)',name,salt,key).changes,409,'این نام قبلاً ثبت شده است.')
  u=get('SELECT id,name FROM accounts WHERE name=?',name)
 }else need(u&&crypto.timingSafeEqual(u.pass,key),401,'نام کاربری یا رمز درست نیست.')
 return session(res,previous,u)
}
function session(res,previous,u){
 const sid=crypto.randomBytes(32).toString('hex')
 run('DELETE FROM sessions WHERE key=?',previous)
 run('INSERT INTO sessions VALUES(?,?,?)',hash(sid),u.id,Date.now()+ttl*1000)
 res.setHeader('Set-Cookie',cookie+'='+sid+'; Max-Age='+ttl+'; Path=/; HttpOnly; SameSite=Lax'+(local&&!previewHost?'':'; Secure'))
 return {name:u.name}
}
const members=code=>all('SELECT name,seat,uid FROM seats JOIN accounts ON accounts.id=uid WHERE code=? ORDER BY seat',code)
function view(code,uid,known){
 const r=get('SELECT * FROM rooms WHERE code=?',code),list=members(code)
 const seat=list.findIndex(p=>p.uid===uid)
 need(r&&seat>=0,404,'اتاق پیدا نشد.')
 if(known===r.version)return {same:true}
 const save=JSON.parse(r.save)
 if(save){
  delete save.random;delete save.state.decks;delete save.state.seed
  for(const p of save.state.players)delete p.diceBag
 }
 return {code,cap:r.cap,rounds:r.rounds,version:r.version,host:r.host===uid,seat,names:list.map(p=>p.name),save}
}
function transaction(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const result=fn();db.exec('COMMIT');return result}catch(e){db.exec('ROLLBACK');throw e}
}
async function api(req,res,b){
 const op=b.op,code=b.code,ip=req.socket.remoteAddress
 if(op==='pilot')return pilotResponse(b,ip)
 const prev=hash((req.headers.cookie||'').split('; ').find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'')
 if(op==='register'||op==='login'){limit('auth:'+ip,24);return auth(b,res,prev)}
 const user=get('SELECT accounts.id,name FROM sessions JOIN accounts ON sessions.uid=accounts.id WHERE key=? AND expiry>?',prev,Date.now())
 if(op==='telegram'){
  limit('auth:'+ip,24)
  need(telegram,503,'ورود تلگرام فعال نیست.')
  need(!user,409,'ابتدا از حساب فعلی خارج شوید.')
  return transaction(()=>session(res,prev,telegram.login(b.initData)))
 }
 if(op==='me')return {name:user?.name}
 need(user,401,'دوباره وارد حساب شوید.')
 const id=user.id;limit('uid:'+id,200)
 if(op==='logout'){
  run('DELETE FROM sessions WHERE key=?',prev)
  res.setHeader('Set-Cookie',cookie+'=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax'+(local&&!previewHost?'':'; Secure'))
  return {}
 }
 if(op==='list')return {rooms:all('SELECT rooms.code,rounds,save IS NOT NULL AS started,json_extract(save,\'$.state.over\') AS done FROM rooms JOIN seats USING(code) WHERE uid=? ORDER BY updated DESC LIMIT 50',id)}
 if(op==='create'){
  limit('create:'+id,6)
  need(Number.isInteger(b.cap)&&b.cap>=2&&b.cap<=8&&Number.isInteger(b.rounds)&&b.rounds>=0&&b.rounds<=100)
  const c=crypto.randomBytes(5).toString('hex').toUpperCase()
  return transaction(()=>{
   run('INSERT INTO rooms(code,host,cap,rounds,updated) VALUES(?,?,?,?,?)',c,id,b.cap,b.rounds,Date.now())
   run('INSERT INTO seats VALUES(?,?,0)',c,id);return view(c,id)
  })
 }
 need(typeof code==='string'&&/^[A-F0-9]{10}$/.test(code))
 if(op==='join')return transaction(()=>{
  limit('join:'+id,18)
  const r=get('SELECT * FROM rooms WHERE code=?',code),list=members(code)
  if(!list.some(p=>p.uid===id)){
   need(r&&!r.save&&list.length<r.cap,409,'اتاق پیدا نشد، پر شده یا بازی شروع شده است.')
   run('INSERT INTO seats VALUES(?,?,?)',code,id,list.length)
   run('UPDATE rooms SET version=version+1,updated=? WHERE code=?',Date.now(),code)
  }
  return view(code,id)
 })
 if(op==='poll')return view(code,id,b.version)
 const r=get('SELECT * FROM rooms WHERE code=?',code),list=members(code),seat=list.findIndex(p=>p.uid===id)
 need(r&&seat>=0,403);need(r.version===b.version,409,'وضعیت بازی تغییر کرده است.')
 if(op==='finishNow')need(r.host===id&&r.save,403,'فقط میزبان می‌تواند بازی را پایان دهد.')
 if(!r.save)need(op==='start'&&r.host===id&&list.length>=2,409,'برای شروع حداقل دو بازیکن لازم است.')
 // Carry recent notices across polling gaps, outside the rules snapshot.
 const previous=JSON.parse(r.save)
 const notices=previous?.notices||[]
 // Private dice and decks never leave the server. Keep only resolved public
 // highlights alongside notices, outside the rules snapshot, across reconnects.
 const report=previous?.report||{bids:{}}
 const income=previous?.state.players.map(p=>p.stats.income||0)
 const auctionPos=previous?.state.auction?.pos
 const save=await game(list.map(p=>p.name),r.rounds,previous,seat,b,event=>{
  notices.push({...event,version:r.version+1})
 })
 save.notices=notices.slice(-100)
 if(op==='doRoll')for(const owner of save.state.players){
  const amount=(owner.stats.income||0)-income[owner.id]
  if(amount>(report.rent?.amount||0))report.rent={amount,from:seat,to:owner.id,pos:save.state.players[seat].pos}
 }
 if(auctionPos!=null&&!save.state.auction){
  const winner=save.board[auctionPos][0]
  if(winner!=null)report.bids[winner]=(report.bids[winner]||0)+1
 }
 if(save.state.over)report.ended=Date.now()
 save.report=report
 need(run('UPDATE rooms SET save=?,version=version+1,updated=? WHERE code=? AND version=?',JSON.stringify(save),Date.now(),code,r.version).changes,409,'وضعیت بازی تغییر کرده است.')
 if(telegram&&!save.state.over&&previous?.state.current!==save.state.current){
  const next=list[save.state.current]
  if(next&&next.uid!==id)telegram.turn(next.uid,code).catch(()=>console.warn('Turn notice unavailable'))
 }
 return view(code,id)
}
const assets=new Map(Object.entries({'index.html':'text/html; charset=utf-8','favicon.ico':'image/x-icon','icon.png':'image/png','mark.svg':'image/svg+xml','online.js':'text/javascript;charset=utf-8','online.css':'text/css;charset=utf-8'}))
assets.set('launch.js','text/javascript;charset=utf-8')
assets.set('assets/lalezar.woff2','font/woff2')
assets.set('assets/Lalezar-OFL.txt','text/plain;charset=utf-8')
for(const file of ['tokens','components','mobile','journey','events','table'])assets.set('styles/'+file+'.css','text/css;charset=utf-8')
for(const file of ['audio','motion','presentation','journey','events','rivals','story','daily'])assets.set('js/'+file+'.js','text/javascript;charset=utf-8')
for(const file of ['random','geometry','rent','mortgage','board','construction'])assets.set('js/core/'+file+'.js','text/javascript;charset=utf-8')
for(const file of ['isfahan','tile','icons'])assets.set('assets/'+file+'.svg','image/svg+xml')
// Public opt-in configuration. Never expose credentials or arbitrary CSP text.
function voiceConfig(){
 if(process.env.ASR_ENABLED!=='true')return null
 try{
  const u=new URL(process.env.ASR_SERVICE_URL)
  const loopback=local&&!previewHost&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)
  if(u.protocol!=='https:'&&!(loopback&&u.protocol==='http:'))return null
  if(u.username||u.password||u.search||u.hash||!/^[/a-zA-Z0-9_-]+$/.test(u.pathname)
    ||!/^([a-z0-9.-]+|\[::1\])$/.test(u.hostname))return null
  return {base:u.origin+u.pathname.replace(/\/+$/,''),origin:u.origin}
 }catch{return null}
}
const voice=voiceConfig()
if(voice){
 for(const name of ['controller','intents','pcm'])assets.set('voice/'+name+'.js','text/javascript;charset=utf-8')
 assets.set('voice/voice.css','text/css;charset=utf-8')
}
http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'"+(voice&&voice.origin!==origin?' '+voice.origin:'')+"; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 try{
  const url=req.url.split('?')[0]
  if(url==='/telegram/webhook'){
   need(req.method==='POST'&&telegram?.authorized(req.headers['x-telegram-bot-api-secret-token']),403)
   let raw='';req.setEncoding('utf8')
   for await(const chunk of req){raw+=chunk;need(raw.length<=65536,413)}
   let update;try{update=JSON.parse(raw)}catch{need(false)}
   await telegram.receive(update)
   return send(res,{ok:true})
  }
  if(url==='/api'){
   need(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json',403)
   let raw='';req.setEncoding('utf8')
   for await(const buf of req){raw+=buf;need(raw.length<=4096,413)}
   let b;try{b=JSON.parse(raw)}catch{need(false)}
   need(b&&typeof b.op==='string')
   return send(res,await api(req,res,b))
  }
  const file=url==='/'||url==='/telegram'?'index.html':url.slice(1)
  need(assets.has(file)&&['GET','HEAD'].includes(req.method),404)
  let data=fs.readFileSync(path.join(__dirname,'public',file))
  if(file==='index.html'&&(bot||pilotActive()||voice)){
   const flags=(voice?' data-asr="'+voice.base+'"':'')+(bot?' data-telegram-bot="'+bot+'"':'')+(pilotActive()?' data-pilot':'')+(telegram&&url==='/telegram'?' data-telegram-login':'')
   data=Buffer.from(data.toString().replace('<html ','<html'+flags+' '))
  }
  res.writeHead(200,{'Content-Type':assets.get(file),'Content-Length':data.length,'Cache-Control':'no-cache'})
  res.end(data)
 }catch(e){
  if(e instanceof RangeError)return send(res,{error:'حرکت مجاز نیست.'},400)
  if(!e.status)console.error(e.name,e.code,e.stack?.split('\n')[1])
  send(res,{error:e.status?e.message:'ذخیره انجام نشد. دوباره امتحان کنید.'},e.status||500)
 }
}).listen(port,local&&!previewHost?'127.0.0.1':'0.0.0.0',()=>console.log('ready',port))
