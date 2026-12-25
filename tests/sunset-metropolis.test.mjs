import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { passengerFerryState, PLAYER_FERRY_ROUTE, createPassengerFerry } from '../src/sunset-ferry.ts';
import { bayLandHeight } from '../src/reference-bay.ts';
import { sunsetGroundAt } from '../src/sunset-island.ts';
import { ARRIVAL_PIER, CITY_WALK_FLOOR } from '../src/sunset-city-navigation.ts';
import { mainlandOutline, CITY_INLETS } from '../src/sunset-metropolis-layout.ts';

test('mainland inlets connect the harbour and canal to open water',()=>{
 const outline=mainlandOutline();
 for(const inlet of CITY_INLETS){
  assert.ok(outline.some(p=>p.x===inlet.minX&&p.y===inlet.back));
  assert.ok(outline.some(p=>p.x===inlet.maxX&&p.y===inlet.back));
  assert.ok(outline.filter(p=>p.x===inlet.minX).length>=2);
 }
});

test('passenger route keeps the entire hull clear of island terrain',()=>{
 const scene=new THREE.Scene(),ferry=createPassengerFerry(scene);
 for(let i=0;i<=600;i++){
  const t=28+i/600*94; ferry.update(t);
  for(const x of [-3,0,3])for(const z of [-6,0,6]){
   const p=ferry.root.localToWorld(new THREE.Vector3(x,0,z));
   assert.ok(bayLandHeight(p.x,p.z)<-11.8,`hull clear at ${p.x},${p.z}`);
  }
 }
 for(const time of [0,27.9,28,121.99,122,149.9,150,244,100000]){
  const state=passengerFerryState(time);assert.ok(state.progress>=0&&state.progress<=1);assert.ok(state.remaining>=0);
 }
 assert.equal(passengerFerryState(0).dock,0);assert.equal(passengerFerryState(122).dock,1);
 assert.ok(PLAYER_FERRY_ROUTE.getLength()>200);
});

test('arrival landing connects to both public interiors and returns to the berth',()=>{
 const route=[[ARRIVAL_PIER.x,ARRIVAL_PIER.z],[-96.5,-307],[-77,-307],[-77,-331],[-77,-307],[-101,-307],[-101,-339],[-72,-339],[-72,-355],[-72,-339],[-101,-339],[-101,-307],[-96.5,-307],[ARRIVAL_PIER.x,ARRIVAL_PIER.z]];
 let floor=-17.1;
 for(let j=1;j<route.length;j++){
  const [ax,az]=route[j-1],[bx,bz]=route[j],n=Math.ceil(Math.hypot(bx-ax,bz-az)/.05);
  for(let i=1;i<=n;i++){
   const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n,next=sunsetGroundAt(x,z,floor);
   assert.notEqual(next,null,`arrival route at ${x},${z},${floor}`);assert.ok(Math.abs(next-floor)<.1);floor=next;
  }
 }
 assert.ok(Math.abs(floor+17.1)<.001);
 assert.equal(sunsetGroundAt(-86,-355,CITY_WALK_FLOOR),null,'record gallery side wall is solid');
});


test('bridge promenade supports continuous crossing in both directions',async()=>{
 const {BRIDGE_WALK}=await import('../src/sunset-bridge-walk.ts');
 let floor=BRIDGE_WALK[0].y;
 for(const points of [BRIDGE_WALK,BRIDGE_WALK.toReversed()])for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],n=Math.ceil(a.distanceTo(b)/.05);
  for(let i=1;i<=n;i++){
   const p=a.clone().lerp(b,i/n),next=sunsetGroundAt(p.x,p.z,floor);
   assert.notEqual(next,null,`bridge at ${p.x},${p.z},${floor}`);assert.ok(Math.abs(next-floor)<.12);floor=next;
  }
 }
});

test('tram stops alternate without position jumps and all stations are reachable',async()=>{
 const {tramState,createCoastalTram,TRAM_STOPS}=await import('../src/sunset-tram.ts');
 const tram=createCoastalTram(new THREE.Scene());
 for(let t=0;t<=672;t+=.1){
  tram.update(t);const before=tram.boardingPoint();tram.update(t+.1);assert.ok(before.distanceTo(tram.boardingPoint())<1);
 }
 for(let i=0;i<4;i++){
  tram.update(i*56);const state=tram.state(),p=tram.shorePoint();
  assert.equal(state.dock,i);assert.equal(state.docked,true);
  assert.notEqual(sunsetGroundAt(p.x,p.z,CITY_WALK_FLOOR),null,TRAM_STOPS[i].name);
 }
 assert.equal(tramState(224).dock,2);assert.equal(tramState(280).dock,1);
});

test('sunset stays rain-free and dry through long sessions',async()=>{
 const {sunsetClimate}=await import('../src/sunset-climate-state.ts');
 for(let t=0;t<1200;t+=.5){
  const a=sunsetClimate(t),b=sunsetClimate(t+.5);
  assert.equal(a.rain,0);assert.equal(a.wetness,0);assert.equal(a.label,'晴朗黄昏');
  for(const key of ['rain','mist','wetness']){assert.ok(a[key]>=0&&a[key]<=1);assert.ok(Math.abs(a[key]-b[key])<.05);}
 }
 assert.equal(sunsetClimate(0).rain,0);assert.equal(sunsetClimate(100000).rain,0);
 assert.equal(sunsetClimate(400).wetness,0);assert.equal(sunsetClimate(599).wetness,0);
});

