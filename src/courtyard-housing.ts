import * as THREE from 'three';
import { StreetKit, feltRoof, type Finish } from './courtyard-kit.ts';
import type { SignAtlas } from './millennium-kit.ts';

type RoofUse='cistern'|'wash'|'loft'|'solar'|'vines'|'aerial';
type Awning='canvas'|'tin'|'hood'|'slab';
type Profile={
  storeys:number; wall:string; finish:Finish;
  bays:string; awning:Awning; shade:string; roofSpan:number; tiles:string; roofUse:RoofUse; clay?:boolean; endBay?:'open'|'glass';
};
// Each letter is a vertical stack of apartments. W = flush window, G = enclosed
// sunroom, B = masonry balcony, R = iron rail, P = paired open gallery (two bays).
// Signed roof span reserves one end for a pitched attic and the other for a terrace.
const east=Math.PI/2,west=-east,south=Math.PI;
const facades:Profile[]=[
  {storeys:5,wall:'#b38b73',finish:'brick',bays:'RWBRW',awning:'canvas',shade:'#667e72',roofSpan:-.70,tiles:'#8b5848',roofUse:'wash',clay:true},
  {storeys:6,wall:'#c4c2a9',finish:'tile',bays:'GGWBG',awning:'hood',shade:'#688b87',roofSpan:0,tiles:'',roofUse:'cistern',endBay:'glass'},
  {storeys:4,wall:'#c9bda3',finish:'paint',bays:'PPWBR',awning:'tin',shade:'#788e91',roofSpan:.55,tiles:'#626d6c',roofUse:'vines'},
  {storeys:5,wall:'#bfa38c',finish:'tile',bays:'BGWWB',awning:'slab',shade:'#ac9e88',roofSpan:0,tiles:'',roofUse:'loft',endBay:'open'},
  {storeys:6,wall:'#b4beb0',finish:'paint',bays:'WPPGR',awning:'tin',shade:'#637b87',roofSpan:-.53,tiles:'#60696d',roofUse:'solar'},
  {storeys:5,wall:'#ac8674',finish:'brick',bays:'BWRWB',awning:'slab',shade:'#aa9b88',roofSpan:.79,tiles:'#916756',roofUse:'aerial',clay:true},
  {storeys:4,wall:'#d0c4af',finish:'paint',bays:'GWRWG',awning:'canvas',shade:'#a66654',roofSpan:.58,tiles:'#8f6f58',roofUse:'loft',clay:true,endBay:'open'},
  {storeys:5,wall:'#b0a68f',finish:'tile',bays:'PPWPP',awning:'hood',shade:'#698b82',roofSpan:0,tiles:'',roofUse:'wash'},
  {storeys:4,wall:'#ab7d67',finish:'brick',bays:'RBGW',awning:'tin',shade:'#929488',roofSpan:-.66,tiles:'#695e54',roofUse:'aerial'},
  {storeys:4,wall:'#c4b395',finish:'paint',bays:'BBWRR',awning:'canvas',shade:'#5e7e86',roofSpan:-.49,tiles:'#976c55',roofUse:'vines',clay:true},
  {storeys:5,wall:'#c1c5b8',finish:'tile',bays:'GWGBG',awning:'slab',shade:'#a6a796',roofSpan:0,tiles:'',roofUse:'solar',endBay:'glass'},
  {storeys:4,wall:'#b18672',finish:'brick',bays:'WPPR',awning:'hood',shade:'#7c9693',roofSpan:.60,tiles:'#6f7777',roofUse:'cistern'},
  {storeys:5,wall:'#bcb2a0',finish:'paint',bays:'GWRB',awning:'tin',shade:'#8e7d68',roofSpan:-.61,tiles:'#7d685c',roofUse:'cistern'},
  {storeys:4,wall:'#cabcaa',finish:'tile',bays:'RWGWR',awning:'canvas',shade:'#ac7e5a',roofSpan:0,tiles:'',roofUse:'vines',endBay:'open'},
  {storeys:5,wall:'#b89f89',finish:'brick',bays:'BWRPP',awning:'slab',shade:'#ac9f8b',roofSpan:.52,tiles:'#965f50',roofUse:'wash',clay:true},
  {storeys:5,wall:'#c4bd9f',finish:'paint',bays:'RGWBW',awning:'hood',shade:'#78939a',roofSpan:-.58,tiles:'#686d61',roofUse:'loft'},
];

