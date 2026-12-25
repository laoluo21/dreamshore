import { createInlandCity } from './sunset-inland.ts';
import { createHorizon } from './sunset-horizon.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SUNSET_DIRECTION } from './sunset-weather.ts';
import { PLAYER_FERRY_ROUTE, passengerFerryState } from './sunset-ferry.ts';
import { createBayReflection } from './bay-reflection.ts';
import { BAY_LANDS, createReferenceBay } from './reference-bay.ts';
import { createPassingBoats } from './passing-boats.ts';
import { createSunsetCity } from './sunset-city.ts';
import { createCityTraffic } from './sunset-city-traffic.ts';
import { createPublicSpaces } from './sunset-public-spaces.ts';
import { createWalkablePort } from './sunset-port.ts';
import { createMetropolis } from './sunset-metropolis.ts';
import { createCityAir } from './sunset-city-air.ts';

/** The bay is real geometry, so the view continues to work when walking to the window. */
export function createExterior(scene: THREE.Scene, authored?: { group: THREE.Group; update: (time:number)=>void }) {
  const world = new THREE.Group();
  world.name = 'Dreamshore · sunset bay';
  scene.add(world);
  // A higher vantage exposes the layered estuary below the window.
  world.position.y=-6.5;

  let seed = 71337;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
  const range = (a: number, b: number) => a + random() * (b - a);

  const waterUniforms = {
    uTime: { value: 0 },
    uShores:{value:BAY_LANDS.map(l=>new THREE.Vector4(l.x,l.z,l.rx,l.rz))},
    uShorePhase:{value:new Float32Array(BAY_LANDS.map(l=>l.phase))},
    uShoreErosion:{value:new Float32Array(BAY_LANDS.map(l=>l.erosion))},
    uSun: { value: SUNSET_DIRECTION },
    uFerryTrail: { value: Array.from({length: 4}, () => new THREE.Vector2()) },
    uTowers: { value: Array.from({ length: 18 }, () => new THREE.Vector4(0, -300, 0, 0)) },
    uTowerBases: { value: new Float32Array(18) },
  };
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(20000, 20000, 180, 180),
    new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      depthWrite: true,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vWorld;
        void main() {
          vec3 p = position;
          p.z += sin(p.x * .17 + uTime * .38) * .035
               + sin(p.y * .11 - uTime * .28 + p.x * .05) * .045;
          vec4 world = modelMatrix * vec4(p, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSun;
        uniform vec2 uFerryTrail[4];
        uniform vec4 uTowers[18];
        uniform float uTowerBases[18];
        uniform vec4 uShores[${BAY_LANDS.length}];
        uniform float uShorePhase[${BAY_LANDS.length}];
        uniform float uShoreErosion[${BAY_LANDS.length}];
        varying vec3 vWorld;

        float hash(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float noise(vec2 p) {
          vec2 i = floor(p), f = fract(p);
          f = f * f * (3. - 2. * f);
          return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
                     mix(hash(i + vec2(0., 1.)), hash(i + 1.), f.x), f.y);
        }
        float wave(vec2 p) {
          float t = uTime;
          return sin(p.x * .23 + p.y * .57 + t * .46) * .28
               + sin(p.x * .81 - p.y * .27 - t * .38) * .19
               + sin(p.x * 1.73 + p.y * .61 + t * .7) * .08
               + noise(p * .82 + vec2(t * .02, -t * .05)) * .25;
        }
        float shore(vec2 p, vec2 center, vec2 radii) {
          float edge = length((p - center) / radii);
          return (1. - smoothstep(1.0, 1.48, edge)) * smoothstep(.82, 1.02, edge);
        }
        void main() {
          vec2 p = vWorld.xz;
          vec3 viewDir = normalize(cameraPosition - vWorld);
          float distanceToCamera = length(cameraPosition.xz - p);
          // Shallow sandy fringes and intermittent wavelets follow the actual island contours.
          float shallows=0.,foam=0.,shelter=0.;
          for(int i=0;i<${BAY_LANDS.length};i++){
            vec2 q=(p-uShores[i].xy)/uShores[i].zw;
            // The small islands cast a tapered wind shadow to the east.
            vec2 lee=(q-vec2(1.05,.22))*vec2(.78,1.6);
            shelter=max(shelter,1.-smoothstep(.2,1.22,dot(lee,lee)));
            float a=atan(q.y,q.x),phase=uShorePhase[i];
            float edge=1.+.13*sin(a*3.+phase)+.07*sin(a*5.-phase)+.025*cos(a*9.+phase);
            edge+=uShoreErosion[i]*(.032*sin(a*11.+phase*2.)+.018*cos(a*17.-phase)-.065*pow(.5+.5*cos(a*4.+phase),8.));
            float r=length(q)/edge;
            float fringe=mix(.12,.055+.05*noise(p*.31),uShoreErosion[i]);
            float band=smoothstep(.99,1.012,r)*(1.-smoothstep(1.018,1.+fringe,r));
            shallows=max(shallows,band);
            float wash=pow(.5+.5*sin((r-1.)*100.-uTime*.65+a*2.+noise(p*.23)*4.),12.)*smoothstep(.28,.65,noise(p*.37));
            foam=max(foam,band*wash);
          }
          float detail = mix(1., .22, smoothstep(80., 650., distanceToCamera));
          float exposure=1.-.78*shelter;
          // Three recent segments of the actual ferry track survive turns and time skips.
          float wake=0.;
          if (distance(p,uFerryTrail[0])<68.) {
            for (int j=0;j<3;j++) {
              vec2 travel=uFerryTrail[j+1]-uFerryTrail[j];
              float lengthSq=dot(travel,travel);
              float t=clamp(dot(p-uFerryTrail[j],travel)/max(.001,lengthSq),0.,1.);
              float age=(float(j)+t)/3.;
              float lateral=distance(p,uFerryTrail[j]+travel*t);
              float width=2.5+age*4.;
              wake=max(wake,(1.-smoothstep(width*.68,width,lateral))*(1.-smoothstep(.45,1.,age))*smoothstep(.04,3.,lengthSq));
            }
          }
          float e = .35;
          float dx = wave(p + vec2(e, 0.)) - wave(p - vec2(e, 0.));
          float dz = wave(p + vec2(0., e)) - wave(p - vec2(0., e));
          dx*=exposure;
          dz=dz*exposure+.15*exposure*sin(p.y*.92+p.x*.14-uTime*.65);
          dx+=wake*.44*sin(p.y*2.2-uTime*1.6);
          vec3 n = normalize(vec3(-dx * .24 * detail, 1., -dz * .3 * detail));
          float fresnel = pow(1. - max(dot(n, viewDir), 0.), 3.);
          float horizon = smoothstep(20., 600., distanceToCamera);
          float ripples = wave(p) * .5 + .5;
          vec3 deep = vec3(.075, .065, .21);
          vec3 rose = vec3(.66, .16, .32);
          vec3 reflectedSky = mix(vec3(.25, .09, .34), vec3(.92, .29, .19), horizon);
          vec3 color = mix(deep, reflectedSky, .52 + fresnel * .43);
          color = mix(color, rose, .12 + ripples * .08);
          // Layered rosy sky reflected in calm horizontal water: broad colour
          // modulation comes before fine ripples, keeping the bay luminous at room scale.
          float broadCloud = noise(vec2(p.x * .021, p.y * .047 + uTime * .003));
          color += vec3(.28, .095, .075) * smoothstep(.32, .8, broadCloud) * .38;
          vec3 reflected = reflect(-viewDir, normalize(vec3(n.x * .22, 1., n.z * .22)));
          float cityMask = 0.;
          float cityWindow = 0.;
          for (int i = 0; i < 18; i++) {
            vec4 tower = uTowers[i];
            float rayT = (tower.y - p.y) / min(reflected.z, -.001);
            vec2 hit = vec2(p.x, vWorld.y) + reflected.xy * rayT;
            float acrossTower = abs(hit.x - tower.x);
            float height = hit.y - uTowerBases[i];
            float edge = 1. - smoothstep(tower.z * .45, tower.z * .67 + .3, acrossTower);
            float withinHeight = smoothstep(-.6, 1., height) * (1. - smoothstep(tower.w - 1.8, tower.w + 1., height));
            float valid = step(.01, rayT) * step(.01, tower.w) * step(reflected.z, -.001);
            float silhouette = edge * withinHeight * valid;
            cityMask = max(cityMask, silhouette);
            // Window shimmer only exists inside a projected tower. Most water
            // fragments miss every tower, so skip costly trigonometry there.
            if (silhouette > .001) {
              float windows = pow(.5 + .5 * sin(height * 3.5), 14.) * pow(.5 + .5 * sin(hit.x * 4.8), 9.);
              cityWindow = max(cityWindow, windows * silhouette);
            }
          }
          float fragmented = .58 + .42 * sin(p.y * 2.7 + ripples * 6.);
          color = mix(color, vec3(.12, .095, .22), cityMask * (.33 + .2 * fragmented));
          color += vec3(.61, .25, .085) * cityWindow * .42;

          // A long broken ribbon points toward the same sun as the sky.
          vec2 sunDirection = normalize(uSun.xz);
          vec2 toFragment = p - cameraPosition.xz;
          float along = max(dot(toFragment, sunDirection), 1.);
          float across = abs(toFragment.x * sunDirection.y - toFragment.y * sunDirection.x);
          float reflectionWidth = .95 + along * .057;
          float ribbon = exp(-pow(across / reflectionWidth, 2.) * 1.8);
          float ribbonCore = exp(-pow(across / (reflectionWidth * .31), 2.));
          float footprint=max(fwidth(p.y)*2.5,.001);
          vec2 sparkleUV=p*vec2(.9,3.8)+vec2(uTime*.06,-uTime*.14);
          sparkleUV.x+=noise(p*.17)*2.;
          float patches=noise(sparkleUV)*.7+noise(sparkleUV*2.13)*.3;
          float bands=mix(smoothstep(.48,.79,patches),.25,smoothstep(.8,3.,footprint));
          float broken = mix(.09, 1., bands) * (.62 + noise(p * vec2(2., .6)) * .38);
          float reflection = ribbon * broken * (1.-wake*.88) * smoothstep(2., 25., along);
          reflection *= 1. - smoothstep(700., 1200., along);
          color += vec3(3.4, 1.35, .22) * reflection * 1.12;
          color += vec3(2.2, 1.32, .39) * ribbonCore * bands * .65 * (1.-wake*.90);

          vec3 lightDir = normalize(uSun);
          vec3 halfDir = normalize(lightDir + viewDir);
          float glint = pow(max(dot(n, halfDir), 0.), 250.);
          color += vec3(1.4, .8, .32) * glint * .2;
          float smallCrests = pow(max(0., sin(p.x * .85 + p.y * 1.9 + uTime * .4)), 15.)*(1.-smoothstep(.4,2.,fwidth(p.x*.85+p.y*1.9)));
          color += vec3(.15, .14, .24) * smallCrests * .16 * fresnel * (1.-smoothstep(50.,260.,distanceToCamera));
          color = mix(color, vec3(.72, .30, .26), smoothstep(500., 1500., distanceToCamera) * .65);
          float bottomGrain=noise(p*.8)*.5+noise(p*2.7)*.5;
          vec3 shallowColor=mix(vec3(.16,.25,.22),vec3(.38,.33,.23),bottomGrain);
          color=mix(color,shallowColor,shallows*.62);
          color+=vec3(.55,.39,.24)*foam*.24;
          color=mix(color,vec3(.20,.17,.28),wake*.29);
          gl_FragColor = vec4(color, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -12, -690);
  water.frustumCulled = false;
  water.name = 'Bay surface · golden ripples and projected skyline';
  water.renderOrder = 0;
  world.add(createBayReflection(water,world));

  // Palm fronds are curved feather leaves, not billboard cards.
  const trunkParts: THREE.BufferGeometry[] = [];
  const leafPositions: number[] = [];
  const leafColors: number[] = [];
  const stemParts: THREE.BufferGeometry[] = [];
  const brown = new THREE.MeshStandardMaterial({ color: 0x756454, roughness: .91 });
  const frondTime = { value: 0 };
  const leavesMaterial = new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: .73, metalness: .02,
    emissive: 0x172519, emissiveIntensity: .16,
  });
  // A continuous displacement field keeps trunks, stems and crowns connected.
  for (const material of [brown, leavesMaterial]) {
    material.onBeforeCompile = shader => {
      shader.uniforms.uFrondTime = frondTime;
      shader.vertexShader = 'uniform float uFrondTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        float heightWeight=pow(clamp((position.y+11.6)/17.,0.,1.3),1.65);
        float gust=sin(uFrondTime*.7+position.x*.045+position.z*.028)
                  +.32*sin(uFrondTime*1.13+position.z*.065);
        transformed.x+=gust*heightWeight*.72;
        transformed.z+=sin(uFrondTime*.57+position.x*.04)*heightWeight*.24;
        transformed.y+=sin(uFrondTime*.84+position.z*.06)*heightWeight*.095;
      `);
    };
    material.customProgramCacheKey=()=> 'sunset-strong-breeze-v1';
  }

  function triangle(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, color: THREE.Color) {
    leafPositions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (let k = 0; k < 3; k++) leafColors.push(color.r, color.g, color.b);
  }

  function palm(x: number, z: number, height: number, lean: number, detailed = false, floorY = -11.25) {
    const heading = range(-Math.PI, Math.PI);
    const leanDirection = new THREE.Vector3(Math.cos(heading), 0, Math.sin(heading));
    const origin = new THREE.Vector3(x, floorY, z);
    const crown = origin.clone().addScaledVector(leanDirection, lean).add(new THREE.Vector3(0, height, 0));
    const trunkCurve = new THREE.CatmullRomCurve3([
      origin,
      origin.clone().add(new THREE.Vector3(0, height * .3, 0)).addScaledVector(leanDirection, lean * .13),
      origin.clone().add(new THREE.Vector3(0, height * .7, 0)).addScaledVector(leanDirection, lean * .5),
      crown,
    ]);
    const radius = detailed ? .28 : Math.max(.08, height * .027);
    const trunk = new THREE.TubeGeometry(trunkCurve, detailed ? 18 : 8, radius, detailed ? 8 : 5, false);
    // Taper the upper trunk subtly by pulling vertices toward its centreline.
    const trunkPosition = trunk.getAttribute('position');
    for (let i = 0; i < trunkPosition.count; i++) {
      const y = trunkPosition.getY(i);
      const t = THREE.MathUtils.clamp((y - floorY) / height, 0, 1);
      const center = trunkCurve.getPoint(t);
      trunkPosition.setX(i, center.x + (trunkPosition.getX(i) - center.x) * (1 - t * .32));
      trunkPosition.setZ(i, center.z + (trunkPosition.getZ(i) - center.z) * (1 - t * .32));
    }
    trunk.computeVertexNormals();
    trunkParts.push(trunk);

    const count = detailed ? 19 : 11;
    const phase = random() * Math.PI * 2;
    for (let f = 0; f < count; f++) {
      const angle = f / count * Math.PI * 2 + phase + range(-.2, .2);
      const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle));
      const side = new THREE.Vector3(-dir.z, 0, dir.x);
      const length = (detailed ? range(3.7, 5.9) : height * range(.38, .51));
      const rise = (f < count * .68 ? range(.8, 1.8) : range(.08, .5)) * length / 4;
      const droop = (f < count * .68 ? range(1.1, 2.1) : range(2.3, 3.6)) * length / 4;
      const root = crown.clone().add(new THREE.Vector3(0, range(-.1, .25), 0));
      const point = (t: number) => root.clone().addScaledVector(dir, length * t)
        .add(new THREE.Vector3(0, Math.sin(t * Math.PI * .85) * rise - t * t * droop, 0));

      if (detailed) {
        const stemCurve = new THREE.CatmullRomCurve3(Array.from({ length: 8 }, (_, i) => point(i / 7)));
        stemParts.push(new THREE.TubeGeometry(stemCurve, 10, .017, 3, false));
      }
      const pairs = detailed ? 30 : 14;
      const leafColor = new THREE.Color().setHSL(range(.27, .34), range(.28, .43), range(.20, .30));
      for (let i = 0; i < pairs; i++) {
        const t = .045 + i / pairs * .92;
        const attached = point(t);
        const fanWidth = length * .245 * Math.pow(Math.sin(t * Math.PI), .68) * (1 - t * .24);
        for (const sign of [-1, 1]) {
          const tip = attached.clone().addScaledVector(side, fanWidth * sign)
            .addScaledVector(dir, length * .12).add(new THREE.Vector3(0, -fanWidth * .64, 0));
          const bladeDir = tip.clone().sub(attached).normalize();
          const cross = new THREE.Vector3().crossVectors(bladeDir, new THREE.Vector3(0, 1, 0)).normalize();
          // Drooping, twisted featherlets show a leaf face from the room instead of
          // the thin edge of a horizontal triangle. Each has a folded midrib.
          cross.applyAxisAngle(bladeDir, sign * (.55 + t * .35));
          const width = length * (detailed ? .021 : .036);
          const segments = 4;
          const tint = leafColor.clone().multiplyScalar(range(.86, 1.13));
          if (!detailed) {
            const center = attached.clone().lerp(tip, .43).add(new THREE.Vector3(0, fanWidth * .1, 0));
            const left = center.clone().addScaledVector(cross, width);
            const right = center.clone().addScaledVector(cross, -width);
            triangle(attached, left, right, tint); triangle(left, tip, right, tint);
            continue;
          }
          for (let segment = 0; segment < segments; segment++) {
            const pointOnBlade = (u: number, edge: number) => {
              const v = attached.clone().lerp(tip, u);
              v.y += Math.sin(u * Math.PI) * fanWidth * .14;
              const taper = Math.pow(Math.sin(u * Math.PI), .67);
              v.addScaledVector(cross, width * taper * edge);
              if (edge === 0) v.y += width * taper * .4;
              return v;
            };
            const u = segment / segments, v = (segment + 1) / segments;
            for (const edge of [-1, 1]) {
              const a = pointOnBlade(u, 0), b = pointOnBlade(u, edge);
              const c = pointOnBlade(v, edge), d = pointOnBlade(v, 0);
              triangle(a, b, c, tint); triangle(a, c, d, tint);
            }
          }
        }
      }
    }
  }

  const bay = createReferenceBay(world, palm, !!authored);
  bay.towers.slice(0, 18).forEach((tower, i) => {
    waterUniforms.uTowers.value[i].set(tower.x, tower.z + tower.depth * .5, tower.width, tower.height);
    waterUniforms.uTowerBases.value[i] = tower.base + world.position.y;
  });

  const trunks = mergeGeometries(trunkParts, false);
  if (trunks) { const mesh=new THREE.Mesh(trunks,brown);mesh.userData.dynamic=true;world.add(mesh); }
  trunkParts.forEach(g => g.dispose());
  const stems = stemParts.length ? mergeGeometries(stemParts, false) : null;
  if (stems) { const mesh=new THREE.Mesh(stems,brown);mesh.userData.dynamic=true;world.add(mesh); }
  stemParts.forEach(g => g.dispose());
  const foliageGeometry = new THREE.BufferGeometry();
  foliageGeometry.setAttribute('position', new THREE.Float32BufferAttribute(leafPositions, 3));
  foliageGeometry.setAttribute('color', new THREE.Float32BufferAttribute(leafColors, 3));
  foliageGeometry.computeVertexNormals();
  const foliage = new THREE.Mesh(foliageGeometry, leavesMaterial);
  foliage.name = 'Curved palm feathers'; foliage.userData.dynamic=true;
  foliage.geometry.computeBoundingSphere(); foliage.geometry.boundingSphere!.radius+=1.5;
  world.add(foliage);

  if(authored)world.add(authored.group);
  const traffic = createPassingBoats(world, random);
  const city = createSunsetCity(world);
  const cityTraffic = createCityTraffic(world);
  const cityAir = createCityAir(world);
  const horizon=createHorizon(world);
  const metropolis = createMetropolis(world);
  createInlandCity(world);
  createWalkablePort(world);
  const publicSpaces=createPublicSpaces(world);
  const ferryPoint = new THREE.Vector3();
  const ferryHeading = new THREE.Vector3();
  return {
    cityTraffic,
    cityAir,
    update(time: number) {
      waterUniforms.uTime.value = time;
      waterUniforms.uFerryTrail.value.forEach((point, i) => {
        const state = passengerFerryState(time - i * 3);
        PLAYER_FERRY_ROUTE.getPointAt(state.progress, ferryPoint);
        PLAYER_FERRY_ROUTE.getTangentAt(state.progress, ferryHeading);
        const sternOffset = THREE.MathUtils.smoothstep(Math.min(state.progress,1-state.progress),0,.035)*5.5;
        ferryPoint.addScaledVector(ferryHeading, state.returning ? sternOffset : -sternOffset);
        point.set(ferryPoint.x, ferryPoint.z);
      });
      frondTime.value = time;
      traffic.update(time);
      city.update(time);
      metropolis.update(time);
      horizon.update(time);
      publicSpaces.update(time);
      cityTraffic.update(time);
      cityAir.update(time);
      authored?.update(time);
    },
  };
}
