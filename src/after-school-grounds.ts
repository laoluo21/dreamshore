import { buildLink } from './after-school-link.ts';
import * as THREE from 'three';
import { classroomBlocks } from './after-school-classroom.ts';
import { diningWing } from './after-school-dining-plan.ts';
import { buildWings } from './after-school-wings.ts';
import { buildAlley } from './after-school-alley.ts';
import { buildGarden } from './after-school-garden.ts';
import { buildCourtyard } from './after-school-courtyard.ts';
import { buildTrack } from './after-school-track.ts';
import { wallWeather } from './after-school-wall.ts';
import { alley, eastGate, edgePoint, gateWidth, walls, wings, type XZ } from './after-school-plan.ts';
import { schoolRandom, type SchoolDetails } from './school-details.ts';
import type { Footprint, Surfaces } from './after-school-street.ts';

type Mat=THREE.Material|string;
const halfPi=Math.PI/2;
function sheet(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:.72});
}

// Courtyard furniture, the lane, and the perimeter all share the same metre grid.
export function buildGrounds(parent:THREE.Group,surfaces:Surfaces,details:SchoolDetails,blocks:Footprint[]){
  const g=new THREE.Group();g.name='稻田 · 两楼之间，直到东门';parent.add(g);
  const garden=buildGarden(g),r=schoolRandom(20120818);
  const solid=(x:number,z:number,w:number,d:number)=>blocks.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  const boxes:{mat:THREE.Matrix4,c:THREE.Color}[]=[],dummy=new THREE.Object3D();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:Mat,a=0,tilt=0){
    if(typeof m==='string'){
      dummy.position.set(x,y,z);dummy.rotation.set(tilt,a,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
      boxes.push({mat:dummy.matrix.clone(),c:new THREE.Color(m)});
      return;
    }
    const geom=new THREE.BoxGeometry(w,h,d),uv=geom.attributes.uv;
    for(let i=0;i<24;i++)uv.setXY(i,uv.getX(i)*(i<8?d:w)/3.6,uv.getY(i)*(i>=8&&i<16?d:h)/3.6);
    const mesh=new THREE.Mesh(geom,m);mesh.position.set(x,y,z);mesh.rotation.set(tilt,a,0,'YXZ');
    mesh.castShadow=h>.17;mesh.receiveShadow=true;g.add(mesh);
  }
  // Diagonal members share the same instance buffer as the straight beams.
  function brace(a:[number,number,number],b:[number,number,number],section:number,color:string){
    const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    dummy.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    dummy.scale.set(section,axis.length()+.012,section);
    dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());dummy.updateMatrix();
    boxes.push({mat:dummy.matrix.clone(),c:new THREE.Color(color)});
  }
  function face(x:number,y:number,z:number,w:number,h:number,m:THREE.Material,yaw=0){
    const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
    o.position.set(x,y,z);o.rotation.y=yaw;o.receiveShadow=true;g.add(o);
  }
  function sign(text:string,clr='#275e61',ink='#eee8d1',vertical=false){
    const w=vertical?128:768,h=vertical?1024:144;
    return sheet(w,h,ctx=>{
      ctx.fillStyle=clr;ctx.fillRect(0,0,w,h);ctx.strokeStyle=ink;ctx.lineWidth=3;ctx.strokeRect(7,7,w-14,h-14);
      ctx.fillStyle=ink;ctx.font='bold '+(vertical?88:89)+'px "STKaiti","Kaiti SC","Songti SC",serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      if(vertical)[...text].forEach((c,i)=>ctx.fillText(c,w*.5,(i+.54)*(h-48)/text.length+24,w*.8));
      else ctx.fillText(text,w*.50,h*.53,w*.9);
      for(let i=0;i<7200;i++){ctx.fillStyle=i%2?'#341a101a':'#ffffff18';ctx.fillRect(r()*w,r()*h,r()*2.3,r()*3);}
    });
  }
  const tree=(x:number,z:number,h:number,pit=false)=>{
    garden.tree(x,z,h,pit);solid(x,z,pit?1.96:.44,pit?1.96:.44);
  };
  function hedge(x:number,z:number,w:number,d:number){garden.hedge(x,z,w,d);solid(x,z,w,d);}
  function bench(x:number,z:number,a=0){garden.bench(x,z,a);solid(x,z,a===halfPi||a===-halfPi?.64:1.93,a===halfPi||a===-halfPi?1.93:.64);}
  function board(x:number,z:number,a=0){garden.board(x,z,a);solid(x,z,a?.46:3.52,a?3.52:.46);}
  function lamp(x:number,z:number){garden.lamp(x,z);solid(x,z,.38,.38);}
  const pale='#d0c9b9',green='#3c5f56',border='#88867c',shadow='#46534c';
  // Fill the narrow shoulders between the school wall and the lane. This layer
  // stops short of the recessed pavement around the tea shop.
  box(42,-.15,-138,384,.19,247,'#726e55');
  box(-88,-.15,-7.5,128,.19,15,'#79745d');
  buildAlley(g,alley,garden,surfaces,details);
  const others=wings.filter(w=>w!==diningWing);
  buildWings(g,others);
  for(const {kind,x,z,w,d} of others)if(kind!=='classroom')solid(x,z,w+.24,d+.24);
  blocks.push(...classroomBlocks());
  // Retain the three upper storeys of the east wing over an open dining hall.
  const upstairs=new THREE.Group();upstairs.position.y=3.78;g.add(upstairs);
  buildWings(upstairs,[{...diningWing,floors:diningWing.floors-1}]);
  buildCourtyard(g,garden,blocks);buildTrack(g);
  // The north wall in the photographs is painted ivory with a dark skirting.
  const plaster=surfaces.stone.clone();plaster.color.set('#e3ddce');
  const limewash=plaster.clone();
  limewash.map=null;limewash.color.set('#e0e0d7');limewash.normalScale.setScalar(.09);
  // This long wall is a walking route. Keep the play of the trees' shadows
  // on the plaster even when other distant surfaces use baked lighting.
  limewash.userData.preserveShading=true;
  const weather=wallWeather(g);
  function fence([x0,z0]:XZ,[x1,z1]:XZ){
    const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),a=-Math.atan2(dz,dx),x=(x0+x1)/2,z=(z0+z1)/2;
    const north=l>185,h=north?3.4:2.64;
    const cap=north?'#636861':border;
    weather([x0,z0],[x1,z1],h,true,north);
    box(x,h/2-.06,z,l+.09,h+.12,.272,north?limewash:plaster,a);
    box(x,h+.035,z,l+.15,.11,.389,cap,a);
    const count=Math.ceil(l/(north?6.6:5.6));
    if(north){
      // Two courses with recessed joints run continuously under the painted piers.
      box(x,.281,z,l+.1,.672,.334,'#494e4b',a);
      box(x,.648,z,l+.09,.064,.382,'#4d5350',a);
      for(let i=0;i<count*2;i++){
        const t=(i+.5)/(count*2);
        for(const row of [0,1])box(x0+dx*t,.144+.312*row,z0+dz*t,l/(count*2)-.019,.302,.35,
          ['#737875','#6f7471','#757874'][(i+row)%3],a);
      }
    }else{
      box(x,.184,z,l+.1,.435,.35,'#848079',a);
      box(x,.431,z,l+.09,.052,.369,'#69675e',a);
    }
    for(let j=0;j<count;j++){
      const px=x0+dx*j/count,pz=z0+dz*j/count;
      if(north)box(px,(h+.78)*.5,pz,.271,h-.58,.368,'#c7c8c0',a);
      else box(px,h*.5,pz,.355,h+.11,.368,'#b6ad9f',a);
      box(px,h+.111,pz,.46,.13,.48,cap,a);
    }
  }
  walls.forEach(([a,b])=>fence(a,b));
  weather([-3.4,-24.5],[-58.1,-24.5],2.38,false);
  // Interior of the small gate is not visible in the street view. Low masonry,
  // a blue enamel plate and folded iron leaves are a period interpretation.
  const [gx,gz]=eastGate;
  const plaque=sign('长沙市稻田中学','#e8e1c8','#2d3734',true);
  const gateLabel=sign('稻 田 中 学　东 门','#284f72');
  for(const s of [-1,1]){
    const [x,z]=edgePoint(gz+s*gateWidth/2);
    box(x,1.62,z,.88,3.24,.84,surfaces.stone);solid(x,z,1,.94);
    box(x,.29,z,1.01,.58,.96,'#7c7166');
    box(x,3.23,z,1.08,.173,1.08,border);
    box(x,3.363,z,.965,.11,.954,'#bab39f');
    box(x,3.50,z,.69,.18,.68,'#6b6255');
    box(x,3.77,z,.40,.41,.40,'#f1dfba');
    box(x,4,z,.61,.07,.61,'#4c524d');
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*.194,3.77,z+b*.194,.026,.42,.026,shadow);
    box(x,.59,z,1.025,.057,.977,'#ada08b');
    box(x,3.105,z,.956,.094,.939,'#aa9e8e');
    if(s===1)face(x-.45,1.82,z,.422,2.28,plaque,-halfPi);
    // The two leaves rest inside, parallel to the route through the gate.
    const hingeX=x+.4,hingeZ=z-s*.36;
    for(const y of [.19,.46,1.68,1.92])box(hingeX+1.155,y,hingeZ,2.36,.067,.061,green);
    for(let i=0;i<=18;i++){
      const xx=hingeX+i*.128,top=2.12-.16*Math.sin(i/18*Math.PI);
      box(xx,(top+.16)/2,hingeZ,.037,top-.16,.04,green);
      box(xx,top,hingeZ,.054,.083,.054,'#af9264');
    }
    // Hang the open leaf from the pillar instead of planting each bar in the paving.
    for(const y of [.37,1.71]){
      box(hingeX+.062,y,hingeZ,.15,.188,.114,shadow);
      box(hingeX+.155,y,hingeZ,.26,.063,.097,'#777965');
    }
    box(hingeX+2.305,1.01,hingeZ,.074,1.925,.081,green);
    box(hingeX+2.19,1.04,hingeZ,.29,.153,.11,'#72796b');
    brace([hingeX+.07,.47,hingeZ],[hingeX+2.3,1.69,hingeZ],.034,green);
    solid(hingeX+1.16,hingeZ,2.42,.13);
  }
  const gateYaw=-Math.atan2(23.5,4.35);
  box(gx,3.19,gz,6.04,.68,.22,'#4b5553',gateYaw);
  for(const y of [2.855,3.53])box(gx,y,gz,5.11,.043,.29,'#8c8e81',gateYaw);
  const dx=Math.sin(gateYaw)*.122,dz=Math.cos(gateYaw)*.122;
  face(gx+dx,3.19,gz+dz,4.1,.603,gateLabel,gateYaw);
  face(gx-dx,3.19,gz-dz,4.1,.603,gateLabel,gateYaw+Math.PI);
  // The booth used to cut through the angled perimeter at its west corner.
  // Keep its courtyard door fixed and pull the back of the room inside the wall.
  const boothX=154.38;
  box(boothX,1.47,-180.1,3.28,2.94,4,plaster);solid(boothX,-180.1,3.32,4.01);
  box(boothX,3,-180.1,3.93,.22,4.65,'#516664');
  box(boothX,3.115,-180.1,3.98,.065,4.7,'#81938b');
  box(boothX,2.88,-180.1,3.7,.076,4.38,'#afa995');
  box(boothX,.21,-180.1,3.37,.42,4.08,'#747567');
  box(boothX,.44,-180.1,3.4,.046,4.12,'#a79b87');
  // Aluminium sliding sashes. One shared sheet carries the worktop, blind,
  // thermos, paper ledger and the faint trees reflected in the upper panes.
  const boothGlass=sheet(768,384,c=>{
    const rnd=schoolRandom(7402);
    const fill=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
    const sky=c.createLinearGradient(0,0,0,384);
    sky.addColorStop(0,'#354140');sky.addColorStop(.26,'#728281');sky.addColorStop(1,'#293233');
    c.fillStyle=sky;c.fillRect(0,0,768,384);
    for(const x of [50,446]){
      fill(x,117,136,156,'#383e36');fill(x+6,123,124,142,'#baa994');
      fill(x+10,128,116,21,'#805040');
      for(let i=0;i<10;i++)fill(x+13,155+i*10,110,1.8,'#746c60');
      for(let i=0;i<4;i++)fill(x+12+i*33,153,1,99,'#746c60');
    }
    fill(0,310,768,74,'#43372e');fill(0,318,768,21,'#806951');
    for(let j=0;j<6;j++)fill(283+rnd()*8,311+j*4,89,3,j%2?'#c5bba5':'#825543');
    fill(515,265,31,58,'#b1aa97');fill(514,264,33,5,'#393c38');
    for(let i=0;i<6;i++)fill(517+i*5,231+rnd()*28,3,31,'#403831');
    fill(606,211,49,111,'#347668');fill(616,196,29,19,'#b9b49d');
    fill(603,224,55,8,'#b2ae95');fill(611,237,5,75,'#7fa293');
    c.strokeStyle='#53897a';c.lineWidth=7;c.strokeRect(650,237,19,54);
    for(let j=0;j<15;j++){
      fill(2,5+j*12,381,10,'#c0b89a');fill(2,10+j*12,381,6,'#655844');
    }
    for(const x of [32,341])fill(x,1,2,181,'#c4bca6');
    for(let j=0;j<460;j++){
      const x=rnd()*768,z=rnd()*rnd()*164;
      fill(x,z,rnd()*25+3,rnd()*10+3,j%4?'#273b2e21':'#b0bb8927');
    }
    for(let j=0;j<4;j++)fill(192*j,0,192,384,['#4459583b','#73958e40','#4f6b7329','#96b8b337'][j]);
    const skyReflection=c.createLinearGradient(0,0,36,384);
    skyReflection.addColorStop(0,'#253337a0');skyReflection.addColorStop(.41,'#84b1ae1e');
    skyReflection.addColorStop(.82,'#1e2e2f4d');skyReflection.addColorStop(1,'#181e21b9');
    c.fillStyle=skyReflection;c.fillRect(0,0,768,384);
    for(let i=0;i<1600;i++)fill(768*rnd(),384*rnd(),1.4,rnd()*4+.5,i%3?'#c5d5ca14':'#130f1b19');
    fill(0,0,768,9,'#152321aa');fill(0,372,768,12,'#191f1da8');
  });
  box(boothX,1.76,-178.075,2.88,1.45,.085,'#34494d');
  face(boothX,1.76,-178.029,2.875,1.419,boothGlass);
  for(const n of [-2,-1,0,1,2])box(boothX+.71*n,1.75,-178,.047,1.5,.06,pale);
  for(const y of [1.049,2.14,2.467])box(boothX,y,-177.996,2.895,.05,.075,pale);
  for(const d of [-1,1])box(boothX+.045*d,1.53,-177.95,.018,.21,.035,'#858379');
  box(boothX,.974,-178,3.04,.104,.32,border);
  box(boothX,1.026,-177.994,3.1,.046,.35,'#beb8a7');
  box(boothX,2.57,-177.93,3.06,.066,.49,'#586e69',0,.16);
  for(const d of [-1,1])brace([boothX+d*1.405,2.34,-178.04],[boothX+d*1.405,2.512,-177.747],.025,shadow);
  details.shade(g,boothX,.012,-178.09,4.37,1.25,.41);
  // Enamel plate, a glazed wooden door and the bicycle by the sill.
  const doorZ=-179.53;
  box(156.06,1.17,doorZ,.094,2.34,1.19,'#b7b4a5');
  box(156.12,1.141,doorZ,.061,2.26,1.058,'#31534c');
  box(156.158,1.61,doorZ,.026,.982,.844,'#607977');
  for(const z of [doorZ-.42,doorZ,doorZ+.42])box(156.18,1.61,z,.037,1.045,.041,green);
  box(156.18,1.61,doorZ,.037,.048,.88,green);
  for(const z of [doorZ-.21,doorZ+.21])box(156.16,.553,z,.022,.747,.38,'#44645a');
  box(156.178,.994,doorZ+.393,.045,.235,.082,'#776f5d');
  box(156.214,.994,doorZ+.336,.088,.04,.175,'#c0b38a');
  box(156.13,.029,doorZ,.31,.058,1.32,'#a69b89');
  for(const y of [.28,1.96])box(156.163,y,doorZ-.514,.045,.14,.051,'#878775');
  box(156.021,1.77,-180.72,.045,.275,.78,'#85918b');
  box(156.12,1.44,-181.91,.08,2.88,.08,'#b7b6a7');
  for(const y of [.29,1.36,2.69])box(156.092,y,-181.91,.163,.05,.114,'#687971');
  solid(156.115,doorZ,.2,1.22);
  face(156.047,1.77,-180.72,.74,.24,sign('值 班 室','#254969'),halfPi);
  box(156.17,2.59,doorZ,.31,.115,.52,'#58665b');
  box(156.19,2.53,doorZ,.21,.064,.42,'#f3e3b8');
  details.add(g,'Bicycle',154.07,.004,-177.57,.064,.98,'#b4c4b7');
  details.shade(g,154.07,.014,-177.57,2.25,.92,.47);solid(154.07,-177.57,1.82,.63);
  buildLink(g,blocks);
  // The sloping bicycle shelter is carried by transverse rafters. Both
  // lines of columns end at the underside of their own eaves beam.
  const shedZ=-27.55,slope=.084,eave=(offset:number)=>2.84-Math.tan(slope)*offset;
  const chipped=schoolRandom(912308);
  box(-25,2.84,shedZ,29,.093,4.22,'#849696',0,slope);
  for(const s of [-1,1]){
    const offset=1.81*s,z=shedZ+offset,y=eave(offset)-.17;
    box(-25,y,z,29,.128,.126,green);
    box(-25,eave(2.09*s)-.031,shedZ+2.09*s,29,.146,.069,'#5d716d');
    for(let i=0;i<=7;i++){
      const x=-39+i*4;
      box(x,y/2,z,.096,y,.096,'#64716b');
      box(x,.102,z,.18,.204,.18,border);box(x,.21,z,.155,.041,.155,'#828478');
      for(let k=0;k<7;k++){
        const face=k%2?1:-1;
        box(x+(chipped()-.5)*.073,.24+chipped()**2*.48,z+face*.048,.008+.014*chipped(),.01+chipped()*.069,.002,
          chipped()<.51?'#785542':'#997659');
      }
      solid(x,z,.18,.18);
      brace([x,y-.50,z],[x,eave(offset-.58*s)-.11,z-.58*s],.055,'#668076');
      if(s>0)box(x,2.753,shedZ,.095,.085,4.14,green,0,slope);
    }
  }
  for(let i=0;i<76;i++)box(-39.36+i*.38,2.901,shedZ,.037,.048,4.24,'#6d888b',0,slope);
  // The low eave drains into a channel behind the parked wheels, with
  // downpipes strapped to three of the existing posts.
  const channel=shedZ+2.158,level=eave(2.09)-.097;
  box(-25,level,channel,29,.025,.139,'#627570');
  box(-25,level+.051,channel+.063,29,.108,.022,'#78918a');
  for(const x of [-39,-27,-11]){
    const back=shedZ+1.906;
    brace([x,level-.01,channel],[x,level-.225,back],.079,'#898e80');
    box(x,(level-.225)/2+.049,back,.077,level-.323,.079,'#929a8c');
    for(const y of [.38,1.59,2.27])box(x,y,back-.015,.104,.037,.128,'#485c54');
    brace([x,.12,back],[x,.061,back+.172],.075,'#7f857a');
    box(x,.009,back+.25,.27,.016,.261,'#434c46');
    for(let j=-3;j<=3;j++)box(x+j*.037,.019,back+.25,.017,.007,.25,'#818780');
  }
  const park=sheet(768,156,ctx=>{
    ctx.fillStyle='#326260';ctx.fillRect(0,0,768,156);
    ctx.strokeStyle=ctx.fillStyle='#e4dfc9';ctx.lineWidth=4;ctx.strokeRect(8,8,752,140);
    ctx.font='bold 84px "STKaiti","Kaiti SC","Songti SC",serif';ctx.textAlign='center';
    ctx.fillText('自行车请入线停放',384,108,685);
    for(let i=0;i<3100;i++){
      ctx.fillStyle=i%3?'#74624c4a':'#f1edd933';ctx.fillRect(chipped()*768,chipped()*156,1+3*chipped(),1+2*chipped());
    }
  });
  for(const x of [-32.3,-17.4]){
    box(x,1.732,-24.695,1.93,.412,.066,'#8f9588');
    face(x,1.732,-24.732,1.895,.386,park,Math.PI);
  }
  for(const x of [-35,-27,-19]){
    box(x,2.67,shedZ,.172,.09,1.31,'#888f80',0,slope);
    box(x,2.616,shedZ,.12,.033,1.19,'#dddfd2',0,slope);
  }
  for(const z of [shedZ-.89,shedZ+.89])box(-25,.006,z,27.7,.009,.04,'#caaf73');
  for(let i=0;i<=26;i++)box(-38.655+i*1.05,.006,shedZ,.033,.009,1.74,'#c2af84');
  for(let j=0;j<26;j++){
    if(j%7===3||j%9===1)continue;
    // Keep the three original random draws per bay: later plantings use
    // the same sequence. Accessories follow the model's local +X axis.
    const x=-38.13+j*1.05,z=-27.65+r()*.62;
    const yaw=1.12+.28*r()+(j%5===2?Math.PI:0)+(j%6===4?.28:0),scale=.94+r()*.12;
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    const point=(u:number,v:number,w=0):[number,number,number]=>[x+scale*(u*cs+w*sn),.004+scale*v,z+scale*(w*cs-u*sn)];
    const part=(u:number,v:number,w:number,a:number,b:number,c:number,color:string)=>
      box(...point(u,v,w),a*scale,b*scale,c*scale,color,yaw);
    details.add(g,'Bicycle',x,.004,z,yaw,scale,['#acbdb6','#b99b8a','#9ba9b2','#e0d5bf'][j%4]);
    const enamel=['#38777a','#914039','#83857c','#566ca0','#ca9645','#324946'][j%6];
    brace(point(-.16,.569),point(.356,.85),.034*scale,enamel);
    if(j%3===0||j%7===2)brace(point(-.217,.78),point(.357,.874),.031*scale,enamel);
    brace(point(-.25,.331),point(-.363,.004,-.189),.015*scale,'#8d887a');
    part(-.61,.74,0,.021,.016,.172,'#757875');
    part(-.626,.724,0,.016,.044,.079,'#af372b');
    if(j%3===1){
      part(-.49,.774,0,.266,.061,.185,j%2?'#623d32':'#363938');
    }else for(const u of [-.55,-.396]){
      part(u,.752,0,.028,.013,.177,j%2?'#be9056':'#5f6d75');
    }
    if(j===6||j===21)details.add(g,'Satchel',...point(.545,.758),yaw+halfPi,.65*scale,j===6?'#f6e4ce':'#a7c8b6');
    if(j===4||j===15||j===23)details.add(g,'Soda',...point(.59,.792,.052),yaw,.89*scale);
    if(j===0||j===9||j===16){
      brace(point(.519,.81,-.087),point(.59,1.133,.098),.055*scale,j===9?'#913f48':'#4c6b8b');
      brace(point(.59,1.133,.098),point(.605,1.205,.139),.023*scale,'#5f4934');
    }
    solid(x,z,.81,1.76);details.shade(g,x,.015,z,1.17,2.34,.38);
  }
  // Lower west yard. Place the old tables in the shade, keeping a free
  // diagonal across the court and a continuous path round the teaching block.
  box(-24,-.027,-45.7,29.7,.071,25,surfaces.concrete);
  for(const x of [-34,-29,-24,-19])for(const z of [-39,-48]){
    garden.pingpong(x,z);solid(x,z,1.64,2.74);
  }
  for(let i=0;i<5;i++){
    tree(-36.2+i*5.8,-32.63,8.4+1.4*r(),true);
    tree(-36.2+i*5.8,-58.72,8.9+r(),true);
  }
  for(const z of [-38,-46,-54]){tree(-9,z,8.2+r(),true);bench(-10.5,z, -halfPi);}
  for(const z of [-30,-42,-54,-61])lamp(-3.55,z);
  
  board(-5.94,-33.6,halfPi);board(-5.94,-38,halfPi);
  // Short signs belong to the old campus furniture, so no overlay interrupts a walk.
  function wayfinder(x:number,z:number,text:string,a=0,back=text.replace(/[←→]/g,d=>d==='←'?'→':'←')){
    box(x,1.12,z,.081,2.24,.081,green);box(x,.11,z,.29,.22,.29,border);solid(x,z,.32,.32);
    box(x,2.11,z,2.31,.478,.115,green,a);
    face(x+.063*Math.sin(a),2.11,z+.063*Math.cos(a),2.25,.422,sign(text),a);
    face(x-.063*Math.sin(a),2.11,z-.063*Math.cos(a),2.25,.422,sign(back),a+Math.PI);
  }
  wayfinder(11.7,-59.8,'↑ 穿堂　操场 ↑',0,'↑ 广场　南门 ↑');
  wayfinder(11.2,-101.74,'← 教室　操场 →',0,'↑ 穿堂　南门 ↑');
  wayfinder(70.2,-120.42,'← 球场　食堂 →');
  wayfinder(103.5,-146,'↑ 东门　食堂 ↗',-halfPi,'↑ 操场　教室 ↑');
  wayfinder(153.2,-150.7,'← 东门',-halfPi,'操场 ↑');
  // East grove and the diagonal edge beyond the cultural wall.
  for(const [x,z] of [[25,-37],[26,-44],[31,-48],[35,-54],[39,-61],[44,-65],[46,-72],[50,-77],[53,-82],
    [57,-88],[64,-92],[69,-95],[75,-99],[79,-105],[85,-110],[94,-115],[107,-119],[119,-122],[133,-127],
    [43,-83],[48,-93],[35,-91],[32,-97],[54,-97],[38,-66],[36,-75],[29,-60],[25,-52],[40,-97],[60,-96]]){
    tree(x,z,7.5+r()*4,true);
  }
  for(const [x,z,w,d] of [[27,-48,2,10],[34,-71,2,11],[40,-90,2.35,8],[50,-88,8,2],[60,-99,11,1.6],[-30,-93,2.4,13]]){
    hedge(x,z,w,d);
  }
  for(const z of [-69,-88,-99]){lamp(36.3,z);bench(35.8,z,-halfPi);}
  for(const z of [-89,-97]){tree(-30,z,8.6+r());bench(-28.1,z,halfPi);}
  for(const [x,z] of [[-25,-87],[-25,-100],[2.6,-84],[10.8,-84],[31,-84],[42,-100],[64,-101],[76,-111],[93,-125],[99,-144],[119,-151],[143,-151],[187,-169]])lamp(x,z);
  for(const x of [-20,-11,1,8.1,32,48,61]){
    tree(x,-120.05,6.6+r()*2);if(x!==61)bench(x+1.8,-120.22,Math.PI);
  }
  for(let i=-3;i<=15;i++){
    const x=i*6.6,z=-164.64-(x+32.6)*1.1/187.2;
    tree(x,z,8.5+2*r());
  }
  for(const z of [-131,-137,-144,-151,-157]){
    tree(-24.35,z,8+r()*3);tree(95.9,z,9+r()*2);
  }
  for(const z of [-127.8,-135.3,-142.8,-155.8,-163.3])tree(103.7,z,7.9+r()*2,true);
  for(let i=0;i<5;i++){
    const x=110+i*7.8;
    tree(x,-146.6,7.1+r(),true);bench(x+1.9,-146.6,Math.PI);
  }
  board(98,-134,-halfPi);board(98,-138,-halfPi);
  for(const x of [158,166,174,182,190])tree(x,-185.2,7.5+r()*2,true);
  for(const x of [160,168,176,184,191]){tree(x,-154.35,8+r(),true);bench(x-1.85,-154.38,Math.PI);}
  for(const z of [-161,-168,-175,-181])tree(191,z,8+r());
  // Trees outside the wall give the walk back from the east gate a second canopy.
  for(let i=0;i<21;i++)garden.tree(-30+8.4*i,-168.45-.04*i,7.7+r()*3);
  const [bend,exit]=alley.slice(-2);
  for(let i=0;i<15;i++){
    const z=-9.5-i*8.1,t=(z-exit[1])/(bend[1]-exit[1]);
    garden.tree(exit[0]+t*(bend[0]-exit[0])+4.35,z,8.1+r()*4);
  }
  garden.finish();
  const shell=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.82}),boxes.length);
  boxes.forEach(({mat,c},i)=>{shell.setMatrixAt(i,mat);shell.setColorAt(i,c);});
  shell.name='东门与连廊 · 构件';shell.castShadow=shell.receiveShadow=true;shell.computeBoundingSphere();g.add(shell);
}
