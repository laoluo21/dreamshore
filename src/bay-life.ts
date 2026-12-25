import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Quiet, small-scale life in the open channels. All additions use ten draw calls. */
export function createBayLife(parent: THREE.Group): { update: (time: number) => void } {
  const life = new THREE.Group();
  life.name = 'Bay life · ferries, sailing school and seabirds';
  parent.add(life);
  const transform = new THREE.Object3D();
  const standard = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .18 });
  const glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .19, metalness: .7 });
  const luminous = new THREE.MeshBasicMaterial({ vertexColors: true });
  const pearl = 0xe6dbe2;
  const blue = 0x69889e;
  const lavender = 0xb5a7c7;
  const warm = 0xffcfaa;
  type Parts = THREE.BufferGeometry[];

  function part(parts: Parts, geometry: THREE.BufferGeometry, color: number) {
    // Keep a uniform attribute layout when merging cylinders, custom sails and boxes.
    const source = geometry.index ? geometry.toNonIndexed() : geometry;
    if (source !== geometry) geometry.dispose();
    source.deleteAttribute('uv');
    const c = new THREE.Color(color);
    const colors = new Float32Array(source.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) { colors[i] = c.r; colors[i + 1] = c.g; colors[i + 2] = c.b; }
    source.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(source);
  }
  function box(parts: Parts, x: number, y: number, z: number, w: number, h: number, d: number, color = pearl) {
    part(parts, new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  }
  function sphere(parts: Parts, x: number, y: number, z: number, rx: number, ry: number, rz: number, color = pearl) {
    part(parts, new THREE.SphereGeometry(1, 8, 5).scale(rx, ry, rz).translate(x, y, z), color);
  }
  function post(parts: Parts, x: number, y: number, z: number, radius: number, height: number, color = pearl) {
    part(parts, new THREE.CylinderGeometry(radius, radius, height, 5).translate(x, y, z), color);
  }
  function merge(parts: Parts) {
    const geometry = mergeGeometries(parts, false)!;
    parts.forEach(p => p.dispose());
    return geometry;
  }
  function instances(parts: Parts, material: THREE.Material, count: number, name: string) {
    const mesh = new THREE.InstancedMesh(merge(parts), material, count);
    mesh.name = name;
    // The shared boats and flocks travel outside their initial bounding spheres.
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    life.add(mesh);
    return mesh;
  }

  // A true little two-deck passenger ferry, distinct from the existing private yachts.
  // Forward is +X. The soft bow, open upper deck and repeated side windows read at bay scale.
  const ferryBody: Parts = [], ferryGlass: Parts = [], ferryLights: Parts = [];
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-4.6, -.93); hullShape.quadraticCurveTo(-4.9, 0, -4.6, .93);
  hullShape.lineTo(2.9, 1.36); hullShape.quadraticCurveTo(4.2, 1.1, 5, 0);
  hullShape.quadraticCurveTo(4.2, -1.1, 2.9, -1.36); hullShape.closePath();
  const hull = new THREE.ExtrudeGeometry(hullShape, {
    depth: .55, bevelEnabled: true, bevelThickness: .12, bevelSize: .12, bevelSegments: 1, curveSegments: 5,
  });
  hull.rotateX(-Math.PI / 2); hull.translate(0, -.14, 0);
  part(ferryBody, hull, pearl);
  box(ferryBody, -.35, .25, 0, 8.1, .12, 2.53, blue);
  box(ferryBody, -.45, .54, 0, 7.9, .15, 2.6);
  box(ferryBody, -.6, .78, 0, 7.15, .4, 2.28);
  box(ferryBody, -.6, 1.84, 0, 7.7, .18, 2.57);
  box(ferryBody, -.64, 2.01, 0, 7.9, .14, 2.7);
  box(ferryBody, -.75, 1.26, 0, 6.2, .92, .09, blue);
  for (const side of [-1, 1]) {
    box(ferryGlass, -.58, 1.32, side * 1.14, 7.1, .78, .045, 0x668aa6);
    for (let i = 0; i < 9; i++) box(ferryBody, -4 + i * .83, 1.33, side * 1.18, .075, .91, .09);
    box(ferryLights, -.65, .62, side * 1.31, 7.55, .055, .045, warm);
    box(ferryLights, -.75, 1.9, side * 1.31, 7.3, .035, .035, 0xaccfe4);
    // Railings and slim canopy supports preserve the airy, open top deck.
    box(ferryBody, -.7, 2.55, side * 1.25, 7.4, .045, .045);
    for (let i = 0; i < 8; i++) post(ferryBody, -4.05 + i, 2.29, side * 1.25, .022, .56);
    for (const x of [-3.5, -1.1, 1.3]) post(ferryBody, x, 2.77, side * 1.03, .04, 1.5);
  }
  box(ferryBody, -.95, 3.52, 0, 6.4, .15, 2.55, pearl);
  box(ferryBody, -.95, 3.61, 0, 6.6, .05, 2.65, lavender);
  box(ferryBody, 2.85, 2.4, 0, 1.2, .7, 1.85, pearl);
  box(ferryGlass, 3.47, 2.66, 0, .025, .39, 1.69, 0x7ca1b6);
  for (const side of [-1, 1]) box(ferryGlass, 2.9, 2.66, side * .94, .91, .39, .025, 0x7ca1b6);
  // Small rows of seats and a few seated silhouettes, all in the shared geometry.
  for (let row = 0; row < 4; row++) for (const side of [-1, 1]) {
    const x = -3.25 + row * 1.18, z = side * .65;
    box(ferryBody, x, 2.23, z, .48, .15, .54, lavender);
    box(ferryBody, x - .24, 2.48, z, .08, .49, .54, blue);
    if ((row + (side > 0 ? 1 : 0)) % 3 !== 0) {
      sphere(ferryBody, x, 2.54, z, .14, .27, .16, side > 0 ? 0xa29cc1 : 0x8297ad);
      sphere(ferryBody, x + .035, 2.87, z, .115, .13, .11, 0xcdb2ad);
    }
  }
  post(ferryBody, -.8, 3.94, 0, .035, .62, blue);
  sphere(ferryLights, -.8, 4.26, 0, .065, .055, .065, warm);
  sphere(ferryLights, 3.7, .9, -.88, .08, .055, .07, 0xbacbdc);
  sphere(ferryLights, -4.35, .83, 0, .07, .05, .07, 0xf1afbd);
  const ferries = instances(ferryBody, standard, 2, 'Double-deck sunset ferries · pearl hulls and open seats');
  const ferryWindows = instances(ferryGlass, glass, 2, 'Ferry panoramic blue glass');
  const ferryGlows = instances(ferryLights, luminous, 2, 'Ferry warm deck and navigation ribbons');

  // Routes stay behind the outer garden islands, leaving the sun's central ribbon open.
  const ferryRoutes = [
    { x: -137, z: -228, rx: 34, rz: 3.1, phase: .8, speed: .0055, scale: .93 },
    { x: 219, z: -196, rx: 16, rz: 3, phase: 3.6, speed: .0065, scale: 1 },
  ];
  const wakeTime = { value: 0 };
  const wakeGeometry = new THREE.PlaneGeometry(26, 5.5);
  wakeGeometry.rotateX(-Math.PI / 2); wakeGeometry.translate(-17.2, 0, 0);
  const wake = new THREE.InstancedMesh(wakeGeometry, new THREE.ShaderMaterial({
    uniforms: { uTime: wakeTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float spread = mix(.44, .12, vUv.x);
        float edge = exp(-pow((abs(vUv.y - .5) - spread) * 35., 2.));
        float foam = pow(sin(vUv.x * 125. - uTime * 1.4) * .5 + .5, 2.);
        float fade = smoothstep(0., .4, vUv.x) * (1. - smoothstep(.86, 1., vUv.x));
        gl_FragColor = vec4(.81, .73, .85, edge * fade * (.3 + foam * .7) * .11);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }), 2);
  wake.name = 'Ferry wakes · quiet broken foam'; wake.frustumCulled = false; wake.renderOrder = 5; life.add(wake);

  // Tiny windsurfers are shallow boards with translucent-coloured panel sails and a rider.
  const sailingParts: Parts = [];
  sphere(sailingParts, 0, .03, 0, 1.18, .1, .3, lavender);
  post(sailingParts, -.25, 1.72, 0, .035, 3.4, pearl);
  const sail = new THREE.BufferGeometry();
  sail.setAttribute('position', new THREE.Float32BufferAttribute([
    -.25, .35, 0, -.25, 3.44, 0, 1.3, .91, .12,
    -.25, .35, 0, 1.3, .91, .12, .98, .39, .09,
  ], 3));
  sail.computeVertexNormals(); part(sailingParts, sail, 0xb1cadc);
  const panel = new THREE.BufferGeometry();
  panel.setAttribute('position', new THREE.Float32BufferAttribute([
    -.235, 1.22, .025, -.235, 2.08, .025, .71, 1.57, .1,
  ], 3));
  panel.computeVertexNormals(); part(sailingParts, panel, 0xd5aacb);
  const boom = new THREE.CylinderGeometry(.025, .025, 1.5, 4);
  boom.rotateZ(-Math.PI / 2); boom.translate(.4, 1.22, 0); part(sailingParts, boom, blue);
  // The tiny leaning silhouette makes a sailboard read differently from a yacht mast.
  const rider = new THREE.CapsuleGeometry(.11, .46, 2, 5); rider.rotateZ(-.42); rider.translate(-.65, .96, -.04);
  part(sailingParts, rider, 0x63718f);
  sphere(sailingParts, -.8, 1.42, -.04, .13, .14, .12, 0xc9b0ac);
  const leg = new THREE.CylinderGeometry(.045, .045, .65, 4); leg.rotateZ(.35); leg.translate(-.53, .37, -.04);
  part(sailingParts, leg, 0x86869f);
  const surfers = instances(sailingParts, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: .71, side: THREE.DoubleSide,
  }), 3, 'Quiet sailing school · three pastel windsurfers');
  const surfRoutes = [
    { x: -110, z: -134, rx: 6, rz: 3, phase: .5 },
    { x: 33, z: -71, rx: 7, rz: 4, phase: 3.3 },
    { x: 103, z: -98, rx: 5, rz: 3, phase: 1.6 },
  ];

  // Navigation markers stay at channel edges. Their lanterns are emissive, never lights.
  const buoyParts: Parts = [], buoyLightParts: Parts = [];
  const buoyLocations = [
    [-97, -114], [-113, -153], [-194, -227], [-82, -227],
    [86, -190], [116, -124], [205, -195], [126, -193],
  ];
  buoyLocations.forEach(([x, z], i) => {
    const c = i % 2 ? 0x86a6b0 : 0xb2a1b9;
    part(buoyParts, new THREE.ConeGeometry(.34, .6, 7).translate(x, -11.65, z), c);
    post(buoyParts, x, -11.05, z, .055, .8, blue);
    const cage = new THREE.CylinderGeometry(.14, .14, .19, 6).translate(x, -10.59, z);
    part(buoyParts, cage, pearl);
    sphere(buoyLightParts, x, -10.46, z, .11, .085, .11, i % 2 ? 0xb8cddd : warm);
  });
  const buoys = new THREE.Mesh(merge(buoyParts), standard);
  buoys.name = 'Channel edge buoys · eight pale navigation markers'; life.add(buoys);
  const lanterns = new THREE.Mesh(merge(buoyLightParts), luminous);
  lanterns.name = 'Navigation lanterns'; life.add(lanterns);

  // Seagulls have an actual body, tapered wingtips, tails and hinged animated wings.
  // A whole flock uses just three draw calls, including every independently flapping wing.
  const birdParts: Parts = [];
  sphere(birdParts, 0, 0, 0, .12, .12, .31, pearl);
  sphere(birdParts, 0, .065, -.24, .1, .1, .11, pearl);
  const beak = new THREE.ConeGeometry(.035, .14, 4); beak.rotateX(-Math.PI / 2); beak.translate(0, .055, -.365);
  part(birdParts, beak, 0xbfb0aa);
  const tail = new THREE.BufferGeometry();
  tail.setAttribute('position', new THREE.Float32BufferAttribute([0, .015, .2, -.12, .03, .48, .12, .03, .48], 3));
  tail.computeVertexNormals(); part(birdParts, tail, 0xbcbace);
  const birdCount = 14;
  const gullMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide });
  const gulls = instances(birdParts, gullMaterial, birdCount, 'Seabirds · fourteen slow gliding gulls');
  const wingParts: Parts = [];
  const wing = new THREE.BufferGeometry();
  wing.setAttribute('position', new THREE.Float32BufferAttribute([
    .05, .035, -.13, .46, .04, -.23, .33, -.01, .19,
    .46, .04, -.23, .88, .005, .04, .33, -.01, .19,
    .88, .005, .04, .98, -.035, .16, .33, -.01, .19,
  ], 3));
  wing.computeVertexNormals(); part(wingParts, wing, pearl);
  const tip = new THREE.BufferGeometry();
  tip.setAttribute('position', new THREE.Float32BufferAttribute([
    .78, .015, .005, .88, .005, .04, .98, -.035, .16,
  ], 3));
  tip.computeVertexNormals(); part(wingParts, tip, 0x777b92);
  const wings = instances(wingParts, gullMaterial, birdCount, 'Seabird right wings · individually hinged flight');
  // Mirroring the geometry, rather than using negative instance scales, keeps matrices
  // supported by InstancedMesh and avoids per-instance front-face/normal ambiguity.
  const leftWings = new THREE.InstancedMesh(wings.geometry.clone().scale(-1, 1, 1), gullMaterial, birdCount);
  leftWings.name = 'Seabird left wings · individually hinged flight';
  leftWings.frustumCulled = false; leftWings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); life.add(leftWings);
  const birdRoot = new THREE.Object3D(), hinge = new THREE.Object3D();
  const wingMatrix = new THREE.Matrix4();

  function update(time: number) {
    wakeTime.value = time;
    ferryRoutes.forEach((route, i) => {
      const t = time * route.speed + route.phase;
      const heading = -Math.atan2(-Math.sin(t) * route.rz, Math.cos(t) * route.rx);
      transform.position.set(route.x + Math.sin(t) * route.rx, -11.77 + Math.sin(time * .42 + i) * .025, route.z + Math.cos(t) * route.rz);
      transform.rotation.set(0, heading, Math.sin(time * .3 + i) * .007);
      transform.scale.setScalar(route.scale); transform.updateMatrix();
      ferries.setMatrixAt(i, transform.matrix); ferryWindows.setMatrixAt(i, transform.matrix); ferryGlows.setMatrixAt(i, transform.matrix);
      transform.position.y = -11.86; transform.rotation.z = 0; transform.updateMatrix(); wake.setMatrixAt(i, transform.matrix);
    });
    [ferries, ferryWindows, ferryGlows, wake].forEach(m => { m.instanceMatrix.needsUpdate = true; });
    surfRoutes.forEach((route, i) => {
      const t = time * .009 + route.phase;
      transform.position.set(route.x + Math.sin(t) * route.rx, -11.86 + Math.sin(time * .8 + i) * .025, route.z + Math.cos(t) * route.rz);
      transform.rotation.set(0, -.4 + Math.sin(t) * .55, Math.sin(time * .38 + i) * .04);
      transform.scale.setScalar(.83 + i * .08); transform.updateMatrix(); surfers.setMatrixAt(i, transform.matrix);
    });
    surfers.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < birdCount; i++) {
      const flock = i < 8 ? 0 : 1;
      const order = flock ? i - 8 : i;
      const t = time * (.013 + flock * .002) + flock * 2.8;
      const rx = flock ? 38 : 43, rz = flock ? 20 : 15;
      const cx = flock ? 122 : -113, cz = flock ? -237 : -194;
      const heading = Math.atan2(-Math.cos(t) * rx, Math.sin(t) * rz);
      birdRoot.position.set(cx + Math.sin(t) * rx + (order % 4) * 2.3,
        (flock ? 26 : 13) + Math.floor(order / 4) * 1.7 + Math.sin(time * .35 + order) * .28,
        cz + Math.cos(t) * rz + Math.floor(order / 4) * 4.5 + (order % 4) * 1.1);
      birdRoot.rotation.set(0, heading, Math.sin(t + order * .13) * .05);
      birdRoot.scale.setScalar(.76 + (order % 3) * .09); birdRoot.updateMatrix(); gulls.setMatrixAt(i, birdRoot.matrix);
      // Most of the cycle is a glide, interspersed with two soft wingbeats.
      const cycle = (time + order * .67) % 8.5;
      const flap = cycle < 2.1 ? Math.sin(cycle / 2.1 * Math.PI * 4) * .48 : -.09;
      for (let side = 0; side < 2; side++) {
        hinge.position.set(0, 0, 0);
        hinge.rotation.set(0, 0, (side ? -1 : 1) * flap);
        hinge.scale.setScalar(1); hinge.updateMatrix();
        wingMatrix.multiplyMatrices(birdRoot.matrix, hinge.matrix); (side ? leftWings : wings).setMatrixAt(i, wingMatrix);
      }
    }
    gulls.instanceMatrix.needsUpdate = true; wings.instanceMatrix.needsUpdate = true; leftWings.instanceMatrix.needsUpdate = true;
  }
  update(0);
  return { update };
}
