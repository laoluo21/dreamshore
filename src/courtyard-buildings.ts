import * as THREE from 'three';
import {StreetKit,feltRoof,windowBand,rail,ac,steps,tree,porcelain,blue,steel,concrete} from './courtyard-kit.ts';

function shop(k:StreetKit,x:number,label:string,background:string){
  k.box(x,1.15,3.45,2.35,2.25,.15,'#7c807e','metal');
  for(let i=0;i<15;i++)k.box(x,.16+i*.136,3.54,2.23,.024,.025,'#555d5d');
  k.sign([label],x,2.78,3.56,2.45,.86,'#ede6cf',background);
  k.box(x,2.31,3.54,2.28,.045,.06,'#ffe8ba','lit');
}

export function electronics(k:StreetKit){
  // A recessed lobby between two shop blocks, below the stepped offices.
  for(const side of [-1,1])k.box(side*4.72,1.9,0,5.56,3.8,6.8,porcelain,'tile');
  k.box(0,1.9,-1.15,3.9,3.8,4.50,porcelain,'tile');
  k.box(0,3.59,1.45,4.0,.42,4.05,porcelain,'tile');
  for(const x of [-.72,.72])k.box(x,2.58,1.24,.92,.10,.12,'#d6c3a1','lit');
  for(const side of [-1,1]){
    for(let tier=0;tier<3;tier++){
      const x=side*(6.1-tier*1.80),h=2.55+tier*2.25;
      k.box(x,3.8+h/2,-.75-tier*.14,2.8,h,5.4-tier*.28,porcelain,'tile');
      for(let y=4.8;y<3.8+h;y+=2.1)windowBand(k,x,y,1.98-tier*.28,2.15,1.23,3);
      feltRoof(k,x,3.8+h,-.75-tier*.14,2.69,5.27-tier*.28);
      rail(k,x,3.8+h,1.80-tier*.28,2.65);
      for(const floor of [1.27,4.82,7.0,9.2])if(floor<3.8+h)rearWindow(k,x,floor,-3.49,1.68,1.15);
      if(tier===0)ac(k,x+.75,4.28,2.16);
    }
    for(const y of [1.2,4.8])k.box(side*7.51,y,-.7,.08,1.32,4.6,blue,'glass');
    k.rod([side*4.4,8.9,-1],[side*4.4,11,-1],.037);
  }
  const ring=new THREE.Shape();ring.absellipse(0,0,3.25,5.05,0,2*Math.PI,false,0);
  const hole=new THREE.Path();hole.absellipse(0,0,2.26,3.65,0,2*Math.PI,true,0);ring.holes.push(hole);
  const g=new THREE.ExtrudeGeometry(ring,{depth:2.52,bevelEnabled:false,curveSegments:42});
  k.mesh(g,0,8.8,1.22,'glass','#20477c');
  function ellipse(rx:number,ry:number,t:number,z:number){return [rx*Math.cos(t),8.8+ry*Math.sin(t),z];}
  for(const z of [1.20,3.76])for(const [rx,ry] of [[3.25,5.05],[2.26,3.65]]){
    for(let i=0;i<56;i++)k.rod(ellipse(rx,ry,i*Math.PI/28,z),ellipse(rx,ry,(i+1)*Math.PI/28,z),.055,'#b8b5a0');
  }
  for(const z of [2.03,2.85])for(let i=0;i<56;i++)k.rod(ellipse(3.26,5.06,i*Math.PI/28,z),ellipse(3.26,5.06,(i+1)*Math.PI/28,z),.031,steel);
  for(let i=0;i<28;i++){
    const t=i*Math.PI/14;k.rod(ellipse(2.26,3.65,t,3.75),ellipse(3.25,5.05,t,3.75),.021);
    k.rod(ellipse(3.26,5.06,t,1.22),ellipse(3.26,5.06,t,3.74),.022);
  }
  k.box(-4.16,1.11,-3.49,2.28,2.19,.095,'#898e84','metal');
  for(let i=0;i<15;i++)k.box(-4.16,.19+i*.13,-3.56,2.15,.028,.039,'#676d65');
  k.piece('box',-4.16,2.43,-3.78,2.68,.085,.77,'#849089','metal',0,-.08);
  k.box(0,7.75,-.2,4.8,.39,1.2,porcelain,'tile');rail(k,0,7.96,.43,4.7);
  for(const [i,label] of ['联想电脑','方正电脑','清华同方','电脑城'].entries())shop(k,[-6,-3.48,3.48,6][i],label,['#345780','#687f94','#64868a','#a15146'][i]);
  k.box(0,3.23,3.61,4.57,1.16,1.25,porcelain,'tile');
  k.sign(['县 城 电 子 城'],0,3.25,4.25,4.42,.89,'#73582f','#d0c7af');
  k.box(0,2.67,4.16,4.20,.055,.08,'#ffecc0','lit');
  for(const x of [-1.45,1.45])k.piece('ball',x,2.52,3.88,.14,.10,.14,'#fff1c8','lit');
  windowBand(k,0,1.51,1.14,3.55,2.00,4,'#344749');steps(k,0,2.70,3.83,7);
  k.box(0,.46,1.94,3.84,.90,1.60,concrete);
  for(const x of [-1.99,1.99])k.piece('post',x,1.48,4.02,.17,2.95,.17,porcelain);
}

