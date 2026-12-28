import * as THREE from 'three';
import type {RoomSeat,ThemeRoom} from './room-kit.ts';
import type {CableUniforms} from './cable-light.ts';
import type {CarBody} from './cable-car.ts';
import type {Parts} from './cable-parts.ts';
import {createLine,createSwing,type LineEvent,type Rider,type Stop} from './cable-line.ts';
import type {FootstepSurface} from './footsteps.ts';
import {BRIDGE,DOCK,FLOOR,LAMPS,REAR,ROPE,SPAN,floorName,floorsNear,rmAt,ropeX,standOn} from './cable-plan.ts';

/** Everything the canyon can be heard doing. x y z: where; without them it happens in the player's hands. */
export type CableSound=LineEvent|'cord'|'answer'|'knock'|'ticket'|'water'|'scale'|'slap'|'phone'|'incense'|'lid'|'radio'|'purr'|'pebble'|'plop'|'paper'|'gong'|'reel'|'coin'|'coo'|'tile'|'pop'|'bird';
export interface CableCue{kind:CableSound;x?:number;y?:number;z?:number}
/** What the ears need to know, sixty times a second. */
export interface CableAmbient{car:{x:number;y:number;z:number;speed:number;aboard:boolean};/** The car's door, 0 … 1. */open:number;lamps:number;lifted:number;/** Inside one of the two staircases. */well:number}

interface Act{text:string;short:string;act():void}
interface Prop{x:number;y:number;z:number;reach:number;cone?:number;car?:boolean;/** The floor one has to stand on, where a wall is thinner than an arm is long. */on?:string;act():Act|undefined}
interface Spot{x:number;y:number;z:number;reach:number;car?:boolean;stand?:[number,number];seat:RoomSeat}
/** On the bridge people live on: metres along it from the far side, metres in from its edge. */
const onSpan=(x:number,z:number):[number,number]=>[SPAN.x+SPAN.ux*x-SPAN.uz*z,SPAN.z+SPAN.uz*x+SPAN.ux*z],ROOF=11,OVER=10.92,SUNWARD=Math.atan2(.6006,.7996);
const CARYAW=Math.atan(.0439),C=Math.cos(CARYAW),S=Math.sin(CARYAW);

/** Where the middle of a person may be inside car 12, in the car's own metres. `door`: open to the landing. */
export function carRoom(x:number,z:number,door:boolean){
  if(door&&Math.abs(z)<.30&&x>.55&&x<1.16)return true;
  return x>=-.38&&x<=.70&&z>=-1.30&&z<=1.42&&!(x>.13&&z>1.06);
}

