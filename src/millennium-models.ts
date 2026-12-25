import * as THREE from 'three';
import { modelKit, bakeModel, SignAtlas, cloneSurface, thickGlass, type ModelKit } from './millennium-kit.ts';

import { flange, servicePipe, weeds, chippedLedge, seatedGuest, bottle, cat } from './millennium-details.ts';

export const MILLENNIUM_SITES=[
  {id:'drinks',name:'星光冷饮',x:4.8,z:-3.2,scale:.72,width:7.8,depth:6.5},
  {id:'telecom',name:'中国电信',x:-4.8,z:-12.0,scale:.76,width:8,depth:5.3},
  {id:'computer',name:'阳光电脑培训班',x:4.8,z:-12.0,scale:.72,width:7.2,depth:5.7},
] as const;

function plinth(k:ModelKit,w:number,d:number){
  k.box(w,.20,d,0,-.02,0,k.p.stone,.10);k.box(w-.18,.08,d-.18,0,.10,0,k.p.stone,.04);
  chippedLedge(k,0,.02,d/2+.002,w-.2,Math.floor(w*10));
  for(const side of [-1,1])for(let j=0;j<3;j++)weeds(k,side*(w/2-.28),.19,-d/2+.6+j*.85,j+side);
  // Individually jointed sidewalk edging reads as a small handcrafted architectural model.
  for(let x=-w/2+.35;x<w/2-.2;x+=.56)k.box(.53,.13,.32,x,.16,d/2-.2,k.p.stone,.025);
}
function window(k:ModelKit,x:number,y:number,z:number,w:number,h:number){
  k.box(w,h,.035,x,y,z,k.glass,.02);for(const dx of [-w/2,0,w/2])k.box(.045,h+.07,.06,x+dx,y,z+.025,k.p.metal);
  for(const dy of [-h/2,h/2])k.box(w+.08,.05,.07,x,y+dy,z+.03,k.p.metal);
}
function tank(k:ModelKit,x:number,y:number,z:number,rx:number,ry:number,rz:number){
  // Rust blooms on the lower seam and runs down under the fittings.
  const skin=new THREE.SphereGeometry(1,28,18),pos=skin.getAttribute('position'),colors:number[]=[];
  for(let i=0;i<pos.count;i++){
    const h=pos.getY(i),a=Math.atan2(pos.getZ(i),pos.getX(i));
    const patch=(.5+.5*Math.sin(13*a+.8*Math.sin(a*9)+x))*(.5+.5*Math.sin(a*7-h*8));
    const rust=patch*(.62*Math.exp(-Math.abs(h+.14)*5)+.31*Math.max(0,-h));
    colors.push(1-rust*.34,1-rust*.64,1-rust*.78);
  }
  skin.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const enamel=cloneSurface(k.p.cream);enamel.vertexColors=true;
  const vessel=k.mesh(skin,enamel);vessel.scale.set(rx,ry,rz);vessel.position.set(x,y,z);
  const seam=k.ring(x,y,z,rx,.025,k.p.metal,true);seam.scale.y=rz/rx;
  for(const dx of [-.7,.7])for(const dz of [-.5,.5])k.cylinder(x+dx*rx,y-ry-.22,z+dz*rz,.085,.65,k.p.metal);
  k.cylinder(x,y+ry+.03,z,rx*.25,.13,k.p.cream);k.cylinder(x,y+ry+.14,z,rx*.12,.15,k.p.metal);
  if(rx>.6){
    for(const dx of [-.7,.7])for(const dz of [-.5,.5])flange(k,x+dx*rx,y-ry-.48,z+dz*rz,.14);
    for(let i=0;i<8;i++){const t=i*Math.PI/4;k.cylinder(x+Math.cos(t)*rx*.21,y+ry+.11,z+Math.sin(t)*rx*.21,.025,.035,k.p.metal);}
    k.tube([[x-.09,y+ry+.23,z],[x-.09,y+ry+.32,z],[x+.09,y+ry+.32,z],[x+.09,y+ry+.23,z]],.023,k.p.cream);
  }
}
function person(k:ModelKit,x:number,y:number,z:number){
  k.ball(x,y+.93,z,.10,.13,.10,k.p.paper);k.box(.23,.34,.15,x,y+.65,z,k.p.cream,.05);
  for(const sign of [-1,1]){k.rod([x+sign*.06,y+.50,z],[x+sign*.09,y+.10,z+.06],.045,k.p.blue);k.rod([x+sign*.13,y+.75,z],[x+sign*.19,y+.53,z+.18],.037,k.p.paper);}
}

