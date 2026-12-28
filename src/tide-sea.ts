import * as THREE from 'three';

/** The long swell is geometry. Shorter waves ride on it in the material coordinates of the
 * swell so that the streaks of spindrift bunch up and stretch out again over the crests. */
const LEVEL = -185;
const SUN = 1;
const COUNT = 16;

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/** A tile of wind sea. The radial spectrum falls off as k^-4, with a cut-off at the
 * long end, which is already modelled by the trochoids. We don't need an FFT at
 * render time – several scales of this tile travel at different phase velocities. */
function seaSpectrum() {
  const n = 256, m = n * n, rand = random(718);
  const real = new Float64Array(m), imag = new Float64Array(m);
  for (let j = 0; j < n; j++) {
    const ky = j < n/2 ? j : j - n;
    for (let i = 0; i < n; i++) {
      const kx = i < n/2 ? i : i - n;
      const k2 = kx*kx + ky*ky;
      if (k2 < 8 || k2 > 108*108) continue;
      const dir = kx*kx/k2, k = j*n + i;
      const a = Math.sqrt(-2*Math.log(rand() + 1e-10)) * Math.exp(-52/k2 - k2/5800)
              / k2 * (.18 + dir*dir);
      const phase = rand() * Math.PI * 2;
      real[k] = a*Math.cos(phase);
      imag[k] = a*Math.sin(phase);
    }
  }
  // Two separable inverse transforms. The real part alone gives a real, periodic
  // surface, so there's no need to allocate a second, Hermitian copy of the grid.
  for (const stride of [1, n]) for (let line = 0; line < n; line++) {
    const base = line * (n / stride);
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        const a = base + i*stride, b = base + j*stride;
        const r = real[b], t = imag[b];
        real[b] = real[a]; imag[b] = imag[a]; real[a] = r; imag[a] = t;
      }
    }
    for (let len = 2; len <= n; len *= 2) {
      const c = Math.cos(Math.PI*2/len), s = Math.sin(Math.PI*2/len);
      for (let j = 0; j < n; j += len) {
        let x = 1, y = 0;
        for (let k = j; k < j + len/2; k++) {
          const a = base + k*stride, b = a + stride*len/2;
          const r = x*real[b] - y*imag[b], t = x*imag[b] + y*real[b];
          real[b] = real[a]-r; imag[b] = imag[a]-t;
          real[a] += r; imag[a] += t;
          const xx = x*c - y*s; y = x*s + y*c; x = xx;
        }
      }
    }
  }

  const rms = (a: Float64Array) => Math.sqrt(a.reduce((s, v) => s + v*v, 0)/a.length);
  const dx = new Float64Array(m), dz = new Float64Array(m), lap = new Float64Array(m);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j*n + i, west = real[j*n + ((i-1)&(n-1))], east = real[j*n + ((i+1)&(n-1))];
    const south = real[(k+n)&(m-1)], north = real[(k-n)&(m-1)];
    dx[k] = (east-west)/2; dz[k] = (south-north)/2;
    lap[k] = 4*real[k] - (north+east+south+west);
  }
  const data = new Uint8Array(m*4);
  const scales = [rms(real), rms(dx), rms(dx), rms(lap)];
  for (const [i, channel] of [real, dx, dz, lap].entries()) {
    for (let j = 0; j < m; j++) {
      data[j*4+i] = Math.max(0, Math.min(255, Math.round(128 + channel[j]*34/scales[i])));
    }
  }
  const texture = new THREE.DataTexture(data, n, n);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** Increasing spacing at grazing angles. The final few rings dissolve into the horizon,
 * where the water shares the sky's exact colour and can safely pass the far plane. */
