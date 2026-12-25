import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import {BAY_LANDS,bayRadius,bayLandHeight} from '../src/reference-bay.ts';
import {setGlassMode} from '../src/optimized-glass.ts';
const root=new URL('../public/assets/sunset-baked/',import.meta.url);

test('Blender export has mapped baked surfaces, actual transmissive furniture and finite geometry bounds',()=>{
 const bytes=fs.readFileSync(new URL('room.glb',root));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);
 assert.equal(bytes.readUInt32LE(8),bytes.length);
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 assert.ok(json.nodes.some(n=>n.name.includes('Baked_Architecture')));
 assert.ok(json.nodes.some(n=>n.name.includes('Air')));
 assert.ok(json.materials.some(m=>m.extensions?.KHR_materials_transmission?.transmissionFactor>.5));
 for(const mesh of json.meshes)for(const p of mesh.primitives){
   const a=json.accessors[p.attributes.POSITION];
   assert.ok(a.count>0);assert.ok([...a.min,...a.max].every(Number.isFinite));
   if(json.materials[p.material]?.name.startsWith('Baked')&&!mesh.name.includes('Tuft'))assert.notEqual(p.attributes.TEXCOORD_0,undefined);
 }
 const exr=fs.readFileSync(new URL('irradiance.exr',root));
 assert.equal(exr.readUInt32LE(0),20000630);assert.ok(exr.length>100000);
});

test('hero glass retains real refraction in balanced mode; explicit off remains reversible',()=>{
 const scene=new THREE.Scene(),glass=new THREE.MeshPhysicalMaterial({transmission:.7});glass.userData.heroTransmission=true;
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),glass);scene.add(mesh);
 setGlassMode(scene,'balanced');assert.equal(mesh.material,glass);
 setGlassMode(scene,'off');assert.notEqual(mesh.material,glass);
 setGlassMode(scene,'balanced');assert.equal(mesh.material,glass);
});

test('Blender bay contains baked shoreline, wind-ready palms and distinct hero architecture',()=>{
 const bytes=fs.readFileSync(new URL('../public/assets/sunset-bay/bay.glb',import.meta.url));
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 for(const prefix of ['Bay_Cycles_Terrain','Palm hero','Tower hero'])assert.ok(json.nodes.some(n=>n.name.startsWith(prefix)),prefix);
 let triangles=0;
 for(const mesh of json.meshes)for(const p of mesh.primitives){
  const a=json.accessors[p.attributes.POSITION];assert.ok([...a.min,...a.max].every(Number.isFinite));
  triangles+=(p.indices!==undefined?json.accessors[p.indices].count:a.count)/3;
  if(json.materials[p.material].name.startsWith('Bay baked'))assert.notEqual(p.attributes.TEXCOORD_0,undefined,'terrain has baked UVs');
  if(json.materials[p.material].name.includes('tropical earth')){
   const normals=json.accessors[p.attributes.NORMAL],view=json.bufferViews[normals.bufferView];
   const start=28+bytes.readUInt32LE(12)+(view.byteOffset??0)+(normals.byteOffset??0),stride=view.byteStride??12;
   for(let i=0;i<normals.count;i++)assert.ok(bytes.readFloatLE(start+i*stride+4)>.75,'baked soil must face the sky');
  }
 }
 assert.ok(triangles>100000&&triangles<800000,`hero geometry has detail with bounded growth: ${triangles}`);
 const exr=fs.readFileSync(new URL('../public/assets/sunset-bay/land-light.exr',import.meta.url));assert.equal(exr.readUInt32LE(0),20000630);
});