function drinks(k:ModelKit,a:SignAtlas){
  const {p}=k;plinth(k,7.8,6.5);const wallMat=cloneSurface(p.cream);wallMat.side=THREE.DoubleSide;
  const shopShell=k.mesh(new THREE.CylinderGeometry(1.65,1.65,3.1,48,1,true,.95,Math.PI*2-1.9),wallMat);shopShell.position.set(0,1.75,-.3);k.cylinder(0,.25,-.3,1.65,.12,p.tile);k.cylinder(0,3.55,-.3,2.26,.25,p.cream);k.cylinder(0,5.15,-.3,2.3,.18,p.cream);
  // Flying-saucer eaves have softly domed tops and a dark clerestory band.
  k.ball(0,5.28,-.3,2.58,.26,2.58,p.cream);k.cylinder(0,5.62,-.3,1.85,.30,p.blue);k.ball(0,5.82,-.3,2.28,.23,2.28,p.cream);
  const cafeGlass=cloneSurface(k.glass);cafeGlass.color.set('#819ca7');cafeGlass.opacity=.22;
  const band=k.mesh(new THREE.CylinderGeometry(2.10,2.10,1.29,48,1,true),cafeGlass);band.position.set(0,4.32,-.3);
  const rim=k.mesh(new THREE.CylinderGeometry(2.10,2.10,.11,48,1,true),thickGlass(k.glass,.045));rim.position.set(0,4.985,-.3);
  for(const x of [-1.02,.98]){
    k.rod([x,5.03,.34],[x,4.87,.34],.013,p.dark);
    k.cylinder(x,4.82,.34,.17,.09,p.wood,.08);k.ball(x,4.76,.34,.085,.06,.085,k.light);
  }
  k.box(2.5,.90,.12,0,4.13,-1.52,p.wood);
  for(const y of [4.15,4.57]){k.box(2.15,.075,.25,0,y,-1.37,p.wood);
    for(const x of [-.65,0,.65])bottle(k,x,y+.04,-1.30);}
  for(let i=0;i<18;i++){const t=i*Math.PI/9,x=Math.cos(t)*2.12,z=-.3+Math.sin(t)*2.12;k.rod([x,3.64,z],[x,5.06,z],.038,p.blue);}
  for(const y of [3.65,5.03])k.ring(0,y,-.3,2.13,.045,p.blue,true);
  for(const x of [-1.05,1.05])for(const z of [-1.12,.7]){k.table(x,3.7,z);k.chair(x-.42,3.7,z);k.chair(x+.42,3.7,z);seatedGuest(k,x+.43,3.7,z,0);bottle(k,x-.15,4.51,z);}
  k.cylinder(0,5.0,-.3,1.8,.04,p.cream);for(const x of [-1.1,1.1])k.ball(x,4.98,.4,.10,.06,.10,k.light);
  // Exterior spiral stair rises from pavement to the upper café. Geometry is visible from every side.
  const stairStart=.45,stairSweep=-3.8,steps=34;
  for(let i=0;i<steps;i++){
    const t=stairStart+i/steps*stairSweep,y=.25+i/steps*3.45,r=2.57;
    const shape=new THREE.Shape(),half=Math.abs(stairSweep/steps)*.54;
    shape.moveTo(Math.cos(t-half)*2.2,Math.sin(t-half)*2.2);
    shape.lineTo(Math.cos(t-half)*2.96,Math.sin(t-half)*2.96);
    shape.absarc(0,0,2.96,t-half,t+half,false);shape.lineTo(Math.cos(t+half)*2.2,Math.sin(t+half)*2.2);
    shape.absarc(0,0,2.2,t+half,t-half,true);shape.closePath();
    const step=k.mesh(new THREE.ExtrudeGeometry(shape,{depth:.17,bevelEnabled:false,curveSegments:2}),p.stone);step.rotation.x=Math.PI/2;step.position.set(0,y,-.3);
  }
  const wallPositions:number[]=[],wallIndices:number[]=[];
  const segments=80;
  for(let i=0;i<=segments;i++){
    const t=stairStart+i/segments*stairSweep,y=.25+i/segments*3.45;
    for(const r of [2.96,2.88])for(const dy of [-.17,.50])wallPositions.push(Math.cos(t)*r,y+dy,-.3+Math.sin(t)*r);
    if(i<segments){const j=i*4;for(const [a,b] of [[0,1],[1,3],[3,2],[2,0]])wallIndices.push(j+a,j+4+a,j+b,j+b,j+4+a,j+4+b);}
  }
  wallIndices.push(0,1,2,1,3,2,320,322,321,321,322,323);
  const stairWall=new THREE.BufferGeometry();stairWall.setAttribute('position',new THREE.Float32BufferAttribute(wallPositions,3));stairWall.setIndex(wallIndices);stairWall.computeVertexNormals();
  stairWall.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array((segments+1)*4*2),2));k.mesh(stairWall,wallMat);
  for(const r of [2.2,2.96]){
    const pts=Array.from({length:81},(_,i)=>{const t=stairStart+i/80*stairSweep;return[Math.cos(t)*r,1.05+i/80*3.45,-.3+Math.sin(t)*r];});k.tube(pts,.043,p.blue);
    for(let i=0;i<=18;i++){const t=stairStart+i/18*stairSweep,y=.25+i/18*3.45;k.rod([Math.cos(t)*r,y,-.3+Math.sin(t)*r],[Math.cos(t)*r,y+.8,-.3+Math.sin(t)*r],.025,p.metal);}
  }
  // Shopfront projects from the round stem, with scalloped red/cream canvas stripes.
  for(const side of [-1,1])k.box(.30,2.15,1.08,side*1.3,1.28,1.15,p.cream,.06);k.box(2.9,.39,1.08,0,2.16,1.15,p.cream,.04);k.box(2.9,.55,1.08,0,.49,1.15,p.cream,.04);window(k,0,1.38,1.714,2.22,1.20);k.box(2.55,.12,.45,0,.80,1.83,p.mint);
  const faded=cloneSurface(p.red);faded.color.set('#b98176');
  for(let i=0;i<12;i++){const stripe=k.box(.25,.04,1.05,-1.38+i*.25,2.73,1.78,i%2?p.paper:faded);stripe.rotation.x=.30;const valance=new THREE.Shape();valance.moveTo(-.125,.08);valance.lineTo(.125,.08);valance.lineTo(.125,-.04);valance.quadraticCurveTo(0,-.18,-.125,-.04);valance.closePath();const hem=k.mesh(new THREE.ExtrudeGeometry(valance,{depth:.015,bevelEnabled:false,curveSegments:8}),i%2?p.paper:faded);hem.position.set(-1.38+i*.25,2.55,2.28);}
  a.panel(k.root,['星光冷饮'],0,2.27,1.739,2.35,.45,'#426b85','#dfd4b7','ice');
  a.panel(k.root,['冰棍','汽水','雪糕'],-1.30,1.38,1.75,.33,1.1,'#a35c4d','#ded3b5');a.panel(k.root,['冰爽一夏'],0,3.05,1.36,2.4,.55,'#a35c4d','#d6c9a9');
  a.panel(k.root,['美味','又解暑'],1.31,1.4,1.75,.32,1.0,'#a35c4d','#ded3b5');
  k.raisedLetters('星光冷饮',0,6.14,1.20,.62,p.red,.08);
  k.rod([-1.3,5.99,1.13],[1.3,5.99,1.13],.025,p.metal);
  for(const x of [-1,-.35,.35,1])k.rod([x,5.95,1.1],[x,6.16,1.1],.019,p.metal);
  for(let i=0;i<24;i++){const t=i*Math.PI/12;k.rod([Math.cos(t)*1.86,5.5,-.3+Math.sin(t)*1.86],[Math.cos(t)*1.86,5.74,-.3+Math.sin(t)*1.86],.021,p.metal);}

  k.cylinder(.95,6.34,-.55,.08,.9,p.blue,.035);k.ball(.95,6.88,-.55,.26,.26,.26,p.blue);const orbit=k.ring(.95,6.88,-.55,.42,.028,p.metal);orbit.rotation.x=1.1;
  const posterWall=k.mesh(new THREE.CylinderGeometry(2.15,2.15,1.42,18,1,true,.53,.52),wallMat);posterWall.position.set(0,4.34,-.3);
  a.panel(k.root,['2000','走向太空'],1.58,4.24,1.33,.74,1.02,'#486b83','#d8d0b8','planet',.72);
  k.box(1.05,.65,.66,-.85,.53,2.51,p.cream,.07);for(const x of [-1.38,-.32])k.box(.035,.06,.68,x,.89,2.51,p.blue);
  for(const z of [2.17,2.85])k.box(1.07,.06,.03,-.85,.89,z,p.blue);
  for(const x of [-1.1,-.59]){k.box(.48,.025,.60,x,.89,2.51,k.glass);k.box(.10,.025,.03,x,.92,2.70,p.metal);}
  for(let i=0;i<6;i++)k.box(.11,.035,.27,-1.23+i*.15,.84,2.5,i%2?p.paper:p.red,.015);
  a.panel(k.root,['冰 爽'],-.85,.58,2.85,.85,.40,'#a6584e','#ded4ba');
  for(const x of [.35,1.03])k.chair(x,.20,2.49,true);
  k.bicycle(2.83,.20,-1.62,.4);k.plant(-2.15,.20,1.43);k.plant(2.6,.20,1.30);
  k.rod([-2.9,.2,2],[-2.9,3.2,2],.055,p.blue);k.cylinder(-2.9,.30,2,.18,.25,p.metal);
  a.panel(k.root,['新世纪','新生活'],-2.9,2.65,2.07,.56,.83,'#965a4d','#d9d2bb','rocket');
  // The rear cafe wall gives the glazed band depth and a quieter silhouette.
  const rearWall=k.mesh(new THREE.CylinderGeometry(2.04,2.04,1.38,36,1,true,Math.PI*.62,Math.PI*.76),wallMat);rearWall.position.set(0,4.35,-.3);
  a.panel(k.root,['时光慢一点'],0,4.62,-2.27,.84,.42,'#8f6550','#d9cbb0');
  for(const x of [-.65,.65]){k.box(.4,.34,.04,x,4.57,-2.20,p.wood);a.panel(k.root,['汽水 · 伍角'],x,4.57,-2.17,.34,.27,'#6f6a54','#d9cbb0');}
  k.box(.68,1.91,.04,1.59,1.18,.75,p.green,.035);k.box(.04,.22,.08,1.79,1.16,.81,p.metal);
  cat(k,2.46,.22,1.98);chippedLedge(k,0,2.18,1.71,2.8,4);
  for(const x of [-.65,0,.65]){k.box(.6,.05,.22,x,1.9,.22,p.wood);for(let j=0;j<4;j++)bottle(k,x-.2+j*.13,1.93,.22,j%2===0);}
  k.box(2.52,1.88,.09,0,1.31,-.54,p.wood);
  k.box(1.48,.10,.17,0,2.10,1.58,k.light);
  person(k,-.36,.50,1.37);
  k.box(.16,.26,.13,-.36,1.15,1.43,p.blue);
  k.ball(-.36,1.49,1.37,.105,.074,.092,p.dark);
  for(const x of [.16,.40,.64,.88])bottle(k,x,.83,1.74,x>.5);
  k.box(1.9,.65,.5,0,.61,.96,p.mint);for(const x of [-.55,-.22,.15,.5])k.cylinder(x,1.0,1.1,.04,.16,p.red);
}

