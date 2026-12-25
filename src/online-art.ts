import * as THREE from 'three';

/** Coloured faces and painted highlights keep their palette in the moonlight.
 * One mesh per moving part or landscape section, including tiny window panes. */
export type Point = [number, number, number];
type Ink = string | THREE.Color;
export const TAU = Math.PI * 2;
export function sequence(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

export class Paint {
  private positions: number[] = [];
  private colors: number[] = [];
  private faces: number[] = [];
  private palette = new Map<string, THREE.Color>();

  color(ink: Ink) {
    if (typeof ink !== 'string') return ink;
    let c = this.palette.get(ink);
    if (!c) { c = new THREE.Color(ink); this.palette.set(ink, c); }
    return c;
  }

  quad(a: Point, b: Point, c: Point, d: Point, ca: Ink, cb = ca, cc = ca, cd = cb) {
    const i = this.positions.length / 3;
    this.positions.push(...a, ...b, ...c, ...d);
    for (const ink of [ca, cb, cc, cd]) {
      const k = this.color(ink);
      this.colors.push(k.r, k.g, k.b);
    }
    this.faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number, face: Ink, top?: Ink, side?: Ink, base?: Ink) {
    const l = x - w/2, r = x + w/2, a = y - h/2, b = y + h/2, n = z + d/2, f = z - d/2;
    const shadow = side ?? this.color(face).clone().multiplyScalar(.54);
    const low = base ?? shadow;
    if (d > 0) {
      this.quad([l,a,n],[l,a,f],[l,b,f],[l,b,n],shadow);
      this.quad([r,a,n],[r,a,f],[r,b,f],[r,b,n],shadow);
      this.quad([l,b,n],[r,b,n],[r,b,f],[l,b,f],top ?? face);
      this.quad([l,a,n],[r,a,n],[r,a,f],[l,a,f],low);
      this.quad([l,a,f],[r,a,f],[r,b,f],[l,b,f],base ?? face,base ?? face,face,face);
    }
    this.quad([l,a,n],[r,a,n],[r,b,n],[l,b,n],base ?? face,base ?? face,face,face);
  }

  /** A shaded lathe. Each row is height, radius, enamel colour. */
  turn(x: number, z: number, bands: [number,number,Ink][], n = 12, aspect = 1, shine = 0) {
    const point = (i: number, j: number): Point => {
      const a = TAU * i / n, [y,r] = bands[j];
      return [x + r*Math.sin(a), y, z + r*aspect*Math.cos(a)];
    };
    for (let i=0; i<n; i++) {
      const a = (i+.5)*TAU/n;
      const light = .54 + .48*Math.max(0, Math.cos(a+.44)) + shine*Math.pow(Math.abs(Math.cos(a+.46)), 20);
      const shades = bands.map(b=>this.color(b[2]).clone().multiplyScalar(light));
      for (let j=1; j<bands.length; j++)
        this.quad(point(i,j-1),point(i+1,j-1),point(i+1,j),point(i,j),shades[j-1],shades[j-1],shades[j],shades[j]);
    }
  }

  ball(x: number, y: number, z: number, w: number, h: number, d: number, color: Ink, n = 9) {
    const rows: [number,number,Ink][] = [];
    for (let j=0; j<=6; j++) {
      const a = j*Math.PI/6;
      rows.push([y-h*Math.cos(a),w*Math.sin(a),this.color(color).clone().multiplyScalar(.74-.37*Math.cos(a))]);
    }
    this.turn(x,z,rows,n,d/w);
  }

  rod(a: Point, b: Point, r: number, color: Ink, n = 6) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const axis = B.clone().sub(A).normalize();
    const u = new THREE.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();
    const v = axis.clone().cross(u);
    const p = (base: THREE.Vector3, i: number): Point => base.clone()
      .addScaledVector(u,r*Math.cos(TAU*i/n)).addScaledVector(v,r*Math.sin(TAU*i/n)).toArray();
    for (let i=0;i<n;i++) {
      const up = Math.cos(TAU*(i+.5)/n)*u.y+Math.sin(TAU*(i+.5)/n)*v.y;
      this.quad(p(A,i),p(A,i+1),p(B,i+1),p(B,i),this.color(color).clone().multiplyScalar(.85+.32*up));
    }
  }

  finish(parent: THREE.Object3D, name: string) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.faces);
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide, toneMapped:false}));
    mesh.name = name;
    parent.add(mesh);
    return mesh;
  }
}

