import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { schoolRandom, type SchoolDetails } from './school-details.ts';
import type { Footprint } from './after-school-street.ts';
import type { RoomSeat } from './room-kit.ts';
import { diningDoors, diningHeight, diningInside, diningRows, diningTables, diningX, diningZ } from './after-school-dining-plan.ts';

const halfPi=Math.PI/2;
type MatrixColor=[THREE.Matrix4,THREE.Color];
type Paint='table'|'paint'|'steel'|'porcelain'|'light'|'glass';
type V3=[number,number,number];

function canvas(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  const el=document.createElement('canvas');el.width=w;el.height=h;
  draw(el.getContext('2d')!);
  const map=new THREE.CanvasTexture(el);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// Glazed wall tiles and an old chip floor share world-space grout lines.
// Their variation is baked once, including the wear down the serving aisle.
function terrazzo(){
  const r=schoolRandom(1995);
  const map=canvas(1024,1024,g=>{
    g.fillStyle='#8a8c7e';g.fillRect(0,0,1024,1024);
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const l=178+Math.floor(12*r());
      g.fillStyle='rgb('+l+','+(l+1)+','+(l-10)+')';g.fillRect(i*128+1,j*128+1,126.8,126.8);
    }
    for(let k=0;k<49000;k++){
      const x=r()*1024,y=r()*1024,d=.55+r()*2.36;
      g.fillStyle=['#45433352','#e7ecd487','#7069563d','#fff5d876','#87807371','#37373942'][k%6];
      g.beginPath();g.moveTo(x,y);g.lineTo(x+d,y+d*.42);g.lineTo(x+.36*d,y+1.14*d);g.fill();
    }
    for(let k=0;k<41;k++){
      const x=r()*983,y=r()*980;g.strokeStyle='#53473124';g.lineWidth=.9+r()*1.6;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y+2,x+12+r()*16,y-4);g.stroke();
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(36/3.6,13/3.6);
  return new THREE.MeshStandardMaterial({map,roughness:.46,metalness:.04,bumpMap:map,bumpScale:.004});
}

// Laminate is most visible from a seated eye height. Keep the wear subtle
// enough that the same grain can be shared across the table instances.
function laminate(){
  const random=schoolRandom(1407);
  const map=canvas(768,420,g=>{
    g.fillStyle='#f6f7f4';g.fillRect(0,0,768,420);
    for(let i=0;i<28000;i++){
      g.fillStyle=i%3?'#343d4710':'#ffffff80';
      g.fillRect(random()*768,random()*420,.4+random()*1.2,random()*1.76);
    }
    for(let i=0;i<140;i++){
      const x=random()*768,y=random()*420;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+random()*39-12,y+random()*20-12);
      g.lineWidth=.4+random()*.85;g.strokeStyle=i%3?'#474b4e18':'#ffffffc0';g.stroke();
    }
    for(const [x,y] of [[191,276],[565,138]]){
      g.lineWidth=1.42;g.strokeStyle='#65563c14';g.beginPath();g.arc(x,y,22,.13,4.19);g.stroke();
    }
  });
  return new THREE.MeshStandardMaterial({map,roughness:.48,bumpMap:map,bumpScale:.0007});
}

// The four hollows share a continuous lip. Build the steel sheet and its
// tapered wells once, including the curved corners seen from the window seat.
function pressedTray(){
  const outline=(x:number,z:number,w:number,d:number,r:number)=>{
    const loop:THREE.Vector2[]=[];
    for(let i=0;i<4;i++)for(let j=0;j<=4;j++){
      const a=(i+j/4)*halfPi;
      loop.push(new THREE.Vector2(x+(i===0||i===3?1:-1)*(w*.5-r)+Math.cos(a)*r,
        z+(i<2?1:-1)*(d*.5-r)+Math.sin(a)*r));
    }
    return loop;
  };
  const holes=[[-.113,-.06,.103,.104],[0,-.06,.103,.104],[.113,-.06,.103,.104],[0,.062,.329,.109]];
  const wells=holes.map(([x,z,w,d])=>outline(x,z,w,d,.017));
  const edge=outline(0,0,.374,.265,.022),all=[edge,...wells].flat();
  const faces=THREE.ShapeUtils.triangulateShape(edge,wells),coords:number[]=[];
  for(const face of faces)for(const k of face.reverse())coords.push(all[k].x,.019,all[k].y);
  function join(a:THREE.Vector2[],b:THREE.Vector2[],h:number,k:number){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      coords.push(a[i].x,h,a[i].y,a[j].x,h,a[j].y,b[i].x,k,b[i].y,
                  a[j].x,h,a[j].y,b[j].x,k,b[j].y,b[i].x,k,b[i].y);
    }
  }
  join(edge,outline(0,0,.375,.266,.022),.019,.013);
  holes.forEach(([x,z,w,d],i)=>{
    const bevel=outline(x,z,w-.007,d-.007,.015),bottom=outline(x,z,w-.027,d-.027,.012);
    join(bevel,wells[i],.015,.019);join(bottom,bevel,-.017,.015);
    for(let j=0;j<bottom.length;j++){
      const a=bottom[j],b=bottom[(j+1)%bottom.length];
      coords.push(x,-.017,z,b.x,-.017,b.y,a.x,-.017,a.y);
    }
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));geo.computeVertexNormals();
  return geo;
}

