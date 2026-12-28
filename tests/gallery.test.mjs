import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createInterior } from '../src/interior.ts';
import { createAnywhereDoor, ANYWHERE_HOME } from '../src/sunset-anywhere-door.ts';
import { DreamGallery } from '../src/dream-gallery.ts';
import { createDreamDoor, doorwayCollision, frameHall, HALL_DOOR_STEP, HALL_RADIUS, HALL_WALL_RADIUS, ROOM_DIRECTORY } from '../src/portals.ts';
import { batchStaticSurfaces } from '../src/static-batching.ts';
import { resolveRoom, roomDetails } from '../src/room-directory.ts';
import { walkToEast, walkHome, westPath, courts, eastCourt, boundary, tableSites, insideSchool, wings, walls } from '../src/after-school-plan.ts';
import { classroomWalk } from '../src/after-school-classroom.ts';
import { diningWalk, diningDoors, diningRows, diningTables, diningHeight, diningX, diningZ } from '../src/after-school-dining-plan.ts';
import { existsSync } from 'node:fs';

// Geometry and navigation run without WebGL; drawing itself belongs to browser QA.
const gradient = { addColorStop() {} };
const context = new Proxy({}, {
  get: (_target, name) => {
    if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
    if (name === 'createImageData' || name === 'getImageData') return (w,h) => ({data:new Uint8ClampedArray(w*h*4)});
    if (name === 'measureText') return text => ({ width: String(text).length * 8 });
    return () => {};
  },
  set: () => true,
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext(){ return new Proxy(context,{ get:(t,k)=>k==='canvas'?this:t[k] }); } }) };

test('furniture batching preserves shadows, render order, nested placement and live instances', () => {
  const scene = new THREE.Scene();
  const shared = new THREE.MeshStandardMaterial({ color: '#5599bb' });
  const nested = new THREE.Group(); nested.position.set(2, 0, -1); nested.rotation.y = Math.PI / 2; scene.add(nested);
  const variants = [
    { position: new THREE.Vector3(.5, 1, 0), cast: true, receive: false, order: 3 },
    { position: new THREE.Vector3(-2, .5, 0), cast: false, receive: true, order: 3 },
    { position: new THREE.Vector3(-2.4, 1.1, 0), cast: false, receive: true, order: 9 },
  ];
  for (const variant of variants) {
    const object = new THREE.Mesh(new THREE.BoxGeometry(.4, .4, .4), shared); nested.add(object);
    object.position.copy(variant.position); object.castShadow = variant.cast;
    object.receiveShadow = variant.receive; object.renderOrder = variant.order;
    variant.center = object.getWorldPosition(new THREE.Vector3());
  }
  const instances = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .1), shared, 2);
  const instanceMatrix = new THREE.Matrix4().makeTranslation(1.3, .8, -2);
  instances.setMatrixAt(0, instanceMatrix); instances.setMatrixAt(1, new THREE.Matrix4().makeTranslation(1.8, .8, -2)); scene.add(instances);
  const savedInstanceMatrix = new THREE.Matrix4(); instances.getMatrixAt(0, savedInstanceMatrix);
  const moving = new THREE.Mesh(new THREE.BoxGeometry(.2, .2, .2), shared); scene.add(moving);
  moving.userData.dynamic = true;
  batchStaticSurfaces(scene);
  const baked = [];
  scene.traverse(object => { if (object.isMesh && object.material === shared && object !== instances && object !== moving) baked.push(object); });
  assert.equal(baked.length, 3, 'different shadow or render order states retain distinct batches');
  for (const variant of variants) {
    const object = baked.find(candidate => candidate.castShadow === variant.cast && candidate.receiveShadow === variant.receive && candidate.renderOrder === variant.order);
    assert.ok(object, 'batch retains the original rendering state');
    const center = new THREE.Box3().setFromObject(object).getCenter(new THREE.Vector3());
    assert.ok(center.distanceTo(variant.center) < 1e-6, 'nested group transforms preserve the furniture placement');
  }
  assert.equal(scene.getObjectById(instances.id), instances, 'instanced geometry remains the original live object');
  assert.equal(instances.count, 2, 'both instances survive batching');
  const actual = new THREE.Matrix4(); instances.getMatrixAt(0, actual);
  assert.deepEqual(actual.elements, savedInstanceMatrix.elements, 'instance transforms survive unchanged');
  assert.equal(scene.getObjectById(moving.id), moving, 'dynamic geometry remains the original live object');
  moving.position.x=4;
  assert.equal(moving.position.x, 4, 'the moving object still responds after static batches are built');
});

test('last-room cache reuses a warm suite and evicts its GPU resources before retaining another',async()=>{
  const sunset=new THREE.Scene(),door=createDreamDoor(sunset,0,6,Math.PI,'01','Sunset','#ffccaa');
  const gallery=new DreamGallery(sunset,[],door,1);
  const first=await gallery.travel('online');const assertEvicted=watchDisposal(first.scene);
  await gallery.travel('hall');assert.ok(first.scene.children.length>0,'the last room survives while the player is in the corridor');
  const revisit=await gallery.travel('online');assert.equal(revisit.scene,first.scene,'revisiting avoids geometry/texture rebuilding');
  await gallery.travel('hall');await gallery.travel('aqua');assertEvicted();
  const aqua=gallery.scene;await gallery.travel('sunset');assert.ok(aqua.children.length>0);assert.equal((await gallery.travel('aqua')).scene,aqua);
});

function settleDoor(gallery, door, opened = true) {
  if (door.opened !== opened) door.toggle();
  for (let i = 0; i < 90; i++) gallery.update(i / 60, 1 / 60);
  assert.equal(door.progress > .84, opened, 'door animation reaches the requested passage state');
}

function clearPath(gallery, from, to, label, floor) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.max(1, Math.ceil(length / .08));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = THREE.MathUtils.lerp(from[0], to[0], t);
    const z = THREE.MathUtils.lerp(from[1], to[1], t);
    assert.equal(gallery.collides(x, z), false, `${label}: player fits at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    if (floor !== undefined) assert.ok(Math.abs(gallery.theme.groundAt(x,z)-floor)<1e-6,
      `${label}: continuous floor at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  }
}

function verifyScene(scene, label) {
  assert.equal(scene.userData.sceneryMode, 'geometry', `${label}: room factory activates the spatial landscape`);
  scene.traverse(o=>assert.equal(o.name.includes('detailed distant panorama'),false,`${label}: no image backdrop`));
  assert.equal((scene.userData.assetPromises??[]).length,0,`${label}: no external scenic image download`);
  let meshes = 0, instances = 0;
  const matrix = new THREE.Matrix4();
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    assert.ok(object.matrixWorld.elements.every(Number.isFinite), `${label}: finite object transform`);
    if (!object.geometry) return;
    const geometry = object.geometry;
    const positions = geometry.getAttribute('position');
    assert.ok(positions && positions.count > 0, `${label}: renderable geometry has vertices`);
    for (const [name, attribute] of Object.entries(geometry.attributes)) {
      for (const value of attribute.array) assert.ok(Number.isFinite(value), `${label}: finite ${name} attribute`);
    }
    if (geometry.index) for (const index of geometry.index.array) {
      assert.ok(Number.isInteger(index) && index >= 0 && index < positions.count, `${label}: vertex index stays within geometry`);
    }
    geometry.computeBoundingBox();
    assert.equal(geometry.boundingBox.isEmpty(), false, `${label}: geometry has valid bounds`);
    if (object.isMesh) meshes++;
    if (object.isInstancedMesh) for (let i = 0; i < object.count; i++) {
      object.getMatrixAt(i, matrix);
      assert.ok(matrix.elements.every(Number.isFinite), `${label}: finite instance matrix`);
      assert.ok(matrix.determinant() > 0, `${label}: instances use nonzero positive scales`);
      instances++;
    }
  });
  assert.ok(meshes > 20, `${label}: a furnished three-dimensional room exists`);
  return { meshes, instances };
}

