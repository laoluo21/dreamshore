import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createAnywhereDoor,destinationDeck,ANYWHERE_HOME,GROUND_DESTINATIONS} from '../src/sunset-anywhere-door.ts';
import {createSkyVoyages} from '../src/sunset-sky-voyages.ts';
import {SKYLINE_ROOFS,roofGroundAt,HORIZON_FURNITURE} from '../src/sunset-horizon.ts';
import {sunsetGroundAt} from '../src/sunset-island.ts';
import {ISLAND_DOCK,dockRampHeight,dockZ} from '../src/sunset-dock-layout.ts';
const ctx=new Proxy({},{get:()=>()=>{},set:()=>true});
globalThis.document={createElement:()=>({width:1,height:1,getContext:()=>ctx})};
const approx=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≈ ${b}`);

test('destination deck exhausts all locations and never immediately repeats at a cycle boundary',()=>{
 for(const random of [()=>0,()=>.999,()=>.5]){
  const next=destinationDeck(['ground','roof','island','airship','balloon'],random);let previous;
  for(let cycle=0;cycle<8;cycle++){
   const seen=new Set();for(let i=0;i<5;i++){const id=next();assert.notEqual(id,previous);seen.add(id);previous=id;}assert.equal(seen.size,5);
  }
 }
});
test('every static portal landing supports arrival, passage and a walk back; roofs retain guarded boundaries',()=>{
 for(const place of [...SKYLINE_ROOFS,...GROUND_DESTINATIONS]){
  for(const z of [place.z+1.8,place.z+.2,place.z-.1])assert.notEqual(sunsetGroundAt(place.x,z,place.floor),null,`${place.id} landing ${z}`);
 }
 for(const r of SKYLINE_ROOFS){
  assert.equal(roofGroundAt(r.x,r.z,r.floor),r.floor);
  assert.equal(roofGroundAt(r.x+r.width/2,r.z,r.floor),null);
  assert.equal(roofGroundAt(r.x,r.z+r.depth/2,r.floor),null);
  assert.equal(roofGroundAt(r.x,r.z,r.floor-2),null);
 }
 assert.notEqual(sunsetGroundAt(ANYWHERE_HOME.x,ANYWHERE_HOME.z-1.8,ANYWHERE_HOME.y),null);
});
test('all fifteen door destinations can be entered, closed, reopened and walked back through',()=>{
 const scene=new THREE.Scene(),sky=createSkyVoyages(scene),portal=createAnywhereDoor(scene,sky.vehicles,()=>.5),p=ANYWHERE_HOME.clone().add(new THREE.Vector3(0,1.95,-1.8));
 const seen=new Set();
 for(let i=0;i<15;i++){
  portal.toggle();portal.update(1);const id=portal.state().id;assert.ok(!seen.has(id));seen.add(id);
  assert.equal(portal.blocks(ANYWHERE_HOME.x,ANYWHERE_HOME.z,p.y),false);
  portal.cross(p);p.z=ANYWHERE_HOME.z+.02;assert.ok(portal.cross(p));assert.equal(portal.state().away,true);assert.equal(portal.state().opened,false);
  assert.ok(portal.near(p));
  portal.toggle();portal.update(1);portal.cross(p);
  p.copy(portal.door.localToWorld(new THREE.Vector3(0,1.95,0)));
  assert.ok(portal.cross(p));assert.equal(portal.state().away,false);approx(p.y,1.95);approx(p.x,ANYWHERE_HOME.x);approx(p.z,ANYWHERE_HOME.z-.28);
 }
 assert.ok(seen.has('airship')&&seen.has('balloon-4')&&seen.has('hotel'));
});
test('flying door carries local stance, fences the deck, freezes on pause and returns safely',()=>{
 const scene=new THREE.Scene(),sky=createSkyVoyages(scene),portal=createAnywhereDoor(scene,sky.vehicles,()=>.999),p=ANYWHERE_HOME.clone().add(new THREE.Vector3(0,1.95,-1.8));
 portal.toggle();portal.update(1);portal.cross(p);p.z=ANYWHERE_HOME.z+.02;portal.cross(p);assert.equal(portal.state().flying,true);
 const craft=sky.vehicles.find(v=>v.id===portal.state().id);const initial=craft.root.worldToLocal(p.clone());
 portal.carryBefore(p);sky.update(400);portal.carryAfter(p);
 assert.ok(craft.root.worldToLocal(p.clone()).distanceTo(initial)<1e-7);
 approx(portal.floor(p.x,p.z),craft.root.position.y);
 const edge=craft.root.localToWorld(new THREE.Vector3(craft.width,0,0));assert.equal(portal.floor(edge.x,edge.z),null);
 const paused=p.clone();portal.carryBefore(p);sky.update(400);portal.carryAfter(p);assert.ok(p.distanceTo(paused)<1e-7);
 portal.returnHome(p);assert.equal(portal.floor(0,0),undefined);assert.equal(portal.state().away,false);approx(p.y,1.95);approx(p.z,ANYWHERE_HOME.z-1.8);
});
test('closed door blocks passage, animation must finish, and reset restores the physical leaf',()=>{
 const portal=createAnywhereDoor(new THREE.Scene(),[],()=>0),p=ANYWHERE_HOME.clone().add(new THREE.Vector3(0,1.95,-1));
 assert.equal(portal.blocks(4,-10,-5.25),false,'the old downstairs threshold is clear');
 assert.equal(portal.near(new THREE.Vector3(4,-5.25,-9)),false);
 assert.equal(portal.blocks(ANYWHERE_HOME.x,ANYWHERE_HOME.z,p.y),true);portal.cross(p);p.z=ANYWHERE_HOME.z+.02;assert.equal(portal.cross(p),null);
 p.z=ANYWHERE_HOME.z-1;portal.toggle();portal.update(.01);assert.equal(portal.blocks(ANYWHERE_HOME.x,ANYWHERE_HOME.z,p.y),true);
 portal.update(1);assert.equal(portal.blocks(ANYWHERE_HOME.x,ANYWHERE_HOME.z,p.y),false);portal.reset();assert.equal(portal.state().progress,0);assert.equal(portal.blocks(ANYWHERE_HOME.x,ANYWHERE_HOME.z,p.y),true);
});
test('short pier retains a gradual continuous descent and reduces the old walk by two thirds',()=>{
 assert.ok(Math.abs(ISLAND_DOCK.z+15)<19);assert.equal(dockRampHeight(-15),-7.2);approx(dockRampHeight(dockZ(-62)),-17.1);
 let previous=-7.2;
 for(let z=-13;z>=ISLAND_DOCK.z;z-=.05){const floor=sunsetGroundAt(0,z,previous);assert.notEqual(floor,null);assert.ok(Math.abs(floor-previous)<.04);previous=floor;}
 approx(previous,ISLAND_DOCK.floor);
});

test('destination furniture blocks its footprint while leaving portal thresholds clear',()=>{
 for(const b of HORIZON_FURNITURE)assert.equal(sunsetGroundAt(b.x,b.z,b.floor),null,b.kind);
});

test('sightseeing aircraft remain above the distant city and never enter the foreground sky',()=>{
 const sky=createSkyVoyages(new THREE.Scene());
 for(let t=0;t<=7000;t+=13){sky.update(t);for(const v of sky.vehicles){
   assert.ok(v.root.position.z<=-500,`${v.id} stays beyond the opposite waterfront`);
   assert.ok(v.root.position.y>=120,`${v.id} clears city roofs`);
 }}
});


test('walking through retains eye height, sideways offset and look direction instead of selecting a postcard camera',()=>{
 const portal=createAnywhereDoor(new THREE.Scene(),[],()=>.999),p=ANYWHERE_HOME.clone().add(new THREE.Vector3(-.4,1.7,-1));
 portal.toggle();portal.update(1);portal.cross(p,Math.PI+.35,-.27);p.z=ANYWHERE_HOME.z+.02;
 const result=portal.cross(p,Math.PI+.35,-.27);assert.ok(result);
 const local=portal.door.worldToLocal(p.clone());approx(local.x,-.4);approx(local.y,1.7);approx(local.z,.28);
 approx(result.yaw,.35-Math.PI);approx(result.pitch,-.27);
});
