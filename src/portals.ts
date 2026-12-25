import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ROOM_DIRECTORY, type HallDestination } from './room-directory.ts';
export { ROOM_DIRECTORY, type HallDestination };

export const HALL_RADIUS = 26;
export const HALL_CENTER_RADIUS = 1.45;
export const HALL_DOOR_STEP = .119;
function doorBearing(index:number){
  return (index-(ROOM_DIRECTORY.length-1)/2)*HALL_DOOR_STEP;
}

// Frame the outer nameplates, including their width, with space at both edges.
export function frameHall(camera:THREE.PerspectiveCamera,width:number,height:number,fov=camera.fov){
  const aspect=width/height, edge=doorBearing(ROOM_DIRECTORY.length-1);
  const halfWidth=HALL_RADIUS*Math.sin(edge)+1.30*Math.cos(edge);
  const depth=HALL_RADIUS*Math.cos(edge)-1.30*Math.sin(edge)-.2;
  // Keep the entire arc framed. Limit the crop on wide displays
  // so both their lintels and thresholds stay clear of the interface.
  const required=Math.max(4.96,halfWidth/(.87*aspect));
  const retreat=THREE.MathUtils.clamp(required/Math.tan(THREE.MathUtils.degToRad(fov/2))-depth,0,HALL_RADIUS-2);
  camera.position.set(0,2.1,retreat);
  camera.rotation.set(0,0,0,'YXZ');
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(required/(depth+retreat)));
  const horizon=aspect<1 && width<=650?.323:height<=560?.354:.387;
  camera.setViewOffset(width,height,0,height*(.5-horizon),width,height);
  camera.updateMatrixWorld();
}
const FRAME_HALF_WIDTH = 1.065;
export const HALL_WALL_RADIUS = Math.hypot(HALL_RADIUS,FRAME_HALF_WIDTH);
export interface DreamDoor {
  group: THREE.Group; center: THREE.Vector3; normal: THREE.Vector3;
  destination?: HallDestination; opened: boolean; progress: number; toggle(): void; update(dt:number):void;
}
/** Hinge and collision state share one progress, so nobody can walk through a shut leaf. */
export function createDreamDoor(parent:THREE.Object3D, x:number,z:number,rotation:number,number:string,name:string,accent:string, artwork?:THREE.Material, laneGate=false):DreamDoor {
  const group=new THREE.Group();group.position.set(x,0,z);group.rotation.y=rotation;group.name=`Door ${number} · ${name}`;parent.add(group);
  const pearl=new THREE.MeshStandardMaterial({color:laneGate?'#49605b':'#dededb',roughness:.3,metalness:.18});
  const trim=new THREE.MeshStandardMaterial({color:laneGate?'#a28860':'#c0d3d5',metalness:.8,roughness:.2});
  const enamel=artwork?new THREE.MeshStandardMaterial({color:new THREE.Color(accent).lerp(new THREE.Color('#234947'),.80),roughness:.44,metalness:.17}):pearl;
  const panel=new THREE.MeshStandardMaterial({color:laneGate?'#2f443f':'#4b6671',roughness:.3,metalness:.23});
  const light=new THREE.MeshBasicMaterial({color:laneGate?'#70755f':accent});
  function b(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material,p:THREE.Object3D=group){const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.065,w*.4,h*.4,d*.4)),mat);o.position.set(x,y,z);p.add(o);return o;}
  for(const side of [-1,1]) {b(.13,3.68,.27,side*1.065,1.84,0,pearl);b(.018,3.48,.018,side*.985,1.78,.145,light);}
  b(2.26,.14,.27,0,3.63,0,pearl);b(2.04,.018,.025,0,.04,.1,light);
  const hinge=new THREE.Group();hinge.position.set(-.96,0,0);group.add(hinge);
  b(1.92,3.5,.1,.96,1.77,0,panel,hinge);b(1.72,3.28,.025,.96,1.77,.064,enamel,hinge);
  for(const side of [-1,1]){b(.018,2.65,.018,.2,1.78,side*.08,trim,hinge);b(.045,.42,.08,1.68,1.23,side*.1,trim,hinge);b(1.56,.018,.018,.96,.24,side*.08,light,hinge);}
  if(laneGate){
    // A painted iron wicket with a little enamel destination plate. Preserve
    // the hinge and clearance used by the other gallery doors.
    for(let i=0;i<8;i++)b(.019,3.11,.022,.278+i*.194,1.78,.088,panel,hinge);
    for(const y of [.29,1.42,2.57,3.24])b(1.65,.064,.046,.96,y,.095,panel,hinge);
    b(.108,.38,.032,1.659,1.17,.121,trim,hinge);
    b(.21,.036,.068,1.605,1.235,.159,trim,hinge);
    b(1.11,.344,.058,.96,1.982,.12,trim,hinge);
  }
  const c=document.createElement('canvas');c.width=512;c.height=artwork||laneGate?128:512;
  const ctx=c.getContext('2d')!;
  if(artwork){
    ctx.fillStyle='#26423f';ctx.fillRect(0,0,512,128);
    ctx.fillStyle='#e4c49b';ctx.font='54px Georgia, serif';ctx.textBaseline='middle';ctx.fillText(number,20,65);
    ctx.fillRect(101,30,2,68);ctx.fillStyle='#fff1d8';ctx.textAlign='center';
    ctx.font='500 51px "PingFang SC", sans-serif';ctx.fillText(name,305,64,366);
  } else if(laneGate){
    ctx.fillStyle='#25453f';ctx.fillRect(0,0,512,128);ctx.fillStyle=ctx.strokeStyle='#f1dfb4';
    ctx.lineWidth=4;ctx.strokeRect(7,7,498,114);
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 62px "Songti SC",serif';
    ctx.fillText(number+'　'+name,256,68,441);
  } else {
    ctx.fillStyle='#e7edeb';ctx.fillRect(0,0,512,512);ctx.textAlign='center';ctx.fillStyle='#4b6471';
    ctx.font='112px serif';ctx.fillText(number,256,198);ctx.font='36px sans-serif';ctx.fillText(name,256,285);
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const labelMat=new THREE.MeshBasicMaterial({map,toneMapped:false});
  if(artwork){
    b(2.55,.59,.13,0,3.93,-.02,trim);
    const nameplate=new THREE.Mesh(new THREE.PlaneGeometry(2.46,.52),labelMat);
    nameplate.position.set(0,3.93,.055);group.add(nameplate);
    b(1.58,1.06,.046,.96,2.18,.093,trim,hinge);
    const print=new THREE.Mesh(new THREE.PlaneGeometry(1.49,.94),artwork);
    print.position.set(.96,2.18,.12);hinge.add(print);
    for(const y of [.46,1.43])b(1.28,.016,.022,.96,y,.092,trim,hinge);
    for(const offset of [-.64,.64])b(.016,.97,.022,.96+offset,.945,.092,trim,hinge);
  }else if(laneGate){
    const label=new THREE.Mesh(new THREE.PlaneGeometry(1.04,.282),labelMat);
    label.position.set(.96,1.982,.151);hinge.add(label);
  }else for(const side of [-1,1]){
    const label=new THREE.Mesh(new THREE.PlaneGeometry(1.38,1.38),labelMat);
    label.position.set(.96,2.35,side*.082);if(side<0)label.rotation.y=Math.PI;hinge.add(label);
  }
  bakeStaticMeshes(hinge);
  hinge.traverse(o => { o.userData.dynamic = true; });
  const door:DreamDoor={group,center:new THREE.Vector3(x,1.6,z),normal:new THREE.Vector3(Math.sin(rotation),0,Math.cos(rotation)),opened:false,progress:0,toggle(){door.opened=!door.opened;},update(dt){const target=door.opened?1:0;door.progress=THREE.MathUtils.damp(door.progress,target,9,dt);hinge.rotation.y=-door.progress*Math.PI*.52;}};
  return door;
}

