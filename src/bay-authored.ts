import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { BAY_LANDS } from './reference-bay';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';

/** Hero palms, sculpted land and two individually modelled landmarks from Blender. */
export async function loadAuthoredBay() {
  const base=`${import.meta.env.BASE_URL}assets/sunset-bay/`;
  const [asset,bake]=await Promise.all([new GLTFLoader().loadAsync(base+'bay.glb?v=sunset-v11'),new EXRLoader().loadAsync(base+'land-light.exr?v=sunset-v11')]);
  bake.flipY=false;bake.repeat.y=-1;bake.offset.y=1;bake.channel=0;bake.colorSpace=THREE.LinearSRGBColorSpace;
  const time={value:0};const prepared=new Set<THREE.Material>();
  asset.scene.name='Blender · reference bay hero assets';
  asset.scene.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const palm=o.name.startsWith('Palm');
    o.userData.dynamic=palm;
    if(palm){o.geometry.computeBoundingSphere();o.geometry.boundingSphere!.radius+=2;}
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!(m instanceof THREE.MeshStandardMaterial)||prepared.has(m))continue;prepared.add(m);m.userData.preserveShading=true;
      if(m.name.startsWith('Bay baked')){
        m.lightMap=bake;m.lightMapIntensity=1;
        m.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 baySurface;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbaySurface=(modelMatrix*vec4(transformed,1.)).xyz;');
          shader.fragmentShader='varying vec3 baySurface;\n'+shader.fragmentShader;
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
            float patches=sin(baySurface.x*.73+sin(baySurface.z*.4))*sin(baySurface.z*.56);
            float grain=fract(sin(dot(floor(baySurface.xz*17.),vec2(127.1,311.7)))*43758.5453);
            float nearDetail=1.-smoothstep(65.,210.,length(cameraPosition-baySurface));
            float mottling=sin(baySurface.x*.23+sin(baySurface.z*.31)*2.)*sin(baySurface.z*.19);
            float wet=1.-smoothstep(-18.32,-17.88,baySurface.y);
            diffuseColor.rgb*=.90+patches*.13+grain*.08*nearDetail;
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.58,.68,.73),wet*.55);
            ${m.name.includes('tropical earth') ? 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.19,.065),smoothstep(-.1,.7,mottling)*.38);' : ''}
            ${!m.name.includes('tidal stone') ? BAY_LANDS.filter(l=>l.erosion).map(l=>`{
              vec2 q=(baySurface.xz-vec2(${l.x.toFixed(1)},${l.z.toFixed(1)}))/vec2(${l.rx.toFixed(1)},${l.rz.toFixed(1)});
              float a=atan(q.y,q.x),phase=${l.phase.toFixed(1)};
              float edge=1.+.13*sin(a*3.+phase)+.07*sin(a*5.-phase)+.025*cos(a*9.+phase)
                +.032*sin(a*11.+phase*2.)+.018*cos(a*17.-phase)-.065*pow(.5+.5*cos(a*4.+phase),8.);
              float r=length(q)/edge;
              float boundary=.79+.045*mottling+.025*patches;
              float beach=smoothstep(boundary-.065,boundary+.10,r);
              vec3 soil=mix(vec3(.065,.090,.034),vec3(.12,.13,.052),mottling*.5+.5);
              vec3 sand=mix(vec3(.29,.205,.135),vec3(.38,.28,.19),patches*.5+.5);
              float ripplePhase=baySurface.x*2.3+baySurface.z*4.7+patches*2.;
              float rippleDetail=1.-smoothstep(.4,2.,fwidth(ripplePhase));
              float sandRidges=sin(ripplePhase)*rippleDetail;
              vec3 terrain=mix(soil,sand,beach)*(.94+patches*.06+sandRidges*beach*.035);
              terrain=mix(terrain,terrain*vec3(.57,.65,.70),wet*.65);
              diffuseColor.rgb=mix(diffuseColor.rgb,terrain,1.-smoothstep(1.02,1.06,r));
            }`).join('\n') : ''}

          `).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse=vec3(0.);');
        };
        m.customProgramCacheKey=()=> 'bay-cycles-v11-'+m.name;
      }
      if(m.name.startsWith('Palm')){
        m.side=THREE.DoubleSide;m.envMapIntensity=.45;
        m.onBeforeCompile=shader=>{
          shader.uniforms.uBreeze=time;
          const leafMotion=m.name.includes('leaf');
          if(m.name.includes('leaf')) {
            shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
              vec3 leafSun=normalize((viewMatrix*vec4(normalize(vec3(-30.,22.,-260.)),0.)).xyz);
              float throughLeaf=pow(max(dot(-normal,leafSun),0.),1.4);
              reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.75,.43,.15)*(throughLeaf*.65+.10);
            `);
          }
          shader.vertexShader='uniform float uBreeze;\n'+shader.vertexShader;
          // glTF vertices are node-local; displace in world space so trunks and leaves stay connected.
          shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
            vec4 breezeWorld=modelMatrix*vec4(transformed,1.);
            float leafFlex=${leafMotion ? '1.' : '0.'};
            float ripple=sin(uBreeze*1.7+breezeWorld.x*.9+breezeWorld.z*.65)*sin(breezeWorld.y*.8+breezeWorld.z*.4);
            breezeWorld.y+=leafFlex*ripple*.09;
            breezeWorld.x+=leafFlex*ripple*.07;
            float height=pow(clamp((breezeWorld.y+18.1)/25.,0.,1.3),1.8);
            breezeWorld.x+=(sin(uBreeze*.57+breezeWorld.z*.03)+.22*sin(uBreeze*1.1))*height*.85;
            breezeWorld.z+=sin(uBreeze*.43+breezeWorld.x*.06)*height*.27;
            vec4 mvPosition=viewMatrix*breezeWorld;
            gl_Position=projectionMatrix*mvPosition;
          `);
        };m.customProgramCacheKey=()=> 'blender-palm-translucency-v8-'+m.name;
      }
      if(m.name.startsWith('Tower')){
        m.envMapIntensity=.32;m.roughness=Math.max(m.roughness,.38);m.metalness=Math.min(m.metalness,.28);
        if(m.name.includes('occupied')){m.emissiveIntensity=.12;m.color.setRGB(.30,.18,.10);}
        m.onBeforeCompile=shader=>{
          shader.vertexShader='varying vec3 landmarkWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandmarkWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
          shader.fragmentShader='varying vec3 landmarkWorld;\n'+shader.fragmentShader;
          shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
            float floorTint=.96+.04*sin(floor(landmarkWorld.y/1.15)*13.17);
            diffuseColor.rgb*=floorTint;
          `).replace('#include <fog_fragment>',`#include <fog_fragment>
            float aerial=1.-exp(-length(cameraPosition-landmarkWorld)*.00085);
            gl_FragColor.rgb=mix(gl_FragColor.rgb*vec3(.72,.69,.91),vec3(.20,.13,.27),aerial);
          `);
          shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\nreflectedLight.directDiffuse*=.48;reflectedLight.directSpecular*=.35;');
        };m.customProgramCacheKey=()=> 'landmark-atmosphere-v10';
      }
    }
  });
  return {group:asset.scene,update:(t:number)=>{time.value=t;}};
}
