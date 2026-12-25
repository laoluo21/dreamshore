import * as THREE from 'three';
import { schoolRandom } from './school-details.ts';
import type { Surfaces } from './after-school-street.ts';

// Local heights are measured from the footpath. The two shops on the far
// pavement have independent thresholds. Each stair turns along its side window.
export const schoolRow={height:.48,lo:10.55,hi:44,edge:2.60,run:.38};
export const westCorner={height:.39,outer:25.06,end:26.72};
export const eastCorner={height:.45,outer:24.2,end:26.91};
export const lane={mouth:16.8,halfWidth:2.22,radius:1.84,riseStart:28,riseEnd:34,door:40,doorX:-2.54};
export const bendX=lane.halfWidth+lane.radius, bendZ=lane.mouth+lane.radius;

// Road side of the quarter-circle kerb at each corner of the T junction.
export function laneEdge(z:number){
  if(z>=bendZ)return lane.halfWidth;
  return bendX-Math.sqrt(Math.max(0,lane.radius**2-(z-bendZ)**2));
}
export function laneFloor(z:number){
  return -.11*(1-THREE.MathUtils.clamp((z-lane.riseStart)/(lane.riseEnd-lane.riseStart),0,1));
}

type Slab={x0:number,x1:number,z0:number,z1:number,y:number,rise:number,style:number,front:number,side:number};
const shopFrontZ=21.7,shopSideX=4;
const slabs:Slab[]=[];
for(let i=0;i<3;i++){
  const {height,lo,hi,edge,run}=schoolRow;
  slabs.push({x0:lo,x1:hi,z0:0,z1:edge-i*run,y:height*(i+1)/3,rise:height/3,style:0,front:1,side:0});
  for(const sign of [-1,1]){
    const {height,outer,end}=sign<0?westCorner:eastCorner;
    const inner=2.62+i*.32;
    // The rear portion of the footprint is inside the solid shop. A single
    // corner per course keeps the stair nosings and the walkable turn in sync.
    slabs.push({x0:sign<0?-outer:inner,x1:sign<0?-inner:outer,z0:19.9+i*.34,z1:end-i*.32,
      y:height*(i+1)/3,rise:height/3,style:sign<0?1:2,front:-1,side:-sign});
  }
}
export function frontageHeight(x:number,z:number){
  for(let i=slabs.length-1;i>=0;i--){
    const b=slabs[i];
    if(b.side&&z>shopFrontZ&&Math.abs(x)>shopSideX)continue;
    if(x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1)return b.y;
  }
  return 0;
}

