import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/** Load the editable suites in parallel. In both, the first map is a glTF UV light atlas. */
export async function loadSuite(id:'horizon'|'lagoon', textures:readonly string[]) {
  const gltf=new GLTFLoader();
  if(typeof window==='undefined'){
    // The gallery's navigation and geometry tests use the same .glb without a GPU.
    const moduleName='node:fs/promises';
    const file=await import(/* @vite-ignore */ moduleName);
    const bytes:Uint8Array=await file.readFile(new URL('../public/assets/'+id+'/room.glb',import.meta.url));
    const {scene}=await gltf.parseAsync(new Uint8Array(bytes).buffer,'');
    return {room:scene,maps:textures.map(()=>new THREE.Texture())};
  }
  const base=(import.meta as unknown as {env:{BASE_URL:string}}).env.BASE_URL+'assets/'+id+'/';
  const loader=new THREE.TextureLoader();
  const [{scene},maps]=await Promise.all([gltf.loadAsync(base+'room.glb'),
    Promise.all(textures.map(name=>loader.loadAsync(base+name)))]);
  maps.forEach(map=>{map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;});
  maps[0].flipY=false;
  return {room:scene,maps};
}
