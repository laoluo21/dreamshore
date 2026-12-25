import * as THREE from 'three';
import {StreetKit,tree} from './courtyard-kit.ts';
import {SignAtlas} from './millennium-kit.ts';
import {bench} from './courtyard-civic-buildings.ts';
import {districts} from './courtyard-districts.ts';
import type {Solid} from './courtyard-market-goods.ts';

type Point=[number,number];
const pi=Math.PI;
const green='#607c64',brick='#ac8069',stone='#c9bea4',iron='#72857b',cream='#ead7a6';
const lots=[
  {id:'south',x:10,z:66,w:29,d:20},
  {id:'central',x:46,z:-1,w:23,d:15},
  {id:'west',x:-140,z:-50,w:23,d:17},
  {id:'north',x:57.8,z:-161,w:20,d:18.5},
  {id:'east',x:131,z:-94,w:23,d:17.5},
] as const;
const bridge:Point[]=[[-11.5,-.45],[-5,-.45],[-1.9,1.9],[3.3,1.9],[6.65,-.85],[11.55,-.85]];
function bridgeDistance(x:number,z:number){
  let nearest=Infinity;
  for(let i=1;i<bridge.length;i++){
    const [ax,az]=bridge[i-1],[bx,bz]=bridge[i],dx=bx-ax,dz=bz-az;
    const t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    nearest=Math.min(nearest,Math.hypot(x-ax-t*dx,z-az-t*dz));
  }
  return nearest;
}
function path(k:StreetKit,points:Point[],width:number,color:string,y=.10){
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i];
    k.box((ax+bx)/2,y,(az+bz)/2,width,.048,Math.hypot(bx-ax,bz-az)+.06,color,'paving',Math.atan2(bx-ax,bz-az));
    if(i>1)k.piece('post',ax,y,az,width/2,.048,width/2,color,'paving');
  }
}
function seat(k:StreetKit,solid:Solid,x:number,z:number,w=2.35){
  bench(k,x,.10,z,w);solid(x,z,w,.72);
}
function planting(k:StreetKit,solid:Solid,x:number,z:number,w:number,d:number,flowers:string){
  k.box(x,.20,z,w,.25,d,stone,'paving');k.box(x,.34,z,w-.16,.07,d-.16,'#817b5e');
  const n=Math.ceil(w/.47);
  for(let i=0;i<n;i++)for(let j=0;j<3;j++){
    const px=x-w*.46+(i+.5)*w*.90/n,pz=z+(j-1)*d*.27;
    k.piece('leaf',px,.53,pz,.28,.26,1,i%2?'#758656':'#5d794a','leaves',i*1.79+j,-.22);
    if((i+j)%3!==1)k.piece('ball',px,.60,pz,.087,.063,.092,flowers);
  }
  solid(x,z,w,d);
}
function shade(k:StreetKit,solid:Solid,x:number,z:number,size:number,seed:number){
  tree(k,x,z,size,seed);solid(x,z,size*1.60,size*1.10);
}
function globe(k:StreetKit,solid:Solid,x:number,z:number){
  k.piece('post',x,1.69,z,.068,3.38,.068,iron,'metal');k.piece('ball',x,3.53,z,.22,.26,.22,'#eee2be');
  solid(x,z,.18,.18);
}
// A narrow drooping twig with alternating spear-shaped blades. Each instance
// has real gaps between leaves, including when seen against a bright sky.
function willowTwig(){
  const pos:number[]=[],indices:number[]=[];
  const diamond=(x:number,y:number,z:number,w:number,h:number,lean:number)=>{
    const i=pos.length/3;
    pos.push(x,y,z,x+lean*.37-w,y-h*.39,z+.015,x+lean,y-h,z+.035,x+lean*.37+w,y-h*.43,z);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  };
  diamond(0,0,0,.010,1.08,.083);
  for(let j=0;j<13;j++){
    const t=j/13,sgn=j%2?1:-1;
    diamond(.075*t,-.065-j*.074,0,.034-.011*t,.175+.045*(j%3),sgn*(.085+.024*(j%4)));
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
function lotusGarden(k:StreetKit,solid:Solid){
  const disk=new THREE.CylinderGeometry(1,1,1,56),twig=willowTwig();
  const pad=new THREE.CylinderGeometry(1,1,1,20,1,false,.23,2*pi-.49);
  const ripple=new THREE.TorusGeometry(1,.009,4,38,pi*1.59).rotateX(-pi/2);
  k.piece(disk,0,.15,0,9.55,.16,5.32,'#b2aa8e','paving');
  k.piece(disk,0,.245,0,9.25,.045,5.02,'#759e8f','metal');
  for(let i=1;i<bridge.length;i++){
    const [ax,az]=bridge[i-1],[bx,bz]=bridge[i],len=Math.hypot(bx-ax,bz-az),ux=(bx-ax)/len,uz=(bz-az)/len,yaw=Math.atan2(ux,uz);
    k.box((ax+bx)/2,.255,(az+bz)/2,1.90,.22,len+.31,'#b3aaa0','paving',yaw);
    for(let n=0;n<=Math.ceil(len/1.65);n++){
      const t=n/Math.ceil(len/1.65),x=ax+(bx-ax)*t,z=az+(bz-az)*t;
      for(const side of [-1,1]){
        const xx=x+side*uz*.91,zz=z-side*ux*.91;
        k.box(xx,.83,zz,.105,1.08,.105,'#a55846','paint',yaw);
        k.piece('ball',xx,1.39,zz,.096,.094,.096,cream);
      }
    }
    for(const side of [-1,1])for(const y of [.69,1.19])
      k.rod([ax+side*uz*.91,y,az-side*ux*.91],[bx+side*uz*.91,y,bz-side*ux*.91],.052,'#a75947');
  }
  for(const side of [-1,1])k.box(side*11.86,.14,side<0?-.45:-.85,.87,.19,1.91,'#b3aaa0','paving');
  for(let j=0;j<19;j++){
    const a=2.399*j,x=7.1*Math.cos(a),z=3.78*Math.sin(a);
    k.piece(ripple,x,.278,z,.46+(j%3)*.24,.55,.26+(j%3)*.16,'#a1ba9e','paint',a);
  }
  for(let j=0;j<69;j++){
    const a=j*2.399,r=.47+.45*((j*17)%47)/47,x=8.8*r*Math.cos(a),z=4.65*r*Math.sin(a);
    if(bridgeDistance(x,z)<1.25)continue;
    k.piece(pad,x,.293+.008*(j%3),z,.34+.05*(j%3),.016,.29,j%2?'#5d825c':'#799867','paint',a);
    if(j%4===0){
      k.rod([x,.28,z],[x+.06,.62,z],.019,green);
      for(let t=0;t<6;t++){const b=t*pi/3;k.piece('ball',x+.06+.098*Math.sin(b),.65,z+.098*Math.cos(b),.070,.117,.065,'#df9ca4','paint',b,.56);}
    }
  }
  for(const [x,z] of [[-11,-5.8],[10.7,5.9]]){
    k.rod([x,.1,z],[x+.30,3.51,z],.19,'#746651');solid(x,z,.47,.47);
    for(let j=0;j<13;j++){
      const a=j*2.399,dx=Math.cos(a),dz=Math.sin(a),r=1.63+.43*(j%3);
      k.rod([x+.26,2.6,z],[x+dx*r,3.73+.18*(j%2),z+dz*r],.082,'#796e52');
      k.piece('leaf',x+dx*r*.68,3.64+.29*Math.sin(j),z+dz*r*.68,.95,.68,1,j%2?'#84945a':'#718550','leaves',a,.44);
      for(let b=0;b<6;b++){
        const spread=((b%3)-1)*.41,reach=r-.38+(b%2)*.54;
        const xx=x+dx*reach+dz*spread,zz=z+dz*reach-dx*spread;
        k.piece(twig,xx,3.70+.19*Math.cos(j+b),zz,1.15,1.24+(j*7+b*3)%9*.17,1,b%3?'#81915b':'#637d52','paint',a+b*.87,.10*Math.sin(j+b));
      }
    }
  }
  path(k,[[-14.3,-.45],[-11.5,-.45]],2.05,stone);path(k,[[11.55,-.85],[14.35,-.85]],2.05,stone);
  seat(k,solid,1,-7.35);seat(k,solid,-5.4,-7.35);
}
function chessGarden(k:StreetKit,solid:Solid){
  const timber='#846e54';
  path(k,[[-11.4,1.6],[-5,1.6],[3,3.7],[11.4,3.7]],2.40,'#c6b69a');
  k.box(-1,.15,-2.25,15.2,.14,5.6,'#b9ae95','paving');
  for(const x of [-7.8,-3.2,1.4,6])for(const z of [-4.65,.16]){
    k.box(x,1.56,z,.24,2.95,.25,timber);k.box(x,.33,z,.43,.46,.42,stone,'paving');solid(x,z,.45,.45);
  }
  for(const z of [-4.65,.16])k.box(-.9,3.07,z,15.45,.25,.23,timber);
  for(let j=0;j<22;j++){
    const x=-8.38+j*.71;k.box(x,3.27,-2.25,.105,.16,5.75,'#a38f64');
    for(let n=0;n<6;n++){
      const z=-4.85+n*.95+.27*Math.sin(j+n);
      k.piece('leaf',x+.14*Math.sin(j),3.41,z,.54,.43,1,(j+n)%2?'#79915d':'#6d8452','leaves',j*.44+n,1.04);
      if((j+2*n)%5===0)k.piece('ball',x,3.10,z,.10,.18,.10,'#756578');
    }
  }
  const tiles=new Map<string,THREE.Mesh>();
  for(const x of [-5.4,-.6,3.8]){
    const z=-2.18;
    k.piece('post',x,.57,z,.23,.73,.23,'#8c8d7a','paving');k.box(x,.97,z,1.46,.12,1.52,'#c8b799','paving');solid(x,z,1.46,1.52);
    for(let i=0;i<9;i++)for(const side of [-1,1])
      k.box(x+(i-4)*.119,1.035,z+side*.294,.012,.008,i===0||i===8?.59:.48,'#82654c');
    for(let i=0;i<10;i++)k.box(x,1.036,z+(i-4.5)*.119,.96,.008,.014,'#82654c');
    for(let i=0;i<9;i++){
      const xx=x+((i*5)%9-4)*.119,zz=z+((i*7)%10-4.5)*.119,word=['炮','馬','相','將','仕','車','兵','卒','帥'][i];
      k.piece('post',xx,1.055,zz,.063,.034,.063,'#cfb990');
      let tile=tiles.get(word);
      if(tile){tile=tile.clone();tile.position.set(xx,1.075,zz);k.group.add(tile);}
      else{tile=k.sign([word],xx,1.075,zz,.107,.107,i%2?'#4e5146':'#923e33','#00000000');tile.rotation.x=-pi/2;tiles.set(word,tile);}
    }
    for(const dz of [-1.23,1.23]){k.piece('post',x,.36,z+dz,.32,.52,.32,'#9c9e88','paving');solid(x,z+dz,.65,.65);}
  }
  planting(k,solid,2.9,6.1,7.1,1.25,'#caa2ad');shade(k,solid,-9,4.9,1.54,30);
}
function starGarden(k:StreetKit,solid:Solid){
  const red='#ac5145',blue='#5c8b9d',gold='#e2b766',x=-2.6,z=-1.5;
  k.piece('post',x,.126,z+.7,4.9,.08,5.0,'#bd9779','paving');
  for(const dx of [-.94,.94])for(const dz of [-.92,.92])k.box(x+dx,1.22,z+dz,.14,2.20,.14,blue,'metal');
  k.box(x,2.22,z,2.25,.17,2.23,red,'metal');
  for(const dx of [-1.03,1.03]){
    for(const dz of [-.88,.88])k.box(x+dx,3.25,z+dz,.10,2.15,.10,gold,'metal');
    for(let j=0;j<7;j++)k.box(x+dx,2.72,z-.9+j*.30,.038,.90,.042,blue,'metal');
    k.box(x+dx,3.16,z,.085,.082,2.13,blue,'metal');
  }
  k.piece('post',x,4.31,z,1.30,.68,1.30,'#e5c995','metal');
  for(let j=0;j<8;j++){
    const a=j*pi/4,xx=x+1.28*Math.sin(a),zz=z+1.28*Math.cos(a);
    k.piece('post',xx,4.31,zz,.159,.072,.159,blue,'metal',a,pi/2);
  }
  k.piece('post',x,4.66,z,1.48,.12,1.48,red,'metal');
  k.piece(new THREE.ConeGeometry(1.54,1.83,16),x,5.55,z,1,1,1,red,'metal');
  k.rod([x,6.42,z],[x,6.87,z],.039,gold);
  for(const dx of [-.59,.59])k.rod([x+dx,.15,z-3.18],[x+dx,2.63,z-.98],.068,blue);
  for(let j=0;j<7;j++){const t=j/7;k.rod([x-.58,.32+t*1.94,z-3.05+t*1.95],[x+.58,.32+t*1.94,z-3.05+t*1.95],.054,gold);}
  const profile=[[.98,2.28],[1.46,2.23],[2.1,1.91],[3.09,1.08],[3.85,.48],[4.38,.35],[4.77,.36]];
  const pos:number[]=[],idx:number[]=[];
  profile.forEach(([v,h],i)=>{
    for(const [u,lip] of [[-.69,.24],[-.57,.015],[.57,.015],[.69,.24]])pos.push(x+u,h+lip,z+v);
    if(i)for(let j=0;j<3;j++){const n=i*4+j;idx.push(n-4,n,n-3,n-3,n,n+1);}
    if(i)for(const side of [-1,1])k.rod([x+side*.69,profile[i-1][1]+.24,z+profile[i-1][0]],[x+side*.69,h+.24,z+v],.048,red);
  });
  const slide=new THREE.BufferGeometry();slide.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));slide.setIndex(idx);slide.computeVertexNormals();
  k.piece(slide,0,0,0,1,1,1,'#b9c3b8','metal');solid(x,z+.75,2.28,7.9);
  for(const xx of [3.15,5.69]){
    for(const side of [-1,1])k.rod([xx+side*.65,.13,-3.48],[xx,2.72,-2.49],.065,blue);
    k.rod([xx,2.72,-2.49],[xx,.13,-1.61],.065,blue);
  }
  k.rod([3.04,2.72,-2.49],[5.82,2.72,-2.49],.09,gold);
  for(const xx of [3.68,5.14]){
    for(const off of [-.26,.26])k.rod([xx+off,2.67,-2.49],[xx+off,.78,-2.44],.016,iron);
    k.box(xx,.73,-2.44,.69,.105,.41,red);
  }
  solid(4.41,-2.49,4.03,1.94);
  for(let i=0;i<8;i++){
    const xx=2.64+(i%3===0?.63:0),zz=1.52+i*.64;
    k.box(xx,.13,zz,.75,.035,.62,i%2?gold:blue,'paving');
    k.sign([String(i+1)],xx,.153,zz,.38,.38,'#efdfba','#00000000').rotation.x=-pi/2;
  }
  seat(k,solid,-6.8,5.5);shade(k,solid,7.7,5.8,1.55,22);
}
function exerciseGarden(k:StreetKit,solid:Solid){
  const blue='#487e94',yellow='#d6ab52';
  const oval=new THREE.CylinderGeometry(1,1,1,48);
  k.piece(oval,0,.116,0,9.95,.05,6.62,'#ae8170','asphalt');
  k.piece(oval,0,.147,0,8.50,.045,5.14,'#a4aa85','asphalt');
  for(let i=0;i<32;i++){
    const a=i*pi/16;k.box(9.19*Math.sin(a),.149,5.88*Math.cos(a),.62,.012,.042,'#dfd2ad','paint',a);
  }
  for(const x of [-4.9,-2.4]){
    for(const dx of [-.68,.68]){
      const xx=x+dx;k.piece('post',xx,1.03,-.65,.086,1.82,.086,blue,'metal');
      k.piece('ball',xx,1.99,-.65,.112,.10,.112,yellow);
      k.rod([xx,1.53,-.65],[xx-dx*.63,.46,-.28],.045,yellow);
      k.box(xx-dx*.63,.42,-.28,.27,.10,.64,blue,'metal');
      k.rod([xx,1.62,-.65],[xx,1.62,-1.26],.047,yellow);
    }
    k.rod([x-.68,1.62,-1.26],[x+.68,1.62,-1.26],.047,yellow);solid(x,-.65,1.58,1.55);
  }
  k.piece('post',2.80,1.03,.30,.105,1.79,.105,blue,'metal');
  for(let i=0;i<3;i++){
    const a=i*2*pi/3,xx=2.80+1.17*Math.sin(a),zz=.30+1.17*Math.cos(a);
    k.rod([2.80,.30,.30],[xx,.28,zz],.08,blue);k.piece('post',xx,.37,zz,.43,.13,.43,yellow,'metal');
    k.rod([2.8,1.49,.30],[2.80+.72*Math.sin(a),1.49,.30+.72*Math.cos(a)],.052,yellow);
  }
  solid(2.8,.30,3.16,3.16);
  for(const z of [-3.27,-2.52]){
    for(const x of [3.7,6.4])k.piece('post',x,.77,z,.061,1.28,.061,blue,'metal');
    k.rod([3.36,1.41,z],[6.73,1.41,z],.050,yellow);
  }
  solid(5.05,-2.90,3.42,.91);seat(k,solid,-3.7,-7.0);
  shade(k,solid,8.48,5.25,1.61,43);shade(k,solid,-8.86,-5.62,1.52,55);
}
function bandstand(k:StreetKit,solid:Solid){
  const x=-1.4,z=-1.9;
  k.piece('post',x,.18,z,3.9,.22,3.30,'#bbaa91','paving');
  for(const dx of [-3.05,0,3.05]){
    k.piece('post',x+dx,1.93,z-1.28,.12,3.42,.12,'#588481','metal');solid(x+dx,z-1.28,.27,.27);
  }
  // Three overlapping folded roof sections recall the neighbourhood's open-air performance shell.
  for(let i=0;i<3;i++){
    const shape=new THREE.Shape();shape.moveTo(-1.75,0);shape.quadraticCurveTo(-.25,1.44,1.78,.63);shape.lineTo(1.78,.43);shape.quadraticCurveTo(-.20,1.19,-1.75,-.20);shape.closePath();
    k.piece(new THREE.ExtrudeGeometry(shape,{depth:3.86,bevelEnabled:false}),x+(i-1)*2.31,3.50,z-1.94,1,1,1,['#9bbbb0','#c1b78e','#86a59e'][i],'metal');
  }
  k.box(x,1.61,z-1.49,6.15,2.65,.17,'#c9c7a9','tile');
  solid(x,z-1.49,6.15,.18);
  for(const dx of [-3.07,3.07])k.box(x+dx,1.65,z-1.35,.13,2.74,.17,'#75988a');
  k.box(x,3.02,z-1.43,6.38,.16,.35,'#849a88');
  for(const dx of [-3.05,0,3.05])k.box(x+dx,3.72,z, .13,.20,3.89,iron,'metal');
  for(let j=0;j<5;j++)k.box(x,1.56+j*.18,z-1.36,5.91,.033,.06,'#83958b','metal');
  for(const [dx,y] of [[-1.63,1.62],[-.58,1.96],[.72,1.79],[1.55,2.15]]){
    k.piece('ball',x+dx,y,z-1.29,.17,.105,.065,'#8e5944');k.box(x+dx+.14,y+.34,z-1.29,.044,.69,.055,'#8e5944');
  }
  for(const [xx,zz] of [[-5.2,3.16],[-1.55,4.48],[2.08,3.76],[5.53,2.76]])seat(k,solid,xx,zz,2.42);
  planting(k,solid,6.69,-3.84,5.75,1.55,'#d3ac77');
  shade(k,solid,-8.61,2.90,1.67,18);shade(k,solid,8.51,4.60,1.52,21);
}
export function addCourtyardParks(scene:THREE.Scene,surfaces:StreetKit['surfaces'],obstacle:Solid){
  const atlas=new SignAtlas(.5);
  const build={south:lotusGarden,central:bandstand,west:chessGarden,north:starGarden,east:exerciseGarden};
  const parks=lots.map(lot=>{
    const district=districts.find(d=>d.id===lot.id)!;
    const k=new StreetKit(scene,district.park,atlas,surfaces);
    k.group.position.set(lot.x,0,lot.z);
    const solid:Solid=(x,z,w,d)=>obstacle(lot.x+x,lot.z+z,w,d);
    k.box(0,.028,0,lot.w,.11,lot.d,'#919c72','asphalt');
    for(const side of [-1,1]){
      path(k,[[-lot.w/2+.7,side*(lot.d/2-1)],[lot.w/2-.7,side*(lot.d/2-1)]],1.52,stone);
      path(k,[[side*(lot.w/2-1),-lot.d/2+.5],[side*(lot.w/2-1),lot.d/2-.5]],1.52,stone);
    }
    build[lot.id](k,solid);
    const boardX=lot.w/2-3.05,sz=lot.id==='south'||lot.id==='central'?-1:1,bz=sz*(lot.d/2-.82);
    k.box(boardX,.68,bz,3.0,1.11,.37,'#b9ac96','paving');
    k.sign([district.park,district.name],boardX,.72,bz+sz*.20,2.85,.93,'#f4e9cc',district.ink,sz>0?0:pi);
    solid(boardX,bz,3.02,.39);
    globe(k,solid,-lot.w/2+1.04,-sz*(lot.d/2-1.04));return k.finish();
  });
  return {parks,
    groundAt(x:number,z:number){
      const dx=x-10,dz=z-66;
      if(Math.abs(dx)<12.29 && Math.abs(dz)<3.4){
        if(bridgeDistance(dx,dz)<1.08)return Math.abs(dx)<11.63?.365:.22;
        if(Math.abs(dx)>11.5 && Math.abs(dz-(dx<0?-.45:-.85))<.97)return .22;
      }
      if(((x-44.6)/3.9)**2+((z+2.9)/3.30)**2<1)return .19;
      return 0;
    },
    blocks(x:number,z:number,r:number){
      const dx=x-10,dz=z-66;
      if(Math.abs(dx)>9.6+r || Math.abs(dz)>5.4+r)return false;
      return (dx/(9.43+r))**2+(dz/(5.18+r))**2<1 && bridgeDistance(dx,dz)>.89-r;
    },
  };
}