const linen=['#b36f66','#dad0ad','#758caa','#96a78a','#b79bb1','#d5bd87','#607788'];
const frame='#b7b8ac',iron='#606d66',slab='#b3aa97';

// Horizontal sections give each garment a cut outline. Extra vertices across
// the fabric let the hems ripple and the blanket take a woven plaid in sunlight.
function garment(style:'quilt'|'shirt'|'trousers'){
  const nx=style==='quilt'?10:8,ny=style==='quilt'?9:7;
  const positions:number[]=[],colors:number[]=[],indices:number[]=[];
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const u=i/nx,v=j/ny;
    const half=style==='shirt'?(j===0?.22:j<2?.50:j===2?.47:.31):.5;
    const fold=Math.sin(u*Math.PI*5+.6*v)*(.025+.038*v);
    const hem=v*v*(.045*Math.sin(u*Math.PI*2+.8)-.025*Math.cos(u*Math.PI*4));
    positions.push((u-.5)*2*half+.03*v*v,-v+hem,fold+.074*v*v);
    const yarn=style==='quilt'?(i%4===1?.70:1)*(j%5===2?.75:1):(.92+.08*Math.cos(u*Math.PI*5));
    colors.push(yarn,yarn,yarn);
    if(i===nx||j===ny||(style==='trousers'&&v>=.38&&u>=.375&&u<.625))continue;
    const a=j*(nx+1)+i,b=a+nx+1;indices.push(a,b,a+1,a+1,b,b+1);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
}
type Laundry=ReturnType<typeof sewing>;
export function sewing(){return {quilt:garment('quilt'),shirt:garment('shirt'),trousers:garment('trousers')};}

export function clothesline(k:StreetKit,cloth:Laundry,x:number,y:number,z:number,width:number,seed:number){
  const half=width/2,center=[x,y-.075,z];
  k.rod([x-half,y,z],center,.017,iron);k.rod(center,[x+half,y,z],.017,iron);
  const arrangements=[['shirt','trousers','shirt'],['quilt'],['quilt','shirt'],['towel','towel','shirt'],['trousers','shirt']] as const;
  const garments=arrangements[seed%arrangements.length],spacing=width/garments.length;
  garments.forEach((style,i)=>{
    const dx=-half+spacing*(i+.5),top=y-.075*(1-Math.abs(dx)/half);
    const w=style==='quilt'?Math.min(spacing*.92,1.6):Math.min(spacing*.79,.72);
    const h=style==='quilt'?1.05:style==='shirt'?.70:.88;
    const shirt=style==='shirt',yy=shirt?top-.15:top;
    k.piece(style==='towel'?cloth.quilt:cloth[style],x+dx,yy,z,w,h,1,linen[(seed+i*3)%linen.length],'fabric',.035*((seed+i)%3-1));
    if(shirt){
      k.rod([x+dx,top+.02,z],[x+dx,yy+.05,z],.014,iron);
      for(const side of [-1,1])k.rod([x+dx,yy+.05,z],[x+dx+side*w*.29,yy-.08,z],.015,iron);
    }else for(const side of [-1,1])k.box(x+dx+side*w*.39,top+.014,z,.045,.075,.055,'#997d55');
  });
}