function saloon(k:StreetKit,x:number,z:number,color:string){
  function shell(profile:number[][],width:number,finish:'metal'|'glass',tint:string){
    const shape=new THREE.Shape(profile.map(([along,height])=>new THREE.Vector2(along,height)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:width,bevelEnabled:true,bevelThickness:.055,bevelSize:.055,bevelSegments:2});
    geometry.translate(0,0,-width/2);geometry.rotateY(-Math.PI/2);
    k.mesh(geometry,x,0,z,finish,tint);
  }
  shell([[-1.75,.39],[-1.7,.69],[-1.13,.80],[.78,.81],[1.64,.65],[1.73,.43],[1.57,.34],[-1.62,.33]],1.46,'metal',color);
  shell([[-1.13,.80],[-.69,1.24],[-.42,1.32],[.22,1.32],[.86,.81]],1.26,'glass','#465968');
  k.box(x,1.36,z-.12,1.23,.065,.81,color,'metal');
  for(const side of [-1,1]){
    k.box(x+side*.66,1.02,z-.25,.045,.45,.077,color);
    for(const zz of [-1.02,1.05]){
      k.rod([x+side*.61,.34,z+zz],[x+side*.81,.34,z+zz],.29,'#37393a');
      k.rod([x+side*.81,.34,z+zz],[x+side*.825,.34,z+zz],.17,'#989a94');
    }
    k.box(x+side*.76,.92,z+.55,.19,.12,.19,color);
    k.box(x+side*.55,.58,z+1.68,.31,.125,.045,'#e0dcca');
    k.box(x+side*.59,.58,z-1.71,.26,.13,.05,'#873e3a');
  }
  k.box(x,.46,z+1.75,.39,.13,.03,'#3a5677');
}

function rearWindow(k:StreetKit,x:number,y:number,z:number,w:number,h:number){
  k.box(x,y,z,w,h,.10,'#4e6370','glass');
  k.box(x,y,z-.075,.05,h,.06,steel,'metal');
  k.box(x,y+h*.22,z-.075,w,.04,.06,steel,'metal');
  k.box(x,y-h*.52,z-.09,w+.14,.09,.25,concrete);
}

