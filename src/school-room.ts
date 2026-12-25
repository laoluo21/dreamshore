import * as THREE from 'three';
import {SignAtlas} from './millennium-kit.ts';
import {StreetKit,courtyardMaterials,windowBand} from './courtyard-kit.ts';
import {SchoolDetails,avenueTree,foliage,campusLight,schoolRandom} from './school-details.ts';
import {buildings,type Campus} from './school-buildings.ts';
import {stock} from './school-shop.ts';
import {sports} from './school-sports.ts';
import {pond} from './school-pond.ts';
import type {ThemeRoom} from './room-kit.ts';

const red='#b63b28', cream='#f3e7c7',teal='#33665b', steel='#6d796d',tau=Math.PI*2;
function afternoon(scene:THREE.Scene){
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  scene.background=new THREE.Color('#fbe6c4');scene.fog=new THREE.FogExp2('#ffebcc',.0086);
  const sun=new THREE.DirectionalLight('#ffe0ad',3.65);
  sun.position.set(-48,54,16);sun.target.position.set(0,0,-24);
  sun.castShadow=true;sun.shadow.mapSize.setScalar(scene.userData.appleMobile?1536:3072);
  Object.assign(sun.shadow.camera,{left:-64,right:64,top:56,bottom:-56,near:1,far:165});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.027;sun.shadow.bias=-.00018;
  scene.add(sun,sun.target,new THREE.HemisphereLight('#d4eaff','#b39573',.89));
  const sky=new THREE.Mesh(new THREE.SphereGeometry(540,36,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 ray;
      float hash(vec2 p){return fract(sin(dot(p,vec2(137.4,35.7)))*48951.95);}
      float noise(vec2 p){vec2 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(hash(q),hash(q+vec2(1,0)),f.x),mix(hash(q+vec2(0,1)),hash(q+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(ray); float h=max(0.,d.y);
        vec3 col=mix(vec3(1.4,1.06,.68),vec3(.28,.64,.99),smoothstep(0.,.28,h));
        col=mix(col,vec3(.047,.28,.72),smoothstep(.12,.78,h));
        vec2 p=d.xz*2.7/(h+.13);
        float f=.53*noise(p)+.26*noise(p*2.22)+.13*noise(p*4.7)+.08*noise(p*10.);
        float cloud=smoothstep(.49,.74,f)*smoothstep(.015,.21,h);
        col=mix(col,mix(vec3(.85,.86,.9),vec3(2.3,2.09,1.75),smoothstep(.51,.73,f)),cloud);
        float light=max(0.,dot(d,normalize(vec3(-48.,54.,40.))));
        col+=vec3(1.,.77,.42)*(.44*pow(light,8.)+1.4*pow(light,140.)+6.*smoothstep(.9994,.99985,light));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));scene.add(sky);
}
function shop(ctx:Campus){
  const k=new StreetKit(ctx.scene,'红领巾小卖部 · 五角冰棍',ctx.atlas,ctx.surfaces);
  k.group.position.set(-8.5,0,-6);
  k.box(0,1.58,-3.24,7,3.16,.21,'#e5d5b3','brick');
  for(const s of [-1,1]){
    k.box(3.36*s,1.63,-1.61,.22,3.26,3.36,cream,'brick');
    k.box(3.36*s,.45,-1.61,.24,.9,3.39,teal);
  }
  k.box(0,3.24,-1.56,7.32,.21,3.91,'#87533e','roofTile');
  k.box(0,2.94,.07,6.84,.73,.23,teal);
  k.sign(['红 领 巾 小 卖 部'],0,2.95,.204,6.76,.78,'#ffefb7','#ab3327');
  for(let i=0;i<22;i++){
    const color=i%2?'#e15e38':'#fff1c6',x=(i-10.5)*.317;
    k.piece('box',x,2.49,.51,.318,.048,1.14,color,'paint',0,.21);
    k.box(x,2.28,1.06,.318,.22,.043,color);
    k.piece('ball',x,2.18,1.06,.158,.095,.024,color);
  }
  k.box(0,.46,-.3,6.62,.92,.67,'#508f84','tile');
  k.box(0,.96,-.3,6.68,.09,.79,'#c1bca7');
  ctx.block(-8.5,-7.62,7,3.46);
  stock(k,ctx);
  k.box(2.24,.48,.68,1.66,.96,.95,'#fff5d5');
  k.box(2.24,.995,.68,1.71,.074,.98,'#438d97');
  for(const x of [1.85,2.63])k.box(x,1.04,.68,.72,.038,.85,'#9bc8ce','glass');
  k.atlas.panel(k.group,['冰　棍','绿豆  五角'],2.24,.53,1.17,1.54,.74,'#fff3c9','#1a7695','ice');
  ctx.block(-6.26,-5.32,1.71,.98);
  k.sign(['汽水  1元     话梅  5角','橡皮  2角     铅笔  3角'],-.52,.54,.054,2.9,.63,'#fff6cc',teal);
  k.box(2.2,1.71,-.13,1.21,1.35,.09,'#e9c995');
  k.sign(['本 周 特 价','酸 梅 汤','三 角 一 杯'],2.2,1.69,-.071,1.06,1.2,red,'#ffeeb6');
  ctx.details.add(k.group,'Bicycle',-2.71,0,.82,-.1);ctx.details.shade(k.group,-2.71,-.009,.82,2.1,.49,.47);ctx.block(-11.21,-5.18,1.74,.44);
  k.finish();
}
function gate(ctx:Campus){
  const k=new StreetKit(ctx.scene,'向阳路小学 · 南门',ctx.atlas,ctx.surfaces);
  for(const s of [-1,1]){
    const x=4.24*s;
    k.box(x,2.08,-1,.88,4.16,.96,'#bb664c','brick');
    k.box(x,.42,-1,1.06,.84,1.12,'#817c70','paving');
    for(const [y,w,h,c] of [[.075,1.18,.145,'#61584e'],[.79,1.15,.084,'#b1a58c'],[.878,1.015,.056,'#c1b294'],[3.98,1.03,.084,cream],[4.052,1.12,.067,'#a99e86']] as const)
      k.box(x,y,-1,w,h,w+.08,c,'tile');
    k.piece('post',x,4.285,-1,.231,.137,.231,'#567466','metal');
    k.piece('post',x,4.366,-1,.205,.049,.205,'#baa069','metal');
    k.box(x,4.15,-1,1.14,.19,1.22,cream);
    k.piece('ball',x,4.57,-1,.34,.34,.34,'#fff3ce','lit');
    ctx.block(x,-1,1.06,1.12);
    k.box(27.7*s,.47,-1,46,.94,.29,'#c6b999','brick');
    ctx.block(27.7*s,-1,46,.3);
    for(let i=0;i<184;i++){
      const u=(4.85+i*.25)*s;
      k.box(u,1.43,-1,.032,1.06,.033,teal);
      if(i%4===0)k.piece('ball',u,2,-1,.039,.066,.039,'#93733e','metal');
    }
    k.box(27.7*s,1.1,-1,46,.048,.056,teal);
    k.box(27.7*s,.94,-1,46,.065,.36,'#b5a890');
    ctx.details.shade(k.group,x,.004,-1,2.3,2,.62);
    for(const y of [.18,1.45])k.box(s*3.46,y,-.83,1.21,.056,.092,'#a8adab','metal');
    for(const x of [2.96,3.53,3.89]){
      k.box(s*x,.829,-.817,.047,1.43,.068,'#909b98','metal');
      k.piece('post',s*x,.094,-.795,.091,.078,.091,'#343933','paint',0,Math.PI/2);
      k.piece('post',s*x,.094,-.751,.04,.018,.04,'#848b80','metal',0,Math.PI/2);
    }
    k.box(s*2.925,.857,-.838,.132,1.58,.205,'#496961','metal');
    for(let j=0;j<3;j++)k.box(s*2.925,1.188+j*.114,-.727,.118,.056,.017,j%2?'#f0dc99':'#b63522');
    k.box(27.7*s,1.83,-1,46,.052,.059,teal);
    for(let i=0;i<6;i++){
      const xx=s*(3.02+i*.15);
      k.rod([xx,.14,-.79],[xx+.22,1.47,-.79],.024);
      k.rod([xx+.22,.14,-.79],[xx,1.47,-.79],.024);
    }
    ctx.block(3.48*s,-.79,1.08,.16);
    k.box(1.9*s,1.85,6.1,1.57,3.7,.24,'#a96048','brick');
    ctx.block(1.9*s,6.1,1.57,.24);
  }
  k.box(0,3.81,-1,8.11,1.04,.68,'#f1dfbe','tile');
  k.box(0,4.37,-1,8.38,.15,.95,'#427b6f');
  for(let i=0;i<82;i++){
    const x=(i-40.5)*.102;
    k.piece('post',x,4.455,-1,.052,.96,.052,'#3f796d','paint',0,Math.PI/2);
    k.piece('post',x,4.455,-.514,.039,.022,.039,'#356457','paint',0,Math.PI/2);
  }
  for(const y of [3.325,4.283])k.box(0,y,-.644,7.72,.033,.047,'#ae8a58','metal');
  k.box(0,3.26,-1,7.84,.11,.84,'#7f5d47');
  for(const [i,ch] of [...'向阳路小学'].entries()){
    k.sign([ch],(i-2)*1.29+.023,3.781,-.648,1.08,1.06,'#703529','#00000000');
    k.sign([ch],(i-2)*1.29,3.81,-.606,1.08,1.06,'#ba251a','#00000000');
  }
  k.sign(['欢 迎 回 家'],0,3.8,-1.36,5,.86,red,'#00000000',Math.PI);
  k.finish();
}
function flag(ctx:Campus,k:StreetKit){
  const x=-4.46,z=-19;
  k.box(x,.15,z,2.7,.3,1.95,'#a89382','tile');
  k.box(x,.45,z,2.23,.3,1.51,'#b75c40','tile');
  ctx.block(x,z,2.7,1.95);
  k.rod([x,.6,z],[x,10.3,z],.067);
  k.piece('ball',x,10.38,z,.105,.105,.105,'#deae42','metal');
  const c=document.createElement('canvas');c.width=600;c.height=400;const g=c.getContext('2d')!;
  g.fillStyle='#df161d';g.fillRect(0,0,600,400);g.fillStyle='#ffdc39';
  for(const [u,v,r] of [[100,100,60],[200,40,20],[240,80,20],[240,140,20],[200,180,20]]){
    const angle=r===60?-Math.PI/2:Math.atan2(100-v,100-u);
    g.beginPath();for(let i=0;i<10;i++){
      const a=angle+i*tau/10,l=i%2?r*.382:r;
      g.lineTo(u+l*Math.cos(a),v+l*Math.sin(a));
    }g.closePath();g.fill();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.PlaneGeometry(2.7,1.8,28,10),p=geo.getAttribute('position');
  const cloth=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide}));
  cloth.position.set(x+1.4,9.26,z);k.group.add(cloth);
  ctx.animate.push(t=>{
    for(let i=0;i<p.count;i++){
      const u=geo.attributes.uv.getX(i),v=geo.attributes.uv.getY(i);
      p.setZ(i,u*(.24*Math.sin(10*u-2.7*t+v)+.11*Math.sin(17*u-3.1*t)));
      p.setY(i,(v-.5)*1.8-u*(.21+.103*Math.sin(u*6-t*2)));
    }p.needsUpdate=true;geo.computeVertexNormals();
  });
}
function grounds(ctx:Campus){
  const k=new StreetKit(ctx.scene,'梧桐大道 · 宣传栏',ctx.atlas,ctx.surfaces);
  k.box(0,-.15,-24,180,.27,160,'#bcb6a2','asphalt');
  k.box(0,-.046,-25,8,.09,62,'#dbceb4','paving');
  k.box(0,-.057,-18,48,.11,5.8,'#cabea9','paving');
  for(const s of [-1,1]){
    k.box(3.84*s,.007,-25,.18,.022,61,'#ad674c','brick');
    k.box(51.5*s,1.24,-27,.35,2.48,68,'#ba765b','brick');
    k.box(51.5*s,2.51,-27,.5,.14,68,cream);
  }
  for(const side of [-1,1]){
    k.box(side*26.7,.53,5.91,49.6,1.06,.4,'#b3745e','brick');
    k.box(side*26.7,1.1,5.91,49.68,.1,.47,cream);
  }
  k.box(0,1.25,-55,103,2.5,.32,'#b37859','brick');
  for(const [x,z,size] of [[5.44,-5,2.26],[5.65,-13,2.94],[-5.5,-12,2.54],[5.35,-21,2.5],
    [-5.21,-25,1.83],[5.2,-25,2.02],[-5.52,-36,1.7],[5.52,-36,1.62]]){
    avenueTree(k,ctx.details,x,z,size,x+z);ctx.block(x,z,size*1.58,size*1.08);
  }
  for(let i=0;i<8;i++){
    for(const [x,z] of [[-19,-4-i*6.6],[49,-4-i*6.7],[i*11-42,-57],[i*9-38,3.2]]){
      const size=x===-19?2.18:2.32+(i%3)*.44;
      if(z>0 && Math.abs(x)<5)continue;
      avenueTree(k,ctx.details,x,z,size,i*7);ctx.block(x,z,size*1.58,size*1.08);
    }
  }
  for(const [x,z] of [[5.52,-9],[-5.4,-15],[5.45,-17],[-5.5,-29],[5.5,-29],[5.5,-33],[-5.5,-33]]){
    const side=Math.sign(x);
    for(let i=0;i<5;i++){
      k.box(x+(i-2)*.103,.48,z,.092,.066,2.32,'#af7242');
      if(i<3)k.box(x+side*.26,.67+i*.11,z,.052,.092,2.32,'#b47b46');
    }
    for(const d of [-.82,.82]){
      k.box(x,.24,z+d,.36,.48,.095,teal);
      k.box(x+.26*side,.64,z+d,.061,.63,.061,teal);
    }
    for(const dz of [-.82,.82]){
      for(const dx of [-.16,.16])k.piece('post',x+dx,.52,z+dz,.013,.008,.013,'#5b564b','metal');
      for(const dy of [.67,.89])k.piece('post',x+side*.225,dy,z+dz,.014,.046,.014,'#564437','metal',Math.PI/2,Math.PI/2);
      k.rod([x-side*.18,.4,z+dz],[x-side*.16,.672,z+dz],.025,teal);
      k.rod([x-side*.16,.672,z+dz],[x+side*.26,.672,z+dz],.025,teal);
    }
    ctx.details.shade(k.group,x,-.01,z,1.34,3.25,.48);
    ctx.block(x,z,.61,2.32);
  }
  for(let j=0;j<2;j++){
    const x=-13+j*26,z=-21.4;
    for(const dx of [-2.36,2.36])k.box(x+dx,1.24,z,.085,2.48,.085,teal);
    k.box(x,1.57,z,5.1,1.36,.14,teal);
    k.box(x,2.4,z,5.51,.11,.63,'#45847b');
    const labels=j?[['校园之星','三好学生光荣榜'],['红领巾广播站','每周五  16:30'],['夏季卫生','勤洗手  多喝水']]:
      [['田径运动会','接力赛  周五下午'],['少先队园地','庆祝六一儿童节'],['失物招领','蓝色水壶一只']];
    labels.forEach((lines,i)=>k.sign(lines,x+(i-1)*1.63,1.57,z+.082,1.52,1.18,red,i===1?'#ffdc94':cream));
    ctx.block(x,z,5.1,.16);
  }
  for(const s of [-1,1]){
    const x=3.22*s,z=-10.5;
    k.box(x,1.3,z,.093,2.6,.093,steel);
    k.sign([s===1?'篮球场  →':'←  操场',s===1?'科技楼  →':'←  小卖部'],x,2.06,z+.07,1.66,.94,cream,teal);
    ctx.block(x,z,.12,.12);
  }
  const random=schoolRandom(20010601);
  const leaf=new THREE.CircleGeometry(1,7).rotateX(-Math.PI/2);
  for(let i=0;i<330;i++){
    const x=(i%2?1:-1)*(1.6+random()*5.4),z=3-random()*30;
    const r=.033+random()*.056;
    k.piece(leaf,x,Math.abs(x)<4?.004:-.009,z,r,.01,r*.46,['#ae8341','#868a3c','#b19556','#868249'][i%4],'paint',random()*tau);
  }
  flag(ctx,k);festival(ctx,k);k.finish();
  const town=new StreetKit(ctx.scene,'围墙外 · 老家属楼',ctx.atlas,ctx.surfaces);
  for(let i=0;i<11;i++){
    const x=i*14-70,z=-68-i%3*7,h=10+(i%4)*3;
    town.box(x,h/2,z,13,h,10,i%2?'#d7c8ab':'#c4ad91','tile');
    for(let f=0;f<Math.floor(h/3);f++)for(let j=-2;j<=2;j++)windowBand(town,x+j*2.44,f*3+1.59,z+5.06,1.75,1.48,2);
    town.box(x,h,z,13.4,.32,10.5,'#8e6550');
    town.rod([x,h,z],[x,h+3,z],.062);town.rod([x-1,h+2.8,z],[x+1,h+2.8,z],.035);
    for(const s of [-1,1]){
      const u=s*(59+i%3*4),v=-57+i*7;
      town.box(u,h*.41,v,10,h*.82,6.9,'#ceb897','brick');
      town.box(u,h*.82,v,10.34,.24,7.1,'#9a6755');
      for(let j=0;j<Math.floor(h*.82/2.8);j++){
        for(const dz of [-1.58,1.58]){
          town.box(u-s*5.05,1.55+j*2.8,v+dz,.125,1.55,1.95,'#516978','glass');
          town.box(u-s*5.15,1.55+j*2.8,v+dz,.08,1.62,.055,cream);
          town.box(u-s*5.25,.74+j*2.8,v+dz,.52,.14,2.12,cream);
        }
        for(const dx of [-3,0,3])windowBand(town,u+dx,1.55+j*2.8,v+3.5,1.72,1.5,2);
      }
    }
    town.box(x,h*.46,24,13,h*.92,9,i%2?'#cbaf90':'#e1c7a7','tile');
    for(let j=0;j<Math.floor(h*.92/3);j++)for(let m=-2;m<=2;m++){
      town.box(x+m*2.45,1.57+j*3,19.42,1.64,1.54,.19,'#456781','glass');
      town.box(x+m*2.45,1.57+j*3,19.29,.065,1.59,.08,cream);
    }
  }
  town.finish();
}
export function createSchoolRoom(scene:THREE.Scene):ThemeRoom{
  afternoon(scene);
  const colliders:THREE.Box3[]=[],animate:Campus['animate']=[];
  const ctx:Campus={scene,details:new SchoolDetails(),atlas:new SignAtlas(scene.userData.appleMobile ? .5 : 1),surfaces:courtyardMaterials(),animate,seats:[],
    block(x,z,w,d){colliders.push(new THREE.Box3(new THREE.Vector3(x-w/2,0,z-d/2),new THREE.Vector3(x+w/2,14,z+d/2)));}};
  ctx.surfaces.leaves.map?.dispose();
  ctx.surfaces.leaves.map=foliage();
  ctx.surfaces.leaves.alphaTest=.33;
  grounds(ctx);gate(ctx);shop(ctx);buildings(ctx);sports(ctx);pond(ctx);
  scene.userData.assetsReady=ctx.details.build().then(()=>campusLight(scene));
  return {id:'school',name:'向阳路小学',english:'AFTER THE LAST BELL',time:'16:35',
    bounds:{minX:-51,maxX:51,minZ:-54.5,maxZ:5.48},colliders,
    deskSeat(position){
      if(position.z> -41.25 || position.z< -47 || Math.abs(position.x)>4.83)return;
      let nearest:THREE.Vector3|undefined, distance=1.24;
      for(const seat of ctx.seats){
        const d=Math.hypot(seat.x-position.x,seat.z-position.z);
        if(d<distance){nearest=seat;distance=d;}
      }
      return nearest;
    },
    blocks:(x,z,r)=>Math.hypot(x/(4.65+r),(z+32)/(3.56+r))<1,
    update:t=>{for(const move of animate)move(t);}};
}

// The class has taken the stools back inside, but the bunting and chalk are still out.
function festival(ctx:Campus,k:StreetKit){
  const cloth=new THREE.BufferGeometry();
  cloth.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,0,-1,.08,.5,0,0],3));
  cloth.setAttribute('color',new THREE.Float32BufferAttribute([1,1,1,.84,.84,.84,1,1,1],3));
  cloth.computeVertexNormals();
  const colors=['#e94b36','#ffcf46','#4294ce','#e7859e','#55ad82'];
  for(const [z,w,y] of [[-8,12,5.1],[-22.75,15,6.88]]){
    const height=(u:number)=>y-Math.sin(u*Math.PI)*.86;
    for(const s of [-1,1]){
      k.rod([s*w/2,0,z],[s*w/2,y+.12,z],.039,steel);
      ctx.block(s*w/2,z,.09,.09);
    }
    for(let i=0;i<24;i++){
      const u=i/24,v=(i+1)/24;
      k.rod([(u-.5)*w,height(u),z],[(v-.5)*w,height(v),z],.014,'#997d50');
      k.piece(cloth,((u+v)/2-.5)*w,height((u+v)/2),z,.4,.53,1,colors[i%5],'fabric',.09*Math.sin(i),.17*Math.cos(i*2));
    }
  }
  // Hand-drawn hopscotch on the sunny side of the path.
  for(let i=1;i<=8;i++){
    const x=1.38+([3,6].includes(i)?-.36:[4,7].includes(i)?.36:0),z=-4-[0,0,1,2,2,3,4,4,5][i]*.75;
    for(const s of [-1,1]){
      k.box(x+s*.351,.014,z,.023,.006,.75,'#fff4d5');
      k.box(x,.014,z+s*.369,.718,.006,.026,'#fff4d5');
    }
    k.sign([String(i)],x,.018,z,.42,.47,'#fff5d2','#00000000').rotation.x=-Math.PI/2;
  }
  // Open-book monument on the assembly court, ringed by red salvias.
  for(const [x,z,w,d] of [[13,-11,6.8,3.4],[-13,-12,4.52,1.43],[10,-3,6.8,1.32],[15,-3,2.8,1.32]]){
    k.box(x,.17,z,w,.34,d,'#ba674d','brick');k.box(x,.35,z,w+.08,.08,d+.08,cream);
    k.box(x,.4,z,w-.22,.06,d-.22,'#604c31');
    ctx.block(x,z,w,d);
    const count=Math.floor(w*d*10);
    for(let i=0;i<count;i++){
      const xx=x+(i*.618%1-.5)*(w-.43),zz=z+(i*.371%1-.5)*(d-.47);
      if(d>3 && Math.abs(xx-x)<1.4 && Math.abs(zz-z)<.86)continue;
      k.piece('leaf',xx,.58,zz,.4,.31,1,i%2?'#72913e':'#567c39','leaves',i*2.4,.15);
      k.piece('leaf',xx,.74+i%4*.032,zz,.12,.15,1,i%5?'#ee3826':'#fac53a','leaves',i*2.4,.14);
    }
  }
  k.box(13,.96,-11,2.72,1.16,1.56,'#8f7b68','tile');
  k.sign(['启　航','二〇〇一年六月'],13,1,-10.199,2.06,.78,'#f6d899','#735445');
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const a=.21+j*.115;
      // The long axis of each brass page rises from the centre seam.
      const g=new THREE.BoxGeometry(1.85,.074,1.26).rotateZ(s*a);
      k.mesh(g,13+s*.924*Math.cos(a),1.61+.924*Math.sin(a),-11,'metal',j===0?red:'#edbf62');
    }
  }
  for(let i=0;i<3;i++){
    const a=i*2.3;
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(13,1.6,-11),
      new THREE.Vector3(13+.27*Math.cos(a),2.45,-11+.29*Math.sin(a)),new THREE.Vector3(13+1.14*Math.cos(a),3.66,-11+.86*Math.sin(a))]);
    k.mesh(new THREE.TubeGeometry(curve,18,.077,7,false),0,0,0,'metal','#c86a32');
  }
  k.piece('ball',13,3.72,-11,.54,.54,.54,'#db5432','metal');
}
