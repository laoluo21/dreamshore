#!/usr/bin/env node
// node --experimental-strip-types tools/skylight-pool/export-room.mjs folder
// Writes room.bin (triangles, light-map texels, probes) for bake-light.c and room.json for pack-light.py.
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
const src='../../src/',{Builder,inside,rim,ATLAS}=await import(src+'pool-kit.ts'),{buildHall}=await import(src+'pool-hall.ts'),{SUN}=await import(src+'pool-plan.ts'),{AIR,MEAN}=await import(src+'pool-air.ts');
const things=await import(src+'pool-things.ts').catch(e=>{if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;return null;});
const names=Object.keys(MEAN),lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;},{M}=await import(src+'pool-kit.ts'),byId=[];for(const n of names)byId[M[n]]=MEAN[n];
const b=new Builder();buildHall(b);const height=b.pack(),pos=[],alb=[],kind=[];
for(const s of b.sheets){const c=s.look.c,m=MEAN[s.look.m],a=[lin(c>>16)*m[0],lin(c>>8&255)*m[1],lin(c&255)*m[2]];for(let i=0;i<s.idx.length;i+=3){for(let k=0;k<3;k++){const v=s.idx[i+k]*3;pos.push(s.pos[v],s.pos[v+1],s.pos[v+2]);}alb.push(...a);kind.push(0);}}
let extra=0;if(things)for(const p of things.forBaking()){if(p.bucket==='glass'||p.zone==='curtain'||p.zone==='glass'||p.zone==='blind')continue;const P=p.geometry.attributes.position.array,T=p.geometry.attributes.tint.array,A=p.geometry.attributes.mat.array,I=p.geometry.index.array;
  for(let i=0;i<I.length;i+=3){for(let k=0;k<3;k++)pos.push(P[I[i+k]*3],P[I[i+k]*3+1],P[I[i+k]*3+2]);const v=I[i]*4,m=byId[A[v]]??[.8,.8,.8],lamp=A[v]===M.print||A[v]===M.block,leaf=p.bucket==='leaf'||A[v]===M.curtain;if(lamp){const k=A[v]===M.block?A[v+1]/127.5:1;alb.push(...[0,1,2].map(j=>lin(T[v+j])*m[j]*k));kind.push(3);extra++;continue;}alb.push(...[0,1,2].map(j=>Math.min(.92,lin(T[v+j])*m[j]*(leaf&&A[v]===M.leaf?1.9:1))));kind.push(leaf?2:1);extra++;}}
// every texel looks out from a point that really exists
const tex=[],where=[],rects=[];
for(const s of b.sheets){const {x,y,w,h}=s.chart;rects.push([x,y,w,h]);const poly=[s.outline,...s.holes],reach=1.6/s.density;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){let u=s.s0+(s.s1-s.s0)*i/(w-1),v=s.t0+(s.t1-s.t0)*j/(h-1);const ok=inside(s.outline,u,v)&&!s.holes.some(q=>inside(q,u,v));
    let best={d:1e9,p:[u,v]};for(const q of poly){const r=rim(q,u,v);if(r.d<best.d)best=r;}
    if(!ok){if(best.d>reach)continue;const l=best.d||1;let a=best.p[0]+(best.p[0]-u)/l*.012,c=best.p[1]+(best.p[1]-v)/l*.012;if(best.d<1e-6){a=best.p[0];c=best.p[1];}if(!(inside(s.outline,a,c)&&!s.holes.some(q=>inside(q,a,c)))){a=best.p[0]*.998+(s.s0+s.s1)*.001;c=best.p[1]*.998+(s.t0+s.t1)*.001;}u=a;v=c;}
    const p=s.at(u,v),n=s.normal(u,v);tex.push(p[0],p[1],p[2],n[0],n[1],n[2]);where.push((y+j)*ATLAS+x+i);}}
const q=AIR.probes,pro=[];for(let k=0;k<q.nz;k++)for(let j=0;j<q.ny;j++)for(let i=0;i<q.nx;i++)pro.push(q.x+i*q.dx,q.y+j*q.dy,-(q.z+k*q.dz));
const F=a=>{const f=Float32Array.from(a);return Buffer.from(f.buffer);},gob=AIR.gobos.flatMap(g=>[g[0],-g[1],g[2],g[3],-g[4],g[5]]);
const head=new Uint32Array(8);head.set([0x4c4f4f50,kind.length,where.length,pro.length/3,AIR.gobos.length]);
writeFileSync(join(process.argv[2],'room.bin'),Buffer.concat([Buffer.from(head.buffer),F([...SUN,...AIR.sun,...AIR.sigma,...AIR.leak,0,0,0]),F(gob),F(pos),F(alb),F(tex),F(pro),Buffer.from(Uint8Array.from(kind))]));
writeFileSync(join(process.argv[2],'where.bin'),Buffer.from(Uint32Array.from(where).buffer));
writeFileSync(join(process.argv[2],'room.json'),JSON.stringify({atlas:ATLAS,height,rects,names:b.sheets.map(s=>s.name),probes:q,map:AIR.map}));
console.log(`${kind.length} triangles (${extra} of small things), ${where.length} texels, atlas ${ATLAS} x ${height}`);
