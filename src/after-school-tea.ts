import * as THREE from 'three';
import { batchStaticSurfaces } from './static-batching.ts';

type Ink = CanvasRenderingContext2D;
type Region = [number, number, number, number];
type Point = [number, number, number];
const TAU = Math.PI * 2;
const font = '"PingFang SC","Hiragino Sans GB","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

function print(g: Ink, text: string, x: number, y: number, size: number, color: string,
               width: number, weight = 700, align: CanvasTextAlign = 'center') {
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, x, y, width);
}

function circle(g: Ink, x: number, y: number, r: number, color: string) {
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = color; g.fill();
}

function logo(g: Ink, x: number, y: number, r: number, fg: string, bg: string) {
  g.save(); g.translate(x, y); g.scale(r/100, r/100);
  circle(g, 0, 0, 99, fg);
  circle(g, 0, -24, 40, bg); circle(g, 0, -24, 34, fg);
  g.fillStyle = bg;
  g.fillRect(-20,-39,40,20);
  for (const s of [-1,1]) {
    circle(g, 14*s,-9,5,bg);
    g.beginPath(); g.moveTo(15*s,4); g.lineTo(31*s,28);
    g.lineWidth=5; g.strokeStyle=bg; g.stroke();
  }
  print(g,'MTR',0,49,33,bg,133,900);
  g.restore();
}

function texture(size: number, draw: (g:Ink)=>void) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
  draw(canvas.getContext('2d')!);
  const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  return map;
}

// One atlas for the light box, fabric, wall menus, jar bands and ticket. Leave
// a gutter around each piece so an oblique look down the road keeps clean edges.
const cards = {
  sign:[4,4,1440,510], side:[1452,4,590,510], canopy:[4,522,1440,336],
  trim:[4,866,1440,98], poster:[1452,522,590,820],
  menu:[4,973,1440,526], tiles:[1452,1350,590,688],
  ticket:[4,1508,480,532], seal:[492,1508,526,526], letter:[1028,1508,416,320],
  bands:[1028,1836,416,204],
} satisfies Record<string, Region>;

