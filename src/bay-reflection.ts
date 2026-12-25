import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';

/** A real reflected view of the bay, with gentle wave distortion. Refreshes at a configurable rate. */
export function createBayReflection(water:THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>,world:THREE.Group) {
  const shader={uniforms:{...water.material.uniforms,textureMatrix:{value:new THREE.Matrix4()},tDiffuse:{value:null},color:{value:new THREE.Color()},uMirror:{value:0}},
    vertexShader:'uniform mat4 textureMatrix; varying vec4 vMirror;\n'+water.material.vertexShader.replace('vWorld = world.xyz;','vWorld = world.xyz; vMirror=textureMatrix*vec4(p,1.);'),
    fragmentShader:'uniform sampler2D tDiffuse; uniform float uMirror; varying vec4 vMirror;\n'+water.material.fragmentShader.replace('gl_FragColor = vec4(color, 1.);',`
      vec2 mirrorUV=vMirror.xy/vMirror.w;
      float nearWater=1.-smoothstep(35.,260.,distanceToCamera);
      mirrorUV.x+=(noise(p*vec2(.22,1.3)+vec2(uTime*.04,0.))-.5)*.0035*nearWater*exposure;
      mirrorUV+=vec2(n.x*.018,n.z*.006) * mix(1.,.45,smoothstep(60.,450.,distanceToCamera));
      vec3 reflectedScene=texture2D(tDiffuse,clamp(mirrorUV,.002,.998)).rgb;
      reflectedScene+=texture2D(tDiffuse,clamp(mirrorUV+vec2(mix(.001,.003,nearWater),0.),.002,.998)).rgb;
      reflectedScene+=texture2D(tDiffuse,clamp(mirrorUV-vec2(mix(.001,.003,nearWater),0.),.002,.998)).rgb;
      reflectedScene/=3.;
      float reflectionBreak=.83+.17*noise(p*vec2(.38,1.7)+vec2(uTime*.035,uTime*.08));
      reflectedScene*=mix(1.,reflectionBreak,exposure);
      color=mix(color,reflectedScene*.79+vec3(.065,.009,.035),uMirror*(.46+.23*fresnel+.18*shelter)*(1.-wake*.64)*(1.-shallows*.55)*(1.-nearWater*.32));
      color+=vec3(1.5,.64,.11)*reflection*.35;
      gl_FragColor=vec4(color,1.);
    `)};
  const mirror=new Reflector(water.geometry,{textureWidth:1536,textureHeight:1024,multisample:0,clipBias:.003,shader});
  mirror.name='Bay surface · real skyline and shoreline reflections';mirror.position.copy(water.position);mirror.rotation.copy(water.rotation);mirror.frustumCulled=false;
  const material=mirror.material as THREE.ShaderMaterial;
  // Keep the water simulation and new skyline proxies shared with the original update loop.
  for(const [key,value]of Object.entries(water.material.uniforms))material.uniforms[key]=value;
  const render=mirror.onBeforeRender.bind(mirror);let last=-Infinity,busy=false;
  mirror.onBeforeRender=(renderer,scene,camera,geometry,mat,group)=>{
    // Floor probes and transmission renders must not overwrite the main-view projection.
    const portal=!!camera.userData.portalView;
    if(!camera.userData.primaryBayView&&!portal)return;
    const settings=scene.userData.bayGraphics as {reflection?:string;reflectionRate?:string}|undefined;
    if(settings?.reflection==='off'){material.uniforms.uMirror.value=0;return;}
    material.uniforms.uMirror.value=1;
    const target=mirror.getRenderTarget();
    const width=settings?.reflection==='full'?2048:1536;
    const height=settings?.reflection==='full'?1536:1024;
    if(target.width!==width||target.height!==height){target.setSize(width,height);last=-Infinity;}
    const now=performance.now();if(busy||!portal&&now-last<1000/Number(settings?.reflectionRate??30))return;
    const hidden:THREE.Object3D[]=[];
    // A water reflection contains the exterior; hiding the room also prevents mirror recursion.
    for(const child of scene.children)if(child.visible&&child!==world&&!(child instanceof THREE.Light)&&!child.name.startsWith('Sunset sky')&&!child.name.startsWith('Sunset island')&&!(child instanceof THREE.Sprite)){
      child.visible=false;hidden.push(child);
    }
    const shadows=renderer.shadowMap.autoUpdate;busy=true;
    try{renderer.shadowMap.autoUpdate=false;render(renderer,scene,camera,geometry,mat,group);material.uniforms.uMirror.value=1;last=portal?-Infinity:now;}
    finally{hidden.forEach(o=>o.visible=true);renderer.shadowMap.autoUpdate=shadows;busy=false;}
  };
  water.material.dispose();
  return mirror;
}
