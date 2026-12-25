import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {clothesline,gableEnd,sewing} from './courtyard-housing.ts';
import {StreetKit,type Finish} from './courtyard-kit.ts';

export const storey=2.83;
const frame='#bcbbaa',stone='#bbb39e',iron='#61736c';
const panes=['#657d82','#849490','#566e77','#72837c','#687778','#798e91'];
const linen=['#b39585','#869a9a','#c0b49a','#b5aa9f','#829183','#abb4a0'];
type BoxPart=[number,number,number,number,number,number];
type Point=[number,number];
export type GroundBlock=(x:number,z:number,width:number,depth:number)=>void;

function assembly(parts:BoxPart[]){
  const pieces=parts.map(([x,y,z,w,h,d])=>new THREE.BoxGeometry(w,h,d).translate(x,y,z));
  return mergeGeometries(pieces);
}

// The same window frame and balcony railing fit many widths. Keep their actual
// depth and shadows while uploading the detailed joinery only once per visit.
export function apartmentParts(){
  const window=assembly([
    [-.49,0,.035,.024,1,.07],[.49,0,.035,.024,1,.07],[0,-.49,.045,1,.025,.09],
    [0,.49,.035,1,.025,.07],[-.08,0,.052,.024,1,.07],[0,.23,.051,1,.025,.06],
  ]);
  const rails:BoxPart[]=[[0,1,.49,1,.058,.045],[0,.15,.49,1,.048,.045]];
  for(const x of [-.49,.49]){
    rails.push([x,1,0,.02,.058,1],[x,.54,-.48,.018,.93,.045],[x,.15,0,.018,.048,1]);
  }
  for(let i=0;i<=8;i++)rails.push([i/8-.5,.54,.49,.014,.93,.04]);
  const mail:BoxPart[]=[];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)mail.push([(i-1)*.22,(j-1)*.17,.035,.15,.023,.045]);
  const grille:BoxPart[]=[[0,-.48,0,1,.035,.32],[0,.48,0,1,.035,.32],[0,-.17,.15,1,.029,.043]];
  for(let i=0;i<=7;i++)grille.push([i/7-.5,0,.15,.013,.96,.039]);
  const screen:BoxPart[]=[[0,-.26,0,1,.48,.14],[0,.46,0,1,.095,.17],[0,.15,0,1,.080,.15]];
  for(let i=0;i<=7;i++)screen.push([i/7-.5,.20,0,.047,.52,.14]);
  return {window,rail:assembly(rails),mail:assembly(mail),grille:assembly(grille),screen:assembly(screen),gable:gableEnd(),cloth:sewing()};
}
export type ApartmentParts=ReturnType<typeof apartmentParts>;
export type Elevations=readonly [string,string,string,string]; // front, right, back, left
type Style={wall:string;finish:Finish;accent:string;trim:string;screen?:boolean;sash?:string};
type Face={x:number;z:number;yaw:number;cos:number;sin:number};
function face(x:number,z:number,yaw:number):Face{return {x,z,yaw,cos:Math.cos(yaw),sin:Math.sin(yaw)};}
function across(f:Face,u:number,v:number):Point{return [f.x+f.cos*u+f.sin*v,f.z-f.sin*u+f.cos*v];}

export type Footprint={points:Point[];minX:number;maxX:number;minZ:number;maxZ:number};
export function blocksFootprint(p:Footprint,x:number,z:number,r:number){
  if(x<p.minX-r||x>p.maxX+r||z<p.minZ-r||z>p.maxZ+r)return false;
  let inside=false;
  for(let i=0,j=p.points.length-1;i<p.points.length;j=i++){
    const [ax,az]=p.points[j],[bx,bz]=p.points[i];
    const dx=bx-ax,dz=bz-az,t=THREE.MathUtils.clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);
    if((x-ax-t*dx)**2+(z-az-t*dz)**2<=r*r)return true;
    if((az>z)!==(bz>z) && x<ax+(z-az)*dx/dz)inside=!inside;
  }
  return inside;
}