export function createRotunda(scene:THREE.Scene) {
  const root=new THREE.Group();root.name='Dream Gallery · circular hall';scene.add(root);
  scene.background=new THREE.Color('#d7dfdb');
  const stone=new THREE.MeshStandardMaterial({color:'#d5c8b2',roughness:.66});
  const ivory=new THREE.MeshStandardMaterial({color:'#f3e8d5',roughness:.54});
  const jade=new THREE.MeshStandardMaterial({color:'#426462',roughness:.44,metalness:.13});
  const brass=new THREE.MeshStandardMaterial({color:'#ae8e61',metalness:.45,roughness:.38});
  const glow=new THREE.MeshBasicMaterial({color:'#ffe7b9'});
  const floor=new THREE.MeshStandardMaterial({color:'#acbebb',roughness:.37,metalness:.12});
  const terrazzo=document.createElement('canvas');terrazzo.width=terrazzo.height=256;
  const chips=terrazzo.getContext('2d')!;
  chips.fillStyle='#d7d8cf';chips.fillRect(0,0,256,256);
  let seed=1743;
  function grain(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  const tints=['#c0c5be','#dedbd1','#c6c9be','#e7e2d5','#a4b5af'];
  for(let i=0;i<1600;i++){
    const x=grain()*256,y=grain()*256,size=.35+grain()*1.6;
    chips.fillStyle=tints[i%tints.length];chips.beginPath();
    chips.moveTo(x,y);chips.lineTo(x+size*1.8,y-size*.5);chips.lineTo(x+size,y+size);chips.closePath();chips.fill();
  }
  const tile=new THREE.CanvasTexture(terrazzo);tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.repeat.set(20,20);tile.colorSpace=THREE.SRGBColorSpace;floor.map=tile;
  const repeat=ROOM_DIRECTORY.length, step=HALL_DOOR_STEP;
  const opening=Math.atan2(FRAME_HALF_WIDTH,HALL_RADIUS);
  const wall=HALL_WALL_RADIUS;

  function place(g:THREE.BufferGeometry,m:THREE.Material,y:number,parent:THREE.Object3D=root){
    const mesh=new THREE.Mesh(g,m);mesh.position.y=y;parent.add(mesh);return mesh;
  }
  function ring(radius:number,width:number,y:number,m:THREE.Material){
    return place(new THREE.RingGeometry(radius-width,radius,120).rotateX(-Math.PI/2),m,y);
  }
  function band(radius:number,bottom:number,height:number,m:THREE.Material,start=0,arc=2*Math.PI){
    const g=new THREE.CylinderGeometry(radius,radius,height,Math.max(4,Math.ceil(120*arc/(2*Math.PI))),1,true,start,arc);
    g.scale(-1,1,1);g.computeVertexNormals();return place(g,m,bottom+height/2);
  }
  place(new THREE.CylinderGeometry(wall+.14,wall+.14,.14,120),floor,-.072);
  for(const [r,w] of [[HALL_CENTER_RADIUS,.022],[HALL_CENTER_RADIUS-.09,.009],[wall-2.05,.042],[wall-2.15,.018]])ring(r,w,.002,brass);
  // Inlaid stone fan, with a small brass point at each room's bearing.
  const doorViews=new Map<HallDestination,DreamDoor>();
  const loader = typeof Image==='undefined' ? null : new THREE.TextureLoader();
  for(const [i,room] of ROOM_DIRECTORY.entries()){
    const bearing=doorBearing(i);
    const x=Math.sin(bearing)*HALL_RADIUS,z=-Math.cos(bearing)*HALL_RADIUS;
    const print = loader?.load(room.preview) ?? new THREE.Texture();
    print.colorSpace=THREE.SRGBColorSpace;
    const art=new THREE.MeshBasicMaterial({map:print,toneMapped:false});
    const door=createDreamDoor(root,x,z,-bearing,room.number,room.name,room.color,art);
    door.destination=room.id;doorViews.set(room.id,door);
    // A curved drum runs between the straight portal jambs. Only the lintel spans the opening.
    const start=bearing+Math.PI+opening;
    const arc=(i===repeat-1?2*Math.PI-(repeat-1)*step:step)-2*opening;
    band(wall,0,4.64,stone,start,arc);
    band(wall-.025,.03,.52,jade,start,arc);
    band(wall-.048,.56,.032,brass,start,arc);
    const lintel=place(new THREE.BoxGeometry(FRAME_HALF_WIDTH*2+.06,1.08,.18),ivory,4.11,door.group);
    lintel.position.z=-.13;
    const spokeLength=wall-3.6;
    const spoke=place(new THREE.BoxGeometry(.023,.006,spokeLength),brass,.002);
    const midpoint=1.5+spokeLength/2;
    spoke.rotation.y=-bearing;spoke.position.set(Math.sin(bearing)*midpoint,.002,-Math.cos(bearing)*midpoint);
  }
  const first=doorBearing(0),last=doorBearing(repeat-1);
  const piers=Array.from({length:repeat+1},(_,i)=>first+(i-.5)*step);
  const backArc=2*Math.PI-(last-first)-step;
  for(let i=1;i<20;i++)piers.push(last+.5*step+i*backArc/20);
  for(const halfway of piers){
    const pier=new THREE.Group();pier.position.set(Math.sin(halfway)*wall,0,-Math.cos(halfway)*wall);pier.rotation.y=-halfway;root.add(pier);
    for(const dx of [-.19,0,.19]){
      const rib=place(new THREE.CylinderGeometry(.073,.092,3.54,12),ivory,2.21,pier);
      rib.position.set(dx,2.21,.075);
    }
    const sconce=place(new THREE.SphereGeometry(.14,14,10),glow,2.36,pier);
    sconce.position.z=.23;
    const base=place(new THREE.BoxGeometry(.42,.10,.16),brass,2.19,pier);base.position.z=.17;
  }
  for(const [r,h,y,m] of [[wall,.16,4.40,ivory],[wall-.06,.05,4.51,brass],[wall-.11,.074,4.56,glow]] as const)band(r,y,h,m);
  const dome=new THREE.SphereGeometry(1,100,24,0,Math.PI*2,0,Math.PI/2);
  dome.scale(-wall,5.5,wall);dome.computeVertexNormals();
  place(dome,ivory,4.63);
  // Curved meridians draw the eye up to the milky skylight.
  for(let i=0;i<repeat;i++){
    const angle=(i+.5)*2*Math.PI/repeat;
    const pts=Array.from({length:18},(_,j)=>{
      const t=.30+(Math.PI/2-.30)*j/17;
      return new THREE.Vector3(Math.sin(angle)*(wall-.035)*Math.sin(t),4.62+5.5*Math.cos(t),Math.cos(angle)*(wall-.035)*Math.sin(t));
    });
    place(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),18,.026,6,false),brass,0);
  }
  const skyGlass=new THREE.MeshBasicMaterial({color:'#d7f2f0',side:THREE.DoubleSide});
  place(new THREE.CircleGeometry(7.68,80).rotateX(Math.PI/2),skyGlass,9.875);
  place(new THREE.TorusGeometry(7.68,.065,8,80).rotateX(Math.PI/2),brass,9.876);
  const fill=new THREE.PointLight('#ffe3bd',19,11,2);fill.position.set(0,4.2,0);root.add(fill);
  return {doors:doorViews,update(dt:number){doorViews.forEach(d=>d.update(dt));}};
}