export function canopy(k:StreetKit,style:Awning,x:number,y:number,z:number,w:number,color:string,depth=.89){
  if(style==='slab'){k.box(x,y,z+depth/2,w,.16,depth,slab);return;}
  for(const side of [-1,1]){
    const xx=x+side*(w/2-.16);
    k.rod([xx,y-.51,z],[xx,y-.23,z+depth*.89],.027,iron);
  }
  if(style==='hood'){
    for(let j=0;j<4;j++){
      const a=j*Math.PI/8,b=a+Math.PI/8;
      const z0=depth*Math.sin(a),z1=depth*Math.sin(b),y0=.36*Math.cos(a),y1=.36*Math.cos(b);
      k.piece('box',x,y-.27+(y0+y1)/2,z+(z0+z1)/2,w,.055,Math.hypot(z1-z0,y1-y0)+.022,color,'metal',0,Math.atan2(y0-y1,z1-z0));
    }
  }else{
    const stripes=style==='canvas'?9:1;
    for(let i=0;i<stripes;i++){
      const col=i%2===0?color:'#ccc5aa',xx=x-w/2+(i+.5)*w/stripes;
      k.piece('box',xx,y-.12,z+depth*.49,w/stripes+.005,.055,depth*1.05,col,style==='tin'?'metal':'paint',0,.25);
      if(style==='canvas')k.box(xx,y-.32,z+depth,w/stripes,.16,.055,col);
    }
    if(style==='tin')for(let j=-2;j<=2;j++)k.piece('box',x+w*j*.19,y-.082,z+depth*.49,.038,.036,depth*1.05,'#a1a294','metal',0,.25);
  }
}

function glazing(k:StreetKit,x:number,y:number,z:number,w:number,h:number,tint:string,divisions:number){
  k.box(x,y,z,w,h,.08,tint,'glass');
  for(let j=1;j<divisions;j++)k.box(x+w*(j/divisions-.5),y,z+.052,.047,h,.04,frame);
  k.box(x,y+h*.26,z+.052,w,.042,.04,frame);
  k.box(x,y-h/2-.045,z,w+.16,.09,.18,slab);
}

