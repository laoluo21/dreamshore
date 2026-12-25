import * as THREE from 'three';
import type { ThemeRoom } from './room-kit.ts';
import { Paint, Sparks, glowMap, sequence, TAU, texture, type Point } from './online-art.ts';
import { createPixelStage } from './pixel-stage.ts';
import { cabinet, drinks, pendant, vintageBottle } from './velvet-cabinet.ts';
import { velvetHost } from './velvet-host.ts';

const amber='#dd8024', gold='#ffc350', mahogany='#7e2f0b', umber='#3f100b';
const chairs=[-2.523,-.143,.971,2.057];
const cz=.212;
type Solid=(x:number,z:number,w:number,d:number)=>void;

function throwShadow(p:Paint,x:number,y:number,z:number,w:number,d:number){
  for(let i=0;i<16;i++){
    const a=TAU*i/16,b=TAU*(i+1)/16;
    p.quad([x,y,z],[x+w*Math.cos(a),y,z+d*Math.sin(a)],[x+w*Math.cos(b),y,z+d*Math.sin(b)],[x,y,z],'#1c060e','#400a10','#420b12','#1c060e');
  }
}

function barStool(scene:THREE.Scene,p:Paint,x:number){
  const chair=new Paint();
  throwShadow(p,x,.011,cz,.418,.348);
  const z=cz,wood='#81350f',rim='#411207';
  for(const s of [-1,1]){
    const top=x+s*.238,foot=x+s*.285;
    for(const k of [-1,1]){
      const zz=z+k*.206;
      chair.rod([foot,.025,zz+k*.043],[top,.757,zz],.044,wood,8);
      chair.rod([foot-.014,.056,zz+.041+k*.043],[top-.014,.704,zz+.042],.009,'#ce5a14');
      chair.ball(foot,.04,zz+k*.043,.047,.032,.05,'#53170b');
      chair.rod([foot,.254,zz+k*.026],[top,.24,z-k*.248],.029,wood);
    }
    chair.rod([top,.735,z+.191],[x+s*.264,1.378,z+.293],.044,wood,10);
    chair.rod([top-.013,.77,z+.233],[x+s*.264-.013,1.368,z+.334],.009,'#bd581a');
  }
  for(const k of [-1,1])chair.rod([x-.265,.242,z+k*.235],[x+.265,.242,z+k*.235],.03,wood);
  chair.box(x,.702,z,.62,.092,.572,rim,wood);
  chair.box(x,.747,z,.65,.075,.591,wood,'#b25518',rim);
  chair.box(x,.801,z,.586,.052,.53,'#ac400e','#dc7415',wood);
  chair.box(x,1.09,z+.233,.466,.431,.086,rim);
  chair.box(x,1.087,z+.254,.42,.38,.065,'#c7630e','#f6a432',wood,'#a7400c');
  chair.box(x,1.09,z+.29,.397,.346,.01,'#e9891d','#f4b74a',wood,'#a8440a');
  for(let j=0;j<6;j++)for(let i=0;i<6;i++){
    const a=x+(j-2.5)*.063,b=.952+i*.054;
    chair.quad([a-.027,b,.296+z],[a,b+.027,.296+z],[a+.027,b,.296+z],[a,b-.027,.296+z],(i+j)%2?'#d77415':'#bc5911');
    chair.box(a,b,.299+z,.007,.01,0,'#f4a330');
  }
  for(const [w,y,d,h,c] of [[.622,1.317,.157,.045,rim],[.696,1.365,.186,.064,wood],[.722,1.406,.173,.032,'#a6440a'],[.592,1.431,.114,.029,amber]] as const){
    chair.box(x,y,z+.278,w,h,d,c,y>1.4?'#f1962f':'#c06013',rim);
  }
  for(const s of [-1,1]){
    chair.rod([x+s*.274,1.349,z+.373],[x+s*.322,1.415,z+.359],.014,amber);
    chair.rod([x+s*.342,1.407,z+.335],[x+s*.298,1.311,z+.344],.031,rim);
  }
  chair.box(x,1.353,z+.373,.557,.018,.007,'#cc6318');
  chair.finish(scene,'菱纹高脚椅');
}

