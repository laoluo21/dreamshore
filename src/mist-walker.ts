import * as THREE from 'three';
import {Batch,WEAVE,SKIRT,SKIN,HAIR,ENAMEL,STEEL,RUBBER,norm,sub} from './mist-kit.ts';
import {sat,smooth,mix,seed,TAU,level,type XYZ} from './mist-plan.ts';
import type {Finish} from './mist-light.ts';

const gown=0xaaa398,ribbon=0xb3aa99,shadow=0x6e675a,skin=0x80573f,hair=0x121616;
const s=Math.sin,c=Math.cos;
const centre=(a:number)=>Math.max(c(a),0);
const fold=(a:number,y:number)=>Math.sin(9*a+.7*y+.25*Math.sin(a*3))*.42+Math.sin(15*a-.63*y+.84*Math.cos(4*a+y))*.42+Math.cos(23*a+.52*y)*.16;
function smoothPath(points:XYZ[],n:number){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  return curve.getPoints(n).map(p=>p.toArray() as XYZ);
}
function lock(b:Batch,nodes:XYZ[],thickness:number,col:number,n=13){
  const p=smoothPath(nodes,n);
  b.sweep(p,p.map((_,j)=>thickness*(.07+.93*(1-Math.pow(j/n,1.66)))),col,HAIR,5);
}

/** Tiny flattened strips with a camber and a turn in their broad face, including
 * the two free ends at the waist. Ribbon loops remain open on close inspection. */
function tie(b:Batch,y:number,z:number,scaleBy:number,length:number){
  for(const k of [-1,1]){
    const path=smoothPath([[0,y,z],[k*.046*scaleBy,y+.023*scaleBy,z+.012],
      [k*.076*scaleBy,y+.008*scaleBy,z+.023],[k*.067*scaleBy,y-.024*scaleBy,z+.026],[k*.018*scaleBy,y-.008,z+.02]],13);
    b.shell(10,path.length-1,(a,t,j)=>{
      const pos=path[j],tangent=norm(sub(path[Math.min(j+1,path.length-1)],path[Math.max(j-1,0)]));
      const w=.007+.006*Math.sin(t*Math.PI);
      return [pos[0]+tangent[1]*c(a)*w,pos[1]-tangent[0]*c(a)*w,pos[2]+s(a)*.0025+.014*c(a)*c(4*t)];
    },ribbon,WEAVE,1,1,(a,t)=>.74+.21*c(1.84*a+t*3)+.089*c(t*18));
    const l=length*(k<0?.78:1.03);
    b.shell(12,17,(a,t)=>{
      const w=.010+.011*t+.004*s(t*9),x=k*(.009+.033*t+.012*s(5*t+.2)+.024*t*t)+.019*t;
      const drape=y<1.15?.081*t:0;
      return [x+w*s(a),y-l*t+.013*t*t*s(a)*k,z+.021+drape+.003*c(a)+.009*s(t*8+k)+.011*s(a)*c(6*t)];
    },gown,WEAVE,1,1,(a,t)=>.90-.16*Math.cos(a*3+t*5));
  }
  b.ball(0,y,z+.017,.017,.015,.015,ribbon,WEAVE);
}

