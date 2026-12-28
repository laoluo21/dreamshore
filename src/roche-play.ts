import * as THREE from 'three';
import type {RoomSeat,ThemeRoom} from './room-kit.ts';
import type {DreamDoor} from './portals.ts';
import {FILM,advance,carAt,createDrive,gazeAt,type Drive} from './roche-drive.ts';
import {EYE_AT,LIFT,type RocheJeep} from './roche-jeep.ts';
import {Kit,CHROME,GLASS,PAINT,SIGN,WOOD} from './roche-kit.ts';
import {KNOLL,LOOKOUT,footR,ground} from './roche-land.ts';
import type {RocheStage} from './roche-stage.ts';
import {RAD,SHIFT,TUNNEL,beside,clamp,lensAt,mix,onRoad,roadAt,smooth} from './roche-plan.ts';
import {SIGNS} from './roche-signs.ts';
import {DOOR,GAP,benchAt,floorAt,open,under} from './roche-walk.ts';

/** 洛希极限 · what one can do here: ride, walk, sit, look. There is nothing to be done. */
export type RocheSound='brake'|'start'|'step-in'|'step-out'|'dial'|'paper'|'coin'|'click'|'latch';
export interface RocheCue{kind:RocheSound;x?:number;y?:number;z?:number}
/** what the ears need to know */
export interface RocheAmbient{car:{x:number;y:number;z:number;speed:number;revs:number;engine:number};aboard:boolean;tunnel:number;reeds:number;open:number;radio:boolean;scope:number;reading:number}
export interface PlayHost{jeep:RocheJeep;stage:RocheStage;scene:THREE.Scene;phone:boolean}
const turnTo=(a:number,b:number,t:number)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+d*t;};
const PARKED={s:-16.5,u:1.86};
/** what the wireless says, a line at a time */
const WAVES=['“……这里是海湾人民广播电台，调频八八点三。”','“现在播送天气：晴。傍晚东南风，两级。”','“行星目前位于城市东北方，仰角十四度。”','“如果你正在路上，请慢慢开，不用赶。”','“天文台说，明天和今天差不多。”','“下面请听一首没有歌词的歌。”'];