function watchDisposal(scene) {
  const resources = new Set(), disposed = new Set();
  const addTexture = value => {
    if (value instanceof THREE.Texture) resources.add(value);
    else if (Array.isArray(value)) value.forEach(addTexture);
  };
  addTexture(scene.background); addTexture(scene.environment);
  scene.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    for (const material of object.material ? Array.isArray(object.material) ? object.material : [object.material] : []) {
      resources.add(material);
      Object.values(material).forEach(addTexture);
      if (material.isShaderMaterial) Object.values(material.uniforms).forEach(uniform => addTexture(uniform.value));
    }
  });
  for (const resource of resources) resource.addEventListener('dispose', () => disposed.add(resource));
  return () => {
    assert.equal(scene.children.length, 0, 'departed theme scene releases its object tree');
    assert.ok(resources.size > 30, 'resource tracking includes the complete furnished room');
    for (const resource of resources) assert.ok(disposed.has(resource), `departed theme disposes ${resource.type ?? resource.constructor.name}`);
  };
}

test('hinged doors block their threshold until opened and close again in either orientation', () => {
  for (const angle of [0, Math.PI, Math.PI / 2, -Math.PI / 2]) {
    const scene = new THREE.Scene();
    const door = createDreamDoor(scene, 4, -3, angle, '01', 'TEST ROOM', '#a4e7da');
    assert.equal(doorwayCollision(door, 4, -3), true, 'shut leaf blocks the doorway center');
    const away = door.center.clone().addScaledVector(door.normal, 2);
    assert.equal(doorwayCollision(door, away.x, away.z), false, 'the leaf does not block distant floor');
    door.toggle(); door.update(1 / 60);
    assert.equal(doorwayCollision(door, 4, -3), true, 'a newly moving leaf still blocks crossing');
    for (let i = 0; i < 90; i++) door.update(1 / 60);
    assert.equal(doorwayCollision(door, 4, -3), false, 'the fully opened doorway is walkable');
    door.toggle();
    for (let i = 0; i < 90; i++) door.update(1 / 60);
    assert.equal(doorwayCollision(door, 4, -3), true, 'closing the door restores collision');
  }
});

test('opening any hall door triggers its room after the hinge swings, while standing still', async () => {
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
  for(const [id,door] of gallery.hall.doors){
    const position=door.center.clone().addScaledVector(door.normal,1.5);
    const neighbor=ROOM_DIRECTORY.find(room=>room.id!==id);
    gallery.openHallDoor(id);
    gallery.openHallDoor(neighbor.id);
    gallery.update(0,1/60);
    assert.ok(door.progress>0 && door.progress<.84);
    assert.equal(gallery.passage(position),null);
    assert.equal(gallery.hall.doors.get(neighbor.id).opened,false);
    for(let frame=1;frame<30;frame++)gallery.update(frame/60,1/60);
    assert.equal(gallery.passage(position),id);
    gallery.cancelHallEntry();
    assert.equal(gallery.passage(position),null,'a cancelled or failed entry must not retrigger');
    await gallery.travel('hall');
  }
});

test('sunset entrance has two distinct walkable thresholds and selects the door in view',()=>{
  const scene=new THREE.Scene(),room=createInterior(scene);
  const gallery=new DreamGallery(scene,room.colliders,room.door),portal=createAnywhereDoor(scene,[]);
  const hall=room.door.center,home=ANYWHERE_HOME;
  assert.equal(home.z,hall.z);assert.ok(home.x>hall.x+2.3);
  const spawn=new THREE.Vector3(-1.95,1.95,4.15);
  const aim=center=>center.clone().sub(spawn).setY(0).normalize();
  assert.equal(portal.near(spawn,new THREE.Vector3(0,0,-1)),false,'the doors are behind the player on arrival');
  assert.equal(portal.near(spawn,aim(home),hall),true);
  assert.equal(gallery.nearbyDoor(spawn,aim(hall)),room.door);
  assert.equal(portal.near(spawn,aim(hall),hall),false);
  settleDoor(gallery,room.door);
  assert.equal(gallery.collides((home.x+hall.x)/2,home.z,.23,0),true,'the wall between the doors stays solid');
  assert.equal(gallery.collides(home.x,home.z+.2,.23,0),true,'the rear wall limits travel');
  portal.toggle();portal.update(1);
  const p=new THREE.Vector3(home.x,1.95,home.z-1.21);
  for(let i=0;i<12;i++){
    assert.equal(gallery.collides(p.x,p.z,.23,0)||portal.blocks(p.x,p.z,p.y),false);
    assert.equal(gallery.passage(p),null,'the portal must not send the player to the hall');
    if(portal.cross(p,Math.PI))break;
    p.z+=.12;
  }
  assert.equal(portal.state().away,true,'a maximum walking substep can cross the portal');
});

