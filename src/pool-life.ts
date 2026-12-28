import * as THREE from 'three';
import {Mesher,clamp,finish,rim,smooth,type Finish,type P2,type V3} from './pool-kit.ts';
import {HUB_D,POOL_EDGE,PORCH,WALK,Y,inWalk,toWalk} from './pool-plan.ts';
import {IN,type PoolStage} from './pool-stage.ts';
import type {PoolUniforms} from './pool-light.ts';
import {STEEL} from './pool-things.ts';

/**
 * 天光泳池 · what moves: the two halves of the door, a ball, rings on the water.
 * The shaders read positions as they are in the world, so a thing that moves is moved point by point.
 */
interface Mover{pose(m:THREE.Matrix4):void;show(on:boolean):void}
function mover(stage:PoolStage,build:(m:Mesher)=>void,where:number,name:string):Mover{
  const m=new Mesher();m.named(name,()=>build(m));
  const parts=m.build().map(p=>{const mesh=stage.place(p.geometry,p.bucket==='glass'?stage.materials.glass:p.bucket==='leaf'?stage.materials.leaf:stage.materials.prop,p.bucket==='glass'?IN.main:where,p.bucket==='glass'?6:0,name);mesh.frustumCulled=false;
    const at=p.geometry.getAttribute('position') as THREE.BufferAttribute,n=p.geometry.getAttribute('nrm') as THREE.BufferAttribute;at.setUsage(THREE.DynamicDrawUsage);n.setUsage(THREE.DynamicDrawUsage);return {mesh,at,n,p0:(at.array as Float32Array).slice(),n0:(n.array as Int16Array).slice()};});
  const item=(mesh:THREE.Object3D)=>stage.items.find(i=>i.mesh===mesh)!,bits=parts.map(p=>item(p.mesh).in);
  return {
    pose(M){const e=M.elements;for(const {at,n,p0,n0} of parts){const a=at.array as Float32Array,b=n.array as Int16Array;for(let i=0,j=0;i<p0.length;i+=3,j+=4){const x=p0[i],y=p0[i+1],z=p0[i+2],u=n0[j],v=n0[j+1],w=n0[j+2];
      a[i]=e[0]*x+e[4]*y+e[8]*z+e[12];a[i+1]=e[1]*x+e[5]*y+e[9]*z+e[13];a[i+2]=e[2]*x+e[6]*y+e[10]*z+e[14];b[j]=e[0]*u+e[4]*v+e[8]*w;b[j+1]=e[1]*u+e[5]*v+e[9]*w;b[j+2]=e[2]*u+e[6]*v+e[10]*w;}at.needsUpdate=n.needsUpdate=true;}},
    show(on){parts.forEach((p,i)=>{item(p.mesh).in=on?bits[i]:0;});},
  };
}
/** Half of the door: a white leaf with half a round window in it. Its free edge is at x=0, the leaf reaches to the right. */
function leaf(m:Mesher){
  const w=PORCH.half-.09,y0=Y.deck+.012,y1=PORCH.top-.095,cy=1.42,r=.50,t=.022,skin=finish('paint',0xeef6f8,{gloss:.7}),edge=finish('paint',0xcfdfe6,{gloss:.4}),frost=finish('block',0xf2fdff,{glow:.8});
  const out=(a:number):P2=>{const c=Math.cos(a),s=Math.sin(a),k=Math.min(c>1e-6?w/c:1e9,s>1e-6?(y1-cy)/s:s<-1e-6?(y0-cy)/s:1e9);return [c*k,cy+s*k];};
  const angles=Array.from({length:29},(_,i)=>-Math.PI/2+i/28*Math.PI),corners=[Math.atan2(y1-cy,w),Math.atan2(y0-cy,w)];const list=[...angles,...corners].sort((a,b)=>a-b);
  for(let i=0;i<list.length-1;i++){const a=list[i],b=list[i+1],p=out(a),q=out(b),u:P2=[Math.cos(a)*r,cy+Math.sin(a)*r],v:P2=[Math.cos(b)*r,cy+Math.sin(b)*r];
    m.quad([u[0],u[1],-t],[v[0],v[1],-t],[q[0],q[1],-t],[p[0],p[1],-t],skin,{n:[0,0,-1]});m.quad([v[0],v[1],t],[u[0],u[1],t],[p[0],p[1],t],[q[0],q[1],t],skin,{n:[0,0,1]});
    m.quad([0,cy,-.004],[v[0],v[1],-.004],[u[0],u[1],-.004],[0,cy,-.004],frost,{n:[0,0,-1],uv:[0,cy/.16,v[0]/.16,v[1]/.16,u[0]/.16,u[1]/.16,0,cy/.16]});m.quad([0,cy,.004],[u[0],u[1],.004],[v[0],v[1],.004],[0,cy,.004],frost,{n:[0,0,1],uv:[0,cy/.16,u[0]/.16,u[1]/.16,v[0]/.16,v[1]/.16,0,cy/.16]});}
  m.quad([0,y0,-t],[0,y0,t],[0,y1,t],[0,y1,-t],edge,{n:[-1,0,0]});
  const hoop:V3[]=Array.from({length:25},(_,i)=>{const a=-Math.PI/2+i/24*Math.PI;return [Math.cos(a)*(r+.012),cy+Math.sin(a)*(r+.012),0];});for(const z of [-t-.004,t+.004])m.tube(hoop.map(p=>[p[0],p[1],z]),.017,STEEL,10,true);
  // a grip to push it by: nobody has to
  m.tube([[.075,cy-r-.10,-t],[.075,cy-r-.10,-t-.045],[.075,cy-r-.13,-t-.052],[.075,cy-r-.42,-t-.052],[.075,cy-r-.45,-t-.045],[.075,cy-r-.45,-t]],.011,STEEL,10,true);
}
export const BALL=.21;
/** Six panels of thin vinyl, two of them clear. */
function ball(m:Mesher){
  const paint:Finish[]=[finish('paint',0xf7fbfb,{gloss:.8}),finish('paint',0x35c9d2,{gloss:.8}),finish('paint',0xd9f3f4,{gloss:.8}),finish('paint',0xffffff,{gloss:.8}),finish('paint',0x2f8fe0,{gloss:.8}),finish('paint',0xe4f6f2,{gloss:.8})];
  m.in('leaf',()=>{for(let k=0;k<6;k++)m.sheet((u,v)=>{const a=(k+u)/6*Math.PI*2,e=(v-.5)*Math.PI,s=1-.012*Math.pow(Math.abs(u*2-1),8);return [Math.sin(a)*Math.cos(e)*BALL*s,Math.sin(e)*BALL,Math.cos(a)*Math.cos(e)*BALL*s];},6,14,paint[k]);});
  m.lathe(0,BALL-.004,0,[[0,.007],[.026,.006],[.032,0]],paint[0],18);
}