function apartment(k:StreetKit,p:Profile,cloth:Laundry,index:number,bay:number,floor:number,x:number,pitch:number){
  const y=floor*2.43,stack=p.bays[bay],seed=(index+1)*67+floor*17+bay*31;
  // Individual retrofits follow the existing balcony slab. Ground-level entrance
  // and the occasional newly glazed flat interrupt otherwise structural stacks.
  const type=stack==='R'&&seed%8===0?'G':stack;
  const joined=type==='P',w=joined?pitch+.015:pitch*(type==='W'?.53:.78);
  const d=type==='W'?0:type==='G'?.74:joined?1.13:.93;
  const z=3+d;
  const tint=['#526b75','#617771','#77817d','#73888a','#515f63'][seed%5];
  const entry=p.bays.indexOf('W');
  if(floor===0&&bay===entry){
    k.box(x,1.05,3.045,1.56,2.10,.12,'#4d615e');
    k.box(x+.33,1.43,3.125,.50,.68,.06,'#79908e','glass');
    canopy(k,p.awning,x,2.27,3.04,pitch*.84,p.shade,1.20);
    return;
  }
  if(d)k.box(x,y+.17,3+d/2,w+.10,.22,d+.12,slab);
  if(type==='G'){
    k.box(x,y+.62,3+d/2,w,.72,d,p.wall,p.finish);
    glazing(k,x,y+1.57,z,w,1.18,tint,4);
    for(const side of [-1,1])k.box(x+side*(w/2-.045),y+1.55,3+d/2,.09,1.18,d,tint,'glass');
    k.box(x,y+2.23,3+d/2,w+.12,.14,d+.13,slab);
  }else{
    if(d){
      const doorX=x-w*.24;
      k.box(doorX,y+1.13,3.055,w*.32,1.87,.09,'#647069');
      k.box(doorX,y+1.45,3.116,w*.25,.95,.05,tint,'glass');
      glazing(k,x+w*.17,y+1.41,3.065,w*.43,1.13,tint,2);
    }else glazing(k,x,y+1.34,3.065,w,1.24,tint,2);
    if(d){
      const masonry=type==='B';
      if(masonry)k.box(x,y+.65,z,w,.75,.14,p.wall,p.finish);
      else for(let j=0;j<6;j++)k.box(x+w*(j/6-.5),y+.73,z,.05,.89,.05,iron);
      k.box(x,y+1.18,z,w+.03,.068,.068,masonry?slab:iron);
      if(!masonry)k.box(x,y+.46,z,w,.05,.05,iron);
      for(const side of [-1,1]){
        if(joined && p.bays[bay+side]==='P')continue;
        k.box(x+side*w/2,y+.73,3+d/2,.07,masonry?.82:.09,d,masonry?p.wall:iron);
        k.box(x+side*w/2,y+1.18,3+d/2,.065,.065,d,iron);
        k.box(x+side*w/2,y+.73,z,.062,.89,.062,iron);
      }
    }
  }
  if(type!=='W' && floor>0 && seed%4===1){
    const yy=y+1.83,zz=z+.47;
    for(const side of [-1,1]){
      const xx=x+side*w*.45;
      if(type!=='G')k.box(xx,y+1.01,z-.12,.053,1.64,.053,iron);
      k.rod([xx,yy,z-.12],[xx,yy,zz],.029,iron);
    }
    clothesline(k,cloth,x,yy,zz,w*.90,seed);
  }else if(floor>0 && ['R','P','B'].includes(type) && seed%7===0){
    // Bedcovers folded over the rail show a shorter return inside the balcony.
    const xx=x-w*.13,col=linen[(seed+2)%linen.length],width=Math.min(1.42,w*.62);
    k.piece(cloth.quilt,xx,y+1.22,z+.12,width,.84,.55,col,'fabric');
    k.box(xx,y+1.22,z+.02,width,.055,.20,col);
    k.piece(cloth.quilt,xx,y+1.22,z-.085,width,.37,.38,col,'fabric',Math.PI);
  }else if(d && type!=='G' && seed%5===2){
    k.box(x+.04,y+.42,3+d*.58,w*.53,.29,.36,'#98745d');
    for(let i=0;i<3;i++)k.piece('post',x+w*(i-1)*.16,y+.70+i%2*.08,3+d*.58,.18,.37+i%2*.16,.19,'#718151');
  }else if(seed%4===0){
    k.box(x+w*.32,y+1.33,(type==='G'?z:3.065)+.075,w*.23,.98,.045,['#bab297','#89988f','#9e8b7e'][seed%3]);
  }
  if(type==='W' && floor>0 && seed%3===1){
    k.box(x+w*.46,y+.59,3.23,.64,.39,.34,'#b7b3a4');
    for(let i=0;i<3;i++)k.box(x+w*.46,y+.49+i*.075,3.412,.48,.027,.018,'#777c71');
  }
  if(floor>0 && ((floor===p.storeys-1&&bay%2===index%2)||seed%6===0)){
    const replacement=seed%7===2;
    canopy(k,replacement?'tin':p.awning,x,y+2.25,type==='G'?z-.05:3.025,w+.20,
      replacement?'#91a3a2':seed%5===1?'#9a9788':p.shade,type==='G'?.65:d+.80);
  }
}

export function gableEnd(){
  const triangle=new THREE.Shape();
  triangle.moveTo(-.5,0);triangle.lineTo(.5,0);triangle.lineTo(0,1);triangle.closePath();
  // After rotation, the ridge runs along local X, with the eaves facing the yard.
  return new THREE.ExtrudeGeometry(triangle,{depth:1,bevelEnabled:false}).translate(0,0,-.5).rotateY(Math.PI/2);
}