export function doorwayCollision(door:DreamDoor,x:number,z:number,radius=.23) {
  const dx=x-door.center.x,dz=z-door.center.z;
  const across=dx*door.normal.z-dz*door.normal.x;
  const depth=dx*door.normal.x+dz*door.normal.z;
  return Math.abs(across)<1.04+radius && Math.abs(depth)<.2+radius && door.progress<.84;
}

/** A real, lit threshold is visible as the leaf swings before crossing the scene seam. */
export function createThresholdPreview(parent:THREE.Object3D,door:DreamDoor,accent='#c1e5eb',returnToHall=true) {
  const root=new THREE.Group();root.name='Visible passage beyond the open door';root.position.copy(door.group.position);root.rotation.copy(door.group.rotation);parent.add(root);
  const pearl=new THREE.MeshStandardMaterial({color:'#d4dfdf',roughness:.42,metalness:.08});
  const floor=new THREE.MeshStandardMaterial({color:'#bfd7dd',roughness:.2,metalness:.2});
  const light=new THREE.MeshBasicMaterial({color:accent});
  function b(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);root.add(o);return o;}
  if(returnToHall){
    // A small section of the circular gallery, viewed from a suite's return door.
    const radius=HALL_WALL_RADIUS,centerZ=-radius+.03,gap=Math.asin(1.1/radius);
    const shell=new THREE.CylinderGeometry(radius,radius,4.35,64,1,true,gap,Math.PI*2-2*gap);
    shell.scale(-1,1,1);shell.computeVertexNormals();
    const wall=new THREE.Mesh(shell,pearl);wall.position.set(0,2.16,centerZ);root.add(wall);
    for(const y of [-.075,4.35]){
      const slab=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,.12,64),y<0?floor:pearl);
      slab.position.set(0,y,centerZ);root.add(slab);
    }
    const enamel=new THREE.MeshStandardMaterial({color:'#55736f',roughness:.45});
    for(let i=0;i<ROOM_DIRECTORY.length;i++){
      const angle=Math.PI-doorBearing(i), bay=new THREE.Group();
      bay.position.set(Math.sin(angle)*(radius-.12),0,centerZ+Math.cos(angle)*(radius-.12));
      bay.rotation.y=angle+Math.PI;root.add(bay);
      const door=new THREE.Mesh(new THREE.BoxGeometry(1.85,3.45,.12),enamel);door.position.y=1.725;bay.add(door);
      const sign=new THREE.Mesh(new THREE.BoxGeometry(2.10,.34,.14),enamel);sign.position.y=3.8;bay.add(sign);
    }
    const inlay=new THREE.Mesh(new THREE.RingGeometry(1.41,1.45,80).rotateX(-Math.PI/2),light);
    inlay.position.set(0,.001,centerZ);root.add(inlay);
  }else{
    const length=4.5;
    b(2.7,.12,length,0,-.08,-length/2,floor);b(2.7,.12,length,0,4.1,-length/2,pearl);
    for(const side of [-1,1]){
      b(.12,4.2,length,side*1.38,2,-length/2,pearl);
      b(.035,.035,length,side*1.3,.16,-length/2,light);b(.035,.035,length,side*1.3,3.9,-length/2,light);
    }
    b(2.8,4.2,.1,0,2,-length,pearl);b(1.6,.035,.3,0,4.02,-2,light);
  }
  bakeStaticMeshes(root);
  // The existing sun/sky lights the passage; luminous trims need no extra point light.
  root.visible=false;root.traverse(o=>{o.userData.dynamic=true;});door.group.userData.preview=root;
  return root;
}

