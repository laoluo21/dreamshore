import * as THREE from 'three';
import { foliage, schoolRandom } from './school-details.ts';

type XYZ = [number,number,number];
type Tint = THREE.ColorRepresentation;
const tau = Math.PI * 2;
const white = '#ffffff';
const lime = '#cdc6ad', jade = '#34584c', iron = '#464947', zinc = '#aaada3';

function texture(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new THREE.Texture();
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d')!);
  const result=new THREE.CanvasTexture(canvas);
  result.colorSpace=THREE.SRGBColorSpace;result.anisotropy=4;
  return result;
}

// Bark and whitewash share the same ridges. The upper paint edge wanders around
// each trunk and leaves small islands of exposed bark where it has worn off.
function barkMap(){
  const r=schoolRandom(813);
  return texture(256,768,g=>{
    g.fillStyle='#71604b';g.fillRect(0,0,256,768);
    for(let i=0;i<3200;i++){
      const x=r()*256,y=r()*768,w=1+r()*6,h=4+r()*55;
      g.fillStyle=['#392c26a3','#af9b7790','#8579548e','#d4c2a464','#342f2766'][i%5];
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-3,y+.35*h,x+3,y+h);
      g.quadraticCurveTo(x+w+2,y+.64*h,x,y);g.fill();
    }
    g.fillStyle='#f4eed5d6';g.beginPath();g.moveTo(0,768);
    for(let x=0;x<260;x+=3)g.lineTo(x,489+4*Math.sin(x*.08)+r()*6);
    g.lineTo(256,768);g.fill();
    for(let i=0;i<1500;i++){
      const x=r()*256,y=490+r()*279;
      g.fillStyle=i%3?'#594e3835':'#6e6245a3';
      g.fillRect(x,y,r()*2.2,.6+r()**3*11);
    }
    const shade=g.createLinearGradient(0,675,0,768);
    shade.addColorStop(0,'#35231000');shade.addColorStop(1,'#352310ac');
    g.fillStyle=shade;g.fillRect(0,675,256,93);
  });
}

function plankMap(){
  const r=schoolRandom(5137);
  return texture(512,64,g=>{
    g.fillStyle='#b48151';g.fillRect(0,0,512,64);
    for(let i=0;i<1500;i++){
      const x=r()*630-118,y=r()*64,w=6+r()*128;
      g.strokeStyle=['#fadca53e','#5a2c1652','#391c1339','#ecc18966'][i%4];
      g.lineWidth=.25+r()*.92;g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(x+w*.5,y+3*Math.sin(x*.03+y),x+w,y+.9-r()*2);g.stroke();
    }
    for(let i=0;i<126;i++){
      g.fillStyle='#f2d8aa97';g.fillRect(r()*512,i%2?r()*4:64-r()*4,r()**2*21,1+r());
    }
  });
}

