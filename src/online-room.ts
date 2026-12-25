import * as THREE from 'three';
import { Paint, Sparks, glowMap, pixelIcon, sequence, type Point } from './online-art.ts';
import { onlineRenderer, WATER } from './online-render.ts';
import { riversideExtras, PIER_END, PIER_X } from './online-sides.ts';
import { riverNight } from './online-river.ts';
import { bench, lantern, couple, BENCH_Z, EMPTY_X, PAIR_X, WALK_Y } from './online-park.ts';
import type { ThemeRoom } from './room-kit.ts';

const curb=-3.24, bank=-7.54;
const floorAt=(x:number,z:number)=>{
  if(Math.hypot(x+11.48,z-.364)<2.13)return -.008;
  return WALK_Y*(1-THREE.MathUtils.smoothstep(z,curb,3.85));
};
const path=new THREE.CatmullRomCurve3([
  [-3.58,curb-.18,.41],[-3.12,-2.98,.41],[-2.49,-2.47,.35],[-2.14,-1.72,.31],
  [-2.12,-1.02,.31],[-1.97,-.43,.35],[-1.41,.04,.63],[-.26,.58,.96],
  [.32,1.1,.86],[.5,2.2,.53],[0,4.56,.59],[0,6.56,.82]
].map(([x,z,r])=>new THREE.Vector3(x,z,r)));
const points=path.getPoints(210);
function borders(z:number){
  let i=1;
  while(i<points.length-1 && points[i].y<z)i++;
  const a=points[i-1],b=points[i],f=THREE.MathUtils.clamp((z-a.y)/(b.y-a.y),0,1);
  return [THREE.MathUtils.lerp(a.x,b.x,f),THREE.MathUtils.lerp(a.z,b.z,f)];
}

