#!/usr/bin/env node
// node --experimental-strip-types tools/cableway/export.mjs <work dir>
// Pours the finished canyon into one flat list of triangles for bake-light.c, and writes down the boxes of air.
import {writeFileSync} from 'node:fs';
const {buildCable}=await import('../../src/cable-room.ts');const {SURFACES}=await import('../../src/cable-surfaces.ts');const {VOLUMES,VOLUME_OFFSET}=await import('../../src/cable-light.ts');const {EVENING,LIGHTS}=await import('../../src/cable-pieces.ts');
const mean=[];for(const [i,,,c] of Object.values(SURFACES))mean[i]=c;const lin=v=>Math.pow(v/255,2.2),KIND={solid:0,trim:0,cloth:1,leaf:2,sign:3},dir=process.argv[2];
const made=buildCable(),parts=[...made.melted()].filter(([k])=>!/^(car|mv)/.test(k)&&KIND[k.split('|')[1]]!==undefined);let n=0;for(const [,b] of parts)n+=b.ni/3;
/** Whatever glows is asked directly: lumps of 35 cm, each as strong as its surface. The eye sees a filament far brighter than any picture can show it, hence the last factor. */
const lumps=[],GAIN=7;
function glow(b,i,e){if(e[0]+e[1]+e[2]<.02)return;const P=[0,1,2].map(c=>[0,1,2].map(a=>b.pos[b.idx[i+c]*3+a])),u=[0,1,2].map(a=>P[1][a]-P[0][a]),w=[0,1,2].map(a=>P[2][a]-P[0][a]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],area=.5*Math.hypot(...x),m=[0,1,2].map(a=>(P[0][a]+P[1][a]+P[2][a])/3);
  let l=lumps.find(q=>Math.hypot(q.p[0]/q.w-m[0],q.p[1]/q.w-m[1],q.p[2]/q.w-m[2])<.35);if(!l)lumps.push(l={p:[0,0,0],w:0,c:[0,0,0]});const k=Math.max(area,1e-7);l.w+=k;for(let a=0;a<3;a++){l.p[a]+=m[a]*k;l.c[a]+=e[a]*area*.25*GAIN;}}
const pos=new Float32Array(n*9),nrm=new Float32Array(n*9),alb=new Float32Array(n*3),emi=new Float32Array(n*3),kind=new Uint8Array(n);let t=0;
for(const [key,b] of parts){const k=KIND[key.split('|')[1]];for(let i=0;i<b.ni;i+=3,t++){for(let c=0;c<3;c++){const v=b.idx[i+c];for(let a=0;a<3;a++){pos[t*9+c*3+a]=b.pos[v*3+a];nrm[t*9+c*3+a]=b.nrm[v*4+a]/127;}}
  const v=b.idx[i]*4,T=b.tint,M=b.mat,tint=[lin(T[v]),lin(T[v+1]),lin(T[v+2])],code=M[v];let a,e=[0,0,0],q=k;
  if(code===240){q=5;a=[.10,.10,.10];const p=(T[v+3]/255)**2*6*.33;e=[0,1,2].map(j=>(T[v+j]/255)**2*p);}
  else if(code===241){q=5;a=[.3,.3,.3];const dim=/^(sunset|gallery|fourth|tc|tf)/.test(key)?.04:1;/* a hundred sparks a hundred metres away are for looking at, not for seeing by */glow(b,i,[lin(T[v]),lin(T[v+1]),lin(T[v+2])].map(c=>c*(M[v+3]/255)**2*40*dim));}
  else if(code===243){/* a drawn storey: part wall, part glass, and in some of them somebody is home */const kind=M[v+1],glass=[.12,.42,.30,.45,.30,.12][kind]??.2;a=tint.map(c=>c*(kind===5?.35:.80)*(1-glass)+.12*glass);const n=kind===4?EVENING[T[v+3]-1]:undefined;if(n){const h=LIGHTS[n].c;e=[h>>16,h>>8&255,h&255].map(c=>(c/255)**2*1.5*.33*.18);}}
  else if(k===3){a=tint.map(c=>c*.45);const g=(M[v+3]/255)**2*7;e=a.map(c=>c*g);}
  else{const dirt=T[v+3]/255*.55,m=mean[code]??[.6,.6,.6],w=[.42,.38,.33];a=m.map((c,j)=>c*tint[j]*(1-dirt+dirt*w[j]));const g=(M[v+3]/255)**2*14;if(g>0)e=a.map(c=>c*g);}
  kind[t]=q;for(let j=0;j<3;j++){alb[t*3+j]=Math.min(.9,a[j]);emi[t*3+j]=e[j];}}}
const lamps=new Float32Array(lumps.flatMap(l=>[...l.p.map(v=>v/l.w),...l.c]));
writeFileSync(dir+'/city.tri',Buffer.concat([Buffer.from(new Uint32Array([0x43424c31,n,lumps.length,0]).buffer),...[lamps,pos,nrm,alb,emi,kind].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))]));
writeFileSync(dir+'/volumes.txt',Object.entries(VOLUMES).map(([k,v])=>[k,...v.min,...v.step,...v.n,VOLUME_OFFSET[k]].join(' ')).join('\n')+'\n');
console.log(n,'triangles',lumps.length,'lamps');
