import * as THREE from 'three';

/**
 * Captures a 6-face CubeCamera + PMREM reflection probe from the center of 琉璃晴夏
 * so polished chrome tubes, door lever handle, blown-glass ceiling orb, and crystal-cyan waterfall
 * acrylic reflect the actual sunlit room, honey-oak floor, and sky-blue balcony view.
 */
export function bakeAquaProbe(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  const point=scene.userData.windowProbe as THREE.Vector3|undefined;
  const room = point?scene:scene.getObjectByName('琉璃晴夏 · Blender authored Frutiger Aero suite');
  if(point&&scene.userData.aquaProbe)return;
  if (!room) return;

  const hidden: THREE.Object3D[] = [];
  room.traverse(obj => {
    if (!(obj instanceof THREE.Mesh) || !obj.visible) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    if (mats.some(m => m?.userData?.heroTransmission)) {
      obj.visible = false;
      hidden.push(obj);
    }
  });

  const target = new THREE.WebGLCubeRenderTarget(256, {
    type: THREE.HalfFloatType,
    generateMipmaps: false,
  });
  const cubeCam = new THREE.CubeCamera(0.08, point?3000:400, target);
  if(point)cubeCam.position.copy(point);else cubeCam.position.set(0.0, 1.25, -0.45);

  const prevAuto = renderer.shadowMap.autoUpdate;
  const prevNeeds = renderer.shadowMap.needsUpdate;
  const pmrem = new THREE.PMREMGenerator(renderer);

  try {
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    cubeCam.update(renderer, scene);
    const probe = pmrem.fromCubemap(target.texture);

    // Dispose any previous synthetic env texture before replacing with real PMREM probe
    if (scene.userData.environmentTexture instanceof THREE.Texture && scene.userData.environmentTexture !== probe.texture) {
      scene.userData.environmentTexture.dispose();
    }
    scene.userData.aquaProbe = probe;
    scene.userData.environmentTexture = probe.texture;
    scene.environment = probe.texture;
    scene.environmentIntensity = point?.71:1.15;

    room.traverse(obj => {
      if (!(obj instanceof THREE.Mesh)) return;
      for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) {
        if (m instanceof THREE.MeshStandardMaterial && (m.metalness > 0.5 || m instanceof THREE.MeshPhysicalMaterial)) {
          m.needsUpdate = true;
        }
      }
    });
  } finally {
    hidden.forEach(o => {
      o.visible = true;
    });
    renderer.shadowMap.autoUpdate = prevAuto;
    renderer.shadowMap.needsUpdate = prevNeeds;
    target.dispose();
    pmrem.dispose();
  }
}
