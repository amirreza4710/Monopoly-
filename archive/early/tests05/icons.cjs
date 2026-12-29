const {chromium}=require('playwright-core'),fs=require('fs');
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const p=await b.newPage(),dir='web/public/',svg=fs.readFileSync(dir+'mark.svg','utf8'),sizes=[16,32,48,64,128,256],header=Buffer.alloc(6+sizes.length*16),data=[header];header[2]=1;header[4]=sizes.length;let offset=header.length;
for(const [i,s] of sizes.entries()){
await p.setViewportSize({width:s,height:s});await p.setContent('<style>body{margin:0}</style>'+svg);let buf=await p.screenshot({omitBackground:true});
if(s===256)fs.writeFileSync(dir+'icon.png',buf);
let j=6+16*i;header[j]=header[j+1]=s%256;header[j+4]=1;header[j+6]=32;header.writeUInt32LE(buf.length,j+8);header.writeUInt32LE(offset,j+12);offset+=buf.length;data.push(buf)}
fs.writeFileSync(dir+'favicon.ico',Buffer.concat(data))
}finally{await b.close()}})()
