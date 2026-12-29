const {spawn}=require('node:child_process'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mono-storage-')),port=18184,origin='http://127.0.0.1:'+port
let server
async function start(){
 server=spawn(process.execPath,['web/server.cjs'],{env:{...process.env,LOCAL_TEST:'1',PORT:String(port),DATA_DIR:dir}})
 await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('exit',reject)})
}
async function stop(){await new Promise(resolve=>{server.once('exit',resolve);server.kill()})}
async function account(name){
 const password=crypto.randomBytes(20).toString('hex')
 let cookie=''
 async function api(op,fields={}){
  const res=await fetch(origin+'/api',{method:'POST',headers:{origin,cookie,'content-type':'application/json'},body:JSON.stringify({op,...fields})})
  const body=await res.json()
  assert.equal(res.status,200,body.error)
  if(res.headers.has('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
  return body
 }
 await api('register',{name,password})
 return {api,login:()=>api('login',{name,password})}
}
;(async()=>{try{
 await start()
 const a=await account('بنفشه'),b=await account('پژمان')
 const {code}=await a.api('create',{cap:2,rounds:1})
 const joined=await b.api('join',{code})
 const room=await a.api('start',{code,version:joined.version})
 const rolled=await a.api('doRoll',{code,version:room.version})
 await stop();await start()
 await a.api('logout');await a.login()
 assert.deepEqual(await a.api('join',{code}),rolled)
 const resumed=await b.api('join',{code});assert.deepEqual(resumed.save,rolled.save)
 console.log('PASS restart, persistent accounts, sessions, room, dice and both players')
}finally{if(server?.exitCode===null&&!server.killed)await stop()}})().catch(e=>{console.error(e);process.exitCode=1})
