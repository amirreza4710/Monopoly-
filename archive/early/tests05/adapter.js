function log(m){G.log.push(m);if(G.log.length>100)G.log.shift()}
let rollBase=null;
function render(){} function resetFocus(){} function renderBoard(){} function continueAuction(){}
function hideAuctionModal(){} function tick(){} function stopActivity(){} function archiveMatch(){}
function paused5(){return false} function sleep(){} function copy(x){return structuredClone(x)}
function initMatch(){
 setRules({...defaults,end:limit?'rounds':'last',limit:limit||30})
 Object.assign(G,{turn:1,round:1,pot:0,expired:false,remaining:0,finish:null,winners:[]})
}
function assert(v){if(!v)throw new RangeError('حرکت مجاز نیست')}
function snapshotOnline(){
 return {state:{...G,auction:G.auction?{...G.auction,active:[...G.auction.active]}:null},board:BOARD.map(c=>[c.owner??null,c.houses,!!c.mortgaged]),random:rngGame.state()}
}
if(!save){
 initGame(names.map((name,i)=>({name,color:PALETTE[i],shape:SHAPES[i]})))
 return snapshotOnline()
}
Object.assign(G,save.state);setRules(G.rules)
rngGame=mulberry32(save.random);rngBot=mulberry32(1)
save.board.forEach(([owner,houses,mortgaged],i)=>Object.assign(BOARD[i],{owner:owner??undefined,houses,mortgaged}))
const {op,value:v}=action,a=G.auction,offer=G.pendingOffer
const cell=x=>Number.isInteger(x)&&x>=0&&x<40
assert(!G.over&&G.players[id]&&!G.players[id].bankrupt)
if(a){
 a.active=new Set(a.active);assert(a.order[a.turnIdx]===id)
 if(op==='passBid')passBid()
 else{assert(op==='submitBid'&&Number.isSafeInteger(v)&&v>=a.currentBid+a.minIncrement&&v<=G.players[id].money);submitBid()}
}else if(offer){
 assert(op==='respondOffer'&&offer.toId===id&&typeof v==='boolean')
 G.pendingOffer=null
 if(v){assert(validateTradeNow(offer));applyTrade(offer)}
 log(names[id]+(v?' معامله را پذیرفت':' معامله را رد کرد'))
}else{
 assert(id===G.current)
 if(G.pending){assert(op==='resolveBuy'&&typeof v==='boolean');resolveBuy(v)}
 else if(op==='doRoll'){assert(G.phase==='idle');await doRoll()}
 else if(op==='endTurn'){assert(G.phase==='rolled');endTurn()}
 else if(op==='proposeTrade'){
  assert(canTradeNow()&&v&&Number.isInteger(v.toId)&&v.toId!==id)
  for(const list of [v.give,v.get])assert(Array.isArray(list)&&list.every(cell)&&new Set(list).size===list.length)
  for(const n of [v.getMoney,v.giveMoney])assert(Number.isSafeInteger(n)&&n>=0)
  const o={fromId:id,toId:v.toId,give:v.give,get:v.get,giveMoney:v.giveMoney,getMoney:v.getMoney,getCard:!!v.getCard,giveCard:!!v.giveCard}
  assert(validateTradeNow(o)&&(o.get.length||o.give.length||o.getMoney||o.giveMoney||o.getCard||o.giveCard))
  G.pendingOffer=o;log(names[id]+' پیشنهاد معامله داد')
 }else{
  let before=JSON.stringify(snapshotOnline())
  if(op==='payToLeaveJail'&&G.phase==='idle')payToLeaveJail()
  else if(op==='useJailFreeCard'&&G.phase==='idle')useJailFreeCard()
  else if(cell(v)&&op==='buildHouse')buildHouse(v)
  else if(cell(v)&&op==='mortgageProp')mortgageProp(v)
  else if(cell(v)&&op==='unmortgageProp')unmortgageProp(v)
  assert(before!==JSON.stringify(snapshotOnline()))
 }
}
return snapshotOnline()
