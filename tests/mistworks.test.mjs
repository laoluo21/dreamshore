import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {DreamGallery} from '../src/dream-gallery.ts';
import {advanceWalk} from '../src/walking.ts';
import {resolveRoom,roomDetails} from '../src/room-directory.ts';
import {SHOT,OLD_CAR,RETURN_Z,EDGE,axis,level,drift,slope,road,shotPoint,mistLens,offBridge,
  CAR_START,traffic,callBox,siren} from '../src/mist-plan.ts';
import {followShot} from '../src/mist-stage.ts';

globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({},
  {get:()=>()=>({addColorStop(){}}),set:()=>true})})};
const gallery=new DreamGallery(new THREE.Scene(),[],undefined,1);
const arrival=await gallery.travel('mistworks'),room=gallery.theme,scene=arrival.scene;
const near=(a,b,tolerance=1e-4)=>assert.ok(Math.abs(a-b)<tolerance,`${a} should be near ${b}`);
const vec=(s,u=0)=>new THREE.Vector3(...road(s,u,1.7));
const radius=.23;
function look(p,yaw=0,pitch=0,aspect=880/1744){
  const player=new THREE.PerspectiveCamera(mistLens(aspect,56),aspect,.08,2240);
  player.position.copy(p);player.rotation.set(pitch,yaw,0,'YXZ');
  return player;
}

test('19 · both links open a modelled refinery with a compact set of local surfaces',()=>{
  assert.equal(resolveRoom('19'),'mistworks');assert.equal(resolveRoom('mistworks'),'mistworks');
  assert.deepEqual([arrival.name,arrival.english,arrival.time],['雾城回响','19 / THE MISTWORKS','06:19']);
  assert.equal(room.entry.approach.seconds,3.32);assert.equal(scene.userData.sceneryMode,'geometry');
  assert.ok(scene.userData.customLighting);
  for(const name of ['Refinery no. 19','The traveller · white cotton','The last parked saloon',
    'The wet carriageway · bridge 19','Vent steam · four light-transport volumes','Counterweight · arrival gate']){
    assert.ok(scene.getObjectByName(name),name);
  }
  let vertices=0,meshes=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const g=o.geometry,p=g.getAttribute('position');vertices+=p.count;meshes++;
    for(const a of Object.values(g.attributes))for(let i=0;i<a.array.length;i+=13)
      assert.ok(Number.isFinite(a.array[i]),o.name);
    if(g.index)for(let i=0;i<g.index.count;i+=5)assert.ok(g.index.getX(i)<p.count,o.name);
  });
  assert.ok(vertices>50000&&vertices<1_250_000,`${vertices} vertices`);
  assert.ok(meshes<245,`${meshes} meshes`);
  let bytes=0;
  for(const file of ['refinery','windows','asphalt','zinc','steam','flow','repairs']){
    const data=readFileSync(new URL('../public/assets/mistworks/'+file+'.webp',import.meta.url));
    assert.equal(data.toString('ascii',8,12),'WEBP');bytes+=data.length;
  }
  assert.ok(bytes<5*1024*1024);
  assert.equal(readFileSync(new URL(roomDetails('mistworks').preview)).toString('ascii',8,12),'WEBP');
});

test('19 · the portrait lens preserves the measured skyline, vanishing point and hem',()=>{
  const {width,height,eye,offset,arm}=SHOT;
  const player=look(new THREE.Vector3(...room.entry.approach.from));
  const film=followShot(new THREE.PerspectiveCamera(),player,false);
  near(film.position.distanceTo(new THREE.Vector3(0,eye,0)),0);
  function pixel(position){
    const v=new THREE.Vector3(...position).project(film);
    return [(1+v.x)*width*.5,(1-v.y)*height*.5];
  }
  for(const [x,y,d] of [[203,374,728],[512,207,496],[789,233,696],[348,704,373],[440,1054,460]]){
    const [u,v]=pixel(shotPoint(x,y,d));near(u,x);near(v,y);
  }
  const [x,top]=pixel([offset,1.72,-arm]),[,hem]=pixel([offset,.08,-arm]);
  near(x,520,4);near(top,1155,8);near(hem,1540,12);
  assert.ok(mistLens(.447,56)>mistLens(.52,56)&&mistLens(16/9,56)<mistLens(.52,56));
  assert.ok(mistLens(.5,70)>mistLens(.5,56));
  const pov=followShot(film,player,true);near(pov.position.distanceTo(player.position),0);
  assert.ok(pov.fov>player.fov);
});

