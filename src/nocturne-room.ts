import * as THREE from 'three';
import { Paint, Sparks, TAU, glowMap, sequence, type Point } from './online-art.ts';
import { addGrandPiano } from './pixel-piano.ts';
import { createPixelStage } from './pixel-stage.ts';
import type { ThemeRoom } from './room-kit.ts';
import { midnightSkyline } from './nocturne-skyline.ts';

const BACK=-3.67, SPAN=7.64, HEIGHT=5.5;
const SX=-2.53,SZ=-1.31,RX=3.878,RZ=2.44,RISE=.409;
const CANDLE_TABLE={x:2.143,z:.654};
const PIANO={x:-1.495,y:RISE+.006,z:-.864,yaw:1.12,scale:1.158};
const RED='#a20a29',INK='#230b0b',GILT='#ca7e2f',WAX='#fff8a5';
type Solid=(x:number,z:number,w:number,d:number)=>void;
type Lights={gold:Sparks;stars:Sparks};

function floorAt(x:number,z:number){
  const r=Math.hypot((x-SX)/RX,(z-SZ)/RZ);
  return r<1?RISE:r<1.065?.183:0;
}

const flatVertex=`varying vec3 at; void main(){
  vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
}`;
const noise=`float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float field(vec2 p){
  vec2 f=fract(p),b=floor(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(b),hash(b+vec2(1.,0.)),f.x),mix(hash(b+vec2(0.,1.)),hash(b+1.),f.x),f.y);
}
float bloomSpot(vec2 p){return exp(-dot(p,p));}`;

