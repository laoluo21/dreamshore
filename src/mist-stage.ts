import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {Weather} from './mist-light.ts';
import type {Street} from './mist-deck.ts';
import type {GraphicsSettings} from './performance.ts';
import {level,slope,SHOT,RETURN_Z,smooth,callBox,siren,type XYZ} from './mist-plan.ts';

const screen=`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
function pass(uniforms:Record<string,THREE.IUniform>,body:string){
  return new THREE.ShaderMaterial({uniforms,vertexShader:screen,fragmentShader:'varying vec2 vUv;\n'+body,
    toneMapped:false,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
}
const finalPrint=`
  uniform sampler2D uFrame,uDepth,uHalation,uAtmosphere;
  uniform vec2 uInvSize;
  uniform float uTime,uBloom,uAO,uStill,uDark,uNear,uFar;
  float hash(vec2 p){
    vec3 v=fract(vec3(p.xyx)*.1031);v+=dot(v,v.yzx+33.33);
    return fract((v.x+v.y)*v.z);
  }
  float zAt(vec2 q){
    return uFar*uNear/(uFar-texture2D(uDepth,q).r*(uFar-uNear));
  }
  // A pairwise, slope-cancelling horizon estimate. Contact shadows only.
  // Fog already supplies most of the contrast falloff at great distances.
  float ambient(vec2 p){
    float depth=zAt(p);if(depth>520.)return 1.;
    vec2 a=vec2(uInvSize.x/uInvSize.y,1.)*clamp(.17/depth,.0018,.014);
    float val=0.,j=hash(floor(gl_FragCoord.xy))*2.09,range=clamp(.10*depth,.19,2.7);
    for(int i=0;i<5;i++){
      float t=j+float(i)*1.88495;
      vec2 v=a*vec2(cos(t),sin(t))*(.27+.17*float(i));
      float h=(depth-zAt(p+v))/range,g=(depth-zAt(p-v))/range;
      val+=smoothstep(.005,.12,h+g)*max(0.,1.-min(abs(h),abs(g))*.65)*max(0.,1.-max(h,g)*.31);
    }
    return 1.-.047*val;
  }
  void main(){
    vec2 p=vUv,c=p-.5,ip=uInvSize;
    float r=dot(c,c);
    vec3 light=texture2D(uFrame,p).rgb;
    vec3 soft=(texture2D(uFrame,p+ip*vec2(1.,0.)).rgb+texture2D(uFrame,p-ip*vec2(1.,0.)).rgb+
               texture2D(uFrame,p+ip*vec2(0.,1.)).rgb+texture2D(uFrame,p-ip*vec2(0.,1.)).rgb)*.25;
    vec3 col=mix(light,soft,.24+.52*r);
    if(uAO>.01)col*=mix(1.,ambient(p),uAO);
    vec4 cloud=texture2D(uAtmosphere,p);
    col=col*(1.-cloud.a)+cloud.rgb;
    vec3 glow=texture2D(uHalation,p).rgb;
    col+=uBloom*glow*(1.-cloud.a*.83)*(vec3(.23,.177,.136)+.13*col);
    float Y=dot(col,vec3(.26,.64,.10));
    col=mix(vec3(Y),col,.88+.17*smoothstep(.13,.53,col.r-col.b));
    col=col*vec3(.989,.988,.985)+vec3(-.004,.009,.013)*smoothstep(.49,.01,Y);
    col=col*(1.-r*.42);
    col-=vec3(.022,.018,.015)*(1.-smoothstep(.0,.33,Y));
    float grain=hash(gl_FragCoord.xy+(1.-uStill)*floor(uTime*23.)*vec2(22.19,1.4))-.5;
    col=clamp(col,vec3(.018,.023,.021),vec3(.996))+.016*grain;
    gl_FragColor=vec4(col*(1.-uDark),1.);
  }`;

/** The walker owns collision coordinates. Only this secondary camera is pulled
 * back; the main camera and the audio listener continue to walk on the deck. */
export function followShot(out:THREE.PerspectiveCamera,player:THREE.PerspectiveCamera,first:boolean){
  const yaw=player.rotation.y,pitch=player.rotation.x;
  const p=player.position,co=Math.cos(yaw),si=Math.sin(yaw);
  out.aspect=player.aspect;out.near=first?.078:.16;out.far=2270;
  out.fov=player.fov+(first?9:0);
  out.rotation.set(pitch,yaw,0,'YXZ');
  out.position.copy(p);
  if(!first){
    // Ease in over the shoulder when facing a small prop. Its working face
    // must remain visible beside the walker, especially on a portrait phone.
    const facing=(q:XYZ)=>{
      const dx=q[0]-p.x,dz=q[2]-p.z,d=Math.max(.001,Math.hypot(dx,dz));
      return smooth(4.6,1.78,d)*smooth(.61,.95,-(dx*si+dz*co)/d);
    };
    const shoulder=Math.max(facing(callBox),facing(siren));
    const arm=SHOT.arm-3.94*shoulder,offset=SHOT.offset+.994*shoulder;
    const length=arm*Math.cos(pitch),dx=si*length-offset*co,dz=co*length+offset*si;
    out.rotation.y-=.223*shoulder;
    let f=1;
    // Shorten the arm when the inspection galleries or gate would occlude the player.
    if(dz>0)f=Math.min(f,(RETURN_Z-1.02-p.z)/dz);
    if(dz<0)f=Math.min(f,(-330.6-p.z)/dz);
    f=Math.max(0,Math.min(1,f));
    out.position.x+=dx*f;out.position.z+=dz*f;
    const floor=level(-out.position.z);
    const y=p.y+(SHOT.eye-1.7)*f-Math.sin(pitch)*arm*.80*f;
    out.position.y=Math.max(floor+1.525,y);
  }
  const anchor=first?.041:SHOT.horizon/SHOT.height-.50;
  out.setViewOffset(player.aspect*1000,1000,0,-1000*anchor,player.aspect*1000,1000);
  out.updateProjectionMatrix();out.updateMatrixWorld();
  return out;
}
export function createExposure(scene:THREE.Scene,w:Weather,street:Street,phone:boolean,still:boolean){
  const picture=new THREE.WebGLRenderTarget(1,1,{depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});
  const vapour=new THREE.WebGLRenderTarget(1,1,{depthBuffer:false});
  const saveClear=new THREE.Color();
  const mirror=new THREE.WebGLRenderTarget(1,1);
  const halos=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}));
  const plane=new THREE.Plane(),normal=new THREE.Vector3(),dir=new THREE.Vector3(),up=new THREE.Vector3(),target=new THREE.Vector3();
  const bounce=new THREE.PerspectiveCamera(),vp=new THREE.Matrix4(),prevPos=new THREE.Vector3(9999,9999,9999),prevRot=new THREE.Quaternion();
  const size=new THREE.Vector2(),texel={value:new THREE.Vector2()},lightTexel={value:new THREE.Vector2()};
  const quad=new FullScreenQuad();
  const haze=pass({uTex:{value:picture.texture},uD:texel},`
    uniform sampler2D uTex;uniform vec2 uD;
    vec3 light(vec2 uv){
      vec3 c=texture2D(uTex,uv).rgb;
      float hot=max(c.r,max(c.g,c.b));
      return c*max(smoothstep(.56,.94,hot)*.37,smoothstep(.15,.52,c.r-c.b));
    }
    void main(){
      vec2 d=uD*.97;
      gl_FragColor=vec4((light(vUv+d)+light(vUv-d)+light(vUv+d*vec2(-1.,1.))+light(vUv+d*vec2(1.,-1.)))*.25,1.);
    }`);
  const diffuse=pass({uTex:{value:halos[0].texture},uD:lightTexel},`
    uniform sampler2D uTex;uniform vec2 uD;
    void main(){
      vec3 sum=texture2D(uTex,vUv).rgb*.25;
      for(int i=0;i<10;i++){
        float a=float(i)*2.399964,range=(.5+float(i)*.4);
        sum+=texture2D(uTex,vUv+vec2(cos(a),sin(a))*uD*range).rgb*.075;
      }
      gl_FragColor=vec4(sum,1.);
    }`);
  const print=pass({uAtmosphere:{value:vapour.texture},uFrame:{value:picture.texture},uDepth:{value:picture.depthTexture},uHalation:{value:halos[1].texture},
    uInvSize:texel,uTime:w.u.uTime,uStill:{value:still?1:0},uBloom:{value:1},uAO:{value:1},uNear:{value:.1},uFar:{value:2200},uDark:{value:0}},finalPrint);
  let last=-1e5,lastSamples=-1,lastView=0;
  function draw(r:THREE.WebGLRenderer,to:THREE.WebGLRenderTarget|null,mat:THREE.ShaderMaterial){
    r.setRenderTarget(to);quad.material=mat;quad.render(r);
  }
  function reflection(r:THREE.WebGLRenderer,c:THREE.PerspectiveCamera,g:GraphicsSettings){
    const uni=street.material.uniforms,time=w.u.uTime.value;
    if(g.reflection==='off'){uni.uHasWet.value=0;return;}
    const factor=g.reflection==='full'?.85:.49,scale=Math.min(factor,Math.sqrt((phone?380000:1400000)/(size.x*size.y)));
    const width=Math.max(2,Math.ceil(size.x*scale)),height=Math.max(2,Math.ceil(size.y*scale));
    if(mirror.width!==width||mirror.height!==height){mirror.setSize(width,height);last=-1e5;}
    if(uni.uHasWet.value&&time>=last&&time-last<1/Number(g.reflectionRate)-.0008&&lastView===c.fov&&prevPos.distanceToSquared(c.position)<.025&&prevRot.angleTo(c.quaternion)<.007)return;
    const station=-c.position.z;
    normal.set(0,1,slope(station)).normalize();
    plane.setFromNormalAndCoplanarPoint(normal,target.set(c.position.x,level(station),c.position.z));
    bounce.position.copy(c.position).addScaledVector(normal,-2*plane.distanceToPoint(c.position));
    c.getWorldDirection(dir).reflect(normal);
    up.set(0,1,0).applyQuaternion(c.quaternion).reflect(normal);bounce.up.copy(up);
    bounce.layers.enable(7);bounce.lookAt(target.copy(bounce.position).add(dir));
    bounce.projectionMatrix.copy(c.projectionMatrix);bounce.projectionMatrixInverse.copy(c.projectionMatrixInverse);bounce.updateMatrixWorld();
    vp.multiplyMatrices(bounce.projectionMatrix,bounce.matrixWorldInverse);
    uni.uReflectVP.value.copy(vp);
    const {uPlane,uMirror,uHeight}=w.u;
    uPlane.value.set(normal.x,normal.y,normal.z,plane.constant);uMirror.value=1;uHeight.value=height;
    street.mesh.visible=false;
    try{r.setRenderTarget(mirror);r.render(scene,bounce);}
    finally{street.mesh.visible=true;uMirror.value=0;}
    uni.uWet.value=mirror.texture;uni.uHasWet.value=1;
    last=time;prevPos.copy(c.position);prevRot.copy(c.quaternion);lastView=c.fov;
  }
  function render(r:THREE.WebGLRenderer,c:THREE.PerspectiveCamera,g:GraphicsSettings){
    const before=r.getRenderTarget(),auto=r.autoClear;
    r.getDrawingBufferSize(size);
    const samples=phone||g.resolution==='balanced'?0:4;
    if(lastSamples!==samples){picture.samples=samples;picture.dispose();lastSamples=samples;}
    const scale=Math.min(1,Math.sqrt((phone?1450000:g.reflection==='full'?6900000:4500000)/(size.x*size.y)));
    size.set(Math.max(2,Math.round(size.x*scale)),Math.max(2,Math.round(size.y*scale)));
    if(picture.width!==size.x||picture.height!==size.y){
      picture.setSize(size.x,size.y);
      vapour.setSize(Math.ceil(size.x*(phone?.72:.9)),Math.ceil(size.y*(phone?.72:.9)));
      for(const h of halos)h.setSize(Math.max(1,Math.ceil(size.x/4)),Math.max(1,Math.ceil(size.y/4)));
      texel.value.set(1/size.x,1/size.y);lightTexel.value.set(1/halos[0].width,1/halos[0].height);
    }
    try{
      r.autoClear=true;w.quality(g);
      // The reflection pass precedes the depth resolve. Never bind last frame’s depth
      // to that pass, particularly after a resize or an MSAA mode change.
      w.u.uOpaque.value=null;
      reflection(r,c,g);
      w.u.uHeight.value=size.y;
      r.setRenderTarget(picture);r.render(scene,c);
      // Resolve opaque depth before drawing steam. This also keeps contact shadows
      // from outlining solid objects hidden behind a dense plume.
      w.u.uOpaque.value=picture.depthTexture;
      w.u.uClip.value.set(1/vapour.width,1/vapour.height,c.near,c.far);
      const alpha=r.getClearAlpha(),mask=c.layers.mask;
      r.getClearColor(saveClear);r.setClearColor(0,0);c.layers.set(7);
      try{r.setRenderTarget(vapour);r.render(scene,c);}
      finally{r.setClearColor(saveClear,alpha);c.layers.mask=mask;}
      if(g.bloom!=='off'){draw(r,halos[0],haze);draw(r,halos[1],diffuse);}
      print.uniforms.uNear.value=c.near;print.uniforms.uFar.value=c.far;
      print.uniforms.uBloom.value=g.bloom==='off'?0:g.bloom==='full'?1.34:1;
      print.uniforms.uAO.value=g.shadows==='off'||phone?0:1-.94*w.u.uHaze.value;
      draw(r,before,print);
    }finally{r.autoClear=auto;r.setRenderTarget(before);}
  }
  return {render,dispose(){
    for(const t of [mirror,picture,vapour,...halos])t.dispose();
    picture.depthTexture?.dispose();
    for(const m of [print,haze,diffuse])m.dispose();quad.dispose();
  }};
}
