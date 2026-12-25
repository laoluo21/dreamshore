import * as THREE from 'three';

/** One-time room capture: reflections include the window, ceiling coves and arcade.
 * The result is shared only by sunset furniture, never by another room or the bay. */
export function bakeSunsetProbe(renderer:THREE.WebGLRenderer,scene:THREE.Scene){
  const room=scene.getObjectByName('Dreamshore · sunset lounge');if(!room)return;
  const hidden:THREE.Object3D[]=[];
  room.traverse(object=>{
    if(!(object instanceof THREE.Mesh)||!object.visible)return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    if(materials.some(m=>m.userData.heroTransmission||m.name.startsWith('Sunset · opal')||m.name.startsWith('Sunset · smoked')||m.name.startsWith('Sunset · structural'))){object.visible=false;hidden.push(object);}
  });
  const target=new THREE.WebGLCubeRenderTarget(512,{type:THREE.HalfFloatType,generateMipmaps:false});
  const camera=new THREE.CubeCamera(.07,2100,target);camera.position.set(1.1,1.2,.2);
  const autoUpdate=renderer.shadowMap.autoUpdate,needsUpdate=renderer.shadowMap.needsUpdate;
  const pmrem=new THREE.PMREMGenerator(renderer);
  try{
    renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
    camera.update(renderer,scene);
    const probe=pmrem.fromCubemap(target.texture);scene.userData.sunsetProbe=probe;
    const materials=new Set<THREE.MeshStandardMaterial>();
    room.traverse(object=>{if(object instanceof THREE.Mesh)for(const m of Array.isArray(object.material)?object.material:[object.material]){
      if(m instanceof THREE.MeshStandardMaterial&&m.userData.sunsetProbe)materials.add(m);
    }});
    for(const m of materials){m.envMap=probe.texture;m.needsUpdate=true;}
  }finally{
    hidden.forEach(object=>object.visible=true);renderer.shadowMap.autoUpdate=autoUpdate;renderer.shadowMap.needsUpdate=needsUpdate;
    target.dispose();pmrem.dispose();
  }
}
