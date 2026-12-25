import * as THREE from 'three';
import { Paint, Sparks, glowMap, pixelIcon, sequence, TAU, type Point } from './online-art.ts';
import { autumnFloor, type AutumnClock } from './autumn-coast.ts';

export const SWING_X=2.075, SWING_Z=.53;
const pivot=2.115;

function pillow(parent:THREE.Group,x:number,y:number,rot:number,gold:boolean) {
  const shades=gold?['#c7720d','#eda013','#ffd934','#fff295']:['#8d1811','#b62914','#e74428','#ff8360'];
  const p=new Paint(),n=12;
  const point=(k:number,j:number,s:number):Point=>{
    const u=k/n*2-1,v=j/n*2-1;
    const a=(1-u*u)*(1-v*v);
    return [u*(.189-.047*(1-v*v)),v*(.183-.042*(1-u*u)),s*(.024+.071*a)];
  };
  for(const s of [-1,1]){
    for(let j=0;j<n;j++)for(let k=0;k<n;k++){
      const line=Math.min(k,j,n-j-1,n-k-1)===0;
      const color=line?shades[0]:k%3===0&&j%3===0?shades[1]:(j===n-2||k===1)?shades[3]:shades[2];
      p.quad(point(k,j,s),point(k+1,j,s),point(k+1,j+1,s),point(k,j+1,s),color);
    }
  }
  for(let k=0;k<n;k++)for(const edge of [0,n]){
    p.quad(point(k,edge,1),point(k+1,edge,1),point(k+1,edge,-1),point(k,edge,-1),shades[0]);
    p.quad(point(edge,k,1),point(edge,k+1,1),point(edge,k+1,-1),point(edge,k,-1),shades[0]);
  }
  const mesh=p.finish(parent,gold?'鹅黄抱枕':'红豆抱枕');
  mesh.rotation.set(-.36,0,rot);mesh.position.set(x,y,.051);
}

function blanket(parent:THREE.Group,base:number){
  const p=new Paint(),n=38;
  const place=(k:number,j:number):Point=>{
    const t=k/n,u=j/36,over=Math.max(0,u-.56);
    return [-.191+t*.819+.082*(1-u),base+.04-over*(.39+.42*Math.cos(t*5.1)**2)+.01*Math.sin(t*33),
      -.13+Math.min(u,.56)*.825+over*.12+.008*Math.sin(t*42)];
  };
  for(let k=0;k<n;k++){
    for(let j=0;j<36;j++){
      const color=k%5===1&&j%5===2?'#ffe295':k%5===1?'#ff9a49':j%5===2?'#ff7934':(k%5<2||j%5<2)?'#e13c13':'#ab180d';
      p.quad(place(k,j),place(k+1,j),place(k+1,j+1),place(k,j+1),color);
    }
    if(k%2===0){
      const a=place(k,36);p.rod(a,[a[0]+.006,a[1]-.048-.033*Math.sin(k),a[2]+.01],.008,k%4?'#9c1c0a':'#cf330b',4);
    }
  }
  p.finish(parent,'垂下的红格子流苏毯');
}

