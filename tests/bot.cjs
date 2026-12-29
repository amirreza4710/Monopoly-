const assert=require('node:assert/strict')
const {DatabaseSync}=require('node:sqlite')
const {createBot,commands,webhookKey}=require('../telegram.cjs')
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE accounts(id INTEGER PRIMARY KEY,name TEXT UNIQUE,salt TEXT,pass BLOB)')
const token='fixture',calls=[]
const bot=createBot({db,token,origin:'https://example.org',bot:'ExampleBot',pilotActive:()=>true,
 call:async(method,body)=>{calls.push({method,body});return true}})
const chat={id:100,type:'private'},from={id:100,first_name:'آرش'}
const message={chat,from,text:'/start'}
const callback=(id,data)=>bot.receive({update_id:id,callback_query:{id:String(id),from,message,data}})
;(async()=>{
 assert(bot.authorized(webhookKey(token)))
 assert(!bot.authorized(undefined))
 assert(!bot.authorized('bad'))
 await bot.receive({update_id:1,message:{...message,chat:{type:'group'}}})
 await bot.receive({update_id:100,message:{...message,date:1}})
 await bot.receive({update_id:101,message:{...message,text:'ordinary message'}})
 assert.equal(calls.length,0)
 await bot.receive({update_id:2,message})
 await bot.receive({update_id:2,message})
 assert.equal(calls.length,1)
 const form=calls[0].body
 assert.equal(calls[0].method,'sendAnimation')
 assert(form.get('caption').includes('آرش')&&form.get('animation').size>1000)
 assert(JSON.parse(form.get('reply_markup')).inline_keyboard.length>=5)
 for(const {command} of commands.slice(1))await bot.receive({update_id:calls.length+5,message:{...message,text:'/'+command}})
 await callback(31,'vote_speed')
 await callback(31,'vote_speed')
 assert.equal(db.prepare('SELECT total FROM tg_feedback').get().total,1)
 db.exec("INSERT INTO accounts VALUES(1,'Player','','');INSERT INTO tg_accounts VALUES(100,1)")
 const before=calls.length
 await bot.turn(1,'ABC1234567')
 assert.equal(calls.length,before)
 await callback(32,'notify_on')
 await bot.turn(1,'ABC1234567')
 assert(calls.at(-1).body.text.includes('نوبت'))
 const count=calls.length
 await bot.turn(1,'ABC1234567')
 assert.equal(calls.length,count)
 await callback(33,'notify_off')
 assert.equal(db.prepare('SELECT count(*) n FROM tg_optin').get().n,0)
 console.log('PASS private welcome, menu, feedback, deduplication and opt-in turn notices')
})()