function paintShop(rand: ()=>number) {
  return texture(2048,g=>{
    const patch=(bounds:Region, paint:(w:number,h:number)=>void)=>{
      const [x,y,w,h]=bounds;
      g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();paint(w,h);g.restore();
    };
    function age(w:number,h:number,count:number) {
      for(let i=0;i<count;i++){
        g.fillStyle=rand()>.44?'rgba(249,223,175,.085)':'rgba(45,27,17,.11)';
        g.fillRect(rand()*w,rand()*h,rand()*2+.4,rand()*4+.6);
      }
      const vignette=g.createLinearGradient(0,0,0,h);
      vignette.addColorStop(0,'#1e0c0042'); vignette.addColorStop(.045,'#38160806');
      vignette.addColorStop(.85,'#00000000');vignette.addColorStop(1,'#210d0030');
      g.fillStyle=vignette; g.fillRect(0,0,w,h);
    }
    patch(cards.sign,(w,h)=>{
      const bg=g.createLinearGradient(0,0,w,h);
      bg.addColorStop(0,'#252329'); bg.addColorStop(.48,'#0c0c14'); bg.addColorStop(1,'#201f25');
      g.fillStyle=bg;g.fillRect(0,0,w,h);
      const white='#fffdf4';
      print(g,'G M T R',168,59,61,white,252,900);
      print(g,'H O N G   K O N G    •    M I L K   T E A     /     香 港 風 味',868,60,32,'#c8c5b8',1032,600);
      logo(g,182,285,143,white,'#292630');
      g.save();g.translate(351,255);g.scale(1.15,1);
      g.lineWidth=4;g.lineJoin='round';g.strokeStyle=white;
      for (let i=0;i<3;i++) {
        const id='地下鐵'[i],x=145+i*304;
        print(g,id,x,0,278,white,281,900);
        g.strokeText(id,x,0,281);
      }
      g.restore();
      print(g,'新 锐 的 港 式 饮 品 店',873,443,66,white,1003,800);
      age(w,h,4600);
    });
    patch(cards.side,(w,h)=>{
      g.fillStyle='#e7a52f';g.fillRect(0,0,w,h);
      logo(g,w/2,138,93,'#342118','#f7c24a');
      print(g,'地下鐵',w/2,310,122,'#2b1916',535,900);
      print(g,'港 式 饮 品',w/2,426,52,'#50251b',510);
      age(w,h,2000);
    });
    patch(cards.canopy,(w,h)=>{
      const shade=g.createLinearGradient(0,0,0,h);
      shade.addColorStop(0,'#661920');shade.addColorStop(.34,'#a82732');
      shade.addColorStop(.8,'#cc3640'); shade.addColorStop(1,'#871d2a');
      g.fillStyle=shade; g.fillRect(0,0,w,h);
      for(let i=0;i<w;i++){
        g.fillStyle=i%4===1?'#60121b15':'#ffefd105';g.fillRect(i,0,1,h);
      }
      for(const x of [6,w/3,2*w/3,w-10]){
        g.fillStyle='#65151f48';g.fillRect(x,0,6,h);
        g.fillStyle='#ffb79755';g.fillRect(x+6,0,2,h);
      }
      logo(g,440,182,85,'#fce8d8','#a32a2c');
      print(g,'地下鐵',763,177,141,'#ffedda',456,900);
      print(g,'港式饮品',1095,187,48,'#ffe4ca',186,700);
      age(w,h,5500);
    });
    patch(cards.trim,(w,h)=>{
      g.fillStyle='#ad2733';g.fillRect(0,0,w,h);
      print(g,'地 下 鐵     •     新 锐 的 港 式 饮 品 店',w/2,h/2,55,'#fff5de',1160,800);
      age(w,h,470);
    });
    patch(cards.poster,(w,h)=>{
      g.fillStyle='#ffe3a0';g.fillRect(0,0,w,h);
      g.fillStyle='#9c2524';g.fillRect(0,0,w,75);
      print(g,'地下鐵   /   夏 日 推 介',w/2,39,38,'#fff6d3',500);
      for(let i=0;i<24;i++){
        g.save();g.translate(300,535);g.rotate(i*TAU/24);
        g.beginPath();g.moveTo(0,0);g.lineTo(0,-300);g.lineTo(35,-302);
        g.fillStyle='#f6b64e88';g.fill();g.restore();
      }
      print(g,'双响炮',w/2,165,126,'#8f211a',506,900);
      print(g,'珍 珠   ×   椰 果',w/2,264,43,'#63311d',484,700);
      g.save();g.translate(301,539);g.rotate(.16);
      g.fillStyle='#cd453c';g.fillRect(26,-226,19,280);
      g.beginPath();g.moveTo(-112,-145);g.lineTo(107,-145);g.lineTo(79,162);
      g.lineTo(-78,162);g.closePath();g.fillStyle='#eb9331';g.fill();
      g.strokeStyle='#fffce6';g.lineWidth=7;g.stroke();
      g.fillStyle='#eee6c8';g.fillRect(-120,-151,238,16);
      for(let i=0;i<34;i++)circle(g,132*rand()-66,100+47*rand(),10,rand()>.36?'#462720':'#f5ebc8');
      logo(g,-1,-22,59,'#262022','#fff3e3');g.restore();
      print(g,'一 杯 好 茶    ·    两 种 滋 味',w/2,770,32,'#6d3020',530,700);
      age(w,h,3100);
    });
    patch(cards.menu,(w,h)=>{
      g.fillStyle='#fff1ce';g.fillRect(0,0,w,h);
      g.fillStyle='#351c17';g.fillRect(0,0,w,88);
      print(g,'地下鐵   /   港式饮品',44,44,49,'#fff9ed',510,800,'left');
      print(g,'饮 品 单     MENU',w-40,45,34,'#ffd799',406,700,'right');
      const columns=[
        ['招牌奶茶','原味奶茶','珍珠奶茶','椰果奶茶','丝袜奶茶','港式鸳鸯'],
        ['清凉果茶','双响炮','柠檬红茶','西柚绿茶','百香果茶','蜂蜜柚子'],
        ['冰沙系列','芒果冰沙','红豆冰沙','香芋冰沙','草莓冰沙','巧克力冰沙'],
        ['香浓特饮','红豆布丁','芋香奶绿','焦糖奶茶','冻柠七','阿华田'],
      ];
      columns.forEach((items,i)=>{
        const x=28+i*356;
        g.fillStyle='#ae4025';g.fillRect(x,104,320,61);
        print(g,items[0],x+160,137,37,'#ffefd5',298);
        items.slice(1).forEach((name,j)=>{
          const y=202+j*64;
          print(g,name,x+8,y,33,name==='双响炮'?'#b51d23':'#422f26',233,600,'left');
          print(g,String([4,5,5,6,6][j]+[0,1,1,0][i])+'.0',x+305,y,28,'#704126',68,600,'right');
          g.fillStyle='#b68c6650';g.fillRect(x,y+27,318,2);
        });
      });
      age(w,h,2800);
    });
    patch(cards.tiles,(w,h)=>{
      g.fillStyle='#544937';g.fillRect(0,0,w,h);
      const nx=12,ny=11;
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const x=i*w/nx,y=j*h/ny;
        const f=rand()*17;
        g.fillStyle=`rgb(${200+f},${193+f},${166+f})`;
        g.fillRect(x+1,y+1,w/nx-2,h/ny-2);
        g.fillStyle='#fdfbe479';g.fillRect(x+1,y+1,w/nx-2,1);
      }
      age(w,h,3900);
    });
    patch(cards.ticket,(w,h)=>{
      g.fillStyle='#fff8e8';g.fillRect(0,0,w,h);
      g.fillStyle='#30231f';g.fillRect(0,0,w,110);
      logo(g,58,54,43,'#fffadd','#30231f');
      print(g,'地下鐵',228,58,62,'#fff4da',210,900);
      print(g,'001',411,60,42,'#fff7ec',111);
      print(g,'双响炮',240,200,105,'#2a211d',420,800);
      g.fillStyle='#a7866f';g.fillRect(25,272,430,2);
      print(g,'珍珠   +   椰果',240,321,43,'#312924',404);
      for(let i=27;i<455;){
        const v=2+Math.floor(rand()*8);
        g.fillStyle='#382e29';g.fillRect(i,383,v,72);i+=v+3+rand()*5;
      }
      print(g,'砂 子 塘 路   ·   稻 田 店',240,493,32,'#42322c',419,600);
    });
    patch(cards.seal,(w,h)=>{
      g.fillStyle='#e9ba63';g.fillRect(0,0,w,h);
      circle(g,263,263,249,'#952929');circle(g,263,263,227,'#ffeecc');
      circle(g,263,263,216,'#d9892d');circle(g,263,263,210,'#fff4d6');
      logo(g,263,186,98,'#4a231c','#fff4d6');
      print(g,'地下鐵',263,343,77,'#4a231c',344,900);
      print(g,'H O N G   K O N G',263,409,24,'#ad4336',285);
      for(let i=0;i<26;i++){
        const a=i*TAU/26;circle(g,263+238*Math.cos(a),263+238*Math.sin(a),3.8,'#ffe9c8');
      }
    });
    patch(cards.letter,(w,h)=>{
      g.fillStyle='#ffefc7';g.fillRect(0,0,w,h);
      g.fillStyle='#ae8a6470';for(let i=49;i<307;i+=46)g.fillRect(0,i,w,1.3);
      g.fillStyle='#c354545e';g.fillRect(30,0,1.5,h);
      g.save();g.translate(204,216);g.rotate(-.07);
      g.font='700 60px "Kaiti SC",STKaiti,"Hiragino Sans GB",serif';g.fillStyle='#312b3d';g.textAlign='center';g.fillText('给你',-15,37);
      g.beginPath();g.moveTo(92,34);g.bezierCurveTo(42,8,69,-16,91,7);
      g.bezierCurveTo(105,-21,141,-2,92,34);g.fillStyle='#b33a37';g.fill();
      g.restore();age(w,h,1200);
    });
    patch(cards.bands,(w,h)=>{
      g.fillStyle='#fbebc8';g.fillRect(0,0,w,h);
      for(const [i,name] of ['红豆','珍珠','椰果','果糖'].entries()){
        g.fillStyle=['#853838','#523631','#2c6756','#c28833'][i];g.fillRect(0,51*i,w,49);
        print(g,name,w/2,51*i+26,39,'#fff5db',184);
      }
    });
  });
}