test('gallery connects the original room and every suite, preserves walking routes, and releases departed worlds', async () => {
  const sunset = new THREE.Scene();
  const original = createInterior(sunset);
  const gallery = new DreamGallery(sunset, original.colliders, original.door);
  const sunsetChildren = sunset.children.length;
  assert.equal(gallery.hall.doors.size, ROOM_DIRECTORY.length, 'every active room has a door');
  assert.equal(new Set(ROOM_DIRECTORY.map(room => room.id)).size, ROOM_DIRECTORY.length, 'every destination is distinct');
  assert.equal(gallery.collides(.15, 4.5), false, 'original spawn is clear');
  assert.equal(original.door.group.userData.preview,undefined,'the lounge has no duplicate rotunda behind its door');
  const threshold = original.door.center;
  assert.equal(gallery.collides(threshold.x, threshold.z), true, 'original closed door blocks its threshold');
  assert.equal(gallery.passage(threshold), null, 'closed original door cannot trigger travel');
  settleDoor(gallery, original.door);
  clearPath(gallery, [-3.6, 4.5], [threshold.x, threshold.z], 'original back door approach');
  assert.equal(gallery.passage(threshold), 'hall');

  let arrival = await gallery.travel('hall');
  assert.equal(gallery.scene, gallery.hallScene);
  assert.equal(gallery.collides(arrival.position.x, arrival.position.z), false, 'hall arrival is clear');
  const hallChildren = gallery.hallScene.children.length;
  const retiredScenes = [];

  const center=new THREE.Vector3(0,1.7,0);
  assert.deepEqual(arrival.position.toArray(),center.toArray());
  for(const door of gallery.hall.doors.values()){
    const outward=door.normal.clone().negate();
    assert.ok(Math.abs(Math.hypot(door.center.x,door.center.z)-HALL_RADIUS)<1e-6);
    assert.equal(gallery.nearbyDoor(center,outward),door,'every destination is selectable from the spawn');
    const gap=outward.applyAxisAngle(new THREE.Vector3(0,1,0),HALL_DOOR_STEP/2);
    assert.equal(gallery.nearbyDoor(center,gap),null,'between doors there is no incorrect destination');
    assert.equal(gallery.collides(gap.x*HALL_WALL_RADIUS,gap.z*HALL_WALL_RADIUS),true,'solid curved wall closes the gaps');
  }
  for(const [width,height] of [[320,568],[430,932],[844,390],[1280,720],[2560,1080]])for(const fov of [45,56,70]){
    const camera=new THREE.PerspectiveCamera();
    frameHall(camera,width,height,fov);
    let previousRight=-1;
    for(const door of gallery.hall.doors.values()){
      const corners=[-1.275,1.275].flatMap(x=>[0,4.24].map(y=>
        door.group.localToWorld(new THREE.Vector3(x,y,.15)).project(camera)));
      assert.ok(corners.every(p=>Math.abs(p.x)<.94&&Math.abs(p.y)<1&&p.z<1),width+'px: entire doorway and sign visible');
      assert.ok(Math.min(...corners.map(p=>p.x))>previousRight,width+'px: adjacent rooms remain distinct');
      previousRight=Math.max(...corners.map(p=>p.x));
    }
  }
  for (const reference of ROOM_DIRECTORY.filter(r=>r.id!=='sunset')) {
    const door = gallery.hall.doors.get(reference.id);
    assert.ok(door, `${reference.id} has a physical door`);
    const approach=door.center.clone().addScaledVector(door.normal,1.1);
    assert.equal(gallery.nearbyDoor(approach,door.normal.clone().negate()),door);
    assert.equal(gallery.collides(door.center.x,door.center.z),true);
    const crossing=door.center.clone().addScaledVector(door.normal,-.41);
    assert.equal(gallery.passage(crossing),null);
    settleDoor(gallery,door);
    clearPath(gallery,[0,0],[crossing.x,crossing.z],reference.name+' radial approach');
    assert.equal(gallery.passage(crossing), reference.id, `${reference.id}: walking through the opening selects the right suite`);

    arrival = await gallery.travel(reference.id);
    assert.equal(gallery.location, reference.id);
    assert.equal(gallery.theme.id, reference.id);
    assert.equal(arrival.scene, gallery.scene);
    assert.equal(gallery.collides(arrival.position.x, arrival.position.z), false, `${reference.id}: suite arrival is clear`);
    assert.ok(arrival.english.startsWith(reference.number+' / '),'arrival shows the correct door number');
    assert.equal(door.group.name,'Door '+reference.number+' · '+reference.name);
    // In the bedroom the aisle curves between the side table and the reading chair.
    const aisleEnd=({velvet:1.05,nocturne:.56,azure:.98})[reference.id]??-4;
    const path=reference.id==='after-school' ? [[0,4.55],[1.7,4.55],[1.7,-4]] : reference.id==='lagoon'
      ? [[0,4.55],[0,1.962],[1.293,1.73],[1.29,.012]]
      : reference.id==='horizon'
      ? [[0,4.55],[.30,4.52],[.30,2.64],[-.11,1.94],[-.11,-.16]]
      // The pool of the picture begins two metres ahead; the way on dry feet goes round it.
      : reference.id==='skylight-pool'
      ? [[0,4.55],[0,-1],[6.5,-1],[7.9,-5.4]]
      // Room 20 begins where a picture was taken, beside the balustrade; its gate is in the inner wall.
      : reference.id==='cableway'
      ? [[.62,6.71],[1.2,-4]]
      : [[0,4.55],[0,aisleEnd]];
    for(let i=1;i<path.length;i++)clearPath(gallery,path[i-1],path[i],reference.name+' entrance path');
    const suiteScene = gallery.scene;
    for (const time of [0, 7200]) { gallery.update(time, 1 / 60); verifyScene(suiteScene, `${reference.id} at ${time}s`); }
    assert.equal(gallery.doors.length, 1, `${reference.id}: one return doorway is active`);
    const returnDoor = gallery.doors[0];
    const beyond=returnDoor.center.clone().addScaledVector(returnDoor.normal,-.47);
    assert.equal(gallery.collides(returnDoor.center.x, returnDoor.center.z), true, `${reference.id}: return leaf starts closed`);
    assert.equal(gallery.passage(beyond), null, `${reference.id}: the closed return leaf prevents travel`);
    settleDoor(gallery, returnDoor);
    for(let i=path.length-1;i>0;i--)clearPath(gallery,path[i],path[i-1], `${reference.id}: return through furniture aisle`);
    clearPath(gallery, path[0], [beyond.x, beyond.z], `${reference.id}: route back to the open return door`);
    assert.equal(gallery.passage(beyond), 'hall');
    const assertDisposed = watchDisposal(suiteScene);

    arrival = await gallery.travel('hall');
    assert.equal(arrival.yaw,0); assert.equal(arrival.pitch,0);
    assert.equal(gallery.location, 'hall'); assert.equal(gallery.theme, null);
    assert.deepEqual(arrival.position.toArray(),center.toArray());
    assert.equal(gallery.scene, gallery.hallScene, 'the persistent rotunda is reused');
    assert.equal(gallery.hallScene.children.length, hallChildren, 'visiting rooms adds nothing to the corridor scene');
    assert.equal(gallery.collides(arrival.position.x, arrival.position.z), false, `${reference.id}: return arrival is clear`);
    assertDisposed(); retiredScenes.push(suiteScene);
    retiredScenes.forEach(oldScene => assert.equal(oldScene.children.length, 0, 'previous destinations stay unloaded'));
    assert.equal(sunset.children.length, sunsetChildren, 'the original room remains available throughout');
  }

  const sunsetGate=gallery.hall.doors.get('sunset');
  settleDoor(gallery,sunsetGate);
  const crossing=sunsetGate.center.clone().addScaledVector(sunsetGate.normal,-.40);
  clearPath(gallery,[0,0],[crossing.x,crossing.z],'radial route to the original room');
  assert.equal(gallery.passage(crossing),'sunset');
  arrival = await gallery.travel('sunset');
  assert.equal(arrival.english,'01 / THE SUNSET ROOM');
  assert.equal(gallery.sunsetDoor.group.name,'Door ↩ · 梦境圆厅');
  assert.equal(gallery.sunsetDoor.opened,false);
  assert.equal(gallery.location, 'sunset'); assert.equal(gallery.scene, sunset);
  assert.equal(gallery.theme, null); assert.equal(gallery.doors[0], original.door);
  assert.equal(gallery.collides(arrival.position.x, arrival.position.z), false, 'original return spawn is clear');
  assert.equal(sunset.children.length, sunsetChildren, 'returning preserves the original room');
});

test('04 · school connects the gate, four running lanes, court, shop, pond and both classrooms',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
  const {position,scene}=await gallery.travel('school');
  assert.equal(ROOM_DIRECTORY.find(r=>r.id==='school').number,'04');
  const walk=(label,...points)=>{
    for(let i=1;i<points.length;i++)clearPath(gallery,points[i-1],points[i],label);
  };
  walk('main avenue',[position.x,position.z],[0,-27]);
  walk('shop and track',[0,-3],[-16,-3],[-16,-14],[-34,-14]);
  for(let lane=0;lane<4;lane++){
    const r=8.62+1.085*(lane+.5);
    for(const s of [-1,1]){
      walk('track straight',[-34+s*r,-41],[-34+s*r,-15]);
      for(let i=0;i<=200;i++){
        const a=i*Math.PI/200;
        assert.equal(gallery.collides(-34+r*Math.cos(a),-28+s*(13+r*Math.sin(a))),false,'both bends clear fences and goalposts');
      }
    }
  }
  walk('basketball court',[0,-15.3],[28,-15.3],[28,-29.5],[28,-4.5]);
  walk('computer room',[28,-17],[26.98,-17],[26.98,-41.8]);
  for(const s of [-1,1]){
    walk('pond and classroom',[0,-27],[s*8.33,-27],[s*8.33,-37.4],[s*3.94,-37.4],[s*3.94,-45]);
    const seat=gallery.theme.deskSeat(new THREE.Vector3(s*3.94,1.7,-43.1));
    assert.ok(seat && seat.y<1.3,'aisles offer a seated viewpoint');
    assert.ok(gallery.collides(seat.x,seat.z),'stools block walking');
  }
  assert.equal(gallery.theme.deskSeat(position),undefined);
  assert.equal(gallery.collides(0,-32),true,'pond wall');
  assert.equal(gallery.collides(-8.5,-6.5),true,'shop counter');
  assert.equal(gallery.collides(28,-30.76),true,'basketball standard');
  assert.ok(scene.getObjectByName('听泉池 · 假山与锦鲤'));
  for(const [name,count] of [['OakDesk',24],['LabDesk',24],['Terminal',24],['Limestone',1],['Coping',1],['Bicycle',1],['SweetJar',7]]){
    const mesh=scene.getObjectByName(name);
    assert.ok(mesh instanceof THREE.InstancedMesh,name+' loaded from the Blender library');
    assert.equal(mesh.count,count);
    assert.ok(mesh.geometry.hasAttribute('color'),name+' retains authored vertex colours');
  }
  const koi=scene.getObjectByName('锦鲤 1');
  gallery.update(1,1/60);
  const initial=koi.position.clone();
  gallery.update(2,1/60);
  assert.ok(koi.position.distanceTo(initial)>.1,'animated koi travel around the rockery');
  assert.equal(gallery.collides(31,-32.04),true,'the basketball fence blocks players beside its gate');
});

