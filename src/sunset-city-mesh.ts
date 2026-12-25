import * as THREE from 'three';
import { cityWeather } from './sunset-climate-state.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Shared vertex-colour geometry for the city's static districts and moving models. */
export class CityMesh {
  private parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (part !== geometry) geometry.dispose();
    part.deleteAttribute('uv');
    const tint = new THREE.Color(color);
    const count = part.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    for (let index = 0; index < count; index++) tint.toArray(colors, index * 3);
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.parts.push(part);
  }

  box(x: number, y: number, z: number, width: number, height: number, depth: number, color: THREE.ColorRepresentation) {
    this.add(new THREE.BoxGeometry(width, height, depth).translate(x, y, z), color);
  }

  cylinder(x: number, y: number, z: number, radius: number, height: number, color: THREE.ColorRepresentation, top = radius) {
    this.add(new THREE.CylinderGeometry(top, radius, height, 10).translate(x, y, z), color);
  }

  ellipsoid(x: number, y: number, z: number, width: number, height: number, depth: number, color: THREE.ColorRepresentation) {
    this.add(new THREE.SphereGeometry(1, 12, 8).scale(width, height, depth).translate(x, y, z), color);
  }

  beam(start: THREE.Vector3, end: THREE.Vector3, width: number, color: THREE.ColorRepresentation, depth = width) {
    const delta = end.clone().sub(start);
    const geometry = new THREE.BoxGeometry(width, delta.length(), depth);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize()));
    geometry.translate((start.x + end.x) / 2, (start.y + end.y) / 2, (start.z + end.z) / 2);
    this.add(geometry, color);
  }

  /** Independent district bounds allow off-screen neighbourhoods to be culled. */
  sectors(name: string, material: THREE.Material, size = 240) {
    const buckets = new Map<string, THREE.BufferGeometry[]>();
    const center = new THREE.Vector3();
    for (const part of this.parts) {
      part.computeBoundingBox(); part.boundingBox!.getCenter(center);
      const key = `${Math.floor(center.x / size)},${Math.floor(center.z / size)}`;
      const bucket = buckets.get(key) ?? []; bucket.push(part); buckets.set(key,bucket);
    }
    this.parts = [];
    const group = new THREE.Group(); group.name = name;
    for (const [key, parts] of buckets) {
      const geometry = mergeGeometries(parts,false)!;
      parts.forEach(part=>part.dispose()); geometry.computeBoundingSphere();
      const mesh = new THREE.Mesh(geometry,material); mesh.name = `${name} · ${key}`; group.add(mesh);
    }
    return group;
  }

  mesh(name: string, material: THREE.Material, dynamic = false) {
    const geometry = mergeGeometries(this.parts, false);
    this.parts.forEach(part => part.dispose());
    this.parts = [];
    if (!geometry) throw new Error(`Empty city model: ${name}`);
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.userData.dynamic = dynamic;
    return mesh;
  }
}

export function cityMaterial(glowing = false) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: .78,
    metalness: .08,
    emissive: glowing ? 0xffffff : 0x000000,
    emissiveIntensity: glowing ? .55 : 0,
  });
  material.userData.preserveShading = true;
  const clock = { value: 0 };
  material.userData.cityClock = clock;
  material.onBeforeCompile = shader => {
    shader.uniforms.cityTime = clock;
    shader.uniforms.cityWetness = cityWeather.wetness;
    shader.vertexShader = 'varying vec3 cityWorld; varying vec3 citySurfaceNormal;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 cityLocal=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        cityLocal=instanceMatrix*cityLocal;
      #endif
      cityWorld=(modelMatrix*cityLocal).xyz;
      citySurfaceNormal=normalize(mat3(modelMatrix)*normal);`,
    );
    shader.fragmentShader = 'uniform float cityTime; uniform float cityWetness;\nvarying vec3 cityWorld; varying vec3 citySurfaceNormal;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor*=mix(1.,.38,cityWetness*max(citySurfaceNormal.y,0.));');
    shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', `
      #include <fog_fragment>
      float cityDistance=length(cameraPosition-cityWorld);
      float cityHaze=smoothstep(450.,2600.,cityDistance)*.16;
      gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.25,.14,.25),cityHaze);
    `);
    if (glowing) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float roomGroup=dot(floor(cityWorld/vec3(7.,4.,7.)),vec3(1.7,2.3,.9));
        float occupied=smoothstep(-.8,.8,sin(cityTime*.009+roomGroup));
        totalEmissiveRadiance*=vColor*mix(.45,1.,occupied);`);
    }
  };
  material.customProgramCacheKey = () => `sunset-city-weather-v2-${glowing}`;
  return material;
}