// Use a separate diffuse layer on the stairs. Drawing onto a single sheet
// keeps the original aggregate and normal map without darkening the walkway.
function wornTile(concrete:THREE.Texture|null){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d')!,rand=schoolRandom(203131);
  g.fillStyle='#f4f1ea';g.fillRect(0,0,1024,1024);
  if(concrete?.image){
    g.globalAlpha=.32;g.drawImage(concrete.image as CanvasImageSource,0,0,1024,1024);g.globalAlpha=1;
  }
  // Damp patches, pale sand, heel scuffs and occasional branching cracks.
  for(let i=0;i<220;i++){
    const x=rand()*1024,z=rand()*1024,r=7+rand()*79;
    const wash=g.createRadialGradient(x,z,0,x,z,r);
    wash.addColorStop(0,i%4?'#533f2a21':'#fffbee42');wash.addColorStop(1,'#55483a00');
    g.fillStyle=wash;g.fillRect(x-r,z-r,2*r,2*r);
  }
  for(let i=0;i<2400;i++){
    g.fillStyle=i%4?'#3c2e2529':'#f4ecdf55';
    g.fillRect(rand()*1024,rand()*1024,.45+rand()*2.7,.37+rand()*2.3);
  }
  for(let i=0;i<31;i++){
    const x=rand()*1024,z=rand()*1024;
    g.save();g.translate(x,z);g.rotate(rand()*Math.PI);
    for(let k=0;k<7;k++){
      g.strokeStyle='#4a38251a';g.lineWidth=rand()*1.4+.42;
      g.beginPath();g.moveTo(rand()*6,k);
      g.quadraticCurveTo(14,5+k,18+rand()*21,k+rand()*3);g.stroke();
    }
    g.restore();
  }
  for(let i=0;i<7;i++){
    let x=rand()*900,z=rand()*880;
    const angle=rand()*6.28;
    g.beginPath();g.moveTo(x,z);
    for(let k=0;k<19;k++){
      const a=angle+rand()*1.9-.95;
      x+=Math.sin(a)*(2+rand()*9);z+=Math.cos(a)*(3+rand()*11);g.lineTo(x,z);
      if(k===10){g.lineTo(x-9,z+11);g.lineTo(x-8,z+20);g.moveTo(x,z);}
    }
    g.strokeStyle='#372b211e';g.lineWidth=5;g.stroke();g.strokeStyle='#534637c2';g.lineWidth=1.2;g.stroke();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;map.wrapS=map.wrapT=THREE.RepeatWrapping;return map;
}

// One batched material for red quarry tile, grey granite and worn pale edging.
// Individual stone joints cross the lip and continue down the vertical face.
export function buildFrontages(parent:THREE.Group,maps:Surfaces){
  const material=new THREE.MeshStandardMaterial({
    map:wornTile(maps.concrete.map),normalMap:maps.concrete.normalMap,normalScale:new THREE.Vector2(.29,.29),
    vertexColors:true,roughness:.77
  });
  const rand=schoolRandom(5137);
  const colors=[
    ['#be7960','#994e3a','#e6b897'],
    ['#c7a58d','#865f4e','#e5d5bc'],
    ['#d5d0c5','#8f8c86','#f2eddf']
  ];
  const pos:number[]=[],uv:number[]=[],tints:number[]=[],idx:number[]=[];
  const cube=new THREE.BoxGeometry();
  function piece(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,color:string,tone=1){
    const p=cube.attributes.position,n=cube.attributes.normal,base=pos.length/3,c=new THREE.Color(color);
    for(let j=0;j<p.count;j++){
      const x=p.getX(j)<0?x0:x1,y=p.getY(j)<0?y0:y1,z=p.getZ(j)<0?z0:z1;
      pos.push(x,y,z);uv.push((n.getX(j)?z:x)/3.17,(n.getY(j)?-z:y)/3.17);
      const v=tone*(y1-y0>.055&&y===y0?.59:1);
      tints.push(c.r*v,c.g*v,c.b*v);
    }
    for(const index of cube.index!.array)idx.push(index+base);
  }
  for(const b of slabs){
    const {x0,x1,z0,z1,y,rise,front,side,style}=b;
    const [tread,face,trim]=colors[style],bottom=y-rise;
    // Only the L facing the street and lane is visible. The short inner leg
    // meets the long frontage without crossing the glass or the door sill.
    const topZ=side?shopFrontZ:z1;
    const sx=side<0?x0:x1,wallX=-side*shopSideX;
    const sideLo=Math.min(sx,wallX),sideHi=Math.max(sx,wallX);
    const spacing=style===0?.59:.81;
    if(side){
      piece(sideLo,sideHi,bottom,y-.036,topZ,z1,face);
      piece(sideLo,sideHi,y-.036,y,topZ,z1,tread);
    }
    const line=front>0?z1:z0;
    const nose=(z:number,w:number)=>[Math.min(z,z-front*w),Math.max(z,z-front*w)] as const;
    const [a,d]=nose(line+front*.014,.061);
    for(let x=x0;x<x1-.001;x+=spacing){
      const end=Math.min(x+spacing,x1),tone=.88+rand()*.26;
      piece(x,end,bottom,y-.036,z0,topZ,face,tone);
      piece(x,end,y-.036,y,z0,topZ,tread,tone);
      // A missing bit of nosing reveals darker mortar while the tread
      // beneath stays at the same height as the walkable surface.
      if(rand()<.18&&end-x>.25){
        const cut=x+.04+rand()*(end-x-.19),length=.022+.092*rand();
        piece(x,cut,y-.033,y+.001,a,d,trim,tone);
        piece(cut,cut+length,y-.027,y+.0003,a+.008,d-.009,'#827463',.85);
        piece(cut+length,end,y-.033,y+.001,a,d,trim,tone);
      }else piece(x,end,y-.033,y+.001,a,d,trim,tone);
    }
    const [g,h]=nose(line-front*.071,.012);
    piece(x0,x1,y,y+.0015,g,h,face);
    if(side){
      const [l,r]=[sx+side*.014,sx-side*.047].sort((a,b)=>a-b);
      piece(l,r,y-.033,y+.001,d,z1,trim);
      piece(sideLo,sideHi,y-.033,y+.001,z1-.047,z1+.014,trim);
    }
    // Vertical mortar joints, plus divisions in the deeper landing.
    const seam=style===0?'#804635':'#666057';
    for(let x=x0+spacing;x<x1-.02;x+=spacing){
      piece(x-.004,x+.004,y,y+.002,z0,topZ,seam);
      piece(x-.004,x+.004,bottom,y-.032,line-.002,line+.002,seam);
    }
    if(side)for(let z=z0+spacing;z<z1;z+=spacing)
      piece(sideLo,sideHi,y,y+.002,z-.004,z+.004,seam);
    if(y>2.5*rise){
      for(let z=line-front*spacing;z>z0&&z<topZ;z-=front*spacing)
        piece(x0,x1,y,y+.002,z-.004,z+.004,seam);
    }
  }
  // Light glazed end tiles on the stepped cheek next to the gatehouse.
  for(let i=0;i<3;i++){
    const rise=schoolRow.height/3,y=i*rise,z=schoolRow.edge-i*schoolRow.run;
    const {lo}=schoolRow;
    piece(lo-.034,lo,y+.003,y+rise-.003,.035,z,'#eee7d7');
    for(let t=.34;t<z;t+=.31)piece(lo-.036,lo-.034,y+.003,y+rise-.003,t-.004,t+.004,'#aa9a86');
  }
  cube.dispose();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));geo.setIndex(idx);geo.computeVertexNormals();
  const mesh=new THREE.Mesh(geo,material);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);
}
