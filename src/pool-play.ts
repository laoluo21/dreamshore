import * as THREE from 'three';
import type {RoomSeat,ThemeRoom} from './room-kit.ts';
import type {PoolUniforms} from './pool-light.ts';
import type {PoolStage} from './pool-stage.ts';
import type {PoolLife} from './pool-life.ts';
import {createCard,type PoolCard} from './pool-card.ts';
import {clamp,smooth} from './pool-kit.ts';
import {DEEP,FACADE,HUB_D,SCREEN,WALK,Y,facade,inWalk,toWalk} from './pool-plan.ts';
import {DIVE,blocks,groundAt,hintAt,onSteps,spotAt,type Place} from './pool-ground.ts';

/** Everything the hall can be heard doing. x z: where (world); without them it happens to the visitor. k: how much of it. */
export type PoolSound='jump'|'under'|'rise'|'climb'|'wade'|'drip'|'ball'|'clap'|'card'|'towel';
export interface PoolCue{kind:PoolSound;x?:number;z?:number;k?:number}
/** What the ears need to know, sixty times a second. */
export interface PoolAmbient{place:Place;under:number;wade:number}

interface Act{text:string;short:string;act():void}
/** A leap or a climb: from here to there in so many seconds, by its own curve. */
interface Way{from:THREE.Vector3;to:THREE.Vector3;seconds:number;t:number;kind:'jump'|'climb'}
interface Place_{x:number;z:number;y:number;reach:number;seat:RoomSeat}
const EYES=1.7,WET:readonly Place[]=['pool','steps'],SHALLOW:readonly Place[]=['basin','beach','mouth','den','bay','walk','lantern','dip'];
const CLAPS=['啪。声音走了很远，又走回来。','这一次，回声晚到了一会儿。','你拍了一下，它还了两下。','没有回声。过了很久，才有人在尽头拍了一下手。'];