function roof(k:StreetKit,p:Profile & {width:number},index:number,cloth:Laundry,gable:THREE.BufferGeometry){
  const h=p.storeys*2.43+.20,w=p.width;
  feltRoof(k,0,h,0,w+.14,6.12);
  let x=index%2===0?w*.27:-w*.27;
  if(p.roofSpan){
    const span=Math.abs(p.roofSpan)*w,side=Math.sign(p.roofSpan);
    const mid=side*(w-span)/2,rise=1.20+.22*(index%3),halfDepth=3.28;
    k.piece(gable,mid,h+.12,0,span,rise,6.34,p.wall,p.finish);
    for(const slope of [-1,1]){
      const tilt=slope*Math.atan2(rise,halfDepth);
      k.piece('box',mid,h+.16+rise/2,slope*halfDepth/2,span+.34,.12,Math.hypot(halfDepth,rise)+.12,p.tiles,p.clay?'roofTile':'paint',0,tilt);
      for(let j=0;!p.clay && j<Math.floor(span/.45);j++){
        const xx=mid-span/2+.22+j*.45;
        k.piece('box',xx,h+.235+rise/2,slope*halfDepth/2,.047,.035,Math.hypot(halfDepth,rise),p.tiles,'paint',0,tilt);
      }
    }
    k.box(mid,h+rise+.25,0,span+.40,.15,.18,p.tiles);
    k.box(mid+.16*span,h+rise+.15,-.52,.54,.98,.66,'#8e7363','brick');
    k.box(mid+.16*span,h+rise+.68,-.52,.65,.11,.75,slab);
    x=-side*span/2;
    k.box(x,h+.22,-2.38,1.10,.24,.85,slab);
    k.piece('box',x,h+.39,-2.38,1.18,.08,.95,'#788478','metal',0,.05);
  }else{
    const sx=-Math.sign(x)*w*.28;
    k.box(sx,h+.92,-.45,2.72,1.84,2.06,p.wall,p.finish);
    k.piece('box',sx,h+1.92,-.45,2.95,.13,2.32,'#88867b','metal',0,.07);
    k.box(sx,h+.82,.598,1.0,1.61,.075,'#627370');
  }
  const base=h+.14;
  switch(p.roofUse){
    case 'cistern':{
      const r=index%2?.98:.74,deck=base+1.17;
      for(const dx of [-.57,.57])for(const dz of [-.55,.55])k.box(x+dx,base+.58,dz,.14,1.16,.14,'#817d70');
      k.box(x,deck,0,2*r+.24,.18,2*r+.24,slab);
      k.piece('post',x,deck+.79,0,r,1.49,r,'#828f87','metal');
      for(const y of [.18,.87,1.51])k.piece('post',x,deck+y,0,r+.04,.07,r+.04,'#596962','metal');
      k.piece('post',x,deck+1.57,0,.40,.12,.40,'#727d72','metal');
      k.rod([x+r*.83,deck+.3,.56],[x+r+.25,deck+.3,.56],.09,iron);
      k.rod([x+r+.25,deck+.3,.56],[x+r+.25,base,.56],.09,iron);
      break;
    }
    case 'solar':{
      for(const dz of [-1.27,1.25]){
        k.piece('box',x,base+.63,dz,2.8,.13,1.64,'#516578','metal',0,.46);
        for(let j=0;j<12;j++)k.rod([x-1.24+j*.224,base+.34,dz+.72],[x-1.24+j*.224,base+1.02,dz-.72],.078,'#425973');
        k.rod([x-1.51,base+1.15,dz-.72],[x+1.51,base+1.15,dz-.72],.27,'#bdbeac');
        for(const dx of [-1.12,1.12])k.rod([x+dx,base,dz-.72],[x+dx,base+1.10,dz-.72],.048,iron);
      }
      break;
    }
    case 'wash':
    case 'vines':{
      const garden=p.roofUse==='vines',width=p.roofSpan?3.6:5.7;
      for(const dz of [-1.37,1.37]){
        for(const dx of [-width/2,width/2])k.box(x+dx,base+1.07,dz,.085,2.14,.085,iron);
        if(garden){
          k.box(x,base+2.14,dz,width+.19,.09,.11,iron);
          k.box(x,base+.19,dz,width-.18,.38,.53,'#997862','brick');
        }else clothesline(k,cloth,x,base+2.10,dz,width,index+Math.round(dz+2));
      }
      if(garden){
        for(let j=0;j<7;j++){
          const xx=x+width*(j/6-.5);
          k.box(xx,base+2.19,0,.07,.07,3.1,'#97866a');
          if(j%3===0)k.box(xx,base+1.23,-1.23,.05,1.90,.05,'#88765c');
          for(let i=0;i<3;i++)k.piece('leaf',xx,base+2.25+i*.035,-1.28+i*.42,.38,.41,1,'#718354','leaves',j*.7+i,-1.05);
        }
      }
      break;
    }
    case 'loft':{
      k.box(x,base+.77,-.20,3.55,1.54,2.12,'#9a8870');
      k.piece('box',x,base+1.58,-.20,3.88,.14,2.60,'#728077','metal',0,.13);
      for(let j=0;j<4;j++){
        const xx=x-1.30+j*.86;
        k.box(xx,base+.93,.89,.53,.55,.09,'#494d43');
        k.box(xx,base+.62,1.03,.66,.07,.39,'#a19377');
      }
      break;
    }
    case 'aerial':{
      k.rod([x,base,0],[x,base+3.05,0],.052,iron);
      k.rod([x-1.40,base+2.9,0],[x+1.40,base+2.9,0],.038,iron);
      for(let j=0;j<7;j++)k.box(x-1.17+j*.39,base+2.94,0,.05,.045,.77+j*.13,frame,'metal');
      for(const side of [-1,1])k.rod([x,base+2.12,0],[x+side*1.25,base,side*1.28],.017,iron);
      break;
    }
  }
}

