import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PRESETS, parseGraphics, graphicsPreset, reflectionSize, RateGate, FrameMonitor, applySceneGraphics } from '../src/performance.ts';
import { foliageLOD } from '../src/distance-lod.ts';
import { batchStaticSurfaces } from '../src/static-batching.ts';

test('graphics migration validates each option, keeps native resolution and preserves independent controls',()=>{
  assert.deepEqual(parseGraphics(null),PRESETS.high);assert.deepEqual(parseGraphics('{broken'),PRESETS.high);
  assert.deepEqual(parseGraphics(null,'low'),PRESETS.low);
  const saved=parseGraphics(JSON.stringify({resolution:'native',reflection:'off',transmission:'full',shadows:'cached',animationRate:'120',stats:'true'}));
  assert.equal(saved.reflection,'off');assert.equal(saved.transmission,'full');assert.equal(saved.resolution,'native');
  assert.equal(saved.animationRate,'30');assert.equal(saved.stats,false);assert.equal(graphicsPreset(saved),'custom');
  assert.equal(graphicsPreset({...PRESETS.high,stats:true}),'high');
  assert.equal(PRESETS.high.reflection,'balanced','the defaults are never mutated');
  const full=reflectionSize(1440,900,2,'full'),balanced=reflectionSize(1440,900,2,'balanced');
  assert.deepEqual(full,[2880,1800]);assert.ok(balanced[0]*balanced[1]<=1024*1024+2000);
  assert.ok(Math.abs(balanced[0]/balanced[1]-1.6)<.003);
});

test('animation gates retain requested cadence on 120 Hz and resume without a backlog',()=>{
  for(const hz of [15,30,60]){const gate=new RateGate();let updates=0;for(let i=0;i<120;i++)if(gate.due(i*1000/120,hz))updates++;assert.equal(updates,hz);assert.equal(gate.due(100000,hz),true);assert.equal(gate.due(100001,hz),false);gate.reset();assert.equal(gate.due(100001,hz),true);}
  const fractional=new RateGate();let frames=0;for(let i=0;i<90;i++)if(fractional.due(i*1000/90,60))frames++;assert.equal(frames,60,'a 90 Hz display does not accidentally fall to 45 FPS');
});

test('distant lighting is reversible and keeps near materials and all geometry detail intact',()=>{
  const scene=new THREE.Scene(),geometry=new THREE.BoxGeometry(2,3,2),material=new THREE.MeshStandardMaterial({color:'#99aacc'});
  const far=new THREE.Mesh(geometry,material);far.position.set(0,0,-50);const near=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),material);scene.add(far,near);
  applySceneGraphics(scene,PRESETS.high);
  assert.ok(far.material instanceof THREE.MeshBasicMaterial);assert.equal(near.material,material);
  assert.equal(far.geometry.getAttribute('position'),geometry.getAttribute('position'),'full-resolution positions are shared, not reduced');
  assert.equal(far.geometry.index,geometry.index);assert.ok(far.geometry.getAttribute('color'));
  applySceneGraphics(scene,PRESETS.ultra);assert.equal(far.material,material);assert.equal(far.geometry,geometry);
});

test('frame statistics separate delivery, CPU and GPU, and report slow frames without claiming 60 FPS',()=>{
  const monitor=new FrameMonitor();for(let i=0;i<100;i++)monitor.record(i<90?1000/60:1000/30,4,6);
  monitor.record(NaN,0);monitor.record(0,0);monitor.record(4000,0);
  const stats=monitor.summary();assert.equal(stats.frames,100);assert.ok(stats.fps<60);assert.equal(stats.p95,1000/30);assert.equal(stats.cpuMs,4);assert.equal(stats.gpuMs,6);assert.equal(stats.slowPercent,10);
  monitor.reset();assert.equal(monitor.summary().frames,0);assert.equal(monitor.summary().gpuMs,null);
});

