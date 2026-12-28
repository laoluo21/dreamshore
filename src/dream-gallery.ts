import * as THREE from 'three';
import { roomDetails } from './room-directory.ts';
import { ANYWHERE_HOME } from './sunset-entrance.ts';
import { sunsetGroundAt } from './sunset-island.ts';
import { ROOM_DIRECTORY, createDreamDoor, createRotunda, createThresholdPreview, bakeStaticMeshes, doorwayCollision, HALL_RADIUS, HALL_WALL_RADIUS, HALL_CENTER_RADIUS, HALL_DOOR_STEP, type DreamDoor, type HallDestination } from './portals.ts';
import type { ThemeId, ThemeRoom } from './room-kit.ts';

export type LocationId = 'sunset' | 'hall' | ThemeId;
export interface Arrival { scene:THREE.Scene; position:THREE.Vector3; yaw:number; pitch:number; name:string; english:string; time:string; }
const factories:Record<ThemeId,()=>Promise<(scene:THREE.Scene)=>ThemeRoom>>={
  'after-school':()=>import('./after-school-room.ts').then(m=>m.createAfterSchoolRoom),
  'last-train':()=>import('./last-train-room.ts').then(m=>m.createLastTrainRoom),
  'millennium-town':()=>import('./town-room.ts').then(m=>m.createTownRoom),
  'nap-town':()=>import('./nap-room.ts').then(m=>m.createNapRoom),
  'skylight-pool':()=>import('./pool-room.ts').then(m=>m.createPoolRoom),
  'tidal-eye':()=>import('./tide-room.ts').then(m=>m.createTideRoom),
  mistworks:()=>import('./mist-room.ts').then(m=>m.createMistRoom),
  cableway:()=>import('./cable-room.ts').then(m=>m.createCableRoom),
  'roche-limit':()=>import('./roche-room.ts').then(m=>m.createRocheRoom),
  autumn:()=>import('./autumn-room.ts').then(m=>m.createAutumnRoom),
  velvet:()=>import('./velvet-room.ts').then(m=>m.createVelvetRoom),
  nocturne:()=>import('./nocturne-room.ts').then(m=>m.createNocturneRoom),
  lagoon:()=>import('./lagoon-room.ts').then(m=>m.createLagoonRoom),
  horizon:()=>import('./horizon-room.ts').then(m=>m.createHorizonRoom),
  azure:()=>import('./azure-room.ts').then(m=>m.createAzureRoom),
  online:()=>import('./online-room.ts').then(m=>m.createOnlineRoom),
  school:()=>import('./school-room.ts').then(m=>m.createSchoolRoom),
  courtyard:()=>import('./courtyard-room.ts').then(m=>m.createCourtyardRoom),
  aqua:()=>import('./aqua-suite.ts').then(m=>m.loadAquaRoomFactory()),
};
const factoryPromises=new Map<ThemeId,ReturnType<(typeof factories)[ThemeId]>>();
function loadFactory(id:ThemeId){let promise=factoryPromises.get(id);if(!promise){promise=factories[id]().catch(error=>{factoryPromises.delete(id);throw error;});factoryPromises.set(id,promise);}return promise;}
function lightHall(scene:THREE.Scene) {
  const hemi=new THREE.HemisphereLight('#d7eaff','#a5ab91',1.1);
  const sun=new THREE.DirectionalLight('#fff4db',1.9);
  sun.position.set(-9,17,-22);
  const fill=new THREE.DirectionalLight('#eaf5ff',.25);
  fill.position.set(5,4,6);
  scene.add(hemi,sun,fill);
}

