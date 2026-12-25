import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {OBB} from 'three/addons/math/OBB.js';
import {createCourtyardRoom} from '../src/courtyard-room.ts';
import {MILLENNIUM_SITES} from '../src/millennium-models.ts';
import {setGlassMode} from '../src/optimized-glass.ts';
import {DreamGallery} from '../src/dream-gallery.ts';
import {createDreamDoor,ROOM_DIRECTORY} from '../src/portals.ts';
const gradient={addColorStop(){}};
const context=new Proxy({},{get:(_,name)=>name==='createRadialGradient'||name==='createLinearGradient'?()=>gradient:name==='measureText'?t=>({width:String(t).length*8}):()=>{},set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>context})};

const schoolLaneNames=['新华书店','外梯晒台楼','红星照相馆','蓝窗天井楼','水暖家属楼','红星镇第一小学'];
const parkNames=['荷塘曲桥园','月台音乐园','棋廊公园','星星儿童公园','晨光健身园'];
const marketNames=['万家福百货超市','大丰仓储超市','丰登供销超市','海星量贩广场','团圆食品大卖场'];
const shuishanNames=['提篮门洞楼','半月晒台楼','三脊瓦舍','楔角公寓','纺机锯齿楼','棋盘花台楼','双井回廊楼','方箱水塔楼','竹帘里','蓝玻梯塔楼','红星山花楼','葡萄架联排','风车四单元','折返坡廊楼','琉璃灯亭楼'];
const yinxingNames=['红砖拱廊一舍','雁翅新村','筒廊七舍','花格梯间楼','白鹭封火楼','三叶电梯楼','望月环院','海螺梯舍','青阶台院','琥珀飘窗楼'];
const wutongNames=['梧桐三单元','月牙湾公寓','合欢天井楼','红瓦双阁','青禾架空楼','榆钱双子楼','云梯叠院','邮电弧角楼','锦屏错层楼','桂冠里十二层'];
const dongfengNames=['永久车行','春燕裁缝铺','石磨豆腐坊','丰收粮站','槐荫广播站','海燕录像厅','职工乒乓球馆','东风印刷厂','小燕子托儿所','信鸽里二舍'];
const westNames=['槐荫路邮政支局','工人电影院','红旗职工食堂','槐树里卫生所','永安钟表修理铺'];
const homeNames=['棉纺一舍','青瓷里','铁路双户院','轴承厂家属楼','石榴台'];
const civicNames=['社区活动室','少年宫','图书馆','副食商场'];
const extraLandmarkNames=['银河旱冰场','蓝鲸音像店'];

test('the three relocated old-street models retain glazed interiors and their shared atlas',()=>{
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene);scene.updateMatrixWorld(true);
 const models=MILLENNIUM_SITES.map(s=>scene.getObjectByName(`Millennium model · ${s.id}`));
 assert.ok(models.every(Boolean));assert.equal(room.id,'courtyard');
 assert.deepEqual(MILLENNIUM_SITES.map(s=>s.id),['drinks','telecom','computer']);
 assert.equal(scene.getObjectByName('Millennium model · bathhouse'),undefined);
 assert.ok(!room.blocks(8,-53,.23) && room.colliders.every(b=>!b.clone().expandByScalar(.23).containsPoint(new THREE.Vector3(8,1,-53))));
 const textures=new Set();let calls=0,triangles=0,glazing=0;
 models.forEach(model=>model.traverse(o=>{
  if(!o.isMesh)return;calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
  for(const attr of Object.values(o.geometry.attributes))assert.ok([...attr.array].every(Number.isFinite));
  assert.ok(o.geometry.attributes.position.count>0);
  if(o.material.map)textures.add(o.material.map);
  if(o.material.isMeshPhysicalMaterial){glazing++;assert.equal(o.castShadow,false);}
 }));
 assert.equal(textures.size,1,'shared signage atlas');
 assert.ok(glazing>=3,'each reference includes real glazed details');
 assert.ok(calls<100,`${calls} room draw batches`);assert.ok(triangles<550000,`${triangles} triangles`);
 setGlassMode(scene,'off');
 const hasRefraction=model=>model.children.some(o=>o.isMesh&&o.material.transmission>0);
 assert.ok(models.every(m=>!hasRefraction(m)),'low graphics avoids the extra refraction pass');
 setGlassMode(scene,'balanced');assert.ok(models.every(hasRefraction),'balanced graphics keeps the distinctive curved glass on every model');
 for(let i=0;i<models.length;i++){
  const b=new THREE.Box3().setFromObject(models[i]);assert.ok(b.min.x>room.bounds.minX&&b.max.x<room.bounds.maxX);
  assert.ok(b.min.z>room.bounds.minZ&&b.max.z<room.bounds.maxZ);assert.ok(b.max.y>2.8);
  for(let j=i+1;j<models.length;j++)assert.equal(b.intersectsBox(new THREE.Box3().setFromObject(models[j])),false,'models never overlap');
 }
});

test('02 opens into the combined courtyard and its environment unloads on return',async()=>{
 const sunset=new THREE.Scene(),door=createDreamDoor(sunset,0,6,Math.PI,'01','Sunset','#fff');
 const gallery=new DreamGallery(sunset,[],door),entry=ROOM_DIRECTORY.find(r=>r.id==='courtyard');
 assert.equal(entry.number,'02');
 await gallery.travel('hall');assert.equal(gallery.hall.doors.has('millennium'),false);
 const portal=gallery.hall.doors.get('courtyard');
 const {x,z}=portal.center;
 assert.equal(gallery.collides(x,z),true);portal.toggle();for(let i=0;i<90;i++)gallery.update(i/60,1/60);
 assert.equal(gallery.collides(x,z),false);assert.equal(gallery.passage(portal.center.clone().addScaledVector(portal.normal,-.4)),'courtyard');
 const arrival=await gallery.travel('courtyard');assert.equal(gallery.collides(arrival.position.x,arrival.position.z),false);
 const returnDoor=gallery.doors[0];returnDoor.toggle();for(let i=0;i<90;i++)gallery.update(i/60,1/60);
 assert.equal(gallery.passage(new THREE.Vector3(0,1.7,6.5)),'hall');
 const old=gallery.scene,environment=old.userData.environmentTexture;let disposed=0;
 assert.equal(environment.isCanvasTexture,true);
 assert.equal(environment.image.width,512);assert.equal(environment.image.height,256);
 environment.addEventListener('dispose',()=>disposed++);
 await gallery.travel('hall');assert.equal(old.children.length,0);assert.equal(disposed,1,'room-owned reflection texture is released on exit');
});

