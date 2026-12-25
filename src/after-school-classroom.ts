import { bridge } from './after-school-link.ts';
import * as THREE from 'three';
import type { Footprint } from './after-school-street.ts';
import type { RoomSeat } from './room-kit.ts';

// The 1 July 2011 Xiaoxiang Morning Post report on the summer refit records
// movable desk/chair sets, curtains and a projector. The exact classroom,
// steelwork, stair layout and fittings below are an interpretation.
// All coordinates follow the existing metre grid of the north teaching block.
const bay=(93-.34)/25, split=(i:number)=>21.5+(i-12.5)*bay;
const roomL=split(10),roomR=split(13),galleryEnd=split(14);
const front=-104.5,inner=-106.66,north=-118.5;
const level=bridge.first;
const west=5.40,mid=7.91,east=10.27,turn=-112.83;
const stairFront=-107.55,run=.31,n=11,stairBack=stairFront-run*n,rise=level/(n*2);
const classDoor=13.29,teacherDoor=22.24,doorHalf=.665;
// A 2017 profile of headmaster Liang describes open shelves on each
// teaching floor. The west end of this landing, dimensions and books are inferred.
const library={back:mid+.083,z:-105.61,half:.645,depth:.315};
const pairs=[-108.91,-111.28,-113.65,-116.02];
const deskX=(row:number)=>14.31+row*.972;
const chairX=(row:number,seed:number)=>deskX(row)-.441-.041*Math.sin(seed*24.38);
const dais=[21.04,roomR,-115.48,-109.48] as const;
const seatZ=pairs[1]-.3375;
const seats:RoomSeat[]=Array.from({length:7},(_,row)=>{
  const x=chairX(row,row*8+2);
  return {
    position:new THREE.Vector3(x-.024,level+1.141,seatZ),
    keepsakePosition:new THREE.Vector3(deskX(row)+.151,level+.781,seatZ-.21),
    yaw:-Math.PI/2+Math.atan2(seatZ+112.435,23.254-x),pitch:-.154,
    label:'在课桌前坐一会儿',caption:'二楼教室 · 黑板上还留着最后一节课的板书'
  };
});
export function classroomSeat(p:THREE.Vector3):RoomSeat|undefined{
  if(p.z< -112.99||p.z>seatZ+.25||p.x<13.35||p.x>20.21)return;
  return seats[THREE.MathUtils.clamp(Math.round((p.x-(deskX(0)-.441))/.972),0,seats.length-1)];
}
export const classroomOpenings={
  entry:[west,mid],gallery:[mid,roomR],windows:[roomL,roomR]
} as const;
export const classroomWalk=[
  [6.66,-102.52],[6.66,-111.85],[9.07,-111.85],[9.07,-105.58],
  [classDoor,-105.58],[classDoor,-112.47],[20.71,-112.47]
] as const;
export function classroomHeight(x:number,z:number){
  if(x<west||x>galleryEnd||z>front||z<north)return 0;
  if(x<east&&z>=turn){
    if(z<=stairBack)return level*.5;
    const depth=Math.max(0,Math.min(n,(stairFront-z)/run));
    return x<mid?Math.ceil(depth-1e-8)*rise:level-Math.floor(depth+1e-8)*rise;
  }
  if(x>=roomL&&x<=roomR&&z<=inner){
    return level+(x>=dais[0]&&z>=dais[2]&&z<=dais[3]?.126:0);
  }
  return x>=mid&&z>=inner?level:0;
}
export function classroomHint(x:number,z:number){
  if(z>front||z<north||x<west||x>galleryEnd)return;
  if((x<east&&z<inner&&z>=turn)||(x<mid&&z>=inner))
    return '教学楼楼梯 · 在半层平台转身，沿扶手上二楼';
  if(z>=inner&&x<library.back+2.3)return '二楼外廊 · 楼梯口有个开放书架';
  if(z>=inner)return '二楼外廊 · 门开着，进去看看吧';
  if(x>=roomL&&x<=roomR)return '二楼教室 · 窗外就是操场';
}

// The entry and the return flight occupy separate horizontal strips. No
// two walkable storeys share an XZ point and a saved floor state is unnecessary.
export function classroomBlocks():Footprint[]{
  const blocks:Footprint[]=[
    [-25.12,west,north-.12,front+.12],[galleryEnd,68.12,north-.12,front+.12],
    [west,roomL,north-.12,turn],[east,roomL,turn,inner],
    [roomR,galleryEnd,north-.12,inner],[roomL,roomR,north-.12,north+.19],
    [mid-.07,mid+.07,stairBack,front+.12],[mid,bridge.entry[0],front-.145,front+.12],[bridge.entry[1],galleryEnd,front-.145,front+.12],
    [roomL,classDoor-doorHalf,inner-.08,inner+.08],
    [classDoor+doorHalf,teacherDoor-doorHalf,inner-.08,inner+.08],
    [teacherDoor+doorHalf,roomR,inner-.08,inner+.08],
    [classDoor-doorHalf-.05,classDoor-doorHalf+.06,inner-1.26,inner],
    [teacherDoor+doorHalf-.06,teacherDoor+doorHalf+.05,inner-1.26,inner],
    [21.48,22.33,-113.35,-111.37],
    [roomL+.06,roomL+.55,-117.88,-116.65],
    [24.26,25.73,inner,inner+.53],
    [mid,library.back+library.depth,library.z-library.half,library.z+library.half]
  ];
  for(const z of pairs)blocks.push([deskX(0)-.64,deskX(6)+.24,z-.678,z+.678]);
  return blocks;
}