function parquet(scene:THREE.Scene) {
  const boards=new THREE.Mesh(new THREE.PlaneGeometry(2*SPAN+1,10.6).rotateX(-Math.PI*.5),new THREE.ShaderMaterial({
    vertexShader:flatVertex,
    fragmentShader:`varying vec3 at;
      ${noise}
      void main(){
        vec2 p=at.xz;
        float id=floor(p.y*2.44);
        vec2 tile=vec2(p.x*.26+hash(vec2(id,12.)),p.y*2.44);
        float seed=hash(floor(tile));
        float a=field(vec2(p.x*.43,p.y*6.));
        float grain=field(vec2(p.x*1.9,p.y*72.+a*4.));
        float b=field(vec2(p.x*.44,p.y*16.+a*3.));
        vec3 c=mix(vec3(.126,.021,.005),vec3(.487,.126,.012),.25+seed*.28+b*.27+grain*.24);
        vec2 v=fract(tile);
        c*=.49+.51*step(.021,v.y)*step(.002,v.x);
        c+=vec3(.119,.058,.01)*step(.954,v.y);
        c*=.43+.73*bloomSpot((p-vec2(.16,2.65))/vec2(5.9,3.9))+.71*bloomSpot((p-vec2(-1.,2.35))/vec2(2.9,1.38));
        c*=1.-.52*bloomSpot((p-vec2(2.57,.59))/vec2(1.13,.58));
        c*=1.-.69*bloomSpot((p-vec2(2.14,.63))/vec2(.49,.31));
        c*=1.-.74*bloomSpot((p-vec2(3.02,.66))/vec2(.48,.33));
        c*=1.-.65*bloomSpot((p-vec2(4.92,-.21))/vec2(1.25,.45));
        c*=1.-.65*bloomSpot((p-vec2(4.82,3.59))/vec2(1.25,.45));
        c*=1.-.65*bloomSpot((p-vec2(-4.66,3.93))/vec2(1.25,.45));
        c*=1.-.62*bloomSpot((p-vec2(-2.09,1.7))/vec2(.72,.60));
        c+=vec3(.17,.05,.005)*bloomSpot((p-vec2(4.6,-2.6))/vec2(1.4,1.6));
        c*=.59+.41*smoothstep(-3.7,-2.7,p.y);
        c+=vec3(.12,.059,.009)*bloomSpot((p-vec2(1.43,1.3))/vec2(1.7,.55));
        c*=.64+.36*smoothstep(-7.6,-5.4,p.x)*smoothstep(-7.6,-5.4,-p.x);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  boards.position.z=1.17;boards.name='深胡桃木拼花地板';scene.add(boards);
}

function dais(scene:THREE.Scene,p:Paint,{gold,stars}:Lights) {
  const r=sequence(282);
  const layers:[number,number,string][]=[
    [0,1.064,'#280718'],[.025,1.067,'#511120'],[.125,1.067,'#801235'],
    [.139,1.069,'#3c0312'],[.178,1.07,'#d70b4a'],[.185,1.064,'#f22358'],
    [.185,1.003,'#a60028'],[.228,1.001,'#460014'],[.32,1.001,'#7b001c'],
    [.355,1.003,'#5a001b'],[.39,1.007,'#bb0738'],[RISE+.003,1,'#ef2153']
  ];
  const point=(a:number,f:number,y:number):Point=>[SX+RX*Math.sin(a)*f,y,SZ+RZ*Math.cos(a)*f];
  for(let i=0;i<164;i++) {
    const a=TAU*i/164,b=TAU*(i+1)/164;
    for(let j=1;j<layers.length;j++){
      const [y0,f0,c0]=layers[j-1],[y1,f1,c1]=layers[j];
      p.quad(point(a,f0,y0),point(b,f0,y0),point(b,f1,y1),point(a,f1,y1),c0,c0,c1,c1);
    }
    if(i%2===0){
      const pt=point(a,1.073,.099);
      p.ball(...pt,.031,.03,.031,'#fff0ac',6);
      gold.add(...pt,.33,.37,'#ff9e0e',1.35,r()*17);
      if(i%6===0)stars.add(...pt,.58,.58,'#ffda6a',1.32,r()*12);
    }
  }
  for(let i=0;i<235;i++){
    const a=r()*3.5-1.05,y=Math.pow(r(),1.72)*.56+.02,f=(y<.22?1.071:1.008)+r()*.072;
    const pt=point(a,f,y);
    const size=.056+r()*.169;
    gold.add(...pt,size,size,'#ffad20',1.69,r()*TAU);
    if(i%11===0)stars.add(...pt,size*2.1,size*2.1,'#fff7af',1.17,r()*10);
  }
  const fabric=new THREE.Mesh(new THREE.CircleGeometry(1,164).rotateX(-Math.PI*.5),new THREE.ShaderMaterial({
    vertexShader:flatVertex,
    fragmentShader:`varying vec3 at;
      ${noise}
      void main(){
        vec2 p=at.xz;
        float light=1.-smoothstep(.934,.942,length((p-vec2(-2.49,-.976))/vec2(2.91,1.988)));
        float core=1.-smoothstep(.74,.757,length((p-vec2(-2.34,-.94))/vec2(3.04,2.05)));
        vec3 c=mix(vec3(.271,.0005,.037),vec3(.68,.0019,.087),bloomSpot((p-vec2(-.7,1.1))/vec2(4.,2.8)));
        c+=light*vec3(.08,.064,.067)+core*vec3(.022,.017,.021);
        c*=.90+.14*hash(floor(p*104.));
        c*=1.-.76*bloomSpot((p-vec2(-2.24,-1.14))/vec2(1.65,1.62));
        vec2 bench=p-vec2(-.817,-.408);
        c*=1.-.55*bloomSpot(vec2(dot(bench,vec2(.47,-.88))/1.22,dot(bench,vec2(.88,.47))/.36));
        gl_FragColor=vec4(c,1.);
      }`
  }));
  fabric.scale.set(RX,1,RZ);fabric.position.set(SX,RISE+.003,SZ);
  fabric.name='晚场演奏 · 猩红丝绒圆舞台';scene.add(fabric);
  const {x,z,yaw,scale}=PIANO,c=Math.cos(yaw),s=Math.sin(yaw);
  // Small grounding shadows under the three casters and all four bench feet.
  for(const [u,v] of [[-.942,-.171],[.942,-.171],[.6,-2.31],[-.677,.508],[.677,.508],[-.677,.852],[.677,.852]]){
    const fx=x+scale*(c*u+s*v),fz=z+scale*(c*v-s*u);
    p.ball(fx,RISE+.004,fz,.104,.002,.061,'#5a152a',10);
  }
}

function wallLamp(p:Paint,{gold,stars}:Lights,x:number,y:number,z:number){
  p.box(x,y-.09,z,.21,.37,.06,'#6a2607',GILT,'#441008');
  p.rod([x,y-.16,z],[x,y-.16,z+.22],.036,GILT);
  p.turn(x,z+.22,[[y-.22,.026,'#531e0a'],[y-.156,.08,GILT],[y-.123,.17,'#683301'],[y-.083,.16,'#ffce49'],[y-.06,.072,'#fff3a0'],[y+.024,.17,'#ffd337'],[y+.22,.102,'#fffad6'],[y+.23,0,WAX]],12,1,.54);
  for(let j=0;j<8;j++)p.ball(x+.042*Math.sin(j*.39),y-.229-j*.046,z+.22,.019,.019,.019,'#ffc447',5);
  p.ball(x+.012,y-.62,z+.22,.038,.059,.038,'#ffe675');
  gold.add(x,y+.10,z+.38,1.47,1.55,'#ff940b',1.15);
  gold.add(x,y+.11,z+.40,.61,.62,'#fffa83',1.11);
  stars.add(x,y+.158,z+.42,.83,.82,'#fffad3',1.1,x+11);
}

function pillar(p:Paint,x:number,z:number,w:number,h=HEIGHT){
  const line=(y:number,dy:number,f:number,c:string,base?:string)=>p.box(x,y,z,w*f,dy,w*.81*f,c,'#da9342','#4d1e06',base);
  line(h*.5,h,1,'#984810','#401204');
  for(let i=0;i<14;i++){
    const k=i/13,light=.27+.69*Math.sin(k*Math.PI);
    p.box(x+w*(k-.5)*.932,h*.5,z+w*.409,w*.074,h,.014,
      new THREE.Color('#a96326').multiplyScalar(light*(i%2?.83:1)),GILT,'#221009',new THREE.Color('#66270a').multiplyScalar(light));
  }
  line(.056,.112,1.17,'#7a360b',INK);line(.141,.04,1.125,GILT);line(.19,.07,1.09,'#742805');
  line(h-.10,.21,1.21,'#a95a1c',INK);line(h-.268,.096,1.12,'#823709');
  line(h-.35,.053,1.06,GILT);line(h*.63,.12,1.11,'#72280b',INK);line(h*.63+.068,.028,1.065,'#bb682e');
  line(.98,.126,1.1,'#61260b',INK);line(1.058,.026,1.065,'#ad5825');
  for(const s of [-1,1])for(const f of [-.32,-.226,.218,.32]){
    const color=Math.abs(f)>.28?'#612707':'#a86021';
    p.box(x+s*w*.501,h*.5,z+f*w,.017,h-.54,w*.018,color,color,color);
  }
}

function windows(scene:THREE.Scene,p:Paint,lights:Lights) {
  const z=BACK;
  const {gold}=lights;
  for(const [y,h,d,c] of [[.073,.16,.32,'#4b1d09'],[.159,.052,.37,'#a96023'],[.213,.037,.29,'#3e1608'],
    [5.32,.45,.48,'#581e09'],[5.17,.094,.57,'#a25414'],[5.119,.039,.64,'#ffb531'],
    [5.061,.094,.47,'#732906'],[5.013,.032,.34,'#351509']] as const) {
    p.box(0,y,z,SPAN*2,h,d,c,'#e09a32','#380f05');
  }
  for(const x of [-6.87,-3.65,-.615,2.32,5.39,7.46]) {
    const big=x===-3.65||x===5.39||x===-6.87;
    if(big){
      pillar(p,x,z+.07,.63);wallLamp(p,lights,x,4.16,z+.37);
    } else {
      p.box(x,2.52,z,.169,5.04,.206,'#7a3910',GILT,'#270704','#421003');
      p.box(x-.04,2.52,z+.109,.03,5.04,.015,'#d99837');
      p.box(x+.059,2.52,z+.109,.022,5.04,.015,'#371202');
    }
  }
  for(let i=-4;i<5;i++){
    const x=i*1.765+.80;
    p.turn(x,z+.29,[[4.955,0,'#fff9c8'],[4.964,.091,'#fffcac'],[5.015,.139,'#e08e23'],[5.025,.152,'#421805']]);
    gold.add(x,4.968,z+.37,.84,.54,'#ffac17',1.10);
  }
  const glass=new THREE.Mesh(new THREE.PlaneGeometry(SPAN*2,5.1),new THREE.ShaderMaterial({
    vertexShader:flatVertex,
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    fragmentShader:`varying vec3 at;void main(){
      vec2 p=at.xy;
      float u=(p.x-p.y*.92)+.078*cameraPosition.x;
      float v=mod(u+18.3,3.42);
      float gleam=step(.077,v)*step(v,.42)*.32+step(.545,v)*step(v,.596)*.27+step(1.50,v)*step(v,2.46)*.28;
      float fade=smoothstep(1.68,3.57,p.y);
      float d=5.-p.y;
      float q=abs(mod(p.x-.80+.8825,1.765)-.8825);
      float cone=1.-smoothstep(.038+d*.152,.164+d*.216,q);
      gl_FragColor=vec4(vec3(.09,.69,.89)*(gleam*.23*fade+cone*.213*max(0.,1.-d*.54)),1.);
    }`
  }));
  glass.position.set(0,2.55,z-.065);glass.name='高窗 · 斜射的蓝色玻璃反光';scene.add(glass);
}

/** Each decanter has its own shoulder, neck, paper label, cork and glint. */
function cellar(scene:THREE.Scene,x:number,z:number,solid:Solid) {
  const p=new Paint(),lights={gold:new Sparks(),stars:new Sparks()};
  const post=new THREE.Group();post.position.set(x,0,z);post.rotation.y=.511;post.scale.set(.83,.955,.77);scene.add(post);
  solid(x+.045,z+.039,.934,.85);x=0;z=0;
  pillar(p,x,z,.776,HEIGHT/.955);
  const front=z+.381;
  for(const sy of [2.42,3.069]){
    p.box(0,sy,front,.672,.064,.213,'#371204',GILT,INK);
    for(const xx of [-.203,.199]){
      p.box(xx,sy-.045,front+.071,.087,.022,.056,'#fff6b9',WAX,GILT);
      lights.gold.add(xx,sy-.092,front+.072,.39,.48,'#ffb319',.66);
    }
  }
  const colors=['#0b4212','#0b3998','#670d39','#dd7b0b','#221326','#57211a','#b97b49','#0a2c24'];
  for(const [i,y] of [1.72,2.414].entries()) {
    p.box(x,y,front,.912,.055,.337,'#bb6928','#d48738',INK,'#743308');
    p.box(x,y-.033,front,.924,.032,.35,'#3c1305');
    p.box(x,y+.138,front+.154,.907,.016,.021,'#2b0a06',GILT);
    for(const s of [-1,1])p.box(x+s*.442,y+.068,front+.153,.026,.155,.026,INK);
    for(let j=0;j<8;j++){
      const a=x+(j-3.5)*.106,k=(j+(1-i)*4)%8,base=y+.03;
      const h=[.215,.35,.29,.247,.46,.367,.234,.287][k],c=colors[k],w=j===4?.056:.045;
      const zz=front+.064+(j%2)*.026;
      const ring=(t:number,f:number,color:string):[number,number,string]=>[base+t*h,w*f,color];
      p.turn(a,zz,[ring(0,.95,INK),ring(.07,1,c),ring(.6,1,c),ring(.7,.98,c),ring(.78,.42,c),ring(.92,.36,c),ring(.935,.49,GILT),ring(1,.49,j%3?'#a72614':'#e9af61'),ring(1,0,WAX)],10,1,1.25);
      const label=j%4===0?'#8a3a84':j%3===0?'#ffcd4a':'#ffeed2';
      p.box(a,base+h*.345,zz+w+.002,w*1.58,h*.287,0,label,undefined,undefined,'#bf722d');
      p.box(a,base+h*.36,zz+w+.004,w*1.08,h*.05,0,'#872419');
      p.box(a-w*.49,base+h*.567,zz+w+.004,.009,h*.228,0,'#fff3b5');
      if((i+j)%3===1)lights.stars.add(a-w*.57,base+h*.697,zz+w+.013,.31,.31,'#ffedd9',1.24,(j+i)*.57);
    }
    lights.gold.add(x,y+.295,front+.02,.675,.593,'#ff9412',.48);
  }
  p.finish(post,'酒柜 · 两层珐琅与玻璃瓶');
  lights.gold.finish(post,'酒柜照明',glowMap(),scene.userData.nocturneClock);
  lights.stars.finish(post,'玻璃星芒',glowMap(true),scene.userData.nocturneClock);
}

function chair(p:Paint,x:number,z:number,dir:number,solid:Solid){
  const c='#762a0c',dark='#290c0b';
  for(const s of [-1,1])for(const v of [-1,1]){
    const leg=x+s*.218,side=z+v*.228;
    p.turn(leg,side,[[.004,.039,dark],[.037,.042,INK],[.425,.027,c],[.485,.042,dark]],7);
    if(s===dir){
      p.turn(leg,side,[[.48,.046,dark],[.83,.034,c],[1.17,.038,'#643010'],[1.21,.039,dark],[1.23,0,GILT]],8);
    }
  }
  p.turn(x,z,[[.385,.298,dark],[.45,.312,c],[.468,.309,'#c2581b'],[.533,.279,'#803211'],[.556,0,'#b05827']],16,.935);
  p.box(x+dir*.22,1.096,z,.088,.182,.516,'#813713','#ac5323','#5d260e',INK);
  for(let i=-2;i<=2;i++)p.rod([x+dir*.207,.49,z+i*.078],[x+dir*.22,1.12,z+i*.078],.015,'#521d08');
  solid(x,z,.56,.56);
}

function champagne(p:Paint,lights:Lights,x:number,z:number,y:number,dir:number){
  const sky='#a7ebff',white='#fffadd';
  p.turn(x,z,[[y,0,sky],[y,.063,'#629ac4'],[y+.014,.052,white],[y+.027,.011,sky],[y+.119,.01,sky],
    [y+.139,.025,'#ecfaff'],[y+.17,.069,'#55c8f0'],[y+.195,.078,'#ef0930'],[y+.221,.083,'#770726'],[y+.23,.084,'#ff3b52'],[y+.23,0,'#da1643']],14,1,.75);
  const at=(a:number,r:number,dy:number):Point=>[x+Math.sin(a)*r,y+dy,z+Math.cos(a)*r];
  for(let i=0;i<14;i++) {
    const a=i*TAU/14;
    p.rod(at(a,.068,.29),at(a+TAU/14,.068,.29),.005,white,4);
    if(i%3===0){
      p.rod(at(a,.068,.29),at(a,.084,.22),.006,sky,4);
      p.rod(at(a,.084,.22),at(a,.067,.17),.006,white,4);
    }
  }
  p.ball(x-.038,y+.225,z+.075,.011,.025,.011,white,5);
  lights.stars.add(x+dir*.056,y+.28,z+.03,.27,.27,'#fffcc4',.92,dir+5.79);
}

function dinner(p:Paint,lights:Lights,x:number,z:number,solid:Solid,full:boolean){
  const wood='#652604',trim='#ad5621',y=.936;
  p.turn(x,z,[[.02,.118,INK],[.09,.116,wood],[.22,.052,trim],[.39,.05,wood],[.49,.075,trim],[.59,.039,wood],
    [.765,.054,wood],[.805,.161,INK],[.834,.629,'#4d1606'],[.88,.656,'#763310'],[.898,.658,'#d27822'],
    [.915,.65,'#571e08'],[y,.638,'#995018'],[y,0,'#cf732e']],32,1.04,.22);
  for(let i=0;i<4;i++){
    const a=i*TAU/4+.44;
    const at=(f:number,h:number):Point=>[x+Math.sin(a)*f,h,z+Math.cos(a)*f];
    p.rod(at(0,.312),at(.273,.173),.029,wood);
    p.rod(at(.273,.173),at(.328,.044),.026,wood);
    p.ball(...at(.328,.044),.055,.045,.055,INK,7);
  }
  for(const dir of [-1,1])champagne(p,lights,x+dir*.41,z+.12,y,dir);
  if(full){
    for(let i=0;i<3;i++) {
      const cx=x+(i-1)*.098,cz=z+.152+(i%2)*.035,h=y+.19+(i%2)*.091;
      p.turn(cx,cz,[[y,.045,'#c96619'],[h,.042,'#fdf4ab'],[h,0,'#fffbcf']],9);
      p.ball(cx,h+.035,cz,.014,.042,.014,'#fffca9',6);
      lights.gold.add(cx,h+.033,cz+.028,.45,.55,'#ffab19',.89);
    }
    for(let i=0;i<19;i++){
      const a=i*2.4,xx=x+.167*Math.sin(a),zz=z+.145+.102*Math.cos(a);
      p.ball(xx,y+.023,zz,.055,.032,.052,i%2?'#255f17':'#669c2a',6);
      if(i%3===0)p.ball(xx,y+.065,zz,.034,.04,.034,i%2?'#ec5626':'#fff062',6);
    }
    lights.stars.add(x-.052,y+.242,z+.307,.71,.71,'#ffffda',1.66,1.13);
    // Bottle reclining in a brass rack, with a sculpted arched handle.
    const o:Point=[x-.49,y+.068,z-.09],mid:Point=[x-.27,y+.163,z-.09],end:Point=[x-.157,y+.22,z-.09];
    p.rod(o,mid,.074,'#411839',12);
    p.ball(...mid,.069,.069,.069,'#331627',12);
    p.rod([x-.42,y+.096,z-.09],[x-.349,y+.126,z-.09],.077,'#a66c34',12);
    p.rod(mid,end,.028,'#182317',8);
    p.rod(end,[end[0]+.038,end[1]+.02,end[2]],.031,GILT);
    p.ball(end[0]+.038,end[1]+.02,end[2],.026,.026,.026,'#ca8c47');
    p.box(x-.326,y+.017,z-.09,.44,.034,.212,'#ca8d32','#ffe473');
    for(let j=0;j<12;j++){
      const handle=(n:number):Point=>[x-.326+.218*Math.cos(Math.PI*n/12),y+.034+.253*Math.sin(Math.PI*n/12),z-.003];
      p.rod(handle(j),handle(j+1),.009,'#efb34a');
    }
    lights.stars.add(x-.48,y+.149,z+.034,.471,.471,'#fff3d1',1.35,4.5);
  }else{
    p.turn(x,z,[[y,.1,INK],[y+.11,.114,'#9d632d'],[y+.162,.08,'#ffdc90'],[y+.34,.13,'#fff6bd'],[y+.359,0,WAX]]);
    lights.gold.add(x,y+.293,z+.081,.96,.96,'#ffad1b',1.35);
  }
  solid(x,z,1.23,1.23);
  chair(p,x+.87,z+.017,1,solid);
  if(!full)chair(p,x-.87,z-.06,-1,solid);
}

function salon(scene:THREE.Scene,p:Paint,lights:Lights,solid:Solid){
  const panel='#5c2109',ridge='#a04913';
  p.box(0,HEIGHT+.1,1.25,SPAN*2+.18,.2,10.75,'#35100d',INK,INK,'#431a0d');
  for(const s of [-1,1]){
    p.box(s*(SPAN+.07),HEIGHT*.5,1.25,.14,HEIGHT,10.15,panel,INK,'#711f0c');
    p.box(s*((SPAN+1.073)*.5),HEIGHT*.5,6.23,SPAN-1.073,HEIGHT,.24,panel,INK,'#210a09');
    for(const [y,h,co] of [[.10,.217,INK],[.21,.033,GILT],[1.2,.15,INK],[1.28,.032,ridge],[4.95,.34,INK],[4.75,.056,GILT]] as const){
      p.box(s*(SPAN-.043),y,1.22,.097,h,9.97,ridge,'#ce7436',co);
      p.box(s*((SPAN+1.075)*.5),y,6.048,SPAN-1.075,h,.157,co,ridge,co);
    }
    for(let j=0;j<21;j++){
      const ox=s*(SPAN-.16),z=BACK+.272+j*.462;
      p.box(ox,.694,z,.09,.929,.422,panel,GILT,j%2?'#5b1a08':'#4b1309');
      p.box(ox-s*.035,.705,z,.09,.771,.329,panel,GILT,'#753111');
      if(j%5===0){
        pillar(p,ox,z,.35);
        for(const [h,a,co] of [[2.76,.121,'#8f551a'],[2.838,.14,'#ffbe41'],[2.91,.085,'#fffdd8']] as const)
          p.ball(ox-s*.252,h,z,a,a*.755,a,co,8);
        lights.gold.add(ox-s*.44,2.916,z,1.23,1.28,'#ff9e20',1.49);
      }
    }
    solid(s*(SPAN-.48),BACK+.28,1.03,.47);
    // Tall wine-coloured curtain folds, opening onto the panorama.
    for(let j=0;j<30;j++){
      const w=1.03,dx=j*w/30;
      const pt=(u:number,v:number):Point=>[s*(SPAN-.11-u*(.71+.37*Math.abs(v-.39))),v*HEIGHT,BACK+.265+.088*Math.sin(u*46)+.26*Math.sin(v*2.9)];
      for(let k=0;k<12;k++){
        const t=k/12,c=new THREE.Color('#d20924').multiplyScalar(.41+.36*Math.cos(dx*46)+.18*t);
        p.quad(pt(dx,t),pt(dx+w/30,t),pt(dx+w/30,t+1/12),pt(dx,t+1/12),c);
      }
      if(j<29)p.rod(pt(dx,.39),pt(dx+w/30,.39),.037,GILT);
    }
    // Rear wall lights sit in a rotated group so they face the player on return.
    const rear=new THREE.Group(),wood=new Paint(),local={stars:new Sparks(),gold:new Sparks()};rear.rotation.y=Math.PI;scene.add(rear);
    for(let i=0;i<4;i++){
      const x=s*(1.43+i*1.903);
      pillar(wood,x,-5.933,.34);
      wallLamp(wood,local,x,2.81,-5.68);
      if(i===3)continue;
      const cx=x+s*.947;
      wood.box(cx,2.89,-6.002,1.34,2.23,.131,INK,GILT,INK);
      wood.box(cx,2.89,-5.92,1.255,2.093,.05,'#c18a3a',WAX,'#6f350a');
      wood.box(cx,2.89,-5.886,1.162,2.009,.046,['#143863','#143357','#2b2051'][i],INK,INK,['#852649','#c98336','#2b7271'][i]);
      wood.ball(cx+.213*(i-1)*s,3.41+.082*i,-5.852,.211,.211,.025,i===1?'#ffb57e':'#ffe2a4',18);
      for(let j=0;j<14;j++)wood.ball(cx+Math.sin(j*24.8)*.514,3.4+Math.cos(j*33.12+i)*.45,-5.853,.008,.008,.008,'#fff0bc',4);
      for(let k=0;k<9;k++){
        const h=.35+.57*Math.sin(k*4.13+i*1.79)**2;
        wood.box(cx+(k-4)*.128,1.89+h*.5,-5.837,.126,h,.052,'#29172c');
        for(let j=0;j<h*5;j++)wood.box(cx+(k-4)*.127,2.04+j*.152,-5.806,.05,.045,0,'#ffb347');
      }
    }
    wood.finish(rear,'归途 · 月色嵌板画与阅读灯');
    local.gold.finish(rear,'廊灯',glowMap(),scene.userData.nocturneClock);
    local.stars.finish(rear,'廊灯星芒',glowMap(true),scene.userData.nocturneClock);
    // Deep burgundy banquettes beyond the concert area.
    for(let k=0;k<2;k++){
      const z=.82+k*3.12,x=s*(SPAN-.78);
      p.box(x,.271,z,1.043,.519,2.62,INK,RED,'#733923');
      p.box(x+s*.43,.964,z,.32,1.13,2.68,INK,RED,'#811329');
      for(let i=0;i<4;i++){
        const at=z+(i-1.5)*.641;
        p.ball(x-s*.039,.485,at,.549,.145,.413,'#ac1732',12);
        p.ball(x+s*.27,1.002,at,.104,.498,.393,'#98152f',10);
        for(const dy of [-.17,.16])p.ball(x+s*.17,1+dy,at,.021,.021,.021,'#edb561',7);
      }
      p.box(x-s*.48,.297,z,.098,.036,2.68,GILT,GILT,'#a55325');
      for(const v of [-1,1])p.box(x,.646,z+v*1.32,1.128,.38,.171,INK,'#c48534','#8c2121');
      solid(x,z,1.144,2.82);
    }
  }
  p.box(0,4.537,6.23,2.26,1.93,.24,panel,INK,INK);
  for(let j=0;j<9;j++){
    const x=-6.2+j*1.55;
    p.box(x,HEIGHT-.039,1.237,.12,.114,9.947,panel,GILT,INK,INK);
    for(let i=0;i<4;i++)p.box(x,HEIGHT-.115,-2.5+i*2.48,.16,.042,.18,'#ffcf4a',INK,INK,'#ffdf84');
  }
  cellar(scene,-2.147,1.527,solid);
  dinner(p,lights,CANDLE_TABLE.x,CANDLE_TABLE.z,solid,true);
  dinner(p,lights,4.921,-.21,solid,false);
  dinner(p,lights,4.83,3.62,solid,false);
  dinner(p,lights,-4.69,3.911,solid,false);
}

export function createNocturneRoom(scene:THREE.Scene):ThemeRoom {
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  scene.background=new THREE.Color('#021843');
  scene.add(new THREE.HemisphereLight('#ffe7af','#8b4739',1.4));
  const clock={value:0},glow=glowMap(),star=glowMap(true);
  scene.userData.nocturneClock=clock;
  const stage=createPixelStage(scene,clock,{height:312,bloom:.9});
  const colliders:THREE.Box3[]=[];
  const solid:Solid=(x,z,w,d)=>colliders.push(new THREE.Box3(new THREE.Vector3(x-w*.5,-.05,z-d*.5),new THREE.Vector3(x+w*.5,5,z+d*.5)));
  const p=new Paint(),lights={gold:new Sparks(),stars:new Sparks()};
  midnightSkyline(scene,clock,glow,star);
  parquet(scene);
  windows(scene,p,lights);
  dais(scene,p,lights);
  salon(scene,p,lights,solid);
  p.finish(scene,'午夜琴房 · 雕花护墙与铜饰桌椅');
  lights.gold.finish(scene,'暖色灯晕',glow,clock);
  lights.stars.finish(scene,'镶金的星光',star,clock);
  const piano=addGrandPiano(scene,PIANO);
  const audience=new THREE.Vector3(CANDLE_TABLE.x+.87,1.365,CANDLE_TABLE.z+.017);
  return {
    id:'nocturne',name:'午夜琴房',english:'MIDNIGHT NOCTURNE',time:'00:08',
    entry:{position:[0,1.7,4.65],yaw:0,pitch:-.052},
    bounds:{minX:-7.16,maxX:7.16,minZ:BACK+.54,maxZ:5.666},
    colliders,groundAt:floorAt,blocks:piano.blocks,
    seat(position){
      if(Math.hypot(position.x-audience.x,position.z-audience.z)<1.12)
        return {position:audience,yaw:1.085,pitch:-.058,label:'坐在烛光旁听琴'};
      return piano.seat(position);
    },
    update(t:number){clock.value=Math.floor(t*14)/14;piano.update(t);},
    ...stage
  };
}