test('the original courtyard landmarks have separate lots and a continuous walking route to each relocated storefront',()=>{
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene);
 scene.updateMatrixWorld(true);
 const originals=['县城电子城','县城宾馆','槐树里三号楼','新时空游戏城'].map(name=>scene.getObjectByName(name));
 assert.ok(originals.every(Boolean));
 function orientedLot(model){
  const local=new THREE.Box3(),inverse=model.matrixWorld.clone().invert();
  model.traverse(mesh=>{
   if(!mesh.isMesh)return;
   const shape=mesh.isInstancedMesh?mesh:mesh.geometry;
   if(!shape.boundingBox)shape.computeBoundingBox();
   local.union(shape.boundingBox.clone().applyMatrix4(inverse.clone().multiply(mesh.matrixWorld)));
  });
  return new OBB(local.getCenter(new THREE.Vector3()).applyMatrix4(model.matrixWorld),
   local.getSize(new THREE.Vector3()).multiply(model.scale).multiplyScalar(.5),
   new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(model.rotation)));
 }
 const boxes=originals.map(orientedLot);
 for(const name of civicNames){
  const model=scene.getObjectByName(name);assert.ok(model);
  const box=orientedLot(model);assert.ok(boxes.every(b=>!b.intersectsOBB(box)),name+' has a separate lot');boxes.push(box);
  const front=model.localToWorld(new THREE.Vector3(0,0,6.4));
  const route=[[0,4.55],[0,-15.15],[24,-15.15],[24,-25.5],[front.x,-25.5],[front.x,front.z]];
  for(let i=1;i<route.length;i++)walk(route[i-1],route[i]);
 }
 const passage=scene.getObjectByName('社区活动室');
 const ends=[4.4,-4.4].map(z=>passage.localToWorld(new THREE.Vector3(.75,0,z)));
 walk([ends[0].x,ends[0].z],[ends[1].x,ends[1].z]);
 const stops={drinks:[[0,.8]],telecom:[[0,4.35],[23.5,4.35]],computer:[[0,-50.5]]};
 function walk(a,b){
  const steps=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.12);
  for(let i=0;i<=steps;i++){
   const x=THREE.MathUtils.lerp(a[0],b[0],i/steps),z=THREE.MathUtils.lerp(a[1],b[1],i/steps);
   assert.ok(x>room.bounds.minX && x<room.bounds.maxX && z>room.bounds.minZ && z<room.bounds.maxZ);
   assert.equal(room.blocks(x,z,.23),false,`building blocks route at ${x},${z}`);
   assert.ok(room.colliders.every(b=>x+.23<=b.min.x||x-.23>=b.max.x||z+.23<=b.min.z||z-.23>=b.max.z),`street furniture blocks route at ${x},${z}`);
  }
 }
 const originalApproaches=[
  [[0,-25],[-13.5,-25],[-13.5,-30.5]], // Electronics
  [[0,-25],[12.2,-25],[12.2,-30.5]], // Hotel
  [[0,-13],[-12.0,-13]], // Flats
  [[0,-10.5],[9.5,-10.5]], // Arcade
 ];
 for(const approach of originalApproaches){
  const route=[[0,4.55],...approach];
  for(let i=1;i<route.length;i++)walk(route[i-1],route[i]);
 }
 for(const site of MILLENNIUM_SITES){
  const matches=scene.getObjectsByProperty('name','Millennium model · '+site.id);assert.equal(matches.length,1);
  const model=matches[0],box=new THREE.Box3().setFromObject(model);
  assert.ok(box.min.z>room.bounds.minZ && box.max.z<room.bounds.maxZ);
  assert.ok(box.min.x>room.bounds.minX && box.max.x<room.bounds.maxX);
  const lot=orientedLot(model);assert.ok(boxes.every(b=>!b.intersectsOBB(lot)),site.name+' occupies a separate lot');boxes.push(lot);
  assert.ok(room.blocks(model.position.x,model.position.z,.23));
  const front=model.localToWorld(new THREE.Vector3(0,0,site.depth/2+1));
  const route=[[0,4.55],...stops[site.id],[front.x,front.z]];
  for(let i=1;i<route.length;i++)walk(route[i-1],route[i]);
 }
});

