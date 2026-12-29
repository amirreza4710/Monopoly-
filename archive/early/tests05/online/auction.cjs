const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),crypto=require('node:crypto')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'}),url='http://127.0.0.1:18453/',errors=[]
 try{
 const pages=await Promise.all([0,1].map(async i=>{const p=await b.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(url)
 await p.evaluate(async args=>{netName=(await requestGame('register',args)).name},{name:'temp'+crypto.randomBytes(5).toString('hex'),password:crypto.randomBytes(24).toString('hex')});return p}))
 const [a,c]=pages
 const code=await a.evaluate(async()=>{await openNet('create',{cap:2,rounds:10});return online.code})
 await c.evaluate(code=>openNet('join',{code}),code)
 await a.waitForFunction(()=>online.names.length===2);await a.click('.net .primary5')
 let pending=false
 for(let i=0;i<60;i++){
  const st=await a.evaluate(()=>({seat:G.current,phase:G.phase,v:online.version,pending:!!G.pending}))
  const p=pages[st.seat]
  await p.waitForFunction(v=>online.version===v,st.v)
  if(st.pending){
    await p.click('#panel [onclick="resolveBuy(true)"]')
    await p.fill('#auctionBid','450');await p.click('[onclick="submitBid()"]')
    const other=pages[1-st.seat];await other.waitForSelector('#auctionBid')
    await other.reload();await other.click('#onlineBtn');await other.click('.recent button');await other.waitForSelector('#auctionBid')
    assert.equal(await other.evaluate(()=>G.auction.currentBid),450)
    await other.click('[onclick="passBid()"]')
    await p.waitForFunction(()=>!G.auction)
    assert(await p.evaluate(()=>BOARD.some(c=>c.owner===online.seat)));pending=true;break
  }
  await p.evaluate(()=>G.phase==='idle'?doRoll():endTurn())
  await a.waitForFunction(v=>online.version>v,st.v)
 }
 assert(pending);assert.deepEqual(errors,[]);console.log('PASS auction, reload, bid, pass and property transfer')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
