import * as THREE from 'three';
import { mainlandOutline, cityFootprintAvailable } from './sunset-metropolis-layout.ts';
import { cityShore } from './sunset-city-layout.ts';
import {createSunsetVillage,villageClearing} from './sunset-village.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Palm = (x:number,z:number,height:number,lean:number,detailed?:boolean,floorY?:number)=>void;
export type BayTower = {x:number;z:number;width:number;depth:number;height:number;base:number};
// Hand-placed headlands leave two navigable lanes, and an uninterrupted shaft of sunset.
export const BAY_LANDS = [
  {x:-25,z:-30,rx:19,rz:12,h:3.6,phase:.8},
  {x:36,z:-45,rx:25,rz:14,h:3.0,phase:2.1},
  {x:-50,z:-106,rx:43,rz:18,h:3.5,phase:1.3},
  {x:76,z:-121,rx:42,rz:17,h:3.2,phase:3.2},
  {x:-112,z:-199,rx:82,rz:29,h:5.2,phase:1.8},
  {x:139,z:-210,rx:78,rz:28,h:4.5,phase:.7},
  {x:-91,z:-43,rx:16,rz:9,h:1.8,phase:2.5},
  {x:113,z:-39,rx:21,rz:11,h:2.4,phase:1.1},
  {x:-142,z:-102,rx:22,rz:12,h:2.0,phase:3.4},
  {x:153,z:-111,rx:19,rz:10,h:2.6,phase:.4},
  {x:-204,z:-180,rx:18,rz:9,h:1.5,phase:1.7},
  {x:239,z:-222,rx:17,rz:10,h:2.2,phase:2.9},
  {x:-54,z:-246,rx:15,rz:7,h:1.4,phase:1.9},
  {x:45,z:-245,rx:13,rz:6,h:1.6,phase:.2},
].map((land,index)=>({...land,erosion:index<2?1:0}));
export function bayRadius(a:number,phase:number,erosion=0) {
  // Local coves and short rock shelves only on the two foreground headlands.
  return 1+.13*Math.sin(a*3+phase)+.07*Math.sin(a*5-phase)+.025*Math.cos(a*9+phase)
    +erosion*(.032*Math.sin(a*11+phase*2)+.018*Math.cos(a*17-phase)-.065*Math.pow(.5+.5*Math.cos(a*4+phase),8));
}
export function bayLandHeight(x:number,z:number) {
  let height=-13;
  for(const l of BAY_LANDS){
    const dx=(x-l.x)/l.rx,dz=(z-l.z)/l.rz,a=Math.atan2(dz,dx),r=Math.hypot(dx,dz)/bayRadius(a,l.phase,l.erosion);
    if(r<1) height=Math.max(height,-12+.16+l.h*Math.pow(Math.max(0,1-r*r),1.8)+Math.sin(x*.6)*Math.cos(z*.5)*.12*(1-r));
  }
  return height;
}

