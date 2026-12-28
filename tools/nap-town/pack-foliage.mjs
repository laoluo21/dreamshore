// Eight leaf cards, painted once. Colour in the upper half, coverage in the lower half.
//   node tools/nap-town/pack-foliage.mjs <dir with node_modules/playwright-core> [--sheet out.webp]
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'),dep=process.argv[2].split(':').map(d=>path.join(d,'node_modules/playwright-core')).find(f=>fs.existsSync(f));
const {chromium}=createRequire(import.meta.url)(dep);const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',headless:true,args:['--no-sandbox']}),page=await browser.newPage();page.on('pageerror',e=>console.error(e.message));
const out=await page.evaluate(async()=>{
  const S=512;let seed=5;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;},R=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
  const mk=()=>{const c=new OffscreenCanvas(S,S);return [c,c.getContext('2d')];};
  const hsl=(h,s,l)=>`hsl(${h},${s}%,${l}%)`;
  function leaf(c,x,y,s,a,h,sat,l,kind){c.save();c.translate(x,y);c.rotate(a);c.beginPath();
    if(kind==='plane'||kind==='grape'){const lobes=kind==='plane'?[[-2.05,.62],[-1.0,.90],[0,1.06],[1.0,.90],[2.05,.62]]:[[-2.2,.66],[-1.05,.84],[0,.94],[1.05,.84],[2.2,.66]],dip=kind==='plane'?.52:.66,pts=[];pts.push([Math.PI,.10]);
      for(let i=0;i<5;i++){const [q,r]=lobes[i];if(i===0)pts.push([-2.72,.40]);pts.push([q-.26,r*.72],[q-.19,r*.70],[q-.12,r*.90],[q,r],[q+.12,r*.90],[q+.19,r*.70],[q+.26,r*.72]);if(i<4)pts.push([(q+lobes[i+1][0])/2,dip*(i===1||i===2?.92:.8)]);}pts.push([2.72,.40]);
      pts.forEach(([q,r],i)=>{const X=Math.sin(q)*r*s,Y=-Math.cos(q)*r*s;i?c.lineTo(X,Y):c.moveTo(X,Y);});c.closePath();}
    else if(kind==='oval'){c.ellipse(0,-s*.5,s*.27,s*.55,0,0,7);}
    else if(kind==='ivy'){c.moveTo(0,0);c.bezierCurveTo(-s*.8,-s*.1,-s*.5,-s*.75,0,-s);c.bezierCurveTo(s*.5,-s*.75,s*.8,-s*.1,0,0);}
    const g=c.createLinearGradient(-s*.6,-s*.8,s*.6,s*.5);g.addColorStop(0,hsl(h+5,sat,l+7));g.addColorStop(.5,hsl(h,sat,l));g.addColorStop(1,hsl(h-4,sat,l-6));c.fillStyle=g;c.fill();c.save();c.clip();
    c.strokeStyle=hsl(h-12,sat-12,l+15);c.lineWidth=Math.max(1,s*.022);const ends=kind==='plane'||kind==='grape'?[-2.05,-1,0,1,2.05]:[0];for(const q of ends){c.beginPath();c.moveTo(0,s*.05);c.lineTo(Math.sin(q)*s,-Math.cos(q)*s);c.stroke();}
    c.lineWidth=Math.max(.6,s*.010);for(let i=1;i<6;i++)for(const q of [-1,1]){c.beginPath();c.moveTo(0,-s*i*.15);c.lineTo(q*s*.32,-s*(i*.15+.20));c.stroke();}
    c.globalCompositeOperation='multiply';const d=c.createRadialGradient(0,s*.05,0,0,0,s*1.1);d.addColorStop(0,'rgba(70,90,40,.42)');d.addColorStop(.5,'rgba(255,255,255,0)');c.fillStyle=d;c.fillRect(-s*1.2,-s*1.2,s*2.4,s*2.4);c.restore();c.restore();}
  const cards=[];
  const cluster=(n,kind,size,h0,sat,l0,spread=1,hang=.5)=>{const [cv,c]=mk();c.lineCap='round';const tips=[];for(let i=0;i<5;i++){const a=-1.15+i*.575+R(-.2,.2),L=S*R(.50,.70)*spread;let x=S*.5,y=S*.90;c.strokeStyle='#6d6248';c.lineWidth=3.4;c.beginPath();c.moveTo(x,y);for(let k=1;k<=6;k++){x+=Math.sin(a+R(-.25,.25))*L/6;y-=Math.cos(a+R(-.25,.25))*L/6*.98;c.lineTo(x,y);tips.push([x,y]);}c.stroke();}
    const all=[];for(let i=0;i<n;i++){const [x,y]=rnd()<.7?pick(tips):[S*R(.2,.8),S*R(.2,.82)],q=R(0,6.283),d=size*R(.1,.75);all.push({x:Math.max(size,Math.min(S-size,x+Math.cos(q)*d)),y:Math.max(size,Math.min(S-size,y+Math.sin(q)*d*.9+size*.2)),s:size*R(.68,1.05),a:R(-2.6,2.6)*(1-hang*.3),z:i/n});}
    for(const o of all)leaf(c,o.x,o.y,o.s,o.a,h0+R(-9,9),sat+R(-8,6),l0-9+o.z*15+R(-3,4),kind);return cv;};
  seed=11;cards.push(cluster(44,'plane',82,86,46,34));seed=47;cards.push(cluster(52,'plane',74,90,44,32,1.08));seed=83;cards.push(cluster(36,'plane',90,82,48,37,1.0));seed=131;cards.push(cluster(46,'grape',78,94,48,33,1.05));
  // 4 roses and geraniums
  {const [cv,c]=mk();seed=17;for(let i=0;i<34;i++){const x=S*.5+R(-.3,.3)*S;c.strokeStyle='#5d7a3c';c.lineWidth=4;c.beginPath();c.moveTo(S*.5+(x-S*.5)*.35,S);c.quadraticCurveTo(S*.5+(x-S*.5)*.6,S*.6,x,S*R(.2,.6));c.stroke();}for(let i=0;i<150;i++){const y=Math.pow(rnd(),.75);leaf(c,S*(.5+R(-.42,.42)*(.55+.45*y)),S*(.99-y*.74),S*R(.07,.125),R(-1.5,1.5),104+R(-8,10),42,24+i*.10,'oval');}for(let i=0;i<15;i++){const x=S*R(.16,.84),y=S*R(.12,.58),r=S*R(.036,.058),h=pick([348,352,4,330,42]);for(let k=0;k<9;k++){c.fillStyle=hsl(h+R(-5,5),74,46+k*2.6);c.beginPath();c.ellipse(x+Math.cos(k*2.4)*r*(1-k*.1),y+Math.sin(k*2.4)*r*(1-k*.1),r*(1-k*.075),r*(.8-k*.06),k,0,7);c.fill();}}cards.push(cv);}
  // 5 weeds: foxtail and broad blades
  {const [cv,c]=mk();seed=23;for(let i=0;i<74;i++){const x=S*.5+R(-.16,.16)*S,a=R(-.75,.75),L=S*R(.35,.92),w=S*R(.007,.017);c.fillStyle=hsl(88+R(-16,12),40,26+R(0,20));c.beginPath();const ex=x+Math.sin(a)*L,ey=S-Math.cos(a)*L,mx=x+Math.sin(a*.35)*L*.55,my=S-L*.6;c.moveTo(x-w,S);c.quadraticCurveTo(mx-w,my,ex,ey);c.quadraticCurveTo(mx+w,my,x+w,S);c.fill();if(rnd()<.15){c.strokeStyle='#b7ab6c';c.lineWidth=S*.016;c.lineCap='round';c.beginPath();c.moveTo(ex,ey);c.quadraticCurveTo(ex+S*.03,ey-S*.04,ex+S*.07,ey-S*.02);c.stroke();}}cards.push(cv);}
  // 6 leafy pot plant
  {const [cv,c]=mk();seed=31;for(let i=0;i<96;i++){const a=R(-1.3,1.3),d=S*R(.06,.76);leaf(c,S*.5+Math.sin(a)*d*.72,S*.97-Math.cos(a)*d,S*R(.12,.20),a+R(-.5,.5),112+R(-14,10),40,22+i*.19,'oval');}cards.push(cv);}
  // 7 Boston ivy, hanging
  {const [cv,c]=mk();seed=37;for(let i=0;i<150;i++){const y=rnd(),x=.5+R(-.5,.5)*(1-.55*y);leaf(c,S*x,S*(.05+y*.86),S*R(.05,.085),Math.PI+R(-.7,.7),100+R(-12,12),44,24+i*.11,'ivy');}cards.push(cv);}
  const A=new OffscreenCanvas(S*4,S*4),a=A.getContext('2d',{willReadFrequently:true}),mean=['#5f7a34','#5a7634','#66823a','#5b7a36','#5d6a34','#68763c','#4a6a34','#4f6f34'];
  cards.forEach((cv,i)=>{const x=i%4*S,y=(i>>2)*S;a.fillStyle=mean[i];a.fillRect(x,y,S,S);for(const k of [16,8,4,2]){a.save();a.beginPath();a.rect(x,y,S,S);a.clip();a.filter=`blur(${k}px)`;a.drawImage(cv,x,y);a.restore();}a.filter='none';a.drawImage(cv,x,y);
    const d=cv.getContext('2d').getImageData(0,0,S,S);for(let k=0;k<d.data.length;k+=4){const v=d.data[k+3];d.data[k]=d.data[k+1]=d.data[k+2]=v;d.data[k+3]=255;}a.putImageData(d,x,y+S*2);});
  const b=new Uint8Array(await (await A.convertToBlob({type:'image/webp',quality:.88})).arrayBuffer());let r='';for(let i=0;i<b.length;i+=32768)r+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(r);
});
fs.writeFileSync(path.join(root,'public/assets/nap-town/foliage.webp'),Buffer.from(out,'base64'));console.log('foliage',(out.length*.75/1024|0)+'KB');if(process.argv.includes('--sheet'))fs.writeFileSync(process.argv[process.argv.indexOf('--sheet')+1],Buffer.from(out,'base64'));await browser.close();
