import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import type {GraphicsSettings} from './performance.ts';
import type {TrainLight} from './last-train-light.ts';
import {common,sunChunk} from './last-train-light.ts';
import {CAR} from './last-train-kit.ts';

const screen='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(uniforms:Record<string,THREE.IUniform>,fragmentShader:string,extra:THREE.ShaderMaterialParameters={})=>new THREE.ShaderMaterial({
  uniforms,vertexShader:screen,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,...extra});
/** Objects standing in the sea draw on this layer as well, for the mirror image. */
export const SEA_LAYER=3;

/** Linear HDR scene, dust in the sunbeams, a diffusion-filter bloom, then one roll of slightly faded film. */
export function createTrainStage(scene:THREE.Scene,light:TrainLight,water:number,advance:()=>void){
  const u=light.uniforms,half=THREE.HalfFloatType,phone=!!scene.userData.appleMobile;
  const frame=new THREE.WebGLRenderTarget(1,1,{type:half,samples:phone?0:4,depthTexture:new THREE.DepthTexture(1,1,THREE.UnsignedIntType)});
  const mirrored=new THREE.WebGLRenderTarget(1,1,{type:half}),beams=new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false});
  const chain=Array.from({length:6},()=>new THREE.WebGLRenderTarget(1,1,{type:half,depthBuffer:false}));
  const mirror=new THREE.PerspectiveCamera(),quad=new FullScreenQuad();
  mirror.layers.set(SEA_LAYER);
  const mirrorMap={value:mirrored.texture},mirrorOn={value:0};
  let clouds:THREE.WebGLRenderTarget|undefined,source:THREE.Texture|undefined;

  const pack=pass({map:{value:null}},`varying vec2 vUv;uniform sampler2D map;
    void main(){float y=vUv.y*.9985+.0007;gl_FragColor=vec4(texture2D(map,vec2(vUv.x,(2.+y)/3.)).r,texture2D(map,vec2(vUv.x,(1.+y)/3.)).r,texture2D(map,vec2(vUv.x,y/3.)).r,1.);}`);
  const inverse={value:new THREE.Matrix4()},eye={value:new THREE.Vector3()},steps={value:12};
  const shaft=pass({...u,uDepth:{value:frame.depthTexture},uInverse:inverse,uEye:eye,uSteps:steps},common+sunChunk+`
    varying vec2 vUv;uniform sampler2D uDepth;uniform mat4 uInverse;uniform vec3 uEye;uniform float uSteps;
    void main(){
      vec4 w=uInverse*vec4(vUv*2.-1.,texture2D(uDepth,vUv).x*2.-1.,1.);
      vec3 ray=w.xyz/w.w-uEye;float far=length(ray);ray/=far;
      vec3 lo=(vec3(${(-CAR.W).toFixed(2)},0.,${CAR.ZE.toFixed(2)})-uEye)/ray,hi=(vec3(${CAR.W.toFixed(2)},${(CAR.CEIL-.1).toFixed(2)},6.)-uEye)/ray;
      vec3 a=min(lo,hi),b=max(lo,hi);float t0=max(max(a.x,a.y),max(a.z,0.)),t1=min(min(b.x,min(b.y,b.z)),min(far,19.));
      if(t1<=t0||dot(uLightCol,vec3(1.))<.02){gl_FragColor=vec4(0.);return;}
      float dt=(t1-t0)/uSteps,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),s=0.;
      for(float i=0.;i<uSteps;i++){
        vec3 P=uEye+ray*(t0+(i+j)*dt);
        float smoke=.62+.76*texture2D(uNoise,P.zy*.16+vec2(uTime*.006,uTime*-.004)+P.x*.11).r;
        s+=sunlit(P)*smoke;
      }
      float mu=dot(ray,uLight),g=.46,phase=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5);
      gl_FragColor=vec4(uLightCol*(1.-exp(-s*dt*.050))*(.045+.21*phase),1.);
    }`);
  const down=pass({map:{value:null},texel:{value:new THREE.Vector2()},first:{value:0}},`varying vec2 vUv;uniform sampler2D map;uniform vec2 texel;uniform float first;
    vec3 t(vec2 o){vec3 c=texture2D(map,vUv+o*texel).rgb;return first>.5?min(c,vec3(14.))/(1.+max(c.r,max(c.g,c.b))*.10):c;}
    void main(){vec3 c=t(vec2(0.))*.25;c+=(t(vec2(1.,1.))+t(vec2(-1.,1.))+t(vec2(1.,-1.))+t(vec2(-1.,-1.)))*.125;
      c+=(t(vec2(2.,0.))+t(vec2(-2.,0.))+t(vec2(0.,2.))+t(vec2(0.,-2.)))*.0625;gl_FragColor=vec4(c,1.);}`);
  const up=pass({map:{value:null},texel:{value:new THREE.Vector2()},gain:{value:1}},`varying vec2 vUv;uniform sampler2D map;uniform vec2 texel;uniform float gain;
    void main(){vec3 c=texture2D(map,vUv).rgb*4.;
      c+=(texture2D(map,vUv+texel*vec2(1.,0.)).rgb+texture2D(map,vUv-texel*vec2(1.,0.)).rgb+texture2D(map,vUv+texel*vec2(0.,1.)).rgb+texture2D(map,vUv-texel*vec2(0.,1.)).rgb)*2.;
      c+=texture2D(map,vUv+texel).rgb+texture2D(map,vUv-texel).rgb+texture2D(map,vUv+texel*vec2(1.,-1.)).rgb+texture2D(map,vUv-texel*vec2(1.,-1.)).rgb;
      gl_FragColor=vec4(c*gain/16.,1.);}`,{transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
  const bloomGain={value:1},size={value:new THREE.Vector2(1,1)},soft={value:.1},shaftSize={value:new THREE.Vector2(1,1)};
  const develop=pass({uFrame:{value:frame.texture},uBloom:{value:chain[0].texture},uBeams:{value:beams.texture},uSoft:soft,uGain:bloomGain,uSize:size,uShaft:shaftSize,
    uTime:u.uTime,uExposure:u.uExposure,uTint:u.uTint,uStars:u.uStars,uRush:u.uRush},`
    varying vec2 vUv;uniform sampler2D uFrame,uBloom,uBeams;uniform vec2 uSize,uShaft;uniform vec3 uTint;uniform float uSoft,uGain,uTime,uExposure,uStars,uRush;
    float grain(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    vec3 film(vec3 x){ // Hable-style shoulder with a lifted toe
      x*=.86;vec3 a=x*(x*2.35+.035),b=x*(x*2.18+.62)+.115;return clamp(a/b,0.,1.);}
    void main(){
      vec2 c=vUv-.5;float r2=dot(c,c);
      vec2 ca=c*r2*(.0052+.03*uRush);
      vec3 col=vec3(texture2D(uFrame,vUv+ca).r,texture2D(uFrame,vUv).g,texture2D(uFrame,vUv-ca).b);
      vec2 o=1.3/uShaft;
      vec3 dust=(texture2D(uBeams,vUv+o).rgb+texture2D(uBeams,vUv-o).rgb+texture2D(uBeams,vUv+o*vec2(1.,-1.)).rgb+texture2D(uBeams,vUv+o*vec2(-1.,1.)).rgb)*.25;
      col+=dust;
      vec3 bloom=texture2D(uBloom,vUv).rgb*uGain;
      // Halation reddens the spill, like light bouncing off the back of the film.
      col=mix(col,bloom*vec3(1.06,.99,.95),uSoft);
      col*=uExposure*uTint*(1.-r2*.62);
      col=film(col);
      float l=dot(col,vec3(.2126,.7152,.0722));
      col=mix(vec3(l),col,1.10-.10*uStars);
      col+=vec3(.010,.014,.024)*(1.-l)*(1.-l);                 // faded blacks, a little blue
      col=mix(col,col*vec3(1.025,1.,.955),smoothstep(.35,.95,l)); // cream highlights
      col=mix(12.92*col,1.055*pow(max(col,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,col));
      float g=grain(floor(gl_FragCoord.xy)+fract(uTime*7.31)*vec2(311.,197.))-.5;
      col+=g*(.030-.014*l);
      gl_FragColor=vec4(col,1.);
    }`);
  const last=new THREE.Vector2(),buffer=new THREE.Vector2();
  let mirroredAt=-Infinity;const pose=new THREE.Matrix4(),posed=new THREE.Matrix4();
  function draw(renderer:THREE.WebGLRenderer,m:THREE.Material,to:THREE.WebGLRenderTarget|null){quad.material=m;renderer.setRenderTarget(to);quad.render(renderer);}
  return {
    mirrorMap,mirrorOn,
    setClouds(t:THREE.Texture){source=t;},
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings){
      advance();
      const previous=renderer.getRenderTarget(),auto=renderer.autoClear;
      renderer.getDrawingBufferSize(buffer);
      if(!last.equals(buffer)){
        last.copy(buffer);frame.setSize(buffer.x,buffer.y);size.value.copy(buffer);
        const k=Math.min(.5,Math.sqrt(760000/(buffer.x*buffer.y)));
        beams.setSize(Math.max(1,Math.round(buffer.x*k)),Math.max(1,Math.round(buffer.y*k)));shaftSize.value.set(beams.width,beams.height);
        mirroredAt=-Infinity;
      }
      try{
        if(source&&!clouds){
          clouds=new THREE.WebGLRenderTarget(phone?2048:4096,phone?512:1024,{depthBuffer:false,generateMipmaps:false});
          clouds.texture.wrapS=THREE.RepeatWrapping;clouds.texture.colorSpace=THREE.NoColorSpace;
          pack.uniforms.map.value=source;draw(renderer,pack,clouds);pack.uniforms.map.value=null;source.dispose();source=undefined;
          u.uClouds.value=clouds.texture;
        }
        camera.updateMatrixWorld();
        const reflect=graphics.reflection!=='off';mirrorOn.value=reflect?1:0;
        if(reflect){
          const now=performance.now();pose.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
          const full=graphics.reflection==='full',s=full?.75:.5,w=Math.max(1,Math.round(buffer.x*s)),h=Math.max(1,Math.round(buffer.y*s));
          if(!pose.equals(posed)||mirrored.width!==w||now-mirroredAt>=1000/Number(graphics.reflectionRate)-.75){
            mirroredAt=now;posed.copy(pose);mirrored.setSize(w,h);
            mirror.projectionMatrix.copy(camera.projectionMatrix);mirror.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
            mirror.position.copy(camera.position);mirror.position.y=2*water-camera.position.y;
            mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ');mirror.updateMatrixWorld();
            renderer.setRenderTarget(mirrored);const a=renderer.getClearAlpha();renderer.setClearAlpha(0);renderer.clear();
            renderer.render(scene,mirror);renderer.setClearAlpha(a);
          }
        }
        renderer.setRenderTarget(frame);renderer.render(scene,camera);
        renderer.autoClear=true;
        inverse.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);eye.value.copy(camera.position);
        steps.value=graphics.lighting==='full'?22:13;
        draw(renderer,shaft,beams);
        const levels=graphics.bloom==='off'?0:graphics.bloom==='full'?6:5;soft.value=levels?(graphics.bloom==='full'?.17:.145)*(.56+.44*light.sky.lamp):0;
        if(levels){
          let from:THREE.Texture=frame.texture,fw=buffer.x,fh=buffer.y,w=Math.round(buffer.x/2),h=Math.round(buffer.y/2);
          const limit=graphics.bloom==='full'?1:.5;if(limit<1){w=Math.round(w*.5);h=Math.round(h*.5);}
          for(let i=0;i<levels;i++){
            chain[i].setSize(Math.max(1,w),Math.max(1,h));down.uniforms.map.value=from;down.uniforms.texel.value.set(1/fw,1/fh);down.uniforms.first.value=i===0?1:0;
            draw(renderer,down,chain[i]);from=chain[i].texture;fw=chain[i].width;fh=chain[i].height;w=Math.round(w/2);h=Math.round(h/2);
          }
          renderer.autoClear=false;
          for(let i=levels-1;i>0;i--){up.uniforms.map.value=chain[i].texture;up.uniforms.texel.value.set(1/chain[i].width,1/chain[i].height);draw(renderer,up,chain[i-1]);}
          renderer.autoClear=true;bloomGain.value=1/levels;
        }
        draw(renderer,develop,previous);
      }finally{renderer.autoClear=auto;renderer.setRenderTarget(previous);}
    },
    dispose(){
      for(const t of [frame,mirrored,beams,...chain])t.dispose();clouds?.dispose();source?.dispose();
      for(const m of [pack,shaft,down,up,develop])m.dispose();quad.dispose();
    }
  };
}