function section(g:THREE.BufferGeometry, [x,y,w,h]:Region) {
  const uv=g.getAttribute('uv');
  for(let i=0;i<uv.count;i++){
    uv.setXY(i,(x+1+uv.getX(i)*(w-2))/2048,1-(y+h-1-uv.getY(i)*(h-2))/2048);
  }
  return g;
}

function tint(g:THREE.BufferGeometry, color:string, bottom=1) {
  const p=g.getAttribute('position'), c=new THREE.Color(color);
  const cols=new Float32Array(3*p.count);
  if(bottom!==1)g.computeBoundingBox();
  const b=g.boundingBox, min=b?.min.y??0, height=b?Math.max(.00001,b.max.y-min):1;
  for(let i=0;i<p.count;i++){
    const s=bottom===1?1:bottom+(1-bottom)*(p.getY(i)-min)/height;
    cols[i*3]=c.r*s;cols[i*3+1]=c.g*s;cols[i*3+2]=c.b*s;
  }
  return g.setAttribute('color',new THREE.BufferAttribute(cols,3));
}

function piece(parent:THREE.Group,g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number) {
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);
  o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);
  return o;
}

/** The drink, slip and fan stay self-contained when the rest of the street is merged. */
function movable(group:THREE.Group) {
  batchStaticSurfaces(group);
  group.traverse(o=>{o.userData.dynamic=true;if(o instanceof THREE.Mesh)o.castShadow=false;});
}

