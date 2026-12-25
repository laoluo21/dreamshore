import * as THREE from 'three';

const tau = Math.PI * 2;
const { sin, cos, abs, exp, PI } = Math;

// Each section is a closed cross-section. The last component of 'skin'
// identifies a patch of skin, so the whole animal fits in one draw call.
type Section = (t: number, angle: number) => [number, number, number, number];
function skinBuilder() {
  const xyz: number[] = [], skin: number[] = [], faces: number[] = [];
  function sweep(rows: number, sides: number, patch: number, section: Section) {
    const offset = xyz.length / 3;
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < sides; j++) {
        const [x, y, z, v] = section(i / rows, j / sides * tau);
        xyz.push(x, y, z);
        skin.push(x, z, v, patch);
        if (i === rows) continue;
        const a = offset + i * sides + j, b = offset + i * sides + (j + 1) % sides;
        faces.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
  }
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setIndex(faces);
    g.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
    g.setAttribute('skin', new THREE.Float32BufferAttribute(skin, 4));
    g.computeVertexNormals();
    return g;
  }
  return { sweep, geometry };
}

const waterVertex = /* glsl */`
  attribute vec4 skin;
  varying vec4 vSkin;
  varying vec3 vN, vEye;
  void main(){
    vSkin = skin;
    vN = normalMatrix * normal;
    vec4 mv = modelViewMatrix * vec4(position, 1.);
    vEye = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const mantaFragment = /* glsl */`
  varying vec4 vSkin;
  varying vec3 vN, vEye;
  uniform float clock;
  float sq(float x){return x*x;}
  float oval(vec2 p, vec2 r){
    vec2 d=p/r;
    return 1.-smoothstep(.65,1.,dot(d,d));
  }
  void main(){
    vec3 N=normalize(vN), V=normalize(vEye);
    if(!gl_FrontFacing) N=-N;
    float x=vSkin.x, s=abs(vSkin.y), side=vSkin.z, zone=vSkin.w;
    float direct=max(dot(N,vec3(-.33,.93,.16)),0.);
    float rim=1.-abs(dot(N,V));
    float ventral=1.-smoothstep(-.45,.08,side);
    float pale=exp(-2.15*s*s) * smoothstep(-.86,-.17,x) * (1.-smoothstep(.27,.69,x));
    vec3 dark=vec3(.002,.018,.078);
    float fold=exp(-sq((s-.255)*9.));
    float bloom=exp(-sq((s-.555)*3.4)-sq((x-.04)*3.));
    vec3 c=mix(vec3(.005,.076,.247),dark,smoothstep(.28,1.22,s));
    c+=vec3(.005,.077,.128)*ventral*(1.-smoothstep(.56,1.16,s));
    c+=vec3(.015,.124,.196)*bloom*ventral;
    c+=vec3(.032,.258,.355)*pale*ventral*pow(max(0.,-N.y),1.45);
    c+=vec3(.026,.13,.19)*exp(-sq((x+.29)*4.))*fold*ventral;
    c*=.92-.41*fold*(1.-smoothstep(-.4,-.1,-x));
    c*=1.-.29*smoothstep(.22,.57,x);
    c*=.77+.21*cos(6.3*x-1.1*s)+direct*.34;
    c*=.54+.46*pow(abs(dot(N,V)),.59);
    float lightStrip=exp(-sq((s-.07)*12.) - sq((x+.11)*2.65));
    c*=vec3(.82,.51,.90);
    c*=.68+.34*smoothstep(-.97,-.51,N.y);
    c+=vec3(.014,.041,.063)*ventral*pow(max(0.,dot(N,normalize(vec3(-.4,-.55,.76)))),22.);
    c+=vec3(.051,.148,.199)*ventral*pow(max(0.,dot(N,normalize(vec3(.12,-.96,.18)))),28.)*exp(-sq(s*3.3));
    c+=vec3(.026,.069,.124)*ventral*pow(1.-abs(dot(N,V)),3.)*exp(-sq(s*2.2));
    c*=1.-.28*exp(-sq((s-.305)*13.)-sq((x-.185)*3.));
    c+=vec3(.012,.041,.075)*exp(-sq((s-.39)*9.)-sq((x+.214)*5.));
    c+=vec3(.056,.264,.299)*lightStrip*ventral;
    c+=vec3(.028,.113,.139)*ventral*pow(abs(N.z),5.)*(1.-smoothstep(.06,.4,s));
    c+=vec3(.019,.066,.109)*exp(-sq((s-.612)*6.) - sq((x+.106)*3.6))*ventral;
    // Irregular ventral markings and the five narrow, swept gill openings.
    vec2 p=vec2(x,s);
    float spots=oval(p-vec2(.20,.252),vec2(.091,.069))
               +oval(p-vec2(.288,.30),vec2(.022,.026))
               +oval(p-vec2(.336,.306),vec2(.018,.021))
               +oval(p-vec2(.245,.34),vec2(.014,.015))
               +oval(p-vec2(-.165,.134),vec2(.025,.015));
    for (int i=0; i<5; i++){
      float k=float(i);
      vec2 q=p-vec2(.394-.054*k,.124-.009*k);
      q.x+=.24*q.y+2.7*q.y*q.y;
      spots+=oval(q,vec2(.007,.051-.004*k))*.44;
    }
    c=mix(c,dark,clamp(spots,0.,1.)*ventral*.65);
    if(zone>.5) {
      if(zone<1.5) c=mix(dark,vec3(.026,.19,.32),smoothstep(-.26,.85,N.y));
      else if(zone<2.5) c=mix(dark,vec3(.012,.116,.305),smoothstep(-.72,.73,N.y));
      else if(zone<3.5) c=vec3(.003,.013,.035)+vec3(.31,.73,1.)*pow(max(dot(N,normalize(vec3(-.32,.5,.8))),0.),28.);
      else if(zone<4.5) c=vec3(.003,.013,.065);
      else c=mix(dark,vec3(.019,.143,.318),direct);
    }
    float bands=sin(x*11.+s*4.-clock*.63)+cos(s*7.+clock*.56);
    c+=vec3(.011,.028,.033)*smoothstep(.8,2.,bands);
    float gloss=pow(max(dot(N,normalize(V+vec3(-.42,1.,.02))),0.),31.);
    c+=vec3(.82,1.11,1.31)*(gloss*.54+pow(rim,3.)*(.028+direct*1.34))*step(zone,2.5);
    if(zone<.5) {
      float trim=1.-smoothstep(.0,.38,abs(side));
      c+=vec3(.56,.86,1.04)*trim*max(0.,N.y+.10);
      c+=vec3(.07,.23,.39)*trim*smoothstep(.12,.55,x);
    }
    if(zone>.5 && zone<2.5) c+=vec3(.84,1.,1.08)*smoothstep(.41,.88,N.y)*.93;
    if(zone>4.5) c+=vec3(.006,.047,.106)*max(N.z,0.);
    c+=vec3(.006,.022,.043)*max(0.,N.z)*(.5+.5*sin(s*25.+x*8.+clock));
    c=mix(c,vec3(.016,.219,.685),smoothstep(9.,23.,length(vEye))*.44);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function manta(clock: THREE.IUniform<number>) {
  const { sweep, geometry } = skinBuilder();
  const rows = 124, sides = 36, radius = 1.33;
  // A thick central disc flows into tapered, lightly cambered hydrofoils.
  sweep(rows, sides, 0, (t, a) => {
    const v = sin((t - .5) * PI), s = abs(v);
    const lead = .62 - .744 * s ** 2.94 + .017 * exp(-((s - .125) ** 2) * 230);
    const chord = (1.31 - .175 * THREE.MathUtils.smoothstep(s, .015, .45)) * (1 - s) ** .79;
    const q = (cos(a) + 1) * .5;
    const thickness = (.053 + .126 * exp(-47 * s * s)) * (1 - s ** 3) ** .74;
    const camber = sin(q * PI) * (.031 + .035 * s) - .035 * (1 - q) ** 2
      + .015 * exp(-((s - .208) ** 2) * 220) * sin(q * PI);
    return [lead - chord * (1 - q), (camber + thickness * sin(a) * (.58 + .69 * q)) * (1 - s ** 5), v * radius, sin(a)];
  });
  const tailStart = (rows + 1) * sides;
  const tailRows = 30, tailSides = 10;
  sweep(tailRows, tailSides, 1, (t, a) => {
    const r = .007 + .038 * t ** 2;
    return [-1.35 + t * .82, .008 + .012 * cos(PI * t) + r * cos(a), -.095 * sin(PI * t) + r * sin(a), t];
  });
  // Rolled cephalic fins, eyes, and two little pelvic lobes behind the wings.
  for (const sign of [-1, 1]) {
    sweep(18, 14, 2, (t, a) => {
      const r = (.109 - .054 * t) * Math.sqrt(1 - t ** 4);
      return [.475 + .301 * t, .01 + .155 * t ** 2.3 + r * .65 * cos(a) + .010 * sin(a) * sign * t, sign * (.159 + .050 * t - .015 * sin(t * PI)) + r * sin(a), t];
    });
    sweep(8, 10, 3, (t, a) => {
      const r = sin(t * PI) * .028;
      return [.517 - .035 * cos(t * PI), -.014 + r * cos(a), sign * .237 + r * sin(a), t];
    });
    sweep(12, 10, 5, (t, a) => {
      const r = .052 * sin(t * PI) ** .72;
      return [-.545 + t * .28, -.048 + .034 * t - .055 * sin(t * PI) + r * .36 * cos(a), sign * (.166 - .075 * t) + r * sin(a), t];
    });
  }
  sweep(12, 14, 4, (t, a) => {
    const z = .17 * (2 * t - 1);
    const r = sin(PI * t) ** .58;
    return [.529 + .036 * r + .056 * r * cos(a), -.147 + .068 * r + .025 * r * sin(a), z, t];
  });
  sweep(18, 12, 5, (t, a) => {
    const r = .099 * t ** .77 * (1 - .29 * t);
    return [-.481 - .205 * t + .102 * sin(t * PI) + r * cos(a), -.455 * (1 - t ** 1.32), .35 * r * sin(a), t];
  });

  const g = geometry();
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { clock }, side: THREE.DoubleSide, vertexShader: waterVertex, fragmentShader: mantaFragment,
  }));
  mesh.name = 'Oceanic manta · cephalic fins, gills and flexible pectoral fins';
  mesh.userData.dynamic = true;
  mesh.frustumCulled = false;
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  const rest = pos.array.slice();
  pos.setUsage(THREE.DynamicDrawUsage);
  (g.getAttribute('normal') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);

  // Integrate changing tangent angles outwards from each shoulder. This
  // conserves the span on the upstroke as well as on the deeper downstroke.
  function stroke(t: number) {
    const phase = 1.016 * t + .24 * sin(.7 * t) + .193;
    for (const sign of [-1, 1]) {
      let y = 0, z = 0;
      for (let ring = 1; ring <= rows / 2; ring++) {
        const start = sin((ring - 1) * PI / rows), end = sin(ring * PI / rows);
        const s = .5 * (start + end), step = radius * (end - start);
        const bend = THREE.MathUtils.smoothstep(s, .115, .48) *
          (.018 + .562 * sin(phase - 1.41 * s + .12 * sign) - .85 * s ** 6);
        const sy = sin(bend), sz = cos(bend);
        y += step * sy;
        z += step * sz;
        const first = (rows / 2 + ring * sign) * sides;
        for (let j = first; j < first + sides; j++) {
          const h = rest[3 * j + 1];
          pos.setY(j, y + sz * h);
          pos.setZ(j, sign * (z - sy * h));
        }
      }
    }
    for (let i = 0; i <= tailRows; i++) {
      const u = 1 - i / tailRows;
      const sway = .34 * u * u * sin(phase - 1.37 * u);
      const lift = .043 * u * sin(phase - 1.35 * u);
      for (let j = tailStart + i * tailSides; j < tailStart + (i + 1) * tailSides; j++) {
        pos.setZ(j, rest[j * 3 + 2] + sway);
        pos.setY(j, rest[j * 3 + 1] + lift);
      }
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
  }
  return { mesh, stroke };
}