test('19 · camera stays out of the gates and above passing traffic on bends',()=>{
  const film=new THREE.PerspectiveCamera();
  for(const s of [-11,7,30,155,191,234,287,324,330])for(const u of [-4.3,0,4.3]){
    for(let yaw=-Math.PI;yaw<Math.PI;yaw+=.53)for(const pitch of [-1,-.12,0,.15,1.06]){
      followShot(film,look(vec(s,u),yaw,pitch),false);
      const p=film.position;
      assert.ok(p.z<=RETURN_Z-1.01&&p.z>=-330.61);
      assert.ok(p.y-level(-p.z)>1.51);
      assert.ok(film.projectionMatrix.elements.every(Number.isFinite));
    }
  }
});

test('19 · the grade is continuous, with a safe path from one end to the other and back',()=>{
  for(let s=-11;s<331;s+=.2){
    const p=vec(s,-.52);
    assert.ok(Math.abs(slope(s))<.16&&Math.abs(drift(s))<.34);
    assert.ok(!offBridge(p.x,p.z,radius),`road at ${s}`);
    near(room.groundAt(p.x,p.z),level(s));
    assert.ok(offBridge(axis(s)+EDGE-.04,-s,radius));
    if(s<307)assert.ok(offBridge(axis(s)-EDGE+.04,-s,radius));
  }
  for(const [s,u] of [[OLD_CAR.s,OLD_CAR.u],[24.64,4.61],[321,-10.88],[311.2,-6.55],
    [314,-12.01],[331.8,2.4],[335.1,-3.4],[-12.5,3.1]])assert.ok(offBridge(axis(s)+u,-s,radius));
  for(let u=-.52;u>-10.35;u-=.1)assert.ok(!offBridge(axis(319)+u,-319,radius));
  for(const [name,view] of Object.entries(room.startViews)){
    const [x,y,z]=view.position;
    assert.ok(!gallery.collides(x,z,radius,y-1.7),name);
  }
});

test('19 · wait behind the walker, illuminate brakes, never overlap, then resume and circulate',()=>{
  const q=traffic();let t=0,wraps=0;
  function run(dt,duration,station,u){
    for(let frame=0;frame<duration/dt;frame++){
      const old=q.cars.map(c=>c.s);
      t+=dt;q.tick(dt,t,axis(station)+u,station);
      assert.ok(!q.blocked(axis(station)+u,station,radius),`walker at ${station} at ${t}`);
      for(const [i,c] of q.cars.entries()){
        assert.ok(Number.isFinite(c.heading)&&c.v>=0&&c.u>=1.5&&c.u<3.39);
        near(c.x,axis(c.s)+c.u);
        if(c.s<old[i]){assert.ok(old[i]>357&&c.s< -30);wraps++;}
        for(const a of q.cars)if(a!==c)assert.ok(Math.abs(a.s-c.s)>6.099,`queue at ${t}`);
      }
    }
  }
  run(.1,95,72,2.36);
  assert.ok(q.cars.every(c=>c.v<.1&&c.stop>.97));
  near(Math.max(...q.cars.map(c=>c.s)),72-3.21,.01);
  run(1/30,130,72,-.82);assert.ok(wraps>9);
  q.reset();assert.deepEqual(q.cars.map(c=>[c.s,c.u,c.v]),CAR_START);
});

