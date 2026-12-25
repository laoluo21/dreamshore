import * as THREE from 'three';

const { sin, cos, PI } = Math;
const tau = PI * 2;
const vector = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Point = THREE.Vector3;

/** Living ledges between the observation glass and the distant reef.
 * All colonies share a single surface, including the leaves moved by the current. */
export function createNearReef(parent: THREE.Group, clock: THREE.IUniform<number>): void {
  let state = 146183;
  const random = () => (state = Math.imul(state, 1664525) + 1013904223 >>> 0) / 4294967296;
  const range = (lo: number, hi: number) => lo + (hi - lo) * random();
  const xyz: number[] = [], traits: number[] = [], faces: number[] = [];
  function vertex(p: Point, kind: number, tone: number, tip: number, drift = 0) {
    xyz.push(p.x, p.y, p.z);
    traits.push(kind, tone, tip, drift);
  }
  function bridge(start: number, count: number, closed = true) {
    for (let i = 0; i < count - (closed ? 0 : 1); i++) {
      const a = start + i, b = start + (i + 1) % count;
      faces.push(a, a + count, b, b, a + count, b + count);
    }
  }
  // Tapered limestone branches. Each new branch can grow around an arbitrary axis.
  function segment(a: Point, b: Point, r0: number, r1: number, tone: number, base: number, tip: number) {
    const forward = b.clone().sub(a).normalize();
    const x = vector(0,0,1).cross(forward).normalize();
    const y = x.clone().cross(forward);
    const first = xyz.length / 3, sides = 4;
    for (let j = 0; j < 2; j++) {
      for (let k = 0; k < sides; k++) {
        const angle = tau * k / sides;
        const r = j ? r1 : r0;
        vertex((j ? b : a).clone().addScaledVector(x, r * cos(angle)).addScaledVector(y, r * sin(angle)), 2, tone, j ? tip : base);
      }
    }
    bridge(first, sides);
    if (tip > .82) {
      const end = first + sides;
      for (let k = 1; k < sides - 1; k++) faces.push(end, end + k + 1, end + k);
    }
  }
  function staghorn(root: Point, scale: number, tone: number) {
    const shoots = 5 + Math.floor(random() * 5);
    for (let i = 0; i < shoots; i++) {
      const angle = i * 2.4 + random() * .55;
      const length = scale * range(.5, 1.24);
      const elbow = root.clone().addScaledVector(vector(.49 * cos(angle), range(.34,.73), .49 * sin(angle)), length);
      segment(root, elbow, .082 * scale, .057 * scale, tone, .02, .45);
      for (let j = 0; j < 3; j++) {
        const a = angle + range(-1.7,1.7), h = length * range(.25,.68);
        const start = root.clone().lerp(elbow, j === 2 ? 1 : range(.53,.94));
        const end = start.clone().addScaledVector(vector(.61 * cos(a), range(.38,.99), .61 * sin(a)), h);
        segment(start, end, .061 * scale, .024 * scale, tone, .37, range(.82,1));
        if (random() < .33) {
          const fork = start.clone().lerp(end,.5);
          segment(fork, fork.clone().addScaledVector(vector(-.17*cos(a),.41,-.17*sin(a)),h),
            .042 * scale, .018 * scale, tone, .54, .99);
        }
      }
    }
  }
  // Offset, fluted calices growing out from the same part of the cliff.
  function plates(center: Point, size: number, tone: number) {
    const n = 19, layers = 3 + Math.floor(random() * 4);
    const tilt = range(-.3,.14);
    for (let layer = 0; layer < layers; layer++) {
      const a = 2.4 * layer;
      const c = center.clone().addScaledVector(vector(.45*cos(a), layer * .17, .44 * sin(a)), size);
      const radius = size * range(.51,1.03) * (1.05 - .46 * layer / layers);
      const width = range(.65,1), roll = range(-.34,.35);
      for (const r of [.025,.65,.935,1]) {
        const first = xyz.length / 3;
        for (let j = 0; j < n; j++) {
          const angle = tau * j / n;
          const flutes = .074 * sin(angle*5 + a) + .039 * cos(angle * 8 + 1.4 * a) + .09 * sin(angle*3);
          const x = r * cos(angle) * (1 + flutes), z = r * sin(angle) * width * (1 + flutes);
          const y = .24 * r*r + roll*x + tilt*z + flutes * r - (r === 1 ? .031 : 0);
          vertex(c.clone().addScaledVector(vector(x,y,z), radius), 3, tone, r);
        }
        if (r > .03) bridge(first - n, n);
      }
    }
  }
  function grass(center: Point, height: number, count: number) {
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39 + range(-.4,.4), h = height * range(.47,1.1);
      const lean = range(.24,.91), curl = range(.17,.38), tone = random();
      const a = center.clone().addScaledVector(vector(cos(angle),0,sin(angle)),height * random() * .121);
      for (let j = 0; j <= 10; j++) {
        const t = j / 10, first = xyz.length / 3;
        const lateral = t*t*lean + .046*sin(t*6.2);
        const x = lateral * cos(angle) - .25*t*t;
        const z = lateral * sin(angle);
        const y = t - curl * t*t*t*lean*1.9;
        const mid = a.clone().addScaledVector(vector(x,y,z),h);
        const w = h*(.011 + .038*sin(PI*t)) * (1 - t**5);
        for (let k = -1; k <= 1; k++) {
          const p = mid.clone().addScaledVector(vector(sin(angle+t), .33*lean, -cos(angle+t)),w*k);
          if (!k) p.y += .43*w;
          vertex(p,4,tone,t+.08*(1-Math.abs(k)), h*t*t);
        }
        if (j) bridge(first-3,3,false);
      }
    }
  }
  // Ridged, weathered masses with semi-independent strata. The same displacement
  // function also places the satellite colonies directly on the rock surface.
  function outcrop(center: Point, radii: Point, steps: number, tone: number, kind: number) {
    const seed = random() * tau;
    const shear = range(-.31,.26), lean = range(-.25,.25);
    function surface(az: number, elevation: number) {
      const x = cos(az)*cos(elevation), y = sin(elevation), z = sin(az)*cos(elevation);
      const ridges = .142*sin(3.6*x + seed + 1.7*z)*cos(4.3*z - 2.6*y)
        + .109*sin(6.5*z + 4.9*y - seed)*cos(6.1*x + 3.2*y)
        + .067*sin(14*x + 9.7*z + seed)*sin(12*y - 4*x)
        + .048*sin(21*z - 12.7*y - seed)*cos(19*x + 3.4*z);
      const r = 1 + ridges;
      const p = vector(x*r + shear*y, y*r + lean*x, z*r).multiply(radii).add(center);
      return { p, ridges };
    }
    const n = 2 * steps;
    for (let i = 0; i <= steps; i++) {
      const first = xyz.length / 3;
      for (let j = 0; j < n; j++) {
        const elev = (i / steps - .5) * PI;
        const { p, ridges } = surface(tau * j / n, elev);
        vertex(p, kind, tone, .51 + 1.31 * ridges + .27*sin(elev));
      }
      if (i) bridge(first - n,n);
    }
    return surface;
  }

  // Landmarks on the reference lens. Their metric depths differ so that
  // the sides of the shelves become visible from the desk and the bed.
  const at = (u: number, v: number, d: number) => vector((u-448)*d/1430, (700-v)*d/1430, -d);
  const supports: THREE.Mesh[] = [];
  const limestone = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  function shelf(u: number, v: number, d: number, width: number, height: number, depth: number, growth: number) {
    const startVertex = xyz.length / 3, startFace = faces.length;
    const unit = d / 1430;
    const radius = vector(width * unit, height * unit, depth);
    const top = outcrop(at(u,v,d),radius, growth > 0 ? 13 : 9,random(),0);
    for (let i = 0; i < growth; i++) {
      const az = range(-.29,3.4), elev = range(-.72,1.41);
      const p = top(az,elev).p;
      const r = Math.min(.182,unit * Math.min(width,height) * range(.119,.38));
      const tone = random();
      const dome = outcrop(p,vector(r,r*range(.62,1.36),r*range(.66,1.13)),5,tone,1);
      if (i % 4 === 0) {
        const crown = dome(az,1.14).p;
        if (i % 8) staghorn(crown,r * range(.62,1.4),tone);
        else plates(crown,r * range(.72,1.56),tone);
      }
    }
    // Separate bounds keep the one-time planting raycasts local to each shelf.
    const part = new THREE.BufferGeometry();
    part.setAttribute('position',new THREE.Float32BufferAttribute(xyz.slice(startVertex*3),3));
    part.setIndex(faces.slice(startFace).map(i => i-startVertex));
    part.computeBoundingBox();
    supports.push(new THREE.Mesh(part, limestone));
  }
  // The near wall, an overhanging spur, then the low, receding sill.
  shelf(178,797,11.36,165,243,1.12,9);
  shelf(209,654,10.45,109,137,.87,14);
  shelf(272,624,10.56,53,61,.54,11);
  shelf(301,683,10.06,76,56,.71,16);
  shelf(352,679,10.45,43,37,.48,10);
  shelf(288,780,9.91,84,105,.77,12);
  shelf(361,805,10.15,55,57,.49,10);
  shelf(398,897,9.87,72,61,.53,9);
  shelf(466,842,11.42,48,46,.56,10);
  shelf(505,936,10.51,136,95,.8,9);
  shelf(791,771,11.09,89,125,.98,14);
  shelf(733,766,10.87,56,70,.62,9);
  shelf(677,814,10.34,60,82,.56,9);
  shelf(622,899,10.54,72,90,.74,9);
  shelf(911,724,11.71,125,162,1.12,10);
  // Lower buttresses keep the reef grounded when standing by the glass.
  shelf(158,1049,11.62,236,223,1.53,0);
  shelf(463,1108,10.79,188,168,.99,0);
  shelf(740,1052,10.87,189,189,1.12,0);

  // Project the gardens to the existing limestone first. This keeps the
  // roots seated when looking back along a ledge from another window.
  const ray = new THREE.Raycaster();
  function anchor(u: number, v: number, d: number) {
    for (const drop of [0,6,14,26,41,58,78,108]) {
      ray.set(vector(0,0,0),at(u,v+drop,d).normalize());
      const hit = ray.intersectObjects(supports,false)[0];
      if (hit) return hit.point;
    }
    return at(u,v,d);
  }
  for (const [u,v,d,r] of [
    [287,594,10.33,19],[297,636,9.85,20],[323,636,9.91,14],[346,638,10.31,20],
    [374,655,10.1,14],[383,668,10.3,12],[386,761,10.2,13],[414,778,10.14,15],
    [450,820,11.1,27],[479,807,11.22,24],[493,824,11.1,26],[650,746,10.21,19],
    [702,724,10.57,15],[726,704,10.81,21],[747,680,10.92,20],[765,672,10.9,21],
  ]) staghorn(anchor(u,v,d), r*d/1430, random());
  for (const [u,v,d,r] of [
    [274,609,10.33,21],[308,650,9.68,19],[347,707,9.95,17],[394,774,9.92,16],
    [373,864,9.60,25],[457,853,11.13,16],[661,769,10.08,22],[702,732,10.26,23],
    [746,687,10.45,19],[775,662,10.97,27],[813,655,10.86,31],
  ]) plates(anchor(u,v,d), r*d/1430, random());
  grass(anchor(686,750,10.43),.69,14);
  grass(anchor(722,719,10.7),.57,12);
  grass(anchor(739,683,10.9),.46,8);
  grass(anchor(360,657,10.18),.29,9);
  grass(anchor(463,821,10.91),.375,11);
  grass(anchor(648,780,10.17),.377,8);

  // Rounded colonial heads form tiny irregular, sunlit rims along the
  // brows of the larger ledges. Keep their shallow undercuts in shadow.
  for (const [u,v,d,r] of [
    [265,541,10.7,18],[277,557,10.65,17],[292,565,10.5,17],[308,582,10.4,21],
    [328,606,10.3,16],[277,635,9.9,31],[304,630,10.2,28],[325,633,10.3,23],
    [342,635,10.2,20],[369,652,10.4,17],[386,664,10.4,15],[392,674,10.4,11],
    [362,704,10.3,18],[383,748,10.1,25],[404,769,10.2,17],[385,816,10.2,34],
    [468,803,11.2,18],[451,814,11.3,22],[438,831,11.1,23],[486,807,11.3,23],
    [492,837,11.2,33],[516,870,10.5,25],[732,694,10.7,21],[750,671,10.7,19],
    [710,726,10.4,18],[695,728,10.5,22],[672,765,10.3,19],[666,782,10.5,23],
  ]) {
    const root = anchor(u,v,d);
    const size = r * d / 1430;
    const hue = random();
    const base = outcrop(root,vector(size,.71*size,.82*size),6,hue,1);
    for (let k = 0; k < 7; k++) {
      const a = k*2.4, p = base(a,range(.18,1.39)).p;
      const radius = size*range(.2,.47);
      outcrop(p,vector(radius,radius*range(.72,1.03),radius),radius < .054 ? 3 : 4,hue,1);
      if (k === 3 && r > 18) staghorn(p,radius * 1.7,hue);
    }
  }
  // Fans on the outer slopes read in profile at the desk and through the
  // side glass. Their anchor points sit below the crest of the centre view.
  for (const [u,v,r] of [
    [188,534,21],[207,534,28],[232,549,19],[250,559,25],[263,565,24],
    [286,586,18],[310,600,18],[346,663,17],[361,668,22],[383,672,15],
    [302,706,21],[324,729,29],[382,758,20],[387,801,19],[364,826,27],
    [428,853,21],[460,820,21],[466,855,22],[478,824,25],[500,846,23],
    [652,784,19],[664,754,18],[687,725,22],[737,674,21],[764,668,23],
    [780,656,23],[798,698,23],[810,682,18],[836,681,23],[856,709,24],
  ]) {
    const home = anchor(u,v,10.5);
    staghorn(home,r*.0074,range(.12,.9));
  }
  supports.forEach(mesh => mesh.geometry.dispose());
  limestone.dispose();

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(xyz,3));
  geometry.setAttribute('traits', new THREE.Float32BufferAttribute(traits,4));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const reef = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { clock },
    vertexShader: /* glsl */`
      uniform float clock;
      attribute vec4 traits;
      varying vec3 P,N,habitat;
      varying float depth;
      void main(){
        P=position;
        P.x+=traits.w*(.057*sin(1.26*clock+position.y*5.+position.z*3.)+.025*cos(clock+position.x*3.2));
        P.z+=traits.w*.032*cos(.86*clock+position.y*4.1);
        N=normal;
        habitat=traits.xyz;
        vec4 mv=modelViewMatrix*vec4(P,1.);
        depth=length(mv.xyz);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float clock;
      varying vec3 P,N,habitat;
      varying float depth;
      float hash(vec3 p) {
        p=fract(p*.1031);
        p+=dot(p,p.zyx+31.32);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec3 p) {
        vec3 k=floor(p),q=fract(p);
        q=q*q*(3.-2.*q);
        return mix(mix(mix(hash(k),hash(k+vec3(1,0,0)),q.x),mix(hash(k+vec3(0,1,0)),hash(k+vec3(1,1,0)),q.x),q.y),
                   mix(mix(hash(k+vec3(0,0,1)),hash(k+vec3(1,0,1)),q.x),mix(hash(k+vec3(0,1,1)),hash(k+vec3(1,1,1)),q.x),q.y),q.z);
      }
      void main(){
        float kind=habitat.x,tone=habitat.y,tip=clamp(habitat.z,0.,1.);
        vec3 n=normalize(N);
        float mottling=noise(P*11.),grain=noise(P*65.);
        float roughness=noise(P*31.);
        float lum=dot(n,normalize(vec3(.25,1.,.16)));
        float up=clamp(lum+.65*(roughness-.5)+.37*(grain-.5),0.,1.);
        float lit=pow(up,2.02);
        float t=.38*clock;
        vec2 uv=(P.xz+.33*P.y)*11.;
        float wave=sin(uv.x+t+1.3*sin(uv.y*1.2+t))+cos(uv.y+t*.7+sin(uv.x*.8-t));
        float caustic=smoothstep(.76,1.,1.-abs(wave)*.84);
        float sun=.37+.69*mottling+caustic*.52;
        vec3 shade=vec3(.002,.021,.088);
        vec3 c=shade+vec3(.005,.042,.068)*(.27+.66*roughness)*(.4+tip);
        vec3 pale=vec3(.48,.76,.66);
        if(kind<1.5) {
          float polyp=kind*mix(.42,1.,tone);
          c+=vec3(.008,.036,.052)*tip*(.3+grain);
          c+=mix(vec3(.071,.216,.224),pale,polyp*.69)*sun*lit*(.52+tip);
          c+=vec3(.096,.067,.178)*pow(tone,6.)*kind*roughness;
          c+=vec3(.35,.57,.48)*smoothstep(.58,.98,up)*smoothstep(.49,.67,mottling)*grain;
          c+=vec3(.36,.49,.47)*smoothstep(.75,.99,up)*tip*kind*(.4+caustic);
          c*=.78+.18*max(n.x,0.)+.41*smoothstep(-.38,.73,n.y);
        }else if(kind<2.5) {
          c+=mix(vec3(.03,.13,.17),vec3(.13,.20,.13),tone)*(.16+tip)*(.61+up*.46);
          c+=mix(vec3(.40,.70,.74),vec3(.88,.86,.58),tone)*sun*pow(tip,1.77)*(.95+1.03*up);
        }else if(kind<3.5) {
          float rim=smoothstep(.76,1.,tip);
          c+=mix(vec3(.074,.117,.329),vec3(.095,.245,.195),tone)*(.38+.51*mottling+.46*abs(lum));
          c+=mix(vec3(.46,.77,.84),vec3(.76,.82,.53),tone)*rim*sun*(.48+.43*abs(lum));
        }else{
          c+=mix(vec3(.017,.139,.161),vec3(.094,.171,.081),tone)*tip*(.74+.31*grain);
          c+=vec3(.43,.79,.36)*abs(lum)*sun*pow(tip,2.);
        }
        c*=.84+.29*grain;
        c=mix(c,vec3(.004,.182,.584),.118+.22*smoothstep(7.,14.,depth));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  reef.name = '近景珊瑚礁 · 石灰岩断崖、鹿角珊瑚与流动海草';
  parent.add(reef);
}
