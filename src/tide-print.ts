import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';

const vertexShader=/* glsl */`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
`;

// Integrate spray only between the eye and the nearest opaque surface. In
// particular the mist can pass between two high-rises without veiling the rail.
const spray=/* glsl */`
varying vec2 vUv;
uniform mat4 uWorld,uLens;
uniform sampler2D uDepth,uWind;
uniform float uTime;
uniform vec2 uClip;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float sq(float x){return x*x;}
float depthAt(vec2 uv){
  float d=texture2D(uDepth,uv).r;
  return uClip.x/(1.-d*(1.-uClip.x/uClip.y));
}
void main(){
  vec3 eye=uWorld[3].xyz;
  vec3 slope=mat3(uWorld)*(uLens*vec4(vUv*2.-1.,1.,1.)).xyz;
  float dist=depthAt(vUv)*length(slope);
  vec3 ray=normalize(slope);
  float d=clamp(-ray.y,.001,1.);
  float lo=max(27.,19./d),hi=min(dist,min(1480.,209./d));
  vec3 color=vec3(0.);
  float weight=0.;
  if(hi>lo){
    float stepSize=(hi-lo)/float(STEPS);
    float jitter=.28+.44*hash(floor(gl_FragCoord.xy));
    float sun=max(0.,dot(ray,vec3(.84,.05,-.54)));
    for(int i=0;i<STEPS;i++){
      float at=lo+(jitter+float(i))*stepSize;
      vec3 p=eye+ray*at;
      float coast=p.x-.152*abs(p.z)-36.;
      float beach=exp(-sq((coast-29.)/56.))*exp(-sq(p.z/530.));
      float y=p.y+180.;
      float plume=exp(-sq((y-52.)/47.))*beach;
      // Water funneled into the two streets erupts in front of the buildings.
      // The narrow column breaks up as it rises above the lower rooftops.
      float throat=(coast+6.+.14*(y-106.))/26.;
      float streets=exp(-sq((p.z+183.)/65.))+.28*exp(-sq((p.z+106.)/27.));
      float breaker=exp(-sq(throat)-sq((y-102.)/46.))*streets;
      float veil=exp(-sq((y-20.)/25.))*smoothstep(-20.,55.,coast);
      vec3 q=p+vec3(2.9,-.45,-1.2)*uTime;
      vec2 uv=q.xz*.00267+vec2(.0018,-.0026)*q.y;
      vec4 a=textureLod(uWind,uv,0.)-.5;
      vec4 b=textureLod(uWind,uv.yx*2.31+a.xy*.08+vec2(0.,.007*uTime),.5)-.5;
      vec4 c=textureLod(uWind,q.xy*.009+q.z*.003+.053*b.yw,1.)-.5;
      float cloud=.38+.8*a.x+.51*b.g+.31*c.x+.15*c.z;
      float foam=smoothstep(.12,.93,cloud);
      float stratus=.63+.44*a.y+.44*c.z;
      float lift=smoothstep(.13,.83,.39+.68*b.r+.49*a.g+.38*c.b+.23*c.r);
      float density=stepSize*(plume*.0065*(.02+foam*foam)+veil*.00115*foam+
                             breaker*.014*(.017+lift*lift));
      float amount=(1.-weight)*(1.-exp(-density));
      vec3 light=mix(vec3(.138,.215,.256),vec3(.685,.749,.778),clamp(stratus-.13+.29*sun,0.,1.));
      color+=light*amount;
      weight+=amount;
    }
  }
  gl_FragColor=vec4(color,weight);
}
`;
const finish=/* glsl */`
varying vec2 vUv;
uniform sampler2D uFrame,uDepth,uMist;
uniform vec2 uPixel,uClip;
uniform float uBloom,uTime;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
vec3 bloom(vec2 e,float lod){
  return .25*(textureLod(uFrame,vUv+e,lod).rgb+textureLod(uFrame,vUv-e,lod).rgb+
    textureLod(uFrame,vUv+vec2(-e.x,e.y),lod).rgb+textureLod(uFrame,vUv+vec2(e.x,-e.y),lod).rgb);
}
void main(){
  vec2 v=vUv-.5;
  float vignette=dot(v,v);
  vec2 fringe=v*(1.+vignette*4.)*.00046;
  vec3 c=texture2D(uFrame,vUv).rgb;
  c.r=texture2D(uFrame,vUv+fringe).r;
  c.b=texture2D(uFrame,vUv-fringe).b;
  float z=uClip.x/(1.-texture2D(uDepth,vUv).r*(1.-uClip.x/uClip.y));
  vec4 salt=texture2D(uMist,vUv)*smoothstep(19.,76.,z);
  c=c*(1.-salt.a)+salt.rgb;
  if(uBloom>.0){
    vec3 haze=.38*bloom(uPixel*2.4,2.)+.34*bloom(uPixel*10.,4.)+.28*bloom(uPixel*33.,6.);
    c+=uBloom*(haze*.85-c*.58);
  }
  c=max(c,vec3(0.))*(1.018-.265*vignette);
  // Soft compression only in the shoulder. Do not lift the deep blue in the eye.
  vec3 k=max(c-.77,vec3(0.));
  c=min(c,vec3(.77))+.252*(1.-exp(-k*4.1));
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
  float grain=hash(gl_FragCoord.xy+floor(uTime*24.)*vec2(11.71,2.9))-.5;
  gl_FragColor=vec4(c+grain*(.019-.011*c.g),1.);
}
`;