// The top and bottom rows cap the full thickness of the west and east walls.
// The former east and west wall lines now serve as internal walking lanes.
const rows=[
  {axis:'z',fixed:-210,start:-124,end:12,yaw:east,styles:[5,0,2,1,12,0]},
  {axis:'x',fixed:89,start:-82,end:120,yaw:south,styles:[12,9,15,10,11,9,6,15]},
  {axis:'z',fixed:198,start:-102,end:12,yaw:west,styles:[6,14,7,8,13]},
  {axis:'x',fixed:-182,start:-79,end:117,yaw:0,styles:[2,12,3,4,13,14,10,5]},
  {axis:'z',fixed:-210,start:-179,end:-124,yaw:east,styles:[3,15]},
  {axis:'z',fixed:198,start:-179,end:-102,yaw:west,styles:[8,13,2]},
  {axis:'x',fixed:15,start:117,end:201,yaw:south,styles:[11,2,9]},
  {axis:'x',fixed:-182,start:117,end:201,yaw:0,styles:[0,7,14]},
  {axis:'x',fixed:15,start:-213,end:-79,yaw:south,styles:[8,12,1,10,4]},
  {axis:'x',fixed:-182,start:-213,end:-79,yaw:0,styles:[6,3,15,5,11]},
  {axis:'z',fixed:-79,start:14.98,end:86.02,yaw:east,styles:[1,7,12]},
  {axis:'z',fixed:117,start:14.98,end:86.02,yaw:west,styles:[13,4,8]},
] as const;

