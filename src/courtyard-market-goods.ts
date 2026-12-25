import * as THREE from 'three';
import type {StreetKit} from './courtyard-kit.ts';

type Form='carton'|'tin'|'jar'|'bottle'|'jug'|'bag';
type Label=readonly [name:string,paper:string,ink:string,form:Form];
const labels:Label[]=[
  ['什锦奶糖','#b72e36','#fff0c7','carton'],['奶油饼干','#234f85','#ffdda3','tin'],
  ['糖水黄桃','#e29936','#994331','jar'],['花生油','#daa434','#a12d27','jug'],
  ['五常大米','#dac5a1','#a44332','bag'],['龙须挂面','#efe1b4','#305f64','carton'],
  ['山楂片','#cc685a','#fff2c8','bag'],['茉莉花茶','#3a795f','#ffdf9e','tin'],
  ['橘子汽水','#e6a135','#246355','bottle'],['大白梨','#b4c185','#345f42','bottle'],
  ['麦乳精','#bf7950','#fbe2a6','jar'],['纯鲜牛奶','#f2ead2','#2c6492','carton'],
  ['酱油','#714b37','#f5cf78','bottle'],['香瓜子','#c39863','#703d32','bag'],
  ['鸡蛋卷','#b93e41','#ffe2a3','tin'],['团圆礼盒','#a62739','#f7d68c','carton'],
];
const profiles:Record<Exclude<Form,'carton'>,number[][]>={
  tin:[[0,0],[.47,0],[.50,.04],[.48,.10],[.48,.91],[.51,.95],[.50,1],[0,1]],
  jar:[[0,0],[.37,0],[.48,.09],[.48,.67],[.39,.76],[.32,.79],[.36,.83],[.36,.97],[0,.97]],
  bottle:[[0,0],[.32,0],[.42,.06],[.46,.18],[.43,.59],[.37,.67],[.19,.78],[.16,.91],[.19,.93],[.19,1],[0,1]],
  jug:[[0,0],[.38,0],[.49,.09],[.50,.57],[.45,.68],[.25,.81],[.17,.85],[.21,.89],[.21,.99],[0,.99]],
  bag:[[0,0],[.34,.025],[.48,.15],[.50,.48],[.42,.78],[.34,.91],[.39,.97],[0,1]],
};
function wrapping(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const c=canvas.getContext('2d')!;
  labels.forEach(([name,paper,ink,form],i)=>{
    c.save();c.translate(i%4*256,Math.floor(i/4)*256);
    c.fillStyle=paper;c.fillRect(0,0,256,256);
    c.fillStyle=ink;c.fillRect(0,14,256,5);c.fillRect(0,218,256,5);
    c.fillStyle='#f2d592';c.fillRect(0,21,256,2);c.fillRect(0,225,256,2);
    c.fillStyle=ink;c.textAlign='center';c.font='bold 16px "Songti SC", serif';
    c.fillText(['槐 荫 牌','双 燕 牌','春 江 牌','丰 禾 牌'][i%4],128,47);
    // Printed emblems wrap around the tins and bottles, beneath the product name.
    c.fillStyle='#efc877';c.beginPath();c.ellipse(128,94,51,36,0,0,Math.PI*2);c.fill();
    c.strokeStyle=ink;c.lineWidth=3;c.stroke();
    if(i===2||i===8||i===9||i===6){
      c.fillStyle=i===9?'#e8d878':i===6?'#a94635':'#ed8a3e';
      for(const [x,y,r] of [[116,95,16],[140,90,17],[133,107,12]]){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();}
      c.fillStyle='#507351';c.beginPath();c.ellipse(143,71,15,5,-.50,0,Math.PI*2);c.fill();
    }else if(form==='tin'||i===4||i===5){
      c.strokeStyle='#84683d';c.beginPath();c.moveTo(104,118);c.lineTo(149,69);c.stroke();
      for(let j=0;j<5;j++)for(const s of [-1,1]){
        c.fillStyle=s>0?'#a87b3c':'#96703a';c.beginPath();c.ellipse(114+j*7+s*6,102-j*7,9,4,s*.65,0,Math.PI*2);c.fill();
      }
    }else{
      c.fillStyle=ink;c.beginPath();c.moveTo(95,100);c.quadraticCurveTo(113,74,128,91);c.quadraticCurveTo(149,66,162,81);
      c.lineTo(133,108);c.lineTo(119,101);c.lineTo(98,118);c.closePath();c.fill();
    }
    c.fillStyle=ink;c.font='bold 40px "Songti SC","Noto Serif CJK SC",serif';c.fillText(name,128,170,231);
    c.font='16px "Songti SC",serif';c.fillText(['精 选 佳 品','传 统 风 味','家 庭 装','新 春 特 供'][i%4],128,199);
    c.restore();
  });
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const surface=new THREE.MeshStandardMaterial({map,roughness:.64});
  surface.userData.preserveShading=true;return surface;
}
function packageGeometry(i:number,form:Form){
  const box=form==='carton',g=box?new THREE.BoxGeometry(1,1,1).translate(0,.5,0):
    new THREE.LatheGeometry(profiles[form].map(([x,y])=>new THREE.Vector2(x,y)),form==='bag'?8:12).rotateY(Math.PI);
  const uv=g.getAttribute('uv'),pos=g.getAttribute('position');
  for(let j=0;j<uv.count;j++){
    let u=uv.getX(j),v=box?uv.getY(j):pos.getY(j);
    // The cylindrical label meets at the back and reads left to right at the shelf edge.
    if(box && Math.abs(g.getAttribute('normal').getY(j))>.9){u=.05+u*.015;v=.92+v*.04;}
    uv.setXY(j,(i%4+.013+.974*u)/4,(3-Math.floor(i/4)+.014+.972*v)/4);
  }
  return g;
}
export function marketStock(){
  const surface=wrapping(),packages=labels.map((l,i)=>packageGeometry(i,l[3]));
  const fruit=new THREE.IcosahedronGeometry(1,1),wrapper=new THREE.OctahedronGeometry(1);
  return {surface,packages,fruit,wrapper};
}
export type Stock=ReturnType<typeof marketStock>;
export type Solid=(x:number,z:number,w:number,d:number)=>void;
const steel='#84918b',wood='#b38c65',lip='#dfc8a3';