test('surface finish preserves baked diffuse hook and supplies bounded roughness without bake UV changes',async()=>{
 const {addHardSurfaceDetail}=await import('../src/sunset-surface-detail.ts');
 const material=new THREE.MeshStandardMaterial();material.name='Baked · pearl porcelain';
 material.onBeforeCompile=s=>{s.fragmentShader+='\n// baked-illumination-preserved';};
 material.customProgramCacheKey=()=> 'baked';
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(),material),scene=new THREE.Group();scene.add(mesh);
 const uv=mesh.geometry.getAttribute('uv').array.slice();addHardSurfaceDetail(scene);
 const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <roughnessmap_fragment>\n#include <color_fragment>'};
 material.onBeforeCompile(shader,{});
 assert.ok(shader.fragmentShader.includes('baked-illumination-preserved'));
 assert.ok(shader.fragmentShader.includes('clamp(roughnessFactor'));
 assert.deepEqual(mesh.geometry.getAttribute('uv').array,uv);
 assert.equal(material.userData.preserveShading,true);
});


test('rebuilt foreground banks agree with runtime vegetation heights and keep the sunset channel open',()=>{
 const bytes=fs.readFileSync(new URL('../public/assets/sunset-bay/bay.glb',import.meta.url));
 const json=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
 const binary=28+bytes.readUInt32LE(12);
 const node=json.nodes.find(n=>n.name==='Bay_Cycles_Terrain');
 assert.ok(!node.matrix&&!node.translation&&!node.rotation,'terrain export remains in bay coordinates');
 const checked=[0,0];let maxError=0;
 for(const p of json.meshes[node.mesh].primitives){
  const name=json.materials[p.material].name;
  if(!name.includes('tropical earth')&&!name.includes('weathered sandstone'))continue;
  const a=json.accessors[p.attributes.POSITION],view=json.bufferViews[a.bufferView];
  const start=binary+(view.byteOffset??0)+(a.byteOffset??0),stride=view.byteStride??12;
  for(let i=0;i<a.count;i+=7){
   const x=bytes.readFloatLE(start+i*stride),y=bytes.readFloatLE(start+i*stride+4),z=bytes.readFloatLE(start+i*stride+8);
   for(let j=0;j<2;j++){
    const l=BAY_LANDS[j],dx=(x-l.x)/l.rx,dz=(z-l.z)/l.rz;
    const r=Math.hypot(dx,dz)/bayRadius(Math.atan2(dz,dx),l.phase,l.erosion);
    // Avoid the single center vertex and floating-point boundary ambiguity.
    if(r<.04||r>.985)continue;
    const error=Math.abs(y-bayLandHeight(x,z));maxError=Math.max(maxError,error);checked[j]++;
    assert.ok(error<.025,`grounded vegetation at ${x},${z}: error ${error}`);
   }
  }
 }
 assert.ok(checked.every(n=>n>300),`both banks sampled: ${checked}; max error ${maxError}`);
 for(let z=-15;z>=-240;z--)for(const x of [-1.5,0,1.5])assert.ok(bayLandHeight(x,z)<-12,`open water at ${x},${z}`);
});


test('sunset village stays grounded on its island and outside the shipping lanes',async()=>{
 const {VILLAGE_BUILDINGS,createSunsetVillage}=await import('../src/sunset-village.ts');
 for(const b of VILLAGE_BUILDINGS)for(const sx of [-1,1])for(const sz of [-1,1])
  assert.ok(bayLandHeight(b.x+sx*b.w/2,b.z+sz*b.d/2)>-11.8,'building corners remain on dry land');
 const parent=new THREE.Group(),village=createSunsetVillage(parent,bayLandHeight);
 const bounds=new THREE.Box3().setFromObject(village);
 assert.ok(bounds.max.x < -15,'central sunset channel stays open');
 assert.ok(bounds.max.z < -83 && bounds.min.z > -150,'full scenery stays clear of both shipping lanes');
 let triangles=0;
 village.traverse(o=>{if(o.isMesh){
  const positions=o.geometry.getAttribute('position');
  assert.ok(Array.from(positions.array).every(Number.isFinite));
  triangles+=positions.count/3;
 }});
 assert.ok(triangles<35000,`bounded scenery detail: ${triangles}`);
});

