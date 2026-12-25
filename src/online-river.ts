import * as THREE from 'three';
import { Paint, Sparks, TAU, glowMap, pixelIcon, sequence, type Point } from './online-art.ts';
import { WATER } from './online-render.ts';

type Clock = THREE.IUniform<number>;

function skyline(root: THREE.Group) {
  const p = new Paint(), rand = sequence(732);
  const walls = ['#353964','#2a305d','#44496c','#333960','#575875','#31345b','#282952'];
  const panes = ['#797ca1','#b9ad72','#9394aa','#d1ba75','#63698c'];
  p.box(0,-.83,-78,232,1.18,28,'#10193d','#212859');
  for(let layer=0;layer<3;layer++) {
    let x=-104;
    while(x<104) {
      const w=1.8+rand()*3.5, d=1.6+rand()*2.3, z=-87+layer*10+rand()*2;
      const high=layer===0?4.5+rand()*5.8:layer===1?1.9+rand()*4:1+rand()*2.3;
      const face=walls[Math.floor(rand()*walls.length)],edge='#101331';
      const wallZ=z+d/2;
      p.box(x,high/2-.52,z,w+.19,high+1.04,d,edge);
      p.box(x,high/2-.6,z+.03,w-.13,high+.8,d,face,'#656987','#171e41','#222448');
      p.box(x,high-.25,z,w+.18,.21,d+.1,'#151b3b','#797985');
      if(rand()<.52) {
        p.box(x-.22,high+.23,z,w*.54,.55,d*.74,'#252644','#757592');
        if(rand()>.6)p.rod([x,high+.48,z],[x,high+1.8,z],.055,'#414461');
      }
      const cols=Math.floor(w/.55), lit=rand(), bands=rand()>.6;
      for(let i=0;i<cols;i++)for(let j=0;j<Math.floor((high-.25)/.68);j++){
        const xc=x+w*.80*((i+.5)/cols-.5),yc=high-.61-j*.68;
        const c=rand()<(lit*.56+.03)?panes[Math.floor(rand()*panes.length)]:'#101639';
        p.box(xc,yc,wallZ+.05,bands?w*.705/cols:.21,bands?.16:.37,0,c);
      }
      x+=w+.22+rand()*1.15;
    }
  }
  // Two stepped towers rise above the apartment blocks, each with its own crown.
  for (const x of [-68,-13.82,4.1,18,52,76]){
    const z=-60, h=x===-13.82?6.39:7.05;
    const gold=x===4.1;
    p.box(x,h*.5-.5,z,4.18,h+1,3.2,'#12142e');
    p.box(x,h*.5-.56,z+.09,3.53,h+.67,3.2,gold?'#524558':'#777995','#b0a78a','#25233e','#272848');
    for(let i=0;i<4;i++)for(let j=0;j<10;j++){
      p.box(x+(i-1.5)*.64,h-.73-.66*j,z+1.71,.32,.44,0,gold&&rand()>.15?'#cfac59':'#171834');
    }
    for(const s of [-1,1])p.box(x+s*1.63,h/2,z+1.75,.16,h,.07,'#17142a');
    if(!gold && x!==18){
      for(let k=0;k<3;k++){
        p.box(x,h+.5+k*.86,z,3.1-k*.85,1,2.9-k*.51,'#141836');
        p.box(x,h+.45+k*.86,z+.06,2.58-k*.85,.61,2.9-k*.51,'#94909b');
      }
      p.turn(x,z,[[h+2.6,.81,'#151737'],[h+3.32,.21,'#424151'],[h+4,.04,'#dab576']]);
    }
    p.box(x-1.4,1.7,z+4,4.8,4.1,2.7,'#292d50','#5a6081');
    for(let i=0;i<6;i++)for(let j=0;j<5;j++)
      p.box(x-3.16+i*.69,.66+j*.62,z+5.4,.41,.25,0,rand()<.18?'#939471':'#111735');
  }
  p.box(0,-.52,-55,220,1.62,3.6,'#16365b','#42637b');
  for(let i=-111;i<110;i++){
    const x=i*.989, light=rand();
    p.box(x,-.439,-53.14,.912,.71,0,light>.74?'#8b8455':light>.38?'#354654':'#262c4a');
    p.box(x,-.32,-53.13,.5,.28,0,light>.65?'#baa478':'#111d38');
    p.box(x,-1.09,-53.12,.861,.259,0,i%3?'#1b324b':'#4a5963');
  }
  for(let i=-100;i<=100;i++){
    p.box(i*1.05,.5,-53.31,.035,.58,.045,'#807d8f');
    p.box(i*1.05,.82,-53.31,.16,.12,.08,i%3?'#dfbd77':'#b8a9ec');
  }
  // Return the embankment around both ends of the bridge so its deck
  // vanishes among trees and roofs even when viewed lengthwise from the pier.
  for(const side of [-1,1]) {
    const end=side<0?-77.94:83.06;
    p.box(end-side*.34,-.76,-29,.25,1.38,56,'#202743','#599696','#193552');
    for(let i=0;i<44;i++){
      const z=-54+i*1.26;
      p.box(end-side*.39,.373,z,.23,1.318,.031,'#141638');
      p.box(end-side*.39,1.25,z,.27,.063,.96,'#9b8974');
    }
    p.box(end+side*16,.173,-29,32.5,3.91,65,'#1c2b50','#224555','#193f58');
    for(let j=0;j<42;j++){
      const z=-54+j*1.39;
      p.ball(end+side*(.8+rand()*2),2.3,z,2.1,1.12+rand()*1.51,2.05,j%2?'#0f3443':'#192d43',7);
      p.box(end-side*.38,1.08,z,.041,.29,.52,j%3?'#79697c':'#e7c477');
      if(j%2)continue;
      const h=4+rand()*9;
      p.box(end+side*5.81,h*.5,z,5.33,h,2.66,'#28315a','#404570','#22294e');
      for(let k=0;k<4;k++)for(let i=0;i<Math.floor(h)-2;i++)
        p.box(end+side*3.084,2.4+i,z+(k-1.5)*.63,.045,.43,.29,rand()>.64?'#c4a570':'#44456e');
    }
  }
  p.finish(root,'江北 · 阶梯塔楼与万家灯火');
}