test('the five New Year supermarkets are walkable from the gate, with working two-way doors and stocked side aisles',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined,0,true);
 const {position}=await gallery.travel('courtyard'),room=gallery.theme;
 const eye=position.clone(),radius=.23;
 function walk(to){
  const from=eye.clone(),steps=Math.max(1,Math.ceil(from.distanceTo(to)/.10));
  for(let i=1;i<=steps;i++){
   room.updateViewer(eye,.03);
   eye.lerpVectors(from,to,i/steps);
   assert.equal(gallery.collides(eye.x,eye.z,radius,0),false,'blocked at '+eye.toArray());
  }
 }
 const outside=(x,z)=>new THREE.Vector3(x,1.7,z);
 const east=[[0,-15.15],[24,-15.15],[24,-25.6],[85,-25.6]];
 const ways=[
  [[0,4.35],[22.6,4.35],[22.6,10.5],[35.8,10.5],[35.8,46.8],[-48,46.8]],
  [[0,-24.4],[-44,-24.4],[-44,-20.7],[-67,-20.7],[-75,-24],[-117,-24],[-117,-83]],
  [[0,4.35],[22.6,4.35],[22.6,10.5],[35.8,10.5],[35.8,13.8],[83.5,13.8]],
  [...east,[85,-54.3],[112.9,-54.3],[112.9,-61],[153,-61],[153,-83]],
  [[0,-79],[28.8,-79],[28.8,-109],[38,-109],[38,-143],[55,-143]]
 ];
 const layout=[
  [8.9,-10.5,-8.35,-.6],[10.4,-14.4,-9,-4.68],[8.3,-7.8,-4.46,1.40],
  [9.2,-10.0,-5.34,.42],[8.8,-9.35,-5.43,.49],
 ];
 const wrappers=new Set();
 for(const [i,name] of marketNames.entries()){
  const [front,sideAisle,shelfX,shelfZ]=layout[i],shop=gallery.scene.getObjectByName(name);
  const point=(x,z)=>shop.localToWorld(new THREE.Vector3(x,1.7,z));
  const blocked=(x,z)=>{const p=point(x,z);return gallery.collides(p.x,p.z,radius,0);};
  const leaves=shop.getObjectsByProperty('name','平移玻璃门');
  assert.equal(leaves.length,2,name);
  shop.getObjectByName('年货').traverse(o=>{if(o.material?.map)wrappers.add(o.material.map);});
  const route=ways[i].map(([x,z])=>outside(x,z)),threshold=front-.16;
  for(const p of route)walk(p);walk(point(0,front+4.4));room.updateViewer(eye,2);
  assert.ok(blocked(0,threshold),name+' closes with the shopper outside');
  walk(point(0,threshold));room.updateViewer(eye,2);
  assert.ok(leaves.every(leaf=>Math.abs(leaf.position.x)>2),name+' holds both leaves open at the threshold');
  assert.equal(blocked(0,threshold),false);
  assert.ok(blocked(5,front),name+' fixed shop glazing stays solid');
  assert.ok(blocked(shelfX,shelfZ),name+' display stays solid');
  for(const [x,z] of [[0,-front+1.45],[sideAisle,-front+1.45],[sideAisle,front-2.60],[sideAisle,-front+1.45],[0,-front+1.45]])walk(point(x,z));
  assert.ok(blocked(0,threshold),name+' closes while shopping');
  walk(point(0,threshold));assert.equal(blocked(0,threshold),false,name+' reopens from inside');
  walk(point(0,front+4.4));room.updateViewer(eye,2);assert.ok(blocked(0,threshold));
  for(const p of route.reverse())walk(p);walk(position);
 }
 assert.equal(wrappers.size,1,'all five stores share one packaging atlas');
 let disposals=0;for(const map of wrappers)map.addEventListener('dispose',()=>disposals++);
 await gallery.travel('hall');assert.equal(disposals,1,'leaving the room releases the goods atlas');
});

test('random hands-off tours circle all 84 neighbourhood landmarks with clear front and rear views, even across reshuffles',()=>{
 let seed=88671;const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene,random),ride=room.airship;
 const landmarks=[...parkNames,...marketNames,...shuishanNames,...yinxingNames,...wutongNames,...dongfengNames,...homeNames,...westNames,...civicNames,...schoolLaneNames,...extraLandmarkNames,'县城电子城','县城宾馆','槐树里三号楼','新时空游戏城',
  ...MILLENNIUM_SITES.map(s=>'Millennium model · '+s.id)].map(n=>scene.getObjectByName(n));
 const subjects=new Set(landmarks.map(m=>m.userData.tourName??m.name));
 const n=subjects.size;assert.equal(n,84);
 const models=landmarks.concat(scene.children.filter(o=>o.name.startsWith('家属楼 · ')));
 assert.equal(models.length,n+54);
 const boxes=models.map(m=>new THREE.Box3().setFromObject(m));
 const eye=new THREE.Vector3(),front=new THREE.Vector3(),look=new THREE.Vector3(),previous=new THREE.Vector3();
 const target=new THREE.Vector3(),hit=new THREE.Vector3(),ray=new THREE.Ray(),envelope=new THREE.Box3();
 const seen=[],counts=new Map(),errors=[],previousDeck=new THREE.Vector3();
 const lowNeighbours=new Set(['红星镇第一小学','槐荫广播站','外梯晒台楼','石榴台','轴承厂家属楼']);
 let active=null,seconds=0;
 while(seen.length<2*n+1 && seconds<n*340){
  const dt=.25;seconds+=dt;ride.advance(dt);ride.passengerPosition(eye);
  if(seconds>dt)assert.ok(Math.abs(ride.craft.position.y-previousDeck.y)<.82,'smooth height changes when leaving or rejoining an orbit');
  previousDeck.copy(ride.craft.position);
  if(lowNeighbours.has(ride.subject))assert.ok(ride.craft.position.y<19.5,'nearby towers allow a low view of '+ride.subject);
  const {yaw,pitch}=ride.passengerView(eye,dt);
  look.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  if(seconds>dt)assert.ok(look.angleTo(previous)<.073,'gentle change of gaze');previous.copy(look);
  assert.equal(ride.craft.rotation.x,0);assert.equal(ride.craft.rotation.z,0);
  envelope.setFromObject(ride.craft).expandByScalar(.35);
  const obstacle=boxes.findIndex(b=>b.intersectsBox(envelope));
  if(obstacle>=0)assert.fail(JSON.stringify([ride.subject,models[obstacle].name,ride.craft.position,envelope,boxes[obstacle]]));
  if(ride.subject && ride.subject!==active){
   assert.ok(subjects.has(ride.subject),ride.subject+' must be a reference building');
   active=ride.subject;seen.push(active);counts.set(active,[0,0,0,0]);
  }
  if(!ride.subject){
   if(active){
    const countsForVisit=counts.get(active);
    if(countsForVisit.some(n=>n<1.5))errors.push([active,countsForVisit]);
   }
   active=null;continue;
  }
  const i=models.findIndex(m=>(m.userData.tourName??m.name)===active),model=models[i],box=boxes[i];
  // Test the outer face of the world bounds along each authored facade direction.
  target.copy(model.position);target.y=box.max.y*.60;
  front.copy(eye).sub(target);const angle=Math.atan2(front.x,front.z)-model.rotation.y;
  const axis=Math.round(angle/(Math.PI/2)),side=THREE.MathUtils.euclideanModulo(axis,4);
  if(Math.abs(angle-axis*Math.PI/2)>.36)continue;
  ray.set(target,front.clone().setY(0).normalize());
  ray.intersectBox(box,hit);target.x=hit.x;target.z=hit.z;
  front.copy(target).sub(eye);const distance=front.length();ray.set(eye,front.normalize());
  if(look.angleTo(front)<.49 && !boxes.some((b,j)=>j!==i && ray.intersectBox(b,hit) && hit.distanceTo(eye)<distance-.1))
    counts.get(active)[side]+=dt;
 }
 assert.equal(seen.length,2*n+1);
 for(const start of [0,n])assert.deepEqual(new Set(seen.slice(start,start+n)),subjects);
 assert.notDeepEqual(seen.slice(0,n),seen.slice(n,2*n));
 assert.notEqual(seen[n-1],seen[n]);assert.notEqual(seen[2*n-1],seen[2*n]);
 assert.deepEqual(errors,[]);
 function direction(dt){
  const {pitch,yaw}=ride.passengerView(eye,dt);
  return new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
 }
 const focus=direction(0),initialYaw=ride.passengerView(eye,0).yaw;
 ride.lookAround(1.4,.18);const away=direction(0);
 assert.ok(Math.abs(ride.passengerView(eye,0).yaw-initialYaw-1.4)<1e-8);assert.ok(away.angleTo(direction(1.9))<1e-6);
 for(let i=0;i<120;i++)direction(.1);
 assert.ok(focus.angleTo(direction(0))<.001);
 ride.lookAround(-1,1);ride.beginTour();assert.ok(focus.angleTo(direction(0))<1e-6);
 const saved=ride.passengerPosition(new THREE.Vector3()),subject=ride.subject;
 ride.advance(600,false);ride.beginTour();
 assert.ok(saved.distanceTo(ride.passengerPosition(eye))<1e-8 && ride.subject===subject,'waiting at the station preserves the tour');
 const gate=new THREE.Vector3(0,1.7,4.55);assert.ok(ride.canBoard(gate));assert.equal(ride.canBoard(eye),false);
 const ground=ride.landingPosition(eye);assert.equal(ground.y,1.7);assert.ok(!room.blocks(ground.x,ground.z,.23));
 assert.ok(room.colliders.every(b=>!b.clone().expandByScalar(.23).containsPoint(ground)));
});

