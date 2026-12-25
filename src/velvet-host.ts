import * as THREE from 'three';
import { Paint, TAU, texture, type Point } from './online-art.ts';

/** The face is painted in local head coordinates so the lashes and highlights
 * follow the curved cheeks as the bartender turns towards a visitor. */
function smile(ctx:CanvasRenderingContext2D,blink:boolean){
  ctx.clearRect(0,0,128,128);
  const oval=(x:number,y:number,w:number,h:number,col:string)=>{
    ctx.fillStyle=col;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill();
  };
  const path=(d:string,col:string)=>{ctx.fillStyle=col;ctx.fill(new Path2D(d));};
  const skin=ctx.createRadialGradient(63,71,21,64,64,72);
  skin.addColorStop(0,'#fff1cb');skin.addColorStop(.46,'#ffdea1');skin.addColorStop(.84,'#e99a57');skin.addColorStop(1,'#9f5135');
  ctx.fillStyle=skin;ctx.fillRect(0,0,128,128);
  for(const side of [-1,1]){
    ctx.save();
    if(side>0){ctx.translate(128,0);ctx.scale(-1,1);}
    path('M 14 46 Q 25 32 49 47 L 51 50 Q 28 41 14 48Z','#592c20');
    path('M 19 43 Q 28 37 43 44 Q 29 41 19 46Z','#a46336');
    oval(27,85,13,5,'#f6a872');oval(27,84,11,3,'#ffb891');
    for(let j=0;j<3;j++)oval(21+j*4,84,1.1,1.6,'#f99277');
    if(blink){
      path('M14 70 Q 26 78 51 68 Q 39 85 18 76 L12 70Z','#402425');
    }else{
      path('M13 59 Q 29 48 43 55 Q 53 61 52 78 Q 32 85 18 76Z','#4e261b');
      path('M17 64 Q 29 48 46 59 Q 51 67 50 77 Q 38 82 20 76Z','#fffbed');
      oval(35,67,12.8,13,'#131328');oval(35,68,11.1,11.7,'#173d97');
      oval(34,72,10,7,'#2d6edb');oval(34,73,8,6,'#66cbff');
      oval(35,65,8.2,10,'#110e24');oval(35,62,7,6,'#352773');
      path('M 14 61 Q 21 44 42 52 Q 50 55 52 66 Q 43 51 21 61 L 19 67 L 15 64 L10 57Z','#29191c');
      oval(30,60,4.5,5,'#fff');oval(42,70,2.1,2.4,'#fff');oval(30,74,1.8,1.3,'#b8ffff');
      path('M24 79 L45 79 Q36 82 24 79Z','#d38151');
    }
    ctx.restore();
  }
  path('M61 83 L 66 86 L 60 86Z','#be7549');oval(63,83,2.3,1.5,'#fff8d6');
  path('M40 92 Q63 96 88 92 Q65 126 40 92Z','#8d3621');
  path('M44 94 Q63 97 84 94 L77 100 Q66 102 50 99Z','#fffef0');
  path('M54 103 Q64 99 75 103 Q65 111 54 103Z','#ff8875');
  oval(64,111,6,1.7,'#edaa76');
}

