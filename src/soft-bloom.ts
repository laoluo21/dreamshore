import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Three passes: threshold+horizontal blur, vertical blur, additive blend. */
export class SoftBloomPass extends Pass {
  private a=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,depthBuffer:false});
  private b=this.a.clone();
  private quad=new FullScreenQuad();
  private blur=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tDiffuse:{value:null},direction:{value:new THREE.Vector2()},threshold:{value:1.1}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;uniform sampler2D tDiffuse;uniform vec2 direction;uniform float threshold;
    vec3 tap(vec2 uv){vec3 c=texture2D(tDiffuse,uv).rgb;return threshold<0.?c:c*smoothstep(threshold,threshold+.6,max(c.r,max(c.g,c.b)));}
    void main(){vec3 c=tap(vUv)*.227027;c+=(tap(vUv+direction*1.384615)+tap(vUv-direction*1.384615))*.316216;c+=(tap(vUv+direction*3.230769)+tap(vUv-direction*3.230769))*.070270;gl_FragColor=vec4(c,1.);}`});
  private blend=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,uniforms:{tDiffuse:{value:null}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'varying vec2 vUv;uniform sampler2D tDiffuse;void main(){gl_FragColor=vec4(texture2D(tDiffuse,vUv).rgb*.2,1.);}' });
  constructor(){super();this.needsSwap=false;}
  setSize(width:number,height:number){
    const scale=Math.min(.25,Math.sqrt(256*1024/(width*height)));
    this.a.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)));this.b.setSize(this.a.width,this.a.height);
  }
  render(renderer:THREE.WebGLRenderer,_write:THREE.WebGLRenderTarget,read:THREE.WebGLRenderTarget){
    const autoClear=renderer.autoClear;renderer.autoClear=false;
    this.quad.material=this.blur;this.blur.uniforms.tDiffuse.value=read.texture;this.blur.uniforms.threshold.value=1.1;this.blur.uniforms.direction.value.set(1/this.a.width,0);
    renderer.setRenderTarget(this.a);this.quad.render(renderer);
    this.blur.uniforms.tDiffuse.value=this.a.texture;this.blur.uniforms.threshold.value=-1;this.blur.uniforms.direction.value.set(0,1/this.a.height);
    renderer.setRenderTarget(this.b);this.quad.render(renderer);
    this.quad.material=this.blend;this.blend.uniforms.tDiffuse.value=this.b.texture;renderer.setRenderTarget(read);this.quad.render(renderer);
    renderer.autoClear=autoClear;
  }
  dispose(){this.a.dispose();this.b.dispose();this.blur.dispose();this.blend.dispose();this.quad.dispose();}
}
