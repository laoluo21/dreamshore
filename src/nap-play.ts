import * as THREE from 'three';
import type {RoomSeat,ThemeRoom} from './room-kit.ts';
import type {NapUniforms} from './nap-light.ts';
import {REST,type NapLife} from './nap-life.ts';
import {captionFor} from './nap-captions.ts';
import {createSnap,type NapSnap} from './nap-snap.ts';
import type {NapStage} from './nap-stage.ts';
import {COURT,KERB,SHOPS,nearestX,openGround,placeAt,wrapX} from './nap-plan.ts';

/** Everything the town can be heard doing. x y z: where; without them it happens in the player's hands. */
export type NapSound='shutter'|'film'|'print'|'take'|'put'|'coin'|'tune'|'bell'|'thump'|'slap'|'knock'|'click'|'switch'|'lift'|'hang'|'asleep'|'dial'|'lid'|'bite'|'purr'|'radio'|'paper'|'wake'|'rouse';
export interface NapCue{kind:NapSound;x?:number;y?:number;z?:number}
/** What the ears need to know, sixty times a second. */
export interface NapAmbient{lap:number;hush:number;asleep:number;ringing:boolean;riding:boolean;fans:readonly boolean[];wade:number}

const P=SHOPS.photo,C=SHOPS.cold,R=SHOPS.repair;
/** How the town changes with every turn round it: day moon, shadows, a road full of sky, stars at noon. */
const LAPS=[{moon:0,stars:0,wet:0,walk:0,hush:0,sign:0},{moon:1,stars:0,wet:0,walk:0,hush:.12,sign:1},{moon:1,stars:0,wet:0,walk:1,hush:.25,sign:2},{moon:1.05,stars:0,wet:1,walk:0,hush:.45,sign:3},{moon:2,stars:1,wet:.35,walk:0,hush:1,sign:4}] as const;
export const lapOf=(turns:number)=>Math.abs(turns)%LAPS.length;
const CHESS=['炮二平五。对面没有应声。','再看时，对面已经应了一步：马 8 进 7。','车一进一。树上掉下一片叶子。','象 3 进 5。你没看见是谁走的。','这盘棋下了一个下午，还是同一个下午。'];

