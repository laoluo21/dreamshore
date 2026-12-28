import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';
import {PRINT} from './roche-plan.ts';

/** 洛希极限 · the camera. One frame holds a blade of grass at arm's length and a mountain sixty kilometres off, so it is exposed in two halves that share one depth buffer; then it is printed. */
const screen='out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms:Record<string,THREE.IUniform>,fragmentShader:string,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader:screen,fragmentShader:'precision highp float;in vec2 vUv;layout(location=0) out vec4 o;\n'+fragmentShader,depthTest:false,depthWrite:false,blending:THREE.NoBlending,...extra});
const u=(value:unknown):THREE.IUniform=>({value});
const vec=(v:readonly number[])=>`vec3(${v.map(x=>x.toFixed(4)).join(',')})`;
export const NEAR_END=420,FAR_END=96000;

export function createRocheStage(scene:THREE.Scene,phone:boolean,time:THREE.IUniform<number>){
  const half=THREE.HalfFloatType,frame=new THREE.WebGLRenderTarget(1,1,{type:half,samples:4,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});
  const chain=Array.from({length:6},()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false})),shade=[0,1].map(()=>new THREE.WebGLRenderTarget(1,1,{depthBuffer:false}));
  const quad=new FullScreenQuad(),near=new THREE.PerspectiveCamera(),far=new THREE.PerspectiveCamera();near.matrixAutoUpdate=far.matrixAutoUpdate=false;
  const draw=(r:THREE.WebGLRenderer,m:THREE.Material,to:THREE.WebGLRenderTarget|null)=>{quad.material=m;r.setRenderTarget(to);quad.render(r);};
  const inverse=u(new THREE.Matrix4()),project=u(new THREE.Matrix4()),texel=u(new THREE.Vector2()),aoTexel=u(new THREE.Vector2()),size=u(new THREE.Vector2(1,1));
  const occlusion=pass({uDepth:u(frame.depthTexture),uInverse:inverse,uProject:project,uTexel:texel,uTaps:u(10)},`
    uniform sampler2D uDepth;uniform mat4 uInverse,uProject;uniform vec2 uTexel;uniform float uTaps;
    vec3 at(vec2 q){q=(floor(clamp(q,vec2(0.),vec2(.99999))/uTexel)+.5)*uTexel;vec4 p=uInverse*vec4(q*2.-1.,min(texture(uDepth,q).x*2.,1.)*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec2 m=(floor(vUv/uTexel+.25)+.5)*uTexel;vec3 p=at(m);if(p.z<-70.){o=vec4(1.);return;}
      vec3 r=at(m+vec2(uTexel.x,0.))-p,l=p-at(m-vec2(uTexel.x,0.)),t=at(m+vec2(0.,uTexel.y))-p,b=p-at(m-vec2(0.,uTexel.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b,n=normalize(cross(dx,dy));
      float R=mix(.34,1.3,smoothstep(2.,30.,-p.z)),k=min(R*uProject[1][1]*.5/-p.z,.16);float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831,s=0.;float asp=uProject[0][0]/uProject[1][1];
      for(float i=0.;i<uTaps;i++){float a=i*2.3999632+j,q=(i+.5)/uTaps;vec3 d=at(m+vec2(cos(a)*asp,sin(a))*q*k)-p;float e=length(d);s+=max(0.,dot(n,d)/max(e,1e-4)-.12)*smoothstep(R*1.5,R*.3,e);}
      o=vec4(clamp(1.-s/uTaps*2.3,0.,1.),0.,0.,1.);}`);
  const smooth_=pass({map:u(null),uDepth:u(frame.depthTexture),uInverse:inverse,uTexel:aoTexel,axis:u(new THREE.Vector2())},`
    uniform sampler2D map,uDepth;uniform mat4 uInverse;uniform vec2 uTexel,axis;float z(vec2 q){vec4 p=uInverse*vec4(0.,0.,min(texture(uDepth,q).x*2.,1.)*2.-1.,1.);return p.z/p.w;}
    void main(){float c=z(vUv),s=0.,w=0.;for(float i=-3.;i<=3.;i++){vec2 q=vUv+axis*uTexel*i;float k=exp(-i*i*.16)*exp(-abs(z(q)-c)*(6./max(1.,-c*.25)));s+=texture(map,q).r*k;w+=k;}o=vec4(s/w,0.,0.,1.);}`);
  const down=pass({map:u(null),texel:u(new THREE.Vector2()),first:u(0)},`uniform sampler2D map;uniform vec2 texel;uniform float first;
    vec3 t(vec2 q){vec3 c=min(texture(map,vUv+q*texel).rgb,vec3(30.));return first>.5?c/(1.+max(c.r,max(c.g,c.b))*.05):c;}
    void main(){vec3 c=t(vec2(0.))*.25+(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125+(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;o=vec4(c,1.);}`);
  const up=pass({map:u(null),texel:u(new THREE.Vector2())},`uniform sampler2D map;uniform vec2 texel;
    void main(){vec3 c=texture(map,vUv).rgb*4.;c+=(texture(map,vUv+texel*vec2(1.,0.)).rgb+texture(map,vUv-texel*vec2(1.,0.)).rgb+texture(map,vUv+texel*vec2(0.,1.)).rgb+texture(map,vUv-texel*vec2(0.,1.)).rgb)*2.;c+=texture(map,vUv+texel).rgb+texture(map,vUv-texel).rgb+texture(map,vUv+texel*vec2(1.,-1.)).rgb+texture(map,vUv-texel*vec2(1.,-1.)).rgb;o=vec4(c/16.,1.);}`,{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const print=pass({uFrame:u(frame.texture),uBloom:u(chain[0].texture),uAo:u(shade[0].texture),uSize:size,uSoft:u(.1),uGain:u(1),uAoOn:u(0),uTime:time,uExposure:u(1),uDust:u(1),uFade:u(0),uScope:u(0),uTint:u(new THREE.Color(1,1,1))},`
    uniform sampler2D uFrame,uBloom,uAo;uniform vec2 uSize;uniform float uSoft,uGain,uAoOn,uTime,uExposure,uDust,uFade,uScope;uniform vec3 uTint;
    float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    vec3 look(vec2 q){vec4 c=texture(uFrame,q);vec3 k=max(c.rgb,vec3(0.));if(uAoOn>.5)k*=mix(vec3(1.),pow(vec3(texture(uAo,q).r),vec3(.88,1.,1.08)),clamp(c.a,0.,1.));return k/(1.+max(k.r,max(k.g,k.b)));}
    vec3 film(vec3 x){return clamp(x*(2.5*x+.03)/(x*(2.38*x+.6)+.145),0.,1.);}
    /* what sticks to old film: specks and a few curled hairs; a new set eight times a second, most sets nearly clean */
    float dust(vec2 p){float t=floor(uTime*8.),s=0.;vec2 g=p*7.;vec2 c=floor(g),f=fract(g);float r=hash(c+t*3.17);if(r>.993){vec2 m=vec2(hash(c+t+1.3),hash(c+t+7.7))*.8+.1;s+=smoothstep(.030+.03*hash(c+t+2.),.008,length((f-m)*vec2(1.,.6+hash(c+t+4.))))*(.35+.5*hash(c+t+9.));}
      g=p*2.3+11.;c=floor(g);f=fract(g)-.5;r=hash(c+floor(uTime*8./3.)*5.1);if(r>.945){float a=r*400.;f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;float w=f.y-.9*f.x*f.x*sin(a*3.)*2.2+.03*sin(f.x*22.+a);s+=smoothstep(.0052,.0012,abs(w))*smoothstep(.10,.06,abs(f.x))*.42;}return s;}
    void main(){
      vec2 c=vUv-.5;float asp=uSize.x/uSize.y,r2=dot(c*vec2(min(asp,1.),min(1./asp,1.)),c*vec2(min(asp,1.),min(1./asp,1.)));vec2 q=vUv,px=1./uSize;vec3 col=look(q);
      vec3 blur=(look(q+vec2(px.x,0.))+look(q-vec2(px.x,0.))+look(q+vec2(0.,px.y))+look(q-vec2(0.,px.y)))*.25;col+=(col-blur)*(.16-.7*smoothstep(.10,.34,r2));col=clamp(col,vec3(0.),vec3(.988));
      vec2 ca=c*r2*.0034;vec3 a=look(q+ca),b=look(q-ca);col.r=clamp(col.r+(a.r-look(q).r)*.6,0.,.988);col.b=clamp(col.b+(b.b-look(q).b)*.6,0.,.988);col/=max(1.-max(col.r,max(col.g,col.b)),.01);
      vec3 bloom=texture(uBloom,q).rgb*uGain;col=mix(col,bloom,uSoft)+max(bloom-.9,0.)*vec3(.10,.055,.03)*uSoft*4.;
      col*=uExposure*uTint*(1.-r2*.42);
      /* two round eyes that run together: the coin telescope */
      if(uScope>0.){vec2 p=c*vec2(asp,1.)/min(1.,asp*.98);float d=min(length(p-vec2(.150,0.)),length(p+vec2(.150,0.))),m=smoothstep(.352,.325,d);col*=mix(1.,m*(1.-.55*smoothstep(.16,.345,d))+.0,uScope);}
      col=film(col);
      col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
      col=${vec(PRINT.lo)}+(${vec(PRINT.hi)}-${vec(PRINT.lo)})*col;float l=dot(col,vec3(.25,.65,.10));
      col+=(vec3(.93,.92,.88)-col)*dust(c*vec2(asp,1.)*1.0)*.62*uDust;col=mix(col,vec3(.045,.036,.036),uFade);
      float g=hash(floor(gl_FragCoord.xy)+fract(uTime*7.31)*vec2(311.,197.))-.5;col+=g*(.022-.009*l);o=vec4(col,1.);
    }`);
  const last=new THREE.Vector2(),buffer=new THREE.Vector2(),before:((r:THREE.WebGLRenderer)=>void)[]=[];let ready=false;
  const api={
    exposure:print.uniforms.uExposure as THREE.IUniform<number>,fade:print.uniforms.uFade as THREE.IUniform<number>,dust:print.uniforms.uDust as THREE.IUniform<number>,scope:print.uniforms.uScope as THREE.IUniform<number>,tint:print.uniforms.uTint.value as THREE.Color,
    /** things to be drawn once, before the first frame, when their pictures have arrived */
    prepare(work:(r:THREE.WebGLRenderer)=>void){before.push(work);ready=true;},
    get pending(){return !ready;},
    /** `sky` and whatever else only belongs in the far half */
    farOnly:[] as THREE.Object3D[],nearOnly:[] as THREE.Object3D[],
    /** a small world of its own, laid over both halves: soft things, which must see what is behind them */
    air:undefined as THREE.Scene|undefined,
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings,to?:THREE.WebGLRenderTarget){
      const previous=to??renderer.getRenderTarget(),auto=renderer.autoClear;renderer.autoClear=true;
      if(!ready){renderer.setRenderTarget(previous);renderer.clear();renderer.autoClear=auto;return;}
      while(before.length)before.shift()!(renderer);
      if(to)buffer.set(to.width,to.height);else renderer.getDrawingBufferSize(buffer);
      if(!last.equals(buffer)){last.copy(buffer);frame.setSize(buffer.x,buffer.y);(size.value as THREE.Vector2).copy(buffer);for(const t of shade)t.setSize(Math.max(1,Math.round(buffer.x*.5)),Math.max(1,Math.round(buffer.y*.5)));(aoTexel.value as THREE.Vector2).set(1/shade[0].width,1/shade[0].height);(texel.value as THREE.Vector2).set(1/buffer.x,1/buffer.y);}
      const gl=renderer.getContext();
      try{
        camera.updateMatrixWorld();
        const aim=(c:THREE.PerspectiveCamera,n:number,f:number)=>{c.fov=camera.fov;c.aspect=camera.aspect;c.zoom=camera.zoom;c.near=n;c.far=f;c.view=camera.view;c.filmOffset=camera.filmOffset;c.updateProjectionMatrix();c.matrix.copy(camera.matrixWorld);c.matrixWorld.copy(camera.matrixWorld);c.matrixWorldInverse.copy(camera.matrixWorldInverse);c.matrixWorldAutoUpdate=false;};
        aim(near,camera.near,NEAR_END);aim(far,NEAR_END-25,FAR_END);
        renderer.setRenderTarget(frame);renderer.clear();renderer.autoClear=false;const seen=(l:THREE.Object3D[],v:boolean)=>{for(const x of l)x.visible=v;},was=[...api.farOnly,...api.nearOnly].map(x=>x.visible);
        seen(api.farOnly,false);gl.depthRange(0,.5);renderer.render(scene,near);
        api.farOnly.forEach((x,i)=>x.visible=was[i]);seen(api.nearOnly,false);gl.depthRange(.5,1);renderer.render(scene,far);api.nearOnly.forEach((x,i)=>x.visible=was[i+api.farOnly.length]);if(api.air?.visible){gl.depthRange(0,.5);renderer.render(api.air,near);}gl.depthRange(0,1);renderer.autoClear=true;
        (inverse.value as THREE.Matrix4).copy(near.projectionMatrixInverse);(project.value as THREE.Matrix4).copy(near.projectionMatrix);
        const ao=graphics.shadows!=='off'&&!phone;print.uniforms.uAoOn.value=ao?1:0;
        if(ao){draw(renderer,occlusion,shade[1]);smooth_.uniforms.map.value=shade[1].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(1,0);draw(renderer,smooth_,shade[0]);smooth_.uniforms.map.value=shade[0].texture;(smooth_.uniforms.axis.value as THREE.Vector2).set(0,1);draw(renderer,smooth_,shade[1]);print.uniforms.uAo.value=shade[1].texture;}
        const full=graphics.bloom==='full',levels=full?6:5;let from:THREE.Texture=frame.texture,fw=buffer.x,fh=buffer.y,w=Math.round(buffer.x/(full?2:4)),h=Math.round(buffer.y/(full?2:4));
        for(let i=0;i<levels;i++){chain[i].setSize(Math.max(1,w),Math.max(1,h));down.uniforms.map.value=from;(down.uniforms.texel.value as THREE.Vector2).set(1/fw,1/fh);down.uniforms.first.value=i===0?1:0;draw(renderer,down,chain[i]);from=chain[i].texture;fw=chain[i].width;fh=chain[i].height;w=Math.round(w/2);h=Math.round(h/2);}
        renderer.autoClear=false;for(let i=levels-1;i>0;i--){up.uniforms.map.value=chain[i].texture;(up.uniforms.texel.value as THREE.Vector2).set(1/chain[i].width,1/chain[i].height);draw(renderer,up,chain[i-1]);}renderer.autoClear=true;
        print.uniforms.uGain.value=1/levels;print.uniforms.uSoft.value=graphics.bloom==='off'?0:.075;draw(renderer,print,previous);
      }finally{gl.depthRange(0,1);renderer.autoClear=auto;renderer.setRenderTarget(previous);}
    },
    dispose(){frame.depthTexture?.dispose();for(const t of [frame,...chain,...shade])t.dispose();for(const m of [occlusion,smooth_,down,up,print])m.dispose();quad.dispose();},
  };
  return api;
}
export type RocheStage=ReturnType<typeof createRocheStage>;