function signs(){
  // One atlas for the painted fascia, handwritten menu strips and notices.
  const r=schoolRandom(920);
  const map=canvas(2048,2048,g=>{
    function panel(x:number,y:number,w:number,h:number,bg:string,ink:string,text:string,size:number,font='Songti SC'){
      g.fillStyle=bg;g.fillRect(x,y,w,h);g.strokeStyle=ink;g.lineWidth=3;
      g.strokeRect(x+9,y+9,w-18,h-18);
      g.fillStyle=ink;g.font='bold '+size+'px "'+font+'","STKaiti",serif';g.textAlign='center';g.textBaseline='middle';
      g.fillText(text,x+w*.5,y+h*.52,w-55);
    }
    panel(0,0,1536,288,'#22584c','#f2dfad','学　生　食　堂',193);
    panel(1536,0,512,288,'#934331','#fff4d9','餐具回收',85);
    const names=['米　饭','一　号','二　号','三　号','四　号','五　号','米　粉','汤　水'];
    const menu=['白米饭　杂粮饭','辣椒炒肉　炒时蔬','番茄炒蛋　土豆丝','香干肉丝　小白菜','红烧鸡块　冬瓜','豆角茄子　藕片','肉丝粉　牛肉粉','紫菜蛋汤　绿豆汤'];
    for(let i=0;i<8;i++){
      const x=(i%4)*512,y=288+Math.floor(i/4)*304;
      panel(x,y,512,162,'#f7eed8','#9c3529',names[i],100);
      panel(x,y+162,512,142,'#254e45','#e9ead3',menu[i],53,'Kaiti SC');
    }
    panel(0,896,1536,170,'#973831','#ffe3a3','一 粥 一 饭 ， 当 思 来 处 不 易',94,'Kaiti SC');
    panel(1536,896,512,170,'#276b66','#f7f4da','请 先 洗 手',69);
    panel(0,1066,880,780,'#f6eed7','#497268','',80);
    g.font='bold 74px "Kaiti SC",serif';g.fillStyle='#a04232';g.fillText('一 周 食 谱',440,1154);
    const food=[['星期一','肉末豆角','番茄炒蛋','紫菜汤'],['星期二','青椒炒肉','香干芹菜','冬瓜汤'],['星期三','土豆鸡块','蒜泥生菜','海带汤'],['星期四','黄瓜肉片','清炒藕片','蛋花汤'],['星期五','红烧鱼块','家常豆腐','萝卜汤']];
    g.font='40px "Kaiti SC",serif';g.fillStyle='#374e42';g.strokeStyle='#778a72';g.lineWidth=2;
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){
      const x=40+j*200,y=1234+i*110;g.strokeRect(x,y,200,110);
      g.fillText(food[i][j],x+100,y+56,181);
    }
    panel(880,1066,1168,250,'#eee8d2','#a3402b','自 觉 排 队　 文 明 就 餐',98);
    panel(880,1316,640,194,'#255b54','#f9eede','学生食堂  →',87);
    panel(1520,1316,528,194,'#e9e7d6','#a44a39','节 约 用 水',76);
    panel(880,1510,1168,193,'#265d55','#fff3da','请将碗筷、餐盘分开放置',74);
    panel(880,1703,1168,185,'#f2e9d6','#983b2e','排 队 打 饭　 靠 右 通 行',78);
    for(let i=0;i<28000;i++){g.fillStyle=i%2?'#48271622':'#fff9d318';g.fillRect(r()*2048,r()*1888,r()*3.6,r()*3);}
  });
  return new THREE.MeshStandardMaterial({map,roughness:.54,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.13});
}