export interface PlayHost{stage:PoolStage;life:PoolLife;uniforms:PoolUniforms;phone:boolean}
export function createPlay({stage,life,uniforms,phone}:PlayHost){
  const cues:PoolCue[]=[];let word:string|undefined;const say=(s:string)=>{word=s;},sound=(kind:PoolSound,x?:number,z?:number,k?:number)=>{cues.push({kind,x,z,k});};
  let sitting:RoomSeat|undefined,way:Way|undefined,diving=false,sink=0,rest=0,breath=0,breathed=false,looked=false,claps=0,towels=0,wade=0,walked=0,wet=0,now=0,stay=0,still=false,nextDrip=6,tilt=0;
  const at=new THREE.Vector3(0,1.75,0),look=new THREE.Vector3(0,0,-1),card:PoolCard=createCard({stage,phone,sound,say});
  const feet=(p:THREE.Vector3)=>p.y-EYES+sink,here=(p:THREE.Vector3)=>spotAt(p.x,-p.z,feet(p));
  // ------------------------------------------------------------ in and out of the water
  /** The way one looks, along the floor. */
  const ahead=(turn=0)=>{const l=Math.hypot(look.x,look.z)||1,c=Math.cos(turn)/l,s=Math.sin(turn)/l;return [look.x*c+look.z*s,look.x*s-look.z*c] as const;};
  /** Straight on, or else a little to one side. */
  const about=(way:(turn:number)=>Way|undefined)=>{for(const a of [0,.28,-.28,.56,-.56]){const w=way(a);if(w)return w;}return undefined;};
  const leap=(p:THREE.Vector3,turn:number):Way|undefined=>{
    const [u,v]=ahead(turn),y=feet(p),x0=p.x,z0=-p.z,upstairs=y>3.9;let q=0;
    for(let d=.04;d<=1.25;d+=.04){const s=spotAt(x0+u*d,z0+v*d,y);if(upstairs?s?.place!=='balcony':s?.place==='pool'){q=d;break;}if(!upstairs&&(!s||blocks(x0+u*d,z0+v*d,.02,s.y)))return undefined;}
    if(!q)return undefined;const reach=q+(upstairs?1.9:1.35),x=x0+u*reach,z=z0+v*reach;if(spotAt(x,z,Y.floor)?.place!=='pool'||onSteps(x,z)&&spotAt(x,z,Y.floor)!.y>Y.floor+.1||blocks(x,z,.34,Y.floor)||blocks(x0+u*(reach+q)/2,z0+v*(reach+q)/2,.2,Y.floor))return undefined;
    return {from:p.clone(),to:new THREE.Vector3(x,Y.floor+EYES-DIVE,-z),seconds:upstairs?1.95:.92,t:0,kind:'jump'};
  };
  const haul=(p:THREE.Vector3,turn:number):Way|undefined=>{
    const [u,v]=ahead(turn),x0=p.x,z0=-p.z;for(let d=.08;d<=1.0;d+=.04){const s=spotAt(x0+u*d,z0+v*d,Y.deck);if(s&&WET.includes(s.place)){if(s.place==='steps')return undefined;continue;}if(!s)return undefined;
      for(const k of [.52,.40,.30]){const x=x0+u*(d+k),z=z0+v*(d+k),e=spotAt(x,z,Y.deck);if(e&&!WET.includes(e.place)&&e.place!=='curb'&&!blocks(x,z,.235,e.y))return {from:p.clone(),to:new THREE.Vector3(x,e.y+EYES,-z),seconds:1.15,t:0,kind:'climb'};}return undefined;}
    return undefined;
  };
  const go=(w:Way)=>{way=w;if(w.kind==='climb'){sound('climb');diving=false;sink=0;}};
  const under=(on:boolean)=>{diving=on;breath=0;};
  /** Eyes through the surface: rings, and a while with water in them. */
  const cross=(p:THREE.Vector3,down:boolean)=>{const hard=way?.kind==='jump';for(let i=0;i<(hard?3:1);i++)life.ring(p.x+(i?Math.cos(i*2.2)*.35:0),p.z+(i?Math.sin(i*2.2)*.35:0),hard?1.7-i*.4:.8);if(down){sound(hard?'jump':'under',undefined,undefined,hard?clamp((way!.from.y-1)/3.5,.55,1.6):.5);wet=0;}else{sound('rise');wet=1;}stage.remeter();};
  // ------------------------------------------------------------ hands
  /** How squarely something is looked at, 0 when it is out of reach; turning towards it is enough. */
  const facing=(p:THREE.Vector3,x:number,y:number,z:number,reach:number,cone=.80)=>{const dx=x-p.x,dy=y-p.y,dz=z-p.z,e=Math.hypot(dx,dz);if(e>reach||Math.abs(dy)>2.2)return 0;const flat=(dx*look.x+dz*look.z)/(Math.max(e,.05)*Math.max(Math.hypot(look.x,look.z),.001)),full=(dx*look.x+dy*look.y+dz*look.z)/Math.max(Math.hypot(dx,dy,dz),.01);return full>cone||flat>cone+.06&&full>cone-.24?Math.max(full,.05):0;};
  const [sx,sz]=SCREEN.at(5.275),[nx,nz]=facade(-3.1,.24),[bx,bz]=facade(-3.1,.4);
  const act=(text:string,short:string,run:()=>void):Act=>({text,short,act:run});
  const clap=()=>act('拍一下手','拍手',()=>{const k=claps%CLAPS.length;claps++;sound('clap',undefined,undefined,k);say(CLAPS[k]);});
  function choose(p:THREE.Vector3):Act|undefined{
    if(way||sitting)return undefined;if(card.held)return card.side==='front'?act('翻到背面','翻面',()=>card.turn()):act('把明信片放回去','放回',()=>card.away());
    if(diving)return act('浮上水面','浮起',()=>{under(false);say('哗啦。');});
    const s=here(p);if(!s)return undefined;
    if(s.place==='pool'){const w=about(a=>haul(p,a));if(w)return act(w.to.y-EYES>0?'撑着池沿上岸':'撑着池沿翻过去','上岸',()=>{go(w);say(w.to.y-EYES>0?'水从身上滴下来，一点也不冷。':'这边的水浅得多。');});
      if(look.y>.26&&float(p))return undefined;return act('吸一口气，潜下去','下潜',()=>{under(true);say(breathed?'水面在头顶合上了。':'水面在头顶合上了。抬头看看。');});}
    const things:readonly [number,number,number,number,number,()=>Act|undefined][]=[
      [sx,2.2,-sz,2.4,.86,()=>act('看看指示牌','看看',()=>say('Pool、Wave、Atrium。箭头只有一个，指着旁边的拱门。'))],
      [nx,.52,-nz,1.6,.62,()=>act(card.seen?'再看看那张明信片':'拿起毛巾上的明信片','拿起',()=>card.take())],
      [4.95,.9,2.62,1.6,.72,()=>act('拿一条毛巾','毛巾',()=>{sound('towel');wet=0;say(['叠得很整齐，还是热的。','拿走一条，架子上还是那么多。'][towels++%2]);})],
      [life.ball.x,.1,-life.ball.z,1.5,.66,()=>act('推一下皮球','推球',()=>{const [u,v]=ahead();life.ball.push(u,v,.95);sound('ball',life.ball.x,-life.ball.z);life.ring(life.ball.x,-life.ball.z,1);say('它转着圈，慢慢漂远了。');})],
    ];
    let best:Act|undefined,d=0;for(const [x,y,z,reach,cone,make] of things){const e=Math.abs(p.y-EYES-y)<1.4?facing(p,x,y,z,reach,cone):0;if(e>d){best=make();d=e;}}if(best)return best;
    const w=(s.place==='deck'||s.place==='basin'||s.place==='beach'||s.place==='balcony'||s.place==='steps'&&s.y>-.4)&&look.y<.45?about(a=>leap(p,a)):undefined;
    if(w)return act(s.place==='balcony'?'翻过栏杆，跳进水里':'跳进水里','跳水',()=>{go(w);say(s.place==='balcony'?'落得很慢，慢得来得及看一眼天窗。':'扑通。');});
    if((s.place==='mouth'||s.place==='den'||s.place==='bay'||s.place==='walk')&&look.y>-.35)return clap();
    return undefined;
  }
  let last:Act|undefined;
  // ------------------------------------------------------------ places to sit and lie
  /** On a deck chair at x, z (world) turned by a: head where the back rest is, looking past the feet. */
  const chair=(x:number,y:number,z:number,a:number,k:number,caption:string,back=.92):Place_=>{const c=Math.cos(a),s=Math.sin(a),l=-(.93*Math.cos(back)-.10)*k,d=.95;return {x:x+c*d*.2,z:z-s*d*.2,y,reach:1.5,seat:{position:new THREE.Vector3(x+c*l,y+(.36+.93*Math.sin(back)+.10)*k,z-s*l),yaw:Math.atan2(-c,s),pitch:-.02,label:'躺下，歇一会儿',caption}};};
  const outward=Math.atan2(-.5,Math.cos(Math.PI/6)),seat=(x:number,z:number,y:number,reach:number,eye:readonly [number,number],h:number,yaw:number,pitch:number,label:string,caption:string):Place_=>({x,z:-z,y,reach,seat:{position:new THREE.Vector3(eye[0],h,-eye[1]),yaw,pitch,label,caption}});
  const R=FACADE.round,D=(FACADE.door.a0+FACADE.door.a1)/2,hub=inWalk(HUB_D-.62,-.25),round=facade(R.a-.62,.10);
  const seats:readonly Place_[]=[
    chair(-2.46,Y.mezz,-13.12,1.05,.84,'从这里看出去，海和天是同一种蓝'),chair(.2,Y.mezz,-20.6,1.35,1,'玻璃外面有风，里面没有'),chair(-4.6,Y.mezz,-20.3,1.9,1,'帘子后面全是光'),
    chair(9.55,Y.deck,-9.1,.35,1,'毛巾已经替你铺好了',.78),chair(9.6,Y.deck,-5.3,-.04,1,'这把椅子上的毛巾，还是热的',.78),
    seat(...facade(R.a,.55),Y.floor,1.5,round,1.16,outward-.42,.03,'坐进圆窗里','圆窗里 · 棕榈的影子在水上'),
    seat(...inWalk(HUB_D-1.35,0),WALK.floor,1.15,hub,1.28,Math.atan2(-WALK.dir[0],WALK.dir[1]),.98,'坐到圆台上，抬头看','天光从很高的地方落下来'),
    seat(bx,bz,Y.beach,1.05,facade(-2.35,.34),1.24,outward,-.02,'坐到指示牌后面','没有人知道这里有一扇窗'),
    seat(...facade(D,-1.35),Y.deck-.17,1.5,facade(D,-1.30),.84,outward,.0,'坐在台阶上','水从最后一级台阶开始，就是海了'),
    seat(-4.35,-3.18,Y.deck,1.1,[-4.30,-3.12],1.25,-.42,.06,'坐下，看一会儿水','第一眼就想留下来的地方'),
  ];
  const raft:RoomSeat={position:new THREE.Vector3(),yaw:0,pitch:1.12,label:'躺下来，漂在水面上',caption:'云没有动，你也没有'},anchor=new THREE.Vector2();
  /** Enough room to lie on the water? */
  const float=(p:THREE.Vector3)=>!diving&&!way&&here(p)?.place==='pool'&&spotAt(p.x,-p.z,Y.floor)!.y===Y.floor&&!blocks(p.x,-p.z,.62,Y.floor);
  const near=(p:THREE.Vector3)=>{
    if(way||diving||card.held)return undefined;const y=p.y-EYES;for(const s of seats)if(Math.abs(s.y-y)<.5&&Math.hypot(s.x-p.x,s.z-p.z)<s.reach)return s.seat;
    if(sitting!==raft&&look.y>.26&&float(p)){raft.position.set(p.x,.17,p.z);anchor.set(p.x,p.z);const [u,v]=ahead();raft.yaw=Math.atan2(-u,v);return raft;}return sitting===raft?raft:undefined;
  };
  const play={
    card,get diving(){return diving;},get busy(){return !!way;},get sitting(){return sitting;},
    /** What holds the visitor up, and what stops them; a diver hangs lower. */
    ground:(x:number,z:number,previous:number)=>groundAt(x,-z,previous+sink)-(sink>0&&WET.includes(spotAt(x,-z,previous+sink)?.place??'deck')?sink:0),
    blocked:(x:number,z:number,r:number,previous:number)=>!!way||blocks(x,-z,r,previous+sink),
    hint:(p:THREE.Vector3)=>way?.kind==='jump'?'':hintAt(p.x,-p.z,feet(p),p.y<0),
    pace(){const s=here(at);return !s||s.y>-.1?1:s.place==='pool'||s.place==='steps'?diving?.72:.62:.84;},
    ambient():PoolAmbient{return {place:here(at)?.place??'deck',under:at.y<0?1:sitting===raft?.42:0,wade};},
    keepsake:{
      prompt:()=>undefined,use(){},reading:false,get carrying(){return card.held;},
      follow(camera:THREE.PerspectiveCamera,dt:number,seat?:RoomSeat){
        if(sitting!==seat){sitting=seat;stay=0;still=false;}camera.getWorldDirection(look);const lie=seat===raft,k=at.y<0?1:lie?.8:0;tilt+=(k-tilt)*Math.min(1,dt*1.6);
        if(tilt>.002){camera.rotation.z=tilt*(.014*Math.sin(now*.63)+.008*Math.sin(now*1.07+1));camera.rotation.y+=tilt*.006*Math.sin(now*.41);}
        if(lie&&dt>0){stay+=dt;raft.position.set(anchor.x+.42*Math.sin(stay*.052),.165+.012*Math.sin(now*1.25)+.006*Math.sin(now*2.1),anchor.y-.34*(1-Math.cos(stay*.043)));if(stay>17&&!still){still=true;say('云没有动。你也没有。');}}
        card.update(dt);
      },
      reset(){card.away(true);way=undefined;diving=false;sink=wet=wade=0;stage.drops.value=0;},
    } satisfies NonNullable<ThemeRoom['keepsake']>,
    props:{
      prompt(p:THREE.Vector3,f:THREE.Vector3){look.copy(f);last=choose(p);return last&&{text:last.text,short:last.short};},
      use(){const a=last;word=undefined;a?.act();const message=word??'';word=undefined;return {message};},
    } satisfies NonNullable<ThemeRoom['props']>,
    seat:near,
    murmurs(){if(!cues.length&&word===undefined)return undefined;const out={cues:[],poolCues:cues.splice(0),toast:word};word=undefined;return out;},
    /** Once a frame, with the eyes of the visitor: may move them. */
    update(dt:number,p:THREE.Vector3){
      now+=dt;const before=at.y,moved=Math.min(.6,Math.hypot(p.x-at.x,p.z-at.z));
      if(way){const w=way;w.t=Math.min(1,w.t+dt/w.seconds);const t=w.t;
        if(w.kind==='jump'){const h=w.from.y>4?.32:.42,rise=.30,e=t<rise?h*(1-(1-t/rise)**2):h-(h+w.from.y-w.to.y)*((t-rise)/(1-rise))**2;p.x=w.from.x+(w.to.x-w.from.x)*(t*.96+.04*smooth(0,1,t));p.z=w.from.z+(w.to.z-w.from.z)*(t*.96+.04*smooth(0,1,t));p.y=w.from.y+e;}
        else{const a=smooth(.30,1,t),b=1-(1-Math.min(1,t/.72))**2.4;p.x=w.from.x+(w.to.x-w.from.x)*a;p.z=w.from.z+(w.to.z-w.from.z)*a;p.y=w.from.y+(w.to.y+.05*Math.sin(Math.PI*t)-w.from.y)*b;}
        if(t>=1){way=undefined;if(w.kind==='jump'){sink=DIVE;diving=true;rest=.75;breath=-60;}}}
      else if(!sitting){
        if(rest>0){rest-=dt;if(rest<=0){under(false);}}
        // a diver goes where they look: a little deeper, a little higher
        const deep=diving?DIVE+clamp(-look.y*.55,-.26,.32)+.022*Math.sin(now*.9):0,was=sink;sink+=(deep-sink)*(1-Math.exp(-dt*(diving?2.6:3.4)));if(!diving&&sink<.004)sink=0;p.y-=sink-was;
        const s=spotAt(p.x,-p.z,feet(p));if(diving&&rest<=0&&(!s||!WET.includes(s.place)||s.y+EYES-DIVE>-.12))under(false);
        if(diving&&rest<=0){breath+=dt;if(breath>11&&!breathed){breathed=true;say('原来在这里，也可以呼吸。');}
          if(!looked&&Math.hypot(p.x-DEEP.x,-p.z-DEEP.z)<1.5&&look.y<-.1){looked=true;say('水底也开着一扇天窗。');}}
      }
      if((before<0)!==(p.y<0)&&Math.abs(before-p.y)<3)cross(p,p.y<0);
      at.copy(p);const s=here(p),speed=moved/Math.max(dt,.004);
      // wading: rings from the knees, or the shoulders
      const inWater=!!s&&s.y<-.02&&!way&&!sitting&&p.y>0;wade+=((inWater?Math.min(1,speed/1.7)*(s!.place==='beach'?.45:s!.place==='pool'?.8:1):0)-wade)*Math.min(1,dt*6);if(wade<1e-4)wade=0;
      if(inWater){walked+=moved;if(walked>(s!.place==='pool'?.62:.74)){walked=0;life.ring(p.x,p.z,s!.place==='beach'?.42:.85);if(SHALLOW.includes(s!.place))sound('wade',undefined,undefined,.5+.5*wade);}}
      if(wet>0)wet=Math.max(0,wet-dt/2.8);stage.drops.value=p.y<0?0:wet;
      // the ball, and its way home
      const near=!!s&&s.y<-.1&&p.y>0&&!sitting;if(life.update(dt,p.x,-p.z,near)){sound('ball',life.ball.x,-life.ball.z,.6);}
      if(life.ball.met&&life.ball.home==='lantern'&&s?.place==='den'&&toWalk(p.x,-p.z)[0]<13)life.ball.move(1.1,9.6);
      // now and then a drop falls from the ceiling
      nextDrip-=dt;if(nextDrip<0){nextDrip=5+Math.random()*13;const a=Math.random()*Math.PI*2,r=2+Math.random()*5,x=p.x+Math.cos(a)*r,z=-p.z+Math.sin(a)*r,q=spotAt(x,z,Y.floor);if(q&&q.y<-.02&&(q.place==='pool'||SHALLOW.includes(q.place))&&Math.hypot(x,z)>3.2){life.ring(x,-z,.34);sound('drip',x,-z);}}
    },
    dispose(){card.dispose();},
  };
  return play;
}
export type PoolPlay=ReturnType<typeof createPlay>;