function hedgeMap(){
  const r=schoolRandom(157),size=384;
  const map=texture(size,size,g=>{
    g.fillStyle='#263622';g.fillRect(0,0,size,size);
    for(let i=0;i<4900;i++){
      const x=r()*size,y=r()*size,a=r()*tau,l=3+r()*7;
      const color=['#50672f','#6a852f','#324924','#3c5222','#6c8137','#415c2c','#526831'][i%7];
      for(const dx of x<11?[0,size]:x>size-11?[0,-size]:[0]){
        for(const dy of y<11?[0,size]:y>size-11?[0,-size]:[0]){
          g.fillStyle=color;g.beginPath();g.ellipse(x+dx,y+dy,l,.47*l,a,0,tau);g.fill();
          g.strokeStyle='#c4cc784e';g.lineWidth=.7;g.beginPath();g.moveTo(x+dx,y+dy);
          g.lineTo(x+dx+l*Math.cos(a),y+dy+l*Math.sin(a));g.stroke();
        }
      }
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;return map;
}

function trunkShape(){
  const trunk=new THREE.CylinderGeometry(.105,.22,1,12,6,true);
  const position=trunk.attributes.position;
  for(let i=0;i<position.count;i++){
    const t=position.getY(i)+.5, a=(i%13)*tau/12;
    const root=Math.pow(1-t,12)*(.047+.078*Math.cos(5*a)**2);
    const radius=.183-.092*t+.013*Math.sin(4*a+1.7*t)+root;
    position.setXYZ(i,Math.sin(a)*radius+.072*Math.sin(t*5.8),t,Math.cos(a)*radius+.066*t);
  }
  trunk.computeVertexNormals();return trunk;
}

// Narrow arching blades around the soil of a circular tree pit.
export function grassShape(){
  const points:number[]=[],indices:number[]=[],r=schoolRandom(7407);
  for(let i=0;i<10;i++){
    const a=2.4*i,u=Math.cos(a),v=Math.sin(a),height=.13+r()*.18,length=.08+r()*.14;
    const start=points.length/3;
    for(let k=0;k<3;k++){
      const t=k*.5,x=t*length,y=height*(1.82*t-1.14*t*t),w=k===1?.025:k===0?.013:.001;
      points.push(u*x-v*w,y,v*x+u*w,u*x+v*w,y,v*x-u*w);
      const j=start+k*2;
      if(k<2)indices.push(j,j+1,j+2,j+1,j+3,j+2);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

// Hand-written campus compositions, without dates or invented staff/student names.
const pages=[
  [
    ['放学以后','铃声落下，长廊里响起了脚步声。','树梢还留着一层淡淡的金色。','有人抱着篮球往操场跑，','有人推着车，在校门口等朋友。','影子越拖越长，','夏天好像也变得长了。'],
    ['风吹过操场','操场边的香樟树下，','一张试卷被风吹得翻了页。','抬头望去，天上几朵白云，','慢慢游到教学楼的另一边。'],
    ['写在夏天','最喜欢每天最后一节课，','一把纸扇，一片树荫，','窗外有蝉鸣，身边有你。']
  ],[
    ['小小广播站','这一次，把话筒交给你。','可以分享一首喜欢的歌，','也可以念一封写给朋友的信。','记得在信封上画一颗小星星。'],
    ['读书角','一本好书，几页随笔，','在午后的阳光里慢慢读。','把最喜欢的那一段，','轻轻夹进自己的摘抄本。'],
    ['寻物启事','在球场边拾得一本蓝色笔记本。','扉页夹着一片压平的树叶。','请失主到广播站认领。']
  ],[
    ['今天我值日','擦净黑板，摆齐课桌，','倒完最后一筐纸屑。','走出教室前，别忘了','关好门窗，熄掉灯。'],
    ['一起去打球','放学以后，球场见。','三两好友，轮流发球，','一只白色的小球，','能把一整个夏天留住。'],
    ['一张明信片','给很多年后的自己，','你还记得放学回家的那条路吗？','那时候我们总觉得，','明天和今天一样长。']
  ],
];
function displayMap(index:number){
  const r=schoolRandom(1203+index),w=1536,h=512;
  const ink=['#94372b','#294f6b','#306051'][index];
  const brush='"Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC",serif';
  return texture(w,h,g=>{
    g.fillStyle=['#366b64','#3e586f','#34604d'][index];g.fillRect(0,0,w,h);
    for(let i=0;i<8000;i++){
      g.fillStyle=i%2?'#fffce618':'#1716101c';g.fillRect(r()*w,r()*h,r()*4+1,2);
    }
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f9e4b9';g.font='bold 58px '+brush;
    g.fillText(['校 园 采 风','校 园 之 声','青 春 笔 记'][index],768,49);
    for(const x of [60,980]){
      g.fillRect(x,44,496,2);g.fillRect(x,50,496,1);
    }
    for(let i=0;i<3;i++){
      g.save();g.translate(265+i*503,288);g.rotate((r()-.5)*.029);
      g.fillStyle='#171f20a0';g.fillRect(-224,-174,461,375);
      g.fillStyle=['#f7e8c7','#e0ebcf','#f5e8d4'][(i+index)%3];g.fillRect(-230,-180,460,374);
      g.fillStyle=ink;g.font='bold 34px '+brush;
      const [heading,...body]=pages[index][i];g.fillText(heading,0,-137);
      g.fillRect(-201,-110,402,2);g.fillRect(-201,-104,402,1);
      g.textAlign='left';g.font='24px '+brush;
      for(let j=0;j<6;j++){
        g.fillStyle='#7259423d';g.fillRect(-197,-61+j*37,394,1);
        if(body[j]){g.fillStyle='#403c34';g.fillText(body[j],-190,-77+37*j,385);}
      }
      for(const s of [-1,1]){
        g.fillStyle='#6e5d4790';g.beginPath();g.arc(s*209,-157,7,0,tau);g.fill();
        g.fillStyle='#b7472e';g.beginPath();g.arc(s*209-1,-160,6,0,tau);g.fill();
        g.fillStyle='#ffdcc4';g.fillRect(s*209-4,-163,3,2);
      }
      g.strokeStyle='#6b7957';g.lineWidth=2;
      for(let s=0;s<4;s++){
        const x=116+24*s;
        g.beginPath();g.moveTo(x-12,185);g.quadraticCurveTo(x-10,158,x+8,136-r()*12);g.stroke();
        for(let j=0;j<7;j++){
          g.fillStyle=j%2?'#87994b':'#bca453';g.beginPath();g.ellipse(x+5-j*1.6,136+j*5,3,6,j%2?.9:-.75,0,tau);g.fill();
        }
      }
      g.restore();
    }
    const glass=g.createLinearGradient(0,0,60,512);
    glass.addColorStop(0,'#19232d52');glass.addColorStop(.16,'#d3e6f31a');glass.addColorStop(1,'#acc7d00c');
    g.fillStyle=glass;g.fillRect(0,0,w,h);
  });
}

export function buildGarden(parent:THREE.Group){
  const group=new THREE.Group();group.name='香樟树下 · 校园小径';parent.add(group);
  const up=new THREE.Vector3(0,1,0),delta=new THREE.Vector3(),p=new THREE.Object3D();
  const origin=new THREE.Matrix4(),world=new THREE.Matrix4();
  const plain=new THREE.MeshStandardMaterial({roughness:.78});
  const grain=plankMap();
  const wood=new THREE.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.012,roughness:.8});
  const bark=barkMap();
  const stem=new THREE.MeshStandardMaterial({map:bark,bumpMap:bark,bumpScale:.028,roughness:.96});
  const clipped=hedgeMap();
  const hedgeMat=new THREE.MeshStandardMaterial({map:clipped,bumpMap:clipped,bumpScale:.032,roughness:1});
  const cluster=typeof document!=='undefined'?foliage():new THREE.Texture();
  const leaves=new THREE.MeshStandardMaterial({map:cluster,alphaTest:.31,side:THREE.DoubleSide,roughness:.93});
  const breeze={value:0};
  leaves.userData.preserveShading=true;
  leaves.customProgramCacheKey=()=> 'daotian-camphor';
  leaves.onBeforeCompile=s=>{
    s.uniforms.gardenTime=breeze;
    s.vertexShader='uniform float gardenTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase=instanceMatrix[3].x*.72+instanceMatrix[3].z*.93+gardenTime*1.24;
      transformed.x+=.015*sin(phase)*uv.y;
      transformed.y+=.016*sin(phase*1.41+2.*uv.x)*uv.y;
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <alphatest_fragment>',`
      vec3 leafPlane=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
      float face=abs(dot(leafPlane,normalize(vViewPosition)));
      diffuseColor.a*=smoothstep(.035,.22,face)*(1.-smoothstep(.375,.506,length(vMapUv-.5)));
      #include <alphatest_fragment>
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.19,.23,.11);
      #include <opaque_fragment>
    `);
  };
  const shade=new THREE.MeshBasicMaterial({map:texture(96,96,g=>{
    const gradient=g.createRadialGradient(48,48,0,48,48,48);
    gradient.addColorStop(0,'#2119219d');gradient.addColorStop(.43,'#21171a62');gradient.addColorStop(1,'#25172500');
    g.fillStyle=gradient;g.fillRect(0,0,96,96);
  }),transparent:true,depthWrite:false,opacity:.78});
  const glint=new THREE.MeshStandardMaterial({roughness:.34,emissive:'#65563d'});
  const turf=new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide});
  // Instances of shared details are compacted once. Crown batches have their
  // own frusta so looking at a bench never draws every leaf in the district.
  type Batch={name:string,geo:THREE.BufferGeometry,mat:THREE.Material,cast:boolean,poses:THREE.Matrix4[],colors:THREE.Color[]};
  const batches:Batch[]=[];
  function batch(name:string,geo:THREE.BufferGeometry,mat:THREE.Material=plain,cast=true):Batch{
    const item={name,geo,mat,cast,poses:[],colors:[]};batches.push(item);return item;
  }
  const cube=batch('校园设施',new THREE.BoxGeometry());
  const slat=batch('长凳 · 木条',new THREE.BoxGeometry(),wood);
  const tube=batch('铁艺',new THREE.CylinderGeometry(1,1,1,9));
  const round=batch('花坛与球拍',new THREE.CylinderGeometry(1,1,1,24));
  const shadePlane=batch('树荫',new THREE.PlaneGeometry().rotateX(-Math.PI*.5),shade,false);
  const bulb=batch('乳白玻璃灯罩',new THREE.SphereGeometry(1,12,9),glint);
  const grass=batch('沿阶草',grassShape(),turf,false);
  const body=batch('刷白的香樟树干',trunkShape(),stem);
  const armGeo=new THREE.CylinderGeometry(.42,1,1,6,1,true);
  const armUV=armGeo.attributes.uv;
  for(let i=0;i<armUV.count;i++)armUV.setY(i,.44+.56*armUV.getY(i));
  const limbs=batch('树枝',armGeo,stem);
  const litter=batch('香樟落叶',new THREE.CircleGeometry(1,6).rotateX(-Math.PI*.5),plain,false);
  const leafGeo=new THREE.PlaneGeometry(1,1,2,1);
  const positions=leafGeo.attributes.position,normals=leafGeo.attributes.normal;
  for(let i=0;i<positions.count;i++){
    const u=positions.getX(i),v=positions.getY(i);
    positions.setZ(i,-.29*u*u);normals.setXYZ(i,u*.71,.79,.5+v*.58);
  }
  const canopy=new Map<string,Batch>();
  const notices:THREE.MeshStandardMaterial[]=[];
  const sieve=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,roughness:.9,alphaTest:.42,map:texture(768,80,g=>{
    g.fillStyle='#38403c';
    for(let x=0;x<768;x+=6)g.fillRect(x,0,1.6,80);
    for(let y=0;y<80;y+=6)g.fillRect(0,y,768,1.6);
  })});
  const net=batch('乒乓球网',new THREE.PlaneGeometry(),sieve,false);
  const r=schoolRandom(7381);
  function place(x:number,z:number,yaw=0){origin.makeRotationY(yaw).setPosition(x,0,z);}
  function push(part:Batch,tint:Tint){
    p.updateMatrix();world.multiplyMatrices(origin,p.matrix);
    part.poses.push(world.clone());part.colors.push(new THREE.Color(tint));
  }
  function stamp(part:Batch,x:number,y:number,z:number,w:number,h:number,d:number,tint:Tint,yaw=0,pitch=0,roll=0){
    p.position.set(x,y,z);p.rotation.set(pitch,yaw,roll,'YXZ');p.scale.set(w,h,d);push(part,tint);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,tint:Tint,pitch=0){
    stamp(cube,x,y,z,w,h,d,tint,0,pitch);
  }
  function rod(a:XYZ,b:XYZ,radius:number,tint:Tint,batch=tube){
    delta.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    p.scale.set(radius,delta.length(),radius);p.quaternion.setFromUnitVectors(up,delta.normalize());
    p.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);push(batch,tint);
  }
  function ao(x:number,z:number,w:number,d:number,y=.019){stamp(shadePlane,x,y,z,w,1,d,white);}
  function tree(x:number,z:number,h:number,planter=false){
    place(x,z,r()*tau);
    const cell=Math.floor(x/48)+','+Math.floor(z/48);
    let crown=canopy.get(cell);
    if(!crown){crown=batch('香樟树冠',leafGeo,leaves);canopy.set(cell,crown);}
    const root=planter?.26:0;
    const thick=THREE.MathUtils.clamp(.68+h*.036+r()*.06,.8,1.24);
    const level=Math.min(h*.53,Math.max(3.25,h*.43));
    stamp(body,0,root,0,thick,level,thick,r()>.45?'#efeada':'#f9f5ec');
    if(planter){
      stamp(round,0,.128,0,1.038,.256,1.038,'#958f81');
      stamp(round,0,.26,0,1.07,.076,1.07,lime);
      stamp(round,0,.299,0,.914,.017,.914,'#4c412f');
      for(let i=0;i<16;i++){
        const a=i*tau/16,d=.66+r()*.12;
        stamp(grass,d*Math.sin(a),.301,d*Math.cos(a),1,.82+r()*.5,1,i%3?'#526d32':'#75903a',a);
      }
      ao(0,0,3.7,3.7);ao(0,0,1.82,1.82,.31);
    }else{
      ao(0,0,1.13,1.1);
      for(let i=0;i<5;i++){
        const a=i*tau/5,reach=.28+r()*.15;
        rod([0,.32,0],[Math.sin(a)*reach,-.017,Math.cos(a)*reach],.087,'#bfb69f');
      }
    }
    ao(0,0,h*.66,h*.57,.013);
    // Each fork carries a separate group of leaves. Offset the levels and
    // direction so the sun can break through to the paths under the canopy.
    const colors=['#567329','#678536','#688333','#4e6c2c','#6b832f','#819040','#3e5f2a'];
    const baseHue=new THREE.Color(colors[Math.floor(r()*colors.length)]);
    for(let i=0;i<8;i++){
      const a=i*2.4+.3*r(),reach=h*(i<5?.15+.052*r():.057+r()*.084);
      const y=h*(i<5?.56+r()*.095:.73+r()*.095);
      const u=Math.cos(a)*reach,v=Math.sin(a)*reach;
      const fork:XYZ=[u*.57,root+level*.65+(y-root-level*.65)*.51,v*.55];
      rod([0,root+level*(.54+i*.052),.012],fork,.09*thick,'#e7e1ce',limbs);
      for(const sign of [-1,1]){
        const b=a+sign*.32;
        rod(fork,[Math.cos(b)*reach,y,Math.sin(b)*reach],.045*thick,'#f5eedf',limbs);
      }
      for(let j=0;j<12;j++){
        const b=a+j*2.4,s=Math.sqrt(r())*h*.117;
        const yLeaf=y+h*(r()-.46)*.223;
        const width=h*(.20+.09*r());
        const color=baseHue.clone().lerp(new THREE.Color(colors[j%colors.length]),.58)
          .multiplyScalar(.46+.9*(yLeaf/h-.32)+.35*r());
        stamp(crown,u+s*Math.sin(b),yLeaf,v+s*Math.cos(b),width,width*(.83+r()*.31),1,color,b,r()*2.86-1.43,r()*tau);
      }
    }
    for(let i=0;i<10;i++){
      const a=r()*tau,d=(planter?1.14:.45)+r()**2*2.08;
      stamp(litter,Math.cos(a)*d,.013+r()*.006,Math.sin(a)*d,.038+r()*.031,1,.013+r()*.012,
        ['#8e723e','#ac8d46','#958542','#80732d'][i%4],r()*tau,0,.07);
    }
  }
  function hedge(x:number,z:number,w:number,d:number){
    place(x,z);
    const height=.46+r()*.23;
    box(0,.104,0,w-.025,.208,d-.025,'#928c7e');
    box(0,.205,0,w,.056,d,lime);
    box(0,.232,0,w-.115,.028,d-.115,'#52402b');
    const width=Math.max(.09,w-.17),depth=Math.max(.09,d-.17);
    const shrub=new THREE.BoxGeometry(width,height,depth,Math.ceil(width/.42),3,Math.ceil(depth/.42));
    const pos=shrub.attributes.position,uv=shrub.attributes.uv,n=shrub.attributes.normal;
    const phase=x*.3+z*.2;
    for(let i=0;i<pos.count;i++){
      const a=pos.getX(i),b=pos.getY(i),c=pos.getZ(i),top=b/height+.5;
      const wobble=.025*Math.sin(9*a+c*13+phase)+.021*Math.sin(a*21-c*9+2*phase);
      // Use a fixed trim width so long runs keep their square-cut ends.
      const trim=.11-.106*Math.sin(top*2.45);
      pos.setXYZ(i,a*(1-trim/Math.max(1,width)),b+top*wobble,c*(1-trim/Math.max(1,depth)));
      uv.setXY(i,(Math.abs(n.getX(i))>.7?c:a)/1.56,(Math.abs(n.getY(i))>.7?c:b)/1.56);
    }
    shrub.computeVertexNormals();
    const bush=new THREE.Mesh(shrub,hedgeMat);
    bush.position.set(x,.24+height*.5,z);bush.receiveShadow=bush.castShadow=true;group.add(bush);
    const long=w>d,steps=Math.ceil(Math.max(w,d)/1.45);
    for(let j=0;j<steps;j++){
      const t=(j+.5)/steps-.5;
      ao(long?w*t:0,long?0:d*t,long?3.6:w+.94,long?d+.94:3.6);
    }
    for(let j=0;j<2*steps;j++){
      const a=(r()-.5)*width*.96,b=(r()-.5)*depth*.96;
      stamp(grass,a,.23+height,b,.55,.19+r()*.17,.59,j%3?'#608030':'#869f40',r()*tau);
    }
  }
  function lamp(x:number,z:number){
    place(x,z);
    stamp(round,0,.052,0,.18,.104,.18,'#9e9889');
    for(const [y,h,d] of [[.135,.079,.14],[.205,.083,.116],[.427,.38,.096],[.648,.076,.109],
      [1.98,2.64,.053],[3.24,.088,.088],[3.345,.125,.112],[3.416,.048,.152]]){
      stamp(tube,0,y,0,d,h,d,jade);
    }
    for(const y of [.171,.623,3.281,3.388])stamp(tube,0,y,0,y<1?.117:.125,.018,y<1?.117:.125,'#b8a77f');
    stamp(bulb,0,3.614,0,.222,.246,.222,'#ede4c8');
    stamp(round,0,3.822,0,.156,.043,.156,jade);
    stamp(round,0,3.858,0,.107,.032,.107,'#486752');
    stamp(tube,0,3.905,0,.035,.077,.035,jade);
    ao(0,0,.88,.88);
  }
  function bench(x:number,z:number,angle=0){
    place(x,z,angle);
    for(const side of [-1,1]){
      const a=side*.737;
      for(const s of [-1,1]){
        rod([a,.033,.215*s],[a,.399,.159*s],.034,jade);
        box(a,.024,.215*s,.105,.048,.113,iron);
        ao(a,.215*s,.35,.27);
      }
      box(a,.374,.018,.06,.081,.552,jade);
      rod([a,.365,-.17],[a,.844,-.281],.036,jade);
      rod([a,.356,.201],[a,.572,.181],.024,jade);
      rod([a,.572,.181],[a,.575,-.199],.023,jade);
      rod([a,.173,.01],[a,.385,-.19],.018,jade);
      rod([a,.173,.01],[a,.385,.19],.018,jade);
      stamp(slat,a,.601,.011,.075,.039,.409,'#c7bcaa');
    }
    rod([-.744,.193,0],[.744,.193,0],.022,iron);
    const tones=['#e5d7c4','#fbebcd','#e3d3bb','#eee2d3'];
    for(let j=0;j<5;j++){
      const z=-.16+j*.1;
      stamp(slat,0,.43,z,1.92,.045,.089,tones[j%4]);
      for(const side of [-1,1])stamp(tube,side*.737,.454,z,.009,.004,.009,iron);
    }
    for(let j=0;j<3;j++){
      const y=.562+j*.108,z=-.168-j*.024;
      stamp(slat,0,y,z,1.92,.094,.038,tones[(j+1)%4],0,-.22);
      for(const side of [-1,1])stamp(tube,side*.737,y,z+.021,.009,.005,.009,iron,0,Math.PI*.5-.22);
    }
    ao(0,0,2.66,1.02);
  }
  let boardIndex=0,tableIndex=0;
  function board(x:number,z:number,angle=0){
    place(x,z,angle);
    const idx=boardIndex++%pages.length;
    const enamel=['#425e5b','#325b73','#395948'][idx];
    for(const side of [-1,1]){
      const a=1.55*side;
      box(a,.069,0,.305,.138,.293,'#aaa190');
      stamp(round,a,.163,0,.117,.059,.117,iron);
      stamp(tube,a,1.183,0,.061,2.089,.061,zinc);
      for(const y of [.195,.252,.887,2.078])stamp(tube,a,y,0,.077,.045,.077,enamel);
      rod([a,.42,0],[a-side*.39,.87,0],.021,zinc);
      ao(a,0,.89,.78);
    }
    box(0,1.461,0,3.34,1.199,.146,enamel);
    box(0,1.46,-.08,3.223,1.092,.021,'#9a9f94');
    for(const y of [.891,2.034])box(0,y,0,3.398,.055,.223,zinc);
    for(const u of [-1.651,-.535,.535,1.651]){
      box(u,1.461,0,.047,1.13,.209,zinc);
      box(u+.008,1.461,.109,.008,1.09,.007,'#dcd8c5');
    }
    for(const side of [-1,1]){
      box(0,2.171,side*.107,3.52,.056,.235,enamel,side*.28);
      box(0,2.108,side*.216,3.52,.052,.028,'#729189');
    }
    box(0,2.206,0,3.49,.06,.065,zinc);
    if(!notices[idx]){
      const map=displayMap(idx);
      notices[idx]=new THREE.MeshStandardMaterial({map,roughness:.42,emissive:'#332d23',emissiveMap:map});
    }
    const face=new THREE.Mesh(new THREE.PlaneGeometry(3.267,1.089),notices[idx]);
    face.position.set(0,1.46,.078).applyMatrix4(origin);face.rotation.y=angle;
    face.receiveShadow=true;group.add(face);ao(0,0,4.4,1.12);
  }
  function pingpong(x:number,z:number,angle=0){
    place(x,z,angle);
    const index=tableIndex++;
    const paint=['#2a706a','#356879','#3c736a'][index%3];
    const stripe='#e7dfc7',frame='#365444';
    // Old poured-concrete feet, a painted steel underframe and two slate halves.
    for(const s of [-1,1]){
      const end=s*.851;
      for(const side of [-1,1]){
        const a=side*.515;
        box(a,.057,end,.247,.114,.312,'#918a7a');
        box(a,.353,end,.176,.522,.213,'#b2ab9d');
        box(a,.625,end,.191,.068,.266,'#8e897b');
        ao(a,end,.794,.833);
      }
      box(0,.605,end,1.26,.10,.181,'#a49e91');
      box(.618*s,.667,0,.062,.075,2.535,frame);
      box(0,.713,.686*s,1.525,.094,1.368,paint);
      box(0,.675,s*1.362,1.52,.044,.013,frame);
      box(.75*s,.761,0,.02,.004,2.736,stripe);
      box(0,.761,1.357*s,1.51,.004,.02,stripe);
      box(.781*s,.746,0,.046,.071,.083,iron);
      stamp(tube,.785*s,.824,0,.012,.214,.012,zinc);
      box(.754*s,.717,0,.112,.025,.052,iron);
    }
    box(0,.761,0,.006,.004,2.737,stripe);
    stamp(net,0,.842,0,1.57,.149,1,white);
    box(0,.916,0,1.575,.011,.011,stripe);
    ao(0,0,2.47,3.6);
    if(index%4===0){
      // An abandoned red rubber bat, down to the pale plywood sandwich.
      const left=-.293,end=.819;
      for(const [height,color] of [[.768,'#342a28'],[.772,'#e0bd86'],[.776,'#aa3832']] as const){
        stamp(round,left,height,end,.077,.004,.088,color,-.38);
      }
      stamp(slat,left-.046,.773,end+.112,.033,.022,.121,'#f9e4bf',-.38);
      stamp(bulb,.37,.783,.579,.02,.02,.02,'#efe4c3');
      ao(.37,.579,.088,.075,.764);ao(left,end,.219,.252,.764);
    }
  }
  function finish(){
    for(const {name,geo,mat,cast,poses,colors} of batches){
      if(!poses.length)continue;
      const mesh=new THREE.InstancedMesh(geo,mat,poses.length);mesh.name=name;
      for(let i=0;i<poses.length;i++){mesh.setMatrixAt(i,poses[i]);mesh.setColorAt(i,colors[i]);}
      poses.length=colors.length=0;
      mesh.castShadow=cast;mesh.receiveShadow=mat!==shade;
      if(mat===leaves)mesh.onBeforeRender=()=>{breeze.value=performance.now()*.001;};
      mesh.computeBoundingSphere();group.add(mesh);
    }
    batches.length=0;canopy.clear();
  }
  return {tree,hedge,lamp,bench,board,pingpong,finish};
}