export function createPlay({jeep,stage,scene,phone}:PlayHost){
  let drive:Drive=createDrive(PARKED.s,PARKED.u),aboard=false,time=0,boarding=1,wanted=false,radio=false,said=0,sinceWave=0,followed=false,told=false,seen=false,rest=0,scoped=0,moved=true,shown=true,glassFov=0,eyes=1,touch=false,coin=false,walked=false;
  const cues:RocheCue[]=[];let word:string|undefined;const say=(s:string)=>{word=s;},sound=(kind:RocheSound,at?:THREE.Vector3)=>{cues.push(at?{kind,x:at.x,y:at.y,z:at.z}:{kind});};
  const v=new THREE.Vector3(),w=new THREE.Vector3(),q=new THREE.Quaternion(),eye=new THREE.Vector3(),last={p:new THREE.Vector3(),yaw:0,pitch:0,ok:false},from={p:new THREE.Vector3(),yaw:0,pitch:0},look={yaw:0,pitch:0};
  // ------------------------------------------------------------ the car on its road
  /** the tunnel is drawn twice, below and above; whoever stands on the other side of the seam sees the car there */
  let copy=0;
  const place=()=>{const r=roadAt(drive.s),swayT=time*(2.2+drive.v*.35),shake=Math.min(1,drive.v/6);jeep.root.position.set(r.x+Math.cos(r.heading)*drive.u+SHIFT[0]*copy,r.y+SHIFT[1]*copy,r.z+Math.sin(r.heading)*drive.u+SHIFT[2]*copy);jeep.root.rotation.set(-Math.atan(r.fall),-r.heading-Math.atan(drive.slip)*1.0,0,'YXZ');
    const idle=drive.engine*(1-shake)*.00035;jeep.pose({roll:drive.roll,steer:drive.steer,speed:drive.v,revs:drive.revs,heading:r.heading,sway:shake*(.0045*Math.sin(swayT*1.31)+.0030*Math.sin(swayT*2.9+1))-drive.steer*drive.v*.012+idle*Math.sin(time*71),dip:shake*(.0036*Math.sin(swayT*1.73+2))+(drive.gas-.45)*.008,heave:shake*.006*Math.sin(swayT*2.1)+idle*Math.sin(time*83)});
    const depth=drive.s>TUNNEL.b?drive.s-TUNNEL.b:drive.s<TUNNEL.a?TUNNEL.a-drive.s:-1,cave=smooth(-1.5,5,depth);jeep.cave.value=cave;const on=drive.engine;jeep.lamps.value.set(on*(.10+.90*cave),on*(drive.braked||drive.mode==='leaving'?1:.25+.45*cave),Math.max(on*(.25+.75*cave),radio?.35:0));
    jeep.settle(cave>0?{sigma:drive.s>TUNNEL.b?drive.s-TUNNEL.to:drive.s-TUNNEL.from}:undefined);};
  const parkedAt=()=>({x:jeep.root.position.x,z:jeep.root.position.z,heading:roadAt(drive.s).heading});
  // ------------------------------------------------------------ places to sit
  const door0=(([x,y,z])=>({x,y,z}))(beside(DOOR.s,DOOR.u));
  const cabin:RoomSeat={position:new THREE.Vector3(),yaw:0,pitch:0,label:'坐上副驾驶',labelShort:'上车',caption:'副驾驶 · 它认得路',rise:'下车，自己走走',riseShort:'下车',
    leave(){
      // out on the right, where there is room: not into the wall, and not into a door that stands there
      let x=0,y=0,z=0;for(const d of [0,.8,-.8,1.6,-1.6,2.6,-2.6]){const at=clamp(drive.s+d,TUNNEL.from+.5,TUNNEL.to-.5),r=roadAt(at);[x,,z]=beside(at,Math.min(drive.u+1.42,footR(at)-.80));y=floorAt(x,z,r.y);if(open(x,z,.26,y,parkedAt())&&(Math.hypot(x-door0.x,z-door0.z)>1.7))break;}
      sound('step-out',v.set(x,y+.6,z));return {position:new THREE.Vector3(x,y+1.7,z),yaw:last.yaw,pitch:clamp(last.pitch,-1.05,1.05),toast:drive.mode==='opening'||!walked?(walked=true,'脚下是温的柏油路。车会在原地等你。'):'车在原地等你。'};}};
  const [bx,,bz]=beside(LOOKOUT.s+1.2,-8.32),glassY=roadAt(LOOKOUT.s+1.2).y,glass:RoomSeat={position:new THREE.Vector3(bx,glassY+1.44,bz),yaw:-18.27*RAD,pitch:6*RAD,label:'看望远镜',labelShort:'看看',caption:'投币望远镜 · 今日免费',rise:'离开望远镜',riseShort:'离开'};
  const bench=(s:number,yaw:number,caption:string):{x:number;z:number;reach:number;seat:RoomSeat}=>{const [x,y,z]=beside(s,benchAt(s));return {x,z,reach:1.7,seat:{position:new THREE.Vector3(x,y+1.24,z),yaw,pitch:.11,label:'坐下，看一会儿',caption}};};
  const kx=KNOLL.x+.9,kz=KNOLL.z+.5,places=[bench(LOOKOUT.s-4.6,-.22,'观景台 · 风从海上来'),bench(LOOKOUT.s+6.6,-.30,'观景台 · 末班车早就开走了'),{x:kx,z:kz,reach:1.7,seat:{position:new THREE.Vector3(kx,ground(kx,kz)+1.24,kz),yaw:-.24,pitch:.13,label:'坐下，看一会儿',caption:'山顶平台 · 它好像又近了一点'} as RoomSeat},{x:bx,z:bz,reach:1.5,seat:glass}];
  const seat=(p:THREE.Vector3):RoomSeat|undefined=>{
    if(aboard)return cabin;if(drive.v<.4){v.copy(p).sub(jeep.root.position);const c=Math.cos(-jeep.root.rotation.y),n=Math.sin(-jeep.root.rotation.y),x=v.x*c+v.z*n,z=-v.x*n+v.z*c;if(Math.abs(x)<2.5&&Math.abs(z)<2.7&&Math.abs(v.y-1.7)<1.4)return cabin;}
    let best:RoomSeat|undefined,d=9;for(const s of places){const e=Math.hypot(p.x-s.x,p.z-s.z);if(e<s.reach&&e<d&&Math.abs(p.y-s.seat.position.y)<1.5){best=s.seat;d=e;}}return best;
  };
  // ------------------------------------------------------------ things within reach of the passenger
  interface Act{text:string;short:string;act():void}
  const REACH:{at:[number,number,number];cone:number;act():Act}[]=[
    {at:[0,.965,-.57],cone:.925,act:()=>radio?{text:'关掉收音机',short:'关掉',act(){radio=false;sound('dial');say('只剩下风声。');}}:{text:'拧开收音机',short:'收音机',act(){radio=true;said=0;sinceWave=2.2;sound('dial');say('沙沙声里，慢慢有了人声。');}}},
    {at:[-.36,1.05,-.40],cone:.930,act:()=>drive.braked?{text:'松开手刹，继续走',short:'继续走',act(){drive.braked=false;sound('brake');say('车又自己往前开了。');}}:{text:'拉起手刹，停一会儿',short:'停车',act(){if(drive.mode==='opening')drive.mode='riding';drive.braked=true;sound('brake');say('车慢慢停了下来。发动机还热着。');}}},
    {at:[-.355,.88,.02],cone:.930,act:()=>({text:'看看驾驶座上的报纸',short:'看报',act(){sound('paper');say(['《海湾晚报》：它离我们，又近了一点。','市天文台：请照常生活。','启事：把吉普停在山路上的那位，车没有锁，它认得路。'][told?(seen=!seen,seen?1:2):(told=true,0)]);}})},
  ];
  let current:Act|undefined;
  const choose=(p:THREE.Vector3,f:THREE.Vector3):Act|undefined=>{if(!aboard||boarding<1)return undefined;let best:Act|undefined,d=0;q.copy(jeep.root.quaternion).invert();v.copy(f).applyQuaternion(q);for(const r of REACH){w.set(r.at[0]-EYE_AT[0],r.at[1]+LIFT-EYE_AT[1],r.at[2]-EYE_AT[2]).normalize();const e=w.dot(v)-r.cone;if(e>d){d=e;best=r.act();}}void p;return best;};
  // ------------------------------------------------------------ the way back: a door that stands by the road
  const gate=createGate(jeep.material);scene.add(gate.group);
  let door:DreamDoor|undefined;
  // ------------------------------------------------------------ the jeep comes after whoever walks away from it, but only behind their back
  const [ahead,side]=[new THREE.Vector3(),new THREE.Vector3()];let patience=0;
  const stray=(p:THREE.Vector3,dt:number)=>{
    rest=Math.max(0,rest-dt);if(aboard||drive.mode!=='waiting')return;
    const {s,u}=onRoad(p.x,p.z);if(Math.abs(s-drive.s)<64){patience=0;if(!followed||seen)return;ahead.set(jeep.root.position.x-p.x,0,jeep.root.position.z-p.z);if(ahead.length()<26&&ahead.normalize().dot(side.set(-Math.sin(last.yaw),0,-Math.cos(last.yaw)))>.86){seen=true;say('你回头，它停在身后。没有听见它开过来。');}return;}
    if(rest>0||Math.abs(u)>footR(s)+.5||s<-92||s>420)return;
    patience+=dt;if(patience<3)return;side.set(-Math.sin(last.yaw),0,-Math.cos(last.yaw));const hidden=(x:number,z:number)=>{ahead.set(x-p.x,0,z-p.z);const d=ahead.length();return d>150||ahead.normalize().dot(side)<-.35;};
    const r=roadAt(s),down=side.x*Math.sin(r.heading)-side.z*Math.cos(r.heading)>0?-1:1,to=clamp(s+down*14.5,-88,416),[x,,z]=beside(to,1.72);if(Math.abs(to-DOOR.s)<6||Math.abs(s-to)<8||!hidden(jeep.root.position.x,jeep.root.position.z)||!hidden(x,z))return;
    drive=createDrive(to,1.72);followed=true;seen=false;rest=30;patience=0;moved=true;
  };
  // ------------------------------------------------------------ how much of the open air is left, for eyes and ears
  const inside=(p:THREE.Vector3)=>{const t=under(p.x,p.z,p.y-1.7);return t?smooth(-2,16,t.s>TUNNEL.b?t.s-TUNNEL.b:TUNNEL.a-t.s):0;};
  let depth=0,reeds=0,openAir=0;
  const first=lensAt('1');
  const play={
    get drive(){return drive;},get aboard(){return aboard;},gate,
    /** the room begins on the road, already rolling, exactly where the film does */
    aboardSeat(still=false):RoomSeat{const s=still?FILM.to:FILM.from;drive=createDrive(s,carAt(s));drive.mode=still?'riding':'opening';drive.braked=still;drive.v=still?0:5.4;drive.engine=1;drive.revs=still?.8:3.4;aboard=true;boarding=1;wanted=true;moved=true;look.yaw=look.pitch=0;const g=gazeAt(drive.s);cabin.position.set(...g.position);place();return cabin;},
    /** put the car somewhere; for pictures and tests */
    park(s:number,u=carAt(s)){drive=createDrive(s,u);place();},cabin,
    seat,
    keepsake:{
      prompt:()=>undefined,use(){},reading:false,carrying:false,
      follow(camera:THREE.PerspectiveCamera,dt:number,on?:RoomSeat,screen=false){
        touch=screen;const riding=on===cabin;
        if(riding&&!aboard&&!wanted){aboard=true;boarding=0;from.p.copy(last.p);if(copy){from.p.sub(v.set(...SHIFT).multiplyScalar(copy));copy=0;}from.yaw=last.yaw;from.pitch=last.pitch;sound('step-in',jeep.root.position);sound('start',jeep.root.position);if(!told)say('坐稳了。它认得路。');moved=true;}
        if(!riding&&aboard){aboard=false;wanted=false;drive.braked=false;moved=true;rest=14;}
        wanted=riding;time+=dt;
        const go=advance(drive,boarding<1?Math.min(dt,.05)*boarding:dt,aboard);if(go.gone)say('没有人下车，它又自己往前开了。');if(drive.v>0||drive.engine>.002||moved||dt>0&&aboard){place();moved=false;}
        if(radio&&dt>0){if(!aboard&&jeep.root.position.distanceTo(camera.position)>60)radio=false;sinceWave+=dt;if(sinceWave>9.5&&said<WAVES.length){if(aboard)say(WAVES[said]);said++;sinceWave=0;}if(said>=WAVES.length&&sinceWave>70){said=0;sinceWave=0;}}
        if(riding){
          // the car carries the eyes; the film decides where they rest, and the player may look elsewhere at any time
          const g=gazeAt(drive.s),free=drive.u-carAt(drive.s),r=roadAt(drive.s),shake=Math.min(1,drive.v/6);eye.set(g.position[0]+Math.cos(r.heading)*free,g.position[1],g.position[2]+Math.sin(r.heading)*free);
          const t=time;eye.y+=shake*(.0050*Math.sin(t*8.3)+.0030*Math.sin(t*13.7+1.1));eye.x+=shake*.0022*Math.sin(t*5.9+.4);
          look.yaw=camera.rotation.y;look.pitch=camera.rotation.x;let yaw=g.yaw+look.yaw,pitch=clamp(g.pitch+look.pitch,-1.32,1.32),roll=-g.roll*Math.max(0,1-Math.abs(look.yaw)*1.6)+shake*.0016*Math.sin(t*4.7);pitch+=shake*.0012*Math.sin(t*9.1);
          if(boarding<1){boarding=Math.min(1,boarding+dt/1.25);const k=boarding*boarding*(3-2*boarding);v.copy(from.p).lerp(eye,k);v.y+=Math.sin(k*Math.PI)*.10;eye.copy(v);yaw=turnTo(from.yaw,yaw,k);pitch=mix(from.pitch,pitch,k);roll*=k;}
          camera.position.copy(eye);cabin.position.copy(eye);camera.rotation.set(pitch,yaw,roll,'YXZ');
        }
        // the telescope narrows the lens and steadies the hand
        const at=on===glass;if(at&&!coin){coin=true;sound('coin',glass.position);look.yaw=look.pitch=0;}if(!at)coin=false;
        scoped=clamp(scoped+(at?dt:-dt)*2.6);if(at||scoped>0){if(!glassFov)glassFov=camera.fov;const k=scoped*scoped*(3-2*scoped);if(at){camera.position.copy(glass.position);const y=(camera.rotation.y-glass.yaw)*.24,p=(camera.rotation.x-glass.pitch)*.24;camera.rotation.set(clamp(glass.pitch+p,-.30,.55),glass.yaw+clamp(y,-1.15,1.15),0,'YXZ');}camera.fov=THREE.MathUtils.lerp(glassFov,phone?19:15,k);camera.updateProjectionMatrix();stage.scope.value=k;}else if(glassFov){camera.fov=glassFov;glassFov=0;camera.updateProjectionMatrix();stage.scope.value=0;}
        last.p.copy(camera.position);last.yaw=camera.rotation.y;last.pitch=camera.rotation.x;last.ok=true;
      },
      reset(){drive=createDrive(PARKED.s,PARKED.u);aboard=wanted=radio=followed=false;boarding=1;moved=true;scoped=0;stage.scope.value=0;eyes=1;depth=0;stage.exposure.value=1;rest=0;shown=true;gate.group.visible=true;if(door)door.opened=false;place();},
    } satisfies NonNullable<ThemeRoom['keepsake']>,
    props:{
      prompt(p:THREE.Vector3,f:THREE.Vector3){current=choose(p,f);return current&&{text:current.text,short:current.short};},
      use(){const a=current;word=undefined;a?.act();const message=word??'';word=undefined;return {message};},
    } satisfies NonNullable<ThemeRoom['props']>,
    murmurs(){if(!cues.length&&word===undefined)return undefined;const out={cues:[] as [],rocheCues:cues.splice(0),toast:word};word=undefined;return out;},
    ambient():RocheAmbient{const p=jeep.root.position;return {car:{x:p.x,y:p.y+.7,z:p.z,speed:drive.v,revs:drive.revs,engine:drive.engine},aboard,tunnel:depth,reeds,open:openAir,radio,scope:scoped,reading:said};},
    finishDoor(d:DreamDoor){door=d;d.group.visible=false;d.center.y=door0.y+1.6;},
    /** after everybody has moved: through the hill, out at the other end */
    viewer(p:THREE.Vector3,dt:number){
      if(!aboard){const t=under(p.x,p.z,p.y-1.7);if(t&&t.s>TUNNEL.to){p.add(v.set(...SHIFT));last.p.add(v);}else if(t&&t.s<TUNNEL.from){p.sub(v.set(...SHIFT));last.p.sub(v);}}
      {const t=aboard?undefined:under(p.x,p.z,p.y-1.7),c=t&&t.s<TUNNEL.a&&drive.s>TUNNEL.b?1:t&&t.s>TUNNEL.b&&drive.s<TUNNEL.a?-1:0;if(c!==copy){copy=c;place();}}
      stray(p,dt);
      depth+=(inside(p)-depth)*(1-Math.exp(-dt*6));eyes+=(mix(1,1.75,inside(p))-eyes)*(1-Math.exp(-dt*(inside(p)>.5?1.3:2.2)));stage.exposure.value=eyes;
      const r=onRoad(p.x,p.z,undefined,true),out=r.u>footR(r.s);reeds+=((depth>.5?0:out?1:smooth(-1.5,3.4,r.u)*.75+.20*smooth(1,-3,r.u))-reeds)*(1-Math.exp(-dt*2));openAir+=((1-depth)*(Math.abs(r.s-LOOKOUT.s)<24||Math.hypot(p.x-KNOLL.x,p.z-KNOLL.z)<14?1:.55)-openAir)*(1-Math.exp(-dt*1.2));
      const want=!aboard;if(want!==shown){shown=want;gate.group.visible=want;}
      if(door){door.center.y=shown?door0.y+1.6:-1e4;if(door.opened&&(aboard||Math.hypot(p.x-door0.x,p.z-door0.z)>7))door.opened=false;gate.swing(door.progress,time);}
    },
    blocks(x:number,z:number,radius:number,floor?:number){return !open(x,z,radius,floor??ground(x,z),parkedAt());},
    hint(p:THREE.Vector3){
      if(aboard)return depth>.5?'望海隧道 · 穿过去，还是这条路':drive.mode==='opening'&&drive.v<.1?touch?'下车走走，或者就这么坐着':'按 E 下车走走，或者就这么坐着':'副驾驶 · 它认得路';
      if(depth>.3)return '望海隧道 · 走到头，还是这条路';const {s,u}=onRoad(p.x,p.z,undefined,true);
      if(Math.hypot(p.x-KNOLL.x,p.z-KNOLL.z)<15)return '山顶平台 · 海拔二百四十七米';if(u>footR(s)+.6)return '沿石阶往上，就是山顶';
      if(Math.abs(s-LOOKOUT.s)<22)return '观景台 · 望远镜今天不用投币';if(s>GAP[0]-7&&s<GAP[1]+9)return '停车带 · 缺口处有石阶通往山顶';if(drive.v===0&&jeep.root.position.distanceTo(p)<9)return '吉普停在路边 · 钥匙还在车上';
      if(Math.abs(s-DOOR.s)<7)return '路边立着一扇门 · 通往梦境圆厅';if(s<-60)return '海湾公路 · 上面是望海隧道';if(s<112)return '海湾公路 · 顺坡往下走，转弯就是观景台';if(s<LOOKOUT.s)return '海湾公路 · 前面是观景台';return s>360?'海湾公路 · 前面是望海隧道':'海湾公路 · 它一直在右手边';},
    entry:{position:first.position as [number,number,number],yaw:first.yaw,pitch:first.pitch},
    dispose(){gate.dispose();},
  };
  place();return play;
}
export type RochePlay=ReturnType<typeof createPlay>;