test('the original five west-street shops and five homes retain accessible entrances',()=>{
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene);
 const previous=[];
 function walk(x,z,xx,zz){
  const n=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.12));
  for(let j=0;j<=n;j++){
   const px=x+(xx-x)*j/n,pz=z+(zz-z)*j/n,r=.23;
   assert.ok(px>room.bounds.minX && pz>room.bounds.minZ && pz<room.bounds.maxZ && !room.blocks(px,pz,r));
   assert.ok(room.colliders.every(b=>px+r<=b.min.x||px-r>=b.max.x||pz+r<=b.min.z||pz-r>=b.max.z),`blocked at ${px},${pz}`);
  }
 }
 walk(0,4.55,0,-24.4);walk(0,-24.4,-44,-24.4);
 for(const name of westNames){
  const model=scene.getObjectByName(name);assert.ok(model,name);
  const bounds=new THREE.Box3().setFromObject(model);
  assert.ok(previous.every(b=>!bounds.intersectsBox(b)));previous.push(bounds);
  const {x,z}=model.position;
  assert.ok(room.colliders.some(b=>b.containsPoint(new THREE.Vector3(x,1,z))),name+' has solid walls');
  const approach=model.localToWorld(new THREE.Vector3(0,0,name==='工人电影院'?5.9:5.6));
  if(name==='工人电影院'){
   walk(153,-61,153,z);walk(153,z,approach.x,approach.z);
  }else{walk(-44,-24.4,-44,z);walk(-44,z,approach.x,approach.z);}
 }
 walk(-44,-24.4,-44,-64);walk(-44,-64,-51,-64);
 walk(-51,-64,-51,-90.3);walk(-51,-90.3,-26.3,-90.3);walk(-26.3,-90.3,-26.3,-79);walk(-26.3,-79,0,-79);
 for(const [i,name] of homeNames.entries()){
  const home=scene.getObjectByName(name);assert.ok(home,name);
  const bounds=new THREE.Box3().setFromObject(home);assert.ok(previous.every(b=>!bounds.intersectsBox(b)));previous.push(bounds);
  const point=(x,z)=>home.localToWorld(new THREE.Vector3(x,1,z));
  const localRoutes=[[[-5.7,5],[-5.7,3.2]],[[4.4,5],[4.4,1.52]],[[1.38,6.5],[1.38,3.35]],[[-4.1,4.8],[-4.1,3.16]],[[-4.58,4.8],[-4.58,3.68]]];
  const path=localRoutes[i].map(([x,z])=>point(x,z));
  walk(-51,-64,-51,path[0].z);walk(-51,path[0].z,path[0].x,path[0].z);
  walk(path[0].x,path[0].z,path[1].x,path[1].z);
  assert.ok(room.colliders.some(b=>b.containsPoint(point(i===3?-4.1:0,0))),name+' has solid masonry');
  if(i===3){const a=point(1.1,4),b=point(1.1,.1);walk(a.x,a.z,b.x,b.z);}
 }
});