const span=11.5;
function bridge(root: THREE.Group, clock: Clock, glow: THREE.Texture) {
  const b=new Paint(),shine=new Sparks(),flares=new Sparks();
  const z=-34.5;
  const violet=new THREE.Color('#a293ff').multiplyScalar(1.74);
  const white=new THREE.Color('#fffbff').multiplyScalar(2);
  const cyan=new THREE.Color('#22ffff').multiplyScalar(1.3);
  const start=-8.94-6*span, end=start+14*span, middle=(start+end)/2;
  b.box(middle,1.79,z,end-start,.91,2.12,'#252183','#6857fc','#17114b','#0f114b');
  b.box(middle,1.84,z+1.09,end-start,.55,.08,'#181847','#4441fe');
  b.box(middle,1.34,z,end-start,.11,2.19,'#443bdd');
  b.box(middle,2.27,z-1.04,end-start,.11,.13,'#8270e5');
  {
    const front=z+1.15;
    for (const [y,h,ink] of [[2.26,.067,'#a797ff'],[2.18,.061,'#5449ff'],[1.68,.047,'#4235fc'],[1.55,.13,'#6966ff'],[1.4,.058,'#9f83ff']] as const)
      b.box(middle,y,front,end-start,h,.06,ink);
    for(let i=0;i<14;i++){
      const x=start+i*span;
      let prev: Point=[x,1.64,front],last: Point=[x,1.64,front];
      for(let j=1;j<=36;j++){
        const t=j/36,arc=4*t*(1-t);
        const cur: Point=[x+t*span,1.64+2.29*arc,front];
        const lower: Point=[cur[0],cur[1]-.66*Math.min(1,arc*2.2),front];
        b.rod(prev,cur,.098,'#5741f9');
        b.rod([prev[0],prev[1]+.004,front+.083],[cur[0],cur[1]+.004,front+.083],.048,violet);
        b.rod(last,lower,.051,violet);
        b.rod(lower,cur,.047,violet);
        shine.add(...cur,.797,.88,'#3623ff',.78);
        prev=cur;last=lower;
      }
      for(let j=0;j<11;j++){
        const at=x+.54+j*span/11;
        b.box(at,2.46,front,.031,.49,.028,'#6e5686');
        b.ball(at,2.78,front,.096,.099,.085,white,6);
        shine.add(at,2.78,front+.04,.93,.9,'#ffad31',1.12);
      }
    }
  }
  for(let i=0;i<=14;i++){
    const x=start+i*span;
    b.box(x,.02,z,.99,3.04,1.26,'#a37a27','#fff0a5','#207c95');
    b.box(x,.04,z+1.09,.74,2.88,.06,'#fffbbb','#fff291','#e79319','#ffa90c');
    b.box(x,-1.23,z,1.44,.2,2.66,'#ffae21','#ffe76e');
    b.box(x,-1.34,z,1.69,.09,2.8,'#0db6af','#f5ae30');
    for(const s of [-1,1]){
      b.rod([x,.97,z+1.14],[x+s*1.82,2.62,z+1.14],.113,'#66c5ff');
      b.rod([x,1.44,z+1.25],[x+s*2.7,1.44,z+1.25],.123,cyan);
      shine.add(x+s*1.1,1.5,z+1.32,3.5,1.38,'#00ffd4',.95);
      b.box(x+s*.5,.03,z+1.14,.061,2.54,.052,'#89fff4');
    }
    if(i===14)continue;
    for(let j=0;j<34;j++){
      b.box(x+.11+j*span/34,1.54,z+1.195,.14,.064,.05,'#261d9c');
    }
    for(let j=0;j<5;j++){
      const lx=x+(j+.5)*span/5;
      b.box(lx,1.23,z+1.18,.43,.057,.1,white);
      shine.add(lx,1.17,z+1.23,1.67,1.48,'#afcaff',.8);
    }
    flares.add(x,1.4,z+1.44,3.52,3.35,'#fffafe',1.28);
    shine.add(x,1.38,z+1.44,2.24,2.52,'#fff6ef',1.25);
    shine.add(x,.37,z+1.28,1.83,3.2,'#ffcc30',.67);
  }
  b.finish(root,'星河大桥 · 十四跨霓虹拱桥');
  shine.finish(root,'蓝紫桥灯与金色桥墩',glow,clock);
  flares.finish(root,'桥墩星芒',glowMap(true),clock);
}