/** An ordinary front door with nothing behind it but the road; open, it is full of light. */
function createGate(material:THREE.Material){
  const group=new THREE.Group(),r=roadAt(DOOR.s),[x,y,z]=beside(DOOR.s,DOOR.u);group.name='roche-gate';group.position.set(x,y-.02,z);group.rotation.y=gateYaw(r.heading);
  const frame=new Kit(),leaf=new Kit(),sage:[number,number,number]=[.125,.205,.195],wood:[number,number,number]=[.105,.074,.048],W=.60,H=2.20;
  frame.coat({c:sage,kind:PAINT,rough:.55});for(const g of [-1,1])frame.box(g>0?W:-W-.115,-.25,-.075,g>0?W+.115:-W,H+.52,.075,.012);frame.box(-W-.17,H+.40,-.095,W+.17,H+.53,.095,.015);frame.box(-W,H,-.06,W,H+.075,.06,.006);frame.box(-.018,H+.07,-.03,.018,H+.41,.03);
  frame.coat({c:[.05,.065,.062],kind:GLASS,rough:.06,metal:.1});frame.quad([-W,H+.07,.004],[W,H+.07,.004],[W,H+.41,.004],[-W,H+.41,.004]);frame.quad([W,H+.07,-.004],[-W,H+.07,-.004],[-W,H+.41,-.004],[W,H+.41,-.004]);
  frame.coat({c:[.12,.105,.085],kind:1,rough:.95});frame.box(-W-.20,-.30,-.24,W+.20,.035,.30,.015);frame.coat({c:[.045,.042,.036],kind:9,rough:.95});frame.box(-.42,.035,.05,.42,.046,.27);
  // the leaf hangs on the left, seen from the front
  const L=2*W-.012;leaf.coat({c:sage,kind:PAINT,rough:.55});leaf.box(0,.045,-.022,L,H-.006,.022,.004);for(const s of [1,-1]){const at=(z0:number,z1:number):[number,number]=>s>0?[z0,z1]:[-z1,-z0];const rim=(x0:number,y0:number,x1:number,y1:number)=>{const [a,b]=at(.022,.034);leaf.box(x0,y0,a,x1,y0+.03,b,.004);leaf.box(x0,y1-.03,a,x1,y1,b,.004);leaf.box(x0,y0,a,x0+.03,y1,b,.004);leaf.box(x1-.03,y0,a,x1,y1,b,.004);};rim(.13,.20,.555,.88);rim(L-.555,.20,L-.13,.88);rim(.13,1.02,L-.13,2.03);}
  leaf.coat({c:[.05,.066,.064],kind:GLASS,rough:.08,metal:.1});leaf.quad([.16,1.05,.0235],[L-.16,1.05,.0235],[L-.16,2.0,.0235],[.16,2.0,.0235]);leaf.quad([L-.16,1.05,-.0235],[.16,1.05,-.0235],[.16,2.0,-.0235],[L-.16,2.0,-.0235]);
  leaf.coat({c:sage,kind:PAINT,rough:.55});for(const s of [.0225,-.0305]){leaf.box(L/2-.014,1.05,s,L/2+.014,2.0,s+.008);leaf.box(.16,1.50,s,L-.16,1.528,s+.008);}
  leaf.coat({c:[.42,.30,.13],kind:CHROME,rough:.28,metal:1});for(const s of [1,-1]){leaf.at(new THREE.Matrix4().makeTranslation(L-.075,.965,.022*s).multiply(new THREE.Matrix4().makeRotationX(s*Math.PI/2)));leaf.lathe([[0,0],[.030,0],[.030,.004],[.011,.008],[.010,.034],[.024,.044],[.029,.058],[.022,.072],[0,.076]],16);}leaf.at();
  {const [a,b,c,d,w,h]=SIGNS.hall,cx=L/2,cy=.945;leaf.coat({c:[1,1,1],kind:SIGN,rough:.3});leaf.quad([cx-w/2,cy-h/2,.036],[cx+w/2,cy-h/2,.036],[cx+w/2,cy+h/2,.036],[cx-w/2,cy+h/2,.036],[a,b,c,d]);leaf.coat({c:wood,kind:WOOD,rough:.8});leaf.box(cx-w/2-.012,cy-h/2-.012,.022,cx+w/2+.012,cy+h/2+.012,.035,.003);}
  const gf=frame.geometry(),gl=leaf.geometry(),hinge=new THREE.Group();hinge.position.set(-W+.006,0,0);group.add(new THREE.Mesh(gf,material),hinge);hinge.add(new THREE.Mesh(gl,material));
  // behind it a pale passage, three metres deep, with light at its far end: seen through the frame from any side, and walked into from the front
  const glow=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{uTime:{value:0},uOpen:{value:0}},side:THREE.DoubleSide,
    vertexShader:'out vec3 vP,vC;void main(){vP=position;vC=(inverse(modelViewMatrix)*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:/* glsl */`precision highp float;in vec3 vP,vC;layout(location=0) out vec4 o;uniform float uTime,uOpen;
void main(){vec3 d=normalize(vP-vC);d.z=-max(abs(d.z),1e-3);vec2 half_=vec2(.60,1.10);vec3 p=vec3(vP.xy,0.);const float deep=3.1;
  vec2 t2=(half_*sign(d.xy)-p.xy)/(d.xy+sign(d.xy)*1e-5);float te=-deep/d.z,t=min(min(t2.x,t2.y),te);vec3 q=p+d*t;float k=-q.z/deep;
  float beam=.5+.5*cos(q.z*6.2832/.62),lamp=.94+.06*sin(uTime*.9);vec3 pearl=mix(vec3(.40,.38,.33),vec3(.96,.88,.72),k*k);vec3 c;
  if(t==te){vec2 a=vec2(q.x,q.y+.05);float r=a.y>.42?length(a-vec2(0.,.42))-.40:abs(a.x)-.40;c=mix(vec3(.70,.65,.55),vec3(2.3,1.95,1.45),smoothstep(.05,-.03,r));c*=1.-.18*exp(-abs(r)*26.);}
  else if(t==t2.y&&d.y<0.){vec2 g=abs(fract(vec2(q.x,q.z)/.30)-.5);c=pearl*mix(.78,1.02,smoothstep(.485,.46,max(g.x,g.y)))+vec3(.75,.62,.44)*exp(-q.x*q.x*9.)*k*k;}
  else c=pearl*(.86+.14*smoothstep(.12,.5,beam))*(t==t2.y?1.06:.94);
  o=vec4(c*lamp*(.30+.70*uOpen),1.);}`}),plane=new THREE.PlaneGeometry(2*W,H),light=new THREE.Mesh(plane,glow);light.position.set(0,H/2+.03,-.045);light.visible=false;group.add(light);
  return {group,swing(k:number,t:number){hinge.rotation.y=-k*1.72;light.visible=k>.01;glow.uniforms.uTime.value=t;glow.uniforms.uOpen.value=k;},dispose(){gf.dispose();gl.dispose();plane.dispose();glow.dispose();}};
}
/** it faces down the road and a little towards the middle */
export const gateYaw=(heading:number)=>{const n=[Math.sin(heading)*.954-Math.cos(heading)*.30,-Math.cos(heading)*.954-Math.sin(heading)*.30];return Math.atan2(n[0],n[1]);};
