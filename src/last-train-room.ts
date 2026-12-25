import * as THREE from 'three';
import type {DreamDoor} from './portals.ts';
import type {RoomSeat,ThemeRoom} from './room-kit.ts';
import {CAR,bayZ} from './last-train-kit.ts';
import {drawPrints} from './last-train-prints.ts';
import {createLight} from './last-train-light.ts';
import {createTrainStage} from './last-train-stage.ts';
import {createSea,WATER} from './last-train-sea.ts';
import {createCarriage} from './last-train-carriage.ts';
import {CAKE,CAT,TICKET,createBelongings} from './last-train-belongings.ts';
import {createScenery} from './last-train-scenery.ts';
import {Journey,hourAt,phaseAt,speedAt,stationHint,travelled} from './last-train-journey.ts';

const {W,B,Z0,BAYS,ZE,DOOR}=CAR;
const WALL_CLOCK=new THREE.Vector3(0,2.325,ZE+.1);
const box=(x0:number,z0:number,x1:number,z1:number)=>new THREE.Box3(new THREE.Vector3(x0,0,z0),new THREE.Vector3(x1,2,z1));

/** Benches, tables, the two doorways, and what stands on the floor. */
function furniture(){
  const list:THREE.Box3[]=[];
  for(const s of [-1,1]){
    const span=(a:number,b:number,z0:number,z1:number)=>list.push(s<0?box(-b,z0,-a,z1):box(a,z0,b,z1));
    for(let i=0;i<=BAYS;i++){const z=Z0-i*B;span(.5,W,z-(i<BAYS?.52:.05),z+(i>0?.52:.05));}
    for(let i=0;i<BAYS;i++)span(1.03,W,bayZ(i)-.29,bayZ(i)+.29);
    for(const z of [ZE,DOOR])span(.5,W+.2,z-.07,z+.07);
  }
  list.push(box(1.07,-14.9,W,-14.34),box(-1.5,4.84,-.92,5.7),box(-1.13,-16.72,-.77,-16.38),box(1.10,-17.05,1.34,-16.80));
  return list;
}

/** Places somebody is still keeping: bay, side, and which of the two benches. */
const taken=[[0,-1,-1],[2,1,1],[2,-1,-1],[6,-1,-1],[9,-1,-1]];
const captions:Record<string,string>={
  '0,-1':'橘子汽水还冒着泡','0,1':'搪瓷缸里的茶还是烫的','1,-1':'随身听里那盘磁带，写着别洗掉','1,1':'汽水瓶里插着路边的野花',
  '2,-1':'对面坐着一只兔子','2,1':'暑假作业还差最后两页','3,-1':'桌上放着一张去昨天的车票','3,1':'饭盒是热的',
  '4,-1':'报上说，明天还是夏天','4,1':'金鱼也在看海','5,-1':'这盘棋，还没有下完','5,1':'橘子味一路跟到窗边',
  '6,-1':'书包占着对面的座位','6,1':'蜡烛还没有人吹','7,-1':'收音机里唱着听过的歌','7,1':'橘子剥好了，给你留着',
  '8,-1':'成绩单折成了纸飞机','8,1':'漫画翻到第七册','9,-1':'猫睡在对面，别吵醒它','9,1':'草帽的主人去看海了',
};