export class Residence{
  readonly k:StreetKit;
  readonly parts:ApartmentParts;
  readonly style:Style;
  readonly seed:number;
  readonly solid:GroundBlock;
  private readonly polygons:Footprint[];
  private doors=0;

  constructor(k:StreetKit,parts:ApartmentParts,style:Style,seed:number,solid:GroundBlock,polygons:Footprint[]){
    this.k=k;this.parts=parts;this.style=style;this.seed=seed;this.solid=solid;this.polygons=polygons;
  }
  private stamp(f:Face,shape:'box'|THREE.BufferGeometry,u:number,y:number,v:number,w:number,h:number,d:number,col:string,finish:Finish='paint',tilt=0){
    const [x,z]=across(f,u,v);this.k.piece(shape,x,y,z,w,h,d,col,finish,f.yaw,tilt);
  }
  solidOutline(points:Point[]){
    const world=points.map(([x,z]):Point=>{
      const p=this.k.group.localToWorld(new THREE.Vector3(x,0,z));return [p.x,p.z];
    });
    const xs=world.map(p=>p[0]),zs=world.map(p=>p[1]);
    this.polygons.push({points:world,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
  }
  private groundBalcony(f:Face,u:number,w:number,d:number){
    const [x,z]=across(f,u,d/2);
    if(Math.abs(f.sin)<.001)this.solid(x,z,w,d);
    else if(Math.abs(f.cos)<.001)this.solid(x,z,d,w);
    else this.solidOutline([across(f,u-w/2,0),across(f,u+w/2,0),across(f,u+w/2,d),across(f,u-w/2,d)]);
  }
  private window(f:Face,u:number,y:number,v:number,w:number,h:number,seed:number){
    this.stamp(f,'box',u,y,v,w,h,.10,panes[seed%panes.length],'glass');
    // Half-drawn household curtains sit behind the projecting sash.
    if(seed%5===0 || seed%7===2){
      const side=seed%2?1:-1;
      this.stamp(f,'box',u+side*w*.325,y+.01,v+.058,w*.29,h*.92,.022,linen[(seed+1)%linen.length]);
    }
    this.stamp(f,this.parts.window,u,y,v+.062,w,h,1,seed%8===0?'#938677':this.style.sash??frame,'metal');
  }
  private entry(f:Face,u:number,y:number,w:number){
    const width=Math.min(w*.80,1.65),number=++this.doors;
    this.stamp(f,'box',u,y+1.16,.065,width+.27,2.32,.14,stone);
    this.stamp(f,'box',u,y+1.08,.153,width,2.16,.11,iron,'metal');
    this.window(f,u,y+1.55,.217,width*.80,.68,number+this.seed);
    this.stamp(f,'box',u,y+.62,.22,.034,1.17,.04,frame,'metal');
    this.stamp(f,'box',u+.14,y+.98,.255,.034,.25,.07,stone,'metal');
    this.stamp(f,'box',u,y+2.49,.69,width+1.0,.17,1.48,this.style.trim,'paving');
    this.stamp(f,'box',u,y+.055,.50,width+.60,.11,1.10,stone,'paving');
    const [x,z]=across(f,u,.151);
    this.k.sign([this.k.group.name+'　'+number+'单元'],x,y+2.30,z,width+.19,.26,'#e8e5c9','#506e69',f.yaw).name='住宅单元门牌';
    const side=u+width/2+.57;
    this.stamp(f,'box',side,y+1.22,.12,.73,.55,.19,'#879284','metal');
    this.stamp(f,this.parts.mail,side,y+1.22,.218,1,1,1,'#444f49','metal');
    if((this.seed+number)%4<2){
      for(const side of [-1,1]){
        const strip=u+side*(width/2+.087);
        this.stamp(f,'box',strip,y+1.49,.148,.12,1.21,.017,'#a85243');
        for(let j=0;j<5;j++)this.stamp(f,'box',strip,y+1.03+j*.218,.16,.047,.085,.012,'#bd9e67');
      }
    }
  }
  // W = casement, K = kitchen, S = stair/entrance, G = glazed sunroom,
  // B = solid-front balcony, R = wrought iron balcony, . = unpierced party wall.
  private elevation(f:Face,length:number,pattern:string,floors:number,base:number,seed:number,entries=base===0){
    if(!pattern.length)return;
    const spacing=length/pattern.length;
    for(let bay=0;bay<pattern.length;bay++){
      const kind=pattern[bay],u=(bay+.5)*spacing-length/2;
      if(kind==='.')continue;
      if(kind==='S'){
        this.stamp(f,'box',u,base+floors*storey/2,.039,Math.min(2.56,spacing*.85),floors*storey,.10,this.style.accent);
      }
      for(let floor=0;floor<floors;floor++){
        const y=base+floor*storey,s=seed+bay*43+floor*17;
        if(kind==='S'){
          if(!floor && entries)this.entry(f,u,base,spacing);
          else{
            const w=Math.min(1.46,spacing*.63);
            this.window(f,u,y+1.09,.13,w,1.50,s);
            this.stamp(f,'box',u,y+.26,.16,w+.23,.10,.30,stone);
          }
          continue;
        }
        if(kind==='W'||kind==='K'){
          const kitchen=kind==='K',w=Math.min(kitchen?1.24:2.12,spacing*(kitchen?.58:.71)),h=kitchen?1.02:1.48;
          this.window(f,u,y+1.61,.058,w,h,s);
          this.stamp(f,'box',u,y+1.55-h/2,.14,w+.23,.10,.31,stone,'paving');
          if(base===0 && floor<2 && s%4!==1)
            this.stamp(f,this.parts.grille,u,y+1.61,.25,w+.19,h+.14,1,s%2?iron:'#88958e','metal');
          if(s%9===2){
            this.stamp(f,'box',u+w*.27,y+.53,.22,.75,.45,.42,'#b6b6a5','metal');
            const [xx,zz]=across(f,u+w*.27-.13,.44);
            this.k.piece('post',xx,y+.53,zz,.138,.038,.138,'#76817a','metal',f.yaw,Math.PI/2);
            for(const dy of [-.073,0,.073])this.stamp(f,'box',u+w*.27-.13,y+.53+dy,.465,.249,.021,.021,stone);
          }
          continue;
        }
        const w=Math.min(3.50,spacing*.86),d=kind==='R'?1.16:.94;
        if(base===0 && floor===0)this.groundBalcony(f,u,w+.1,d+.08);
        this.stamp(f,'box',u,y+.16,d/2,w+.18,.20,d+.22,stone,'paving');
        const glazed=kind==='G' || (kind==='B' && floor>0 && s%8===0);
        if(glazed){
          this.stamp(f,'box',u,y+.63,d/2,w,.75,d,this.style.trim,this.style.finish);
          this.window(f,u,y+1.73,d-.018,w,1.46,s);
          for(const side of [-1,1]){
            this.stamp(f,'box',u+side*(w/2-.034),y+1.73,d/2,.072,1.46,d,panes[(s+1)%6],'glass');
          }
          this.stamp(f,'box',u,y+2.55,d/2,w+.16,.13,d+.20,stone);
        }else{
          this.window(f,u,y+1.40,.06,w*.74,1.85,s);
          if(kind==='R')this.stamp(f,this.parts.rail,u,y+.26,d/2,w,1.01,d,iron,'metal');
          else{
            if(this.style.screen)this.stamp(f,this.parts.screen,u,y+.76,d,w,.94,1,this.style.accent,this.style.finish);
            else this.stamp(f,'box',u,y+.76,d,w,.94,.13,this.style.accent,this.style.finish);
            for(const side of [-1,1])this.stamp(f,'box',u+side*(w/2-.05),y+.72,d/2,.10,.86,d,this.style.trim);
            this.stamp(f,'box',u,y+1.25,d,w+.10,.073,.19,stone);
          }
        }
        if(floor && s%8===1){
          const zz=d+.34;
          for(const side of [-1,1])this.stamp(f,'box',u+side*w*.43,y+2.05,d+.10,.048,.05,.54,iron,'metal');
          this.stamp(f,'box',u,y+2.06,zz,w*.9,.037,.035,iron,'metal');
          const quilt=s%3!==0;
          this.stamp(f,quilt?this.parts.cloth.quilt:this.parts.cloth.trousers,u-w*.14,y+2.04,zz,quilt?1.16:.54,.87,.9,linen[s%6],'fabric');
          this.stamp(f,this.parts.cloth.shirt,u+w*.27,y+2.01,zz,.55,.65,.85,linen[(s+2)%6],'fabric');
        }else if(floor && !glazed && s%6===0){
          this.stamp(f,'box',u-w*.14,y+1.25,d+.095,w*.48,.62,.07,linen[(s+2)%6],'paint');
        }
        if(floor && s%11===0){
          const shade=s%2?'#718f8a':'#a17464',zz=d+.20;
          this.stamp(f,'box',u,y+2.54,zz,w+.28,.085,.84,shade,'metal',.21);
          for(let j=-2;j<=2;j++)this.stamp(f,'box',u+w*j*.19,y+2.59,zz,.085,.025,.81,'#c4baa0','paint',.21);
          this.stamp(f,'box',u,y+2.41,zz+.403,w+.28,.14,.045,shade);
        }
      }
    }
  }
  rect(x:number,z:number,w:number,d:number,floors:number,faces:Elevations,base=0,entries=base===0){
    const k=this.k,s=this.style,h=storey*floors,top=base+h;
    k.box(x,base+h/2,z,w,h,d,s.wall,s.finish);
    if(base===0){this.solid(x,z,w,d);k.box(x,.31,z,w+.10,.62,d+.10,s.trim);}
    k.box(x,top-.17,z,w+.24,.17,d+.24,s.trim);
    k.box(x,top+.026,z,w+.30,.17,d+.30,'#85877b','asphalt');
    this.elevation(face(x,z+d/2,0),w,faces[0],floors,base,this.seed,entries);
    this.elevation(face(x+w/2,z,Math.PI/2),d,faces[1],floors,base,this.seed+23,entries);
    this.elevation(face(x,z-d/2,Math.PI),w,faces[2],floors,base,this.seed+41,entries);
    this.elevation(face(x-w/2,z,-Math.PI/2),d,faces[3],floors,base,this.seed+67,entries);
    return top;
  }
  frontage(a:Point,b:Point,pattern:string,floors:number,base=0,seed=this.seed){
    const [x,z]=a,[xx,zz]=b;
    const f=face((x+xx)/2,(z+zz)/2,Math.atan2(z-zz,xx-x));
    this.elevation(f,Math.hypot(xx-x,zz-z),pattern,floors,base,seed);
  }
  polygon(points:Point[],floors:number,faces:string[],base=0){
    const h=floors*storey,shape=new THREE.Shape();
    points.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
    const g=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2);
    const k=this.k,s=this.style;
    const top=base+h;
    k.piece(g,0,base,0,1,h,1,s.wall,s.finish);
    k.piece(g,0,top-.055,0,1.018,.17,1.018,'#86887d','asphalt');
    if(base===0){k.piece(g,0,.002,0,1.009,.57,1.009,s.trim);this.solidOutline(points);}
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],[xx,zz]=points[(i+1)%points.length],w=Math.hypot(xx-x,zz-z);
      const f=face((x+xx)/2,(z+zz)/2,Math.atan2(z-zz,xx-x));
      if(!faces[i])continue; // Party walls inside a joined volume have no exposed parapet.
      this.elevation(f,w,faces[i],floors,base,this.seed+i*19);
      this.stamp(f,'box',0,top+.22,0,w+.085,.35,.17,s.trim);
      this.stamp(f,'box',0,top+.415,0,w+.10,.075,.23,stone);
    }
    return top;
  }
}

