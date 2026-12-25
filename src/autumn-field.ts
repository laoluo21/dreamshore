import * as THREE from 'three';
import { Paint, Sparks, TAU, pixelIcon, sequence, type Point } from './online-art.ts';
import { autumnFloor, SHORE, trail, trailWidth, type AutumnClock } from './autumn-coast.ts';

export function wheatEdge(z:number){return trail(z)-trailWidth(z)-.21-.4*(1-THREE.MathUtils.smoothstep(z,-5,-3.3));}

function orchard(scene:THREE.Scene,clock:AutumnClock){
  const rand=sequence(1052),p=new Paint();
  // Folded silver grass plumes. The stem bases stay rooted as the upper leaves sway.
  for(let k=0;k<2010;k++){
    const z=-3.25+rand()*9.55,x=wheatEdge(z)-.12-rand()**1.4*(6.34+wheatEdge(z));
    const y=autumnFloor(x,z),height=1.075+rand()*.621+.139*Math.sin(x*5+z*1.37);
    const w=.005+rand()*.008,lean=.046+rand()*.16;
    const t=height*.82,dx=(rand()-.5)*.134;
    p.quad([x-w,y,z],[x+w,y,z],[x+w+dx,y+t,z],[x-w+dx,y+t,z],'#a04d10','#d99830','#ffda82','#ffd37d');
    for(let j=0;j<3;j++){
      const s=(j%2===0?1:-1),a=.21+rand()*.563,dy=.107+rand()*.289;
      const xx=x+dx*a/t,reach=(.059+rand()*.113)*s;
      p.quad([xx,y+a,z],[xx+reach*.71,y+a+dy*.61,z+.03],[xx+reach,y+a+dy,z],[xx+reach*.35,y+a+dy*.63,z+.01],
        '#e99b33','#ffcc5d','#fff7d4','#fff3b1');
    }
    const tip=(v:number,xoff:number,zoff=0):Point=>[x+dx+v*v*lean+xoff,y+t+(height-t)*v,z+zoff];
    const tone=k%6===0?'#fff0c0':k%5===0?'#ffd697':'#fff9ec';
    for(let j=0;j<5;j++){
      const t=j*.2,r=.014+rand()*.017;
      p.quad(tip(t,-.009),tip(t,r,.008),tip(t+.31,r+.01,.009),tip(t+.17,-.012),'#ffcb82',tone,tone,tone);
      p.quad(tip(t,-r,-.009),tip(t,.009),tip(t+.16,.007),tip(t+.22,-r-.029,-.022),'#ffd284',tone,tone,tone);
    }
  }
  const stalks=p.finish(scene,'芒草 · 风吹银穗');
  stalks.material.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;
    shader.vertexShader='uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      float size=max(0.,position.y+.59*(1.-smoothstep(-1.24,4.32,position.z)));
      transformed.x+=size*size*(.027*sin(2.13*position.z+position.x*1.35-clock*1.18)+.017*cos(position.x-clock*1.71));
    `);
  };
  const grass=new Paint(),glints=new Sparks(),florets=new Sparks();
  for(let i=0;i<7500;i++){
    const x=rand()*22-9,z=rand()*13.25-7.29;
    if(Math.abs(x-trail(z))<trailWidth(z)*1.07||z>-3.36&&x<wheatEdge(z))continue;
    const y=autumnFloor(x,z),h=.021+rand()*.062;
    const color=i%3?'#ffdb4d':'#ed8c0b';
    grass.quad([x-.016,y,z],[x+.012,y,z],[x+.041,y+h,z],[x+.001,y+.43*h,z],'#e78511',color,color,color);
    if(i%3===0){
      const w=.037+rand()*.068;
      florets.add(x,y+.029,z,w,w*.85,i%2?'#ffe46c':'#ffef9b',.68);
    }
    if(i%12===0)glints.add(x,y+h+.01,z,h,h,'#fffbc2',.55,rand()*TAU);
  }
  grass.finish(scene,'金色草甸');
  florets.finish(scene,'草间小野花',pixelIcon(['..w...','w.ww..','.wwww.','..w..w','.w....'],{w:'#ffffff'}),clock,false);
  glints.finish(scene,'夕阳下的草尖',pixelIcon(['..w..','..w..','wwwww','..w..','..w..'],{w:'#ffffff'}),clock);
}

function gable(p:Paint,x:number,z:number){
  const y=autumnFloor(x,z), w=1.38,h=1.885,roof=3.788;
  const cream='#fff1ce',edge='#ae6d38',shadow='#b86837';
  p.box(x,y+h/2,z-1.16,w*2,h,2.32,cream,cream,'#dea563','#ffd999');
  for(const face of [z+.006,z-2.326]){
    p.quad([x-w,y+h,face],[x+w,y+h,face],[x+.04,y+roof,face],[x-.04,y+roof,face],cream);
  }
  const rand=sequence(512);
  for(let i=0;i<91;i++){
    const a=(rand()-.5)*2.53,b=.15+rand()*(3.26-Math.abs(a)*1.22);
    p.box(x+a,y+b,z+.012,.029+rand()*.063,.035+rand()*.031,.011,i%2?'#efd29d':'#f8dfad');
  }
  for(const s of [-1,1]){
    const at=(v:number,d:number,extra=0):Point=>[x+s*v*1.628,y+roof-v*2.275+.089*Math.sin(v*4.13)+extra,z+.245-d];
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      p.quad(at(a,0),at(b,0),at(b,2.79),at(a,2.79),'#d42e0d','#ef4012','#b51d0a','#d3310b');
      p.quad(at(a,0),at(b,0),at(b,0,-.19),at(a,0,-.19),'#d0210b','#b40d05','#950800','#9e1309');
      p.quad(at(a,0,-.19),at(b,0,-.19),at(b,2.79,-.19),at(a,2.79,-.19),'#862308');
      p.rod(at(a,0),at(b,0),.041,'#cf2303',6);
      for(let k=0;k<8;k++){
        const c=k*.35+.12;
        p.rod(at(a,c,.008),at(b,c,.008),.012,'#df3c0a',5);
      }
    }
    p.box(x+s*1.34,y+.83,z+.04,.072,1.68,.09,shadow);
    p.box(x+s*.888,y+1.179,z+.031,.37,.657,.047,edge);
    p.box(x+s*.888,y+1.17,z+.064,.289,.56,.044,'#f8b057');
    p.box(x+s*.888,y+1.17,z+.11,.036,.58,.035,shadow);
    p.box(x+s*.888,y+1.17,z+.11,.31,.037,.035,shadow);
  }
  p.rod([x,y+roof,z+.229],[x,y+roof,z-2.61],.079,'#dc270b');
  for(const [w,h,c,d] of [[.96,1.53,'#a46030',.062],[.81,1.47,'#e4b383',.08],[.69,1.344,'#9c4b27',.096]] as const)
    p.box(x,y+h/2,z+d,w,h,.055,c);
  for(let k=-2;k<3;k++)p.box(x+k*.137,y+.657,z+.131,.115,1.294,.022,'#c47c44');
  p.ball(x+.238,y+.688,z+.165,.052,.052,.035,'#ffd164');
  for(const [r,c,d] of [[.342,'#d4a272',.046],[.282,'#955234',.065],[.231,'#792f17',.081]] as const){
    p.box(x,y+2.304,z+d,r*2,.392,.027,c);
    p.ball(x,y+2.491,z+d,r,r,.015,c);
  }
  p.box(x,y+2.427,z+.119,.047,.568,.027,'#e4b17a');
  for(const j of [2.281,2.443])p.box(x,y+j,z+.119,.535,.032,.027,'#e4b17a');
  p.box(x,y+2.068,z+.11,.708,.069,.178,'#c58759','#ffdbab');
  for(const s of [-1,1]){
    p.box(x+s*.882,y+.832,z+.116,.527,.095,.227,'#a05317','#ffb74b','#7b390b');
    for(let i=0;i<5;i++){
      p.ball(x+s*.882+(i-2)*.097,y+.921+Math.sin(i*3.59)*.024,z+.183,.06,.083,.049,i%2?'#d75512':'#a22c06',6);
      p.ball(x+s*.882+(i-2)*.097,y+.983+Math.sin(i*3.59)*.024,z+.174,.04,.028,.027,'#fca31a',6);
    }
  }
  p.box(x,y+.054,z+.242,1.25,.108,.346,'#9d5736','#d6955b');
}

function fence(p:Paint,coords:[number,number][],size:number){
  const rand=sequence(6314);
  let prev:Point|undefined;
  for(const [x,z] of coords){
    const y=autumnFloor(x,z),r=.103*size,h=(.872+rand()*.236)*size;
    p.box(x,y+h/2,z,r*1.62,h,r*1.04,'#a45111','#e08c24','#663314','#743109');
    p.box(x-r*.48,y+h*.51,z+r*.56,r*.29,h*.93,.012,'#d18422');
    const s=rand()<.5?-1:1;
    p.quad([x-r*.81,y+h,z+r*.52],[x+r*.81,y+h,z+r*.52],[x+r*.81,y+h+.062*s,z+r*.52],[x-r*.81,y+h-.062*s,z+r*.52],'#a9510e');
    if(prev)for(const j of [.228,.659]){
      const point=(a:Point):Point=>[a[0],a[1]+j*size,a[2]-.064];
      p.rod(point(prev),point([x,y,z]),.068*size,'#8c4013',5);
    }
    prev=[x,y,z];
  }
}
export const harvest: [number,number][]=[[5.75,4.12],[6.48,3.951],[-5.18,-3.934]];
function produce(p:Paint,x:number,z:number){
  const y=autumnFloor(x,z);
  const wood='#b84f12',honey='#f99536',rim='#6f2c0c';
  for(const s of [-1,1]){
    for(let k=0;k<3;k++){
      p.box(x,y+.064+k*.117,z+s*.224,.641,.094,.031,wood,honey,rim,'#a53b0c');
      p.box(x+s*.31,y+.064+k*.117,z,.031,.094,.471,wood,honey,'#c25c17');
    }
    for(const t of [-1,1])p.box(x+s*.278,y+.195,z+t*.196,.058,.389,.052,wood,honey,rim);
  }
  p.box(x,y+.211,z,.58,.042,.418,rim);
  const rnd=sequence(2113);
  for(let j=0;j<3;j++)for(let k=0;k<4;k++){
    const a=x+(k-1.5)*.135,b=z+(j-1)*.132,h=y+.308+rnd()*.083;
    p.ball(a,h,b,.078,.072,.078,(j+k)%4===0?'#ffa616':'#d42908',7);
    p.rod([a,h+.049,b],[a+.009,h+.111,b-.019],.008,rim,4);
    p.ball(a+.031,h+.086,b,.038,.016,.028,'#658319',5);
  }
  p.ball(x,y+.002,z,.407,.006,.356,'#a25809',11);
}

function maplesBehind(p:Paint){
  const rand=sequence(81261);
  for(const [x,z] of harvest)produce(p,x,z);
  for(let i=0;i<55;i++){
    const x=(rand()-.5)*85,z=12+rand()*16,h=3+rand()*6;
    p.turn(x,z,[[-.1,.43,'#4c1b07'],[h*.74,.15,'#ad5b13']],7);
    for(let k=0;k<6;k++){
      const a=k*2.47;
      const r=1.34+rand()*1.31;
      p.ball(x+Math.cos(a)*1.79,h*.72+rand()*1.34,z+Math.sin(a)*1.27,r,r*.86,r,
        ['#aa3907','#f88810','#b33904','#fbc21a','#dd5406'][(i+k)%5],7);
    }
  }
  const tiny=sequence(335);
  for(let k=0;k<130;k++){
    const a=tiny()*29-14,z=7+tiny()*2.1;
    const r=.32+tiny()*.79;
    p.ball(a,r*.44,z,r*.89,r,r,['#eb7b10','#a34408','#b53504','#cd4903'][k%4],6);
  }
  for(let i=0;i<68;i++){
    const x=i<32?(rand()-.5)*39:(i%2?1:-1)*(11.47+rand()*13.1),z=i<32?7.31+rand()*4:rand()*13.2-5;
    const r=.82+rand()*1.24;
    p.ball(x,autumnFloor(x,z)+r*.32,z,r,r*.74,r*.72,i%3?'#c5640f':'#e68a08',8);
  }
}

export function autumnField(scene:THREE.Scene,clock:AutumnClock){
  orchard(scene,clock);
  const p=new Paint();
  const house=new Paint();
  gable(house,0,-4.5);
  const cottage=house.finish(scene,'岸边小屋 · 尖尖的红瓦屋顶');
  cottage.geometry.translate(0,0,4.5);
  cottage.scale.set(.904,.971,.765);
  cottage.rotation.y=1.071;
  cottage.position.set(-7.617,-.02,-4.792);
  fence(p,Array.from({length:32},(_,i)=>[.22+i*.483,-6.396-.25*Math.sin(i*.394)]),1);
  fence(p,Array.from({length:10},(_,i)=>[-5.46-i*.524,-3.518+.045*i]),.86);
  for(const s of [-1,1]){
    fence(p,Array.from({length:22},(_,i)=>[s*(1.26+i*.52),6.153]),1);
    fence(p,Array.from({length:23},(_,i)=>[s*10.596,6.153-i*.551]),1);
  }
  const wire=new Paint();
  for(let i=0;i<=15;i++){
    const z=-3.45+i*.616,x=wheatEdge(z),y=autumnFloor(x,z);
    wire.box(x,y+.528,z,.028,1.056,.028,'#a15d19','#ffd66b','#743910');
    if(i===0)continue;
    const v=z-.616,u=wheatEdge(v),b=autumnFloor(u,v);
    for(let j=0;j<5;j++){
      const h=.078+j*.209;
      wire.rod([u,b+h,v],[x,y+h,z],.005,'#cc822f',4);
      wire.rod([u,b+h+.178,v],[x,y+h,z],.004,'#d68c32',4);
    }
  }
  wire.finish(scene,'麦田边细细的篱笆网');
  maplesBehind(p);
  p.finish(scene,'奶油白小屋 · 栗木篱笆和后山');
}
