import * as THREE from 'three';
import { CityMesh, cityMaterial } from './sunset-city-mesh.ts';
import { CITY_FLOOR } from './sunset-city-layout.ts';
import { INLAND_DISTRICTS, inlandLayout } from './sunset-inland-layout.ts';

/** Windows on all four façades, with metre-scale floors and anti-aliased mullions. */
export function inlandFacadeMaterial(){
  const material=cityMaterial();material.roughness=.62;material.metalness=.16;
  const baseCompile=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    baseCompile.call(material,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float side=1.-step(.5,abs(citySurfaceNormal.y));
      float horizontal=mix(cityWorld.x,cityWorld.z,step(.5,abs(citySurfaceNormal.x)));
      vec2 cell=vec2(horizontal/3.2,cityWorld.y/3.5);
      vec2 f=fract(cell), aa=max(fwidth(cell),vec2(.015));
      float pane=smoothstep(.18,.18+aa.x,f.x)*(1.-smoothstep(.79-aa.x,.79,f.x))*smoothstep(.22,.22+aa.y,f.y)*(1.-smoothstep(.84-aa.y,.84,f.y))*side;
      float room=fract(sin(dot(floor(cell),vec2(27.17,91.7)))*43758.5453);
      float lit=step(.73,room)*pane;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.29,.37),pane*.72);
      // Recesses and floor bands give readable depth without a city-sized shadow map.
      diffuseColor.rgb*=mix(1.,.78,side*(1.-smoothstep(.02,.12,f.y)));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.46,.21),lit*.5);
    `).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      totalEmissiveRadiance+=vec3(.52,.25,.075)*lit*.42;
    `);
  };
  material.customProgramCacheKey=()=> 'inland-four-sided-facades-v1';
  return material;
}