function sewing(b:Batch){
  // Shoulders, the open scoop down to the bow, and the much higher front neck.
  b.shell(64,12,(a,t)=>{
    const v=s(a),u=c(a),width=.104+.058*s(t*1.91);
    const y=1.109+.311*t-.047*Math.pow(Math.abs(v),3)*t;
    return [v*width,y,u*(.067+.017*s(t*2.8))-.010];
  },skin,SKIN,1,1,(_a,t)=>.75+.25*t);
  b.shell(44,8,(a,t)=>{
    const r=.055+.052*Math.pow(1-t,3)+.005*t;
    return [s(a)*r,1.375+t*.175,c(a)*r*.98-.023];
  },skin,SKIN);
  function bodice(a:number,t:number):XYZ{
    const u=c(a),v=s(a),back=Math.max(0,u),front=Math.max(0,-u);
    const dip=.128*Math.pow(back,2.36)+.046*Math.pow(front,4);
    const y=1.086+(.342-dip)*t-.007*Math.pow(v,8)*t;
    const r=.132+.065*s(t*1.65)+.013*Math.sin(3.2*t)-.006*smooth(.7,1,t);
    const fold0=.0052*s(a*16+3*t)+.0073*s(a*9-1.24*t+.8)+.0038*s(a*27-3*t);
    const d=.091+.033*s(Math.PI*t)+.029*front*smooth(.12,.7,t)-.014*t;
    const part=.0048*s(34*t+2.3*v)*Math.pow(1-t,2);
    return [v*(r+fold0+part),y,u*(d+fold0+part)-.01+.014*t*back];
  }
  b.shell(94,25,bodice,gown,WEAVE,1,1,(a,t)=>.753+.079*t+.092*s(14*a+2*t)+.045*s(11*a-4*t));
  const edge=Array.from({length:91},(_,i)=>bodice(i*TAU/90,1));
  b.sweep(edge,.0051,ribbon,WEAVE,5);
  for(const k of [-1,1]){
    b.sweep(Array.from({length:26},(_,j)=>bodice((k*.89)*(1.3-j*.012),j/25)),.0026,shadow,WEAVE,4);
    b.sweep(smoothPath([[k*.079,1.294,.086],[k*.034,1.265,.122],[k*.004,1.251,.126]],6),.0052,ribbon,WEAVE,5);
  }
  for(let j=0;j<5;j++)b.ball(0,1.15+j*.027,.106+j*.002,.0055,.0055,.0044,ribbon,WEAVE,7,4);
  b.shell(68,8,(a,t)=>[s(a)*(.141+.004*s(t*11+a)),1.078+t*.059+.004*s(4*a+2),c(a)*(.10+.004*s(13*t+a))-.007],ribbon,WEAVE);
  tie(b,1.260,.114,.92,.105);
  tie(b,1.106,.101,.83,.205);
}

function face(b:Batch){
  // Jaw, temple, hairline. The face points down the road (−z).
  const profiles=[
    [1.476,.018,.029,-.064],[1.495,.051,.059,-.043],[1.529,.072,.081,-.033],
    [1.576,.084,.092,-.03],[1.607,.083,.096,-.026],[1.659,.079,.086,-.021],[1.685,.058,.059,-.014],[1.704,.005,.006,-.009],
  ];
  b.shell(40,profiles.length-1,(a,_t,j)=>{
    const [y,w,d,z]=profiles[j];return [s(a)*w,y,c(a)*d+z];
  },skin,SKIN);
  b.ball(0,1.546,-.121,.013,.022,.014,0x976148,SKIN);
  b.ball(0,1.521,-.115,.02,.004,.003,0x69382c,SKIN);
  for(const side of [-1,1]){
    b.ball(.081*side,1.554,-.015,.014,.026,.015,skin,SKIN);
    b.ball(.029*side,1.566,-.117,.014,.0036,.003,0x261f1b,SKIN);
    b.bar([side*.014,1.585,-.121],[side*.048,1.588,-.109],.003,hair,6,HAIR);
    b.ball(side*.083,1.529,-.012,.0039,.004,.0041,0xb3a381,STEEL);
  }
  const rnd=seed(1894);
  b.shell(60,19,(a,t)=>{
    const u=c(a),angle=mix(-.18-1.02*centre(a)+.71*Math.max(0,-u),1.568,t);
    const r=c(angle)*(.103+.003*s(a*12+t*3)+.002*s(a*21-t*5));
    return [r*s(a),1.602+.118*s(angle),-.009+u*r*1.19];
  },hair,HAIR,2,1,(a,t)=>.94+.15*s(a*7+t*2.3));
  b.ball(.009,1.554,.095,.083,.073,.065,0x101415,HAIR,24,15);
  for(let j=0;j<28;j++){
    const a=TAU*j/28,k=.084+rnd()*.014;
    lock(b,[[k*s(a),1.587+.045*c(a),.024],[.081*s(a+.19),1.546+.063*c(a),.089],[.053*s(a+.72),1.536+.064*c(a+.72),.144],[.019,1.525,.119]],.010+rnd()*.011,[0x111415,0x151717,0x181a18][j%3]);
  }
  for(let i=0;i<21;i++){
    const x=(rnd()-.5)*.095,y=1.313+rnd()*.169,z=.114+rnd()*.025;
    lock(b,[[x*.91,1.55,.112],[x,1.49,.125],[x*.78+.015,1.436,z-.024],[x*.62-.003,1.386,z],[x*.62-.006+(rnd()-.5)*.038,y,.114+rnd()*.033]],.003+rnd()*.007,hair);
  }
  for(let j=0;j<29;j++){
    const side=j%2?1:-1,h=1.43+rnd()*.084;
    lock(b,[[side*.083,1.602,-.046],[side*.091,1.566,.007],[side*(.089+rnd()*.036),1.525,.029],[side*(.095+rnd()*.034),h,.023+rnd()*.064]],.0011+.0023*rnd(),hair,8);
  }
  // A few irregular strands escape the knot at the nape.
  for(let j=0;j<18;j++){
    const side=j%3===0?1:-1,k=rnd(),end=.104+.061*k;
    lock(b,[[side*.063,1.572,.057],[side*.09,1.559,.084],
      [side*(end-.02),1.543-.031*rnd(),.119],[side*end,1.471+.086*rnd(),.115+.04*rnd()]],
      .0014+.0023*rnd(),0x181613,9);
  }
  for(let j=0;j<18;j++){
    const a=rnd()*TAU;
    lock(b,[[s(a)*.034,1.708,c(a)*.048],[s(a+.2)*.091,1.675+rnd()*.016,c(a+.2)*.087],[s(a+.26)*.11,1.594,c(a+.26)*.126]],.0018,0x24241f,10);
  }
}