function bar(scene:THREE.Scene,p:Paint,lamps:Sparks,flares:Sparks,solid:Solid){
  const x=0,z=-.975;
  solid(x,z,11.24,1.084);
  p.box(0,.558,z,11.1,1.116,.898,'#5c1116','#a0360c','#3a070d','#300409');
  p.box(0,.044,z,11.16,.084,.971,'#250009');
  p.box(0,1.048,z,11.188,.08,1.027,'#47100b');
  p.box(0,1.109,z,11.247,.112,1.086,'#aa4e0b','#e38c1e','#8f3509','#742005');
  p.box(0,1.155,z,11.254,.035,1.093,'#ffba38','#ffdb6a','#964412');
  const rng=sequence(7381);
  for(let i=0;i<48;i++){
    const xx=(i-23.5)*.23,front=z+.469;
    const shade=i%2?'#e4d5ad':'#927852',edge=i%2?'#8b7767':'#453c2e';
    for(let j=0;j<5;j++){
      const w=.115-j*.017,y=1.017-j*.028,tip=.465+j*.077;
      p.quad([xx-w,y,front+j*.002],[xx+w,y,front+j*.002],[xx,tip,front+j*.002],[xx,tip,front+j*.002],j%2?edge:shade);
    }
    p.box(xx,1.024,front,.227,.022,0,'#eed899');
  }
  for(const x of [-3.45,-1.656,.431,2.622,3.327]){
    p.turn(x,-.759,[[1.174,0,umber],[1.175,.103,umber],[1.19,.099,mahogany],[1.207,.074,amber],[1.224,.064,'#ffd32d'],[1.331,.083,'#fff778'],[1.371,.084,'#ffffbf'],[1.372,0,'#fffad5']],10);
    p.ball(x,1.373,-.75,.024,.048,.021,'#fffdf5');
    lamps.add(x,1.343,-.66,.709,.744,'#ffb11b',.86);
    lamps.add(x,1.359,-.646,.384,.384,'#fff592',1.18,rng()*7);
    for(let i=0;i<8;i++){
      const w=.081-rng()*.041;
      p.box(x+rng()*.04-.02,1.174,-.655+i*.027,w,.001,.02,i%3?'#ffbe48':'#facc60');
    }
  }
  for(const x of chairs){barStool(scene,p,x);solid(x,cz,.652,.636);}
  const towel=new Paint();
  towel.box(-1.021,1.228,-1.132,.401,.105,.192,'#fbf7ea','#fffcf8','#bcbfd4','#bec5d2');
  for(const d of [-.16,-.14])towel.box(-1.021+d,1.236,-1.031,.012,.089,.01,'#8b3232');
  towel.finish(scene,'折好的白方巾');
  drinks(p,1.741,1.174,-.575);drinks(p,2.101,1.174,-.794,true);
  flares.add(1.807,1.586,-.533,.36,.41,'#fff5c2',.75,1.27);
  flares.add(-2.073,1.197,-.47,.481,.508,'#ffdbad',.97,3.21);
  flares.add(.789,.884,.523,.541,.539,'#ffdebe',.97,6.14);
  flares.add(-1.958,.21,.122,.453,.48,'#ffdebe',.99,4.81);
  flares.add(-3.804,2.763,-.819,.482,.525,'#ffdac2',1.04,4.6);
  flares.add(.605,3.238,-2.117,.594,.587,'#ffebc6',1.02,6.09);
  flares.add(3.591,3.471,-1.21,.699,.692,'#fff6d2',1.02,2.11);
  // Fine smoked-gold lacquer grain and a warm reflected pool beneath the lamps.
  const counter=texture(720,72,c=>{
    c.fillStyle='#d88925';c.fillRect(0,0,720,72);
    for(let j=0;j<1840;j++){c.fillStyle=j%2?'#77130012':'#ffeea115';c.fillRect(rng()*720,rng()*72,3+rng()*41,1);}
    for(const x of [-3.45,-1.656,.431,2.622,3.327]){
      const cx=(.5+x/11.2)*720;
      const g=c.createRadialGradient(cx,52,0,cx,52,65);
      g.addColorStop(0,'#fff4c8');g.addColorStop(.199,'#ffb643');g.addColorStop(1,'#ffbf3200');
      c.fillStyle=g;c.fillRect(cx-65,0,130,72);
    }
  });
  const top=new THREE.Mesh(new THREE.PlaneGeometry(11.21,1.058),new THREE.MeshBasicMaterial({map:counter,toneMapped:false}));
  top.name='琥珀色抛光吧台';top.position.set(0,1.173,z);top.rotation.x=-Math.PI/2;scene.add(top);
}