function ferry(root: THREE.Group, clock: Clock, glow: THREE.Texture) {
  const p=new Paint(), lights=new Sparks();
  const group=new THREE.Group();group.name='白鹭号 · 夜航';root.add(group);
  const hull:[number,number,number][]=[[-3.35,.19,.5],[-2.98,.01,.79],[2.38,.01,.8],[3.06,.34,.68],[3.94,.76,.08]];
  for(let i=1;i<hull.length;i++){
    const [a,y,r]=hull[i-1],[b,h,s]=hull[i];
    for(const side of [-1,1]){
      p.quad([a,y,r*side],[b,h,s*side],[b,.78,s*side],[a,.78,r*side],'#6b75a1','#8085aa','#f5eeff','#fff8ff');
      p.rod([a,.73,r*side],[b,.73,s*side],.045,'#ef4e66');
      p.rod([a,.78,r*side],[b,.78,s*side],.035,'#8ffcff');
    }
    p.quad([a,.78,-r],[a,.78,r],[b,.78,s],[b,.78,-s],'#badfe8');
  }
  for(let deck=0;deck<3;deck++){
    const width=5.33-deck*1.16,y=.95+deck*.47,x=-.35-deck*.29;
    p.box(x,y,0,width,.44,1.36-deck*.19,'#dfecff','#ffffff','#bbbbd7');
    p.box(x,y+.24,0,width+.19,.057,1.47-deck*.19,'#8ffffb','#f2eeff');
    for(let j=0;j<Math.floor(width/.33);j++)for(const s of [-1,1]){
      const xc=x-width/2+.18+.33*j;
      p.box(xc,y+.005,s*(.685-deck*.095),.225,.223,.02,j%5===1?'#ffda8a':'#181a45');
    }
    p.box(x,y-.166,0,width+.19,.034,1.42-deck*.19,'#bf4c68');
  }
  for(let j=0;j<10;j++)p.box(j*.53-2.5,.46,.81,.23,.14,.035,'#3b4578');
  p.box(-1,2.43,0,.056,.91,.055,'#edfaff');
  p.box(-1.23,2.75,0,.42,.16,.034,'#ec3b61');
  p.box(-1.9,2.24,0,.44,.31,.38,'#dc2857','#121844');
  for (const x of [-2.48,.52,2.8])lights.add(x,x>1?.81:1.7,.79,.62,.56,'#ffd684',.98);
  for(let i=0;i<19;i++){
    const x=-3-i*.26;
    p.box(x,.026,Math.sin(i*2.3)*.49,.3+(i%3)*.1,.028,.07,i%3?'#7098d1':'#a8eafe');
  }
  p.finish(group,'三层游轮 · 红白船舷');
  lights.finish(group,'夜航舷灯',glow,clock);
  return (t:number)=>{
    group.position.set(((t*.78+79.54)%190)-95,WATER+.027+.018*Math.sin(t*1.3),-23.3);
    group.rotation.z=.005*Math.sin(t*1.23);
  };
}

