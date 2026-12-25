import * as THREE from 'three';
import {StreetKit} from './courtyard-kit.ts';
import type {Campus} from './school-buildings.ts';

const white='#f4e7ce',green='#276653',tau=Math.PI*2;
function stripe(k:StreetKit,x:number,z:number,w:number,d:number){
  k.box(x,.048,z,w,.012,d,white);
}
function hoop(k:StreetKit,s:number){
  const z=s*13.76;
  k.box(0,.17,z,1.25,.34,1.1,green);
  k.box(0,.353,z,1.31,.057,1.14,'#3d7b63','metal');
  for(const dx of [-.51,.51])for(const dz of [-.41,.41]){
    k.piece('post',dx,.391,z+dz,.039,.032,.039,'#929a8f','metal');
    k.rod([dx,.385,z+dz],[0,1.17,z],.032,green);
  }
  k.box(0,1.77,z,.17,3.32,.21,green);
  k.rod([0,1.36,z],[0,3.37,s*11.82],.092,green);
  for(const dx of [-.62,.62])k.rod([0,3.18,z],[dx,3.53,s*11.86],.045,green);
  k.box(0,3.45,s*11.8,1.82,1.08,.1,'#f4f0de');
  for(const x of [-.87,-.3,.3,.87])k.box(x,3.45,s*11.74,.04,Math.abs(x)>.5?1:.44,.02,green);
  for(const d of [-.5,-.22,.22,.5])k.box(0,3.45+d,s*11.74,Math.abs(d)>.3?1.78:.62,.045,.02,green);
  for(const x of [-.74,.74])for(const y of [3.11,3.79]){
    k.piece('post',x,y,s*11.723,.024,.034,.024,'#888a7c','metal',0,Math.PI/2);
    k.rod([x,y,s*11.87],[0,3.22,z],.025,green);
  }
  for(const x of [-.88,.88])k.box(x,3.45,s*11.87,.052,1.1,.062,green);
  k.box(0,3.06,s*11.65,.12,.064,.19,'#c94522');
  const ring=k.mesh(new THREE.TorusGeometry(.226,.019,8,36),0,3.05,s*11.35,'metal','#e34721');
  ring.rotation.x=Math.PI/2;
  for(let i=0;i<12;i++)for(let j=0;j<4;j++)for(const step of [-1,1]){
    const a=tau*(i+(j%2)*.5)/12,b=a+step*tau/24;
    const r=.226-.024*j;
    k.rod([r*Math.cos(a),3.05-.105*j,s*11.35+r*Math.sin(a)],
      [(r-.024)*Math.cos(b),2.945-.105*j,s*11.35+(r-.024)*Math.sin(b)],.0055,white);
  }
}
function basketball(ctx:Campus){
  const cx=28,cz=-17;
  const k=new StreetKit(ctx.scene,'水泥篮球场 · 双向球架',ctx.atlas,ctx.surfaces);
  k.group.position.set(cx,0,cz);
  k.box(0,.008,0,17,.045,29.5,'#689788','asphalt');
  for(const s of [-1,1]){
    stripe(k,7.5*s,0,.067,26);stripe(k,0,13*s,15,.067);
    k.box(0,.036,s*10.1,4.88,.009,5.8,'#c47050','asphalt');
    for(const dx of [-2.44,2.44])stripe(k,dx,s*10.1,.067,5.8);
    stripe(k,0,s*7.2,4.88,.067);
    k.mesh(new THREE.RingGeometry(1.76,1.83,64).rotateX(-Math.PI/2),0,.054,s*7.2,'paint',white);
    const arc=new THREE.RingGeometry(6.36,6.43,96,1,s===1?0:Math.PI,Math.PI);
    k.mesh(arc.rotateX(-Math.PI/2),0,.054,s*11.35,'paint',white);
    for(const x of [-6.4,6.4])stripe(k,x,s*12.17,.07,1.66);
    hoop(k,s);ctx.block(cx,cz+s*13.76,1.25,1.1);
  }
  stripe(k,0,0,15,.067);
  k.mesh(new THREE.RingGeometry(1.76,1.83,64).rotateX(-Math.PI/2),0,.054,0,'paint',white);
  ctx.details.shade(k.group,-4,.034,6,.46,.36,.76);
  for(const s of [-1,1])ctx.details.shade(k.group,0,.034,13.76*s,2.4,2.2,.59);
  k.piece('ball',-4,.151,6,.12,.12,.12,'#ad4f22');
  for(const a of [0,Math.PI/2])k.mesh(new THREE.TorusGeometry(.119,.004,4,24),-4,.151,6,'paint','#442e25').rotation.y=a;
  for(const side of [-1,1]){
    const points=Array.from({length:48},(_,i)=>{
      const a=tau*i/48,h=side*(.048+.029*Math.sin(2*a)),r=Math.sqrt(.119**2-h*h);
      return new THREE.Vector3(r*Math.cos(a),h,r*Math.sin(a));
    });
    k.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points,true),48,.0035,4,true),-4,.151,6,'paint','#462e20');
  }
  // Ball-stop fences behind each baseline, open at the sides.
  const net=document.createElement('canvas');net.width=net.height=64;
  const g=net.getContext('2d')!;g.strokeStyle='#537c6d';g.lineWidth=3;
  g.beginPath();g.moveTo(0,0);g.lineTo(64,64);g.moveTo(0,64);g.lineTo(64,0);g.stroke();
  const map=new THREE.CanvasTexture(net);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const wire=new THREE.MeshStandardMaterial({map,transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide});
  for(const s of [-1,1]){
    const z=15.04*s;
    // Leave a walk-through gate on the route from the court to the lab.
    for(const [a,b] of (s===-1?[[-7.28,-1.98],[-.28,7.28]]:[[-7.28,7.28]])){
      const width=b-a,n=Math.ceil(width/3.68);
      for(let i=0;i<=n;i++){
        const x=a+i*width/n;
        k.piece('post',x,1.66,z,.049,3.32,.049,green,'metal');
        k.piece('post',x,.15,z,.123,.3,.123,'#a8a492');
      }
      for(const y of [.14,1.66,3.23])k.rod([a,y,z],[b,y,z],.025,green);
      const panel=new THREE.Mesh(new THREE.PlaneGeometry(width,3.09),wire);
      const uv=panel.geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*width*5.4,uv.getY(i)*17);
      panel.position.set((a+b)/2,1.685,z);k.group.add(panel);
      ctx.block(cx+(a+b)/2,cz+z,width+.085,.15);
    }
  }
  k.finish();
}
function track(ctx:Campus){
  const cz=-28;
  const k=new StreetKit(ctx.scene,'煤渣跑道 · 足球场',ctx.atlas,ctx.surfaces);
  k.group.position.set(-34,0,cz);
  const field='#91a455',clay='#bd6948';
  function bend(r:number,h:number,color:string){
    k.box(0,h-.02,0,2*r,.04,26,color,'asphalt');
    for(const s of [-1,1]){
      const half=new THREE.CircleGeometry(r,64,s===1?Math.PI:0,Math.PI);
      const mesh=k.mesh(half.rotateX(-Math.PI/2),0,h,13*s,'asphalt',color);
      mesh.castShadow=false;
    }
  }
  bend(13,.02,clay);bend(8.6,.037,field);
  for(let lane=0;lane<=4;lane++){
    const r=8.62+1.085*lane;
    for(const s of [-1,1]){
      const g=new THREE.RingGeometry(r-.029,r+.029,72,1,s===1?Math.PI:0,Math.PI);
      k.mesh(g.rotateX(-Math.PI/2),0,.052,13*s,'paint',white);
      stripe(k,r*s,0,.058,26);
    }
    if(lane<4){
      const n=k.sign([String(lane+1)],r+.55,.057,10.82,.82,1.02,white,'#00000000');
      n.rotation.x=-Math.PI/2;
    }
  }
  stripe(k,10.8,10,4.39,.086);
  stripe(k,0,0,14,.062);
  k.mesh(new THREE.RingGeometry(2.98,3.05,64).rotateX(-Math.PI/2),0,.055,0,'paint',white);
  for(const s of [-1,1]){
    stripe(k,s*7,0,.065,31);stripe(k,0,15.5*s,14,.065);
    stripe(k,0,11.5*s,9,.065);
    for(const dx of [-4.5,4.5])stripe(k,dx,13.5*s,.065,4);
    for(const dx of [-2,2]){
      k.rod([dx,.04,15.5*s],[dx,2.12,15.5*s],.055,white);
      k.rod([dx,.04,17*s],[dx,2.12,15.5*s],.035,white);
      ctx.block(-34+dx,cz+16.25*s,.12,1.55);
    }
    k.rod([-2,2.12,15.5*s],[2,2.12,15.5*s],.055,white);
    for(let i=0;i<=20;i++)k.rod([-2+i*.2,.04,17*s],[-2+i*.2,2.12,15.5*s],.007,white);
    for(let i=0;i<10;i++)k.rod([-2,.04+i*.208,(17-.15*i)*s],[2,.04+i*.208,(17-.15*i)*s],.007,white);
    ctx.block(-34,cz+16.6*s,4,1.15);
  }
  // Concrete bleachers and the old sports-day rostrum by the west wall.
  for(const s of [-1,1]){
    for(const x of [-7.15,7.15]){
      const z=s*15.58;
      k.rod([x,.04,z],[x,1.28,z],.015,white);
      k.box(x+.171,1.17,z,.345,.205,.018,'#d59025');
    }
  }
  for(let i=0;i<17;i++){
    const z=(i-8)*1.34;
    if(Math.abs(z)<3.4)continue;
    for(let j=0;j<4;j++){
      for(const h of [-.16,0,.16])k.box(-14.1-j*.74+h,.388+.31*j,z,.148,.067,1.282,'#ba7946');
      for(const side of [-1,1])k.box(-14.26-j*.74,.405+.31*j,z+side*.53,.29,.16,.043,'#516758');
    }
  }
  k.box(-15.14,1.32,0,3.42,.16,7.24,'#a86548','tile');
  k.box(-13.54,.756,0,.26,1.429,7.25,'#a7583e','brick');
  k.box(-13.74,1.92,0,.23,1.03,7.24,'#c49a6a','tile');
  k.box(-13.74,2.47,0,.36,.11,7.39,white);
  k.sign(['向 阳 路 小 学','第 八 届 春 季 运 动 会'],-13.61,1.94,0,6.84,.94,'#ffdf94','#b03527',Math.PI/2);
  for(const z of [-3.4,3.4]){
    for(const x of [-16.4,-13.78])k.piece('post',x,2.96,z,.075,3.18,.075,green,'metal');
    k.rod([-16.41,3.41,z],[-13.14,4.74,z],.045,green);
    k.rod([-13.78,3.44,z],[-12.97,4.63,z],.047,green);
    ctx.details.add(k.group,'Horn',-13.46,4.04,z,Math.PI/2);
  }
  for(let i=0;i<34;i++){
    k.box(-14.86,4.63,(i-16.5)*.251,4.23,.12,.25,i%2?'#367e77':'#45897e','metal');
    k.box(-14.86,4.702,(i-16.5)*.251,4.24,.049,.035,'#30665e','metal');
  }
  k.box(-12.74,4.55,0,.1,.31,8.59,green);
  for(const z of [-.62,.64]){
    k.rod([-13.79,2.49,z],[-13.79,2.87,z],.018,'#3d4843');
    k.rod([-13.79,2.87,z],[-13.95,2.94,z],.023,'#3d4843');
    k.piece('ball',-13.95,2.94,z,.061,.047,.047,'#232e2b');
  }
  for(let i=0;i<4;i++){
    k.box(-14.1-i*.74,.155*(i+1),0,.75,.31*(i+1),23,'#bbb29b','paving');
    k.box(-14.1-i*.74,.31*(i+1),0,.72,.033,23,i%2?'#a05440':'#d49d6d');
  }
  ctx.block(-49.2,cz,3,23);
  k.finish();
}
export function sports(ctx:Campus){
  basketball(ctx);track(ctx);
  const k=new StreetKit(ctx.scene,'体育角 · 双杠和乒乓球台',ctx.atlas,ctx.surfaces);
  for(let i=0;i<3;i++){
    const x=39+i*3.6;
    for(const dx of [-.57,.57])for(const dz of [-1,1])k.box(x+dx,.38,-20+dz,.12,.76,.12,'#848882');
    k.box(x,.76,-20,1.53,.1,2.74,'#316881');
    for(const dx of [-.74,0,.74])k.box(x+dx,.815,-20,.025,.01,2.74,white);
    k.box(x,.9,-20,1.8,.18,.02,'#5c716c');k.box(x,1,-20,1.8,.02,.02,white);
    for(const dz of [-1.34,1.34])k.box(x,.816,-20+dz,1.5,.011,.022,white);
    for(const dx of [-.85,.85])k.box(x+dx,.885,-20,.04,.27,.044,'#464f4e');
    for(let j=-15;j<=15;j++)k.box(x+j*.054,.914,-19.985,.008,.141,.009,'#d9d5c6');
    if(i===0){
      k.piece('post',x+.37,.844,-19.08,.096,.021,.102,'#c2432a','paint');
      k.box(x+.37,.845,-18.928,.043,.028,.137,'#ab824f');
      k.piece('ball',x+.15,.836,-19.27,.021,.021,.021,'#ffecb6');
    }
    ctx.block(x,-20,1.53,2.74);
    for(const side of [-1,1]){
      for(const dz of [-1.2,1.2])k.rod([x+side*.31,0,-10+dz],[x+side*.31,1.28,-10+dz],.046,'#23749a');
      k.rod([x+side*.31,1.28,-11.4],[x+side*.31,1.28,-8.6],.041,'#dc7135');
    }
    ctx.block(x,-10,.72,2.8);
  }
  k.finish();
}
