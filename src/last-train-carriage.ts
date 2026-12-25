import * as THREE from 'three';
import {CAR,CLOTH,FLOOR,GLOW,Joinery,METAL,PANEL,PRINT,VINYL,WOOD,bakeLight,bayZ,type Block,type Finish} from './last-train-kit.ts';
import {carriageMaterial,common,roomChunk,skyChunk,sunChunk,type TrainLight} from './last-train-light.ts';
import {region} from './last-train-prints.ts';

const {W,B,Z0,BAYS,CEIL,EAVE,ZE,DOOR,TAIL,FRONT,WIN}=CAR,U=2*B;
const cream:Finish={color:'#e9dfc3',kind:PANEL,gloss:.42},green:Finish={color:'#7fa78e',kind:PANEL,gloss:.42},ivory:Finish={color:'#efe8d3',kind:PANEL,gloss:.28};
const alloy:Finish={color:'#c9c8c0',kind:METAL,gloss:1},trim:Finish={color:'#5f8a75',kind:PANEL,gloss:.5},vinyl:Finish={color:'#1f6670',kind:VINYL,gloss:.62};
const oak:Finish={color:'#8c5d36',kind:WOOD,gloss:.62},linen:Finish={color:'#f1efe6',kind:CLOTH},iron:Finish={color:'#e6e1d0',gloss:.45},dark:Finish={color:'#3a3f3b',gloss:.3};
type V=[number,number,number];

