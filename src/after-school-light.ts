import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { ThemeRoom } from './room-kit.ts';

// The gate, shop and courts are one continuous exterior. Resolve their depth
// once, so small details still cast contact shadows under the awnings.
export function schoolLight(scene:THREE.Scene, sun:THREE.DirectionalLight, direction:THREE.Vector3):
  Required<Pick<ThemeRoom,'render'|'dispose'>> {
  const mobile=!!scene.userData.appleMobile || (typeof navigator!=='undefined' && navigator.maxTouchPoints>0 && /Android/i.test(navigator.userAgent));
  const size=new THREE.Vector2();
  const lens=new THREE.Vector2();
  const clip=new THREE.Vector2();
  const pixel=new THREE.Vector2();
  const source=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(1,1),
    samples:mobile?0:4,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,
  });
  const film=new THREE.ShaderMaterial({
    depthWrite:false,depthTest:false,
    uniforms:{
      frame:{value:source.texture},depthMap:{value:source.depthTexture},clip:{value:clip},
      lens:{value:lens},pixel:{value:pixel},glow:{value:1},contact:{value:true},
    },
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D frame,depthMap;
      uniform vec2 clip,lens,pixel;
      uniform float glow;
      uniform bool contact;
      vec3 at(vec2 uv){
        float z=clip.x/(clip.y-texture2D(depthMap,uv).r);
        return vec3((uv*2.-1.)*lens,-1.)*z;
      }
      vec3 tangent(vec3 p,vec2 offset){
        vec3 a=at(coord+offset)-p,b=p-at(coord-offset);
        return abs(a.z)<abs(b.z)?a:b;
      }
      float corners(vec3 p){
        // Pick the continuous neighbour at silhouettes, then integrate the
        // visible hemisphere over a short spiral in camera space.
        vec3 dx=tangent(p,vec2(pixel.x,0.)),dy=tangent(p,vec2(0.,pixel.y));
        vec3 n=normalize(cross(dx,dy));
        float footprint=-2.*p.z*pixel.y*lens.y;
        float radius=clamp(footprint*26.,.052,.62);
        float reach=min(radius/footprint,32.);
        vec2 axis=vec2(.891,.454);
        float occ=0.;
        for(int i=0;i<14;++i){
          float f=(float(i)+1.)/14.;
          vec2 offset=floor(axis*(1.5+reach*f*f)+.5)*pixel;
          vec3 d=at(coord+offset)-p;
          float r=max(length(d),.00001);
          occ+=max(dot(d,n)/r-.065,0.)*(1.-smoothstep(.09*radius,radius,r));
          axis=mat2(-.73737,.67549,-.67549,-.73737)*axis;
        }
        return min(.54,occ*.108);
      }
      void main(){
        vec3 p=at(coord);
        vec3 c=textureLod(frame,coord,0.).rgb;
        if(contact && p.z> -57.) c*=1.-corners(p)*(1.-smoothstep(35.,57.,-p.z));
        // Broad, warm halation from the sun, white facings and shop light box.
        if(glow>0.){
          float lod=clamp(log2(.012/pixel.y),2.,5.);
          vec3 veil=textureLod(frame,coord,lod).rgb*.58+textureLod(frame,coord,lod+1.85).rgb*.42;
          c+=glow*vec3(1.12,.96,.72)*veil*smoothstep(.26,1.18,max(veil.r,veil.g));
        }
        // Weak amber scatter over long sight lines. Leave nearby signs and
        // deep shade legible and let the skydome handle its own horizon.
        float depth=-p.z;
        float distanceMist=smoothstep(16.,108.,depth)*(1.-smoothstep(250.,460.,depth));
        c=mix(c,vec3(.87,.69,.49),distanceMist*.093);
        float l=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(l),c,1.06);
        c*=mix(vec3(.91,1.,1.084),vec3(1.078,1.015,.974),smoothstep(.045,.67,l));
        vec2 edge=coord-.5;
        c*=1.-.34*dot(edge,edge);
        gl_FragColor=vec4(max(c,vec3(0.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor.rgb+=.012*(grain-.5);
      }`
  });
  const quad=new FullScreenQuad(film);

  return {
    render(renderer,camera,graphics){
      // The route spans over 260 metres. Keep a high-resolution shadow
      // window near the player, with hysteresis to protect cached shadows.
      const {x,z}=camera.position;
      if(Math.abs(x-sun.target.position.x)>24 || Math.abs(z-sun.target.position.z)>24){
        sun.target.position.set(16*Math.round(x/16),0,16*Math.round(z/16));
        sun.position.copy(sun.target.position).addScaledVector(direction,141);
        renderer.shadowMap.needsUpdate=true;
      }
      renderer.getDrawingBufferSize(size);
      // At Retina resolutions the 4x multisample buffer alone can exceed
      // 300 MB. Keep the native image and reserve MSAA for smaller buffers.
      const samples=mobile||size.x*size.y>4000000?0:4;
      if(source.samples!==samples){source.dispose();source.samples=samples;}
      source.setSize(size.x,size.y);
      pixel.set(1/size.x,1/size.y);
      lens.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
      clip.set(camera.near*camera.far/(camera.far-camera.near),camera.far/(camera.far-camera.near));
      film.uniforms.glow.value=graphics.bloom==='off'?0:graphics.bloom==='full'?.33:.2;
      film.uniforms.contact.value=graphics.shadows!=='off' && (graphics.shadows==='live'||(!mobile&&graphics.resolution==='native'));
      const previous=renderer.getRenderTarget();
      try{
        renderer.setRenderTarget(source);
        renderer.render(scene,camera);
        renderer.setRenderTarget(previous);
        quad.render(renderer);
      }finally{renderer.setRenderTarget(previous);}
    },
    dispose(){source.dispose();film.dispose();quad.dispose();}
  };
}
