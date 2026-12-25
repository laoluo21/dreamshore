import * as THREE from 'three';
import { Paint, Sparks, TAU, texture, type Point } from './online-art.ts';
import { WALK_Y } from './online-park.ts';
import { WATER } from './online-render.ts';

type Block = (x:number,z:number,w:number,d:number)=>void;
export const PIER_X=-11.43;
export const PIER_END=-12.46;
const duckEgg='#bcefff', ivory='#fff2c6',blue='#2666ab',navy='#142556';
export function riversideExtras(scene:THREE.Scene,lights:Sparks,solid:Block) {
  const p=new Paint();
  // A walkable wooden landing. The low rails stay below the skyline.
  for(let j=0;j<26;j++){
    const z=-7.19-.21*j;
    p.box(PIER_X,WALK_Y-.069,z,2.42,.164,.205,'#864623',j%3?'#c48245':'#df9351','#563526');
    for(const s of [-1,1])p.box(PIER_X+s*1.04,WALK_Y+.016,z,.034,.009,.034,'#61311d');
  }
  for (const s of [-1,1]){
    const x=PIER_X+s*1.16;
    for(let i=0;i<5;i++){
      const z=-7.47-i*1.23;
      p.turn(x,z,[[WATER-.08,.1,navy],[.52,.081,blue],[.59,.098,duckEgg],[.61,.098,navy],[.642,.079,ivory],[.72,0,ivory]],9);
      if(i<4){
        for(let j=0;j<8;j++){
          const knot=(t:number):Point=>[x,.48-.204*Math.sin(t*Math.PI),z-1.23*t];
          p.rod(knot(j/8),knot((j+1)/8),.021,ivory);
        }
      }
      lights.add(x,.68,z,.61,.58,'#ffc356',.62);
    }
  }
  p.rod([PIER_X-1.16,.446,-12.39],[PIER_X+1.16,.446,-12.39],.036,duckEgg);
  p.finish(scene,'白鹭小码头 · 木栈道');
  gazebo(scene,lights,solid);
  kiosk(scene,lights,solid);
}

function gazebo(scene:THREE.Scene,lights:Sparks,solid:Block) {
  const p=new Paint(), x=-11.48,z=.364,n=8;
  const at=(j:number,r:number,y:number):Point=>[x+Math.sin(TAU*(j+.5)/n)*r,y,z+Math.cos(TAU*(j+.5)/n)*r];
  for(let i=0;i<n;i++){
    const [cx,,cz]=at(i,2.04,0);
    const bands:[number,number,string][]=[
      [-.12,.158,blue],[.18,.146,'#558edc'],[.23,.16,ivory],[.27,.108,blue],[2.085,.09,duckEgg],
      [2.12,.145,ivory],[2.19,.132,blue],[2.22,.145,'#f6f5ff'],[2.39,.21,'#5186d6']
    ];
    p.turn(cx,cz,bands,10,1,.33);
    solid(cx,cz,.248,.248);
    const a=at(i,2.216,-.008),b=at(i+1,2.216,-.008);
    p.quad(a,b,at(i+1,2.216,-.155),at(i,2.216,-.155),blue);
    p.quad(a,b,[x,-.008,z],[x,-.008,z],i%2?'#6c9ed1':'#6290c4');
    p.rod(at(i,2.04,2.24),at(i+1,2.04,2.24),.084,duckEgg);
    p.rod(at(i,2.04,2.09),at(i+1,2.04,2.09),.026,ivory);
    for(let j=1;j<=8;j++){
      const f=j/9;
      const [u,,w]=at(i,2.04,0),[v,,s]=at(i+1,2.04,0);
      p.box(u*(1-f)+v*f,2.176,w*(1-f)+s*f,.032,.16,.032,ivory);
    }
    const roof:[number,number,string][]=[
      [2.51,2.32,'#93ceff'],[2.45,2.37,navy],[2.39,2.42,duckEgg],
      [1.61,2.67,'#377dc5'],[.76,3.09,'#328ae8'],[.19,3.51,'#83caff'],[0,3.59,blue]
    ];
    for(let j=1;j<roof.length;j++){
      const [ra,ya,ca]=roof[j-1],[rb,yb,cb]=roof[j];
      p.quad(at(i,ra,ya),at(i+1,ra,ya),at(i+1,rb,yb),at(i,rb,yb),ca,ca,cb,cb);
      p.rod(at(i,ra,ya+.016),at(i,rb,yb+.016),.031,duckEgg);
    }
  }
  p.turn(x,z,[[3.49,.145,blue],[3.55,.181,ivory],[3.69,.068,blue],[3.963,.012,ivory]]);
  p.rod([x,3.36,z],[x,2.65,z],.047,navy);
  p.ball(x,2.511,z,.199,.24,.199,'#ffefae');
  lights.add(x,2.48,z,1.77,1.66,'#ffda90',.78);
  p.finish(scene,'蓝顶八角亭');
}

