import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { GraphicsSettings } from './performance.ts';
import { WATER_Y } from './town-plan.ts';

/** Objects reflected in the roundabout fountain & park lotus pond share this layer. */
export const TOWN_WATER_LAYER = 3;

export interface TownTimePhase {
  id: 'afternoon' | 'sunset' | 'night';
  clock: string;
  label: string;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color;
  sunIntensity: number;
  hemiSky: THREE.Color;
  hemiGround: THREE.Color;
  hemiIntensity: number;
  zenith: THREE.Color;
  horizon: THREE.Color;
  cloudLight: THREE.Color;
  cloudShade: THREE.Color;
  fogColor: THREE.Color;
  fogStrength: number;
  nightFactor: number;
  stars: number;
  exposure: number;
  bloomBoost: number;
  tint: THREE.Color;
}

export const TOWN_PHASES: readonly TownTimePhase[] = [
  {
    id: 'afternoon',
    clock: '14:40',
    label: '盛夏炽白午后',
    // High crisp south-west summer sun creating dramatic deep cool shadows under arcades
    sunDir: new THREE.Vector3(-0.52, 0.72, 0.46).normalize(),
    sunColor: new THREE.Color('#fff9ea'),
    sunIntensity: 3.35,
    hemiSky: new THREE.Color('#72c8ff'),
    hemiGround: new THREE.Color('#84979c'),
    hemiIntensity: 1.18,
    zenith: new THREE.Color('#0c68cf'),
    horizon: new THREE.Color('#b6ebff'),
    cloudLight: new THREE.Color('#ffffff'),
    cloudShade: new THREE.Color('#86b6db'),
    fogColor: new THREE.Color('#bce6fa'),
    fogStrength: 0.16,
    nightFactor: 0.0,
    stars: 0.0,
    exposure: 1.02,
    bloomBoost: 0.24,
    tint: new THREE.Color('#fffdf8'),
  },
  {
    id: 'sunset',
    clock: '18:20',
    label: '橘子汽水黄昏',
    sunDir: new THREE.Vector3(-0.88, 0.24, -0.41).normalize(),
    sunColor: new THREE.Color('#ffaa5c'),
    sunIntensity: 2.85,
    hemiSky: new THREE.Color('#e089b4'),
    hemiGround: new THREE.Color('#5a4e68'),
    hemiIntensity: 0.92,
    zenith: new THREE.Color('#354896'),
    horizon: new THREE.Color('#ffab78'),
    cloudLight: new THREE.Color('#ffd3a1'),
    cloudShade: new THREE.Color('#7f608f'),
    fogColor: new THREE.Color('#f0ab89'),
    fogStrength: 0.22,
    nightFactor: 0.56,
    stars: 0.12,
    exposure: 0.98,
    bloomBoost: 0.34,
    tint: new THREE.Color('#fff1e4'),
  },
  {
    id: 'night',
    clock: '20:30',
    label: '千禧夏夜华灯',
    sunDir: new THREE.Vector3(0.45, 0.62, -0.64).normalize(),
    sunColor: new THREE.Color('#8db8ff'),
    sunIntensity: 0.78,
    hemiSky: new THREE.Color('#27477a'),
    hemiGround: new THREE.Color('#2d2536'),
    hemiIntensity: 0.68,
    zenith: new THREE.Color('#06112c'),
    horizon: new THREE.Color('#1a3966'),
    cloudLight: new THREE.Color('#375a8a'),
    cloudShade: new THREE.Color('#132240'),
    fogColor: new THREE.Color('#1b3256'),
    fogStrength: 0.26,
    nightFactor: 1.0,
    stars: 1.0,
    exposure: 1.08,
    bloomBoost: 0.44,
    tint: new THREE.Color('#eef5ff'),
  },
];

const FULLSCREEN_VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const makePass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) =>
  new THREE.ShaderMaterial({
    uniforms,
    vertexShader: FULLSCREEN_VS,
    fragmentShader,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    ...extra,
  });

