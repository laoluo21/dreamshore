import * as THREE from 'three';
import {axis,EDGE,OLD_CAR,road,type CarSignal,type XYZ} from './mist-plan.ts';
import {AIR,type Weather} from './mist-light.ts';

const MAX_LAMPS=16,VEHICLES=7;
const deckVertex=`
  attribute vec2 lane;
  varying vec2 vLane;
  varying vec3 vWorld;
  varying vec4 vReflection;
  uniform mat4 uReflectVP;
  void main(){
    vLane=lane;vWorld=position;
    vReflection=uReflectVP*vec4(position,1.);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`;
const deckPixel=AIR+`
  varying vec2 vLane;
  varying vec3 vWorld;
  varying vec4 vReflection;
  uniform sampler2D uAsphalt,uWet,uRepairs;
  uniform vec4 uCars[CARS],uSide[BEACONS];
  uniform vec4 uWalker;
  uniform float uHasWet;
  // The radial derivative of a rain ring disturbs only the reflected view.
  vec2 ring(vec2 x,float t){
    vec2 id=floor(x);float j=hash(id+7.13);
    vec2 local=fract(x)-.28-.44*vec2(hash(id),hash(id+19.2));
    float phase=fract(t*(.39+j*.4)+j*23.);
    float d=length(local),a=d-phase*.325;
    return local/max(.002,d)*cos(112.*a)*smoothstep(.064,.0,abs(a))*(1.-phase)*smoothstep(.0,.11,phase);
  }
  float lightPath(vec2 src,vec2 ray,float t,float beam,float width,float smear){
    vec2 d=src-cameraPosition.xz;
    float s=dot(d,ray),offset=abs(dot(d,vec2(-ray.y,ray.x))*t/max(s,.2)+smear);
    float near=t-s,w=width+min(.09,.003*t);
    float longitudinal=smoothstep(.61,-.3,near)*exp(min(0.,(near+.15)/(.24+max(0.,s)*beam)));
    return longitudinal*(.65*exp(-sq(offset/w))+.23*exp(-offset/(2.2*w))+.25*exp(-sq(offset/(.35*w))));
  }
  void main(){
    vec2 p=vWorld.xz;
    vec3 toEye=cameraPosition-vWorld;
    float t=max(.001,length(toEye.xz));
    vec2 ray=-toEye.xz/t;
    float lane=vLane.x,edge=abs(lane),s=vLane.y;
    vec2 q=vec2(lane,s);
    vec4 big=texture2D(uFlow,q/18.8);
    vec4 mottle=texture2D(uFlow,q*.211+big.rg*.129);
    vec4 broken=texture2D(uFlow,q*vec2(.82,1.35));
    vec4 coarse=texture2D(uFlow,q*vec2(1.34,3.76));
    vec3 stone=texture2D(uAsphalt,q/5.2+big.rg*.063).rgb;
    float a=dot(stone,vec3(.26,.62,.12));
    vec4 repair=texture2D(uRepairs,q/vec2(12.,30.)+vec2(.5,.0)+(big.rg-.5)*.008);
    float dry=.59*big.g+.29*mottle.r+.27*broken.g+.09*coarse.g+.34*(a-.3);
    float rut=min(abs(abs(lane-2.29)-.85),abs(abs(lane+2.47)-.85));
    dry+=.054*smoothstep(.35,.02,rut)+.135*(.5-repair.b)+.077*(repair.r-.5)-.055*smoothstep(3.6,4.92,edge);
    float pool=smoothstep(.706,.493,dry);
    float water=sat(.125+.80*pool+.58*(mottle.g-.5)+.51*(broken.r-.5)+.29*(repair.b-.5));
    float grain=sat((a-.16)*3.65);
    vec2 drip=vec2(0.);
    if(t<28.&&uLow<.5){
      drip=(ring(p*1.13,uTime)+ring(p*1.79+1.31,uTime*1.21))*pool*smoothstep(26.,6.,t);
    }
    vec2 ripple=.006*(big.ba-.5)+.008*(mottle.ba-.5)+.021*(broken.ba-.5)+.024*(coarse.ba-.5);
    ripple+=(broken.rg-.5)*.017+(coarse.rg-.5)*.035;
    vec2 jitter=ripple*vec2(.50,1.45)*(.33+1.5*(1.-pool))+.003*drip;
    vec2 uv=vReflection.xy/max(.0001,vReflection.w)*.5+.5;
    vec2 border=smoothstep(vec2(-.01),vec2(.045),uv)*smoothstep(vec2(-.01),vec2(.045),1.-uv);
    vec3 blurSky=mix(vec3(.104,.118,.115),vec3(.47,.451,.41),smoothstep(.36,.67,big.r*.55+mottle.r*.45));
    vec3 reflection=blurSky;
    if(uHasWet>.5){
      vec2 st=clamp(uv+jitter,vec2(.001),vec2(.999));
      vec2 spread=vec2(.001,.005+.008*(1.-pool));
      vec3 c=texture2D(uWet,st).rgb*.58+(texture2D(uWet,st+spread).rgb+texture2D(uWet,st-spread).rgb)*.21;
      reflection=mix(blurSky,c,border.x*border.y*step(.0,vReflection.w));
    }
    float cosV=abs(normalize(toEye).y);
    float fresnel=pow(1.-sat(cosV),2.);
    vec3 tar=mix(vec3(.057,.067,.067),stone*.93,grain*.82+.13);
    tar*=.73+.61*big.r;
    // A broken pair of cream centre stripes, sawn seams and edge salts.
    float grit=texture2D(uAsphalt,q*vec2(.62,.35)+.37).g;
    float stripe=abs(abs(lane+(broken.g-.5)*.012)-.135);
    float aa=clamp(fwidth(lane),.001,.08);
    float paint=(1.-smoothstep(.049-aa*.45,.049+aa*.65,stripe))*smoothstep(.19,.4,grit+.23*mottle.r-.05);
    paint*=(.69+.29*mottle.g)*repair.a*smoothstep(7.6,15.7,s);
    tar=mix(tar,vec3(.742,.643,.49)*(.61+.52*grain),paint);
    float side=smoothstep(4.33,5.08,edge);
    tar*=1.-.55*side;
    tar*=1.-.6*(1.-smoothstep(.017,.048,abs(edge-4.745)));
    float seam=abs(fract((s+1.38)/13.62+.00047*(coarse.g-.5))-.5)*13.62;
    float joint=1.-smoothstep(.021,.044+.35*fwidth(s),seam);
    float drain=step(.02,fract(s*.117))*step(fract(s*.117),.129)*step(4.55,edge)*step(edge,4.85);
    float scars=lane+.67*(big.r-.5)+.26*(mottle.g-.5)+.16*(broken.g-.5)+.022*s;
    float line=abs(fract(scars/4.72)-.5)*4.72;
    float split=1.-smoothstep(.005,.016+aa*.73,line);
    float splits=split*smoothstep(.49,.647,mottle.r)*.36;
    vec3 col=mix(tar,reflection,.09+.162*fresnel+(.34+.23*fresnel)*water-.11*paint);
    float wetPatch=smoothstep(.43,.65,.22*big.r+.26*mottle.g+.24*broken.g+.28*repair.b);
    float wash=.55+.45*smoothstep(.22,.58,broken.g*.60+coarse.r*.40);
    col+=vec3(.174,.167,.158)*(.25+.75*fresnel)*(.41+.58*mottle.g)*(.23+water)+.068*(a-.25);
    col+=vec3(.21,.195,.18)*wetPatch*wash*smoothstep(3.,22.,t);
    col*=.69+.31*smoothstep(5.,13.,t);
    col*=.788+.451*repair.r;
    col*=1.-.49*repair.g;
    col+=.027*length(drip);
    vec3 overcast=mix(vec3(.336,.373,.346),vec3(.568,.562,.509),smoothstep(7.,34.,t));
    col=mix(col,overcast,.129+.054*smoothstep(8.,23.,t));
    col*=(1.-.54*side)*(1.-.49*joint)*(1.-.82*drain*(.76+.24*cos(121.*s)))*(1.-splits);
    float smear=(coarse.g-.5)*.050+(mottle.g-.5)*.12+(broken.r-.5)*.094;
    float gloss=(.235+.38*coarse.r+.83*water)*(.66+.62*repair.b)*(1.-repair.g*.87);
    float red=0.,orange=0.,headlights=0.,shade=1.;
    for(int i=0;i<CARS;i++){
      vec4 car=uCars[i];vec2 centre=car.xy;
      vec2 right=vec2(cos(car.z),-sin(car.z)),aft=vec2(sin(car.z),cos(car.z));
      vec2 d=p-centre;
      vec2 shape=vec2(dot(d,right),dot(d,aft));
      shade*=.23+.77*smoothstep(.84,1.37,max(abs(shape.x)*.947,abs(shape.y)*.416));
      if(dot(d,d)>4900.)continue;
      if(dot(centre-cameraPosition.xz,aft)>0.){
        vec2 front=centre-aft*(i==0?2.05:2.33);
        headlights+=(lightPath(front+right*.65,ray,t,.326,.095,smear)+lightPath(front-right*.65,ray,t,.326,.095,smear))*(i==0?.33:.71);
        continue;
      }
      vec2 rear=centre+aft*(i==0?1.987:2.27);
      red+=(lightPath(rear+right*.693,ray,t,.207,.047,smear)+lightPath(rear-right*.693,ray,t,.207,.047,smear))*(i==0?.88:.96+car.w*.65);
    }
    for(int i=0;i<BEACONS;i++){
      vec4 info=uSide[i];
      orange+=lightPath(info.xy,ray,t,.134,.020,smear)*info.w;
    }
    vec2 person=p-uWalker.xy;
    float nearFeet=length(person*vec2(1.15,1.));
    shade*=.34+.66*smoothstep(.09,.62,nearFeet);
    float trail=max(0.,-dot(person,ray)),across=dot(person,vec2(-ray.y,ray.x));
    shade*=1.-.58*exp(-sq((across+smear)/(.34+.081*trail))-.40*trail)*step(.0,-dot(person,ray));
    col*=shade;
    col+=gloss*(red*vec3(.94,.207,.115)+orange*vec3(.92,.341,.18)+headlights*vec3(.78,.61,.432));
    gl_FragColor=vec4(veil(col,vWorld)*passage(vWorld),1.);
  }`;