/** Static architecture uses shared material batches; hinged leaves stay independent. */
export function bakeStaticMeshes(parent:THREE.Object3D) {
  parent.updateWorldMatrix(true,true);
  const inverse=parent.matrixWorld.clone().invert();
  const batches=new Map<THREE.Material,THREE.BufferGeometry[]>(),sources:THREE.Mesh[]=[];
  parent.traverse(o=>{
    if(!(o instanceof THREE.Mesh)||o instanceof THREE.InstancedMesh||Array.isArray(o.material)||o.userData.dynamic||o.material.transparent)return;
    let g=o.geometry.clone();if(g.index){const old=g;g=old.toNonIndexed();old.dispose();}
    g.applyMatrix4(inverse.clone().multiply(o.matrixWorld));
    const parts=batches.get(o.material)??[];parts.push(g);batches.set(o.material,parts);sources.push(o);
  });
  const originals=new Set(sources.map(o=>o.geometry));sources.forEach(o=>o.removeFromParent());originals.forEach(g=>g.dispose());
  for(const [mat,parts]of batches){const g=mergeGeometries(parts,false);if(!g)throw new Error('Gallery architecture could not be merged');const m=new THREE.Mesh(g,mat);m.name='Gallery · baked architecture';m.receiveShadow=true;parent.add(m);parts.forEach(p=>p.dispose());}
}