function kiosk(scene:THREE.Scene,lights:Sparks,solid:Block) {
  const p=new Paint(), x=11.8,z=2.73;
  const pink='#ed3863', cherry='#c72a50',mint='#30b6b4';
  solid(x,z,4.2,2.48);
  p.box(x,1.29,z,4.16,2.73,2.48,'#71c9d2',duckEgg,'#4fa1b8');
  p.box(x,1.27,z-1.255,4.205,2.58,.095,'#eee3ad');
  p.box(x,1.48,z-1.32,3.49,1.47,.085,'#285278');
  p.box(x,1.57,z-1.37,3.26,1.136,.07,'#3679a1','#529fc3',blue,'#23405e');
  p.box(x,.972,z-1.42,3.743,.118,.531,'#298da8','#bcf9ff');
  p.box(x,.83,z-1.344,4.13,.067,.054,pink);
  p.box(x,.216,z-1.342,4.13,.27,.06,mint);
  for(const side of [-1,1]){
    p.box(x+side*1.633,1.595,z-1.432,.091,1.156,.128,duckEgg);
    p.box(x+side*1.922,1.548,z-1.378,.077,2.317,.12,mint);
  }
  for(let i=0;i<18;i++){
    const at=x+(i-8.5)*.245;
    const stripe=i%2===0?pink:'#fff3bc';
    p.quad([at-.123,2.546,z-1.276],[at+.123,2.546,z-1.276],[at+.123,2.215,z-2.132],[at-.123,2.215,z-2.132],stripe);
    p.box(at,2.154,z-2.132,.246,.146,.063,stripe);
    p.ball(at,2.091,z-2.132,.125,.081,.036,stripe);
  }
  p.box(x,2.83,z,4.42,.6,2.75,cherry,'#fa8481');
  p.box(x,2.83,z-1.4,4.31,.509,.06,pink);
  p.box(x,3.181,z,4.537,.114,2.921,ivory,'#fffacd');
  p.box(x,2.524,z,4.487,.095,2.851,ivory);
  const sign=(name:string,at:number,y:number,depth:number,w:number,h:number,face:string)=>{
    const map=texture(200,36,c=>{
      c.font='bold 27px "PingFang SC", sans-serif'; c.fillStyle=face;
      c.textAlign='center';c.textBaseline='middle';c.fillText(name,100,19,190);
    });
    const label=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
    label.rotation.y=Math.PI; label.position.set(at,y,depth);scene.add(label);
  };
  sign('星 星 冷 饮 店',x,2.84,z-1.436,3.24,.497,'#fff7ca');
  p.box(x-.081,1.516,z-1.447,3.069,.064,.155,'#e5eff5');
  for(let i=0;i<13;i++){
    const k=x+(i-6)*.212;
    const label=['#ffd553','#f76365','#84d492','#9d7cd3'][i%4];
    p.turn(k,z-1.51,[[1.014,.073,label],[1.26,.072,label],[1.329,.029,'#c2ffff'],[1.356,.029,ivory]],8);
    p.turn(k,z-1.471,[[1.547,.073,ivory],[1.632,.081,label],[1.736,.071,label],[1.75,.061,duckEgg]],8);
  }
  for(const s of [-1,1]){
    p.box(x+s*1.22,1.992,z-1.536,.658,.053,.081,'#fffbd3');
    lights.add(x+s*1.22,1.99,z-1.57,1.8,.65,'#ffee76',.36);
  }
  const vm=x-2.876;
  solid(vm,z-.446,1.14,.948);
  p.box(vm,1.029,z-.446,1.14,2.164,.948,'#1e7eab',duckEgg,blue);
  p.box(vm,1.323,z-.937,1.013,1.284,.06,navy);
  p.box(vm,1.428,z-.983,.894,.927,.047,'#96e8fc');
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const k=vm+(i-2.5)*.141,y=.987+j*.303;
    p.box(k,y,z-1.033,.136,.035,.13,ivory);
    p.turn(k,z-1.06,[[y+.018,.05,blue],[y+.167,.049,[pink,'#44aa54','#fac927','#1d88bf'][(i+j)%4]],[y+.20,.046,ivory]],7);
    p.box(k,y+.079,z-1.117,.071,.042,.008,ivory);
    p.box(k,y-.053,z-1.112,.063,.022,.013,'#b6ffaa');
  }
  p.box(vm,.419,z-.944,.763,.26,.084,navy);
  p.box(vm,.451,z-.99,.662,.083,.029,'#305d70');
  p.box(vm,.805,z-.982,.745,.121,.05,'#a1ccdd');
  p.box(vm-.25,.805,z-1.029,.114,.052,.08,'#93ffbb');
  lights.add(vm,1.561,z-1.134,1.4,1.446,'#afeaff',.2);
  p.finish(scene,'星星冷饮店 · 汽水自动售货机');
}