/** The UVs follow the bend. Tracks and reflections are in world space. */
export function buildDeck(parent:THREE.Object3D,weather:Weather,markers:XYZ[]){
  const pos:number[]=[],lane:number[]=[],indices:number[]=[];
  const count=816;
  for(let i=0;i<=count;i++){
    const s=-38+i*.5;
    for(const side of [-1,1]){pos.push(...road(s,(EDGE+.08)*side));lane.push((EDGE+.08)*side,s);}
    if(i<count)indices.push(2*i,2*i+1,2*i+2,2*i+2,2*i+1,2*i+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('lane',new THREE.Float32BufferAttribute(lane,2));
  geometry.setIndex(indices);
  const lamps=Array.from({length:MAX_LAMPS},()=>new THREE.Vector4());
  const cars=Array.from({length:VEHICLES},()=>new THREE.Vector4());
  const m=new THREE.ShaderMaterial({
    defines:{CARS:VEHICLES,BEACONS:MAX_LAMPS},
    uniforms:{...weather.u,uWet:{value:null},uReflectVP:{value:new THREE.Matrix4()},
      uCars:{value:cars},uSide:{value:lamps},uWalker:{value:new THREE.Vector4()},uHasWet:{value:0}},
    vertexShader:deckVertex,fragmentShader:deckPixel,toneMapped:false,
  });
  m.name='Rain in the expansion joints';
  const mesh=new THREE.Mesh(geometry,m);mesh.name='The wet carriageway · bridge 19';parent.add(mesh);
  cars[0].set(axis(OLD_CAR.s)+OLD_CAR.u,-OLD_CAR.s,-.098,.14);
  const closest=markers.map(p=>({p,dist:0})),look=new THREE.Vector3();
  return {mesh,material:m,update(p:THREE.Vector3,queue:CarSignal[],camera:THREE.Camera){
    m.uniforms.uWalker.value.set(p.x,p.z,p.y,1);
    queue.forEach((c,i)=>cars[i+1].set(c.x,-c.s,c.heading,c.stop));
    camera.getWorldDirection(look);
    for(const light of closest){
      const dx=light.p[0]-camera.position.x,dz=light.p[2]-camera.position.z;
      light.dist=dx*dx+dz*dz+(dx*look.x+dz*look.z<0?12500:0);
    }
    closest.sort((a,b)=>a.dist-b.dist);
    lamps.forEach((l,i)=>{const p=closest[i].p;l.set(p[0],p[2],p[1],1);});
  }};
}
export type Street=ReturnType<typeof buildDeck>;