export function buildDiningRoom(parent:THREE.Group,blocks:Footprint[],details:SchoolDetails){
  const g=new THREE.Group();g.name='稻田 · 学生食堂';g.position.set(diningX,0,diningZ);parent.add(g);
  const r=schoolRandom(1034),uniform=new THREE.Object3D();
  const boxes=new THREE.BoxGeometry(),round=new THREE.CylinderGeometry(1,1,1,14);
  const materials:Record<Paint,THREE.Material>={
    table:laminate(),
    paint:new THREE.MeshStandardMaterial({roughness:.75}),
    steel:new THREE.MeshStandardMaterial({metalness:.5,roughness:.32}),
    porcelain:new THREE.MeshStandardMaterial({roughness:.33}),
    light:new THREE.MeshBasicMaterial({toneMapped:false}),
    glass:new THREE.MeshStandardMaterial({color:'#a3c2c8',roughness:.19,metalness:.19,opacity:.115,transparent:true,depthWrite:false}),
  };
  const batches=new Map<THREE.Material,Map<THREE.BufferGeometry,MatrixColor[]>>();
  function put(geo:THREE.BufferGeometry,kind:Paint,shade:string){
    const mat=materials[kind];
    if(!batches.has(mat))batches.set(mat,new Map());
    const shapes=batches.get(mat)!;
    if(!shapes.has(geo))shapes.set(geo,[]);
    uniform.updateMatrix();shapes.get(geo)!.push([uniform.matrix.clone(),new THREE.Color(shade)]);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,kind:Paint='paint',angle=0,tilt=0){
    uniform.position.set(x,y,z);uniform.scale.set(w,h,d);uniform.rotation.set(tilt,angle,0,'YXZ');put(boxes,kind,c);
  }
  const up=new THREE.Vector3(0,1,0);
  function rod(a:V3,b:V3,rad:number,c:string,kind:Paint='steel'){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    uniform.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    uniform.scale.set(rad,dir.length(),rad);uniform.quaternion.setFromUnitVectors(up,dir.normalize());put(round,kind,c);
  }
  function disc(x:number,y:number,z:number,h:number,rad:number,c:string,kind:Paint='steel'){
    rod([x,y-h*.5,z],[x,y+h*.5,z],rad,c,kind);
  }
  const solid=(x:number,z:number,w:number,d:number)=>blocks.push([diningX+x-w/2,diningX+x+w/2,diningZ+z-d/2,diningZ+z+d/2]);
  const ivory='#e9e5d7',mint='#adc8bc',sea='#387369',nickel='#b7bcbb',charcoal='#485458';
  const atlas=signs();
  function sign(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number,rot=Math.PI){
    const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let i=0;i<4;i++)uv.setXY(i,(u+2+uv.getX(i)*(du-4))/2048,1-(v+2+(1-uv.getY(i))*(dv-4))/2048);
    const mesh=new THREE.Mesh(geo,atlas);mesh.receiveShadow=true;mesh.position.set(x,y,z);mesh.rotation.y=rot;g.add(mesh);
  }
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(36,13).rotateX(-halfPi),terrazzo());
  floor.position.set(18,diningHeight,6.5);floor.receiveShadow=true;g.add(floor);
  box(18,3.705,6.5,36.2,.15,13.14,'#e2e0d4');
  box(18,3.73,-.09,36.35,.16,.38,'#b68e73');
  box(18,1.84,12.9,36,3.68,.20,ivory);solid(18,11.19,36,3.62);
  // Window reveals go through the shell. The west windows admit the late sun.
  function glazing(x:number,z:number,span:number,side:boolean){
    const cross=(dx:number,y:number,w:number,h:number,d:number,c:string,m:Paint='paint')=>
      box(x+(side?0:dx),y,z+(side?dx:0),side?d:w,h,side?w:d,c,m);
    cross(0,.48,span,.96,.21,ivory);cross(0,.44,span,.79,.223,mint,'porcelain');
    cross(0,.925,span+.01,.085,.32,sea);cross(0,3.324,span,.66,.214,ivory);
    const n=Math.max(1,Math.round(span/2.85)),bay=span/n;
    for(let j=0;j<n;j++){
      const u=-span/2+bay*(j+.5);
      for(const s of [-1,1])cross(u+s*(bay-.172)*.5,1.98,.179,2.05,.24,ivory);
      for(const a of [-.5,-.167,.167,.5])cross(u+(bay-.35)*a,1.97,.046,2.03,.108,nickel,'steel');
      for(const y of [1.007,2.472,2.972])cross(u,y,bay-.32,.058,.103,nickel,'steel');
      cross(u,1.981,bay-.35,1.94,.009,'#fafcf8','glass');
      if(j%3!==1)cross(u-bay*.155,2.40,.45,.032,.13,charcoal);
    }
  }
  for(const x of [.105,35.895]){
    glazing(x,4.825,9.65,true);solid(x,6.5,.21,13);
    box(x,1.84,11.28,.21,3.68,3.47,ivory);
  }
  let from=0;
  for(const [i,u] of diningDoors.entries()){
    const a=u-1.38,b=u+1.38;
    glazing((from+a)/2,.105,a-from,false);solid((from+a)/2,.105,a-from,.21);from=b;
    box(u,3.10,.105,2.76,1.07,.23,ivory);
    for(const s of [-1,1]){
      const j=u+s*1.32;box(j,1.32,.07,.114,2.64,.24,sea);
      // Two open glazed leaves are folded against the entry reveals.
      box(j,1.29,.77,.076,2.45,1.27,'#cedde0','glass');
      for(const z of [.13,1.38])box(j,1.29,z,.086,2.49,.074,sea);
      for(const y of [.10,.52,1.12,2.50])box(j,y,.765,.086,.066,1.31,sea);
      box(j,.31,.765,.059,.42,1.23,'#88a79f');
      rod([j-s*.08,.94,1.235],[j-s*.08,1.41,1.235],.021,nickel);
      solid(j,.73,.125,1.46);
    }
    box(u,2.59,.04,2.70,.113,.17,sea);
    box(u,3.49,-.58,4.67,.14,1.73,'#adb4a2');
    box(u,3.06,-.108,4.16,.765,.155,sea);
    sign(u,3.06,-.19,4.135,.738,0,0,1536,288);
    sign(u,3.075,.235,2.58,.45,880,1066,1168,250,0);
    box(u,.018,-.18,2.59,.037,.56,'#aeaaa1');
    for(let k=0;k<3;k++)box(u,.038,-.122-.09*k,2.53,.006,.021,'#787b72');
    if(!i){
      box(u+2.57,1.56,-.065,1.21,1.26,.14,sea);
      sign(u+2.57,1.56,-.14,1.101,1.146,0,1066,880,780);
    }
  }
  glazing((from+36)/2,.105,36-from,false);solid((from+36)/2,.105,36-from,.21);
  // Paint, tile dado and dark kick plates continue around the columns.
  for(const x of [5.65,12.52,18.998,25.77,31.13]){
    box(x,3.495,6.52,.32,.315,12.98,ivory);
    box(x,1.737,5.26,.345,3.47,.345,ivory);
    box(x,.639,5.26,.369,1.21,.369,mint,'porcelain');
    box(x,1.261,5.26,.38,.066,.38,sea);box(x,.111,5.26,.38,.15,.38,charcoal);
    for(let i=1;i<=5;i++)box(x,.14+i*.18,5.26,.371,.006,.371,'#829b94');
    solid(x,5.26,.38,.38);
  }
  for(const z of [2.85,7.77]){
    box(18,3.524,z,36,.22,.2,ivory);
    for(let i=0;i<10;i++){
      const x=1.85+3.56*i;
      box(x,3.338,z,1.32,.084,.178,'#9b9e97');
      for(const s of [-1,1])rod([x-.612,3.278,z+s*.043],[x+.612,3.278,z+s*.043],.023,
        (i+(z<5?0:1))%4===1?'#bfcac5':'#fff9de','light');
    }
  }
  // A second, lower strip of indirect light breaks up the long dining room.
  // Cast shadows still come from the actual windows and service counters.
  for(const mat of [materials.paint,materials.porcelain,materials.table,materials.steel,floor.material]){
    const isFloor=mat===floor.material;
    mat.customProgramCacheKey=()=>isFloor?'dining-terrazzo':'dining-indirect';
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 diningPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 local=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          local=instanceMatrix*local;
        #endif
        diningPoint=(modelMatrix*local).xyz-vec3(${diningX.toFixed(3)},0.,${diningZ.toFixed(3)});
        #include <project_vertex>`);
      shader.fragmentShader='varying vec3 diningPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 p=diningPoint;
        float endDistance=min(p.x,36.-p.x);
        float windowLight=exp(-max(.0,endDistance)*.36);
        float counterLight=smoothstep(7.,9.3,p.z)*(1.-smoothstep(10.6,12.7,p.z));
        float contact=smoothstep(.03,.42,p.y);
        float lamps=.5+.5*cos((p.x-1.84)*1.765);
        float edge=smoothstep(.0,.65,min(endDistance,min(p.z,abs(9.46-p.z))));
        vec3 bounce=vec3(1.,.844,.63)*(.45*windowLight+.16*exp(-abs(p.z-.1)*.63));
        bounce+=vec3(.148,.146,.112)*counterLight*(.85+.4*lamps);
        outgoingLight=outgoingLight*(.70+.08*lamps+.15*edge)+diffuseColor.rgb*bounce;
        ${isFloor?`outgoingLight*=.69+.29*edge;
          outgoingLight+=.028*vec3(1.,.95,.82)*pow(lamps,5.)*smoothstep(.2,1.,edge);`:
          'outgoingLight*=.72+.28*contact;'}
        #include <opaque_fragment>`);
    };
  }
  // Serving hatches open onto a tiled prep room. Build through the opening
  // so the view changes naturally when walking along the queue.
  const barZ=9.84;
  solid(18,9.31,35.82,.62);
  box(18,.557,barZ,35.81,1.05,.38,mint,'porcelain');
  box(18,3.03,barZ,35.81,1.27,.35,ivory);
  box(18,.964,barZ-.33,35.78,.091,1.03,nickel,'steel');
  box(18,.87,barZ-.81,35.8,.126,.049,sea);
  box(18,.105,barZ-.16,35.8,.136,.108,'#556e63');
  for(let k=0;k<5;k++)box(18,.16+k*.16,barZ-.196,35.75,.008,.013,'#758e86');
  for(let k=0;k<150;k++)box(.2+k*.238,.514,barZ-.195,.009,.748,.012,'#82998e');
  for(const x of [1.95,34.05])box(x,1.77,barZ,3.8,1.794,.32,ivory);
  box(18,1.09,12.668,35.64,2.19,.07,'#d2ded8','porcelain');
  for(let i=0;i<10;i++)box(18,.155+i*.213,12.629,35.65,.009,.01,'#9daaa6');
  box(18,.43,12.15,27,.85,.8,'#758388','steel');
  box(18,.902,12.12,27.22,.098,.99,nickel,'steel');
  box(18,2.42,12.24,26.8,.35,.92,'#9da6a7','steel');
  const bowlProfile=[[.001,.011],[.041,.011],[.045,0],[.052,0],[.052,.014],[.072,.023],[.092,.05],[.102,.082],[.101,.088],[.095,.088],[.088,.061],[.069,.036],[.04,.022],[.001,.022]];
  const bowl=new THREE.LatheGeometry(bowlProfile.map(([x,y])=>new THREE.Vector2(x,y)),22);
  const rim=new THREE.TorusGeometry(.0985,.0035,5,22).rotateX(Math.PI/2).translate(0,.086,0);
  function stack(x:number,y:number,z:number,count:number){
    for(let j=0;j<count;j++){
      uniform.position.set(x+.003*Math.sin(j*2.57),y+.033*j,z);uniform.rotation.set(0,0,0);uniform.scale.setScalar(1);
      put(bowl,'porcelain','#efe9db');put(rim,'porcelain','#5e8182');
    }
  }
  for(let i=0;i<8;i++){
    const x=5.75+i*3.5,id=7-i;
    for(const s of [-1,1]){
      const xx=x+s*1.75;
      box(xx,1.757,barZ,.313,1.61,.432,'#dae0d5','porcelain');
      box(xx,1.813,barZ-.119,.367,1.53,.064,nickel,'steel');
      box(xx,1.854,barZ-.214,.049,1.34,.08,charcoal,'steel');
    }
    box(x,2.704,barZ-.205,2.381,.537,.09,'#7b7c70');
    sign(x,2.707,barZ-.256,2.343,.503,(id%4)*512,288+Math.floor(id/4)*304,512,162);
    box(x,2.313,barZ-.224,1.67,.36,.044,sea);
    sign(x,2.31,barZ-.251,1.65,.34,(id%4)*512,450+Math.floor(id/4)*304,512,142);
    for(const y of [1.65,2.405])box(x,y,barZ-.067,3.31,.05,.089,nickel,'steel');
    box(x,2.03,barZ-.067,3.23,.73,.01,'#c6dddd','glass');
    for(const s of [-1,1])box(x+s*.67,2.03,barZ-.067,.038,.746,.055,nickel,'steel');
    box(x,1.11,10.425,3.258,.112,.885,'#c1c6c4','steel');
    box(x,2.442,11.4,1.32,.069,.092,'#fffce6','light');
    // A line of inset steam pans, enamel bowls, a ladle and a red card reader.
    for(let j=0;j<4;j++){
      const tx=x+(j-1.5)*.636;
      box(tx,1.185,10.378,.599,.084,.475,'#adb5b3','steel');
      box(tx,1.23,10.378,.548,.018,.435,['#918c72','#775539','#57613b','#b4a475','#9a6443'][(j+i)%5]);
      if((i+j)%3===1){
        box(tx,1.262,10.39,.579,.048,.454,nickel,'steel');box(tx,1.304,10.39,.131,.058,.031,charcoal);
      }else{
        for(let k=0;k<13;k++)box(tx+(r()-.5)*.439,1.25+r()*.019,10.38+(r()-.5)*.335,.072,.023,.053,
          ['#929554','#ad7442','#bdc390','#c18954','#65733c'][(j+i+k%2)%5],'paint',r()*3);
      }
    }
    disc(x-.3,1.29,10.45,.064,.077,nickel);rod([x-.3,1.302,10.44],[x-.56,1.48,10.57],.012,nickel);
    const cx=x+1.12;
    box(cx,1.044,9.33,.25,.07,.218,'#752e23');box(cx,1.117,9.34,.222,.11,.19,'#a34d3b');
    box(cx,1.126,9.231,.18,.057,.012,'#293933');
    for(let k=-2;k<=2;k++)box(cx+k*.026,1.126,9.222,.012,.021,.003,'#b4d9a3','light');
    if(i%3!==1)stack(x-1.16,1.015,9.335,4+i%4);
    if(i===0||i===6||i===3){
      disc(x-.83,1.104,9.341,.188,.075,'#a4abad');
      for(let j=0;j<28;j++){
        const dx=r()*.079-.04,dz=r()*.078-.039;
        rod([x-.83+dx,1.074,9.341+dz],[x-.83+dx*1.64,1.30+.053*r(),9.341+dz*1.64],.004,j%3?'#8c613e':'#b69869','paint');
      }
    }
    disc(x,1.101,11.99,.307,.362,'#bac3c5');disc(x,1.267,11.99,.035,.38,nickel);disc(x,1.304,11.99,.05,.053,charcoal);
    if(i%2===1)box(x,2.998,12.16,.75,1.08,.632,nickel,'steel');
  }
  sign(18,3.284,9.645,9.57,.463,0,896,1536,170);
  box(2.09,1.925,9.602,1.52,1.59,.16,sea);sign(2.09,1.925,9.512,1.41,1.478,0,1066,880,780);
  // Wall-mounted wash trough with six taps and a narrow drain.
  box(.204,1.02,7.49,.108,1.94,3.994,'#c4d8cd','porcelain');
  box(.481,.53,7.49,.61,.531,3.897,'#c0cbc2','porcelain');
  box(.481,.794,7.49,.52,.018,3.84,'#707b76','steel');
  for(const x of [.246,.747])box(x,.828,7.49,.083,.143,3.897,ivory,'porcelain');
  for(const z of [5.58,9.4])box(.48,.823,z,.577,.146,.091,ivory,'porcelain');
  for(let j=0;j<6;j++){
    const z=5.94+.61*j;
    rod([.243,1.145,z],[.52,1.145,z],.024,nickel);disc(.514,1.10,z,.12,.028,nickel);
    disc(.372,1.187,z,.1,.024,nickel);rod([.372,1.237,z-.054],[.372,1.237,z+.054],.014,sea);
    disc(.454,.81,z,.009,.041,charcoal);
  }
  solid(.472,7.49,.629,3.97);sign(.269,1.681,7.512,1.468,.39,1536,896,512,170,halfPi);
  // Return rack, separate tubs and a cart with nested pressed-steel trays.
  box(33.92,1.867,9.647,2.07,.64,.113,sea);sign(33.92,1.867,9.58,2.03,.612,1536,0,512,288);
  sign(33.92,1.346,9.657,2.374,.329,880,1510,1168,193);
  box(33.91,.528,8.85,2.88,.812,.79,'#8c999a','steel');solid(33.91,8.85,2.9,.80);
  for(let j=0;j<3;j++){
    box(33.05+j*.84,.963,8.85,.78,.081,.691,nickel,'steel');
    box(33.05+j*.84,1.007,8.85,.683,.023,.588,'#374a49');
  }
  const seats:RoomSeat[]=[];
  const traySheet=pressedTray(),tableTop=new RoundedBoxGeometry(1.425,.053,.779,2,.018);
  function tray(x:number,y:number,z:number){
    uniform.position.set(x,y,z);uniform.scale.setScalar(1);uniform.rotation.set(0,0,0);
    put(traySheet,'steel','#d3d8d3');
  }
  for(let i=0;i<7;i++)tray(33.04,1.027+i*.044,8.79);
  for(let i=0;i<3;i++){
    const x=33.05+i*.84;
    box(x,.498,8.447,.745,.614,.023,'#78878a','steel');
    box(x,.701,8.424,.24,.027,.041,nickel,'steel');
    box(x,.170,8.411,.57,.026,.08,charcoal,'steel');
    for(const dx of [-.302,.302])disc(x+dx,.088,8.53,.124,.048,charcoal);
  }
  stack(33.873,1.018,8.83,5);
  // Pressed panel, drain grating and splashback around the wash trough.
  for(let j=0;j<20;j++)box(.262,1.367,5.52+.206*j,.007,.996,.009,'#90a6a2');
  for(let j=0;j<5;j++)box(.264,1.017+.205*j,7.48,.009,.009,3.905,'#90a6a2');
  box(.42,.165,7.46,.54,.264,3.726,'#798988');
  box(.984,.039,7.51,.148,.006,3.9,'#4a5958','steel');
  for(let i=0;i<84;i++)box(.98,.048,5.6+i*.046,.147,.012,.013,'#9caaaa','steel');
  for(const z of [6.2,6.81,7.42,8.03,8.64])box(.795,.546,z,.017,.465,.011,'#95aaa5');
  for(const y of [.37,.584])box(.796,y,7.49,.017,.01,3.872,'#95aaa5');
  // A compact two-tier wheeled rack, kept away from the route between doors.
  const rx=34.642,rz=6.525;
  for(const y of [.224,.898])box(rx,y,rz,1.334,.04,.635,nickel,'steel');
  for(const s of [-1,1]){
    for(const q of [-1,1]){
      const x=rx+.61*s,z=rz+.273*q;
      disc(x,.603,z,.962,.018,nickel);rod([x,.108,z-.03],[x,.108,z+.03],.074,charcoal);
    }
    rod([rx+.61*s,1.085,rz-.276],[rx+.61*s,1.085,rz+.276],.021,nickel);
  }
  for(let j=0;j<6;j++)tray(rx-.27,.941+.043*j,rz);
  stack(rx+.32,.922,rz,6);solid(rx,rz,1.31,.63);
  for(let i=0;i<4;i++)tray(rx-.28,.263+.043*i,rz);
  // The return end of the serving hall has a lidded hot-water urn.
  disc(31.22,1.262,9.41,.51,.212,'#adb6b8');disc(31.22,1.525,9.41,.028,.228,nickel);
  disc(31.22,1.56,9.41,.051,.047,charcoal);
  rod([31.22,1.115,9.22],[31.22,1.115,9.109],.019,nickel);
  disc(31.22,1.105,9.093,.077,.019,'#753628');
  for(const s of [-1,1])box(31.22+.22*s,1.403,9.41,.123,.044,.104,charcoal,'paint');
  for(const z of diningRows)for(const [i,x] of diningTables.entries()){
    if(x<3&&z>5||x>32&&z>5)continue;
    solid(x,z,1.405,1.56);
    const tint=['#8fbaae','#95bcb6','#9bc3b7','#9bbcb4'][i%4];
    uniform.position.set(x,.798,z);uniform.scale.setScalar(1);uniform.rotation.set(0,i%2?Math.PI:0,0);
    put(tableTop,'table',tint);
    box(x,.756,z,1.40,.044,.744,'#737f7c','steel');
    for(const s of [-1,1]){
      const dx=x+s*.42;
      box(dx,.462,z,.074,.583,.078,'#8d9b98','steel');
      box(dx,.185,z,.063,.064,1.248,'#939e9a','steel');
      for(const q of [-1,1]){
        const sz=z+q*.615;
        disc(dx,.246,sz,.401,.032,nickel);disc(dx,.085,sz,.091,.048,charcoal);
        disc(dx,.436,sz,.063,.166,'#4d6768');
        disc(dx,.478,sz,.064,.171,['#3c858b','#38777e','#4a8c89','#47847b'][(i+(q>0?0:1))%4],'porcelain');
        if(z===diningRows[0]&&s===1&&q===1&&i!==1)seats.push({
          position:new THREE.Vector3(diningX+dx,1.226,diningZ+sz),yaw:i===2||i===6?.19:.44,pitch:-.20,
          keepsakePosition:new THREE.Vector3(diningX+x+.182,.827,diningZ+z-.135),
          label:'坐在食堂靠窗的圆凳上',caption:'学生食堂 · 窗外的树影落在桌边',
        });
      }
    }
    details.shade(g,x,.045,z,2.29,2.22,.54);
    for(const s of [-1,1])for(const q of [-1,1])details.shade(g,x+s*.42,.043,z+q*.615,.35,.323,.59);
    if((i*3+Math.floor(z))%10===1){
      tray(x-.34,.842,z);
      for(const a of [-1,1])rod([x-.116+a*.006,.829,z-.116],[x-.104+a*.008,.829,z+.109],.0037,'#ac7847','paint');
    }
    if(i%5===1&&z===diningRows[1]){
      disc(x+.418,.973,z-.105,.29,.071,'#5c8989','porcelain');disc(x+.418,1.133,z-.105,.044,.068,nickel);
    }
  }
  const blades=new THREE.InstancedMesh(new THREE.BoxGeometry(.613,.023,.128),materials.paint,8*3);
  const fans:V3[]=[];
  for(const x of [3.96,12.02,20.24,28.62])for(const z of [1.67,6.26]){
    disc(x,3.32,z,.55,.022,'#808987');disc(x,3.04,z,.147,.122,ivory,'paint');
    disc(x,2.961,z,.043,.097,'#90a098');fans.push([x,3.008,z]);
  }
  blades.userData.dynamic=true;blades.name='学生食堂 · 吊扇';blades.receiveShadow=true;
  const fanColor=new THREE.Color('#bbcac2');
  for(let i=0;i<blades.count;i++)blades.setColorAt(i,fanColor);
  function update(t:number){
    let k=0;
    for(const [x,y,z] of fans){
      const phase=x*.47+z+(z>4?.84:1.26)*t;
      for(let i=0;i<3;i++){
        const a=phase+i*Math.PI*2/3;
        uniform.rotation.set(.117,a,0,'YXZ');uniform.scale.setScalar(1);
        uniform.position.set(x+Math.cos(a)*.377,y,z-Math.sin(a)*.377);
        uniform.updateMatrix();blades.setMatrixAt(k++,uniform.matrix);
      }
    }
    blades.instanceMatrix.needsUpdate=true;
  }
  update(0);blades.computeBoundingSphere();g.add(blades);
  for(const [mat,shapes] of batches)for(const [geo,entries] of shapes){
    const mesh=new THREE.InstancedMesh(geo,mat,entries.length);
    entries.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c);});
    mesh.name='食堂 · 门窗、桌凳与打饭窗口';
    mesh.castShadow=mat!==materials.light&&mat!==materials.glass;mesh.receiveShadow=mat!==materials.light;
    mesh.computeBoundingSphere();g.add(mesh);
  }
  return {update,seat(p:THREE.Vector3){
    if(!diningInside(p.x,p.z)||p.z>diningZ+3.29)return;
    return seats.find(s=>Math.abs(p.x-s.position.x)<.88&&Math.abs(p.z-s.position.z)<.88);
  }};
}