/** 13 · A hard-seat carriage crosses a shallow sea, from today back to yesterday and further. */
export function createLastTrainRoom(scene:THREE.Scene):ThemeRoom{
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  const print=drawPrints(),light=createLight(print),journey=new Journey(),clock={value:.41};
  scene.userData.gpuTimes=[clock];
  let sea:ReturnType<typeof createSea>,car:ReturnType<typeof createCarriage>,things:ReturnType<typeof createBelongings>,view:ReturnType<typeof createScenery>;
  let now=clock.value,hour=hourAt(now),lastMetres=0,lastClock=0;
  const ride={metres:travelled(now),speed:speedAt(now)};
  const advance=()=>{
    now=journey.at(clock.value);hour=hourAt(now);
    ride.metres=travelled(now);
    // While the wall clock is being wound the train really does cover the ground.
    const dt=clock.value-lastClock;if(dt>0&&dt<.5)ride.speed=journey.rushing?(ride.metres-lastMetres)/dt:speedAt(now);else if(dt!==0)ride.speed=speedAt(now);
    lastMetres=ride.metres;lastClock=clock.value;
    light.advance(now,journey.rushing);sea.update();car.update(clock.value,hour);things.update(clock.value,speedAt(now));view.update(now);
  };
  const stage=createTrainStage(scene,light,WATER,advance);
  sea=createSea(scene,light,stage.mirrorMap,stage.mirrorOn);car=createCarriage(scene,light);things=createBelongings(scene,light,car.skin);view=createScenery(scene,sea.prop);
  advance();
  if(typeof window!=='undefined'){
    const base=(import.meta as unknown as {env:{BASE_URL:string}}).env.BASE_URL;
    scene.userData.assetsReady=new THREE.TextureLoader().loadAsync(base+'assets/last-train/clouds.webp')
      .then(t=>{t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;stage.setClouds(t);})
      // A clear sky is still a sky. The journey doesn't depend on the clouds.
      .catch(error=>console.warn('Cloud panorama unavailable:',error));
  }

  const calm=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size=new THREE.Vector2(),look=new THREE.Vector3(0,0,-1),eye=new THREE.Vector3(),turn=new THREE.Quaternion(),roll=new THREE.Quaternion(),axis=new THREE.Vector3(0,0,1);
  let looking=false,drawn=0,door:DreamDoor|undefined;

  const seats=new Map<string,RoomSeat>();
  for(let i=0;i<BAYS;i++)for(const side of [-1,1])for(const end of [-1,1]){
    if(taken.some(([a,b,c])=>a===i&&b===side&&c===end))continue;
    // The bench at the +z end faces the back of the train; its opposite faces the way we are going.
    const lean=side*(end>0?-.98:-(Math.PI-.98));
    seats.set(`${i},${side},${end}`,{position:new THREE.Vector3(side*1.0,1.24,bayZ(i)+end*.52),yaw:lean,pitch:-.035,
      label:end>0?'坐到窗边 · 倒着坐，看风景慢慢走远':'坐到窗边 · 顺着开，看风景迎面过来',caption:captions[`${i},${side}`]});
  }
  const stool:RoomSeat={position:new THREE.Vector3(-.80,1.16,-16.42),yaw:-.10,pitch:-.05,label:'在小凳上坐下，看铁轨退进海里',caption:'坐在车尾，看铁轨一直退进海里'};
  const flat=new THREE.Vector3();
  const facing=(p:THREE.Vector3,f:THREE.Vector3,to:THREE.Vector3,reach:number,cone:number)=>{flat.copy(to).sub(p);const d=flat.length();return d<reach&&flat.dot(f)>cone*d;};
  type Use={text:string;short:string;act:()=>{message:string;sound?:'wind'|'breath'|'purr'|'paper'}};
  const choose=(p:THREE.Vector3,f:THREE.Vector3):Use|undefined=>{
    if(things.holding)return {text:'把车票放回桌上',short:'放回',act:()=>{things.takeTicket();return {message:'车票放回了靠窗的桌上。',sound:'paper'};}};
    if(facing(p,f,WALL_CLOCK,2.5,.86))return {text:'拨快挂钟 · 赶往下一站',short:'拨钟',act:()=>{const s=journey.windForward(clock.value);return {message:`前方到站 · ${s.name} · ${s.hour}`,sound:'wind'};}};
    if(facing(p,f,TICKET,1.75,.93))return {text:'拿起桌上的车票',short:'拿起',act:()=>{things.takeTicket();return {message:'今天 → 昨天 · 梦里有效，过站不作废',sound:'paper'};}};
    if(things.lit&&facing(p,f,CAKE,1.75,.93))return {text:'许个愿，吹灭蜡烛',short:'许愿',act:()=>{things.blow();return {message:'愿望收到了，会在昨天实现。',sound:'breath'};}};
    if(facing(p,f,CAT,1.75,.93))return {text:'轻轻摸一下猫',short:'摸摸',act:()=>{things.pet();return {message:'它没有醒，只是咕噜了一声。',sound:'purr'};}};
    return undefined;
  };
  let target:Use|undefined;

  return {
    id:'last-train',name:'开往昨天',english:'LAST TRAIN TO YESTERDAY',time:'16:20',
    entry:{position:[0,1.7,4.55],yaw:0,pitch:-.03,fov:62},
    startViews:{window:{position:[.18,1.7,bayZ(1)],yaw:-1.2,pitch:-.06},balcony:{position:[0,1.7,-16.6],yaw:0,pitch:-.05},
      clock:{position:[0,1.7,ZE+1.9],yaw:0,pitch:.24},exit:{position:[0,1.7,4.7],yaw:Math.PI,pitch:-.03}},
    bounds:{minX:-1.32,maxX:1.32,minZ:-17.24,maxZ:5.6},colliders:furniture(),
    groundAt:()=>0,
    seat(p){
      if(Math.hypot(p.x+.80,p.z+16.42)<.95&&p.z<DOOR-.1)return stool;
      if(p.z>Z0-.1||p.z<ZE+.2)return undefined;
      // From the aisle, the bay one is looking into; standing between the benches, that bay.
      const inside=Math.abs(p.x)>.3;
      if(!inside&&looking&&Math.abs(look.x)<.5)return undefined;
      const side=inside||!looking?(p.x>.02?1:-1):look.x>0?1:-1,i=Math.min(BAYS-1,Math.max(0,Math.floor((Z0-p.z)/B)));
      if(Math.abs(p.z-bayZ(i))>.72)return undefined;
      const end=looking&&look.z>.12?-1:1;
      return seats.get(`${i},${side},${end}`)??seats.get(`${i},${side},${-end}`);
    },
    props:{
      prompt(p,f){target=choose(p,f);return target;},
      use(){return target?.act()??{message:''};},
    },
    ride,
    clockLabel:()=>hour,
    daylight(){const p=phaseAt(now);return p<.80||p>2.93;},
    locationHint(p){
      const s=stationHint(now);
      if(journey.rushing)return `列车正在赶往 · ${s.next.name}`;
      if(s.at)return `正在经过 · ${s.at.name}站`;
      if(p.z<DOOR)return '车尾的阳台 · 来时的路都在水里';
      if(p.z<ZE)return '过道尽头的门开着，外面是海';
      if(p.z<ZE+2.4)return '抬头看挂钟，拨快它就去下一站';
      return `下一站 · ${s.next.name} · 靠窗的座位都空着`;
    },
    finishDoor(d){door=d;d.group.visible=false;},
    update(t){clock.value=t;advance();if(door)car.slide(door.progress);},
    render(renderer,camera,graphics){
      const dt=Math.min(.1,Math.max(0,clock.value-drawn));drawn=clock.value;
      camera.getWorldDirection(look);looking=true;
      eye.copy(camera.position);turn.copy(camera.quaternion);
      if(!calm){
        // The carriage rides on soft springs: millimetres, felt more than seen.
        const t=clock.value,k=.35+.65*Math.min(1.6,ride.speed/15.5);
        camera.position.y+=k*(.0032*Math.sin(t*4.1)+.0018*Math.sin(t*7.7+1));camera.position.x+=k*.0036*Math.sin(t*1.9);
        camera.quaternion.multiply(roll.setFromAxisAngle(axis,k*.0016*Math.sin(t*1.9+.6)));
      }
      things.present(camera,dt);
      sea.pixel.value=car.pixel.value=renderer.getDrawingBufferSize(size).y;sea.follow(camera.position);
      try{stage.render(renderer,camera,graphics);}finally{camera.position.copy(eye);camera.quaternion.copy(turn);camera.updateMatrixWorld();}
    },
    dispose(){stage.dispose();print.dispose();}
  };
}
