for(const id of ['sheet5','break5','stop5','saveNotice'])document.body.append(el(id));
const wrap5=el('boardWrap');
wrap5.append(el('peek5'));
const buy5=document.createElement('div');buy5.id='focusBuy';buy5.hidden=true;wrap5.append(buy5);
let focusTimer,focusNode,focusMove,spotTimer;
function resetFocus(){
 clearTimeout(focusTimer);focusMove?.cancel();focusMove=null;
 if(focusNode){focusNode.style.transform='';focusNode=null}
 wrap5.classList.remove('focusing');el('peek5').hidden=true;buy5.hidden=true;buy5.innerHTML='';
}
function describe5(pos){
 const c=BOARD[pos],owner=G.players[c.owner];
 const data=[c.price?'قیمت '+fmt(c.price):'',owner?'مالک '+esc(owner.name):c.price?'بدون مالک':'',
  c.mortgaged?'در رهن':owner?'اجاره '+fmt(calcRent(c,pos,G.dice)):'',c.t==='tax'?'مالیات '+fmt(c.amount):'',!c.price&&c.t!=='tax'?esc(DESCS[c.t]||''):''];
 return `<b>${esc(c.name)}</b>${data.filter(Boolean).join(' · ')}`
}
function inspect5(pos){
 popup('اطلاعات کاشی',`<select aria-label="کاشی" onchange="el('detail5').innerHTML=describe5(+this.value)">${options(BOARD.map((c,i)=>fmt(i+1)+' · '+c.name),BOARD.map((_,i)=>i),pos)}</select><article id="detail5">${describe5(pos)}</article>`)
}
function focusLanding(p){
 if(G.over)return;
 const c=BOARD[p.pos],owner=G.players[c.owner];
 if(!p.isBot||owner&&!owner.isBot&&owner!==p&&!c.mortgaged)focus5(p.pos);
 else{
  const tile=el('board').children[p.pos];tile?.classList.add('spot5');
  if(view3D&&gl){
   const mat=gl.cells[p.pos].userData.face.material;
   mat.color.setRGB(1.4,1.35,.55);
   setTimeout(()=>mat.color.setScalar(c.mortgaged?.42:1),650)
  }
  setTimeout(()=>tile?.classList.remove('spot5'),700)
 }
}
function focus5(pos,auction=false){
 resetFocus();if(!running||G.over)return;
 const canvas=view3D&&gl, node=el(canvas?'gl3d':'board'),tile=el('board').children[pos];
 if(!tile)return;
 const w=wrap5.getBoundingClientRect(),r=node.getBoundingClientRect(),t=tile.getBoundingClientRect();
 let x=t.left+t.width/2,y=t.top+t.height/2;
 if(canvas){
  const v=gl.cells[pos].getWorldPosition(new THREE.Vector3()).project(gl.camera);
  x=r.left+(v.x+1)*r.width/2;y=r.top+(1-v.y)*r.height/2;
 }
 const zoom=Math.max(1.12,Math.min(2.6,110/Math.max(1,canvas?gl.w/15:t.width)));
 const dx=w.left+w.width/2-(r.left+r.width/2)-(x-r.left-r.width/2)*zoom;
 const dy=w.top+w.height*(auction?.17:G.pending?.31:.37)-(r.top+r.height/2)-(y-r.top-r.height/2)*zoom;
 const transform=`translate(${dx}px,${dy}px) scale(${zoom})`;
 focusNode=node;wrap5.classList.add('focusing');
 const ms=matchMedia('(prefers-reduced-motion: reduce)').matches?0:320;
 focusMove=node.animate([{transform:'none'},{transform}],{duration:ms,easing:'ease-out',fill:'forwards'});
 if(auction)return;
 if(G.pending){
   if(!canvas){buy5.innerHTML=cardHTML(G.card);buy5.hidden=false}
 }else{
  el('peek5').innerHTML=describe5(pos);el('peek5').hidden=false;
  focusTimer=setTimeout(()=>{if(focusMove){focusMove.reverse();focusMove.onfinish=resetFocus}},G.players[G.current].isBot?Math.min(botSpeed,1250):1900);
 }
}
wrap5.addEventListener('wheel',resetFocus,{capture:true,passive:true});
window.addEventListener('resize',resetFocus);
function cube5(n){
 const neighbors=[[2,3],[3,1],[1,2],[2,1],[1,3],[3,2]];
 const sides=[n,...neighbors[n-1]];
 return `<span aria-label="${fmt(n)}" class="cube5 ${G.rolling?'roll':''}">${[0,1,2,3,4,5].map((j)=>`<i style="transform:${['rotateY(0deg)','rotateY(-90deg)','rotateX(90deg)','rotateY(180deg)','rotateY(90deg)','rotateX(-90deg)'][j]} translateZ(.875em)">${dieSVG(j<3?sides[j]:7-sides[j-3])}</i>`).join('')}</span>`
}
for(const id of ['fairDiceChk','fastEndChk','auctionChk'])el(id).addEventListener('change',ruleSummary);
ruleSummary();

