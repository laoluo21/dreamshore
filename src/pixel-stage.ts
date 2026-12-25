import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { GraphicsSettings } from './performance.ts';

interface StageOptions {
  height?:number;
  bloom?:number;
  outline?:number;
  /** A mirrored floor, restricted to the terrace and excluding the sea below. */
  floor?:number;
  extent?:[number,number,number,number];
}

/** The pixel grid belongs to the 3D scene. Touch controls and captions stay at native resolution. */
export function createPixelStage(scene:THREE.Scene, clock:THREE.IUniform<number>, options:StageOptions={}) {
  scene.userData.sceneryMode='geometry';
  scene.userData.customLighting=true;
  // The common return door uses lit materials. The painted scenery has its own colours.
  if (!scene.children.some(c=>c instanceof THREE.Light))
    scene.add(new THREE.HemisphereLight('#fff8f8','#cad5ec',1.85));
  const grid=new THREE.Vector2(1,1);
  const screen=new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
    samples:scene.userData.appleMobile?0:4,depthTexture:new THREE.DepthTexture(1,1)
  });
  const finish=new THREE.ShaderMaterial({
    uniforms:{frame:{value:screen.texture},depth:{value:screen.depthTexture},grid:{value:grid},
      bloom:{value:1},outline:{value:options.outline??.22},near:{value:.08}},
    depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`varying vec2 tex;void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 tex;
      uniform sampler2D frame,depth;
      uniform vec2 grid;
      uniform float bloom,outline,near;
      vec3 bright(vec2 p){return max(texture2D(frame,p).rgb-.54,vec3(0.));}
      float invZ(vec2 p){return 1.-texture2D(depth,p).x;}
      void main(){
        vec2 p=(floor(tex*grid)+.5)/grid,dx=vec2(1./grid.x,0.),dy=vec2(0.,1./grid.y);
        vec3 ink=texture2D(frame,p).rgb;
        float z=invZ(p);
        float edge=z-min(min(invZ(p+dx),invZ(p-dx)),min(invZ(p+dy),invZ(p-dy)));
        float line=smoothstep(.08,.36,edge/max(z,.0001))*smoothstep(near/38.,near/12.,z);
        ink*=1.-line*outline;
        vec3 haze=bright(p+dx)+bright(p-dx)+bright(p+dy)+bright(p-dy);
        vec3 halo=bright(p+2.*(dx+dy))+bright(p-2.*(dx+dy))+bright(p+2.*(dx-dy))+bright(p-2.*(dx-dy));
        vec3 c=sRGBTransferOETF(vec4(ink+bloom*(.061*haze+.029*halo),1.)).rgb;
        gl_FragColor=vec4(floor(clamp(c,0.,1.)*60.+.5)/60.,1.);
      }`
  });
  const quad=new FullScreenQuad(finish);
  const mirror=new THREE.PerspectiveCamera();
  let reflectedAt=-Infinity;
  const level=options.floor;
  const reflection=level===undefined?null:new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  const withMirror={value:true};
  let floor:THREE.Mesh|undefined;
  if (reflection && level!==undefined) {
    const [left,right,front,back]=options.extent??[-7,7,-4.1,6.5];
    const surface=new THREE.ShaderMaterial({
      uniforms:{grid:{value:grid},image:{value:reflection.texture},withMirror,clock},
      vertexShader:`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
      fragmentShader:`
        varying vec3 world;
        uniform sampler2D image;
        uniform vec2 grid;
        uniform bool withMirror;
        uniform float clock;
        void main(){
          vec2 uv=gl_FragCoord.xy/grid; uv.y=1.-uv.y;
          vec2 p=world.xz;
          float band=sin(dot(p,vec2(1.2,1.8))+.32*sin(p.y*2.));
          float wash=.44+.18*band+.12*cos(p.x*2.2-p.y*.45)+.19*cos(.83*p.y);
          vec3 glass=mix(vec3(.006,.255,.88),vec3(.29,.78,1.),clamp(wash,0.,1.));
          vec3 reflected=withMirror?texture2D(image,uv).rgb:glass;
          vec2 tile=abs(fract((p+.02)/2.)-.5);
          float joint=smoothstep(.494,.5,max(tile.x,tile.y));
          float shimmer=.5+.5*sin(.58*clock+p.x*1.8+p.y*.8);
          vec3 surface=mix(glass,reflected,.51+.06*shimmer);
          surface+=vec3(.10,.13,.17)*joint;
          gl_FragColor=vec4(surface,1.);
        }`
    });
    floor=new THREE.Mesh(new THREE.PlaneGeometry(right-left,back-front).rotateX(-Math.PI/2),surface);
    floor.name='蓝水晶地面 · 琴影';floor.position.set((left+right)/2,level,(front+back)/2);scene.add(floor);
  }
  return {
    render(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings) {
      const h=options.height??320;
      const height=Math.round(camera.aspect<1?h*1.5:h), width=Math.max(1,Math.round(height*camera.aspect));
      screen.setSize(width,height);grid.set(width,height);
      finish.uniforms.near.value=camera.near;
      finish.uniforms.bloom.value=(options.bloom??1)*(graphics.bloom==='off'?0:graphics.bloom==='full'?1.38:1);
      const previous=renderer.getRenderTarget();
      try{
        if(reflection&&floor&&level!==undefined){
          const now=performance.now();
          const moved=mirror.position.x!==camera.position.x||mirror.position.z!==camera.position.z||
            mirror.position.y!==2*level-camera.position.y||mirror.rotation.y!==camera.rotation.y||
            mirror.rotation.x!==-camera.rotation.x||!mirror.projectionMatrix.equals(camera.projectionMatrix);
          withMirror.value=graphics.reflection!=='off';
          if(!withMirror.value)reflectedAt=-Infinity;
          else if(moved||reflection.width!==width||reflection.height!==height||now-reflectedAt>=1000/Number(graphics.reflectionRate)-.75){
            reflectedAt=now;
            reflection.setSize(width,height);
            mirror.projectionMatrix.copy(camera.projectionMatrix);
            mirror.position.copy(camera.position);mirror.position.y=2*level-camera.position.y;
            mirror.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ');
            floor.visible=false;
            renderer.setRenderTarget(reflection);
            renderer.render(scene,mirror);
          }
          floor.visible=true;
        }
        renderer.setRenderTarget(screen);renderer.render(scene,camera);
        renderer.setRenderTarget(previous);quad.render(renderer);
      }finally{
        if(floor)floor.visible=true;
        renderer.setRenderTarget(previous);
      }
    },
    dispose(){screen.dispose();reflection?.dispose();finish.dispose();quad.dispose();}
  };
}