interface Act{text:string;short:string;act():void}
export interface PlayHost{stage:NapStage;life:NapLife;uniforms:NapUniforms;phone:boolean;blocked(x:number,z:number,y:number):boolean}
export function createPlay({stage,life,uniforms,phone,blocked}:PlayHost){
  const cues:NapCue[]=[];let word:string|undefined;const say=(s:string)=>{word=s;},sound=(kind:NapSound,x?:number,y?:number,z?:number)=>{cues.push({kind,x,y,z});};
  const later:{at:number;run():void}[]=[];let now=0;const after=(s:number,run:()=>void)=>later.push({at:now+s,run});
  let sitting=false,shots=0,turns=0,moves=0,strap=false,bite=0,ices=0,touch=false,ringing=false,answered=-1,talking=0,lying=0,opened=0,wade=0,slept=0;
  const v=new THREE.Vector3(),head=new THREE.Vector3(),at=new THREE.Vector3(0,1.86,4.4);
  // ------------------------------------------------------------ who is in the picture
  const seen=(c:THREE.PerspectiveCamera,x:number,y:number,z:number)=>{const e=c.position,n=Math.ceil(Math.hypot(x-e.x,z-e.z)/.55);for(let i=1;i<n;i++){const t=i/n,a=e.x+(x-e.x)*t,b=e.z+(z-e.z)*t,h=e.y+(y-e.y)*t;if(!openGround(a,b,0)&&!(b<-24.6&&b>-25.6)||blocked(a,b,h))return false;}return true;};
  function caption(c:THREE.PerspectiveCamera){
    const found:{who:string;d:number}[]=[];let near=0;for(const s of life.roll){const x=nearestX(s.x,c.position.x),d=Math.hypot(x-c.position.x,s.z-c.position.z);if(d>34)continue;v.set(x,(s.y??KERB)+.75,s.z);head.copy(v).project(c);if(head.z>1||Math.abs(head.x)>.96||Math.abs(head.y)>1.05)continue;near++;if(d<17&&seen(c,x,v.y,s.z)&&!found.some(f=>f.who===s.who))found.push({who:s.who,d});}
    found.sort((a,b)=>a.d-b.d);return captionFor(found.map(f=>f.who),near>0,shots++);
  }
  const snap:NapSnap=createSnap({stage,life,phone,caption,sound,say});
  snap.onPrint=c=>life.pin(c);
  // ------------------------------------------------------------ hands
  const pick=(what:'camera'|'ice'|undefined)=>{life.hold(what);if(what!=='camera')snap.away();};
  /** How squarely something is looked at, 0 when it is out of reach. Reach is measured along the ground, so a chessboard at knee height is as easy to use as a telephone at eye level; turning towards it is enough, nobody has to aim. */
  const facing=(p:THREE.Vector3,f:THREE.Vector3,x:number,y:number,z:number,reach:number,cone=.80)=>{const dx=nearestX(x,p.x)-p.x,dy=y-p.y,dz=z-p.z,e=Math.hypot(dx,dz);if(e>reach||Math.abs(dy)>2.2)return 0;const flat=(dx*f.x+dz*f.z)/(Math.max(e,.05)*Math.max(Math.hypot(f.x,f.z),.001)),full=(dx*f.x+dy*f.y+dz*f.z)/Math.max(Math.hypot(dx,dy,dz),.01);return full>cone||flat>cone+.06&&full>cone-.22?full:0;};
  const fixed:{x:number;y:number;z:number;reach:number;cone?:number;act():Act|undefined}[]=[
    {x:REST.x,y:REST.y,z:REST.z,reach:1.75,cone:.72,act:()=>life.held==='camera'||strap?{text:'把相机还到柜台上',short:'还回',act(){strap=false;pick(undefined);sound('put');say('谢谢。照片自己留着，橱窗里也挂了几张。');}}:{text:'拿起柜台上的傻瓜相机',short:'拿起',act(){pick('camera');snap.load();sound('take');say(touch?'三十六张。右下角按快门 —— 街上明明没有人。':'三十六张。左键或 F 键按快门 —— 街上明明没有人。');}}},
    {x:-3.95,y:C.floor+.80,z:-26.05,reach:1.8,cone:.70,act:()=>life.held==='ice'?undefined:{text:ices?'用「再来一根」换一根绿豆冰棍':'掀开冰柜，拿一根绿豆冰棍',short:'拿冰棍',act(){strap=life.held==='camera'||strap;pick('ice');bite=0;life.bite(0);sound('lid',-3.95,1.1,-26.05);after(.7,()=>sound(ices?'take':'coin',-5.5,1.2,-27));say(strap?'相机挂在脖子上。冰棍凉得粘手。':ices?'换了一根新的。小芳没有醒。':'三角钱放进了铁盒。小芳没有醒。');}}},
    {x:-1,y:C.floor+1.15,z:-27.45,reach:1.5,cone:.80,act:()=>({text:life.fans[0]?'关掉电风扇':'打开电风扇',short:'风扇',act(){const on=life.toggleFan(0);sound('switch',-1,1.2,-27.45);say(on?'扇叶慢慢转起来，日历翻了半页又落下。':'风停了。躺椅那边好像翻了个身。');}})},
    {x:15,y:R.floor+1.12,z:-26.9,reach:1.5,cone:.80,act:()=>({text:life.fans[1]?'关掉电风扇':'打开电风扇',short:'风扇',act(){const on=life.toggleFan(1);sound('switch',15,1.2,-26.9);say(on?'扇叶又慢慢转起来。':'屋里只剩下很细的电流声。');}})},
    {x:11.8,y:R.floor+1.2,z:-31.0,reach:2.3,cone:.80,act:()=>({text:'拍一拍电视机',short:'拍一拍',act(){sound('slap',11.8,1.3,-31);life.jolt();say('星期二下午，全国都没有节目。');}})},
    {x:-5.55,y:C.floor+1.0,z:-26.22,reach:1.55,cone:.78,act:()=>({text:'摸摸睡着的猫',short:'摸摸',act(){sound('purr',-5.55,1.2,-26.2);life.stroke();say(['它睁开一只眼睛看了看你，又睡了。','全镇只有它知道你来过。','咕噜，咕噜。'][moves++%3]);}})},
    {x:18.4,y:KERB+.46,z:-3.32,reach:1.75,cone:.80,act:()=>({text:'替老周走一步棋',short:'走棋',act(){sound('click',18.4,.7,-3.3);if(life.move()%2)after(3.2,()=>sound('click',18.4,.7,-3.6));say(CHESS[(life.moves-1)%CHESS.length]);}})},
    {x:47.3,y:KERB+.85,z:-23.95,reach:1.9,cone:.72,act:()=>life.riding?undefined:{text:'给摇摇车投一枚硬币',short:'投币',act(){life.startRide();sound('coin',47.8,1.1,-24.2);after(.9,()=>sound('tune',47.3,.8,-23.9));say('它自己唱起来了。声音不大，没有把谁吵醒。');}}},
    {x:-28.2,y:KERB+.95,z:-4.55,reach:1.7,cone:.70,act:()=>bell(-28.2,-4.55)},{x:59.7,y:KERB+.95,z:-4.6,reach:1.7,cone:.70,act:()=>bell(59.7,-4.6)},
    {x:-15.6,y:KERB+.35,z:-22.35,reach:1.6,cone:.72,act:()=>({text:'拍一拍西瓜',short:'拍一拍',act(){sound('thump',-15.6,.5,-22.3);say('咚，咚。熟透了。');}})},
    {x:-28.7,y:KERB+1.0,z:-21.3,reach:1.7,cone:.72,act:()=>({text:'翻一翻今天的报纸',short:'翻报',act(){sound('paper');say(['《午安晚报》：明日天气，晴。','第二版：我镇午睡率连续九年全县第一。','第三版的字越来越小，后来也睡着了。'][moves++%3]);}})},
    {x:12.6,y:KERB+1.45,z:-20.72,reach:1.6,cone:.74,act:()=>talking>0?undefined:{text:ringing?'接起电话':'拿起听筒',short:ringing?'接电话':'听筒',act(){sound('lift',12.6,1.4,-20.6);talking=ringing?7.5:2.6;if(ringing){ringing=false;answered=turns;after(.5,()=>sound('asleep'));say('听筒里是很轻、很匀的呼吸声。');after(4.4,()=>say('……有人打着打着，睡着了。'));after(7.4,()=>sound('hang',12.6,1.4,-20.6));}else{after(.35,()=>sound('dial'));say('忙音。像很远的蝉。');after(2.5,()=>sound('hang',12.6,1.4,-20.6));}}}},
    {x:-77.28,y:COURT.floor+.56,z:-50.44,reach:1.5,cone:.84,act:()=>({text:'拧开收音机',short:'收音机',act(){sound('radio',-77.3,.6,-50.4);say('“……各位听众，现在是午休时间。午安。”');}})},
    {x:-10.9,y:P.floor+1.3,z:-27.55,reach:1.5,cone:.84,act:()=>({text:'钻进黑布看一眼',short:'看一眼',act(){sound('paper');say('毛玻璃上，倒着坐了一排人。放下布，他们又不见了。');}})},
  ];
  const bell=(x:number,z:number):Act=>({text:'拨一下车铃',short:'车铃',act(){sound('bell',x,1.1,z);say(['丁零零 —— 楼上有人翻了个身。','丁零零。一只麻雀飞走了，又飞回来。'][moves++%2]);}});
  let last:Act|undefined;const choose=(p:THREE.Vector3,f:THREE.Vector3)=>{if(sitting)return undefined;let best:Act|undefined,d=0;for(const q of fixed){const e=facing(p,f,q.x,q.y,q.z,q.reach,q.cone);if(e>d){const a=q.act();if(a){best=a;d=e;}}}return best;};
  // ------------------------------------------------------------ places to sit, and one to lie down
  const BED={x:-75.1,z:-49.7},bedSeat:RoomSeat={position:new THREE.Vector3(-75.78,COURT.floor+.74,-49.64),yaw:-1.47,pitch:.92,label:'躺下，睡一会儿',caption:'竹床是凉的'};
  const seats:{x:number;z:number;reach:number;seat:RoomSeat}[]=[
    {x:BED.x,z:BED.z,reach:2.2,seat:bedSeat},
    {x:25.35,z:-3.95,reach:1.35,seat:{position:new THREE.Vector3(25.35,KERB+1.16,-4.0),yaw:0,pitch:.03,label:'坐下，等 1 路车',caption:'1 路车停着，司机在后排睡觉'}},
    {x:-10.95,z:-29.75,reach:1.15,seat:{position:new THREE.Vector3(-10.95,P.floor+1.22,-29.72),yaw:Math.PI,pitch:-.02,label:'坐到布景前面',caption:'看镜头，笑一笑'}},
    {x:-2.2,z:-28.7,reach:.85,seat:{position:new THREE.Vector3(-2.2,C.floor+1.14,-28.7),yaw:-1.35,pitch:-.06,label:'坐下，凉快一会儿',caption:'冰柜嗡嗡地响'}},
  ];
  const near=(p:THREE.Vector3)=>{for(const s of seats){const x=nearestX(s.x,p.x);if(Math.hypot(x-p.x,s.z-p.z)<s.reach)return s.seat;}return undefined;};
  // ------------------------------------------------------------ what happens when you are the one asleep
  const STORY:readonly [number,number,string][]=[[9.5,14.5,'两点半。'],[15.5,21.5,'卷帘门一扇一扇拉起来了。'],[22.5,28.5,'有人喊你的名字。'],[29.5,35.5,'又有人说：让他再睡一会儿。'],[37,44,'他们醒来的时候，你正睡着。']],WAKE=47,OPEN=52;
  function doze(dt:number,on:boolean){
    if(!on){if(lying>0){lying=0;snap.whisper('');sound('rouse');}opened=Math.max(0,opened-dt*.9);}
    else{const was=lying;lying+=dt;if(was<8.2&&lying>=8.2)sound('wake');const t=lying;opened=t<5.2?0:t<8.6?THREE.MathUtils.smoothstep(t,5.2,8.6):t<WAKE?1:1-THREE.MathUtils.smoothstep(t,WAKE,OPEN);
      const line=STORY.find(([a,b])=>t>a&&t<b);snap.whisper(line?line[2]:'',opened>.6);if(was<WAKE&&t>=WAKE){slept++;life.gift(true);sound('rouse');}if(was<OPEN+1&&t>=OPEN+1)say('两点十七分。床头多了一瓣西瓜。');}
    // sunlight through closed eyelids, with leaves moving across it
    const k=opened,flicker=1+.05*Math.sin(now*1.7)+.035*Math.sin(now*4.3+1);stage.fade.value=k;stage.lid.setRGB(.60*flicker,.108*flicker,.036*flicker);
  }
  const play={
    snap,get lap(){return lapOf(turns);},get turns(){return turns;},get asleep(){return opened;},
    setLap(n:number){turns=n;const w=LAPS[lapOf(n)];uniforms.uMoon.value=w.moon;uniforms.uStars.value=w.stars;uniforms.uWet.value=w.wet;hush=w.hush;walk=w.walk;life.sign(w.sign);},
    /** Once round. A moon that is not up yet will come up ahead, whichever way that is. */
    cross(d:number){turns+=d;if((uniforms.uMoon.value as number)<.05)(uniforms.uMoonAt.value as THREE.Vector3).setX(.834*d);},
    get walking(){return walk;},
    clock:()=>opened>.6?'14:30':'14:17',
    ambient(){const [a,b]=life.fans;return {lap:lapOf(turns),hush,asleep:opened,ringing,riding:life.riding,fans:[a,b],wade} as NapAmbient;},
    keepsake:{
      prompt:()=>undefined,use(){},reading:false,get carrying(){return life.held!==undefined;},
      follow(camera:THREE.PerspectiveCamera,dt:number,seat?:RoomSeat,screen=false){
        touch=screen;sitting=!!seat;const lie=seat===bedSeat;if(dt>0||!lie)doze(dt,lie);life.carry(camera,dt,snap.lifted,bite);snap.update(dt,dt>0);
        if(life.held==='ice'&&dt>0){const b=Math.min(1,bite+dt/64);if(Math.floor(b*6)>Math.floor(bite*6)){sound('bite');life.bite(Math.floor(b*6)/6);}bite=b;if(bite>=1){ices++;say('冰棍棒上印着四个字：再来一根。');sound('take');pick(strap?'camera':undefined);strap=false;}}
      },
      reset(){strap=false;pick(undefined);snap.away();lying=0;opened=0;stage.fade.value=0;ringing=false;},
    } satisfies NonNullable<ThemeRoom['keepsake']>,
    props:{
      prompt(p:THREE.Vector3,f:THREE.Vector3){last=choose(p,f);return last&&{text:last.text,short:last.short};},
      use(){const a=last;word=undefined;a?.act();const message=word??'';word=undefined;return {message};},
    } satisfies NonNullable<ThemeRoom['props']>,
    seat:near,
    handheld:{get held(){return life.held==='camera';},press(){if(!lying)snap.press();}},
    murmurs(){if(!cues.length&&word===undefined)return undefined;const out={cues:cues.splice(0),toast:word};word=undefined;return out;},
    update(t:number,dt:number,p:THREE.Vector3){
      at.copy(p);now=t;for(let i=later.length-1;i>=0;i--)if(later[i].at<=t){const [q]=later.splice(i,1);q.run();}
      const w=LAPS[lapOf(turns)],k=1-Math.exp(-dt/3.2),to=(u:{value:unknown},v:number)=>{u.value=(u.value as number)+(v-(u.value as number))*k;};to(uniforms.uMoon,w.moon);to(uniforms.uStars,w.stars);to(uniforms.uWet,w.wet);hush+=(w.hush-hush)*k;walk+=(w.walk-walk)*k;if(walk<.004&&!w.walk)walk=0;
      if(!life.signSeen(p))life.sign(w.sign);
      talking=Math.max(0,talking-dt);const x=wrapX(p.x),away=Math.abs(x-12.6);if(ringing){if(away>70)ringing=false;}else if(lapOf(turns)>0&&answered!==turns&&away<34&&placeAt(x,p.y,p.z)!=='passage')ringing=true;
      const wet=placeAt(x,p.y,p.z)==='pool'&&p.y<1.4;wade+=((wet?1:0)-wade)*Math.min(1,dt*3);const u=uniforms.uWade.value as THREE.Vector4;u.set(p.x,p.z,wade,0);
    },
    dispose(){snap.dispose();},
  };
  let hush=0,walk=0;return play;
}
export type NapPlay=ReturnType<typeof createPlay>;