export function texture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D)=>void, smooth = false) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = false;
  t.magFilter = t.minFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  return t;
}

/** Batch small camera-facing accents. Positions are in world units, not screen pixels. */
export class Sparks {
  private dots: number[] = [];
  private attrs: number[] = [];
  add(x: number, y: number, z: number, w: number, h: number, color: string, alpha = 1, phase = -1) {
    this.dots.push(x,y,z);
    const c = new THREE.Color(color);
    this.attrs.push(w,h,c.r,c.g,c.b,alpha,phase);
  }
  finish(parent: THREE.Object3D, name: string, map: THREE.Texture, clock: THREE.IUniform<number>, additive = true) {
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));
    g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('center',new THREE.InstancedBufferAttribute(new Float32Array(this.dots),3));
    const data = new THREE.InstancedInterleavedBuffer(new Float32Array(this.attrs),7);
    g.setAttribute('size',new THREE.InterleavedBufferAttribute(data,2,0));
    g.setAttribute('ink',new THREE.InterleavedBufferAttribute(data,4,2));
    g.setAttribute('phase',new THREE.InterleavedBufferAttribute(data,1,6));
    g.instanceCount = this.dots.length/3;
    const material = new THREE.ShaderMaterial({
      uniforms:{map:{value:map},fade:{value:1},clock},transparent:true,depthWrite:false,
      blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,
      vertexShader:`
        attribute vec3 center; attribute vec2 size; attribute vec4 ink; attribute float phase;
        uniform float clock; varying vec4 shade; varying vec2 tex;
        void main(){
          tex=position.xy+.5;
          vec4 v=modelViewMatrix*vec4(center,1.);
          float pulse=phase<0.?1.:.13+.87*pow(.5+.5*sin(phase+clock*(1.5+fract(phase))),2.);
          v.xy+=position.xy*size*(phase<0.?1.:.65+.35*pulse);
          shade=vec4(ink.rgb,ink.a*pulse);
          gl_Position=projectionMatrix*v;
        }`,
      fragmentShader:`
        uniform sampler2D map;uniform float fade; varying vec4 shade; varying vec2 tex;
        void main(){gl_FragColor=texture2D(map,tex)*shade*vec4(1.,1.,1.,fade);}`
    });
    const mesh = new THREE.Mesh(g,material);
    mesh.name = name; mesh.frustumCulled=false; mesh.renderOrder=2;
    parent.add(mesh);
    return mesh;
  }
}

export function glowMap(star = false) {
  return texture(96,96,c=>{
    const g = c.createRadialGradient(48,48,0,48,48,48);
    for (const [p,a] of [[0,1],[.08,.86],[.19,.5],[.35,.21],[.65,.05],[1,0]])
      g.addColorStop(p,'rgba(255,255,255,'+a+')');
    c.fillStyle=g; c.fillRect(0,0,96,96);
    if(star) {
      c.translate(48,48);
      c.rotate(Math.PI/4);
      for(let i=0;i<8;i++){
        c.fillStyle=i%2?'rgba(255,255,255,.42)':'rgba(255,255,255,.88)';
        c.beginPath();c.moveTo(-3,0);c.lineTo(0,i%2?27:48);c.lineTo(3,0);c.fill();
        c.rotate(Math.PI/4);
      }
    }
  },true);
}

export function pixelIcon(lines: string[], palette: Record<string,string>) {
  return texture(lines[0].length,lines.length,c=>{
    lines.forEach((row,y)=>[...row].forEach((s,x)=>{
      if (palette[s]) { c.fillStyle=palette[s];c.fillRect(x,y,1,1); }
    }));
  });
}
