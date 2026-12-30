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

const vm = require('node:vm'), fs = require('node:fs')
for (const sampleRate of [16000,44100,48000]) {
  let count = 0
  vm.runInNewContext(fs.readFileSync(require.resolve('../public/voice/pcm.js'),'utf8'), {
    sampleRate, AudioWorkletProcessor: class {},
    registerProcessor(_, Processor) {
      const node = new Processor()
      node.port = {postMessage(data) {
        assert.ok(data.every(x=>x===0.25))
        count += data.length
      }}
      for (let i=0;i<sampleRate;i+=128) {
        node.process([[new Float32Array(Math.min(128,sampleRate-i)).fill(0.25)]])
      }
    }
  })
  assert.equal(count,16000)
}
console.log('PASS 16, 44.1 and 48 kHz input to 16 kHz mono')