test('the Dongfeng landmarks retain distinct lots and walkable shop entrances after redistribution',()=>{
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene);
 scene.updateMatrixWorld(true);
 function walk(a,b){
  const steps=Math.max(1,Math.ceil(a.distanceTo(b)/.12));
  for(let j=0;j<=steps;j++){
   const {x,z}=a.clone().lerp(b,j/steps),r=.23;
   assert.ok(!room.blocks(x,z,r) && room.colliders.every(box=>
    x+r<=box.min.x||x-r>=box.max.x||z+r<=box.min.z||z-r>=box.max.z),'obstructed approach at '+[x,z]);
  }
 }
 const pt=(x,z)=>new THREE.Vector3(x,1,z);
 const route=[[0,4.55],[0,-15.15],[24,-15.15],[24,-25.6],[85,-25.6]].map(([x,z])=>pt(x,z));
 for(let j=1;j<route.length;j++)walk(route[j-1],route[j]);
 walk(pt(85,-25.6),pt(85,-54.3));walk(pt(85,-54.3),pt(59,-54.3));
 const doors=[[-3.25,3.2],[2.62,3.2],[2.98,3.2],[-.23,3.2],[-2.32,3.2],
             [0,3.55],[2.63,2.28],[-4.26,3.68],[0,2.47],[0,3.28]];
 const bounds=[];
 for(const [i,name] of dongfengNames.entries()){
  const model=scene.getObjectByName(name);assert.ok(model,name);
  const box=new THREE.Box3().setFromObject(model);
  assert.ok(bounds.every(b=>!box.intersectsBox(b)));bounds.push(box);
  assert.ok(box.max.x<room.bounds.maxX && box.max.z<room.bounds.maxZ && box.min.z>room.bounds.minZ);
  const [x,z]=doors[i],door=model.localToWorld(pt(x,z));
  const spine=({'永久车行':-160,'石磨豆腐坊':-117,'春燕裁缝铺':47,'职工乒乓球馆':31,'小燕子托儿所':-5})[name]??85;
  walk(pt(spine,door.z),door);
  const interior=model.localToWorld(pt(i===0?-2:0,0));
  assert.ok(room.colliders.some(b=>b.containsPoint(interior)),name+' has solid walls');
 }
});

function walkableSegment(gallery,ax,az,bx,bz,spacing=.12){
 const steps=Math.max(1,Math.ceil(Math.hypot(bx-ax,bz-az)/spacing));
 const floor=gallery.theme.groundAt;
 let previous=floor(ax,az);
 for(let i=0;i<=steps;i++){
  const x=ax+(bx-ax)*i/steps,z=az+(bz-az)*i/steps;
  if(gallery.collides(x,z,.23,previous))return false;
  previous=floor(x,z);
 }
 return true;
}

function assertWalkingRoute(gallery,points){
 for(let i=1;i<points.length;i++)
  assert.ok(walkableSegment(gallery,...points[i-1],...points[i]),'blocked walk from '+points[i-1]+' to '+points[i]);
}

// Flood-fill the walking surface from an established route. On ramps and steps
// the same point may be accessible from one direction but too high from another.
function assertConnectedUnitDoors(gallery,homes,start,{x0,z0,w,h},stops){
 const cell=.5,visited=new Uint8Array(w*h),floor=gallery.theme.groundAt;
 const index=(x,z)=>Math.round((x-x0)/cell)+Math.round((z-z0)/cell)*w;
 const queue=[index(...start)];visited[queue[0]]=1;
 const neighbours=[[1,0],[-1,0],[0,1],[0,-1]];
 for(let head=0;head<queue.length;head++){
  const id=queue[head],ix=id%w,iz=Math.floor(id/w);
  const x=x0+ix*cell,z=z0+iz*cell,y=floor(x,z);
  for(const [dx,dz] of neighbours){
   const xx=ix+dx,zz=iz+dz;
   if(xx<0||xx>=w||zz<0||zz>=h)continue;
   const next=xx+zz*w;if(visited[next])continue;
   const midX=x+dx*cell/2,midZ=z+dz*cell/2;
   if(gallery.collides(midX,midZ,.23,y) || gallery.collides(x0+xx*cell,z0+zz*cell,.23,floor(midX,midZ)))continue;
   visited[next]=1;queue.push(next);
  }
 }
 for(const home of homes){
  const doors=home.getObjectsByProperty('name','住宅单元门牌');assert.ok(doors.length>0,home.name+' needs a unit entrance');
  for(const door of doors)stops.push([home.name,door.localToWorld(new THREE.Vector3(0,0,.82))]);
 }
 for(const [name,p] of stops){
   const ix=Math.round((p.x-x0)/cell),iz=Math.round((p.z-z0)/cell);
   const connected=[[0,0],...neighbours].some(([dx,dz])=>{
    const xx=ix+dx,zz=iz+dz;
    return xx>=0 && xx<w && zz>=0 && zz<h && visited[xx+zz*w] && walkableSegment(gallery,x0+xx*cell,z0+zz*cell,p.x,p.z);
   });
   assert.ok(connected,name+' entrance is cut off at '+[p.x,p.z]);
 }
}

test('each neighbourhood mixes all four uses and its parks, services and residential doors connect to the main gate',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');const scene=gallery.scene,places=scene.userData.streetDirectory;
 assert.equal(places.length,84+54);assert.equal(new Set(places.map(p=>p.name)).size,places.length);
 const stops=[];
 for(const park of parkNames){
  const g=scene.getObjectByName(park),p=places.find(item=>item.name===park);
  const nearby=places.filter(item=>item.district===p.district);
  assert.equal(nearby.filter(item=>item.kind==='超市').length,1);
  assert.equal(nearby.filter(item=>item.kind==='公园').length,1);
  for(const kind of ['超市','住宅','邻里设施'])assert.ok(nearby.some(item=>item.kind===kind && Math.hypot(item.x-p.x,item.z-p.z)<72),park+' needs local '+kind);
  const box=new THREE.Box3().setFromObject(g);
  for(const o of scene.children.filter(o=>o.userData.placeKind && o!==g))
    assert.ok(!box.intersectsBox(new THREE.Box3().setFromObject(o)),park+' overlaps '+o.name);
  for(const side of [-1,1])stops.push([park,g.localToWorld(new THREE.Vector3(side*(p.w/2-1),0,0))]);
 }
 for(const [i,name] of dongfengNames.entries()){
  const [x,z]=[[-3.25,3.2],[2.62,3.2],[2.98,3.2],[-.23,3.2],[-2.32,3.2],[0,3.55],[2.63,2.28],[-4.26,3.68],[0,2.47],[0,3.28]][i];
  stops.push([name,scene.getObjectByName(name).localToWorld(new THREE.Vector3(x,0,z))]);
 }
 const homes=[...wutongNames,...yinxingNames,...shuishanNames].map(name=>scene.getObjectByName(name));
 assertConnectedUnitDoors(gallery,homes,[0,4.5],{x0:-206,z0:-178,w:802,h:528},stops);
 const bridge=[[-13.5,-.45],[-11.5,-.45],[-5,-.45],[-1.9,1.9],[3.3,1.9],[6.65,-.85],[11.55,-.85],[13.55,-.85]].map(([x,z])=>[10+x,66+z]);
 assertWalkingRoute(gallery,bridge);assert.ok(gallery.collides(10,63,.23,0));
 assert.ok(gallery.theme.groundAt(10,67.9)>.20);
});

