import {ISLAND_DOCK} from '../src/sunset-dock-layout.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {sunsetGroundAt,createSunsetIsland} from '../src/sunset-island.ts';

test('continuous terrace and switchback path supports descent and ascent without teleporting',()=>{
 const route=[[0,-3],[0,-6.5],[7.5,-6.5],[7.5,3.2],[10.5,3.2],[10.5,-9],[0,-12],[-10,-10],[-10,8],[0,14]];
 let floor=0;
 function walk(points){for(let j=1;j<points.length;j++){
  const [ax,az]=points[j-1],[bx,bz]=points[j],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.06);
  for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,next=sunsetGroundAt(x,z,floor);assert.notEqual(next,null,`continuous floor at ${x},${z},${floor}`);assert.ok(Math.abs(next-floor)<.2);floor=next;}
 }}
 walk(route);assert.equal(floor,-7.2);walk(route.toReversed());assert.equal(floor,0);
});
test('shoreline, elevated edges and ground-floor building block access',()=>{
 for(let i=0;i<180;i++){
  const a=i*Math.PI/90,x=Math.cos(a)*19,z=1+Math.sin(a)*20;
  if(x < -12 && Math.abs(z)<6) continue; // The new café terrace crosses this former shoreline.
  assert.equal(sunsetGroundAt(x,z,-7.2),null);
 }
 assert.equal(sunsetGroundAt(0,0,-7.2),null);
 assert.equal(sunsetGroundAt(7.5,-2,-7.2),-7.2,'ground beneath the stair does not snap upstairs');
 assert.equal(sunsetGroundAt(13,-6,.28),null,'cannot fall from platform');
 const scene=new THREE.Scene();createSunsetIsland(scene);let meshes=0;
 scene.traverse(o=>{if(o.isMesh){meshes++;assert.ok([...o.geometry.attributes.position.array].every(Number.isFinite));}});assert.ok(meshes<12,'architecture is statically batched');
});


test('café entrance and pier ramp are continuous and return to the island',()=>{
 const route=[[10.5,-9],[0,-12],[0,-15],[0,ISLAND_DOCK.z],[0,-12],[-10,-9],[-13,-4],[-14,0],[-24,0],[-21,0],[-19,0],[-19,-5.5],[-24,-5.5],[-24,-12]];
 let floor=-7.2;
 function walk(points){for(let j=1;j<points.length;j++){
  const [ax,az]=points[j-1],[bx,bz]=points[j],steps=Math.ceil(Math.hypot(bx-ax,bz-az)/.05);
  for(let i=1;i<=steps;i++){
   const x=ax+(bx-ax)*i/steps,z=az+(bz-az)*i/steps,next=sunsetGroundAt(x,z,floor);
   assert.notEqual(next,null,`new route at ${x},${z},${floor}`);assert.ok(Math.abs(next-floor)<.1);floor=next;
  }
 }}
 walk(route);walk(route.toReversed());assert.equal(floor,-7.2);
 assert.equal(sunsetGroundAt(-28,0,-7.2),null,'counter is solid');
 assert.equal(sunsetGroundAt(-24.5,2.8,-7.2),null,'café furniture is solid');
 assert.equal(sunsetGroundAt(4,ISLAND_DOCK.z,-17.1),null,'berth edge stays closed until a boat is docked');
});
