import * as THREE from 'three';
import { mainBlock, statue, tableSites, boundary as outline, courts, eastCourt, track } from './after-school-plan.ts';
import { forecourtExhibits, historyRelief, mottoPanels } from './after-school-heritage.ts';
import { buildWisteria } from './after-school-wisteria.ts';
import { buildGrounds } from './after-school-grounds.ts';
import { schoolRandom, type SchoolDetails } from './school-details.ts';
import type { Surfaces } from './after-school-street.ts';
import type { RoomSeat } from './room-kit.ts';
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js';

type Block = [number, number, number, number];
type Point = [number, number, number];
type Paint = THREE.Material | string;
const tau = Math.PI*2;
const script = '"STKaiti","Kaiti SC","KaiTi","Noto Serif CJK SC","PingFang SC",serif';

function canvas(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void) {
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d')!);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
  return t;
}

// Surfaces are laid out in metres. All sides of a pier use the same tile size.
function pattern(rand:()=>number, kind:'paving'|'ceramic'|'stone'|'bronze'|'hedge'|'court'){
  const tile=kind==='ceramic', pavement=kind==='paving', foliage=kind==='hedge';
  const size=tile||pavement||foliage?512:256;
  const map=canvas(size,size,g=>{
    g.fillStyle=foliage?'#293f26':pavement?'#81796a':tile?'#b1a89d':'#ededeb';g.fillRect(0,0,size,size);
    if(tile||pavement){
      const nx=tile?32:8,ny=tile?32:16,w=size/nx,h=size/ny;
      for(let i=0;i<ny;i++)for(let j=-1;j<nx;j++){
        const x=(j+(pavement?.5*(i%2):0))*w,y=i*h;
        const c=Math.floor((tile?210:169)+rand()*(pavement?27:18));
        g.fillStyle='rgb('+c+','+(c-4)+','+(c-(tile?11:15))+')';
        g.fillRect(x+.8,y+.8,w-.8,h-.8);
        g.fillStyle='#ffffff3d';g.fillRect(x+1,y+1,w-1,.85);g.fillRect(x+1,y+1,.75,h-1);
        g.fillStyle='#42372833';g.fillRect(x+1,y+h-1.1,w-1,1.1);
      }
    }
    if(foliage)for(let i=0;i<9500;i++){
      g.fillStyle=['#385227','#536629','#425923','#213f1f','#729044','#5b7435'][i%6];
      g.beginPath();g.ellipse(rand()*size,rand()*size,2+rand()*7,2+rand()*3,rand()*tau,0,tau);g.fill();
    }
    const field=document.createElement('canvas');field.width=field.height=128;
    const ng=field.getContext('2d')!,pix=ng.createImageData(128,128);
    for(let i=0;i<pix.data.length;i+=4){
      const k=rand()*255;pix.data[i]=pix.data[i+1]=pix.data[i+2]=k;pix.data[i+3]=255;
    }
    ng.putImageData(pix,0,0);g.globalCompositeOperation='multiply';
    for(const [n,alpha] of [[8,.13],[36,.08],[128,.07],[size,pavement||kind==='stone'?.19:.1]]){
      g.globalAlpha=alpha;
      for(let u=0;u<n;u+=128)for(let v=0;v<n;v+=128)
        g.drawImage(field,u%128,v%128,Math.min(n,128),Math.min(n,128),u*size/n,v*size/n,Math.min(size,128*size/n),Math.min(size,128*size/n));
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return map;
}

function glassFront(rand:()=>number){
  const map=canvas(512,1024,g=>{
    const sky=g.createLinearGradient(0,0,16,1024);
    sky.addColorStop(0,'#257ab5');sky.addColorStop(.44,'#53bbe3');sky.addColorStop(.72,'#347eac');sky.addColorStop(1,'#203f58');
    g.fillStyle=sky;g.fillRect(0,0,512,1024);
    // The row of buildings across the street is reflected in the lower panes.
    for(let i=0;i<14;i++){
      const x=i*50-16,y=682+rand()*84;
      g.fillStyle='#132c49a9';g.fillRect(x,y,49,1024-y);
      for(let row=0;row<8;row++){
        g.fillStyle='#7495ada1';g.fillRect(x,y+row*48+2,49,2);
        for(let j=0;j<2;j++){g.fillStyle=rand()>.85?'#c5c5b7a0':'#0b1b36ab';g.fillRect(x+3+j*22,y+row*48+11,17,27);}
      }
    }
    for(let i=0;i<460;i++){
      const x=rand()*512,y=960+27*rand()+34*Math.sin(x*.027)-rand()*65;
      g.fillStyle=i%2?'#213b3f5e':'#0b253f71';g.beginPath();g.arc(x,y,2+rand()*15,0,tau);g.fill();
    }
    for(let i=0;i<13;i++)for(let j=0;j<8;j++){
      g.fillStyle=rand()>.4?'rgba(22,42,74,'+(.18*rand())+')':'rgba(194,236,250,'+(.21*rand())+')';
      g.fillRect(j*64,i*1024/13,64,1024/13);
    }
  });
  return new THREE.MeshStandardMaterial({map,roughness:.22,metalness:.06,emissive:'#18314b',emissiveMap:map});
}

// Six original classroom displays under the main block. A single atlas keeps
// even the close-up handwriting in one draw call without dozens of text meshes.
function passageNotices(){
  const sheets=[
    ['校园拾光','一场阵雨','最后一节课刚打铃，','雨点敲得铁皮棚直响。','等大家把伞都撑开了，','太阳又从云后面出来了。','值日生','黑板擦上粘了白粉笔灰。','我提着水桶走到窗边，','窗外，一队人正绕着操场','慢慢地跑完最后一圈。'],
    ['读书一角','交换书签','把喜欢的句子写在卡片上，','夹进要借给同桌的书里。','等那本书再回到手上，','看看里面多了什么。','读书小组','这周轮到我们整理书架，','有人带来了几本旧杂志。','在其中一页的空白处，','画着一只晒太阳的花猫。'],
    ['课外活动','社团招新','会画画的来出黑板报，','爱写字的来编校园小报。','想学摄影的同学，','带上你的第一张作品吧。','本周活动','周一　文学社　　阅览室','周三　乒乓球　　西操坪','周四　合唱队　　音乐室','周五　篮球赛　　操　场'],
    ['失物招领','一串钥匙','在校门口的台阶上捡到了','一串钥匙，挂着一只小铃铛。','请失主到门卫值班室认领。','记得说出铃铛的颜色。','寻找一把伞','深蓝色，伞柄上缠了胶带。','昨天放学前落在了穿堂里。','如果有同学捡到了，','麻烦放在门卫值班室。'],
    ['球场来信','约球','今天下午，老地方见。','还差一个人，谁来？','我们先去占好场地，','你们记得带球。','接力赛','起跑时，听见有人喊加油。','我不敢回头，跑到弯道时，','忽然看见班里所有人','都在终点等着我。'],
    ['自然笔记','香樟','从树下捡回一片落叶，','夹在字典的“樟”字那一页。','期末再翻开时，','一股清香扑了出来。','听蝉','课间的蝉声那么响，','我以为它就在窗边。','趴在窗台上找了半天，','只找到一件空空的外衣。']
  ];
  const map=canvas(2048,1248,g=>{
    g.textBaseline='middle';
    for(const [i,[title,...notes]] of sheets.entries()){
      const dark=['#28594f','#354f66','#713432','#325959','#2c5067','#345544'][i];
      const accent=['#b74930','#355377','#823a32','#a14330','#435675','#566e39'][i];
      g.save();g.translate((i%2)*1024,Math.floor(i/2)*416);
      g.beginPath();g.rect(0,0,1024,416);g.clip();
      g.fillStyle=dark;g.fillRect(0,0,1024,416);
      for(let j=0;j<2800;j++){
        g.fillStyle=j%2?'#fff5c615':'#13131022';
        g.fillRect(j*79.75%1024,j*j*21.73%416,j%5+1,1.4);
      }
      // Chalk rules, pinned writing paper, and a small coloured-pencil drawing.
      g.fillStyle='#eaddb4';g.font='bold 45px '+script;g.textAlign='center';
      g.fillText(title.split('').join(' '),512,44);
      for(const x of [30,681])for(const y of [40,47])g.fillRect(x,y,313,y===40?3:1);
      for(let k=0;k<2;k++){
        g.save();g.translate(k?819:204,236);g.rotate(.024*Math.sin(7*i+4*k+1));
        g.fillStyle='#151d1bb0';g.fillRect(-161,-142,338,298);
        g.fillStyle=['#fbf0d4','#ebead5','#f5e0c2'][(i+k)%3];g.fillRect(-167,-147,334,294);
        g.fillStyle=accent;g.font='bold 29px '+script;g.fillText(notes[5*k],0,-106);
        g.fillRect(-149,-80,298,2);
        g.textAlign='left';g.font='21px '+script;
        for(let n=0;n<4;n++){
          g.fillStyle='#97665162';g.fillRect(-147,-24+n*43,294,1);
          g.fillStyle='#3e382a';g.fillText(notes[5*k+n+1],-142,-44+n*43,285);
        }
        for(const x of [-148,148]){
          g.fillStyle='#45221366';g.beginPath();g.arc(x+1,-126,6,0,tau);g.fill();
          g.fillStyle=accent;g.beginPath();g.arc(x,-129,5.5,0,tau);g.fill();
          g.fillStyle='#f9dbc4';g.fillRect(x-3,-132,2.4,2.4);
        }
        g.restore();
      }
      g.save();g.translate(512,232);g.rotate(i%2?.046:-.044);
      g.fillStyle='#151c1d8c';g.fillRect(-111,-116,244,260);
      g.fillStyle='#f2e7cc';g.fillRect(-119,-124,238,260);
      g.fillStyle=i%2?'#c5d8d4':'#aac8d1';g.fillRect(-108,-113,216,201);
      g.fillStyle='#ffe4a6';g.beginPath();g.arc(56,-70,25,0,tau);g.fill();
      g.fillStyle=['#b19063','#c48e66','#8a9b5e'][i%3];g.fillRect(-108,38,216,50);
      if(i===4||i===2){
        g.fillStyle='#b15f45';g.fillRect(-108,24,216,64);
        for(let j=0;j<3;j++){g.fillStyle='#f3e5bb';g.fillRect(-108,46+j*13,216,2);}
        if(i===4){
          g.fillStyle='#475d60';g.fillRect(-44,-53,6,98);
          g.fillStyle='#f5ebd6';g.fillRect(-84,-77,84,53);
          g.strokeStyle='#b45a3b';g.lineWidth=3;g.strokeRect(-60,-56,36,25);
          g.beginPath();g.ellipse(-42,-29,21,5,0,0,tau);g.stroke();
        }else{
          g.fillStyle='#4e715f';g.fillRect(-108,10,216,14);
          g.fillStyle='#fff1c8';
          for(let j=-2;j<=2;j++){
            g.fillRect(j*39,1,2,20);g.beginPath();g.moveTo(j*39,1);g.lineTo(j*39+16,6);
            g.lineTo(j*39,10);g.fill();
          }
        }
      }else if(i===0||i===3){
        g.fillStyle='#ebdcb7';g.fillRect(-77,-37,164,89);
        g.fillStyle='#a16046';g.fillRect(-81,-42,172,6);
        g.fillStyle='#546979';
        for(let floor=0;floor<3;floor++)for(let col=0;col<7;col++)g.fillRect(-67+col*21,-26+floor*26,14,15);
      }
      for(const x of [-87,81]){
        g.fillStyle='#67432e';g.fillRect(x-3,2,6,60);
        for(let j=0;j<40;j++){
          g.fillStyle=['#536e49','#839655','#96a454','#51623e'][j%4];
          g.beginPath();g.arc(x+(j*13%31)-15,5-(j*23%58),7+j%7,0,tau);g.fill();
        }
      }
      if(i===1){
        g.fillStyle='#815b48';g.fillRect(-108,49,216,39);
        for(const x of [-63,63])g.fillRect(x,-113,7,178);
        g.fillRect(-108,-67,216,7);
        for(const [j,col] of ['#a86243','#455b69','#bf9854'].entries()){
          g.fillStyle=col;g.fillRect(-39+j*2,66-j*10,96,9);
          g.fillStyle='#f0e0bd';g.fillRect(-34+j*2,67-j*10,91,6);
        }
      }else if(i===5){
        g.fillStyle='#5d7842';g.beginPath();g.moveTo(-62,58);
        g.bezierCurveTo(-77,-60,15,-30,49,-91);
        g.bezierCurveTo(88,-8,28,72,-62,58);g.fill();
        g.lineWidth=3;g.strokeStyle='#e0da97';g.beginPath();g.moveTo(-79,78);
        g.quadraticCurveTo(4,-4,49,-91);g.stroke();
      }else if(i===3){
        g.fillStyle='#385786';g.beginPath();g.ellipse(0,3,57,41,0,Math.PI,tau);g.fill();
        g.strokeStyle='#674635';g.lineWidth=4;g.beginPath();g.moveTo(0,3);
        g.lineTo(0,50);g.quadraticCurveTo(11,63,18,50);g.stroke();
      }
      g.fillStyle='#4f554a';g.font='21px '+script;
      g.fillText(['雨后放晴','窗边','操场一角','蓝雨伞','放学后','一片樟叶'][i],0,110);
      g.fillStyle='#e5d59fa8';g.fillRect(-36,-136,72,24);g.restore();
      const tint=g.createLinearGradient(0,0,26,416);
      tint.addColorStop(0,'#10252598');tint.addColorStop(.18,'#9dceea20');tint.addColorStop(1,'#64747c18');
      g.fillStyle=tint;g.fillRect(0,0,1024,416);
      g.fillStyle='#deeff711';
      for(const x of [121,759]){g.beginPath();g.moveTo(x,0);g.lineTo(x+110,0);g.lineTo(x+6,416);g.lineTo(x-114,416);g.fill();}
      g.restore();
    }
  });
  return new THREE.MeshStandardMaterial({map,roughness:.37,emissive:'#403d37',emissiveMap:map});
}

// Front elevation reflects the pale tiled building in the earlier courtyard
// photographs. Unseen wings and the links to the courts are approximations.
export function buildCampus(parent:THREE.Group,monumentData:ArrayBuffer, surfaces:Surfaces, details:SchoolDetails):{blocks:Block[];seats:RoomSeat[]} {
  const group=new THREE.Group();group.name='放学以后 · 校园';parent.add(group);
  let state=13789;const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const blocks:Block[]=[],seats:RoomSeat[]=[];
  let quarterTurn=false,pivotX=0,pivotZ=0;
  const rotateCourt=(x:number,z:number)=>[pivotX+z-pivotZ,pivotZ-x+pivotX];
  function block(x:number,z:number,w:number,d:number){
    if(quarterTurn){[x,z]=rotateCourt(x,z);[w,d]=[d,w];}
    blocks.push([x-w*.5,x+w*.5,z-d*.5,z+d*.5]);}
  const pale='#d4cebf',jade='#377963';
  const paving=new THREE.MeshStandardMaterial({map:pattern(rand,'paving'),roughness:.83});
  const tile=new THREE.MeshStandardMaterial({map:pattern(rand,'ceramic'),roughness:.49});
  // Dirt catches below floor bands, with streaks between the ceramic joints.
  // Use the final metre grid so neighbouring facade sections remain aligned.
  tile.customProgramCacheKey=()=>'school-ceramic-drips';
  tile.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 ceramicPos;\n'+s.vertexShader.replace('#include <project_vertex>',
      'ceramicPos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
    s.fragmentShader='varying vec3 ceramicPos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 cp=ceramicPos;
      float run=cp.x+cp.z;
      float w=.52+.22*sin(run*4.84)+.17*cos(run*8.37)+.09*sin(run*27.3);
      float drip=exp(-mod(3.5-cp.y,3.5)*2.7)*pow(max(.0,w),1.64);
      float foot=1.-smoothstep(.12,.95,cp.y);
      diffuseColor.rgb*=vec3(1.)-vec3(.26,.245,.23)*(drip+foot*(.42+.55*w));
    `);
  };
  const mineral=pattern(rand,'stone');
  const stone=new THREE.MeshStandardMaterial({color:'#d2c7b1',map:mineral,roughness:.84});
  const rust=new THREE.MeshStandardMaterial({color:'#a84736',map:mineral,roughness:.45});
  const slate=new THREE.MeshStandardMaterial({color:'#4a484a',map:mineral,roughness:.55});
  const hedging=new THREE.MeshStandardMaterial({map:pattern(rand,'hedge'),roughness:1});
  const bronze=new THREE.MeshStandardMaterial({color:'#af8a59',vertexColors:true,metalness:.38,roughness:.55});
  const panes=glassFront(rand);
  const cast=(geo:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,shadow=true)=>{
    if(quarterTurn)[x,z]=rotateCourt(x,z);
    const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;group.add(o);return o;
  };
  const batch:{matrix:THREE.Matrix4;color:THREE.Color}[]=[],scratch=new THREE.Object3D();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:Paint,yaw=0){
    if(typeof m==='string'){
      if(quarterTurn){[x,z]=rotateCourt(x,z);yaw+=Math.PI/2;}
      scratch.position.set(x,y,z);scratch.rotation.set(0,yaw,0);scratch.scale.set(w,h,d);scratch.updateMatrix();
      batch.push({matrix:scratch.matrix.clone(),color:new THREE.Color(m)});return;
    }
    const geo=new THREE.BoxGeometry(w,h,d),uv=geo.attributes.uv;
    const span=m===tile?3.2:m===paving?4.8:m===hedging?2.4:1.8;
    for(let i=0;i<24;i++){
      const a=i<8?d:w,b=i>=8&&i<16?d:h;
      uv.setXY(i,uv.getX(i)*a/span,uv.getY(i)*b/span);
    }
    cast(geo,m,x,y,z,m!==paving).rotation.y=yaw+(quarterTurn?Math.PI/2:0);
  }
  const mats=new Map<string,THREE.Material>();
  function material(m:Paint){
    if(typeof m!=='string')return m;
    if(!mats.has(m))mats.set(m,new THREE.MeshStandardMaterial({color:m}));
    return mats.get(m)!;
  }
  function rod(a:Point,b:Point,r:number,m:Paint,n=8){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const o=cast(new THREE.CylinderGeometry(r,r,dir.length(),n),material(m),(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    if(quarterTurn)dir.set(dir.z,dir.y,-dir.x);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return o;
  }
  function face(x:number,y:number,z:number,w:number,h:number,m:THREE.Material,yaw=0){
    const o=cast(new THREE.PlaneGeometry(w,h),m,x,y,z,false);o.rotation.y=yaw;return o;
  }
  const ambient=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:canvas(96,96,g=>{
    const a=g.createRadialGradient(48,48,0,48,48,48);a.addColorStop(0,'#281f19a0');a.addColorStop(.4,'#20171163');a.addColorStop(1,'#120d0b00');
    g.fillStyle=a;g.fillRect(0,0,96,96);
  })});
  function shade(x:number,z:number,w:number,d:number,y=.012){
    face(x,y,z,w,d,ambient).rotation.x=-Math.PI/2;
  }
  function letters(title:string,w:number,h:number,color:string,vertical=false,background?:string){
    const width=vertical?256:Math.min(2048,Math.round(144*w/h)),height=vertical?Math.round(240*h/w):144;
    const map=canvas(width,height,g=>{
      if(background){g.fillStyle=background;g.fillRect(0,0,width,height);}
      const n=title.length,cw=vertical?width:width/n,ch=vertical?height/n:height;
      g.textAlign='center';g.textBaseline='middle';g.font='bold '+Math.floor(.83*Math.min(ch,cw))+'px '+script;
      [...title].forEach((chinese,i)=>{
        const x=cw*(vertical?.5:i+.5),y=ch*(vertical?i+.53:.53);
        g.fillStyle='#452819';g.fillText(chinese,x+cw*.019,y+ch*.033);
        g.fillStyle=color;g.fillText(chinese,x,y);
      });
    });
    return new THREE.MeshStandardMaterial({map,alphaTest:.3,roughness:.53,emissiveMap:map,emissive:background?'#8d7064':'#322511'});
  }

  // One triangulated footprint for the entire school, with the sunken shop
  // deliberately outside the paved outline. UVs stay in real-world metres.
  const ground=new THREE.Shape();
  ground.moveTo(-3.7,-1);
  // Follow the diagonal wall right up to the back of the roadside shops.
  const [lastBend,streetEnd]=outline.slice(-2);
  const cornerX=streetEnd[0]+(lastBend[0]-streetEnd[0])*(-13-streetEnd[1])/(lastBend[1]-streetEnd[1]);
  for(const [x,z] of [[-3.7,-24.5],[-57.9,-24.5],...outline.slice(1,-1),[cornerX,-13],[14,-13],[14,-1]])ground.lineTo(x,z);
  ground.closePath();
  const geo=new THREE.ShapeGeometry(ground);
  const verts=geo.attributes.position,tex=geo.attributes.uv;
  for(let i=0;i<verts.count;i++)tex.setXY(i,verts.getX(i)/4.8,verts.getY(i)/4.8);
  geo.rotateX(Math.PI/2);
  // ShapeGeometry faces +Z before rotation. Reverse winding to face the sky.
  const indices=geo.index!;
  for(let i=0;i<indices.count;i+=3){const t=indices.getX(i);indices.setX(i,indices.getX(i+1));indices.setX(i+1,t);}
  geo.computeVertexNormals();cast(geo,paving,0,0,0,false);
  for(const x of [-1.2,5.2]){
    box(x,.002,-32.4,.17,.007,62.8,'#7f7971');box(x+.22,.002,-32.4,.047,.007,62.8,'#8b857c');
  }
  for(let z=-25.4;z> -64;z-=4.8)box(5,z< -37?.001:.002,z,z< -37?31.8:16.2,.009,.12,'#8d877d');
  function boundary(x:number,z:number,w:number,d:number,h:number){
    box(x,h/2,z,w,h,d,stone);box(x,h+.045,z,w+.13,.09,d+.13,'#746e67');
    box(x,.21,z,w+.07,.42,d+.07,'#858076');block(x,z,w+.06,d+.06);
  }
  boundary(-3.57,-12.8,.28,23.7,2.35);boundary(13.86,-17.5,.28,33,2.35);
  boundary((cornerX+14)/2,-13,cornerX-13.9,.28,2.35);
  boundary(-30.75,-24.5,54.7,.28,2.38);boundary(17.76,-34,8.04,.28,2.38);
  boundary(21.87,-48.93,.28,29.86,2.45);

  // Short, irregular shoots at the edge of the clipped hedge break the
  // silhouette up close. Use a local seed so the classroom glass stays fixed.
  const sprout=schoolRandom(2124);
  const sprigs=canvas(256,128,g=>{
    for(let i=0;i<52;i++){
      const x=sprout()*256,y=24+sprout()*92;
      g.strokeStyle='#677c47';g.lineWidth=2;g.beginPath();g.moveTo(x,135);g.lineTo(x-8,y);g.stroke();
      for(let k=0;k<6;k++){
        g.fillStyle=['#93a344','#648435','#87a35a','#546c33','#435722'][(i+k)%5];
        g.beginPath();g.ellipse(x-7+(k%2?6:-6),y+k*6,5,11,k%2?.72:-.72,0,tau);g.fill();
      }
    }
  });
  const hedgeTips=new THREE.MeshStandardMaterial({map:sprigs,side:THREE.DoubleSide,alphaTest:.49,roughness:1});
  function bed(x:number,z:number,w:number,d:number,h=.66){
    box(x,.15,z,w,.3,d,stone);box(x,.292,z,w+.04,.063,d+.04,'#ccc2ac');
    box(x,.33,z,w-.18,.06,d-.18,'#524a36');box(x,.34+h*.48,z,w-.21,h,d-.21,hedging);
    const rows=Math.ceil(w/.53),count=Math.ceil(d/.37);
    const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(),hedgeTips,rows*count);
    leaves.receiveShadow=true;
    for(let i=0;i<rows;i++)for(let j=0;j<count;j++){
      const row=i/(rows-1),t=(j+.5)/count,jitter=sprout();
      scratch.position.set(x+(row-.5)*(w-.23),.328+h+.038*Math.sin(j*.52)+jitter*.08,z+(t-.5)*(d-.43));
      scratch.rotation.set((sprout()-.5)*.65,-Math.PI/2+(sprout()-.5)*1.16,(sprout()-.5)*.44);
      scratch.scale.set(.45+sprout()*.4,.23+sprout()*.21,1);scratch.updateMatrix();
      leaves.setMatrixAt(i*count+j,scratch.matrix);
      leaves.setColorAt(i*count+j,new THREE.Color(x===11.35&&i<2?'#e4ee91':'#a6c687').multiplyScalar(.57+sprout()*.5));
    }
    group.add(leaves);
    shade(x,z,w*1.47,d*1.35);block(x,z,w,d);
  }
  bed(11.35,-18.6,3.92,28.9,.54);bed(-2.57,-13.2,1.54,20.8,.39);
  bed(20.41,-49.46,1.91,28.53,.65);
  const greenPorts=[[-2.4,-26],[-2.4,-33],
    [-4.3,-58],...tableSites.map(([,z])=>[14.8,z-1.05])];
  for(const [x,z] of greenPorts){
    box(x,.03,z,1.54,.06,1.54,'#756c5d');box(x,.06,z,1.31,.019,1.31,'#433f2f');shade(x,z,3.51,3.32,.075);
  }

  // The timber calligraphy panels stand against a separate long brick wall
  // on the approach. Everything projects over the existing planting bed.
  const scripture=mottoPanels(),centre=-23.1,run=18.1;
  box(13.79,1.88,centre,.43,3.76,run,'#b9a88c');
  for(let j=0;j<16;j++){
    for(let k=-1;k<23;k++){
      const a=Math.max(0,(k+(j%2)*.5)*.82),b=Math.min(run,(k+1+(j%2)*.5)*.82);
      if(b>a)box(13.56,.39+j*.217,centre-run/2+(a+b)/2,.055,.208,b-a-.008,
        ['#e2d6bf','#e7d9c2','#ddcfb9','#e2d5c0'][(j*51+k*7+24)%4]);
    }
  }
  box(13.76,3.817,centre,.59,.14,run+.08,'#6f6b65');
  box(13.76,3.89,centre,.66,.057,run+.16,'#a9a59a');
  // Tiled eaves behind the wall, with the thin edge of the soffit visible
  // between the red posts. Their footprint stays behind the closed boundary.
  for(let j=0;j<7;j++){
    const z=centre+(j-3)*2.81;
    rod([14.19,0,z],[14.19,4.87,z],.112,'#773228',10);
    box(14.19,4.78,z,.35,.19,.37,'#542d21');
  }
  box(14.74,4.9,centre,2.95,.14,17.76,'#edd9ad');
  box(13.33,4.865,centre,.19,.18,17.83,'#8f4629');
  box(14.21,4.767,centre,.22,.16,17.58,'#6d3126');
  for(let j=0;j<11;j++){
    const span=18.05-j*.219;
    for(const d of [-1,1]){
      const x=14.735+d*(1.57-j*.148),y=5.003+j*.061;
      box(x,y,centre,.205,.093,span,j%2?'#657270':'#566767');
      box(x,y+.046,centre,.161,.029,span,'#7b8980');
    }
  }
  box(14.735,5.712,centre,.298,.164,16.13,'#43585a');
  for(let j=0;j<106;j++)box(13.144,4.996,centre-8.91+j*.17,.172,.136,.085,'#425453');
  for(let j=0;j<4;j++){
    const z=centre+(j-1.5)*4.30;
    box(13.46,1.979,z,.16,2.349,3.59,'#412921');
    box(13.368,1.98,z,.064,1.638,2.589,'#754436');
    const leaf=face(13.33,1.977,z,1.23,1.64,scripture,-Math.PI/2),uv=leaf.geometry.attributes.uv;
    for(let k=0;k<4;k++)uv.setX(k,(j+.005+.99*uv.getX(k))/4);
    for(const d of [-1,1]){
      box(13.322,1.979,z+d*1.525,.205,2.35,.532,'#38251e');
      box(13.322,1.979+d*.993,z,.205,.374,2.56,'#38251e');
      for(let k=0;k<8;k++){
        const timber=['#54332b','#704638','#5f392c','#4e3028'][(k+j)%4];
        box(13.204,1.979,z+d*(1.291+.066*k),.044,2.317,.052,timber);
        box(13.204,1.979+d*(.834+.045*k),z,.044,.036,2.513,timber);
      }
    }
  }

  // A second run, this time a scalloped plaster crown over cast relief panels.
  const cap=new THREE.Shape();cap.moveTo(-2.575,3.52);
  cap.bezierCurveTo(-1.3,3.53,-1.61,4.15,0,4.15);
  cap.bezierCurveTo(1.61,4.15,1.3,3.53,2.575,3.52);
  const course=cap.getPoints(8);
  for(let i=0;i<5;i++){
    const [x,z]=tableSites[i];
    box(21.66,1.75,z,.22,3.5,5.275,'#e1d8c9');
    box(21.5,1.78,z,.14,2.09,5.04,'#3d302a');
    face(21.41,1.78,z,4.96,2.035,historyRelief(i,rand),-Math.PI/2);
    for(const side of i?[ -1 ]:[-1,1]){
      const pz=z+side*2.635;
      box(21.54,1.911,pz,.40,3.822,.32,'#a7a299');
      for(let j=0;j<30;j++){
        box(21.33,.35+j*.117,pz,.109,.107,.319,j%3?'#777770':'#686862');
        if(j%2)box(21.271,.35+j*.117,pz,.011,.107,.011,'#aaa69d');
      }
      box(21.52,3.85,pz,.53,.11,.478,'#605e58');
      box(21.52,3.94,pz,.43,.099,.39,'#86837d');
    }
    const profile=cap.clone();
    profile.lineTo(2.575,3.48);profile.lineTo(-2.575,3.48);profile.closePath();
    cast(new THREE.ExtrudeGeometry(profile,{depth:.22,bevelEnabled:false,curveSegments:8}),
      material('#e1d8c9'),21.77,0,z).rotation.y=-Math.PI/2;
    for(let j=1;j<course.length;j++){
      const a=course[j-1],b=course[j],h=Math.atan2(b.y-a.y,b.x-a.x);
      scratch.position.set(21.645,.041+(a.y+b.y)/2,z+(a.x+b.x)/2);
      scratch.rotation.set(-h,0,0);scratch.scale.set(.373,.087,a.distanceTo(b)+.018);scratch.updateMatrix();
      batch.push({matrix:scratch.matrix.clone(),color:new THREE.Color('#67645f')});
    }

    // The south stool looks back across the shaded tables towards the school.
    seats.push({
      position:new THREE.Vector3(x,1.19,z+.96),yaw:.50+i*.058,pitch:-.024,
      keepsakePosition:new THREE.Vector3(x-.365-.044*i,.773,z-.13+.038*i),
      label:'在树下的石凳上坐一会儿',caption:'树荫下，晚一点回家也没关系',
    });
    for(const [a,b,r] of [[.01,.72,.151],[.693,.771,.619],[.02,.12,.235]])rod([x,a,z],[x,b,z],r,stone,22);
    for(let j=0;j<4;j++){
      const xx=x+Math.cos(j*Math.PI/2)*.96,zz=z+Math.sin(j*Math.PI/2)*.96;
      rod([xx,0,zz],[xx,.415,zz],.181,stone,12);rod([xx,.395,zz],[xx,.461,zz],.211,stone,16);shade(xx,zz,.85,.85);
    }
    shade(x,z,2.8,3.1);block(x,z,2.28,2.28);
  }

  // The black double step, red granite panels and white footstone follow the
  // teacher photograph. The bronze itself is an original Blender mesh.
  const [sx,sz]=statue;
  shade(sx,sz,6.1,5.8);box(sx,.118,sz,3.38,.236,2.98,slate);box(sx,.338,sz,2.68,.22,2.42,slate);
  box(sx,.452,sz,2.73,.034,2.47,'#645554');block(sx,sz,3.38,2.98);
  for(let j=0;j<3;j++)for(const s of [-1,1])box(sx+s*.316,.782+j*.636,sz,.628,.631,1.25,rust);
  box(sx,2.468,sz,.92,.196,.83,stone);
  face(sx-.092,1.458,sz+.633,.24,1.09,letters('徐特立',.24,1.09,'#edc77a',true));
  face(sx+.102,1.49,sz+.636,.124,1.31,letters('稻田中学第七任校长',.124,1.31,'#eec47d',true));
  const figure=new PLYLoader().parse(monumentData);figure.computeVertexNormals();
  const v=figure.attributes.position,n=figure.attributes.normal,colors=[];
  for(let i=0;i<v.count;i++){
    const light=.68+.19*n.getY(i)+.18*rand()+.09*Math.sin(v.getX(i)*57+v.getY(i)*21);
    colors.push(light,light,light*.93);
  }
  figure.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  cast(figure,bronze,sx,2.566,sz);

  const glazing=canvas(768,512,g=>{
    for(let i=0;i<6;i++){
      const x=(i%3)*256,y=Math.floor(i/3)*256;
      const gradient=g.createLinearGradient(x,y,x+6,y+256);
      gradient.addColorStop(0,'#182528');gradient.addColorStop(.26,['#475658','#4b6166','#485659'][i%3]);
      gradient.addColorStop(1,'#253132');g.fillStyle=gradient;g.fillRect(x,y,256,256);
      for(let a=0;a<2;a++){
        const stop=rand()*78+9;
        for(let j=0;j<stop;j++){
          g.fillStyle='rgba(221,211,182,'+(.3+.08*Math.sin(.42*j)+.02*rand())+')';
          g.fillRect(x+(a?255-j:j),y+9,1.2,231+rand()*8);
        }
      }
      g.fillStyle='#16212857';g.fillRect(x,y,256,14);
      for(let a=0;a<7;a++){g.fillStyle='#131b1c5f';g.fillRect(x+rand()*196,y+184+rand()*43,rand()*46,27);}
      if(i%2){g.fillStyle='#f5f0da28';g.fillRect(x+128,y,65,253);}
      if(i===4||i===2){g.fillStyle='#0f1718';g.fillRect(x+64,y+55,64,202);}
      for(let a=0;a<5;a++){
        g.fillStyle='#bbbeb7';g.fillRect(x+Math.min(a*64,252),y,a%2?3:5,256);
        if(a%2===0){g.fillRect(x,y+Math.min(a*127,251),256,5);}
      }
      g.fillRect(x,y+55,256,4);
      if(i===0||i===3){
        g.fillStyle='#b6b7adcc';for(let a=0;a<15;a++)g.fillRect(x+a*17,y,1.3,256);
        for(let a=0;a<10;a++)g.fillRect(x,y+26*a,256,1.4);
      }
    }
  });
  const notices=passageNotices();
  const windowMat=new THREE.MeshStandardMaterial({map:glazing,roughness:.285,metalness:.13,envMapIntensity:1.33});
  function sash(x:number,y:number,z:number,w:number,h:number,yaw:number,security=false){
    // Street-facing bars on the ground floor are modelled in front of the
    // glazing. Avoid superimposing another painted grille over the real one.
    const id=security?(yaw===0?(Math.floor(x)%3?1:5):3):Math.floor(rand()*6);
    const o=face(x,y,z,w,h,windowMat,yaw),uv=o.geometry.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(id%3+.004+.992*uv.getX(i))/3,(1-Math.floor(id/3)+.004+.992*uv.getY(i))/2);
  }
  // The lower storey is split around an open, two-bay passage. In the
  // frontal school photograph daylight and the next court are visible through it.
  const {x:mx,z:mz,w:mw,d:md,passage:cx}=mainBlock;
  const west=mx-mw/2,east=mx+mw/2,front=mz+md/2,rear=mz-md/2;
  const deck=.93,level=3.48;
  box(mx,11.42,mz,mw,15.64,md,tile);
  box(mx,19.28,mz,mw+.28,.14,md+.13,'#d1cfc9');
  box(mx,19.345,mz,mw+.34,.05,md+.19,'#838985');
  for(const [start,end,count] of [[west,cx-3.62,12],[cx+3.62,east,6]]){
    const w=(end-start)/count;
    box((start+end)/2,1.8,mz,end-start,3.6,md,tile);
    box((start+end)/2,1.51,front+.06,end-start,3.02,.23,'#747777');
    block((start+end)/2,mz+.42,end-start+.22,md+1.06);
    for(let i=0;i<=count;i++){
      const x=start+i*w;
      box(x,9.6,front+.40,.792,19.2,.995,tile);box(x,1.45,front+.46,.8,2.9,1.04,'#767977');
      box(x,2.93,front+.46,.82,.073,1.04,'#a9aaa2');
      if(i===count)break;
      const u=x+w*.5;
      for(let j=0;j<5;j++){
        const bottom=j*level+deck;
        box(u,bottom+1.036,front+.218,w-.76,2.11,.285,'#5c625e');
        sash(u,bottom+1.02,front+.371,w-.84,2.055,0,!j);
        // Closest sashes have a projecting channel and an inset metal grille.
        // The additional depth is visible from the shaded walk, along the wall.
        if(j<2){
          for(const d of [-1,1]){
            box(u+d*(w-.83)/2,bottom+1.025,front+.445,.055,2.114,.174,'#a8aaa0');
            box(u,bottom+1.025+d*1.016,front+.423,w-.81,.054,.142,'#939789');
          }
          box(u,bottom+1.027,front+.405,.038,2.061,.064,'#abaeaa');
          if(!j){
            for(const h of [.17,1.11,1.958])box(u,bottom+h,front+.556,w-.825,.023,.038,'#a4aaa1');
            for(let k=-6;k<=6;k++)box(u+k*(w-.88)/14,bottom+1.045,front+.558,.012,2.026,.022,'#9c9f99');
          }
        }
        box(u,bottom-.055,front+.56,w-.76,.115,.8,'#b5b3a9');
        box(u,bottom+2.137,front+.49,w-.775,.089,.759,'#a39b91');
        box(u,bottom+2.47,front+.39,w-.782,.66,.587,'#8e8781');
        for(let k=0;k<6;k++)box(u,bottom+2.206+k*.106,front+.73,w-.763,.056,.147,'#d7c8ba');
        for(const s of [-.44,0,.44])box(u+s*(w-.78),bottom+2.454,front+.806,.044,.61,.05,pale);
        box(u,bottom+3.033,front+.51,w-.76,.473,.68,tile);
      }
    }
    box((start+end)/2,18.2,front+.38,end-start,2.05,1.01,tile);
  }
  // Corrugated blue sheets sit just behind the original white parapet.
  for(const side of [-1,1]){
    const pitch=side*.075;
    const panel=cast(new THREE.BoxGeometry(mw-.26,.082,md*.501),material('#679ab3'),mx,19.687,mz+side*md*.25);
    panel.rotation.x=pitch;
    for(let i=0;i<123;i++){
      scratch.position.set(west+.36+i*.535,19.74,mz+side*md*.25);
      scratch.rotation.set(pitch,0,0);scratch.scale.set(.038,.043,md*.5);scratch.updateMatrix();
      batch.push({matrix:scratch.matrix.clone(),color:new THREE.Color('#83b4c7')});
    }
  }
  box(mx,20.006,mz,mw-.19,.079,.18,'#6a9db3');
  const motto='千教万教教人求真　千学万学学做真人';
  face(-10.65,18.16,front+.975,22.55,1.07,letters(motto,22.55,1.07,'#d39e4f'));
  face(2.14,18.05,front+.975,2.31,.648,letters('陶行知',2.31,.648,'#c5974e'));
  // Stepped parapet on the right of the blue-glass bay.
  box(east-5.54,18.945,front+.723,9.06,2.248,.85,tile);
  box(east-5.54,20.099,front+.713,9.133,.074,.944,'#d2cfc6');
  box(east-5.54,17.811,front+.911,9.086,.082,.588,'#86837a');
  face(east-5.54,18.953,front+1.17,7.693,1.183,letters('天问楼',7.693,1.183,'#d8a54f'));
  // Raised lettering sits on individual support struts above the parapet.
  const maxim='一切为了学生的终极发展　把简单做到极致';
  face(-9.23,19.986,front+0.75,23.51,1.17,letters(maxim,23.51,1.17,'#a6313b'));
  for(let i=0;i<maxim.length;i++){
    if(maxim[i]==='　')continue;
    const x=-9.23+23.51*((i+.5)/maxim.length-.5);
    for(const side of [-1,1]){
      box(x+side*.28,19.847,front+0.63,.026,1.1,.029,'#615b55');
      rod([x+side*.28,19.34,front-.19],[x+side*.28,20.12,front+0.63],.016,'#77736d',5);
    }
  }
  // Leave the crosswalk behind the stands clear for the western route.
  const artworks=forecourtExhibits();
  for(let j=0;j<4;j++){
    const x=-8.02+j*2.69,z=-63.55;
    const tilt=-.292;
    const display=face(x,1.112,z+.069,2.36,1.16,artworks),uv=display.geometry.attributes.uv;
    display.rotation.x=tilt;
    for(let k=0;k<4;k++)uv.setXY(k,(j%2+.004+.992*uv.getX(k))/2,
      (1-Math.floor(j/2)+.004+.992*uv.getY(k))/2);
    cast(new THREE.BoxGeometry(2.44,1.239,.075),material('#a8aaa1'),x,1.09,z).rotation.x=tilt;
    for(const side of [-1,1]){
      const xx=x+side*.932;
      rod([xx,.04,z-.258],[xx,1.62,z-.213],.023,'#9b9c93');
      rod([xx,.04,z+.276],[xx,1.5,z-.156],.025,'#b3b8ac');
      box(xx,.036,z,.145,.07,.647,'#656866');
      box(x,1.12+side*.573,z+.073-side*.172,2.448,.025,.035,'#c3c5b6');
    }
    block(x,z,2.43,.62);shade(x,z,3.34,1.7);
  }
  const posts:Point[]=[];
  for(let i=0;i<=8;i++){
    const a=(i-4)/4,xx=cx+a*3.62,zz=front+1.84-.96*Math.pow(a,4);
    posts.push([xx,0,zz]);box(xx,11.462,zz,.067,15.64,.103,'#233948');
    if(!i)continue;
    const [oldX,,oldZ]=posts[i-1],yaw=-Math.atan2(zz-oldZ,xx-oldX),w=Math.hypot(xx-oldX,zz-oldZ);
    const x=(oldX+xx)/2,z=(oldZ+zz)/2;
    const plane=face(x,11.462,z,w+.01,15.64,panes,yaw),uv=plane.geometry.attributes.uv;
    for(let j=0;j<4;j++)uv.setX(j,((i-1)+uv.getX(j))/8);
    for(let j=0;j<=13;j++)box(x,3.642+j*15.64/13,z,w+.03,.056,.094,'#263d4d',yaw);
    box(x,19.32,z,w+.01,.095,.2,'#734e46',yaw);
  }
  for(const s of [-1,1])box(cx+s*3.62,11.46,front+0.45,.17,15.65,1.01,'#294351');
  face(cx,13.59,front+1.99,2.21,9.6,letters('稻田中学',2.21,9.6,'#ffd475',true));
  // Tiled soffit, notice cases and daylight at the far end of the passage.
  box(cx,3.654,front+2.35,7.74,1.031,4.75,'#726e65');
  box(cx,3.1,front+2.35,7.79,.095,4.8,'#d6cfbe');
  box(cx,4.21,front+2.35,7.82,.09,4.84,'#8e887b');
  box(cx,.003,mz,7.25,.012,md,stone);
  // Thin brass divider strips in the poured terrazzo, square bays and a
  // darker border over the old skirting. The surface stays flush with the yard.
  const band='#757770',grout='#908878';
  for(const s of [-1,1]){
    box(cx+s*3.26,.010,mz,.385,.004,md,band);
    for(const x of [3.02,3.39])box(cx+s*x,.011,mz,.027,.004,md,'#b2a682');
    for(const x of [1,2])box(cx+s*x,.010,mz,.012,.004,md,grout);
    box(cx+s*3.45,.082,mz,.055,.164,md,'#525959');
    box(cx+s*3.45,.855,mz,.051,.035,md,'#b7b196');
  }
  box(cx,.01,mz,.014,.004,md,grout);
  for(let i=0;i<=15;i++)box(cx,.010,mz+md*(i/15-.5),6.04,.004,i===0||i===15?.078:.012,grout);
  for(const z of [front+.15,rear-.15]){
    box(cx,.009,z,6.32,.005,.216,band);
    for(const d of [-.078,-.039,0,.039,.078])box(cx,.012,z+d,6.26,.003,.012,'#565a55');
  }
  for(let i=0;i<=6;i++)box(cx+(i-3)*1.11,3.049,front+2.35,.014,.009,4.62,'#9c9584');
  for(let i=0;i<4;i++)box(cx,3.049,front+.54+i*1.22,7.69,.009,.014,'#9c9584');
  for(const s of [-1,1]){
    box(cx+s*1.69,3.027,front+2.41,1.41,.046,.402,'#83877f');
    box(cx+s*1.69,2.998,front+2.41,1.313,.019,.324,'#efe8d1');
  }
  for(const s of [-1,1]){
    box(cx+s*3.21,1.53,front+3.8,.45,3.06,.48,tile);block(cx+s*3.21,front+3.8,.48,.5);
    box(cx+s*3.21,.27,front+3.8,.51,.54,.54,'#6e706c');
    box(cx+s*3.21,2.95,front+3.8,.56,.19,.53,'#c7c0ae');
    box(cx+s*3.55,.43,mz,.18,.86,md,'#72766f');
    box(cx+s*3.55,.89,mz,.18,.06,md,'#9d9181');
    for(let j=0;j<3;j++){
      const z=mz+4.8-j*4.8;
      const panel=j+(s===1?3:0);
      box(cx+s*3.56,1.91,z,.14,1.61,3.81,'#4f6561');
      const display=face(cx+s*3.483,1.91,z,3.696,1.49,notices,-s*Math.PI/2);
      const uv=display.geometry.attributes.uv;
      for(let k=0;k<4;k++)uv.setXY(k,(panel%2+.003+.994*uv.getX(k))/2,
        1-(Math.floor(panel/2)+.006+.988*(1-uv.getY(k)))/3);
      for(const dir of [-1,1]){
        box(cx+s*3.461,1.91+dir*.764,z,.071,.053,3.8,'#bcb7a5');
        box(cx+s*3.461,1.91,z+dir*1.87,.071,1.51,.052,'#bcb7a5');
        for(const dz of [-1.38,1.38])box(cx+s*3.438,1.91+dir*.784,z+dz,.09,.058,.109,'#898577');
      }
      box(cx+s*3.453,1.063,z,.114,.082,3.88,'#6c786f');
    }
  }
  for(let j=0;j<4;j++){
    const z=front-1.85-3.7*j;
    box(cx,3.47,z,7.25,.26,.39,'#adaba1');
    box(cx,1.665,z,.39,3.33,.41,tile);block(cx,z,.41,.43);
    box(cx,.218,z,.46,.42,.48,'#666863');
    box(cx,.447,z,.472,.044,.491,'#aaa594');
    box(cx,.066,z,.474,.104,.493,'#4e514f');
    box(cx,3.237,z,.485,.206,.461,'#c5bca9');
    box(cx,3.135,z,.457,.039,.441,'#847e73');
    shade(cx,z,1.92,1.73,.018);
    for(const s of [-1,1]){
      box(cx+s*1.84,3.32,z,1.24,.15,.18,'#989a94');
      box(cx+s*1.84,3.24,z,1.15,.036,.119,'#fffadd');
    }
  }
  // The first pier carries a school clock, fixed to the room's 17:46.
  const clock=canvas(256,256,g=>{
    g.translate(128,128);g.fillStyle='#eee9d6';g.fillRect(-128,-128,256,256);
    g.fillStyle='#272d30';g.textAlign='center';g.textBaseline='middle';g.font='bold 24px sans-serif';
    for(let i=0;i<60;i++){
      const a=i*tau/60;g.save();g.rotate(a);
      g.fillRect(i%5?-1:-2,-122,i%5?2:4,i%5?6:12);g.restore();
      if(i%5===0)g.fillText(String(i/5||12),89*Math.sin(a),-89*Math.cos(a));
    }
    for(const [f,w,l] of [[(5+46/60)/12,9,61],[46/60,6,100]]){
      g.save();g.rotate(f*tau);g.fillRect(-w/2,-l,w,l+13);g.restore();
    }
    g.fillStyle='#983627';g.beginPath();g.arc(0,0,7,0,tau);g.fill();
  });
  rod([cx,2.55,front-1.653],[cx,2.55,front-1.587],.184,slate,36);
  cast(new THREE.CircleGeometry(.167,36),new THREE.MeshStandardMaterial({map:clock}),cx,2.55,front-1.585,false);
  face(cx,3.658,front+4.739,7.39,.846,letters('热烈欢迎同学们返校学习',7.39,.846,'#ff4d30',false,'#251b1b'));
  shade(cx,front+1.85,12.6,8.39);shade(cx,mz,11.5,md*1.48,.022);
  for(let i=0;i<5;i++){
    const y=1.9+i*level;
    for(let j=0;j<20;j++){
      const x=west+1.65+j*3.3;
      if(i===0&&Math.abs(x-cx)<5)continue;
      sash(x,y,rear-.04,2.54,2.14,Math.PI,i===0);
      if(i<2){
        for(const s of [-1,1])box(x+s*1.268,y,rear-.078,.068,2.17,.15,'#a8a89c');
        box(x,y+1.087,rear-.092,2.66,.079,.21,'#9e9d91');
        box(x,y,rear-.074,.044,2.11,.093,'#b6b6aa');
      }
      box(x,y-1.12,rear-.11,2.69,.083,.32,'#aaa59c');
    }
    for(const s of [-1,1])for(let j=0;j<4;j++){
      const z=mz+5.28-3.52*j;
      sash(mx+s*(mw/2+.028),y,z,2.08,2.028,s*Math.PI/2,i===0);
      box(mx+s*(mw/2+.11),y-1.05,z,.345,.096,2.23,'#aca69b');
    }
    box(mx,y+1.76,rear-.1,mw+.4,.175,.42,pale);
  }
  // The alumni view towards Tianwen shows barred windows, small outdoor
  // condensers and a long pipe below the second floor on the garden side.
  const cooler=canvas(256,184,g=>{
    g.fillStyle='#cfcfc1';g.fillRect(0,0,256,184);g.fillStyle='#545a56';
    g.beginPath();g.arc(94,92,79,0,tau);g.fill();
    g.strokeStyle='#a8aaa1';g.lineWidth=3;
    for(let rad=11;rad<80;rad+=5){g.beginPath();g.arc(94,92,rad,0,tau);g.stroke();}
    for(let i=0;i<8;i++){
      g.beginPath();g.moveTo(94,92);g.lineTo(94+79*Math.sin(i*tau/8),92+79*Math.cos(i*tau/8));g.stroke();
    }
    g.fillStyle='#aaaea5';g.fillRect(187,7,2,170);g.fillRect(201,120,40,36);
    g.fillStyle='#5e7883';g.fillRect(198,21,51,13);
  });
  const blower=new THREE.MeshStandardMaterial({map:cooler,roughness:.76});
  box(-5.47,3.169,rear-.392,17.36,.065,.078,'#959991');
  for(let i=0;i<8;i++){
    const x=west+1.65+(i+6)*3.3;
    if(x>2.6&&x<11.55)continue;
    for(let j=0;j<2;j++){
      const y=1.9+j*level;
      for(let a=-6;a<=6;a++)box(x+.186*a,y,rear-.172,.017,2.036,.02,'#878c8a');
      for(const h of [-.81,.096,.813])box(x,y+h,rear-.176,2.533,.022,.025,'#939b97');
      if((i+j*2)%4===1)continue;
      const u=x+(j?.3:1.557),v=j?y-1.439:y-.32;
      box(u,v,rear-.359,.836,.594,.395,'#bcbeb7');
      face(u,v,rear-.564,.811,.574,blower,Math.PI);
      for(const a of [-.32,.32]){
        box(u+a,v-.323,rear-.34,.048,.045,.567,'#525e5c');
        rod([u+a,v-.351,rear-.522],[u+a,v-.619,rear-.056],.019,'#707572',5);
      }
      const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(u-.389,v,rear-.355),new THREE.Vector3(u-.549,v-.076,rear-.245),
        new THREE.Vector3(u-.726,v+.26,rear-.193),new THREE.Vector3(u-.69,v+.974,rear-.02)]);
      cast(new THREE.TubeGeometry(curve,10,.024,5,false),material('#c1bba4'),0,0,0);
    }
  }
  // Route rainwater down solid piers rather than in front of the glazing.
  for(const x of [west+.2,west+13.2,west+23.1,west+33,cx+3.71,west+56.1,east-.21]){
    rod([x,.22,rear-.31],[x,19.38,rear-.31],.08,'#b6b1a8');
    rod([x,.22,rear-.31],[x,.09,rear-.51],.08,'#b6b1a8');
    box(x,.01,rear-.52,.29,.018,.37,'#61645e');
    for(let i=-2;i<=2;i++)box(x+i*.049,.021,rear-.52,.017,.008,.34,'#9e9c93');
    for(let j=0;j<6;j++){
      const y=.59+j*level;
      box(x,y,rear-.176,.064,.046,.3,'#79776c');
      box(x,y,rear-.31,.17,.064,.172,'#89877c');
    }
  }
  buildGrounds(group,surfaces,details,blocks);
  buildWisteria(group,blocks);
  // Four courts within the track, with a separate east-west court by the east gate.
  const courtMat=new THREE.MeshStandardMaterial({map:pattern(rand,'court'),color:'#c05849',roughness:.94});
  const floorMat=new THREE.MeshStandardMaterial({map:courtMat.map,color:'#558d74',roughness:.88});
  const line='#d9d7c8',net='#dfd7bf';
  // A ball left behind at the sideline. The panels and channels follow the sphere.
  const pebble=canvas(512,256,g=>{
    g.fillStyle='#b64d24';g.fillRect(0,0,512,256);
    for(let i=0;i<14000;i++){g.fillStyle=i%2?'#ffc98747':'#3113114a';g.fillRect(rand()*512,rand()*256,1.6,1.5);}
    g.strokeStyle='#211813';g.lineWidth=4;
    for(let j=0;j<=4;j++){g.beginPath();g.moveTo(j*128,0);g.lineTo(j*128,256);g.stroke();}
    g.fillStyle=g.strokeStyle;g.fillRect(0,126,512,4);
    for(const s of [-1,1]){
      g.beginPath();for(let x=0;x<=512;x++)g.lineTo(x,128+s*(43+15*Math.cos(x*tau/256)));
      g.stroke();
    }
  });
  const ballMaterial=new THREE.MeshStandardMaterial({map:pebble,bumpMap:pebble,bumpScale:.009,roughness:.84});
  const ball=cast(new THREE.SphereGeometry(.12,30,22),ballMaterial,51.17,.178,-132.56);
  ball.rotation.set(.66,-.21,-.54);shade(51.17,-132.56,.49,.36,.061);
  const glassBoard=new THREE.MeshStandardMaterial({color:'#abc4bf',transparent:true,opacity:.21,
    roughness:.23,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  const pad=new THREE.MeshStandardMaterial({map:courtMat.map,color:'#bc5746',roughness:.96});
  const eastFloor=new THREE.MeshStandardMaterial({map:courtMat.map,color:'#d37960',roughness:.94});
  for(const m of [floorMat,courtMat,pad,eastFloor,glassBoard])m.userData.preserveShading=true;
  const enamel='#70a98c',capGreen='#98bea5',boardWhite='#e6e6db';
  box(34,.014,track.z,71.98,.032,33.22,pad);
  for(const [x,cz] of [...courts,eastCourt]){
    // Reuse the same court construction in its own local frame, including
    // the hoop colliders, when playing across the smaller east yard.
    if(x===eastCourt[0]){
      pivotX=x;pivotZ=cz;quarterTurn=true;
      box(x,.014,cz,17.07,.032,32.66,floorMat);
    }
    box(x,.036,cz,15.03,.021,28.02,quarterTurn?eastFloor:floorMat);
    if(quarterTurn)cast(new THREE.CircleGeometry(1.8,64).rotateX(-Math.PI/2),courtMat,x,.05,cz,false);
    for(const s of [-1,1]){
      box(x+s*7.5,.052,cz,.05,.01,28.05,line);
      box(x,.052,cz+s*14,15.05,.01,.05,line);
      box(x,.049,cz+s*11.1,4.88,.01,5.8,courtMat);
      for(const side of [-1,1]){
        box(x+side*2.44,.058,cz+s*11.1,.05,.013,5.8,line);
        box(x+side*6.57,.058,cz+s*13.15,.05,.012,1.7,line);
        for(const offset of [1.75,2.65,3.05,3.95,4.85])
          box(x+side*2.50,.058,cz+s*(14-offset),.105,.011,.05,line);
      }
      box(x,.058,cz+s*8.2,4.93,.012,.05,line);
      const ring=(r:number,z:number,arc:boolean)=>{
        const geo=new THREE.RingGeometry(r-.025,r+.025,64,1,arc&&s<0?Math.PI:0,arc?Math.PI:tau);
        cast(geo.rotateX(-Math.PI/2),material(line),x,.066,z,false).rotation.y=quarterTurn?Math.PI/2:0;
      };
      ring(1.8,cz+s*8.2,false);ring(6.57,cz+s*12.32,true);if(s===1)ring(1.8,cz,false);
      const z=cz+s*14.71,board=cz+s*12.79,basket=board-s*.34;
      // The photographed stand bends forward at the shoulder. Distances run
      // from the counterweight towards the rim, also on the rotated east court.
      const toward=(distance:number)=>z-s*distance;
      function beam(a:number,y0:number,b:number,y1:number,w:number,d:number,paint:string){
        const u=toward(a),v=toward(b),mid=(u+v)/2;
        const [px,pz]=quarterTurn?rotateCourt(x,mid):[x,mid];
        scratch.position.set(px,(y0+y1)/2,pz);
        scratch.rotation.set(Math.atan2(v-u,y1-y0),quarterTurn?Math.PI/2:0,0,'YXZ');
        scratch.scale.set(w,Math.hypot(v-u,y1-y0)+.044,d);scratch.updateMatrix();
        batch.push({matrix:scratch.matrix.clone(),color:new THREE.Color(paint)});
      }
      block(x,z,1.26,1.61);
      box(x,.112,z,1.18,.11,1.54,jade);
      box(x,.274,z,1.16,.26,1.51,enamel);
      box(x,.417,z,1.21,.041,1.55,capGreen);
      box(x,.471,toward(.42),.45,.077,.47,jade);
      beam(.42,.45,.31,2.79,.207,.235,enamel);
      beam(-.09,2.63,.91,3.115,.19,.175,enamel);
      beam(.90,3.115,1.92,3.115,.19,.174,enamel);
      box(x,2.79,toward(.31),.243,.114,.251,jade);
      box(x,3.098,board+s*.087,.47,.188,.147,jade);
      // Rear tension stays and the two triangles supporting the glass.
      for(const k of [-1,1]){
        box(x+k*.449,.445,toward(-.616),.082,.083,.133,jade);
        rod([x+k*.449,.45,toward(-.616)],[x+k*.067,2.65,toward(-.062)],.023,capGreen);
        rod([x+k*.065,3.168,toward(.90)],[x+k*.788,3.94,board+s*.036],.021,enamel);
        rod([x+k*.07,3.09,toward(.90)],[x+k*.788,3.063,board+s*.036],.019,enamel);
        box(x+k*.586,.232,toward(-.511),.018,.072,.232,jade);
        for(const y of [3.063,3.94])box(x+k*.788,y,board+s*.035,.105,.091,.057,capGreen);
      }
      cast(new THREE.PlaneGeometry(1.79,1.057),glassBoard,x,3.51,board,false).rotation.y=quarterTurn?Math.PI/2:0;
      for(const k of [-1,1]){
        box(x+k*.889,3.51,board,.042,1.087,.041,boardWhite);
        box(x+k*.282,3.317,board-s*.017,.041,.446,.014,boardWhite);
        box(x,3.51+k*.526,board,1.812,.042,.042,boardWhite);
        box(x,3.317+k*.202,board-s*.018,.602,.042,.014,boardWhite);
        rod([x+k*.09,3.017,board-s*.037],[x+k*.146,3.081,basket+s*.167],.013,'#b14f33');
      }
      box(x,2.962,board,1.81,.051,.072,jade);
      box(x,3.094,board-s*.129,.133,.067,.239,'#b14f33');
      cast(new THREE.TorusGeometry(.23,.017,6,28).rotateX(Math.PI/2),material('#bb452b'),x,3.1,basket);
      for(let i=0;i<10;i++)for(const k of [-1,1]){
        const a=i*tau/10;
        rod([x+.222*Math.cos(a),3.097,basket+.222*Math.sin(a)],[x+.131*Math.cos(a+.81*k),2.723,basket+.131*Math.sin(a+.81*k)],.006,net,4);
      }
      shade(x,z,2.23,2.18,.092);
    }
    box(x,.056,cz,15.05,.017,.05,line);
  }
  quarterTurn=false;
  const shell=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.76}),batch.length);
  batch.forEach(({matrix,color},i)=>{shell.setMatrixAt(i,matrix);shell.setColorAt(i,color);});
  shell.castShadow=shell.receiveShadow=true;shell.computeBoundingSphere();group.add(shell);
  return {blocks,seats};
}