type P=[number,number,number];
type Art=keyof typeof art;
const art={
  shelf:[1544,0,496,480],lesson:[0,0,1536,480],wallPaper:[0,488,1408,420],
  chalk:[1416,488,624,356],motto:[0,916,1344,120],
  plates:[1352,916,688,120],schedule:[0,1044,512,392],
  duty:[520,1044,472,392],room:[1000,1044,440,164],exit:[1448,1044,320,140],
  floor:[1776,1044,264,264],stairs:[1000,1216,556,176],clock:[1564,1320,320,320],
  sheet:[0,1444,384,492],poster:[392,1444,448,492],rule:[848,1444,412,492],
  wall:[0,1944,1312,94],fire:[1268,1444,280,300],guide:[1268,1752,768,276]
} as const;
const script='"Kaiti SC",STKaiti,KaiTi,"Songti SC",serif';
// Spare corner of the existing classroom atlas. All the spines, shelf
// labels and lending note share the blackboard's material and draw call.
const titles=[
  '朝花夕拾','背影','繁星','边城','呐喊','春水','野草','骆驼祥子',
  '故乡','子夜','湘行散记','城南旧事','茶馆','家','雷雨','春蚕',
  '论语','唐诗三百首','诗经','西游记','三国演义','红楼梦','聊斋志异','水浒传',
  '昆虫记','十万个为什么','地心游记','海底两万里','物理趣谈','神秘岛','宇宙的奥秘','时间简史',
  '简爱','童年','爱的教育','小王子','钢铁是怎样炼成的','汤姆索亚历险记','鲁滨逊漂流记','格林童话',
  '青年文摘','读者','少年文艺','科学画报','中学生','少年科学','作文通讯','英语角'
];
const bindings=['#cfbd91','#8d4533','#46695e','#bc9261','#ded6b1','#526b7a','#b8b19b','#925548','#69765b','#a78058','#364f65'];
const binding=(i:number)=>bindings[(i*7+Math.floor(i/5))%bindings.length];
function atlas(){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=c.height=2048;
  const g=c.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  function words(s:string,x:number,y:number,size:number,col:string,limit:number,align:CanvasTextAlign='center',heavy=false){
    g.textAlign=align;g.textBaseline='middle';g.font=(heavy?'bold ':'')+size+'px '+script;
    g.fillStyle=col;g.fillText(s,x,y,limit);
  }
  function line(p:number[][],color:string,size=3){
    g.lineWidth=size;g.strokeStyle=color;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
  let state=792;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const ivory='#eee8ce',lemon='#efe499',red='#a14235',ink='#334641',green='#246254';
  for(const key of Object.keys(art) as Art[]){
    const [x,y,w,h]=art[key];
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    rect(0,0,w,h,ivory);
    if(key==='shelf'){
      for(const [i,title] of titles.entries()){
        const u=(i%24)*20,v=Math.floor(i/24)*134,edge=bindings.indexOf(binding(i));
        const color=[1,2,5,7,8,10].includes(edge)?'#f8e9ba':'#303834';
        rect(u,v,20,134,binding(i));
        rect(u+2,v+6,16,1.8,color);rect(u+2,v+100,16,1,color);
        const step=Math.min(15.5,84/title.length);
        [...title].forEach((c,j)=>words(c,u+10,v+14+step*(j+.5),step-1,color,16));
        rect(u+1,v+108,18,17,i%5===0?'#e5ce8a':'#e2e5d7');
        rect(u+1,v+109,18,2,'#a84d43');
        words('0'+(i%7+1),u+10,v+118,9,'#38464a',16);
      }
      rect(0,270,496,96,green);g.lineWidth=2;g.strokeStyle=ivory;g.strokeRect(6,276,484,84);
      words('开 放 书 架',248,320,56,ivory,441,'center',true);
      rect(0,368,242,112,'#ebdfb5');
      words('自 主 借 阅',121,391,26,red,212,'center',true);
      words('爱惜书本，轻拿轻放',121,426,21,ink,218);
      words('读完请放回原处',121,456,21,ink,218);
      for(let i=0;i<4;i++){
        const u=247+(i%2)*124,v=369+Math.floor(i/2)*55;
        rect(u,v,122,52,'#e2dbb9');
        words(['文 学','经 典','科 普','期 刊'][i],u+61,v+27,34,ink,106);
      }
    }else if(key==='lesson'||key==='wallPaper'||key==='chalk'){
      const dark=key==='lesson'?'#204339':key==='chalk'?'#264939':'#274a40';
      rect(0,0,w,h,dark);
      for(let j=0;j<138;j++){
        g.save();g.translate(rand()*w,rand()*h);g.rotate(rand()*.5-.25);
        rect(-95,0,30+rand()*235,4+rand()*19,j%2?'#d4debf0c':'#0d251b0c');g.restore();
      }
      for(let j=0;j<24000;j++)rect(rand()*w,rand()*h,rand()*2.3+1,rand()*2,j%3?'#efe3c92c':'#12353545');
      if(key==='lesson'){
        words('一次函数的图象',324,63,53,ivory,500);
        line([[116,103],[530,104]],ivory,2.4);
        words('y = kx + b    ( k ≠ 0 )',84,164,50,lemon,500,'left');
        words('①  列表    ②  描点    ③  连线',78,253,34,ivory,515,'left');
        words('例   画出 y = 2x + 1 的图象。',78,333,33,ivory,508,'left');
        words('解：取两点 (0, 1)、(1, 3)。',78,399,32,ivory,521,'left');
        const white='#e9e8d6';
        for(let j=-3;j<=3;j++)line([[836+j*55,257],[836+j*55,266]],white,2);
        for(let j=-2;j<=3;j++)line([[830,264-j*55],[838,264-j*55]],white,2);
        line([[649,264],[1052,264],[1042,258],[1052,264],[1042,271]],white);
        line([[836,417],[836,54],[829,64],[836,54],[843,64]],white);
        line([[736,409],[914,53]],lemon,4.6);
        for(const [px,py] of [[836,209],[891,99]]){
          g.fillStyle='#ffe4a9';g.beginPath();g.arc(px,py,6.5,0,7);g.fill();
        }
        for(const [word,a,b] of [['x',1064,285],['y',811,59],['O',813,290],['(1, 3)',955,99],['(0, 1)',921,206]] as const)
          words(word,a,b,29,white,103);
        line([[1154,41],[1155,432]],'#b5c3a69c',2);
        words('今日作业',1343,83,42,lemon,240);
        ['数学　习题  2、4','语文　背诵古诗','英语　复习单词'].forEach((s,i)=>words(s,1209,171+i*65,31,white,273,'left'));
        words('值日生记得关窗',1348,405,32,'#d9b0a3',275);
      }else if(key==='wallPaper'){
        words('盛　夏　的　校　园',w/2,65,62,lemon,812);
        line([[55,120],[w-55,120]],'#a9d2d1');
        const notes=[['图书角','午自习，翻到哪一页，','就从哪一页开始。','记得把书放回原处。'],
          ['夏日来信','轻轻推开窗，','操场的风吹进来，','一下子翻了两页书。'],
          ['好书推荐','《朝花夕拾》　鲁迅','《背影》　朱自清','《繁星》　冰心']];
        for(const [i,[title,...lines]] of notes.entries()){
          const x=243+i*454;
          words(title,x,173,38,'#edd2b0',331);
          lines.forEach((s,j)=>words(s,x,238+49*j,28,'#e2e5cf',364));
          if(i<2)line([[x+221,151],[x+221,381]],'#a9d2d1',2);
        }
        for(let j=0;j<19;j++){
          g.fillStyle=j%2?'#bdce87':'#83afa0';g.beginPath();g.ellipse(j*12,119-j*4,19,7,j%2?.7:-.7,0,7);g.fill();
        }
      }else{
        words('失物招领',w/2,59,49,lemon,w-80);
        ['操场边捡到一串钥匙，','上面系着一根红绳。','请失主到值班室认领。'].forEach((s,i)=>words(s,w/2,142+i*67,39,ivory,w-58));
      }
    }else if(key==='schedule'||key==='duty'){
      const duty=key==='duty';
      words(duty?'值 日 表':'课 程 表',w/2,41,43,red,w*.8,'center',true);
      const count=duty?5:8,step=(h-88)/(count+1),dx=(w-30)/6;
      for(let i=0;i<7;i++)rect(15+i*dx,75,1.45,step*(count+1),ink);
      for(let i=0;i<count+2;i++)rect(15,75+i*step,w-30,1.45,ink);
      for(let i=0;i<6;i++)words(i===0?'':'一二三四五'[i-1],15+(i+.5)*dx,75+.5*step,22,red,dx-5);
      for(let i=0;i<count;i++){
        words(duty?['扫地','拖地','擦窗','讲台','黑板'][i]:String(i+1),15+.5*dx,75+(i+1.5)*step,20,ink,dx-9);
        for(let k=1;k<6;k++){
          const subjects=['语文','数学','英语','物理','地理','历史','生物','体育','美术','音乐','政治'];
          const s=duty?'第'+((i+k-1)%5+1)+'组':subjects[(i*3+k*7)%subjects.length];
          words(s,15+(k+.5)*dx,75+(i+1.5)*step,20,ink,dx-7);
        }
      }
    }else if(key==='sheet'){
      rect(0,0,w,h,'#e3d9ba');words('练　习　本',w/2,92,50,'#415963',w-80,'center',true);
      for(let i=0;i<3;i++){
        words(['学 校','班 级','姓 名'][i],47,282+i*53,21,'#3d5d64',87,'left');
        rect(112,295+i*53,203,1.9,'#4f6768');
      }
    }else if(key==='poster'||key==='rule'){
      const a=key==='poster';
      rect(0,0,w,h,a?'#c8ddcd':'#ece6cb');
      rect(10,12,w-20,7,a?green:red);
      words(a?'轻声慢步':'放学以后',w/2,77,56,a?green:red,w-54,'center',true);
      if(a){
        for(let i=0;i<6;i++){
          rect(60+i*52,336-i*30,54,17,green);rect(111+i*52,304-i*30,5,38,green);
        }
        line([[65,263],[351,98]],green,11);
        words('上下楼梯靠右行',w/2,h-65,38,ink,w-40);
      }else ['关闭电灯和电扇','关好门窗','带好随身物品','桌椅放整齐'].forEach((s,i)=>words(s,w/2,172+i*81,35,ink,w-61));
    }else if(key==='clock'){
      rect(0,0,w,h,'#3d4a49');g.translate(w/2,h/2);
      g.fillStyle='#ede9d9';g.beginPath();g.arc(0,0,146,0,7);g.fill();
      for(let i=0;i<60;i++){rect(-2,-141,i%5?2:6,i%5?7:16,ink);g.rotate(Math.PI/30);}
      for(const [fraction,len,weight,col] of [[(5+46/60)/12,71,8,ink],[46/60,108,5,ink],[.33,119,2,red]] as const){
        g.save();g.rotate(fraction*Math.PI*2);rect(-weight/2,-len,weight,len+16,col);g.restore();
      }
    }else{
      const placards={
        motto:['志　　诚　　仁　　爱',red,ivory],
        plates:['教　学　楼','#265661',ivory],
        room:['二楼　教室','#1f4f64',ivory],
        exit:['安全出口　↓','#166852',ivory],
        floor:['2 F','#2f5a61',ivory],
        stairs:['二楼教室　↑',green,ivory],
        wall:['上 下 楼 梯 靠 右 行',ivory,green],
        fire:['消火栓','#8d2a1e',ivory],
        guide:['←　楼梯　　教室　→',green,ivory]
      };
      const [s,bg,fg]=placards[key];rect(0,0,w,h,bg);
      g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(8,8,w-16,h-16);
      words(s,w/2,h*.53,Math.min(h*.69,w*.245),fg,w*.87,'center',true);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}

function tabletop(){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d')!;
  g.fillStyle='#f7f3ed';g.fillRect(0,0,256,256);
  let i=3775;const rand=()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<840;j++){
    const x=rand()*260,y=rand()*284-78;
    g.lineWidth=.34+rand()*1.82;g.strokeStyle=j%3?'#7d55301b':'#fff9e563';
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.sin(y*.075)*1.43,y+42,x+Math.sin(x)*1.35,y+19+rand()*71);g.stroke();
  }
  for(let j=0;j<38;j++){
    const x=rand()*219,y=rand()*234;
    g.strokeStyle='#5f49302c';g.lineWidth=.48;g.beginPath();g.moveTo(x,y);g.lineTo(x+rand()*16,y+rand()*21-10);g.stroke();
  }
  const edge=g.createLinearGradient(0,0,256,0);
  edge.addColorStop(0,'#57311870');edge.addColorStop(.016,'#ecdebc2e');edge.addColorStop(.974,'#ecdebc00');edge.addColorStop(1,'#57311860');
  g.fillStyle=edge;g.fillRect(0,0,256,256);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return map;
}

function furnitureShadow(){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d')!;
  const r=g.createRadialGradient(48,48,0,48,48,48);
  r.addColorStop(0,'#261e1cd8');r.addColorStop(.32,'#322b24aa');r.addColorStop(.73,'#312d2349');r.addColorStop(1,'#39322500');
  g.fillStyle=r;g.fillRect(0,0,96,96);return new THREE.CanvasTexture(c);
}

function chips(){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d')!;
  g.fillStyle='#a09d92';g.fillRect(0,0,512,512);
  let i=17939;const rand=()=>((i=Math.imul(i,1664525)+1013904223>>>0)/4294967296);
  for(let j=0;j<33000;j++){
    const x=rand()*512,y=rand()*512,s=rand()*1.63+.52;
    g.fillStyle=['#e5e1c449','#dce0d947','#6b706b46','#3e48562b','#74655b45'][j%5];
    g.beginPath();g.moveTo(x,y);g.lineTo(x+s,y-.56*s);g.lineTo(x+s*1.6,y+s);g.lineTo(x,y+s*1.45);g.fill();
  }
  for(let j=0;j<2;j++){
    g.fillStyle='#776e58';g.fillRect(0,j*256,512,1.24);g.fillRect(j*256,0,1.24,512);
    g.fillStyle='#d4c9a4';g.fillRect(0,j*256+1.24,512,.6);g.fillRect(j*256+1.24,0,.6,512);
  }
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.colorSpace=THREE.SRGBColorSpace;return t;
}

export function buildClassroom(parent:THREE.Group){
  const group=new THREE.Group();group.name='稻田 · 连廊尽头的楼梯与二楼教室';parent.add(group);
  const wall='#dfdfd3',jade='#829e91',rail='#764632',stone='#8c918c',metal='#657474',light='#e9e5d6',dark='#364449';
  const teak='#9b6848',rim='#b5c1be',sash='#8c9f9c';
  const F=level,H=7.06,roomCenter=(roomL+roomR)/2,boardZ=-112.435;
  type Part={m:THREE.Matrix4,c:THREE.Color};
  const parts:Part[]=[],joinery:Part[]=[],helper=new THREE.Object3D();
  const timber=new Set(['#ba8c58','#c1986b','#b98555','#bd9467',teak,'#946444','#b4855c','#a5724e','#815f46']);
  const save=(color:string)=>{helper.updateMatrix();(timber.has(color)?joinery:parts).push({m:helper.matrix.clone(),c:new THREE.Color(color)});};
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,yaw=0,pitch=0,roll=0)=>{
    helper.position.set(x,y,z);helper.rotation.set(pitch,yaw,roll,'YXZ');helper.scale.set(w,h,d);save(color);
  };
  function bar(a:P,b:P,w:number,d:number,color:string){
    const ax=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    helper.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    helper.scale.set(w,ax.length()+.004,d);helper.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),ax.normalize());save(color);
  }
  const printed=new THREE.MeshStandardMaterial({map:atlas(),roughness:.83});
  const terrazzo=new THREE.MeshStandardMaterial({map:chips(),roughness:.57});
  const glass=new THREE.MeshStandardMaterial({color:'#8caeb1',transparent:true,opacity:.115,depthWrite:false,roughness:.23,side:THREE.DoubleSide});
  function plane(x:number,y:number,z:number,w:number,h:number,m:THREE.Material,angle=0,tilt=0,roll=0){
    const geo=new THREE.PlaneGeometry(w,h),mesh=new THREE.Mesh(geo,m);
    mesh.position.set(x,y,z);mesh.rotation.set(tilt,angle,roll,'YXZ');mesh.receiveShadow=true;group.add(mesh);
    return geo.attributes.uv;
  }
  function sign(id:Art,x:number,y:number,z:number,w:number,h:number,angle=0,tilt=0){
    const uv=plane(x,y,z,w,h,printed,angle,tilt),[l,t,sw,sh]=art[id];
    for(let i=0;i<uv.count;i++)uv.setXY(i,(l+1+(sw-2)*uv.getX(i))/2048,1-(t+1+(sh-2)*(1-uv.getY(i)))/2048);
  }
  function floor(x0:number,x1:number,z0:number,z1:number,y:number){
    const width=x1-x0,d=z1-z0;
    const uv=plane((x0+x1)/2,y+.003,(z0+z1)/2,width,d,terrazzo,0,-Math.PI/2);
    for(let i=0;i<uv.count;i++)uv.setXY(i,(x0+uv.getX(i)*width)/2.6,(-z1+uv.getY(i)*d)/2.6);
  }
  const halfPi=Math.PI/2;
  function pipe(x:number,y:number,z:number,r:number,h:number,color:string,angle=0){
    // A shared, octagonal drum between the fan stem and its blades.
    for(let i=0;i<4;i++)box(x,y,z,r*1.85,h,r*.77,color,i*Math.PI/4+angle);
  }
  function stripLight(x:number,y:number,z:number,angle=0){
    box(x,y,z,1.27,.074,.194,'#c6c5b9',angle);
    for(const s of [-1,1]){
      box(x+s*Math.sin(angle)*.054,y-.058,z+s*Math.cos(angle)*.054,1.16,.043,.043,'#fffbe1',angle);
      box(x+s*Math.cos(angle)*.59,y-.049,z-s*Math.sin(angle)*.59,.042,.064,.176,stone,angle);
    }
  }

  const contacts:THREE.Matrix4[]=[];
  function ao(x:number,y:number,z:number,w:number,d:number){
    helper.position.set(x,y+.008,z);helper.rotation.set(0,0,0);helper.scale.set(w,1,d);helper.updateMatrix();
    contacts.push(helper.matrix.clone());
  }

  // Door under the covered walk. Open leaves fold back inside the jambs.
  const cx=(west+mid)/2;
  box(cx,3.116,front-.042,mid-west+.06,.79,.195,wall);
  box(cx,2.738,front+.037,mid-west+.19,.13,.263,sash);
  for(const x of [west,mid]){
    box(x,1.385,front+.018,.129,2.77,.234,sash);
    box(x+(x<cx?.10:-.10),1.36,front-.62,.051,2.72,1.237,sash);
    box(x+(x<cx?.133:-.133),1.414,front-.61,.018,1.97,1.13,'#3e5a5b');
    box(x+(x<cx?.16:-.16),1.084,front-.98,.044,.34,.038,'#c1ac89');
    box(x+(x<cx?.152:-.152),1.28,front-.60,.015,.069,1.108,teak);
  }
  sign('plates',cx,3.058,front+.067,1.34,.319);
  sign('exit',cx,2.935,front-.16,.802,.293,Math.PI);
  // Lower approach, a half landing and a second flight running back towards
  // the courtyard. Individual terrazzo treads follow the same profile as feet.
  box(cx,-.094,(front+stairFront)/2,mid-west,.188,front-stairFront,stone);
  floor(west,mid,stairFront,front,0);
  const span=east-west;
  // The closed triangular soffits beneath the two flights also block the
  // view into the unoccupied ground floor from the foot of the stair.
  box(7.844,F/4,(turn+stairBack)/2,span,F/2-.18,stairBack-turn,stone);
  for(const [u,v,firstY,lastY] of [[west,mid,0,F/2],[mid,east,F,F/2]]){
    const a=stairFront,b=stairBack;
    for(let j=0;j<n;j++){
      const y=firstY+(lastY-firstY)*(j+.5)/n;
      box((u+v)/2,y/2-.084,a+(b-a)*(j+.5)/n,v-u-.028,y+.015,run+.003,stone);
    }
  }
  box((east+west)/2,F/2-.11,(stairBack+turn)/2,span,.22,stairBack-turn,stone);
  floor(west,east,turn,stairBack,F/2);
  for(const [i,x0,x1] of [[0,west,mid],[1,mid,east]]){
    const direction=i===0?-1:1,start=i===0?stairFront:stairBack;
    const width=x1-x0,x=(x0+x1)/2;
    for(let k=0;k<n;k++){
      const y=F*.5*i+rise*(k+1),z=start+direction*run*(k+.5),nose=start+direction*run*k;
      box(x,y-.122,z,width,.242,run+.003,'#92958e');
      floor(x0,x1,z-run/2,z+run/2,y);
      box(x,y-.016,nose-direction*.004,width,.035,.03,'#c8beaa');
      for(const offset of [.033,.063])box(x,y+.004,nose+direction*offset,width-.03,.004,.017,'#545f58');
    }
    for(const u of [x0+.086,x1-.086]){
      for(let j=0;j<=n;j++){
        const y=F*.5*i+rise*j,z=start+direction*run*j;
        box(u,y+.473,z,.029,.957,.028,metal);
      }
      for(const h of [.26,.895,.967])bar([u,F*.5*i+h,start],[u,F*.5*(i+1)+h,start+direction*n*run],h>.92?.076:.032,h>.92?.071:.036,h>.92?rail:metal);
    }
  }
  // Rebated two-tone stairwell walls, half-landing window and enamel notices.
  for(const [x,s] of [[west,-1],[east,1]]){
    const stop=s<0?front:inner;
    box(x+s*.089,H/2,(turn+stop)/2,.178,H,stop-turn,wall);
    box(x-s*.01,F*.5,(turn+stop)/2,.025,F,stop-turn,jade);
    box(x-s*.02,F+.027,(turn+stop)/2,.032,.056,stop-turn,metal);
  }
  // Close the inner back of the original window bay beside the landing.
  box((west+mid)/2,F+1.66,inner-.17,mid-west+.08,3.33,.157,wall);
  box((west+mid)/2,F+.532,inner-.254,mid-west+.08,1.096,.024,jade);
  box((west+mid)/2,F+1.538,inner-.26,1.586,.956,.04,metal);
  box(mid-.014,F+1.61,inner-.123,.155,3.25,.368,wall);
  sign('chalk',(west+mid)/2,F+1.538,inner-.286,1.491,.855,Math.PI);
  box(mid,1.739,(front+stairFront)/2,.138,3.48,front-stairFront,jade);
  box(mid,F+.548,(stairFront+inner)/2,.145,1.10,inner-stairFront,wall);
  box(mid,F+1.119,(stairFront+inner)/2,.166,.058,inner-stairFront,rail);
  box((east+west)/2,H-.089,(turn+inner)/2,span,.178,inner-turn,wall);
  box((east+west)/2,H/2,turn-.086,span,H,.172,wall);
  box((east+west)/2,F*.25+.579,turn+.012,span,F*.5+1.16,.024,jade);
  box((east+west)/2,F*.5+1.168,turn+.023,span,.056,.042,metal);
  box(7.08,3.985,turn+.053,2.495,1.849,.114,sash);
  for(let i=0;i<4;i++){
    const x=6.173+i*.604;
    box(x,3.982,turn+.119,.55,1.75,.032,i%2?'#8caaad':'#95aca9');
    for(let j=0;j<6;j++)box(x,3.296+j*.278,turn+.139,.541,.009,.016,'#bac4bd');
  }
  box(7.08,3.014,turn+.13,2.73,.10,.297,'#b5b0a1');
  sign('poster',9.304,3.667,turn+.037,.785,.88);
  sign('stairs',cx,2.492,turn+.033,1.464,.445);
  sign('floor',east-.008,F+1.636,-107.65,.558,.558,-halfPi);
  sign('wall',west+.028,1.861,-106.04,2.30,.251,halfPi);
  stripLight(cx,3.323,-105.582);stripLight(7.78,H-.226,-111.189);
  // Landing slab meets the upper arcade, whose original parapet and canopy
  // are retained. The western end has a fixed grille behind the bookcase.
  box((east+mid)/2,F-.118,(stairFront+inner)/2,east-mid,.236,inner-stairFront,stone);
  floor(mid,east,stairFront,inner,F);
  floor(mid,galleryEnd,inner,front-.143,F);
  floor(bridge.entry[0],bridge.entry[1],front-.143,front,F);
  for(const x of [mid,galleryEnd]){
    for(const y of [F+.12,F+.726,F+1.296,F+2.304,F+3.112])box(x,y,-105.58,.077,.064,2.16,'#527269');
    for(let j=0;j<=15;j++)box(x,F+1.654,front-j*.144,.03,3.285,.033,'#647c73');
    if(x===galleryEnd)box(x,F+1.395,-105.535,.113,.248,.113,'#aa9571');
  }
  box((roomL+east)/2,F+1.668,inner,roomL-east,3.336,.188,wall);
  box((roomL+east)/2,F+.576,inner+.105,roomL-east,1.135,.031,jade);
  box(11.232,F+1.04,inner+.141,.824,1.298,.097,'#a44b3b');
  box(11.232,F+1.04,inner+.197,.703,1.162,.024,'#632e27');
  sign('fire',11.232,F+1.28,inner+.211,.584,.356);
  box(11.508,F+.944,inner+.232,.032,.227,.038,rim);
  sign('guide',11.23,F+2.16,inner+.101,1.426,.474);
  // The recessed shelves face east. Local u runs left to right on the case,
  // d points into the corridor. Stay well behind the return flight's handrail.
  {
    const {back,z,half,depth}=library;
    const wood='#946444',edge='#b4855c',ink='#424c4b';
    const plank=(u:number,y:number,d:number,w:number,h:number,l:number,color:string,angle=0)=>
      box(back+d,F+y,z-u,w,h,l,color,halfPi,0,angle);
    function print(u:number,y:number,d:number,w:number,h:number,l:number,t:number,sw:number,sh:number,angle=0){
      const uv=plane(back+d,F+y,z-u,w,h,printed,halfPi,0,angle);
      for(let i=0;i<4;i++)uv.setXY(i,(art.shelf[0]+l+1+(sw-2)*uv.getX(i))/2048,1-(t+1+(sh-2)*(1-uv.getY(i)))/2048);
    }
    const base=.128,pitch=.309,top=base+5*pitch;
    plank(0,top/2,.023,half*2,top,.031,'#563d2c');
    plank(0,.057,.151,1.239,.111,.232,'#654333');
    for(const u of [-half+.016,0,half-.016]){
      plank(u,top/2,depth/2,.032,top,depth,wood);
      plank(u,top/2,depth,.029,top,.007,edge);
    }
    for(let j=0;j<=5;j++){
      const y=base+j*pitch;
      plank(0,y-.014,.162,half*2,.028,.305,wood);
      plank(0,y-.016,depth,.012+half*2,.031,.009,edge);
      if(j<5)plank(0,y+.012,.049,1.211,.024,.038,'#432f24');
    }
    plank(0,top+.03,.16,1.325,.057,.337,teak);
    plank(0,top+.024,.33,.727,.149,.018,'#6a4c31');
    print(0,top+.024,.341,.704,.136,0,270,496,96);
    for(const u of [-.327,.327])plank(u,top+.024,.344,.009,.009,.005,'#bba47a');
    ao(back+.19,F,z,.94,1.88);
    // Place each book on its lowest corner. Irregular gaps, leaning books and
    // stacks of returned copies keep the edges and page blocks visible up close.
    let q=4541;
    const rand=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296);
    // Exposed varnish along the lip, and little dark screws at the uprights.
    for(let j=0;j<=5;j++){
      for(const u of [-.623,0,.623])plank(u,base+j*pitch-.016,.32,.007,.007,.004,'#654333');
      for(let i=0;i<7;i++)plank(rand()*1.2-.6,base+j*pitch-.005,.32,.006+rand()*.055,.0026,.002,'#d6b48a');
    }
    function book(i:number,u:number,y:number,w:number,h:number,angle=0){
      const out=.253+rand()*.039,thick=.135+rand()*.033;
      const tall=h*Math.abs(Math.cos(angle))+w*Math.abs(Math.sin(angle));
      const v=y+tall*.5+.0006;
      plank(u,v,out-thick*.5,w,h,thick,binding(i),angle);
      print(u,v,out+.0008,w,h,20*(i%24),134*Math.floor(i/24),20,134,angle);
      if(angle===0)plank(u,v,out-thick*.5,w-.004,h+.001,thick-.011,'#ccbda1');
      if(angle===0&&(i===2||i===24||i===14)){
        plank(u,v+h*.5+.011,out-.032,.003,.025,.021,'#bf5738');
      }
    }
    for(let row=0;row<5;row++)for(const s of [-1,1]){
      const y=base+row*pitch,side=s===1?1:0,cell=row*2+side;
      const left=side?.03:-.604;
      const topic=[5,5,3,4,2,2,0,4,1,0][cell];
      const stack=cell===1||cell===4||cell===8,notice=cell===9;
      const limit=left+(notice?.207:stack?.253:.482+rand()*.034);
      const index=(i:number)=>topic*8+((i*5+cell*3+Math.floor(i/8))%8);
      const nextBook=(i:number)=>i<8?index(i):[6,7,8,9].includes(cell)?(index(i)+8)%16:index(i);
      let u=left,id=0;
      while(u<limit-.04){
        const w=.019+rand()*.019,h=.172+rand()*.076;
        book(nextBook(id),u+w*.5,y,w,h);
        u+=w+.001+rand()*.003;id++;
      }
      if(!notice){
        if(cell===2||cell===7){
          plank(u+.008,y+.079,.17,.008,.157,.19,'#758a7e');
          plank(u+.037,y+.004,.17,.064,.007,.19,'#73807a');
        }else book(nextBook(id),u+.052,y,.029,.219,-.313);
      }
      if(stack){
        let v=y;
        for(let j=0;j<5+cell%3;j++){
          const w=.022+rand()*.012;
          book(nextBook(10+j),left+.459+rand()*.012,v,w,.176+rand()*.023,halfPi);
          v+=w+.001;
        }
      }
      if(cell===0||cell===2||cell===5||cell===6){
        const k=cell===0?3:cell===2?2:cell===5?1:0;
        plank(left+.273,y-.017,.324,.131,.051,.006,ink);
        print(left+.273,y-.017,.328,.119,.046,247+(k%2)*124,369+Math.floor(k/2)*55,122,52);
      }
    }
    const cardY=base+4*pitch+.145;
    plank(.421,cardY,.193,.355,.178,.016,'#745139');
    print(.421,cardY,.203,.336,.157,0,368,242,112);
    for(const u of [.28,.56])plank(u,cardY+.076,.205,.036,.014,.002,'#dbc78c',u<.4?.28:-.24);
    const padY=base+4*pitch;
    plank(.423,padY+.017,.186,.241,.034,.189,'#45645a');
    plank(.423,padY+.018,.188,.235,.026,.191,'#e1d5b7');
    plank(.419,padY+.039,.175,.173,.008,.009,'#bd7941',.005);
  }

  // A small glazed-tile janitor's sink in the last bay.
  for(const x of [24.31,25.66])box(x,F+.348,inner+.29,.108,.696,.535,wall);
  box(24.99,F+.255,inner+.296,1.326,.496,.539,'#c2c3b7');
  box(24.99,F+.59,inner+.546,1.45,.23,.077,'#d6d7c7');
  box(24.99,F+.479,inner+.267,1.235,.055,.429,stone);
  for(let i=0;i<9;i++)box(24.36+i*.154,F+.357,inner+.587,.008,.694,.01,'#929b90');
  for(const y of [.152,.303,.454,.606])box(24.99,F+y,inner+.586,1.44,.008,.01,'#929b90');
  for(const x of [24.662,25.307]){
    box(x,F+1.01,inner+.20,.043,.044,.374,metal);
    box(x,F+.962,inner+.375,.05,.108,.049,metal);
    box(x,F+1.085,inner+.179,.125,.028,.027,metal);
  }
  for(const [i,x] of [24.64,25.05].entries()){
    bar([x,F+.645,inner+.441],[x+.207-i*.451,F+2.128,inner+.168],.035,.036,teak);
    for(let j=0;j<14;j++)box(x-.113+j*.018,F+.623,inner+.407,.024,.212+Math.sin(j)*.056,.078,j%2?'#7e867c':'#a1a29b');
  }

  // Side-lit classroom. The north windows look straight onto the real track.
  const rw=roomR-roomL,rd=inner-north,cz=(inner+north)/2,roomH=H-F;
  box(roomCenter,F-.12,cz,rw,.24,rd,'#94998c');floor(roomL,roomR,north,inner,F);
  box(roomCenter,H-.059,cz,rw,.118,rd,'#eee9dc');
  for(const x of [roomL,roomR]){
    const s=x===roomL?1:-1;
    box(x-s*.084,F+roomH/2,cz,.166,roomH,rd,wall);
    box(x+s*.008,F+.545,cz,.021,1.095,rd,jade);
    box(x+s*.018,F+1.101,cz,.033,.051,rd,metal);
    box(x+s*.027,F+.08,cz,.044,.156,rd,'#727a73');
  }
  function windowBay(x0:number,x1:number,z:number,base:number,top:number){
    const w=x1-x0,x=(x0+x1)/2;
    box(x,F+base/2,z,w,base,.159,wall);
    box(x,F+top+(roomH-top)/2,z,w,roomH-top,.159,wall);
    const face=z<cz?1:-1;
    box(x,F+base/2,z+face*.088,w,base,.021,jade);
    box(x,F+base-.051,z+face*.106,w,.067,.031,metal);
    box(x,F+.063,z+face*.115,w,.126,.042,'#6d716d');
    const count=Math.max(1,Math.round(w/bay)),step=w/count;
    for(let i=0;i<count;i++){
      const u=x0+(i+.5)*step,l=step-.59,h=top-base;
      for(const side of [-1,1]){
        box(u+side*(step-.292)/2,F+(base+top)/2,z,.2925,h,.16,wall);
        box(u+side*(l+.02)/2,F+(base+top)/2,z,.066,h,.154,sash);
      }
      box(u,F+base-.033,z,l+.226,.081,.325,'#b6b2a3');
      for(const y of [base+.026,top-.446,top-.026])box(u,F+y,z,l,.054,.11,rim);
      for(const k of [-.25,0,.25])box(u+l*k,F+(base+top)/2,z,.042,h,.107,rim);
      for(const k of [-.375,-.125,.125,.375]){
        if(i===1&&k===-.125)continue;
        plane(u+l*k,F+(base+top)/2,z,l/4,h,glass);
        box(u+l*k,F+base+.582,z+.055,.039,.117,.031,metal);
      }
      // Ruffled cloth. Each vertical strip hangs from the same rod but the
      // gathers are not symmetric between the two sides of the window.
      const inside=face;
      box(u,F+top+.126,z+inside*.193,l+.425,.033,.035,metal);
      for(const s of [-1,1]){
        const sweep=.32+.17*((i+1+s+count)%3),knot=sweep*.49;
        for(let j=0;j<12;j++){
          const t=(j+.5)/12,fold=Math.sin(j*2.49+i),anchor=u+s*(l/2+.108);
          const endY=F+.502+.047*Math.sin(j*1.165),topY=F+top+.087;
          const knotY=F+1.257,topX=anchor-s*sweep*t,knotX=anchor-s*(knot*t+.038);
          const dist=z+inside*(.211+fold*.043);
          const color=fold>.35?'#c2c8ab':fold<-.34?'#859981':'#a7b69a';
          bar([topX,topY,dist],[knotX,knotY,dist],sweep/10,.061,color);
          bar([knotX,knotY,dist],[anchor-s*(sweep*.93*t),endY,dist+.037*inside],sweep/10,.066,color);
        }
        box(u+s*(l/2+.062-knot/2),F+1.257,z+inside*.214,knot+.086,.08,.168,'#697f6b');
      }
    }
  }
  windowBay(roomL,roomR,north+.068,.806,2.954);
  windowBay(classDoor+doorHalf,teacherDoor-doorHalf,inner,1.017,2.88);
  for(const [u,v] of [[roomL,classDoor-doorHalf],[teacherDoor+doorHalf,roomR]])
    box((u+v)/2,F+roomH/2,inner,v-u,roomH,.163,wall);
  for(const x of [classDoor,teacherDoor]){
    const left=x===classDoor?-1:1;
    const jamb=x+left*doorHalf;
    box(x,F+(roomH+2.66)/2,inner,2*doorHalf,roomH-2.66,.174,wall);
    for(const h of [2.256,2.686])box(x,F+h,inner,2*doorHalf+.122,.081,.237,'#627d75');
    for(const s of [-1,1])box(x+s*doorHalf,F+1.333,inner,.08,2.687,.244,'#617b72');
    box(x,F+2.457,inner,.04,.383,.12,sash);
    plane(x,F+2.457,inner,doorHalf*2,.373,glass);
    box(jamb,F+1.107,inner-.657,.069,2.213,1.252,'#527269');
    for(const side of [-1,1]){
      box(jamb+.039*side,F+1.573,inner-.663,.014,.974,1.014,'#425858');
      for(const j of [-1,0,1])box(jamb+.048*side,F+1.573,inner-.66+j*.328,.023,.965,.033,'#628678');
      box(jamb+.048*side,F+1.575,inner-.658,.02,.032,1.023,'#698576');
      box(jamb+.079*side,F+1.041,inner-1.154,.072,.04,.188,'#a8a287');
      for(const k of [-1,1])box(jamb+.043*side,F+.552,inner-.653+k*.258,.021,.664,.472,'#436159');
    }
    box(x,F+2.96,inner+.109,1.073,.334,.077,'#65706e');
    sign('room',x,F+2.96,inner+.153,1.008,.296);
  }
  for(const [x,id] of [[14.742,'duty'],[19.676,'schedule']] as const){
    box(x,F+.692,inner+.108,.761,.555,.041,'#7d856b');
    sign(id,x,F+.692,inner+.132,.723,.517);
  }
  // Dais, sliding dark green board, chalk trough, worn lectern and rolled
  // projection screen. Nothing on the board identifies a specific class.
  const bw=5.55;
  box((dais[0]+roomR)/2,F+.063,boardZ,roomR-dais[0],.126,6,'#9c988d');
  floor(dais[0],roomR,dais[2],dais[3],F+.126);
  box(dais[0],F+.109,boardZ,.047,.039,6.04,'#b9b08d');
  box(roomR-.062,F+1.744,boardZ,.104,1.8,bw+.111,'#526158');
  sign('lesson',roomR-.118,F+1.744,boardZ,bw,1.712,-halfPi);
  box(roomR-.103,F+.837,boardZ,.235,.057,bw+.086,'#bbc1b8');
  box(roomR-.121,F+2.712,boardZ,.172,.113,3.615,'#e2dfcd');
  box(roomR-.185,F+2.618,boardZ,.05,.068,3.52,'#514c46');
  for(let j=0;j<6;j++)box(roomR-.161,F+.881,boardZ+Math.sin(j)*1.555,.018,.02,.073,j%2?'#eee9df':'#e9c997',j*.281);
  box(roomR-.149,F+.915,boardZ-1.147,.093,.083,.19,'#544538');
  box(roomR-.149,F+.958,boardZ-1.147,.105,.034,.202,'#a98b6a');
  sign('motto',roomR-.021,F+3.048,boardZ,4.448,.388,-halfPi);
  sign('clock',roomR-.023,F+2.255,boardZ+3.566,.446,.446,-halfPi);
  sign('schedule',roomR-.022,F+1.61,boardZ+3.641,.781,.608,-halfPi);
  sign('duty',roomR-.022,F+1.61,boardZ+4.621,.748,.608,-halfPi);
  for(const s of [-1,1]){
    box(roomR-.163,F+2.69,boardZ+s*4.9,.247,.451,.329,'#626861');
    for(let j=0;j<9;j++)box(roomR-.293,F+2.516+j*.04,boardZ+s*4.9,.025,.019,.269,dark);
  }
  ao(21.94,F+.126,-112.36,1.72,3.905);
  box(21.917,F+.556,-112.36,.772,.86,1.828,'#946444');
  box(21.897,F+1.037,-112.36,.896,.112,2.008,'#b4855c');
  for(let j=0;j<4;j++)box(21.52,F+.587,-113.029+j*.443,.025,.675,.382,'#a5724e');
  box(21.914,F+1.12,-112.825,.32,.056,.413,'#d2b780',.135);
  box(21.914,F+1.152,-112.825,.311,.014,.409,'#e5dfc7',.135);
  box(21.785,F+1.107,-112.531,.168,.015,.015,'#744331',.321);
  pipe(21.938,F+1.205,-111.758,.091,.226,'#d7d5c3');
  pipe(21.938,F+1.321,-111.758,.093,.028,'#3c6175');

  // Wooden single desks with under-desk book trays, tubular steel trestles,
  // hooks, chair backs, stowed textbooks and a few exercise books.
  const covers=['#677d83','#a96d52','#879677','#a99978','#6d819a','#c7b9a4'];
  for(let row=0;row<7;row++)for(const [i,z0] of pairs.entries())for(const s of [-1,1]){
    const seed=row*8+2*i+(s===1?1:0),x=deskX(row),z=z0+s*.3375,wood=['#ba8c58','#c1986b','#b98555','#bd9467'][seed%4];
    const chair=chairX(row,seed);
    ao(x-.183,F,z,1.73,1.31);
    box(x,F+.756,z,.454,.046,.654,wood);
    box(x+.171,F+.78,z,.012,.003,.436,'#785d45');
    box(x+.226,F+.74,z,.012,.019,.651,'#895b40');
    box(x+.221,F+.632,z,.008,.052,.116,'#bfa27a');
    box(x+.201,F+.646,z,.035,.186,.616,'#987554');
    box(x,F+.548,z,.405,.03,.596,teak);
    for(const side of [-1,1]){
      const dz=side*.265;
      ao(x-.009,F,z+dz,.926,.199);ao(chair,F,z+side*.172,.811,.19);
      bar([x-.055,F+.058,z+dz],[x+.035,F+.745,z+dz],.04,.04,metal);
      box(x-.011,F+.031,z+dz,.442,.041,.048,metal);
      box(x-.009,F+.69,z+dz,.426,.071,.036,metal);
      box(chair,F+.03,z+side*.172,.381,.04,.039,metal);
      box(chair,F+.23,z+side*.172,.038,.437,.038,metal);
      bar([chair-.142,F+.424,z+side*.172],[chair-.17,F+.802,z+side*.172],.027,.03,metal);
    }
    box(chair,F+.446,z,.369,.04,.409,wood);
    box(chair-.169,F+.751,z,.034,.169,.424,wood,0,0,.087);
    for(const k of [-1,1])box(chair-.191,F+.748,z+k*.157,.012,.017,.017,'#81664d');
    if((seed%9===3||seed===1)&&seed%11!==3&&seed!==17){
      const cover=covers[(seed+3)%6];
      box(x+.057,F+.802,z-.083,.202,.043,.257,'#ddd5ba',.092);
      box(x+.057,F+.825,z-.083,.209,.009,.27,cover,.092);
      box(x+.069,F+.832,z-.086,.066,.005,.152,'#d7d6c9',.092);
    }
    if(seed===0||seed===15||seed===25||seed===41){
      const c=seed<22?'#577972':'#728b99';
      pipe(x+.115,F+.885,z+.173,.043,.211,c);
      pipe(x+.115,F+1.004,z+.173,.045,.033,'#e2dcc9');
      pipe(x+.115,F+.81,z+.173,.045,.038,'#344b60');
    }
    if(seed===8||seed===36||seed===47){
      box(chair-.232,F+.609,z,.137,.366,.318,'#45637c');
      box(chair-.307,F+.566,z,.055,.204,.307,'#3d526d');
      box(chair-.339,F+.621,z,.014,.02,.283,'#b4b9ad');
      for(const dz of [-.11,.11])box(chair-.178,F+.816,z+dz,.128,.05,.032,'#2f485c',0,0,-.23);
    }
    if(seed%4!==2)for(let j=0;j<1+seed%4;j++){
      const bookX=x-.049-.011*j;
      box(bookX,F+.584+j*.031,z+.094,.271,.029,.205,'#ddd4b9');
      box(bookX-.136,F+.584+j*.031,z+.094,.009,.031,.218,covers[(seed+j)%6]);
    }
    if(seed%11===3||seed===17){
      const a=.09*Math.sin(seed);
      box(x,F+.794,z,.275,.026,.211,'#d6d0be',a);
      box(x,F+.809,z,.278,.009,.217,covers[seed%6],a);
      sign('sheet',x,F+.815,z,.212,.275,-halfPi,-halfPi);
      box(x-.045,F+.787,z+.181,.121,.013,.011,'#435a76',-.214);
    }
  }
  // Rear blackboard and low book cabinet beside the windows.
  box(roomL+.049,F+1.711,boardZ,.084,1.679,5.481,metal);
  sign('wallPaper',roomL+.095,F+1.711,boardZ,5.397,1.57,halfPi);
  sign('rule',roomL+.017,F+1.882,-108.698,.719,.832,halfPi);
  box(roomL+.293,F+.49,-117.263,.464,.97,1.224,'#815f46');
  for(let j=0;j<24;j++){
    const h=.174+.121*Math.abs(Math.cos(j*3.7));
    box(roomL+.307,F+.977+h/2,-117.766+j*.043,.258,h,.039,covers[j%6]);
  }
  // Period fluorescent battens, three-blade ceiling fans and a ceiling-mounted
  // projector. The bracket and lens are aligned with the screen over the board.
  for(const x of [14.18,17.72,21.269]){
    box(x,H-.182,cz,.237,.167,rd,wall);
    for(const z of [-108.33,-111.17,-114.08,-116.885])stripLight(x,H-.292,z);
  }
  for(const [x,z] of [[15.8,-109.95],[15.8,-115.34],[19.441,-109.95],[19.441,-115.34]]){
    box(x,H-.332,z,.037,.478,.037,metal);
    pipe(x,H-.56,z,.124,.126,'#7a837b');
    for(let j=0;j<3;j++){
      const a=j*2*Math.PI/3+.492*x+z;
      box(x+.389*Math.cos(a),H-.607,z-.389*Math.sin(a),.646,.031,.139,'#9da498',a,.114);
    }
  }
  box(18.856,H-.352,boardZ,.056,.508,.052,metal);
  box(18.856,H-.594,boardZ,.264,.074,.379,stone);
  box(18.856,H-.69,boardZ,.322,.147,.464,'#e1dfd6');
  for(let i=0;i<9;i++)box(18.732+.031*i,H-.691,boardZ+.233,.011,.086,.007,dark);
  box(19.035,H-.681,boardZ+.114,.063,.113,.125,'#37443f');
  box(19.071,H-.681,boardZ+.114,.013,.078,.078,'#58778a');

  // Soft reflected daylight is local to the teaching block. It does not add
  // scene-wide point lights or lift the shadows on the other side of the road.
  const mat=new THREE.MeshStandardMaterial({roughness:.72});
  const wooden=new THREE.MeshStandardMaterial({map:tabletop(),roughness:.61});
  for(const m of [mat,wooden,printed,terrazzo]){
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 vSchoolPos;\n'+s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec4 schoolPoint = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          schoolPoint = instanceMatrix * schoolPoint;
        #endif
        vSchoolPos=(modelMatrix * schoolPoint).xyz;
      `);
      s.fragmentShader='varying vec3 vSchoolPos;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        // Light reflected off the court is cool. The courtyard sends a
        // narrower band of low, late-afternoon light under its eaves.
        float classroom = smoothstep(11.9,12.6,vSchoolPos.x);
        float fromCourt = 1.-smoothstep(0.,6.8,abs(vSchoolPos.z+118.45));
        float fromGarden = 1.-smoothstep(0.,4.6,abs(vSchoolPos.z+106.6));
        float landing = 1.-smoothstep(.0,5.,abs(vSchoolPos.z+104.5));
        float aboveFloor = smoothstep(3.63,4.58,vSchoolPos.y);
        vec3 bounce = vec3(.048,.049,.05) + fromCourt*vec3(.193,.203,.214)
          + fromGarden*vec3(.177,.121,.067) + landing*vec3(.059,.044,.032);
        float floorShade = mix(.69,1.,aboveFloor);
        float wallFalloff=1.-smoothstep(0.,.49,
          min(abs(vSchoolPos.x-12.234),abs(vSchoolPos.x-23.3532)));
        float shade = mix(.91+.18*landing,
          floorShade*(.88+.22*fromCourt+.14*fromGarden-.077*wallFalloff),classroom);
        diffuseColor.rgb*=shade;
        totalEmissiveRadiance+=diffuseColor.rgb*bounce;
      `);
    };
    m.customProgramCacheKey=()=> 'classroom-window-light';
  }
  const pool=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-halfPi),
    new THREE.MeshBasicMaterial({map:furnitureShadow(),transparent:true,opacity:.55,depthWrite:false}),contacts.length);
  contacts.forEach((m,i)=>pool.setMatrixAt(i,m));pool.computeBoundingSphere();group.add(pool);
  const timberDetails=new THREE.InstancedMesh(new THREE.BoxGeometry(),wooden,joinery.length);
  joinery.forEach(({m,c},i)=>{timberDetails.setMatrixAt(i,m);timberDetails.setColorAt(i,c);});
  timberDetails.castShadow=timberDetails.receiveShadow=true;timberDetails.computeBoundingSphere();group.add(timberDetails);
  const details=new THREE.InstancedMesh(new THREE.BoxGeometry(),mat,parts.length);
  details.name='稻田 · 课桌、楼梯和窗棂';
  parts.forEach(({m,c},i)=>{details.setMatrixAt(i,m);details.setColorAt(i,c);});
  details.castShadow=details.receiveShadow=true;details.computeBoundingSphere();group.add(details);
}
