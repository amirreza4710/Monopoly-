// ==================== 3D view (Three.js, v0.5.0) ====================
let view3D = false;
let gl = null;

function glCellXZ(pos){
  const { r, c } = cellRC(pos);
  return { x:5-c, z:r-5 };
}
function glCellColor(cell){
  if (cell.t === 'prop') return propColor(cell);
  const map = { go:'#2e8b57', jail:'#7a7a8a', parking:'#b8602a', gotojail:'#a03030',
    chance:'#8e44ad', cc:'#2980b9', tax:'#c0392b', rr:'#34495e', utility:'#16a085' };
  return map[cell.t] || '#3a3a5a';
}
function toggle3D(){
  resetFocus();
  if (typeof THREE === 'undefined'){ toast('کتابخانه سه‌بعدی بارگذاری نشد', 'error'); return; }
  if (!G.players.length){ toast('اول بازی را شروع کنید'); return; }
  view3D = !view3D;
  document.body.classList.toggle('three-mode', view3D);
  const cv = document.getElementById('gl3d');
  if (view3D){
    cv.classList.remove('hidden');
    if (!gl){
      try { init3D(); }
      catch(e){
        console.error('3D init failed', e);
        toast('اجرای نمای سه‌بعدی ممکن نشد', 'error');
        view3D = false;
        document.body.classList.remove('three-mode');
        cv.classList.add('hidden');
        return;
      }
    }
    fitBoard();
    sync3D();
    updateCard3D();
    glLoop();
    if(!gl.hinted){gl.hinted=true;toast('برای چرخش صفحه را بکشید. پس از بزرگ‌نمایی، کشیدن صفحه آن را جابه‌جا می‌کند.');}
  } else {
    cv.classList.add('hidden');
    fitBoard();
    const c3 = document.getElementById('card3d');
    c3.classList.add('hidden'); c3.innerHTML = '';
    cancelAnimationFrame(gl.frame);
  }
  document.getElementById('switchView').textContent='نمای دوبعدی';
  renderPanel();
}
function zoomCamera(factor){resetFocus();
  gl.camera.zoom=Math.max(.55,Math.min(2.6,gl.camera.zoom*factor));
  if(gl.camera.zoom<=1.05) gl.panX=gl.panY=0;
  fitGL();
}
function resetCamera(){resetFocus();
  gl.az=.105;gl.pol=.74;gl.camera.zoom=1;gl.panX=gl.panY=0;fitGL();
}
function paintTile(cell,mesh,count=0){
  mesh.userData.count=count;
  const c=document.createElement('canvas'); c.width=c.height=256;
  const ctx=c.getContext('2d');
  ctx.fillStyle='#232943';ctx.fillRect(0,0,256,256);
  ctx.fillStyle=glCellColor(cell);ctx.fillRect(0,0,256,39);
  ctx.fillStyle='#ffffff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.direction='rtl';
  const name=cell.name.replace('ایستگاه راه‌آهن تهران','راه‌آهن تهران').replace('فرودگاه امام خمینی','فرودگاه امام');
  const words=name.split(' ');
  const price=cell.price??cell.amount;
  // One piece sits beside the label. Groups share the lower half.
  const solo=count===1, many=count>1;
  const labelWidth=solo?134:244;
  const centerX=solo?70:128;
  let rows=[name],size=count?60:66;
  for(;size>=30;size-=2){
    ctx.font='900 '+size+'px Vazirmatn,Tahoma';
    const width=line=>ctx.measureText(line).width;
    if(width(name)<=labelWidth){rows=[name];break}
    const pair=words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')])
      .find(lines=>lines.every(line=>width(line)<=labelWidth));
    if(pair){rows=pair;break}
  }
  const end=many?119:(price==null?248:193);
  const top=40,mid=(end+top)/2;
  ctx.save();
  ctx.translate(centerX,mid);
  ctx.scale(1,Math.min(1.22,(end-top)/(size*rows.length*1.17)));
  rows.forEach((line,i)=>ctx.fillText(line,0,(i-(rows.length-1)/2)*size*1.09,labelWidth));
  ctx.restore();
  if(price!=null){
    ctx.fillStyle='#ffe097';ctx.font='800 52px Vazirmatn,Tahoma';
    if(many){
      ctx.fillStyle='#101626';ctx.fillRect(102,0,94,40);
      ctx.fillStyle='#ffe097';ctx.font='800 40px Vazirmatn,Tahoma';ctx.fillText(fmt(price),149,21,90);
    }else ctx.fillText(fmt(price),centerX,222,labelWidth);
  }
  const texture=new THREE.CanvasTexture(c);
  texture.anisotropy=8;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  if(mesh.material.map)mesh.material.map.dispose();
  mesh.material.map=texture;mesh.material.needsUpdate=true;
}
function init3D(){
  const canvas = document.getElementById('gl3d');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(20,1,10,75);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x303048, 0.95));
  const dir = new THREE.DirectionalLight(0xffffff, 0.55);
  dir.position.set(6, 12, 4);
  scene.add(dir);
  const edgeLight=new THREE.DirectionalLight(0xffdfaa,.48);edgeLight.position.set(-6,5,-3);scene.add(edgeLight);

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(11.65, .46, 11.65),
    new THREE.MeshStandardMaterial({ color:0x30304e, roughness:.65 })
  );
  base.position.y = -.31;
  scene.add(base);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(11.66,.042,11.66),
    new THREE.MeshStandardMaterial({color:0xc1934d,metalness:.25,roughness:.5}));
  foot.position.y=-.44;scene.add(foot);
  const rim=new THREE.Mesh(new THREE.BoxGeometry(11.61,.04,11.61),new THREE.MeshStandardMaterial({color:0xd5a453,metalness:.35,roughness:.55}));
  rim.position.y=-.065;scene.add(rim);
  const inset=new THREE.Mesh(new THREE.BoxGeometry(11.48,.05,11.48),new THREE.MeshStandardMaterial({color:0x111328}));
  inset.position.y=-.047;scene.add(inset);

  const center = new THREE.Mesh(
    new THREE.BoxGeometry(9.02, 0.06, 9.02),
    new THREE.MeshStandardMaterial({ color:0x1d1d3a, roughness:.9 })
  );
  center.position.y = -0.04;
  scene.add(center);
  const felt=document.createElement('canvas');felt.width=felt.height=1024;
  const pen=felt.getContext('2d');
  const grad=pen.createRadialGradient(512,512,40,512,512,680);
  grad.addColorStop(0,'#242748');grad.addColorStop(1,'#0b1023');
  pen.fillStyle=grad;pen.fillRect(0,0,1024,1024);
  pen.strokeStyle='#edc67416';pen.lineWidth=2;
  for(let y=0;y<=1024;y+=64)for(let x=0;x<=1024;x+=64){
    pen.save();pen.translate(x,y);pen.rotate(Math.PI/4);pen.strokeRect(-21,-21,42,42);pen.strokeRect(-6,-6,12,12);pen.restore();
  }
  pen.strokeStyle='#ccaa68';pen.strokeRect(11,11,1002,1002);
  pen.strokeStyle='#ccaa6860';pen.strokeRect(18,18,988,988);
  for(const x of [42,982])for(const y of [42,982]){
    pen.save();pen.translate(x,y);pen.rotate(Math.PI/4);pen.fillStyle='#cea861';pen.fillRect(-10,-10,20,20);pen.restore();
  }
  const mat=new THREE.Mesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(felt)}));
  mat.rotation.x=-Math.PI/2;mat.position.y=-.004;scene.add(mat);

  const cellGeo = new THREE.BoxGeometry(0.94, 0.14, 0.94);
  const cells = BOARD.map((cell, pos) => {
    const { x, z } = glCellXZ(pos);
    const col = new THREE.Color(glCellColor(cell));
    const m = new THREE.Mesh(cellGeo, new THREE.MeshStandardMaterial({ color:col.clone(), roughness:.65 }));
    m.position.set(x, 0, z);
    m.userData.pos = pos;
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.939,.939),new THREE.MeshBasicMaterial());
    face.rotation.x=-Math.PI/2;face.position.y=.074;
    m.add(face);m.userData.face=face;paintTile(cell,face);
    m.userData.baseColor = col;
    scene.add(m);
    return m;
  });

  document.fonts.ready.then(()=>cells.forEach((m,i)=>paintTile(BOARD[i],m.userData.face,m.userData.face.userData.count)));
  const discGeo = new THREE.CylinderGeometry(.084,.084,.04,24);
  const ownerDiscs = BOARD.map(() => {
    const m = new THREE.Mesh(discGeo, new THREE.MeshStandardMaterial({ color:0xffffff }));
    m.visible = false;
    scene.add(m);
    return m;
  });

  const houseGeo = new THREE.BoxGeometry(0.14, 0.12, 0.14);
  const hotelGeo = new THREE.BoxGeometry(0.34, 0.18, 0.22);
  const houseMeshes = BOARD.map(() => {
    const arr = [];
    for (let i = 0; i < 4; i++){
      const m = new THREE.Mesh(houseGeo, new THREE.MeshStandardMaterial({ color:0x2ecc71, roughness:.5 }));
      m.visible = false; scene.add(m); arr.push(m);
    }
    const h = new THREE.Mesh(hotelGeo, new THREE.MeshStandardMaterial({ color:0xe74c3c, roughness:.5 }));
    h.visible = false; scene.add(h); arr.push(h);
    return arr;
  });

  const table=new THREE.Group();
  for(const obj of [...scene.children]) if(obj.isMesh)table.add(obj);
  scene.add(table);
  gl = { renderer, scene, table, camera, cells, ownerDiscs, houseMeshes,
         tokenMeshes:{}, az:.105, pol:.74, dist:39, dragging:false };

  let px = 0, py = 0, moved = 0;
  canvas.addEventListener('pointerdown', e => {
    resetFocus();gl.panning=e.shiftKey || e.button===2 || gl.camera.zoom>1.05;
    gl.dragging = true; px = e.clientX; py = e.clientY; moved = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch(_){}
  });
  canvas.addEventListener('pointermove', e => {
    if (!gl.dragging) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    px = e.clientX; py = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    if(gl.panning){
      const u=gl.unit/gl.camera.zoom;
      gl.panX=Math.max(-6,Math.min(6,(gl.panX||0)-dx*u));
      gl.panY=Math.max(-6,Math.min(6,(gl.panY||0)+dy*u));
    }else gl.az -= dx * 0.008;
    if(!gl.panning) gl.pol = Math.min(.98, Math.max(.12, gl.pol - dy * .006));
    fitGL();
  });
  canvas.addEventListener('pointerup', e => {
    gl.dragging = false;
    if (moved < 6) glPick(e);
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    zoomCamera(Math.exp(-e.deltaY*.001));
  }, { passive:false });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointercancel',()=>{gl.dragging=false});
}
function glTokenMesh(p){
  const m=new THREE.Group();
  const paint=new THREE.MeshStandardMaterial({color:p.color,roughness:.32,metalness:.13});
  const ivory=new THREE.MeshStandardMaterial({color:0xf8edcf});
  const dark=new THREE.MeshStandardMaterial({color:0x15192b});
  function part(geo,x,y,z,material=paint){
    const obj=new THREE.Mesh(geo,material);obj.position.set(x,y,z);m.add(obj);return obj;
  }
  const box=(x,y,z,w,h,d,mat)=>part(new THREE.BoxGeometry(w,h,d),x,y,z,mat);
  const ball=(x,y,z,r,mat)=>part(new THREE.SphereGeometry(r,16,12),x,y,z,mat);
  const cone=(x,y,z,r,h,mat)=>part(new THREE.ConeGeometry(r,h,16),x,y,z,mat);
  const tube=(y,r,h,mat)=>part(new THREE.CylinderGeometry(r,r,h,24),0,y,0,mat);
  tube(.025,.235,.05,dark);tube(.062,.22,.034);
  tube(.05,.232,.015,ivory);
  switch(p.shape){
    case 'car':
      box(0,.19,0,.41,.13,.22);box(-.025,.29,0,.23,.10,.19,ivory);
      box(-.025,.35,0,.25,.03,.21);
      for(const x of [-.13,.13]) for(const z of [-.11,.11]) ball(x,.14,z,.065,dark);
      break;
    case 'hat':tube(.115,.21,.065);tube(.255,.14,.24);tube(.185,.145,.045,ivory);break;
    case 'ship':
      box(0,.14,0,.4,.1,.16);box(0,.32,0,.022,.32,.022,ivory);
      cone(.085,.32,0,.12,.24,ivory).scale.z=.30;cone(-.09,.28,0,.10,.18).scale.z=.35;break;
    case 'dog':case 'cat':
      ball(0,.19,0,.115);ball(0,.35,0,.14);
      for(const sign of [-1,1]){
        if(p.shape==='cat')cone(sign*.097,.465,0,.068,.15);
        else ball(sign*.135,.34,0,.079,dark).scale.y=1.5;
        ball(sign*.055,.375,.123,.021,dark);
      }
      ball(0,.31,.13,.05,ivory);ball(0,.325,.175,.022,dark);break;
    case 'shoe':box(0,.113,0,.4,.06,.18,ivory);box(-.10,.245,0,.19,.22,.18);ball(.08,.177,0,.112).scale.x=1.3;break;
    case 'plane':ball(0,.23,0,.085).scale.z=2.7;box(0,.23,0,.49,.04,.10,ivory);box(0,.3,-.16,.045,.14,.085);break;
    case 'rocket':tube(.27,.095,.29);cone(0,.49,0,.1,.16,ivory);ball(0,.31,.083,.045,dark);box(0,.145,0,.32,.12,.055);break;
  }
  const shade=new THREE.Mesh(new THREE.CircleGeometry(.29,28),new THREE.MeshBasicMaterial({color:0x000010,transparent:true,opacity:.34,depthWrite:false}));
  shade.rotation.x=-Math.PI/2;shade.position.set(-.035,.003,-.02);m.add(shade);
  m.userData.player=p;
  return m;
}
function sync3D(){
  if (!gl || !view3D) return;
  BOARD.forEach((cell, pos) => {
    const { r, c } = cellRC(pos);
    const { x, z } = glCellXZ(pos);
    // رنگ خانه (رهن = تیره‌تر)
    gl.cells[pos].material.color.copy(gl.cells[pos].userData.baseColor);
    gl.cells[pos].userData.face.material.color.setScalar(cell.mortgaged?.42:1);
    if (cell.mortgaged) gl.cells[pos].material.color.multiplyScalar(0.4);
    // نشان مالک در لبه بیرونی
    const disc = gl.ownerDiscs[pos];
    if (cell.owner !== undefined && G.players[cell.owner]){
      disc.visible = true;
      disc.material.color.set(G.players[cell.owner].color);
      disc.position.set(x+.36,.105,z-.39);
    } else disc.visible = false;
    // خانه‌ها / هتل در لبه داخلی
    const arr = gl.houseMeshes[pos];
    const n = cell.houses || 0;
    const ix=0,iz=-.39;
    arr.forEach((m, i) => {
      if (n >= 5){
        m.visible = i === 4;
        if (i === 4) m.position.set(x + ix, 0.16, z + iz);
      } else {
        m.visible = i < n;
        if (m.visible){
          const off = (i - 1.5) * 0.17-.08;
          m.position.set(x + ix + (iz !== 0 ? off : 0), 0.13, z + iz + (ix !== 0 ? off : 0));
        }
      }
    });
  });
  // مهره‌ها
  const byPos = {};
  G.players.forEach(p => { if (!p.bankrupt) (byPos[p.pos] = byPos[p.pos] || []).push(p); });
  gl.cells.forEach((tile,i)=>{
    const face=tile.userData.face,count=byPos[i]?.length||0;
    if(face.userData.count!==count||face.userData.amount!==BOARD[i].amount){paintTile(BOARD[i],face,count);face.userData.amount=BOARD[i].amount}
    // Keep buildings beside the price when the top strip is shared.
    gl.houseMeshes[i].forEach((house,j)=>{
      const compact=count>1 && house.visible;
      house.scale.setScalar(compact?.55:1);
      if(compact)house.position.x=tile.position.x-.417+(j===4?.098:j*.086);
    });
  });
  const aliveIds = new Set();
  Object.values(byPos).forEach(g => g.forEach(p => aliveIds.add(p.id)));
  Object.keys(gl.tokenMeshes).forEach(id => {
    const old=gl.tokenMeshes[id];
    if (!aliveIds.has(+id) || old.userData.player!==G.players[id]){
      gl.table.remove(old);
      old.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});
      delete gl.tokenMeshes[id];
    }
  });
  Object.values(byPos).forEach(group => {
    group.forEach((p, idx) => {
      let m = gl.tokenMeshes[p.id];
      if (!m){ m = glTokenMesh(p); gl.tokenMeshes[p.id] = m; gl.table.add(m); }
      const { x, z } = glCellXZ(p.pos);
      const n=group.length;
      const cols=Math.min(4,n);
      const row=idx<cols?0:1;
      const inRow=row?n-cols:cols;
      const k=n===1?.86:n<=4?Math.min(.76,1.78/n):.39;
      const step=Math.min(.92/inRow,.52*k+.055);
      m.userData.tx=x+(n===1?.252:(idx%cols-(inRow-1)/2)*step);
      m.userData.tz=z+(n===1?.20:n<=4?.45-k*.242:row?.365:.135);
      m.userData.count=n;
      m.userData.k=k;
      if(m.userData.x==null || !G.animating){
        m.userData.x=m.userData.tx;m.userData.z=m.userData.tz;
      }
    });
  });
}
function glLoop(){
  if (!view3D || !gl) return;
  gl.frame=requestAnimationFrame(glLoop);
  const t = performance.now() * 0.001;
  Object.values(gl.tokenMeshes).forEach(m => {
    const data=m.userData;
    data.x+=(data.tx-data.x)*.36;data.z+=(data.tz-data.z)*.36;
    const k=data.k;
    const tall=['cat','dog','rocket','ship'].includes(data.player.shape);
    const rise=data.count===1?.82:data.count<=4?(tall?.505:.66):.48;
    const height=Math.min(1,rise/Math.max(.1,Math.tan(gl.tilt)));
    m.scale.set(k,k*height,k);
    m.position.set(m.userData.x,.075,m.userData.z);
    m.children[1].material.emissive.setScalar(m.userData.player.id===G.current?.09+.06*Math.sin(t*3):0);
  });
  gl.renderer.render(gl.scene, gl.camera);
}
function fitGL(){
  if (!gl) return;
  const wrap = document.getElementById('boardWrap');
  const w = Math.max(60, wrap.clientWidth), h = Math.max(60, wrap.clientHeight);
  if(w!==gl.w || h!==gl.h){
    gl.w=w; gl.h=h;
    gl.renderer.setSize(w,h,false);
  }
  const camera=gl.camera;
  const slim=w/h<1.05;
  gl.tilt=gl.pol*(slim?.81:1);
  const stretch=gl.table.scale.x=Math.min(1.26,Math.max(1,w/h*.79));
  camera.position.set(Math.sin(gl.az)*Math.sin(gl.tilt)*gl.dist,
    Math.cos(gl.tilt)*gl.dist,Math.cos(gl.az)*Math.sin(gl.tilt)*gl.dist);
  camera.lookAt(0,0,0);camera.updateMatrixWorld();
  // Fit the projected corners of the entire plinth, including its lower edge.
  const project=(x,y,z)=>{
    const q=new THREE.Vector3(x*stretch,y,z).applyMatrix4(camera.matrixWorldInverse);
    return q.multiplyScalar(-gl.dist/q.z);
  };
  const points=[];
  for(const x of [-5.85,5.85])for(const z of [-5.85,5.85])
    for(const y of [-.56,.10])points.push(project(x,y,z));
  const xs=points.map(v=>v.x),ys=points.map(v=>v.y);
  const left=Math.min(...xs),right=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
  const pad=w<550||h<440?42:0;
  const unit=gl.unit=Math.max((right-left)/(w-8),(top-bottom)/Math.max(1,h-pad-8));
  const cx=(left+right)/2,cy=(top+bottom)/2;
  camera.aspect=w/h;
  camera.fov=2*Math.atan(h*unit/(2*gl.dist))*180/Math.PI;
  camera.setViewOffset(w,h,(cx+(gl.panX||0))*camera.zoom/unit,
    -pad/2-(cy+(gl.panY||0))*camera.zoom/unit,w,h);
  const usable=8.1*Math.cos(gl.tilt)/unit;
  const bar=document.getElementById('cameraBar');
  const midY=Math.max(h*.39,Math.min(h*.57,(h+pad)/2+cy/unit));
  bar.style.top=(pad?4:Math.max(6,midY-usable*.41))+'px';
  bar.style.right='50%';bar.style.transform='translateX(50%)';bar.style.width='max-content';
  const ui=document.getElementById('card3d');
  ui.style.setProperty('--hub-mid',midY+'px');
  ui.style.setProperty('--hub-width',Math.min(440,7.2/unit,w*.68)+'px');
  ui.style.setProperty('--hub-height',Math.min(h*.63,usable*(pad?.75:.625))+'px');
  gl.camera.updateProjectionMatrix();
}
function glPick(e){
  const r = document.getElementById('gl3d').getBoundingClientRect();
  const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
  const ny = -((e.clientY - r.top) / r.height) * 2 + 1;
  const ray = new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2(nx, ny), gl.camera);
  const hits = ray.intersectObjects(gl.cells,false);
  if (hits.length) onCellClick(hits[0].object.userData.pos);
}
function updateCard3D(){
  const el = document.getElementById('card3d');
  const detail=G.over || (G.card && !G.cardClosed);
  el.classList.toggle('detail',!!detail);
  el.innerHTML=document.querySelector('#board .center-inner').innerHTML;
  el.classList.remove('hidden');
}

