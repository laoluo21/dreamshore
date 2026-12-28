import * as THREE from 'three';
import {axis,level,road,bridgeLamps,postSide,EDGE,BALCONY,RETURN_Z,callBox,siren,seed,TAU,smooth,type CarSignal,type XYZ} from './mist-plan.ts';
import {Batch,CEMENT,STEEL,IRON,SHUTTER,GLASS,WORKS,LIT,ENAMEL,RUBBER,addLights,tint,type Lamp} from './mist-kit.ts';
import type {Finish} from './mist-light.ts';

const tar=0x232825,rail=0x343732,concrete=0x504e45,cap=0x747267,black=0x151b1a;
function railings(b:Batch,a:XYZ,c:XYZ,count:number){
  const [x,y,z]=a,dx=(c[0]-x)/count,dz=(c[2]-z)/count;
  for(const h of [.23,.58,1.06])b.bar([x,y+h,z],[c[0],y+h,c[2]],h===1.06?.043:.021,rail,7,STEEL);
  for(let i=0;i<=count;i++)b.bar([x+dx*i,y,z+dz*i],[x+dx*i,y+1.09,z+dz*i],.039,rail,7,STEEL);
}
function print(parent:THREE.Object3D,p:XYZ,angle:number,w:number,h:number,number:string,title:string,background='#343f3e'){
  if(typeof document==='undefined')return;
  const sheet=document.createElement('canvas');sheet.width=640;sheet.height=Math.round(640*h/w);
  const c=sheet.getContext('2d')!,W=sheet.width,H=sheet.height;
  c.fillStyle=background;c.fillRect(0,0,W,H);c.strokeStyle='#c5bba2';c.lineWidth=4;c.strokeRect(11,11,W-22,H-22);
  c.textBaseline='middle';c.textAlign='center';c.fillStyle='#ded4bb';
  if(number){
    c.font='bold '+Math.round(H*.48)+'px Georgia,serif';c.fillText(number,W*.5,H*.361,W*.85);
    c.font='500 '+Math.round(H*.172)+'px "Songti SC",serif';c.fillText(title,W*.5,H*.76,W*.87);
  }else{
    c.font='500 '+Math.round(H*.53)+'px "Songti SC",serif';c.fillText(title,W*.5,H*.52,W*.88);
  }
  const rnd=seed(2935);
  for(let i=0;i<8500;i++){
    c.fillStyle=i%2?'#121b1977':'#e3d9b331';
    const x=rnd()*W,y=rnd()*H;c.fillRect(x,y,rnd()*4,rnd()*3);
  }
  const texture=new THREE.CanvasTexture(sheet);texture.anisotropy=4;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  panel.name=title;panel.position.set(...p);panel.rotation.y=angle;parent.add(panel);
}