/** A bounded last-room cache avoids rebuilding the room when stepping back from the hall. */
export class DreamGallery {
  location:LocationId='sunset'; scene:THREE.Scene; theme:ThemeRoom|null=null;
  lastTravelCacheHit=false;
  readonly hallScene=new THREE.Scene(); readonly hall:ReturnType<typeof createRotunda>;
  private themeScene:THREE.Scene|null=null; private themeDoor:DreamDoor|null=null;
  private cache=new Map<ThemeId,{scene:THREE.Scene;theme:ThemeRoom;door:DreamDoor}>();
  private cacheLimit:number;
  private appleMobile:boolean;
  private sunset:THREE.Scene; private sunsetColliders:THREE.Box3[]; private originalDoor?:DreamDoor;
  get sunsetDoor(){if(!this.originalDoor)throw new Error("Sunset entrance is not loaded");return this.originalDoor;}
  setSunsetEntrance(colliders:THREE.Box3[],door:DreamDoor){this.sunsetColliders=colliders;this.originalDoor=door;}
  constructor(sunset:THREE.Scene,sunsetColliders:THREE.Box3[],sunsetDoor:DreamDoor|undefined,cacheLimit=0,appleMobile=false) {
    this.appleMobile=appleMobile;
    this.cacheLimit=appleMobile?0:Math.max(0,Math.min(1,cacheLimit));
    this.sunset=sunset;this.sunsetColliders=sunsetColliders;this.originalDoor=sunsetDoor;
    this.scene=sunset;this.hall=createRotunda(this.hallScene);lightHall(this.hallScene);
    for(const r of ROOM_DIRECTORY)createThresholdPreview(this.hallScene,this.hall.doors.get(r.id)!,r.color,false);
    bakeStaticMeshes(this.hallScene);
    if(!sunsetDoor){this.location="hall";this.scene=this.hallScene;}
  }
  get name(){return this.location==='sunset'?'落日未眠':this.location==='hall'?'梦境圆厅':this.theme?.name??'';}
  get doors():DreamDoor[]{return this.location==='sunset'?[this.sunsetDoor]:this.location==='hall'?[...this.hall.doors.values()]:this.themeDoor?[this.themeDoor]:[];}
  update(time:number,dt:number,animateScenery=true){
    if(this.location==='hall')this.hall.update(dt);else{this.doors.forEach(d=>d.update(dt));if(animateScenery)this.theme?.update(time);}
    for(const door of this.doors){const preview=door.group.userData.preview as THREE.Group|undefined;if(preview)preview.visible=door.progress>.015;}
  }
  prefetch(id:ThemeId){void loadFactory(id).catch(()=>{});}
  get openingHallDoor():DreamDoor|null {
    if(this.location==='hall'){
      for(const door of this.hall.doors.values())if(door.opened)return door;
    }
    return null;
  }
  openHallDoor(id:HallDestination){
    if(this.location!=='hall'||this.openingHallDoor)return;
    this.hall.doors.get(id)!.opened=true;
    if(id!=='sunset')this.prefetch(id);
  }
  cancelHallEntry(){
    const door=this.openingHallDoor;
    if(door)door.opened=false;
  }
  atHallCenter(position:THREE.Vector3) {
    return this.location==='hall' && Math.hypot(position.x,position.z)<=HALL_CENTER_RADIUS;
  }
  nearbyDoor(position:THREE.Vector3,forward:THREE.Vector3) {
    if(this.atHallCenter(position)){
      const length=Math.hypot(forward.x,forward.z);
      if(length<.78)return null;
      let best:DreamDoor|null=null, alignment=Math.cos(HALL_DOOR_STEP*.42);
      for(const door of this.hall.doors.values()){
        const dx=door.center.x-position.x,dz=door.center.z-position.z;
        const dot=(dx*forward.x+dz*forward.z)/(Math.hypot(dx,dz)*length);
        if(dot>alignment){alignment=dot;best=door;}
      }
      return best;
    }
    let nearest:DreamDoor|null=null, distance=2.6;
    for(const door of this.doors){if(Math.abs(door.center.y-position.y)>2.5)continue;const toward=door.center.clone().sub(position);toward.y=0;const d=toward.length();if(d<distance&&(d<.85||forward.dot(toward.normalize())>.32)){nearest=door;distance=d;}}
    if(nearest?.destination && nearest.destination!=='sunset')this.prefetch(nearest.destination);
    return nearest;
  }
  doorLabel(door:DreamDoor,fromCenter=false){
    if(fromCenter)return '进入 · '+door.group.name.replace(/^Door (\d+) · /,'$1 ');
    return door.opened?'关门':this.location==='hall'?'开门进入 · '+door.group.name.split(' · ')[1]:'开门 · 返回梦境圆厅';
  }
  collides(x:number,z:number,radius=.23,previousFloor?:number){
    if(this.location==='sunset'&&previousFloor!==undefined){
      const floor=sunsetGroundAt(x,z,previousFloor,radius);
      if(floor===null)return true;
      const upper=previousFloor>-.5;
      // Only the central window opening connects the lounge to its terrace.
      if(upper&&z< -4.1&&z> -5.4&&Math.abs(x)>1.15-radius&&x<5.8)return true;
      if(!upper||z < -4.42||x>5.55)return false;
    }
    if(this.location==='hall') {
      const r=Math.hypot(x,z);
      if(r < HALL_RADIUS-.22-radius)return false;
      for(const door of this.hall.doors.values()){
        const dx=x-door.center.x,dz=z-door.center.z;
        const depth=dx*door.normal.x+dz*door.normal.z;
        const across=dx*door.normal.z-dz*door.normal.x;
        if(depth<.5+radius && Math.abs(across)<1.065+radius){
          if(Math.abs(across)>.97-radius || depth < -.82+radius)return true;
          return doorwayCollision(door,x,z,radius);
        }
      }
      return r>HALL_WALL_RADIUS-.10-radius;
    }
    const center=this.location==='sunset'?this.sunsetDoor.center.x:(this.themeDoor?.center.x??0);
    const bounds=this.theme?.bounds??{minX:-5.55,maxX:5.55,minZ:-4.42,maxZ:5.48};
    const inDoorway=Math.abs(x-center)<.76 || (this.location==='sunset' && Math.abs(x-ANYWHERE_HOME.x)<.86);
    // Leave one full walking substep (.12 m) beyond the portal plane before the wall.
    const maxZ=z>bounds.maxZ && inDoorway ? (this.location==='sunset' ? ANYWHERE_HOME.z+.14 : 6.75) : bounds.maxZ;
    if(x < bounds.minX || x>bounds.maxX || z < bounds.minZ || z>maxZ)return true;
    if(this.doors.some(d=>doorwayCollision(d,x,z,radius)))return true;
    if(previousFloor!==undefined && this.theme?.groundAt && Math.abs(this.theme.groundAt(x,z,previousFloor)-previousFloor)>.29)return true;
    if(this.theme?.blocks?.(x,z,radius,previousFloor))return true;
    return (this.location==='sunset'?this.sunsetColliders:this.theme?.colliders??[]).some(b=>x+radius>b.min.x&&x-radius<b.max.x&&z+radius>b.min.z&&z-radius<b.max.z);
  }
  passage(position:THREE.Vector3):LocationId|null {
    if(this.location==='sunset'){
      const door=this.sunsetDoor;
      return position.y>0 && door.progress>.84 && position.z>door.center.z-.12 && Math.abs(position.x-door.center.x)<.76 ? 'hall' : null;
    }
    if(this.location==='hall'){
      const door=this.openingHallDoor;
      return door && door.progress>=.84 ? door.destination! : null;
    }
    const door=this.themeDoor!;
    const dx=position.x-door.center.x,dz=position.z-door.center.z;
    const depth=dx*door.normal.x+dz*door.normal.z;
    const across=dx*door.normal.z-dz*door.normal.x;
    return door.progress>.84 && depth<-.26 && (this.location!=='courtyard' || position.z<7.3)
      && Math.abs(across)<.78?'hall':null;
  }
  async travel(destination:LocationId):Promise<Arrival>{
    this.lastTravelCacheHit=false;
    // Create before discarding the current scene: a load error leaves the player where they were.
    let nextScene:THREE.Scene, nextTheme:ThemeRoom|null=null,nextDoor:DreamDoor|null=null;
    if(destination==='sunset')nextScene=this.sunset;
    else if(destination==='hall')nextScene=this.hallScene;
    else {
      const cached=this.cache.get(destination);
      if(cached){
        nextScene=cached.scene;nextTheme=cached.theme;nextDoor=cached.door;
        this.cache.delete(destination);this.lastTravelCacheHit=true;
        nextTheme.keepsake?.reset();
        nextDoor.opened=false;nextDoor.progress=0;nextDoor.update(0);
      }
      else{
        nextScene=new THREE.Scene();
        nextScene.userData.appleMobile=this.appleMobile;
        try{
          const build=await loadFactory(destination);
          nextTheme=build(nextScene);
          if(nextTheme.dispose)nextScene.userData.disposeTheme=nextTheme.dispose;
          await nextScene.userData.assetsReady;
          nextTheme.keepsake?.reset();
          nextDoor=createDreamDoor(nextScene,nextTheme.returnDoorX??0,nextTheme.returnDoorZ??6.08,nextTheme.returnDoorYaw??Math.PI,'↩','梦境圆厅',roomDetails(destination).color,undefined,destination==='after-school');
          if(nextTheme.finishDoor)nextTheme.finishDoor(nextDoor);else createThresholdPreview(nextScene,nextDoor);
        }catch(error){disposeRoom(nextScene);throw error;}
      }
      if(this.cacheLimit>0)this.cache.set(destination,{scene:nextScene,theme:nextTheme!,door:nextDoor!});
    }
    const previous=this.themeScene;
    this.location=destination;this.scene=nextScene;this.theme=nextTheme;this.themeScene=nextTheme?nextScene:null;this.themeDoor=nextDoor;
    if(this.cacheLimit===0){if(previous&&previous!==nextScene)disposeRoom(previous);}
    else while(this.cache.size>this.cacheLimit){const [id,retired]=this.cache.entries().next().value!;this.cache.delete(id);disposeRoom(retired.scene);}
    if(destination==='sunset') {
      this.sunsetDoor.opened=false;this.sunsetDoor.progress=0;this.sunsetDoor.update(0);
      return {scene:nextScene,position:new THREE.Vector3(-1.95,1.95,4.15),yaw:-.045,pitch:-.025,name:'落日未眠',english:roomDetails('sunset').number+' / THE SUNSET ROOM',time:'18:43'};
    }
    if(destination==='hall') {
      this.hall.doors.forEach(d=>{d.opened=false;d.progress=0;d.update(0);});
      return {scene:nextScene,position:new THREE.Vector3(0,1.7,0),yaw:0,pitch:0,name:'梦境圆厅',english:'THE DREAM ROTUNDA',time:'∞'};
    }
    nextTheme!.onEnter?.();
    const entry=nextTheme!.entry;
    if(entry){
      return {scene:nextScene,position:new THREE.Vector3(...entry.position),yaw:entry.yaw,pitch:entry.pitch,
        name:nextTheme!.name,english:roomDetails(destination).number+' / '+nextTheme!.english,time:nextTheme!.time};
    }
    if(destination==='aqua') {
      return {scene:nextScene,position:new THREE.Vector3(-.178,1.55,2.70),yaw:.022,pitch:-.070,name:nextTheme!.name,english:`${roomDetails(destination).number} / ${nextTheme!.english}`,time:nextTheme!.time};
    }
    return {scene:nextScene,position:new THREE.Vector3(0,1.7,destination==='school'?5.16:4.55),yaw:0,pitch:destination==='online'?-.115:destination==='school'?.126:.03,name:nextTheme!.name,english:`${roomDetails(destination).number} / ${nextTheme!.english}`,time:nextTheme!.time};
  }
}
function disposeRoom(scene:THREE.Scene){
  scene.userData.disposeTheme?.();delete scene.userData.disposeTheme;
  const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>(),textures=new Set<THREE.Texture>();
  for(const surface of scene.userData.distantSurfaces??[]){geometries.add(surface.geometry);geometries.add(surface.fullGeometry);materials.add(surface.full);materials.add(surface.simple);}
  for(const material of scene.userData.glassMaterials??[])materials.add(material);
  if(scene.userData.environmentTexture instanceof THREE.Texture)textures.add(scene.userData.environmentTexture);
  if(scene.environment instanceof THREE.Texture&&!scene.environment.userData.sharedLighting)textures.add(scene.environment);
  if(scene.userData.aquaProbe&&typeof scene.userData.aquaProbe.dispose==='function'){scene.userData.aquaProbe.dispose();scene.userData.aquaProbe=null;}
  scene.environment=null;
  scene.traverse(object=>{
    if(object instanceof THREE.InstancedMesh)object.dispose();
    if(object instanceof THREE.Light&&'shadow'in object)(object.shadow as THREE.LightShadow|undefined)?.dispose();
  });
  scene.traverse(o=>{if(o instanceof THREE.Mesh||o instanceof THREE.Sprite||o instanceof THREE.Line||o instanceof THREE.Points){if('geometry'in o)geometries.add(o.geometry);(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));}});
  materials.forEach(m=>{Object.values(m).forEach(v=>{if(v instanceof THREE.Texture)textures.add(v);});if(m instanceof THREE.ShaderMaterial)Object.values(m.uniforms).forEach(u=>{if(u.value instanceof THREE.Texture)textures.add(u.value);});m.dispose();});
  geometries.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());scene.clear();scene.userData.distantSurfaces=[];scene.userData.gpuTimes=[];scene.userData.glassMaterials?.clear();
}