export function createLife(stage:PoolStage,uniforms:PoolUniforms){
  // ------------------------------------------------------------ the door slides apart
  const right=mover(stage,leaf,IN.main|IN.cube|IN.mirror,'door'),left=mover(stage,m=>m.frame([0,0,0],[-1,0,0],[0,1,0],[0,0,-1],()=>leaf(m)),IN.main|IN.cube|IN.mirror,'door'),M=new THREE.Matrix4();let shown=-1;
  function door(progress:number){if(Math.abs(progress-shown)<1e-4)return;shown=progress;const x=smooth(0,1,progress)*(PORCH.half-.10);right.pose(M.makeTranslation(x,0,-PORCH.door));left.pose(M.makeTranslation(-x,0,-PORCH.door));}
  door(0);
  // ------------------------------------------------------------ rings on the water
  const rings=uniforms.uRings.value as THREE.Vector4[];let next=0;
  const ring=(x:number,z:number,strength:number)=>{rings[next].set(x,z,uniforms.uTime.value as number,strength);next=(next+1)%rings.length;};
  // ------------------------------------------------------------ the ball: at first in the round room at the end of the walk
  const body=mover(stage,ball,IN.main|IN.under|IN.mirror,'ball'),p=new THREE.Vector2(...inWalk(HUB_D-1.5,1.55)),v=new THREE.Vector2(),turn=new THREE.Quaternion(),spin=new THREE.Quaternion(),axis=new THREE.Vector3(),one=new THREE.Vector3(1,1,1),at=new THREE.Vector3();let home:'lantern'|'pool'='lantern',met=false,quiet=0,wake=0,bob=0;turn.setFromEuler(new THREE.Euler(.5,.4,.25));
  const settle=()=>{at.set(p.x,.062+.012*Math.sin(bob*1.3)+.006*Math.sin(bob*2.1+1),-p.y);body.pose(M.compose(at,turn,one));};settle();
  const push=(x:number,z:number,k:number)=>{v.x+=x*k;v.y+=z*k;const s=v.length();if(s>1.6)v.multiplyScalar(1.6/s);quiet=0;met=true;};
  return {
    door,ring,
    ball:{get x(){return p.x;},get z(){return p.y;},get home(){return home;},get met(){return met;},push,
      /** It turns up in the big pool by itself, while nobody is looking. */
      move(x:number,z:number){home='pool';p.set(x,z);v.set(0,0);bob+=3;settle();},
      reset(){home='lantern';met=false;p.set(...inWalk(HUB_D-1.5,1.55));v.set(0,0);settle();}},
    /** x and z ahead: where the visitor stands, how fast they go, and whether they are in the water with the ball. Answers whether they just bumped into it. */
    update(dt:number,x:number,z:number,near:boolean){
      bob+=dt;let bump=false;const dx=p.x-x,dz=p.y-z,d=Math.hypot(dx,dz),far=d>26;if(far)return false;
      if(near&&d<BALL+.27&&d>1e-3){const k=(BALL+.27-d)*7;push(dx/d,dz/d,k);if(quiet<=0&&v.length()>.12){bump=true;quiet=1.2;}}
      quiet=Math.max(0,quiet-dt);
      // it slows down, and drifts a little with nothing at all
      const slow=Math.exp(-dt*.55);v.multiplyScalar(slow);v.x+=(Math.sin(bob*.13+.6)*.010)*dt;v.y+=(Math.cos(bob*.11)*.010)*dt;p.addScaledVector(v,dt);
      if(home==='lantern'){const [a,b]=toWalk(p.x,p.y),q=[a-HUB_D,b],l=Math.hypot(q[0],q[1])||1,lo=1.0+BALL,hi=WALK.rotunda-BALL-.03;if(l<lo||l>hi){const k=l<lo?lo:hi,n=[q[0]/l,q[1]/l],[nx,nz]=[WALK.dir[0]*n[0]+WALK.side[0]*n[1],WALK.dir[1]*n[0]+WALK.side[1]*n[1]],o=v.x*nx+v.y*nz;p.set(...inWalk(HUB_D+n[0]*k,n[1]*k));if(o*(l<lo?1:-1)<0){v.x-=1.6*o*nx;v.y-=1.6*o*nz;}}}
      else{const q=rim(POOL_EDGE,p.x,p.y);if(q.d<BALL+.02&&q.d>1e-4){const nx=(p.x-q.p[0])/q.d,nz=(p.y-q.p[1])/q.d,o=v.x*nx+v.y*nz;p.set(q.p[0]+nx*(BALL+.02),q.p[1]+nz*(BALL+.02));if(o<0){v.x-=1.6*o*nx;v.y-=1.6*o*nz;}}}
      const s=v.length();if(s>.02){axis.set(-v.y,0,-v.x).normalize();spin.setFromAxisAngle(axis,s*dt/BALL*.45);turn.premultiply(spin).normalize();wake+=s*dt;if(wake>.22){wake=0;ring(p.x,-p.y,clamp(s*.9,.15,.8));}}
      settle();return bump;
    },
  };
}
export type PoolLife=ReturnType<typeof createLife>;
