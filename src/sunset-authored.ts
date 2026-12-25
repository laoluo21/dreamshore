import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { addTextileDetail, addHardSurfaceDetail } from './sunset-surface-detail';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

/** Blender-authored surfaces retain real UV-unwrapped Cycles irradiance.
 * Geometry remains fully navigable; the lightmap stores illumination, not a view.
 */
export async function loadAuthoredSunset() {
  const base = `${import.meta.env.BASE_URL}assets/sunset-baked/`;
  const [gltf, irradiance] = await Promise.all([
    new GLTFLoader().loadAsync(`${base}room.glb?v=sunset-v4`),
    new EXRLoader().loadAsync(`${base}irradiance.exr?v=sunset-v4`),
  ]);
  irradiance.flipY = false;
  // EXRLoader returns bottom-up texels; glTF UVs are exported top-down.
  irradiance.repeat.y = -1;
  irradiance.offset.y = 1;
  irradiance.channel = 0;
  irradiance.colorSpace = THREE.LinearSRGBColorSpace;
  irradiance.minFilter = THREE.LinearFilter;
  irradiance.magFilter = THREE.LinearFilter;
  gltf.scene.name = 'Blender · authored sunset room';
  const filmData = new Uint8Array(128*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++) {
    const t=.5+.15*Math.sin(x*.045+y*.019)+.12*Math.sin(y*.065-x*.021);
    const c=Math.round(255*t);filmData.set([c,c,c,255],(y*128+x)*4);
  }
  const film=new THREE.DataTexture(filmData,128,128);
  film.magFilter=THREE.LinearFilter;film.minFilter=THREE.LinearMipmapLinearFilter;
  film.generateMipmaps=true;film.needsUpdate=true;
  const prepared = new Set<THREE.Material>();
  gltf.scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = true; object.receiveShadow = true;
    // Fiber tips are real geometry shaded live; only the rug backing is baked.
    if (object.name.includes('Lavender') && !Array.isArray(object.material)) {
      object.material = object.material.clone(); object.material.name = 'Velvet pile';
    }
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (prepared.has(material) || !(material instanceof THREE.MeshStandardMaterial)) continue;
      prepared.add(material);
      if (material.name.startsWith('Baked')) {
        material.lightMap = irradiance;
        material.lightMapIntensity = 1;
        // Direct diffuse and bounce light are already integrated by Cycles.
        // Keep view-dependent specular from the live sun and local reflection probe.
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>',
            '#include <lights_fragment_end>\nreflectedLight.directDiffuse = vec3(0.0);');
        };
        material.customProgramCacheKey = () => 'sunset-cycles-irradiance-v1';
      }
      if (material.metalness > .04 || material instanceof THREE.MeshPhysicalMaterial) material.userData.sunsetProbe = true;
      if (material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0) {
        material.userData.heroTransmission = true;
        material.thickness = material.name.includes('vinyl') ? .14 : .065;
        material.envMapIntensity = 1.45;
        if (material.name.includes('vinyl')) {
          material.color.setRGB(.92,.96,.99);
          material.iridescence = .38; material.iridescenceIOR = 1.38;
          material.iridescenceThicknessRange = [230, 460];
          material.iridescenceThicknessMap = film;
          material.transmission = .94; material.roughness = .085;
          material.clearcoat=1;material.clearcoatRoughness=.11;
          material.attenuationColor.setRGB(.91,.95,1);material.attenuationDistance=4.5;
        }
      }
    }
  });
  addTextileDetail(gltf.scene);
  addHardSurfaceDetail(gltf.scene);
  return gltf.scene;
}