test('05 · the riverside has a clear walk, a free bench, a permanent couple and moving night scenery',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  const {scene,position,name,time}=await gallery.travel('online');
  assert.equal(ROOM_DIRECTORY.find(r=>r.id==='online').number,'05');
  assert.equal(name,'等你上线');assert.equal(time,'21:36');
  const park=gallery.theme;
  assert.equal(park.benchSeat(position),undefined);
  const route=[[0,4.55],[.35,1.2],[-1.3,0],[-2.1,-1.4],[-3.38,-3.95]];
  for(let i=1;i<route.length;i++)clearPath(gallery,route[i-1],route[i],'garden path');
  clearPath(gallery,[-16.8,-3.95],[16.8,-3.95],'riverside walk');
  clearPath(gallery,[-16.8,-6.1],[16.8,-6.1],'bank side of the seats');
  assert.ok(gallery.collides(-.64,-4.94),'the occupied bench is solid');
  assert.equal(park.benchSeat(new THREE.Vector3(-.64,1.6,-4)),undefined);
  const seat=park.benchSeat(new THREE.Vector3(-3.36,1.6,-4));
  assert.ok(seat&&seat.y<1.3&&gallery.collides(seat.x,seat.z));
  assert.equal(gallery.collides(0,-7.6),true,'a player cannot step into the river');
  assert.equal(gallery.collides(4.665,-4.94),true,'lamppost is solid');
  clearPath(gallery,[-11.43,-3.8],[-11.43,-12.12],'pier from promenade');
  assert.equal(gallery.collides(-10.1,-10),true,'stay inside the pier rail');
  clearPath(gallery,[-11.43,-3.8],[-11.43,.36],'pavilion entry');
  assert.ok(gallery.collides(11.8,2.73),'the kiosk is solid');
  const pair=scene.getObjectByName('并肩看烟花的两个人');
  const boat=scene.getObjectByName('白鹭号 · 夜航'),heart=scene.getObjectByName('心跳 1');
  const a=boat.position.clone(),b=heart.position.clone();
  for(const t of [1.34,5,17.25,121]){
    gallery.update(t,1/60);
    assert.ok(pair.visible&&pair.getObjectByName('栗色短发').visible&&pair.getObjectByName('黑色短发').visible);
  }
  assert.ok(a.distanceTo(boat.position)>1&&b.distanceTo(heart.position)>.03);
  let freed=0;
  const dispose=scene.userData.disposeTheme;
  scene.userData.disposeTheme=()=>{freed++;dispose();};
  await gallery.travel('hall');
  assert.equal(freed,0,'room stays cached after leaving');
  assert.equal((await gallery.travel('online')).scene,scene);
  await gallery.travel('aqua');
  assert.equal(freed,1,'private render targets released at eviction');
});

test('the rotunda numbers its twenty active rooms consecutively and each has its own preview',()=>{
  assert.deepEqual(ROOM_DIRECTORY.map(r=>[r.number,r.id,r.name]),[
    ['01','sunset','落日未眠'],['02','courtyard','千禧家属院'],['03','aqua','琉璃晴夏'],
    ['04','school','向阳路小学'],['05','online','等你上线'],['06','autumn','秋千上的晚霞'],
    ['07','velvet','红丝绒酒吧'],['08','nocturne','午夜琴房'],['09','azure','海风奏鸣曲'],
    ['10','horizon','晴空彼岸'],['11','lagoon','蓝海眠室'],['12','after-school','放学以后'],
    ['13','last-train','开往昨天'],['14','millennium-town','千禧十字镇'],['15','nap-town','午安镇'],
    ['16','skylight-pool','天光泳池'],['17','tidal-eye','潮汐之眼'],['18','roche-limit','洛希极限'],['19','mistworks','雾城回响'],
    ['20','cableway','微光索道']
  ]);
  const seen=new Set();
  for(const room of ROOM_DIRECTORY){
    assert.equal(roomDetails(room.id),room);
    assert.ok(room.preview.endsWith('/'+room.id+'-door.webp'));
    assert.ok(existsSync(new URL(room.preview)));
    assert.ok(!seen.has(room.preview));seen.add(room.preview);
    for(const value of [room.id,room.number,String(Number(room.number))])assert.equal(resolveRoom(value),room.id);
  }
});

test('old bookmarks follow retained scenes, retired scene ids fall back to the hall',()=>{
  for(const [key,id] of [['millennium','courtyard'],['09','azure'],['10','horizon'],['11','lagoon'],['12','after-school'],['13','last-train'],['14','millennium-town'],['15','nap-town'],['16','skylight-pool'],['17','tidal-eye'],['18','roche-limit'],['19','mistworks'],['20','cableway']]){
    assert.equal(resolveRoom(key),id);
  }
  for(const key of [null,'','meadow','ocean','sakura','cloud','waterfall','coast','pixel','unknown','constructor']){
    assert.equal(resolveRoom(key),'hall');
  }
});

test('06–09 have solid furniture and accessible seats, including working keyboards in both piano rooms', async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
  const spots=[
    ['autumn',2.075,1.48,'秋千'],
    ['velvet',0,1.05,'吧台'],
    ['nocturne',0,.56,'琴凳'],
    ['azure',0,.98,'琴凳']
  ];
  for(const [id,x,z,word] of spots){
    const arrival=await gallery.travel(id);
    const room=gallery.theme;
    const from=new THREE.Vector3(x,1.7,z);
    assert.equal(gallery.collides(x,z),false,id+' has a walkable approach');
    assert.equal(room.seat(arrival.position),undefined,id+' spawn is outside the seat prompt');
    const seat=room.seat(from);
    assert.ok(seat?.label.includes(word),id+' finds the right seat');
    assert.equal(gallery.collides(seat.position.x,seat.position.z),true,id+' furniture stops the player');
    if(id==='autumn'){
      room.update(0);
      const start=seat.position.clone();
      room.update(2);
      const travel=seat.position.distanceTo(start);
      assert.ok(travel>.01&&travel<.25,'the seated viewpoint gently follows the swing');
      assert.equal(seat.position.x,start.x,'the ropes keep the swing in its own lane');
    }
    if(word==='琴凳'){
      const keys=arrival.scene.getObjectByName('象牙与乌木 · 88 键');
      const pos=keys.geometry.getAttribute('position'), before=pos.array.slice();
      assert.equal(pos.count,88*24);
      const cam=new THREE.PerspectiveCamera(56,1.65,.08,3400);
      cam.position.copy(seat.position);cam.rotation.set(seat.pitch,seat.yaw,0,'YXZ');cam.updateMatrixWorld();
      arrival.scene.updateMatrixWorld(true);
      const ray=new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(.07,-.26),cam);
      const midi=seat.instrument.pick(ray);
      assert.ok(midi>=21&&midi<=108,id+' the camera can see and pick the keyboard');
      room.update(1);seat.instrument.press(midi);room.update(1.106);
      assert.notDeepEqual(pos.array,before);
      room.update(1.82);assert.deepEqual(pos.array,before);
    }
    await gallery.travel('hall');
  }
});

