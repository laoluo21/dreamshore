import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {StreetKit} from './courtyard-kit.ts';
import type {Campus} from './school-buildings.ts';
import {schoolRandom} from './school-details.ts';

const labels=[
  ['酸梅粉','梅子味','#ad2840'],['虾条','鲜香松脆','#cb4926'],['小浣豆','香葱味','#257f49'],['跳跳糖','水果味','#37569e'],
  ['大白梨','果味汽水','#287245'],['橘子水','冰镇汽水','#ee7825'],['荔枝露','果味汽水','#bf3852'],['盐汽水','清凉一夏','#287c96'],
  ['话梅','酸甜可口','#a4332d'],['麦丽素','可可味','#8d4630'],['西瓜糖','夹心糖','#368250'],['山楂片','果丹皮','#c13921'],
  ['花生牛轧','奶糖','#396194'],['果冻','什锦味','#ee6940'],['泡泡糖','薄荷味','#2b909e'],['干脆面','集卡有奖','#c13b1b']
];
function wrappers(){
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d')!;
  labels.forEach(([title,desc,ink],index)=>{
    g.save();g.translate(index%4*256,Math.floor(index/4)*256);
    g.beginPath();g.rect(0,0,256,256);g.clip();
    g.fillStyle=ink;g.fillRect(0,0,256,256);
    g.fillStyle='#fff4b01a';
    for(let i=0;i<20;i++){
      g.save();g.translate(128,145);g.rotate(i*Math.PI/10);
      g.beginPath();g.moveTo(0,0);g.lineTo(220,0);g.lineTo(220,31);g.fill();g.restore();
    }
    for(const y of [8,236]){
      g.fillStyle='#ffdd87';g.fillRect(2,y,252,5);
      for(let i=0;i<42;i++)g.fillRect(6+i*6,y+6,2,5);
    }
    g.fillStyle='#fff2c5';g.beginPath();g.ellipse(127,113,131,55,-.15,0,2*Math.PI);g.fill();
    g.textAlign='center';g.font='bold 22px sans-serif';g.fillText('向  阳  食  品',128,47);
    g.save();g.translate(128,130);g.rotate(-.125);g.fillStyle=ink;
    g.font='900 62px STKaiti, sans-serif';g.fillText(title,0,0,216);g.restore();
    g.fillStyle='#fff9d7';g.font='bold 26px sans-serif';g.fillText(desc,116,208,147);
    g.beginPath();g.arc(215,185,23,0,Math.PI*2);g.fillStyle='#ffba30';g.fill();
    g.fillStyle='#6b3522';for(const x of [207,223]){g.beginPath();g.arc(x,180,2.5,0,Math.PI*2);g.fill();}
    g.strokeStyle='#7d3022';g.lineWidth=3;g.beginPath();g.arc(215,185,12,.32,2.87);g.stroke();
    g.restore();
  });
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}
export function stock(k:StreetKit,ctx:Campus){
  const rand=schoolRandom(124),pieces:THREE.BufferGeometry[]=[];
  function label(g:THREE.BufferGeometry,id:number,x:number,y:number,z:number,angle=0){
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,((id%4)+.015+.97*uv.getX(i))*.25,(3-Math.floor(id/4)+.015+.97*uv.getY(i))*.25);
    g.rotateY(angle);g.translate(x,y,z);pieces.push(g.toNonIndexed());g.dispose();
  }
  function bag(id:number,x:number,y:number,z:number,w:number,h:number){
    const g=new THREE.PlaneGeometry(w,h,6,8),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i);
      const bulge=Math.sin(u*Math.PI)*Math.sin(v*Math.PI);
      p.setZ(i,w*(.33*bulge+.035*rand()));p.setX(i,p.getX(i)*(1-.15*Math.sin(v*Math.PI)));
    }
    g.computeVertexNormals();g.rotateZ((rand()-.5)*.14);label(g,id,x,y,z);
  }
  function band(id:number,x:number,y:number,z:number,r:number,h:number){
    label(new THREE.CylinderGeometry(r,r,h,12,1,true,-1.16,2.32),id,x,y,z,rand()*.21-.1);
  }
  k.box(0,1.44,-2.57,5.84,2.62,.1,'#71442a');
  for(const x of [-2.9,-1.45,0,1.45,2.9])k.box(x,1.43,-2.29,.067,2.64,.56,'#995d32');
  for(let i=0;i<5;i++){
    const y=.36+i*.455;
    k.box(0,y,-2.25,5.86,.047,.61,'#c39157');
    k.box(0,y-.019,-1.939,5.85,.057,.021,'#764c31');
    for(let bay=0;bay<4;bay++){
      const x0=(bay-1.5)*1.45;
      if((i+bay)%3===1){
        for(let j=0;j<10;j++){
          const x=x0+(j-4.5)*.133,z=-2.06-rand()*.067;
          ctx.details.add(k.group,'Soda',x,y+.025,z,0,1.13);
          band(4+(i+bay)%4,x,y+.163,z,.059,.115);
        }
      }else{
        for(let j=0;j<6;j++){
          const id=(bay+i+(j>=3?1:0))%4+(i%2?12:0);
          bag(id,x0+(j-2.5)*.224,y+.206,-2.1-rand()*.04,.222,.354);
        }
      }
    }
  }
  for(let i=0;i<7;i++){
    const x=-2.47+i*.395,z=-.223+rand()*.063;
    ctx.details.add(k.group,'SweetJar',x,1.006,z,0,1,['#fffbbb','#f8aa85','#fff7cd','#d3dbab'][i%4]);
    band(8+i,x,1.192,z,.144,.194);
    ctx.details.shade(k.group,x,1.01,z,.42,.39,.53);
  }
  for(let i=0;i<4;i++){
    const x=-2.97+i*.253;
    k.rod([x,2.56,.15],[x,1.46,.15],.005);
    for(let j=0;j<4;j++)bag((i+j)%4,x,2.36-j*.237,.17,.227,.24);
  }
  for(let i=0;i<3;i++){
    const x=.36+i*.194;
    ctx.details.add(k.group,'Soda',x,1.007,-.087);
    band(i+4,x,1.117,-.087,.052,.112);
  }
  const all=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
  const mesh=new THREE.Mesh(all,new THREE.MeshStandardMaterial({map:wrappers(),roughness:.48,side:THREE.DoubleSide}));
  mesh.name='印花糖纸 · 玻璃瓶标';mesh.receiveShadow=true;mesh.material.userData.preserveShading=true;k.group.add(mesh);
  // Sliding freezer rails, compressor vents, rubber feet and handles.
  for(const x of [1.53,2.23,2.95]){
    k.box(x,1.067,.68,.043,.045,.89,'#f0edd7','metal');
    k.box(x,1.098,.84,.056,.027,.24,'#627879');
  }
  for(const x of [1.53,2.95])for(const z of [.33,1.05])k.piece('post',x,.034,z,.049,.068,.049,'#343738');
  for(let i=0;i<10;i++)k.box(1.398,.18+i*.039,.66,.032,.017,.61,'#696c64');
  for(const s of [-1,1]){
    k.rod([s*3.21,1.67,0],[s*3.21,2.46,1.02],.023,'#888b7e');
    k.box(s*3.21,1.78,-.048,.088,1.66,.076,'#a38258');
  }
  k.box(0,2.37,1.056,7.08,.061,.08,'#b6885e');
  k.box(0,2.61,.02,6.99,.063,.08,'#896542');
}