function makeDrink(
  parent:THREE.Group, ink:THREE.MeshStandardMaterial, plastic:THREE.MeshStandardMaterial, rand:()=>number,
) {
  const cup=new THREE.Group();
  cup.name='双响炮 · 地下鐵';cup.position.set(-8.27,-.101,.192);parent.add(cup);
  const syrup=new THREE.MeshStandardMaterial({roughness:.29,vertexColors:true,emissive:'#481800',emissiveIntensity:.09});
  const gloss=new THREE.MeshStandardMaterial({transparent:true,opacity:.17,depthWrite:false,
    color:'#fffbec',roughness:.16,metalness:.05,emissive:'#dfebf1',emissiveIntensity:.16});
  gloss.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim = pow(1. - abs(dot(normal,normalize(vViewPosition))),2.);
      float strip = pow(max(0.,dot(normal,normalize(vec3(-.64,.09,.76)))),52.);
      diffuseColor.a = clamp(.085 + .44 * rim + .23 * strip, .08, .76);
      outgoingLight += vec3(.8,.9,1.) * (.15 + .55 * rim + .74 * strip);
      #include <opaque_fragment>`);
  };
  // Vary the profile so light catches the molded base, the lip and the lid.
  const shell=new THREE.LatheGeometry([
    [.001,.001],[.032,.001],[.035,.003],[.0355,.009],[.036,.017],[.048,.154],
    [.049,.157],[.049,.164],[.051,.166],[.050,.169],
  ].map(([x,y])=>new THREE.Vector2(x,y)),48);
  piece(cup,shell,gloss,0,0,0).renderOrder=3;
  const layer=(g:THREE.BufferGeometry,x:number,y:number,z:number,color:string,shade=1,m=syrup)=>
    piece(cup,tint(g,color,shade),m,x,y,z);
  layer(new THREE.CylinderGeometry(.0466,.0333,.151,48),0,.081,0,'#f3b849',.34);
  layer(new THREE.CylinderGeometry(.0466,.0466,.004,48),0,.157,0,'#ffe0a0',.84);
  for(let row=0;row<4;row++){
    const count=[18,18,15,11][row];
    for(let i=0;i<count;i++){
      const a=TAU*(i+.52*row+rand()*.12)/count,y=.010+row*.0088+.002*rand();
      const r=.0308+y*.083;
      if(rand()>.32){
        const pearl=.0049+rand()*.0008;
        layer(new THREE.SphereGeometry(pearl,8,5),r*Math.sin(a),y,r*Math.cos(a),rand()<.6?'#321915':'#522115',.35);
      }else{
        layer(new THREE.BoxGeometry(.0068,.008,.007),r*Math.sin(a),y,r*Math.cos(a),'#fff0c6',.65)
          .rotation.set(.25*rand(),a,.45*rand());
      }
    }
  }
  for(let i=0;i<24;i++){
    const a=rand()*TAU,y=.054+.092*rand(),r=.0331+y*.088;
    layer(new THREE.SphereGeometry(.0012,6,4),r*Math.sin(a),y,r*Math.cos(a),'#7d481a',.55).scale.y=1.25;
  }
  for(let i=0;i<11;i++){
    const a=i*TAU/11;
    layer(new THREE.BoxGeometry(.012,.013,.014),.038*Math.sin(a),.147+rand()*.004,.038*Math.cos(a),'#ffe4a6',.63)
      .rotation.set(.32,a,.55);
  }
  for(const [r,y,t] of [[.0345,.003,.0016],[.036,.017,.0008],[.049,.16,.0011],[.05,.167,.00165]]){
    layer(new THREE.TorusGeometry(r,t,6,44),0,y,0,'#e0dac7',.82,plastic).rotation.x=-Math.PI/2;
  }
  // Print curves with the actual plastic wall so the name can be read in-hand.
  const wrap=section(new THREE.CylinderGeometry(.0458,.0402,.064,24,1,true,-.728,1.456),cards.ticket);
  piece(cup,wrap,ink,0,.092,0);
  piece(cup,section(new THREE.CircleGeometry(.0505,48),cards.seal),ink,0,.1685,0).rotation.x=-Math.PI/2;
  const straw=new THREE.Group();straw.position.set(-.023,.168,.008);
  straw.rotation.z=.18;straw.rotation.x=-.095;cup.add(straw);
  piece(straw,tint(new THREE.CylinderGeometry(.0067,.0067,.077,18,1,true),'#bb3327'),plastic,0,.033,0);
  piece(straw,tint(new THREE.CylinderGeometry(.006,.006,.001,16),'#521f14'),plastic,0,.0701,0);
  piece(straw,tint(new THREE.TorusGeometry(.00635,.00047,5,20),'#ffd7ab'),plastic,0,.0715,0).rotation.x=-Math.PI/2;
  for(let i=0;i<5;i++){
    const angle=i*TAU/5;
    piece(straw,tint(new THREE.CylinderGeometry(.00678,.00678,.076,3,1,true,angle,.12),'#fff5e0'),plastic,0,.033,0);
  }
  movable(cup);
  return cup;
}