test('city ferry clears islands, mainland, landmark plinth and suspension bridge piers for its full hull', async () => {
 const {FERRY_ROUTE, cityShore} = await import('../src/sunset-city-layout.ts');
 for(let i=0;i<=900;i++){
  const p=FERRY_ROUTE.getPointAt(i/900),d=FERRY_ROUTE.getTangentAt(Math.max(.001,Math.min(.999,i/900)));
  for(const along of [-9,0,9])for(const side of [-2.3,2.3]){
   const x=p.x+d.x*along-d.z*side,z=p.z+d.z*along+d.x*side;
   assert.ok(bayLandHeight(x,z)<-12 && z>cityShore(x),`navigable hull at ${x},${z}`);
   assert.ok(!(x>59&&x<89&&z>-271&&z<-245),'ferry clears hero tower plinth');
   for(const towerX of [278,363])for(const pierZ of [-247.9,-256.1])
    assert.ok(Math.abs(x-towerX)>=1.1||Math.abs(z-pierZ)>=1.15,'ferry clears bridge piers');
  }
 }
});

test('city schedules dwell at both ferry terminals and remain deterministic after time jumps', async () => {
 const {ferrySchedule} = await import('../src/sunset-city-layout.ts');
 const {createCityTraffic} = await import('../src/sunset-city-traffic.ts');
 assert.equal(ferrySchedule(10).progress,0);assert.equal(ferrySchedule(190).progress,1);
 assert.equal(ferrySchedule(10).moving,false);assert.equal(ferrySchedule(190).moving,false);
 assert.deepEqual(ferrySchedule(25),ferrySchedule(385));
 const traffic=createCityTraffic(new THREE.Group());
 traffic.update(82);const first=traffic.ferryPosition.clone();
 traffic.update(100000);traffic.update(82);assert.ok(first.distanceTo(traffic.ferryPosition)<1e-8);
 for(const time of [0,25,180,205,360,100000]){
  traffic.update(time);
  traffic.group.traverse(o=>{assert.ok(o.position.toArray().every(Number.isFinite));});
 }
});


test('all harbour hulls stay afloat and leisure lanes clear the ferry corridor', async () => {
 const {createCityTraffic}=await import('../src/sunset-city-traffic.ts');
 const {cityShore}=await import('../src/sunset-city-layout.ts');
 const traffic=createCityTraffic(new THREE.Group());
 const ships=traffic.group.children.filter(o=>/^Harbour (ferry|yacht|sail|cargo|kayak)$/.test(o.name));
 const sizes={ferry:[9,2.3],yacht:[4,1.2],sail:[4,1.2],cargo:[24,4],kayak:[2.3,.5]};
 for(let time=0;time<1400;time+=2){
  traffic.update(time);
  for(const ship of ships){
   const kind=ship.name.split(' ')[1],[length,width]=sizes[kind];
   for(const along of [-length,0,length])for(const side of [-width,width]){
    const x=ship.position.x+Math.cos(ship.rotation.y)*along+Math.sin(ship.rotation.y)*side;
    const z=ship.position.z-Math.sin(ship.rotation.y)*along+Math.cos(ship.rotation.y)*side;
    assert.ok(bayLandHeight(x,z)<-12&&z>cityShore(x),`${kind} full hull afloat at ${time}`);
    if(kind==='sail'||kind==='yacht')assert.ok(z>-247.5,'leisure craft remain outside ferry lane');
   }
  }
 }
});

test('air traffic is frequent, overlapping and deterministic', async () => {
 const {cityEventSchedule}=await import('../src/sunset-city-layout.ts');
 let visible=0,overlap=0;
 for(let time=0;time<1700;time++){
  const events=cityEventSchedule(time);
  if(events.helicopter.visible||events.aircraft.visible)visible++;
  if(events.helicopter.visible&&events.aircraft.visible)overlap++;
  assert.deepEqual(events,cityEventSchedule(time+1700));
 }
 assert.ok(visible/1700>.95);assert.ok(overlap/1700>.65);
});
