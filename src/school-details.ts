import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import type {StreetKit} from './courtyard-kit.ts';

type Model='OakDesk'|'LabDesk'|'Chair'|'Terminal'|'Satchel'|'Soda'|'SweetJar'|'Bicycle'|'Limestone'|'OldPine'|'Coping'|'Horn'|'PlaneTree';
type Placement={matrix:THREE.Matrix4,tint:THREE.Color};
async function schoolLibrary(){
  const loader=new GLTFLoader();
  if(typeof window==='undefined'){
    const module='node:fs/promises';
    const fs=await import(/* @vite-ignore */module);
    const bytes=await fs.readFile(new URL('../public/assets/school/school-details.glb',import.meta.url));
    return loader.parseAsync(new Uint8Array(bytes).buffer,'');
  }
  return loader.loadAsync(import.meta.env.BASE_URL+'assets/school/school-details.glb');
}
function finish(m:THREE.MeshStandardMaterial,name:Model){
  const wood=name==='OakDesk'||name==='Chair';
  const rock=name==='Limestone'||name==='Coping';
  if(!wood && !rock && name!=='PlaneTree')return;
  m.customProgramCacheKey=()=>'school-surface-'+name;
  m.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;');
    s.fragmentShader=`varying vec3 localPoint;
      float hash12(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+1.),f.x),f.y);}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 pt=localPoint;
      ${wood?`
        vec2 uv=vec2(pt.x,pt.z+pt.y*.95);
        uv.y+=.017*grain(uv*9.)+.009*sin(uv.x*10.+uv.y*22.);
        float g=grain(uv*vec2(5.,173.))*.45+grain(uv*vec2(8.,477.))*.25+grain(uv*vec2(3.,25.))*.30;
        diffuseColor.rgb*=mix(vec3(.99),vec3(.60,.53,.45)+vec3(.74,.78,.88)*g,step(diffuseColor.g*1.2,diffuseColor.r));
      `:rock?`
        vec2 uv=vec2(pt.x+.58*pt.z,pt.y+.33*pt.z);
        float v=grain(uv*vec2(9.,21.))*.26+grain(uv*68.)*.36+grain(uv*227.)*.38;
        diffuseColor.rgb*=(.53+.89*v);
      `:`
        float bark=grain(vec2(pt.x+pt.z,pt.y)*vec2(105.,8.));
        diffuseColor.rgb*=.59+.65*bark;
      `}
      `);
  };
}
export class SchoolDetails{
  private sets=new Map<THREE.Group,Map<Model,Placement[]>>();
  private shadows=new Map<THREE.Group,Placement[]>();
  add(parent:THREE.Group,name:Model,x:number,y:number,z:number,yaw=0,scale=1,tint='#ffffff'){
    const bin=this.sets.get(parent)??new Map<Model,Placement[]>();this.sets.set(parent,bin);
    const list=bin.get(name)??[];bin.set(name,list);
    list.push({matrix:new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(scale,scale,scale)).setPosition(x,y,z),tint:new THREE.Color(tint)});
  }
  shade(parent:THREE.Group,x:number,y:number,z:number,w:number,d:number,alpha=.35){
    const list=this.shadows.get(parent)??[];this.shadows.set(parent,list);
    list.push({matrix:new THREE.Matrix4().makeScale(w,1,d).setPosition(x,y,z),tint:new THREE.Color().setScalar(1-alpha)});
  }
  async build(){
    const {scene}=await schoolLibrary();
    const plane=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
    const shade=new THREE.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,blending:THREE.MultiplyBlending,
      vertexShader:`varying vec2 v;varying float strength;
      void main(){v=uv*2.-1.;strength=1.-instanceColor.r;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 v;varying float strength;
      void main(){float a=1.-smoothstep(.08,1.,dot(v,v));gl_FragColor=vec4(vec3(1.-strength*a),1.);}`});
    function instances(parent:THREE.Group,name:string,geometry:THREE.BufferGeometry,material:THREE.Material,list:Placement[]){
      const mesh=new THREE.InstancedMesh(geometry,material,list.length);mesh.name=name;
      list.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint);});
      mesh.castShadow=mesh.receiveShadow=material!==shade;
      if(material===shade)mesh.renderOrder=-2;
      mesh.computeBoundingSphere();parent.add(mesh);
    }
    for(const [parent,bin] of this.sets)for(const [name,list] of bin){
      const source=scene.getObjectByName(name);
      if(!(source instanceof THREE.Mesh))throw new Error('Missing school mesh '+name);
      finish(source.material,name);
      instances(parent,name,source.geometry,source.material,list);
    }
    for(const [parent,list] of this.shadows)instances(parent,'Contact shade',plane,shade,list);
    this.sets.clear();this.shadows.clear();
  }
}

