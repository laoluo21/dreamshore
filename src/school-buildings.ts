import * as THREE from 'three';
import {StreetKit, windowBand, type courtyardMaterials} from './courtyard-kit.ts';
import {SignAtlas} from './millennium-kit.ts';

import type {SchoolDetails} from './school-details.ts';

export type Campus = {
  details:SchoolDetails;
  scene:THREE.Scene; atlas:SignAtlas; surfaces:ReturnType<typeof courtyardMaterials>;
  block:(x:number,z:number,w:number,d:number)=>void;
  seats:THREE.Vector3[]; animate:((t:number)=>void)[];
};
const ivory='#f6ebce', jade='#649d8b', red='#b53e29', trim='#e8e4d6', iron='#395562', wood='#b27a42';
const tau=Math.PI*2;
function lesson(k:StreetKit, lab:boolean) {
  const c=document.createElement('canvas');c.width=1536;c.height=448;
  const g=c.getContext('2d')!;
  g.fillStyle='#20463f';g.fillRect(0,0,c.width,c.height);
  for(let i=0;i<600;i++){
    g.fillStyle='rgba(220,241,205,.019)';g.fillRect((i*453)%1536,(i*137)%448,40+i%95,2+i%6);
  }
  function chalk(text:string,x:number,y:number,size:number,col='#f1eed3'){
    g.font=size+'px KaiTi, STKaiti, serif';g.fillStyle=col;g.fillText(text,x,y);
  }
  chalk('6 月 1 日     星期五',50,65,36);chalk('值日生',1300,74,36,'#f6bb90');
  chalk('小 雨',1312,137,36);chalk('林 晓',1312,195,36);
  g.fillStyle='#ffffff66';g.fillRect(1240,28,3,382);
  if(lab){
    chalk('信息技术    第八课',450,95,57,'#f8df9b');
    chalk('用「画图」画出我的学校',305,217,64);
    chalk('下课前记得保存到 A 盘！',432,365,38,'#bbe5df');
  }else{
    chalk('欢 度 六 一',412,161,112,'#ffe599');
    chalk('我们的明天会更好',478,297,55);
    chalk('记得把板凳搬回教室！',807,411,30);
    for(let j=0;j<3;j++)for(const side of [-1,1]){
      const x=660+side*(395+j*56),y=174+(j%2)*56;
      g.strokeStyle=['#ffb7aa','#a4e0ff','#f3d584'][j];g.lineWidth=5;
      g.beginPath();g.ellipse(x,y,27,39,.15*side,0,tau);g.moveTo(x,y+39);g.lineTo(660+side*430,360);g.stroke();
    }
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const b=new THREE.Mesh(new THREE.PlaneGeometry(5.65,1.58),new THREE.MeshStandardMaterial({map}));
  b.position.set(0,1.76,-7.18);k.group.add(b);
  k.box(0,1.76,-7.25,5.8,1.72,.12,'#976e46');
  k.box(0,.91,-7.13,5.86,.06,.19,trim);
  k.box(.32,.99,-7.08,.2,.1,.1,'#4b6354');
  for(let i=0;i<4;i++)k.box(-1.3+i*.14,.96,-7.09,.102,.024,.025,i%2?ivory:'#eebcaa');
  k.sign(['好 好 学 习       天 天 向 上'],0,2.98,-7.28,6,.55,red,'#00000000');
}
function classroom(k:StreetKit,lab:boolean,solid:Campus['block'],{animate,seats,details}:Campus){
  k.box(0,.022,-3.68,10,.044,7.35,'#bdb6a1','paving');
  for(const side of [-1,1]){
    k.box(side*4.94,1.72,-3.68,.14,3.44,7.36,ivory);
    k.box(side*4.84,.59,-3.68,.07,1.18,7.36,jade);
    solid(side*4.94,-3.68,.14,7.36);
    // Open paired doors and their transom windows.
    k.box(side*4.44,1.12,-.75,.095,2.24,1.40,'#476d60');
    k.box(side*4.38,1.61,-.75,.025,.72,.98,'#a0c1bb','glass');
    solid(side*4.44,-.75,.1,1.4);
    k.box(side*3.72,2.47,0,1.6,.46,.13,iron,'glass');
    k.box(side*4.79,1.35,0,.44,2.7,.18,ivory);
    solid(side*4.79,0,.44,.18);
    k.box(side*3.72,2.85,.19,1.54,.45,.1,iron);
    k.sign([lab?'计 算 机 房':'四 年 级 （2） 班'],side*3.72,2.85,.25,1.49,.4,'#fffcef','#206899');
  }
  k.box(0,3.02,0,10,.66,.21,ivory);
  k.box(0,.48,0,5.85,.96,.16,jade);solid(0,0,5.85,.16);
  k.box(0,1.82,0,5.85,1.72,.035,'#bfdfe4','pane');
  for(let i=-4;i<=4;i++)k.box(i*.73,1.8,0,.055,1.8,.15,trim);
  for(const y of [.96,2.23,2.67])k.box(0,y,0,5.9,.06,.14,trim);
  classroomWindows(k,lab);solid(0,-7.42,10,.18);
  k.box(0,.55,-7.31,6.08,1.1,.04,jade);
  for(const s of [-1,1])k.box(s*4,.5,-7.31,1.93,1,.04,jade);
  lesson(k,lab);
  k.box(0,.105,-6.47,7.25,.14,1.63,'#926b49');
  k.box(0,.61,-6.02,1.55,.9,.59,wood);k.box(0,1.09,-6.02,1.71,.09,.72,'#8a532b');
  solid(0,-6.02,1.71,.72);
  for(const x of [-3,0,3])for(const z of [-5.35,-2.28]){
    for(const dx of [-.58,.58])k.rod([x+dx,3.33,z],[x+dx,3.05,z],.012);
    k.box(x,3.03,z,1.32,.087,.21,'#7e8683');
    for(const dz of [-.062,.062]){
      k.rod([x-.602,2.968,z+dz],[x+.602,2.968,z+dz],.022,'#faf9e9');
      for(const s of [-1,1])k.box(x+s*.606,2.968,z+dz,.053,.062,.071,'#6b746c');
    }
    k.box(x,2.987,z,1.22,.023,.177,'#fff7d3','lit');
  }
  for(const x of [-1.58,1.58]){
    k.rod([x,3.4,-3.7],[x,2.74,-3.7],.025);
    k.piece('post',x,2.72,-3.7,.125,.12,.125,'#6c8279');
    const fan=new THREE.Group();fan.position.set(x,2.67,-3.7);k.group.add(fan);
    for(let i=0;i<3;i++){
      const a=i*tau/3,m=new THREE.Mesh(new THREE.BoxGeometry(.61,.025,.13),k.surfaces.metal);
      m.position.set(.36*Math.cos(a),0,-.36*Math.sin(a));m.rotation.set(.12,a,0,'YXZ');fan.add(m);
    }
    animate.push(t=>fan.rotation.y=t*2.1+x);
  }
  const screen=lab?desktops(k):null;
  const book=lab?null:notebooks(k);
  for(const side of [-1,1]){
    const angle=-side*Math.PI/2;
    k.sign(lab?['爱 护 电 脑','轻 拿 轻 放']:side===1?['学习园地','优秀作文展']:['雏鹰争章','四（2）中队'],side*4.85,2.24,-3.95,2.37,.69,'#fff2c7',lab?'#327b91':red,angle);
    for(let j=0;j<5;j++){
      k.box(side*4.84,1.56,-4.92+j*.49,.024,.55,.421,j%2?'#f6dfa7':'#f2eddd');
      for(let n=0;n<6;n++)k.box(side*4.82,1.72-n*.057,-4.92+j*.49,.012,.009,n===5?.16:.33,'#837f71');
    }
  }
  for(let row=0;row<4;row++)for(let col=0;col<6;col++){
    const x=(col-2.5)*.92+(Math.floor(col/2)-1)*.84,z=-4.81+row*1.13;
    const tone=['#fff4dc','#e3d1bc','#fffdf7','#f1eddf'][(row*7+col)%4];
    details.add(k.group,lab?'LabDesk':'OakDesk',x,0,z,0,1,lab?'#ffffff':tone);
    details.add(k.group,'Chair',x,0,z+.46,.095*Math.sin(col*13+row*9),1,tone);
    details.shade(k.group,x,.048,z,1.32,1.04,.5);
    details.shade(k.group,x,.048,z+.46,.78,.64,.52);
    if(!lab && (row*6+col)%7===2){
      details.add(k.group,'Satchel',x+.13,.302,z+.759,Math.PI+.08*col,.86,col===3?'#f9bebe':'#ffffff');
    }
    solid(x,z+.17,.9,.86);
    if(!lab)seats.push(new THREE.Vector3(x,1.19,z+.46).add(k.group.position));
    if(lab){
      details.add(k.group,'Terminal',x,0,z);
      if((col+row)%4)screen!(x,z);
    }else if((col+row)%3!==0){
      if(row===3 && col===2){
        k.box(x,.777,z,.295,.02,.192,'#85ab9d','paint',.11);
        const letter=k.sign(['放学后，老地方见！','记得带上弹珠。'],x,.79,z,.28,.172,'#31497d','#fff5cd');
        letter.rotation.set(-Math.PI/2,0,.11);
      }else book!(x,z,row*6+col);
    }
  }
}
function clock(k:StreetKit){
  k.box(0,11.61,2.42,3.66,3.28,.66,'#b95c3b','brick');
  k.box(0,13.31,2.42,4,.18,1,ivory);
  k.piece('post',0,11.85,2.8,1.16,.18,1.16,iron,'metal',0,Math.PI/2);
  k.piece('post',0,11.85,2.91,1.08,.08,1.08,'#fff6ce','paint',0,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    k.rod([.86*Math.sin(a),11.85+.86*Math.cos(a),2.98],[.99*Math.sin(a),11.85+.99*Math.cos(a),2.98],.032,iron);
  }
  for(const [a,len] of [[7,.82],[4+35/60,.59]])
    k.rod([0,11.85,3.02],[len*Math.sin(a*tau/12),11.85+len*Math.cos(a*tau/12),3.02],.045,'#252e37');
}

// Local +Z always faces out onto the open gallery. Rotate the collision
// rectangles with the same quarter turns as the two wings.
function range(ctx:Campus,plates:SignAtlas,name:string,x:number,z:number,turn:number,lab=false){
  const k=new StreetKit(ctx.scene,name,ctx.atlas,ctx.surfaces);
  k.group.position.set(x,0,z);k.group.rotation.y=turn;
  const side=turn!==0,n=side?2:3,width=side?18:30,bay=width/n;
  const solid:Campus['block']=(u,v,w,d)=>side?ctx.block(x+Math.sign(turn)*v,z-Math.sign(turn)*u,d,w):ctx.block(x+u,z+v,w,d);
  const stripe=lab?'#417d96':'#b95a3d';
  if(side)solid(0,-3.75,width,7.5);
  else classroom(k,lab,solid,ctx);
  for(let f=0;f<3;f++){
    const y=3.44*f;
    k.box(0,y+3.36,-2.51,width+.22,.18,10.36,ivory);
    k.box(0,y+3.057,2.55,width+.18,.054,.32,'#eee3ca');
    k.box(0,y+3.017,2.54,width+.12,.039,.26,'#875d43');
    k.box(0,y+3.27,2.56,width+.15,.32,.24,stripe,'tile');
    if(f>0){
      k.box(0,y+.41,2.47,width,.78,.16,ivory,'tile');
      k.box(0,y+.86,2.47,width,.12,.24,stripe);
      k.box(0,y+1,2.47,width,.052,.054,iron);
      for(let i=0;i<width;i++)k.box(i-width/2,y+.93,2.47,.036,.16,.036,iron);
    }
    for(let j=0;j<n;j++){
      const u=(j-(n-1)/2)*bay;
      if(!side && f===0 && j===1)continue;
      k.box(u,y+1.64,-3.75,bay-.008,3.28,7.5,ivory,'tile');
      if(!f)solid(u,-3.75,bay,7.5);
      k.box(u,y+.084,.069,bay,.164,.089,'#435952');
      k.box(u,y+1.115,.065,bay,.046,.07,'#4c796b');
      k.box(u+.61,y+.974,.152,bay-2.67,.081,.28,'#aea796');
      k.box(u+.61,y+2.71,.14,bay-2.66,.077,.19,'#e4d7b9');
      for(const v of [-1,1])k.box(u-bay/2+1+v*.67,y+1.22,.109,.091,2.43,.19,'#53655d');
      k.box(u-bay/2+1,y+.569,.171,1.08,.9,.052,'#325847');
      k.box(u-bay/2+1,y+2.404,.094,1.43,.105,.208,'#52635d');
      const title=lab?['自然实验室','图书室','美术室','音乐室','科技活动室','阅览室','劳技室','仪器室','少先队室'][f*3+j]:
        (side?(turn<0?f+4:f+1):(f+4))+' 年 级（'+(j+1)+'）班';
      plates.panel(k.group,[title],u-bay/2+1,y+2.695,.18,1.02,.308,'#f3f2de','#285681');
      k.box(u-bay/2+1,y+2.695,.113,.76,.292,.12,'#35668b');
      k.box(u,y+.55,.025,bay,1.1,.07,jade);
      windowBand(k,u+.61,y+1.83,.102,bay-2.85,1.66,7,'#467489');
      k.box(u-bay/2+1,y+1.16,.086,1.31,2.32,.14,'#426958');
      windowBand(k,u-bay/2+1,y+1.64,.18,1.07,.78,2);
      k.box(u-bay/2+1.43,y+.95,.218,.06,.17,.04,trim);
    }
    for(let j=0;j<=n*2;j++){
      const u=(j/(2*n)-.5)*(width-.38);
      k.box(u,y+1.61,2.42,.35,3.32,.36,ivory,'tile');
      if(!f){solid(u,2.42,.35,.36);k.box(u,.55,2.42,.36,1.1,.37,jade);}
    }
    for(const s of [-1,1]){
      const u=s*(width/2+.03);
      if(f>0 && (!side || s===-Math.sign(turn))){
        k.box(u,y+.41,1.23,.16,.78,2.48,ivory,'tile');
        k.box(u,y+.86,1.23,.23,.12,2.5,stripe);
        k.box(u,y+1,1.23,.06,.052,2.5,iron);
      }
      k.box(u,y+1.79,-3.78,.11,1.64,4.6,'#44758a','glass');
      for(let i=-3;i<=3;i++)k.box(u+s*.065,y+1.79,-3.78+i*.76,.06,1.69,.052,trim);
      for(const dy of [.96,2.14,2.62])k.box(u+s*.068,y+dy,-3.78,.065,.065,4.74,trim);
      k.box(u+s*.12,y+.917,-3.78,.35,.071,4.86,'#a59378');
      k.box(u+s*.08,y+2.675,-3.78,.27,.092,4.84,'#e0d4b9');
      k.box(u,y+3,-3.76,.16,.24,7.55,stripe,'tile');
    }
    for(let i=0;i<n*2;i++){
      const u=(i+.5-n)*bay/2;
      if(!side && f===0 && Math.abs(u)<5)continue;
      k.box(u,y+1.78,-7.54,bay/2-1,1.52,.12,'#4d7183','glass');
      for(let j=-2;j<=2;j++)k.box(u+j*(bay/2-1)/4,y+1.78,-7.62,.04,1.6,.05,trim);
    }
  }
  for(const s of [-1,1]){
    const u=s*(width/2+.143);
    for(const z of [-6.9,-.61]){
      k.rod([u,.25,z],[u,10.72,z],.078,'#afa996');
      k.rod([u,.25,z],[u+s*.21,.097,z],.079,'#83867c');
      for(let j=0;j<6;j++)k.piece('post',u,.67+j*1.77,z,.098,.088,.098,'#6e7a72','metal');
    }
    for(let f=0;f<3;f++){
      const y=3.44*f;
      for(let j=0;j<n;j++){
        const u=(j-(n-1)/2)*bay+1.15*s;
        k.box(u,y+3.17,1.26,.85,.057,.14,'#7f8477');
        k.box(u,y+3.123,1.26,.78,.044,.098,'#f3e6bf');
      }
      k.box(s*(width/2+.05),y+.21,-3.8,.17,.43,7.43,'#938976','tile');
    }
  }
  k.box(0,10.61,-2.5,width+.1,.52,10.28,ivory,'tile');
  k.box(0,10.93,-2.5,width+.61,.16,10.76,stripe);
  if(!side){
    k.sign([lab?'科 技 楼':'勤 学 楼'],0,8.18,2.62,4.1,.94,'#fff2c3',stripe);
    k.sign([lab?'爱 科 学   学 科 学   用 科 学':'今 天 我 以 学 校 为 荣    明 天 学 校 以 我 为 荣'],0,4,2.63,lab?10:12,.94,'#fff1be','#bb2922');
    ctx.details.add(k.group,'Horn',-3.3,6.06,2.95,-.45);
    ctx.details.add(k.group,'Horn',3.3,6.06,2.95,.45);
    for(const u of [-3.3,3.3])k.rod([u,6.7,2.4],[u,6.03,2.82],.035,iron);
    if(!lab)clock(k);
    else for(let i=0;i<5;i++)k.sign(['向阳路小学'[i]],(i-2)*3.1,11.84,2.53,2.1,2.1,red,'#00000000');
  }
  k.finish();
}
export function buildings(ctx:Campus){
  const plates=new SignAtlas(.5);
  range(ctx,plates,'勤学楼 · 四年级二班',0,-41,0);
  range(ctx,plates,'勤学楼 · 西廊',-9.5,-32,Math.PI/2);
  range(ctx,plates,'勤学楼 · 东廊',9.5,-32,-Math.PI/2);
  range(ctx,plates,'科技楼 · 计算机房',31,-37,0,true);
}

// A tiny hand-drawn teal desktop is shared by the powered-on CRTs.
function desktops(k:StreetKit){
  const c=document.createElement('canvas');c.width=320;c.height=240;
  const g=c.getContext('2d')!;
  g.fillStyle='#0b817f';g.fillRect(0,0,320,240);
  for(let i=0;i<4;i++){
    const y=10+i*44;
    g.fillStyle='#dcd9ca';g.fillRect(10,y,21,17);
    g.fillStyle='#175cb8';g.fillRect(13,y+2,15,11);
    g.fillStyle='#fff';g.fillRect(5,y+21,32,3);
  }
  g.fillStyle='#c0c2ba';g.fillRect(0,221,320,19);g.fillRect(65,37,236,162);
  g.fillStyle='#183588';g.fillRect(68,40,230,16);
  g.fillStyle='#fff';g.fillRect(84,65,209,107);
  g.fillStyle='#3878da';g.fillRect(84,65,209,75);
  g.fillStyle='#e54e2f';g.fillRect(133,102,117,47);
  for(let i=0;i<9;i++){g.fillStyle='#e8e3ab';g.fillRect(139+i*12,109,8,22);}
  g.fillStyle='#75bd3e';g.fillRect(84,146,209,26);
  g.fillStyle='#fed74a';g.beginPath();g.arc(272,85,12,0,tau);g.fill();
  for(let i=0;i<10;i++){g.fillStyle=['#000','#ee1745','#495fd3','#f8d141','#2c7131'][i%5];g.fillRect(85+i*11,178,10,10);}
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const screens=new THREE.InstancedMesh(new THREE.PlaneGeometry(.379,.282),new THREE.MeshBasicMaterial({map}),24);
  screens.count=0;k.group.add(screens);
  return (x:number,z:number)=>screens.setMatrixAt(screens.count++,new THREE.Matrix4().makeTranslation(x,1.044,z+.197));
}

// Borrow light from the north windows on either side of the blackboard.
// The cloth is a pleated surface, pulled in at the tie, with a weighted hem.
function classroomWindows(k:StreetKit,lab:boolean){
  k.box(0,1.72,-7.42,6.08,3.44,.18,ivory);
  for(const s of [-1,1]){
    const x=3.91*s;
    k.box(x,.51,-7.42,1.74,1.02,.18,ivory);
    k.box(x,3.06,-7.42,1.74,.76,.18,ivory);
    k.box(s*4.86,1.72,-7.42,.28,3.44,.18,ivory);
    k.box(x,1.84,-7.42,1.68,1.68,.022,'#e1f7ff','pane');
    k.box(x,1,-7.28,1.81,.072,.34,'#cfbea1');
    for(const j of [-1,0,1])k.box(x+j*.81,1.84,-7.38,.051,1.73,.12,trim);
    for(const y of [1.02,2.28,2.68])k.box(x,y,-7.38,1.69,.067,.12,trim);
    k.rod([x-.98,2.81,-7.17],[x+.98,2.81,-7.17],.024,iron);
    for(const edge of [-1,1]){
      const g=new THREE.PlaneGeometry(1,1,40,12),p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i);
        const tie=Math.exp(-((v-.34)**2)*38),wave=Math.sin(u*31.4+.3*Math.cos(v*4));
        const w=.51-.32*tie+.06*v;
        p.setXYZ(i,(u-.5)*w+edge*(.85-w*.5),1.98*v+.04*wave*(1-v),.055*wave*(1-.66*tie)+.045*Math.sin(v*7));
      }
      g.computeVertexNormals();
      const curtain=k.mesh(g,x,.803,-7.108,'paint',lab?'#85a7ac':'#91b7aa');
      curtain.material.side=THREE.DoubleSide;
      k.box(x+edge*.752,1.46,-7.042,.21,.051,.05,'#cfbe87');
    }
    // A potted spider plant on the outer end of the sill.
    const px=x+.29*s;
    k.piece('post',px,1.137,-7.185,.093,.2,.093,'#a65b35');
    k.piece('post',px,1.222,-7.185,.11,.043,.11,'#c9784f');
    for(let j=0;j<8;j++)k.piece('leaf',px+.052*Math.cos(j*2.4),1.32,-7.16,.14,.18,1,j%2?'#4b752a':'#9ab34d','leaves',j*2.4,.24);
    // Skirting, chalkboard reveal, brass pull handles and cable runs.
    k.box(s*4.797,.104,-3.68,.036,.126,7.34,'#3d554b');
    k.box(s*4.79,1.18,-3.68,.032,.032,7.31,'#416657');
    k.box(s*4.79,3.16,-3.68,.058,.07,7.31,'#d3cec0');
    k.rod([s*4.775,.1,-2.13],[s*4.775,3.15,-2.13],.014,'#c8bea4');
    k.box(s*4.757,1.37,-2.13,.071,.19,.16,'#e7dcb6');
    for(const z of [-2.165,-2.10])k.box(s*4.715,1.38,z,.02,.11,.043,'#b8ab8e');
    k.box(s*4.37,.66,-.73,.045,.9,1.09,'#3b5e50');
    k.rod([s*4.325,.9,-1.21],[s*4.325,1.068,-1.21],.019,'#b1a077');
  }
  k.box(0,.107,-7.28,9.65,.13,.061,'#394d43');
  // Panelled lectern with moulding, book and a chipped enamel mug.
  k.box(0,.61,-5.714,1.41,.72,.036,'#9e5c2d');
  for(const x of [-.68,-.23,.23,.68])k.box(x,.61,-5.683,.055,.71,.052,'#bd7b3c');
  for(const y of [.265,.957])k.box(0,y,-5.678,1.45,.057,.055,'#c28748');
  k.box(-.21,1.155,-6,.38,.048,.27,'#dad4b5','paint',.13);
  k.box(-.21,1.182,-6,.39,.01,.28,'#7c3330','paint',.13);
  k.piece('post',.52,1.2,-6.04,.059,.14,.059,'#f2ecda');
  k.piece('post',.52,1.274,-6.04,.061,.012,.061,'#1d5288');
  k.piece('post',.52,1.282,-6.04,.051,.004,.051,'#654425');
  k.mesh(new THREE.TorusGeometry(.038,.007,6,16),.581,1.21,-6.04,'paint','#f2ecda');
  const sp=lab?-2.63:2.65;
  k.box(sp,2.9,-7.19,.41,.49,.2,'#825131');
  for(let i=0;i<9;i++)k.box(sp,2.73+i*.042,-7.083,.314,.018,.017,'#493626');
  k.rod([sp,3.12,-7.23],[sp,3.26,-7.23],.011,'#524139');
}