function telecom(k:ModelKit,a:SignAtlas){
  const {p}=k;plinth(k,8,5.3);
  k.box(6.8,3.2,.22,0,1.85,-1.89,p.tile);k.box(4.14,3.2,2.8,-1.33,1.85,-.6,p.tile,.04);k.box(1.22,3.2,2.8,2.79,1.85,-.6,p.tile,.04);k.box(1.45,.54,2.8,1.48,3.18,-.6,p.tile);
  k.box(6.65,.12,2.7,0,.28,-.55,p.tile);k.box(.95,.85,.45,1.48,.76,-1.38,p.wood);k.box(7,.16,3,0,3.52,-.6,p.cream,.04);
  // Glass entry sits in an actual recess instead of an opaque painted doorway.
  k.box(1.1,1.7,.025,1.48,1.65,-1.75,p.dark);window(k,1.48,1.54,.86,1.32,2.30);
  for(const x of [1.39,1.57])k.box(.025,.32,.08,x,1.34,.91,p.metal);
  const canopy=k.mesh(new THREE.CylinderGeometry(1,1,6.96,36,1,true,0,Math.PI/2),p.enamel);canopy.rotation.z=Math.PI/2;canopy.position.set(0,2.86,.72);canopy.scale.set(.62,1,.92);
  k.box(7,.15,.96,0,2.85,1.13,p.cream);for(let i=0;i<12;i++){const x=-3.4+i*.62;k.tube(Array.from({length:13},(_,j)=>{const t=j/12*Math.PI/2;return[x,2.86+.631*Math.cos(t),.72+.934*Math.sin(t)];}),.013,p.metal);}
  k.box(6.9,.94,.15,0,4.02,.80,p.cream,.035);
  k.raisedLetters('中国电信',-.72,4.18,.91,.56,p.blue);
  a.panel(k.root,['CHINA TELECOM'],-.72,3.80,.888,2.90,.23,'#36556f','#00000000');
  const logo=k.ring(-2.65,4.16,.94,.24,.055,p.blue);logo.scale.y=.68;logo.rotation.z=.5;
  k.tube([[-2.66,4.42,.94],[-2.72,4.12,.94],[-2.67,3.83,.94],[-2.53,3.83,.94]],.05,p.blue);
  for(const yy of [3.57,4.49])k.box(6.86,.045,.035,0,yy,.91,p.blue);
  a.panel(k.root,['沟通世界','服务人民'],2.22,4.03,.889,1.98,.78,'#46566a','#d8d1b9','planet');
  a.panel(k.root,['信 息 连 接 未 来'],0,2.7,1.65,6.55,.34,'#a45b4e','#dcd1b8');
  // Three space-capsule public phones: enamel cowls, convex blue glazing, handsets and keypads.
  const lens=cloneSurface(k.glass);lens.color.set('#7f9cac');lens.opacity=.23; lens.envMapIntensity=1.4;
  const lip=thickGlass(k.glass,.075);lip.color.set('#91afc3');
  for(const x of [-2.55,-1.08,.39]){
    k.box(.74,.69,.69,x,.52,1.38,p.blue,.09);k.box(1.13,1.7,.42,x,1.64,1.03,p.cream,.25);
    const cowl=k.mesh(new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),p.cream);cowl.scale.set(.60,.52,.58);cowl.position.set(x,2.14,1.34);
    k.box(.91,1.4,.10,x,1.50,1.285,p.blue,.18);
    // The frontal view stays legible through the thin acrylic. Its rolled edge refracts.
    for(const [start,arc,surface] of [[0,1.14,lens],[1.14,Math.PI/2-1.14,lip]] as const){
      const cap=new THREE.SphereGeometry(1,28,12,0,Math.PI*2,start,arc).rotateX(Math.PI/2);
      const bubble=k.mesh(cap,surface);bubble.scale.set(.54,.86,.49);bubble.position.set(x,1.63,1.40);
    }
    k.ring(x,1.59,1.40,.53,.035,p.metal).scale.y=1.52;
    k.box(.46,.73,.12,x,1.60,1.42,p.cream,.045);k.box(.26,.14,.025,x+.04,1.78,1.49,p.dark);
    for(let row=0;row<4;row++)for(let col=0;col<3;col++)k.box(.045,.045,.018,x+.02+(col-1)*.065,1.60-row*.065,1.494,p.metal,.005);
    k.box(.09,.36,.08,x-.17,1.67,1.53,p.dark,.03);k.ball(x-.17,1.87,1.53,.074,.07,.05,p.dark);k.ball(x-.17,1.46,1.53,.074,.07,.05,p.dark);
    const cord=Array.from({length:97},(_,i)=>{const t=i/96,angle=t*Math.PI*32;return[x-.20+Math.sin(angle)*.022,1.44-t*.30,1.54+Math.cos(angle)*.022];});k.tube(cord,.007,p.dark);
    k.tube([[x-.20,1.14,1.54],[x-.04,1.12,1.52],[x+.09,1.33,1.51]],.012,p.dark);
    k.box(.14,.025,.028,x+.07,1.94,1.50,p.dark);k.box(.09,.035,.03,x+.08,1.23,1.50,p.dark);
    const gasket=k.ring(x,1.59,1.415,.55,.047,p.cream);gasket.scale.y=1.54;
    for(const xx of [-.40,.40])k.ball(x+xx,1.04,1.64,.025,.025,.016,p.metal);
    k.box(.7,.05,.25,x,1.08,1.55,p.metal,.02);
  }
  a.panel(k.root,['跨越时空','与您相连'],2.75,1.55,.825,.9,1.66,'#e1dcc9','#3e5e74','planet');
  a.panel(k.root,['营业时间','8:00–18:00'],1.48,1.70,.91,.66,.44,'#dedbd0','#3b4848');
  a.panel(k.root,['让世界更近'],3.414,1.7,-.5,2.1,1.9,'#3f5d71','#d8d1b9','rocket',Math.PI/2);
  k.rod([-3.5,.2,1.5],[-3.5,4.45,1.5],.06,p.metal);k.cylinder(-3.5,.3,1.5,.18,.28,p.metal);
  k.ball(-3.5,4.25,1.5,.39,.39,.075,p.red);a.panel(k.root,['☎'],-3.5,4.25,1.58,.55,.55,'#e3d9c0','#00000000');a.panel(k.root,['公','用','电','话'],-3.5,3.23,1.58,.46,1.25,'#a2514b','#d8d1b9');
  chippedLedge(k,0,3.58,.91,6.8,7);for(const x of [-3.32,3.32])servicePipe(k,x,3.45,.84);
  k.ac(2.30,3.87,-.85);k.ac(-.65,3.87,-1.3);tank(k,-2.25,3.95,-1.05,.35,.4,.35);
  k.tube([[-2.55,3.66,-1.4],[-2.55,4.12,-1.4],[-1.8,4.12,-1.4],[-1.8,3.68,-1.4]],.045,p.metal);
  for(let x=-3.2;x<3.4;x+=.42)k.rod([x,3.61,-1.95],[x,3.98,-1.95],.018,p.metal);k.rod([-3.3,3.98,-1.95],[3.3,3.98,-1.95],.025,p.metal);
  k.box(2.02,1.25,.22,-.88,1.80,-2.09,p.mint);
  for(const x of [-1.39,-.39]){k.box(.92,1.12,.07,x,1.80,-2.24,p.enamel);k.box(.05,.25,.05,x+.30,1.80,-2.30,p.dark);}
  for(const x of [-1.31,-1.19,-.55,-.43])k.tube([[x,1.21,-2.18],[x,.7,-2.22],[x+.17,.40,-2.31]],.027,p.dark);
  k.bicycle(1.6,.20,1.91,.07);k.plant(3.1,.20,1.8,.75);k.box(.27,.54,.28,-3.52,.47,1.0,p.metal,.025);
}