function makeArm(side:number,finish:Finish){
  const group=new THREE.Group(),b=new Batch();
  group.position.set(.174*side,1.356,-.008);
  // Bishop sleeves gathered above the elbow, with a small turned cuff.
  b.shell(45,20,(a,t)=>{
    const r=(.041+.053*Math.pow(Math.sin(t*Math.PI),.74))*(1-.42*smooth(.86,1,t))+.014*fold(a,t);
    return [side*(.029-.028*t)+s(a)*r*.81,-.231+.297*t+.029*s(5*a+2*t)*s(t*Math.PI),c(a)*r+.012*s(t*3)];
  },gown,WEAVE,1,1,(a,t)=>.806+.13*c(a*5+t*6)+.098*t);
  b.shell(32,7,(a,t)=>[.029*side+(.049+.002*s(15*t))*s(a),-.248+.034*t,.054*c(a)+.006],ribbon,WEAVE);
  const profile=[
    [-.587,.027,.023,.049,-.011],[-.529,.029,.025,.046,.002],[-.439,.037,.033,.04,.015],
    [-.376,.042,.038,.036,.022],[-.318,.04,.033,.032,.012],[-.26,.042,.039,.029,.007],
  ];
  b.shell(22,profile.length-1,(a,_t,j)=>{
    const [y,w,d,x,z]=profile[j];return [side*x+s(a)*w,y*.914,z+c(a)*d];
  },skin,SKIN,1,1,(_a,t)=>.76+.15*Math.sin(t*Math.PI));
  b.ball(side*.052,-.563,-.018,.023,.056,.034,skin,SKIN,14,9);
  for(let j=0;j<4;j++){
    const z=-.038+j*.015,y=-.651+Math.abs(j-1.28)*.010;
    b.sweep([[side*.053,-.582,z],[side*.055,-.61,z-.007],[side*.047,y,z-.012]],[.009,.008,.006],0x895d46,SKIN,7,true);
  }
  b.sweep([[side*.05,-.534,-.039],[side*.039,-.572,-.061],[side*.035,-.598,-.06]],[.014,.012,.008],skin,SKIN,7,true);
  b.attach(group,finish.solid,'Gathered sleeve and hand');
  return group;
}