test('the ten Wutong residences retain their silhouettes and open ground passages after redistribution',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');const scene=gallery.scene;scene.updateMatrixWorld(true);
 const homes=wutongNames.map(n=>scene.getObjectByName(n));assert.ok(homes.every(Boolean));
 const walls=scene.children.filter(o=>o.name.startsWith('家属楼 · ')).map(o=>new THREE.Box3().setFromObject(o));
 const bounds=homes.map(o=>new THREE.Box3().setFromObject(o)),heights=[];
 for(let i=0;i<homes.length;i++){
  const box=bounds[i],size=box.getSize(new THREE.Vector3());
  assert.ok(size.y>22 && size.y<42 && Math.max(size.x,size.z)>=14 && Math.min(size.x,size.z)>=9,homes[i].name+' reads as a substantial residential block');
  assert.ok(![...walls,...bounds.slice(0,i)].some(b=>b.intersectsBox(box)),homes[i].name+' needs its own walkable lot');
  heights.push(size.y);
 }
 assert.ok(Math.max(...heights)-Math.min(...heights)>12,'a varied roofline');
 const clear=(x,z)=>!gallery.collides(x,z,.23,0);
 function walk(x,z,xx,zz){
  const steps=Math.max(1,Math.ceil(Math.hypot(xx-x,zz-z)/.14));
  for(let j=0;j<=steps;j++)assert.ok(clear(x+(xx-x)*j/steps,z+(zz-z)*j/steps),'walk blocked on '+[x,z,xx,zz]);
 }
 // Follow the signed route from the gate through the school lane to the new cross street.
 const path=[[0,4.55],[0,-79],[28.8,-79],[28.8,-109],[38,-109],[38,-143]];
 for(let i=1;i<path.length;i++)walk(...path[i-1],...path[i]);

 function local(name,x,z){return scene.getObjectByName(name).localToWorld(new THREE.Vector3(x,1,z));}
 function passage(name,x,from,to){
  const a=local(name,x,from),b=local(name,x,to);walk(a.x,a.z,b.x,b.z);
 }
 passage('青禾架空楼',0,7.2,-6);passage('榆钱双子楼',0,7,-7);passage('合欢天井楼',0,9.1,-1.71);
 for(const [name,x,z] of [['青禾架空楼',3.18,3.86],['榆钱双子楼',6.66,0],['合欢天井楼',0,-4],['邮电弧角楼',6,0],['桂冠里十二层',0,0]]){
  const p=local(name,x,z);assert.ok(!clear(p.x,p.z),name+' walls and supports stop the player');
 }
 const elbow=local('邮电弧角楼',-5,-4.8);assert.ok(clear(elbow.x,elbow.z),'the inside corner of the L remains walkable');
});

test('the ten Yinxing homes connect to both old streets, including the arcade, ring court and raised terrace',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');const scene=gallery.scene;scene.updateMatrixWorld(true);
 const homes=yinxingNames.map(n=>scene.getObjectByName(n));assert.ok(homes.every(Boolean));
 const existingHomes=new Set([...wutongNames,...dongfengNames]);
 const others=scene.children.filter(o=>o.name.startsWith('家属楼 · ') || existingHomes.has(o.name));
 const occupied=others.map(o=>new THREE.Box3().setFromObject(o));
 for(const home of homes){
  const b=new THREE.Box3().setFromObject(home);
  assert.ok(b.max.y>20 && b.max.x-b.min.x>=8 && b.max.z-b.min.z>=15,home.name+' has a full residential block');
  assert.ok(occupied.every(other=>!b.intersectsBox(other)),home.name+' needs its own lot');occupied.push(b);
 }
 assertWalkingRoute(gallery,[[0,4.55],[0,-15.15],[24,-15.15],[24,-25.6],[85,-25.6],[85,-54.3],[112.9,-54.3],[112.9,-61],[153,-61]]);
 assertWalkingRoute(gallery,[[38,-143],[151.5,-143]]);

 function local(name,x,z){
  const p=scene.getObjectByName(name).localToWorld(new THREE.Vector3(x,0,z));
  return [p.x,p.z];
 }
 const on=(name,points)=>points.map(([x,z])=>local(name,x,z));
 assertWalkingRoute(gallery,on('红砖拱廊一舍',[[-12,3.65],[12,3.65]]));
 assertWalkingRoute(gallery,on('望月环院',[[0,12],[0,-12]]));
 for(const bay of [-4,-2,0,2]){
  const x=bay*23.7/9;
  assertWalkingRoute(gallery,on('筒廊七舍',[[x+.55,6.0],[x+.55,4.39],[x,3.65]]));
 }
 for(const [home,x,z] of [['红砖拱廊一舍',-10.65,4.60],['望月环院',7,0],['海螺梯舍',7.20,5.11],['三叶电梯楼',0,0]]){
  const at=local(home,x,z);assert.ok(gallery.collides(...at,.23,0),home+' has a solid support or wall');
 }
 const terrace=on('青阶台院',[[-11.4,7],[-3.6,7],[-2,7],[-2,5.6],[5.31,5.6],[5.31,8.65]]);
 assertWalkingRoute(gallery,[...terrace,...terrace.slice(0,-1).reverse()]);
 const floor=gallery.theme.groundAt;
 assert.deepEqual([floor(...terrace[0]),floor(...terrace[3]),floor(...terrace.at(-1))],[0,1.08,0]);
 assert.equal(walkableSegment(gallery,...local('青阶台院',2,8.1),...local('青阶台院',2,4.8)),false,'street-level players cannot climb the retaining wall');
});