function computer(k:ModelKit,a:SignAtlas){
  const {p}=k;plinth(k,7.2,5.7);
  // Lower floor: open shopfront between tiled piers, with a real furnished classroom lobby.
  k.box(4.65,.18,3.3,0,.24,-.3,p.tile);k.box(.30,2.66,3.30,-2.18,1.63,-.3,p.tile);k.box(.30,2.66,3.30,2.18,1.63,-.3,p.tile);
  k.box(4.4,2.66,.2,0,1.63,-1.86,p.tile);k.box(4.75,.18,3.45,0,3.04,-.3,p.cream);
  for(const x of [-1.43,0,1.43])window(k,x,1.57,1.35,1.35,2.5);
  k.box(4.80,.70,.17,0,2.88,1.48,p.cream,.035);a.panel(k.root,['阳光电脑培训班','— 打好基础 迎接未来 —'],0,2.91,1.576,4.58,.60,'#a04e43','#ded4ba');
  k.table(-.8,.30,-.5);k.chair(-.8,.30,.15);k.table(.8,.30,-.5);k.chair(.8,.30,.15);k.box(1.2,.85,.5,0,.7,-1.5,p.wood);
  a.panel(k.root,['电脑改变生活'],0,1.98,-1.748,2.2,.50,'#456e84','#d8d0b9');
  // A giant CRT shell: deep tapered blue cabinet, rounded cream bezel, convex clear screen.
  const front=[[-2.42,3.17,1.1],[2.42,3.17,1.1],[2.42,6.67,1.1],[-2.42,6.67,1.1]];
  const rear=[[-1.86,3.52,-1.8],[1.86,3.52,-1.8],[1.86,6.32,-1.8],[-1.86,6.32,-1.8]];
  const shellPositions:number[]=[],shellUv:number[]=[];
  const quad=(a:number[],b:number[],c:number[],d:number[])=>{for(const v of [a,b,d,b,c,d])shellPositions.push(...v);shellUv.push(0,0,1,0,0,1,1,0,1,1,0,1);};
  for(let i=0;i<4;i++)quad(front[i],rear[i],rear[(i+1)%4],front[(i+1)%4]);quad(rear[0],rear[3],rear[2],rear[1]);
  const shellGeometry=new THREE.BufferGeometry();shellGeometry.setAttribute('position',new THREE.Float32BufferAttribute(shellPositions,3));shellGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(shellUv,2));shellGeometry.computeVertexNormals();
  const shellMat=cloneSurface(p.blue);shellMat.side=THREE.DoubleSide;k.mesh(shellGeometry,shellMat);
  k.box(3.65,2.6,.035,0,4.91,-1.77,p.cream);
  k.box(4.1,.12,2.7,0,3.45,-.3,p.tile);
  const shape=new THREE.Shape();const rounded=(s:THREE.Shape|THREE.Path,w:number,h:number,r:number)=>{s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);};
  rounded(shape,4.95,3.62,.32);const hole=new THREE.Path();rounded(hole,4.13,2.83,.24);shape.holes.push(hole);
  const bezel=k.mesh(new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:3,curveSegments:16}),p.cream);bezel.position.set(0,4.96,1.03);
  const pane=new THREE.PlaneGeometry(4.12,2.82,24,18),pos=pane.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i)/2.06,y=pos.getY(i)/1.41;pos.setZ(i,.26*(1-x*x)*(1-y*y));}pane.computeVertexNormals();const crtGlass=thickGlass(k.glass,.12);crtGlass.color.set('#c9dce2');crtGlass.ior=1.27;crtGlass.envMapIntensity=1.65;const screenGlass=k.mesh(pane,crtGlass);screenGlass.position.set(0,4.96,1.20);
  k.box(.30,.065,.04,1.65,3.40,1.31,p.dark,.02);k.box(.18,.06,.045,1.65,3.41,1.34,p.cream,.015);
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const x=-1.50+col*.98,z=.48-row*1.05;
    k.box(.90,.055,.60,x,4.25,z,p.paper);for(const dx of [-.34,.34])k.rod([x+dx,3.48,z],[x+dx,4.22,z],.022,p.metal);
    k.box(.44,.40,.38,x,4.51,z-.06,p.cream,.065);k.box(.32,.25,.025,x,4.53,z+.144,k.screen,.035);k.box(.15,.05,.18,x,4.32,z,p.cream,.015);
    k.box(.43,.03,.16,x,4.29,z+.22,p.paper,.015);for(let r=0;r<3;r++)for(let c=0;c<8;c++)k.box(.028,.012,.025,x-.16+c*.045,4.31,z+.17+r*.04,p.cream);
    k.chair(x,3.48,z+.46);
    k.box(.18,.48,.43,x+.31,3.76,z,p.cream,.03);k.box(.11,.025,.02,x+.31,3.91,z+.222,p.dark);k.ball(x+.35,3.79,z+.224,.012,.012,.008,k.screen);
    k.ball(x+.31,4.30,z+.22,.045,.025,.065,p.cream);k.tube([[x+.31,4.31,z+.17],[x+.34,4.32,z+.08],[x+.25,4.29,z-.09]],.005,p.dark);
    k.box(.27,.018,.004,x,4.44,z+.159,p.dark);k.box(.035,.032,.004,x-.12,4.60,z+.159,p.paper);
    for(let j=0;j<4;j++)k.box(.035,.008,.005,x-.12,4.55-j*.025,z+.16,p.paper);
    k.tube([[x,4.45,z-.24],[x,4.05,z-.3],[x+.27,3.85,z-.23]],.009,p.dark);
  }
  a.panel(k.root,['面向21世纪','掌握电脑 走向未来'],0,5.98,1.21,3.88,.69,'#d6d8c5','#416c85','planet');
  a.panel(k.root,['学电脑','新世纪','新人才'],-2.17,4.97,-.32,2.0,2.25,'#324f6d','#5d8193','planet',-Math.PI/2-.19);
  a.panel(k.root,['计算机基础','WELCOME TO 2000'],0,5.20,-1.741,2.6,.68,'#d3d4bd','#3d5c66');
  for(const x of [-1.35,1.35])a.panel(k.root,['知识改变命运'],x,5.42,-1.73,.52,.85,'#6b7670','#d6cdb4');
  for(let j=0;j<13;j++)k.box(2.4,.035,.018,0,4.2+j*.10,-1.815,p.dark);
  for(const x of [-1.55,1.55])for(const y of [3.79,6.07]){const screw=k.cylinder(x,y,-1.83,.045,.018,p.metal);screw.rotation.x=Math.PI/2;}
  for(const x of [-2.15,2.15]){k.box(.06,.14,.09,x,3.49,1.28,p.blue);k.box(.07,.03,.03,x,3.47,1.34,p.metal);}
  servicePipe(k,-2.38,2.98,1.16);servicePipe(k,2.37,3.00,1.16);
  chippedLedge(k,0,3.20,1.30,4.8,14);chippedLedge(k,0,2.57,1.58,4.70,11);
  k.box(3.7,.06,.13,0,6.15,-.5,k.light);
  for(const x of [-1.14,1.14]){
    k.box(.96,.10,.22,x,6.06,.28,p.metal);k.box(.88,.055,.14,x,6.00,.28,k.light);
    k.box(.99,.65,.07,x,1.92,-2.015,p.blue);
    for(let i=0;i<4;i++)k.box(.92,.055,.08,x,1.71+i*.12,-2.07,p.metal);
  }k.box(3.7,.06,.13,0,6.15,.6,k.light);
  // External stair on the left, with handrails and wall-mounted condensers.
  for(let i=0;i<16;i++)k.box(.86,.10,.24,-2.83,.25+i*.19,1.56-i*.22,p.stone,.015);
  k.rod([-3.24,1.0,1.65],[-3.24,3.98,-1.78],.035,p.metal);for(let i=0;i<8;i++)k.rod([-3.24,.27+i*.38,1.56-i*.44],[-3.24,1.0+i*.38,1.56-i*.44],.02,p.metal);
  k.ac(-2.42,2.28,-.3,-Math.PI/2);k.ac(-2.42,1.55,-1.35,-Math.PI/2);
  const awning=k.box(1.2,.07,1.2,-2.75,1.85,1.82,p.blue);awning.rotation.x=.14;
  const board=k.box(.92,1.40,.07,-1.45,.98,2.02,p.wood,.025);board.rotation.x=-.14;
  const text=a.panel(k.root,['招生中','电脑入门','办公软件','上网冲浪'],-1.45,1.0,2.075,.82,1.27,'#d9b6a2','#38413e');text.rotation.x=-.14;
  k.plant(-2.45,.2,2.35);k.bicycle(2.78,.2,1.05,-.10);
}

type ModelId=typeof MILLENNIUM_SITES[number]['id'];
const builders={drinks,telecom,computer};

export function createMillenniumBuilding(id:ModelId,atlas:SignAtlas,compact:boolean){
  const root=new THREE.Group();root.name=`Millennium model · ${id}`;
  builders[id](modelKit(root,compact),atlas);
  bakeModel(root,compact);root.userData.referenceBuilding=id;
  return root;
}

export function createMillenniumModels(parent:THREE.Group,atlas:SignAtlas,compact=false){
  return MILLENNIUM_SITES.map(site=>{
    const root=createMillenniumBuilding(site.id,atlas,compact);
    root.position.set(site.x,0,site.z);root.scale.setScalar(site.scale);parent.add(root);
    return root;
  });
}
