import * as THREE from 'three';
import { Paint, Sparks, TAU, glowMap, pixelIcon, sequence, type Point } from './online-art.ts';

const lilac='#a6a6ec',ice='#edfbff',deep='#4656bd',pearl='#fffaff',stem='#478019';
type Clock=THREE.IUniform<number>;
type Solid=(x:number,z:number,w:number,d:number)=>void;
export const back=-4.48;
export const posts=[-5.95,-3.024,-1.174,2.472,5.94];

/** Cream and pink roses with an outer whorl of petals and a rolled centre. */
function bloom(p:Paint,x:number,y:number,z:number,r:number,a:number,kind:number){
  const tones=[
    ['#ab133f','#e6265b','#ff81a1','#ffd8dd'],['#c63282','#f26ea8','#ffbedc','#fff2ff'],
    ['#dc87ac','#ffcece','#fffbfb','#fffef1'],['#a92c9b','#ea4e9b','#fc88ea','#ffdbf4']
  ][kind];
  const face=(u:number,v:number,d:number):Point=>[
    x+r*(u*Math.cos(a)+(.86*d-.51*v)*Math.sin(a)),y+r*(.86*v+.51*d),z+r*(-u*Math.sin(a)+(.86*d-.51*v)*Math.cos(a))
  ];
  for(let i=0;i<9;i++){
    const angle=i*2.4,rad=i<5?1:.59, h=i<5?.07:.37;
    const k=(side:number,f:number,out:number)=>face(
      (Math.sin(angle)*f+Math.cos(angle)*side)*rad,
      (Math.cos(angle)*f-Math.sin(angle)*side)*rad,h+out);
    const inner=tones[i<5?1:0], outer=tones[i<5?3:2];
    p.quad(k(-.46,.22,.02),k(-.66,.82,.12),k(0,1.11,.27),k(.64,.78,.16),inner,tones[2],outer,tones[2]);
    p.quad(k(-.46,.22,.02),k(.64,.78,.16),k(.47,.2,.1),k(0,.03,.01),inner,tones[2],inner,inner);
  }
  p.quad(face(-.27,-.18,.51),face(.18,-.21,.53),face(.3,.23,.57),face(-.13,.29,.56),tones[0],tones[0],tones[2],tones[1]);
}

