import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {inlandLayout,INLAND_DISTRICTS} from '../src/sunset-inland-layout.ts';
import {createInlandCity,inlandFacadeMaterial} from '../src/sunset-inland.ts';
import {cityFootprintAvailable,MAINLAND} from '../src/sunset-metropolis-layout.ts';
import {cityShore} from '../src/sunset-city-layout.ts';
import {SKYLINE_ROOFS} from '../src/sunset-horizon.ts';
import {createSunsetClimate} from '../src/sunset-climate.ts';

test('inland parcels fill six districts with parks, clear streets and a low sunset corridor',()=>{
 const {parcels,buildings}=inlandLayout();
 assert.deepEqual(inlandLayout(),{parcels,buildings},'layout remains deterministic');
 assert.ok(buildings.length>=1200&&buildings.length<=1400);
 assert.equal(new Set(buildings.map(b=>b.district)).size,6);
 assert.equal(new Set(INLAND_DISTRICTS.map(d=>d.style)).size,6);
 assert.equal(parcels.filter(p=>p.landmark).length,6);
 for(let district=0;district<6;district++){
  const region=parcels.filter(p=>p.district===district);
  assert.ok(region.some(p=>p.park)&&region.some(p=>!p.park));
  assert.ok(region.some(p=>p.z < -1600),'every district has an inland extension');
 }
 for(const b of buildings){
  assert.ok(b.z+b.depth/2<cityShore(b.x)&&b.z-b.depth/2>MAINLAND.back);
  assert.ok(cityFootprintAvailable(b.x,b.z,b.width,b.depth));
  assert.ok(b.height+6.5<90,'roofs stay well below airship and balloon decks');
  if(b.x>-140&&b.x<50)assert.ok(b.height<20,'preserve the low central view');
  for(const r of SKYLINE_ROOFS)assert.ok(Math.abs(b.x-r.x)>(b.width+r.width)/2+5||Math.abs(b.z-r.z)>(b.depth+r.depth)/2+5,'preserve portal landings');
 }
 for(let i=0;i<buildings.length;i++)for(let j=i+1;j<buildings.length;j++){
  const a=buildings[i],b=buildings[j];
  assert.ok(Math.abs(a.x-b.x)>(a.width+b.width)/2+3||Math.abs(a.z-b.z)>(a.depth+b.depth)/2+3,'independent building footprints retain clearance');
 }
});

test('inland geometry stays batched and culled within the aerial detail budget',()=>{
 const root=createInlandCity(new THREE.Group());root.updateMatrixWorld(true);
 let calls=0,triangles=0;
 root.traverse(o=>{if(!o.isMesh)return;calls++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.equal(o.material.userData.preserveShading,true);});
 assert.ok(calls<=19,`${calls} batches`);assert.ok(triangles<215000,`${triangles} triangles`);
 for(const [x,yaw] of [[300,0],[-650,.65],[850,-.55]]){
  const camera=new THREE.PerspectiveCamera(58,16/9,.08,3400);camera.position.set(x,170,-550);camera.rotation.set(-.42,yaw,0,'YXZ');camera.updateMatrixWorld();
  const f=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let visible=0;root.traverse(o=>{if(o.isMesh&&f.intersectsObject(o))visible++;});
  assert.ok(visible<=13,`${visible} visible inland batches`);
 }
});

test('facades retain real lighting and clear with camera distance instead of fixed map depth',()=>{
 const material=inlandFacadeMaterial();
 const shader={uniforms:{},vertexShader:THREE.ShaderLib.standard.vertexShader,fragmentShader:THREE.ShaderLib.standard.fragmentShader};
 material.onBeforeCompile(shader,{});
 assert.ok(shader.fragmentShader.includes('length(cameraPosition-cityWorld)'));
 assert.ok(shader.fragmentShader.includes('cityWorld.z,step(.5,abs(citySurfaceNormal.x))'),'side and back facades get windows');
 assert.ok(shader.fragmentShader.includes('fwidth(cell)'),'window pattern filters at distance');
 assert.ok(shader.fragmentShader.includes('#include <lights_fragment_begin>'),'retain standard directional lighting');
 const scene=new THREE.Scene();scene.fog=new THREE.FogExp2();createSunsetClimate(scene).update(0);
 assert.ok(scene.fog.density>=.00042&&scene.fog.density<.0006,'aerial view retains detail without removing atmospheric depth');
});
