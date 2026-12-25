import * as THREE from 'three';

type Surface={full:THREE.Material;simple:THREE.Material;geometry:THREE.BufferGeometry;fullGeometry:THREE.BufferGeometry};
/** Static distant surfaces use baked vertex lighting; nearby physical materials stay intact. */
export function prepareDistantSurfaces(scene:THREE.Scene) {
  if(scene.userData.distantSurfacesPrepared)return;
  scene.userData.distantSurfacesPrepared=true;scene.updateMatrixWorld(true);
  const resources:Surface[]=scene.userData.distantSurfaces=[];
  const sun=new THREE.Vector3(-30,22,-260).normalize();
  const sunset=scene.userData.performanceSunset===true;
  const ambient=new THREE.Color(sunset?'#b6a5ce':'#e6eff3'),direct=new THREE.Color(sunset?'#ffc190':'#fff4d9');
  const n=new THREE.Vector3(),normalMatrix=new THREE.Matrix3(),vertex=new THREE.Color();
  scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh)||object instanceof THREE.InstancedMesh||Array.isArray(object.material)||object.userData.dynamic)return;
    const material=object.material;
    if(!(material instanceof THREE.MeshStandardMaterial)||material instanceof THREE.MeshPhysicalMaterial||material.userData.preserveShading||material.lightMap)return;
    // A mixed near/far batch is deliberately kept at full quality.
    const bounds=new THREE.Box3().setFromObject(object);
    if(bounds.max.z>=-18||bounds.distanceToPoint(new THREE.Vector3(0,1.7,0))<22)return;
    const fullGeometry=object.geometry,positions=fullGeometry.getAttribute('position'),normals=fullGeometry.getAttribute('normal');if(!normals)return;
    const geometry=new THREE.BufferGeometry();
    for(const name of Object.keys(fullGeometry.attributes))geometry.setAttribute(name,fullGeometry.getAttribute(name));
    geometry.setIndex(fullGeometry.index);for(const group of fullGeometry.groups)geometry.addGroup(group.start,group.count,group.materialIndex);
    geometry.boundingBox=fullGeometry.boundingBox?.clone()??null;geometry.boundingSphere=fullGeometry.boundingSphere?.clone()??null;
    const originalColor=material.vertexColors?fullGeometry.getAttribute('color'):null;
    const colors=new Float32Array(positions.count*3);normalMatrix.getNormalMatrix(object.matrixWorld);
    for(let i=0;i<positions.count;i++){
      n.fromBufferAttribute(normals,i).applyMatrix3(normalMatrix).normalize();const diffuse=Math.max(0,n.dot(sun));
      vertex.setRGB(ambient.r*.8+direct.r*diffuse*.55,ambient.g*.8+direct.g*diffuse*.55,ambient.b*.8+direct.b*diffuse*.55);
      if(originalColor){vertex.r*=originalColor.getX(i);vertex.g*=originalColor.getY(i);vertex.b*=originalColor.getZ(i);}
      colors[i*3]=vertex.r;colors[i*3+1]=vertex.g;colors[i*3+2]=vertex.b;
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const simple=new THREE.MeshBasicMaterial({color:material.color,map:material.map,alphaMap:material.alphaMap,vertexColors:true,side:material.side,transparent:material.transparent,opacity:material.opacity,alphaTest:material.alphaTest,depthWrite:material.depthWrite,fog:material.fog,toneMapped:material.toneMapped});
    const surface:Surface={full:material,simple,geometry,fullGeometry};resources.push(surface);object.userData.distantSurface=surface;
  });
}
export function setDistantSurfaces(scene:THREE.Scene,optimized:boolean){
  if(optimized)prepareDistantSurfaces(scene);
  scene.traverse(object=>{const surface=object.userData.distantSurface as Surface|undefined;if(surface&&object instanceof THREE.Mesh){object.material=optimized?surface.simple:surface.full;object.geometry=optimized?surface.geometry:surface.fullGeometry;}});
}