export function addCourtyardHousing(scene:THREE.Scene,atlas:SignAtlas,surfaces:StreetKit['surfaces'],obstacle:(x:number,z:number,w:number,d:number)=>void){
  const cloth=sewing(),gable=gableEnd();
  let index=0;
  return rows.flatMap(row=>row.styles.map((style,unit)=>{
    const w=(row.end-row.start)/row.styles.length,center=row.start+w*(unit+.5);
    const x=row.axis==='x'?center:row.fixed,z=row.axis==='z'?center:row.fixed;
    const facade=facades[style];
    // Add a kitchen or stairwell window bay on the longer blocks.
    const p={...facade,width:w,bays:facade.bays+(w>21?'W':'')};
    const k=new StreetKit(scene,'家属楼 · '+(++index),atlas,surfaces);
    k.group.position.set(x,0,z);k.group.rotation.y=row.yaw;
    const h=p.storeys*2.43,pitch=(w-.84)/p.bays.length;
    // The mortar joint spans both ends even after GPU instance scales round to Float32.
    k.box(0,h/2,0,w+.024,h,6,p.wall,p.finish);
    obstacle(x,z,row.axis==='x'?w+.024:6,row.axis==='z'?w+.024:6);
    k.box(0,.26,0,w+.11,.52,6.11,'#989182');
    k.box(0,h+.08,0,w+.32,.22,6.32,slab);
    for(let floor=0;floor<p.storeys;floor++){
      for(let bay=0;bay<p.bays.length;bay++)apartment(k,p,cloth,index,bay,floor,(bay-(p.bays.length-1)/2)*pitch,pitch);
      const y=1.27+floor*2.43;
      for(const dx of [-.34,-.18,.17,.34]){
        const xx=w*dx;
        k.box(xx,y,-3.035,1.07,1.02,.09,'#677a76','glass');
        k.box(xx,y-.56,-3.11,1.19,.08,.20,slab);
      }
      // A few end apartments gained a kitchen or loggia beyond the gable.
      if(p.endBay && floor>0){
        const side=index%2?1:-1,xx=side*(w/2+.41);
        k.box(xx,y-.97,1.07,.88,.15,2.23,slab);
        k.box(xx,y-.57,1.07,.79,.68,2.13,p.wall,p.finish);
        if(p.endBay==='glass'){
          k.box(xx+side*.40,y+.32,1.07,.09,1.13,2.11,'#728786','glass');
          k.box(xx,y+.32,2.10,.77,1.13,.08,'#668084','glass');
          k.box(xx+side*.45,y+.32,1.07,.05,1.13,.05,frame);
          k.box(xx,y+.96,1.07,.92,.13,2.25,slab);
        }else{
          k.box(xx+side*.39,y-.10,1.07,.08,.07,2.12,iron);
          for(const zz of [.08,2.03])k.box(xx+side*.39,y-.21,zz,.06,.26,.06,iron);
        }
      }
      for(const side of [-1,1]){
        const zz=index%2===0?.79:-.43;
        k.box(side*(w/2+.02),y-.45,zz,.09,.91,1.17,'#748381','glass');
        k.box(side*(w/2+.08),y-.94,zz,.19,.08,1.30,slab);
      }
      k.box(0,y+.37,-3.21,1.14,.91,.08,'#647572','glass');
      if(p.finish==='paint' && floor>0)k.box(0,y-1.26,0,w+.07,.12,6.07,'#b2a997');
    }
    k.box(0,h/2,-3.085,2.12,h,.17,'#9c9e90');
    const drainX=p.width/2-.20;
    k.box(drainX,h/2,3.125,.13,h,.14,'#7d857b','metal');
    // A projecting stair entrance gives each joined section a domestic front door.
    const entry=(index%2?1:-1)*pitch*.49;
    k.box(entry,1.18,3.64,1.88,2.36,1.30,'#a6a08d','paving');
    k.box(entry,1.06,4.31,1.23,2.12,.10,iron,'metal');
    k.box(entry,1.54,4.38,.93,.72,.045,'#637678','glass');
    k.box(entry,1.07,4.41,.047,2.05,.04,frame);
    k.box(entry,2.43,3.91,2.24,.16,1.80,slab);
    const dx=Math.sin(row.yaw),dz=Math.cos(row.yaw);
    obstacle(x+entry*dz+dx*3.65,z-entry*dx+dz*3.65,row.axis==='x'?1.88:1.30,row.axis==='z'?1.88:1.30);
    roof(k,p,index,cloth,gable);k.finish();return k.group;
  }));
}