const roofMetal='#929386';
export function roofDoor(h:Residence,x:number,y:number,z:number,w=2.65){
  const k=h.k;
  k.box(x,y+.99,z,w,1.98,2.18,h.style.wall,h.style.finish);
  k.box(x,y+.92,z+1.11,.91,1.83,.085,'#63736b','metal');
  k.box(x,y+1.45,z+1.16,.61,.55,.045,'#758b89','glass');
  k.piece('box',x,y+2.08,z,w+.30,.16,2.47,roofMetal,'metal',0,.055);
}
export function parapet(k:StreetKit,x:number,y:number,z:number,w:number,d:number,color=stone){
  for(const side of [-1,1]){
    k.box(x,y+.26,z+side*d/2,w+.12,.51,.14,color);
    k.box(x+side*w/2,y+.26,z,.14,.51,d-.10,color);
  }
}
export function tank(k:StreetKit,x:number,y:number,z:number,r:number){
  for(const dx of [-.62,.62])for(const dz of [-.62,.62])k.box(x+dx*r,y+.46,z+dz*r,.14,.91,.14,iron,'metal');
  k.box(x,y+.93,z,2*r+.12,.15,2*r+.12,stone);
  k.piece('post',x,y+1.73,z,r,1.49,r,'#a4ada2','metal');
  for(const dy of [1.08,1.72,2.46])k.piece('post',x,y+dy,z,r+.045,.071,r+.045,'#788982','metal');
  k.piece('post',x,y+2.53,z,.33,.11,.33,roofMetal,'metal');
  k.rod([x+r,y+1.18,z],[x+r+.25,y+1.18,z],.073,iron);k.rod([x+r+.25,y+1.18,z],[x+r+.25,y+.03,z],.073,iron);
}
export function solar(k:StreetKit,x:number,y:number,z:number){
  for(const dx of [-1.02,1.02]){
    k.rod([x+dx,y,z-.60],[x+dx,y+1.20,z-.60],.045,iron);
    k.rod([x+dx,y+.13,z+.90],[x+dx,y+1.12,z-.60],.045,iron);
  }
  for(let i=0;i<11;i++)k.rod([x-1.00+i*.20,y+.23,z+.76],[x-1.00+i*.20,y+1.12,z-.58],.080,'#496174');
  k.rod([x-1.26,y+1.19,z-.62],[x+1.26,y+1.19,z-.62],.235,'#b9b9a6');
}
export function aerial(k:StreetKit,x:number,y:number,z:number){
  k.rod([x,y,z],[x,y+2.37,z],.048,iron);
  k.box(x,y+2.15,z,2.36,.057,.06,iron,'metal');
  for(let j=0;j<7;j++)k.box(x-.97+j*.32,y+2.16,z,.041,.045,.42+j*.11,stone,'metal');
  for(const side of [-1,1])k.rod([x,y+1.48,z],[x+side*.83,y+.06,z+.5],.018,iron);
}
export function drying(h:Residence,x:number,y:number,z:number,w:number){
  for(const side of [-1,1])h.k.box(x+side*w/2,y+1.04,z,.065,2.08,.065,iron,'metal');
  clothesline(h.k,h.parts.cloth,x,y+2.03,z,w,h.seed);
}
export function drain(k:StreetKit,x:number,z:number,top:number){
  k.box(x,top/2,z,.135,top,.14,'#889589','metal');
  for(let y=.74;y<top;y+=5.66)k.box(x,y,z,.19,.065,.19,'#666f62','metal');
}
