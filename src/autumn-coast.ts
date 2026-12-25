import * as THREE from 'three';
import { Paint, sequence, TAU, type Point } from './online-art.ts';

export type AutumnClock = THREE.IUniform<number>;
export const SHORE = -7.4;
export const LAKE = -.735;
export function autumnFloor(_x:number,z:number){
  return -.59*(1-THREE.MathUtils.smoothstep(z,-1.24,4.32));
}
export const trail=(z:number)=>-1.53*Math.exp(-(((z+.43)/3.2)**2));
export const trailWidth=(z:number)=>.59+.19*THREE.MathUtils.smoothstep(z,.2,3.4);

const noise=`
 float hash(vec2 p){
   vec3 h=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
   h+=dot(h,h.yzx+33.33);
   return fract((h.x+h.y)*h.z);
 }
 float valueNoise(vec2 p){
   vec2 i=floor(p), f=fract(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 vec3 srgb(vec3 rgb){return pow(max(rgb,vec3(0.)),vec3(2.2));}
`;
const positionVertex=`
 varying vec3 world;
 void main(){world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
`;

export function autumnCoast(scene: THREE.Scene,clock:AutumnClock){
  // A direction-space sun stays on the same bearing on the path and on the swing.
  const skydome=new THREE.Mesh(new THREE.SphereGeometry(800,56,30),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{clock},
    vertexShader:positionVertex,
    fragmentShader:`
      uniform float clock;
      varying vec3 world;${noise}
      void main(){
        vec3 v=normalize(world-cameraPosition);
        float altitude=v.y;
        vec3 key=normalize(vec3(-.329,.087,-1.));
        float d=length(v-key);
        vec3 horizon=vec3(1.,.561,.046);
        vec3 c=mix(horizon,vec3(1.,.88,.414),smoothstep(-.018,.076,altitude));
        c=mix(c,vec3(1.,.57,.054),smoothstep(.089,.21,altitude));
        c=mix(c,vec3(.931,.31,.03),smoothstep(.19,.46,altitude));
        c=mix(c,vec3(.55,.123,.113),smoothstep(.36,.98,altitude));
        vec2 sky=vec2(atan(v.x,-v.z)*3.7+clock*.002,altitude*36.);
        float haze=valueNoise(sky+vec2(4.,1.25))*.64+.36*valueNoise(sky*2.16);
        float streak=step(.69,haze)*.72+smoothstep(.42,.75,haze);
        c+=vec3(.021,-.047,-.013)*streak*smoothstep(.039,.18,altitude);
        c=mix(c,vec3(1.,.895,.453),.74*exp(-d*d*10.6));
        c=mix(c,vec3(1.,.977,.771),.53*exp(-max(0.,d-.176)*24.));
        c=mix(c,vec3(1.,1.,.916),1.-smoothstep(.173,.181,d));
        gl_FragColor=vec4(srgb(c),1.);
      }`
  }));
  skydome.name='琥珀色的十月 · 落日';skydome.renderOrder=-10;scene.add(skydome);
  const lake=new THREE.Mesh(new THREE.PlaneGeometry(1260,600).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({
      uniforms:{clock},vertexShader:positionVertex,fragmentShader:`
      varying vec3 world;uniform float clock;${noise}
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        vec2 p=world.xz;
        float axis=dot(normalize(dir.xz),vec2(.95,-.3125));
        
        float a=abs(dir.y);
        float t=clock*.38;
        vec2 ribbons=vec2(atan(dir.x,-dir.z)*52.,a*387.);
        float glitter=valueNoise(ribbons*vec2(.58,.84)+vec2(t,0.));
        float flicker=hash(floor(ribbons*vec2(1.4,1.36))+floor(t*2.));
        float swell=valueNoise(p*vec2(.7,3.2)+vec2(.4*t,t));
        float ripple=valueNoise(p*vec2(2.,9.6)+vec2(t,-.74*t));
        float channel=abs(axis+.023*(glitter-.5)+.036*(swell-.5));
        vec3 c=mix(vec3(1.,.574,.078),vec3(1.,.828,.225),smoothstep(.003,.035,a));
        c=mix(c,vec3(1.,.908,.422),smoothstep(.024,.16,a));
        c=mix(c,vec3(.984,.663,.153),smoothstep(.21,.75,a));
        float sheen=exp(-channel*channel*27.);
        c+=vec3(.027,.052,.13)*(2.*swell-1.)+vec3(.03,.087,.153)*(ripple-.48);
        c=mix(c,vec3(1.,.994,.734),.64*sheen);
        float spark=step(.733,glitter*.68+swell*.17+flicker*.15);
        float highlight=step(.564,glitter*.72+swell*.28);
        c=mix(c,vec3(1.,.995,.867),clamp((spark+.84*highlight*sheen)*(.166+sheen),0.,1.));
        float bronze=0.;
        for(int i=0;i<3;i++){
          float x=i==0?-.563:(i==1?-.206:.01);
          float w=i==0?.058:.093;
          bronze+=max(0.,1.-abs(dir.x/(-dir.z)-x+.017*(glitter-.5))/w)*max(0.,1.-a/.032);
        }
        c=mix(c,vec3(.764,.32,.021),clamp(bronze*.53,0.,1.));
        c=mix(c,vec3(1.,.954,.665),(1.-smoothstep(0.,1.7,-7.4-p.y))*max(0.,swell-.27));
        gl_FragColor=vec4(srgb(c),1.);
      }`
    }));
  lake.position.set(0,LAKE,SHORE-300+.09);
  lake.name='晚照湖 · 浮光碎金';scene.add(lake);

  const rocks=new Paint(),rnd=sequence(62628);
  function isle(cx:number,cz:number,r:number,h:number){
    const n=23, steps=7;
    let last:Point[]=[];
    const base=Array.from({length:n},()=>.73+rnd()*.51);
    for(let j=0;j<=steps;j++){
      const k=j/steps, band:Point[]=[];
      for(let i=0;i<n;i++){
        const a=TAU*i/n;
        const radius=(1-k)*r*base[i]*(.92+.24*rnd())*(1+.17*Math.cos(j*1.03));
        band.push([cx+Math.sin(a)*radius+k*.044*r,
          LAKE-.036+h*(k+(rnd()-.5)*.218*Math.sin(k*Math.PI)),
          cz+.51*radius*Math.cos(a)]);
      }
      if(j)for(let i=0;i<n;i++){
        const f=(i+1)%n;
        const shade=Math.cos((i+.5)*TAU/n+.97)+rnd()*.42+Math.sin(j*4.3)*.23;
        const key=shade>1?'#b73c04':shade>.7?'#9c2000':shade>.03?'#6d1002':shade>-.32?'#510504':'#360305';
        rocks.quad(last[i],last[f],band[f],band[i],key,key,j===steps?'#bb3209':key,key);
      }
      last=band;
    }
  }
  for(const [x,z,w,h] of [[-.563,112,.054,.038],[-.205,121,.108,.057],[-.089,107,.036,.021],[.003,115,.096,.056],[.393,153,.068,.027],[.796,146,.138,.048],[1.34,115,.19,.057],[-1.3,139,.23,.063]]){
    isle(x*z,4.55-z,w*z,h*z);
  }
  rocks.finish(scene,'湖心 · 三座赤褐色小岛');
}

