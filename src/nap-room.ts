import * as THREE from 'three';
import type {ThemeRoom} from './room-kit.ts';
import type {DreamDoor} from './portals.ts';
import {VOLUME,createUniforms} from './nap-light.ts';
import {createNapStage,type NapImages} from './nap-stage.ts';
import {buildTown} from './nap-town.ts';
import {createLife} from './nap-life.ts';
import {createPlay} from './nap-play.ts';
import {HALF,PERIOD,groundAt,hintAt,openGround,wrapX} from './nap-plan.ts';

/** 15 · 午安镇. 23 July 2002, Great Heat, a Tuesday, 14:17. Everybody is asleep. */
const BASE=(import.meta as {env?:{BASE_URL?:string}}).env?.BASE_URL??'/';
/** The baked light travels as one picture: 132 floor plans, twelve to a row. */
async function loadVolume():Promise<THREE.Data3DTexture>{
  const {nx,ny,nz,columns}=VOLUME,image=new Image();image.src=`${BASE}assets/nap-town/light.webp`;await image.decode();
  const canvas=document.createElement('canvas'),w=canvas.width=columns*nx,h=canvas.height=Math.ceil(6*ny/columns)*nz,g=canvas.getContext('2d',{willReadFrequently:true})!;g.drawImage(image,0,0);
  const from=new Uint32Array(g.getImageData(0,0,w,h).data.buffer),to=new Uint32Array(nx*ny*nz*6);canvas.width=canvas.height=1;
  for(let s=0;s<6;s++)for(let y=0;y<ny;y++){const k=s*ny+y,a=Math.floor(k/columns)*nz,b=k%columns*nx;for(let z=0;z<nz;z++)to.set(from.subarray((a+z)*w+b,(a+z)*w+b+nx),((s*nz+z)*ny+y)*nx);}
  const t=new THREE.Data3DTexture(new Uint8Array(to.buffer),nx,ny,nz*6);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;t.colorSpace=THREE.NoColorSpace;t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.wrapT=t.wrapR=THREE.ClampToEdgeWrapping;t.generateMipmaps=false;t.unpackAlignment=4;t.needsUpdate=true;return t;
}
async function loadImages(phone:boolean):Promise<NapImages>{
  const loader=new THREE.TextureLoader(),load=async(name:string,srgb=false,mip=false)=>{const t=await loader.loadAsync(`${BASE}assets/nap-town/${name}.webp`);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=mip;t.minFilter=mip?THREE.LinearMipmapLinearFilter:THREE.LinearFilter;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t;};
  const light=loadVolume();const [albedo,height,macro,signs,foliage,sky]=await Promise.all([load('albedo',true),load('height'),load('macro',false,true),load(phone?'signs-half':'signs',false,true),load('foliage'),load(phone?'sky-half':'sky')]);
  macro.wrapS=macro.wrapT=THREE.RepeatWrapping;return {albedo,height,macro,signs,foliage,sky,volume:await light};
}
export function createNapRoom(scene:THREE.Scene):ThemeRoom{
  const phone=!!scene.userData.appleMobile,uniforms=createUniforms(),town=buildTown(),solids=town.solids.slice(),packs=town.build(),stage=createNapStage(scene,uniforms,packs),life=createLife(scene,stage,uniforms,phone);
  scene.background=null;scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;let clock=0,casting=false,door:DreamDoor|undefined;
  const cells=new Map<number,typeof solids>();for(const s of solids)for(let k=Math.floor((s.x0-.5)/4);k<=Math.floor((s.x1+.5)/4);k++){const q=((k%52)+52)%52,l=cells.get(q)??[];l.push(s);cells.set(q,l);}
  const struck=(x:number,y0:number,y1:number,z:number,r:number)=>{const w=wrapX(x);for(const s of cells.get(((Math.floor(w/4)%52)+52)%52)??[]){const c=s.x0+Math.round((w-(s.x0+s.x1)/2)/PERIOD)*PERIOD,d=c+(s.x1-s.x0);if(w+r>c&&w-r<d&&z+r>s.z0&&z-r<s.z1&&y1>s.y0&&y0<s.y1)return true;}return false;};
  const play=createPlay({stage,life,uniforms,phone,blocked:(x,z,y)=>struck(x,y-.05,y+.05,z,0)});
  const loaded=typeof window==='undefined'?Promise.resolve():loadImages(phone).then(images=>stage.setImages(images));
  scene.userData.assetsReady=loaded;
  const room:ThemeRoom={
    id:'nap-town',name:'午安镇',english:'THE TOWN IS NAPPING · 2002',time:'14:17',
    entry:{position:[0,1.86,4.4],yaw:0,pitch:.02,fov:62},
    startViews:{street:{position:[-3,1.75,-11],yaw:Math.PI/2,pitch:.03},door:{position:[0,1.86,4.6],yaw:Math.PI,pitch:0},end:{position:[-98,1.75,-11],yaw:Math.PI/2,pitch:.05},
      photo:{position:[-8.75,2.0,-27.1],yaw:-1.22,pitch:-.46},cold:{position:[-1.3,1.92,-25.8],yaw:.62,pitch:-.14},repair:{position:[11.6,1.96,-28.9],yaw:0,pitch:-.16},
      market:{position:[46,1.86,3.4],yaw:Math.PI,pitch:-.02},pool:{position:[13,2.0,-50],yaw:-Math.PI/2,pitch:-.12},court:{position:[-76.9,1.75,-48.6],yaw:-1.0,pitch:-.35},bridge:{position:[-50,6.1,-12.4],yaw:-Math.PI/2,pitch:-.06}},
    returnDoorX:0,returnDoorZ:6.08,
    bounds:{minX:-HALF-6,maxX:HALF+6,minZ:-66,maxZ:36},colliders:[],
    groundAt:(x,z,previous)=>groundAt(x,z,previous),
    blocks(x,z,r,previous){
      const y=previous??0;return !openGround(x,z,r)||struck(x,y+.2,y+1.75,z,r);
    },
    locationHint:p=>hintAt(p.x,p.y-1.7,p.z,play.lap),
    keepsake:play.keepsake,props:play.props,handheld:play.handheld,murmurs:play.murmurs,seat:play.seat,
    clockLabel:play.clock,daylight:()=>false,get napAmbient(){return play.ambient();},
    updateViewer(p,dt){if(p.x>HALF){p.x-=PERIOD;play.cross(1);}else if(p.x<-HALF){p.x+=PERIOD;play.cross(-1);}play.update(clock,dt,p);},
    update(t){const dt=Math.min(.1,Math.max(0,t-clock));clock=t;uniforms.uTime.value=clock;if(door)life.setDoor(door.progress);life.update(t,dt);},
    finishDoor(d){door=d;d.group.visible=false;},
    render(renderer,camera,graphics){
      if(play.walking>.004){casting=true;const x=camera.position.x;stage.cast(renderer,life.passersBy(clock,x),x,-12.5,64,48,play.walking,2.3);}else if(casting){casting=false;stage.cast(renderer,undefined);}
      stage.render(renderer,camera,graphics);play.snap.work(renderer,camera,graphics);
    },
    dispose(){play.dispose();life.dispose();stage.dispose();},
  };
  if((import.meta as {env?:{DEV?:boolean}}).env?.DEV&&typeof window!=='undefined')(window as unknown as Record<string,unknown>).__nap={stage,uniforms,scene,room,life,play,setLap:play.setLap};
  if(typeof location!=='undefined'){const lap=Number(new URLSearchParams(location.search).get('loop'));if(lap)play.setLap(lap);}
  return room;
}
