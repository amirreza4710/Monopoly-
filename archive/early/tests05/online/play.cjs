const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),crypto=require('crypto')
const url=process.argv[2]||'http://127.0.0.1:18453/',id=crypto.randomBytes(4).toString('hex'),password=crypto.randomBytes(20).toString('hex')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const errors=[],pages=[]
 try{
 for(const letter of ['a','b']){
  const p=await b.newPage({viewport:letter==='b'?{width:390,height:844}:{width:1366,height:768}})
  pages.push(p);p.setDefaultTimeout(12000)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,140))})
  const response=await p.goto(url);assert.equal(response.status(),200)
  assert.equal((await p.request.get(url+'favicon.ico')).status(),200)
  await p.click('#onlineBtn')
  await p.getByText('ساخت حساب جدید',{exact:true}).click()
  await p.fill('[name=name]','qa'+letter+id);await p.fill('[name=password]',password);await p.fill('[name=repeat]',password)
  await p.screenshot({path:__dirname+'/signup'+letter+'.png'})
  await p.click('.net .primary5');await p.waitForSelector('[name=code]')
 }
 const [a,c]=pages
 await a.click('[onclick="makeNet()"]');await a.selectOption('[name=rounds]','1');await a.click('.net .primary5')
 const code=await a.locator('#inviteCode').innerText()
 await c.fill('[name=code]',code);await c.click('.net .primary5')
 await a.waitForSelector('.net .primary5:enabled');await a.click('.net .primary5')
 await Promise.all(pages.map(p=>p.waitForSelector('.onlineTag')))
 console.log('two players connected')
 await a.click('#panel .view-toggle');await a.waitForSelector('body.three-mode')
 await a.click('#panel [onclick="openTrade()"]')
 await a.evaluate(()=>{tradeState.giveMoney=10;proposeTrade()})
 await c.click('#offerModal [onclick="respondOffer(true)"]')
 await a.waitForFunction(()=>G.players[0].money===1490)
 console.log('trade applied')
 await c.reload();await c.click('#onlineBtn');await c.click('.recent button');await c.waitForSelector('.onlineTag')
 for(let i=0;i<30;i++){
  const state=await a.evaluate(()=>({v:online.version,done:G.over,seat:G.auction?G.auction.order[G.auction.turnIdx]:G.current,pending:!!G.pending,auction:!!G.auction,phase:G.phase}))
  if(state.done)break
  const p=pages[state.seat];await p.waitForFunction(v=>online.version===v,state.v)
  const selector=state.auction?'#auctionModal [onclick="passBid()"]':'#panel [onclick="'+(state.pending?'resolveBuy(false)':state.phase==='idle'?'doRoll()':'endTurn()')+'"]'
  await p.click(selector);await a.waitForFunction(v=>online.version>v,state.v)
 }
 await Promise.all(pages.map(p=>p.waitForFunction(()=>G.over)))
 const results=await Promise.all(pages.map(p=>p.evaluate(()=>[G.winners,G.players.map(x=>score(x)[0])])))
 assert.deepEqual(results[0],results[1]);console.log('same winners and assets',results[0])
 await c.evaluate(()=>newGame());await c.click('#onlineBtn');await c.getByText('خروج از حساب').click()
 await c.fill('[name=name]','qab'+id);await c.fill('[name=password]',password);await c.click('.net .primary5')
 await c.waitForSelector('.recent button');console.log('login and history ok')
 assert.deepEqual(errors,[])
 }catch(e){
 for(const p of pages)console.log((await p.locator('body').innerText()).slice(-300))
 throw e
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