test('10 has an illuminated interior, moving bay, opening sheers and an interactive physical computer',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  const {scene,position}=await gallery.travel('horizon'),room=gallery.theme;
  const at=(x,z)=>room.seat(new THREE.Vector3(x,1.646,z));
  assert.equal(room.seat(position),undefined);
  const [startX,,startZ]=room.entry.approach.from;
  clearPath(gallery,[startX,startZ],[position.x,position.z],'camera approach from the hall');
  const desk=at(-1.55,.91),couch=at(.39,1.82),bed=at(-.392,2.71);
  for(const [x,z,seat,word] of [[-1.55,.91,desk,'电脑'],[.39,1.82,couch,'看海'],[-.392,2.71,bed,'躺下']]){
    assert.equal(gallery.collides(x,z),false,'accessible from the aisle');
    assert.ok(seat.label.includes(word));
    assert.equal(gallery.collides(seat.position.x,seat.position.z),true,word+' has solid geometry');
  }
  assert.equal(gallery.collides(-.13,-1),true,'the window is a boundary');
  assert.ok(scene.getObjectByName('Lightmap').children.every(o=>o.material.lightMap?.isTexture));
  assert.ok(scene.getObjectByName('Cushions').children.some(o=>o.material.vertexColors));
  const boat=scene.getObjectByName('潮汐号 · 白色快艇');
  const curtain=scene.getObjectByName('从海面吹来的风 · 窗纱 1').material.uniforms;
  room.update(0);const before=boat.position.clone();room.update(9.72);
  assert.ok(boat.position.distanceTo(before)>5);assert.equal(curtain.clock.value,9.72);
  room.updateViewer(couch.position,2);assert.ok(curtain.gathered.value>.95);
  room.updateViewer(position,2);assert.ok(curtain.gathered.value<.05);
  const pc=desk.desktop,phones=scene.getObjectByName('Phones');
  const display=scene.getObjectByName('晴空桌面 · 2002 年暑假');
  const texture=display.material.uniforms.desktop.value;
  scene.updateMatrixWorld(true);pc.setActive(true);room.update(11);
  const camera=new THREE.PerspectiveCamera(52,1.6,.08,3400);
  camera.position.copy(desk.position);camera.rotation.set(desk.pitch,desk.yaw,0,'YXZ');
  camera.setViewOffset(1280,800,0,91.2,1280,800);camera.updateMatrixWorld();
  function click(x,y){
    const pt=display.localToWorld(new THREE.Vector3((x/800-.5)*.467,(.5-y/600)*.357,0)).project(camera);
    assert.ok(Math.max(Math.abs(pt.x),Math.abs(pt.y))<1,'desktop control fits on screen');
    const ray=new THREE.Raycaster();ray.setFromCamera(pt,camera);
    return pc.pick(ray);
  }
  for(const id of [1,2,3]){
    const action=click(77,83+(id-1)*146);assert.equal(action,id);
    const frame=texture.version;pc.choose(action);assert.ok(texture.version>frame);
    if(id===1){assert.equal(click(671,468),1);pc.choose(1);}
    if(id===2){assert.equal(phones.visible,false);assert.equal(pc.headphones,true);}
    assert.equal(click(719,85),0);pc.choose(0);
  }
  pc.setActive(false);assert.equal(phones.visible,true);assert.equal(pc.headphones,false);
  await gallery.travel('hall');assert.equal((await gallery.travel('horizon')).scene,scene);
  const disposed=watchDisposal(scene);
  await gallery.travel('hall');await gallery.travel('azure');disposed();
});

test('11 has a continuous reef, moving wings, three reachable seats and a working observation station',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  const {position,scene}=await gallery.travel('lagoon'),room=gallery.theme;
  assert.equal(room.seat(position),undefined);
  const [x,,z]=room.entry.approach.from;
  clearPath(gallery,[x,z],[position.x,position.z],'lagoon entry');
  for(const [x,z,action] of [[0,2.01,'躺下'],[1.29,.012,'观测站'],[1.8,3.4,'窗边']]){
    assert.equal(gallery.collides(x,z),false);
    const seat=room.seat(new THREE.Vector3(x,1.28,z));
    assert.ok(seat.label.includes(action));
    assert.ok(gallery.collides(seat.position.x,seat.position.z),action+' is anchored to solid furniture');
  }
  for(const [x,z] of [[-.918,.64],[.642,2.988],[1.6,-2.71],[-2.5,-.68],[3.2,-1.24]]){
    assert.ok(gallery.collides(x,z),'furniture and sloping window walls are solid');
  }
  const ocean=scene.getObjectByName('海洋 · 珊瑚谷');
  const ray=ocean.children.find(m=>m.name.startsWith('Oceanic manta'));
  const shoal=ocean.children.find(m=>m.name.startsWith('Lagoon shoals'));
  assert.ok(shoal.isInstancedMesh&&shoal.count===27);
  assert.ok(ocean.children.some(o=>o.name.startsWith('近景珊瑚礁')&&o.geometry.index.count>1000));
  // The clear headboard shares the atlas mesh but uses the active reflection probe.
  const surfaces=scene.getObjectByName('Lightmap').children.map(o=>o.material);
  const clear=surfaces.filter(m=>m.isMeshPhysicalMaterial);
  assert.ok(clear.length&&clear.every(m=>m.transparent&&m.userData.heroTransmission));
  const opaque=surfaces.filter(m=>!m.isMeshPhysicalMaterial);
  assert.ok(opaque.some(m=>m.name.includes('白棉'))&&opaque.some(m=>m.name==='抛光微晶石'));
  assert.ok(opaque.every(m=>m.lightMap?.isTexture));
  room.update(0);
  const before=ray.position.clone(),wings=ray.geometry.attributes.position.array.slice();
  const fish=shoal.instanceMatrix.array.slice();
  room.update(1.33);
  assert.equal(ray.material.uniforms.clock.value,1.33);
  assert.ok(wings.some((v,i)=>Math.abs(ray.geometry.attributes.position.array[i]-v)>.05));
  assert.ok(fish.some((v,i)=>Math.abs(shoal.instanceMatrix.array[i]-v)>.05));
  room.update(24);assert.ok(before.distanceTo(ray.position)>2);
  const screen=scene.getObjectByName('潮汐终端 · 第十一观测站');
  const seat=room.seat(new THREE.Vector3(1.29,1.28,.012)),desktop=seat.desktop;
  scene.updateMatrixWorld(true);desktop.setActive(true);
  const camera=new THREE.PerspectiveCamera(57.895,1.6,.08,3400);
  camera.position.copy(seat.position);camera.rotation.set(seat.pitch,seat.yaw,0,'YXZ');
  camera.setViewOffset(1280,800,0,800*91/1582,1280,800);camera.updateMatrixWorld();
  for(const [id,x,y] of [[1,77,83],[1,671,468],[0,719,85],[2,77,229],[3,77,375]]){
    const p=screen.localToWorld(new THREE.Vector3((x/800-.5)*.467,(.5-y/600)*.357,0)).project(camera);
    assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<1);
    const pick=new THREE.Raycaster();pick.setFromCamera(p,camera);
    assert.equal(desktop.pick(pick),id);desktop.choose(id);
  }
  assert.ok(desktop.headphones);
  desktop.setActive(false);assert.equal(desktop.headphones,false);
  const disposed=watchDisposal(scene);
  await gallery.travel('hall');assert.equal((await gallery.travel('lagoon')).scene,scene);
  await gallery.travel('hall');await gallery.travel('horizon');disposed();
});