/** Reference composition: a cultivated tropical estuary, distant lavender city and two landmark spires. */
export function createReferenceBay(parent:THREE.Group,palm:Palm,authored=false) {
  const group=new THREE.Group();group.name='Reference bay · sculpted shores and sunset metropolis';parent.add(group);
  let seed=61731;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296;};
  const range=(a:number,b:number)=>a+(b-a)*random();
  const batches:Record<string,THREE.BufferGeometry[]>={stone:[],metal:[],glass:[],glow:[],windows:[],leaves:[],bark:[]};
  const towers:BayTower[]=[];
  const add=(kind:string,g:THREE.BufferGeometry,tint:THREE.ColorRepresentation)=>{
    const geo=g.index?g.toNonIndexed():g;if(geo!==g)g.dispose();geo.deleteAttribute('uv');
    const c=new THREE.Color(tint),n=geo.getAttribute('position').count,colors=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(colors,i*3);
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));batches[kind].push(geo);
  };
  const box=(kind:string,x:number,y:number,z:number,w:number,h:number,d:number,c:THREE.ColorRepresentation)=>add(kind,new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
  function line(kind:string,points:THREE.Vector3[],radius:number,c:THREE.ColorRepresentation){
    add(kind,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),Math.max(12,points.length*3),radius,5,false),c);
  }
  const lamps:THREE.Vector3[]=[];
  // Concentric terrain rings form a continuous sloping beach, not an extruded flat disc.
  for(const l of BAY_LANDS){
    const near=l.erosion>0;
    const positions:number[]=[],colors:number[]=[],indices:number[]=[],radial=18,angular=128;
    for(let j=0;j<=radial;j++)for(let i=0;i<=angular;i++){
      const a=i/angular*Math.PI*2,r=j/radial,edge=bayRadius(a,l.phase,l.erosion);
      const x=l.x+Math.cos(a)*l.rx*r*edge,z=l.z+Math.sin(a)*l.rz*r*edge;
      const y=-12+.16+l.h*Math.pow(1-r*r,1.8)+(Math.sin(x*.6)*Math.cos(z*.5)*.12)*(1-r);
      positions.push(x,y,z);
      const grass=new THREE.Color('#465342').lerp(new THREE.Color('#75805a'),.5+.25*Math.sin(x*.7+z*.3));
      const sand=new THREE.Color('#c39d82');
      grass.lerp(sand,THREE.MathUtils.smoothstep(r,.77,.96));
      grass.multiplyScalar(.85+.15*Math.cos(a-2));grass.toArray(colors,colors.length);
      if(j<radial&&i<angular){const k=j*(angular+1)+i;indices.push(k,k+1,k+angular+1,k+1,k+angular+2,k+angular+1);}
    }
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const normals=geometry.getAttribute('normal');for(let i=0;i<=angular;i++)normals.setXYZ(i,0,1,0);
    const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94}));mesh.name='Sculpted tropical headland';if(!authored)group.add(mesh);else{geometry.dispose();mesh.material.dispose();}
    // Rough stone shoreline sits below the bank, breaking the perfect contour.
    for(let i=0;i<(authored?0:100);i++){
      const a=i*2.399+l.phase; if(Math.sin(a*3+l.phase)>.15)continue; const r=bayRadius(a,l.phase,l.erosion)*(1+range(-.025,.025)),x=l.x+Math.cos(a)*l.rx*r,z=l.z+Math.sin(a)*l.rz*r;
      const rock=new THREE.IcosahedronGeometry(range(.28,.7),1);rock.scale(1.5,.5,1);rock.rotateY(a);rock.translate(x,-11.96,z);add('stone',rock,0x89766f);
    }
    // Vegetation: overlapping multi-lobed broadleaf trees, grounded on the actual terrain.
    for(let i=0;i<Math.round(l.rx*(near?1.75:2.5));i++){
      const a=random()*Math.PI*2,r=Math.sqrt(random())*.72,x=l.x+Math.cos(a)*l.rx*r,z=l.z+Math.sin(a)*l.rz*r;
      // Clearings and grouped tree heights break the uniform carpet of foliage.
      const patch=Math.sin(x*.17+l.phase)*Math.cos(z*.21);
      if(patch>(near?.22:.48)||villageClearing(x,z))continue;
      const y=bayLandHeight(x,z),h=range(near?.5:.65,near?4.1:3.1)*(.8+.4*(1-patch));
      if(i%(near?6:4)===0){palm(x,z,range(near?5:4,near?9:7),range(.3,1.5),false,y-.1);continue;}
      add('bark',new THREE.CylinderGeometry(.06,.13,h,5).translate(x,y+h/2,z),0x685347);
      // Solid interior lobes soften the paper-leaf silhouette at the nearest banks.
      if(near)for(let k=0;k<3;k++){
        const crown=new THREE.IcosahedronGeometry(.5+h*.15,2);
        crown.scale(1,.68,1);crown.translate(x+Math.cos(k*2.4)*h*.18,y+h-.18,z+Math.sin(k*2.4)*h*.18);
        add('leaves',crown,0x3e5439);
      }
      const spread=near?(i%3===0?.52:.31):.4;
      for(let k=0;k<(near?3+i%3:5);k++){
        const angle=k*2.399,rad=range(.6,1.35)*(near?(.6+h*.17):1);
        const center=new THREE.Vector3(x+Math.cos(angle)*h*spread,y+h+range(-.3,.4)+(near?Math.sin(k*1.8)*h*.17:0),z+Math.sin(angle)*h*spread);
        if(near)line('bark',[new THREE.Vector3(x,y+h*.45,z),center.clone().add(new THREE.Vector3(0,-rad*.3,0))],.045,0x685347);
        const vertices:number[]=[],norm=new THREE.Vector3(),side=new THREE.Vector3(),up=new THREE.Vector3();
        // Overlapping curved leaf blades give the canopy a porous, organic edge.
        for(let leaf=0;leaf<(l.z < -85 ? 32 : 64);leaf++){
          const a=leaf*2.399,ny=range(-.8,1),r=Math.sqrt(1-ny*ny);
          norm.set(Math.cos(a)*r,ny,Math.sin(a)*r);
          side.crossVectors(norm,new THREE.Vector3(0,1,0)).normalize();up.crossVectors(side,norm).normalize();
          const origin=center.clone().add(new THREE.Vector3(norm.x*rad, norm.y*rad*.68,norm.z*rad).multiplyScalar(range(.55,1)));
          const length=range(.28,.48)*rad,width=length*.45;
          const points=[origin.clone().addScaledVector(up,-length),origin.clone().addScaledVector(side,-width),origin.clone().addScaledVector(norm,.055),origin.clone().addScaledVector(side,width),origin.clone().addScaledVector(up,length)];
          for(const [a,b,c]of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])vertices.push(...points[a].toArray(),...points[b].toArray(),...points[c].toArray());
        }
        const leaf=new THREE.BufferGeometry();leaf.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));leaf.computeVertexNormals();
        add('leaves',leaf,new THREE.Color().setHSL(range(.25,.31),range(.38,.56),range(.12,.22)));
      }
    }
    // Low dune shrubs and exposed boulder groups soften the forest-to-beach boundary.
    for(let i=0;i<(near?40:22);i++){
      const a=i*2.399+l.phase,r=near?.55+random()*.34:.76+random()*.08;
      const x=l.x+Math.cos(a)*l.rx*r,z=l.z+Math.sin(a)*l.rz*r,y=bayLandHeight(x,z);
      if(y< -11.8||villageClearing(x,z)||(near&&Math.sin(a*3+l.phase)>.2))continue;
      for(let k=0;k<3;k++){
        const g=new THREE.IcosahedronGeometry(range(.24,.48),1);
        g.scale(1.3,.55,1);g.translate(x+k*.27,y+.15,z+Math.sin(k)*.3);
        add(i%4===0?'stone':'leaves',g,i%4===0?0x9d8a79:0x566347);
      }
    }
    // Near-island understory: low plants and tufts sit on the terrain, leaving paths clear.
    if(l.z > -60)for(let i=0;i<130;i++){
      const a=i*2.399+l.phase,r=.25+random()*(near?.58:.46);
      const x=l.x+Math.cos(a)*l.rx*r,z=l.z+Math.sin(a)*l.rz*r,y=bayLandHeight(x,z);
      if(Math.sin(x*.17+l.phase)*Math.cos(z*.21)>.6)continue;
      const tint=new THREE.Color().setHSL(range(.22,.30),.35,range(.17,.26));
      for(let k=0;k<5;k++){
        const angle=k*2.399,dx=Math.cos(angle),dz=Math.sin(angle),h=range(.18,.52),w=.07;
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([
          x-dz*w,y,z+dx*w,x+dz*w,y,z-dx*w,x+dx*.18,y+h,z+dz*.18,
        ],3));g.computeVertexNormals();add('leaves',g,tint);
      }
      if(i%7===0){const g=new THREE.IcosahedronGeometry(range(.22,.48),1);g.scale(1.5,.65,1);g.translate(x,y+.18,z);add('leaves',g,0x536349);}
    }
  // Thin walking trail follows the contours, embedded in the land.
    const path=Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*2,r=(.78+(near?.025*Math.sin(a*5+l.phase):0))*bayRadius(a,l.phase,l.erosion),x=l.x+Math.cos(a)*l.rx*r,z=l.z+Math.sin(a)*l.rz*r;return new THREE.Vector3(x,bayLandHeight(x,z)+.045,z);});
    // Ribbon mesh maintains a flat walking surface instead of a round pipe.
    const pv:number[]=[],pi:number[]=[];
    path.forEach((p,i)=>{const tangent=path[Math.min(i+1,64)].clone().sub(path[Math.max(i-1,0)]).normalize();const side=new THREE.Vector3(-tangent.z,0,tangent.x).multiplyScalar(near?.23:.38);for(const sign of [-1,1])pv.push(p.x+side.x*sign,p.y,p.z+side.z*sign);if(i<64){const k=i*2;pi.push(k,k+1,k+2,k+1,k+3,k+2);}});
    const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.Float32BufferAttribute(pv,3));pg.setIndex(pi);pg.computeVertexNormals();add('stone',pg,near?0x8d8068:0xb9a082);
    for(let i=0;i<64;i+=5){const p=path[i];box('metal',p.x,p.y+.3,p.z,.06,.6,.06,0x6a676a);lamps.push(p.clone().add(new THREE.Vector3(0,.62,0)));}
  }
  // Near palms frame the window at different heights and depths, as in the reference.
  if(!authored){
  palm(-8.9,-14,19.5,2.2,true,bayLandHeight(-8.9,-14));
  palm(-13.4,-21,17.5,2.3,true,bayLandHeight(-13.4,-21));
  palm(18,-27,21,-1.8,true,bayLandHeight(18,-27));
  }

  // Independent district stream keeps vegetation edits from rearranging the city.
  seed=335770824;
  // The far mainland has a curved waterline and enough depth to carry several districts.
  const shape = new THREE.Shape(mainlandOutline());
  shape.closePath();
  const mainland=new THREE.ShapeGeometry(shape,32);mainland.rotateX(Math.PI/2);mainland.translate(0,-11.55,0);const mi=mainland.index!;for(let i=0;i<mi.count;i+=3){const a=mi.getX(i);mi.setX(i,mi.getX(i+2));mi.setX(i+2,a);}mainland.computeVertexNormals();add('stone',mainland,0x8b7781);
  // Building façades use metre-scaled world coordinates. Floor height stays constant on tall towers.
  const glassMat=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.48,emissive:0x544056,emissiveIntensity:.12});
  glassMat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vCityPosition; varying vec3 vCityNormal; varying vec3 vCityWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCityPosition=position;vCityNormal=normal;vCityWorld=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 vCityPosition; varying vec3 vCityNormal; varying vec3 vCityWorld;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float horizontal=mix(vCityPosition.x,vCityPosition.z,step(.6,abs(vCityNormal.x)));
      vec2 cell=vec2(horizontal/.72,vCityPosition.y/.92);
      vec2 f=fract(cell),aa=max(fwidth(cell)*.8,vec2(.015));
      float pane=smoothstep(.045,.045+aa.x,f.x)*(1.-smoothstep(.93-aa.x,.93,f.x))*smoothstep(.07,.07+aa.y,f.y)*(1.-smoothstep(.90-aa.y,.90,f.y));
      float wall=step(abs(vCityNormal.y),.65);
      float id=fract(sin(dot(floor(cell),vec2(17.17,91.7)))*43758.5453);
      float sunFace=max(dot(normalize(vCityNormal),normalize(vec3(-.5,.25,-1.))),0.);
      diffuseColor.rgb*=mix(vec3(.82,.88,1.10),vec3(1.28,1.04,.80),sunFace);
      diffuseColor.rgb*=mix(1.,mix(.68,1.06,pane),wall);
      float occupied=mix(.68,.86,smoothstep(-70.,90.,vCityPosition.x));
      float office=fract(sin(dot(floor(cell/vec2(4.,3.)),vec2(37.4,19.2)))*17371.7);
      float warm=step(occupied+.08,office)*step(.12,id)*pane*wall;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.40,.19),warm*.48);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
      float distanceHaze=smoothstep(380.,2200.,length(cameraPosition-vCityWorld))*.20;
      float sunsetAxis=exp(-pow((vCityPosition.x+34.)/105.,2.));
      vec3 cityMist=mix(vec3(.20,.13,.27),vec3(.42,.18,.19),sunsetAxis);
      gl_FragColor.rgb=mix(gl_FragColor.rgb,cityMist,distanceHaze);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(.55,.23,.07)*warm*.55;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse*=.90;reflectedLight.directSpecular*=.90;');
  };glassMat.customProgramCacheKey=()=> 'reference-city-curtainwall-v12';glassMat.userData.preserveShading=true;
  function tower(x:number,z:number,w:number,d:number,h:number,kind:number,layer=0){
    const base=-10.95;
    const districtColor=x>55?'#687b9c':x < -65?'#a18a92':'#b39a91';
    const tint=new THREE.Color(districtColor).multiplyScalar(range(.86,1.05)).lerp(new THREE.Color('#c18b9e'),Math.min(.18,layer*.06));
    towers.push({x,z,width:w,depth:d,height:h+((kind===3)?8:0),base});
    if(kind>=4){
      // Distinct silhouettes: split towers, terraced hotels, slender apartments,
      // curved curtain walls and garden slabs. Shared batches retain few draw calls.
      if(kind===4){
        for(const side of [-1,1]){
          box('glass',x+side*w*.29,base+h*.5,z,w*.38,h,d,tint);
          box('metal',x+side*w*.29,base+h+.15,z,w*.42,.3,d+.3,0xbfa7ba);
        }
        box('metal',x,base+h*.73,z,w,.7,d*.5,0xbda9bf);
      }else if(kind===5){
        for(let j=0;j<4;j++){
          const hh=h*(1-j*.18),xx=x+(j-1.5)*w*.25;
          box('glass',xx,base+hh/2,z,w*.26,hh,d,tint);
          box('stone',xx,base+hh+.15,z,w*.28,.3,d+.5,0xc5aba7);
          box('leaves',xx,base+hh+.4,z-d*.25,w*.2,.35,d*.3,0x59604d);
        }
      }else if(kind===6){
        box('glass',x,base+h/2,z,w*.72,h,d*.8,tint);
        for(let y=2;y<h;y+=2.3){
          box('stone',x,base+y,z+d*.42,w*.9,.14,1.1,0xb8a1ac);
          box('metal',x,base+y+.45,z+d*.42+.52,w*.9,.07,.06,0xa79cb1);
        }
        box('stone',x,base+h+.7,z,w*.4,1.4,d*.4,0x9a879c);
      }else if(kind===7){
        const g=new THREE.CylinderGeometry(w*.38,w*.52,h,32);g.scale(1,1,d/w);g.translate(x,base+h/2,z);add('glass',g,tint);
        for(let y=3;y<h;y+=3.2){
          const r=w*(.52-.14*y/h),g=new THREE.CylinderGeometry(r+.07,r+.07,.12,32);
          g.scale(1,1,d/w);g.translate(x,base+y,z);add('metal',g,0xb1a0b8);
        }
      }else{
        box('glass',x,base+h/2,z,w,h,d*.72,tint);
        for(let y=3;y<h;y+=4){
          box('stone',x,base+y,z,w+1,.22,d+.7,0xc6a9ae);
          for(const side of [-1,1])box('leaves',x+side*w*.35,base+y+.4,z+d*.36,w*.19,.45,.6,0x53604d);
        }
      }
    }else if(kind===2){
      add('glass',new THREE.CylinderGeometry(w*.40,w*.52,h,24).translate(x,base+h/2,z),tint);
      for(let y=2;y<h;y+=2.8)add('metal',new THREE.CylinderGeometry(w*(.52-.12*y/h)+.06,w*(.52-.12*y/h)+.06,.10,24).translate(x,base+y,z),0xa399b2);
    }else{
      const stages=kind===3?5:kind===1?3:1;
      for(let j=0;j<stages;j++){
        const bottom=kind===3?[0,.67,.82,.91,.97][j]:kind===1?[0,.65,.87][j]:0;
        const top=kind===3?[.67,.82,.91,.97,1][j]:kind===1?[.65,.87,1][j]:1;
        const scale=1-j*(kind===3?.16:.2),hh=h*(top-bottom);
        // Real curtain-wall infill, mullions and floor spandrels on the prominent façades.
        if(layer===0){
          const cols=Math.max(2,Math.floor(w*scale/.95)),rows=Math.floor(hh/1.15);
          for(let row=0;row<rows;row++){
            const y=base+h*bottom+.55+row*1.15;
            for(let col=0;col<cols;col++){
              const px=x-w*scale*.5+(col+.5)*w*scale/cols;
              const lit=random()<(x>55?.16:x < -65?.26:.34);
              box(lit?'windows':'metal',px,y,z+d*scale*.5+.035,w*scale/cols*.66,.65,.025,lit?(random()<.7?0xf0be83:0x9daecb):0x5e617f);
            }
            box('metal',x,y+.45,z+d*scale*.5+.055,w*scale,.055,.035,0x8e809a);
          }
        }
        box('glass',x,base+h*bottom+hh/2,z,w*scale,hh,d*scale,tint);
        box('metal',x,base+h*top,z,w*scale+.2,.16,d*scale+.2,0xb8a4b8);
        for(const side of [-1,1]){
          box('metal',x+side*w*scale*.46,base+h*bottom+hh/2,z+d*scale*.504,.10,hh,.10,0xc3adbc);
          box('metal',x+side*w*scale*.5,base+h*bottom+hh/2,z,.10,hh,d*scale,0x998b9e);
        }
      }
    }
    // Art deco setbacks, illuminated crown and a fine spire distinguish the reference's main landmark.
    if(kind===3){
      add('metal',new THREE.ConeGeometry(w*.14,4,8).translate(x,base+h+2,z),0xafa6bf);
      add('metal',new THREE.CylinderGeometry(.025,.11,6,6).translate(x,base+h+5,z),0xc2acb5);
      for(const side of [-1,1])box('glow',x+side*w*.17,base+h*.9,z+d*.18,.055,h*.14,.055,0xfbd7ae);
    }
    if(layer===0){
      const podiumHeight=Math.min(3.4,h*.15);
      box('stone',x,base+podiumHeight/2,z,w+2.2,podiumHeight,d+2,0xb497a0);
      for(let c=0;c<Math.max(2,Math.floor(w/1.3));c++)box('glass',x-w*.43+c*1.3,base+1.2,z+d*.5+1.015,1.02,1.65,.04,0x666984);
      if(kind===1)for(let y=4;y<h*.58;y+=3.2){
        box('stone',x,base+y,z+d*.5+.43,w+.6,.12,1.0,0xc5afb4);
        box('metal',x,base+y+.48,z+d*.5+.88,w+.5,.035,.035,0x92869b);
      }
      // Recessed lobby portico, paired columns, inset roof garden and balcony uprights.
      for(const side of [-1,1])box('stone',x+side*w*.4,base+1.3,z+d*.5+1.25,.24,2.6,.7,0xbfa49a);
      box('stone',x,base+2.7,z+d*.5+1.25,w+.8,.16,1.8,0xccafa0);
      if(kind===1){
        for(let y=4;y<h*.58;y+=3.2)for(let c=0;c<5;c++)
          box('metal',x-w*.45+c*w*.225,base+y+.25,z+d*.5+.88,.035,.48,.035,0x92869b);
        for(const side of [-1,1]){
          box('stone',x+side*w*.28,base+h*.65+.25,z,w*.22,.5,d*.5,0x998991);
          box('leaves',x+side*w*.28,base+h*.65+.6,z,w*.19,.3,d*.45,0x46584b);
        }
      }
      // Rooftop equipment breaks the silhouette without repeating a crown on every roof.
      if(kind===0){box('stone',x-w*.2,base+h+.4,z,.9,.8,1.4,0x897b91);box('metal',x+w*.25,base+h+.8,z-.2,.045,1.6,.045,0xb6a2b5);}
    }
    box('stone',x,base+.65,z,w+1.8,1.3,d+1.6,0x9c899e);
  }
  // Distant districts descend into the orange atmospheric haze around the sun.
  for(let layer=3;layer>=2;layer--){
    const z=-305-layer*48;
    for(let i=0;i<67;i++){
      const x=-320+i*9.8+range(-1.1,1.1);
      if(i%17===3||(layer===0&&Math.abs(Math.sin(x*.024))<.16))continue;
      if(layer===0&&((x>57&&x<88)||(x>101&&x<120)))continue;
      const central=Math.abs(x+34)<35;
      const district=.46+.54*Math.pow(.5+.5*Math.sin(x*.036+layer),1.25);
      const h=central?range(4,10):range(7,32)*district*(layer===2?.78:1)*(x<0?.72:1);
      tower(x,z+range(-9,9),range(4.6,7.4),range(5,9),h,Math.floor(random()*9),layer);
    }
  }
  if(!authored){tower(74,-258,11.4,10,68,3);tower(111,-281,8.4,8.4,54,1);}
  else towers.push({x:74,z:-258,width:11.4,depth:10,height:78,base:-10.95},{x:111,z:-281,width:8.4,depth:8.4,height:59.85,base:-10.95});
  tower(42,-270,8.5,10,35,1);
  tower(123,-284,9.8,10,41,2);
  tower(15,-279,6.5,7,25,1);


  // A deeper metropolitan belt has separate clusters, leaving the sunset axis low.
  // Use its own seed so expanding the skyline does not rearrange resort details.
  const resortSeed = seed;
  seed = 140611;
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 27; column++) {
      const x = -594 + column * 45 + (row % 2) * 16;
      const z = -500 - row * 63 + range(-8, 8);
      if (!cityFootprintAvailable(x, z, 23, 26)) continue;
      const sunsetCorridor = x > -130 && x < 20;
      const cluster = Math.pow(.5 + .5 * Math.sin(x * .019 + row * .8), 1.6);
      const height = sunsetCorridor ? range(7, 14) : range(20, 36) + cluster * (row === 2 ? 27 : 41);
      tower(x, z, range(13, 21), range(15, 24), height, column % 3 === 0 ? 3 : 1, 3 + row);
    }
  }
  // Western warehouse uplands and the bridge's east-bank neighbourhood.
  for (const side of [-1, 1]) {
    for (let row = 0; row < 2; row++) {
      for (let column = 0; column < 5; column++) {
        const x = side * (370 + column * 48) + row * 12;
        const z = Math.min(cityShore(x) - 42 - row * 72, -360 - row * 72);
        if (!cityFootprintAvailable(x, z, 27, 30)) continue;
        const height = side < 0 ? range(16, 33) : range(24, 49);
        tower(x, z, range(17, 25), range(20, 28), height, column % 2 === 0 ? 5 : 1, 2 + row);
      }
    }
  }
  seed = resortSeed;

  // Small resort islands have villas, shaded terraces, jetties and gently arched footbridges.
  for(let i=6;i<BAY_LANDS.length;i++){
    const l=BAY_LANDS[i],y=bayLandHeight(l.x,l.z);
    if(i%3!==1){
      for(const dx of [-3.1,3.1]){
        box('stone',l.x+dx,y+1,l.z,4.6,2,3.6,0xcab098);
        box('glass',l.x+dx,y+1,l.z+1.82,3.8,1.3,.06,0x6e8294);
        box('stone',l.x+dx,y+2.1,l.z,5.3,.22,4.5,0xd9c0a1);
        box('glow',l.x+dx,y+1.9,l.z+2.2,4.3,.035,.035,0xf1bc83);
      }
    }
    const start=l.z+l.rz*.7,end=l.z+l.rz+5;
    box('stone',l.x,-11.25,(start+end)/2,1.6,.25,end-start,0xa58c7e);
    for(let z=start;z<end;z+=2.2)for(const side of [-1,1])box('metal',l.x+side*.7,-11.7,z,.12,1.5,.12,0x786d72);
    box('stone',l.x,-11.25,end,5.5,.25,1.7,0xbba089);
    lamps.push(new THREE.Vector3(l.x,-10.4,end));
  }
  // Two short bridges cross the sheltered channels between garden islands.
  for(const [ax,az,bx,bz] of [[-91,-43,-52,-35],[113,-39,61,-45]]){
    const pts=Array.from({length:25},(_,i)=>{
      const t=i/24;return new THREE.Vector3(THREE.MathUtils.lerp(ax,bx,t),-9.3+Math.sin(t*Math.PI)*2,THREE.MathUtils.lerp(az,bz,t));
    });
    for(let i=0;i<24;i++){
      const a=pts[i],b=pts[i+1],g=new THREE.BoxGeometry(a.distanceTo(b)+.08,.18,1.4);
      g.rotateZ(Math.atan2(b.y-a.y,Math.hypot(b.x-a.x,b.z-a.z)));g.rotateY(-Math.atan2(b.z-a.z,b.x-a.x));g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);add('stone',g,0xbfa58f);
    }
    for(const side of [-1,1])line('metal',pts.map(p=>p.clone().add(new THREE.Vector3(0,.7,side*.65))),.045,0xb8a6a1);
    for(let i=3;i<23;i+=4){const p=pts[i];box('stone',p.x,(p.y-12)/2,p.z,.32,p.y+12,.55,0xa79387);}
  }
  // Resort pavilions and docks belong to the actual raised headlands.
  for(const site of [{x:-22,z:-108},{x:72,z:-119},{x:137,z:-209},{x:-115,z:-198}]){
    const y=bayLandHeight(site.x,site.z)+.1;
    box('stone',site.x,y+.15,site.z,8,.3,5,0xb7a18b);
    for(const dx of [-3.3,3.3])for(const dz of [-1.9,1.9])box('stone',site.x+dx,y+1.2,site.z+dz,.13,2.3,.13,0xd3bc9b);
    const roof=new THREE.ConeGeometry(5.5,1.8,4).rotateY(Math.PI/4).scale(1,1,.65).translate(site.x,y+3.1,site.z);add('stone',roof,0x7b727f);
    box('glow',site.x,y+2.25,site.z+2.1,6.5,.07,.07,0xf6cb8c);
  }
  const mats:Record<string,THREE.Material>={stone:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82}),metal:new THREE.MeshStandardMaterial({vertexColors:true,metalness:.22,roughness:.62,envMapIntensity:.25}),glass:glassMat,glow:new THREE.MeshBasicMaterial({vertexColors:true}),windows:new THREE.MeshBasicMaterial({vertexColors:true}),leaves:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,side:THREE.DoubleSide}),bark:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95})};
  // Apply aerial perspective to the whole city, including pale roof ledges and
  // mullions. Leaving those ungraded makes distant buildings look like white blocks.
  for(const key of ['stone','metal','windows','glow']){
    const material=mats[key]; material.userData.preserveShading=true;
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vBayPosition; varying vec3 vBayWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBayPosition=position;vBayWorld=(modelMatrix*vec4(position,1.)).xyz;');
      shader.fragmentShader='varying vec3 vBayPosition; varying vec3 vBayWorld;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
        float city=smoothstep(240.,280.,-vBayPosition.z);
        float depth=smoothstep(380.,2200.,length(cameraPosition-vBayWorld));
        float sunsetAxis=exp(-pow((vBayPosition.x+34.)/105.,2.));
        vec3 haze=mix(vec3(.20,.13,.27),vec3(.42,.18,.19),sunsetAxis);
        vec3 graded=gl_FragColor.rgb;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(graded,haze,depth*.20),city);
      `);
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        float cityLight=smoothstep(240.,280.,-vBayPosition.z);
        reflectedLight.directDiffuse*=mix(1.,.90,cityLight);
        reflectedLight.directSpecular*=mix(1.,.90,cityLight);
      `);
    };material.customProgramCacheKey=()=> 'bay-city-atmosphere-v11-'+key;
  }
  for(const key of ['leaves','bark']){
    const material=mats[key];material.userData.preserveShading=true;
    material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 vIslandPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvIslandPosition=position;');
      shader.fragmentShader='varying vec3 vIslandPosition;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
        float islandMist=smoothstep(65.,265.,-vIslandPosition.z)*.19;
        gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.26,.14,.19),islandMist);
      `);
    };material.customProgramCacheKey=()=> 'bay-island-atmosphere-v10-'+key;
  }
  for(const [key,parts]of Object.entries(batches))if(parts.length){const g=mergeGeometries(parts,false)!;const mesh=new THREE.Mesh(g,mats[key]);mesh.name=`Reference bay · ${key}`;group.add(mesh);parts.forEach(p=>p.dispose());}
  const lights=new THREE.InstancedMesh(new THREE.SphereGeometry(.12,6,4),new THREE.MeshBasicMaterial({color:0xffcc93}),lamps.length),dummy=new THREE.Object3D();
  lamps.forEach((p,i)=>{dummy.position.copy(p);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix);});lights.name='Waterfront lanterns';group.add(lights);
  createSunsetVillage(group,bayLandHeight);
  towers.sort((a,b)=>b.height-a.height);
  return {towers};
}