export function pack(k:StreetKit,stock:Stock,id:number,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0){
  k.piece(stock.packages[id],x,y,z,w,h,d,'#fffaf0','fabric',yaw);
}
// Gondola shelves have products on both faces, a centre panel, ticket strips and feet.
export function gondola(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number,length:number,ids:number[],levels=3,alongZ=false){
  const width=1.10,yaw=alongZ?Math.PI/2:0;
  const point=(u:number,v:number)=>[x+(alongZ?v:u),z+(alongZ?-u:v)];
  k.box(x,.13,z,length,.26,width+.12,'#b4aa90','metal',yaw);
  k.box(x,.31+levels*.24,z,length-.08,levels*.48,.10,'#bbc1ad','metal',yaw);
  const n=Math.max(3,Math.floor(length/.52));
  for(let f=0;f<levels;f++){
    const y=.29+f*.49;
    k.box(x,y,z,length,.069,width,'#d2c9b0','metal',yaw);
    for(const side of [-1,1]){
      const [sx,sz]=point(0,side*width/2);k.box(sx,y-.02,sz,length,.084,.036,side<0?lip:'#caa366','paint',yaw);
      for(let j=0;j<n;j++){
        const id=ids[(Math.floor(j/3)+f+(side>0?0:1))%ids.length],u=(j+.5)*length/n-length/2;
        const [px,pz]=point(u,side*.29);
        pack(goods,stock,id,px,y+.038,pz,Math.min(.45,length/n-.04),.33+(id%3)*.049,.39,yaw+(side<0?Math.PI:0));
        if(j%3===1){
          const [tx,tz]=point(u,side*.58);k.box(tx,y-.026,tz,.17,.059,.024,'#f6e4ad','paint',yaw);
        }
      }
    }
  }
  for(const u of [-length/2+.09,length/2-.09]){const [xx,zz]=point(u,0);k.box(xx,.27+levels*.25,zz,.065,.22+levels*.5,.12,steel,'metal',yaw);}
  solid(x,z,alongZ?width+.14:length,alongZ?length:width+.14);
}
export function checkout(k:StreetKit,solid:Solid,x:number,z:number,accent:string){
  k.box(x,.47,z,1.03,.91,2.78,accent,'metal');k.box(x,.96,z,1.10,.11,2.89,steel,'metal');
  k.box(x,1.026,z+.46,.89,.042,1.34,'#384744');k.box(x,1.033,z-.39,.50,.042,.43,'#627778','glass');
  k.box(x,1.069,z-.38,.36,.018,.035,'#d3806a','lit');
  k.box(x,1.11,z-.87,.67,.12,.47,'#c3c2ac');k.box(x-.03,1.40,z-.99,.54,.43,.46,'#c5c5ad');
  k.piece('box',x-.03,1.41,z-.738,.42,.30,.046,'#516963','glass',0,.07);
  k.box(x,1.20,z-.58,.46,.041,.17,'#797e6f');
  for(let j=0;j<6;j++)k.box(x-.17+j*.065,1.226,z-.58,.032,.012,.11,'#c3c1a9');
  k.box(x+.39,1.36,z-.97,.055,.76,.055,steel,'metal');
  k.box(x+.39,1.75,z-.97,.48,.19,.12,'#3c524c','metal');k.box(x+.39,1.75,z-.902,.30,.057,.015,'#b1c88b','lit');
  solid(x,z,1.10,2.89);
}
export function cart(k:StreetKit,x:number,z:number){
  for(const dx of [-.30,.30])for(const dz of [-.40,.39]){
    k.piece('post',x+dx,.115,z+dz,.105,.06,.105,'#494e49','paint',Math.PI/2,Math.PI/2);
    k.box(x+dx,.25,z+dz,.046,.22,.048,steel,'metal');
  }
  for(const side of [-1,1]){
    const xx=x+side*.33;
    k.rod([xx,.32,z-.45],[xx,.32,z+.43],.024,steel);
    k.rod([xx,.33,z+.39],[xx,1.00,z+.51],.024,steel);
    k.rod([xx,.54,z-.45],[xx,.89,z-.49],.025,steel);
    for(const y of [.54,.67,.82,.91])k.rod([xx,y,z-.46],[xx,y,z+.35],.016,steel);
    for(let j=0;j<8;j++)k.box(xx,.725,z-.43+j*.108,.021,.36,.018,steel,'metal');
    for(const y of [.55,.73,.91])k.box(x,y,z+side*.41,.66,.021,.02,steel,'metal');
    for(let j=0;j<5;j++)k.box(x-.25+j*.125,.72,z+side*.41,.02,.35,.019,steel,'metal');
  }
  k.rod([x-.37,1.01,z+.52],[x+.37,1.01,z+.52],.037,'#9d4941');
}
export function lantern(k:StreetKit,x:number,y:number,z:number,r=.34){
  k.piece('ball',x,y,z,r,r*.80,r,'#be3e32');
  for(const s of [-1,1])k.piece('post',x,y+s*r*.77,z,r*.48,.067,r*.48,'#d8a651','metal');
  k.rod([x,y+r*.80,z],[x,y+r*1.63,z],.012,'#886d52');
  k.box(x,y-r*1.26,z,.055,r*.75,.055,'#c48d43');
}
export function fruitBin(k:StreetKit,goods:StreetKit,stock:Stock,solid:Solid,x:number,z:number,type:'orange'|'cabbage'|'fish'){
  k.box(x,.53,z,3.25,1.04,1.86,type==='fish'?'#92b3ab':wood,type==='fish'?'tile':'paint');
  k.box(x,1.06,z,3.19,.12,1.82,type==='fish'?'#c9d8c9':'#817753');
  for(const s of [-1,1]){
    k.box(x,1.18,z+s*.91,3.32,.27,.09,lip);k.box(x+s*1.60,1.17,z,.095,.29,1.84,lip);
    if(type!=='fish'){
      for(let j=0;j<3;j++)k.box(x,.22+j*.30,z+s*.935,3.23,.255,.055,j%2?'#ae8762':'#b9986f');
      for(const dx of [-1.38,0,1.38])k.box(x+dx,.62,z+s*.97,.10,.98,.048,'#98805c');
    }
  }
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    const xx=x-1.28+i*.50+(j%2)*.05,zz=z-.53+j*.51,yy=1.29+.09*Math.sin(i*2+j);
    if(type==='fish'){
      for(const u of [-.15,.15])goods.piece(stock.wrapper,xx+u,1.16,zz+.11,.13,.057,.16,'#d8e3de','paint',i*.58);
      goods.piece(stock.fruit,xx,yy-.06,zz,.12,.082,.25,'#719390','paint',-.28);
      for(const u of [-1,1]){
        goods.piece(stock.wrapper,xx-.066+u*.049,yy-.035,zz+.245,.062,.036,.115,'#829a96','paint',u*.59-.28);
        goods.piece(stock.wrapper,xx+.042+u*.055,yy-.004,zz-.152,.022,.017,.019,'#344542');
      }
    }else if(type==='cabbage'){
      goods.piece(stock.fruit,xx,yy+.07,zz,.202,.265,.19,'#a4b56d','paint',i*.56,.19);
      goods.piece(stock.fruit,xx+.048,yy,zz+.08,.122,.19,.13,'#d9d7a0','paint',i,-.31);
    }else{
      for(let n=0;n<3;n++)goods.piece(stock.fruit,xx+(n-1)*.13,yy+(n%2)*.11,zz+(n%2)*.12,.131,.117,.131,(i+j+n)%3?'#da893e':'#e8a348');
      if((i+j)%3===0)goods.piece(stock.wrapper,xx+.044,yy+.222,zz+.12,.089,.020,.038,'#698759','paint',i*.66);
    }
  }
  solid(x,z,3.34,1.90);
}
