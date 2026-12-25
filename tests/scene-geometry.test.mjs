import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createInterior } from '../src/interior.ts';
import { bayLandHeight, BAY_LANDS } from '../src/reference-bay.ts';
import { createExterior } from '../src/exterior.ts';
import { createPassingBoats } from '../src/passing-boats.ts';
// No GPU or browser: exercise procedural geometry and its animations in Node.
// Canvas drawing is stubbed because only the geometry/state is under test.
const gradient = { addColorStop() {} };
const ctx = new Proxy({}, { get: (_target, name) => {
  if (name === 'createLinearGradient' || name === 'createRadialGradient') return () => gradient;
  if (name === 'measureText') return text => ({ width: String(text).length * 8 });
  return () => {};
}, set: () => true });
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => ctx }) };

test('expanded scene builds with finite geometry and unobstructed spawn/routes', () => {
  const scene = new THREE.Scene();
  const interior = createInterior(scene);
  const exterior = createExterior(scene);
  const radius = .23;
  const blocked = (x, z) => interior.colliders.some(box => x + radius > box.min.x && x - radius < box.max.x && z + radius > box.min.z && z - radius < box.max.z);
  assert.equal(blocked(.15, 4.5), false, 'spawn must remain clear');
  assert.equal(blocked(-2.1, 1.3), false, 'left route around coffee table');
  assert.equal(blocked(0, -3.8), false, 'window observation spot');
  assert.equal(blocked(-5.55, 0), true, 'shelf prevents walking through eye-height boards');
  assert.equal(blocked(5.45, 2.9), true, 'new listening console has collision');
  assert.equal(blocked(3.23, 1.13), true, 'new side table has collision');

  let meshes = 0;
  scene.traverse(object => {
    if (!object.isMesh) return;
    meshes++;
    const position = object.geometry.getAttribute('position');
    assert.ok(position && position.count > 0, 'mesh has vertices');
    for (const value of position.array) assert.ok(Number.isFinite(value), 'finite vertex');
    const index = object.geometry.index;
    if (index) for (const value of index.array) assert.ok(value >= 0 && value < position.count, 'index stays within vertices');
    object.geometry.computeBoundingBox();
    assert.equal(object.geometry.boundingBox.isEmpty(), false, 'valid bounds');
  });
  assert.ok(meshes > 100, 'full room and bay are present');
  for (const time of [0, 1, 600, 100000]) {
    interior.update(time); exterior.update(time);
    scene.traverse(object => assert.ok([...object.position.toArray(), ...object.scale.toArray()].every(Number.isFinite), 'animation transform stays finite'));
  }
});


test('reference bay has sculpted land, articulated city and stable boat pools', () => {
  const scene = new THREE.Scene();
  const exterior = createExterior(scene);
  const water=scene.getObjectByName('Bay surface · real skyline and shoreline reflections');
  assert.equal(water.material.uniforms.uShores.value.length,BAY_LANDS.length);
  assert.ok(water.material.fragmentShader.includes(`uniform vec4 uShores[${BAY_LANDS.length}]`),'all islands receive shallow-water shading');
  const names = [];
  scene.traverse(object => names.push(object.name));
  for (const landmark of ['Sculpted tropical headland', 'Reference bay · glass', 'Reference bay · windows', 'Waterfront lanterns', 'Curved palm feathers']) {
    assert.ok(names.some(name => name.includes(landmark)), `${landmark} exists in the live scene`);
  }
  let drawCalls = 0, triangles = 0;
  scene.traverse(object => {
    if (!object.isMesh) return;
    const count = object.isInstancedMesh ? object.count : 1;
    drawCalls += Array.isArray(object.material) ? object.material.length : 1;
    triangles += (object.geometry.index?.count ?? object.geometry.getAttribute('position').count) / 3 * count;
  });
  assert.ok(drawCalls < 185, `exterior remains batched: ${drawCalls} calls`);
  assert.ok(triangles < 1660000, `exterior geometry remains bounded: ${triangles} triangles`);
  // Inland adds ~160k triangles and 15 batches for 1,320 buildings; lateral culling keeps a single view bounded.
  scene.updateMatrixWorld(true);
  const viewCamera=new THREE.PerspectiveCamera(58,16/9,.08,3400);viewCamera.position.set(0,2.23,-7.8);
  for(const yaw of [-1.3,0,1.3]){
    viewCamera.rotation.y=yaw;viewCamera.updateMatrixWorld(true);
    const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(viewCamera.projectionMatrix,viewCamera.matrixWorldInverse));
    let visibleCalls=0;scene.traverseVisible(o=>{if(o.isMesh&&(!o.frustumCulled||frustum.intersectsObject(o)))visibleCalls++;});
    assert.ok(visibleCalls<80,`expanded coast at yaw ${yaw}: ${visibleCalls} visible batches`);
  }
  const matrix = new THREE.Matrix4();
  const firstTransforms = new Map();
  exterior.update(0);
  scene.traverse(object => {
    if (!object.isInstancedMesh || !object.count) return;
    object.getMatrixAt(0, matrix); firstTransforms.set(object.uuid, matrix.toArray());
  });
  for (const time of [35, 300, 7200, 100000]) {
    exterior.update(time);
    scene.traverse(object => {
      if (!object.isInstancedMesh) return;
      for (let i = 0; i < object.count; i++) {
        object.getMatrixAt(i, matrix);
        assert.ok(matrix.elements.every(Number.isFinite), `finite instance ${object.name}`);
        assert.ok(matrix.determinant() > 0, `no reflected/zero scale instance ${object.name}`);
      }
    });
  }
  let animatedBatches = 0;
  scene.traverse(object => {
    if (!object.isInstancedMesh || !firstTransforms.has(object.uuid)) return;
    object.getMatrixAt(0, matrix);
    if (matrix.elements.some((value, i) => Math.abs(value - firstTransforms.get(object.uuid)[i]) > .001)) animatedBatches++;
  });
  assert.ok(animatedBatches >= 4, 'three boat fleets and their wakes animate');
  scene.traverse(object => {
    if(object.name!=='Sculpted tropical headland')return;
    const p=object.geometry.getAttribute('position'),n=object.geometry.getAttribute('normal');
    let min=Infinity,max=-Infinity;
    for(let i=0;i<p.count;i++){min=Math.min(min,p.getY(i));max=Math.max(max,p.getY(i));assert.ok(n.getY(i)>.1,'terrain normals face the sky');}
    assert.ok(max-min>1.2,'small sandbars and larger islands retain raised terrain');
  });
});


