import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Hand placed on the left middle island. These are scenic buildings, not walkable floors.
export const VILLAGE_BUILDINGS = [
  {x:-76,z:-106,w:7,d:6,h:4.6}, {x:-65,z:-110,w:8,d:7,h:7.6},
  {x:-53,z:-106,w:7,d:6,h:6.2}, {x:-40,z:-109,w:8,d:7,h:7.8},
  {x:-29,z:-105,w:6,d:5,h:4.8}, {x:-59,z:-97,w:8,d:5,h:3.5},
];
export function villageClearing(x:number,z:number){
  return VILLAGE_BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+2&&Math.abs(z-b.z)<b.d/2+2)
    || (x> -79&&x< -23&&z> -96&&z< -90);
}
export function createSunsetVillage(parent:THREE.Group,ground:(x:number,z:number)=>number){
  const group=new THREE.Group();group.name='Sunset village · terraced waterfront';parent.add(group);
  const parts:Record<string,THREE.BufferGeometry[]>={wall:[],trim:[],glass:[],wood:[],green:[],light:[]};
  const colors={wall:0xc39e94,trim:0xd6bfa6,glass:0x526c80,wood:0x735c60,green:0x49624c,light:0xf6c58c};
  function add(kind:keyof typeof colors,g:THREE.BufferGeometry,tint=colors[kind]){
    const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();geo.deleteAttribute('uv');
    const n=geo.getAttribute('position').count,c=new THREE.Color(tint),a=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(a,i*3);geo.setAttribute('color',new THREE.BufferAttribute(a,3));parts[kind].push(geo);
  }
  function box(k:keyof typeof colors,x:number,y:number,z:number,w:number,h:number,d:number,tint?:number){add(k,new THREE.BoxGeometry(w,h,d).translate(x,y,z),tint);}
  function post(x:number,z:number,top:number){const bottom=Math.min(-12.5,ground(x,z));box('wood',x,(bottom+top)/2,z,.18,top-bottom,.18);}
  function seat(x:number,y:number,z:number){box('wood',x,y+.5,z,1.9,.12,.55);box('wood',x,y+.85,z-.24,1.9,.6,.1);for(const dx of [-.7,.7])box('wood',x+dx,y+.22,z,.12,.44,.5);}
  VILLAGE_BUILDINGS.forEach((b,i)=>{
    const corners=[[-1,-1],[-1,1],[1,-1],[1,1]].map(([sx,sz])=>ground(b.x+sx*b.w/2,b.z+sz*b.d/2));
    const base=Math.max(...corners,ground(b.x,b.z))+.12,low=Math.min(...corners)-.18;
    box('wall',b.x,(base+low)/2,b.z,b.w+.5,base-low,b.d+.5,0x958379);
    box('wall',b.x,base+b.h/2,b.z,b.w,b.h,b.d,[0xc09b91,0xbfa3aa,0xd0aa95][i%3]);
    box('trim',b.x,base+b.h+.13,b.z,b.w+.7,.26,b.d+.7);
    for(let f=1;f<Math.round(b.h/2.6);f++)box('trim',b.x,base+f*2.5-.05,b.z+b.d/2+.12,b.w+.3,.14,.3);
    if(i%2===1){
      for(const dx of [-b.w*.35,b.w*.35]){
        box('wall',b.x+dx,base+b.h+.4,b.z+b.d*.3,1.35,.5,1.1);
        add('green',new THREE.IcosahedronGeometry(.65,2).scale(1.1,.65,1).translate(b.x+dx,base+b.h+.85,b.z+b.d*.3));
      }
    }
    // Recessed glazed bays and grouped lit rooms, with substantial mullions for stable distant rendering.
    const floors=Math.round(b.h/2.6);
    for(let f=0;f<floors;f++)for(let c=0;c<3;c++){
      const x=b.x+(c-1)*b.w*.28,y=base+1.1+f*2.5,z=b.z+b.d/2+.035;
      box('glass',x,y,z,b.w*.23,1.6,.09);
      if((i+c+f)%3===0)box('light',x+.12,y-.12,z+.055,b.w*.14,1.12,.02,0xc78d53);
      box('trim',x-b.w*.125,y,z+.08,.13,1.85,.18);
    }
    if(i%2===1){
      const y=base+2.7,z=b.z+b.d/2+.9;
      box('trim',b.x,y,z,b.w+.5,.18,1.8);
      box('wood',b.x,y+.8,z+.8,b.w,.09,.09);
      for(let c=0;c<6;c++)box('wood',b.x-b.w*.47+c*b.w*.188,y+.4,z+.8,.08,.8,.08);
      box('wall',b.x,base+b.h+.7,b.z-.5,b.w*.54,1.1,b.d*.6);
      box('trim',b.x,base+b.h+1.28,b.z-.5,b.w*.6,.13,b.d*.68);
    }else{
      const roof=new THREE.ConeGeometry(b.w*.72,1.8,4);roof.rotateY(Math.PI/4);roof.scale(1,1,b.d/b.w);roof.translate(b.x,base+b.h+1,b.z);add('wood',roof);
    }
    // Entrance canopy and shaded outdoor terrace.
    const z=b.z+b.d/2+1.2;
    box('trim',b.x,base+.08,z,b.w+.7,.16,2.4);
    box('wood',b.x,base+2.3,z,b.w+.8,.15,2.5);
    for(const dx of [-b.w*.46,b.w*.46])box('wood',b.x+dx,base+1.15,z+1,.14,2.3,.14);
    box('light',b.x,base+2.15,z+1.1,b.w*.7,.06,.08);
    for(const dx of [-b.w*.38,b.w*.38]){
      box('wall',b.x+dx,base+.35,z+.7,.7,.5,.7);
      add('green',new THREE.IcosahedronGeometry(.48,1).scale(1,.7,1).translate(b.x+dx,base+.75,z+.7));
    }
  });
  // A ground-following promenade connects the front terraces, with short supported access paths.
  const path=(x:number)=>-92.5-1.5*Math.sin((x+76)/54*Math.PI);
  for(let x=-78;x< -24;x+=1){
    const z=path(x),y=ground(x,z)+.09;
    box('trim',x,y,z,1.1,.16,1.5);
    if(Math.round(x)%8===0){box('wood',x,y+.65,z+1,.1,1.3,.1);box('light',x,y+1.33,z+1,.24,.22,.24);}
  }
  VILLAGE_BUILDINGS.forEach(b=>{
    const start=b.z+b.d/2+2.4,end=path(b.x);
    for(let z=start;z<end;z+=.7)box('trim',b.x,ground(b.x,z)+.1,z,1.25,.2,.8);
  });
  // Open pergola between the café and the waterfront, with visible roof slats.
  const py=ground(-59,-93)+.2;
  for(const dx of [-2.4,2.4])for(const dz of [-1,1])box('wood',-59+dx,py+1.25,-93+dz,.14,2.5,.14);
  for(let dx=-2.5;dx<=2.5;dx+=.55)box('trim',-59+dx,py+2.55,-93,.16,.14,2.8);
  box('wood',-59,py+.75,-93,1.1,.12,.8);
  for(const x of [-70,-46,-31]){const z=path(x),y=ground(x,z)+.18;seat(x,y,z-1);}
  // Small pier ends well before the z=-80 shipping lane, with piles down into the bed.
  for(let z=-93;z<=-86;z+=.5){box('wood',-42,-10.85,z,2.1,.22,.48);}
  box('wood',-42,-10.85,-86,8,.22,2.1);
  for(const z of [-92,-89,-86])for(const x of [-42.85,-41.15])post(x,z,-10.7);
  for(const x of [-45,-39]){post(x,-86,-10.1);box('light',x,-9.95,-86,.22,.25,.22);}
  // A sheltered moored dinghy gives the harbour scale without adding a new traffic route.
  add('wood',new THREE.SphereGeometry(1,12,6).scale(2.1,.3,.7).translate(-47,-11.75,-87));
  box('trim',-47,-11.4,-87,2.6,.13,1.05);
  const rope=new THREE.CatmullRomCurve3([new THREE.Vector3(-45,-10.4,-86),new THREE.Vector3(-45.5,-11.1,-86.4),new THREE.Vector3(-46,-11.45,-87)]);
  add('wood',new THREE.TubeGeometry(rope,8,.035,4,false));
  for(const [kind,geos]of Object.entries(parts)){
    const material=kind==='light'?new THREE.MeshBasicMaterial({vertexColors:true}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:kind==='glass'?.35:.83,metalness:kind==='glass'?.18:0});
    material.userData.preserveShading=true;
    const mesh=new THREE.Mesh(mergeGeometries(geos,false)!,material);mesh.name='Village · '+kind;group.add(mesh);geos.forEach(g=>g.dispose());
  }
  return group;
}
