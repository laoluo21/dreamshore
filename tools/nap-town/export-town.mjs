#!/usr/bin/env node
// node --experimental-strip-types tools/nap-town/export-town.mjs out.tri
// Pours the finished town into one flat list of triangles for bake-light.c.
import {writeFileSync} from 'node:fs';
const {buildTown}=await import('../../src/nap-town.ts');
const {SURFACES}=await import('../../src/nap-surfaces.ts');
const {SUN}=await import('../../src/nap-plan.ts');
const {createUniforms}=await import('../../src/nap-light.ts');
const mean=[];for(const [i,,,c] of Object.values(SURFACES))mean[i]=c;
const lin=v=>Math.pow(v/255,2.2),KIND={solid:0,trim:0,cloth:1,leaf:2,sign:3,glass:5};
const packs=buildTown().build().filter(p=>p.bucket in KIND&&!p.zone.startsWith('dyn'));
let n=0;for(const p of packs)n+=p.geometry.index.count/3;
const pos=new Float32Array(n*9),nrm=new Float32Array(n*9),uv=new Float32Array(n*6),alb=new Float32Array(n*3),emi=new Float32Array(n*3),kind=new Uint8Array(n);let t=0;
for(const p of packs){
  const g=p.geometry,P=g.attributes.position.array,N=g.attributes.nrm.array,U=g.attributes.uv.array,T=g.attributes.tint.array,M=g.attributes.mat.array,I=g.index.array,k=KIND[p.bucket];
  for(let i=0;i<I.length;i+=3,t++){
    for(let c=0;c<3;c++){const v=I[i+c];for(let a=0;a<3;a++){pos[t*9+c*3+a]=P[v*3+a];nrm[t*9+c*3+a]=N[v*4+a]/127;}uv[t*6+c*2]=U[v*2];uv[t*6+c*2+1]=U[v*2+1];}
    const v=I[i]*4,tint=[lin(T[v]),lin(T[v+1]),lin(T[v+2])],e=M[v+3]/255;let a;
    if(k===5)a=tint.map(c=>.045+c*.16);else if(k===2||k===3)a=tint;
    else{const dirt=T[v+3]/255*.34,m=mean[M[v]]??[.7,.7,.7],w=[.60,.535,.445];a=m.map((c,j)=>c*tint[j]*(1-dirt+dirt*w[j]));}
    // plane-tree cards are far denser than their shade: remember which ones the sun has to go round
    kind[t]=k===2&&M[v]>=200&&M[v]<=202?4:k;
    for(let j=0;j<3;j++){alb[t*3+j]=Math.min(.92,a[j]);emi[t*3+j]=k===5||k===2?0:k===3?a[j]*2.6*e:a[j]*e*e*14;}
  }
}
const sunE=createUniforms().uSunE.value,head=new Float32Array([SUN[0],SUN[1],SUN[2],sunE.r,sunE.g,sunE.b,0,0]);
writeFileSync(process.argv[2],Buffer.concat([Buffer.from(new Uint32Array([0x50414e31,n]).buffer),...[head,pos,nrm,uv,alb,emi,kind].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))]));
console.log(n,'triangles');