test('passing fleets recycle without allocations, cross open water, and resume after long interruptions', () => {
  const root=new THREE.Group();let seed=41;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  const traffic=createPassingBoats(root,random),matrix=new THREE.Matrix4(),p=new THREE.Vector3();
  const meshes=[];root.traverse(o=>{if(o.isInstancedMesh)meshes.push(o);});
  assert.equal(meshes.length,4,'three hull batches and one wake batch');
  const seen=new Map();let waiting=false;

  for(const t of [0,1,...Array.from({length:120},(_,i)=>i*13),100000,100001]){
    traffic.update(t);
    assert.equal(root.children[0].children.length,4,'pool never grows');
    for(const mesh of meshes)for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);assert.ok(matrix.elements.every(Number.isFinite));assert.ok(matrix.determinant()>0);
      p.setFromMatrixPosition(matrix);
      if(p.y<-20){waiting=true;continue;}
      if(mesh.name==='Passing boat wakes')continue;
      for(const dx of [-3,0,3])for(const dz of [-1.4,0,1.4])assert.ok(bayLandHeight(p.x+dx,p.z+dz)<-12,'hulls clear the rebuilt banks');
      const key=mesh.name+i;const bounds=seen.get(key)??[Infinity,-Infinity];bounds[0]=Math.min(bounds[0],p.x);bounds[1]=Math.max(bounds[1],p.x);seen.set(key,bounds);
    }
  }
  assert.ok(waiting,'boats have real gaps between passes');
  assert.ok([...seen.values()].every(([min,max])=>max-min>350),'all boat types traverse the bay');
});


test('authored bay replacement avoids empty legacy stem batches and updates live assets',()=>{
 const scene=new THREE.Scene(),group=new THREE.Group();let updated=-1;
 const exterior=createExterior(scene,{group,update:t=>{updated=t;}});
 exterior.update(17.5);assert.equal(updated,17.5);
 assert.equal(group.parent.name,'Dreamshore · sunset bay');
 assert.equal(group.parent.position.y,-6.5);
 assert.ok(scene.getObjectByName('Bay surface · real skyline and shoreline reflections'));
 scene.traverse(o=>{if(o.isMesh)assert.ok(o.geometry.getAttribute('position').count>0,'no empty legacy geometry');});
});

 test('expanded archipelago keeps the central channel open', () => {
  assert.equal(BAY_LANDS.length,14);
  for(let z=-240;z < -55;z+=2){
    const x=0;
    for(const dx of [-3,0,3]) assert.ok(bayLandHeight(x+dx,z)<-12,`central channel stays open at ${x},${z}`);
  }
 });