export interface TownStage {
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  skyUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uZenith: { value: THREE.Color };
    uHorizon: { value: THREE.Color };
    uCloudLight: { value: THREE.Color };
    uCloudShade: { value: THREE.Color };
    uStars: { value: number };
  };
  mirrorMap: { value: THREE.Texture };
  mirrorOn: { value: number };
  /** Target phase index: 0 = afternoon, 1 = sunset, 2 = night. */
  readonly phaseIndex: number;
  /** Smoothly interpolated night intensity [0..1]. */
  readonly nightFactor: number;
  /** Continuous hour value for animated Clock Tower hands (14.67 -> 18.33 -> 20.5). */
  readonly clockHours: number;
  readonly phaseLabel: string;
  readonly clockText: string;
  readonly isDaylight: boolean;
  cyclePhase(): TownTimePhase;
  setPhaseImmediate(index: number): void;
  update(time: number, dt: number, onNightChange?: (night: number) => void): void;
  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, graphics: GraphicsSettings): void;
  dispose(): void;
}

/**
 * Bespoke HDR cinematic render pipeline for Room 14 · 千禧十字镇:
 * - Procedural multi-layer towering summer cumulus sky dome (transitions seamlessly to sunset & starry night)
 * - Planar mirror reflection render target shared by the Roundabout Fountain & Park Lotus Pond
 * - Dynamic shadow-map frustum tracking following the player with hysteresis
 * - Screen-space contact ambient occlusion (`corners`) for grounded arcade/street/interior depth
 * - 5-level Kawase HDR diffusion bloom + warm summer halation
 * - Distance aerial scattering + Hable filmic tone mapping + subtle Fuji-style film grain
 */