test('12 · the steps, tea counter, school gate and both routes to the courts are connected',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  gallery.openHallDoor('after-school');
  settleDoor(gallery,gallery.openingHallDoor);
  const destination=gallery.passage(new THREE.Vector3(0,1.7,0));
  assert.equal(destination,'after-school');
  const {scene,position}=await gallery.travel(destination);
  const {groundAt,keepsake}=gallery.theme;
  const walk=(label,...points)=>{
    for(let i=1;i<points.length;i++)clearPath(gallery,points[i-1],points[i],label);
  };
  const counter=[-8.27,1.32], pavement=[-8.27,5.6];
  const hint=(x,z)=>gallery.theme.locationHint(new THREE.Vector3(x,1.7,z));
  for(const [x,z,label] of [[1.7,-20,'穿过树荫'],[5.6,-55,'徐特立广场'],[5.6,-74,'主楼穿堂'],
    [6,-95,'连廊'],[13,-91,'内院'],[73,-113,'后排教学楼'],[74,-143,'操场'],[120,-149,'东区'],
    [...eastCourt,'东侧小球场'],[153,-173,'东门'],[99,-172.7,'北侧居民巷'],[-48,-81,'西侧支巷'],
    [-62,5.89,'砂子塘路'],[...counter,'地下鐵']]){
    assert.ok(hint(x,z).startsWith(label),'correct walking hint for '+label);
  }
  walk('crossing to the counter',[position.x,position.z],[-8.27,15.5],pavement,counter);
  walk('ramp beside the steps',counter,[-6.8,1.32],[-6.8,5.6],[1.7,5.6]);
  // Sample twice per tread with the previous floor, as the movement code does.
  for(const [x,stairs] of [[-8.27,true],[-6.8,false]]){
    let previous=groundAt(x,5.24);
    assert.equal(previous,0);
    for(let i=1;i<=16;i++){
      const z=5.24-(5.24-1.96)*i/16;
      assert.equal(gallery.collides(x,z,.23,previous),false,'a normal stride can descend');
      const y=groundAt(x,z);
      assert.ok(Math.abs(y+1.15*(stairs?Math.ceil(i/2)/8:i/16))<1e-6);
      assert.equal(gallery.collides(x,z+.205,.23,y),false,'each step can be climbed again');
      previous=y;
    }
  }
  assert.ok(gallery.collides(-8.27,.19),'the service counter stops the player');
  assert.ok(gallery.collides(-1,0),'the folded section of the gate remains solid');
  walk('the entrance and main passage reach the east gate',...walkToEast);
  walk('the residential lane returns to the shop',...walkHome,counter);
  walk('west side of both buildings',...westPath,[-9,-143.4],...courts);
  walk('east side of main building',[5.6,-59],[12.8,-59],[12.8,-64.7],[31.8,-64.7],
    [31.8,-82.8],[29.8,-84],[29.8,-103],[73,-103],[73,-122],[73,-143.4],...courts.slice().reverse());
  walk('cross-court at the east gate',[157,-173],[164,-173],eastCourt);
  walk('loop around the inscribed stone',[6,-89.5],[10.2,-89.5],[12.1,-89.8],[13.9,-90.45],
    [12.35,-91.6],[11.9,-93.6],[12.85,-96.1],[15.45,-97.17],[18.14,-96.1],
    [19.33,-93.62],[18.56,-91.1],[16.32,-89.96],[13.9,-90.45]);
  assert.ok(gallery.collides(1.55,-49),'the statue has a solid plinth');
  assert.ok(gallery.collides(0,-74),'the main building is solid beside the passage');
  assert.ok(gallery.collides(7.3,-68.85),'centre pier in passage');
  for(const [x,z] of courts)for(const s of [-1,1])assert.ok(gallery.collides(x,z+14.71*s),'hoop supports are solid');
  for(const s of [-1,1])assert.ok(gallery.collides(eastCourt[0]+14.71*s,eastCourt[1]),'east yard hoops turn with the court');
  for(const {x,z} of wings)assert.ok(gallery.collides(x,z),'all rear buildings have matching collisions');
  for(const [[x,z],[u,v]] of walls)assert.ok(gallery.collides((x+u)/2,(z+v)/2),'wall segments are solid');
  assert.ok(gallery.collides(150,-181),'cannot walk out beside the east gate');
  assert.ok(gallery.collides(-69,-12.5),'the west lane stops at the corner of the flats');
  assert.ok(gallery.collides(17,-13.1),'the wall closes off the back of the shops');
  assert.ok(!gallery.collides(18,-13.6),'the paved pocket behind the cultural wall stays open');
  assert.ok(gallery.collides(154.07,-177.57),'the bicycle at the east gate is solid');

  const camera=new THREE.PerspectiveCamera(52,1.6,.08,3400),forward=new THREE.Vector3(0,0,-1);
  camera.position.set(counter[0],1.7+groundAt(...counter),counter[1]);
  const cup=scene.getObjectByName('双响炮 · 地下鐵'),note=scene.getObjectByName('给你');
  const pickup=cup.position.clone();
  assert.equal(keepsake.prompt(position,forward),undefined);
  assert.equal(keepsake.prompt(camera.position,forward.clone().negate()),undefined);
  assert.match(keepsake.prompt(camera.position,forward),/双响炮/);
  keepsake.use();
  assert.ok(keepsake.carrying&&keepsake.reading&&!note.visible);
  assert.match(hint(...counter),/纸条/);
  keepsake.use();
  assert.ok(keepsake.carrying&&!keepsake.reading&&note.visible);
  assert.match(hint(...pavement),/双响炮/);
  assert.match(keepsake.prompt(camera.position,forward),/纸条/);
  keepsake.use();
  assert.ok(keepsake.reading);
  camera.position.set(1.7,1.7,-20);
  for(let i=0;i<60;i++)keepsake.follow(camera,1/60);
  assert.ok(!keepsake.reading&&keepsake.carrying&&note.visible,'walking away puts the note away');
  assert.equal(keepsake.prompt(camera.position,forward),undefined);
  assert.ok(cup.position.distanceTo(camera.position)<.8,'the drink travels with the player');
  for(let i=0;i<5;i++){
    const [,z]=tableSites[i];
    const aisle=new THREE.Vector3(15.85,1.7,z+.6);
    assert.ok(!gallery.collides(aisle.x,aisle.z),'the stone bench can be approached on foot');
    const seat=gallery.theme.seat(aisle);
    assert.match(seat.label,/石凳/);
    camera.position.copy(seat.position);
    camera.rotation.set(seat.pitch,seat.yaw,0,'YXZ');
    camera.updateMatrixWorld();
    for(let j=0;j<45;j++)keepsake.follow(camera,1/60,seat);
    assert.ok(cup.position.distanceTo(seat.keepsakePosition)<.001);
    assert.ok(Math.hypot(cup.position.x-17.43,cup.position.z-z)<.58,'the drink rests on the table');
    const projected=cup.position.clone().project(camera);
    assert.ok(Math.max(Math.abs(projected.x),Math.abs(projected.y))<1,'the cup stays in view');
    camera.position.copy(aisle);
    for(let j=0;j<45;j++)keepsake.follow(camera,1/60);
    assert.ok(cup.position.distanceTo(aisle)<.35,'standing picks the cup up again');
  }
  const [door]=gallery.doors;
  settleDoor(gallery,door);
  await gallery.travel('hall');
  assert.equal((await gallery.travel('after-school')).scene,scene,'exercise a cached return');
  assert.ok(!keepsake.carrying&&!keepsake.reading&&note.visible);
  assert.ok(cup.position.equals(pickup)&&cup.scale.equals(new THREE.Vector3(1,1,1)));
  assert.ok(!door.opened&&gallery.collides(door.center.x,door.center.z),'the street exit starts closed on a revisit');
});