function oceanGrid(phone: boolean) {
  const around = phone ? 336 : 608, rows = phone ? 116 : 186;
  const points = new Float32Array((rows+1)*around*3);
  const indices = (points.length/3 < 65536 ? new Uint16Array(rows*around*6) : new Uint32Array(rows*around*6));
  let k = 0;
  for (let j = 0; j <= rows; j++) {
    const t = j/rows;
    const r = 278*Math.sinh(3.08*t) + 39000*Math.pow(t, 29);
    for (let i = 0; i < around; i++) {
      const a = i/around * Math.PI*2, id = j*around+i;
      points[3*id] = r*Math.cos(a);
      points[3*id + 1] = LEVEL + 195*Math.pow(t, 60);
      points[3*id + 2] = r*Math.sin(a);
      if (j === rows) continue;
      const next = j*around + (i+1)%around;
      indices[k++] = id; indices[k++] = next; indices[k++] = id+around;
      indices[k++] = next; indices[k++] = next+around; indices[k++] = id+around;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(points, 3));
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  return g;
}

function waveTrains() {
  const rand = random(112315), waves = [], phase = [], lee = [];
  for (let i = 0; i < COUNT; i++) {
    const f = (i+rand())/COUNT;
    const length = 317 * Math.pow(61/317, f);
    const k = Math.PI*2 / length, a = (rand()+rand()-1)*(.68 + .43*f);
    const slope = (.054 + .030*Math.sin(f*Math.PI)) * (.72 + .5*rand());
    waves.push(new THREE.Vector4(k*Math.cos(a), k*Math.sin(a), slope/k, Math.sqrt(k*9.81)));
    phase.push(rand()*Math.PI*2);
    // Phase at two points upwind of this vertex, used to carry spray off the crest.
    const d = k*Math.cos(a);
    lee.push(new THREE.Vector4(Math.cos(8*d), -Math.sin(8*d), Math.cos(20*d), -Math.sin(20*d)));
  }
  return {waves, phase, lee};
}

const shared = /* glsl */`
  uniform float uTime;
  uniform sampler2D uSea;
  const vec2 SUN = vec2(${Math.sin(SUN).toFixed(7)}, ${(-Math.cos(SUN)).toFixed(7)});
  const mat2 WIND = mat2(SUN, vec2(-SUN.y, SUN.x));
  // The square root of wavelength controls the relative speed of the short waves.
  vec2 breakers(vec2 p) { return (p + vec2(6.5, .44)*uTime) / 416.; }
  vec4 decodeSea(vec4 q) { return q*7.5 - 3.764706; }
`;

const vertex = /* glsl */`
  ${shared}
  uniform vec4 uTrain[${COUNT}];
  uniform vec4 uLee[${COUNT}];
  uniform float uPhase[${COUNT}];
  out vec3 vPoint;
  out vec2 vRest;
  out vec4 vSwell;
  out vec2 vLee;
  void main() {
    vec2 p = position.xz * WIND;
    float range = length(p);
    float roll = 1. - smoothstep(1100., 3800., range);
    vec2 shift = vec2(0.), slope = vec2(0.);
    float height = 0., squeeze = 0.;
    vec2 lee = vec2(0.);
    for (int i = 0; i < ${COUNT}; ++i) {
      vec4 w = uTrain[i];
      float a = dot(p,w.xy) + w.w*uTime + uPhase[i];
      float s = w.z*sin(a), c = w.z*cos(a);
      float k = length(w.xy);
      height += c;
      slope -= w.xy*s;
      shift -= 1.12*w.xy*(s/k);
      squeeze += k*c;
      lee += k * (uLee[i].xz*c + uLee[i].yw*s);
    }
    vec4 chop = decodeSea(textureLod(uSea, breakers(p), 1.6));
    height += chop.r * .84 * (1.-smoothstep(500., 1350., range));
    vPoint = position + vec3(0., height*roll, 0.);
    vPoint.xz += WIND*shift*roll;
    vRest = p;
    vSwell = vec4(slope, height, squeeze) * roll;
    vLee = lee*roll;
    gl_Position = projectionMatrix*viewMatrix*vec4(vPoint,1.);
    // Leave enough depth separation from the sky even at MSAA sample positions.
    gl_Position.z = min(gl_Position.z, .999996*gl_Position.w);
  }
`;

const fragment = /* glsl */`
  ${shared}
  in vec3 vPoint;
  in vec2 vRest;
  in vec4 vSwell;
  in vec2 vLee;
  layout(location=0) out vec4 outColour;
  vec4 wave(vec2 p) { return decodeSea(texture(uSea,p)); }
  float sq(float f) { return f*f; }

  void main() {
    vec3 delta = cameraPosition - vPoint;
    float dist = length(delta);
    vec3 V = delta/dist;
    vec2 look = -normalize(V.xz+vec2(.00001));
    float sunward = max(dot(look, SUN),0.);
    vec2 p = vRest;
    vec4 a = wave(breakers(p));
    vec4 b = wave((p + vec2(3.43,-.91)*uTime)/117. + .21);
    vec4 c = wave((p + vec2(1.95,.73)*uTime)/34. + .63 + a.yz*.009);
    vec4 f = wave((p + vec2(1.15,-.31)*uTime)/11.8 + b.yz*.024);
    // Beyond the resolved mesh, read progressively longer bands of the same
    // spectrum. Without them the silver horizon would broaden into a flat strip.
    float offshore = smoothstep(1200.,3250.,dist);
    float radius = max(1.,length(p));
    vec2 farPoint = p * (1. + log(max(1.,radius/1100.))) * min(1.,1100./radius);
    vec4 farSea = wave((farPoint + vec2(9.2,1.4)*uTime)/1860.);
    float squeeze = vSwell.w + .06*a.x + .028*b.x + .12*offshore*farSea.r;
    float ridge = smoothstep(-.23,.35,squeeze);
    vec2 slope = vSwell.xy + farSea.yz * (.162*offshore);
    slope += (a.yz*.073 + b.yz*.045 + c.yz*.03 + f.yz*.017) * (.8+.38*ridge);
    slope.x /= max(.38, 1.-squeeze);
    slope = WIND*slope;
    vec3 N = normalize(vec3(-slope.x, 1., -slope.y));
    vec3 R = reflect(-V, N);
    float facing = clamp(dot(N,V),0.,1.);
    float fresnel = .045 + .955*pow(1.-facing, 3.35);

    // A low streak of white cloud above very dark, deep water. The sky immediately
    // beneath that streak is luminous enough to catch on the back of every roller.
    vec3 sea = mix(vec3(.002,.009,.017),vec3(.015,.09,.138),.21+.79*ridge);
    float silver = exp(-sq((R.y-.043)/.243));
    vec3 reflection = mix(vec3(.041,.125,.195), vec3(.64,.776,.836), silver*(1.-.30*offshore));
    vec3 colour = mix(sea, reflection, .08+.83*fresnel);
    colour += vec3(.018,.031,.035) * ridge * smoothstep(-.08,.12,-dot(N.xz,SUN));

    // Specular reflection of the light beyond the fog. Roughness parallel to the
    // incoming swell is much higher than across it, stretching the sun into a path.
    float x = dot(R.xz, WIND[1]);
    float az = smoothstep(.38,.95,sunward);
    float sheen = exp(-sq(x/(.125+.153*V.y)) - sq((R.y-.053)/.38)) * az;
    float aureole = exp(-sq(dot(look,WIND[1])/.245)-sq((R.y-.053)/.41))*az;
    float glint = exp(-sq(x/.057)-sq((R.y-.055)/.094))*az;
    float shadow = smoothstep(-6.,2.,vSwell.z);
    colour *= mix(vec3(.5,.74,.81),vec3(1.),shadow);
    colour += vec3(1.0,.785,.60)*(1.03*sheen + .68*glint + .27*aureole)*(.55+.45*fresnel);

    // Whitecaps begin where the long swell compresses. Moving streaks of foam
    // catch on short waves, leaving lace in the trough as the crest moves on.
    vec2 trail = p*vec2(1.,.49) + vec2(3.9,-.43)*uTime;
    float lace = wave(trail/83. + .048*a.yz + .018*b.yz).x;
    float foam = smoothstep(.225,.67,squeeze + .073*a.x + .062*b.x + .045*c.x + .027*lace);
    float spray = smoothstep(.075,.43,squeeze + .052*a.x + .043*lace);
    float cap = smoothstep(.3,1.45, b.w*.26 + c.w*.13 + f.x*.14 + .46*lace + .39*a.x);
    float froth = foam*(.41+.24*cap) + .16*spray + .11*cap;
    vec3 white = mix(vec3(.24,.37,.49),vec3(.77,.835,.84),.4+.60*ridge);
    white += vec3(.22,.145,.09)*sunward*sunward;
    colour = mix(colour, white, min(.97,froth));
    // Wind peels a fine veil from the crests. Two upstream samples give it
    // depth, and its own wind speed lets it shear free of the breaking water.
    vec2 gust = p*vec2(.38,1.45) + vec2(6.7,-1.1)*uTime;
    float streamers = wave(gust/228. + .008*a.yz).r;
    float torn = .55 + .15*streamers + .04*lace + .068*a.r;
    float veil = .42*smoothstep(.035,.34,vLee.x*.85+squeeze*.35+.033*a.r)
               + .31*smoothstep(.052,.32,vLee.y*.67+vLee.x*.39);
    float spume = max(0.,.68*veil*torn + .031*spray);
    vec3 salt = vec3(.81,.882,.93) + vec3(.18,.079,.026)*sunward;
    colour = mix(colour,salt,min(.78,spume));
    // Down the face of the nearest swell the sky is eclipsed by the city.
    float lee = (1.-smoothstep(245.,495.,dist))*(1.-smoothstep(75.,301.,vPoint.x));
    colour *= mix(vec3(1.),vec3(.29,.46,.55),lee);
    colour *= .67+.33*smoothstep(225.,475.,dist);

    // The upper sky and sea have the same limiting radiance, even at the far clip.
    float haze = 1.-exp(-max(dist-320.,0.)*.000143);
    float sunFog = exp(-sq(dot(look,WIND[1])/.133))*az;
    vec3 fog = vec3(.7454,.8632,.9216) + vec3(.46,.25,.12)*sunFog;
    colour = mix(colour,fog,max(haze,smoothstep(9500.,29700.,dist)));
    outColour = vec4(colour,1.);
  }
`;

export function createTideSea(scene: THREE.Scene, phone: boolean) {
  const {waves, phase, lee} = waveTrains();
  const texture = seaSpectrum();
  const time = {value: 0};
  const material = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, vertexShader: vertex, fragmentShader: fragment,
    uniforms: {uTime: time, uSea: {value: texture}, uTrain: {value: waves}, uPhase: {value: phase}, uLee: {value: lee}},
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(oceanGrid(phone), material);
  mesh.name = 'tide-sea';
  mesh.frustumCulled = false;
  scene.add(mesh);
  return {
    update(t: number) { time.value = t; },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      material.dispose();
      texture.dispose();
    },
  };
}
