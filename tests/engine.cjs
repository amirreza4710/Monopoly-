const assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const vm=require('node:vm')
const source=execFileSync('git',['show','a396d00:game.cjs'])
assert.equal(createHash('sha256').update(source).digest('hex'),'c720d45aae1f45b2a83f2ccb1acc279efdaf8f5ed79e34143701ad97b1cb7de2')
const base={exports:{}}
vm.runInThisContext('(function(module,require){'+source+'\n})')(base,require)

const baseline=base.exports,updated=require('../game.cjs')
;(async()=>{
 const names=['آرش','پریسا','کاوه'],start=await baseline(names,0,null,0,{})
 let count=0
 async function run(setup,op='doRoll'){
  const input=structuredClone(start),p=input.state.players[0]
  p.diceBag=[[1,2]]
  setup(input.state,p,input)
  const events=[]
  const result=await updated(names,0,structuredClone(input),0,{op},e=>events.push(e))
  assert.deepStrictEqual(result,await baseline(names,0,input,0,{op}))
  count++
  return events
 }
 for(const deck of ['chance','cc'])for(const c of start.state.decks[deck]){
  const events=await run((g,p)=>{p.pos=deck==='cc'?14:4;g.decks[deck]=[c]})
  assert.equal(events[0].card,c.id)
 }
 for(let pos=0;pos<40;pos++)await run((g,p)=>{p.pos=(pos+37)%40})
 for (let i=0;i<3;i++)await run((g,p)=>{p.jail=true;p.pos=10;p.jailTurns=i})
 await run((g,p)=>{p.jail=true;p.pos=10},'payToLeaveJail')
 await run((g,p)=>{p.pos=20;p.diceBag=[[1,1]];g.doubles=2})
 assert.equal(count,81)
 console.log('PASS full state, logs, board and RNG match previous implementation:',count)
})()