test('12 · the raised shopfronts and the lane opposite the gate can be walked both ways',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
  const {scene}=await gallery.travel('after-school');
  const {groundAt}=gallery.theme;
  // Use the same previous-floor constraint as the player on both the ascent
  // and the descent. A flat decal or one tall jump cannot pass as three stairs.
  function traverse(from,to){
    const count=Math.ceil(Math.hypot(to[0]-from[0],to[1]-from[1])/.06);
    let previous=groundAt(...from);
    const levels=new Set();
    for(let i=0;i<=count;i++){
      const x=THREE.MathUtils.lerp(from[0],to[0],i/count);
      const z=THREE.MathUtils.lerp(from[1],to[1],i/count);
      assert.ok(!gallery.collides(x,z,.23,previous),`walk blocked at ${x.toFixed(2)}, ${z.toFixed(2)}`);
      previous=groundAt(x,z);
      levels.add(Math.round(previous*1000));
    }
    return [...levels];
  }
  scene.updateMatrixWorld(true);
  const probe=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,1);
  function stairs(from,to,stepMm){
    const levels=[0,stepMm,2*stepMm,3*stepMm];
    assert.deepEqual(traverse(from,to),levels);
    assert.deepEqual(traverse(to,from),levels.reverse());
    // The mesh must actually support the player at the sampled height.
    for(const t of [.35,.62,.93]){
      const x=THREE.MathUtils.lerp(from[0],to[0],t),z=THREE.MathUtils.lerp(from[1],to[1],t);
      probe.ray.origin.set(x,.85,z);
      const [hit]=probe.intersectObject(scene,true);
      assert.ok(hit&&Math.abs(hit.point.y-groundAt(x,z))<.01,`missing tread at ${x}, ${z}`);
    }
  }
  for(const x of [16.5,25.9])stairs([x,2.86],[x,1.54],160);
  for(const side of [-1,1]){
    const rise=side<0?130:150;
    stairs([side*8.1,19.68],[side*8.1,20.9],rise);
    stairs([side*2.4,23.8],[side*3.48,23.8],rise);
    const turn=[side*3.43,20.85];
    assert.deepEqual(traverse([side*5.1,20.85],turn),[3*rise],'the top landing reaches the corner');
    assert.deepEqual(traverse(turn,[side*3.43,25.6]),[3*rise],'the landing continues beside the window');
    assert.ok(gallery.collides(side*4.1,23.8),'the side windows remain solid');
  }
  const [door]=gallery.doors;
  const {x:doorX,z:end}=door.center;
  assert.ok(end>34,'the return door is set back beyond the corner buildings');
  assert.equal(groundAt(0,23.8),-.11);
  assert.ok(Math.abs(groundAt(doorX,end))<1e-6,'the lane meets the level return threshold');
  const sightline=new THREE.Raycaster(new THREE.Vector3(0,1.59,16.8),new THREE.Vector3(0,0,1),0,12);
  assert.equal(sightline.intersectObject(scene,true).length,0,'the old portal wall no longer closes the view into the lane');
  traverse([1.7,.2],[0,5.55]);
  traverse([0,5.55],[0,end-1]);
  traverse([0,end-1],[0,5.55]);
  assert.ok(Math.abs(doorX)>2.2,'the hall door stands clear of the view down the lane');
  traverse([0,end-1],[doorX,end-1]);
  assert.ok(gallery.collides(doorX,end),'the closed door stops the player');
  assert.equal(gallery.nearbyDoor(new THREE.Vector3(doorX,1.7,end-1),new THREE.Vector3(0,0,1)),door);
  settleDoor(gallery,door);
  assert.ok(gallery.collides(0,end),'the adjoining property gate stays solid');
  assert.equal(gallery.passage(new THREE.Vector3(0,1.7,end+.47)),null);
  for(const side of [-1,1]){
    const x=doorX+side*.81;
    assert.ok(gallery.collides(x,end+.47,.23),'no gap beyond the return trigger beside either jamb');
    for(let offset=0;offset<1;offset+=.025){
      const p=new THREE.Vector3(doorX+side*offset,1.7,end+.47);
      if(!gallery.collides(p.x,p.z,.23))assert.equal(gallery.passage(p),'hall');
    }
  }
  traverse([doorX,end-1],[doorX,end+.47]);
  assert.equal(gallery.passage(new THREE.Vector3(doorX,1.7,end+.47)),'hall');
  await gallery.travel('hall');
});

test('12 · both classroom flights and both dining doors lead to usable seats and tables',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  const {scene,position}=await gallery.travel('after-school');
  const {groundAt,keepsake,startViews}=gallery.theme;
  const diningPoint=(x,z)=>[diningX+x,diningZ+z];
  const standing=(x,z)=>new THREE.Vector3(x,1.7+groundAt(x,z),z);
  // Record every height change in order, including any unexpected dip in a flight.
  function traverse(points){
    let previous=groundAt(...points[0]);
    const levels=[previous];
    for(let i=1;i<points.length;i++){
      const [a,b]=points[i-1],[u,v]=points[i];
      const count=Math.max(1,Math.ceil(Math.hypot(u-a,v-b)/.055));
      for(let j=0;j<=count;j++){
        const x=THREE.MathUtils.lerp(a,u,j/count),z=THREE.MathUtils.lerp(b,v,j/count);
        assert.ok(!gallery.collides(x,z,.23,previous),`blocked at ${x.toFixed(2)}, ${z.toFixed(2)} from ${previous} m`);
        const y=groundAt(x,z);
        if(Math.abs(y-previous)>1e-6)levels.push(y);
        previous=y;
      }
    }
    return levels.map(y=>Math.round(y*1e6)+0); // Normalize -0 at the foot of the stair.
  }
  function roundTrip(points,heights){
    const expected=heights.map(y=>Math.round(y*1e6));
    assert.deepEqual(traverse(points),expected);
    assert.deepEqual(traverse([...points].reverse()),expected.reverse());
  }
  const level=3.6375;
  roundTrip(classroomWalk,Array.from({length:23},(_,i)=>i*level/22));
  roundTrip([[22.24,-105.58],[22.24,-108.28]],[level]);
  roundTrip([classroomWalk.at(-1),[21.18,-112.47]],[level,level+.126]);
  for(const [x,z] of [[7.91,-109.35],[15,-106.66],[16.3,-111.28],[21.91,-112.3]])
    assert.ok(gallery.collides(x,z),'stair divider, classroom wall, desks and lectern stay solid');

  roundTrip(diningWalk,[0,diningHeight,0]);
  for(const door of diningDoors)for(const side of [-1,1]){
    const x=door+side*.75;
    roundTrip([diningPoint(x,-1),diningPoint(x,1.3)],[0,diningHeight]);
    assert.ok(gallery.collides(...diningPoint(door+side*1.32,0)),'dining door jamb');
  }
  for(const z of diningRows)for(const x of diningTables){
    if(z>5&&(x<3||x>32))continue;
    assert.ok(gallery.collides(...diningPoint(x,z)),'dining table');
    for(const dx of [-.42,.42])for(const dz of [-.615,.615])
      assert.ok(gallery.collides(...diningPoint(x+dx,z+dz)),'fixed round stool');
  }
  for(const [x,z] of [[18,9.31],[.472,7.49],[33.91,8.85],[34.642,6.525],[12.52,5.26]])
    assert.ok(gallery.collides(...diningPoint(x,z)),'counter, washbasin, return rack, cart and column');
  assert.equal(gallery.theme.seat(standing(...diningPoint(18,8.18))),undefined);
  roundTrip([diningPoint(1.88,2.83),diningPoint(34.78,2.83)],[diningHeight]);

  scene.updateMatrixWorld(true);
  const probe=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,-1,0),0,.2);
  for(const [x,z] of [[6.66,-107.7],[6.66,-109.25],[6.66,-111.85],[9.07,-110.8],
    [9.07,-107.7],classroomWalk[5],diningWalk[2],diningWalk[3]]){
    const y=groundAt(x,z);
    probe.ray.origin.set(x,y+.16,z);
    assert.ok(probe.intersectObject(scene,true).some(hit=>Math.abs(hit.point.y-y)<.01),
      `missing visible floor at ${x}, ${z}`);
  }
  for(const [id,target] of Object.entries({stairs:classroomWalk[0],classroom:classroomWalk[5],
    dining:diningWalk[1],canteen:diningWalk[2]})){
    const {position:[x,y,z],yaw,pitch}=startViews[id];
    assert.ok([x,y,z,yaw,pitch].every(Number.isFinite));
    assert.ok(Math.abs(y-groundAt(x,z)-1.7)<1e-6,id+' starts at standing height');
    traverse([[x,z],target]);
  }
  for(const [point,label] of [[[6.66,-109],/楼梯/],[classroomWalk[3],/二楼外廊/],[classroomWalk[5],/二楼教室/],
    [diningPoint(4.4,2.85),/食堂/],[diningPoint(4.4,6.7),/洗手池/],[diningWalk[3],/窗口/],[diningPoint(32,8.03),/回收/]])
    assert.match(gallery.theme.locationHint(standing(...point)),label);

  const camera=new THREE.PerspectiveCamera(52,1.6,.08,3400);
  const cup=scene.getObjectByName('双响炮 · 地下鐵');
  assert.match(keepsake.prompt(standing(-8.27,1.32),new THREE.Vector3(0,0,-1)),/双响炮/);
  keepsake.use();keepsake.use();
  const visited=new Set();
  function sit(point,label,tabletop){
    const aisle=standing(...point);
    assert.ok(!gallery.collides(...point),'the seat is reachable from the aisle');
    const seat=gallery.theme.seat(aisle);
    assert.match(seat.label,label);
    visited.add(seat.position.toArray().join(','));
    camera.position.copy(seat.position);
    camera.rotation.set(seat.pitch,seat.yaw,0,'YXZ');
    camera.updateMatrixWorld();
    for(let j=0;j<45;j++)keepsake.follow(camera,1/60,seat);
    assert.ok(cup.position.distanceTo(seat.keepsakePosition)<.001);
    assert.ok(cup.position.distanceTo(tabletop)<.001,'the cup rests on the correct desk or table');
    probe.ray.origin.copy(tabletop);probe.ray.origin.y+=.1;
    assert.ok(probe.intersectObject(scene,true).some(hit=>Math.abs(hit.point.y-tabletop.y)<.01),
      'there is a physical tabletop beneath the cup');
    const projected=cup.position.clone();projected.y+=.092;projected.project(camera);
    assert.ok(Math.max(Math.abs(projected.x),Math.abs(projected.y),Math.abs(projected.z))<1,
      'the drink is in view when seated');
    camera.position.copy(aisle);
    for(let j=0;j<45;j++)keepsake.follow(camera,1/60);
    assert.ok(keepsake.carrying&&cup.position.distanceTo(aisle)<.35,'standing retrieves the drink');
  }
  for(let i=0;i<7;i++)sit([13.87+i*.972,-112.47],/课桌/,
    new THREE.Vector3(14.31+i*.972+.151,level+.781,-111.6175-.21));
  for(const [i,x] of diningTables.entries()){
    if(i===1)continue;
    sit(diningPoint(x+.42,2.83),/食堂/,new THREE.Vector3(diningX+x+.182,.827,diningZ+diningRows[0]-.135));
  }
  assert.equal(visited.size,19,'seven desks and twelve window seats');
  await gallery.travel('hall');
  const revisit=await gallery.travel('after-school');
  assert.ok(revisit.position.equals(position)&&!keepsake.carrying,'a repeat visit starts back on the street');
});