function rosette(p:Paint,x:number,y:number,z:number,size:number){
  const s=size;
  for(let k=0;k<5;k++){
    const a=k*TAU/5+.3;
    p.ball(x+.47*s*Math.cos(a),y+.47*s*Math.sin(a),z,s*.56,s*.57,s*.57,k>2?'#b11005':'#e11d04',5);
  }
  p.ball(x,y,z+.44*s,s*.48,s*.48,s*.47,'#9f1405',6);
  p.ball(x-.23*s,y+.26*s,z+.82*s,s*.29,s*.18,s*.14,'#ff9570',5);
}
function creeper(p:Paint,curve:THREE.CatmullRomCurve3,count:number,flowers=true){
  let last=curve.getPoint(0).toArray();
  for(let k=1;k<=count;k++){
    const [x,y,z]=curve.getPoint(k/count).toArray();
    p.rod(last,[x,y,z],flowers?.016:.023,'#69910a',5);
    if(k%2===0){
      const s=k%4===0?1:-1;
      p.quad([x,y,z],[x+.046*s,y+.038,z+.017],[x+.092*s,y+.028,z-.006],[x+.047*s,y-.008,z+.023],
        '#234108','#9bb113','#96ad0f','#366003');
    }
    if(flowers&&k%8===0)rosette(p,x,y,z+.042,.055);
    last=[x,y,z];
  }
}
export function hangingSwing(scene:THREE.Scene){
  const root=new THREE.Group();root.name='红藤秋千';root.position.set(SWING_X,pivot,SWING_Z);scene.add(root);
  const p=new Paint(),base=autumnFloor(SWING_X,SWING_Z)+.453-pivot;
  const dark='#6b280b',front='#c06c21',light='#ffa847',edge='#ffe093';
  const board=(x:number,y:number,z:number,w:number,h:number,d:number)=>{
    p.box(x,y,z,w+.018,h+.016,d+.011,dark,'#aa5515',dark);
    p.box(x,y+.003,z+.008,w,h,d,front,light,'#9a4810',front);
    p.box(x,y+.004,z-d/2-.007,w,h,.005,'#d9802a',light,'#a05310','#92420d');
    p.box(x,y+h*.25,z+d/2+.009,w-.009,h*.31,0,light);
  };
  for(let k=0;k<5;k++){
    const y=base+.119+k*.118;
    board(0,y,-.222-k*.014,1.253-(k===4?.28:0),.093,.069);
  }
  const arch=(i:number,h:number):Point=>[(i/18-.5)*1.317,base+h+.139*Math.sin(i*Math.PI/18),-.241];
  for(let k=0;k<18;k++){
    p.quad(arch(k,.444),arch(k+1,.444),arch(k+1,.565),arch(k,.565),front,front,light,light);
    p.rod(arch(k,.567),arch(k+1,.567),.019,dark);
    p.rod(arch(k,.542),arch(k+1,.542),.012,edge);
  }
  for(let k=-2;k<=2;k++){
    const h=.378+.073*(2-Math.abs(k));
    board(k*.157,base+.067+h/2,-.173,.059,h,.062);
    p.box(k*.157,base+.074+h/2,-.133,.028,h,.018,'#ffde60');
  }
  for(let k=0;k<6;k++)board(0,base-.013,-.209+k*.096,1.344,.059,.083);
  board(0,base-.044,.282,1.345,.09,.06);
  for(const s of [-1,1]){
    const x=s*.646;
    board(x,base+.223,.027,.092,.07,.631);
    board(x,base+.125,.245,.072,.21,.075);
    board(x,base+.252,-.2,.085,.524,.071);
    p.ball(x,base+.218,.353,.038,.039,.033,'#fbe45a');
    for(const t of [-1,1])p.rod([x,base+.57,0],[x,base+.19,t*.243],.014,dark);
    p.rod([x,base+.362,0],[x,.054,0],.026,dark);
    p.rod([x-.009,base+.37,.014],[x-.009,.054,.014],.017,'#e8a738');
    const points=Array.from({length:65},(_,k)=>{
      const a=k*TAU/13+s;
      return new THREE.Vector3(x+.046*Math.cos(a),.056+(base+.39)*k/64,.046*Math.sin(a));
    });
    creeper(p,new THREE.CatmullRomCurve3(points),44);
    for(let i=0;i<3;i++)p.rod([x-.041+i*.041,-.004,.063],[x-.041+i*.041,.156,-.078],.023,'#98731c');
  }
  p.finish(root,'蜜色木条和玫瑰藤绳');
  blanket(root,base);
  pillow(root,-.422,base+.199,.45,false);pillow(root,.282,base+.221,-.608,true);
  const eye=new THREE.Vector3();
  return {
    eye,
    update(t:number){
      root.rotation.x=.037*Math.sin(t*1.64+.6);
      eye.set(0,base+.884,-.056).applyQuaternion(root.quaternion).add(root.position);
    }
  };
}