export function garden(scene:THREE.Scene,clock:Clock,solid:Solid){
  const stone=new Paint(),leaves=new Paint(),petals=new Paint(), rand=sequence(21618);
  const gold=new Sparks(),pin=new Sparks(),spangles=new Sparks(),tiny=new Sparks();
  function leaf(x:number,y:number,z:number,r:number,a:number,lift:number){
    const dx=Math.sin(a)*r,dz=Math.cos(a)*r,u=rand();
    const base:Point=[x,y,z],tip:Point=[x+dx,y+lift*r,z+dz],mid:Point=[x+.63*dx,y+.105*r+lift*r*.56,z+.63*dz];
    for(const s of [-1,1]){
      const k:Point=[x+.54*dx+s*.28*dz,y+.5*lift*r,z+.54*dz-s*.28*dx];
      leaves.quad(base,k,tip,mid,'#24491e',s<0?'#4d9630':'#80b142',u<.3?'#e8ef83':'#b5df56','#699d24');
    }
  }
  function cluster(x:number,y:number,z:number,sz:number,a:number,kind:number){
    for(let j=0;j<6;j++)leaf(x,y-.37*sz,z,(1.11+rand())*sz,j*1.05+a,rand()*1.4-.5);
    bloom(petals,x,y,z,sz,a,kind);
  }
  function planter(x:number,z:number,w:number,d:number,large=false){
    const count=Math.ceil(w*d*36);
    const base=new Paint();
    base.box(x,.046,z,w,.09,d,'#94bbd8','#79aa45','#b6dded',deep);
    base.box(x,.088,z,w+.037,.022,d+.026,ice,pearl);
    base.finish(scene,'海棠与月季 · 白瓷花槽');
    solid(x,z,w-.012,d);
    for(let i=0;i<count;i++){
      const cx=x+w*1.036*(rand()-.5),cz=z+d*1.276*(rand()-.5);
      const h=.13+rand()*(large?.272:.135);
      for(let l=0;l<4;l++)leaf(cx,.077,cz,.105+rand()*.142,l*1.6,rand()*1.14+.28);
      const size=(large?.111:.056)+rand()*(large?.083:.059);
      const type=large?Math.floor(rand()*2.6):1+Math.floor(rand()*3);
      cluster(cx,h+.021,cz,size,(rand()-.5)*1.83,type);
      if(i%3===0){
        const d=.078+rand()*.098;
        tiny.add(cx+.07,h+.064,cz+.053,d,d,rand()<.5?'#fffef7':'#f5a2d8');
      }
      if(i%8===0)pin.add(cx,h+.105,cz+.066,.41,.41,'#fff2ff',1.05,rand()*30);
    }
  }
  function railing(x:number,z:number,x2:number,z2:number){
    const len=Math.hypot(x2-x,z2-z),n=Math.round(len/.577);
    const at=(i:number,h:number):Point=>[x+i*(x2-x)/n,h,z+i*(z2-z)/n];
    for(const [h,r,c] of [[.048,.072,deep],[.096,.053,lilac],[.133,.035,ice],[.883,.044,deep],[.933,.046,pearl],[.967,.023,lilac]] as const){
      stone.rod(at(0,h),at(n,h),r,c,8);
    }
    for(let i=0;i<=n;i++){
      const [cx,,cz]=at(i,0);
      stone.turn(cx,cz,[[.08,.089,deep],[.144,.079,lilac],[.17,.074,ice],[.21,.065,pearl],[.28,.053,lilac],
        [.38,.064,pearl],[.57,.046,ice],[.685,.057,lilac],[.743,.071,pearl],[.794,.069,ice],[.838,.049,lilac],[.878,.065,pearl]],9,1,.47);
      if(i===n)break;
      let last=at(i,1.026);
      for(let b=1;b<=12;b++){
        const k=b/12,spot=at(i+k,.958+Math.cos(2*k*Math.PI)*.076);
        stone.rod(last,spot,.009,stem,4);last=spot;
        if(b%3===1)cluster(...spot,.042+.017*rand(),(rand()-.5)*2,b===7?2:1);
      }
    }
  }
  railing(-6.99,back,6.99,back);
  for(const s of [-1,1]){
    railing(6.99*s,back,6.99*s,6.04);railing(6.99*s,6.04,s*1.108,6.04);
  }
  function pillar(x:number,z:number){
    const h=3.12;
    stone.turn(x,z,[[.004,.191,deep],[.02,.192,lilac],[.06,.187,pearl],[.115,.16,ice],[.14,.15,lilac],[.161,.165,pearl],
      [.215,.132,ice],[.26,.141,lilac],[.282,.119,pearl],[h-.14,.114,ice],[h-.12,.13,deep],[h-.115,.143,pearl],
      [h-.09,.12,lilac],[h-.04,.143,ice],[h,.18,pearl],[h+.055,.18,lilac]],12,1,.75);
    for(const y of [.28,1.221,2.241,2.94]){
      stone.turn(x,z,[[y-.031,.126,deep],[y-.02,.143,lilac],[y+.008,.143,ice],[y+.024,.118,pearl]],12,1,.54);
    }
    for(let j=0;j<9;j++){
      const a=j/9*TAU,ux=x+.117*Math.cos(a),uz=z+.117*Math.sin(a);
      stone.rod([ux,.274,uz],[ux,2.923,uz],.0075,j%3===0?'#fcfcff':'#b4b7ec',5);
    }
    let last:Point=[x,.035,z+.149];
    for(let j=1;j<145;j++){
      const y=.036+j*.0212,a=.286*j+x*3;
      const nx=x+.145*Math.sin(a),nz=z+.145*Math.cos(a);
      const here:Point=[nx,y,nz];
      leaves.rod(last,here,.008,stem,4);
      if(j>2&&j%4===0){
        const sz=.042+.03*rand();
        cluster(nx+.031*Math.sin(a),y,nz+.031*Math.cos(a),sz,a,j%12===0?2:1);
      }
      last=here;
    }
    for(let i=0;i<18;i++){
      const a=TAU*rand(),r=rand()*.219+.144;
      cluster(x+r*Math.cos(a),.078+rand()*.1,z+r*Math.sin(a),.046+rand()*.05,Math.PI*.72-a,i%4);
    }
    solid(x,z,.363,.363);
  }
  const line=.844;
  for(const x of posts)pillar(x,line);
  for(const s of [-1,1]){
    pillar(s*5.94,-3.763);pillar(s*5.94,5.515);pillar(s*1.306,5.918);
    planter(s*5.94,line,1.29,.594);planter(s*5.811,-3.893,1.68,.65,true);
    planter(s*4.63,5.654,2.96,.586);planter(s*6.54,2.721,.597,2.08);
  }
  planter(-.14,back+.394,2.47,.63,true);
  planter(-3.694,back+.403,1.514,.52,true);
  planter(-1.174,line,1.247,.509);
  planter(2.553,line,1.934,.536);
  // Low blossoms only at the edges of the approach. Keep a clear central aisle.
  planter(-1.44,2.672,1.081,.37);planter(1.54,2.71,1.452,.368);
  planter(-3.55,3.46,1.83,.43);planter(4.24,3.59,1.85,.44);
  // Arched porcelain brackets with amethyst edges and scalloped lace.
  for(const z of [line,5.87]){
    for(const h of [3.158,3.286]){
      stone.box(0,h,z,12.37,.138,.235,ice,'#ffffff',lilac,'#9bafe1');
      stone.rod([-6.102,h+.027,z+.12],[6.102,h+.027,z+.12],.026,pearl,8);
    }
    for(const x of z===line?posts:[-5.94,-1.306,1.306,5.94]){
      for(const side of [-1,1]){
        let prev:Point=[x,2.777,z];
        for(let j=1;j<=12;j++){
          const t=j/12;
          const next:Point=[x+side*(.103+.365*t*t),2.739+.385*Math.sin(t*Math.PI/2),z];
          stone.rod(prev,next,.043,ice);prev=next;
        }
        stone.ball(x+side*.485,3.044,z,.071,.078,.062,pearl);
      }
    }
    for(let i=-35;i<36;i++){
      const x=i*.165, sz=.8+rand()*.35;
      const pt:Point=[x,3.139,z];
      stone.quad(pt,[x-.09,3.095,z],[x,3.081-.086*sz,z],[x+.09,3.095,z],ice,lilac,ice,pearl);
      if(i%2&&rand()>.5)continue;
      const h=.11+rand()**1.43*.59;
      for(let j=0;j<h/.028;j++){
        const cy=3.062-j*.028;
        stone.quad([x-.006,cy,z],[x,cy+.009,z],[x+.006,cy,z],[x,cy-.009,z],ice,ice,pearl,lilac);
      }
      const y=3.064-h;
      stone.turn(x,z,[[y-.049,0,ice],[y,.026,pearl],[y+.041,0,'#b4fcff']],5,1,.46);
      pin.add(x,y,z+.014,.241,.255,'#f9ffff',.79,rand()*32);
    }
  }
  for(const side of [-1,1]){
    const x=5.94*side;
    stone.box(x,3.188,1.086,.233,.196,9.95,pearl,pearl,ice,lilac);
    for(let j=0;j<11;j++){
      const z=1.57+j*.387;
      stone.box(x,3.203,z,1.47,.12,.104,pearl,ice,ice,lilac);
      if(j%2)for(let i=0;i<6;i++)cluster(x+(rand()-.5)*1.28,3.179,z+.036,.092,(rand()-.5)*2,1);
    }
  }
  for(let i=0;i<160;i++){
    const x=(rand()-.5)*15,y=rand()*3.89+.036,z=rand()*7.76-4.3,r=rand()*.182+.175;
    if(i%5===0)spangles.add(x,y,z,r*.47,r*.47,'#f4ffff',.88,rand()*30);
    else if(i%3===0)pin.add(x,y,z,r,r,'#e7ffff',.78,rand()*28);
    else gold.add(x,y,z,r*.73,r*.73,'#c4fcff',.55,rand()*32);
  }
  for(const [x,y,z,r] of [[-1.04,2.743,.824,.81],[2.88,2.68,.576,.99],[1.155,2.957,.76,.64],
    [-1.193,.465,1.75,.737],[1.56,.341,1.417,.63],[.158,.22,1.986,.602],[-.555,.041,1.863,.498]]){
    pin.add(x,y,z,r,r,'#fffaff',.82,rand()*25);
  }
  stone.finish(scene,'白瓷拱廊 · 垂珠与栏杆');
  leaves.finish(scene,'青藤与花叶');petals.finish(scene,'五月的蔷薇花瓣');
  pin.finish(scene,'水晶折光',glowMap(true),clock);
  gold.finish(scene,'花粉',glowMap(),clock);
  spangles.finish(scene,'空心菱光',pixelIcon(['...o...','..ooo..','.oo.oo.','oo...oo','.oo.oo.','..ooo..','...o...'],{o:'#ffffff'}),clock);
  tiny.finish(scene,'花簇',pixelIcon(['..pp.pp..','.pwwppwp.','ppwwwwppp','.pwwywwp.','..wyypw..','.ppwwwwp.','.pwwpppp.','..pp..p..'],{w:'#fff6fe',p:'#ff93c8',y:'#ffd474'}),clock,false);
}