export function schoolRandom(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
// Cut-out compound leaves with individually tapered ends and translucent veins.
// Every branch plane crosses the canopy at a different angle.
export function foliage(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d')!,rand=schoolRandom(991);
  function sprig(x:number,y:number,a:number,len:number,depth:number){
    const u=x+len*Math.cos(a),v=y+len*Math.sin(a);
    g.strokeStyle='#827665';g.lineWidth=depth+1;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
    if(depth>0){
      for(let j=0;j<4;j++){
        const f=.34+j*.21;
        sprig(x+(u-x)*f,y+(v-y)*f,a+(j%2?1:-1)*(.36+rand()*.7),len*(.44+rand()*.32),depth-1);
      }
    }else for(let j=0;j<8;j++){
      const b=a+(j%2?1:-1)*(.44+rand()),f=.18+.117*j,l=12+rand()*24,w=l*(.25+.21*rand());
      const val=Math.floor(120+rand()*133);
      g.save();g.translate(x+(u-x)*f,y+(v-y)*f);g.rotate(b);
      g.fillStyle='rgb('+val+','+val+','+val+')';
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.35,-w,l,0);g.quadraticCurveTo(l*.44,w,0,0);g.fill();
      g.strokeStyle='#ffffff55';g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.lineTo(l*.86,0);g.stroke();g.restore();
    }
  }
  for(let i=0;i<9;i++)sprig(256,269,i*2.4,101+rand()*46,2);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;return tex;
}
export function avenueTree(k:StreetKit,details:SchoolDetails,x:number,z:number,size:number,seed:number){
  const rand=schoolRandom(Math.abs(seed*7777)|0),scale=.77+size*.139;
  details.add(k.group,'PlaneTree',x,.018,z,seed,scale);
  const w=1.58*size,d=1.08*size;
  k.box(x,.071,z,w,.14,d,'#74634e');
  for(const s of [-1,1]){
    k.box(x,.105,z+s*(d-.13)*.5,w,.21,.13,'#c2b79f','paving');
    k.box(x+s*(w-.13)*.5,.105,z,.13,.21,d-.26,'#b7aa92','paving');
  }
  details.shade(k.group,x,.146,z,w*.97,d,.73);
  const greens=['#638748','#82a24a','#94ac51','#aac258','#4d743e','#adc669'];
  for(let j=0;j<50;j++){
    const xx=x+(rand()-.5)*(w-.34),zz=z+(rand()-.5)*(d-.35);
    k.piece('leaf',xx,.245+rand()*.11,zz,.32,.24,1,greens[j%4],'leaves',j,-.57);
  }
  const count=size<2?54:86;
  for(let i=0;i<count;i++){
    const a=i*2.4+seed,f=rand(),r=(.65+1.17*rand())*Math.sin(.55+f*2.08)*scale;
    const u=x+r*Math.cos(a),v=z+r*Math.sin(a),h=scale*(3.4+f*3.05);
    const color=greens[Math.min(5,Math.floor(f*3+rand()*2.25))];
    k.piece('leaf',u,h,v,(1+rand()*.62)*scale,(.93+rand()*.62)*scale,1,color,'leaves',a+.6,(rand()-.5)*2.92);
  }
}

// Local skylight falloff for the covered galleries, wall junctions and eaves.
// Applied only to this visit's materials, retaining their existing shader hooks.
export function campusLight(scene:THREE.Scene){
  const visited=new Set<THREE.Material>();
  scene.traverse(obj=>{
    if(!(obj instanceof THREE.Mesh))return;
    const m=obj.material;
    if(!(m instanceof THREE.MeshStandardMaterial)||visited.has(m)||m.transparent||m.alphaTest>0)return;
    visited.add(m);
    m.userData.preserveShading=true;
    const previous=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-school-light-2';
    m.onBeforeCompile=(shader,renderer)=>{
      previous.call(m,shader,renderer);
      shader.vertexShader='varying vec3 campusPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 schoolPos=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          schoolPos=instanceMatrix*schoolPos;
        #endif
        campusPoint=(modelMatrix*schoolPos).xyz;
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 campusPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 cp=campusPoint;
        float floorFade=smoothstep(.0,.72,cp.y);
        float sideFace=1.-abs(inverseTransformDirection(normal,viewMatrix).y);
        float shade=1.-.27*(1.-floorFade)*sideFace;
        float wing=step(16.,cp.x);
        vec2 room=cp.xz-vec2(31.*wing,-41.+4.*wing);
        float ay=mod(cp.y+.01,3.44);
        if(abs(room.x)<5.05 && room.y<.08 && room.y> -7.5 && cp.y<3.4){
          float wallDist=min(4.97-abs(room.x),room.y+7.43);
          float sky=exp(-abs(room.y)*.51)+exp(-abs(room.y+7.25)*.76)*smoothstep(2.1,3.85,abs(room.x));
          float soffit=1.-smoothstep(2.56,3.36,cp.y);
          float base=.69+.22*soffit+.29*sky;
          float corners=.72+.28*smoothstep(.0,.68,max(.0,wallDist));
          float edge=.85+.15*smoothstep(.0,.42,cp.y);
          // The far wall, darker at the skirting and ceiling, catches the window light.
          shade*=base*corners*edge;
          outgoingLight+=vec3(.14,.115,.071)*sky*diffuseColor.rgb;
        }else if(cp.y<10.31 && cp.y>.01){
          bool gallery=abs(room.x)<15.1 && room.y>=-.05 && room.y<2.8;
          bool court=abs(cp.x)>6.76 && abs(cp.x)<9.7 && cp.z< -22.96 && cp.z> -41.;
          if(gallery || court){
            float depth=gallery?room.y:9.5-abs(cp.x);
            shade*=(.55+.45*smoothstep(.0,2.64,depth))*(1.-.19*smoothstep(2.58,3.33,ay));
          }
          if(abs(cp.x+8.5)<3.51 && cp.z< -5.78 && cp.z> -9.17)
            shade*=.56+.44*smoothstep(-8.8,-5.9,cp.z);
        }
        outgoingLight*=shade;
        #include <opaque_fragment>`);
    };
  });
}