function pottedPalm(scene:THREE.Scene,p:Paint,x:number,z:number,rng:()=>number){
  const tree=new Paint();
  throwShadow(p,x,.012,z,.45,.369);
  tree.turn(x,z,[[.004,.119,'#774039'],[.043,.166,'#ba8b6d'],[.064,.167,'#ffecc2'],[.087,.153,'#d9b795'],[.312,.221,'#fff5d9'],[.341,.224,'#c39c86'],[.366,.256,'#f8ebd3'],[.434,.253,'#fff2de'],[.444,.191,'#bd8d6a'],[.437,0,'#4b241f']],18);
  for(let j=0;j<15;j++){
    const a=TAU*j/15;tree.rod([x+.158*Math.cos(a),.093,z+.158*Math.sin(a)],[x+.211*Math.cos(a),.317,z+.211*Math.sin(a)],.009,'#d4af8f');
  }
  for(let i=0;i<12;i++){
    const a=i*2.392,b=.321*rng(),y=.814+rng()*.639;
    const stem:Point=[x+Math.cos(a)*b,y,z+Math.sin(a)*b];
    tree.rod([x,.39,z],stem,.019,'#68421b');
    for(let j=0;j<7;j++){
      const theta=a+j*2.43,dx=Math.cos(theta),dz=Math.sin(theta),h=y+(rng()-.5)*.306;
      const len=.236+rng()*.251,tone=rng();
      const l=tone>.73?'#30d625':tone>.41?'#1a9d11':'#137914',dark='#074912';
      let mid:Point=stem,L:Point=stem,R:Point=stem;
      for(let j=1;j<=6;j++){
        const t=j/6,w=.094*Math.sin(t*Math.PI);
        const m:Point=[stem[0]+dx*len*t,h+.169*Math.sin(t*Math.PI)-t*.198,stem[2]+dz*len*t];
        const left:Point=[m[0]-dz*w,m[1]-w*.57,m[2]+dx*w],right:Point=[m[0]+dz*w,m[1]-w*.72,m[2]-dx*w];
        tree.quad(mid,L,left,m,l,dark,dark,l);
        tree.quad(mid,R,right,m,tone>.66?'#a5ff28':'#38ce0e',l,dark,l);
        mid=m;L=left;R=right;
      }
    }
  }
  tree.finish(scene,'白瓷盆中的绿萝');
}

