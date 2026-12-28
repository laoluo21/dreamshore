import * as THREE from 'three';
import {NEAR_GLSL,NEAR_VERT,type RocheLight} from './roche-light.ts';

/** 洛希极限 · what the wind carries. The white specks before the sky of the pictures are the seeds of the silvergrass; and three kites have the valley to themselves. */
const BOX=[25,10,25] as const;
export function createAir(light:RocheLight,phone:boolean){
  const scene=new THREE.Scene();scene.name='roche-air';const uniforms={...light.uniforms,uOpen:{value:1},uHalf:{value:450}};
  let seed=8118;const rnd=()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x6d2b79f5|0;return ((seed^seed>>>13)>>>0)/4294967296;};
  // the frame keeps in its alpha how much the hollows may darken it; nothing here touches that
  const soft={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendSrcAlpha:THREE.ZeroFactor,blendDstAlpha:THREE.OneFactor} as const;
  // ------------------------------------------------------------ seeds, in a box of air that travels with the eye
  const count=phone?190:330,fluff=new THREE.InstancedBufferGeometry();fluff.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));fluff.setIndex([0,1,2,0,2,3]);fluff.setAttribute('iSeed',new THREE.InstancedBufferAttribute(Float32Array.from({length:count*4},rnd),4));fluff.instanceCount=count;
  const down=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,...soft,vertexShader:NEAR_VERT+/* glsl */`
in vec4 iSeed;uniform float uHalf,uOpen;out vec2 vQ;out float vA,vL;
void main(){
  const vec3 B=vec3(${BOX.map(v=>v.toFixed(1)).join(',')});float s=iSeed.w,t=uTime;vec2 d=vec2(.86,-.51);
  vec3 go=vec3(d.x,0.,d.y)*t*(1.0+.8*s)+vec3(-d.y,0.,d.x)*sin(t*(.31+.3*iSeed.x)+iSeed.z*40.)*.9+vec3(0.,.55*sin(t*(.43+.4*iSeed.z)+iSeed.x*30.)-t*(.04+.10*iSeed.y),0.);
  vec3 p=mod(iSeed.xyz*B+go-cameraPosition,B)-B*.5+vec3(0.,1.4,0.);float D=length(p);vec3 e=abs(p-vec3(0.,1.4,0.))/B;
  float size=.0052+.0088*iSeed.y*iSeed.y,px=projectionMatrix[1][1]*uHalf*size/max(D,.1),grow=max(1.,1.15/px);
  vA=uOpen*(1.-smoothstep(.38,.5,max(e.x,max(e.y,e.z))))*smoothstep(.55,1.5,D)*max(1./(grow*grow),.22);vL=.42+1.5*pow(max(dot(p/D,uSun),0.),4.)+.35*step(.8,fract(iSeed.x*17.+t*.13));vQ=position.xy;
  vec4 v=viewMatrix*vec4(p+cameraPosition,1.);float a=iSeed.z*6.28+t*(iSeed.x-.5)*2.;v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*vec2(1.15,mix(.38,.95,smoothstep(.12,.4,s))))*size*grow*1.35;gl_Position=projectionMatrix*v;}`,
    fragmentShader:NEAR_GLSL+/* glsl */`
in vec2 vQ;in float vA,vL;layout(location=0) out vec4 o;
void main(){float r=length(vQ),k=atan(vQ.y,vQ.x),a=(exp(-r*r*5.5)*1.05+.30*smoothstep(1.,.35,r)*(.62+.38*sin(k*13.+3.*sin(k*3.))))*smoothstep(1.,.86,r)*vA;if(a<.01)discard;o=vec4(vec3(.86,.83,.76)*(SUN_C*.62*vL+SKY_C*1.1),a);}`});
  const seeds=new THREE.Mesh(fluff,down);seeds.frustumCulled=false;seeds.name='roche-fluff';seeds.renderOrder=2;scene.add(seeds);
  // ------------------------------------------------------------ kites: they turn, and turn, and hardly ever beat a wing
  const bird=new THREE.InstancedBufferGeometry(),P:number[]=[],tri=(...v:number[][])=>{for(const p of v)P.push(...p);};
  for(const g of [1,-1]){const w=(x:number,y:number,z:number)=>[x*g,y,z],a=w(.05,.01,-.13),b=w(.40,.05,-.18),c=w(.79,.115,.03),d=w(.62,.075,.055),e=w(.46,.045,.075),f=w(.05,.0,.12);tri(a,b,e,a,e,f,b,d,e,b,c,d,[0,.02,-.27],a,[0,-.02,.12],a,f,[0,-.02,.12],[0,-.01,.10],w(.035,0,.12),w(.095,.01,.37),[0,-.01,.10],w(.095,.01,.37),[0,0,.31]);}
  bird.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
  // centre of the ring (x, height, z), its width; pace and phase
  bird.setAttribute('iRing',new THREE.InstancedBufferAttribute(new Float32Array([-86,24,-128,34, 34,13,-196,46, 128,31,-92,27]),4));bird.setAttribute('iPace',new THREE.InstancedBufferAttribute(new Float32Array([.27,.4,-.21,2.6,.31,4.4]),2));bird.instanceCount=3;
  const dark=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,side:THREE.DoubleSide,vertexShader:NEAR_VERT+/* glsl */`
in vec4 iRing;in vec2 iPace;out vec3 vW,vN;
void main(){float t=uTime,a=iPace.y+t*iPace.x,g=sign(iPace.x),R=iRing.w*(1.+.16*sin(t*.071+iPace.y*3.));vec3 c=iRing.xyz+vec3(9.*sin(t*.031+iPace.y),4.*sin(t*.053+iPace.y*2.),9.*cos(t*.027));
  vec3 out_=vec3(cos(a),0.,sin(a)),fwd=vec3(-sin(a),0.,cos(a))*g,side=cross(fwd,vec3(0.,1.,0.));float beat=smoothstep(.93,.99,sin(t*.19+iPace.y*5.))*sin(t*15.);
  vec3 q=position*1.9;q.y+=abs(position.x)*position.x*sign(position.x)*(.35+beat*.9);float roll=-.38*dot(side,out_)+.05*sin(t*1.1+iPace.y);q.xy=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q.xy;
  vW=c+out_*R+side*q.x+vec3(0.,q.y,0.)-fwd*q.z;vN=vec3(0.,1.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`,
    fragmentShader:NEAR_GLSL+/* glsl */`
in vec3 vW,vN;layout(location=0) out vec4 o;
void main(){vec3 v=vW-cameraPosition;float up=step(0.,v.y);o=vec4(distant(vec3(.055,.040,.028)*(SUN_C*mix(.8,.10,up)+skyFill(vec3(0.,1.-2.*up,0.))),v),0.);}`});
  const kites=new THREE.Mesh(bird,dark);kites.frustumCulled=false;kites.name='roche-kites';kites.renderOrder=1;scene.add(kites);
  return {
    scene,uniforms,
    /** open: 1 under the sky, 0 in the hill; height of the picture in pixels */
    update(open:number,height:number){uniforms.uOpen.value=open;uniforms.uHalf.value=height/2;scene.visible=open>.01;},
    dispose(){fluff.dispose();bird.dispose();down.dispose();dark.dispose();},
  };
}
export type RocheAir=ReturnType<typeof createAir>;
