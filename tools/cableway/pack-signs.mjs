// Draws tools/cableway/signs.js in a real browser and packs it.
//   node tools/cableway/pack-signs.mjs <dir with node_modules/{playwright-core,@fontsource}> [--sheet out.png]
// Writes public/assets/cableway/signs.webp and src/cable-signs.ts.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..'),deps=(process.argv[2]||'').split(':'),sheet=process.argv.includes('--sheet')?process.argv[process.argv.indexOf('--sheet')+1]:'';
const find=p=>deps.map(d=>path.join(d,'node_modules',p)).find(f=>fs.existsSync(f));
const {chromium}=createRequire(import.meta.url)(find('playwright-core'));
const types={'.js':'text/javascript','.css':'text/css','.woff2':'font/woff2','.woff':'font/woff','.html':'text/html'};
const server=http.createServer((q,s)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u.startsWith('/fonts/')?find('@fontsource/'+u.slice(7)):u==='/'?null:path.join(here,u);
  if(u==='/'){s.setHeader('content-type','text/html');const css=['zcool-qingke-huangyou/400','zcool-kuaile/400','zcool-xiaowei/400','ma-shan-zheng/400','zhi-mang-xing/400','long-cang/400','liu-jian-mao-cao/400','noto-sans-sc/500','noto-sans-sc/700','noto-sans-sc/900','noto-serif-sc/500','noto-serif-sc/700','noto-serif-sc/900'].map(c=>`<link rel=stylesheet href="/fonts/${c}.css">`).join('');s.end('<!doctype html><meta charset=utf-8>'+css+'<body></body>');return;}
  if(!f||!fs.existsSync(f)){s.statusCode=404;s.end();return;}s.setHeader('content-type',types[path.extname(f)]||'application/octet-stream');s.end(fs.readFileSync(f));}).listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