test('19 · actual walking substeps reach the telephone, the steam bank and the north landing',()=>{
  room.onEnter();let t=.41;room.update(t);
  const p=vec(7,.15),dt=1/30;
  function to(s,u){
    const goal=vec(s,u);
    for(let i=0;i<480;i++){
      if(Math.hypot(goal.x-p.x,goal.z-p.z)<.17)return;
      const yaw=Math.atan2(p.x-goal.x,p.z-goal.z);
      advanceWalk(p,{x:0,y:1},yaw,true,1.5*room.pace(),dt,
        (x,z)=>gallery.collides(x,z,radius,p.y-1.7),(x,z)=>1.7+room.groundAt(x,z));
      t+=dt;room.updateViewer(p,dt);room.update(t);
    }
    assert.fail(`stuck heading to ${s} / ${u} at ${p.toArray()}`);
  }
  to(22,-.2);to(23.5,3.47);
  const facing=new THREE.Vector3(...callBox).sub(p).normalize();
  assert.equal(room.props.prompt(p,facing).short,'接听');
  assert.match(room.props.use().message,/汽笛/);
  assert.equal(room.mistAmbient.call,1);
  assert.match(room.props.use().message,/回声/);
  assert.equal(room.props.prompt(p,facing.negate()),undefined);
  to(25,-.49);for(let s=32;s<=312;s+=8)to(s,-.49);
  to(319,-.5);to(319,-9.35);to(320,-9.55);
  assert.equal(room.props.prompt(p,new THREE.Vector3(...siren).sub(p).normalize()).short,'鸣笛');
  assert.match(room.props.use().message,/两秒/);assert.equal(room.mistAmbient.horn,1);
  assert.equal(room.seat(p),undefined);to(313,-9.65);to(309,-9.68);to(309.6,-7.48);
  const seat=room.seat(p);assert.ok(seat&&seat.caption.includes('北站'));
  near(seat.position.y-26.50,1.32);
  assert.ok(Math.cos(seat.yaw)<-.75);
});

test('19 · a closed door blocks the player, an open door leads back, a cached visit rewinds everything',async()=>{
  const d=gallery.doors[0];assert.equal(d.opened,false);
  const p=vec(-10.52),dir=new THREE.Vector3(0,0,1);
  assert.ok(gallery.nearbyDoor(p,dir)===d);
  assert.ok(gallery.collides(0,RETURN_Z,radius));
  d.toggle();for(let i=0;i<87;i++)gallery.update(110+i/60,1/60);
  for(let z=p.z;z<=RETURN_Z+.38;z+=.055)assert.ok(!gallery.collides(0,z,radius),`doorway at ${z}`);
  p.z=RETURN_Z+.35;assert.equal(gallery.passage(p),'hall');
  room.perspective.toggle();assert.ok(room.perspective.first);
  await gallery.travel('hall');const again=await gallery.travel('mistworks');
  assert.ok(gallery.lastTravelCacheHit&&again.scene===scene);
  assert.equal(room.perspective.first,false);assert.equal(room.mistAmbient.call,0);assert.equal(room.mistAmbient.horn,0);
  assert.deepEqual(room.mistAmbient.cars.map(c=>[c.s,c.u,c.v]),CAR_START);
  assert.equal(gallery.doors[0].opened,false);
});

test('19 · the raised knee stays inside the linen on an uphill stride',async()=>{
  const {createWeather,createFinish}=await import('../src/mist-light.ts');
  const {buildWalker}=await import('../src/mist-walker.ts');
  const stage=new THREE.Scene(),weather=createWeather(false),finish=createFinish(weather);
  const traveller=buildWalker(stage,finish);
  const shins=traveller.root.children.filter(o=>o.name.startsWith('Ankle to knee'));
  const cloth=stage.getObjectByName('Bias-cut skirt · wind, stride, drag and gravity');
  assert.equal(shins.length,2);assert.ok(cloth);
  const ray=new THREE.Raycaster(),p=new THREE.Vector3(),d=new THREE.Vector3();
  let examined=0;
  for(let i=0;i<94;i++){
    const s=132+i*.071,t=4+i/30;
    weather.update(t);
    traveller.pose(vec(s,-.3),-Math.atan(drift(s)),t,weather.u.uGust.value);
    stage.updateMatrixWorld(true);
    d.set(0,0,-1).applyQuaternion(traveller.root.quaternion);
    for(const shin of shins)for(const h of [.59,.86]){
      p.set(0,h,0).applyMatrix4(shin.matrixWorld).addScaledVector(d,-1);
      ray.set(p,d);
      const hit=ray.intersectObject(cloth,false)[0];
      assert.ok(hit&&hit.distance<.965,`exposed leg at frame ${i}, height ${h}`);
      examined++;
    }
  }
  assert.equal(examined,376);
  stage.traverse(o=>o.geometry?.dispose());finish.solid.dispose();finish.lights.dispose();weather.dispose();
});
