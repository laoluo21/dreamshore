import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import type {DreamDoor} from './portals.ts';
import {SHARED,SHARED_AT,UPSTAIRS,VOLUMES,VOLUME_NAMES,createUniforms,type Box} from './cable-light.ts';
import {createCableStage,type CableImages} from './cable-stage.ts';
import {Mesher,type Solid} from './cable-kit.ts';
import {definePieces} from './cable-pieces.ts';
import {buildNear} from './cable-near.ts';
import {buildCity} from './cable-city.ts';
import {buildFar} from './cable-far.ts';
import {buildBridges} from './cable-bridge.ts';
import {buildCar,mountCar} from './cable-car.ts';
import {buildStreet} from './cable-street.ts';
import {buildHall} from './cable-hall.ts';
import {buildUpper} from './cable-upper.ts';
import {buildParts,mountParts} from './cable-parts.ts';
import {createPlay} from './cable-play.ts';
import {createLife} from './cable-life.ts';
import {BRIDGE,EXIT,FLOOR,HALL,REAR,ROPE,SHOTS,SHOT_ASPECT,SHOT_TAN,ropeX,ropeY} from './cable-plan.ts';

/** 20 · 微光索道. It is 19:44, and car 12 is on its way across. */
const BASE=(import.meta as {env?:{BASE_URL?:string}}).env?.BASE_URL??'/';
export function buildCable():Mesher{const m=new Mesher();definePieces(m);buildNear(m);buildStreet(m);buildHall(m);buildCity(m);buildFar(m);buildBridges(m);buildUpper(m);buildCar(m);buildParts(m);return m;}
/** Baked light travels as pictures: floor plans side by side, one after another for the six directions. */
async function loadLight(name:string,b:Box,put:(row:Uint32Array,direction:number,y:number,z:number)=>void):Promise<boolean>{
  const image=new Image();image.src=`${BASE}assets/cableway/light-${name}.webp`;try{await image.decode();}catch{return false;}
  const [nx,ny,nz]=b.n,columns=b.columns,canvas=document.createElement('canvas'),w=canvas.width=columns*nx,h=canvas.height=Math.ceil(6*ny/columns)*nz,g=canvas.getContext('2d',{willReadFrequently:true})!;g.drawImage(image,0,0);
  const from=new Uint32Array(g.getImageData(0,0,w,h).data.buffer);canvas.width=canvas.height=1;
  for(let s=0;s<6;s++)for(let y=0;y<ny;y++){const k=s*ny+y,a=Math.floor(k/columns)*nz,c=k%columns*nx;for(let z=0;z<nz;z++)put(from.subarray((a+z)*w+c,(a+z)*w+c+nx),s,y,z);}
  return true;
}
function air(to:Uint32Array,nx:number,ny:number,nz:number){
  const t=new THREE.Data3DTexture(new Uint8Array(to.buffer),nx,ny,nz);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=THREE.NoColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.unpackAlignment=4;t.needsUpdate=true;return t;
}
async function loadVolumes():Promise<(THREE.Data3DTexture|undefined)[]>{
  const large=VOLUME_NAMES.map(async name=>{const b:Box=VOLUMES[name],[nx,ny,nz]=b.n,to=new Uint32Array(nx*ny*nz*6);return await loadLight(name,b,(row,s,y,z)=>to.set(row,((s*nz+z)*ny+y)*nx))?air(to,nx,ny,nz*6):undefined;});
  const small=(['D','E'] as const).map(async t=>{const {size:[X,Y,Z],high}=SHARED[t],to=new Uint32Array(X*Y*Z),done=await Promise.all(UPSTAIRS.filter(n=>SHARED_AT[n][0]===t).map(n=>{const [,ox,oz]=SHARED_AT[n];return loadLight(n,VOLUMES[n],(row,s,y,z)=>to.set(row,((oz+z)*Y+s*high+y)*X+ox));}));return done.every(Boolean)?air(to,X,Y,Z):undefined;});
  return Promise.all([...large,...small]);
}
async function loadImages(phone:boolean):Promise<CableImages>{
  const loader=new THREE.TextureLoader(),load=async(name:string,srgb=false,mip=false)=>{const t=await loader.loadAsync(`${BASE}assets/cableway/${name}.webp`);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;return t;};
  const volumes=loadVolumes();const [albedo,height,macro,signs,sky]=await Promise.all([load('albedo',true),load('height'),load('macro',false,true),load(phone?'signs-half':'signs',false,true),load('sky',false,true)]);
  macro.wrapS=macro.wrapT=THREE.RepeatWrapping;sky.wrapS=THREE.RepeatWrapping;return {albedo,height,macro,signs,sky,volumes:await volumes};
}
export function createCableRoom(scene:THREE.Scene):ThemeRoom{
  const phone=!!scene.userData.appleMobile,uniforms=createUniforms(),made=buildCable(),solids:Solid[]=made.solids.slice(),packs=made.build(),stage=createCableStage(scene,uniforms,packs),car=mountCar(stage,packs,scene),parts=mountParts(stage,packs,scene);
  for(const [i,z] of [-25.55,-30.75].entries())parts('mvFan',i).position.set(.55,HALL.top-.50,z);
  parts('mvPlank').position.set(BRIDGE.x,FLOOR,BRIDGE.z);for(const [k,s] of [['mvRailN',-1],['mvRailS',1]] as const){const g=parts(k);parts('mvPlank').add(g);g.position.set(0,.02,s*(BRIDGE.wide/2-.03));}
  parts('mvWheel').position.set(ropeX(ROPE.from)+ROPE.second/2,ropeY,ROPE.from);parts('mvGate').position.set(REAR.x0+.06,FLOOR,REAR.gate);parts('mvFlap').position.set(REAR.x0,FLOOR,REAR.gate);
  {const g=parts('mvFold');g.position.set(EXIT.x+.055,.02,EXIT.z-EXIT.wide/2);g.rotation.y=-Math.PI/2;parts('mvPole').position.set(2.76,1.395,28.7);}
  scene.background=null;scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;let door:DreamDoor|undefined,clock=0;
  scene.userData.assetsReady=typeof window==='undefined'?Promise.resolve():loadImages(phone).then(images=>stage.setImages(images));
  /* what stands in the way, by stretches of four metres */
  const cells=new Map<number,Solid[]>();for(const s of solids){const r=Math.hypot(s.hx,s.hz)+.6;for(let k=Math.floor((s.z-r)/4);k<=Math.floor((s.z+r)/4);k++){const l=cells.get(k)??[];l.push(s);cells.set(k,l);}}
  const struck=(x:number,z:number,r:number,y0:number,y1:number)=>{for(const s of cells.get(Math.floor(z/4))??[]){if(y1<=s.y0||y0>=s.y1)continue;const c=Math.cos(s.a),q=Math.sin(s.a),dx=x-s.x,dz=z-s.z;if(Math.abs(dx*c-dz*q)<s.hx+r&&Math.abs(dx*q+dz*c)<s.hz+r)return true;}return false;};
  const play=createPlay({uniforms,car,parts,struck}),life=createLife(scene,uniforms,parts,phone),first=SHOTS[0],view=(x:number,y:number,z:number,yaw:number,pitch=0)=>({position:[x,y,z] as [number,number,number],yaw,pitch});
  const room:ThemeRoom={
    id:'cableway',name:'微光索道',english:'THE LAST LIGHT · CAR 12',time:'19:44',
    entry:{position:[first.at[0],first.at[1],first.at[2]],yaw:first.yaw,pitch:first.pitch,fov:66,lens:(aspect,angle)=>{/* upright it is the lens of the pictures; lying down, the same evening seen a little wider */const tall=2*Math.atan(SHOT_TAN*Math.min(1,SHOT_ASPECT/aspect)),wide=2*Math.atan(.665*Math.min(1.1,Math.max(1,1.35/Math.max(aspect,.9)))),k=THREE.MathUtils.smoothstep(aspect,.62,1.05);return (tall*(1-k)+wide*k)*180/Math.PI+(angle-56)*.73;}},
    startViews:{gate:view(1.2,1.7,4.5,-Math.PI/2),shops:view(.55,1.7,14,-2.2,.02),store:view(.9,1.7,17.6,-1.45),noodles:view(.9,1.7,36.6,-.95),kiosk:view(1.1,1.7,-15.5,.25),hall:view(.95,2.65,-23.6,.12,-.02),dock:view(-3.6,2.65,-29.4,1.2),rear:view(-2.6,2.65,41.6,.75),end:view(1.4,1.7,43.6,.35,.03),nook:view(-2.4,1.7,-21.2,.9),stairs:view(1.7,8.68,-34.6,.35,.05),roof:view(-5.1,12.7,-43.9,.62,.02),bridge:view(-14.98,12.7,-46.0,2.9),lookout:view(-17.62,12.7,-18.9,-1.5,-.34),arcade:view(-17.05,12.62,-8.4,3.05)},
    returnDoorX:EXIT.x,returnDoorZ:EXIT.z,returnDoorYaw:-Math.PI/2,
    bounds:{minX:-44,maxX:12,minZ:-60,maxZ:60},colliders:[],
    groundAt:(x,z,previous)=>play.ground(x,z,previous??0)??previous??0,
    blocks:(x,z,r,previous)=>play.blocks(x,z,r,previous??0),
    locationHint:p=>play.hint(p),clockLabel:()=>'19:44',daylight:()=>false,
    keepsake:play.keepsake,props:play.props,seat:play.seat,
    murmurs(){const m=play.murmurs();return m&&{cues:[],cableCues:m.cues,toast:m.toast};},get cableAmbient(){return play.ambient();},footing:(x,y,z)=>play.footing(x,y,z),
    onEnter(){play.begin();stage.remeter();},
    updateViewer(p,dt){play.update(clock,dt,p);},
    update(t){clock=t;uniforms.uTime.value=t;life.update(t,play.puff,door?.progress??0);},
    finishDoor(d){door=d;d.group.visible=false;},
    render(renderer,camera,graphics){stage.render(renderer,camera,graphics);},
    dispose(){life.dispose();stage.dispose();},
  };
  if((import.meta as {env?:{DEV?:boolean}}).env?.DEV&&typeof window!=='undefined'){const put=(z:number)=>{play.line.set(z,z>30?'rear':'front',0);play.keepsake.follow(new THREE.PerspectiveCamera(),1e-6);};(window as unknown as Record<string,unknown>).__cable={stage,uniforms,scene,room,solids,play,life,parts,car:put};}
  return room;
}
