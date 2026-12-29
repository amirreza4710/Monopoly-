const {chromium}=require('playwright-core'),assert=require('assert');
(async()=>{
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']});
try{
const p=await b.newPage({viewport:{width:1366,height:768}});p.setDefaultTimeout(6500);
p.on('pageerror',e=>console.log('err',e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))});
await p.context().setOffline(true);await p.goto(require('url').pathToFileURL(process.argv[2]).href);
const ev=fn=>p.evaluate(fn);
await ev(()=>{Settings.setTheme('light');hotseatChk.checked=false;addPlayerRow();startGame();toggle3D();G.players[0].pos=15;G.players[1].pos=21;G.players[2].pos=1;render()});
await p.waitForTimeout(2700);
for(const [width,height] of [[1366,768],[390,844],[844,390],[320,568],[768,1024],[1024,768],[667,375],[1920,1080]]){
await p.setViewportSize({width,height});await p.waitForTimeout(340);
console.log(width,await ev(()=>{
const board=gl3d.getBoundingClientRect(),mid=card3d.getBoundingClientRect(),bar=cameraBar.getBoundingClientRect(),act=card3d.querySelector('.hub-actions').getBoundingClientRect();
const cells=gl.cells.map(c=>c.getWorldPosition(new THREE.Vector3()).project(gl.camera));return {inside:cells.every(c=>Math.abs(c.x)<1&&Math.abs(c.y)<1),overlap:bar.bottom>mid.top,actions:act.bottom<=mid.bottom+1,scroll:card3d.scrollHeight-card3d.clientHeight,wide:panel.scrollWidth-panel.clientWidth,board:[board.width,board.height]}
}));
await p.screenshot({path:__dirname+'/s'+width+'.png'});
}
await ev(()=>{newGame();chooseHumans(8);startGame();toggle3D();for(let i=0;i<8;i++)G.players[i].pos=5;render()});
await p.waitForTimeout(550);await p.screenshot({path:__dirname+'/group.png'});
}finally{await b.close()}
})();

