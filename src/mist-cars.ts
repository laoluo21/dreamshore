import * as THREE from 'three';
import {Batch,ENAMEL,CHROME,RUBBER,STEEL,GLASS,LIT,tint,addLights,type Lamp} from './mist-kit.ts';
import {TAU,OLD_CAR,axis,level,slope,type CarSignal,type XYZ} from './mist-plan.ts';
import type {Finish} from './mist-light.ts';

const black=0x101514,tyre=0x161816,nickel=0xc8c8ba,glass=0x14211c;
const power=(v:number,n:number)=>Math.sign(v)*Math.pow(Math.abs(v),n);
type Section=[number,number,number,number]; // height, half breadth, fore, aft
function skin(b:Batch,rings:Section[],c:number,e:number){
  b.shell(48,rings.length-1,(a,_t,j)=>{
    const [y,w,fore,aft]=rings[j],x=power(Math.sin(a),e);
    const z=(aft+fore)*.5+(aft-fore)*.5*power(Math.cos(a),e);
    return [x*w,y+.018*(1-x*x),z];
  },c,ENAMEL,2,1);
}
function makeBody(finish:Finish,c:number,variant:number,close:boolean){
  const b=new Batch(),root=new THREE.Group(),red:Lamp[]=[],white:Lamp[]=[];
  root.name=variant===0?'The last parked saloon':'Slow lane · '+variant;
  const roof=variant===1?tint(c,1.38):c;
  // Crown each panel separately. A faint break in the specular separates the boot and bonnet.
  skin(b,[[.245,.766,-2.19,2.18],[.296,.837,-2.24,2.22],[.49,.882,-2.27,2.273],
    [.603,.909,-2.285,2.293],[.676,.915,-2.285,2.286],[.803,.889,-2.252,2.243],
    [.867,.867,-2.19,2.216],[.901,.75,-2.14,2.143],[.903,.61,-1.58,1.612],[.887,.018,-.11,.54]],c,.188);
  skin(b,[[.86,.861,-1.184,1.567],[.902,.846,-1.12,1.54],[.964,.828,-1.026,1.423],
    [1.283,.727,-.55,1.016],[1.343,.699,-.48,.965],[1.377,.638,-.433,.911],
    [1.393,.516,-.393,.87],[1.41,.077,-.146,.507]],roof,.21);
  b.box(0,.327,0,1.62,.32,3.88,0x101312,RUBBER);
  // Slightly curved rear screen and bright, stepped weather seal.
  for(const end of [-1,1]){
    const rear=end>0,y1=rear?.948:.927,y2=1.319,z1=rear?1.526:-1.144,z2=rear?1.057:-.574;
    const p=(x:number,f:number):XYZ=>[x*(.748-.093*f),y1+(y2-y1)*f+.019*(1-x*x),z1+(z2-z1)*f+end*.052*(1-x*x)];
    for(let i=0;i<12;i++){
      const x=i/6-1,x2=x+1/6;
      b.quad(p(x,0),p(x2,0),p(x2,1),p(x,1),glass,GLASS);
    }
    for(const t of [0,1]){
      const line=Array.from({length:13},(_,i)=>p(i/6-1,t));
      b.sweep(line,.021,black,RUBBER,7);
      b.sweep(line.map(([x,y,z])=>[x,y+.008,z+end*.016]),.010,nickel,CHROME,6);
    }
    for(const x of [-1,1]){
      b.bar(p(x,0),p(x,1),.022,black,7,RUBBER);
      const q=p(x,0),a=p(x,1);
      b.bar([q[0],q[1],q[2]+end*.021],[a[0],a[1],a[2]+end*.021],.012,nickel,6,CHROME);
    }
    if(rear&&close)for(let j=1;j<8;j++)b.sweep(Array.from({length:9},(_,i)=>p(i/4-1,j/9)),.0011,0x23302c,RUBBER,3);
  }
  for(const side of [-1,1]){
    const x=(v:number)=>side*v;
    const sideWindow=(lo:number,hi:number,lt:number,rt:number)=>{
      const a:XYZ=[x(.841),.949,lo],d:XYZ=[x(.737),1.304,lt];
      const e:XYZ=[x(.841),.949,hi],f:XYZ=[x(.737),1.304,rt];
      b.quad(a,e,f,d,glass,GLASS);
      b.sweep([a,e,f,d,a],.021,black,RUBBER,6);
      b.sweep([a,e,f,d,a].map(v=>[v[0]+x(.016),v[1],v[2]]),.009,nickel,CHROME,5);
    };
    sideWindow(-.991,.119,-.474,.104);
    sideWindow(.204,1.322,.187,.920);
    b.bar([x(.859),.922,-1.148],[x(.859),.922,1.484],.017,nickel,6,CHROME);
    b.bar([x(.924),.658,-2.133],[x(.924),.658,2.136],.013,nickel,6,CHROME);
    b.bar([x(.878),.317,-1.036],[x(.878),.317,1.056],.023,nickel,6,CHROME);
    for(const q of [-1.055,.126,1.205])b.sweep([[x(.874),.902,q],[x(.919),.672,q],[x(.899),.52,q],[x(.844),.313,q]],.0059,black,RUBBER,4);
    for(const q of [-.079,.96])b.pipe([[x(.894),.785,q-.097],[x(.942),.795,q-.097],[x(.942),.795,q+.097],[x(.894),.785,q+.097]],.014,nickel,.027,6,CHROME);
    b.bar([x(.826),.99,-.847],[x(.987),1.05,-.881],.017,nickel,7,CHROME);
    b.ball(x(1.006),1.061,-.884,.091,.052,.039,c,ENAMEL,10,5);
    b.ball(x(1.006),1.063,-.857,.083,.044,.018,nickel,CHROME,9,5);
    for(const a of [-1.404,1.393]){
      const arch:XYZ[]=[];
      for(let i=0;i<=18;i++){
        const theta=Math.PI*i/18;
        arch.push([x(.921),.326+Math.sin(theta)*.38,a+Math.cos(theta)*.382]);
      }
      b.sweep(arch,.035,0x101313,RUBBER,5);
      b.sweep(arch.map(([x,y,z])=>[x+side*.022,y+.004,z]),.009,nickel,CHROME,5);
    }
    for(const end of [-1,1]){
      const z=end>0?2.313:-2.319;
      b.pipe([[x(.886),.458,z-end*.283],[x(.934),.458,z],[x(.672),.458,z],[x(.002),.462,z]],.067,nickel,.09,8,CHROME);
      b.bar([x(.018),.447,z+end*.041],[x(.848),.447,z+end*.041],.023,black,6,RUBBER);
    }
    const width=variant===1?.435:.345;
    b.box(x(.68),.633,2.285,width+.063,.202,.068,0x2f3129,CHROME);
    b.box(x(.68),.635,2.328,width+.035,.172,.017,black,RUBBER);
    for(let j=0;j<3;j++){
      const xl=x(.68+width*(j-1)/3),lens=j===2?0xb4331d:j===1?0x832416:0x5d5345;
      b.box(xl,.636,2.343,width/3-.005,.136,.023,lens,ENAMEL);
      for(let k=-2;k<=2;k++)b.box(xl,.636+k*.021,2.358,width/3-.009,.006,.011,tint(lens,1.31),STEEL);
      if(j===2||variant===1&&j===1){
        b.box(xl,.647,2.365,width*.211,.033,.008,close?0xc34124:0xe54d28,LIT);
        red.push({p:[xl,.647,2.378],size:close?.094:.118,col:0xff4623,gain:close?.74:1.01});
      }
    }
    b.box(x(.664),.649,-2.284,.445,.222,.044,nickel,CHROME);
    for(const off of [-.099,.099]){
      const a=x(.652+off);
      b.bar([a,.654,-2.314],[a,.654,-2.347],.099,0x2e3430,14,CHROME,true);
      b.ball(a,.654,-2.355,.084,.084,.011,0xc4b584,LIT,12,6);
      white.push({p:[a,.655,-2.371],size:.139,col:0xffddab,gain:.62});
    }
    b.bar([x(.668),.869,-2.15],[x(.696),.909,-1.118],.0065,black,5,RUBBER);
    if(close)b.bar([x(.703),.898,1.468],[x(.758),.884,2.152],.0064,0x171b18,5);
  }
  b.box(0,.652,-2.308,.876,.298,.076,black);
  for(let j=0;j<9;j++)b.box(0,.53+j*.031,-2.352,.85,.008,.036,nickel,CHROME);
  b.box(0,.341,2.272,.471,.163,.042,0x0f1211);
  b.box(0,.344,2.298,.401,.126,.013,0x494233,STEEL);
  for(let j=0;j<6;j++)b.box(-.14+j*.054,.35,2.313,.023,.064,.008,0x24261e,STEEL);
  b.box(0,.655,2.304,.88,.137,.02,0x121817,ENAMEL);
  b.box(0,.728,2.311,.87,.008,.012,nickel,CHROME);
  b.ball(0,.799,2.26,.031,.031,.036,nickel,CHROME);
  b.bar([-.58,.198,2.02],[-.58,.198,2.39],.041,0x65655c,9,CHROME,true);
  b.attach(root,finish.solid,'Coachwork · mouldings, triplex and bumpers');
  const wheelSet:THREE.Object3D[]=[];
  for(const side of [-1,1]){
    const x=(r:number)=>r*side;
    b.bar([x(-.103),0,0],[x(.074),0,0],.323,tyre,24,RUBBER,true);
    b.bar([x(.066),0,0],[x(.112),0,0],.296,tyre,24,RUBBER,true);
    b.bar([x(.114),0,0],[x(.127),0,0],.218,nickel,20,CHROME,true);
    b.bar([x(.125),0,0],[x(.134),0,0],.191,0x343732,20,STEEL,true);
    b.ball(x(.129),0,0,.043,.137,.137,nickel,CHROME,12,9);
    for(let j=0;j<10;j++){
      const a=j*TAU/10;
      b.bar([x(.141),.147*Math.cos(a),.147*Math.sin(a)],[x(.14),.208*Math.cos(a),.208*Math.sin(a)],.012,nickel,4,CHROME);
    }
    const wheel=b.geometry();
    for(const z of [-1.404,1.393]){
      const m=new THREE.Mesh(wheel,finish.solid);
      m.position.set(x(.834),.324,z);root.add(m);wheelSet.push(m);
    }
  }
  const tail=addLights(root,red,finish.lights,'Frosted brake lights');
  addLights(root,white,finish.lights,'Twin tungsten headlights');
  return {root,wheelSet,tail};
}
export function buildCars(parent:THREE.Object3D,finish:Finish,cars:CarSignal[]){
  const parked=makeBody(finish,0x18201f,0,true);
  parked.root.position.set(axis(OLD_CAR.s)+OLD_CAR.u,level(OLD_CAR.s),-OLD_CAR.s);parked.root.rotation.y=-.098;parked.root.scale.set(.846,.827,.853);
  parent.add(parked.root);
  const bodies=[0x28302c,0x646960,0x303830,0x57584b,0x6e6a5e,0x293838].map((c,i)=>{
    const body=makeBody(finish,c,i%3+1,false);parent.add(body.root);
    return body;
  });
  function update(){
    cars.forEach((car,i)=>{
      const {root,wheelSet,tail}=bodies[i];
      root.position.set(car.x,level(car.s)+.009,-car.s);
      root.rotation.set(Math.atan(slope(car.s)*Math.cos(car.heading)),car.heading,0,'YXZ');
      root.visible=car.s> -32.1&&car.s<360;
      for(const w of wheelSet)w.rotation.x=-car.s/.324;
      const size=tail.geometry.getAttribute('size');
      for(let j=0;j<size.count;j++)size.setX(j,.128+.072*car.stop);
      size.needsUpdate=true;
    });
  }
  update();return {update,bodies,parked};
}
