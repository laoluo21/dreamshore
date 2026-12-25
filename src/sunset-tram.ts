import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { cityShore } from './sunset-city-layout.ts';
import { CITY_WALK_FLOOR } from './sunset-city-navigation.ts';

export const TRAM_STOPS = [
  { x: -95, name: '老港码头' }, { x: 20, name: '金融广场' },
  { x: 177, name: '游艇港' }, { x: 230, name: '桥头公园' },
];
const ORDER = [0, 1, 2, 3, 2, 1];
const DWELL = 16, TRAVEL = 40, LEG = DWELL + TRAVEL;
export function tramState(time: number) {
  const phase = ((time % (LEG * ORDER.length)) + LEG * ORDER.length) % (LEG * ORDER.length);
  const leg = Math.floor(phase / LEG), local = phase % LEG;
  const dock = ORDER[leg], next = ORDER[(leg + 1) % ORDER.length];
  const progress = THREE.MathUtils.clamp((local - DWELL) / TRAVEL, 0, 1);
  const eased = progress * progress * (3 - 2 * progress);
  return { docked: local < DWELL, dock, next, returning: next < dock, progress, remaining: local < DWELL ? DWELL - local : LEG - local, x: THREE.MathUtils.lerp(TRAM_STOPS[dock].x, TRAM_STOPS[next].x, eased) };
}
/** The shop opens its lights just after each arrival at Financial Plaza. */
export function plazaShopLight(time: number) {
  const state = tramState(time);
  if (state.dock !== 1) return 0;
  if (state.docked) return THREE.MathUtils.smoothstep(DWELL-state.remaining,1.5,5);
  return 1-THREE.MathUtils.smoothstep(state.progress*TRAVEL,3,13);
}
export function tramPoint(x: number) { return new THREE.Vector3(x, CITY_WALK_FLOOR + .55, cityShore(x) - 18); }

export function createCoastalTram(scene: THREE.Scene) {
  const infrastructure = new THREE.Group(); infrastructure.name = 'Sunset island · coastal tramway'; scene.add(infrastructure);
  const track = new CityMesh(), carriage = new CityMesh(), glow = new CityMesh();
  for (let x = -103; x < 238; x += 1) {
    const a = tramPoint(x), b = tramPoint(x + 1);
    for (const side of [-1,1]) track.beam(new THREE.Vector3(a.x,CITY_WALK_FLOOR+.06,a.z+side*.75),new THREE.Vector3(b.x,CITY_WALK_FLOOR+.06,b.z+side*.75),.09,0x8e8898);
    if(x%2===0) track.box(x,CITY_WALK_FLOOR+.02,a.z,.18,.08,2.3,0x776878);
  }
  for(const stop of TRAM_STOPS){
    const p=tramPoint(stop.x);
    track.box(p.x,CITY_WALK_FLOOR+.12,p.z+3.4,13,.24,3.2,0xb5a19c);
    for(const dx of [-5,5])track.box(p.x+dx,CITY_WALK_FLOOR+1.65,p.z+4.3,.12,3.3,.12,0x81768b);
    track.box(p.x,CITY_WALK_FLOOR+3.3,p.z+3.8,12,.18,2.4,0xada0aa);
    glow.box(p.x,CITY_WALK_FLOOR+3.18,p.z+3.8,8,.05,.15,0xe3bb8a);
  }
  infrastructure.add(track.mesh('Tram · rails and four platforms',cityMaterial()));
  infrastructure.add(glow.mesh('Tram · station lights',cityMaterial(true)));
  const root = new THREE.Group(); root.name = 'Sunset island · coastal tram'; scene.add(root);
  carriage.box(0,-.25,0,9,.5,2.8,0x6d8d8e);
  carriage.box(0,.02,0,8.8,.08,2.7,0xa58c7d);
  carriage.box(0,2.8,0,9.2,.2,3,0xc4b4a7);
  for(const x of [-4.3,4.3])carriage.box(x,1.3,0,.18,2.6,2.8,0x739494);
  for(const side of [-1,1]){
    for(const x of [-3,-1.5,1.5,3])carriage.box(x,1.4,side*1.3,.08,2.8,.08,0xbdafad);
    for(const x of [-2.7,2.7])carriage.box(x,.6,side*1.3,3.1,1.2,.1,0x739494);
  }
  for(const x of [-2.6,2.6]){
    carriage.box(x,.5,-.75,2.6,.15,.6,0x8e7386);
    carriage.box(x,.9,-1.05,2.6,.8,.12,0x8e7386);
    for(const z of [-1.2,1.2])carriage.add(new THREE.CylinderGeometry(.32,.32,.14,12).rotateX(Math.PI/2).translate(x,-.3,z),0x3e3c4b);
  }
  for(const side of [-1,1]){
    for(const x of [-2.7,2.7])carriage.box(x,2.62,side*1.33,3.04,.13,.06,0xe5b98a);
  }
  root.add(carriage.mesh('Tram · carriage and seats',cityMaterial(),true));
  const panes = new CityMesh();
  for(const side of [-1,1])for(const x of [-2.7,2.7])panes.box(x,1.95,side*1.32,3,1.4,.035,0xffd69e);
  const glass=new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.49,depthWrite:false,roughness:.32,emissive:0xffbf80,emissiveIntensity:.85});glass.userData.preserveShading=true;
  root.add(panes.mesh('Tram · glazing',glass,true));
  const local=new THREE.Vector3();
  let state=tramState(0);
  function update(time:number){
    state=tramState(time);root.position.copy(tramPoint(state.x));
    root.rotation.y=-Math.atan2(cityShore(state.x+.1)-cityShore(state.x-.1),.2);
    root.updateMatrixWorld(true);
  }
  update(0);
  return {
    root,update,state:()=>state,
    boardingPoint:()=>root.localToWorld(new THREE.Vector3(0,0,.55)),
    shorePoint:()=>new THREE.Vector3(TRAM_STOPS[state.dock].x,CITY_WALK_FLOOR+.24,cityShore(TRAM_STOPS[state.dock].x)-14.6),
    canWalk(x:number,z:number){local.set(x,root.position.y,z);root.worldToLocal(local);return Math.abs(local.x)<3.95&&Math.abs(local.z)<1.05&&!(Math.abs(local.x)>1.15&&local.z<-.3);},
  };
}