function garden(scene:THREE.Scene, clock: THREE.IUniform<number>) {
  const bankMesh=new Paint();
  const land=new THREE.PlaneGeometry(194,40,1,172).rotateX(-Math.PI/2);
  land.translate(0,0,20+bank);
  const pos=land.getAttribute('position');
  for(let i=0;i<pos.count;i++)pos.setY(i,floorAt(pos.getX(i),pos.getZ(i)));
  const grass=new THREE.Mesh(land,new THREE.ShaderMaterial({
    vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p;
      float hash(vec2 p){return fract(sin(dot(p,vec2(17.83,41.71)))*3251.81);}
      void main(){
        float m=hash(floor(p*vec2(37.,26.)));
        float n=hash(floor(p*vec2(11.,9.)));
        float shade=.86+.09*m+.077*n+.052*sin(p.x*.98+p.y*1.48);
        float center=1.-smoothstep(1.3,4.4,abs(p.x)*.55+p.y+1.);
        vec3 c=mix(vec3(.001,.168,.003),vec3(.006,.565,.001),center);
        c+=vec3(.002,.06,.0)*step(.94,m);
        gl_FragColor=vec4(c*shade,1.);
      }`
  }));
  grass.name='仲夏草坪';scene.add(grass);
  // The slight slope is sampled by the player and every path vertex.
  const row=(z:number,offset:number,dy=0):Point=>{
    const [x,width]=borders(z);
    return [x+width*offset,floorAt(x,z)+.009+dy,z];
  };
  for(let j=0;j<174;j++) {
    const a=curb-.13+j*.057,b=a+.057;
    const color=(z:number)=>new THREE.Color('#ffe892').lerp(new THREE.Color('#ce934d'),.14+.21*THREE.MathUtils.smoothstep(z,-.28,1.62));
    const l=color(a),r=color(b);
    bankMesh.quad(row(a,-1),row(a,1),row(b,1),row(b,-1),l,l,r,r);
    for(const s of [-1,1]){
      bankMesh.quad(row(a,s),row(a,s*1.062),row(b,s*1.062),row(b,s),l,'#c08735','#c08735',r);
      bankMesh.quad(row(a,s*1.062),row(a,s*1.112),row(b,s*1.112),row(b,s*1.062),'#26680b');
    }
  }
  const road=new THREE.Mesh(new THREE.PlaneGeometry(65,3.35).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    vertexShader:`varying vec2 p;void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p;
      float grain(vec2 x){return fract(sin(dot(floor(x),vec2(41.53,14.84)))*2861.4);}
      void main(){
        float n=grain(p*46.)*.041+grain(p*14.)*.032;
        float lit=.025*cos(p.x*1.28);
        gl_FragColor=vec4(vec3(.271,.259,.251)+lit+n,1.);
      }`
  }));
  road.position.set(0,WALK_Y+.027,-4.87);road.name='江边石子步道';scene.add(road);
  for(const z of [curb,-6.54]){
    for(let i=-39;i<=39;i++){
      const x=i*.795+.102;
      if(z===curb&&Math.abs(x+3.51)<.62 || z< -6&&Math.abs(x-PIER_X)<1.1)continue;
      bankMesh.box(x,WALK_Y+.056,z,.779,.092,.174,'#eeeeeb','#ffffff','#77787a','#a3a3a1');
      bankMesh.box(x,WALK_Y+.089,z+.089,.762,.018,.009,'#fbfaff');
    }
  }
  bankMesh.box(0,(WALK_Y+WATER)/2-.04,bank+.115,194,WALK_Y-WATER,.23,'#354861','#598271','#354861');
  bankMesh.finish(scene,'蜂蜜色小径与白色路沿');
  const rand=sequence(682);
  const petals=new Sparks(), stars=new Sparks(), tufts=new Paint();
  const flowerColors=['#ffaffc','#ff93ee','#e583ff','#faffb0','#ed8ef8'];
  for(let i=0;i<1420;i++){
    const x=rand()*35-17.5,z=curb+.19+rand()*9.13;
    const [cx,w]=borders(z);
    if(Math.abs(cx-x)<w*1.19 || Math.hypot(x+11.48,z-.364)<2.29)continue;
    const y=floorAt(x,z),r=.019+.031*rand();
    if(i%4===0)stars.add(x,y+.067,z,r*1.48,r*1.48,'#fffcd0',.83,rand()*80);
    else petals.add(x,y+.022,z,r*1.17,r*.84,flowerColors[i%5],.67+rand()*.33);
  }
  for(const z of [curb+.134,-7.317]){
    for(let i=0;i<1450;i++){
      const x=rand()*52-26, h=.057+rand()*.108;
      if(z>-4&&Math.abs(x+3.45)<.69 || z< -6&&Math.abs(x-PIER_X)<1.17)continue;
      const a=z+rand()*.16;
      tufts.quad([x,WALK_Y,a],[x+.042,WALK_Y,a],[x+.023+rand()*.068,WALK_Y+h,a],[x-.011,WALK_Y+h*.45,a],
        '#198601','#16780b',i%2?'#76cf04':'#28bd0e','#3ab800');
    }
  }
  tufts.finish(scene,'岸边细草');
  petals.finish(scene,'碎花',pixelIcon(['..ww..','.wwww.','wwyyww','.wwww.','..ww..'],{w:'#fffdfa',y:'#ffe471'}),clock,false);
  stars.finish(scene,'草间闪光',pixelIcon(['...w...','..www..','.ww.ww.','ww...ww','.ww.ww.','..www..','...w...'],{w:'#ffffff'}),clock);
}

function rosebeds(scene:THREE.Scene, clock:THREE.IUniform<number>) {
  const rand=sequence(9137), greenery=new Paint(),roses=new Sparks();
  const colors=['#f61786','#ff93e1','#ff4eb4','#fff4e6','#ff8625','#ffffff'];
  const bed=(cx:number,cz:number,rx:number,rz:number,n:number)=>{
    for(let i=0;i<n;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand());
      const x=cx+Math.cos(a)*r*rx,z=cz+Math.sin(a)*r*rz;
      const y=floorAt(x,z)+.04+(.1+rand()*.21)*(1-r*.69);
      if(i%2===0)greenery.ball(x,y-.055,z,.086,.109,.097,['#076511','#198407','#026013','#043e1a'][i%5%4],6);
      const w=.054+.096*rand();
      roses.add(x,y+.079,z,w,w*.927,colors[i%6]);
    }
  };
  for(const s of [-1,1]){
    bed(s*2.83,.499,.814,.923,160);
    bed(s*2.11,1.054,.404,.38,63);
    bed(s*6.1,3.05,2.27,.695,180);
    bed(s*8.132,-2.394,1.911,.389,153);
    bed(s*14.13,-2.394,1.552,.391,105);
    bed(s*14.05,3.05,2.58,.658,186);
  }
  greenery.finish(scene,'花坛 · 绿叶');
  roses.finish(scene,'像素蔷薇',pixelIcon([
    '....dd.....','..ddbwwdd..','.dbwwwwbbd.','dbwwmmbbbbd','dbwmwwmbbbd',
    '.dbwmwmbbd.','..dbbbbmd..','...ddddd...'
  ],{d:'#903769',b:'#ffe9ff',m:'#c575b0',w:'#ffffff'}),clock,false);
}

function parkBoundary(scene:THREE.Scene, p:Paint) {
  const rand=sequence(8845);
  // The path ends at the same return door as the other rooms.
  for(const side of [-1,1]) {
    for(let i=0;i<48;i++){
      const x=side*(1.3+i*.466);
      p.box(x,.42,6.17,.116,.78,.116,'#b1d9ed','#ffffff','#50719e');
      p.turn(x,6.17,[[.801,.08,'#7795c1'],[.881,.08,'#def7ff'],[.978,0,'#587fb6']],6);
    }
    for(const y of [.31,.69])p.box(side*12.49,y,6.19,22.8,.07,.09,'#7fb2d3','#ebfaff');
    for(let i=0;i<34;i++){
      const x=side*(2.16+i*.69);
      p.ball(x,.15,6.81,.72,.45+rand()*.5,.63,i%2?'#0d762a':'#105824');
    }
  }
  const grove=new Paint();
  grove.box(0,.43,17,88,3.2,3,'#102348');
  for(let i=-18;i<=18;i++){
    const x=i*2.43;
    grove.box(x,1.89,18.21,2.37,4.83+rand()*4.23,2.41,'#142347');
    for(let k=0;k<3;k++)for(let j=0;j<6;j++)
      grove.box(x+(k-1)*.56,1.46+j*.65,16.923,.27,.32,.01,rand()>.77?'#d0a85b':'#253561');
  }
  for(let i=0;i<126;i++){
    const back=i<70;
    const x=back?rand()*74-37:(i%2?1:-1)*(19.5+rand()*(i<106?6:51));
    const z=back?8.5+rand()*10:rand()*18-5.9;
    const h=2.51+rand()*4.89;
    grove.turn(x,z,[[-.2,.27,'#211127'],[h*.76,.081,'#522437']],7);
    for(let j=0;j<7;j++){
      const at=j*2.4;
      grove.ball(x+Math.cos(at)*.813,h*.64+rand()*1.4,z+Math.sin(at)*.89,
        1.45,1.62,1.54,['#002e36','#01422f','#07572e','#006533','#073041'][i%5],8);
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<48;i++){
      const x=side*(23.3+i*1.33),y=1+Math.sin(i*.14)*.62;
      grove.ball(x,y*.52,-5.76,1.65,y,1.5,i%2?'#02553c':'#0a3f34',8);
    }
  }
  grove.finish(scene,'江堤背后的香樟林');
  for(const s of [-1,1]) {
    p.box(s*18,.28,-.42,.76,.65,13.9,'#085526','#31852b');
    p.box(s*18,.68,-.42,.72,.18,13.9,'#128026');
  }
}

export function createOnlineRoom(scene: THREE.Scene):ThemeRoom {
  scene.userData.sceneryMode='geometry';
  scene.userData.customLighting=true;
  scene.background=new THREE.Color('#0c0630');
  scene.add(new THREE.HemisphereLight('#ebefff','#9490df',1.45));
  const clock={value:0},glow=glowMap();
  const rendering=onlineRenderer(scene,clock);
  const river=riverNight(scene,clock,glow);
  const people=couple(scene);
  const colliders:THREE.Box3[]=[];
  const solid=(x:number,z:number,w:number,d:number)=>colliders.push(new THREE.Box3(
    new THREE.Vector3(x-w/2,-.3,z-d/2),new THREE.Vector3(x+w/2,3.6,z+d/2)));
  const furniture=new Paint(), lamps=new Sparks();
  garden(scene,clock);rosebeds(scene,clock);
  parkBoundary(scene,furniture);
  riversideExtras(scene,lamps,solid);
  for(const side of [-1,1]){
    for(const x of [side*4.665,side*13.97,side*23.29]){
      lantern(furniture,lamps,x,BENCH_Z); solid(x,BENCH_Z,.31,.31);
    }
    lantern(furniture,lamps,side*3.08,5.01,0);solid(side*3.08,5.01,.31,.31);
    for(const x of [side*8.38,side*15.98]) {
      bench(x,BENCH_Z,furniture); solid(x,BENCH_Z,2.06,.67);
    }
  }
  for(const x of [EMPTY_X,PAIR_X]){
    bench(x,BENCH_Z,furniture);solid(x,BENCH_Z,2.06,.68);
  }
  furniture.finish(scene,'三头卷花灯 · 栗木长椅');
  lamps.finish(scene,'路灯暖光',glow,clock);
  // Contact shadows are painted on the promenade, under the physical furniture.
  const contact=new Paint();
  for(const b of colliders){
    const {min,max}=b;
    if(Math.abs((min.z+max.z)/2-BENCH_Z)>.001)continue;
    const x=(min.x+max.x)/2;
    const d=max.x-min.x;
    contact.ball(x,WALK_Y+.028,BENCH_Z-.014,d*.582,.007,d>1?.324:.188,'#838087',16);
    if(d>1)for(const side of [-1,1])contact.ball(x+side*.85,WALK_Y+.029,BENCH_Z,.169,.012,.319,'#645e62',12);
  }
  contact.finish(scene,'长椅下的阴影');
  const emptySeats=[EMPTY_X,-15.98,-8.38,8.38,15.98];
  const seats=emptySeats.map(x=>new THREE.Vector3(x,WALK_Y+1.21,BENCH_Z-.106));
  const update=(time:number)=>{
    clock.value=Math.floor(time*10)/10;
    river(time);people(time);
  };
  update(0);
  return {
    id:'online',name:'等你上线',english:'WAITING FOR YOU',time:'21:36',
    bounds:{minX:-17.32,maxX:17.32,minZ:PIER_END+.29,maxZ:5.76},groundAt:floorAt,colliders,
    blocks(x,z,radius){
      return z<bank+radius && Math.abs(x-PIER_X)>1.12-radius;
    },
    benchSeat(position){
      return seats.find(seat=>Math.abs(position.x-seat.x)<1.36 && Math.abs(position.z-BENCH_Z)<1.25);
    },
    update, ...rendering
  };
}
