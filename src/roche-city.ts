import * as THREE from 'three';
import {ground} from './roche-land.ts';
import {RAD,SEA,curve,type Vec} from './roche-plan.ts';
import {AIR_GLSL} from './roche-sky.ts';
import {HAZE_GLSL,CLOUD_GLSL,type Uniforms} from './roche-ground.ts';
import {BRIDGE,HALLS,RAMP,SHIPS,TOWERS,VIADUCT,place,spot,urban} from './roche-town.ts';

/** 洛希极限 · the town by the water: its towers, roads, traffic and ships. Nobody ever gets nearer than a kilometre, but there is a telescope at the look-out. */
/** The low sun that brushes the narrow fronts. A little further round than the one over the bay: that is how the picture has it. */
const SX=-Math.sin(66*RAD)*Math.cos(33*RAD),SY=Math.sin(33*RAD),SZ=-Math.cos(66*RAD)*Math.cos(33*RAD),FLAT=Math.hypot(SX,SZ);
const TONES:Vec[]=[[.30,.315,.325],[.43,.385,.315],[.62,.545,.40],[.42,.315,.26],[.56,.565,.55],[.10,.22,.34],[.70,.69,.67]];
let seed=7;const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x6d2b79f5|0;return ((seed^seed>>>13)>>>0)/4294967296;};

/** walls and lids collected into one body. kind: 0 windows, 1 balconies, 2 inner court, 3 bare, 4 glass bands, 5 roof, 6 plain colour */
class Body{
  p:number[]=[];n:number[]=[];a:number[]=[];c:number[]=[];i:number[]=[];
  /** one upright wall from (ax,az) to (bx,bz), seen with the ground on its left; foot and top in metres */
  wall(ax:number,az:number,bx:number,bz:number,y0:number,y1:number,kind:number,tone:Vec,shade:number,open=1,from=0){const l=Math.hypot(bx-ax,bz-az);if(l<.02)return;const nx=(bz-az)/l*-1,nz=(bx-ax)/l,o=this.p.length/3;
    this.p.push(ax,y0,az,bx,y0,bz,bx,y1,bz,ax,y1,az);for(let k=0;k<4;k++){this.n.push(nx,0,nz);this.c.push(tone[0],tone[1],tone[2],open);}const h=y1-y0;this.a.push(from,0,kind,shade-y0,from+l,0,kind,shade-y0,from+l,h,kind,shade-y0,from,h,kind,shade-y0);this.i.push(o,o+1,o+2,o,o+2,o+3);}
  lid(pts:[number,number][],y:number,tone:Vec,kind=5,shade=-1e4){const o=this.p.length/3;for(const [x,z] of pts){this.p.push(x,y,z);this.n.push(0,1,0);this.a.push(x,z,kind,shade);this.c.push(tone[0],tone[1],tone[2],1);}for(const t of THREE.ShapeUtils.triangulateShape(pts.map(q=>new THREE.Vector2(q[0],q[1])),[])){const [a,b,c]=t,cross=(pts[b][0]-pts[a][0])*(pts[c][1]-pts[a][1])-(pts[b][1]-pts[a][1])*(pts[c][0]-pts[a][0]);if(cross>0)this.i.push(o+a,o+c,o+b);else this.i.push(o+a,o+b,o+c);}}
  box(x:number,z:number,w:number,d:number,y0:number,y1:number,turn:number,tone:Vec,kind=6,shade=-1e4,roof:Vec=tone){const c=Math.cos(turn),s=Math.sin(turn),at=(u:number,v:number):[number,number]=>[x+u*c-v*s,z+u*s+v*c],q=[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)];for(let k=0;k<4;k++){const a=q[(k+1)%4],b=q[k];this.wall(a[0],a[1],b[0],b[1],y0,y1,kind,tone,shade);}this.lid(q,y1,roof,5,shade);}
  geometry(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Int8BufferAttribute(this.n.map(v=>Math.round(v*127)),3,true));g.setAttribute('aWall',new THREE.Float32BufferAttribute(this.a,4));g.setAttribute('aTone',new THREE.Uint8BufferAttribute(this.c.map(v=>Math.round(Math.min(Math.sqrt(v),1)*255)),4,true));g.setIndex(this.i);g.computeBoundingSphere();return g;}
}
/** how a side steps in and out: from, to (0…1 of its length), depth of the step, what the wall is */
type Step=[number,number,number,number];
const BROAD:Step[]=[[0,.24,0,1],[.24,.34,.22,2],[.34,.47,.03,0],[.47,.53,.26,2],[.53,.66,.03,0],[.66,.76,.22,2],[.76,1,0,1]],CROSS:Step[]=[[0,.32,.04,1],[.32,.43,.23,2],[.43,.57,0,0],[.57,.68,.23,2],[.68,1,.04,1]],NARROW:Step[]=[[0,.43,0,1],[.43,.57,.12,2],[.57,1,0,1]],PLAIN:Step[]=[[0,.44,0,4],[.44,.56,.07,2],[.56,1,0,4]];