test('turning refraction off/on restores original glass and never replaces its textures',()=>{
  const scene=new THREE.Scene(),map=new THREE.Texture(),envMap=new THREE.Texture();
  const material=new THREE.MeshPhysicalMaterial({map,envMap,transmission:.8,opacity:.9,transparent:false,depthWrite:true});
  const glass=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),material);scene.add(glass);
  const lamp=new THREE.PointLight();lamp.userData.optionalLight=true;scene.add(lamp);
  applySceneGraphics(scene,{...PRESETS.high,transmission:'off'});
  assert.ok(glass.material instanceof THREE.MeshStandardMaterial);assert.equal(glass.material.isMeshPhysicalMaterial,undefined);assert.equal(glass.material.transparent,true);assert.equal(glass.material.map,map);assert.equal(glass.material.envMap,envMap,'cached room reflections survive glass approximation');assert.equal(lamp.visible,false);
  assert.equal(material.transmission,.8,'the real material is untouched and can be restored exactly');
  applySceneGraphics(scene,PRESETS.high);assert.equal(glass.material.transparent,true);assert.ok(glass.material.opacity>.3);assert.equal(glass.geometry.getAttribute('position').count,24);
  applySceneGraphics(scene,PRESETS.ultra);
  assert.equal(glass.material,material);
  assert.equal(material.transmission,.8);assert.equal(material.opacity,.9);assert.equal(material.transparent,false);assert.equal(material.depthWrite,true);assert.equal(material.map,map);assert.equal(lamp.visible,true);
});

test('far foliage reduces triangles while keeping placements, colours, near geometry and full-detail override',()=>{
  const high=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1,4,4),new THREE.MeshStandardMaterial(),2);
  high.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-1,0,0));high.setMatrixAt(1,new THREE.Matrix4().makeTranslation(1,0,0));high.setColorAt(0,new THREE.Color('#226644'));
  const scene=new THREE.Scene(),lod=foliageLOD(high,new THREE.Vector3(0,0,-70));scene.add(lod);scene.updateMatrixWorld(true);
  const low=lod.levels[1].object;assert.equal(low.instanceMatrix,high.instanceMatrix);assert.equal(low.instanceColor,high.instanceColor);assert.equal(low.geometry.index.count/3,2);
  const camera=new THREE.PerspectiveCamera();camera.position.z=0;camera.updateMatrixWorld();lod.update(camera);assert.equal(low.visible,true);
  camera.position.z=-65;camera.updateMatrixWorld();lod.update(camera);assert.equal(high.visible,true);
  applySceneGraphics(scene,PRESETS.ultra);assert.equal(lod.autoUpdate,false);assert.equal(high.visible,true);assert.equal(low.visible,false);
  applySceneGraphics(scene,PRESETS.high);assert.equal(lod.autoUpdate,true);
});

test('static batching preserves dynamic geometry ownership, transforms and shadow flags',()=>{
  const root=new THREE.Group(),material=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(1,1,1);
  const moving=new THREE.Mesh(geometry,material);moving.userData.dynamic=true;root.add(moving);
  let disposed=false;geometry.addEventListener('dispose',()=>disposed=true);
  for(let i=0;i<100;i++){const mesh=new THREE.Mesh(geometry,material);mesh.position.x=i+2;mesh.castShadow=true;root.add(mesh);}
  batchStaticSurfaces(root);
  const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});assert.equal(meshes.length,2);assert.equal(disposed,false,'shared geometry still belongs to a live animated object');
  const merged=meshes.find(o=>o!==moving);assert.equal(merged.castShadow,true);assert.ok(new THREE.Box3().setFromObject(merged).min.x>1);
});


test('distance optimization preserves authored lightmaps and custom city shading',()=>{
  const scene=new THREE.Scene();
  const city=new THREE.MeshStandardMaterial();city.userData.preserveShading=true;
  const baked=new THREE.MeshStandardMaterial({lightMap:new THREE.Texture()});
  const materials=[city,baked];
  for(const [i,material] of materials.entries()){
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(5,15,5),material);mesh.position.set(i*10,0,-300);scene.add(mesh);
  }
  for(const preset of [PRESETS.high,PRESETS.ultra,PRESETS.low]){
    applySceneGraphics(scene,preset);
    scene.children.forEach((mesh,i)=>assert.equal(mesh.material,materials[i],'baked illumination and shader remain active at distance'));
  }
});