test('all fifteen western residences have walkable unit doors, through passages and a continuous two-flight ramp',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');const scene=gallery.scene;scene.updateMatrixWorld(true);
 const homes=shuishanNames.map(name=>scene.getObjectByName(name));assert.ok(homes.every(Boolean));
 const others=new Set([...wutongNames,...homeNames,...westNames]);
 const bounds=scene.children.filter(o=>o.name.startsWith('家属楼 · ')||others.has(o.name)).map(o=>new THREE.Box3().setFromObject(o));
 for(const home of homes){
  const b=new THREE.Box3().setFromObject(home);
  assert.ok(b.max.y>17 && b.max.y<43 && Math.max(b.max.x-b.min.x,b.max.z-b.min.z)>15,home.name+' needs a substantial silhouette');
  assert.ok(bounds.every(previous=>!previous.intersectsBox(b)),home.name+' overlaps an adjoining property');
  bounds.push(b);
 }
 assertWalkingRoute(gallery,[[0,4.55],[0,-24.4],[-44,-24.4],[-44,-20.7],[-67,-20.7],[-75,-24],[-199,-24]]);
 assertWalkingRoute(gallery,[[-51,-64],[-199,-64]]);
 assertWalkingRoute(gallery,[[38,-143],[-199,-143]]);

 function local(name,x,z){const p=scene.getObjectByName(name).localToWorld(new THREE.Vector3(x,0,z));return [p.x,p.z];}
 const route=(name,points)=>points.map(([x,z])=>local(name,x,z));
 assertWalkingRoute(gallery,route('提篮门洞楼',[[0,7],[0,-7]]));
 assertWalkingRoute(gallery,route('双井回廊楼',[[-5.6,10],[-5.6,0],[5.6,0],[5.6,10]]));
 for(const x of [-8.7,-2.9,2.9,8.7])assertWalkingRoute(gallery,route('葡萄架联排',[[x,9.6],[x,4.9]]));
 const ramp=route('折返坡廊楼',[[-10.5,8.1],[-8.6,8.1],[7.4,8.1],[8.8,8.1],[8.8,6.05],[7.4,6.05],[-8.6,6.05],[-9.8,6.05],[-9.8,4.40],[5.81,4.40]]);
 assertWalkingRoute(gallery,[...ramp,...ramp.slice(0,-1).reverse()]);
 const floor=gallery.theme.groundAt;
 for(const [index,y] of [[0,0],[3,1.22],[8,2.44]])assert.ok(Math.abs(floor(...ramp[index])-y)<.001);
 for(const [name,x,z] of [['提篮门洞楼',4.17,0],['双井回廊楼',10.75,0],['蓝玻梯塔楼',-4.9,4.36],['风车四单元',0,0]]){
  assert.ok(gallery.collides(...local(name,x,z),.23,0),name+' has a solid wall');
 }
 assert.equal(walkableSegment(gallery,...local('折返坡廊楼',2,10),...local('折返坡廊楼',2,3.8)),false,'the front retaining wall stops a jump onto the elevated deck');
});

test('the joined residential blocks physically close every ground-level view and walking exit',()=>{
 const scene=new THREE.Scene(),room=createCourtyardRoom(scene);
 scene.updateMatrixWorld(true);
 // Use the opaque masonry instances themselves. Balconies and roof bounds would
 // incorrectly cover a missing wall at eye level, particularly at a re-entrant corner.
 const cores=scene.children.filter(o=>o.name.startsWith('家属楼 · ')).map(group=>{
  let core=null;
  for(const mesh of group.children){
   if(!mesh.isInstancedMesh || mesh.material.transparent || mesh.geometry.type!=='BoxGeometry')continue;
   const m=new THREE.Matrix4(),size=new THREE.Vector3();
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,m);size.setFromMatrixScale(m);
    if(size.x<15 || size.y<8 || size.z<5.9)continue;
    mesh.geometry.computeBoundingBox();
    core=mesh.geometry.boundingBox.clone().applyMatrix4(m.premultiply(mesh.matrixWorld));
   }
  }
  assert.ok(core,group.name+' needs a solid multi-storey shell');return core;
 });
 const hit=new THREE.Vector3(),ray=new THREE.Ray();
 // Probe entire party-wall joints and orthogonal corners, including below the shop terrace.
 for(const [axis,start,end,fixed] of [['x',-212.99,-79.00,15],['x',117,200.99,15],['x',-212.99,200.99,-182],
   ['z',-178.99,11.99,-210],['z',-178.99,11.99,198],['z',15,85.99,-79],['z',15,85.99,117],['x',-81.99,119.99,89]]){
  for(let t=start;t<=end;t+=.19){
   const p=new THREE.Vector3(axis==='x'?t:fixed,1.7,axis==='z'?t:fixed);
   assert.ok(cores.some(b=>b.containsPoint(p)), 'daylight between buildings at '+p.toArray());
   assert.ok(room.colliders.some(b=>b.containsPoint(p)),'missing collision at '+p.toArray());
  }
 }
 for(let x=-205;x<=194;x+=6.2)for(let z=-178;z<=85;z+=5.7){
  if(room.blocks(x,z,.23) || room.colliders.some(b=>b.containsPoint(hit.set(x,1,z))))continue;
  ray.origin.set(x,1.7+room.groundAt(x,z),z);
  for(let degree=0;degree<360;degree+=3){
   const a=degree*Math.PI/180;ray.direction.set(Math.sin(a),0,Math.cos(a));
   assert.ok(cores.some(b=>ray.intersectBox(b,hit)), 'open horizon at '+[x,z,degree]);
  }
 }
});