export function velvetHost(scene:THREE.Scene,x:number,z:number){
  const body=new THREE.Group();body.position.set(x,0,z);body.name='微笑的调酒师';scene.add(body);
  const coat=new Paint();
  const pearl='#fffcf9',shade='#c1cadd',ink='#24192b',skin='#ffd69a';
  coat.turn(0,0,[[.06,.217,ink],[.84,.254,'#392340'],[1.08,.258,'#4f3142'],[1.13,.257,shade],[1.24,.263,pearl],[1.56,.34,pearl],[1.648,.306,pearl],[1.719,.155,shade],[1.83,.125,skin]],18,.72);
  coat.box(0,1.38,.215,.021,.47,.013,shade);
  for(let i=0;i<4;i++)coat.ball(0,1.485-i*.075,.23,.014,.014,.009,ink);
  for(const s of [-1,1]){
    coat.rod([s*.25,1.57,0],[s*.41,1.265,.127],.112,pearl,12);
    coat.ball(s*.267,1.548,.005,.133,.123,.124,pearl,12);
    coat.ball(s*.41,1.248,.125,.112,.11,.11,pearl);
    coat.rod([s*.41,1.248,.125],[s*.252,1.207,.4],.094,pearl,12);
    coat.rod([s*.304,1.22,.326],[s*.261,1.21,.413],.102,'#d8e0ef',12);
    coat.ball(s*.259,1.22,.404,.018,.019,.103,'#fbc562');
    coat.ball(s*.211,1.208,.478,.102,.057,.093,skin,12);
    for(let i=0;i<4;i++)coat.ball(s*(.144+i*.039),1.19,.54,.023,.028,.068,i===3?'#edb273':'#ffdea0');
    coat.quad([s*.03,1.62,.252],[s*.15,1.52,.23],[s*.201,1.69,.165],[s*.118,1.753,.12],pearl,shade,pearl,pearl);
    coat.quad([s*.02,1.597,.27],[s*.129,1.55,.253],[s*.14,1.675,.247],[s*.02,1.627,.27],'#190f19','#100e1e','#3c3046','#13111c');
    coat.rod([s*.083,1.63,.267],[s*.128,1.649,.265],.009,'#564252');
    coat.rod([s*.159,1.204,.163],[s*.178,1.513,.197],.018,'#dde1ee');
  }
  coat.ball(0,1.613,.275,.045,.04,.035,'#1a1222');
  coat.finish(body,'珍珠纽扣与丝绒领结');
  const head=new THREE.Group();body.add(head);head.position.set(0,2.052,0);
  head.name='栗色额发与蓝眼睛';
  const face=texture(128,128,c=>{if(typeof Path2D!=='undefined')smile(c,false);});
  const geo=new THREE.SphereGeometry(1,40,28),points=geo.getAttribute('position'),uv=geo.getAttribute('uv');
  for(let i=0;i<points.count;i++){
    const X=points.getX(i),Y=points.getY(i),Z=points.getZ(i);
    uv.setXY(i,.5+X*.513,.5+Y*.512);
    points.setXYZ(i,X*.386*(1+Math.min(Y+.19,0)*.3),Y*.395,Z*.354);
  }
  const skinMesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map:face,toneMapped:false}));
  skinMesh.name='笑脸';head.add(skinMesh);
  const p=new Paint();
  for(const s of [-1,1]){
    p.ball(s*.365,-.093,.018,.072,.104,.06,'#e99f60',12);
    p.ball(s*.39,-.091,.062,.046,.061,.02,'#d47c48',10);
    p.ball(s*.399,-.103,.077,.017,.036,.015,'#ffc281',10);
  }
  // The scalp continues behind the ears. A raised lacquer ridge, a cocoa
  // midtone, and an espresso outline are built into each swept lock.
  const core='#392020',rim='#1d1111';
  p.ball(0,.054,-.105,.421,.432,.349,core,22);
  p.ball(-.047,.298,-.019,.39,.24,.316,'#502b1d',18);
  const lock=(a:Point,b:Point,c:Point,width:number,light:boolean)=>{
    const right = new THREE.Vector3(c[1]-a[1],a[0]-c[0],0).normalize();
    const pts:Point[][]=[];
    const colors=light ? [rim,'#623020','#ac6645','#7c402b','#40211a',rim] : [rim,'#46261e','#764027','#572c20','#381c17',rim];
    for(let i=0;i<=12;i++){
      const t=i/12,j=1-t,w=(.45*j+Math.sin(t*Math.PI)*.75)*width;
      const strip:Point[]=[];
      for(const off of [-1,-.84,-.31,.05,.83,1]){
        strip.push([j*j*a[0]+2*t*j*b[0]+t*t*c[0]+right.x*w*off,
          j*j*a[1]+2*t*j*b[1]+t*t*c[1]+right.y*w*off,
          j*j*a[2]+2*t*j*b[2]+t*t*c[2]+Math.sqrt(1-off*off)*w*.48]);
      }
      pts.push(strip);
    }
    for(let j=0;j<12;j++)for(let i=0;i<5;i++){
      const tone=light&&i===1&&j===6?'#efc4a0':light&&i===1&&(j===5||j===7)?'#d99165':colors[i];
      p.quad(pts[j][i],pts[j][i+1],pts[j+1][i+1],pts[j+1][i],tone,i===0||i===4?rim:colors[i+1],tone,tone);
    }
  };
  for(const s of [-1,1]){
    lock([s*.19,.29,.01],[s*.414,.28,-.07],[s*.49,.03,-.112],.119,false);
    lock([s*.288,.223,.146],[s*.434,.088,.18],[s*.353,-.103,.119],.085,false);
    lock([s*.171,.262,.08],[s*.362,.369,.089],[s*.367,.489,-.11],.105,true);
  }
  lock([.21,.277,.072],[.29,.505,.136],[.02,.523,.033],.127,false);
  lock([.115,.322,.13],[-.045,.506,.109],[-.105,.65,.035],.114,true);
  lock([.105,.349,.221],[-.165,.502,.123],[-.432,.506,-.03],.124,true);
  lock([.094,.356,.204],[-.224,.394,.281],[-.53,.278,.09],.109,true);
  lock([-.048,.289,.244],[-.312,.337,.274],[-.49,.097,.127],.094,true);
  lock([.136,.254,.251],[-.235,.325,.344],[-.395,.001,.174],.111,true);
  lock([.141,.333,.207],[.034,.263,.393],[-.261,.137,.307],.085,true);
  lock([.153,.354,.2],[.144,.224,.365],[-.049,.138,.326],.067,true);
  lock([.163,.345,.2],[.345,.266,.256],[.361,.046,.166],.088,false);
  p.finish(head,'巧克力色的发梢');
  let closed=false,turn=.13;
  return {
    lookAt(pos:THREE.Vector3){turn=THREE.MathUtils.clamp(Math.atan2(pos.x-x,Math.max(.6,pos.z-z)),-.74,.74);},
    update(t:number){
      const blink=t%4.31<.162||t%10.7>10.57;
      if(blink!==closed&&typeof Path2D!=='undefined'){
        closed=blink;smile((face.image as HTMLCanvasElement).getContext('2d')!,blink);face.needsUpdate=true;
      }
      head.rotation.y=turn+.035*Math.sin(t*.79);
      head.rotation.x=.053+.019*Math.sin(t*1.46);
      head.rotation.z=.026*Math.cos(t*.83);
      head.position.y=2.052+.009*Math.sin(t*2.05);
    },
  };
}