export function autumnGround(scene:THREE.Scene){
  const patch=new THREE.PlaneGeometry(140,63,1,204).rotateX(-Math.PI/2);
  patch.translate(0,0,31.5+SHORE);
  const pos=patch.getAttribute('position');
  for(let i=0;i<pos.count;i++)pos.setY(i,autumnFloor(pos.getX(i),pos.getZ(i)));
  const ground=new THREE.Mesh(patch,new THREE.ShaderMaterial({
    vertexShader:positionVertex,
    fragmentShader:`
      varying vec3 world;${noise}
      void main(){
        vec2 p=world.xz;
        float h=hash(floor(p*vec2(21.,25.)));
        float m=valueNoise(p*vec2(7.,5.));
        float n=valueNoise(p*vec2(1.68,1.12));
        float b=valueNoise(p*vec2(.91,.47));
        float low=smoothstep(-1.,5.7,p.y);
        vec3 c=mix(vec3(.934,.52,.021),vec3(1.,.712,.084),.74*m+.52*n);
        c=mix(c,vec3(1.,.815,.158),smoothstep(.12,.89,b)*.77);
        float gleam=1.-smoothstep(.12,3.92,length((p-vec2(1.44,.73))*vec2(.77,1.)));
        c=mix(c,vec3(1.,.828,.177),gleam*.71);
        c+=vec3(.045,.082,.117)*(h-.45)+vec3(.03,.116,.182)*step(.78,m+.114*h);
        float path=-1.53*exp(-pow(abs((p.y+.43)/3.2),2.));
        float w=.59+.19*smoothstep(.2,3.4,p.y);
        float offset=abs(p.x-path)/w+(m-.5)*.14+(h-.5)*.114;
        float stroke=valueNoise(p*vec2(3.,14.));
        vec3 r=mix(vec3(.649,.322,.055),vec3(.918,.558,.15),.77*stroke+.43*b);
        r=mix(r,vec3(.592,.248,.026),smoothstep(.52,1.21,offset)*.42);
        r+=.045*(h-.5);
        r=mix(r,vec3(1.,.695,.181),.56*(1.-smoothstep(-7.4,-4.1,p.y)));
        c=mix(c,r,1.-smoothstep(.935,1.04,offset));
        c*=1.-.22*low;
        float trunk=length((p-vec2(3.92,.56))*vec2(.64,1.7));
        float seat=length((p-vec2(2.27,1.06))*vec2(.73,1.7));
        float shade=.60*(1.-smoothstep(.53,1.51,trunk))+.39*(1.-smoothstep(.44,1.04,seat));
        shade+=.23*(1.-smoothstep(.06,.19,abs(p.y+6.25-.26*p.x)))*step(.06,p.x);
        shade+=.28*(1.-smoothstep(.11,.31,abs(p.x-(path-w-.13))))*step(-3.7,p.y);
        c=mix(c,c*vec3(.41,.36,.54),clamp(shade+.12*step(.52,b)*low,0.,.78));
        gl_FragColor=vec4(srgb(c),1.);
      }`
  }));
  ground.name='缓坡 · 琥珀色草地和弯弯的土路';scene.add(ground);
  const p=new Paint(),rnd=sequence(1988);
  p.box(0,-.773,SHORE+.066,140,.354,.13,'#b5681d','#eab947','#975126');
  for(let i=0;i<86;i++){
    const z=SHORE+.32+rnd()*13.33,x=trail(z)+(rnd()-.5)*trailWidth(z)*1.89;
    const r=.012+Math.pow(rnd(),2)*.069;
    p.ball(x,autumnFloor(x,z)+.009,z,r,r*.36,r*.57,i%2?'#9e5619':'#bd6722',5);
  }
  for(let i=0;i<101;i++){
    const x=rnd()*32-16;
    const w=.032+rnd()*.115;
    p.ball(x,-.683,SHORE-.042-rnd()*.172,w,w*.77,w*.61,i%3?'#ae5d14':'#cd7822',6);
  }
  p.finish(scene,'碎石与岸边的泥土');
}