export function createTidePrint(scene:THREE.Scene,phone:boolean,wind:THREE.Texture) {
  const depth=new THREE.DepthTexture(1,1,THREE.UnsignedIntType);
  const frame=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,depthTexture:depth,samples:phone?0:4,
    generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
  });
  const mist=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false,type:THREE.HalfFloatType});
  const size=new THREE.Vector2();
  const uniforms={
    uWorld:{value:new THREE.Matrix4()},uLens:{value:new THREE.Matrix4()},
    uClip:{value:new THREE.Vector2()},uPixel:{value:new THREE.Vector2()},
    uTime:{value:0},uBloom:{value:0},uWind:{value:wind},
    uFrame:{value:frame.texture},uDepth:{value:depth},uMist:{value:mist.texture},
  };
  const opts={uniforms,vertexShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending};
  const mistMaterial=new THREE.ShaderMaterial({...opts,defines:{STEPS:phone?14:26},fragmentShader:spray});
  const film=new THREE.ShaderMaterial({...opts,fragmentShader:finish});
  const quad=new FullScreenQuad(mistMaterial);
  return {
    update(t:number){uniforms.uTime.value=t;},
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings){
      const previous=renderer.getRenderTarget();
      if(previous)size.set(previous.width,previous.height);else renderer.getDrawingBufferSize(size);
      const ratio=phone||graphics.bloom==='off'?.36:.5;
      frame.setSize(size.x,size.y);
      mist.setSize(Math.max(1,Math.round(size.x*ratio)),Math.max(1,Math.round(size.y*ratio)));
      uniforms.uPixel.value.set(1/size.x,1/size.y);
      uniforms.uBloom.value=graphics.bloom==='off'?0:graphics.bloom==='full'?.085:.057;
      uniforms.uClip.value.set(camera.near,camera.far);
      const auto=renderer.autoClear;
      try {
        renderer.autoClear=true;
        renderer.setRenderTarget(frame);renderer.render(scene,camera);
        uniforms.uWorld.value.copy(camera.matrixWorld);
        uniforms.uLens.value.copy(camera.projectionMatrixInverse);
        renderer.setRenderTarget(mist);quad.material=mistMaterial;quad.render(renderer);
        renderer.setRenderTarget(previous);quad.material=film;quad.render(renderer);
      } finally { renderer.autoClear=auto;renderer.setRenderTarget(previous); }
    },
    dispose(){mistMaterial.dispose();film.dispose();quad.dispose();frame.dispose();mist.dispose();},
  };
}
