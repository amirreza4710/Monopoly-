// Original, short physical cues. Each voice owns one node and an envelope.
const TableAudio = (() => {
  /** @type {AudioContext} */
  let ctx
  let enabled = true, tactile = false
  const voices = new Set(), last = new Map()
  const cues = {
    dice:[[355,70],[262,80,45],[438,55,105],[200,100,173]],
    step:[[193,52]], coin:[[1180,120],[1630,95,31]], buy:[[744,175],[1105,230,65]],
    build:[[180,84],[253,105,98]], auction:[[132,120],[370,66,28]],
    rent:[[575,140],[416,105,72]], heavy:[[168,220],[112,240,94]],
    tax:[[282,158]], jail:[[148,158],[615,60,100]], card:[[0,96],[784,124,58]],
    bankrupt:[[287,150],[173,240,96]], victory:[[590,300],[893,280,83],[1186,350,163]],
    start:[[456,180],[689,120,92]], turn:[[616,112]], trade:[[440,150],[660,172,62]],
    reject:[[185,95]]
  }
  function unlock(){
    if(!enabled)return
    try{
      const Audio = window.AudioContext || window['webkitAudioContext']
      if(!Audio)return
      ctx ||= new Audio()
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
    }catch{}
  }
  for(const event of ['pointerdown','keydown','touchend'])document.addEventListener(event,unlock,{capture:true,passive:true})
  function stop(){
    for(const node of voices)node.stop()
    voices.clear()
    last.clear()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  function configure(sound,haptics){
    enabled=sound
    tactile=haptics
    if(!enabled)stop()
  }
  function play(name,bot=false,fast=false,special=false){
    if(document.hidden)return
    const now=performance.now()
    if((bot||fast)&&['step','turn'].includes(name))return
    if(now-(last.get(name)??-1000)<(bot||fast?275:75))return
    last.set(name,now)
    if(tactile&&!bot&&(special?['coin','tax','jail']:['buy','auction','victory']).includes(name))navigator.vibrate?.(14)
    if(!enabled||ctx?.state!=='running')return
    if(name==='victory')stop()
    for(const [hz,ms,delay=0] of cues[name]){
      if(voices.size>=4){
        if(name==='step'||name==='turn')return
        const oldest=voices.values().next().value
        oldest.stop()
        voices.delete(oldest)
      }
      const gain=ctx.createGain(),start=ctx.currentTime+delay/1000
      const end=start+ms/1000
      let node
      if(hz){
        const osc=ctx.createOscillator()
        osc.frequency.value=hz
        if(hz<500){
          osc.type='triangle'
          osc.frequency.exponentialRampToValueAtTime(hz*.76,end)
        }
        node=osc
      }else{
        const src=ctx.createBufferSource()
        const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*ms/1000),ctx.sampleRate)
        const data=buffer.getChannelData(0)
        for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*.42
        src.buffer=buffer
        node=src
      }
      gain.gain.setValueAtTime(0,start)
      gain.gain.linearRampToValueAtTime(bot ? .035 : name==='step' ? .042 : .105,start+.004)
      gain.gain.exponentialRampToValueAtTime(.0001,end)
      node.connect(gain).connect(ctx.destination)
      voices.add(node)
      node.onended=()=>{voices.delete(node);gain.disconnect()}
      node.start(start)
      node.stop(end)
    }
  }
  return {unlock,configure,play,stop}
})()