// One small atlas for exercise books and timetables, shared by a whole class.
function notebooks(k:StreetKit){
  const c=document.createElement('canvas');c.width=1024;c.height=512;
  const g=c.getContext('2d')!;
  for(let i=0;i<4;i++){
    g.save();g.translate(i*256,0);g.fillStyle=['#c7d7b2','#ddbe88','#a3c8cf','#e6d4ac'][i];
    g.fillRect(0,0,256,512);g.strokeStyle='#485f57';g.lineWidth=3;g.strokeRect(15,24,226,460);
    g.fillStyle='#364d42';g.textAlign='center';g.font='bold 41px STKaiti,serif';
    g.fillText(['语 文','数 学','练 习 本','自 然'][i],128,118);
    g.font='20px serif';g.fillText('九年义务教育',128,61);
    g.fillStyle=['#557a59','#a36d3a','#557c97','#8d5739'][i];
    for(let j=0;j<8;j++){
      g.beginPath();g.moveTo(25+j*20,316);g.lineTo(52+j*20,240+24*Math.sin(j));g.lineTo(78+j*20,316);g.fill();
    }
    g.beginPath();g.arc(155,199,33,0,tau);g.fillStyle='#b6442d';g.fill();
    g.font='22px STKaiti,serif';g.fillStyle='#2a5143';
    g.fillText('班级　四（2）',128,378);g.fillText('姓名　　　　 ',128,427);g.fillRect(100,435,106,1.8);g.restore();
  }
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const covers=new THREE.InstancedMesh(new THREE.PlaneGeometry(.205,.293).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:texture}),24);
  // Per-instance UV offsets keep the cover variants in one draw call.
  const attr=new THREE.InstancedBufferAttribute(new Float32Array(24),1);
  covers.geometry.setAttribute('coverId',attr);
  covers.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float coverId;\n'+shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\nvMapUv.x=(vMapUv.x+coverId)*.25;');
  };
  covers.material.customProgramCacheKey=()=>'school-notebook';
  covers.count=0;covers.receiveShadow=true;k.group.add(covers);
  return (x:number,z:number,i:number)=>{
    const a=(i%2===0?.18:-.11)+Math.sin(i)*.14;
    k.box(x,.779,z,.21,.021,.296,'#e3d5b3','paint',a);
    k.box(x,.77,z,.214,.005,.301,'#4a6f72','paint',a);
    attr.setX(covers.count,i%4);
    covers.setMatrixAt(covers.count++,new THREE.Matrix4().makeRotationY(a).setPosition(x,.791,z));
    k.rod([x+.192,.775,z-.085],[x+.212,.775,z+.087],.006,'#c84229');
    k.rod([x+.212,.775,z+.087],[x+.213,.775,z+.101],.004,'#e1ba83');
    if(i%4===2)k.box(x-.242,.788,z+.031,.058,.035,.192,'#557e96','paint',-.09);
  };
}
