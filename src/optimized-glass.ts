import * as THREE from 'three';

type Mode='off'|'balanced'|'reduced'|'full';
type GlassVersions={balanced:THREE.MeshStandardMaterial;off:THREE.MeshStandardMaterial};
const versions=new WeakMap<THREE.MeshPhysicalMaterial,GlassVersions>();

/** Probe reflections + Fresnel pearl highlights avoid a second scene render for refraction. */
function approximate(original:THREE.MeshPhysicalMaterial,pearl:boolean){
  const opacity=THREE.MathUtils.clamp(original.opacity*(1-original.transmission*.72),.18,.85);
  const material=new THREE.MeshStandardMaterial({
    name:`${original.name||'Glass'} · ${pearl?'environment approximation':'simple transparency'}`,
    color:original.color,envMap:original.envMap,map:original.map,normalMap:original.normalMap,normalScale:original.normalScale,
    bumpMap:original.bumpMap,bumpScale:original.bumpScale,roughnessMap:original.roughnessMap,
    roughness:Math.max(.08,original.roughness),metalness:Math.max(.18,original.metalness),
    envMapIntensity:pearl?original.envMapIntensity:original.envMapIntensity*.7,
    transparent:true,opacity,depthWrite:false,side:original.side,
    emissive:original.emissive,emissiveIntensity:original.emissiveIntensity,emissiveMap:original.emissiveMap,
    toneMapped:original.toneMapped,
  });
  if(pearl){
    material.onBeforeCompile=shader=>{
      shader.uniforms.dreamPearl={value:original.iridescence};
      shader.fragmentShader='uniform float dreamPearl;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float dreamRim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        vec3 dreamHue=.5+.5*cos(vec3(0.,2.1,4.2)+dreamRim*5.);
        outgoingLight+=dreamHue*dreamRim*dreamPearl*.16;
        diffuseColor.a=clamp(diffuseColor.a+dreamRim*.22,0.,1.);
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=> 'dreamshore-probe-glass-v1';
  }
  return material;
}

export function setGlassMode(scene:THREE.Scene,mode:Mode){
  const resources:Set<THREE.Material>=scene.userData.glassMaterials??=new Set<THREE.Material>();
  scene.traverse(object=>{
    if(!(object instanceof THREE.Mesh))return;
    let original=object.userData.originalGlassMaterials as THREE.Material|THREE.Material[]|undefined;
    if(!original){
      const candidates=Array.isArray(object.material)?object.material:[object.material];
      if(!candidates.some(m=>m instanceof THREE.MeshPhysicalMaterial&&m.transmission>0))return;
      original=object.material;object.userData.originalGlassMaterials=original;
    }
    const map=(source:THREE.Material)=>{
      if(!(source instanceof THREE.MeshPhysicalMaterial)||source.transmission<=0)return source;
      resources.add(source);
      if(mode==='full'||mode==='reduced'||(mode==='balanced'&&source.userData.heroTransmission))return source;
      let pair=versions.get(source);
      if(!pair){pair={balanced:approximate(source,true),off:approximate(source,false)};versions.set(source,pair);}
      resources.add(pair.balanced);resources.add(pair.off);return pair[mode];
    };
    if(original)object.material=Array.isArray(original)?original.map(map):map(original);
  });
}