export interface PlayHost{uniforms:CableUniforms;car:CarBody;parts:Parts;struck(x:number,z:number,r:number,y0:number,y1:number):boolean}
export function createPlay({uniforms,car,parts,struck}:PlayHost){
  const line=createLine(),swing=createSwing(),cues:CableCue[]=[],later:{at:number;run():void}[]=[];let word:string|undefined,now=0,turn=0,aboard=false,between=false,sitting:RoomSeat|undefined,rode=false,wedged=0,puff=0,ticket=false,looking=0,lookingUp=0;
  const say=(s:string)=>{word=s;},sound=(kind:CableSound,x?:number,y?:number,z?:number)=>{cues.push({kind,x,y,z});},after=(s:number,run:()=>void)=>later.push({at:now+s,run});
  const at=new THREE.Vector3(.62,1.7,6.7),before=new THREE.Vector3(),moved=new THREE.Vector3();
  // ------------------------------------------------------------ car 12, and what folds down for it
  const local=(x:number,z:number):[number,number]=>{const dx=x-car.origin.x,dz=z-car.origin.z;return [dx*C-dz*S,dx*S+dz*C];},world=(x:number,z:number):[number,number]=>[car.origin.x+x*C+z*S,car.origin.z-x*S+z*C];
  function show(){const [r,p]=[swing.roll,swing.pitch];car.place(line.z,r,p,line.door*line.door*(3-2*line.door),now);
    const k=line.plank*line.plank*(3-2*line.plank),deck=parts('mvPlank');deck.rotation.z=-(1-k)*Math.PI*.488;const f=Math.min(1,Math.max(0,(line.plank-.72)/.28));parts('mvRailN').rotation.x=(1-f)*1.50;parts('mvRailS').rotation.x=-(1-f)*1.44;
    parts('mvGate').position.z=REAR.gate+line.gate*1.06;parts('mvFlap').rotation.z=-(1-line.gate)*1.35;parts('mvWheel').rotation.y=(line.z-6)/(ROPE.second/2);
    (uniforms.uCar.value as THREE.Vector4).set(car.origin.x-.15,car.origin.y+7.75,car.origin.z,1);(uniforms.uCarBack.value as THREE.Matrix4).copy(car.group.matrix).invert();}
  const inCar=(x:number,z:number)=>{const [a,b]=local(x,z);return Math.abs(a)<1.06&&Math.abs(b)<1.99;};
  /** Floors that are only sometimes there: the car's own, the plank, the flap. */
  function loose(x:number,z:number,y:number):number|undefined{
    if(Math.abs(y-FLOOR)>.40)return;const open=line.through;
    if(open){if(line.at==='front'&&x<BRIDGE.x+.10&&x>BRIDGE.x-BRIDGE.long-.10&&Math.abs(z-BRIDGE.z)<.30)return FLOOR;if(line.at==='rear'&&x<REAR.x0+.10&&x>REAR.x0-.50&&Math.abs(z-REAR.gate)<.30)return FLOOR;}
    const [a,b]=local(x,z);return carRoom(a,b,open)?FLOOR:undefined;
  }
  const ground=(x:number,z:number,y:number)=>standOn(x,z,y)??loose(x,z,y);
  const events=(list:readonly LineEvent[])=>{for(const e of list){const [x,z]=world(1,0);sound(e,e==='bell'?undefined:x,car.origin.y+(e==='pylon'?7:1),z);
    if(e==='arrive'&&aboard)say(line.at==='rear'?'街尾站到了。':'天龙大厦站到了。');if(e==='depart'&&aboard&&!rode){rode=true;say('十二号开了。坐下，或者走动走动，都行。');}}};

  // ------------------------------------------------------------ four lamps that nobody has pulled for a long time
  const lamps=LAMPS.map((l,i)=>({...l,on:false,k:0,said:0,bulb:parts('mvBulb',i)}));for(const l of lamps){l.bulb.position.set(l.at[0],l.at[1],l.at[2]);l.bulb.visible=false;}
  const lit=()=>lamps.filter(l=>l.on).length,ANSWERS=['灯亮了。等一等 —— 对岸也有几扇窗，跟着亮了。','又有几扇窗亮起来，像是在回答。','雾里多了一层灯。没有人说话。','到处都是灯了。每一盏都很小，每一盏都在。'];let most=0;
  function lampFrame(dt:number){lamps.forEach((l,i)=>{const goal=l.on?1:0;l.k+=(goal-l.k)*Math.min(1,dt*(l.on?7:12));const warm=l.k*(l.on?1+.02*Math.sin(now*13+i):1);l.bulb.visible=l.k>.03;(uniforms.uLampAt.value as THREE.Vector4[])[i].set(l.at[0],l.at[1]-.02,l.at[2],.1);(uniforms.uLampC.value as THREE.Color[])[i].setRGB(1.0*warm*l.power,.60*warm*l.power,.27*warm*l.power);
      const a=uniforms.uAnswer.value as THREE.Vector4,v=a.getComponent(i);l.said=l.on?l.said+dt:Math.max(0,l.said-dt*3);a.setComponent(i,l.on?Math.min(1,Math.max(v,(l.said-1.3)/10)):Math.max(0,v-dt*.25));});}
  const pull=(i:number):Act|undefined=>{const l=lamps[i];return {text:l.on?`${l.off}`:`${l.light}`,short:l.on?'关灯':'开灯',act(){l.on=!l.on;sound('cord',l.at[0],l.at[1]-.6,l.at[2]);if(l.on){const n=lit();if(n>most){most=n;say(ANSWERS[n-1]);after(1.9,()=>sound('answer'));}else say('灯亮了。');}else{l.said=0;say('灯灭了。对岸的窗，过一会儿也灭了。');}}};};

  // ------------------------------------------------------------ hands
  const facing=(p:THREE.Vector3,f:THREE.Vector3,x:number,y:number,z:number,reach:number,cone=.80)=>{const dx=x-p.x,dy=y-p.y,dz=z-p.z,e=Math.hypot(dx,dz);if(e>reach||Math.abs(dy)>2.2)return 0;const flat=(dx*f.x+dz*f.z)/(Math.max(e,.05)*Math.max(Math.hypot(f.x,f.z),.001)),full=(dx*f.x+dy*f.y+dz*f.z)/Math.max(Math.hypot(dx,dy,dz),.01);return full>cone||flat>cone+.06&&full>cone-.24?full:0;};
  const one=(text:string,short:string,kind:CableSound|undefined,lines:readonly string[],x?:number,y?:number,z?:number,more?:()=>void)=>():Act=>({text,short,act(){if(kind)sound(kind,x,y,z);say(lines[turn++%lines.length]);more?.();}});
  const callFor=(s:Stop,x:number,z:number)=>():Act|undefined=>({text:'摇铃，叫十二号',short:'摇铃',act(){sound('gong',x,2.4,z);const r=line.call(s);if(r==='here')say('它就在这里，灯亮着。');else if(r==='coming')say('它已经在路上了。');else{say('过了一会儿，对面也响了一声铃。它过来了。');after(1.6,()=>sound('gong',ropeX(-line.z)+3,3,s==='front'?41:-29));}}});
  const fixed:Prop[]=[
    ...lamps.map((l,i):Prop=>({x:l.hand[0],y:l.hand[1],z:l.hand[2],reach:1.65,cone:.74,act:()=>pull(i)})),
    {x:DOCK.x0+.17,y:FLOOR+1.75,z:BRIDGE.z+BRIDGE.wide/2+.28,reach:1.6,cone:.80,act:callFor('front',DOCK.x0+.2,BRIDGE.z+.8)},{x:REAR.x1-.05,y:FLOOR+1.35,z:REAR.stairs.z1+.30,reach:1.6,cone:.78,act:callFor('rear',REAR.x1,REAR.stairs.z1+.3)},
    {x:.47,y:1.06,z:1.46,reach:1.0,cone:.80,car:true,act:one('看看驾驶台','驾驶台',undefined,['把手停在“慢”上，还是温的。帽子搁在旁边。','没有人。它自己在开，开得很稳。','你把帽子摆正了一点。它没有说谢谢。'])},
    {x:.26,y:1.66,z:.15,reach:1.05,cone:.90,car:true,act:()=>({text:line.phase==='ride'?'拉一下铃绳':'拉铃，开车',short:'拉铃',act(){say(line.pull()==='riding'?'叮。前面没有人，但车好像点了点头。':'叮，叮。门要关了。');}})},
    {x:-.76,y:1.10,z:.61,reach:1.15,cone:.78,car:true,act:one('摸摸睡着的猫','摸摸','purr',['它没有醒，只是把爪子收了收。','票价表上写着：带猫者，一条鱼。','咕噜，咕噜。它每天都坐这班车。'])},
    {x:2.72,y:FLOOR+1.12,z:-26.30,reach:1.5,cone:.76,act:()=>({text:ticket?'再看一眼窗口':'买一张票',short:ticket?'看一眼':'买票',act(){if(ticket){sound('paper');say('织了一半的毛衣还搭在椅背上。灯是热的。');}else{ticket=true;sound('ticket',2.75,2,-26.3);say('没有人，票自己从窗口里推了出来：十二号，往对岸，长期有效。');}}})},
    {x:2.50,y:FLOOR+.85,z:-23.55,reach:1.5,cone:.80,act:one('接一杯热水','热水','water',['水是烫的。搪瓷杯上印着：一九六二年，通车纪念。','喝完了。杯底写着：慢慢走。'],2.5,1.7,-23.4)},
    {x:-1.28,y:FLOOR+1.45,z:-32.55,reach:1.5,cone:.78,act:one('站上去，称一称','称一称','scale',['指针想了一会儿，停在昨天的地方。','比刚才轻了一点。','它称的是你口袋里那张票的重量。'],-1.28,1.4,-32.5)},
    {x:2.30,y:FLOOR+2.25,z:-32.9,reach:2.5,cone:.86,on:'hall',act:one('拍一拍电视机','拍一拍','slap',['雪花散开了一会儿：屏幕里也是黄昏，十二号正从左边进来。','只有这一个台。今晚播的，是今晚。'],2.3,3.1,-32.9)},
    {x:3.95,y:1.05,z:18.36,reach:2.05,cone:.70,act:one('借用电话','听筒','phone',['听筒里有马达声，有风，还有一个人走在栈道上的脚步 —— 是你的。','“……喂？你那边天黑了没有？”　然后就断了。'],3.9,1,18.3)},
    {x:2.88,y:.42,z:20.98,reach:1.35,cone:.74,act:one('添一炷香','上香','incense',['烟笔直地上去，到三楼拐了个弯，进了谁家的窗。','红灯泡闪了一下，算是收到了。'],2.8,.5,21)},
    {x:3.0,y:1.35,z:10.12,reach:1.35,cone:.80,act:one('敲一敲牙科的门','敲门','knock',['里面的灯影动了一下：“等阵。”','没有人应。椅子慢慢转了半圈。'],3,1.2,10.1)},
    {x:3.70,y:1.20,z:34.42,reach:1.65,cone:.76,act:one('揭开锅盖看一看','揭锅盖','lid',['汤在滚，面在碗里。厨师大概只是走开了一下。','好香。凳子还是热的。'],3.7,1.2,34.4,()=>{puff=1;})},
    {x:3.35,y:1.20,z:30.3,reach:1.45,cone:.76,act:one('凑近听一听','听一听','radio',['有一台还开着：“……对岸能见度，三十米。今晚，照常。”','沙沙声里，有人在放一支很老的歌。'],4,1.2,30.3)},
    {x:3.18,y:1.50,z:4.05,reach:1.15,cone:.86,act:one('看看信箱','信箱','paper',['有一只没锁。明信片上写着：灯亮着呢，慢慢走。','2F 的信箱里塞着三张同样的寻物启事。'],3.2,1.5,4)},
    // up the stairs, over the roofs, and down again
    {x:1.07,y:4.16,z:-38.72,reach:1.55,cone:.76,act:one('敲一敲旅社的铁闸','敲门','knock',['没有人出来。钥匙柜上，三〇七那一格是空的。','“有房。”里面的人说，“住一夜，还是一直住？”'],1.07,4.2,-38.7)},
    {x:1.08,y:6.17,z:-33.63,reach:1.55,cone:.76,act:one('看看取衣的单子','看单子','paper',['一件没人来取的大衣，单子上写着你的姓。','“后天来取。”那个后天，已经过去很久了。'],1.08,6.2,-33.6)},
    {x:1.07,y:8.18,z:-38.72,reach:1.55,cone:.76,act:one('敲一敲面厂的铁闸','敲门','knock',['“明早五点开工。现在做的，是夜里吃的。”','面粉在灯下慢慢落，像雪。'],1.07,8.2,-38.7)},
    {x:1.08,y:10.19,z:-33.63,reach:1.55,cone:.76,act:one('拍一拍门边的电视机','拍一拍','slap',['有一台播的是这条楼梯，上面有你的背影。','“修好了。”他说，“它本来就没有坏，只是没人看。”'],1.08,10.2,-33.6)},
    ...([[8.45,3.55,.95,1.35,.72,'拧开水喉','洗手','water',['水先是铁锈色的，然后清了。凉得很。','水声沿着水管，一直走到二楼。']],[9.55,8.95,.12,1.5,.70,'跳一次房子','跳房子','pebble',['丢出去的瓦片，停在第七格。','跳到头了，又跳回来。没有人数。']],[14.35,9.55,1.15,1.6,.76,'看看放映机','放映机','reel',['胶片走到一半。银幕上那座城，和这一座一样。','机器是热的。放映员买汽水去了。','《夜航》：有人坐缆车过河，过了一夜。']],[16.55,10.30,1.25,1.7,.74,'看看鸽子','鸽子','coo',['一共十一只。天黑以前，会回来第十二只。','有一只脚上绑着纸条：今晚有雾，灯别关。']]] as [number,number,number,number,number,string,string,CableSound,string[]][]).map(([s,o,h,reach,cone,text,short,kind,lines]):Prop=>{const [x,z]=rmAt(s,-o);return {x,y:ROOF+h,z,reach,cone,act:one(text,short,kind,lines,x,ROOF+h,z)};}),
    ...([[-.71,-1.0,1.35,1.2,.74,'翻一翻窗口的簿子','翻簿子','paper',['“过桥不收钱，留一句话。”最后一句是：灯还亮着。','你写了一句。合上的时候，前面那些字都还没有干。']],[12.62,-.62,.80,1.35,.72,'摸一张牌','摸牌','tile',['东风。桌上的人大概会高兴的。','是一张白板。什么都还没有写。']],[17.04,-.34,1.70,1.35,.80,'看看笼子里的鸟','看鸟','bird',['笼门是开着的。它只是喜欢这里的风景。','它看了你一眼，又去看缆车。']],[20.56,-.74,1.05,1.35,.74,'添一炷香','上香','incense',['烟横着走，往对岸去了。','这盏红灯从来没有关过。没有人记得是谁点的。']],[23.17,-.69,.95,1.35,.72,'凑近看看金鱼','看金鱼','plop',['二十几条一齐转过来，又一齐转过去。','有一条，和你小时候养的那条一模一样。','水晃了一下，整座桥的影子也晃了一下。']],[25.75,-.72,.65,1.30,.70,'翻开作业本','作业本','paper',['作文题目：《我的家》。第一句是：我家在桥上，所以哪边都是对岸。','算术只有一道题：十二号一天来回几次？答案空着。']],[28.1,-.66,.55,1.30,.70,'揭开锅盖看一看','揭锅盖','lid',['白粥，刚好是一个人的分量。','火还没有灭。主人大概到天台看电影去了。']]] as [number,number,number,number,number,string,string,CableSound,string[]][]).map(([a,b,h,reach,cone,text,short,kind,lines]):Prop=>{const [x,z]=onSpan(a,b);return {x,y:ROOF+h,z,reach,cone,act:one(text,short,kind,lines,x,ROOF+h,z)};}),
    {x:-19.0,y:OVER+1.05,z:-8.75,reach:1.7,cone:.74,act:one('买一瓶汽水','汽水','pop',['橙味的，冰得正好。钱放在铁盒里就行。','铁盒里什么年份的硬币都有。你那一枚，是最新的。','喝完了，瓶子放回原处。明天会有人来收。'],-19,12,-8.7)},
    {x:-18.02,y:OVER+.42,z:-3.9,reach:1.35,cone:.70,act:one('看看炉子上的水','看水','lid',['快开了。旁边的矮凳还是热的。','壶底的茶垢，像一张旧地图。'],-18,11.3,-3.9)},
    {x:-17.68,y:OVER+1.2,z:22.91,reach:1.5,cone:.74,act:one('在门口站一站','门口','knock',['“吃过饭没有？”里面有人问，头也没有抬。','四张凳子，三双筷子。还有一双，在你手里。','电视里在报天气：“今晚有雾，有灯。”'],-17.7,12,22.9)},
    {x:-17.68,y:OVER+1.2,z:10.11,reach:1.4,cone:.80,act:one('敲一敲这家的门','敲门','knock',['脚步声走到门后，停住了。隔着门，两个人都没有说话。','“放在窗台上就好。”里面的人说。可是你什么也没有带。'],-17.7,12,10.1)},
  ];
  let last:Act|undefined;const choose=(p:THREE.Vector3,f:THREE.Vector3)=>{if(sitting&&!isCar(sitting))return undefined;let best:Act|undefined,d=0;const floor=floorName(p.x,p.z,p.y-1.7);for(const q of fixed){let x=q.x,y=q.y,z=q.z;if(q.on&&q.on!==floor)continue;if(q.car){if(!aboard)continue;[x,z]=world(q.x,q.z);y=car.origin.y+q.y;}const e=facing(p,f,x,y,z,q.reach,q.cone);if(e>d){const a=q.act();if(a){best=a;d=e;}}}return best;};

  // ------------------------------------------------------------ places to sit; one of them travels
  const EYE=1.17,seatAt=(x:number,floor:number,z:number,yaw:number,label:string,caption:string,o:{reach?:number;pitch?:number;eye?:number}={}):Spot=>({x,y:floor,z,reach:o.reach??1.05,seat:{position:new THREE.Vector3(x,floor+(o.eye??EYE),z),yaw,pitch:o.pitch??.0,label,caption}});
  const carSeat=(x:number,z:number,yaw:number,stand:[number,number],caption:string):Spot=>{const s:Spot={x,y:0,z,reach:.82,car:true,stand,seat:{position:new THREE.Vector3(),yaw:yaw+CARYAW,pitch:-.03,label:'坐下',caption,leave(){const [a,b]=world(stand[0],stand[1]);return {position:new THREE.Vector3(a,FLOOR+1.7,b),yaw:looking,pitch:lookingUp,toast:line.phase==='ride'?'站起来，扶着栏杆。':'站起来。'};}}};return s;};
  const rmXY=(s:number,o:number):[number,number,number]=>{const [x,z]=rmAt(s,-o);return [x,ROOF,z];};
  /** Ten cents' worth of the other side: while somebody looks through it, the lens is long and the hands are slow. */
  const scope=seatAt(-7.6,OVER,46.33,.115,'投一枚硬币，看对岸','铁桥 · 一角钱的望远镜',{eye:1.352,pitch:-.035,reach:1.0});/* the eye is where the front lens is: on the way there it goes dark, as it should */let zoom=0,wide=0,wrote=0;
  const peer=(camera:THREE.PerspectiveCamera,dt:number,on:boolean)=>{
    if(on&&!zoom){sound('coin',-7.6,1.2,46.7);say('硬币掉下去，响了三声。镜头亮了。');}if(!on&&!zoom)return;
    if(camera.fov!==wrote)wide=camera.fov;zoom+=((on?1:0)-zoom)*Math.min(1,dt*(on?3:10));if(!on&&zoom<.004)zoom=0;
    const tan=Math.tan(wide*Math.PI/360)*(1-.80*zoom);camera.fov=wrote=zoom?2*Math.atan(tan)*180/Math.PI:wide;camera.updateProjectionMatrix();if(!zoom)wrote=0;
    if(on){const {yaw,pitch}=scope.seat,turn_=Math.atan2(Math.sin(camera.rotation.y-yaw),Math.cos(camera.rotation.y-yaw)),k=1-.74*zoom;camera.rotation.y=yaw+turn_*k+.0016*Math.sin(now*.9)*zoom;camera.rotation.x=pitch+(camera.rotation.x-pitch)*k+.0012*Math.sin(now*1.27+1)*zoom;}
    uniforms.uScope.value=zoom;};
  const spots:Spot[]=[
    carSeat(-.79,-.92,-Math.PI/2,[-.24,-.92],'十二号缆车 · 对面是你刚才走过的栈道'),carSeat(-.79,.02,-Math.PI/2,[-.24,.02],'十二号缆车 · 脚下十六米，是水'),carSeat(.60,-1.62,Math.PI,[.48,-1.12],'十二号缆车 · 街在身后，慢慢退远'),
    seatAt(.98,FLOOR,-29.2,-Math.PI/2,'坐下，等车','候车厅 · 墙上的钟一直是七点四十四分'),seatAt(.98,FLOOR,-30.6,-Math.PI/2,'坐下，等车','候车厅 · 墙上的钟一直是七点四十四分'),seatAt(.26,FLOOR,-29.2,Math.PI/2,'坐下，等车','候车厅 · 灯亮，就有车'),seatAt(.26,FLOOR,-30.6,Math.PI/2,'坐下，等车','候车厅 · 灯亮，就有车'),
    seatAt(-2.72,FLOOR,-24.2,-Math.PI/2,'坐下，歇一歇','候车厅 · 背后的窗子望得见水'),seatAt(-2.72,FLOOR,-25.7,-Math.PI/2,'坐下，歇一歇','候车厅 · 背后的窗子望得见水'),
    seatAt(-1.98,FLOOR,38.55,Math.PI/2,'坐下，看对岸','街尾站 · 对岸的人也在看这边',{pitch:.05}),
    seatAt(2.72,0,39.2,Math.PI/2,'坐下，歇一歇','栈道 · 街的尽头'),seatAt(2.70,0,25.2,Math.PI/2,'坐在理发店门口','阿芳理发 · 毛巾还是湿的'),seatAt(2.70,0,34.4,-Math.PI/2,'坐下，等一碗面','面档 · 汤一直在滚',{eye:1.15,reach:1.0}),
    // leaning on the balustrade is a way of sitting
    ...[5.9,-2.2,13.9,30.2].map(z=>seatAt(.02,0,z,.62,'趴在栏杆上看一会儿',z<0?'栈道 · 晾衣竿底下':z<10?'栈道 · 天龙大厦门前':z<20?'栈道 · 背后是士多的灯':'栈道 · 背后是理发店的转灯',{eye:1.52,pitch:-.10,reach:.80})),
    seatAt(-3.02,0,-21.0,1.2,'靠着栏杆，往下看','岗亭背后 · 这里看得见整条水',{eye:1.55,pitch:-.18,reach:.8}),
    // upstairs
    seatAt(...rmXY(13.93,2.55),SUNWARD,'坐进沙发，看天黑下来','天台 · 最好的位子，留给晚霞',{eye:1.06,pitch:.03,reach:1.35}),
    seatAt(...rmXY(11.95,10.03),SUNWARD+Math.PI,'坐下，看《夜航》','天台影院 · 今晚九时。现在一直是九时',{pitch:.13,reach:1.35}),seatAt(...rmXY(10.9,9.17),SUNWARD+Math.PI,'坐下，看《夜航》','天台影院 · 今晚九时。现在一直是九时',{pitch:.19,reach:1.15}),
    ...([[7.4,-1.30],[17.3,-1.10],[34.3,-2.35]] as const).map(([a,yaw])=>{const [x,z]=onSpan(a,-.42);return seatAt(x,ROOF,z,yaw,'趴在桥边，往下看','天桥 · 十二号会从脚底下过去',{eye:1.50,pitch:-.30,reach:1.4});}),
    seatAt(-16.52,OVER,29.2,-1.25,'趴在走廊边上看一会儿','对岸 · 你刚才就在那边走',{eye:1.52,pitch:-.20,reach:.62}),seatAt(-16.52,OVER,11.2,-1.0,'趴在走廊边上看一会儿','对岸 · 你刚才就在那边走',{eye:1.52,pitch:-.20,reach:.62}),
    seatAt(-11.0,OVER,46.72,.10,'趴在桥栏上，看整条水','铁桥 · 走过的路，都在这张画里',{eye:1.52,pitch:-.12,reach:.62}),
    seatAt(1.37,7.28,46.86,.06,'趴在窗边看一会儿','街尾楼梯 · 整条街都在下面',{eye:1.50,pitch:-.24,reach:.7}),scope,
  ];
  const isCar=(s?:RoomSeat)=>!!s&&spots.some(q=>q.car&&q.seat===s);
  const placeSeats=()=>{for(const s of spots)if(s.car){const [a,b]=world(s.x,s.z);s.seat.position.set(a,car.origin.y+EYE,b);}};
  const near=(p:THREE.Vector3)=>{let best:RoomSeat|undefined,d=9;const floor=p.y-1.7;for(const s of spots){const [x,z]=s.car?world(s.x,s.z):[s.x,s.z],e=Math.hypot(x-p.x,z-p.z);if(e<s.reach&&e<d&&Math.abs((s.car?FLOOR:s.y)-floor)<.6&&(s.car?aboard:!aboard)){best=s.seat;d=e;}}return best;};
  let called='';

  const play={
    line,swing,get aboard(){return aboard;},get lit(){return lit();},get puff(){return puff;},get lamps(){return lamps;},world,local,loose,
    ground,blocks:(x:number,z:number,r:number,y:number)=>ground(x,z,y)===undefined||struck(x,z,r,y+.3,y+1.7),
    ambient():CableAmbient{return {car:{x:car.origin.x,y:car.origin.y+2,z:car.origin.z,speed:Math.abs(line.v),aboard},open:line.door,lamps:lit(),lifted:puff,well:/^(stair|loft|tower)/.test(floorName(at.x,at.z,at.y-1.7)??'')?1:0};},
    keepsake:{
      prompt:()=>undefined,use(){},reading:false,carrying:false,
      follow(camera:THREE.PerspectiveCamera,dt:number,seat?:RoomSeat){
        const p=camera.position,feet=p.y-(seat?EYE:1.7);sitting=seat;looking=camera.rotation.y;lookingUp=camera.rotation.x;
        const [a,b]=local(p.x,p.z),low=Math.abs(feet-FLOOR)<.5;aboard=isCar(seat)||low&&inCar(p.x,p.z)&&a<1.02;between=!isCar(seat)&&low&&(aboard&&a>.66&&Math.abs(b)<.62||!aboard&&line.at!==undefined&&loose(p.x,p.z,FLOOR)!==undefined);
        if(dt>0){before.copy(car.origin);const landing=line.at==='rear'?[REAR.x0,REAR.gate]:[BRIDGE.x,BRIDGE.z],who:Rider={aboard,between,away:Math.hypot(p.x-landing[0],p.z-landing[1])};if(aboard&&between&&line.phase==='wait'){wedged+=dt;if(wedged>7&&wedged-dt<=7)say('往里站一点。有人站在门口，它不会走。');}else wedged=0;events(line.step(dt,who));swing.step(dt,line.push,line.z);show();moved.copy(car.origin).sub(before);
          if(aboard){p.add(moved);if(!isCar(seat)){/* the floor swings, the walls with it: keep to the room there is */const [u,w]=local(p.x,p.z);if(!carRoom(u,w,line.through)){let best:[number,number]|undefined,d=.5;for(const m of [[0,0],[-.24,0],[.4,0],[0,-.9],[0,1.2]] as const)for(let t=.02;t<=1;t+=.02){const x=u+(m[0]-u)*t,z=w+(m[1]-w)*t,e=Math.hypot(x-u,z-w);if(carRoom(x,z,line.through)){if(e<d){d=e;best=[x,z];}break;}}if(best)[p.x,p.z]=world(best[0],best[1]);}}}}
        placeSeats();peer(camera,dt,seat===scope.seat);
      },
      reset(){},
    } satisfies NonNullable<ThemeRoom['keepsake']>,
    props:{
      prompt(p:THREE.Vector3,f:THREE.Vector3){last=choose(p,f);return last&&{text:last.text,short:last.short};},
      use(){const a=last;word=undefined;a?.act();const message=word??'';word=undefined;return {message};},
    } satisfies NonNullable<ThemeRoom['props']>,
    seat:near,
    murmurs(){if(!cues.length&&word===undefined)return undefined;const out={cues:cues.splice(0),toast:word};word=undefined;return out;},
    update(t:number,dt:number,p:THREE.Vector3){at.copy(p);now=t;for(let i=later.length-1;i>=0;i--)if(later[i].at<=t){const [q]=later.splice(i,1);q.run();}lampFrame(dt);puff=Math.max(0,puff-dt/3.5);},
    footing(x:number,y:number,z:number):FootstepSurface{const n=floorName(x,z,y-1.7);return aboard||n==='span'||n==='cross'||n===undefined&&Math.abs(y-1.7-FLOOR)<.4?'wood':n==='hall'?'tile':n==='walk'?z<2.5&&z>-19.4?'passage':'stone':n&&/^(stair|loft|tower)/.test(n)?'passage':'stone';},
    /** The evening starts again where the pictures start: the car half-way out, nobody aboard. */
    begin(){line.set(-4.3,'front',.86);show();placeSeats();},
    hint(p:THREE.Vector3){
      if(aboard)return line.phase==='ride'?line.dest==='rear'?'十二号缆车 · 开往街尾站':'十二号缆车 · 开往天龙大厦':line.at==='rear'?'十二号缆车 · 停在街尾站':'十二号缆车 · 停在天龙大厦站';
      const y=p.y-1.7,name=floorsNear(p.x,p.z,y);if(name||y>6&&called)return called=name??called;/* getting up from the telescope: for a moment there is no floor of its own under you */
      return called=(p.z>38?'栈道 · 街的尽头':p.z>23?'栈道 · 理发店、无线电和一家面档':p.z>10?'栈道 · 士多的灯一直亮着':p.z>2.5?'栈道 · 天龙大厦门前':p.z>-13?'栈道 · 天龙大厦底下':'栈道 · 往缆车站');
    },
  };
  play.begin();return play;
}
export type CablePlay=ReturnType<typeof createPlay>;
