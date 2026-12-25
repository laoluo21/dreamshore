import * as THREE from 'three';
import { bendX, bendZ, lane, laneFloor } from './after-school-frontages.ts';
import type { Surfaces } from './after-school-street.ts';

type XZ=[number,number];

// A cut in the south pavement, with a rounded corner on either side. The
// asphalt stays at street level until it gently rises to the rear threshold.
export function buildLaneSurface(parent:THREE.Group,maps:Surfaces,kerb:THREE.Material){
  const {mouth,radius,halfWidth,riseStart,riseEnd,door}=lane;
  function strip(rows:[XZ,XZ][],m:THREE.Material,height:(z:number)=>number,unit:number){
    const pos:number[]=[],uv:number[]=[],idx:number[]=[];
    for(const [a,b] of rows){
      for(const [x,z] of [a,b]){
        pos.push(x,height(z),z);
        uv.push(x/unit,-z/unit);
      }
      const k=pos.length/3-2;
      if(k>0)idx.push(k-2,k,k-1,k-1,k,k+1);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(idx);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,m);
    mesh.receiveShadow=true;parent.add(mesh);
  }
  const row=(z:number):[XZ,XZ]=>[[-bendX,z],[bendX,z]];
  strip([row(mouth),row(riseStart),row(riseEnd)],maps.road,laneFloor,8.1);
  for(const s of [-1,1]){
    const arc:XZ[]=[],lip:XZ[]=[];
    for(let i=0;i<=20;i++){
      const t=i*Math.PI/40;
      const at=(r:number):XZ=>[s*(bendX-r*Math.sin(t)),bendZ-r*Math.cos(t)];
      arc.push(at(radius));lip.push(at(radius-.15));
    }
    for(const z of [riseStart,riseEnd]){
      arc.push([s*halfWidth,z]);lip.push([s*(halfWidth+.15),z]);
    }
    const pair=(a:XZ,b:XZ):[XZ,XZ]=>s>0?[a,b]:[b,a];
    strip(arc.map(a=>pair(a,[s*bendX,a[1]])),maps.concrete,()=>0,5.4);
    strip(arc.map((a,i)=>pair(a,lip[i])),kerb,()=>.008,1);
    // Drop the outside edge of each kerbstone to meet the road.
    const pos:number[]=[],indices:number[]=[];
    arc.forEach(([x,z],i)=>{
      pos.push(x,.008,z,x,laneFloor(z)-.005,z);
      const k=i*2;
      if(i)indices.push(...(s>0?[k-2,k-1,k,k,k-1,k+1]:[k,k-1,k-2,k+1,k-1,k]));
    });
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const face=new THREE.Mesh(geo,kerb);face.receiveShadow=true;parent.add(face);
  }
  // The return door is in a recessed pedestrian bay. Through the bars the
  // road turns past the next courtyard instead of ending in empty sky.
  const bend:XZ[]=[[0,riseEnd],[0,46],[.13,48],[.59,50],[1.46,52],[2.55,54],
    [3.69,56],[4.58,58],[5.14,60],[5.4,62],[5.45,66],[5.45,78]];
  const ribbon=(a:number,b:number)=>bend.map(([x,z]):[XZ,XZ]=>[[x+a,z],[x+b,z]]);
  strip(ribbon(-halfWidth,halfWidth),maps.road,()=>.003,8.1);
  for(const sign of [-1,1]){
    const a=sign*halfWidth,b=sign*(halfWidth+.116);
    strip(ribbon(Math.min(a,b),Math.max(a,b)),kerb,()=>.008,1);
  }
  // Complete the two long stretches of pavement without a hidden slab under
  // the entrance. All ground UVs use the same world-space origin as the street.
  for(const [a,b,z] of [[-144,-bendX,mouth],[bendX,144,mouth],[-bendX,bendX,riseEnd]]){
    strip([[[a,z],[b,z]],[[a,door+2],[b,door+2]]],maps.concrete,()=>0,5.4);
  }
  strip([[[-19,door+2],[22,door+2]],[[-19,78],[22,78]]],maps.concrete,()=>0,5.4);
}