function sky(root:THREE.Group, clock:Clock) {
  const dome=new THREE.Mesh(new THREE.SphereGeometry(455,40,22),new THREE.ShaderMaterial({
    depthWrite:false,side:THREE.BackSide,
    vertexShader:`
      varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}`,
    fragmentShader:`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);float y=d.y;
        vec3 col=mix(vec3(.047,.062,.44),vec3(.037,.021,.34),smoothstep(.015,.157,y));
        col=mix(col,vec3(.042,.008,.136),smoothstep(.12,.224,y));
        col=mix(col,vec3(.019,.003,.083),smoothstep(.22,.67,y));
        col+=vec3(.016,.007,.046)*(.5+.5*sin(d.x*12.+sin(d.z*6.)+y*16.))*exp(-abs(y-.07)*15.);
        gl_FragColor=sRGBTransferEOTF(vec4(col,1.));
      }`
  }));
  dome.name='靛蓝夜幕';dome.renderOrder=-10;dome.frustumCulled=false;
  root.add(dome);
  const rand=sequence(824),dust=new Sparks(),rings=new Sparks(),star=new Sparks();
  const stars=['#bbbce9','#fbcef5','#e3dcff','#8ea6ff','#fff9d3'];
  for(let i=0;i<4600;i++) {
    const theta=rand()*TAU, elev=rand()*1.55+.027;
    const x=Math.sin(theta)*Math.cos(elev)*233,y=Math.sin(elev)*233,z=-Math.cos(theta)*Math.cos(elev)*233;
    const size=rand(),k=size>.965?2.5+rand()*1.2:size>.86?1.89+rand()*1.45:.49+rand()*.63;
    const batch=size>.965?rings:size>.86?star:dust;
    batch.add(x,y,z,k,k,stars[i%stars.length],.47+rand()*.5,rand()<.46?-1:rand()*60);
  }
  const palette={w:'#ffffff'};
  dust.finish(root,'星尘',pixelIcon(['ww','ww'],palette),clock);
  rings.finish(root,'空心星',pixelIcon(['..ww...','.w..w..','w....w.','w....w.','.w..w..','..ww...'],palette),clock);
  star.finish(root,'菱形星',pixelIcon(['...w...','..www..','.ww.ww.','ww...ww','.ww.ww.','..www..','...w...'],palette),clock);
}