export interface City{group:THREE.Group;far:THREE.Object3D[];update(time:number):void;dispose():void}
export function createCity(shared:Uniforms,env:THREE.IUniform<THREE.Texture>):City{
  seed=7;const group=new THREE.Group();group.name='roche-city';const body=new Body(),feet=TOWERS.map(t=>{const [x,,z]=place(t.az,t.d);return {x,z,t,y:Math.max(ground(x,z),SEA+3)};});
  const halls=HALLS.map(([az,d,w,deep,h,turn,tone])=>{const [x,,z]=place(az,d);return {x,z,w,deep,top:SEA+h,turn:turn*RAD,tone};});
  /** the height up to which a spot stands in the shadow of others */
  const shadow=(x:number,z:number,self:number)=>{let h=-1e4;for(let i=0;i<feet.length;i++){if(i===self)continue;const f=feet[i],dx=f.x-x,dz=f.z-z,l=(dx*SX+dz*SZ)/FLAT,o=Math.abs(dx*SZ-dz*SX)/FLAT,r=(f.t.w+f.t.deep)*.27;if(l>0&&o<r)h=Math.max(h,f.t.top-l*SY/FLAT);}return h;};
  feet.forEach(({x,z,t,y},i)=>{
    const c=Math.cos(t.turn),s=Math.sin(t.turn),w=t.w*.5,d=t.deep*.5,tone=TONES[t.tone].map(v=>v*(.92+.16*rnd())) as Vec,at=(u:number,v:number):[number,number]=>[x+u*c-v*s,z+u*s+v*c];
    // round the plan, beginning at the back left; every side walks its steps
    const sides:[[number,number],[number,number],Step[]][]=t.kind===2?[[[-w,-d],[w,-d],PLAIN],[[w,-d],[w,d],PLAIN],[[w,d],[-w,d],PLAIN],[[-w,d],[-w,-d],PLAIN]]:t.kind===0?[[[-w,-d],[w,-d],BROAD],[[w,-d],[w,d],NARROW],[[w,d],[-w,d],BROAD],[[-w,d],[-w,-d],NARROW]]:[[[-w,-d],[w,-d],CROSS],[[w,-d],[w,d],CROSS],[[w,d],[-w,d],CROSS],[[-w,d],[-w,-d],CROSS]];
    const plan:[number,number][]=[],kinds:number[]=[],size=Math.min(t.w,t.deep);
    for(const [a,b,steps] of sides){const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ix=-dz/l,iz=dx/l;for(const [f,g,e,k] of steps){const q=e*size;plan.push([a[0]+dx*f+ix*q,a[1]+dz*f+iz*q],[a[0]+dx*g+ix*q,a[1]+dz*g+iz*q]);kinds.push(k,3);}}
    // corners: where two sides meet the insets cross over
    const pts:[number,number][]=[],kk:number[]=[];for(let k=0;k<plan.length;k++){const q=plan[k],n=plan[(k+1)%plan.length];if(Math.hypot(q[0]-n[0],q[1]-n[1])<.05&&kinds[k]===3)continue;pts.push(q);kk.push(kinds[k]);}
    const out=pts.map(p=>at(p[0],p[1])),foot=y-3,open=(p:[number,number])=>1-Math.min(1,Math.max(0,Math.min(w-Math.abs(p[0]),d-Math.abs(p[1]))/(size*.24)))*.62;
    for(let k=0;k<out.length;k++){const a=out[(k+1)%out.length],b=out[k],pa=pts[(k+1)%out.length],pb=pts[k];body.wall(a[0],a[1],b[0],b[1],foot,t.top,kk[k],tone,shadow((a[0]+b[0])/2,(a[1]+b[1])/2,i),(open(pa)+open(pb))/2,k*7.3);}
    const grey:Vec=[.25,.24,.225],red:Vec=[.34,.165,.12],trim=t.roof?red:tone.map(v=>v*.92) as Vec;body.lid(out,t.top-.9,grey);
    const cap=(u:number,v:number,bw:number,bd:number,h:number,tn:Vec)=>{const [px,pz]=at(u,v);body.box(px,pz,bw,bd,t.top-.9,t.top+h,t.turn,tn,6,-1e4,tn.map(q=>q*.9) as Vec);};
    // a rim of small walls, the machine room, tanks; some carry a crown
    for(const [u,v,a,b] of [[-.36,-.36,.24,.2],[.36,-.34,.24,.24],[-.36,.36,.22,.24],[.36,.36,.24,.2]])if(rnd()>.18)cap(u*t.w,v*t.deep,a*t.w,b*t.deep,1.4+rnd()*2.2,rnd()>.45?trim:tone);
    if(t.crown===3){cap(-.12*t.w,0,.40*t.w,.5*t.deep,5.5,red);cap(.10*t.w,.05*t.deep,.24*t.w,.34*t.deep,11,red);cap(.06*t.w,0,.07*t.w,.07*t.w,15.5,red);cap(.34*t.w,0,.16*t.w,.3*t.deep,3.5,red);}
    else if(t.crown===2){cap(-.02*t.w,0,.62*t.w,.6*t.deep,4.2,trim);cap(.02*t.w,0,.38*t.w,.40*t.deep,8.4,t.roof?red:tone);}
    else{cap((rnd()-.5)*.2*t.w,0,.42*t.w,.44*t.deep,3.4+rnd()*1.6,rnd()>.5?trim:tone);cap((rnd()-.5)*.5*t.w,(rnd()-.5)*.3*t.deep,.18*t.w,.2*t.deep,5.4+rnd()*1.4,rnd()>.4?trim:tone);}
  });
  for(const h of halls){const tone=TONES[h.tone].map(v=>v*(.9+.2*rnd())) as Vec,roof:Vec=h.tone===5?[.10,.25,.42]:h.tone===6?[.74,.72,.69]:h.tone===3?[.36,.16,.11]:[.42,.40,.37],y=Math.max(SEA+2,ground(h.x,h.z)-2);body.box(h.x,h.z,h.w,h.deep,y,h.top,h.turn,h.tone===5?[.12,.26,.42]:tone,h.tone>4?3:0,shadow(h.x,h.z,-1),roof);if(h.tone<5)for(let k=0;k<3;k++){const u=(rnd()-.5)*.7*h.w,v=(rnd()-.5)*.5*h.deep,c=Math.cos(h.turn),s=Math.sin(h.turn);body.box(h.x+u*c-v*s,h.z+u*s+v*c,5+rnd()*8,4+rnd()*4,h.top,h.top+2.4+rnd()*2,h.turn,tone);}}
  // ------------------------------------------------------------ roads on piers and on the ground
  const road=(list:[number,number,number][],smoothing=14)=>{const k=list.map(([a,e,h])=>{const [x,z]=spot(a,e,h);return new THREE.Vector3(x,SEA+h,z);});return new THREE.CatmullRomCurve3(k,false,'centripetal').getSpacedPoints(Math.round(k.length*smoothing));};
  const flyover=road(VIADUCT),ramp=road(RAMP);
  const ribbon=(line:THREE.Vector3[],w:number,thick:number,tone:Vec,edge:Vec,piers:boolean)=>{for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1],t=new THREE.Vector3().subVectors(b,a).setY(0).normalize(),x=-t.z*w/2,z=t.x*w/2,o=body.p.length/3;
      body.p.push(a.x-x,a.y,a.z-z,a.x+x,a.y,a.z+z,b.x+x,b.y,b.z+z,b.x-x,b.y,b.z-z);for(let k=0;k<4;k++){body.n.push(0,1,0);body.c.push(tone[0],tone[1],tone[2],1);body.a.push(k===0||k===3?-w/2:w/2,0,7,-1e4);}body.i.push(o,o+1,o+2,o,o+2,o+3);
      for(const s of [-1,1]){const p=[a.x+x*s,a.z+z*s,b.x+x*s,b.z+z*s],y0=Math.min(a.y,b.y)-thick,y1=Math.max(a.y,b.y)+1.15;if(s<0)body.wall(p[0],p[1],p[2],p[3],y0,y1,6,edge,-1e4);else body.wall(p[2],p[3],p[0],p[1],y0,y1,6,edge,-1e4);const q=1-.35/(w/2);if(s<0)body.wall(b.x+x*s*q,b.z+z*s*q,a.x+x*s*q,a.z+z*s*q,y1-1.15,y1,6,edge,-1e4);else body.wall(a.x+x*s*q,a.z+z*s*q,b.x+x*s*q,b.z+z*s*q,y1-1.15,y1,6,edge,-1e4);}
      if(piers&&i%2===0){const y=ground(a.x,a.z);if(a.y-y>4)body.box(a.x,a.z,2.4,5.6,y-3,a.y-thick+.1,Math.atan2(t.x,-t.z),[.36,.35,.33],6,a.y-6);}}};
  ribbon(flyover,17,1.9,[.16,.155,.15],[.58,.55,.49],true);ribbon(ramp,14,.7,[.135,.13,.125],[.46,.33,.20],false);
  // ------------------------------------------------------------ everything small: walk-ups, sheds, houses
  let placed=0;for(let k=0;k<9000&&placed<1050;k++){const az=-16+rnd()*46,d=1330+rnd()*2450;if(rnd()>urban(az,d))continue;const [x,,z]=place(az,d);let clear=true;for(const f of feet)if(Math.hypot(f.x-x,f.z-z)<(f.t.w+f.t.deep)*.42+9){clear=false;break;}if(!clear)continue;for(const h of halls)if(Math.hypot(h.x-x,h.z-z)<Math.max(h.w,h.deep)*.55+8){clear=false;break;}if(!clear)continue;for(const q of [...flyover,...ramp])if(Math.hypot(q.x-x,q.z-z)<24){clear=false;break;}if(!clear)continue;const y=ground(x,z);if(y<SEA+2.2||y>SEA+34)continue;
    const big=rnd(),w=7+rnd()*(big>.86?30:9),deep=7+rnd()*7,h=big>.86?7+rnd()*7:big>.62?12+rnd()*9:4.5+rnd()*6,tone=([[.36,.32,.27],[.42,.37,.32],[.36,.25,.20],[.27,.26,.25],[.50,.48,.45],[.31,.27,.21]] as Vec[])[Math.floor(rnd()*6)],roof=([[.36,.34,.31],[.42,.19,.13],[.50,.48,.45],[.14,.26,.38],[.33,.31,.29]] as Vec[])[Math.floor(rnd()*5)];body.box(x,z,w,deep,y-2,y+h,(-24+(rnd()-.5)*16+(rnd()>.5?90:0))*RAD,tone,0,shadow(x,z,-1),roof);placed++;}
  // ------------------------------------------------------------ the long crossing under the planet
  {const [ax,,az]=place(...BRIDGE.from),[bx,,bz]=place(...BRIDGE.to),l=Math.hypot(bx-ax,bz-az),tx=(bx-ax)/l,tz=(bz-az)/l,turn=Math.atan2(tz,tx),pale:Vec=[.60,.585,.55],rise=curve([[0,9],[.12,20],[.26,BRIDGE.deck],[.5,BRIDGE.deck+7],[.74,BRIDGE.deck],[.9,24],[1,16]]);const n=80;
    for(let i=0;i<n;i++){const f=(i+.5)/n,y=SEA+rise(f);body.box(ax+tx*l*f,az+tz*l*f,l/n+.5,20,y-3,y,turn,pale,6,-1e4,[.3,.29,.28]);if(i%2===0&&Math.min(Math.abs(f-.38),Math.abs(f-.62))>.03&&!(f>.40&&f<.60))body.box(ax+tx*l*f,az+tz*l*f,4,14,SEA-3,y-3,turn,pale,6);}
    for(const f of [.38,.62]){const x=ax+tx*l*f,z=az+tz*l*f,y=SEA+rise(f);for(const s of [-1,1])body.box(x-tz*s*13,z+tx*s*13,7,6,SEA-3,y+96,turn,pale,6);body.box(x,z,7,30,y+80,y+86,turn,pale,6);body.box(x,z,7,30,y+40,y+44,turn,pale,6);
      for(let k=1;k<11;k++)for(const s of [-1,1]){const e=k*42*s,o=body.p.length/3,y1=y+92-k*2.4,fx=x+tx*e,fz=z+tz*e,y2=SEA+rise(f+e/l);body.p.push(x,y1,z,x,y1-1.3,z,fx,y2-.4,fz,fx,y2+.9,fz);for(let q=0;q<4;q++){body.n.push(-tz,0,tx);body.a.push(0,0,6,-1e4);body.c.push(.8,.79,.77,1);}body.i.push(o,o+1,o+2,o,o+2,o+3,o,o+2,o+1,o,o+3,o+2);}}}
  const uniforms:Uniforms={...shared,uEnv:env,uCitySun:{value:new THREE.Vector3(SX,SY,SZ)}};
  const vertexShader=/* glsl */`in vec4 aWall,aTone;out vec3 vW,vN;out vec4 vWall,vTone;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vWall=aWall;vTone=vec4(aTone.rgb*aTone.rgb,aTone.a);gl_Position=projectionMatrix*viewMatrix*w;}`;
  const material=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader,fragmentShader:/* glsl */`precision highp float;in vec3 vW,vN;in vec4 vWall,vTone;layout(location=0) out vec4 o;uniform sampler2D uEnv;uniform float uThin,uTime;uniform vec3 uCitySun;
${AIR_GLSL}${HAZE_GLSL}${CLOUD_GLSL}
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
/* how much of the stretch lo…hi of every period lies under one picture point of width w */
float sum(float x,float lo,float hi){return floor(x)*(hi-lo)+clamp(fract(x)-lo,0.,hi-lo);}
float bars(float x,float lo,float hi,float w){w=max(w,.004);return clamp((sum(x+w*.5,lo,hi)-sum(x-w*.5,lo,hi))/w,0.,1.);}
void main(){
  vec3 v=vW-cameraPosition,n=normalize(vN);float D=length(v),k=floor(vWall.z+.5);vec2 q=vWall.xy,w=max(fwidth(q),vec2(.01));vec3 base=vTone.rgb,glass=vec3(.028,.036,.044);float open=vTone.a,lamp=0.,shine=0.;
  float sky=mix(.42,1.,smoothstep(0.,70.,q.y))*open;
  if(k<2.5){
    /* three metres a floor. windows: a row of openings; balconies: a parapet, then dark; inner court: small windows, pipes */
    float f=q.y/3.,wf=w.y/3.,a=q.x/3.3,wa=w.x/3.3;float hole,slab;
    if(k<.5){hole=bars(f,.32,.84,wf)*bars(a,.20,.80,wa);slab=bars(f,.0,.07,wf);base*=1.+.10*slab-.05*bars(a,.94,1.,wa);}
    else if(k<1.5){hole=bars(f,.40,.94,wf)*bars(a,.05,.95,wa);float rail=bars(f,.04,.38,wf);base=mix(base,base*1.16+.02,rail);base*=1.-.12*bars(a,.95,1.,wa);sky*=mix(1.,.72,hole);}
    else{hole=bars(f,.42,.80,wf)*bars(a,.34,.62,wa);base*=.86;base*=1.-.35*bars(a,.80,.87,wa);}
    vec2 cell=vec2(floor(a),floor(f));float r=hash(cell+vTone.rg*91.),near=smoothstep(.9,.25,max(wa,wf));
    vec3 room=mix(glass,mix(vec3(.16,.14,.11),vec3(.30,.29,.27),step(.5,fract(r*7.))),step(.62,r)*.55);base=mix(base,mix(vec3(.055,.056,.056),room,near),hole*(k>1.5?.75:.90));shine=hole*(k<.5?1.:.35)*mix(.5,step(.3,r),near);
    /* what hangs outside: air conditioners, washing */
    if(near>0.){vec2 u=vec2(fract(a),fract(f));float ac=step(.45,fract(r*13.))*step(.10,u.y)*step(u.y,.26)*step(.36,u.x)*step(u.x,.62)*step(k,.5);base=mix(base,vec3(.52,.51,.49),ac*near);
      float wash=step(.72,fract(r*29.))*step(1.,k)*step(k,1.5)*step(.56,u.y)*step(u.y,.78)*step(.2,fract(u.x*5.));base=mix(base,mix(vec3(.5,.18,.14),vec3(.24,.34,.5),fract(floor(u.x*5.)*.37+r)),wash*near*.8);}
  }else if(k>3.5&&k<4.5){float f=q.y/3.6,a=q.x/1.8;float hole=bars(f,.30,.92,w.y/3.6);base=mix(base,glass*1.3,hole*(1.-.25*bars(a,.90,1.,w.x/1.8)));shine=hole;}
  else if(k>4.5&&k<5.5){base*=.80+.35*puff(q*.35);sky=1.;}
  else if(k>6.5){/* carriageway */float x=abs(q.x);base*=.92+.12*puff(vW.xz*.2);base=mix(base,vec3(.42),bars(x/7.,.02,.045,fwidth(x)/7.));sky=1.;}
  float sun=max(dot(n,uCitySun),0.)*smoothstep(vWall.w-2.5,vWall.w+2.5,vWall.y)*(k>1.5&&k<2.5?.25:1.);if(k>4.5)sun=max(dot(n,uCitySun),0.);
  float cloud=overcast(vW.xz);
  vec3 c=base*(vec3(.92,.74,.52)*sun*cloud+vec3(.125,.128,.134)*sky*(.72+.28*n.y+.24*max(n.z,0.)));
  if(shine>0.){vec3 r=reflect(v/D,n);vec2 e=where(vec3(r.x,abs(r.y)+.02,r.z));float fr=.05+.6*pow(1.-abs(dot(v/D,n)),4.);c+=textureLod(uEnv,vec2(e.x/360.+.5,e.y/180.+.5),2.).rgb*shine*fr*open*.8;}
  c=distant(c,v);/* the far quarters stand in brown air, not in blue */c*=mix(vec3(.96,.945,.935),vec3(.99,.915,.89),smoothstep(1500.,2150.,D));o=vec4(c,0.);}`});
  const town=new THREE.Mesh(body.geometry(),material);town.name='roche-town';town.renderOrder=0;group.add(town);
  // ------------------------------------------------------------ ships: a few boxes each, dark against the water, slowly under way
  const fleet=new Body(),drift:number[]=[];SHIPS.forEach(([az,el,len,kind,head],n)=>{const [x,z]=spot(az,el,0),turn=(head-90)*RAD,c=Math.cos(turn),s=Math.sin(turn),before=fleet.p.length/3,b=(u:number,v:number,w:number,d:number,y0:number,y1:number,t:Vec)=>fleet.box(x+u*c-v*s,z+u*s+v*c,w,d,SEA+y0,SEA+y1,turn,t),beam=len*.17,L=len;
    const hull:Vec=n%3===0?[.085,.085,.09]:n%3===1?[.12,.075,.06]:[.10,.115,.11],white:Vec=[.46,.45,.43];
    if(kind===2){b(0,0,L,L*.26,-.5,L*.10,hull);b(-L*.2,0,L*.3,L*.2,L*.10,L*.27,white);b(L*.1,0,L*.03,L*.03,L*.1,L*.42,[.2,.2,.2]);}
    else{b(0,0,L*.90,beam,-1,L*.050+2,hull);b(L*.46,0,L*.09,beam*.55,-1,L*.050+3.2,hull);b(-L*.40,0,L*.10,beam*.86,L*.05,L*.05+15,white);b(-L*.41,0,L*.04,beam*.4,L*.05+15,L*.05+21,[.2,.17,.15]);
      if(kind===1){b(L*.02,0,L*.05,L*.05,L*.05,L*.62,[.22,.2,.17]);b(L*.16,0,L*.36,L*.03,L*.55,L*.59,[.22,.2,.17]);b(L*.2,0,L*.2,beam*.7,L*.05,L*.13,[.24,.21,.17]);}
      else for(let k=0;k<4;k++){b(L*(-.26+k*.18),0,L*.13,beam*.8,L*.05+2,L*.05+4+rnd()*7,[[.22,.12,.08],[.14,.17,.2],[.26,.24,.2],[.12,.13,.13]][k] as Vec);if(k%2)b(L*(-.35+k*.18),0,1.4,1.4,L*.05,L*.05+20,[.3,.28,.24]);}}
    // foam: at the bow and a long trail
    const o=fleet.p.length/3,far=len*(kind===2?4.5:2.2),bw=beam*(kind===2?1.6:.9);for(const [u,v] of [[L*.5,0],[L*.3,-bw*.6],[-far,-bw*1.6],[-far,bw*1.6],[L*.3,bw*.6]] as [number,number][]){fleet.p.push(x+u*c-v*s,SEA+.35,z+u*s+v*c);fleet.n.push(0,1,0);fleet.a.push(u/len,v/bw,8,far/len);fleet.c.push(.75,.78,.76,1);}fleet.i.push(o,o+1,o+4,o+1,o+2,o+3,o+1,o+3,o+4,o,o+4,o+1,o+1,o+3,o+2,o+1,o+4,o+3);
    const speed=kind===2?1.4:kind===1?.12:.8;for(let k=before;k<fleet.p.length/3;k++)drift.push(c*speed,s*speed);});
  const shipGeometry=fleet.geometry();shipGeometry.setAttribute('aDrift',new THREE.Float32BufferAttribute(drift,2));
  const shipMaterial=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,transparent:true,vertexShader:/* glsl */`in vec4 aWall,aTone;in vec2 aDrift;uniform float uTime;out vec3 vW,vN;out vec4 vWall,vTone;void main(){vec4 w=vec4(position,1.);w.xz+=aDrift*210.*sin(uTime/210.);vW=w.xyz;vN=normal;vWall=aWall;vTone=vec4(aTone.rgb*aTone.rgb,aTone.a);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:/* glsl */`precision highp float;in vec3 vW,vN;in vec4 vWall,vTone;layout(location=0) out vec4 o;uniform float uThin,uTime;uniform vec3 uCitySun;