export function createTownStage(scene: THREE.Scene): TownStage {
  const mobile =
    !!scene.userData.appleMobile ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && /Android/i.test(navigator.userAgent));

  // Lights
  const hemi = new THREE.HemisphereLight('#72c8ff', '#84979c', 1.18);
  const sun = new THREE.DirectionalLight('#fff9ea', 3.35);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 260 });
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.032;
  sun.shadow.radius = 2.6;
  sun.target.position.set(0, 0, -28);
  sun.position.copy(sun.target.position).addScaledVector(TOWN_PHASES[0].sunDir, 135);
  scene.add(hemi, sun, sun.target);

  // Subtle cool sky fill opposite the sun so deep colonnade shadows stay translucent cyan-blue
  const bounce = new THREE.DirectionalLight('#9ad8ff', 0.42);
  bounce.position.set(60, 35, -70);
  scene.add(bounce);

  // Procedural Frutiger-summer towering cumulus sky dome (also mirrored in water!)
  const skyUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: TOWN_PHASES[0].sunDir.clone() },
    uZenith: { value: TOWN_PHASES[0].zenith.clone() },
    uHorizon: { value: TOWN_PHASES[0].horizon.clone() },
    uCloudLight: { value: TOWN_PHASES[0].cloudLight.clone() },
    uCloudShade: { value: TOWN_PHASES[0].cloudShade.clone() },
    uStars: { value: 0 },
  };
  const skyGeo = new THREE.SphereGeometry(520, 48, 28);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vDir;
      void main(){
        vDir = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime, uStars;
      uniform vec3 uSunDir, uZenith, uHorizon, uCloudLight, uCloudShade;
      varying vec3 vDir;

      float hash21(vec2 p){
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float noise(vec2 p){
        vec2 i = floor(p), f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p){
        float v = 0.0, a = 0.52;
        mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
        for(int i = 0; i < 5; i++){
          v += a * noise(p);
          p = rot * p * 2.04 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main(){
        vec3 d = normalize(vDir);
        float elev = max(d.y, 0.0);
        // Luminous sky dome gradient
        float grad = pow(1.0 - elev, 2.35);
        vec3 sky = mix(uZenith, uHorizon, grad);

        // Sun glow & silver-lining Mie halo
        float sunDot = max(dot(d, normalize(uSunDir)), 0.0);
        vec3 sunHue = mix(vec3(1.0, 0.96, 0.84), vec3(1.0, 0.68, 0.36), smoothstep(0.15, 0.6, 1.0 - uSunDir.y));
        sky += sunHue * (0.20 * pow(sunDot, 5.0) + 0.65 * pow(sunDot, 36.0)) * (1.0 - 0.72 * uStars);
        // Solar disc (or subtle moon disc at night)
        vec3 discCol = mix(vec3(3.4, 3.1, 2.6), vec3(1.5, 1.75, 2.2), uStars);
        sky += discCol * smoothstep(0.9992, 0.99975, sunDot);

        // Towering summer cumulus clouds on upper hemisphere
        if(d.y > -0.02){
          vec2 uv = d.xz / (max(d.y, 0.045) + 0.18);
          vec2 drift = vec2(uTime * 0.0085, uTime * 0.0032);
          float base = fbm(uv * 0.78 + drift);
          float billow = fbm(uv * 1.95 - drift * 0.65 + vec2(4.2, 8.7));
          float density = smoothstep(0.42, 0.76, base * 0.72 + billow * 0.42);
          // Fade softly right at the horizon so clouds sit behind distant hills
          float horizFade = smoothstep(-0.01, 0.14, d.y);
          density *= horizFade;

          // Lit top billow vs cool shaded cloud base
          float topLit = smoothstep(0.30, 0.78, billow + 0.25 * sunDot);
          vec3 cloudCol = mix(uCloudShade, uCloudLight, topLit);
          // Warm silver rim around sun
          cloudCol += sunHue * pow(sunDot, 10.0) * (1.0 - density * 0.55) * 0.55 * (1.0 - 0.8 * uStars);
          sky = mix(sky, cloudCol, density * 0.92);
        }

        // Crisp summer stars at night
        if(uStars > 0.01 && d.y > 0.05){
          vec2 sp = floor(d.xz / (d.y + 0.35) * 190.0);
          float st = hash21(sp);
          float twinkle = 0.6 + 0.4 * sin(uTime * 2.4 + st * 90.0);
          float starMask = smoothstep(0.9955, 0.9995, st) * smoothstep(0.05, 0.35, d.y);
          sky += vec3(0.88, 0.94, 1.0) * starMask * twinkle * uStars * 1.4;
        }

        // Below horizon warm/cool bounce so mirror camera never sees black
        if(d.y < 0.0){
          sky = mix(uHorizon, uHorizon * 0.68, clamp(-d.y * 4.0, 0.0, 1.0));
        }

        gl_FragColor = vec4(sky, 1.0);
      }`,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -20;
  skyMesh.layers.enable(TOWN_WATER_LAYER);
  scene.add(skyMesh);

  // Build high-contrast equirectangular IBL texture + PMREM prefilter for real mirror chrome & blue curtain glass!
  const envCanvas = document.createElement('canvas');
  envCanvas.width = 512;
  envCanvas.height = 256;
  const envCtx = envCanvas.getContext('2d')!;
  const envTex = new THREE.CanvasTexture(envCanvas);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.colorSpace = THREE.SRGBColorSpace;
  let pmremTex: THREE.Texture | null = null;
  let envDirty = true;

  function paintEnv(night: number) {
    const g = envCtx.createLinearGradient(0, 0, 0, 256);
    if (night < 0.35) {
      g.addColorStop(0.0, '#0748a8');
      g.addColorStop(0.32, '#248ae6');
      g.addColorStop(0.47, '#c4efff');
      g.addColorStop(0.50, '#ffffff');
      g.addColorStop(0.53, '#3b5768');
      g.addColorStop(0.68, '#4a555e');
      g.addColorStop(1.0, '#2a323a');
    } else if (night < 0.78) {
      g.addColorStop(0.0, '#223278');
      g.addColorStop(0.35, '#a85f91');
      g.addColorStop(0.48, '#ffb27a');
      g.addColorStop(0.51, '#ffe0b2');
      g.addColorStop(0.55, '#47394d');
      g.addColorStop(1.0, '#241e2e');
    } else {
      g.addColorStop(0.0, '#040c24');
      g.addColorStop(0.42, '#142c57');
      g.addColorStop(0.50, '#3a588a');
      g.addColorStop(0.54, '#6e4e38');
      g.addColorStop(1.0, '#121826');
    }
    envCtx.fillStyle = g;
    envCtx.fillRect(0, 0, 512, 256);
    // Crisp high-contrast clouds & bright solar highlight band so chrome curves sparkle dramatically!
    envCtx.fillStyle = night > 0.7 ? 'rgba(255,214,130,0.85)' : 'rgba(255,255,255,0.92)';
    for (const [cx, cy, rx, ry] of [
      [85, 76, 56, 16],
      [230, 58, 72, 20],
      [395, 82, 64, 18],
      [150, 108, 42, 10],
    ]) {
      envCtx.beginPath();
      envCtx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      envCtx.fill();
    }
    // Warm sunlit building silhouettes along horizon band for believable chrome reflections
    envCtx.fillStyle = night > 0.7 ? '#ffd280' : '#d6e3ea';
    for (let i = 0; i < 18; i++) {
      const h = 10 + ((i * 19) % 24);
      envCtx.fillRect(i * 29 + 3, 128 - h * 0.5, 22, h);
    }
    envTex.needsUpdate = true;
    envDirty = true;
  }
  paintEnv(0);
  scene.userData.environmentTexture = envTex;
  scene.environment = envTex;
  scene.environmentIntensity = 1.05;

  // HDR render targets
  const half = THREE.HalfFloatType;
  const frame = new THREE.WebGLRenderTarget(1, 1, {
    type: half,
    samples: mobile ? 0 : 4,
    depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType),
  });
  const mirrored = new THREE.WebGLRenderTarget(1, 1, { type: half });
  const chain = Array.from({ length: 5 }, () => new THREE.WebGLRenderTarget(1, 1, { type: half, depthBuffer: false }));
  const mirrorCam = new THREE.PerspectiveCamera();
  mirrorCam.layers.set(TOWN_WATER_LAYER);
  const quad = new FullScreenQuad();
  const mirrorMap = { value: mirrored.texture };
  const mirrorOn = { value: 1 };

  const downPass = makePass(
    { map: { value: null }, texel: { value: new THREE.Vector2() }, first: { value: 0 } },
    `varying vec2 vUv; uniform sampler2D map; uniform vec2 texel; uniform float first;
     vec3 sampleCol(vec2 o){
       vec3 c = texture2D(map, vUv + o * texel).rgb;
       if(first > 0.5){
         float peak = max(c.r, max(c.g, c.b));
         float gate = smoothstep(0.88, 2.2, peak);
         c = min(c, vec3(12.0)) * gate / (1.0 + peak * 0.14);
       }
       return c;
     }
     void main(){
       vec3 c = sampleCol(vec2(0.0)) * 0.25;
       c += (sampleCol(vec2(1.0,1.0)) + sampleCol(vec2(-1.0,1.0)) + sampleCol(vec2(1.0,-1.0)) + sampleCol(vec2(-1.0,-1.0))) * 0.125;
       c += (sampleCol(vec2(2.0,0.0)) + sampleCol(vec2(-2.0,0.0)) + sampleCol(vec2(0.0,2.0)) + sampleCol(vec2(0.0,-2.0))) * 0.0625;
       gl_FragColor = vec4(c, 1.0);
     }`,
  );

  const upPass = makePass(
    { map: { value: null }, texel: { value: new THREE.Vector2() }, gain: { value: 1 } },
    `varying vec2 vUv; uniform sampler2D map; uniform vec2 texel; uniform float gain;
     void main(){
       vec3 c = texture2D(map, vUv).rgb * 4.0;
       c += (texture2D(map, vUv + texel * vec2(1.,0.)).rgb + texture2D(map, vUv - texel * vec2(1.,0.)).rgb
           + texture2D(map, vUv + texel * vec2(0.,1.)).rgb + texture2D(map, vUv - texel * vec2(0.,1.)).rgb) * 2.0;
       c += texture2D(map, vUv + texel).rgb + texture2D(map, vUv - texel).rgb
          + texture2D(map, vUv + texel * vec2(1.,-1.)).rgb + texture2D(map, vUv - texel * vec2(1.,-1.)).rgb;
       gl_FragColor = vec4(c * gain / 16.0, 1.0);
     }`,
    { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor },
  );

  const clip = new THREE.Vector2();
  const lens = new THREE.Vector2();
  const pixel = new THREE.Vector2();
  const fogColorU = { value: TOWN_PHASES[0].fogColor.clone() };
  const fogStrengthU = { value: TOWN_PHASES[0].fogStrength };
  const exposureU = { value: TOWN_PHASES[0].exposure };
  const bloomU = { value: TOWN_PHASES[0].bloomBoost };
  const tintU = { value: TOWN_PHASES[0].tint.clone() };
  const nightU = { value: 0 };
  const contactU = { value: true };

  const developPass = makePass(
    {
      uFrame: { value: frame.texture },
      uDepth: { value: frame.depthTexture },
      uBloom: { value: chain[0].texture },
      uClip: { value: clip },
      uLens: { value: lens },
      uPixel: { value: pixel },
      uFogColor: fogColorU,
      uFogStrength: fogStrengthU,
      uExposure: exposureU,
      uBloomMix: bloomU,
      uTint: tintU,
      uNight: nightU,
      uTime: skyUniforms.uTime,
      uContact: contactU,
    },
    `varying vec2 vUv;
     uniform sampler2D uFrame, uDepth, uBloom;
     uniform vec2 uClip, uLens, uPixel;
     uniform vec3 uFogColor, uTint;
     uniform float uFogStrength, uExposure, uBloomMix, uNight, uTime;
     uniform bool uContact;

     vec3 posAt(vec2 uv){
       float z = uClip.x / (uClip.y - texture2D(uDepth, uv).r);
       return vec3((uv * 2.0 - 1.0) * uLens, -1.0) * z;
     }
     vec3 dPos(vec3 p, vec2 off){
       vec3 a = posAt(vUv + off) - p, b = p - posAt(vUv - off);
       return abs(a.z) < abs(b.z) ? a : b;
     }
     float contactAO(vec3 p){
       vec3 dx = dPos(p, vec2(uPixel.x, 0.0)), dy = dPos(p, vec2(0.0, uPixel.y));
       vec3 n = normalize(cross(dx, dy));
       float fp = -2.0 * p.z * uPixel.y * uLens.y;
       float radius = clamp(fp * 24.0, 0.055, 0.65);
       float reach = min(radius / max(fp, 0.0001), 28.0);
       vec2 axis = vec2(0.891, 0.454);
       float occ = 0.0;
       for(int i = 0; i < 12; ++i){
         float f = (float(i) + 1.0) / 12.0;
         vec2 off = floor(axis * (1.4 + reach * f * f) + 0.5) * uPixel;
         vec3 d = posAt(vUv + off) - p;
         float r = max(length(d), 0.00001);
         occ += max(dot(d, n) / r - 0.06, 0.0) * (1.0 - smoothstep(0.08 * radius, radius, r));
         axis = mat2(-0.73737, 0.67549, -0.67549, -0.73737) * axis;
       }
       return min(0.48, occ * 0.105);
     }
     vec3 filmic(vec3 x){
       x *= 0.90;
       vec3 a = x * (x * 2.42 + 0.04), b = x * (x * 2.15 + 0.60) + 0.11;
       return clamp(a / b, 0.0, 1.0);
     }
     float grain(vec2 p){
       vec3 a = fract(vec3(p.xyx) * 0.1031);
       a += dot(a, a.yzx + 33.33);
       return fract((a.x + a.y) * a.z);
     }
     void main(){
       vec2 centered = vUv - 0.5;
       float r2 = dot(centered, centered);
       // Very delicate edge chromatic nuance
       vec2 ca = centered * r2 * 0.0034;
       vec3 col = vec3(
         texture2D(uFrame, vUv + ca).r,
         texture2D(uFrame, vUv).g,
         texture2D(uFrame, vUv - ca).b
       );
       vec3 p = posAt(vUv);
       float dist = -p.z;

       // Grounded screen-space contact AO on nearby geometry
       if(uContact && dist < 56.0){
         col *= 1.0 - contactAO(p) * (1.0 - smoothstep(34.0, 56.0, dist));
       }

       // Crisp summer atmospheric aerial haze (skip sky dome beyond 320m)
       if(dist < 320.0){
         float mist = smoothstep(26.0, 185.0, dist) * uFogStrength;
         col = mix(col, uFogColor, mist);
       }

       // HDR diffusion bloom + warm film halation
       vec3 bloom = texture2D(uBloom, vUv).rgb;
       col += bloom * mix(vec3(1.04, 1.01, 0.97), vec3(1.10, 0.96, 0.88), uNight) * uBloomMix;

       col *= uExposure * uTint * (1.0 - r2 * 0.28);
       col = filmic(col);

       // Luminous Fuji Superia summer color touch
       float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
       col = mix(vec3(lum), col, mix(1.10, 1.06, uNight));
       // Slightly cool airy shadows in afternoon, cobalt-indigo lift at night
       col += mix(vec3(0.004, 0.012, 0.022), vec3(0.010, 0.016, 0.032), uNight) * (1.0 - lum) * (1.0 - lum);
       // sRGB transfer
       col = mix(12.92 * col, 1.055 * pow(max(col, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));
       // Subtle photographic grain
       float g = grain(floor(gl_FragCoord.xy) + fract(uTime * 5.7) * vec2(271.0, 193.0)) - 0.5;
       col += g * (0.016 - 0.006 * lum);
       gl_FragColor = vec4(col, 1.0);
     }`,
  );

  let targetIdx = 0;
  let blendPos = 0; // smooth float in [0..2] wrapping cleanly
  let currentNight = 0;
  let lastEnvBucket = 0;
  let lastShadowAngle = -1;
  const lastSize = new THREE.Vector2();
  const drawSize = new THREE.Vector2();
  const pose = new THREE.Matrix4();
  const prevPose = new THREE.Matrix4();
  let mirroredAt = -Infinity;

  const tmpVec = new THREE.Vector3();
  const hoursByPhase = [14 + 40 / 60, 18 + 20 / 60, 20 + 30 / 60];

  function applyBlendedState(pos: number, onNightChange?: (night: number) => void) {
    const p = ((pos % 3) + 3) % 3;
    const i0 = Math.floor(p) % 3;
    const i1 = (i0 + 1) % 3;
    const t = p - Math.floor(p);
    const a = TOWN_PHASES[i0];
    const b = TOWN_PHASES[i1];

    tmpVec.copy(a.sunDir).lerp(b.sunDir, t).normalize();
    skyUniforms.uSunDir.value.copy(tmpVec);
    sun.position.copy(sun.target.position).addScaledVector(tmpVec, 135);
    sun.color.copy(a.sunColor).lerp(b.sunColor, t);
    sun.intensity = THREE.MathUtils.lerp(a.sunIntensity, b.sunIntensity, t);

    hemi.color.copy(a.hemiSky).lerp(b.hemiSky, t);
    hemi.groundColor.copy(a.hemiGround).lerp(b.hemiGround, t);
    hemi.intensity = THREE.MathUtils.lerp(a.hemiIntensity, b.hemiIntensity, t);
    bounce.intensity = THREE.MathUtils.lerp(0.45, 0.14, THREE.MathUtils.lerp(a.nightFactor, b.nightFactor, t));

    skyUniforms.uZenith.value.copy(a.zenith).lerp(b.zenith, t);
    skyUniforms.uHorizon.value.copy(a.horizon).lerp(b.horizon, t);
    skyUniforms.uCloudLight.value.copy(a.cloudLight).lerp(b.cloudLight, t);
    skyUniforms.uCloudShade.value.copy(a.cloudShade).lerp(b.cloudShade, t);
    skyUniforms.uStars.value = THREE.MathUtils.lerp(a.stars, b.stars, t);

    fogColorU.value.copy(a.fogColor).lerp(b.fogColor, t);
    fogStrengthU.value = THREE.MathUtils.lerp(a.fogStrength, b.fogStrength, t);
    exposureU.value = THREE.MathUtils.lerp(a.exposure, b.exposure, t);
    bloomU.value = THREE.MathUtils.lerp(a.bloomBoost, b.bloomBoost, t);
    tintU.value.copy(a.tint).lerp(b.tint, t);

    currentNight = THREE.MathUtils.lerp(a.nightFactor, b.nightFactor, t);
    nightU.value = currentNight;
    scene.environmentIntensity = THREE.MathUtils.lerp(1.08, 0.52, currentNight);

    const bucket = Math.round(currentNight * 4);
    if (bucket !== lastEnvBucket) {
      lastEnvBucket = bucket;
      paintEnv(currentNight);
    }
    onNightChange?.(currentNight);
  }

  function drawPass(renderer: THREE.WebGLRenderer, mat: THREE.Material, target: THREE.WebGLRenderTarget | null) {
    quad.material = mat;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  }

  return {
    sun,
    hemi,
    skyUniforms,
    mirrorMap,
    mirrorOn,
    get phaseIndex() {
      return targetIdx;
    },
    get nightFactor() {
      return currentNight;
    },
    get clockHours() {
      const p = ((blendPos % 3) + 3) % 3;
      const i0 = Math.floor(p) % 3;
      const i1 = (i0 + 1) % 3;
      const t = p - Math.floor(p);
      const h0 = hoursByPhase[i0];
      const h1 = i1 === 0 ? hoursByPhase[0] + 12 : hoursByPhase[i1];
      return THREE.MathUtils.lerp(h0, h1, t) % 24;
    },
    get phaseLabel() {
      return TOWN_PHASES[targetIdx].label;
    },
    get clockText() {
      return TOWN_PHASES[targetIdx].clock;
    },
    get isDaylight() {
      return currentNight < 0.42;
    },
    cyclePhase() {
      targetIdx = (targetIdx + 1) % TOWN_PHASES.length;
      return TOWN_PHASES[targetIdx];
    },
    setPhaseImmediate(index: number) {
      targetIdx = ((index % TOWN_PHASES.length) + TOWN_PHASES.length) % TOWN_PHASES.length;
      blendPos = targetIdx;
      applyBlendedState(blendPos);
    },
    update(time: number, dt: number, onNightChange?: (night: number) => void) {
      skyUniforms.uTime.value = time;
      // Shortest forward wrap on the 3-phase ring so 2 -> 0 moves smoothly
      let delta = targetIdx - blendPos;
      if (delta < -1.5) delta += 3;
      if (delta > 1.5) delta -= 3;
      if (Math.abs(delta) > 0.0005) {
        blendPos = (blendPos + delta * (1 - Math.exp(-2.4 * Math.min(dt, 0.05))) + 3) % 3;
      } else {
        blendPos = targetIdx;
      }
      applyBlendedState(blendPos, onNightChange);
    },
    render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, graphics: GraphicsSettings) {
      // Refresh PMREM cubemap whenever sky mood changes so chrome sculpture & blue glass reflect crisp sky + clouds!
      if (envDirty) {
        envDirty = false;
        const gen = new THREE.PMREMGenerator(renderer);
        const nextPmrem = gen.fromEquirectangular(envTex).texture;
        gen.dispose();
        pmremTex?.dispose();
        pmremTex = nextPmrem;
        scene.environment = pmremTex;
        scene.userData.environmentTexture = pmremTex;
      }

      // Keep crisp shadows centered around player with hysteresis + update during time transitions
      const cx = camera.position.x;
      const cz = camera.position.z;
      const sunAngleKey = Math.round(blendPos * 40);
      if (
        Math.abs(cx - sun.target.position.x) > 18 ||
        Math.abs(cz - sun.target.position.z) > 18 ||
        sunAngleKey !== lastShadowAngle
      ) {
        lastShadowAngle = sunAngleKey;
        sun.target.position.set(12 * Math.round(cx / 12), 0, 12 * Math.round(cz / 12));
        sun.position.copy(sun.target.position).addScaledVector(skyUniforms.uSunDir.value, 135);
        renderer.shadowMap.needsUpdate = true;
      }

      const prevTarget = renderer.getRenderTarget();
      const prevAutoClear = renderer.autoClear;
      renderer.getDrawingBufferSize(drawSize);
      const samples = mobile || drawSize.x * drawSize.y > 4000000 ? 0 : 4;
      if (frame.samples !== samples) {
        frame.dispose();
        frame.samples = samples;
      }
      if (!lastSize.equals(drawSize)) {
        lastSize.copy(drawSize);
        frame.setSize(drawSize.x, drawSize.y);
        let bw = Math.max(2, Math.round(drawSize.x * 0.5));
        let bh = Math.max(2, Math.round(drawSize.y * 0.5));
        for (const rt of chain) {
          rt.setSize(bw, bh);
          bw = Math.max(2, Math.round(bw * 0.5));
          bh = Math.max(2, Math.round(bh * 0.5));
        }
        mirroredAt = -Infinity;
      }

      try {
        camera.updateMatrixWorld();

        // Planar mirror reflection for roundabout fountain + park lotus pond
        const useReflect = graphics.reflection !== 'off';
        mirrorOn.value = useReflect ? 1 : 0;
        if (useReflect) {
          const now = performance.now();
          pose.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
          const scale = graphics.reflection === 'full' ? 0.65 : 0.45;
          const mw = Math.max(2, Math.round(drawSize.x * scale));
          const mh = Math.max(2, Math.round(drawSize.y * scale));
          if (
            !pose.equals(prevPose) ||
            mirrored.width !== mw ||
            now - mirroredAt >= 1000 / Number(graphics.reflectionRate) - 0.75
          ) {
            mirroredAt = now;
            prevPose.copy(pose);
            mirrored.setSize(mw, mh);
            mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
            mirrorCam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
            mirrorCam.position.copy(camera.position);
            mirrorCam.position.y = 2 * WATER_Y - camera.position.y;
            mirrorCam.rotation.set(-camera.rotation.x, camera.rotation.y, -camera.rotation.z, 'YXZ');
            mirrorCam.updateMatrixWorld();
            renderer.setRenderTarget(mirrored);
            renderer.clear();
            renderer.render(scene, mirrorCam);
          }
        }

        // Main HDR scene render
        renderer.setRenderTarget(frame);
        renderer.clear();
        renderer.render(scene, camera);

        // Multi-level Kawase HDR bloom chain
        const wantBloom = graphics.bloom !== 'off';
        if (wantBloom) {
          let src: THREE.Texture = frame.texture;
          let sw = drawSize.x;
          let sh = drawSize.y;
          for (let i = 0; i < chain.length; i++) {
            downPass.uniforms.map.value = src;
            downPass.uniforms.texel.value.set(1 / sw, 1 / sh);
            downPass.uniforms.first.value = i === 0 ? 1 : 0;
            drawPass(renderer, downPass, chain[i]);
            src = chain[i].texture;
            sw = chain[i].width;
            sh = chain[i].height;
          }
          renderer.autoClear = false;
          for (let i = chain.length - 1; i > 0; i--) {
            upPass.uniforms.map.value = chain[i].texture;
            upPass.uniforms.texel.value.set(1 / chain[i].width, 1 / chain[i].height);
            upPass.uniforms.gain.value = 0.78;
            drawPass(renderer, upPass, chain[i - 1]);
          }
          renderer.autoClear = true;
        }

        // Final film develop + SSAO + aerial mist + halation composite
        pixel.set(1 / drawSize.x, 1 / drawSize.y);
        lens.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
        clip.set(
          (camera.near * camera.far) / (camera.far - camera.near),
          camera.far / (camera.far - camera.near),
        );
        contactU.value =
          graphics.shadows !== 'off' && (graphics.shadows === 'live' || (!mobile && graphics.resolution === 'native'));
        const bloomScale = graphics.bloom === 'off' ? 0 : graphics.bloom === 'full' ? 1.15 : 0.78;
        developPass.uniforms.uBloomMix.value = bloomU.value * bloomScale;

        drawPass(renderer, developPass, prevTarget);
      } finally {
        renderer.autoClear = prevAutoClear;
        renderer.setRenderTarget(prevTarget);
      }
    },
    dispose() {
      frame.dispose();
      mirrored.dispose();
      chain.forEach(rt => rt.dispose());
      downPass.dispose();
      upPass.dispose();
      developPass.dispose();
      skyGeo.dispose();
      skyMat.dispose();
      envTex.dispose();
      pmremTex?.dispose();
      quad.dispose();
    },
  };
}