function fireworks(root: THREE.Group, clock: Clock, glow: THREE.Texture) {
  const dot=pixelIcon(['.w.','www','.w.'],{w:'#fffaff'});
  const events: ((time:number)=>void)[]=[];
  // Each colour opens in discrete rings, like a looping chat-room animation.
  const positions: [number,number,number,string,number,number][]=[
    [-1.64,11.84,-77,'#f956fd',.72,2.03],[-35,19.85,-86,'#62e9ff',1.43,3.98],
    [24,16.2,-82,'#ffe977',-2.9,2.84],[-19,13.2,-74,'#65c5ff',-6.75,3.8],
    [11.8,15.8,-72,'#ff6aab',-9.8,3.12],[38,12.5,-82,'#c085ff',-13.4,3.18],
    [-6.2,18.4,-80,'#fff18c',-16.7,3.43],[-43,13.2,-83,'#f998df',-20,2.9],
  ];
  for(const [x,y,z,color,delay,radius] of positions){
    const burst=new THREE.Group();root.add(burst);
    burst.name='礼花 · '+color;
    const lights=new Sparks(),tips=new Sparks();
    for(let j=0;j<3;j++){
      const count=[9,18,28][j];
      for(let i=0;i<count;i++){
        const a=i*TAU/count+j*.21,r=radius*[.28,.72,1][j];
        const u=r*Math.cos(a),v=r*Math.sin(a);
        lights.add(u,v,0,1.34,1.34,color,.61);
        tips.add(u,v,0,.37,.37,i%3===0?'#fffdeb':color,1.16);
        tips.add(u*.88,v*.88,0,.21,.21,'#fff4ff',.77);
      }
    }
    lights.add(0,0,0,radius*3,radius*3,color,.36);
    lights.finish(burst,'烟花柔光',glow,clock);
    tips.finish(burst,'像素火星',dot,clock);
    const trail=new Sparks();
    for(let i=0;i<9;i++)trail.add(0,-i*.37,0,.34-i*.028,.77,color,1.4-i*.14);
    const rocket=trail.finish(root,'升空的光点',glow,clock);
    events.push(time=>{
      const t=(time+delay+24)%24;
      rocket.visible=t<.68;
      if(rocket.visible)rocket.position.set(x,4.2+(y-4.2)*t/.68,z);
      burst.visible=t>=.68&&t<3.12;
      if (!burst.visible)return;
      const age=t-.68;
      burst.position.set(x,y-age*age*.37,z);
      burst.scale.setScalar(.18+.92*(1-Math.exp(-age*2.14)));
      const opacity=1-THREE.MathUtils.smoothstep(age,.95,2.44);
      burst.children.forEach((mesh,index)=>{
        const mat=(mesh as THREE.Mesh<THREE.BufferGeometry,THREE.ShaderMaterial>).material;
        mat.uniforms.fade.value=opacity*(index===1&&age>1.25&&Math.floor(age*10)%2?.56:1);
      });
    });
  }
  return (t:number)=>events.forEach(update=>update(t));
}

export function riverNight(scene: THREE.Scene, clock: Clock, glow: THREE.Texture) {
  const far=new THREE.Group(); far.name='隔江夜色';scene.add(far);
  sky(far,clock);skyline(far);bridge(far,clock,glow);
  const cruise=ferry(far,clock,glow), display=fireworks(far,clock,glow);
  // The reflection camera sees only the part across the bank.
  far.traverse(o=>o.layers.enable(1));
  return (t:number)=>{cruise(t);display(Math.floor(t*9)/9);};
}