function iceChest(scene:THREE.Scene,p:Paint,flares:Sparks,solid:Solid){
  const rng=sequence(627);const x=-1.754,z=1.916;
  solid(x,z,1.751,.632);
  p.box(x,.286,z,1.71,.568,.571,'#8e380b','#451018','#762408','#601307');
  for(const y of [.041,.54,.625]){
    p.box(x,y,z,1.764,.062,.653,'#ac4607','#ec881c','#812907','#652814');
    p.box(x,y+.017,z+.329,1.76,.011,.005,'#d9670a');
  }
  for(let i=-2;i<=2;i++)p.box(x+i*.399,.31,z+.297,.041,.49,.029,'#a3420e','#fd8f1d','#6e2405');
  p.box(x,.59,z,1.625,.092,.479,'#ac5019','#5e2518');
  p.box(x,.654,z,1.666,.014,.544,'#9d5211','#402019');
  for(const side of [-1,1]){
    p.box(x+side*.842,.679,z,.037,.04,.56,'#8b300e','#e7912f');
    p.box(x,.673,z+side*.264,1.681,.035,.041,'#7c2508','#d37920');
  }
  const tray=new Paint(),water='#ceecf3';
  for(let i=0;i<12;i++){
    vintageBottle(tray,x-.701+i*.13,.629,z-.121+rng()*.09,.156+rng()*.15,Math.floor(rng()*10),1.04);
  }
  for(let i=0;i<101;i++){
    const a=x-.794+1.588*rng(),b=z-.151+rng()*.361,h=.646+rng()*.057;
    if(i%3)tray.ball(a,h,b,.021+rng()*.027,.045,.036,i%2?'#fff0e2':water,4);
    else tray.box(a,h+.043,b,.062,.047,.053,'#b1c9e1','#fffbf0','#7999ba');
  }
  for(let i=0;i<7;i++){
    const a=x-.64+i*.219;
    vintageBottle(tray,a,.586,z+.077,.19+rng()*.091,(i+5)%9);
  }
  for(let i=0;i<3;i++){
    const c=x-.383+i*.396;
    p.box(c,.291,z+.312,.269,.293,.014,i%2?'#42101d':'#55191d');
    p.box(c,.291,z+.321,.247,.265,.009,i===2?'#a6440d':'#291b28');
    if(i===2)p.ball(c,.291,z+.332,.105,.107,.011,'#ffe2ac');
    for(let k=0;k<5;k++){
      const a=k*TAU/5,b=a+.7;
      p.quad([c,.29,z+.352],[c+Math.sin(a)*.094,.29+Math.cos(a)*.094,z+.352],[c+Math.sin(b)*.038,.29+Math.cos(b)*.038,z+.352],[c+Math.sin(a+TAU/5)*.094,.29+Math.cos(a+TAU/5)*.094,z+.352],i===1?'#e1282e':i===2?'#439c34':gold);
    }
  }
  tray.finish(scene,'木桶冰槽与彩瓶');
  flares.add(x+.784,.196,z+.405,.264,.283,'#fffbe7',1.137,4.607);
  flares.add(x+.152,.734,z+.254,.3,.332,'#fcffe7',.921,1.91);
}