/** Point on a rounded rectangle, seen from its centre at angle a. */
function rounded(a:number,w:number,h:number,r:number):[number,number]{
  const c=Math.cos(a),s=Math.sin(a);let lo=0,hi=w+h;
  for(let i=0;i<26;i++){const t=(lo+hi)/2,x=Math.abs(c*t)-w+r,y=Math.abs(s*t)-h+r;const d=Math.hypot(Math.max(x,0),Math.max(y,0))+Math.min(Math.max(x,y),0)-r;if(d>0)hi=t;else lo=t;}
  return [c*lo,s*lo];
}
interface Hole{y:number;h:number;w:number;r:number}
/** A wall panel with a rounded opening. Rings of vertices keep the baked light smooth around it. */
function piercedWall(j:Joinery,side:number,z:number,half:number,y0:number,y1:number,hole:Hole,f:Finish,x:number=W){
  const corners=[[half,y1-hole.y],[-half,y1-hole.y],[-half,y0-hole.y],[half,y0-hole.y]].map(([u,v])=>Math.atan2(v,u));
  const angles=[...Array.from({length:52},(_,i)=>-Math.PI+2*Math.PI*(i+.37)/52),...corners].sort((a,b)=>a-b);
  angles.push(angles[0]+2*Math.PI);const n=angles.length-1;
  const outer=(a:number):[number,number]=>{const c=Math.cos(a),s=Math.sin(a),t=Math.min(half/Math.max(Math.abs(c),1e-6),(s>0?y1-hole.y:hole.y-y0)/Math.max(Math.abs(s),1e-6));return [c*t,s*t];};
  j.patch(n,5,(u,v)=>{const a=angles[Math.round(u*n)],[ix,iy]=rounded(a,hole.w,hole.h,hole.r),[ox,oy]=outer(a),k=v**1.35;return [side*x,hole.y+iy+(oy-iy)*k,z+ix+(ox-ix)*k];},f,side<0);
  const profile=[[-.004,x+.10],[-.004,x-.006],[.002,x-.016],[.030,x-.016],[.037,x-.008],[.038,x]];
  j.patch(60,profile.length-1,(u,v)=>{const [o,px]=profile[Math.round(v*(profile.length-1))],[pz,py]=rounded(-Math.PI+2*Math.PI*u,hole.w+o,hole.h+o,hole.r+o);return [side*px,hole.y+py,z+pz];},{...alloy},side<0);
}
const vault=(a:number):[number,number]=>[Math.sign(Math.cos(a))*W*Math.pow(Math.abs(Math.cos(a)),.74),EAVE+(CEIL-EAVE)*Math.pow(Math.max(Math.sin(a),0),.82)];
function ceiling(j:Joinery,z0:number,z1:number,n:number){
  j.patch(26,n,(u,v)=>{const [x,y]=vault(Math.PI*(1-u));return [x,y,z0+(z1-z0)*v];},ivory);
  for(const s of [-1,1])j.box([s*.46,2.578,(z0+z1)/2],[.026,.012,Math.abs(z1-z0)],alloy,.003);
}
function rib(j:Joinery,z:number){
  const pts=Array.from({length:17},(_,i)=>{const [x,y]=vault(Math.PI*i/16);return [x*.992,y-.012,z] as V;});
  j.tube(pts,.016,{...ivory,color:'#ddd3b8'},6,false,2);
}
function lowWall(j:Joinery,side:number,z0:number,z1:number,n:number,top=.80){
  j.patch(n,7,(u,v)=>[side*W,v*top,z0+(z1-z0)*u],green,side<0);
  const m=(z0+z1)/2,d=Math.abs(z1-z0);
  j.box([side*(W-.008),top+.018,m],[.03,.036,d],alloy,.006);
  j.box([side*(W-.006),.06,m],[.016,.12,d],{color:'#4a3b34',gloss:.3},.004);
}
function bench(j:Joinery,z:number,forward:boolean,back:boolean){
  for(const s of [-1,1]){
    const x=s*1.035,w=1.03;
    j.box([x,.80,z],[w,.80,.06],{...cream,color:'#cfc6a6'},.012);
    for(const [on,d] of [[forward,-1],[back,1]] as const){
      if(!on)continue;
      const c=z+d*.285;
      j.box([x,.40,c],[w,.085,.45],vinyl,.036);
      j.box([x,.345,c],[w-.02,.03,.43],cream,.006);
      j.box([x,.18,c-d*.10],[w-.06,.32,.03],{...green,color:'#5e8672'},.006);
      j.box([x,.70,z+d*.052],[w-.03,.50,.055],vinyl,.027);
      // buttons in the upholstery
      for(let i=0;i<4;i++)j.ball([s*(.68+i*.235),.735,z+d*.079],[.012,.012,.005],{color:'#15464d',gloss:.8},7);
      j.plane([x,1.075,z+d*.0745],w-.05,.245,{color:'#f4f2ea',kind:CLOTH,uv:region('rest')},[0,d>0?0:Math.PI,0],6,3);
      j.box([s*.545,.225,c+d*.17],[.035,.42,.035],alloy,.006);
    }
    j.box([x,1.09,z],[w-.03,.236,.138],linen,.026);
    // the end panel one holds on to when the train sways
    j.box([s*.512,.66,z],[.022,1.12,.125],{color:'#d8cfad',kind:PANEL,gloss:.5},.01);
    j.tube([[s*.505,1.06,z-.045],[s*.495,1.20,z-.045],[s*.495,1.245,z],[s*.495,1.20,z+.045],[s*.505,1.06,z+.045]],.011,alloy,6);
    j.plane([s*.4995,.98,z],.10,.075,{color:'#ffffff',kind:PRINT,gloss:.4,uv:[...sub(region('number'),s<0?0:1,4)]},[0,-s*Math.PI/2,0]);
  }
}
const sub=(r:readonly number[],i:number,n:number):[number,number,number,number]=>[r[0]+r[2]*i/n,r[1],r[2]/n,r[3]];
function table(j:Joinery,z:number){
  for(const s of [-1,1]){
    j.box([s*1.30,.747,z],[.52,.026,.56],{color:'#e4dcc2',kind:PANEL,gloss:.72},.012);
    j.box([s*1.045,.747,z],[.016,.032,.565],alloy,.006);
    j.rod([s*1.12,.735,z],[s*1.545,.40,z],.013,alloy);
    j.box([s*1.548,.56,z],[.016,.36,.05],alloy,.004);
    j.plane([s*(W-.0175),.80+.0,z],.001,.001,alloy,[0,-s*Math.PI/2,0]);
  }
}
function rack(j:Joinery,z0:number){
  for(const s of [-1,1]){
    for(const x of [1.15,1.25,1.35,1.45])j.rod([s*x,2.062,z0],[s*x,2.062,z0-U],.0085,alloy,6);
    j.rod([s*1.12,2.105,z0],[s*1.12,2.105,z0-U],.013,alloy,8);
    for(let i=0;i<4;i++){
      const z=z0-(i+.5)*B/2;
      j.tube([[s*1.555,1.995,z],[s*1.46,2.035,z],[s*1.20,2.045,z],[s*1.12,2.105,z]],.010,{...ivory,color:'#d9cfb2'},6);
    }
    for(let i=0;i<2;i++){const z=z0-i*B;j.tube([[s*1.55,1.80,z],[s*1.49,1.795,z],[s*1.475,1.83,z]],.008,alloy,6);j.ball([s*1.475,1.835,z],.013,alloy,8);}
  }
}
function lamp(j:Joinery,z:number,y=2.605){
  j.turn([0,y,z],[[.205,.02],[.205,-.012],[.19,-.026],[.172,-.028]],alloy,28);
  j.turn([0,y-.018,z],[[.0001,-.092],[.06,-.088],[.115,-.068],[.152,-.036],[.174,-.004]].reverse() as [number,number][],{color:'#fff0d2',kind:GLOW,glow:1,gloss:.5},28);
}
function fan(j:Joinery,z:number){
  j.turn([0,2.60,z],[[.06,.02],[.06,-.02],[.03,-.05],[.026,-.12]].reverse() as [number,number][],iron,14);
  j.ball([0,2.435,z],[.062,.062,.062],iron,14);
  for(const [r,y] of [[.225,2.34],[.225,2.40],[.21,2.44],[.06,2.292],[.14,2.302]] as const)
    j.add(new THREE.TorusGeometry(r,.0042,5,40).rotateX(Math.PI/2),{...alloy,color:'#d9dccf'},[0,y,z]);
  for(let i=0;i<18;i++){const a=i*Math.PI/9,c=Math.cos(a),s=Math.sin(a);
    j.tube([[c*.055,2.29,z+s*.055],[c*.15,2.302,z+s*.15],[c*.222,2.338,z+s*.222],[c*.225,2.405,z+s*.225],[c*.17,2.45,z+s*.17],[c*.06,2.455,z+s*.06]],.0026,{...alloy,color:'#d9dccf'},4,false,3);}
  j.ball([0,2.285,z],[.045,.012,.045],{color:'#b8473a',gloss:.8},14);
}
function endWall(j:Joinery,z:number,face:number,top:number,f:Finish,low:Finish){
  // Two jambs and a curved header, subdivided for the bake.
  for(const s of [-1,1]){
    j.patch(8,8,(u,v)=>[s*(.5+(W-.5)*u),.82*v,z],low,(s>0)!==(face<0)?false:true);
    j.patch(8,10,(u,v)=>[s*(.5+(W-.5)*u),.82+(2.05-.82)*v,z],f,(s>0)!==(face<0)?false:true);
  }
  j.patch(24,5,(u,v)=>{const a=Math.PI*(1-u),[x,y]=vault(a);return [x,2.05+(y-2.05)*v*(y>2.05?1:0),z];},f,face<0);
  void top;
}
function doorway(j:Joinery,z:number,depth=.11){
  for(const s of [-1,1])j.box([s*.515,1.03,z],[.05,2.06,depth+.02],alloy,.014);
  j.box([0,2.075,z],[1.08,.05,depth+.02],alloy,.014);
  j.box([0,.012,z],[.98,.024,depth+.06],alloy,.008);
}

