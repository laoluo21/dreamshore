import * as THREE from 'three';
import {Mesher,paint,type PackedMesh,type V3} from './nap-kit.ts';
import {COURT,KERB,POOL,SHOPS,nearestX} from './nap-plan.ts';
import {SIGNS} from './nap-signs.ts';
import {banner} from './nap-street.ts';
import type {NapStage} from './nap-stage.ts';
import type {NapUniforms} from './nap-light.ts';
import {METAL} from './nap-facades.ts';
import {BAMBOO,fanBlades,melonSlice,pebble} from './nap-things.ts';
import {kiddieCar} from './nap-props.ts';
import {sleepers,strollers,type Sleeper} from './nap-people.ts';

/** 午安镇 · the few things that move while everybody sleeps. */
const G=METAL.green;
function doorLeaf(m:Mesher,s:1|-1){ // hinge at x=0, the leaf runs towards the middle; the side with the handle faces the passage
  const w=.995,h=2.42,x0=s>0?0:-w,x1=s>0?w:0,p=paint('rust',0x3f7a62,{r:.5,g:.75});
  m.at(0,0,0,0,()=>{m.box(x0,.012,-.022,x1,h,.022,p);m.in('trim',()=>{for(const y of [.10,.86,1.45,2.30])m.box(x0+.02,y,-.034,x1-.02,y+.05,-.022,p,'kltrb');for(const x of [x0+.03,x1-.07])m.box(x,.02,-.034,x+.04,h-.01,-.022,p,'kltrb');for(let i=0;i<9;i++)for(const y of [.125,.885])m.sphere(x0+.10+i*.10,y,-.036,.008,p,6);
    const hx=s>0?x1-.13:x0+.13;m.tube([[hx,1.02,-.03],[hx,1.03,-.085],[hx,1.23,-.085],[hx,1.24,-.03]],.010,METAL.steel,7);for(let i=0;i<9;i++)m.bar([x0+.14+i*.09,1.50,-.028],[x0+.14+i*.09,2.28,-.028],.006,METAL.iron,5);for(const y of [.3,2.1])m.bar([0,y-.06,-.03],[0,y+.06,-.03],.014,METAL.dark,7);});
    // wired glass with morning behind it
    m.quad([x1-.10,1.52,-.0235],[x0+.10,1.52,-.0235],[x0+.10,2.27,-.0235],[x1-.10,2.27,-.0235],paint('plain',0xfff6e4,{r:.3,e:.26,g:0}));m.at((x0+x1)/2,.98,-.024,Math.PI,()=>m.sign('cp_fu',-.17,.02,.0,{w:.34,h:.34,g:.3}));});
}
/** A 2002 point-and-shoot: silver plastic, a real film counter, somebody's red strap. */
export function snapCamera(m:Mesher){
  const S=paint('plain',0xc9ccce,{r:.32,s:.45,g:.08}),K=paint('plain',0x232528,{r:.45,g:.1}),L=paint('plain',0x0a0c12,{r:.04,s:.2,g:0});m.bucket='trim';
  pebble(m,0,0,0,.062,.033,.0170,.24,S,40);pebble(m,-.045,0,.0015,.0185,.0345,.0195,.30,K,28);
  m.frame([.010,-.003,.014],[1,0,0],[0,1,0],()=>m.lathe(0,-.0,0,[[.0,0],[.026,0],[.026,.010],[.022,.012],[.021,.024],[.017,.026],[.0165,.021]],S,22));m.frame([.010,-.003,.034],[1,0,0],[0,1,0],()=>m.lathe(0,0,0,[[.0165,0],[.0,.003]],L,18));
  m.box(.026,.012,.016,.054,.026,.0185,paint('plain',0xeef2f4,{r:.08,s:.2,g:0}),'flrtb');m.box(-.012,.016,.016,.004,.027,.0180,L,'flrtb');m.box(-.022,.017,.016,-.016,.023,.018,paint('plain',0x7a1410,{r:.2}),'f');m.cyl(-.044,.032,.0,.0065,.004,paint('plain',0xd8332a,{r:.3}),12);m.cyl(-.022,.032,-.002,.005,.002,K,10);
  m.box(-.012,.012,-.0185,.010,.026,-.016,L,'klrtb');m.box(-.050,-.026,-.0172,.046,.006,-.0158,K,'klrtb');m.box(-.040,-.018,-.0178,.010,-.002,-.0170,paint('plain',0x46525a,{r:.15,g:0}),'k');
  m.tube([[.060,.018,0],[.072,.010,.006],[.080,-.03,.012],[.074,-.075,.010],[.066,-.10,.0],[.060,-.075,-.008],[.064,-.03,-.004],[.061,.012,0]],.0022,paint('cloth',0xc9281f,{r:.9}),5);
}
/** Green-bean ice, eaten from the top; the stick has something printed on it. */
function popsicle(m:Mesher){const g=paint('plain',0xb4cf86,{r:.22,g:.05,e:.10}),b=paint('plain',0x748f44,{r:.4,g:.05});m.bucket='trim';pebble(m,0,.048,0,.0225,.050,.0105,.34,g,32);for(let i=0;i<26;i++)m.sphere(-.0150+((i*7)%11)*.0030,.014+((i*5)%13)*.0056,(i%2?1:-1)*.0098,.0023,b,6);}
/** The one animal in town, and the only one who opens an eye. Curled on yesterday's paper, chin on its own tail; local +x is where you stand. */
function sleepingCat(m:Mesher){
  const fur=paint('plain',0xe39a4c,{r:.95,g:.10}),dark=paint('plain',0xa85a22,{r:.95,g:.08}),pale=paint('plain',0xfbf0de,{r:.95,g:.05}),line=paint('plain',0x34201a,{r:.9}),pink=paint('plain',0xe39a90,{r:.6,g:.05});m.bucket='trim';
  const A0=.62,A1=5.35,R=.082,girth=(t:number)=>.050+.024*Math.sin(Math.PI*Math.min(1,.18+t*.95))-.012*Math.max(0,t-.7)/.3,spine=(t:number):V3=>{const a=A0+(A1-A0)*t;return [Math.cos(a)*R*1.10,girth(t)*.93,Math.sin(a)*R];},n=40;
  m.tube(Array.from({length:n},(_,i)=>spine(i/(n-1))),.06,fur,28,Array.from({length:n},(_,i)=>girth(i/(n-1))*(i===0?.4:i===1?.7:i===2?.9:1)));m.sphere(.052,.058,.062,.058,fur,16,1,.98,.92);
  // stripes: wide on the back, running out at the flanks
  for(let k=0;k<11;k++){const t0=.07+k*.083,w=.020+.008*Math.sin(k*2.1);m.sheet((u,v)=>{const f=(u-.5)*2,t=t0+(v-.5)*w*2*Math.sqrt(Math.max(0,1-f*f*.94)),c=spine(t),a=A0+(A1-A0)*t,g=girth(t)*(1.022+.03*Math.max(0,t-.6)),q=f*1.42+.22;return [c[0]+Math.cos(a)*Math.sin(q)*g,c[1]+Math.cos(q)*g,c[2]+Math.sin(a)*Math.sin(q)*g];},12,3,dark,{two:true});}
  // tail, laid along the front
  const tail:V3[]=[[.030,.030,.112],[.085,.026,.124],[.140,.024,.098],[.168,.023,.050],[.172,.022,.000],[.158,.022,-.046]];m.tube(tail,.02,fur,10,[.018,.0195,.019,.018,.017,.012]);for(const i of [1,2,3,4])m.tube([0,1,2].map(j=>[0,1,2].map(k=>tail[i][k]+(tail[Math.min(5,i+1)][k]-tail[i][k])*j*.16) as unknown as V3),.02,dark,10,.0198);m.sphere(.155,.022,-.051,.0135,dark,8);
  // head on the paws
  for(const z of [-.070,-.038])m.sphere(.132,.016,z,.018,pale,12,.80,1.5,.86);
  m.at(.096,.066,-.052,-.35,()=>{m.sphere(0,0,0,.048,fur,20,.96,.90,1.06);m.sphere(.026,-.013,0,.029,pale,14,.86,.74,1.10);for(const s of [-1,1])m.sphere(.043,-.010,s*.0095,.0125,pale,10,.9,.86,1);m.sphere(.0565,-.0030,0,.0050,pink,8,.8,.7,1.2);
    for(const s of [-1,1]){m.sheet((u,v)=>{const w=(1-v)*.0185;return [-.006-.010*v+Math.abs(u-.5)*.010*(1-v),.034+.041*v,s*(.027+.010*v)+(u-.5)*2*w];},6,5,fur,{two:true});m.sheet((u,v)=>{const w=(1-v)*.0115;return [-.0035-.010*v,.037+.030*v,s*(.0275+.009*v)+(u-.5)*2*w];},4,3,pink,{two:true});
      m.tube([[.0405,.0085,s*.0115],[.0405,.0045,s*.0165],[.0380,.0040,s*.0220],[.0335,.0075,s*.0268]],.0013,line,5);for(const q of [-.003,.003])m.tube([[.045,-.010+q,s*.018],[.050,-.010+q*2.4,s*.050]],.0004,pale,3);}
    for(const [z,l] of [[-.011,.014],[0,.020],[.011,.014]])m.tube([[.0375,.021,z*.8],[.0265,.0345,z],[.0265-l,.0430,z*1.15]],.0030,dark,5,.0012);});
}
/** Where the camera lies until somebody borrows it. */
export const REST=new THREE.Vector3(-7.53,SHOPS.photo.floor+.955,-27.54);
export function createLife(scene:THREE.Scene,stage:NapStage,uniforms:NapUniforms,phone:boolean){
  const root=new THREE.Group();root.name='nap-life';scene.add(root);const owned:THREE.BufferGeometry[]=[];
  const m=new Mesher(),zones=new Map<string,()=>void>();const part=(name:string,draw:()=>void)=>zones.set(name,draw);
  part('door-l',()=>doorLeaf(m,1));part('door-r',()=>doorLeaf(m,-1));
  part('fan-a',()=>fanBlades(m,0,0,0,.18,0x8fc4d8));part('fan-b',()=>fanBlades(m,0,0,0,.18,0xd8d8cc));
  part('ceiling',()=>{m.bucket='trim';const w=paint('rust',0xe6e8e0,{r:.4,g:.5});m.bar([0,.1,0],[0,.95,0],.016,w,7);m.lathe(0,-.06,0,[[0,0],[.10,.01],[.12,.06],[.10,.13],[.03,.16]],w,16);for(let i=0;i<3;i++)m.at(0,0,0,i*2.0944,()=>{m.box(-.02,.02,.10,.02,.03,.24,METAL.steel);m.sheet((u,v)=>[(u-.5)*(.13+.03*v),.025+(u-.5)*.035,.22+.62*v],2,2,w,{two:true});});});
  part('ride',()=>kiddieCar(m));part('camera',()=>snapCamera(m));part('ice',()=>popsicle(m));part('stick',()=>{m.bucket='trim';m.slab(-.0048,-.062,-.0017,.0048,.040,.0017,paint('wood',0xe2c591,{r:.8,g:.05}),.001);});part('cat',()=>sleepingCat(m));
  part('gift',()=>{m.bucket='trim';m.lathe(0,0,0,[[0,.004],[.07,.004],[.105,.018],[.108,.022],[.10,.020],[.066,.009],[0,.009]],paint('plain',0xeef0ea,{r:.18,g:.05}),24);melonSlice(m,0,.012,0,.4,.92);});
  for(const [i,c] of [[0,0xb02a22],[1,0x1d1c1a]] as const)part('piece-'+i,()=>{m.bucket='trim';m.cyl(0,0,0,.0245,.013,paint('wood',0xe6cf9a,{r:.32,g:.1}),14);m.sheet((u,v)=>{const a=u*Math.PI*2;return [Math.sin(a)*(.011+.005*v),.0136,Math.cos(a)*(.011+.005*v)];},12,1,paint('plain',c),{two:true});});
  (['bl0','bl1','bl2','bl3','bn4'] as const).forEach((name,i)=>part('sign-'+i,()=>banner(m,name,0,6.3,-19.85,-5.0)));
  part('water',()=>{const w=POOL.water;m.bucket='solid';m.floor(w.x0,w.z0,w.x1,w.z1,POOL.surface,paint('plain',0xffffff));});
  part('float',()=>{m.bucket='trim';for(let k=0;k<8;k++)m.tube(Array.from({length:5},(_,i)=>{const a=(k+i/4)/8*6.2832;return [Math.cos(a)*.34,0,Math.sin(a)*.34] as V3;}),.105,paint('plain',k%2?0xf4f1e6:0xd8433a,{r:.18,g:.05}),12);});

  for(const [name,draw] of zones){m.zone='dyn:'+name;m.bucket='solid';draw();}
  const groups=new Map<string,THREE.Group>();
  const pour=(packs:PackedMesh[],into:(p:PackedMesh)=>THREE.Object3D,drop=false)=>{for(const p of packs){owned.push(p.geometry);const key=p.bucket==='trim'||p.bucket==='solid'?'solid':p.bucket==='far'?'leaf':p.bucket,o=new THREE.Mesh(p.geometry,stage.materials[key as 'solid']);o.frustumCulled=!drop;o.renderOrder=p.bucket==='sign'?2:0;into(p).add(o);}};
  const place=(name:string)=>{let g=groups.get(name);if(!g){g=new THREE.Group();g.name='nap-'+name;groups.set(name,g);root.add(g);}return g;};
  pour(m.build(),p=>place(p.zone.slice(4)));
  const at=(name:string,x:number,y:number,z:number,ry=0)=>{const g=place(name);g.position.set(x,y,z);g.rotation.y=ry;return g;};
  const left=at('door-l',-1,KERB,6.262),right=at('door-r',1,KERB,6.262);
  const fan=(name:string,x:number,y:number,z:number,ry:number)=>{const g=place(name),holder=new THREE.Group();holder.position.set(x+Math.sin(ry)*.07,y,z+Math.cos(ry)*.07);holder.rotation.y=ry;root.remove(g);holder.add(g);root.add(holder);return g;};
  const spins=[fan('fan-a',-1.0,SHOPS.cold.floor+1.15,-27.45,-2.45),fan('fan-b',15.0,SHOPS.repair.floor+1.12,-26.9,2.4)];
  const ceiling=place('ceiling'),fans=[[46,4.35,8.0],[46,4.35,18.1],[46,4.35,28.2]].map(([x,y,z],i)=>{const g=i?ceiling.clone():ceiling;g.position.set(x,y,z);if(i)root.add(g);return g;});
  const ride=at('ride',47.3,KERB,-23.95,-.25),camera=at('camera',REST.x,REST.y,REST.z,-Math.PI/2+.5),ice=at('ice',0,0,0),ring=at('float',30,POOL.surface+.045,-51);const stick=place('stick');ice.add(stick);ice.visible=false;
  const cat=at('cat',-5.57,SHOPS.cold.floor+.962,-26.29,-.62),gift=at('gift',-76.55,COURT.floor+.262,-49.65);gift.visible=false;
  const board=new THREE.Group();board.position.set(18.4,KERB+.46,-3.3);root.add(board);const pieces=[place('piece-0'),place('piece-1')];pieces.forEach(p=>board.add(p));
  const spot=(i:number,j:number)=>new THREE.Vector3(-.24+i*.06,0,-.27+j*.06),ROUTE=[[spot(7,7),spot(4,7),spot(4,4)],[spot(1,1),spot(2,1),spot(2,4)]];pieces.forEach((p,i)=>p.position.copy(ROUTE[i][0]));
  const SIGNX=-92,signs=[0,1,2,3,4].map(i=>place('sign-'+i));signs.forEach((g,i)=>{g.position.x=SIGNX;g.visible=i===0;});
  place('water').children.forEach(o=>{(o as THREE.Mesh).material=stage.materials.water;});
  // what the passage opens onto: the hall is always bright
  const dawn=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,side:THREE.BackSide,uniforms:{open:{value:0}},vertexShader:'out vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;in vec3 p;uniform float open;layout(location=0) out vec4 o;void main(){float h=smoothstep(-1.6,1.6,p.y);o=vec4(mix(vec3(1.10,1.02,.88),vec3(1.25,1.24,1.20),h)*(1.05+.35*open),0.);}'});
  const hall=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.2,1.7),dawn);hall.position.set(0,1.6,7.14);root.add(hall);
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor,uniforms:{open:dawn.uniforms.open},vertexShader:'out vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;in vec2 q;uniform float open;layout(location=0) out vec4 o;void main(){float e=1.-q.y;float w=smoothstep(.0,.18+.25*q.y,q.x)*smoothstep(.0,.18+.25*q.y,1.-q.x);o=vec4(vec3(.62,.56,.46)*open*w*pow(e,1.7),0.);}'}));
  spill.rotation.x=-Math.PI/2;spill.position.set(0,KERB+.012,4.94);spill.renderOrder=3;root.add(spill);
  // ------------------------------------------------------------ people: developed only when somebody has a camera
  let crowd:THREE.Group|undefined,roll:Sleeper[]=[];
  function wake(){if(crowd)return crowd;const q=new Mesher();q.zone='dyn:people';roll=sleepers(q);crowd=new THREE.Group();crowd.name='nap-people';const g=crowd;pour(q.build(),()=>g);crowd.visible=false;scene.add(crowd);return crowd;}
  const WALK=50;
  interface Stroll{mesh:THREE.Mesh;who:number;lane:number;speed:number;offset:number;pace:number}
  let frames:THREE.BufferGeometry[][]|undefined;const walkers=new THREE.Group(),strolls:Stroll[]=[];
  function gather(){if(frames)return;const q=new Mesher();strollers(q,(k,f)=>`dyn:${k}-${f}`);frames=[];const out:THREE.BufferGeometry[][]=frames;for(const p of q.build()){owned.push(p.geometry);const [k,f]=p.zone.slice(4).split('-').map(Number);(out[k]??=[])[f]=out[k]?.[f]?merge(out[k][f],p.geometry):p.geometry;}
    const lanes=[-21.6,-14.6,-9.4,-3.4,-16.9,-11.9,-7.2,-23.0,-18.1,-12.9,-2.4,-20.7,-15.6,-10.6,-8.3,-17.7];lanes.forEach((lane,i)=>{const who=[0,1,3,2,1,0,2,0,1,3,2,0,1,2,0,3][i],mesh=new THREE.Mesh(out[who][0]);mesh.frustumCulled=false;walkers.add(mesh);strolls.push({mesh,who,lane,speed:(i%2?1:-1)*[1.15,1.0,.62,1.35][who]*(1+.1*Math.sin(i*2.3)),offset:i*17.3%WALK,pace:[1.36,1.24,.90,.92][who]});});}
  function merge(a:THREE.BufferGeometry,b:THREE.BufferGeometry){const g=new THREE.BufferGeometry(),pa=a.attributes.position.array as Float32Array,pb=b.attributes.position.array as Float32Array,p=new Float32Array(pa.length+pb.length);p.set(pa);p.set(pb,pa.length);const ia=a.index!.array,ib=b.index!.array,n=pa.length/3,i=new Uint32Array(ia.length+ib.length);i.set(ia);for(let k=0;k<ib.length;k++)i[ia.length+k]=ib[k]+n;g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(i,1));owned.push(g);return g;}
  // prints end up in the studio window, over the samples
  const PRINT={vertexShader:'out vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'precision highp float;in vec2 q;uniform sampler2D map;uniform vec2 crop;layout(location=0) out vec4 o;void main(){vec3 c=texture(map,vec2(.5+(q.x-.5)*crop.x,q.y)).rgb;c=c*(c*(c*.305306+.682171)+.012523);o=vec4(c*vec3(.92,.89,.82),.4);}'};
  const wall:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>[]=[];let hung=0;
  function pin(c:HTMLCanvasElement){const i=[1,3,0,2][hung++%4],s=SIGNS[['st1','st2','st3','st4'][i]],k=i===1?1.18:.94,w=s[4]*k,h=s[5]*k,t=new THREE.CanvasTexture(c);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;let mesh=wall[i];
    if(!mesh){mesh=wall[i]=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{map:{value:null},crop:{value:new THREE.Vector2(w/h/1.5,1)}},...PRINT}));const holder=new THREE.Group();holder.position.set(-13.75+.55+i*.92,.82+(i%2?.16:.30),-26.05+.42+(i%2)*.14);holder.rotation.set(-.10,(1.5-i)*.09,0,'YXZ');mesh.position.set(0,h/2,.010);holder.add(mesh);root.add(holder);}
    (mesh.material.uniforms.map.value as THREE.Texture|null)?.dispose();mesh.material.uniforms.map.value=t;}
  const fansOn=[true,true],pace=[1,1];let moves=0,jolt=0,petted=0,cut=0;const viewer=new THREE.Vector3(),gaze=new THREE.Vector3(0,0,-1);
  let riding=0,held:'camera'|'ice'|undefined,turn=0,shown=0;const angle=[0,0];const pose=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const life={
    root,phone,
    get people(){return wake();},get roll(){wake();return roll;},
    get riding(){return riding>0;},
    startRide(){riding=26;},
    get fans(){return fansOn as readonly boolean[];},toggleFan(i:number){return fansOn[i]=!fansOn[i];},
    jolt(){jolt=1;},stroke(){petted=2.4;},get moves(){return moves;},move(){return ++moves;},pin,gift(on:boolean){gift.visible=on;},bite(k:number){cut=k;},
    sign(i:number){signs.forEach((g,k)=>g.visible=k===i);},
    /** Would somebody notice if that banner changed now? */
    signSeen(p:THREE.Vector3){const x=nearestX(SIGNX,p.x)-p.x,z=-12.4-p.z,d=Math.hypot(x,z);return d<150&&(x*gaze.x+z*gaze.z)/Math.max(d,.1)>.25;},
    setDoor(k:number){const a=k*1.72;left.rotation.y=-a;right.rotation.y=a;dawn.uniforms.open.value=k;spill.visible=k>.01;},
    hold(what:'camera'|'ice'|undefined){held=what;shown=0;if(what!=='camera'){camera.position.copy(REST);camera.rotation.set(0,-Math.PI/2+.5,0);camera.visible=true;}ice.visible=what==='ice';},
    get held(){return held;},
    /** Take whatever is in the hand out of the picture; call the result to put it back. */
    inHand(show:boolean){const a=camera.visible,b=ice.visible;if(!show&&held)camera.visible=ice.visible=false;return ()=>{camera.visible=a;ice.visible=b;};},
    /** Shadows of people who are not there. Drawn into the walk map by the stage. */
    passersBy(t:number,x:number){gather();for(const s of strolls){const L=WALK,p=((s.offset+s.speed*t-x+L/2)%L+L)%L-L/2+x;s.mesh.position.set(p,s.lane<-20||s.lane>-5.4?KERB:0,s.lane);s.mesh.rotation.y=s.speed>0?Math.PI/2:-Math.PI/2;const f=Math.floor(((Math.abs(s.speed)*t/s.pace+s.offset)%1+1)%1*8)%8;s.mesh.geometry=frames![s.who][f];}return walkers;},
    update(t:number,dt:number){
      turn+=dt*11;spins.forEach((s,i)=>{pace[i]+=((fansOn[i]?1:0)-pace[i])*Math.min(1,dt*(fansOn[i]?1.1:.55));angle[i]+=dt*11*pace[i];s.rotation.z=-angle[i];});fans.forEach((f,i)=>f.rotation.y=turn*.24+i);
      petted=Math.max(0,petted-dt);cat.scale.set(1,1+.020*Math.sin(t*(petted?3.4:1.55)),1);jolt=Math.max(0,jolt-dt*1.6);uniforms.uJolt.value=jolt;
      pieces.forEach((p,i)=>{const n=i?Math.floor(moves/2):Math.ceil(moves/2),to=ROUTE[i][[0,1,2,1][n%4]],d=p.position.distanceTo(to);if(d>.0005){p.position.lerp(to,Math.min(1,dt*5));p.position.y=Math.min(.018,d*.35);}else p.position.copy(to);});
      const near=nearestX(SIGNX,viewer.x);for(const g of signs)g.position.x=near;
      if(riding>0){riding-=dt;const k=Math.min(1,riding*1.4,(26-riding)*1.4);ride.rotation.set(Math.sin(t*4.6)*.085*k,-.25,Math.sin(t*2.3+.6)*.050*k,'YXZ');ride.position.y=KERB+Math.abs(Math.sin(t*4.6))*.012*k;}
      ring.position.set(29.5+Math.sin(t*.05)*2.2,POOL.surface+.045+Math.sin(t*.9)*.008,-50.9+Math.sin(t*.037+1)*1.1);ring.rotation.set(Math.sin(t*.8)*.02,t*.035,Math.cos(t*.7)*.02);
      uniforms.uBlink.value=(t%1.5)<.78?1:.03;
    },
    /** What is in your hand follows the camera with a little weight. */
    carry(view:THREE.Camera,dt:number,lift:number,bite=0){viewer.copy(view.position);view.getWorldDirection(gaze);if(!held)return;shown=Math.min(1,shown+dt*2.6);const g=held==='camera'?camera:ice,s=1-(1-shown)**3;
      if(held==='camera'){pose.set(.150-.150*lift,-.118-.12*(1-s)+.103*lift,-.32+.06*lift);e.set(.10*(1-lift),Math.PI+.34*(1-lift),.06*(1-lift));}else{pose.set(.165,-.150-.14*(1-s),-.36);e.set(-.12,-.45,.24);const s2=Math.max(.02,1-cut*.94);ice.children.forEach(c=>{if(c!==stick){c.scale.set(1-bite*.10,s2,1-bite*.12);c.visible=cut<.98;}});}
      g.position.copy(pose).applyQuaternion(view.quaternion).add(view.position);g.quaternion.copy(view.quaternion).multiply(q.setFromEuler(e));},
    dispose(){for(const w of wall)if(w){(w.material.uniforms.map.value as THREE.Texture|null)?.dispose();w.material.dispose();w.geometry.dispose();}for(const g of owned)g.dispose();hall.geometry.dispose();dawn.dispose();spill.geometry.dispose();(spill.material as THREE.Material).dispose();},
  };
  life.setDoor(0);return life;
}
export type NapLife=ReturnType<typeof createLife>;