function shoals(clock: THREE.IUniform<number>) {
  const { sweep, geometry } = skinBuilder();
  sweep(16, 12, 0, (t, a) => {
    const r = sin(t * PI) ** .72 * (.63 + .54 * t) + .025 * (1 - t);
    return [-.34 + .84 * t, .201 * r * cos(a) + .019 * sin(t * PI), .092 * r * sin(a), t];
  });
  // A forked caudal fin with separate upper and lower lobes.
  sweep(12, 6, 1, (t, a) => {
    const s = 2 * t - 1, r = (1 - s * s) ** .66;
    return [-.364 - .158 * abs(s) ** 1.4 + .068 * r * cos(a), .181 * s, .013 * r * sin(a), t];
  });
  sweep(8, 6, 1, (t, a) => {
    const r = sin(PI * t);
    return [-.174 + .31 * t, .126 + .035 * t + r * (.04 + .044 * cos(a)), r * .009 * sin(a), t];
  });
  for (const sign of [-1, 1]) {
    sweep(6, 6, 2, (t, a) => {
      const r = .034 * sin(t * PI);
      return [.254 + .069 * t, .043 + r * cos(a), sign * .083 + r * .52 * sin(a), t];
    });
    sweep(6, 6, 3, (t, a) => {
      const r = .037 * sin(t * PI);
      return [-.077 + .26 * t, -.099 + .092 * t + r * cos(a), sign * (.126 - .05 * t) + r * .30 * sin(a), t];
    });
  }

  const fishGeometry = geometry();
  // Initial projection, depth, fork length, and intensity of the silver scales.
  const school = [
    [607,638,12.8,46,1], [555,681,12.1,47,1], [520,749,12.4,39,.86],
    [457,690,14.6,27,.81], [492,721,14.0,32,.77], [336,710,14.8,24,.72],
    [332,525,15.3,15,.03], [358,547,14.9,20,.16], [358,558,15.8,13,.01],
    [406,575,15.3,24,.04], [432,598,14.1,23,.30], [465,637,15.4,27,.08],
    [526,684,15.0,26,.06], [544,705,14.7,29,.12], [672,602,15.9,13,.02],
    [81,393,15.3,20,.15], [118,419,15,28,.24], [169,437,14.8,23,.13],
    [187,457,14.6,31,.33], [88,447,14.8,17,.21], [65,465,15.1,19,.19],
    [816,561,14.3,21,.12], [866,546,13.7,25,.23], [891,579,13.5,28,.22],
    [944,600,14.5,27,.25], [967,571,14.8,19,.26], [992,624,14.2,23,.16],
  ];
  fishGeometry.setAttribute('silver', new THREE.InstancedBufferAttribute(new Float32Array(school.map(f => f[4])), 1));
  const fish = new THREE.InstancedMesh(fishGeometry, new THREE.ShaderMaterial({
    uniforms: { clock }, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      attribute vec4 skin;
      attribute float silver;
      varying vec3 vN, vEye;
      varying vec4 vSkin;
      varying float shine;
      uniform float clock;
      void main(){
        vec3 p=position;
        float flex=max(0.,.19-p.x);
        float phase=clock*(5.8+fract(float(gl_InstanceID)*.456)*3.7)+float(gl_InstanceID)*2.4;
        p.z+=flex*flex*.28*sin(phase+p.x*6.);
        vN=normalMatrix*mat3(instanceMatrix)*normal;
        vSkin=vec4(p.x,p.y,p.z,skin.w);
        shine=silver;
        vec4 mv=modelViewMatrix*instanceMatrix*vec4(p,1.);
        vEye=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader: /* glsl */`
      varying vec3 vN, vEye;
      varying vec4 vSkin;
      varying float shine;
      void main(){
        vec3 N=normalize(vN), V=normalize(vEye);
        float belly=1.-smoothstep(-.13,.04,vSkin.y);
        float edge=1.-abs(dot(N,V));
        float stripe=1.-smoothstep(.004,.025,abs(vSkin.y+.022-.052*vSkin.x));
        vec3 blue=vec3(.010,.083,.231)+vec3(.012,.079,.142)*belly;
        vec3 silver=vec3(.025,.163,.246)+vec3(.125,.253,.258)*belly;
        silver+=vec3(.76,.96,.88)*(smoothstep(.048,.35,edge)+.16*stripe+.37*pow(abs(N.y),6.));
        if (vSkin.w>.5) silver=vec3(.38,.69,.58)*(.72+.28*abs(N.y));
        if (vSkin.w>1.5) silver=vec3(.007,.025,.045)+vec3(.57,.78,.76)*pow(abs(N.y),5.);
        if (vSkin.w>2.5) silver=vec3(.025,.17,.26)+vec3(.13,.25,.33)*edge;
        vec3 c=mix(blue,silver,shine);
        c=mix(c,vec3(.005,.228,.601),smoothstep(10.,22.,length(vEye))*.57);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }), school.length);
  fish.name = 'Lagoon shoals · silver jacks and blue reef fish';
  fish.frustumCulled = false;
  fish.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pose = new THREE.Object3D();
  function swim(t: number) {
    school.forEach(([u, v, depth, size], i) => {
      const main = i < 3, sign = main || i >= 21 ? -1 : 1;
      const speed = main ? .103 : .044 + .003 * sin(i * 25.6);
      const a = t * speed, offset = .16 * sin(i * 33.2);
      const rx = main ? 3.86 : 2.73, rz = main ? 1.19 : 1.55;
      pose.position.set(
        (u - 448) * depth / 1430 + sign * rx * (sin(a + offset) - sin(offset)),
        (700 - v) * depth / 1430 + .177 * (cos(.31 * t + i * .59 + 1.) - cos(i * .59 + 1.)) + .035 * sin(t * 1.14 + i),
        -depth + rz * (cos(a + offset) - cos(offset)),
      );
      const yaw = Math.atan2(rz * sin(a + offset), sign * rx * cos(a + offset));
      pose.rotation.set(.12 * sin(t * .62 + i), yaw, .14 * sin(t * .42 + i) - (i < 6 ? 0 : .13), 'YZX');
      pose.scale.setScalar(size * depth / 1430);
      pose.updateMatrix();
      fish.setMatrixAt(i, pose.matrix);
    });
    fish.instanceMatrix.needsUpdate = true;
  }
  return { fish, swim };
}

/** Parent space is the view from the bed, with the front window at z=-5.4. */
export function createLagoonLife(parent: THREE.Group, clock: THREE.IUniform<number>): (t: number) => void {
  const { mesh, stroke } = manta(clock);
  const { fish, swim } = shoals(clock);
  parent.add(mesh, fish);
  const route = new THREE.CatmullRomCurve3([
    [.808,1.56,-10.60], [1.95,1.68,-10.13], [3.10,1.44,-10.64], [3.15,1.38,-12.04],
    [1.99,1.59,-12.78], [.51,1.73,-12.95], [-1.01,1.59,-12.85], [-2.24,1.39,-12.36],
    [-2.67,1.38,-11.17], [-2.16,1.52,-10.15], [-1.14,1.59,-10.38], [-.09,1.65,-11.23],
  ].map(p => new THREE.Vector3(...p)), true);
  const tangent = new THREE.Vector3();
  const update = (t: number) => {
    const u = THREE.MathUtils.euclideanModulo(t, 72) / 72;
    route.getPoint(u, mesh.position);
    route.getTangent(u, tangent);
    const yaw = Math.atan2(-tangent.z, tangent.x);
    const roll = -.438 * cos(yaw) - .084 * sin(.44 * t) + .064 * sin(t * 1.12);
    mesh.position.y += .047 * sin(t * 1.13);
    mesh.rotation.set(roll, yaw - .274 * cos(.39 * t), -.102 + .015 * sin(t * 1.13) + tangent.y * .45, 'YZX');
    stroke(t);
    swim(t);
  };
  update(0);
  return update;
}
