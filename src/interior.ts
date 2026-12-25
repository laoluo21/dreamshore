import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPottedPlant, createTrailingVine } from './sunset-botanicals.ts';
import { createInflatableSofa, createGlassCoffeeTable, contactShadow, addLightWash } from './sunset-furniture.ts';
import { batchStaticSurfaces } from './static-batching.ts';
import { SUNSET_RETURN, ENTRANCE_YAW } from './sunset-entrance.ts';
import { createDreamDoor, type DreamDoor } from './portals.ts';

type Interior = { update: (time: number) => void; colliders: THREE.Box3[]; door: DreamDoor };

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function createInterior(scene: THREE.Scene, authoredRoom?: THREE.Group): Interior {
  const room = new THREE.Group();
  room.name = 'Dreamshore · sunset lounge';
  scene.add(room);
  const colliders: THREE.Box3[] = [];

  const pearl = new THREE.MeshStandardMaterial({ color: '#e5dbd5', roughness: 0.3, metalness: 0.10 });
  const wall = new THREE.MeshStandardMaterial({ color: '#c5c1c3', roughness: 0.72, metalness: 0.02 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#cabdda', roughness: 0.19, metalness: 0.83 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c9a480', roughness: 0.24, metalness: 0.75 });
  const dark = new THREE.MeshStandardMaterial({ color: '#081c39', roughness: 0.24, metalness: 0.44 });
  const whitePot = new THREE.MeshStandardMaterial({ color: '#e9e4e1', roughness: 0.23, metalness: 0.12 });

  function glow(color: THREE.ColorRepresentation, intensity = 3) {
    return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.3, metalness: 0.1 });
  }
  const cyanGlow = glow('#32d9ff', 2.6);
  const pinkGlow = glow('#ce7bff', 1.25);
  const warmGlow = glow('#ffc58a', 1.3);

  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = room) {
    const object = new THREE.Mesh(geometry, material);
    object.castShadow = true;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  function box(w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material, radius = 0.04, parent: THREE.Object3D = room) {
    const object = mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, Math.min(w, h, d) * 0.48)), material, parent);
    object.position.set(x, y, z);
    return object;
  }
  function tube(points: THREE.Vector3[], radius: number, material: THREE.Material, parent: THREE.Object3D = room, closed = false) {
    const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    return mesh(new THREE.TubeGeometry(curve, Math.max(16, points.length * 5), radius, 6, closed), material, parent);
  }
  function collider(min: THREE.Vector3, max: THREE.Vector3) { colliders.push(new THREE.Box3(min, max)); }

  // A softly mottled polished floor picks up the sunset and neon even on low-end GPUs.
  const floorCanvas = document.createElement('canvas');
  floorCanvas.width = floorCanvas.height = 1024;
  const floorCtx = floorCanvas.getContext('2d')!;
  floorCtx.fillStyle = '#a8a4b1';
  floorCtx.fillRect(0, 0, 1024, 1024);
  const floorGradients: [number, number, number, string][] = [
    [520, 110, 670, 'rgba(255,188,118,.54)'], [540, 530, 390, 'rgba(255,183,159,.20)'],
    [80, 250, 390, 'rgba(62,178,235,.61)'], [920, 400, 540, 'rgba(191,139,236,.64)'],
    [450, 900, 500, 'rgba(120,101,164,.4)'],
  ];
  for (const [x, y, r, color] of floorGradients) {
    const gradient = floorCtx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, color); gradient.addColorStop(1, 'rgba(190,169,196,0)');
    floorCtx.fillStyle = gradient; floorCtx.fillRect(0, 0, 1024, 1024);
  }
  floorCtx.strokeStyle = 'rgba(84,74,112,.17)'; floorCtx.lineWidth = 1.1;
  for (let i = 1; i < 6; i++) {
    floorCtx.beginPath(); floorCtx.moveTo(i * 1024 / 6, 0); floorCtx.lineTo(i * 1024 / 6, 1024); floorCtx.stroke();
    floorCtx.beginPath(); floorCtx.moveTo(0, i * 1024 / 6); floorCtx.lineTo(1024, i * 1024 / 6); floorCtx.stroke();
  }
  const floorMap = new THREE.CanvasTexture(floorCanvas);
  floorMap.colorSpace = THREE.SRGBColorSpace;
  const floorMat = new THREE.MeshPhysicalMaterial({ map: floorMap, color: '#ede4eb', roughness: 0.19, metalness: 0.18, clearcoat: 1, clearcoatRoughness: 0.1, envMapIntensity: 1.3 });
  box(12.3, 0.18, 11.5, 0, -0.105, 0.5, floorMat, 0.02);
  box(0.22, 5.9, 11.45, -6.1, 2.91, 0.5, wall, 0.06);
  box(0.22, 5.9, 11.45, 6.1, 2.91, 0.5, wall, 0.06);
  // Both thresholds sit just inside a continuous rear wall.
  box(12.2, 5.9, 0.22, 0, 2.91, 6.1, wall, 0.05);
  box(12.3, 0.24, 11.45, 0, 5.91, 0.5, new THREE.MeshStandardMaterial({color:'#807a9e',roughness:.65}), 0.07);
  box(0.06, 0.11, 11.1, -5.96, 0.075, 0.5, chrome, 0.025);
  box(0.06, 0.11, 11.1, 5.96, 0.075, 0.5, chrome, 0.025);

  function roundedPath(x: number, y: number, w: number, h: number, r: number): THREE.Shape {
    const shape = new THREE.Shape();
    shape.moveTo(x + r, y); shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r); shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h); shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y); shape.closePath();
    return shape;
  }
  // The window is an actual opening, with a rounded architectural reveal.
  const windowShape = roundedPath(-6.06, -0.04, 12.12, 5.94, 0.92);
  windowShape.holes.push(roundedPath(-5.5, 0.28, 11, 5.22, 0.77));
  const frame = mesh(new THREE.ExtrudeGeometry(windowShape, { depth: 0.32, steps: 1, bevelEnabled: true, bevelSegments: 3, bevelSize: 0.07, bevelThickness: 0.07, curveSegments: 18 }), pearl);
  frame.position.z = -5.14;
  const outline = roundedPath(-5.61, 0.18, 11.22, 5.43, 0.86).getSpacedPoints(150);
  tube(outline.map(p => v(p.x, p.y, -4.725)), 0.022, pinkGlow, room, true);
  const innerOutline = roundedPath(-5.51, 0.27, 11.02, 5.25, 0.78).getSpacedPoints(150);
  tube(innerOutline.map(p => v(p.x, p.y, -4.73)), 0.011, warmGlow, room, true);
  box(11.05, 0.18, 0.62, 0, 0.17, -4.83, pearl, 0.08);

  // Nested ceiling coves catch the light and frame the view without blocking it.
  box(10.7, 0.11, 9.8, 0, 5.73, 0.45, new THREE.MeshStandardMaterial({color:'#a09bb8',roughness:.55}), 0.05);
  for (const [width, depth, color, height] of [
    [11.35, 10.5, pinkGlow, 5.67], [10.65, 9.8, warmGlow, 5.64],
  ] as [number, number, THREE.Material, number][]) {
    const points = roundedPath(-width / 2, 0.5 - depth / 2, width, depth, 1.2).getSpacedPoints(160);
    tube(points.map(p => v(p.x, height, p.y)), 0.027, color, room, true);
  }

  // Replace the prototype architectural shell with the UV-unwrapped Blender shell.
  if (authoredRoom) {
    for (const child of [...room.children]) {
      child.removeFromParent();
      child.traverse(o => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    }
  }
  // The application supplies sun and sky; only colored interior fill is added here.
  const fill = new THREE.DirectionalLight('#bfd8ff', 0.65);
  fill.position.set(-3, 4, 5); room.add(fill);
  function point(color: THREE.ColorRepresentation, intensity: number, distance: number, x: number, y: number, z: number) {
    const light = new THREE.PointLight(color, intensity, distance, 2); light.position.set(x, y, z); room.add(light); return light;
  }
  point('#bd7cff', 11, 8, 4.2, 2.3, -2.7).userData.optionalLight=true;
  point('#ffd2a0', 10, 7, -5.15, 3.4, -1.5);
  point('#4ed8ff', 8, 5.6, -3.45, 1.6, -1.8);
  point('#ed97ff', 9, 8, 0, 5.25, 0.5).userData.optionalLight=true;

  let plantSeed=17;
  function plant(x:number,y:number,z:number,size=1,potColor?:string){
    const style=size<.65?'small':x===-2?'monstera':'tropical';
    const group=createPottedPlant(style,{seed:plantSeed++,potColor});
    group.position.set(x,y,z);group.scale.setScalar(size);room.add(group);return group;
  }

  plant(-4.98, 0.01, -4.12, 1.35);
  collider(v(-5.49, 0, -4.63), v(-4.47, 1.8, -3.61));
  plant(-5.1, 0.01, 1.7, 1.04);
  collider(v(-5.48, 0, 1.32), v(-4.72, 1.1, 2.08));
  plant(-2.0, 0.01, -4.45, 0.85);

  // Recessed display shelves, warm underlighting, small glass objects and ivy.
  for (const shelfY of [1.73, 3.02, 4.3]) {
    box(0.59, 0.09, 4.2, -5.65, shelfY, -1.6, pearl, 0.035);
    box(0.025, 0.025, 4.04, -5.35, shelfY - 0.054, -1.6, warmGlow, 0.01);
  }
  plant(-5.58, 1.79, -2.75, 0.49);
  plant(-5.58, 3.08, -0.3, 0.42);
  plant(-5.58, 4.36, -2.8, 0.58);
  plant(-5.58, 4.36, -0.25, 0.45);
  const glassMaterial = new THREE.MeshPhysicalMaterial({ color: '#dbd2f6', metalness: 0.24, roughness: 0.07, transmission: 0.8, thickness: 0.07, ior: 1.38, iridescence: 0.65, iridescenceIOR: 1.3, iridescenceThicknessRange: [100, 380], clearcoat: 1, envMapIntensity: 1.6 });
  glassMaterial.userData.sunsetProbe = true;
  for (const [y, z, radius] of [[3.24, -2.4, 0.2], [1.99, -0.4, 0.23], [4.51, -1.3, 0.16]]) {
    const orb = mesh(new THREE.SphereGeometry(radius, 24, 16), glassMaterial); orb.position.set(-5.6, y, z);
    box(0.24, 0.035, 0.24, -5.6, y - radius, z, gold, 0.015);
  }
  for (let i = 0; i < 6; i++) {
    box(0.17, 0.38 + (i % 3) * 0.08, 0.075, -5.55, 3.25 + (i % 3) * 0.04, -1.35 + i * 0.09, i % 2 ? gold : chrome, 0.009);
  }
  for(const [z,length] of [[-3.05,1.7],[-1.5,.95],[.05,1.3]]){
    const vines=createTrailingVine(length,{seed:Math.round((z+4)*17),strands:4});
    vines.position.set(-5.30,4.45,z);vines.rotation.y=Math.PI/2;room.add(vines);
  }
  for(const y of [1.73,3.02,4.3]){
    const wash=addLightWash(room,4.4,1.15,'#ffb36b',.27);wash.position.set(-5.976,y-.22,-1.6);wash.rotation.y=Math.PI/2;
  }
  const ceilingWash=addLightWash(room,11,8,'#b578e9',.15);ceilingWash.rotation.x=Math.PI/2;ceilingWash.position.set(0,5.77,.1);

  collider(v(-5.95, 0, -3.7), v(-5.355, 4.4, 0.5));

  // Neon arcade cabinet, including a tiny animated copy of the world on its CRT.
  const arcade = new THREE.Group(); arcade.position.set(-4.1, 0, -2.45); arcade.rotation.y = 0.14; room.add(arcade);
  box(1.2, 1.06, 0.92, 0, 0.61, -0.01, dark, 0.085, arcade);
  box(1.21, 1.47, 0.62, 0, 1.93, -0.22, dark, 0.08, arcade);
  box(1.32, 0.25, 0.87, 0, 2.73, -0.10, dark, 0.065, arcade);
  const profile = [[-0.57, 0.1], [0.56, 0.1], [0.56, 1.13], [0.43, 1.36], [0.13, 1.48], [0.08, 2.26], [0.34, 2.55], [0.31, 2.88], [-0.57, 2.88]];
  for (const x of [-0.67, 0.67]) {
    const shape = new THREE.Shape(); profile.forEach(([z, y], i) => i === 0 ? shape.moveTo(z, y) : shape.lineTo(z, y)); shape.closePath();
    const side = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.065, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.025, bevelSegments: 2, steps: 1 }), dark, arcade);
    side.rotation.y = -Math.PI / 2; side.position.x = x + 0.033;
    tube(profile.map(([z, y]) => v(x + (x > 0 ? 0.012 : -0.012), y, z)), 0.018, cyanGlow, arcade, true);
  }
  const controls = box(1.22, 0.11, 0.62, 0, 1.32, 0.31, chrome, 0.035, arcade); controls.rotation.x = 0.13;
  tube([v(-0.57, 1.355, 0.61), v(0, 1.355, 0.61), v(0.57, 1.355, 0.61)], 0.017, cyanGlow, arcade);
  const screenCanvas = document.createElement('canvas'); screenCanvas.width = 384; screenCanvas.height = 384;
  const screenCtx = screenCanvas.getContext('2d')!;
  const screenTexture = new THREE.CanvasTexture(screenCanvas); screenTexture.colorSpace = THREE.SRGBColorSpace;
  const screen = mesh(new THREE.PlaneGeometry(1.02, 0.92), new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }), arcade);
  screen.position.set(0, 2.005, 0.109); screen.rotation.x = -0.1;
  const screenRimPoints = roundedPath(-0.546, 1.51, 1.092, 1.01, 0.05).getSpacedPoints(40);
  tube(screenRimPoints.map(p => v(p.x, p.y, 0.13 - (p.y - 2) * 0.1)), 0.012, cyanGlow, arcade, true);
  const marqueeCanvas = document.createElement('canvas'); marqueeCanvas.width = 512; marqueeCanvas.height = 100;
  const mq = marqueeCanvas.getContext('2d')!;
  mq.fillStyle = '#07172e'; mq.fillRect(0, 0, 512, 100);
  mq.fillStyle = '#a5f7ff'; mq.font = '500 37px sans-serif'; mq.textAlign = 'center'; mq.fillText('D R E A M W A V E', 256, 49);
  mq.fillStyle = '#dcabe9'; mq.font = '12px sans-serif'; mq.fillText('A PLACE YOU ALMOST REMEMBER', 256, 77);
  const marqueeTexture = new THREE.CanvasTexture(marqueeCanvas); marqueeTexture.colorSpace = THREE.SRGBColorSpace;
  const marquee = mesh(new THREE.PlaneGeometry(1.1, 0.215), new THREE.MeshBasicMaterial({ map: marqueeTexture, toneMapped: false }), arcade); marquee.position.set(0, 2.73, 0.347);
  box(1.08, 0.026, 0.018, 0, 2.89, 0.34, cyanGlow, 0.008, arcade);
  for (const x of [-0.37, 0.18]) {
    const stick = mesh(new THREE.CylinderGeometry(0.018, 0.019, 0.16, 10), chrome, arcade); stick.position.set(x, 1.43, 0.33);
    const knob = mesh(new THREE.SphereGeometry(0.052, 14, 10), new THREE.MeshStandardMaterial({ color: '#ee7caa', roughness: 0.2, metalness: 0.16 }), arcade); knob.position.set(x, 1.53, 0.33);
    for (let i = 0; i < 3; i++) {
      const button = mesh(new THREE.CylinderGeometry(0.04, 0.044, 0.025, 14), i % 2 ? pinkGlow : cyanGlow, arcade); button.position.set(x + 0.13 + i % 2 * 0.1, 1.397, 0.3 + Math.floor(i / 2) * 0.12);
    }
  }
  box(0.31, 0.35, 0.03, 0, 0.82, 0.468, chrome, 0.02, arcade);
  box(0.12, 0.018, 0.032, 0, 0.91, 0.487, dark, 0.006, arcade);
  box(0.09, 0.06, 0.033, 0, 0.76, 0.49, cyanGlow, 0.01, arcade);
  box(1.14, 0.028, 0.027, 0, 0.18, 0.48, cyanGlow, 0.01, arcade);
  collider(v(-4.95, 0, -3.15), v(-3.25, 2.9, -1.6));

  // A lavender rug, and a deliberately sculptural inflatable sofa.
  const rugCanvas = document.createElement('canvas'); rugCanvas.width = rugCanvas.height = 256;
  const rugCtx = rugCanvas.getContext('2d')!; rugCtx.fillStyle = '#9d86ad'; rugCtx.fillRect(0, 0, 256, 256);
  let seed = 402;
  for (let i = 0; i < 9000; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0; const x = seed % 256;
    seed = (seed * 1664525 + 1013904223) >>> 0; const y = seed % 256;
    rugCtx.strokeStyle = i % 2 ? 'rgba(231,209,234,.14)' : 'rgba(65,49,86,.13)';
    rugCtx.beginPath(); rugCtx.moveTo(x, y); rugCtx.lineTo(x + 1, y + 3); rugCtx.stroke();
  }
  const rugTexture = new THREE.CanvasTexture(rugCanvas); rugTexture.colorSpace = THREE.SRGBColorSpace; rugTexture.wrapS = rugTexture.wrapT = THREE.RepeatWrapping; rugTexture.repeat.set(6, 4);
  const rug = box(4.4, 0.035, 3.0, 2.85, 0.016, -0.15, new THREE.MeshStandardMaterial({ map: rugTexture, bumpMap:rugTexture, bumpScale:.055, roughness: 1, color: '#ded2e1' }), 0.017); rug.rotation.y = -0.24;
  const sofa=createInflatableSofa();sofa.position.set(3.1,0,-.88);sofa.rotation.y=-.24;room.add(sofa);
  if (authoredRoom) { rug.removeFromParent(); sofa.removeFromParent(); }
  else contactShadow(room,3.1,-.88,4.1,2.8,.47);
  collider(v(1.15, 0, -2.28), v(5.1, 1.6, 0.52));

  // Low round table: metallic edge, transparent columns and a still drink.
  const table=createGlassCoffeeTable();table.position.set(-.38,0,1.1);room.add(table);
  if (authoredRoom) table.removeFromParent();
  else contactShadow(room,-.38,1.1,2.7,2.7,.34);
  plant(-0.55, 0.72, 1.0, 0.46, '#d5d2da');
  const orbBase = mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.035, 32), gold); orbBase.position.set(-1.07, 0.729, 1.27);
  const tableOrb = mesh(new THREE.SphereGeometry(0.187, 24, 16), glassMaterial); tableOrb.position.set(-1.07, 0.93, 1.27);
  const orbCore = mesh(new THREE.SphereGeometry(0.038, 12, 8), warmGlow); orbCore.position.set(-1.07, 0.87, 1.27);
  point('#ffd1b2', .28, 2.7, -1.07, 1.0, 1.27);
  const glass = new THREE.Group(); glass.position.set(.26, .713, 1.25); room.add(glass);
  const glassLip=mesh(new THREE.TorusGeometry(.125,.004,6,40),chrome,glass);glassLip.rotation.x=Math.PI/2;glassLip.position.y=.392;
  const glassBowl = mesh(new THREE.CylinderGeometry(0.125, 0.083, 0.245, 32, 1, true), glassMaterial, glass); glassBowl.position.y = 0.27;
  const glassStem = mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.135, 12), glassMaterial, glass); glassStem.position.y = 0.083;
  const glassFoot = mesh(new THREE.CylinderGeometry(0.091, 0.1, 0.017, 24), glassMaterial, glass); glassFoot.position.y = 0.01;
  const liquid = mesh(new THREE.CylinderGeometry(0.104, 0.087, 0.08, 32), new THREE.MeshPhysicalMaterial({ color: '#b55b24', roughness: 0.1, metalness: 0.06, transmission: 0.15, thickness: 0.1 }), glass); liquid.position.y = 0.22;
  collider(v(-1.53, 0, -.05), v(.77, .77, 2.25));

  // Suspended pearlescent glass globes reflect the late evening colors.
  const pendants: THREE.Group[] = [];
  for (const [x, y, z, radius] of [[4.91, 4.25, -3.6, 0.32], [5.25, 3.45, -3.2, 0.23], [4.65, 4.83, -3.0, 0.18]]) {
    const group = new THREE.Group(); group.position.set(x, y, z); room.add(group); pendants.push(group);
    tube([v(x, 5.72, z), v(x, y + radius, z)], 0.007, chrome);
    mesh(new THREE.SphereGeometry(radius, 32, 20), glassMaterial, group);
    const cap = mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.045, 16), gold, group); cap.position.y = radius;
    const core = mesh(new THREE.SphereGeometry(radius * 0.13, 12, 8), warmGlow, group); core.position.y = -radius * 0.25;
    const glint = mesh(new THREE.TorusGeometry(radius * 0.95, 0.004, 6, 40, Math.PI * 0.57), pearl, group); glint.rotation.z = 0.42; glint.position.z = radius * 0.2;
  }

  // All the small new furnishings are merged by material below. The detail stays
  // in the geometry, without charging a draw call for every slat or book spine.
  const decoration = new THREE.Group(); decoration.name = 'Listening room · architectural details'; room.add(decoration);
  const roseWood = new THREE.MeshStandardMaterial({ color: '#71617d', roughness: 0.48, metalness: 0.1 });
  const velvet = new THREE.MeshStandardMaterial({ color: '#8f88af', roughness: 0.82 });
  const coral = new THREE.MeshStandardMaterial({ color: '#d59091', roughness: 0.4, metalness: 0.08 });
  const paper = new THREE.MeshStandardMaterial({ color: '#d3c2c0', roughness: 0.9 });
  const speakerCloth = new THREE.MeshStandardMaterial({ color: '#182239', roughness: 0.95 });
  const lavenderLight = glow('#b8abff', 1.05);

  // A textured listening wall wraps behind the sofa and continues toward the
  // record cabinet. Slats are a single instanced draw, including their shadows.
  box(0.065, 4.26, 8.5, 5.965, 2.54, 0.5, roseWood, 0.025, decoration);
  const slatCount = 49;
  const slats = new THREE.InstancedMesh(new RoundedBoxGeometry(0.08, 4.2, 0.035, 2, 0.013), pearl, slatCount);
  const slatTransform = new THREE.Object3D();
  for (let i = 0; i < slatCount; i++) {
    slatTransform.position.set(5.89, 2.54, -3.58 + i * 0.17);
    slatTransform.updateMatrix(); slats.setMatrixAt(i, slatTransform.matrix);
  }
  slats.castShadow = slats.receiveShadow = true; room.add(slats);
  box(0.09, 0.028, 8.4, 5.85, 4.72, 0.5, warmGlow, 0.009, decoration);
  box(0.07, 0.022, 8.35, 5.85, 0.38, 0.5, lavenderLight, 0.008, decoration);

  // The round canvas is an actual wall object, rather than a HUD graphic.
  const sunsetCanvas = document.createElement('canvas'); sunsetCanvas.width = sunsetCanvas.height = 512;
  const art = sunsetCanvas.getContext('2d')!;
  const artSky = art.createLinearGradient(0, 0, 0, 512);
  artSky.addColorStop(0, '#464074'); artSky.addColorStop(0.42, '#af6c9c'); artSky.addColorStop(0.71, '#eaa19b'); artSky.addColorStop(1, '#504d83');
  art.fillStyle = artSky; art.fillRect(0, 0, 512, 512);
  art.fillStyle = '#f4ce9d'; art.beginPath(); art.arc(256, 238, 91, 0, Math.PI * 2); art.fill();
  for (let i = 0; i < 19; i++) {
    const y = 286 + i * 13;
    art.fillStyle = i % 3 ? 'rgba(76,73,124,.69)' : 'rgba(234,161,175,.6)';
    art.fillRect(0, y, 512, 7 + i * 0.2);
    art.fillStyle = `rgba(250,211,175,${0.6 - i * 0.022})`;
    art.fillRect(256 - (52 + i * 4) / 2 + Math.sin(i * 2.3) * 14, y, 52 + i * 4, 3);
  }
  art.strokeStyle = 'rgba(240,217,220,.42)'; art.lineWidth = 1.2;
  art.beginPath(); art.arc(256, 256, 235, 0, Math.PI * 2); art.stroke();
  const sunsetTexture = new THREE.CanvasTexture(sunsetCanvas); sunsetTexture.colorSpace = THREE.SRGBColorSpace;
  const sunsetArt = new THREE.MeshBasicMaterial({ map: sunsetTexture, toneMapped: false });
  const roundArt = new THREE.Group(); roundArt.position.set(5.79, 3.17, -1.4); roundArt.rotation.y = -Math.PI / 2; decoration.add(roundArt);
  const haloRing = mesh(new THREE.TorusGeometry(1.035, 0.025, 8, 96), lavenderLight, roundArt);
  haloRing.position.z = 0.025;
  const artFrame = mesh(new THREE.TorusGeometry(0.985, 0.033, 8, 96), gold, roundArt); artFrame.position.z = 0.07;
  const artDisk = mesh(new THREE.CircleGeometry(0.985, 96), sunsetArt, roundArt); artDisk.position.z = 0.064;
  // Paired brass sconces make the evening light feel intentionally furnished.
  for (const z of [-2.87, 0.09]) {
    box(0.14, 0.8, 0.075, 5.75, 3.15, z, gold, 0.025, decoration);
    box(0.08, 0.58, 0.024, 5.66, 3.15, z, warmGlow, 0.011, decoration);
  }

  // Low walnut-and-pearl record console, facing the open center of the room.
  const consoleGroup = new THREE.Group(); consoleGroup.position.set(5.55, 0, 2.93); consoleGroup.rotation.y = -Math.PI / 2; decoration.add(consoleGroup);
  box(2.86, 0.65, 0.7, 0, 0.5, 0, roseWood, 0.075, consoleGroup);
  box(3.04, 0.1, 0.78, 0, 0.87, 0, pearl, 0.045, consoleGroup);
  box(2.69, 0.5, 0.032, 0, 0.51, 0.355, dark, 0.015, consoleGroup);
  for (const x of [-1.13, 1.13]) {
    box(0.075, 0.22, 0.075, x, 0.14, 0.22, gold, 0.018, consoleGroup);
    box(0.075, 0.22, 0.075, x, 0.14, -0.22, gold, 0.018, consoleGroup);
  }
  for (const x of [-0.94, 0.94]) {
    box(0.69, 0.51, 0.043, x, 0.515, 0.38, pearl, 0.035, consoleGroup);
    box(0.15, 0.019, 0.033, x, 0.68, 0.411, gold, 0.009, consoleGroup);
  }
  for (let i = 0; i < 13; i++) {
    const x = -0.52 + i * 0.078;
    box(0.043, 0.39 + (i % 3) * 0.015, 0.27, x, 0.48, 0.34, [coral, roseWood, paper, velvet][i % 4], 0.008, consoleGroup);
    box(0.044, 0.014, 0.008, x, 0.4, 0.481, gold, 0.002, consoleGroup);
  }
  box(2.74, 0.018, 0.017, 0, 0.24, 0.39, warmGlow, 0.006, consoleGroup);
  // Two compact speakers: dark cloth cones are inset into rounded pearl cases.
  for (const x of [-1.19, 1.19]) {
    box(0.3, 0.49, 0.3, x, 1.16, -0.06, pearl, 0.033, consoleGroup);
    box(0.265, 0.445, 0.018, x, 1.16, 0.098, speakerCloth, 0.025, consoleGroup);
    for (const [y, r] of [[1.07, 0.09], [1.29, 0.038]]) {
      const cone = mesh(new THREE.CircleGeometry(r, 28), dark, consoleGroup); cone.position.set(x, y, 0.109);
      const ring = mesh(new THREE.TorusGeometry(r, 0.008, 6, 28), gold, consoleGroup); ring.position.set(x, y, 0.113);
    }
  }
  box(0.9, 0.095, 0.55, -0.1, 0.973, 0.04, dark, 0.035, consoleGroup);
  box(0.84, 0.028, 0.5, -0.1, 1.027, 0.04, chrome, 0.015, consoleGroup);
  const vinylCanvas = document.createElement('canvas'); vinylCanvas.width = vinylCanvas.height = 256;
  const vinylCtx = vinylCanvas.getContext('2d')!;
  vinylCtx.fillStyle = '#101626'; vinylCtx.fillRect(0, 0, 256, 256);
  for (let i = 25; i < 124; i += 3) { vinylCtx.strokeStyle = i % 2 ? '#2a2d47' : '#35344d'; vinylCtx.lineWidth = 0.65; vinylCtx.beginPath(); vinylCtx.arc(128, 128, i, 0, Math.PI * 2); vinylCtx.stroke(); }
  vinylCtx.fillStyle = '#c58c9f'; vinylCtx.beginPath(); vinylCtx.arc(128, 128, 34, 0, Math.PI * 2); vinylCtx.fill();
  vinylCtx.fillStyle = '#ecd8c4'; vinylCtx.textAlign = 'center'; vinylCtx.font = '9px sans-serif'; vinylCtx.fillText('SIDE A', 128, 123); vinylCtx.font = '6px sans-serif'; vinylCtx.fillText('ENDLESS EVENING', 128, 136);
  const vinylTexture = new THREE.CanvasTexture(vinylCanvas); vinylTexture.colorSpace = THREE.SRGBColorSpace;
  const vinylMaterial = new THREE.MeshStandardMaterial({ map: vinylTexture, roughness: 0.31, metalness: 0.15 });
  const record = mesh(new THREE.CircleGeometry(0.224, 48), vinylMaterial, consoleGroup); record.rotation.x = -Math.PI / 2; record.position.set(-0.22, 1.046, 0.04);
  const spindle = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.035, 10), chrome, consoleGroup); spindle.position.set(-0.22, 1.055, 0.04);
  const armBase = mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.06, 16), gold, consoleGroup); armBase.position.set(0.24, 1.063, -0.12);
  tube([v(0.24, 1.095, -0.12), v(0.28, 1.12, 0.1), v(0.03, 1.08, 0.22)], 0.009, chrome, consoleGroup);
  const stylus = box(0.065, 0.024, 0.035, 0.025, 1.068, 0.22, gold, 0.008, consoleGroup); stylus.rotation.y = 0.52;
  box(0.03, 0.012, 0.03, 0.24, 1.047, 0.23, pinkGlow, 0.006, consoleGroup);
  collider(v(5.03, 0, 1.36), v(5.98, 1.45, 4.5));

  // Entrance and a quiet rear sitting nook reward turning around, without
  // interrupting the window sightline or the route around the coffee table.
  const door = createDreamDoor(room, SUNSET_RETURN.x, SUNSET_RETURN.z, ENTRANCE_YAW, '↩', '梦境圆厅', '#eec39c');
  // A thin wash of light behind the leaf keeps the open doorway inside the wall.
  const threshold = document.createElement('canvas');
  threshold.width = 4; threshold.height = 256;
  const ctx = threshold.getContext('2d')!;
  const haze = ctx.createLinearGradient(0, 0, 0, threshold.height);
  haze.addColorStop(0, '#b8a6d8'); haze.addColorStop(.56, '#ffdfba'); haze.addColorStop(1, '#e9bdcb');
  ctx.fillStyle = haze; ctx.fillRect(0, 0, threshold.width, threshold.height);
  const lightMap = new THREE.CanvasTexture(threshold); lightMap.colorSpace = THREE.SRGBColorSpace;
  const light = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 3.58), new THREE.MeshBasicMaterial({map: lightMap, toneMapped: false}));
  light.position.set(0, 1.79, -.12); door.group.add(light);

  const rearNook = new THREE.Group(); rearNook.position.set(2.85, 0, 5.43); rearNook.rotation.y = Math.PI; decoration.add(rearNook);
  box(3.4, 0.35, 0.83, 0, 0.39, 0, roseWood, 0.075, rearNook);
  box(3.45, 0.16, 0.86, 0, 0.65, 0.015, velvet, 0.075, rearNook);
  for (const x of [-1.45, 1.45]) box(0.075, 0.29, 0.56, x, 0.16, 0, gold, 0.025, rearNook);
  for (let i = 0; i < 3; i++) {
    const book = box(0.45 - i * 0.025, 0.045, 0.31, -1.01, 0.76 + i * 0.048, 0.03, i % 2 ? paper : coral, 0.009, rearNook); book.rotation.y = i * 0.09;
  }
  const smallPillow = box(0.58, 0.4, 0.22, 1.12, 0.91, -0.17, coral, 0.095, rearNook); smallPillow.rotation.set(-0.19, 0, -0.12);
  collider(v(1.04, 0, 4.93), v(4.66, 0.99, 5.94));
  // An inset panoramic print above the bench uses the same sunset palette.
  box(3.78, 1.87, 0.075, 2.85, 2.79, 5.86, pearl, 0.09, decoration);
  box(3.57, 1.66, 0.02, 2.85, 2.79, 5.81, dark, 0.04, decoration);
  const rearPrint = mesh(new THREE.PlaneGeometry(3.47, 1.56), sunsetArt, decoration); rearPrint.rotation.y = Math.PI; rearPrint.position.set(2.85, 2.79, 5.794);
  box(3.18, 0.022, 0.035, 2.85, 3.8, 5.77, warmGlow, 0.009, decoration);
  box(3.18, 0.022, 0.035, 2.85, 1.78, 5.77, lavenderLight, 0.009, decoration);

  // A reading light and little magazine stand occupy the sofa's outside edge.
  const floorLamp = new THREE.Group(); floorLamp.position.set(5.48, 0, 0.75); decoration.add(floorLamp);
  const lampFoot = mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 32), gold, floorLamp); lampFoot.position.y = 0.04;
  const lampStem = mesh(new THREE.CylinderGeometry(0.018, 0.021, 2.09, 10), gold, floorLamp); lampStem.position.y = 1.08;
  const shade = mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.43, 36, 1, true), pearl, floorLamp); shade.position.y = 2.22;
  const diffuser = mesh(new THREE.CircleGeometry(0.36, 32), warmGlow, floorLamp); diffuser.rotation.x = Math.PI / 2; diffuser.position.y = 2.007;
  const shadeEdge = mesh(new THREE.TorusGeometry(0.38, 0.012, 6, 40), gold, floorLamp); shadeEdge.rotation.x = Math.PI / 2; shadeEdge.position.y = 2.005;
  collider(v(5.19, 0, 0.46), v(5.83, 2.45, 1.04));
  const sideTable = new THREE.Group(); sideTable.position.set(3.23, 0, 1.13); decoration.add(sideTable);
  const sideTop = mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 40), pearl, sideTable); sideTop.position.y = 0.61;
  const sideStem = mesh(new THREE.CylinderGeometry(0.027, 0.035, 0.55, 12), gold, sideTable); sideStem.position.y = 0.31;
  const sideBase = mesh(new THREE.CylinderGeometry(0.25, 0.28, 0.05, 32), gold, sideTable); sideBase.position.y = 0.045;
  for (let i = 0; i < 2; i++) {
    const magazine = box(0.34, 0.022, 0.26, -0.04, 0.657 + i * 0.025, 0.02, i ? coral : paper, 0.004, sideTable); magazine.rotation.y = 0.22 - i * 0.11;
  }
  const cup = mesh(new THREE.CylinderGeometry(0.065, 0.05, 0.115, 20), pearl, sideTable); cup.position.set(0.2, 0.69, -0.08);
  const cupHandle = mesh(new THREE.TorusGeometry(0.035, 0.009, 6, 18), gold, sideTable); cupHandle.position.set(0.27, 0.71, -0.08);
  collider(v(2.8, 0, 0.7), v(3.66, 0.79, 1.56));

  // Bake every static detail above into one mesh per material. Their parent
  // groups remain useful while authoring, but do not cost mobile draw calls.
  decoration.updateWorldMatrix(true, true);
  const batches = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const originalGeometries = new Set<THREE.BufferGeometry>();
  decoration.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    originalGeometries.add(object.geometry);
    const material = object.material as THREE.Material;
    let geometry = object.geometry.clone();
    if (geometry.index) { const indexed = geometry; geometry = indexed.toNonIndexed(); indexed.dispose(); }
    geometry.applyMatrix4(object.matrixWorld);
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material)!.push(geometry);
  });
  decoration.clear();
  for (const geometry of originalGeometries) geometry.dispose();
  for (const [material, geometries] of batches) {
    const geometry = mergeGeometries(geometries, false);
    if (geometry) mesh(geometry, material, decoration);
    for (const source of geometries) source.dispose();
  }

  let lastScreenTime = -1;
  function drawScreen(time: number) {
    const w = 384, h = 384;
    const mode = Number(scene.userData.arcadeMode ?? 0);
    if (mode === 1) {
      const starSky = screenCtx.createLinearGradient(0, 0, 0, h);
      starSky.addColorStop(0, '#0a1039'); starSky.addColorStop(0.65, '#3e2575'); starSky.addColorStop(1, '#092e53');
      screenCtx.fillStyle = starSky; screenCtx.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        screenCtx.fillStyle = `rgba(208,224,255,${0.25 + (Math.sin(time * 0.8 + i * 1.7) + 1) * 0.3})`;
        screenCtx.fillRect((i * 73 + 17) % w, (i * 47 + 9) % 266, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
      }
      const halo = screenCtx.createRadialGradient(195, 177, 20, 195, 177, 108);
      halo.addColorStop(0, 'rgba(170,114,251,.3)'); halo.addColorStop(1, 'rgba(104,50,196,0)');
      screenCtx.fillStyle = halo; screenCtx.fillRect(0, 0, w, h);
      screenCtx.fillStyle = '#baa2ea'; screenCtx.beginPath(); screenCtx.arc(195, 177, 42, 0, Math.PI * 2); screenCtx.fill();
      screenCtx.strokeStyle = '#7edaff'; screenCtx.lineWidth = 2; screenCtx.beginPath(); screenCtx.ellipse(195, 177, 83, 13, -0.32, 0, Math.PI * 2); screenCtx.stroke();
      for (let i = 0; i < 32; i++) {
        const y = 270 + i * 3.4; screenCtx.strokeStyle = `rgba(154,178,245,${0.07 + (i % 3) * 0.035})`;
        screenCtx.beginPath(); screenCtx.moveTo(0, y); screenCtx.bezierCurveTo(100, y + Math.sin(time + i) * 4, 270, y - 4, w, y); screenCtx.stroke();
      }
      screenCtx.fillStyle = '#a3d6f5'; screenCtx.font = '10px monospace'; screenCtx.textAlign = 'center'; screenCtx.fillText('SOMEWHERE BEYOND THE TIDE', 192, 359);
      screenTexture.needsUpdate = true; return;
    }
    if (mode === 2) {
      screenCtx.fillStyle = '#211134'; screenCtx.fillRect(0, 0, w, h);
      const glowGradient = screenCtx.createRadialGradient(192, 164, 8, 192, 164, 176);
      glowGradient.addColorStop(0, '#d5a0dc'); glowGradient.addColorStop(0.3, '#844c96'); glowGradient.addColorStop(1, '#211134');
      screenCtx.fillStyle = glowGradient; screenCtx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        const progress = ((time * 0.09 + i / 8) % 1);
        const width = 28 + progress * progress * 430, height = width * 0.82;
        screenCtx.strokeStyle = `rgba(166,226,255,${progress * 0.68})`; screenCtx.lineWidth = 1.5;
        screenCtx.strokeRect(192 - width / 2, 171 - height / 2, width, height);
      }
      screenCtx.fillStyle = '#c3efff'; screenCtx.font = '10px monospace'; screenCtx.textAlign = 'center'; screenCtx.fillText('YOU HAVE BEEN HERE BEFORE', 192, 359);
      screenTexture.needsUpdate = true; return;
    }
    const sky = screenCtx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#17235f'); sky.addColorStop(0.4, '#9954bd'); sky.addColorStop(0.61, '#ff9b8d'); sky.addColorStop(0.7, '#ffdb70'); sky.addColorStop(0.71, '#704994'); sky.addColorStop(1, '#192d6c');
    screenCtx.fillStyle = sky; screenCtx.fillRect(0, 0, w, h);
    screenCtx.fillStyle = '#ffe3a5'; screenCtx.beginPath(); screenCtx.arc(194, 233, 20, 0, Math.PI * 2); screenCtx.fill();
    screenCtx.fillStyle = '#493668';
    for (let i = 0; i < 18; i++) { const height = 10 + ((i * 17) % 43); screenCtx.fillRect(i * 26 - 15, 268 - height, 15, height); }
    for (let i = 0; i < 32; i++) {
      const y = 274 + i * 3.5, width = i * 2.35 + 5;
      screenCtx.fillStyle = `rgba(255,204,130,${0.16 + Math.sin(i + time) * 0.08})`;
      screenCtx.fillRect(194 - width / 2 + Math.sin(i * 0.7 + time) * 6, y, width, 1.5);
    }
    screenCtx.strokeStyle = '#1b2543'; screenCtx.lineWidth = 10; screenCtx.beginPath(); screenCtx.moveTo(40, 305); screenCtx.quadraticCurveTo(58, 201, 72, 137); screenCtx.stroke();
    screenCtx.lineWidth = 4;
    for (let i = 0; i < 7; i++) {
      const a = -2.8 + i * 0.43; screenCtx.beginPath(); screenCtx.moveTo(71, 139);
      screenCtx.quadraticCurveTo(71 + Math.cos(a) * 68, 118 + Math.sin(a) * 46, 71 + Math.cos(a) * 100, 169 + Math.sin(a) * 71); screenCtx.stroke();
    }
    screenCtx.fillStyle = 'rgba(13,21,62,.15)'; for (let y = 0; y < h; y += 3) screenCtx.fillRect(0, y, w, 1);
    screenCtx.fillStyle = '#c6f4ff'; screenCtx.textAlign = 'center'; screenCtx.font = '10px monospace'; screenCtx.fillText('NO DESTINATION. JUST A FEELING.', 192, 359);
    screenTexture.needsUpdate = true;
  }
  drawScreen(0);
  room.traverse(object=>{if(object instanceof THREE.Mesh){for(const material of Array.isArray(object.material)?object.material:[object.material]){
    if(material instanceof THREE.MeshStandardMaterial&&material.metalness>.1)material.userData.sunsetProbe=true;
  }}});
  for(const pendant of pendants)pendant.traverse(object=>{object.userData.dynamic=true;});
  if (authoredRoom) room.add(authoredRoom);
  batchStaticSurfaces(room);

  return {
    colliders, door,
    update(time) {
      if (time - lastScreenTime > 0.09) { drawScreen(time); lastScreenTime = time; }
      pendants.forEach((pendant, index) => { pendant.rotation.y = Math.sin(time * 0.15 + index) * 0.12; });
    },
  };
}
