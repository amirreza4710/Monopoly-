const play=require('../../web/game.cjs');
(async()=>{const names=['A','B','C','D'];let count=0
for(let j=0;j<30;j++){
 let save=await play(names,12)
 for(let i=0;i<1200&&!save.state.over;i++){
 const g=save.state,a=g.auction,id=a?a.order[a.turnIdx]:g.current
 let action=a?a.currentBid||g.players[id].money<10?{op:'passBid'}:{op:'submitBid',value:10}:g.pending?{op:'resolveBuy',value:i%2===0}:{op:g.phase==='rolled'?'endTurn':'doRoll'}
 save=await play(names,12,JSON.parse(JSON.stringify(save)),id,action);count++
 }
 if(!save.state.over)throw Error('stuck')
}console.log(count,'actions ok')})()