export function buildTeaShop(parent:THREE.Group) {
  let seed=201606;
  function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  const shop=new THREE.Group();
  shop.name='砂子塘路 · 地下鐵';shop.position.set(-7.7,-1.15,0);parent.add(shop);
  const atlas=paintShop(rand);
  const ink=new THREE.MeshStandardMaterial({map:atlas,roughness:.60,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.16});
  const boxLight=ink.clone();boxLight.emissiveIntensity=.63;boxLight.roughness=.51;
  const enamel=new THREE.MeshStandardMaterial({roughness:.71,vertexColors:true});
  const chrome=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.47});
  const plastic=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:.06});
  const light=new THREE.MeshBasicMaterial({vertexColors:true});
  const shade=new THREE.MeshBasicMaterial({
    map:texture(64,g=>{
      const s=g.createRadialGradient(32,32,2,32,32,32);
      s.addColorStop(0,'#230e05bf');s.addColorStop(.44,'#341f1163');s.addColorStop(1,'#24150900');
      g.fillStyle=s;g.fillRect(0,0,64,64);
    }),transparent:true,depthWrite:false,opacity:.66,
  });
  const wall=new THREE.MeshStandardMaterial({map:atlas,roughness:.59,color:'#9d9483'});
  for(const m of [ink,boxLight,enamel,chrome,plastic,wall])m.userData.preserveShading=true;
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,m:THREE.Material=enamel,bottom=1)=>
    piece(shop,tint(new THREE.BoxGeometry(w,h,d),color,bottom),m,x,y,z);
  function panel(region:Region,x:number,y:number,z:number,w:number,h:number,m:THREE.Material=ink,yaw=0){
    const p=piece(shop,section(new THREE.PlaneGeometry(w,h),region),m,x,y,z);
    p.rotation.y=yaw;p.castShadow=false;return p;
  }
  function shadow(x:number,y:number,z:number,w:number,d:number,base=shop){
    const p=piece(base,new THREE.PlaneGeometry(w,d),shade,x,y+.001,z);
    p.rotation.x=-Math.PI/2;p.receiveShadow=false;return p;
  }
  const cyl=(x:number,y:number,z:number,r:number,h:number,color:string,m:THREE.Material=chrome,top=r,segments=12)=>
    piece(shop,tint(new THREE.CylinderGeometry(top,r,h,segments),color,.7),m,x,y,z);
  function pipe(a:Point,b:Point,r:number,color:string,m:THREE.Material=chrome){
    const start=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(start);
    const c=cyl(0,0,0,r,d.length(),color,m,r,8);
    c.position.copy(start.addScaledVector(d,.5));c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return c;
  }

  // The ground floor sits at the bottom of the cut in the pavement. The service
  // window is on the left, the narrow doorway and walk-in queue are on the right.
  box(0,-.072,-2,3.6,.15,4,'#605748');
  panel(cards.tiles,0,.005,-2,3.58,3.99,wall).rotation.x=-Math.PI/2;
  box(0,1.96,-3.94,3.6,3.92,.12,'#6a5a43',enamel,.55);
  box(0,2.65,-2,3.6,.19,4,'#98866c',enamel,.75);
  box(0,3.39,-2,3.6,1.36,4,'#726252',enamel,.66);
  panel(cards.tiles,0,1.28,-3.874,3.4,2.55,wall);
  for(const s of [-1,1]){
    box(s*1.731,1.42,-2,.138,2.84,4,'#b29164',enamel,.44);
    panel(cards.tiles,s*1.658,1.27,-1.98,3.9,2.53,wall,-s*Math.PI/2);
    box(s*1.63,.068,-2,.05,.136,3.9,'#454338');
  }
  box(0,2.425,-.045,3.6,.55,.22,'#df8f22',enamel,.66);
  for(const [x,w] of [[-1.665,.27],[.119,.202],[1.635,.33]]){
    box(x,1.13,-.046,w,2.26,.25,'#e49926',enamel,.53);
    box(x,.073,-.043,w+.008,.146,.255,'#665237',chrome);
    box(x-w/2+.015,1.16,.083,.018,2.14,.009,'#f9c257',plastic);
  }
  for(const x of [.222,1.465])box(x,1.09,-.112,.032,2.18,.115,'#523a26',chrome);
  box(.846,2.142,.006,1.242,.058,.13,'#674327');
  box(.846,.014,-.026,1.235,.023,.204,'#b0ac98',chrome);
  for(let i=0;i<3;i++)box(.846,.027,-.086+i*.062,1.23,.003,.011,'#615744',chrome);
  box(.836,.012,-.57,.99,.012,.63,'#72372a',enamel);
  for(let i=0;i<26;i++)box(.36+i*.038,.020,-.57,.009,.004,.593,'#9e6353');
  // Front lightbox, projecting end cap, narrow metal flashing and seam.
  box(0,3.37,.231,3.57,1.36,.60,'#3a3027',chrome);
  panel(cards.sign,0,3.374,.539,3.514,1.296,boxLight);
  for(const s of [-1,1]){
    panel(cards.side,s*1.79,3.37,.232,.587,1.308,ink,s*Math.PI/2);
    box(s*1.767,3.37,.54,.037,1.338,.035,'#615341',chrome);
  }
  for(const y of [2.71,4.043])box(0,y,.252,3.59,.049,.65,'#817663',chrome);
  for(let i=0;i<8;i++){
    for(const y of [2.719,4.041])cyl(-1.69+i*.484,y,.582,.009,.009,'#cac6b7',chrome,.009,6).rotation.x=Math.PI/2;
  }

  // Sag between the canvas ribs, raised piping and a separate hanging valance.
  const fabric=new THREE.PlaneGeometry(3.635,1,52,6);
  const pos=fabric.getAttribute('position'),uv=fabric.getAttribute('uv');
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),v=uv.getY(i);
    pos.setY(i,2.196+v*.42-.029*Math.sin(u*Math.PI*4)**2*(.55+.45*Math.sin(Math.PI*v)));
    pos.setZ(i,.126+(1-v)*1.036);
  }
  fabric.computeVertexNormals();
  const canvasMat=ink.clone();canvasMat.side=THREE.DoubleSide;canvasMat.emissiveIntensity=.073;
  piece(shop,section(fabric,cards.canopy),canvasMat,0,0,0);
  panel(cards.trim,0,2.098,1.162,3.623,.195,canvasMat);
  pipe([-1.82,2.195,1.14],[1.82,2.195,1.14],.028,'#862d28');
  pipe([-1.82,2.007,1.16],[1.82,2.007,1.16],.009,'#6c2724');
  for(const x of [-1.79,-.9,0,.9,1.79]){
    pipe([x,2.565,.1],[x,2.162,1.137],.013,'#833634');
    if(Math.abs(x)>1.7){
      pipe([x,1.781,.063],[x,2.169,1.128],.019,'#a79983');
      pipe([x,1.75,.065],[x,2.54,.065],.018,'#8d7962');
    }
  }

  // Order hatch, inset tracks and a polished worktop with a worn laminate edge.
  box(-.741,.509,-.163,1.889,1.018,.549,'#ce7517',enamel,.53);
  for(let i=0;i<8;i++)box(-1.492+i*.206,.473,.118,.011,.87,.012,'#a0611d');
  box(-.755,.952,.113,1.794,.121,.079,'#8d4516',enamel,.6);
  box(-.725,1.001,-.046,1.887,.072,.769,'#835236',enamel,.4);
  box(-.725,1.036,-.046,1.892,.018,.777,'#c8b5a0',plastic);
  box(-.725,1.024,.343,1.883,.014,.011,'#cfb282',chrome);
  box(-.756,2.084,.022,1.555,.12,.212,'#52321c');
  for(const x of [-1.50,.006])box(x,1.535,.016,.039,.98,.112,'#9e8059',chrome);
  for(const y of [1.061,2.017])box(-.746,y,.024,1.51,.031,.089,'#a3997e',chrome);
  box(-.75,1.988,.088,1.205,.028,.027,'#fff3d2',light);
  box(-1.264,.506,.135,.483,.711,.022,'#735333');
  panel(cards.poster,-1.264,.506,.148,.455,.681);
  panel(cards.poster,1.644,1.135,.084,.257,.353);
  // A secondary price card facing inwards for anyone walking past the door.
  panel(cards.menu,1.651,1.57,-1.16,1.35,.49,ink,-Math.PI/2);
  box(-.645,.476,-1.146,1.718,.943,1.458,'#764220',enamel,.5);
  box(-.645,.957,-1.146,1.73,.043,1.47,'#afa38e',chrome);
  box(.202,.50,-1.107,.033,.878,1.257,'#965324');
  for(let i=0;i<3;i++)box(.224,.50,-1.658+.52*i,.012,.83,.019,'#693d25');
  box(0,.49,-2.317,3.33,.974,.634,'#67412b',enamel,.38);
  box(0,.976,-2.326,3.336,.048,.661,'#bdae99',chrome);
  for(let i=0;i<5;i++)box(-1.30+.65*i,.505,-1.99,.624,.82,.023,'#834e32',enamel,.70);
  for(let i=0;i<5;i++)box(-1.30+.65*i,.834,-1.968,.166,.022,.033,'#b9a88e',chrome);
  box(-.136,.472,-3.58,2.965,.926,.539,'#625846',enamel,.56);
  box(-.138,.941,-3.57,2.992,.048,.577,'#918f82',chrome);
  box(-.291,1.897,-3.778,2.539,1.026,.135,'#362d28',enamel);
  panel(cards.menu,-.291,1.897,-3.704,2.474,.945,boxLight);
  box(-.291,1.408,-3.695,2.525,.028,.065,'#86634d',chrome);

  const lamp=new THREE.PointLight(0xffd598,3.4,3.35,1.7);
  lamp.position.set(-.57,1.88,-.266);shop.add(lamp);
  const workLight=new THREE.PointLight(0xffecc9,2.46,3.12,1.82);
  workLight.position.set(.05,2.32,-2.55);shop.add(workLight);
  for(const z of [-.91,-2.96]){
    box(.02,2.508,z,1.35,.069,.23,'#938982',chrome);
    for(const i of [-1,1])pipe([-.59,2.456,z+i*.046],[.59,2.456,z+i*.046],.019,'#fff5df',light);
  }

  // Scuffed upright chiller with a recessed door, metal shelves and bottled drinks.
  box(1.301,1.076,-3.538,.623,2.142,.662,'#b8b8aa',enamel,.66);
  box(1.301,1.171,-3.196,.566,1.57,.037,'#494e46');
  box(1.301,2.037,-3.187,.565,.149,.021,'#c34b31');
  for(let i=0;i<6;i++)box(1.30,.115+i*.034,-3.199,.472,.013,.021,'#534e42');
  for(let j=0;j<5;j++){
    const y=.428+.294*j;
    box(1.30,y,-3.102,.528,.018,.212,'#cacdbf',chrome);
    for(let i=0;i<5;i++){
      const x=1.108+i*.095;
      cyl(x,y+.097,-3.119,.036,.171,['#742721','#dc8d35','#73915d','#f4e2ca','#834328'][j],plastic);
      cyl(x,y+.19,-3.119,.036,.021,'#b5b198',plastic,.017);
      cyl(x,y+.214,-3.119,.018,.032,'#da4936',plastic);
      cyl(x,y+.106,-3.119,.037,.055,'#ffedc0',enamel);
    }
  }
  const glass=new THREE.MeshStandardMaterial({color:'#cfe5e0',roughness:.14,opacity:.23,transparent:true,depthWrite:false});
  box(1.301,1.171,-2.988,.548,1.546,.009,'#fffddb',glass);
  for(const x of [1.037,1.565])box(x,1.161,-2.972,.031,1.576,.038,'#aba394',chrome);
  box(1.078,1.196,-2.935,.024,.396,.037,'#e6d9c2',chrome);

  function band(x:number,y:number,z:number,r:number,id:number) {
    const g=section(new THREE.CylinderGeometry(r,r,.063,12,1,true,-1.29,2.58),
      [cards.bands[0]+130,cards.bands[1]+51*(id%4),154,51]);
    piece(shop,g,ink,x,y,z).castShadow=false;
  }
  for(let i=0;i<4;i++){
    const x=-1.33+.242*i;
    cyl(x,1.113,-2.281,.094,.211,['#9e4529','#432a20','#f3dab7','#da9841'][i],plastic);
    band(x,1.109,-2.281,.0955,i);
    cyl(x,1.231,-2.281,.098,.026,'#ceb990');
    cyl(x,1.25,-2.281,.026,.018,'#bca37a');
    shadow(x,1.001,-2.28,.36,.29);
  }
  for(let i=0;i<8;i++){
    const x=-1.337+i*.186;
    cyl(x,1.123,-3.52,.061,.298,['#a93d21','#795035','#8b8d34','#e29228'][i%4],plastic);
    cyl(x,1.294,-3.52,.061,.044,'#ad8252',plastic,.027);
    cyl(x,1.343,-3.52,.026,.068,'#d8c7ad',plastic);
    box(x+.025,1.383,-3.506,.088,.018,.035,'#f7ecd8',plastic);
    band(x,1.155,-3.52,.0625,i);
  }

  // Double stainless tea urns, short spigots and a film sealer with two feed rolls.
  for(let i=0;i<2;i++){
    const x=.32+.366*i;
    cyl(x,1.23,-3.49,.159,.474,'#aba899');
    for(const y of [1.027,1.452])cyl(x,y,-3.49,.166,.046,'#44352b',plastic);
    cyl(x,1.492,-3.49,.041,.042,'#3b312e',plastic);
    box(x,1.13,-3.303,.049,.04,.097,'#674233',plastic);
    box(x,1.14,-3.25,.028,.116,.024,'#b73322',plastic);
  }
  box(-1.205,1.246,-.621,.421,.52,.441,'#973c2d',plastic,.68);
  box(-1.205,1.208,-.388,.363,.319,.043,'#3f3028');
  box(-1.205,1.065,-.306,.398,.071,.25,'#a59c8c',chrome);
  cyl(-1.205,1.111,-.307,.084,.022,'#292119',plastic);
  box(-1.205,1.428,-.374,.38,.106,.056,'#aeb5a7',chrome);
  box(-1.269,1.428,-.343,.149,.047,.015,'#271c14');
  for(let i=0;i<3;i++)box(-1.135+.038*i,1.428,-.342,.023,.021,.016,['#edb748','#ec6743','#bae15f'][i],light);
  for(const z of [-.502,-.753]){
    pipe([-1.353,1.594,z],[-1.057,1.594,z],.094,'#f3e8ce',plastic);
    for(const x of [-1.365,-1.045])pipe([x-.009,1.594,z],[x+.009,1.594,z],.104,'#92342c',plastic);
    pipe([-1.41,1.594,z],[-.994,1.594,z],.029,'#71695b');
    for(const x of [-1.391,-1.019])box(x,1.54,z,.013,.147,.04,'#908069',chrome);
  }

  // A stack of takeaway cups and the sleeve of brightly striped wide straws.
  for(let i=0;i<2;i++){
    const x=-.858+.174*i;
    cyl(x,1.125,-.59,.047,.284,'#e3d6ba',plastic,.061);
    for(let j=0;j<12;j++)cyl(x,1.117+.014*j,-.59,.063,.004,'#fcf1dd',plastic);
  }
  cyl(-1.379,1.11,.184,.068,.13,'#78644d',chrome,.072);
  shadow(-1.379,1.046,.184,.27,.26);
  for(let j=0;j<21;j++){
    const a=j*2.4,r=.053*Math.sqrt(j/21),dx=r*Math.cos(a),dz=r*Math.sin(a);
    pipe([-1.379+dx*.66,1.077,.184+dz*.66],[-1.379+dx*1.35,1.294+.045*rand(),.184+dz*1.35],.0065,
      ['#eaa443','#f3ebcf','#bf4033','#f7efdc','#34736c'][j%5],plastic);
  }
  box(-.203,1.056,-.67,.286,.139,.24,'#d9c5a3',plastic);
  box(-.203,1.131,-.67,.189,.011,.031,'#6e5744');
  box(-.195,1.158,-.67,.148,.064,.009,'#fff5dd').rotation.x=.26;
  box(.99,1.122,-2.312,.374,.221,.306,'#352d29',plastic);
  box(.99,1.239,-2.312,.398,.039,.319,'#544b43',plastic);
  box(.99,1.344,-2.39,.038,.194,.061,'#594638');
  box(.99,1.429,-2.39,.326,.131,.049,'#3f302b',plastic);
  box(.99,1.429,-2.358,.291,.092,.012,'#244238');
  for(let i=0;i<4;i++)for(let j=0;j<6;j++)
    box(.869+j*.047,1.266,-2.36+i*.056,.036,.025,.036,j===5?'#a74927':'#bab19e',plastic);

  // An old oscillating wall fan behind the order hatch.
  const fan=new THREE.Group();fan.position.set(-1.33,1.98,-1.327);shop.add(fan);
  fan.rotation.y=.63;fan.rotation.x=.24;
  const rotor=new THREE.Group();fan.add(rotor);
  const radius=.226;
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    const blade=piece(rotor,tint(new THREE.SphereGeometry(1,10,5),'#4c887e'),plastic,
      .102*Math.cos(a),.102*Math.sin(a),0);
    blade.rotation.z=a+.23;blade.scale.set(.105,.051,.012);
  }
  for(const r of [.064,.124,.178,radius]){
    piece(fan,tint(new THREE.TorusGeometry(r,.0035,4,36),'#6c776a'),chrome,0,0,.049);
  }
  for(let i=0;i<12;i++) {
    const a=i*TAU/12;
    const rod=piece(fan,tint(new THREE.CylinderGeometry(.0024,.0024,radius,5),'#989c8b'),chrome,
      -.5*radius*Math.sin(a),.5*radius*Math.cos(a),.05);rod.rotation.z=a;
  }
  piece(fan,tint(new THREE.CylinderGeometry(.049,.05,.152,16),'#44766b'),plastic,0,0,-.006).rotation.x=Math.PI/2;
  pipe([-1.656,1.85,-1.58],[-1.35,1.99,-1.398],.03,'#446453');
  movable(rotor);

  const note=new THREE.Group();note.name='给你';note.position.set(-8.27,-.104,.217);
  note.rotation.y=-.13;parent.add(note);
  piece(note,tint(new THREE.BoxGeometry(.223,.0015,.168),'#ecdbad'),enamel,0,.0008,0);
  piece(note,section(new THREE.PlaneGeometry(.223,.168),cards.letter),ink,0,.0018,0).rotation.x=-Math.PI/2;
  movable(note);
  const cup=makeDrink(parent,ink,plastic,rand);
  const pickup=cup.position.clone();
  const cupShadow=shadow(-.57,1.049,.192,.166,.144);
  cupShadow.userData.dynamic=true;
  const tableShadow=shadow(0,0,0,.214,.184,parent);
  tableShadow.visible=false;tableShadow.userData.dynamic=true;
  shadow(-.572,1.045,.214,.372,.238);
  return {cup,note,pickup,tableShadow,update(time:number){
    rotor.rotation.z=-time*6.9;
    cupShadow.visible=cup.parent===parent && cup.visible && cup.position.distanceToSquared(pickup)<.003;
  }};
}
