import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import type { GraphicsSettings } from './performance.ts';

export const WATER = -1.38;

/** Draw this world on its own pixel grid. The shared HDR compositor, other rooms
 * and the HTML controls keep their original resolution and tone mapping. */
export function onlineRenderer(scene: THREE.Scene, time: THREE.IUniform<number>) {
  const screen = new THREE.WebGLRenderTarget(1,1,{
    type:THREE.HalfFloatType, minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter,
    samples:scene.userData.appleMobile?0:4
  });
  const reflection = new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType});
  let reflectedAt=-Infinity;
  const mirrored = new THREE.PerspectiveCamera();
  mirrored.layers.set(1);
  const riverMaterial = new THREE.ShaderMaterial({
    uniforms:{skyline:{value:reflection.texture},time,hasMirror:{value:true}},
    vertexShader:`
      varying vec4 projected; varying vec3 world;
      void main(){
        vec4 p=modelMatrix*vec4(position,1.);
        world=p.xyz; projected=projectionMatrix*viewMatrix*p; gl_Position=projected;
      }`,
    fragmentShader:`
      uniform sampler2D skyline; uniform float time; uniform bool hasMirror;
      varying vec4 projected; varying vec3 world;
      float hash(vec2 p){return fract(sin(dot(mod(p,157.),vec2(27.51,63.13)))*1274.7);}
      float noise(vec2 p) {
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=projected.xy/projected.w*vec2(.5,-.5)+.5;
        vec2 p=world.xz;
        float row=floor(uv.y*274.);
        float wave=sin(row*.38+time*2.+p.x*.3)*.6+sin(row*.25+time*1.6)*.35;
        float flicker=hash(vec2(row,floor(time*7.)));
        float broad=noise(p*vec2(.33,1.28)+vec2(time*.35,.0));
        float fleck=noise(p*vec2(1.3,6.)+vec2(-time*.62,time*.18));
        float fresnel=smoothstep(3.,40.,length(cameraPosition.xz-p));
        vec2 wobble=vec2(wave*.014+(flicker-.5)*.010+(broad-.5)*.01,(fleck-.5)*.019);
        vec3 r=hasMirror?texture2D(skyline,clamp(uv+wobble,.002,.998)).rgb:vec3(.002,.024,.091);
        vec3 blue=mix(vec3(.0006,.008,.212),vec3(.001,.169,.52),floor((.55*broad+.45*fleck)*8.)/8.);
        blue*=.8+.24*sin(p.x*.67+p.y*.1+time*.36)+.14*fleck;
        vec3 c=mix(blue,r, .12+.26*fresnel);
        c+=max(r-vec3(.18),vec3(0.))*(.19+.42*fleck);
        c+=vec3(.08,.4,.57)*smoothstep(.78,.94,fleck)*broad;
        gl_FragColor=vec4(c,1.);
      }`
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(440,125).rotateX(-Math.PI/2),riverMaterial);
  water.position.set(0,WATER,-69);
  water.name='宝蓝江面 · 水平方波倒影';
  scene.add(water);
  const output = new THREE.ShaderMaterial({
    uniforms:{frame:{value:screen.texture},grid:{value:new THREE.Vector2()},bloom:{value:1}},
    depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D frame;uniform vec2 grid;uniform float bloom;
      vec3 bright(vec2 p){return max(texture2D(frame,p).rgb-.48,vec3(0.));}
      void main(){
        vec2 d=1./grid, uv=(floor(vUv*grid)+.5)*d;
        vec3 c=texture2D(frame,uv).rgb;
        vec2 a=vec2(d.x,0.),b=vec2(0.,d.y);
        vec3 nearLight=bright(uv+a)+bright(uv-a)+bright(uv+b)+bright(uv-b);
        vec3 farLight=bright(uv+d*2.)+bright(uv-d*2.)+bright(uv+2.*(a-b))+bright(uv-2.*(a-b));
        c+=bloom*(.067*nearLight+.034*farLight);
        // A short palette ramp leaves solid blocks of colour, including at 2x DPR.
        vec3 rgb=sRGBTransferOETF(vec4(c,1.)).rgb;
        gl_FragColor=vec4(floor(clamp(rgb,0.,1.)*55.+.5)/55.,1.);
      }`
  });
  const quad = new FullScreenQuad(output);
  return {
    render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera, graphics: GraphicsSettings) {
      const h=camera.aspect>=1?320:490, w=Math.round(h*camera.aspect);
      screen.setSize(w,h);
      output.uniforms.grid.value.set(w,h);
      output.uniforms.bloom.value=graphics.bloom==='off'?0:graphics.bloom==='full'?1.35:1;
      riverMaterial.uniforms.hasMirror.value=graphics.reflection!=='off';
      const previous=renderer.getRenderTarget();
      try {
        const now=performance.now();
        const redraw=reflection.width!==w || reflection.height!==h ||
          camera.position.x!==mirrored.position.x || camera.position.z!==mirrored.position.z ||
          2*WATER-camera.position.y!==mirrored.position.y || -camera.rotation.x!==mirrored.rotation.x ||
          camera.rotation.y!==mirrored.rotation.y || !camera.projectionMatrix.equals(mirrored.projectionMatrix);
        if(graphics.reflection==='off')reflectedAt=-Infinity;
        else if (redraw || now-reflectedAt>=1000/Number(graphics.reflectionRate)-.75) {
          reflectedAt=now;
          reflection.setSize(w,h);
          mirrored.projectionMatrix.copy(camera.projectionMatrix);
          mirrored.position.copy(camera.position);mirrored.position.y=2*WATER-camera.position.y;
          mirrored.rotation.set(-camera.rotation.x,camera.rotation.y,-camera.rotation.z,'YXZ');
          renderer.setRenderTarget(reflection);
          renderer.render(scene,mirrored);
        }
        renderer.setRenderTarget(screen);
        renderer.render(scene,camera);
        renderer.setRenderTarget(previous);
        quad.render(renderer);
      } finally {
        renderer.setRenderTarget(previous);
      }
    },
    dispose() {
      screen.dispose();reflection.dispose();output.dispose();quad.dispose();
    }
  };
}