type Shin={ankle:THREE.Vector3;knee:THREE.Vector3};
function skirt(finish:Finish){
  const b=new Batch(),nx=104,ny=31;
  b.shell(nx,ny,(a,t)=>{
    const f=1-t,u=fold(a+f*.119,t),q=fold(a-.11-1.6*f,t);
    const pleat=(.0164+.029*f)*u+.0071*q+.0031*s(29*a-2.1*t);
    const width=.131+.077*Math.pow(f,.53)+.069*f;
    const depth=.097+.102*Math.pow(f,.55)+.112*f;
    const hem=(.026*s(4*a+.61)+.013*s(7*a)+.009*u)*f*f;
    return [(width+pleat)*s(a),1.106-1.006*f+hem,(depth+pleat)*c(a)+.063*f*f-.006];
  },gown,SKIRT,1,1,(a,t)=>{
    const shade=.813+.167*fold(a+.11*(1-t),t)+.072*Math.sin(5*a+t*2)+.048*t+.056*s(a*24-t*5);
    return shade*(.77+.23*smooth(0,.18,t))*(1-.13*smooth(.87,1,t));
  });
  const g=b.geometry(),pos=g.getAttribute('position') as THREE.BufferAttribute;
  pos.setUsage(THREE.DynamicDrawUsage);
  const original=pos.array.slice(),mesh=new THREE.Mesh(g,finish.solid);
  mesh.name='Bias-cut skirt · wind, stride, drag and gravity';mesh.frustumCulled=false;
  const rows=Array.from({length:ny+1},(_,j)=>1-j/ny);
  const sine=Array.from({length:nx+1},(_,i)=>s(TAU*i/nx)),cosine=Array.from({length:nx+1},(_,i)=>c(TAU*i/nx));
  function wave(t:number,step:number,walk:number,gust:number,turn:number,shins:Shin[]){
    for(let j=0;j<=ny;j++){
      const f=rows[j],free=f*f,swirl=1.46*f-t*2.15;
      const breeze=free*(-.015+.116*gust+.022*s(swirl*.74)+.028*walk*s(step*.5+f)+.028*turn);
      for(let i=0;i<=nx;i++){
        const k=(j*(nx+1)+i),x=original[k*3],y=original[k*3+1],z=original[k*3+2],u=sine[i],v=cosine[i];
        const bias=1+.61*u,angle=u*c(swirl)+v*s(swirl);
        const perturb=free*(.017*angle+.008*s(i*TAU/nx*5+3.1*t-3*f));
        // Moving shins push the leading fold out while the train lags behind.
        const lag=walk*(.021+.097*s(step-.34*f)*u+.124*v*Math.abs(s(step))-.020);
        const sweep=breeze*bias+perturb*u;
        const lift=.57*Math.abs(sweep)*(.48+.52*u)+.029*free*walk*(1-Math.cos(step*2+v));
        const px=x+sweep,py=y+lift;
        let pz=z+lag*free+v*perturb+.029*free*gust;
        // Project the linen outside both moving shin capsules. The shoe widens
        // the contact patch near the ankle and the cloth falls loose above it.
        if(py<.69){
          const side=v<0?-1:1;
          for(const {ankle,knee} of shins){
            const f=sat((py-ankle.y)/(knee.y-ankle.y));
            const shoe=smooth(ankle.y+.085,ankle.y-.022,py);
            const width=.075+shoe*(side<0?.121:.051);
            const x0=mix(ankle.x,knee.x,f),z0=mix(ankle.z,knee.z,f);
            const weight=smooth(.207,.068,Math.abs(px-x0))*smooth(.692,.58,py)*smooth(.045,.35,Math.abs(v));
            pz+=side*weight*Math.max(0,width-side*(pz-z0));
          }
        }
        pos.setXYZ(k,px,py,pz);
      }
    }
    pos.needsUpdate=true;g.computeVertexNormals();
    const normal=g.getAttribute('normal');
    for(let j=0;j<=ny;j++){
      const i=j*(nx+1);
      normal.setXYZ(i+nx,normal.getX(i),normal.getY(i),normal.getZ(i));
    }
  }
  return {mesh,wave};
}
export function buildWalker(scene:THREE.Object3D,finish:Finish){
  const root=new THREE.Group(),body=new THREE.Group(),head=new THREE.Group(),b=new Batch();
  root.name='The traveller · white cotton';scene.add(root);root.add(body);body.add(head);
  sewing(b);b.attach(body,finish.solid,'Washed linen · shoulder seams and two bows');
  face(b);b.attach(head,finish.solid,'Pinned hair and loose locks');
  const arms=[makeArm(-1,finish),makeArm(1,finish)],dress=skirt(finish);
  body.add(...arms,dress.mesh);
  const feet=[-1,1].map(side=>{
    const leg=new THREE.Group();
    b.sweep([[0,0,0],[0,.48,0],[0,.85,0],[0,1,0]],[.031,.043,.048,.044],0x40342b,RUBBER,12,true);
    const calf=b.attach(root,finish.solid,'Ankle to knee · wool stocking');
    const shin={ankle:new THREE.Vector3(),knee:new THREE.Vector3()};
    b.ball(0,.062,-.052,.061,.063,.122,0x2d251d,ENAMEL);
    b.ball(0,.026,-.039,.063,.022,.123,0x171712,RUBBER);
    b.attach(leg,finish.solid,'Wet shoes');leg.position.x=side*.076;root.add(leg);
    return {leg,calf,shin};
  });
  const inDress=new THREE.Matrix4(),shins=feet.map(f=>f.shin),last=new THREE.Vector3();
  let speed=0,phase=.51,lastT=-1,dir=0,lean=0;
  function reset(){lastT=-1;speed=0;phase=.51;dir=0;lean=0;}
  function pose(p:THREE.Vector3,yaw:number,t:number,gust:number){
    const dx=p.x-last.x,dz=p.z-last.z,travel=Math.hypot(dx,dz);
    const initial=lastT<0||t<lastT||travel>1.6,dt=Math.max(.00001,Math.min(.11,t-lastT));
    if(initial){dir=yaw;lean=0;speed=0;}
    else if(t!==lastT){
      const moving=Math.min(1,travel/dt*1.23);
      speed=mix(speed,moving,1-Math.exp(-dt*(moving>speed?12:8)));
      const along=-dx*s(yaw)-dz*c(yaw);
      phase+=Math.min(.65,travel*4.51)*(along<-.004?-1:1);
      const lateral=dx*c(yaw)-dz*s(yaw);
      lean=mix(lean,sat(lateral/dt*.23+.5)*2-1,1-Math.exp(-dt*5));
      const goal=yaw-.43*lean,dist=Math.atan2(s(goal-dir),c(goal-dir));dir+=dist*(1-Math.exp(-dt*12));
    }
    root.position.set(p.x,level(-p.z),p.z);root.rotation.y=dir;
    const bob=.006*s(t*1.77)+speed*.021*(.5-.5*c(phase*2));
    body.position.set(.009*s(t*.89)+speed*.018*c(phase),bob,0);
    body.rotation.set(-.011-.023*speed,speed*.068*s(phase),-.012*s(t*.76)-.027*lean);
    head.rotation.y=.03*s(t*.6)-.042*speed*s(phase);head.rotation.x=-.013+.008*s(t*1.73);
    body.updateMatrix();inDress.copy(body.matrix).invert();
    for(let i=0;i<2;i++){
      const sign=i*2-1,a=sign*s(phase),lift=Math.max(0,-sign*c(phase));
      arms[i].rotation.x=.042+sign*.021*s(t*.9)-a*.31*speed;
      arms[i].rotation.z=sign*(.012+.044*speed+.011*s(2.14*t+i)+.032*gust);
      const z=a*.251*speed;
      const {leg,calf,shin}=feet[i];
      leg.position.z=z;
      leg.position.y=level(-p.z-z*c(dir)+leg.position.x*s(dir))-level(-p.z)+lift*lift*.082*speed;
      leg.rotation.x=lift*.25*speed;
      // Bend at the knee, keeping the heel on the sloping deck during stance.
      const dy=.91+bob-leg.position.y-.084,dz=.01-z;
      const reach=Math.max(.1,Math.hypot(dy,dz));
      const flex=Math.min(.157,Math.sqrt(Math.max(.0005,.433**2-reach*reach*.25)));
      const ky=dy*.5+dz*flex/reach,kz=dz*.5-dy*flex/reach;
      calf.position.set(leg.position.x,leg.position.y+.084,z);
      calf.rotation.x=Math.atan2(kz,ky);calf.scale.y=Math.hypot(ky,kz);
      shin.ankle.copy(calf.position).applyMatrix4(inDress);
      shin.knee.set(leg.position.x,calf.position.y+ky,z+kz).applyMatrix4(inDress);
    }
    dress.wave(t,phase,speed,gust,lean,shins);
    if(initial||t!==lastT){last.copy(p);lastT=t;}
  }
  return {root,pose,reset};
}
