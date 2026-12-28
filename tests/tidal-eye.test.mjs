import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DreamGallery} from '../src/dream-gallery.ts';
import {createTideRoom,tideGlance} from '../src/tide-room.ts';
import {footstepSurface} from '../src/footsteps.ts';

globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})})};
const v=(x,z,y=1.7)=>new THREE.Vector3(x,y,z);
const gallery=new DreamGallery(new THREE.Scene(),[],undefined);
const arrival=await gallery.travel('tidal-eye');
const room=gallery.theme;

test('17 · the rail, eye, silver horizon and sun fit the measured portrait frame',()=>{
  assert.deepEqual(arrival.position.toArray(),[0,1.7,0]);
  assert.equal(arrival.name,'潮汐之眼');
  assert.equal(arrival.time,'05:17');
  assert.equal(footstepSurface(room.id,0,1.7,0),'stone');
  const camera=new THREE.PerspectiveCamera(room.entry.fov,1180/2320,.08,3400);
  camera.position.copy(arrival.position);
  const frame=(t,point)=>{
    const {yaw,pitch}=tideGlance(t,camera.aspect);
    camera.rotation.set(pitch,yaw,0,'YXZ');camera.updateMatrixWorld();
    const p=point.clone().project(camera);
    return [590*(1+p.x),1160*(1-p.y)];
  };
  const sight=(az,el)=>v(Math.sin(az)*100,-Math.cos(az)*100,1.7+100*Math.tan(el));
  const near=(a,b,r)=>assert.ok(Math.abs(a-b)<=r,`${a} vs ${b}`);
  near(frame(0,sight(.26,0))[1],1060,6);
  const eye=frame(0,sight(.33,.211));
  near(eye[0],700,14);near(eye[1],750,12);
  const corner=frame(0,v(.14,-8.8,1.26));
  near(corner[0],229,10);near(corner[1],1137,9);
  near(frame(3.05,sight(1,0))[0],480,14);
  near(frame(4.54,sight(.33,.211))[0],447,14);
  assert.deepEqual(tideGlance(4.54,.5),tideGlance(60,.5));
});
test('17 · rail and end walls stop walking, both sides of the bench are accessible',()=>{
  for(const z of [-8.5,-2,0,3,7,11.5,16.5]){
    assert.equal(gallery.collides(0,z),false);
    assert.equal(gallery.collides(.03,z),true);
    assert.equal(gallery.collides(-4,z),false);
  }
  for(const z of [-8.9,16.8])assert.ok(gallery.collides(-1,z));
  assert.ok(gallery.collides(-2.55,11.5));
  assert.equal(room.seat(v(-1.6,11.5)).label,'坐下听潮');
  assert.equal(room.seat(v(-1.6,-4)),undefined);
  const p=v(-1.2,10.61),toSet=v(-2.49,12.14,.62).sub(p).normalize();
  assert.equal(room.props.prompt(p,toSet.clone().negate()),undefined);
  assert.equal(room.props.prompt(p,toSet).short,'收听');
  room.props.use();room.update(8);
  assert.equal(room.tideRadio,true);
  assert.equal(room.props.prompt(p,toSet).short,'关闭');
  room.props.use();assert.equal(room.tideRadio,false);
});
test('17 · the sliding lift uses the same threshold and orientation for drawing, collision and travel',async()=>{
  const door=gallery.doors[0];
  const panel=arrival.scene.getObjectByName('tide · lift left');
  assert.equal(door.group.visible,false);
  assert.ok(panel);
  assert.ok(gallery.collides(-5.85,3));
  assert.equal(gallery.passage(v(-6.22,3)),null);
  door.opened=true;
  for(let i=0;i<40;i++)gallery.update(i/60,1/60);
  assert.ok(panel.position.z<-.83);
  for(let x=-4;x>-6.33;x-=.08)assert.equal(gallery.collides(x,3),false);
  assert.ok(gallery.collides(-5.85,4));
  assert.equal(gallery.passage(v(-5.76,3.6)),null);
  assert.equal(gallery.passage(v(-6.22,3)),'hall');
  await gallery.travel('hall');
  assert.equal(arrival.scene.children.length,0);
});
test('17 · mobile uses the reduced ocean mesh and retains the city and interactive landing',()=>{
  const scene=new THREE.Scene();scene.userData.appleMobile=true;
  const mobile=createTideRoom(scene);
  const waves=scene.getObjectByName('tide-sea'),city=scene.getObjectByName('潮下的旧城');
  assert.ok(waves.geometry.index.count/3<80000);
  assert.ok(city.geometry.instanceCount>9000);
  assert.ok(scene.getObjectByName('tide · transistor'));
  mobile.update(7200);
  assert.equal(waves.material.uniforms.uTime.value,7200);
  mobile.dispose();
});