const page=await browser.newPage();page.on('pageerror',e=>console.error('page:',e.message));page.on('console',m=>m.type()==='error'&&console.error(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const text=[...new Set(fs.readFileSync(path.join(here,'signs.js'),'utf8'))].join('');
const out=await page.evaluate(async text=>{
  const {list,FONTS}=await import('/signs.js');
  await Promise.all([...FONTS.map(f=>`400 40px ${f}`),...['500','700','900'].flatMap(w=>[`${w} 40px "Noto Sans SC"`,`${w} 40px "Noto Serif SC"`])].map(f=>document.fonts.load(f,text)));await document.fonts.ready;
  let s=99;const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
  const blotch=(()=>{const n=256,c=new OffscreenCanvas(n,n),x=c.getContext('2d'),d=x.createImageData(n,n),v=new Float32Array(n*n);for(let o=4;o<=64;o*=2){const g=Array.from({length:o*o},rnd);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const fx=i/n*o,fy=j/n*o,a=fx|0,b=fy|0,u=fx-a,w=fy-b,U=u*u*(3-2*u),V=w*w*(3-2*w),q=(p,r)=>g[(r%o)*o+p%o];v[j*n+i]+=((q(a,b)*(1-U)+q(a+1,b)*U)*(1-V)+(q(a,b+1)*(1-U)+q(a+1,b+1)*U)*V)*2/o;}}let lo=9,hi=-9;for(const q of v){lo=Math.min(lo,q);hi=Math.max(hi,q);}for(let i=0;i<v.length;i++){const q=(v[i]-lo)/(hi-lo);d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=0;d.data[i*4+3]=Math.max(0,q-.42)*255*1.5;}x.putImageData(d,0,0);return {c,v:v.map(q=>(q-lo)/(hi-lo)),n};})();
  function weather(c,W,H,o){const a=o.age,ppm=o.ppm;if(!a)return;
    c.save();c.globalCompositeOperation='saturation';c.fillStyle=`rgba(128,122,110,${.16*Math.min(a,1.2)})`;c.fillRect(0,0,W,H);
    c.globalCompositeOperation='screen';c.fillStyle=`rgba(196,176,140,${.09*Math.min(a,1.3)})`;c.fillRect(0,0,W,H);
    c.globalCompositeOperation='multiply';c.globalAlpha=.26*Math.min(a,1.2);c.drawImage(blotch.c,rnd()*60,rnd()*60,150,150*H/W*.6+30,0,0,W,H);c.globalAlpha=1;
    const large=o.w>=2.2;
    let g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,`rgba(90,76,58,${.34*a})`);g.addColorStop(Math.min(.12,.05*ppm/H+.03),'rgba(90,76,58,0)');g.addColorStop(.86,'rgba(110,96,72,0)');g.addColorStop(1,`rgba(110,92,66,${.26*a})`);c.fillStyle=g;c.fillRect(0,0,W,H);
    const count=Math.round(o.w*7*a)*(large?1:.6);
    for(let i=0;i<count;i++){const x=rnd()*W,l=H*(.18+rnd()*rnd()*.85),w=ppm*(.004+rnd()*.016),q=c.createLinearGradient(0,0,0,l);const al=(.05+rnd()*.2)*a;q.addColorStop(0,`rgba(74,58,42,${al})`);q.addColorStop(1,'rgba(74,58,42,0)');c.fillStyle=q;c.fillRect(x,0,w,l);}
    if(large&&o.h<2&&!o.name.startsWith('bn')){const n=Math.max(2,Math.round(o.w/1.6));for(let i=1;i<n;i++){const x=W*i/n;c.fillStyle='rgba(40,34,28,.42)';c.fillRect(x-1,0,2,H);for(const y of [.08,.92]){c.fillStyle='rgba(96,52,26,.75)';c.beginPath();c.arc(x+5,H*y,2.1,0,7);c.arc(x-5,H*y,2.1,0,7);c.fill();const r=c.createLinearGradient(0,H*y,0,H*y+ppm*.16);r.addColorStop(0,`rgba(140,74,34,${.42*a})`);r.addColorStop(1,'rgba(140,74,34,0)');c.fillStyle=r;c.fillRect(x+4,H*y,2.4,ppm*.16);c.fillRect(x-6,H*y,2.4,ppm*.16);}}}
    c.restore();
    if(a>=1.4){const d=c.getImageData(0,0,W,H),{v,n}=blotch,ox=rnd()*200|0;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const at=(p,q)=>v[(((q%n)+n)%n)*n+(((p%n)+n)%n)];const big=at(x*.31+ox|0,y*.29|0),mid=at(x*.9+31|0,y*.8+ox|0),small=at(x*2.7|0,y*2.3+ox|0),edge=Math.min(1,Math.min(x,W-x,y,H-y)/(ppm*.2));const k=big*.34+mid*.3+small*.46-(1-edge)*.2;const i=(y*W+x)*4;const al=Math.max(0,Math.min(1,(k-.335)*8));d.data[i+3]=al*(196+46*small);}c.putImageData(d,0,0);}
  }
  const S=4096,P=6,items=list.map(o=>{const W=Math.round(o.w*o.ppm),H=Math.round(o.h*o.ppm),c=new OffscreenCanvas(W,H),x=c.getContext('2d',{willReadFrequently:o.age>=1.4});o.draw(x,W,H);weather(x,W,H,o);return {o,c,W,H};}).sort((a,b)=>b.H-a.H||b.W-a.W);
  // skyline, bottom-left
  let sky=[{x:0,y:0,w:S}],used=0;
  for(const it of items){const w=it.W+2*P,h=it.H+2*P;let best=null;for(let i=0;i<sky.length;i++){const x=sky[i].x;if(x+w>S)break;let y=0,r=w,j=i;while(r>0){y=Math.max(y,sky[j].y);r-=sky[j].w;j++;}if(!best||y+h<best.y+h&&y<best.y)best={x,y};}
    it.x=best.x+P;it.y=best.y+P;used=Math.max(used,best.y+h);const next=[];let done=false;for(const q of sky){const a=q.x,b=q.x+q.w;if(b<=best.x||a>=best.x+w){next.push(q);continue;}if(a<best.x)next.push({x:a,y:q.y,w:best.x-a});if(!done){next.push({x:best.x,y:best.y+h,w});done=true;}if(b>best.x+w)next.push({x:best.x+w,y:q.y,w:b-best.x-w});}sky=next.sort((a,b)=>a.x-b.x);}
  const HH=used<=2048?2048:used<=3072?3072:used<=4096?4096:used;
  const A=new OffscreenCanvas(S,HH),c=A.getContext('2d');
  for(const it of items){c.drawImage(it.c,it.x-P,it.y-P,it.W+2*P,it.H+2*P);c.clearRect(it.x,it.y,it.W,it.H);c.drawImage(it.c,it.x,it.y);}
  const b64=async b=>{const u=new Uint8Array(await b.arrayBuffer());let r='';for(let i=0;i<u.length;i+=32768)r+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(r);};
  const half=new OffscreenCanvas(S/2,HH/2);{const h=half.getContext('2d');h.imageSmoothingQuality='high';h.drawImage(A,0,0,S/2,HH/2);}
  const map={};for(const it of [...items].sort((a,b)=>a.o.name<b.o.name?-1:1))map[it.o.name]=[it.x,it.y,it.W,it.H,it.o.w,it.o.h];
  return {used,size:[S,HH],map,webp:await b64(await A.convertToBlob({type:'image/webp',quality:.9})),half:await b64(await half.convertToBlob({type:'image/webp',quality:.9})),count:items.length,area:items.reduce((q,i)=>q+i.W*i.H,0)};
},text);
fs.mkdirSync(path.join(root,'public/assets/cableway'),{recursive:true});
fs.writeFileSync(path.join(root,'public/assets/cableway/signs.webp'),Buffer.from(out.webp,'base64'));fs.writeFileSync(path.join(root,'public/assets/cableway/signs-half.webp'),Buffer.from(out.half,'base64'));
fs.writeFileSync(path.join(root,'src/cable-signs.ts'),`// Generated by tools/cableway/pack-signs.mjs. Do not edit by hand.\n/** [x, y, width, height] in atlas pixels from the top left, then width and height in metres. */\nexport const SIGN_ATLAS=${JSON.stringify(out.size)} as const;\nexport const SIGNS:Record<string,readonly [number,number,number,number,number,number]>={\n${Object.entries(out.map).map(([k,v])=>`  ${k}:${JSON.stringify(v)},`).join('\n')}\n};\nexport type SignName=string;\n`);
console.log(out.count,'signs, used height',out.used,'of',out.size.join('×'),'fill',(out.area/(out.size[0]*out.used)).toFixed(2),'webp',(out.webp.length*.75/1024|0)+'KB','half',(out.half.length*.75/1024|0)+'KB');
if(sheet)fs.writeFileSync(sheet,Buffer.from(out.half,'base64'));
await browser.close();server.close();
