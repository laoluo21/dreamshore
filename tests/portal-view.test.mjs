import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createPortalView,portalMapping,PORTAL_WIDTH,PORTAL_BOTTOM,PORTAL_TOP} from '../src/portal-view.ts';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} ≈ ${b}`);
const matrix=(x,y,z,yaw=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw),new THREE.Vector3(1,1,1));

test('off-axis aperture matches its exact corners for central, sideways and close eye positions',()=>{
 const source=matrix(4,-7.2,-10),destination=matrix(400,140,-620,.4),view=createPortalView(),eye=new THREE.PerspectiveCamera();
 for(const [x,y,z] of [[0,1.95,3],[1.4,1.5,2],[-1.2,2.4,.5],[.3,1.95,.035]]){
  eye.position.set(x,y,z).applyMatrix4(source);eye.updateMatrixWorld();assert.ok(view.update(eye,source,destination));
  const local=view.camera.position.clone().applyMatrix4(destination.clone().invert());near(local.x,-x);near(local.y,y);near(local.z,-z);
  for(const [px,py,nx,ny] of [[PORTAL_WIDTH/2,PORTAL_BOTTOM,-1,-1],[-PORTAL_WIDTH/2,PORTAL_BOTTOM,1,-1],[PORTAL_WIDTH/2,PORTAL_TOP,-1,1],[-PORTAL_WIDTH/2,PORTAL_TOP,1,1]]){
   const p=new THREE.Vector3(px,py,0).applyMatrix4(destination).project(view.camera);near(p.x,nx);near(p.y,ny);
  }
  assert.ok(view.camera.projectionMatrix.elements.every(Number.isFinite));
 }
});

test('near/far scenery changes relative alignment when the player sidesteps: real depth parallax',()=>{
 const source=matrix(0,0,0),destination=matrix(300,10,-500),view=createPortalView(),eye=new THREE.PerspectiveCamera();
 const points=[new THREE.Vector3(0,1.95,3),new THREE.Vector3(0,1.95,30)].map(p=>p.applyMatrix4(destination));
 eye.position.set(0,1.95,3);view.update(eye,source,destination);const a=points.map(p=>p.clone().project(view.camera).x);
 eye.position.x=.7;view.update(eye,source,destination);const b=points.map(p=>p.clone().project(view.camera).x);
 near(a[0],a[1]);assert.ok(Math.abs((b[0]-a[0])-(b[1]-a[1]))>.1,'depth layers must not slide as one flat image');
});

test('destination doorway clips geometry on the virtual-eye side and keeps geometry beyond the opening',()=>{
 const view=createPortalView(),source=matrix(0,0,0),dest=matrix(-200,30,-400,-.7),eye=new THREE.PerspectiveCamera();
 eye.position.set(.6,1.95,2);view.update(eye,source,dest);
 const project=z=>new THREE.Vector3(0,1.95,z).applyMatrix4(dest).project(view.camera);
 assert.ok(project(-1).z < -1);assert.ok(project(.01).z >= -1);assert.ok(project(4).z < 1);
 eye.position.z=-1;assert.equal(view.update(eye,source,dest),false);
});

test('portal mapping is reversible and preserves position/direction as the flying exit moves',()=>{
 const source=matrix(4,-7.2,-10,.1),eye=new THREE.Vector3(.35,1.95,-.04).applyMatrix4(source);
 for(const time of [0,40,120]){
  const destination=matrix(400+time,130,-600,time*.01),mapping=portalMapping(source,destination);
  const arrival=eye.clone().applyMatrix4(mapping),reverse=portalMapping(destination,source);
  assert.ok(arrival.clone().applyMatrix4(reverse).distanceTo(eye)<1e-6);
  const local=arrival.clone().applyMatrix4(destination.clone().invert());near(local.x,-.35);near(local.y,1.95);near(local.z,.04);
  const heading=new THREE.Vector3(0,0,-1).transformDirection(mapping).transformDirection(reverse);
  assert.ok(heading.distanceTo(new THREE.Vector3(0,0,-1))<1e-6);
 }
});