export function hotel(k:StreetKit){
  for(const side of [-1,1]){
    const x=side*4.76,front=side>0?1.30:2.65,depth=front+3.65;
    k.box(x,3.55,front-depth/2,3.44,7.1,depth,porcelain,'tile');
    for(const [floor,y] of [1.3,3.55,5.81].entries()){
      windowBand(k,x,y,front+.035,3.07,1.43,4);
      for(const z of [-2.68,-.82,.59]){
        k.box(x+side*1.74,y,z,.08,1.36,1.16,'#425e78','glass');
        k.box(x+side*1.80,y+.22,z,.045,.04,1.16,steel);
      }
      for(const dx of [-.82,.82])rearWindow(k,x+dx,y,-3.70,1.20,1.22);
      if(floor===1)ac(k,x+side,4.65,front+.19);
    }
    k.box(x,7.2,front-depth/2,3.58,.22,depth+.16,'#aba695','tile');
    feltRoof(k,x,7.31,front-depth/2,3.48,depth+.05);
    k.box(x,7.35,-2.21,1.75,.15,1.26,concrete);
    for(const dx of [-.45,.45])ac(k,x+dx,7.67,-2.24);
  }
  k.box(0,2.72,-2.39,6.30,5.44,2.60,porcelain,'tile');
  // Individual cobalt glazing bays catch slightly different parts of the sky.
  k.piece('post',0,3.28,.49,1.48,.69,1.40,'#777c77','metal');
  const centerY=5.52;
  const globe=(a:number,b:number)=>[2.65*Math.cos(b)*Math.cos(a),centerY+2.84*Math.sin(b),.49+2.58*Math.cos(b)*Math.sin(a)];
  const g=new THREE.SphereGeometry(1,24,12).scale(2.65,2.84,2.58).toNonIndexed();
  const colors:number[]=[],tint=new THREE.Color(),v=g.getAttribute('position');
  for(let i=0;i<v.count;i+=3){
    const x=(v.getX(i)+v.getX(i+1)+v.getX(i+2))/3,z=(v.getZ(i)+v.getZ(i+1)+v.getZ(i+2))/3;
    const sector=Math.floor((Math.atan2(z/2.58,x/2.65)+Math.PI)*12/Math.PI);
    const band=Math.floor((v.getY(i)+v.getY(i+1)+v.getY(i+2)+8.52)/2.84);
    tint.set(['#244878','#2c4e79','#354e76','#274573'][(sector+band*3)%4]);
    for(let n=0;n<3;n++)colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const orb=k.mesh(g,0,centerY,.49,'glass','#ffffff');
  orb.material.vertexColors=true;
  if(orb.material instanceof THREE.MeshStandardMaterial)orb.material.roughness=.23;
  for(let j=1;j<6;j++){const b=(j/6-.5)*Math.PI;for(let i=0;i<32;i++)k.rod(globe(i*Math.PI/16,b),globe((i+1)*Math.PI/16,b),.037,steel);}
  for(let j=0;j<16;j++){const a=j*Math.PI/8;for(let i=0;i<12;i++)k.rod(globe(a,(i/12-.5)*Math.PI),globe(a,((i+1)/12-.5)*Math.PI),.034,steel);}
  k.piece('post',0,2.84,2.38,2.88,.48,2.05,porcelain,'tile');
  k.sign(['县 城 宾 馆'],-.34,2.84,4.45,2.94,.58,'#735733','#d1c7ac');
  k.box(0,1.19,1.16,3.92,2.37,.26,'#403e36');
  windowBand(k,0,1.45,1.33,3.48,2.0,4,'#384949');
  steps(k,0,2.96,4.5,5);k.box(0,.32,2.12,4.42,.64,1.68,concrete);
  k.box(0,.656,2.11,1.78,.028,1.68,'#864c49');
  for(const x of [-2.1,2.1]){
    k.piece('post',x,1.4,3.42,.16,2.8,.16,'#ada99c','metal');
    k.piece('ball',x,2.18,3.60,.16,.20,.16,'#fff0c2','lit');
  }
  k.box(0,2.56,3.82,2.80,.05,.12,'#ffe9b8','lit');

  // An elevated gallery continues the lobby canopy and meets the right wing.
  const path=new THREE.CatmullRomCurve3([[1.10,3.04,3.80],[2.48,3.13,4.19],[3.78,3.47,3.96],[4.52,3.97,3.16],[4.58,4.49,2.10],[4.35,4.83,1.18]].map(p=>new THREE.Vector3(...p)));
  function point(t:number,across:number,up:number){
    const p=path.getPointAt(t),dir=path.getTangentAt(t),n=Math.hypot(dir.x,dir.z);
    return [p.x-dir.z*across/n,p.y+up,p.z+dir.x*across/n];
  }
  function ribbon(inner:number,outer:number,bottom:number,top:number,color:string){
    const vertices:number[]=[],indices:number[]=[];
    for(let i=0;i<=30;i++){
      for(const [x,y] of [[inner,bottom],[inner,top],[outer,top],[outer,bottom]])vertices.push(...point(i/30,x,y));
      if(i<30)for(let face=0;face<4;face++){
        const a=i*4+face,b=i*4+(face+1)%4;indices.push(a,b,a+4,b,b+4,a+4);
      }
    }
    const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geom.setIndex(indices);geom.computeVertexNormals();
    k.mesh(geom,0,0,0,'tile',color).material.side=THREE.DoubleSide;
  }
  ribbon(-.67,.67,-.27,0,'#b9b5a5');ribbon(.58,.68,-.25,.40,porcelain);
  for(const edge of [-.61,.63])for(let i=0;i<30;i++){
    for(const h of [.52,.77])k.rod(point(i/30,edge,h),point((i+1)/30,edge,h),.027,steel);
    if(i%2===0)k.rod(point(i/30,edge,.04),point(i/30,edge,.78),.027,steel);
  }
  for(const t of [.27,.56,.83]){const [x,y,z]=point(t,0,-.26);k.piece('post',x,y/2,z,.145,y,.145,'#aaa89b','tile');}
  k.box(4.35,5.58,1.43,1.22,1.63,.12,'#43565b','glass');
  for(const x of [3.74,4.35,4.96])k.box(x,5.58,1.51,.045,1.65,.065,steel,'metal');
  k.box(4.35,6.40,1.53,1.43,.13,.49,concrete);
  for(const x of [-2.66,2.28])tree(k,x,3.78,.52,7);
  k.box(-4.72,.14,3.13,2.69,.28,.65,'#a59c8a','paving');
  for(let i=0;i<9;i++)k.piece('leaf',-5.79+i*.27,.49,3.13,.30,.33,1,'#748254','leaves',i*.67);
  saloon(k,-4.5,5.25,'#474c50');saloon(k,6.5,4.75,'#a5a8a4');
}

export function flats(k:StreetKit){
  k.box(0,5.15,0,13.6,10.3,5.6,porcelain,'tile');k.box(0,10.42,0,13.85,.23,5.85,concrete);
  for(let row=0;row<5;row++)for(let col=0;col<4;col++){
    const x=-5.2+col*3.4,y=1.14+row*2.01;
    const cobalt=(row*3+col)%5<3;
    const projection=.35+((row+col*3)%4)*.15;
    const face=2.80+projection;
    k.box(x,y-.48,2.8+projection/2,2.32,.65,projection,porcelain,'tile');
    k.box(x,y+.65,2.8+projection/2,2.46,.13,projection+.17,'#9d9e94','metal');
    windowBand(k,x,y+.13,face,2.30,1.02,4,cobalt?'#40668b':'#7d8c8f');
    for(const side of [-1,1])k.box(x+side*1.16,y+.13,2.8+projection/2,.055,1.02,projection,cobalt?blue:'#6f7d7c','glass');
    if((row+col)%3===1){
      k.piece('box',x+.42,y+.35,face+.17,.49,.44,.045,'#9cabb0','metal',0,-.42);
      k.piece('box',x+.42,y+.35,face+.195,.42,.37,.032,'#627582','glass',0,-.42);
    }
    rearWindow(k,x,y+.11,-2.86,1.26,1.10);
    if(col<3&&row>0)windowBand(k,x+1.67,y,2.83,.55,1.08,1,'#506176');
    if(col===1&&row>0)ac(k,x+1.34,y-.71,3.02);
  }
  k.box(0,1,3.12,1.44,2.0,.58,'#31516a');k.box(0,2.27,3.4,2.15,.23,1.35,concrete);
  for(const x of [-6.6,6.64])k.rod([x,.12,2.96],[x,10.4,2.96],.078,steel);
  k.box(-2,11.08,-.9,2.2,1.35,1.48,porcelain,'tile');rail(k,0,10.53,2.65,13.5);
  k.box(0,5.25,-2.91,1.92,9.95,.42,'#b4af9f','tile');
  for(let i=0;i<5;i++)rearWindow(k,0,1.85+i*1.95,-3.16,1.20,.77);
  feltRoof(k,0,10.54,0,13.7,5.72);
  // Vacuum tubes slant up into the horizontal hot-water tank.
  k.rod([2.2,11.74,-.2],[4.74,11.74,-.2],.30,'#b8b9ad');
  for(let i=0;i<12;i++){const x=2.32+i*.20;k.rod([x,10.64,1.1],[x,11.65,-.17],.071,'#384a5d');}
  for(const x of [2.3,4.6])k.rod([x,10.45,-.68],[x,11.76,-.16],.07);
  for(let i=0;i<4;i++){const x=-5+i*2.67;k.piece('post',x,10.88,-1.65,.13,.84,.13,steel);k.piece('post',x,11.32,-1.65,.23,.09,.23,concrete);}
  for(const x of [1.5,5.9])k.rod([x,0,4.12],[x,2.1,4.12],.045);
  k.rod([1.5,2.04,4.12],[5.9,2.04,4.12],.027);
  for(let i=0;i<4;i++)k.piece('box',2.18+i*.96,1.52,4.12,.84,.92,.045,['#e8decd','#b09291','#d8cfb3','#8499ac'][i],'paint',i*.04,.04);
  k.piece('box',7.61,2.26,-.5,1.9,.14,4.9,'#557899','metal',0,.065);
  for(const z of [-2.67,1.68])k.rod([8.45,0,z],[8.45,2.2,z],.055);
  for(let j=0;j<3;j++)bicycle(k,7.65,-1.7+j*1.25);
}

export function bicycle(k:StreetKit,x:number,z:number){
  for(const dx of [-.51,.51]){
    const wheel=k.mesh(new THREE.TorusGeometry(.32,.037,5,18),x+dx,.35,z,'paint','#414847');wheel.rotation.y=.15;
    k.rod([x+dx,.35,z],[x,.84,z],.027,'#7d7770');
  }
  k.rod([x-.48,.35,z],[x+.24,.74,z],.03);k.rod([x+.51,.35,z],[x+.26,1,z],.032);
  k.box(x-.12,.83,z,.26,.065,.16,'#55534a');
}

export function arcade(k:StreetKit){
  // Flat back wall, glazed front and a quarter-round return on the right corner.
  const footprint=new THREE.Shape();footprint.moveTo(-4,-2.7);footprint.lineTo(4,-2.7);footprint.lineTo(4,1.15);
  footprint.quadraticCurveTo(4,2.75,2.4,2.75);footprint.lineTo(-4,2.75);footprint.closePath();
  function belt(y:number,h:number,finish:'tile'|'glass',color:string){
    const g=new THREE.ExtrudeGeometry(footprint,{depth:h,curveSegments:12,bevelEnabled:false});
    g.rotateX(Math.PI/2);k.mesh(g,0,y+h,0,finish,color);
  }
  belt(0,.33,'tile',porcelain);belt(2.26,.65,'tile',porcelain);belt(4.41,.38,'tile',porcelain);
  const panes=new THREE.MeshStandardMaterial({color:'#203e8f',roughness:.10,metalness:.19,
    transparent:true,opacity:.51,side:THREE.DoubleSide,depthWrite:false,envMapIntensity:1.7});
  const edge:[[number,number],...[number,number][]]=[[-4,2.75],[2.4,2.75]];
  for(let i=1;i<=12;i++){const a=i*Math.PI/24;edge.push([2.4+1.6*Math.sin(a),1.15+1.6*Math.cos(a)]);}
  edge.push([4,-2.7]);const vertices:number[]=[];
  for(const [base,top] of [[.33,2.26],[2.91,4.41]]){
    for(let i=1;i<edge.length;i++){
      const [x,z]=edge[i-1],[xx,zz]=edge[i];
      vertices.push(x,base,z,xx,base,zz,xx,top,zz,x,base,z,xx,top,zz,x,top,z);
    }
    for(let i=0;i<=7;i++)k.box(-4+i*.91,(base+top)/2,2.78,.045,top-base,.055,steel,'metal');
    k.box(-.79,base+.68,2.78,6.44,.04,.05,steel);
  }
  const facade=new THREE.BufferGeometry();facade.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));facade.computeVertexNormals();
  k.group.add(new THREE.Mesh(facade,panes));
  k.box(0,2.3,-2.57,8,4.6,.25,porcelain,'tile');k.box(-3.87,2.3,0,.26,4.6,5.23,porcelain,'tile');
  k.box(0,2.15,-1.83,7.7,4.2,.13,'#26304c');
  for(const floor of [.35,2.91])for(let i=0;i<6;i++){
    if(floor<1 && (i===2 || i===3))continue;
    const x=-3.24+i*1.15;
    k.box(x,floor+.49,.95,.82,.98,.65,'#263455');
    k.piece('box',x,floor+.92,.86,.81,.79,.33,'#283658','paint',0,-.17);
    const tint=['#bf628d','#58b4d4','#9670bf'][i%3];
    k.piece('box',x,floor+.99,1.06,.60,.41,.04,tint,'lit',0,-.17);
    k.box(x,floor+.63,1.23,.86,.11,.52,'#626191');
    k.box(x,floor+1.40,.95,.81,.14,.39,tint,'lit');
    k.piece('post',x-.19,floor+.75,1.36,.038,.14,.038,'#b45359');
  }
  for(let i=0;i<=8;i++){const a=i*Math.PI/16,x=2.4+1.61*Math.sin(a),z=1.15+1.61*Math.cos(a);k.box(x,2.34,z,.036,4.04,.036,steel);}
  k.sign(['新时空游戏城'],0,2.55,2.9,5.8,.75,'#99453c','#e1cfa4');
  const ctx=k.atlas.ctx,slot=k.atlas.count-1;ctx.save();
  ctx.translate(slot%4*512,Math.floor(slot/4)*256);
  ctx.fillStyle='#e4d5b3';ctx.fillRect(4,4,504,248);
  for(const [i,color] of ['#304c79','#ac564e','#d3a641'].entries()){
    ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(4,4);ctx.lineTo(90-i*23,4);ctx.lineTo(4,210-i*41);ctx.fill();
    ctx.beginPath();ctx.moveTo(508,252);ctx.lineTo(170+i*84,252);ctx.quadraticCurveTo(440,224-i*9,508,73-i*10);ctx.fill();
  }
  ctx.translate(265,143);ctx.scale(.29,1);ctx.font='italic bold 151px sans-serif';ctx.textAlign='right';ctx.fillStyle='#a6463e';ctx.fillText('新时空',0,0);
  ctx.textAlign='left';ctx.fillStyle='#354c79';ctx.fillText('游戏城',0,0);ctx.restore();k.atlas.texture.needsUpdate=true;
  for(const x of [-.92,.12]){
    const leaf=new THREE.Mesh(new THREE.BoxGeometry(.98,2.05,.045),panes);
    leaf.position.set(x,1.08,2.915);k.group.add(leaf);
    k.box(x,.65,2.96,.97,.052,.06,'#ac9273','metal');
  }
  for(const x of [-.75,.59])k.box(x,2.18,2.68,.36,.046,.14,'#dfc39b','lit');
  k.box(0,2.95,2.92,5.82,.055,.06,'#85d5f2','lit');
  k.box(0,2.16,2.92,5.82,.055,.06,'#ffd998','lit');
  k.box(-.40,.27,2.09,2.08,.035,1.28,'#675c63');
  feltRoof(k,-.60,4.80,-.46,6.68,4.35);
  // A louvred fan room and its bent duct feed the hot upper machine floor.
  k.box(-3.1,2.45,-2.81,1.15,.90,.38,'#82877d','metal');
  for(let i=0;i<7;i++)k.box(-3.1,2.13+i*.105,-3.02,1.04,.044,.085,steel,'metal');
  k.rod([-3.17,2.87,-2.86],[-3.17,4.95,-2.86],.11,steel);
  k.rod([-3.17,4.95,-2.86],[-3.17,4.95,-2.12],.11,steel);
  for(const x of [-2.60,1.73,2.81]){
    k.box(x,1.79,-1.71,.45,.022,.04,'#ad6596','lit');
    k.box(x,3.75,-1.71,.52,.027,.04,'#7574bd','lit');
  }
  k.box(1.98,1.08,-2.735,1.15,2.12,.09,'#66736d','metal');
  for(const x of [-2.5,-.5])rearWindow(k,x,3.45,-2.74,1.24,.62);
  k.rod([-3.54,4.8,-1.38],[-3.54,5.46,-1.38],.10,steel);
  k.rod([-3.54,5.46,-1.38],[-2.56,5.46,-1.38],.10,steel);
  for(const x of [-1.44,-.40,.64])k.box(x,1.05,2.96,.05,2.1,.05,steel);
  for(const x of [-.54,-.26])k.box(x,1.02,3,.035,.34,.055,'#c6ac74','metal');
  for(const x of [-2.75,-1,1.1,2.8]){k.rod([x,4.78,1.3],[x,6.13,1.3],.045,'#775c4b');k.rod([x,6.13,1.3],[x,4.79,.55],.04);}
  rail(k,0,5.09,1.29,5.95);k.sign(['新 时 空 游 戏 城'],0,5.67,1.38,5.96,.9,'#a7483e','#00000000');
  const star=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?.17:.4;const x=r*Math.cos(a),y=r*Math.sin(a);if(i===0)star.moveTo(x,y);else star.lineTo(x,y);}star.closePath();
  k.mesh(new THREE.ExtrudeGeometry(star,{depth:.07,bevelEnabled:false}),2.3,6.23,1.41,'paint','#e8b651');
  for(let i=0;i<3;i++)k.rod([1.94,6.2-i*.09,1.43],[1.16-i*.18,5.91-i*.09,1.43],.042,['#a56b85','#7998ae','#d1a85c'][i]);
  k.sign(['新','时','空','游','戏','城'],-3.8,2.84,3.04,.47,2.6,'#e6dab7','#354c76');
  k.box(-3.22,.9,3.2,.81,1.8,.70,'#a14c42');k.box(-3.22,1.12,3.56,.64,1.16,.03,'#3a474e');
  for(let row=0;row<3;row++)for(let col=0;col<4;col++)k.piece('post',-3.45+col*.15,.76+row*.33,3.6,.046,.18,.046,['#cf9a4d','#a6564a','#728e80','#8eabc4'][col]);
  for(const x of [-2.1,1.72,3.33]){k.piece('post',x,.35,3.38,.10,.70,.10,'#eee1c4');k.piece('post',x,.47,3.38,.102,.18,.102,'#ac5144');}
  ac(k,-3.3,3.78,2.92);ac(k,3.99,2.5,1.35);k.piece('post',-2.5,5.24,-1.24,.68,.98,.68,steel,'metal');
  for(const x of [-3.65,-3.49])k.rod([x,.12,2.8],[x,4.72,2.8],.065);
  bicycle(k,4.37,.2);tree(k,3.36,3.12,.48,5);
}