test('12 · campus guide views meet walkable paths at the walls, bookshelf, trellis and courts',async()=>{
  const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
  const {scene}=await gallery.travel('after-school');
  const {startViews,groundAt,locationHint}=gallery.theme;
  const level=3.6375;
  function view(id,label,floor=0){
    assert.ok(startViews[id],`missing campus view ${id}`);
    const {position:[x,y,z],yaw,pitch}=startViews[id];
    assert.ok([x,y,z,yaw,pitch].every(Number.isFinite),id+' has a valid camera');
    assert.ok(Math.abs(groundAt(x,z)-floor)<1e-6,id+' is on the intended floor');
    assert.ok(Math.abs(y-floor-1.7)<1e-6,id+' starts at standing height');
    assert.ok(!gallery.collides(x,z,.23,floor),id+' has room for the player');
    assert.match(locationHint(new THREE.Vector3(x,y,z)),label);
    return [x,z];
  }
  const motto=view('motto',/校训墙/),wall=view('wall',/文化墙/);
  const books=view('books',/书架/,level),vine=view('vine',/紫藤/),court=view('court',/操场/);
  function walk(label,floor,...points){
    for(let i=1;i<points.length;i++)clearPath(gallery,points[i-1],points[i],label,floor);
  }
  walk('gate to motto wall and shaded tables',0,[1.7,-7],[7.4,-7],motto,[7.4,-30],[7.4,-36],wall,[13.2,-61]);
  for(const z of [-7,-19,-30])assert.ok(gallery.collides(13.86,z),'the motto wall stops the player');
  for(const [,z] of tableSites)assert.ok(gallery.collides(21.41,z),'the relief behind each stone table stays solid');

  walk('landing to the shelf and classroom',level,classroomWalk[3],[8.68,-105.61],books,classroomWalk[4]);
  // Probe the projecting front of the case, clear of the old stair divider.
  for(const z of [-106.19,-105.61,-105.03])assert.ok(gallery.collides(8.27,z),'the bookcase occupies the landing');
  const under=[vine,[73,-104.5],[73,-118.5],[73,-122.5]];
  walk('under the vines to the court',0,...under,[73,-143.4],courts.at(-1),court);
  walk('return through the trellis',0,...under.toReversed());
  for(const x of [71.28,74.72])for(const z of [-104.9,-111.5,-118.1])
    assert.ok(gallery.collides(x,z),'the vine supports flank the walk');
  for(const z of [-106.55,-109.85,-113.15,-116.45]){
    assert.ok(gallery.collides(71.45,z),'the photographed shutters close the west side');
    assert.ok(gallery.collides(74.56,z),'the low railing borders the east side');
  }

  // Require visible geometry at the collision face and over the path.
  scene.updateMatrixWorld(true);
  const probe=new THREE.Raycaster(new THREE.Vector3(8.68,level+1.12,-105.61),new THREE.Vector3(-1,0,0),0,.54);
  assert.ok(probe.intersectObject(scene,true).some(hit=>Math.abs(hit.point.x-8.31)<.04),'the shelf meets its footprint');
  probe.set(new THREE.Vector3(73,1.7,-111.5),new THREE.Vector3(0,1,0));
  probe.far=1.7;
  const [canopy]=probe.intersectObject(scene,true);
  assert.ok(canopy&&canopy.point.y>2.3,'the trellis spans the path above head height');
  // The low hedges also block walking. Check that the two runs of panels
  // have actually been built above the greenery facing the player.
  probe.ray.direction.set(1,0,0);
  for(const [x,z] of [[13.33,-20.95],[21.41,tableSites[0][1]],[21.41,tableSites.at(-1)[1]]]){
    probe.ray.origin.set(x-1,1.95,z);
    const [face]=probe.intersectObject(scene,true);
    assert.ok(face&&Math.abs(face.point.x-x)<.08,`missing wall panel at ${x}, ${z}`);
  }
  await gallery.travel('hall');
});

test('12 · projected boundary encloses the five courts and the wings at campus scale',()=>{
  const area=boundary.reduce((sum,[x,z],i)=>{
    const [u,v]=boundary[(i+1)%boundary.length];return sum+x*v-z*u;
  },0)/2;
  assert.ok(area>22000&&area<22200);
  assert.equal(courts.length,4);
  for(const [x,z] of [...courts,eastCourt])assert.ok(insideSchool(x,z));
  for(const {x,z,w,d} of wings)for(const a of [-1,1])for(const b of [-1,1])
    assert.ok(insideSchool(x+w*a/2,z+d*b/2));
});