export function createCarriage(scene:THREE.Scene,light:TrainLight){
  const u=light.uniforms,skin=carriageMaterial(u,{side:THREE.DoubleSide});
  const show=(j:Joinery,name:string,offset=0,extra:readonly Block[]=[])=>{const m=new THREE.Mesh(j.geometry(bakeLight(j,offset,extra)),skin);m.name=name;m.frustumCulled=false;scene.add(m);return m;};
  // --- the repeated pair of bays ------------------------------------------------------------
  const j=new Joinery(),z0=Z0,z1=Z0-U;
  j.patch(26,30,(p,q)=>[-W+2*W*p,0,z0+(z1-z0)*q],{color:'#7d3527',kind:FLOOR,gloss:.75});
  ceiling(j,z0,z1,16);rib(j,z0-.002);rib(j,z0-B);
  for(const s of [-1,1]){
    lowWall(j,s,z0,z1,24);
    for(let i=0;i<2;i++){
      const c=bayZ(i);piercedWall(j,s,c,B/2,.80,EAVE,WIN,cream);
      j.box([s*(W+.055),WIN.bar,c],[.028,.030,2*WIN.w],alloy,.006);
      j.box([s*(W-.024),WIN.y-WIN.h-.012,c],[.075,.018,2*WIN.w+.04],alloy,.007);
      for(const e of [-1,1])j.box([s*(W+.03),WIN.bar-.035,c+e*.16],[.02,.018,.07],{...alloy,color:'#8d8f88'},.004);
      j.plane([s*(W-.0175),.826,c],.44,.040,{color:'#ffffff',kind:PRINT,gloss:.3,uv:region('notice')},[0,-s*Math.PI/2,0]);
      j.rod([s*(W-.055),2.0,c-.80],[s*(W-.055),2.0,c+.80],.0075,alloy,7);
      for(const e of [-1,1])j.ball([s*(W-.055),2.0,c+e*.80],.014,alloy,8);
    }
  }
  bench(j,z0,true,true);bench(j,z0-B,true,true);table(j,bayZ(0));table(j,bayZ(1));rack(j,z0);lamp(j,z0);fan(j,z0-B);
  const irr=bakeLight(j,-2*U),unit=new THREE.InstancedMesh(j.geometry(irr),skin,BAYS/2),m=new THREE.Matrix4();
  for(let i=0;i<BAYS/2;i++)unit.setMatrixAt(i,m.makeTranslation(0,0,-i*U));
  unit.name='硬座车厢 · 对座、小桌与行李架';unit.frustumCulled=false;scene.add(unit);

  // --- fan blades ---------------------------------------------------------------------------
  const b=new Joinery();
  for(let i=0;i<4;i++)b.within([0,0,0],i*Math.PI/2,()=>b.patch(8,4,(p,q)=>{const r=.03+p*.165,w=(.028+.075*Math.sin(Math.PI*Math.min(p*.9+.08,1)))*(q-.5);return [r,.014*Math.sin((q-.5)*3)*-1,w+.03*p*p];},{color:'#8fb8b4',gloss:.6}));
  b.ball([0,0,0],[.036,.028,.036],{color:'#d9dccf',gloss:.7},12);
  const blades=new THREE.InstancedMesh(b.geometry(bakeLight(b,Z0-3*B)),skin,BAYS/2);
  blades.name='慢慢转的吊扇';blades.frustumCulled=false;scene.add(blades);

  // --- entrance lobby -----------------------------------------------------------------------
  const e=new Joinery(),fz=FRONT;
  e.patch(20,18,(p,q)=>[-W+2*W*p,0,fz+(z0-fz)*q],{color:'#7d3527',kind:FLOOR,gloss:.75});
  ceiling(e,fz,z0,10);
  for(const s of [-1,1]){lowWall(e,s,fz,z0,14);e.patch(14,8,(p,q)=>[s*W,.80+(EAVE-.80)*q,fz+(z0-fz)*p],cream,s<0);}
  endWall(e,fz,-1,EAVE,cream,green);doorway(e,fz);
  e.plane([W-.012,1.42,4.92],.60,.75,{color:'#ffffff',kind:PRINT,gloss:.35,uv:region('times')},[0,-Math.PI/2,0]);
  e.box([W-.007,1.42,4.92],[.012,.80,.65],oak,.004);
  e.plane([-W+.012,1.55,5.45],.42,.42,{color:'#ffffff',kind:PRINT,gloss:.2,uv:region('poster')},[0,Math.PI/2,0]);
  e.plane([-1.02,1.52,fz-.012],.34,.476,{color:'#ffffff',kind:PRINT,gloss:.15,uv:region('calendar')},[0,Math.PI,0]);
  e.plane([1.02,1.62,fz-.012],.36,.135,{color:'#ffffff',kind:PRINT,gloss:.4,uv:region('smoke')},[0,Math.PI,0]);
  e.box([0,2.245,fz-.02],[1.04,.21,.022],alloy,.006);e.plane([0,2.245,fz-.033],1.0,.1875,{color:'#ffffff',kind:PRINT,gloss:.4,uv:region('route')},[0,Math.PI,0]);
  for(let i=0;i<4;i++){const z=4.15+i*.16;e.tube([[-1.55,1.76,z],[-1.48,1.75,z],[-1.465,1.79,z]],.008,alloy,6);}
  show(e,'车厢入口 · 时刻表与挂历');

  // --- sliding door back to the rotunda, with the bellows behind it --------------------------
  const d=new Joinery();
  const leaf=(p:Joinery)=>{
    const pane:Hole={y:1.42,h:.40,w:.27,r:.09};
    p.within([0,0,0],Math.PI/2,()=>{piercedWall(p,-1,0,.485,.02,2.04,pane,{...green,color:'#6d9a86'},.02);piercedWall(p,1,0,.485,.02,2.04,pane,{...green,color:'#6d9a86'},.02);});
    p.box([.37,1.0,-.045],[.03,.30,.035],alloy,.012);p.box([.37,1.0,.045],[.03,.30,.035],alloy,.012);
    p.box([0,.16,-.03],[.82,.22,.012],alloy,.004);
  };
  leaf(d);
  const door=show(d,'通往梦境圆厅的拉门',fz+.07);door.position.set(0,0,fz+.07);
  const g=new Joinery(),fold=(k:number,z:number)=>{const s=k%2?.075:0;
    g.tube([[-.58+s,.03,z],[-.60+s,1.1,z],[-.55+s,2.1-s,z],[0,2.2-s,z],[.55-s,2.1-s,z],[.60-s,1.1,z],[.58-s,.03,z]],.05,{color:'#3b3a3a',kind:VINYL,gloss:.3},8,false,5);};
  for(let i=0;i<14;i++)fold(i,fz+.16+i*.115);
  g.box([0,-.02,fz+.95],[1.3,.04,1.8],{color:'#8a8a84',kind:METAL,gloss:.8},.004);
  g.plane([0,1.2,fz+1.86],1.6,2.6,{color:'#ffe2b0',kind:GLOW,glow:.55},[0,Math.PI,0]);
  show(g,'车厢之间的风挡');

  // --- far bulkhead, washroom passage, open platform --------------------------------------------
  const h=new Joinery();
  for(const [z,face] of [[ZE+.05,1],[ZE-.05,-1]] as const)endWall(h,z,face,EAVE,cream,green);
  doorway(h,ZE,.12);
  bench(h,ZE+.075,false,true);
  h.add(new THREE.CylinderGeometry(.185,.185,.05,40).rotateX(Math.PI/2),oak,[0,2.325,ZE+.075]);
  h.add(new THREE.TorusGeometry(.176,.013,8,44),{color:'#c79b56',kind:METAL,gloss:1},[0,2.325,ZE+.105]);
  h.add(new THREE.CircleGeometry(.168,44),{color:'#ffffff',kind:PRINT,gloss:.5,glow:.10,uv:region('clock')},[0,2.325,ZE+.104]);
  h.plane([.92,1.80,ZE+.056],.30,.225,{color:'#ffffff',kind:PRINT,gloss:.5,uv:region('car')});
  h.plane([-.92,1.82,ZE+.056],.36,.135,{color:'#ffffff',kind:PRINT,gloss:.4,uv:region('smoke')});
  h.patch(18,14,(p,q)=>[-W+2*W*p,0,ZE+(DOOR-ZE)*q],{color:'#6b665c',kind:FLOOR,gloss:.6});ceiling(h,ZE-.05,DOOR,10);lamp(h,-14.98);
  const port:Hole={y:1.45,h:.40,w:.26,r:.09},pc=(ZE+DOOR)/2-.02;
  for(const s of [-1,1]){piercedWall(h,s,pc,.80,0,EAVE,port,s<0?cream:cream);h.box([s*(W-.012),1.02,pc],[.03,.04,1.5],alloy,.006);}
  // washbasin and speckled mirror
  h.box([1.30,.80,-14.62],[.46,.07,.52],{color:'#eef0ea',gloss:1},.03);
  h.turn([1.28,.70,-14.62],[[.0001,0],[.10,.008],[.155,.05],[.175,.137]],{color:'#e2e8e4',gloss:1},22);
  h.tube([[1.50,.84,-14.62],[1.50,1.0,-14.62],[1.42,1.05,-14.62],[1.36,1.0,-14.62]],.013,alloy,8);
  for(const k of [-1,1])h.ball([1.50,.87,-14.62+k*.09],[.02,.016,.02],k<0?{color:'#b5463c',gloss:.8}:{color:'#4a7ea0',gloss:.8},9);
  h.box([1.30,.40,-14.62],[.36,.74,.42],{...green,color:'#6d9a86'},.02);
  h.ball([1.40,.86,-14.46],[.045,.018,.03],{color:'#e8b7a8',gloss:.7},10);
  // end wall and its door, hooked open
  for(const [z,face] of [[DOOR+.05,1],[DOOR-.05,-1]] as const)endWall(h,z,face,EAVE,face<0?{color:'#3f7159',kind:PANEL,gloss:.7}:cream,face<0?{color:'#3f7159',kind:PANEL,gloss:.7}:green);
  doorway(h,DOOR,.12);
  h.within([1.06,0,DOOR-.10],0,()=>leaf(h));
  h.box([-1.02,1.70,DOOR-.062],[.30,.225,.01],alloy,.004);h.plane([-1.02,1.70,DOOR-.069],.29,.2175,{color:'#ffffff',kind:PRINT,gloss:.5,uv:region('car')},[0,Math.PI,0]);
  for(const y of [.86,2.10])h.box([0,y,DOOR-.056],[2*W,.045,.012],{color:'#d9b44f',gloss:.5},.003);
  // platform
  h.patch(20,18,(p,q)=>[-1.62+3.24*p,-.004,DOOR+(TAIL-DOOR)*q],{color:'#8b8f8a',kind:METAL,gloss:.6});
  for(let x=0;x<15;x++)for(let z=0;z<9;z++)h.box([-1.4+x*.2+(z%2)*.1,.002,DOOR-.2-z*.19],[.07,.007,.014],{color:'#a9ada6',kind:METAL,gloss:.8},.002,[0,(x+z)%2?.785:-.785,0]);
  h.box([0,-.10,TAIL+.02],[3.3,.2,.07],{color:'#3f7159',gloss:.6},.01);
  ceiling(h,DOOR-.05,TAIL+.12,10);
  h.patch(24,2,(p,q)=>{const [x,y]=vault(Math.PI*(1-p));return [x*(1+q*.05),y+q*.05,TAIL+.12-q*.01];},{color:'#3f7159',gloss:.6});
  for(const s of [-1,1]){
    h.rod([s*1.52,0,TAIL+.12],[s*1.52,2.2,TAIL+.12],.026,iron,10);
    const rail=(y:number,r:number)=>{h.rod([s*1.52,y,DOOR-.06],[s*1.52,y,TAIL+.12],r,iron,8);h.rod([s*1.52,y,TAIL+.12],[s*.46,y,TAIL+.12],r,iron,8);};
    rail(1.06,.022);rail(.14,.013);rail(.92,.010);
    for(let i=1;i<11;i++)h.rod([s*1.52,.14,DOOR-.06-i*.153],[s*1.52,.92,DOOR-.06-i*.153],.0085,iron,6);
    for(let i=0;i<7;i++)h.rod([s*(.60+i*.13),.14,TAIL+.12],[s*(.60+i*.13),.92,TAIL+.12],.0085,iron,6);
    h.rod([s*.46,0,TAIL+.12],[s*.46,1.08,TAIL+.12],.022,iron,10);h.ball([s*.46,1.11,TAIL+.12],.032,iron,12);
    // red tail lamps
    h.add(new THREE.CylinderGeometry(.075,.085,.12,20).rotateX(Math.PI/2),dark,[s*1.26,.60,TAIL+.09]);
    h.add(new THREE.SphereGeometry(.068,18,10),{color:'#ff2a16',kind:GLOW,glow:.55,gloss:1},[s*1.26,.60,TAIL+.03]);
  }
  for(const y of [1.02,.62]){const pts=Array.from({length:9},(_,i)=>[-.44+i*.11,y-.10*(1-((i-4)/4)**2),TAIL+.12] as V);h.tube(pts,.007,{color:'#d8d5c8',kind:METAL,gloss:1},5);}
  h.box([-.95,.42,-16.55],[.34,.035,.30],oak,.012);for(const a of [-1,1])for(const c of [-1,1])h.rod([-.95+a*.13,.42,-16.55+c*.11],[-.95+a*.16,0,-16.55+c*.135],.014,oak,8);
  show(h,'车尾 · 洗手间过道与观景阳台',0,[[-W,0,ZE-.06,-.5,2.05,ZE+.06],[.5,0,ZE-.06,W,2.05,ZE+.06],[1.07,.02,-14.88,W,.83,-14.36],[-1.12,.40,-16.7,-.78,.44,-16.4]]);

  // --- glass ----------------------------------------------------------------------------------
  const pane=new THREE.PlaneGeometry(1,1),glass=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec3 vP,vN;varying vec2 vQ;void main(){vec4 p=instanceMatrix*vec4(position,1.);vP=p.xyz;vN=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));vQ=uv-.5;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:common+skyChunk+sunChunk+roomChunk+`varying vec3 vP,vN;varying vec2 vQ;
      void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
        float F=.055+.95*pow(1.-dot(N,V),4.6);
        vec3 seen=abs(cameraPosition.x)<1.6?roomSeen(cameraPosition,reflect(-V,N),.05):skyBase(reflect(-V,N));
        // Old water marks only show when the sun is behind them.
        float dust=smoothstep(.50,.86,texture2D(uNoise,vP.zy*.8).r)*.5+smoothstep(.55,1.,texture2D(uNoise,vP.zy*vec2(2.2,.45)).a)*.5+.16*smoothstep(.30,.52,max(abs(vQ.x),abs(vQ.y)));
        float mu=max(dot(-V,uLight),0.),edge=max(abs(vQ.x),abs(vQ.y));
        vec3 glow=(uLightCol*(.003+.040*pow(mu,6.))+uSkyL*.006)*dust;
        float a=F*.62+.018;gl_FragColor=vec4(seen*F*.62+glow+vec3(.012,.020,.018)*uHor,a*step(edge,.5));}`,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const panes=new THREE.InstancedMesh(pane,glass,BAYS*2+3),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);let n=0;
  for(const s of [-1,1]){
    q.setFromAxisAngle(up,-s*Math.PI/2);
    for(let i=0;i<BAYS;i++)panes.setMatrixAt(n++,m.compose(new THREE.Vector3(s*(W+.075),WIN.y,bayZ(i)),q,new THREE.Vector3(2*WIN.w+.02,2*WIN.h+.02,1)));
    panes.setMatrixAt(n++,m.compose(new THREE.Vector3(s*(W+.075),port.y,pc),q,new THREE.Vector3(.54,.82,1)));
  }
  panes.setMatrixAt(n++,m.compose(new THREE.Vector3(1.06,1.42,DOOR-.10),q.identity(),new THREE.Vector3(.56,.82,1)));
  panes.name='车窗玻璃';panes.frustumCulled=false;panes.renderOrder=20;scene.add(panes);

  // --- gauze ----------------------------------------------------------------------------------
  const cloth=new THREE.PlaneGeometry(1,1,18,16);
  const gauze=new THREE.ShaderMaterial({uniforms:u,transparent:true,side:THREE.DoubleSide,depthWrite:false,
    vertexShader:common+`attribute vec3 place;varying vec3 vP;varying vec2 vQ;varying float vSide;
      void main(){
        float u=uv.x,v=1.-uv.y,s=sign(place.x),e=place.y,id=place.z;vQ=vec2(u,v);vSide=s;
        float gust=.5+.5*sin(uTime*.53+id*1.7)*sin(uTime*.31+id*.6),go=.35+.65*uSpeed/15.5;
        float swing=pow(v,1.7)*(.035+.215*gust*gust*go);
        float width=.200+.035*v+.10*swing;
        float z=e*(.71-u*width-swing*.30*u);
        float folds=sin(u*30.+id*2.+sin(v*2.5+uTime*.8+id)*.8*v)*(.017+.010*v);
        float x=${(W-.055).toFixed(3)}-abs(folds)*.35-folds*.5-swing*(.35+.65*u)-.018*v*sin(uTime*2.1+id*3.+v*4.)*gust;
        vP=vec3(s*x,2.0-v*1.215+.05*swing*u,z+${bayZ(0).toFixed(3)}-floor(id*.5)*${B.toFixed(3)});
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`,
    fragmentShader:common+skyChunk+sunChunk+`varying vec3 vP;varying vec2 vQ;varying float vSide;
      void main(){
        vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(cameraPosition-vP);if(dot(N,V)<0.)N=-N;
        vec3 sky=vSide<0.?uSkyL:uSkyR;float toward=step(0.,uLight.x*vSide);
        // Gathered cloth is brightest where the weave lies flat to the window.
        float nx=abs(N.x),thick=1.-nx;
        float sun=toward*poles(vP)*(.30+.70*abs(dot(N,uLight)))*smoothstep(2.0,1.94,vP.y)*smoothstep(.80,.90,vP.y);
        vec3 c=vec3(.95,.93,.87)*(sky*(.30+.25*nx)+uLightCol*sun*mix(.17,.07,uMoon)+uRoom*.36+uLamp*.055);
        float hem=smoothstep(.80,.815,vQ.y),a=.52+.42*thick;
        vec2 g=vec2(vQ.x*9.,(vQ.y-.80)*32.);vec2 f=fract(g+vec2(.5*mod(floor(g.y),2.),0.))-.5;
        float r=length(f),petal=.27+.09*cos(atan(f.y,f.x)*5.);
        float hole=smoothstep(.03,.0,abs(r-petal)-.03)+smoothstep(.09,.06,r);
        a=mix(a,mix(.24,.94,sat(hole)),hem*step(vQ.y,.955));a=mix(a,.95,smoothstep(.955,.965,vQ.y));
        a*=step(vQ.y,.985+.012*cos(vQ.x*66.));
        gl_FragColor=vec4(c,a);
      }`});
  const curtains=new THREE.InstancedBufferGeometry();curtains.index=cloth.index;
  curtains.setAttribute('position',cloth.getAttribute('position'));curtains.setAttribute('uv',cloth.getAttribute('uv'));
  const places:number[]=[];for(let i=0;i<BAYS;i++)for(const s of [-1,1])for(const e of [-1,1])places.push(s,e,i*2+(e>0?1:0));
  curtains.setAttribute('place',new THREE.InstancedBufferAttribute(new Float32Array(places),3));curtains.instanceCount=places.length/3;
  const drapes=new THREE.Mesh(curtains,gauze);drapes.name='被风吹起的白纱窗帘';drapes.frustumCulled=false;drapes.renderOrder=24;scene.add(drapes);

  // --- clock hands ------------------------------------------------------------------------------
  const hands=[[.078,.011],[.122,.007]].map(([len,w],i)=>{
    const k=new Joinery();k.box([0,len/2-.012,0],[w,len+.024,.003],{color:'#2a2724',gloss:.4},.001);k.ball([0,0,.002],[.010,.010,.004],{color:'#c79b56',kind:METAL,gloss:1},10);
    const mesh=new THREE.Mesh(k.geometry(new Float32Array(k.count*4).map((_,q)=>[.06,.06,.12,.6][q%4])),skin);mesh.position.set(0,2.325,ZE+.109+i*.004);mesh.name=i?'分针':'时针';scene.add(mesh);return mesh;});

  // --- dust that only exists inside the sunbeams ----------------------------------------------------
  const motes=new THREE.BufferGeometry(),mp:number[]=[],ms:number[]=[];let seed=5;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<620;i++){mp.push((rnd()*2-1)*1.5,.1+rnd()*2.1,ZE+rnd()*(FRONT-ZE));ms.push(rnd());}
  motes.setAttribute('position',new THREE.Float32BufferAttribute(mp,3));motes.setAttribute('seed',new THREE.Float32BufferAttribute(ms,1));
  const speck=new THREE.Points(motes,new THREE.ShaderMaterial({uniforms:{...u,uPixel:{value:720}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:common+sunChunk+`attribute float seed;varying vec3 vC;uniform float uPixel;
      void main(){vec3 p=position+vec3(sin(uTime*.21+seed*40.)*.12,sin(uTime*.13+seed*71.)*.16,sin(uTime*.17+seed*23.)*.22);
        float s=sunlit(p);vC=uLightCol*s*(.05+.12*fract(seed*7.))*(.6+.4*sin(uTime*(.6+seed)+seed*50.));
        vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
        gl_PointSize=s<.02?0.:clamp((.0032+.0035*seed)*uPixel*projectionMatrix[1][1]*.5/max(-q.z,.25),1.,7.);}`,
    fragmentShader:'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.1,r),1.);}'}));
  speck.name='光里的灰尘';speck.frustumCulled=false;speck.renderOrder=30;scene.add(speck);

  const spin=new THREE.Quaternion(),one=new THREE.Vector3(1,1,1),at=new THREE.Vector3();
  function update(t:number,hour:string){
    for(let i=0;i<BAYS/2;i++)blades.setMatrixAt(i,m.compose(at.set(0,2.36,Z0-B-i*U),spin.setFromAxisAngle(up,t*(5.1+i*.23)+i),one));
    blades.instanceMatrix.needsUpdate=true;
    const [hh,mm]=hour.split(':').map(Number),minute=mm+(t%2)/2;
    hands[1].rotation.z=-minute*Math.PI/30;hands[0].rotation.z=-(hh%12+mm/60)*Math.PI/6;
  }
  const shut=door.position.z;
  return {skin,update,door,pixel:(speck.material as THREE.ShaderMaterial).uniforms.uPixel,
    slide(progress:number){const k=progress*progress*(3-2*progress);door.position.x=-k*.985;/* clear of the wall it slides behind */door.position.z=shut+.075*Math.min(1,k*9);}};
}