export function createInlandCity(parent:THREE.Group){
  const root=new THREE.Group();root.name='Inland city · six inhabited districts';parent.add(root);
  const facades=new CityMesh(),details=new CityMesh();const f=CITY_FLOOR;
  const {parcels,buildings}=inlandLayout();
  function tree(x:number,z:number){
    details.box(x,f+2,z,.65,4,.65,0x88786b);
    details.add(new THREE.IcosahedronGeometry(3.5,0).scale(1,1.4,1).translate(x,f+5.5,z),0x798c6a);
  }
  for(const p of parcels){
    const {x,z,column,row}=p;
    // The road bed and inset pavements meet exactly at parcel boundaries.
    details.box(x,f-.36,z,108,.3,108,0x74737d);
    details.box(x,f-.12,z,92,.22,92,0xb3aaa0);
    for(const dx of [-52,52])details.box(x+dx,f-.19,z,.35,.025,28,0xd2b79a);
    for(const dz of [-52,52])details.box(x,f-.19,z+dz,28,.025,.35,0xd2b79a);
    if(p.landmark){
      const color=INLAND_DISTRICTS[p.district].color;
      const hall=(dx:number,dz:number,w:number,d:number,h:number)=>{
        facades.box(x+dx,f+h/2,z+dz,w,h,d,color);
        details.box(x+dx,f+h+.25,z+dz,w+1,.5,d+1,0xd0c1b0);
      };
      if(p.district===0){
        // University library: central reading rotunda and two long wings.
        hall(-25,0,18,64,16);hall(25,0,18,64,16);
        facades.cylinder(x,f+12,z,21,24,color);
        details.add(new THREE.SphereGeometry(21,16,8,0,Math.PI*2,0,Math.PI/2).scale(1,.45,1).translate(x,f+24,z),0xa9b4b3);
      }else if(p.district===1){
        // Converted factory market: three sawtooth halls and a brick chimney.
        for(const dz of [-25,0,25]){
          hall(0,dz,70,20,12);
          for(let i=-2;i<=2;i++)details.box(x+i*13,f+12.8,z+dz,8,1.4,16,0x7e9da6);
        }
        details.cylinder(x-37,f+19,z+36,2,38,0xaa7d68,1.4);
      }else if(p.district===2){
        // Civic courtyard: a quiet garden enclosed by a low library cloister.
        for(const side of [-1,1]){hall(side*32,0,12,76,13);hall(0,side*32,52,12,13);}
        details.box(x,f+.2,z,48,.3,48,0x8b9b7a);
        details.cylinder(x,f+.6,z,12,1,0xb8c2b6);details.cylinder(x,f+1.13,z,10,.08,0x7aa5ad);
      }else if(p.district===3){
        // Business square: three different stepped volumes around an open plaza.
        hall(-23,6,25,44,48);hall(22,-20,26,28,70);hall(22,25,26,17,25);
        hall(22,-20,17,22,77);
        details.box(x-10,f+.18,z+30,22,.3,16,0x81997a);
      }else if(p.district===4){
        // Garden residences: paired terraces with a shared planted court.
        for(const side of [-1,1])for(let tier=0;tier<3;tier++){
          hall(side*(30-tier*5),-8,14,62-tier*14,20+tier*9);
        }
        details.box(x,f+.2,z+8,22,.25,55,0x8b9d7d);
      }else{
        // Sports club: low gymnasium, outdoor swimming lanes and a sun terrace.
        hall(-20,-8,30,62,16);
        details.box(x+20,f+.4,z,32,.6,67,0xc9c3af);
        details.box(x+20,f+.75,z,25,.08,54,0x74a7b1);
        for(const dx of [-8,0,8])details.box(x+20+dx,f+.8,z,.4,.03,52,0xd5d9c9);
        for(const dz of [-25,-13,0,13,25])details.box(x+39,f+.8,z+dz,3,.5,6,0xd0bba2);
      }
      for(const dx of [-39,39])for(const dz of [-39,39])tree(x+dx,z+dz);
    }else if(p.park){
      details.box(x,f+.03,z,83,.2,83,0x819177);
      details.box(x,f+.18,z,7,.1,84,0xc7b99f);details.box(x,f+.18,z,84,.1,7,0xc7b99f);
      if((column+row)%3===0){
        details.box(x+21,f+.2,z+21,31,.2,29,0xb7b2a3);
        details.box(x+21,f+.32,z+21,27,.1,25,0x7aabb1);
      }else if((column+row)%3===1){
        details.box(x+21,f+.23,z+20,27,.1,34,0x768e8b);
        for(const dx of [8,21,34])details.box(x+dx,f+.3,z+20,.35,.025,32,0xe0d8be);
        for(const dz of [4,20,36])details.box(x+21,f+.3,z+dz,26,.025,.35,0xe0d8be);
      }
      for(const dx of [-31,-15,15,31])for(const dz of [-32,32])tree(x+dx,z+dz);
    }else{
      details.box(x,f+.03,z,12,.1,82,0x889479);
      for(const dz of [-34,0,34])tree(x,z+dz);
      for(const dx of [-40,40])tree(x+dx,z);
    }
  }
  // A cross-town greenway stitches the older central belt to the new northern blocks.
  details.box(0,f-.12,-694,1370,.22,76,0x85917b);
  details.box(0,f+.04,-694,1370,.12,9,0xbaac97);
  for(const x of [-594,-270,54,378,702])details.box(x,f+.05,-694,16,.14,76,0x777780);
  for(let x=-660;x<670;x+=22)for(const z of [-718,-669])tree(x,z);
  for(const b of buildings){
    const {x,z,width:w,depth:d,height:h,variant:v}=b;
    const district=INLAND_DISTRICTS[b.district];
    const color=new THREE.Color(district.color).multiplyScalar(.91+v*.019);
    facades.box(x,f+h/2,z,w,h,d,color);
    // Roof lip, inset dark roof and rooftop services are visible from the voyages.
    details.box(x,f+h+.2,z,w+.9,.55,d+.9,0xc4b6aa);
    details.box(x,f+h+.51,z,w-2.5,.1,d-2.5,0x88848a);
    details.box(x-w*.23,f+h+1.2,z-d*.22,w*.23,1.5,d*.24,0xb0ada6);
    if(district.style==='office'){
      facades.box(x+2,f+h+3,z,w*.62,6,d*.63,color);
      details.box(x+2,f+h+6.2,z,w*.65,.45,d*.66,0xbac3c2);
    }else if(district.style==='workshop'||district.style==='campus'){
      const roof=new THREE.CylinderGeometry(1,1,1,3).rotateZ(Math.PI/2).scale(w+1,4,d*.56).translate(x,f+h+1.8,z);
      details.add(roof,district.style==='workshop'?0x9c746d:0x828b88);
    }else{
      details.box(x+w*.22,f+h+.8,z+d*.2,w*.3,.8,d*.32,0x8b9a77);
      if(v%2===0)for(const sign of [-1,1])details.box(x,f+h*.52,z+sign*(d/2+.6),w+1,.4,2.2,0xd1b9a4);
    }
    if(v%3===0)details.box(x+w*.2,f+h+1,z-d*.25,w*.32,.35,d*.22,0x526d82);
  }
  // The last blocks meet a planted green belt, rather than an abrupt paved edge.
  details.box(0,f-.12,-1843,3700,.22,60,0x87937b);
  details.box(0,f+.04,-1843,3700,.1,5,0xb8ab98);
  for(let x=-1800;x<=1800;x+=32)tree(x,-1830);
  // Undulating inland foothills hide the rear land edge from balloon height.
  const foothills=new CityMesh();
  const terrain=new THREE.PlaneGeometry(9200,1750,92,24).rotateX(-Math.PI/2);
  const positions=terrain.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),z=positions.getZ(i)-2675;
    const depth=THREE.MathUtils.clamp((-z-1800)/600,0,1);
    const crest=65+32*Math.sin(x*.0023)+18*Math.sin(x*.0061+.9);
    positions.setXYZ(i,x,f-.5+depth*crest*(.72+.28*Math.sin((-z-1800)*.0026)),z);
  }
  terrain.computeVertexNormals();foothills.add(terrain,0x879080);
  root.add(foothills.mesh('Inland foothills · continuous rear horizon',cityMaterial()));
  // Broad spatial batches: predictable draw cost and independently culled city quarters.
  root.add(facades.sectors('Inland façades',inlandFacadeMaterial(),1000));
  root.add(details.sectors('Inland streets, parks and roofscapes',cityMaterial(),1000));
  root.userData.buildingCount=buildings.length;root.userData.parcelCount=parcels.length;
  return root;
}