test('passenger and coastal ferries keep separated hull envelopes throughout their shared cycle',async()=>{
 const {createCityTraffic}=await import('../src/sunset-city-traffic.ts');
 const traffic=createCityTraffic(new THREE.Group()),ferry=createPassengerFerry(new THREE.Scene());
 const coastal=traffic.group.children.find(o=>o.name==='Harbour ferry');
 for(let time=0;time<21960;time+=1){
  traffic.update(time);ferry.update(time);
  assert.ok(Math.hypot(coastal.position.x-ferry.root.position.x,coastal.position.z-ferry.root.position.z)>22,`ferry envelopes at ${time}`);
 }
});

test('full tram body clears buildings over a complete operating cycle',async()=>{
 const {createCoastalTram}=await import('../src/sunset-tram.ts');
 const tram=createCoastalTram(new THREE.Scene());
 for(let time=0;time<336;time+=.2){
  tram.update(time);
  for(const x of [-4.5,0,4.5])for(const z of [-1.4,0,1.4]){
   const p=tram.root.localToWorld(new THREE.Vector3(x,0,z));
   assert.notEqual(sunsetGroundAt(p.x,p.z,CITY_WALK_FLOOR,.05),null,`carriage clearance at ${time}: ${p.x},${p.z}`);
  }
 }
});

test('optional waiting always lands inside the requested stop dwell',async()=>{
 const {nextTransitArrival}=await import('../src/sunset-transit.ts');
 const {tramState}=await import('../src/sunset-tram.ts');
 for(const [kind,schedule,count]of [['ferry',passengerFerryState,2],['tram',tramState,4]]){
  for(let time=0;time<1500;time+=3.7)for(let dock=0;dock<count;dock++){
   const arrival=nextTransitArrival(kind,dock,time),state=schedule(arrival>time ? arrival+.05 : arrival);
   assert.ok(arrival>=time&&arrival-time<=336);
   assert.equal(state.docked,true);assert.equal(state.dock,dock);
  }
 }
});

test('financial square, bridge approaches and all canal crossings connect both ways',async()=>{
 const {cityShore}=await import('../src/sunset-city-layout.ts');
 const routes=[[[20,cityShore(20)-14.6],[0,cityShore(20)-14.6],[0,-317],[-5,-317],[-5,-345]],[[177,cityShore(177)-14.6],[190,cityShore(177)-14.6],[190,-315],[196.1,-315]],[[473.9812,-321.3517],[492,-321.3517],[492,-346],[530,-346],[562,-346],[562,-391],[530,-391],[530,-439],[562,-439]]];
 for(const route of routes){let floor=CITY_WALK_FLOOR;for(const points of [route,route.toReversed()])for(let j=1;j<points.length;j++){
  const a=points[j-1],b=points[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);
  for(let i=1;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n,next=sunsetGroundAt(x,z,floor);
   assert.notEqual(next,null,`district connection ${x},${z}`);floor=next;
  }
 }}
});


test('bridge walkway stays outside the road on both curved approaches',async()=>{
 const {BRIDGE_WALK}=await import('../src/sunset-bridge-walk.ts');
 const {BRIDGE_CURVE}=await import('../src/sunset-city-layout.ts');
 for(let i=0;i<BRIDGE_WALK.length;i++){
  const road=BRIDGE_CURVE.getPointAt(i/(BRIDGE_WALK.length-1)),walk=BRIDGE_WALK[i];
  const tangent=BRIDGE_CURVE.getTangentAt(i/(BRIDGE_WALK.length-1));
  const dx=walk.x-road.x,dz=walk.z-road.z;
  assert.ok(Math.abs(Math.hypot(dx,dz)-5.4)<1e-6);
  assert.ok(Math.abs(dx*tangent.x+dz*tangent.z)<1e-6);
 }
});


test('canal bridge landings agree with the whole visible deck',async()=>{
 const {CANAL_CROSSINGS}=await import('../src/sunset-metropolis-layout.ts');
 for(const z of CANAL_CROSSINGS)for(const x of [527.5,530,534,546,558,562,564.5]){
  assert.equal(sunsetGroundAt(x,z,CITY_WALK_FLOOR),CITY_WALK_FLOOR+.32);
 }
});

test('port furniture blocks its footprint without closing the central aisle',async()=>{
 const {PORT_FURNITURE,PORT_ROOMS}=await import('../src/sunset-city-navigation.ts');
 for(const item of PORT_FURNITURE)assert.equal(sunsetGroundAt(item.x,item.z,CITY_WALK_FLOOR),null);
 for(const room of PORT_ROOMS)assert.equal(sunsetGroundAt(room.x,room.z,CITY_WALK_FLOOR),CITY_WALK_FLOOR);
});


test('plaza shop lights follow both tram arrivals, eased dwell and departure after time jumps',async()=>{
  const {plazaShopLight}=await import('../src/sunset-tram.ts');
  for(const arrival of [56,280,392]){
    assert.equal(plazaShopLight(arrival-.1),0);
    assert.equal(plazaShopLight(arrival+1),0);
    assert.ok(plazaShopLight(arrival+3)>0&&plazaShopLight(arrival+3)<1);
    assert.equal(plazaShopLight(arrival+12),1);
    assert.equal(plazaShopLight(arrival+16),1);
    assert.equal(plazaShopLight(arrival+31),0);
  }
});