${AIR_GLSL}${HAZE_GLSL}${CLOUD_GLSL}
void main(){vec3 v=vW-cameraPosition;float a=1.;vec3 c=vTone.rgb*(vec3(1.5,1.25,.95)*max(dot(vN,uCitySun),0.)+vec3(.26,.28,.30));
  if(vWall.z>7.5){float back=clamp(-vWall.x/vWall.w,0.,1.);a=(1.-back)*(1.-back)*(.35+.65*puff(vW.xz*.25+uTime*.4))*smoothstep(1.7,.2,abs(vWall.y))*.55;if(a<.02)discard;c=vec3(.52,.54,.52);}
  o=vec4(distant(c,v),a);}`,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor});
  const ships=new THREE.Mesh(shipGeometry,shipMaterial);ships.name='roche-ships';ships.renderOrder=6;ships.frustumCulled=false;group.add(ships);
  // ------------------------------------------------------------ traffic
  const box=new THREE.BoxGeometry(1,1,1);box.translate(0,.5,0);const carMaterial=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:/* glsl */`out vec3 vW,vN;out vec3 vC;void main(){vec4 w=instanceMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vC=instanceColor;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:/* glsl */`precision highp float;in vec3 vW,vN,vC;layout(location=0) out vec4 o;uniform float uThin,uTime;uniform vec3 uCitySun;
${AIR_GLSL}${HAZE_GLSL}
void main(){vec3 n=normalize(vN);vec3 c=vC*(vec3(1.2,1.,.75)*max(dot(n,uCitySun),0.)+vec3(.16,.17,.18)*(.6+.4*n.y));o=vec4(distant(c,vW-cameraPosition),0.);}`});
  const tracks=[flyover,ramp].map(l=>{const at=[0];for(let i=1;i<l.length;i++)at.push(at[i-1]+l[i].distanceTo(l[i-1]));return {l,at,len:at[at.length-1]};});
  const cars=Array.from({length:74},(_,i)=>{const t=tracks[i%3===2?1:0],back=rnd()>.5,truck=rnd()>.78;return {t,back,s:rnd()*t.len,v:(truck?15:19)+rnd()*6,lane:(back?-1:1)*(rnd()>.5?2.6:5.8)*(t===tracks[1]?.72:1),l:truck?9+rnd()*4:4.3+rnd()*.5,w:truck?2.5:1.8,h:truck?3.4:1.45};});
  const traffic=new THREE.InstancedMesh(box,carMaterial,cars.length);traffic.name='roche-traffic';traffic.frustumCulled=false;group.add(traffic);{const paint=['#d8d8d6','#c9ccd0','#3a3d40','#8e2f26','#dcdad2','#2c3b52','#a8a9a6','#c8a24c','#5b6a63'],c=new THREE.Color();cars.forEach((_,i)=>traffic.setColorAt(i,c.set(paint[Math.floor(rnd()*paint.length)])));}
  const m=new THREE.Matrix4(),p=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),scale=new THREE.Vector3();
  return {
    group,far:[town,ships,traffic],
    update(time){cars.forEach((c,i)=>{const {l,at,len}=c.t;let s=(c.s+c.v*time)%len;if(c.back)s=len-s;let a=0,b=at.length-1;while(b-a>1){const k=a+b>>1;if(at[k]>s)b=k;else a=k;}const f=(s-at[a])/(at[b]-at[a]),A=l[a],B=l[b],dx=B.x-A.x,dz=B.z-A.z,k=Math.hypot(dx,dz);p.set(A.x+dx*f-dz/k*c.lane,A.y+(B.y-A.y)*f+.05,A.z+dz*f+dx/k*c.lane);q.setFromAxisAngle(up,Math.atan2(-dz,dx));m.compose(p,q,scale.set(c.l,c.h,c.w));traffic.setMatrixAt(i,m);});traffic.instanceMatrix.needsUpdate=true;},
    dispose(){town.geometry.dispose();shipGeometry.dispose();box.dispose();traffic.dispose();material.dispose();shipMaterial.dispose();carMaterial.dispose();},
  };
}
