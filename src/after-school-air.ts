import * as THREE from 'three';
import { schoolRandom } from './school-details.ts';

// The broad shadow is cached by the renderer. A much finer translucent leaf
// layer moves over the pavement without invalidating that shadow every frame.
export function summerAir(scene:THREE.Scene){
  const rand=schoolRandom(172946);
  const breeze={value:0};
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d')!;
  g.fillStyle='#969696';g.fillRect(0,0,512,512);
  // Each bough has its own orientation. A softly feathered edge keeps the
  // leaves from looking like a second layer of hard shadow on the ground.
  for(let i=0;i<106;i++){
    const x=rand()*512,y=rand()*512,a=rand()*Math.PI*2;
    for(let j=0;j<27;j++){
      const angle=a+rand()*2-1,d=rand()*58,u=x+Math.sin(angle)*d,v=y+Math.cos(angle)*d;
      const w=4+rand()*8,h=w*(.33+.33*rand());
      g.fillStyle=j%4===1?'#fff5d398':j%3===0?'#08090994':'#302d285b';
      g.beginPath();g.ellipse(u,v,w,h,angle+rand()-.5,0,Math.PI*2);g.fill();
    }
  }
  const canopy=new THREE.CanvasTexture(c);canopy.anisotropy=4;
  const patches=[
    // x, height, z, span along street, span from tree to eave
    ...[-35,-20,-13,14,23,33,44].map(x=>[x,.012,4.26,8.6,3.62]),
    ...[-29,-17,-7,10.5,16,26,37].map(x=>[x,.013,18.27,8.1,2.91]),
    ...[-5,-12,-19,-26,-33].flatMap(z=>[[-.26,.014,z,6.9,8.3],[10.61,.014,z-1,6.93,7.84]]),
    ...[-41,-46,-51,-56,-61].map(z=>[16.75,.019,z,7.2,6.6]),
    ...[2,12,23,35,51,63].map(x=>[x,.016,-120.38,9.55,3.18]),
    ...[111,119,126,134,142].map(x=>[x,.015,-146.6,8.61,4.4]),
    [2.54,.013,31.56,2.58,8.9],[-2.9,.014,35.12,1.93,7.91],
  ];
  const coords:number[]=[],uv:number[]=[],state:number[]=[],indices:number[]=[];
  for(const [x,y,z,w,d] of patches){
    const seed=rand()*6.28,k=coords.length/3;
    for(const [a,b] of [[0,0],[0,1],[1,1],[1,0]]){
      coords.push(x+(a-.5)*w,y,z+(b-.5)*d);uv.push(a,b);state.push(seed);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('phase',new THREE.Float32BufferAttribute(state,1));geo.setIndex(indices);
  const shade=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.NormalBlending,
    uniforms:{leafPattern:{value:canopy},breeze},
    vertexShader:`
      attribute float phase;
      varying vec2 tex;varying float seed,range;
      void main(){
        tex=uv;seed=phase;
        vec4 p=modelViewMatrix*vec4(position,1.);
        range=-p.z;gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 tex;varying float seed,range;
      uniform sampler2D leafPattern;uniform float breeze;
      void main(){
        vec2 a=tex-.5;
        float mask=(1.-smoothstep(.23,.49,length(a)))*(1.-smoothstep(19.,42.,range));
        float t=seed+breeze*.68;
        vec2 offset=vec2(sin(t+tex.y*7.),cos(t*.72+tex.x*5.))*.009;
        float cs=cos(seed),sn=sin(seed);
        vec2 q=mat2(cs,sn,-sn,cs)*a+.5;
        float l=texture2D(leafPattern,q+offset).r*.68+texture2D(leafPattern,q-offset*1.44).r*.32;
        float gap=smoothstep(.6,.83,l);
        gl_FragColor=vec4(mix(vec3(.034,.047,.067),vec3(1.,.73,.37),gap),
          mask*(.19*(1.-smoothstep(.22,.58,l))+.125*gap));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geo,shade);mesh.name='风过树荫 · 碎影';mesh.renderOrder=-3;scene.add(mesh);

  // A few motes drift in selected shafts of light. Their coordinates are
  // anchored to the building, never to the moving camera.
  const locations=[
    [1.4,2.56,-18,8,4,29,110],[16,2.11,-50,7,3.84,25,76],
    [6.8,1.87,-77,6,3.4,12,36],[7.1,2.29,-94,5,3,19,50],
    [18.6,5.64,-116.98,9.25,2.88,2.39,46],[112.24,1.84,-139.6,3.88,2.8,8.29,50],
    [0,2.37,28.9,5.1,4.25,19.7,72],[-8.7,1.8,3.06,6.7,4.9,3,26],
  ];
  const points:number[]=[],seeds:number[]=[];
  for(const [x,y,z,w,h,d,n] of locations)for(let i=0;i<n;i++){
    points.push(x+w*(rand()-.5),y+h*(rand()-.5),z+d*(rand()-.5));seeds.push(rand()*18.63);
  }
  const motes=new THREE.BufferGeometry();motes.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  motes.setAttribute('phase',new THREE.Float32BufferAttribute(seeds,1));
  const dust=new THREE.Points(motes,new THREE.ShaderMaterial({
    uniforms:{breeze},transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      uniform float breeze;attribute float phase;varying float light;
      void main(){
        float t=breeze*(.23+.12*sin(phase))+phase;
        vec3 p=position+vec3(.39*sin(t),.19*cos(t*1.3),.26*sin(t*.87));
        vec4 view=modelViewMatrix*vec4(p,1.);
        light=.40*pow(.5+.5*sin(t*2.68),2.)*smoothstep(.65,2.3,-view.z)*(1.-smoothstep(6.,16.,-view.z));
        gl_Position=projectionMatrix*view;gl_PointSize=clamp(11./max(1.,-view.z),1.3,4.);
      }`,
    fragmentShader:`
      varying float light;
      void main(){float w=1.-smoothstep(.08,.48,length(gl_PointCoord-.5));gl_FragColor=vec4(1.,.85,.53,light*w);}
    `,
  }));
  dust.raycast=()=>{}; // Decorative particles must not intercept sight lines.
  dust.name='夕照里的浮尘';dust.renderOrder=3;scene.add(dust);
  return (t:number)=>{breeze.value=t;};
}