export function buildCrossing(parent:THREE.Object3D,finish:Finish){
  const b=new Batch(),rnd=seed(48281),lights:Lamp[]=[],markers:XYZ[]=[];
  // Each segment has a concrete foot, a weathered cast coping and facade seams.
  for(let s=-18;s<347;s++){
    const y0=level(s);
    for(const side of [-1,1]){
      const base=EDGE*side;
      const p=(d:number,h:number,j=0)=>road(s+j,base+d*side,h);
      const face=(a:number,h:number,c:number,t:number,col:number,k=IRON,unit=3)=>{
        b.quad(p(a,h),p(a,h,1),p(c,t,1),p(c,t),col,k,1/unit,Math.hypot(c-a,t-h)/unit,s/unit,h/unit);
      };
      face(.54,-1.42,.54,.05,0x303932,CEMENT);
      face(.34,-1.79,.54,-1.42,rail);
      face(.52,-.17,-.31,-.17,0x3d3d33);
      face(-.20,-1.69,-.20,-3.55,0x242c2a);
      face(.44,-3.44,.44,-1.62,0x262f2b,CEMENT);
      face(.48,-3.48,.53,-3.35,0x343b33);
      face(-.20,-3.55,.48,-3.48,0x1e2623);
      if(side<0&&s>=BALCONY[0]&&s<BALCONY[1])continue;
      const varied=tint(concrete,.81+.17*(Math.sin(Math.floor(s/4)*245.21)*.5+.5));
      face(-.16,0,-.16,.09,tar);
      face(-.16,.09,-.035,.26,0x39392e,CEMENT);
      face(-.035,.26,.028,.686,varied,CEMENT);
      face(.028,.686,.018,.74,0x777163,STEEL);
      face(.018,.74,.31,.74,cap,STEEL);
      face(.31,.74,.33,.0,0x494c44,CEMENT);
      face(-.156,.066,-.13,.076,0x635e4e,STEEL);
      if(s%4===0){
        b.bar(p(-.04,.16),p(.015,.74),.013,tar,4);
        b.bar(p(.015,.745),p(.335,.745),.013,tar,4);
        b.bar(p(-.014,.625),p(.084,.625),.026,cap,6,IRON,true);
      }
      if(s%3===0){
        b.bar(p(.45,-1.92),p(.51,-3.28),.132,rail,5);
        b.bar(p(.56,-1.86),p(.51,-3.37,3),.089,rail,5);
      }
    }
    b.quad(road(s,-5.56,-1.49),road(s,5.56,-1.49),road(s+1,5.56,-1.49),road(s+1,-5.56,-1.49),tar,CEMENT,2,.25,0,s*.25);
    if((s+1)%19===0){
      const x=axis(s),top=y0-1.4;
      b.box(x,top-.86,-s,10.87,1.67,2.7,0x363e37,CEMENT);
      for(const side of [-1,1]){
        b.box(x+side*2.08,(top-60)*.5,-s,1.63,top+58,2.39,0x43463e,CEMENT);
        b.bar([x+side*2.08,top-5.62,-s],[x+side*4.38,top,-s],.66,0x343b37,6,CEMENT);
      }
    }
  }
  b.attach(parent,finish.solid,'Twin viaduct · cast-in-place parapets and crossheads');
  for(const side of [-1,1])for(let i=0;i<48;i++){
    const s=-8+i*7.34+(side>0?1.36:0);
    if(side<0&&s>306&&s<334)continue;
    const [x,y,z]=road(s,side*(EDGE+.05),.742);
    b.box(x,y+.054,z,.206,.118,.16,0x272923);
    b.box(x,y+.093,z,.14,.107,.176,0xb44627,ENAMEL);
    b.ball(x,y+.116,z,.056,.067,.074,0xdd5834,LIT,8,4);
    b.bar([x-.105,y,z],[x+.105,y,z],.018,0x6b6c5f,6);
    markers.push([x,y+.119,z]);
    lights.push({p:[x,y+.133,z+.094],size:.156,col:0xff7045,gain:1.25},{p:[x,y+.133,z-.094],size:.135,col:0xff5e37,gain:1.13});
  }
  for(const [i,s] of bridgeLamps.entries()){
    const side=postSide(s),[x,y,z]=road(s,side*(EDGE-.14));
    const h=5.42+rnd()*.84,reach=1.23+rnd()*.32,top=y+h,arm=x-reach*side;
    b.vessel(x,z,[[y,.17],[y+.09,.17],[y+.12,.114],[y+.82,.112],[y+.93,.074],[top-.55,.039]],rail,STEEL,9,.7);
    b.pipe([[x,top-.94,z],[x,top,z],[arm,top,z]],.042,0x3b3f38,.57,9);
    b.box(arm,top-.022,z,.49,.094,.16,0x484b40,STEEL);
    b.ball(arm,top-.074,z,.224,.058,.083,i%3===0?0x827f6b:0xcdc4a8,i%3===0?STEEL:LIT);
    if(i%3!==0)lights.push({p:[arm,top-.135,z],size:.34,col:0xffefcb,gain:.91});
    if(i%6===2){
      b.box(x,2.55+y,z,.58,1.16,.063,rail);
      b.box(x,2.55+y,z+.042,.49,1.062,.032,0x555342,CEMENT);
      b.box(x,y+2.88,z+.066,.37,.091,.027,0xaaa290);
      b.box(x,y+2.77,z+.066,.35,.025,.027,0xaaa290);
    }
  }
  for(const s of [81,141,190,234,277,299]){
    const [x,y,z]=road(s,EDGE+.14);
    b.pipe([[x,y+.44,z],[x,y+4.91,z],[x-.55,y+4.91,z],[x-.55,y+4.49,z]],.058,0x41443b,.39,8);
    b.vessel(x-.55,z,[[y+4.35,.17],[y+4.52,.062],[y+4.65,.054]],rail,IRON,10);
    lights.push({p:[x-.55,y+4.32,z],size:.243,col:0xffd694});
    b.box(x-.08,y+1.77,z,.58,1.44,.25,0x363c33,CEMENT);
  }
  b.attach(parent,finish.solid,'Crooked lamp standards · red glass markers');
  // The bridge comes out of an iron viaduct behind the player. A single
  // working access gate in the old wall is the way back into the rotunda.
  const entry=RETURN_Z;
  for(const side of [-1,1]){
    if(side<0){
      b.box(side*3.34,2.47,entry+.12,4.42,4.94,.68,0x414942,CEMENT);
      b.box(side*3.34,2.08,entry-.252,3.44,4.09,.11,0x282f2d,SHUTTER,2);
    }else{
      // The south lane continues behind the arch. Cars emerge from shadow.
      b.box(3.34,4.53,entry+.12,4.42,.92,.68,0x414942,CEMENT);
      b.box(3.27,4.22,24,4.50,.34,24,rail,CEMENT);
      b.box(3.27,2.11,35.6,4.52,4.23,.45,black,SHUTTER,3);
      for(const x of [1.27,5.22]){
        b.box(x,2,24,.42,4.10,24,rail,CEMENT,3);
        for(let j=0;j<6;j++)b.box(x,.28+j*.26,11.98,.42,.23,.12,j%2?0xb38548:0x272f2b);
      }
      for(let j=0;j<4;j++){
        b.box(3.25,4.04,13.96+4.8*j,1.47,.105,.31,0xb58e5e,LIT);
        lights.push({p:[3.25,3.95,13.96+4.8*j],size:.33,col:0xffbf78});
        b.bar([1.64,.14,entry+.05+4*j],[1.64,3.96,entry+.05+4*j],.061,0x817959,8,STEEL);
      }
      print(parent,[3.24,4.38,entry-.433],Math.PI,1.72,.30,'','厂 区 车 道','#494036');
    }
    b.box(side*3.34,4.38,entry-.31,3.88,.24,.22,0x626054,STEEL);
    for(let j=0;j<4;j++)b.box(side*(1.74+j*.89),4.78,entry-.27,.75,.34,.08,0x4e564f,GLASS);
    b.box(side*1.18,1.73,entry-.42,.17,3.51,.36,0x5f5a49,STEEL);
    b.bar([side*1.38,.14,entry-.42],[side*1.38,4.95,entry-.42],.076,0x6e6557,8,STEEL);
    b.box(side*1.18,3.43,entry-.69,.124,.46,.13,0xdeaa66,LIT);
    lights.push({p:[side*1.18,3.43,entry-.79],size:.44,col:0xffce8a});
  }
  b.box(0,4.46,entry+.19,3.11,1.46,.7,0x43463e,CEMENT);
  b.box(0,5.26,entry+.49,13.4,.51,3.83,0x383c37,STEEL);
  print(parent,[0,4.13,entry-.19],Math.PI,1.91,.479,'','回 廊   ·   19');
  // Covered galleries over the two ends carry feed pipes to the plant.
  for(const s of [-19,344]){
    const y=level(s),x=axis(s);
    b.box(x,y+9.4,-s,61,8.69,9,0x9f9f91,WORKS,23);
    b.box(x,y+5.04,-s,67.74,.34,11.6,0x454c40,STEEL);
    for(const side of [-1,1]){
      const post=x+side*7.01;
      b.box(post,y-3,-s+5.54,.66,21.2,.76,rail,STEEL);
      b.bar([post,y+1.24,-s+5.54],[post+side*4,y+5.02,-s+5.54],.28,rail,4);
      for(let j=0;j<5;j++){
        const a=x+side*(9+j*4.49);
        b.box(a,y+9.4,-s+4.53,.54,8.81,.72,rail,STEEL);
      }
    }
    for(const side of [-1,1]){
      b.box(x+side*8.67,y-27,-s,4.46,80,9,0x414841,CEMENT);
      b.box(x+side*5.7,y+4.31,-s,.74,11,14,0x333a34);
    }
    for(const dx of [-32,36]){
      b.box(x+dx,y-24,-s-5.31,2.74,77,3.57,0x424a42,CEMENT);
      b.box(x+dx,y+9.25,-s-5.31,3.82,7.67,5.34,0x858e83,WORKS,14);
    }
    for(let j=0;j<5;j++){
      const y1=y+6.37+j*1.37;
      b.bar([x-33,y1,-s-5.31],[x+37,y1,-s-5.31],.51,j%2?0x5b5247:rail,10,STEEL);
    }
  }
  b.attach(parent,finish.solid,'Return arch · south gate');
  const [ax,ay,az]=callBox;
  b.box(ax+.08,ay-.65,az,.14,1.4,.17,rail,STEEL);
  b.box(ax,ay,az,.36,.72,.49,0x7c412c,ENAMEL);
  b.box(ax-.198,ay,az,.056,.629,.41,0x423f31,STEEL);
  b.box(ax-.24,ay+.22,az,.047,.128,.32,0x202521);
  for(let j=0;j<6;j++)b.box(ax-.268,ay+.16+.021*j,az,.022,.006,.27,0x666254);
  const handset=new Batch();
  handset.bar([0,-.13,0],[0,.103,0],.027,black,9,RUBBER);
  for(const s of [-1,1]){
    handset.ball(-.008,.12*s,0,.054,.052,.066,black,ENAMEL);
    handset.bar([.026,.121*s,0],[.046,.121*s,0],.048,0x282722,12,RUBBER,true);
  }
  const receiver=handset.attach(parent,finish.solid,'The receiver · plant line 19');
  receiver.position.set(ax-.303,ay,az+.123);
  b.box(ax-.234,ay-.023,az-.056,.017,.228,.164,0x22231e,STEEL);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
    const y=ay+.06-j*.052,z=az-.102+i*.046;
    b.box(ax-.245,y,z,.034,.038,.036,0x807969,ENAMEL);
    // Stamped metal key caps. The number plate is one atlas on a shared plane.
  }
  if(typeof document!=='undefined'){
    const face=document.createElement('canvas');face.width=276;face.height=416;
    const c=face.getContext('2d')!;c.textAlign='center';c.textBaseline='middle';
    c.font='bold 51px Georgia,serif';
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      c.fillStyle=j%2?'#afa791':'#bbaf93';c.fillRect(i*92+14,j*104+17,64,70);
      c.fillStyle='#26251c';c.fillText('123456789*0#'[j*3+i],i*92+46,j*104+53);
    }
    const tex=new THREE.CanvasTexture(face);tex.anisotropy=4;
    const keys=new THREE.Mesh(new THREE.PlaneGeometry(.138,.208),new THREE.MeshBasicMaterial({map:tex,alphaTest:.35,toneMapped:false}));
    keys.name='Enamel dial · factory exchange';keys.position.set(ax-.2627,ay-.018,az-.056);keys.rotation.y=-Math.PI*.5;parent.add(keys);
  }
  for(const y of [-.27,.277])for(const z of [-.168,.168])
    b.bar([ax-.215,ay+y,az+z],[ax-.237,ay+y,az+z],.008,0xb39e75,7,STEEL,true);
  const cord:XYZ[]=[];
  for(let i=0;i<=72;i++){
    const t=i/72;cord.push([ax-.32-.052*Math.sin(t*Math.PI)+.011*Math.sin(t*TAU*14),ay-.131-.43*Math.sin(t*Math.PI)-.17*t,az+.13-.18*t+.015*Math.cos(t*14*TAU)]);
  }
  cord.push([ax-.207,ay-.286,az-.051]);
  b.sweep(cord,.006,black,RUBBER,5);
  b.bar([ax-.23,ay-.30,az-.053],[ax-.323,ay-.30,az-.053],.014,0x252728,8,RUBBER,true);
  b.box(ax,ay+.382,az,.343,.05,.462,0x593827,STEEL);
  b.box(ax+.054,ay+.438,az,.56,.061,.585,0x7a4c32,STEEL);
  print(parent,[ax-.19,ay+.353,az],-Math.PI*.5,.40,.106,'','厂 内 专 线','#64311f');
  const led=lights.length;
  lights.push({p:[ax-.275,ay+.128,az-.127],size:.041,col:0xff8442,gain:1.3});
  // A dry inspection landing opens on the left beyond the steam.
  const [x,y]=road(320);
  b.box(x-8.53,y-.36,-320,7.12,.72,26.16,0x4e5349,CEMENT,3.8);
  for(let j=0;j<26;j++){
    b.box(x-8.52,y+.008,-307.5-j,6.99,.03,.98,tint(0x474b43,.76+rnd()*.41),STEEL,1.88);
    b.box(x-8.52,y+.036,-307-j,7.01,.016,.032,0x282e28);
  }
  railings(b,[x-12.03,y,-307],[x-12.03,y,-333],18);
  for(const s of BALCONY)railings(b,[x-12.03,y,-s],[x-5.14,y,-s],6);
  for(const side of [-1,1]){
    b.box(x-7.5+1.22*side,y+.28,-311.2,.122,.55,.63,rail);
    b.box(x-7.5+1.22*side,y+.71,-311.48,.097,.58,.1,rail);
  }
  for(let i=0;i<4;i++)b.box(x-7.5,y+.56,-311.44+i*.141,3.01,.074,.123,0x73543e,STEEL);
  for(let i=0;i<3;i++)b.box(x-7.5,y+.70+i*.141,-311.49,3.01,.102,.08,0x74553e,STEEL);
  const [hx,hy,hz]=siren;
  b.box(hx,hy-.61,hz,.36,1.12,.51,rail,SHUTTER,1.3);
  b.box(hx,hy-.15,hz,.74,.50,.92,0x5d675c,STEEL);
  b.box(hx+.379,hy-.16,hz,.026,.38,.76,0x262e29);
  b.bar([hx+.38,hy-.197,hz],[hx+.433,hy-.197,hz],.122,0x968c64,14,STEEL,true);
  const actuator=new Batch();
  actuator.bar([0,0,0],[.072,0,0],.088,0x9c3422,20,ENAMEL,true);
  const key=actuator.attach(parent,finish.solid,'Whistle · test key');
  key.position.set(hx+.429,hy-.197,hz);
  const alarm=lights.length;
  b.ball(hx+.416,hy-.201,hz+.225,.02,.022,.022,0x8a3725,ENAMEL);
  lights.push({p:[hx+.44,hy-.201,hz+.225],size:.022,col:0xff6e37,gain:1.54});
  print(parent,[hx+.398,hy-.001,hz],Math.PI*.5,.54,.112,'','试 鸣   06 : 19');
  for(const v of [-1,1]){
    b.bar([hx-.4,hy-.89,hz+v*.56],[hx-.4,hy+3.35,hz+v*.56],.087,rail,9,STEEL);
    b.vessel(hx-.4,hz+v*.56,[[hy+3.21,.094],[hy+3.28,.29],[hy+3.38,.287],[hy+3.61,.067]],0x53534a);
    b.ball(hx-.4,hy+3.18,hz+v*.56,.162,.116,.157,0xffc674,LIT);
    lights.push({p:[hx-.4,hy+3.13,hz+v*.56],size:.55,col:0xffce81});
  }
  // A counterweighted barrier admits the cars into the dark exchange hall.
  b.box(x-3.29,y+2.69,-335.28,4.64,5.49,.58,0x42493e,CEMENT);
  b.box(x+2.35,y+2.6,-364,6.7,5.2,.64,0x252c29,SHUTTER);
  for(const i of [-1,1])b.box(x+2.14+i*3.23,y+2.6,-348,.29,5.24,33.15,rail,CEMENT);
  b.box(x+2.11,y+5.17,-348,6.74,.34,33.15,0x2f342e,STEEL);
  b.box(x-.26,y+.64,-331.56,.51,1.27,.48,0x745638,STEEL);
  b.box(x-.26,y+1.225,-331.56,.56,.162,.53,0x363830,STEEL);
  b.bar([x-.26,y+1.02,-331.56],[x-.26,y+1.02,-331.10],.163,0x2f3831,14,STEEL,true);
  b.box(x+4.47,y+.52,-331.14,.138,1.06,.16,0x70503a);
  print(parent,[x-.26,y+.645,-331.313],0,.43,.316,'','禁 行','#702b20');
  const bars=new Batch();
  for(let i=0;i<12;i++)bars.box(.399*i,.0,.0,.403,.16,.115,i%2?0xb19d71:0x262b28,STEEL);
  bars.box(-.203,0,0,.51,.26,.152,0x414641);
  const boom=bars.attach(parent,finish.solid,'Counterweight · arrival gate');
  boom.position.set(x-.26,y+1.02,-331.19);
  b.box(x+2.15,y+4.93,-331.42,7.84,.72,.47,0x323732);
  print(parent,[x+2.15,y+4.92,-331.163],0,3.72,.57,'','北 站   ·   换 热 车 间');
  print(parent,[x-3.31,y+2.38,-334.95],0,1.87,1.19,'19','蒸 汽 检 修 台');
  for(let j=0;j<3;j++){
    b.box(x+2.06,y+4.94,-333-j*4,2.23,.08,.24,0xdcc399,LIT);
    lights.push({p:[x+2.06,y+4.82,-333-j*4],size:.55,col:0xffbb68});
  }
  b.attach(parent,finish.solid,'Switchboard, emergency phone and gauge landing');
  const beacons=addLights(parent,lights,finish.lights,'Wet red lenses and sodium lamps');
  beacons.renderOrder=10;
  const diameters=beacons.geometry.getAttribute('size');
  function update(cars:CarSignal[],callAge=100,hornAge=100){
    let open=0;
    for(const car of cars)open=Math.max(open,smooth(315,326,car.s)*smooth(342,335.5,car.s));
    boom.rotation.z=open*1.285;
    const lift=smooth(.02,.27,callAge)*smooth(3.08,2.7,callAge);
    receiver.rotation.z=-.33*lift;
    receiver.position.set(ax-.303-.054*lift,ay+.019*lift,az+.123);
    key.position.x=hx+.429-.042*smooth(0,.094,hornAge)*smooth(.46,.21,hornAge);
    if(callAge<3.3||hornAge<4.6||diameters.getX(led)>.042||diameters.getX(alarm)>.023){
      diameters.setX(led,.041+lift*(.058+.047*Math.sin(9.3*callAge)**2));
      diameters.setX(alarm,.022+.142*(smooth(0,.09,hornAge)*smooth(2.02,1.56,hornAge)+.47*smooth(2.2,2.43,hornAge)*smooth(4.41,3.8,hornAge)));
      diameters.needsUpdate=true;
    }
  }
  return {markers,update};
}