type Limb = [number,number,number,number];
function bark(scene:THREE.Scene){
  const vertex:number[]=[],normals:number[]=[],uv:number[]=[],idx:number[]=[];
  const rand=sequence(1076);
  function grow(points:Limb[],sides=11){
    const line=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    const n=(points.length-1)*4;
    const {normals:ns,binormals:bs}=line.computeFrenetFrames(n,false);
    const start=vertex.length/3,offset=rand()*52;
    for(let k=0;k<=n;k++){
      const t=k/n,l=Math.min(points.length-2,Math.floor(k/4));
      const r=THREE.MathUtils.lerp(points[l][3],points[l+1][3],(k-l*4)/4);
      const v=line.getPoint(t);
      for(let j=0;j<=sides;j++){
        const a=j/sides*TAU+.13*Math.sin(t*9+offset);
        const normal=ns[k].clone().multiplyScalar(Math.cos(a)).addScaledVector(bs[k],Math.sin(a));
        const pt=v.clone().addScaledVector(normal,r*(1+.069*Math.sin(a*4+t*10+offset)));
        vertex.push(...pt.toArray());normals.push(...normal.toArray());uv.push(j/sides*TAU+offset,t*points.length);
        if(k>0&&j>0){
          const m=start+k*(sides+1)+j;
          idx.push(m,m-1,m-sides-2,m,m-sides-2,m-sides-1);
        }
      }
    }
    return line;
  }
  function finish(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertex,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(idx);
    const material=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,
      vertexShader:`
      varying vec3 n;varying vec3 v;varying vec2 stroke;
      void main(){n=normal;v=cameraPosition-position;stroke=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`
      varying vec3 n;varying vec3 v;varying vec2 stroke;
      void main(){
        vec3 N=normalize(n);float eye=abs(dot(normalize(v),N));
        float a=stroke.x+.12*sin(stroke.y*3.2+stroke.x*2.);
        float grain=.09*sin(a*9.+stroke.y*1.1)+.074*sin(a*5.+stroke.y*.68);
        float q=dot(N,normalize(vec3(-.87,.66,.48)))+grain;
        vec3 c=q<-.57?vec3(.33,.085,.013):q<-.12?vec3(.43,.137,.014):
          q<.28?vec3(.503,.192,.025):q<.7?vec3(.595,.264,.04):vec3(.69,.345,.069);
        float ripple=sin(a*14.+stroke.y*.68);
        if(ripple<-.82 && q<.65)c*=.82;
        if(eye<.34)c=vec3(.322,.083,.022);
        if(eye<.2)c=vec3(.244,.045,.009);
        gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
      }`
    });
    const mesh=new THREE.Mesh(geo,material);mesh.name='旧枫树 · 扭转的枝干和树根';scene.add(mesh);
  }
  return {grow,finish};
}

function birdhouse(p:Paint,x:number,y:number,z:number,blue:boolean){
  const r=blue?.181:.165,dark='#5e1d07',gold='#ffca71',wood='#cd7e30';
  for(let k=0;k<21;k++){
    const a=k*TAU/21;
    p.rod([x+Math.sin(a)*r*1.8,y-.04,z+Math.cos(a)*r*1.31],
      [x+Math.sin(a-.77)*r*1.49,y+.011,z+Math.cos(a-.77)*r*1.23],.013,k%3?'#edac31':'#ae550a');
  }
  p.box(x,y+r*.64,z,r*1.68,r*1.28,r*1.6,gold,wood,wood);
  const front=z+r*.82;
  for(const s of [-1,1]){
    p.box(x+s*r*.8,y+r*.62,front,.019,r*1.29,.026,dark);
    p.rod([x+s*r*.81,y+r*1.19,front],[x,y+r*1.95,front],.014,dark);
    p.quad([x,y+r*1.98,front],[x+s*r*.85,y+r*1.22,front],[x+s*r*.85,y+r*1.17,front],[x,y+r*1.17,front],gold);
    for(let k=0;k<4;k++){
      const a=z-r+k*r*.5,b=a+r*.51;
      const c=blue?(k%2?'#167aa2':'#16b4c9'):(k%2?'#d8380a':'#ff6822');
      p.quad([x,y+r*2,a],[x,y+r*2,b],[x+s*r*1.139,y+r*1.14,b],[x+s*r*1.139,y+r*1.14,a],c,c,blue?'#0d4d64':'#af2009',c);
      p.rod([x,y+r*2.01,b],[x+s*r*1.146,y+r*1.14,b],.013,k===3?dark:blue?'#0c4c6e':'#942208');
    }
  }
  for(const s of [-1,1]){
    for(let k=-1;k<=1;k++)p.box(x+s*r*.851,y+r*.614,z+k*r*.529,.009,r*1.217,.012,'#8b4613');
    p.box(x+s*r*.857,y+r*.07,z,.019,.02,r*1.63,'#6e310e');
  }
  p.box(x,y+.005,front,r*1.73,.023,.025,dark);
  p.ball(x,y+r*.951,front+.011,.057,.066,.008,dark);
  p.ball(x,y+r*.945,front+.018,.039,.049,.008,'#8c4216');
  p.rod([x,y+r*.49,front],[x,y+r*.49,front+.066],.012,wood);
  if(!blue){
    p.ball(x-.024,y+r*2.184,z+.023,.083,.063,.054,'#ff9f09');
    p.ball(x-.032,y+r*2.189,z+.061,.049,.033,.03,'#f8790a');
    p.ball(x+.036,y+r*2.457,z+.028,.053,.051,.05,'#ffce21');
    p.ball(x+.058,y+r*2.486,z+.072,.012,.013,.009,'#5d1d0a');
    p.rod([x+.078,y+r*2.427,z+.031],[x+.119,y+r*2.389,z+.042],.014,'#bc3612');
  }
}
export function oldMaple(scene:THREE.Scene,clock:AutumnClock){
  const {grow,finish}=bark(scene),rand=sequence(899),p=new Paint();
  const red=new Sparks(),amber=new Sparks(),gold=new Sparks(),spark=new Sparks();
  function branch(points:Limb[],leaves=0,twigs=0){
    const spline=grow(points,points[0][3]>.13?13:7);
    for(let i=0;i<leaves;i++){
      const t=.05+.94*rand(), v=spline.getPoint(t);
      const x=v.x+(rand()-.5)*.18,z=v.z+(rand()-.5)*.18;
      const y=v.y-.027-rand()*.134;
      p.rod(v.toArray(),[x,y,z],.006,'#773308',4);
      const w=.098+rand()*.11,cl=rand();
      (cl<.48?red:cl<.82?amber:gold).add(x,y-.28*w,z,w,w*.97,'#ffffff');
      if(cl>.882)spark.add(x-.012,y-.234*w,z+.019,w*1.2,w*1.2,cl>.948?'#ffbed6':'#fff494',.82,cl*437.);
    }
    for(let k=0;k<twigs;k++){
      const t=.214+rand()*.719,v=spline.getPoint(t);
      const dx=-.12-rand()*.27,dy=(rand()-.55)*.46,dz=(rand()-.5)*.46;
      branch([[v.x,v.y,v.z,.028],[v.x+dx*.5,v.y+dy*.34,v.z+dz*.45,.018],
        [v.x+dx,v.y+dy,v.z+dz,.004]],2+Math.floor(rand()*2));
    }
  }
  branch([[3.92,-.56,.63,.636],[3.76,.08,.555,.463],[3.91,.53,.63,.42],[3.619,.879,.546,.44],
    [3.574,1.306,.47,.432],[3.693,1.94,.52,.314],[3.749,2.568,.515,.259],[3.52,3.15,.67,.162],[3.773,4.145,.52,.06],[3.6,4.541,.498,.002]],14,6);
  for(let k=0;k<10;k++){
    const a=k*TAU/10,r=.926+rand()*.724;
    const x=3.87+r*Math.cos(a),z=.62+.61*r*Math.sin(a);
    branch([[3.8,.069,.57,.215],[(3.87+x)/2,-.293,(.62+z)/2,.158],[x,autumnFloor(x,z)-.026,z,.008]]);
  }
  branch([[3.64,1.328,.47,.312],[3.277,1.602,.496,.25],[3.119,1.867,.43,.187],[2.769,1.98,.502,.164],
    [2.521,2.129,.54,.158],[2.053,2.112,.492,.121],[1.711,2.171,.517,.139],[1.394,2.105,.52,.09],
    [1.241,1.95,.563,.066],[.935,1.874,.573,.048],[.604,1.808,.517,.019],[.318,1.746,.433,.003]],9,4);
  branch([[1.464,2.13,.498,.083],[1.221,1.92,.545,.057],[1.049,1.697,.478,.052],[.931,1.401,.441,.017],[.824,1.162,.481,.003]],7,2);
  branch([[2.608,2.073,.46,.088],[2.534,1.816,.447,.061],[2.222,1.796,.482,.054],[1.993,1.624,.466,.028],[1.551,1.553,.494,.002]],6,2);
  branch([[2.088,2.125,.451,.13],[1.676,2.352,.48,.094],[1.449,2.457,.415,.069],[1.139,2.473,.528,.056],
    [.723,2.726,.575,.042],[.325,2.801,.513,.023],[-.083,3.073,.489,.004]],10,5);
  branch([[1.637,2.367,.468,.081],[1.247,2.293,.455,.053],[.827,2.317,.418,.038],[.612,2.494,.485,.012],[.396,2.599,.476,.003]],7,2);
  branch([[2.313,2.095,.491,.113],[2.12,2.418,.536,.079],[1.862,2.613,.573,.066],[1.641,2.983,.582,.049],[1.078,3.41,.522,.01]],10,4);
  branch([[3.277,1.65,.522,.134],[3.132,2.014,.535,.142],[3.311,2.358,.498,.124],[3.084,2.58,.445,.085],
    [2.78,2.69,.398,.06],[2.67,3.028,.471,.038],[2.379,3.261,.341,.009]],14,3);
  branch([[3.274,2.338,.53,.082],[2.987,2.311,.51,.065],[2.62,2.477,.562,.051],[2.265,2.795,.52,.038],[2.145,3.19,.573,.009]],7,3);
  for(let i=0;i<15;i++){
    const a=-1.6+rand()*3.4,h=1.55+rand()*1.81;
    const x=3.704+2.19*Math.cos(a),z=.485+1.64*Math.sin(a);
    branch([[3.681,h,.493,.168],[(x+3.66)/2,h+.446+rand()*.58,(z+.53)/2,.096],
      [x,h+.723+rand(),z,.034],[x+.385,h+1.75,z+.41,.01]],8,2);
  }
  // Secondary twigs are behind the first fork, so they open into parallax on the path.
  branch([[2.938,2.367,.181,.081],[2.547,2.417,.069,.063],[2.043,2.699,-.112,.043],[1.454,2.829,.044,.012],[1.117,2.932,-.126,.003]],9,3);
  branch([[1.141,2.45,.49,.061],[.937,2.36,.278,.041],[.846,2.221,.129,.022],[.51,2.111,.105,.004]],6,1);
  finish();
  birdhouse(p,2.357,2.151,.652,true);
  const redHouse=new Paint();birdhouse(redHouse,0,0,0,false);
  const house=redHouse.finish(scene,'一只歇脚的黄鸟');house.rotation.y=-1.042;house.position.set(2.964,1.548,.925);
  p.rod([3.478,1.413,.65],[2.891,1.483,.942],.076,'#983f0b');
  p.rod([2.747,2.072,.57],[2.309,2.089,.671],.057,'#863804');
  const vine=[ [3.20,-.33,.874],[3.539,-.31,1.197],[3.997,-.225,1.243],[4.182,-.022,.864],
    [3.981,.177,1.021],[3.493,.238,.995],[3.394,.374,.823],[3.597,.532,1.042],
    [3.982,.612,1.129],[4.1,.794,.92],[3.858,.918,1.036],[3.318,1.087,.956],
    [3.143,1.266,.766],[3.326,1.492,.898],[3.437,1.802,.844],[3.084,1.995,.634],[3.043,2.181,.385] ];
  creeper(p,new THREE.CatmullRomCurve3(vine.map(([x,y,z])=>new THREE.Vector3(x,y,z))),117,false);
  for(const [x,y,z] of [[3.545,.39,.923],[3.359,1.12,.895],[3.77,.852,.945]]){
    for(let k=0;k<14;k++){
      const at=(a:number):Point=>[x+.077*Math.cos(a),y+.143*Math.sin(a),z+.03*Math.cos(a)];
      p.rod(at(k*TAU/14),at((k+1)*TAU/14),.018,k<8?'#703008':'#c1680e',5);
    }
  }
  p.finish(scene,'鸟屋 · 红屋顶和蓝屋顶');
  const icon=(d:string,m:string,f:string)=>pixelIcon(['......d....','.....dd....','..d..dm...d','..ddddmddd.','..dmfmmmd..','.ddmfmmmdd.','dmmmfmmmd..','.ddmmmd....','...ddd.....','....d......'],{d,m,f});
  red.finish(scene,'枝头朱红叶',icon('#831000','#e42a0d','#ff9749'),clock,false);
  amber.finish(scene,'枝头琥珀叶',icon('#b44000','#ff8200','#ffd64d'),clock,false);
  gold.finish(scene,'透光叶',icon('#e37907','#ffa00a','#ffec5c'),clock,false);
  spark.finish(scene,'叶脉透过的碎光',glowMap(true),clock);
}