test('tour speed scales orbit and transfer time while mooring preserves progress',()=>{
 const make=()=>{let seed=91;return createCourtyardRoom(new THREE.Scene(),()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)).airship;};
 const normal=make(),variable=make();
 for(const [seconds,speed] of [[6,.25],[14,2],[28,3],[10,.5],[24,1.5]]){
  normal.advance(seconds*speed,true);
  variable.advance(seconds,true,speed);
  assert.equal(variable.subject,normal.subject);
  assert.ok(variable.craft.position.distanceTo(normal.craft.position)<1e-8);
  assert.equal(variable.craft.rotation.y,normal.craft.rotation.y);
  variable.advance(30,false,speed);variable.beginTour();
  assert.ok(variable.craft.position.distanceTo(normal.craft.position)<1e-8);
 }
});

test('Apple mobile revisits the enlarged courtyard with bounded model buffers and releases them between visits',async(t)=>{
 const {isAppleMobile}=await import('../src/ios-rendering.ts');
 assert.ok(isAppleMobile('Mozilla/5.0 (iPhone; CPU iPhone OS)','iPhone',5));
 assert.ok(isAppleMobile('Macintosh','MacIntel',5));assert.equal(isAppleMobile('Macintosh','MacIntel',0),false);
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1,true);
 for(const id of ['courtyard','courtyard']){
  const {scene}=await gallery.travel(id);let bytes=0,triangles=0,largestMap=0;
  const buffers=new Set();
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const g=o.geometry;
   for(const attribute of [...Object.values(g.attributes),g.index,o.instanceMatrix,o.instanceColor]){
    if(attribute&&!buffers.has(attribute.array)){buffers.add(attribute.array);bytes+=attribute.array.byteLength;}
   }
   triangles+=(g.index?.count??g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);
   for(const m of [].concat(o.material)){
    assert.ok(!m.transmission);if(m.map)largestMap=Math.max(largestMap,m.map.image.width*m.map.image.height);
   }
  });
  assert.ok(bytes<16*1024*1024,bytes);assert.ok(largestMap<=1024*2048);
  for(const name of [...marketNames,...shuishanNames,...yinxingNames,...wutongNames,...dongfengNames,...homeNames,...westNames,...civicNames,...schoolLaneNames,...extraLandmarkNames,'县城电子城','县城宾馆','槐树里三号楼','新时空游戏城',...MILLENNIUM_SITES.map(s=>'Millennium model · '+s.id)])assert.ok(scene.getObjectByName(name));
  t.diagnostic(id+' '+Math.round(bytes/1048576*10)/10+' MiB buffers; '+Math.round(triangles)+' triangles including return door');
  await gallery.travel('hall');assert.equal(scene.children.length,0);
 }
});

test('the grocery staircase leads from street level onto the counter terrace and back, with solid retaining walls',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');
 const lot=gallery.scene.getObjectByName('副食商场'),floor=gallery.theme.groundAt;
 const point=([x,z])=>lot.localToWorld(new THREE.Vector3(x,0,z));
 const corners=[[.20,6.2],[.20,5.05],[4.92,5.05],[4.92,3.83],[-3.73,3.83]];
 const route=[...corners,...corners.slice(0,-1).reverse()].map(point);
 for(let i=1;i<route.length;i++){
  const from=route[i-1],to=route[i],n=Math.ceil(from.distanceTo(to)/.065);
  let prev=floor(from.x,from.z);
  for(let j=1;j<=n;j++){
   const p=from.clone().lerp(to,j/n);
   assert.equal(gallery.collides(p.x,p.z,.23,prev),false,`clear path up and down at ${p.x}, ${p.z} from floor ${prev}`);
   prev=floor(p.x,p.z);
  }
 }
 assert.equal(floor(route[4].x,route[4].z),1.44);
 assert.equal(floor(route[0].x,route[0].z),0);
 const edge=point([-2.5,4.31]);
 assert.ok(gallery.collides(edge.x,edge.z,.23,0),'street-level approach cannot climb the wall');
});


test('the six school-lane models have separate lots, solid walls and walkable approaches from the courtyard gate',async()=>{
 const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
 await gallery.travel('courtyard');
 const schoolLots=schoolLaneNames.map(name=>gallery.scene.getObjectByName(name));
 const occupied=[];
 for(const model of schoolLots){
  assert.ok(model);
  const box=new THREE.Box3().setFromObject(model);
  assert.ok(occupied.every(other=>!box.intersectsBox(other)),model.name+' has a separate lot');
  occupied.push(box);
 }
 function walk(points){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[xx,zz]=points[i],steps=Math.ceil(Math.hypot(xx-x,zz-z)/.12);
   for(let j=0;j<=steps;j++){
    const px=x+(xx-x)*j/steps,pz=z+(zz-z)*j/steps;
    assert.equal(gallery.collides(px,pz,.23,0),false,`walk blocked at ${px}, ${pz}`);
   }
  }
 }
 walk([[0,4.55],[0,-61.2],[0,-79]]);
 walk([[0,-61.2],[-10,-61.2],[-10,-64.8]]);
 walk([[0,-52],[9.70,-52],[9.70,-54.52]]);
 walk([[0,-79],[-19,-79],[-19,-85.1]]);
 walk([[0,-79],[-2,-79],[-2,-90]]);
 walk([[0,-79],[18,-79],[18,-87.8]]);
 walk([[0,-61.2],[46,-61.2],[46,-81.8]]);
 walk([[46,-61.2],[51.0,-61.2]]);
 walk([[0,-24.4],[-44,-24.4],[-44,6.5],[-40.5,6.5]]);
 for(const [x,z] of [[-10,-69],[-20,-89],[8,-57.8],[2.14,-90],[18,-92],[46,-86.18],[51.0,-55.2],[-35,6.5]])
  assert.ok(gallery.collides(x,z),'building wall has a collider');
});
