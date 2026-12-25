import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Batch static surfaces without moving animated hinges, leaves or instanced objects. */
export function batchStaticSurfaces(root:THREE.Object3D) {
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
  const groups=new Map<string,{material:THREE.Material;geometries:THREE.BufferGeometry[];cast:boolean;receive:boolean;order:number}>();
  const sources:THREE.Mesh[]=[],retained=new Set<THREE.BufferGeometry>();
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    if(object instanceof THREE.InstancedMesh||Array.isArray(object.material)||object.userData.dynamic){retained.add(object.geometry);return;}
    const signature=Object.keys(object.geometry.attributes).map(name=>{const attribute=object.geometry.getAttribute(name);return `${name}:${attribute.itemSize}:${attribute.normalized}`;}).sort().join('/');
    const key=`${object.material.uuid}/${object.castShadow}/${object.receiveShadow}/${object.renderOrder}/${signature}`;
    let group=groups.get(key);if(!group){group={material:object.material,geometries:[],cast:object.castShadow,receive:object.receiveShadow,order:object.renderOrder};groups.set(key,group);}
    let geometry=object.geometry.clone();if(geometry.index){const indexed=geometry;geometry=indexed.toNonIndexed();indexed.dispose();}
    geometry.applyMatrix4(inverse.clone().multiply(object.matrixWorld));group.geometries.push(geometry);sources.push(object);
  });
  const originals=new Set(sources.map(object=>object.geometry));
  for(const object of sources)object.removeFromParent();
  for(const geometry of originals)if(!retained.has(geometry))geometry.dispose();
  for(const group of groups.values()){
    const geometry=mergeGeometries(group.geometries,false);if(!geometry)throw new Error('Static surface batching failed');
    const object=new THREE.Mesh(geometry,group.material);object.name='Interior · batched static surfaces';
    object.castShadow=group.cast;object.receiveShadow=group.receive;object.renderOrder=group.order;root.add(object);
    group.geometries.forEach(part=>part.dispose());
  }
}
