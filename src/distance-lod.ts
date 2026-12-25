import * as THREE from 'three';

/** Foliage keeps every leaf/colour/placement; only far-away curvature is simplified. */
export function foliageLOD(high:THREE.InstancedMesh,center:THREE.Vector3,distance=55) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.36,.5,.035,0,1,0,.36,.5,.035],3));
  geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
  const low=new THREE.InstancedMesh(geometry,high.material,high.count);low.instanceMatrix=high.instanceMatrix;low.instanceColor=high.instanceColor;
  low.name=`${high.name} · distant silhouette`;low.receiveShadow=high.receiveShadow;
  const lod=new THREE.LOD();lod.name=`${high.name} · distance levels`;lod.position.copy(center);lod.userData.distantFoliage=true;
  lod.addLevel(high,0);lod.addLevel(low,distance,.12);low.visible=false;
  high.computeBoundingSphere();low.computeBoundingSphere();
  return lod;
}
