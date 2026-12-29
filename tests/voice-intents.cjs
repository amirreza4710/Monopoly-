const {plan}=require('../public/voice/intents.js')
const assert=require('node:assert/strict')
const idle={phase:'idle'},buy={phase:'buy',price:200,cash:200,auctions:true}
const action=(intent,state,flags={})=>plan({intent,requires_confirmation:false,...flags},state)
for (const op of ['finishNow','FINISH_NOW','UNKNOWN','newGame','__proto__','deleteSave',null]){
  assert.equal(action(op,idle),null)
}
for (const [op,s] of [['BUY_PROPERTY',buy],['START_AUCTION',buy],['PASS_BID',{phase:'auction',bid:0}],['END_TURN',{phase:'rolled'}]]) {
  assert.equal(action(op,s).confirm,true)
  assert.equal(action(op,idle),null)
}
assert.equal(action('BUY_PROPERTY',{...buy,cash:199}),null)
assert.equal(action('START_AUCTION',{...buy,auctions:false}),null)
assert.equal(action('ROLL_DICE',buy),null)
assert.equal(action('ROLL_DICE',idle).confirm,false)
for(const flag of ['requires_confirmation','requiresConfirmation']){
  assert.ok(action('ROLL_DICE',idle,{[flag]:true}).confirm)
}
assert.equal(plan({intent:'ROLL_DICE'},idle).confirm,true)
console.log('PASS voice allowlist, turn constraints, prices and mandatory confirmation')