function salon(scene:THREE.Scene,p:Paint,solid:Solid,lamps:Sparks){
  const rng=sequence(163);
  const rug=texture(968,614,c=>{
    const g=c.createLinearGradient(0,0,0,614);
    for(const [s,col] of [[0,'#22101c'],[.28,'#320812'],[.416,'#4e0d18'],[.428,'#551717'],[.491,'#681d19'],[.60,'#763222'],[.9,'#410c12'],[1,'#380e18']] as const)g.addColorStop(s,col);
    c.fillStyle=g;c.fillRect(0,0,968,614);
    for(let i=0;i<102000;i++){
      c.fillStyle=i%3?'#ffc8900b':'#17091f38';c.fillRect(rng()*968,rng()*614,rng()>.64?2:1,1);
    }
    for(const [cx,cy] of [[93,287],[881,285],[282,521],[686,521]]){
      for(const r of [81,78,67,42]){
        c.strokeStyle='#cc7b383d';c.lineWidth=r===67?2:1;c.beginPath();c.arc(cx,cy,r,0,TAU);c.stroke();
      }
      for(let j=0;j<12;j++){
        c.save();c.translate(cx,cy);c.rotate(j*TAU/12);c.strokeStyle='#ffc95235';
        c.beginPath();c.moveTo(0,0);c.lineTo(10,38);c.lineTo(0,65);c.lineTo(-10,38);c.closePath();c.stroke();c.restore();
      }
    }
  });
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(15.4,9.65),new THREE.MeshBasicMaterial({map:rug,toneMapped:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,0,1.641);mesh.name='丝绒地毯';scene.add(mesh);
  p.box(0,4.47,1.66,15.5,.168,9.72,'#370818','#371220','#4e1123','#39111c');
  // The reflected ceiling plan comes into view on a portrait screen.
  const roseZ=1.676,ring=(y:number,r:number,w:number,c:string)=>{
    const at=(i:number):Point=>[r*Math.cos(i*TAU/64),y,roseZ+.77*r*Math.sin(i*TAU/64)];
    for(let i=0;i<64;i++)p.rod(at(i),at(i+1),w,c,5);
  };
  for(const side of [-1,1]){
    p.box(0,4.341,roseZ+side*3.235,14.76,.084,.189,'#803117',gold,mahogany,'#872b1a');
    p.box(0,4.286,roseZ+side*3.235,14.76,.029,.048,amber,gold,amber,'#db8131');
  }
  ring(4.329,2.88,.051,'#6c2519');ring(4.314,2.829,.019,'#e88738');
  ring(4.317,2.654,.025,'#ab4718');ring(4.311,1.312,.036,'#843016');
  ring(4.308,1.398,.013,'#eb8a29');
  for(let i=0;i<24;i++){
    const a=i*TAU/24;
    const at=(r:number,theta:number):Point=>[r*Math.cos(theta),4.302,roseZ+r*.77*Math.sin(theta)];
    const tip=at(2.571,a),base=at(1.463,a);
    for(const side of [-1,1]){
      const mid=at(1.92,a+side*.097);
      p.rod(base,mid,.011,'#bc5722');p.rod(mid,tip,.011,'#bc5722');
    }
    if(i%2===0){
      p.ball(tip[0],4.28,tip[2],.055,.047,.054,'#ffe084');
      lamps.add(tip[0],4.222,tip[2],.616,.583,'#ffad21',.67);
    }
  }
  p.turn(0,roseZ,[[3.867,0,'#ba6d20'],[3.907,.206,'#ffba38'],[3.928,.296,'#db7314'],[3.953,.32,'#ffeca9'],[4.115,.647,'#ffbc44'],[4.15,.719,'#8e2d12'],[4.19,.724,'#e5953b'],[4.22,.716,'#79220d'],[4.35,.53,'#7a1e13'],[4.356,0,'#d1873b']],24);
  lamps.add(0,3.905,roseZ,2.064,1.384,'#ffc55a',.579);
  p.box(0,4.056,6.225,2.35,.762,.169,'#59131a');
  for(const s of [-1,1]){
    const a=7.53*s;
    p.box(a,2.219,1.5,.143,4.5,9.386,'#791a25','#8d2736','#7a1d22');
    p.box(s*4.329,2.187,6.237,6.53,4.45,.18,'#611020','#90313a','#6c0f1c','#320819');
    for(const y of [.106,.826,.879,3.897,4.16]){
      const k=y===.826||y===4.16;
      p.box(s*4.338,y,6.067,6.475,k?.038:.102,.139,k?amber:mahogany);
      p.box(s*7.402,y,1.591,.131,k?.028:.099,9.157,mahogany,amber,k?amber:mahogany);
    }
    for(let k=0;k<5;k++){
      const zz=-1.874+1.802*k;
      p.box(a-s*.171,2.132,zz,.31,4.283,.18,mahogany,amber,'#842911');
      p.box(a-s*.33,2.132,zz,.019,4.283,.039,gold,gold,amber);
      if(k===0)continue;
      const y=2.334;
      p.box(a-s*.128,y,zz-.817,.113,1.733,1.132,amber,gold,'#c26c21');
      p.box(a-s*.219,y,zz-.817,.103,1.639,1.044,umber,umber,'#421321');
      for(let i=0;i<5;i++){
        const d=.414-i*.069;
        p.rod([a-s*.291,y+d*1.58,zz-.817],[a-s*.291,y,zz-.817+d],.014,i%2?amber:gold);
        p.rod([a-s*.291,y-d*1.58,zz-.817],[a-s*.291,y,zz-.817+d],.014,i%2?amber:gold);
        p.rod([a-s*.291,y+d*1.58,zz-.817],[a-s*.291,y,zz-.817-d],.014,i%2?amber:gold);
        p.rod([a-s*.291,y-d*1.58,zz-.817],[a-s*.291,y,zz-.817-d],.014,i%2?amber:gold);
      }
    }
    for(const xx of [2.52,5.617]){
      const x=xx*s;
      p.box(x,.259,5.46,2.459,.447,.922,'#5b0e19','#94212a','#3d0a12');
      p.box(x,.865,5.852,2.509,1.02,.275,'#a62224','#cd5a25','#4b111a','#79121f');
      for(let i=-2;i<=2;i++){
        p.box(x+i*.433,.529,5.38,.414,.176,.647,'#851823','#bc2d26','#550e17');
        for(let j=0;j<3;j++){
          p.ball(x+.427*i,.789+.198*j,5.702,.028,.026,.021,'#eb9938',6);
        }
      }
      for(const k of [-1,1])p.box(x+k*1.173,.641,5.442,.164,.436,.953,'#70231b','#c06423',umber);
      solid(x,5.469,2.49,.966);
      const zz=4.177;
      pendant(p,lamps,x,zz,4.36,2.74);
      p.turn(x,zz,[[.01,.268,umber],[.058,.232,amber],[.119,.091,mahogany],[.594,.051,amber],[.632,.479,umber],[.701,.502,mahogany],[.739,.49,gold],[.742,0,'#bb5a0f']],18);
      drinks(p,x-.18,.745,zz-.124,true);drinks(p,x+.151,.745,zz+.091);
      solid(x,zz,.887,.887);
      p.box(x,2.45,6.07,1.738,1.924,.12,'#a44616');
      p.box(x,2.45,5.995,1.64,1.821,.071,'#bf7d3f');
      p.box(x,2.45,5.937,1.54,1.718,.079,'#241022');
      for(let i=0;i<19;i++){
        const a=i*TAU/19;
        p.rod([x,2.407,5.878],[x+.658*Math.cos(a),2.407+.737*Math.sin(a),5.878],.011,amber);
      }
      p.ball(x,2.407,5.874,.409,.414,.016,'#e28c31',18);
      p.ball(x+.042,2.536,5.85,.338,.349,.014,'#411331',18);
      for(let i=0;i<25;i++)p.ball(x+(rng()-.5)*1.416,2.44+(rng()-.5)*1.58,5.817,.012,.022,.009,gold,5);
    }
  }
}

export function createVelvetRoom(scene:THREE.Scene):ThemeRoom {
  scene.userData.sceneryMode='geometry';scene.background=new THREE.Color('#371121');
  scene.add(new THREE.HemisphereLight('#ffcba2','#8e3539',2.2));
  const clock={value:0},stage=createPixelStage(scene,clock,{height:316,bloom:1.03});
  const rng=sequence(8295),p=new Paint(),lamps=new Sparks(),flares=new Sparks();
  const colliders:THREE.Box3[]=[];
  const solid:Solid=(x,z,w,d)=>{colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,-.2,z-d/2),new THREE.Vector3(x+w/2,3.8,z+d/2)));};
  cabinet(scene,lamps,flares);
  const host=velvetHost(scene,-1.073,-1.608);
  bar(scene,p,lamps,flares,solid);
  iceChest(scene,p,flares,solid);
  for(const s of [-1,1]){
    pottedPalm(scene,p,s*3.624,.046,rng);solid(s*3.624,.046,.669,.721);
    flares.add(s*3.498,1.16,.403,.414,.487,'#f7ffb4',.81,s+2.24);
    flares.add(s*4.413,2.44,-1.491,.748,.766,'#ffe3c4',.91,s+1.35);
    flares.add(s*3.608,.307,.517,.415,.475,'#ffe0d5',.937,s+7.872);
    pottedPalm(scene,p,s*6.465,-.064,rng);solid(s*6.465,-.064,.887,.931);
  }
  salon(scene,p,solid,lamps);
  p.finish(scene,'红丝绒沙龙 · 地脚线与镶金花饰');
  lamps.finish(scene,'蜜糖灯影',glowMap(),clock);
  flares.finish(scene,'丝缎星芒',glowMap(true),clock);
  const seats=chairs.map(x=>({position:new THREE.Vector3(x,1.634,cz-.139),
    yaw:THREE.MathUtils.clamp(Math.atan2(x+1.073,1.572),-.67,.67),pitch:.063,label:'坐到吧台前'}));
  host.update(.4);
  return {
    id:'velvet',name:'红丝绒酒吧',english:'THE VELVET BAR',time:'22:15',
    bounds:{minX:-7.001,maxX:7.001,minZ:-.101,maxZ:5.747},colliders,
    entry:{position:[0,1.7,4.55],pitch:-.153,yaw:0,fov:57.9},
    seat(point){
      let dist=1.218,best;
      for(const seat of seats){
        const d=Math.hypot(seat.position.x-point.x,cz-point.z);
        if(d<dist){best=seat;dist=d;}
      }
      return best;
    },
    update(t){clock.value=Math.floor(t*14)/14;host.update(clock.value+.38);},
    updateViewer(point){host.lookAt(point);}, ...stage
  };
}
