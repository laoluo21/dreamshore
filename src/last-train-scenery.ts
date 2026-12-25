import * as THREE from 'three';
import {CLOTH,GLOW,Joinery,PRINT,WOOD,type Finish} from './last-train-kit.ts';
import {contactShadows} from './last-train-belongings.ts';
import {LEG_LENGTH,LINE_LENGTH,travelled} from './last-train-journey.ts';
import {region,type PrintName} from './last-train-prints.ts';
import {SCREEN,WATER} from './last-train-sea.ts';
import {SEA_LAYER} from './last-train-stage.ts';

type V=[number,number,number];
const L=LEG_LENGTH,FACE=-Math.PI/2;
const wood={color:'#7d5a3c',kind:WOOD},iron={color:'#4d5754',gloss:.5},concrete={color:'#bdb5a3'},stone={color:'#ded6c4'},white={color:'#efeadc',gloss:.5};
const print=(name:PrintName,glow=0):Finish=>({color:'#ffffff',kind:PRINT,gloss:.25,glow,uv:region(name)});

/** Things one remembers, standing knee-deep along the line. Distances are metres of track from the first platform. */
export function createScenery(scene:THREE.Scene,prop:THREE.Material){
  const pieces:{at:number;node:THREE.Object3D}[]=[];let shade:number[]=[];const under=(x:number,y:number,z:number,w:number,d:number,a=.6)=>{shade.push(x,y,z,w,d,a);};
  const station=(at:number,name:string,j:Joinery)=>{const m=mesh(name,j);m.add(contactShadows(shade));shade=[];return put(at,m);};
  let seed=1989;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const mesh=(name:string,j:Joinery)=>{const m=new THREE.Mesh(j.geometry(),prop);m.name=name;m.layers.enable(SEA_LAYER);return m;};
  const put=(at:number,node:THREE.Object3D)=>{scene.add(node);pieces.push({at,node});return node;};
  /** A memory whose own ground is `sunk` metres below the water. */
  const piece=(name:string,at:number,x:number,yaw:number,sunk:number,build:(j:Joinery)=>void)=>{const j=new Joinery(),ground=shade;shade=[];j.within([x,WATER-sunk,0],yaw,()=>build(j));/* nothing out in the water casts on a platform */shade=ground;return put(at,mesh(name,j));};

  const lampPost=(j:Joinery,x:number,y:number,z:number,h=3.5,arm=-.9)=>{under(x,y,z,.6,.6);
    j.rod([x,y,z],[x,y+h,z],.045,iron,9,.032);j.turn([x,y,z],[[.0001,.28],[.05,.26],[.07,.18],[.10,.02],[.10,0]],iron,12);
    j.tube([[x,y+h-.02,z],[x+arm*.12,y+h+.24,z],[x+arm*.6,y+h+.30,z],[x+arm,y+h+.12,z]],.021,iron,7);
    j.turn([x+arm,y+h-.06,z],[[.26,-.02],[.24,.02],[.09,.09],[.05,.18],[.0001,.19]],{color:'#3f7159',gloss:.8},18);
    j.ball([x+arm,y+h-.07,z],[.085,.10,.085],{color:'#ffd18a',kind:GLOW,glow:7},12);
  };
  const seat=(j:Joinery,x:number,y:number,z:number,w=1.7)=>{under(x+.05,y,z,1.0,w*1.35,.62);for(let i=0;i<4;i++)j.box([x-.17+i*.115,y+.44,z],[.09,.035,w],{color:'#4f8168',kind:WOOD,gloss:.4},.008);for(let i=0;i<3;i++)j.box([x+.27+i*.02,y+.60+i*.125,z],[.03,.09,w],{color:'#4f8168',kind:WOOD,gloss:.4},.008);for(const s of [-1,1]){j.box([x,y+.21,z+s*w*.36],[.40,.42,.05],iron,.01);j.rod([x+.23,y+.42,z+s*w*.36],[x+.31,y+.92,z+s*w*.36],.02,iron);}};
  const board=(j:Joinery,i:number,x:number,y:number,z:number)=>{under(x,y,z,.7,2.9,.45);
    for(const s of [-1,1])j.box([x,y+.92,z+s*1.13],[.09,1.84,.09],{color:'#e9e3d2'},.012);
    j.box([x,y+1.55,z],[.07,1.13,2.26],{color:'#2d6a5c',gloss:.6},.012);
    j.plane([x-.038,y+1.55,z],2.16,1.08,print(('board'+i) as PrintName),[0,FACE,0]);j.plane([x+.038,y+1.55,z],2.16,1.08,print(('board'+i) as PrintName),[0,-FACE,0]);
    j.patch(12,1,(u,v)=>[x-.16+.32*v,y+2.20+.05*Math.sin(v*3.14),z-1.32+2.64*u],{color:'#8a4a37'});
  };
  const TOP=-.16;
  const platform=(j:Joinery,from:number,to:number,depth=3.7)=>{
    const x0=1.98,n=Math.ceil((to-from)/3.2);
    for(let i=0;i<n;i++){const a=from+(to-from)*i/n,w=(to-from)/n;
      j.box([x0+depth/2+.12,TOP-.15,a+w/2],[depth-.24,.30,w-.012],{color:i%2?'#bfb7a5':'#b7af9e'},.008);
      j.box([x0+.12,TOP-.13,a+w/2],[.26,.28,w-.018],stone,.012);j.box([x0+.62,TOP+.002,a+w/2],[.10,.008,w-.03],{color:'#d9ae45'},0);
      j.box([x0+.30,TOP-1.2,a+w/2],[.24,1.9,.34],{color:'#9b9484'},.02);j.box([x0+depth-.4,TOP-1.2,a+w/2],[.24,1.9,.34],{color:'#9b9484'},.02);}
    // grass grows from the seams, on the side away from the train
    for(let i=0;i<70;i++){const z=from+rnd()*(to-from),x=x0+depth-.15+rnd()*.25,h=.12+rnd()*.32;j.patch(1,2,(u,v)=>[x+(u-.5)*.025*(1-v)+v*v*.08*Math.sin(i),TOP-.02+h*v,z+v*v*.10*Math.cos(i*3)],{color:i%3?'#6f9350':'#93a85a'});}
  };
  const case_=(j:Joinery,x:number,y:number,z:number,color:string,s=1,yaw=0)=>{under(x,y,z,.55*s,1.0*s,.75);j.within([x,y,z],yaw,()=>{j.box([0,.19,0],[.20,.38,.56],{color,gloss:.4},.03);for(const k of [-1,1])j.box([0,.19,k*.17],[.206,.386,.03],{color:'#6b4329'},.004);j.tube([[0,.38,-.07],[0,.43,-.05],[0,.43,.05],[0,.38,.07]],.010,{color:'#5d3a22'},6);},s);};
  const pot=(j:Joinery,x:number,y:number,z:number,flower:string,s=1)=>{under(x,y,z,.62*s,.62*s,.7);j.turn([x,y,z],[[.0001,0],[.09*s,0],[.13*s,.20*s],[.145*s,.20*s],[.145*s,.23*s],[.12*s,.23*s],[.0001,.20*s]],{color:'#a65a3a'},14);
    for(let i=0;i<9;i++){const a=i*2.4,r=.04+.13*s*rnd(),h=(.34+.32*rnd())*s;j.rod([x,y+.2*s,z],[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],.006,{color:'#587f42'},4);j.ball([x+Math.cos(a)*r*1.1,y+h*.86,z+Math.sin(a)*r*1.1],[.06*s,.012,.04*s],{color:'#5f8a48'},6);j.ball([x+Math.cos(a)*r,y+h,z+Math.sin(a)*r],[.038*s,.026*s,.038*s],{color:i%4?flower:'#f3e3c0'},7);}};
  const tree=(j:Joinery,x:number,y:number,z:number,h:number,fruit:string,leaf:[string,string,string])=>{
    const tips:V[]=[];
    const grow=(p:V,d:V,len:number,r:number,n:number)=>{const q:V=[p[0]+d[0]*len,p[1]+d[1]*len,p[2]+d[2]*len];j.rod(p,q,r,{color:'#5f4a3a'},n>2?9:5,r*.66);if(n===0){tips.push(q);return;}
      for(let i=0;i<(n>2?4:3);i++){const a=rnd()*6.283,s=.55+.35*rnd(),e:V=[d[0]*.75+Math.cos(a)*s,d[1]*.8+.30+.2*rnd(),d[2]*.75+Math.sin(a)*s],m=Math.hypot(...e);grow(q,[e[0]/m,e[1]/m,e[2]/m],len*(.62+.14*rnd()),r*.62,n-1);}};
    grow([x,y,z],[.06,1,.04],h*.32,h*.036,3);
    for(const [i,t] of tips.entries()){
      for(let k=0;k<26;k++){const e=rnd()*6.283,f=Math.acos(2*rnd()-1),q=h*.115*Math.cbrt(rnd()),up=Math.cos(f),a:V=[t[0]+Math.sin(f)*Math.cos(e)*q*1.25,t[1]+up*q*.85,t[2]+Math.sin(f)*Math.sin(e)*q*1.25],w=.10+.07*rnd();
        j.add(new THREE.SphereGeometry(1,4,2).scale(w,w*.22,w*.62).rotateX(rnd()*2.4-1.2).rotateY(rnd()*6.28).rotateZ(rnd()*1.2-.6),{color:leaf[up<-.2?0:(i+k)%2+1]},a);}
      if(fruit&&i%2===0)j.ball([t[0]+.1*Math.sin(i),t[1]-h*.10,t[2]+.1*Math.cos(i)],.066,{color:fruit,gloss:.6},9);}
  };
  const cloth=(j:Joinery,z:number,w:number,h:number,f:Finish)=>j.patch(8,8,(u,v)=>[.022*Math.sin(u*17+z),2.0-h*v-.05*Math.sin(u*3.14),z-w/2+w*u],{kind:CLOTH,gloss:0,glow:1,...f});
  const shirt=(j:Joinery,z:number,color:string,s=1)=>{cloth(j,z,.44*s,.62*s,{color});for(const e of [-1,1])j.patch(3,3,(u,v)=>[.01,2.0-.02-.16*s*v-.10*s*u,z+e*(.21*s+.20*s*u)],{color,kind:CLOTH,glow:1});};
  const washing=(j:Joinery,span:number,hang:()=>void)=>{for(const e of [-1,1]){j.rod([0,-2.1,e*span/2],[0,2.2,e*span/2],.045,wood,8);j.rod([-.5,2.04,e*span/2],[.5,2.04,e*span/2],.026,wood,6);}j.tube(Array.from({length:9},(_,i)=>[0,2.02-.05*Math.sin(i/8*3.14),-span/2+span*i/8] as V),.006,{color:'#d9d2bf'},4);hang();};

  // === 今天 · afternoon ==================================================================
  {const j=new Joinery();platform(j,-38,30);board(j,0,4.3,TOP,-7.5);board(j,0,4.3,TOP,19);for(const z of [-30,-16,3,13,26])lampPost(j,4.9,TOP,z);seat(j,4.7,TOP,-2.6);seat(j,4.7,TOP,9);case_(j,4.35,TOP,-3.9,'#8a5a38',1,.2);
    for(const [z,c] of [[-12,'#d6493c'],[-11.5,'#efb13c'],[-5.2,'#d6493c'],[6.6,'#e7879a'],[7.1,'#efb13c'],[15,'#d6493c'],[-22,'#e7879a']] as const)pot(j,5.25,TOP,z,c,1.15);
    // ice-lolly box: a wooden chest under a quilt
    j.within([4.2,TOP,-18.6],.2,()=>{j.box([0,.55,0],[.52,.52,.72],{color:'#f1ead6',gloss:.4},.02);j.box([0,.84,0],[.58,.10,.78],{color:'#7fa9b8'},.04);j.plane([-.262,.55,0],.60,.22,print('post'),[0,FACE,0]);for(const s of [-1,1])for(const e of [-1,1])j.box([s*.2,.15,e*.3],[.05,.30,.05],wood,.005);});
    under(4.2,TOP,-18.6,1.0,1.25,.7);under(4.75,TOP,-24.5,.55,2.1,.5);
    // a bicycle with its bell
    j.within([4.75,TOP+.34,-24.5],0,()=>{const d={color:'#26312f',gloss:.8},c={color:'#cfd2cc',gloss:1};for(const z of [-.55,.55]){j.add(new THREE.TorusGeometry(.33,.018,6,34).rotateY(Math.PI/2),d,[0,0,z]);for(let i=0;i<14;i++){const a=i*Math.PI/7;j.rod([0,0,z],[0,Math.cos(a)*.32,z+Math.sin(a)*.32],.0025,c,3);}}
      for(const [a,b] of [[[0,0,.55],[0,.62,.40]],[[0,.50,.42],[0,.46,-.12]],[[0,.40,.45],[0,-.05,.02]],[[0,.60,-.17],[0,-.05,.02]],[[0,-.05,.02],[0,0,-.55]],[[0,.42,-.13],[0,0,-.55]]] as [V,V][])j.rod(a,b,.016,d,7);j.tube([[-.27,.70,.24],[-.22,.72,.38],[0,.66,.42],[.22,.72,.38],[.27,.70,.24]],.012,c,6);j.box([0,.64,-.20],[.15,.06,.26],{color:'#5b3a26'},.03);j.box([0,.38,-.58],[.13,.02,.36],d,.004);});
    // loudspeaker on its pole
    j.rod([5.3,TOP,1],[5.3,5,1],.055,wood,8);for(const s of [-1,1])j.add(new THREE.ConeGeometry(.24,.42,18,1,true).rotateX(s*Math.PI/2),{color:'#9fb0ae',gloss:.8},[5.3,4.6,1+s*.26]);station(0,'站台 · 今天',j);}

  piece('晾在水上的床单',150,7.4,0,0,j=>j.within([0,-WATER,0],0,()=>{const line=(x:number,z:number,span:number,hang:()=>void)=>j.within([x,0,z],0,()=>washing(j,span,hang));
    line(0,0,7,()=>{cloth(j,-1.9,2.1,1.7,{color:'#ffffff',uv:region('sheetA')});cloth(j,.6,1.9,1.55,{color:'#dfeaf0'});shirt(j,2.3,'#f2efe6');});
    line(1.6,9,7,()=>{cloth(j,-1.6,2.2,1.7,{color:'#ffffff',uv:region('sheetB')});shirt(j,.5,'#6f9cc0');shirt(j,1.35,'#e7c65b',.7);cloth(j,2.5,.7,.5,{color:'#d8605a'});});
    line(-.4,18,7,()=>{cloth(j,-1.2,2.3,1.75,{color:'#ffffff',uv:region('quilt')});cloth(j,1.6,2.2,1.6,{color:'#f3eee0'});});}));

  const swings=piece('还在晃的秋千',330,-11.5,.25,.5,j=>{for(const e of [-1.9,1.9])for(const s of [-1,1])j.rod([s*1.05,0,e],[0,3.05,e],.055,{color:'#d9564a',gloss:.5},9);j.rod([0,3.05,-2.1],[0,3.05,2.1],.055,{color:'#4c8fb0',gloss:.5},10);});
  const swing=new THREE.Group();swing.position.set(-11.5,WATER+2.5,0);swing.rotation.y=.25;const seats=[-.85,.85].map(z=>{const j=new Joinery();for(const e of [-.21,.21])j.rod([0,0,z+e],[0,-2.0,z+e],.011,{color:'#b9b5a8',gloss:.8},5);j.box([0,-2.02,z],[.24,.045,.52],{color:'#e2b23f',kind:WOOD},.01);const m=mesh('秋千板',j);swing.add(m);return m;});swings.add(swing);

  piece('大象滑梯',440,8.2,-.45,.45,j=>{const skin:Finish={color:'#8fb4c4',gloss:.3},pink={color:'#e3a59c'};
    j.ball([0,1.75,0],[1.0,.98,1.28],skin,26);j.ball([0,2.15,1.35],[.74,.76,.72],skin,22);for(const s of [-1,1]){j.ball([s*.88,2.18,1.12],[.12,.66,.54],skin,16);j.ball([s*.95,2.18,1.14],[.09,.48,.38],pink,14);for(const z of [-.75,.70])j.rod([s*.58,0,z],[s*.58,1.35,z],.30,skin,16,.27);j.ball([s*.38,2.36,1.93],[.085,.11,.06],{color:'#232a2e',gloss:1},10);j.tube([[s*.36,1.82,1.85],[s*.46,1.62,2.15],[s*.42,1.70,2.42]],.055,{color:'#f4eddc',gloss:.5},7);}
    const path=(v:number):V=>[0,2.05-1.92*(v*v*(3-2*v))*.98,1.75+3.5*v];
    j.patch(12,22,(u,v)=>{const p=path(v),a=(u-.5)*3.1;return [Math.sin(a)*.36,p[1]+.30-Math.cos(a)*.30,p[2]];},{color:'#d9d4c4',gloss:.8});for(const s of [-1,1])j.tube(Array.from({length:9},(_,i)=>{const p=path(i/8);return [s*.36,p[1]+.30,p[2]] as V;}),.05,skin,8);j.patch(12,22,(u,v)=>{const p=path(v),a=(u-.5)*3.1;return [Math.sin(a)*.44,p[1]+.24-Math.cos(a)*.36,p[2]];},skin,true);
    for(let i=0;i<9;i++)j.box([0,.26+i*.27,-2.75+i*.20],[.78,.08,.26],{color:i%2?'#e2b23f':'#d9564a'},.01);for(const s of [-1,1]){j.rod([s*.43,.1,-2.9],[s*.43,2.55,-1.05],.03,{color:'#d9564a'},7);j.rod([s*.43,.85,-2.9],[s*.43,3.35,-1.05],.024,{color:'#e2b23f'},7);j.rod([s*.43,0,-2.9],[s*.43,.9,-2.9],.03,{color:'#d9564a'},7);}j.tube([[0,1.7,-1.25],[.10,1.45,-1.5],[.02,1.2,-1.45]],.04,skin,7);});
  piece('没有人的篮球架',560,-12,1.2,.6,j=>{j.box([0,1.7,0],[.20,3.4,.20],{color:'#4c7f9a'},.02);j.rod([0,3.1,0],[0,3.35,1.3],.06,{color:'#4c7f9a'},8);j.box([0,3.55,1.4],[1.8,1.15,.05],white,.01);for(const [w,h,y] of [[1.8,.05,4.1],[1.8,.05,3.0],[.6,.04,3.75],[.6,.04,3.32]] as const)j.box([0,y,1.43],[w,h,.01],{color:'#c1483d'},0);for(const x of [-.89,.89])j.box([x,3.55,1.43],[.05,1.15,.01],{color:'#c1483d'},0);j.add(new THREE.TorusGeometry(.23,.014,6,24).rotateX(Math.PI/2),{color:'#d9613c'},[0,3.22,1.70]);for(let i=0;i<12;i++){const a=i*.5236;j.rod([Math.cos(a)*.23,3.22,1.70+Math.sin(a)*.23],[Math.cos(a+.4)*.13,2.80,1.70+Math.sin(a+.4)*.13],.005,white,3);}});
  piece('水里的电视机',650,6.6,-1.35,.35,j=>{const tv=(x:number,y:number,z:number,s:number,yaw:number,color:string,show:boolean)=>j.within([x,y,z],yaw,()=>{j.box([0,.30,0],[.80,.60,.50],{color,kind:WOOD,gloss:.6},.04);j.box([0,.30,-.32],[.54,.42,.20],{color:'#33302c'},.05);j.box([-.09,.31,.245],[.56,.47,.03],{color:'#24221f',gloss:.6},.03);j.patch(8,6,(u,v)=>[-.09+(u-.5)*.49,.31+(v-.5)*.39,.268+.022*(1-(2*u-1)**2)*(1-(2*v-1)**2)],{color:show?'#ffffff':'#8fb6d8',kind:SCREEN,gloss:1,glow:1.5,...(show?{uv:region('tv')}:{})});for(const y0 of [.44,.33])j.add(new THREE.CylinderGeometry(.036,.040,.04,14).rotateX(Math.PI/2),{color:'#cfc8b4',gloss:.9},[.30,y0,.262]);for(let i=0;i<6;i++)j.box([.30,.12+i*.022,.252],[.11,.008,.01],{color:'#2a2622'},0);for(const a of [-.45,.35])j.rod([0,.60,-.05],[Math.sin(a)*.75,.60+Math.cos(a)*.75,-.05],.006,{color:'#c9ccc6',gloss:1},5);},s);
    tv(0,0,0,1.45,.1,'#8a4f2f',false);tv(.18,.86,.05,1.15,-.18,'#6e3f2a',true);tv(1.25,-.05,.25,1.2,.45,'#a56a3e',false);tv(-1.25,.02,.2,1.25,-.35,'#5a4436',true);tv(1.18,.66,.20,.85,.2,'#b5473b',false);tv(-2.7,.06,1.0,1.15,.5,'#8a4f2f',false);});
  piece('桌椅还排着队',780,-9.2,.12,.35,j=>{for(let a=0;a<4;a++)for(let b=0;b<5;b++){const x=-a*1.6,z=b*1.5-3+.12*Math.sin(a*3+b);j.within([x,0,z],.06*Math.sin(a*7+b*3),()=>{j.box([0,.76,0],[.42,.035,1.05],{color:'#c49a5e',kind:WOOD,gloss:.4},.006);j.box([0,.62,0],[.36,.03,.98],{color:'#a97f4a',kind:WOOD},.004);for(const s of [-1,1])for(const e of [-1,1])j.rod([s*.17,0,e*.46],[s*.17,.75,e*.46],.018,{color:'#4c7f73'},5);j.box([.50,.44,0],[.30,.03,.9],{color:'#c49a5e',kind:WOOD},.005);for(const s of [-1,1])for(const e of [-1,1])j.rod([.50+s*.11,0,e*.38],[.50+s*.11,.43,e*.38],.015,{color:'#4c7f73'},5);if((a*5+b)%4===0)j.box([.02,.80,.2],[.19,.04,.26],{color:['#d6493c','#e7c65b','#4c8fb0'][a%3]},.004);});}
    j.within([-7.2,0,0],0,()=>{j.box([0,1.55,0],[.09,1.75,3.6],{color:'#9b7446',kind:WOOD},.01);j.plane([.048,1.55,0],3.4,1.62,print('black'),[0,-FACE,0]);for(const e of [-1.5,1.5])j.rod([0,0,e],[0,.8,e],.05,wood,7);});});
  const block=(j:Joinery,x:number,y:number,z:number,floors:number,bays:number,wall:string)=>{const W=3.3,H=2.9,w=bays*W,h=floors*H;j.box([x+5,y+h/2,z],[10,h,w],{color:wall},.05);j.box([x+5,y+h+.25,z],[10.6,.5,w+.6],{color:'#a79f8e'},.03);
    for(let f=0;f<floors;f++)for(let b=0;b<bays;b++){const zc=z-w/2+(b+.5)*W,yc=y+(f+.5)*H,lit=rnd()<.34;j.box([x-.03,yc+.1,zc-.55],[.10,1.45,1.35],{color:'#cfc7b4'},.01);j.box([x-.07,yc+.1,zc-.55],[.06,1.30,1.18],lit?{color:rnd()<.8?'#ffc873':'#a8d0e6',kind:GLOW,glow:1.5+rnd(),gloss:1}:{color:'#31454c',gloss:1},0);
      if(b%2===0){j.box([x-.62,yc-.72,zc+.8],[1.2,.12,1.7],{color:'#cfc6b2'},.01);j.box([x-1.18,yc-.28,zc+.8],[.08,.78,1.7],{color:['#7fa79c','#c98d76','#d7c48c'][(f+b)%3]},.01);if(rnd()<.6)for(let k=0;k<4;k++)j.box([x-1.30,yc+.55,zc+.25+k*.36],[.02,.55+.3*rnd(),.28],{color:['#e8e2d3','#c85a4e','#6b95b5','#e3c05c'][Math.floor(rnd()*4)]},0);}}
    for(let k=0;k<bays;k++){const zc=z-w/2+(k+.3)*W;j.rod([x+3,y+h+.4,zc],[x+3,y+h+2.6,zc],.03,iron,4);for(let a=0;a<4;a++)j.rod([x+3,y+h+1.8+a*.2,zc-.5+a*.05],[x+3,y+h+1.8+a*.2,zc+.5-a*.05],.015,iron,3);}
    j.turn([x+6,y+h+.5,z+w*.3],[[.0001,2.4],[1.0,2.0],[1.1,1.9],[1.1,0]],{color:'#8f9a96'},14);};
  piece('沉了一半的家属楼',900,64,.10,0,j=>{block(j,0,-6.4,0,6,9,'#b9a78c');block(j,26,-5,44,6,7,'#a9a39c');block(j,58,-7,-40,7,8,'#b59c84');});

  // === 昨天 · evening ==================================================================
  {const j=new Joinery();platform(j,-40,30);board(j,1,4.4,TOP,-7.5);board(j,1,4.4,TOP,18);for(const z of [-31,-15,2,12,26])lampPost(j,5.0,TOP,z);seat(j,4.8,TOP,-1.2);seat(j,4.8,TOP,-21);case_(j,4.35,TOP,-2.6,'#6b3a34',1,-.15);case_(j,4.6,TOP,-2.95,'#3f5d58',.8,.3);
    // iron shelter with a fretted edge
    for(let i=0;i<4;i++){const z=4+i*3.6;j.rod([5.2,TOP,z],[5.2,2.85,z],.055,{color:'#3f7159',gloss:.5},10);j.tube([[5.2,2.1,z],[4.9,2.55,z],[4.2,2.86,z]],.026,{color:'#3f7159'},6);j.rod([5.4,2.98,z],[3.2,2.80,z],.035,{color:'#3f7159'},6);}
    j.patch(2,96,(u,v)=>[3.05+2.6*u,2.86+.16*u+.028*Math.sin(v*96*1.57),3.2+12.4*v],{color:'#a8604a',gloss:.3});for(let i=0;i<41;i++)j.add(new THREE.CylinderGeometry(.13,.13,.03,3).rotateZ(Math.PI/2),{color:'#d8c999'},[3.04,2.79,3.4+i*.3]);
    j.plane([5.12,1.4,9.4],.62,.62,print('poster'),[0,FACE,0]);j.box([5.16,1.4,9.4],[.05,.70,.70],wood,.01);j.plane([5.12,1.38,5.8],.62,.78,print('times'),[0,FACE,0]);j.box([5.16,1.38,5.8],[.05,.86,.70],wood,.01);
    // a red umbrella somebody opened and then forgot
    j.within([3.6,TOP+.36,-11.8],.4,()=>{for(let i=0;i<10;i++){const a=i*.6283,b=a+.6283;j.patch(3,5,(u,v)=>{const q=a+(b-a)*u,r=.56*Math.sin(v*1.35);return [Math.cos(q)*r,.36*Math.cos(v*1.35)-.02*Math.sin(u*3.14)*v,Math.sin(q)*r];},{color:i%2?'#c43a33':'#d2493f',gloss:.4});}j.rod([0,-.30,0],[0,.42,0],.009,iron,6);j.tube([[0,-.30,0],[0,-.36,.02],[0,-.36,.07],[0,-.32,.08]],.011,wood,6);},1,.95);
    pot(j,5.3,TOP,-5.4,'#e7879a',1.1);pot(j,5.3,TOP,-4.8,'#efb13c',1.2);station(L,'站台 · 昨天',j);}
  // The wheel turns against the last of the sun.
  const wheel=new THREE.Group(),R=31,HUB:V=[-150,33,0];wheel.name='黄昏里的摩天轮';
  {const j=new Joinery(),r={color:'#7e6a72',gloss:.4};for(const s of [-1,1])for(const e of [-1,1])j.rod([HUB[0]+s*5.4,-3,e*15],[HUB[0]+s*2.2,HUB[1],0],.62,r,8,.36);j.rod([HUB[0]-3,HUB[1],0],[HUB[0]+3,HUB[1],0],.9,r,14);wheel.add(mesh('摩天轮支架',j));
    const k=new Joinery();for(const s of [-1.6,1.6]){k.add(new THREE.TorusGeometry(R,.24,6,96).rotateY(Math.PI/2),r,[s,0,0]);k.add(new THREE.TorusGeometry(R*.62,.15,5,72).rotateY(Math.PI/2),r,[s,0,0]);for(let i=0;i<20;i++){const a=i*Math.PI/10;k.rod([s,0,0],[s,Math.cos(a)*R,Math.sin(a)*R],.11,r,4);}}
    for(let i=0;i<80;i++){const a=i*Math.PI/40;k.ball([1.9,Math.cos(a)*R,Math.sin(a)*R],.30,{color:['#ffd18a','#ff9f86','#a8dcf0'][i%3],kind:GLOW,glow:6},5);if(i%2)k.rod([-1.6,Math.cos(a)*R,Math.sin(a)*R],[1.6,Math.cos(a)*R,Math.sin(a)*R],.09,r,4);}
    const spin=mesh('摩天轮',k);spin.position.set(...HUB);wheel.add(spin);wheel.userData.spin=spin;
    const c=new Joinery();c.turn([0,-3.3,0],[[.0001,0],[1.0,.05],[1.45,.7],[1.45,1.15]],white,14);c.turn([0,-3.3,0],[[1.6,2.25],[1.1,2.8],[.0001,3.05]],{color:'#ffffff'},14);for(let i=0;i<6;i++)c.rod([Math.cos(i*1.047)*1.4,-2.2,Math.sin(i*1.047)*1.4],[Math.cos(i*1.047)*1.45,-1.0,Math.sin(i*1.047)*1.45],.05,iron,4);c.ball([0,-1.25,0],.24,{color:'#ffd9a0',kind:GLOW,glow:5},7);c.rod([0,-.3,0],[0,0,0],.1,iron,5);
    const cars=new THREE.InstancedMesh(c.geometry(),prop,20);for(let i=0;i<20;i++)cars.setMatrixAt(i,new THREE.Matrix4());cars.name='摩天轮的座舱';cars.frustumCulled=false;cars.layers.enable(SEA_LAYER);wheel.add(cars);wheel.userData.cars=cars;put(L+30,wheel);}
  piece('水里的一扇门',L+165,8.2,FACE+.35,.3,j=>{const f={color:'#d8cdb4',kind:WOOD};for(const s of [-1,1])j.box([s*.56,1.12,0],[.13,2.36,.20],f,.012);j.box([0,2.34,0],[1.34,.15,.22],f,.012);j.plane([0,1.16,-.06],1.0,2.2,{color:'#ffd38a',kind:GLOW,glow:3.4});
    j.within([-.49,0,.06],-.95,()=>{j.box([.49,1.14,0],[.98,2.20,.05],{color:'#a53a30',gloss:.5},.01);for(const y of [.62,1.62])j.box([.49,y,.028],[.66,.74,.012],{color:'#8c2f27',gloss:.5},.006);j.ball([.88,1.08,.055],.035,{color:'#d9b35a',gloss:1},10);j.plane([.49,1.72,.036],.42,.42,print('poster'));});j.box([0,.06,.35],[1.5,.16,.9],concrete,.02);case_(j,.95,.14,.5,'#a0783f',.9,.7);});
  piece('绿色的信箱',L+250,-9.5,-FACE-.3,.35,j=>{const g={color:'#1f6b46',gloss:.6};j.add(new THREE.CylinderGeometry(.30,.30,1.35,28),g,[0,.90,0]);j.ball([0,1.575,0],[.33,.17,.33],g,22);j.add(new THREE.CylinderGeometry(.34,.34,.07,28),g,[0,1.56,0]);j.add(new THREE.CylinderGeometry(.35,.37,.24,28),{color:'#174f35',gloss:.5},[0,.12,0]);j.add(new THREE.CylinderGeometry(.304,.304,.46,20,1,true,-.85,1.7),print('post'),[0,1.12,0]);for(let i=0;i<5;i++)j.box([.5+.2*Math.sin(i*2),.352,.5+.3*i],[.16,.003,.23],{color:'#f4eddc'},0,[0,i*1.3,0]);});
  piece('一直亮到海里去的路灯',L+430,0,0,.5,j=>{for(let i=0;i<14;i++){const x=6.6+i*i*.34+i*.9,z=20-i*17,m={color:'#54625f',gloss:.6};j.turn([x,0,z],[[.24,0],[.24,.9],[.17,1.0],[.10,1.25],[.075,1.5],[.055,4.6]],m,12);
    for(const [a,r,y] of [[0,0,5.05],[0,.62,4.45],[2.094,.62,4.45],[4.189,.62,4.45]] as const){const q:V=[x+Math.cos(a+i)*r,y,z+Math.sin(a+i)*r];if(r)j.tube([[x,4.0,z],[x+Math.cos(a+i)*r*.7,3.95,z+Math.sin(a+i)*r*.7],[q[0],4.22,q[2]]],.028,m,6);else j.rod([x,4.5,z],[x,4.85,z],.04,m,7);j.turn([q[0],y-.25,q[2]],[[.0001,0],[.09,0],[.07,.07]],m,9);j.ball(q,.215,{color:'#ffdca6',kind:GLOW,glow:3.6},12);}}});
  piece('还通着的电话亭',L+640,-9.8,-FACE,.32,j=>{const b={color:'#c8453a',gloss:.6};for(const x of [-.5,.5])for(const z of [-.5,.5])j.box([x,1.2,z],[.08,2.4,.08],b,.01);j.box([0,2.45,0],[1.2,.20,1.2],b,.03);j.box([0,2.62,0],[.95,.14,.95],b,.05);j.box([0,.05,0],[1.16,.14,1.16],{color:'#8d8576'},.01);j.plane([0,2.45,.605],1.0,.16,{color:'#ffe9bd',kind:GLOW,glow:2.4});for(const s of [-1,1])for(let i=1;i<4;i++)j.box([s*.5,.1+i*.55,0],[.03,.035,.95],b,0);
    j.box([0,1.2,-.47],[.96,2.3,.03],{color:'#e8c98d',glow:.55},0);for(const s of [-1,1]){j.box([s*.47,.32,0],[.03,.55,.92],b,.004);j.box([s*.475,1.45,0],[.012,1.65,.92],{color:'#e6cf9c',glow:.42},0);}j.box([0,1.35,-.44],[.62,.88,.05],{color:'#e9e2cf',glow:.3},.01);j.within([-.48,0,.50],-1.15,()=>{for(const x of [.03,.90])j.box([x,1.18,0],[.06,2.2,.05],b,.008);for(const y of [.12,.62,1.18,1.74,2.25])j.box([.465,y,0],[.9,.05,.05],b,.008);});j.box([0,1.42,-.36],[.34,.46,.14],{color:'#3f86a8',gloss:.6},.02);j.plane([0,1.42,-.288],.33,.44,print('phone'));j.tube([[-.17,1.30,-.3],[-.25,1.0,-.2],[-.10,.85,-.12],[.02,1.05,-.08]],.011,{color:'#26282a'},6);j.box([.04,1.03,-.06],[.06,.06,.23],{color:'#26282a',gloss:.8},.02);j.ball([0,2.30,0],[.16,.05,.16],{color:'#fff0cf',kind:GLOW,glow:8},12);});
  // Another train, going the other way, with every light on.
  const other=new THREE.Group();other.name='对面开来的夜车';{const j=new Joinery();for(let i=0;i<12;i++){const z=i*21.5;j.box([0,1.35,z],[2.9,2.6,20.9],{color:i?'#2f5d4c':'#2b3f58',gloss:.6},.16);j.box([0,1.98,z],[2.93,.10,20.8],{color:'#d9b44f'},0);j.box([0,2.72,z],[2.5,.24,20.6],{color:'#8b938e'},.10);j.box([0,-.35,z],[2.2,.8,17],{color:'#22282a'},.05);if(i)for(let k=0;k<11;k++)for(const s of [-1,1])j.box([s*1.452,1.42,z-8.9+k*1.78],[.03,.92,1.06],{color:rnd()<.86?'#ffcf86':'#f7e6c0',kind:GLOW,glow:2.4+rnd()*1.2},0);}j.ball([0,1.6,-10.7],.22,{color:'#fff1cf',kind:GLOW,glow:26},10);other.add(mesh('夜车',j));}other.position.x=-34;scene.add(other);

  // === 小时候 · night ==================================================================
  {const j=new Joinery();platform(j,-40,30);board(j,2,4.4,TOP,-7.5);board(j,2,4.4,TOP,18);for(const z of [-30,-15,2,12,26])lampPost(j,5.0,TOP,z);seat(j,4.8,TOP,-1.8);
    under(4.55,TOP,-11.45,1.7,1.3,.7);under(4.4,TOP,7.2,1.5,1.0,.55);
    // toy blocks, and a rocking horse no one has outgrown
    [['#d6493c',0,0,0],['#e7c65b',.46,0,.08],['#4c8fb0',.22,.42,.02],['#5f9a6a',-.42,0,.5],['#e7879a',-.35,.42,.45]].forEach(([c,x,y,z],i)=>j.box([4.5+Number(x),TOP+.21+Number(y),-11.6+Number(z)],[.42,.42,.42],{color:String(c),gloss:.4},.03,[0,i*.35,0]));
    j.within([4.4,TOP,7.2],-1.3,()=>{const h={color:'#efe2c8',gloss:.4},r={color:'#d6493c',gloss:.4};j.ball([0,.62,0],[.17,.19,.36],h,16);j.rod([0,.70,.26],[0,1.02,.42],.10,h,10,.075);j.ball([0,1.06,.50],[.075,.09,.17],h,12);for(const s of [-1,1]){j.ball([s*.04,1.19,.41],[.02,.05,.02],h,6);j.tube([[s*.24,.12,-.62],[s*.24,.03,-.2],[s*.24,.03,.25],[s*.24,.14,.66]],.028,r,7);for(const z of [-.24,.24])j.rod([s*.10,.55,z],[s*.24,.07,z*1.5],.035,h,7);j.ball([s*.066,1.09,.55],.016,{color:'#2a2220'},6);}j.box([0,.82,-.02],[.24,.05,.26],r,.02);for(let i=0;i<7;i++)j.ball([0,1.17-i*.06,.36-i*.035],[.035,.05,.05],r,7);j.tube([[0,.68,-.34],[0,.70,-.5],[0,.45,-.56]],.035,r,7);});
    // tyre swing and hopscotch
    ['1','2','3'].forEach((_,i)=>{for(const s of i===1?[-.22,.22]:[0]){for(const e of [-1,1]){j.box([3.7+s,TOP+.004,-18+i*.46+e*.20],[.40,.004,.02],{color:'#f3eee0'},0);j.box([3.7+s+e*.20,TOP+.004,-18+i*.46],[.02,.004,.40],{color:'#f3eee0'},0);}}});station(2*L,'站台 · 小时候',j);}
  // River lanterns, for whoever is still awake.
  {const j=new Joinery();for(let ring=0;ring<2;ring++)for(let i=0;i<8;i++){const a=i*.7854+ring*.39,r0=.07+.05*ring,r1=.17+.10*ring,h=.22-.09*ring;j.patch(2,3,(u,v)=>{const b=a+(u-.5)*(.78-.55*v*v),r=r0+(r1-r0)*v;return [Math.cos(b)*r,.02+h*v*v+.02*v,Math.sin(b)*r];},{color:ring?'#ef9ba4':'#f8cfc4',glow:.75});}j.rod([0,.02,0],[0,.13,0],.028,white,7);j.ball([0,.175,0],[.030,.058,.030],{color:'#ffc065',kind:GLOW,glow:15},8);
    const g=j.geometry();for(const [k,at] of [2*L+150,2*L+240,2*L+330].entries()){const n=64,m=new THREE.InstancedMesh(g,prop,n);for(let i=0;i<n;i++){const s=rnd()<.62?1:-1,x=s*(3.0+Math.pow(rnd(),1.7)*30),z=(rnd()-.5)*96,q=1.1+rnd()*.8;m.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(x,WATER-.01,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rnd()*6,0)),new THREE.Vector3(q,q,q)));}m.name='河灯 '+(k+1);m.layers.enable(SEA_LAYER);m.computeBoundingSphere();put(at,m);}}
  piece('挂着蚊帐的小床',2*L+470,9.2,-.25,.18,j=>{for(const x of [-.65,.65])for(const z of [-1.05,1.05])j.rod([x,0,z],[x,2.15,z],.028,{color:'#c9a55f',kind:WOOD},8);j.box([0,.46,0],[1.36,.10,2.16],wood,.02);j.box([0,.60,0],[1.28,.20,2.06],{color:'#f1ead9'},.06);j.box([0,.73,.28],[1.32,.12,1.42],{color:'#ffffff',uv:region('sheetB')},.05);j.box([0,.77,-.78],[.72,.14,.36],{color:'#e8dfcf'},.06);j.ball([.28,.86,-.70],[.09,.09,.08],{color:'#c78f5a'},12);for(const s of [-1,1])j.ball([.28+s*.07,.94,-.70],.032,{color:'#c78f5a'},8);
    for(const [x,z] of [[-.65,-1.05],[.65,-1.05],[-.65,1.05],[.65,1.05]])j.patch(6,8,(u,v)=>{const a=u*2-1;return [x-Math.sign(x)*(.02+.12*(1-Math.abs(v*2-1))*0+.05*Math.sin(u*15)),2.12-1.6*v,z-Math.sign(z)*(.02+.34*(a*.5+.5)*(1-.55*Math.sin(v*3.14)))];},{color:'#e9f0ee',glow:.10});j.patch(10,8,(u,v)=>[-.65+1.3*u,2.13-.10*Math.sin(u*3.14)*Math.sin(v*3.14),-1.05+2.1*v],{color:'#e9f0ee',glow:.10});
    j.box([1.05,.32,-.7],[.44,.64,.42],wood,.02);j.turn([1.05,.64,-.7],[[.08,0],[.08,.02],[.018,.04],[.018,.22]],{color:'#d8b15a',gloss:1},14);j.turn([1.05,.82,-.7],[[.15,0],[.08,.18]],{color:'#ffdf9f',kind:GLOW,glow:2.8},18);});
  piece('通向天上的楼梯',2*L+620,-17,.5,.5,j=>{for(let i=0;i<34;i++){j.box([0,.18+i*.24,i*.31],[1.7,.11,.40],{color:i%2?'#e2dac8':'#d5ccb8'},.008);if(i%3===0)for(const s of [-1,1]){j.rod([s*.80,.2+i*.24,i*.31],[s*.80,1.15+i*.24,i*.31],.018,iron,5);}}for(const s of [-1,1]){j.rod([s*.80,1.15,0],[s*.80,1.15+33*.24,33*.31],.030,wood,7);j.rod([s*.62,-.1,-.05],[s*.62,33*.24,33*.31],.10,concrete,5);}j.ball([0,34*.24+1.7,34*.31+.2],.20,{color:'#ffdca0',kind:GLOW,glow:9},10);});

  // === 外婆家 · daybreak ================================================================
  {const j=new Joinery();platform(j,-40,30);board(j,3,3.9,TOP,2.6);for(const z of [-30,14,26])lampPost(j,5.0,TOP,z);
    j.box([11.6,TOP-.16,-10],[12,.32,22],{color:'#a99c80'},.02);j.box([11.6,TOP-1.2,-10],[11.6,1.8,21.6],{color:'#8c8270'},.05);
    const hx=9.6,hz=-10,w=9.2,d=5.2,h=3.0,lime={color:'#eee7d8'};
    j.box([hx+d/2,TOP+h/2,hz],[d,h,w],lime,.02);j.box([hx+d/2,TOP+.30,hz],[d+.06,.60,w+.06],{color:'#8d8a80'},.01);for(const e of [-1,1])j.patch(2,2,(u,v)=>[hx+d*(.5+(u-.5)*(1-v)),TOP+h+1.72*v,hz+e*w/2],lime);
    // tiled roof: every other course turned over
    for(const s of [-1,1])j.patch(150,12,(u,v)=>[hx+d/2+s*(d/2+.75)*(1-v),TOP+h-.42+2.24*v+.05*Math.abs(Math.sin(u*75*Math.PI/2*1))-.10*Math.sin(v*3.14)+.012*((v*12)%1),hz-(w/2+.45)+(w+.9)*u],{color:'#4b5358',gloss:.35});
    j.tube(Array.from({length:13},(_,i)=>[hx+d/2,TOP+h+1.86+.16*((i-6)/6)**4,hz-(w/2+.5)+(w+1)*i/12] as V),.13,{color:'#3d4448'},8);
    for(let i=0;i<5;i++){const z=hz-4.2+i*2.1;j.rod([hx-.62,TOP,z],[hx-.62,TOP+h-.42,z],.075,{color:'#6d4a33',kind:WOOD},9);j.rod([hx-.66,TOP+h-.38,z],[hx+.1,TOP+h-.16,z],.05,wood,6);}
    j.box([hx-.01,TOP+1.12,hz],[.08,2.24,1.5],{color:'#6b4630',kind:WOOD},.01);for(const e of [-1,1]){j.within([hx-.06,TOP,hz+e*.74],e>0?-.25:.25,()=>j.box([-.02,1.10,-e*.36],[.05,2.1,.70],{color:'#7d5236',kind:WOOD},.01));j.box([hx-.055,TOP+1.25,hz+e*.98],[.012,1.7,.24],{color:'#c23b32'},0);}j.box([hx-.055,TOP+2.42,hz],[.012,.26,1.3],{color:'#c23b32'},0);j.plane([hx+.045-.10,TOP+1.1,hz],.9,2.0,{color:'#ffce82',kind:GLOW,glow:4.6},[0,FACE,0]);
    for(const z of [hz-2.9,hz+2.9]){j.box([hx-.02,TOP+1.62,z],[.10,1.10,1.40],{color:'#6b4630',kind:WOOD},.01);j.box([hx-.055,TOP+1.62,z],[.06,.94,1.24],{color:'#ffce82',kind:GLOW,glow:3.6,gloss:.8},0);for(let k=-2;k<3;k++)j.box([hx-.09,TOP+1.62,z+k*.25],[.03,.94,.03],wood,0);for(let k=-1;k<2;k++)j.box([hx-.09,TOP+1.62+k*.30,z],[.03,.03,1.24],wood,0);}
    j.box([hx+3.4,TOP+h+1.5,hz+2.6],[.55,1.5,.55],{color:'#9b7a63'},.02);
    under(hx+d/2,TOP,hz,d+3.2,w+2.6,.72);under(7.6,TOP,-7.2,1.1,1.1,.6);under(7.1,TOP,-12.4,.9,.9,.6);under(7.6,TOP,-17.2,4.6,4.6,.42);under(15.8,TOP,-1.6,5.4,5.4,.42);
    // corn and chillies under the eaves, bamboo chair, basin, hens' bowl
    for(let i=0;i<9;i++){const z=hz-1.9+(i<4?-i*.26-.2:(i-4)*.26+2.0+1.7);for(let k=0;k<6;k++)j.ball([hx-.50,TOP+2.42-k*.13,z+.03*Math.sin(k*2)],[.045,.085,.045],{color:i%2?'#c93c2c':'#e6b23c',gloss:.4},6);}
    j.within([7.6,TOP,-7.2],-1.0,()=>{const b={color:'#cda766',kind:WOOD,gloss:.4};for(let i=0;i<8;i++)j.rod([-.24+i*.068,.40,-.22],[-.24+i*.068,.40,.24],.016,b,6);for(let i=0;i<8;i++)j.rod([-.24+i*.068,.42,-.24],[-.24+i*.068,1.0,-.42],.014,b,6);for(const x of [-.27,.27]){for(const z of [-.22,.24])j.rod([x,0,z],[x,.64,z],.022,b,7);j.rod([x,.64,-.3],[x,.64,.28],.022,b,7);}j.rod([-.27,1.0,-.42],[.27,1.0,-.42],.022,b,7);});
    j.turn([7.1,TOP,-12.4],[[.0001,.02],[.20,.02],[.30,.15],[.31,.15]],{color:'#e9e6da',gloss:.8},22);j.ball([7.1,TOP+.10,-12.4],[.17,.10,.17],{color:'#3f8a4d'},16);for(let i=0;i<8;i++)j.ball([7.1+.02*Math.cos(i),TOP+.10,-12.4],[.172,.101,.02],{color:'#245a31'},10);
    tree(j,7.6,TOP,-17.2,5.6,'#e8762a',['#6f9350','#8aa450','#c6923e']);tree(j,15.8,TOP,-1.6,6.4,'',['#5e8a4c','#7a9c54','#6f9350']);for(const [z,c] of [[-5.6,'#d6493c'],[-6.2,'#e7879a'],[-14.6,'#efb13c'],[-15.1,'#d6493c']] as const)pot(j,8.1,TOP,z,c,1.3);seat(j,4.8,TOP,-17.5);
    for(let i=0;i<16;i++)j.rod([5.9,TOP,-19.6+i*.36+(i>9?5.4:0)],[5.9,TOP+.82+.08*Math.sin(i*5),-19.6+i*.36+(i>9?5.4:0)],.024,wood,5);station(3*L,'外婆家',j);}
  piece('系在水里的小船',3*L+170,-10.5,.7,.0,j=>{const p={color:'#5f8a94',kind:WOOD};const hull=(u:number,v:number,o=0):V=>{const z=(u-.5)*4.4,b=Math.sin(Math.PI*Math.min(1,.06+u*.94))**.55,a=(v-.5)*Math.PI;return [Math.sin(a)*(.72*b+o),.42-Math.cos(a)*(.62*b+o)+.35*(2*u-1)**4,z];};j.patch(26,12,(u,v)=>hull(u,v,.03),p);j.patch(26,12,(u,v)=>hull(u,v),{color:'#d8c7a0',kind:WOOD},true);for(const z of [-.9,.7])j.box([0,.32,z],[1.2,.04,.26],{color:'#c9ab74',kind:WOOD},.01);j.rod([.9,.52,-1.3],[-.35,.40,1.2],.022,wood,6);j.box([1.05,.53,-1.6],[.16,.03,.62],wood,.01,[0,.45,0]);j.rod([0,-1,2.9],[0,1.1,2.9],.05,wood,7);j.tube([[0,.75,2.15],[0,.45,2.5],[0,.80,2.9]],.012,{color:'#d8c7a0'},5);});
  for(const [k,x] of [8,-10].entries())piece('水里的向日葵 '+(k+1),3*L+330+k*26,x,0,.6,j=>{for(let i=0;i<58;i++){const s=k?-1:1,a=(s>0?-3.2:3.6)+s*Math.pow(rnd(),1.6)*17,z=(rnd()-.5)*40,h=1.9+rnd()*1.2,yaw=s*(-2.2+rnd()*.6);j.within([a,0,z],yaw,()=>{j.tube([[0,0,0],[.03,h*.5,0],[0,h,.02],[0,h+.10,.12]],.020,{color:'#6d8c45'},5,false,3);for(let q=0;q<4;q++)j.ball([.17*(q%2?1:-1),h*(.38+q*.13),.03],[.17,.02,.10],{color:q%2?'#5f8a48':'#76994e'},7);
      j.within([0,h+.10,.16],0,()=>{j.ball([0,0,0],[.13,.13,.035],{color:'#5a3a20'},12);for(let q=0;q<15;q++){const b=q*.4189;j.add(new THREE.SphereGeometry(1,5,3).scale(.036,.10,.010).translate(0,.20,0).rotateZ(b),{color:q%2?'#f2b92f':'#e9a321'},[0,0,-.005]);}},1.75,.18);});}});
  const kites=new THREE.Group();kites.name='没有人放的风筝';const flown=[[26,17,0,'#d6493c','#f2c84c'],[38,24,-22,'#4c8fb0','#f1ead9'],[19,13,-34,'#e7879a','#5f9a6a']].map(([x,y,z,a,b],i)=>{const j=new Joinery(),s=1.5;const tri=(p:V,q:V,r:V,c:string)=>j.patch(1,1,(u,v)=>u<.5&&v<.5?p:v<.5?q:r,{color:c,glow:.05});
    tri([0,1.0*s,0],[-.72*s,.25*s,.10],[0,.25*s,-.06],String(a));tri([0,1.0*s,0],[0,.25*s,-.06],[.72*s,.25*s,.10],String(b));tri([0,.25*s,-.06],[-.72*s,.25*s,.10],[0,-1.1*s,0],String(b));tri([0,.25*s,-.06],[0,-1.1*s,0],[.72*s,.25*s,.10],String(a));
    for(let k=0;k<3;k++)j.tube([[k*.1-.1,-1.1*s,0],[k*.22-.25,-2.2*s,.3],[k*.1+.2*Math.sin(i+k),-3.3*s,.2],[k*.3-.2,-4.3*s,.6]],.028,{color:String(k%2?a:b)},4,false,5);j.tube([[0,.2,0],[-Number(x)*.16,-Number(y)*.42,3],[-Number(x)*.42,-Number(y)-1.4,9]],.010,{color:'#e9e2cf'},3,false,8);
    const m=mesh('风筝 '+(i+1),j);m.position.set(Number(x),Number(y),Number(z));m.rotation.y=FACE+.4;kites.add(m);return m;});put(3*L+520,kites);
  const balloon=new THREE.Group();balloon.name='拴着气球的椅子';{const j=new Joinery();j.within([-9.2,WATER-.25,0],1.9,()=>{const b={color:'#c49a5e',kind:WOOD};j.box([0,.46,0],[.42,.04,.42],b,.01);for(const s of [-1,1]){j.rod([s*.18,0,.18],[s*.18,.45,.18],.02,b,6);j.rod([s*.18,0,-.18],[s*.18,.95,-.20],.02,b,6);}for(const y of [.68,.86])j.box([0,y,-.195],[.38,.08,.02],b,.004);});balloon.add(mesh('椅子',j));
    const k=new Joinery();k.ball([0,2.5,0],[.30,.37,.30],{color:'#d93a30',gloss:1,glow:.12},22);k.turn([0,2.09,0],[[.035,0],[.012,.05]],{color:'#b52c25'},8);k.tube([[0,2.1,0],[.03,1.4,.03],[-.02,.7,-.02],[0,0,0]],.004,{color:'#efe9da'},4);const m=mesh('红气球',k);m.position.set(-9.2,WATER+.66,0);balloon.add(m);balloon.userData.air=m;}put(3*L+690,balloon);
  piece('风把被单又吹干了',3*L+860,9.5,.0,0,j=>j.within([0,-WATER,0],0,()=>{for(const [x,z,p,q] of [[0,-8,'sheetB','quilt'],[2.6,0,'sheetA','sheetB'],[.6,8,'quilt','sheetA']] as const)j.within([x,0,z],0,()=>washing(j,7,()=>{cloth(j,-1.7,2.3,1.75,{color:'#ffffff',uv:region(p)});cloth(j,1.5,2.1,1.6,{color:'#ffffff',uv:region(q)});}));}));

  const m=new THREE.Matrix4();
  return {update(t:number){
    const run=((travelled(t)%LINE_LENGTH)+LINE_LENGTH)%LINE_LENGTH;
    for(const {at,node} of pieces){let z=at-run;z-=LINE_LENGTH*Math.round(z/LINE_LENGTH);node.position.z=z;node.visible=Math.abs(z)<950;}
    seats.forEach((s,i)=>{s.rotation.z=.34*Math.sin(t*2.02+i*1.3)*(i?.55:1);});
    if(wheel.visible){const turn=t*.052;(wheel.userData.spin as THREE.Object3D).rotation.x=turn;const cars=wheel.userData.cars as THREE.InstancedMesh;for(let i=0;i<20;i++){const a=i*Math.PI/10+turn;cars.setMatrixAt(i,m.makeTranslation(HUB[0],HUB[1]+Math.cos(a)*R,Math.sin(a)*R));}cars.instanceMatrix.needsUpdate=true;}
    flown.forEach((k,i)=>{k.position.y=[17,24,13][i]+.7*Math.sin(t*.6+i*2);k.rotation.z=.16*Math.sin(t*.9+i*1.7);k.rotation.y=FACE+.4+.2*Math.sin(t*.45+i);});
    if(balloon.visible)(balloon.userData.air as THREE.Object3D).rotation.set(.10*Math.sin(t*.8),0,.13*Math.sin(t*.61+1)-.08);
    // It comes once each night, between two dreams.
    const trip=(run-(L+760))/200;other.visible=trip>-1.6&&trip<1.6;if(other.visible)other.position.z=-120-trip*520;
  }};
}
