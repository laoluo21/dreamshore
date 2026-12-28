// node --experimental-strip-types tools/roche-limit/export-land.mjs <work folder>
// Asks the plan for its heights: heights.raw (float32, the round map) and lines.txt for the painter, land.bin (the mesh of the far ground) for the room.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
const here=path.dirname(fileURLToPath(import.meta.url)),src=p=>path.join(here,'../../src',p);
const L=await import(src('roche-land.ts')),P=await import(src('roche-plan.ts')),{MAP}=L;
if(!isMainThread){const {from,to,kind,buffer}=workerData,H=new Float32Array(buffer);
  if(kind==='map')for(let j=from;j<to;j++){const r=L.rAt((j+.5)/MAP.h);for(let i=0;i<MAP.w;i++){const a=L.azAt((i+.5)/MAP.w)*P.RAD;H[j*MAP.w+i]=r<460?L.ground(Math.sin(a)*r,-Math.cos(a)*r):L.wild(Math.sin(a)*r,-Math.cos(a)*r);}}
  else for(let j=from;j<to;j++){const r=L.rowAt(j);for(let i=0;i<=MAP.cols;i++){const a=L.azAt(i/MAP.cols%1)*P.RAD;H[j*(MAP.cols+1)+i]=L.wild(Math.sin(a)*r,-Math.cos(a)*r);}}
  parentPort.postMessage(0);
}else{
  const out=process.argv[2],run=(kind,rows,size)=>{const b=new SharedArrayBuffer(size*4);let next=0;const n=4,step=8;return Promise.all(Array.from({length:n},()=>new Promise((ok,no)=>{const go=()=>{if(next>=rows)return ok();const from=next;next=Math.min(rows,next+step);const w=new Worker(fileURLToPath(import.meta.url),{workerData:{from,to:next,kind,buffer:b},execArgv:['--experimental-strip-types','--no-warnings']});w.on('message',go);w.on('error',no);};go();}))).then(()=>new Float32Array(b));};
  const t=Date.now(),m=await run('mesh',MAP.rows,MAP.rows*(MAP.cols+1));
  // heights in quarter metres: ±8 km is plenty
  const q=new Int16Array(m.length);for(let i=0;i<m.length;i++)q[i]=Math.round(Math.max(m[i],P.SEA-6)*8);fs.mkdirSync(path.join(here,'../../public/assets/roche-limit'),{recursive:true});fs.writeFileSync(path.join(here,'../../public/assets/roche-limit/land.bin'),Buffer.from(q.buffer));
  if(!process.argv.includes('--mesh')){const h=await run('map',MAP.h,MAP.w*MAP.h);fs.writeFileSync(path.join(out,'heights.raw'),Buffer.from(h.buffer,0,h.byteLength));
    const T=await import(src('roche-town.ts'));let s='';const put=(kind,w,pts)=>{s+=`${kind} ${w} ${pts.length}\n`+pts.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('\n')+'\n';};
    for(const t of T.TERRACES)put(0,.05,t);put(1,17,T.VIADUCT.map(([a,e,h])=>T.spot(a,e,h)));put(2,13,T.RAMP.map(([a,e,h])=>T.spot(a,e,h)));
    for(const t of T.TOWERS)put(3,t.w,[[...T.place(t.az,t.d).filter((_,i)=>i!==1),t.turn,t.deep,t.top-P.SEA].slice(0,2),[t.turn,t.deep],[t.top-P.SEA,0]]);
    fs.writeFileSync(path.join(out,'lines.txt'),s);}
  console.log('land exported in',Date.now()-t,'ms');
}
