import * as THREE from 'three';

/** Millimetre-scale woven fibers; geometry UV1 is measured in world metres. */
export function addTextileDetail(root: THREE.Object3D) {
  const size=128, normals=new Uint8Array(size*size*4), rough=new Uint8Array(size*size*4);
  let seed=1729;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=seed/4294967296;
    const warp=Math.sin(x*Math.PI/4), weft=Math.sin(y*Math.PI/4);
    normals.set([128+Math.round(warp*17),128+Math.round(weft*17),253,255],i);
    const value=Math.round(210+grain*40);rough.set([value,value,value,255],i);
  }
  const normalMap=new THREE.DataTexture(normals,size,size),roughnessMap=new THREE.DataTexture(rough,size,size);
  for(const texture of [normalMap,roughnessMap]) {
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(18,18);
    texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps=true;texture.channel=1;texture.needsUpdate=true;
  }
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    if(!materials.some(m=>/velvet|satin|pile/i.test(m.name)))return;
    const position=object.geometry.getAttribute('position'),normal=object.geometry.getAttribute('normal');
    const uv=new Float32Array(position.count*2);
    for(let i=0;i<position.count;i++) {
      const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i));
      uv[i*2]=nx>ny&&nx>nz?position.getZ(i):position.getX(i);
      uv[i*2+1]=ny>nx&&ny>nz?position.getZ(i):position.getY(i);
    }
    object.geometry.setAttribute('uv1',new THREE.BufferAttribute(uv,2));
    for(const m of materials)if(m instanceof THREE.MeshStandardMaterial&&/velvet|satin|pile/i.test(m.name)) {
      m.normalMap=normalMap;m.normalScale.set(.35,.35);m.roughnessMap=roughnessMap;
      if(m instanceof THREE.MeshPhysicalMaterial){m.sheen=1;m.sheenRoughness=.6;}
    }
  });
}

/** Object-space finish: independent of the packed bake UV, no repeated atlas seams. */
export function addHardSurfaceDetail(root: THREE.Object3D) {
  const prepared = new Set<THREE.Material>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!(material instanceof THREE.MeshStandardMaterial) || prepared.has(material)) continue;
      prepared.add(material);
      const porcelain = /porcelain/i.test(material.name);
      const vinyl = /vinyl/i.test(material.name);
      const glass = /Optical glass/i.test(material.name);
      if (!porcelain && !vinyl && !glass) continue;
      material.userData.preserveShading = true;
      const previous = material.onBeforeCompile.bind(material);
      const previousKey = material.customProgramCacheKey();
      material.onBeforeCompile = (shader, renderer) => {
        previous(shader, renderer);
        shader.vertexShader = 'varying vec3 finishPosition;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfinishPosition=position;');
        shader.fragmentShader = 'varying vec3 finishPosition;\n' + shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          float finishCloud=sin(finishPosition.x*3.7+sin(finishPosition.z*2.3))*sin(finishPosition.z*4.1+finishPosition.y*2.);
          roughnessFactor=clamp(roughnessFactor+${porcelain ? '.035' : vinyl ? '.018' : '.006'}*(.5+.5*finishCloud),.035,1.);
        `);
        if (porcelain) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
          float stoneVein=pow(.5+.5*sin(finishPosition.x*3.+finishPosition.z*1.5+sin(finishPosition.z*2.)*.7),18.);
          diffuseColor.rgb*=1.-stoneVein*.025;
        `);
      };
      material.customProgramCacheKey = () => `${previousKey}-finish-v4-${porcelain}-${vinyl}`;
      if (glass && material instanceof THREE.MeshPhysicalMaterial) {
        material.ior = 1.5; material.attenuationColor.set('#c2e8df'); material.attenuationDistance = 2.8;
        material.dispersion = .12;
      }
    }
  });
}
