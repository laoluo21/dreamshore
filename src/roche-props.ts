import * as THREE from 'three';
import {KNOLL,LOOKOUT,PATH,footL,footR,ground,pad} from './roche-land.ts';
import {RAD,ROAD,TUNNEL,beside,mix,roadAt,smooth} from './roche-plan.ts';
import {CHROME,Kit,PAINT,SIGN,STEEL,STONE,WOOD,createSolid,type P3} from './roche-kit.ts';
import {BORE} from './roche-tunnel.ts';
import {SIGNS,type SignName} from './roche-signs.ts';
import {dropMaterial,type RocheLight} from './roche-light.ts';

/** 洛希极限 · what stands beside the road */
export const GAP=[-53.3,-51.1] as const;
const chance=(seed:number)=>()=>{seed=Math.imul(seed^seed>>>15,2246822519)+0x6d2b79f5|0;return ((seed^seed>>>13)>>>0)/4294967296;};
export function createProps(light:RocheLight){
  const group=new THREE.Group(),kit=new Kit(),rnd=chance(77),signs:THREE.IUniform<THREE.Texture|null>={value:null};group.name='roche-props';
  /** a cast piece that follows the road: section [u, v] from the road outwards and over the top */
  const cast=(from:number,to:number,section:(s:number)=>readonly (readonly [number,number])[],tilt=0)=>{const n=Math.max(1,Math.ceil((to-from)/1.05)),rows:P3[][]=[];const dy=(rnd()-.5)*.022,du=(rnd()-.5)*.018,dv=(rnd()-.5)*tilt;for(let i=0;i<=n;i++){const s=mix(from,to,i/n);rows.push(section(s).map(([u,v])=>beside(s,u+du,v+(v>0?dy+dv*(i/n-.5):0))));}
    // every face its own, so that the edges stay edges
    for(let c=0;c<rows[0].length-1;c++)kit.sheet(rows.map(r=>[r[c],r[c+1]]),true);
    for(const [r,back] of [[rows[0],false],[rows[n],true]] as const){const m=r.length;for(let c=1;c<m-1;c++)if(back)kit.quad(r[0],r[c],r[c+1],r[c+1]);else kit.quad(r[0],r[c+1],r[c],r[c]);}};
  // the low wall on the hill side, leaning back, in lengths of three metres
  const wall=(from:number,to:number)=>{for(let a=from;a<to-.05;a+=3){const b=Math.min(to,a+3),h=.44+.03*rnd(),worn=rnd();kit.coat({c:[.070+.012*worn,.052+.008*worn,.038+.006*worn],kind:STONE,rough:.95});cast(a+.012,b-.012,s=>{const o=footR(s)-ROAD.foot;return [[3.50+o,-.06],[3.655+o,h-.030],[3.690+o,h],[3.925+o,h+.004],[3.955+o,h-.026],[3.97+o,-.25]];},.03);}};
  wall(TUNNEL.a+.2,GAP[0]);wall(GAP[1],TUNNEL.b-.2);
  // the kerb on the valley side
  for(let a=TUNNEL.a+.2;a<TUNNEL.b-.2;a+=1){const b=Math.min(TUNNEL.b-.2,a+1);if(Math.max(pad(a),pad(b))>.01)continue;const w=rnd(),h=.125+.02*w,gone=rnd()<.05;if(gone)continue;kit.coat({c:[.094+.02*w,.074+.015*w,.055+.011*w],kind:STONE,rough:.95});cast(a+.008,b-.008,s=>{const o=-footL(s)+3.1;return [[-3.11+o,-.10],[-3.095+o,h-.012],[-3.08+o,h],[-2.862+o,h-.004],[-2.838+o,h-.028],[-2.825+o,-.05]];},.03);}
  /** a frame beside the road: x to the right of it, −z along it, turned by a further yaw */
  const stand=(s:number,u:number,yaw=0,v?:number)=>{const p=roadAt(s),[x,,z]=beside(s,u);kit.put(x,v===undefined?ground(x,z,s):p.y+v,z,-p.heading+yaw);};
  const sign=(name:SignName,x:number,y:number,z:number,size=1,back=true)=>{const [a,b,c,d,w0,h0]=SIGNS[name],w=w0*size,h=h0*size;kit.coat({c:[1,1,1],kind:SIGN,rough:.6});kit.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],[a,b,c,d]);if(back){kit.coat({c:[.20,.20,.19],kind:STEEL,rough:.6,metal:.7});kit.quad([x+w/2,y,z-.008],[x-w/2,y,z-.008],[x-w/2,y+h,z-.008],[x+w/2,y+h,z-.008]);for(const g of [.25,.75])kit.box(x-w/2,y+h*g-.02,z-.035,x+w/2,y+h*g+.02,z-.008);}};
  const disc=(name:SignName,x:number,y:number,z:number,r:number)=>{const [a,b,c,d]=SIGNS[name],ring:[number,number][]=[];for(let i=0;i<28;i++)ring.push([Math.cos(i/28*6.2832)*r,Math.sin(i/28*6.2832)*r]);kit.coat({c:[1,1,1],kind:SIGN,rough:.55});const m=kit.frame.clone();kit.at(m.clone().multiply(new THREE.Matrix4().makeTranslation(x,y,z)));kit.plate(ring,0,[],(p,q)=>[mix(a,c,p/r*.49+.5),mix(b,d,q/r*.49+.5)]);kit.coat({c:[.2,.2,.19],kind:STEEL,rough:.6,metal:.7});kit.at(m.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeTranslation(-x,y,-z+.008)));kit.plate(ring,0);kit.at(m);};
  const pole=(x:number,z:number,h:number,r=.038,deep=.5)=>{kit.coat({c:[.24,.24,.23],kind:STEEL,rough:.55,metal:.75});kit.tube([[x,-deep,z],[x,h,z]],r,8);};
  const FACE=0;/* a sign that faces whoever comes down the road */
  // ------------------------------------------------------------ the two red arrows on the outside of the bend, and three on the next
  for(const [s,u] of [[99.5,-3.72],[111,-3.72]])  {stand(s,u,FACE-.10);pole(-.18,-.05,1.55,.03);pole(.18,-.05,1.55,.03);sign('bend',0,.62,0);}
  for(const s of [252,268,284]){stand(s,-3.95,FACE-.22);pole(-.18,-.05,1.55,.03);pole(.18,-.05,1.55,.03);sign('bend',0,.62,0);}
  stand(134,-4.5,FACE+.08);pole(-.6,-.06,3.1,.045,1.2);pole(.6,-.06,3.1,.045,1.2);sign('look',0,2.05,0);
  stand(-88,4.9,FACE-.10);pole(-1.2,-.08,4.5,.06,1);pole(1.2,-.08,4.5,.06,1);sign('guide',0,2.5,0);
  stand(150,4.35,FACE-.05);pole(0,-.05,2.95,.036,1);disc('hush',0,2.45,0,.38);
  stand(-97,-3.6,FACE+.05);pole(0,-.05,2.95,.036,1);disc('limit',0,2.45,0,.38);
  stand(420,4.3,FACE-.04);pole(-.4,-.05,2.6,.036,1);pole(.4,-.05,2.6,.036,1);sign('lights',0,1.95,0);
  // the eighteenth kilometre
  for(const [s,g] of [[143,1]] as const){stand(s,-3.55,g*Math.PI/2);kit.coat({c:[.34,.32,.28],kind:STONE,rough:.9});kit.box(-.18,-.3,-.12,.18,.66,0,.02);sign('stone',0,.02,.006,1,false);}
  // ------------------------------------------------------------ steel rail on the open side, below the bend
  {const beam:[number,number][]=[[0,-.155],[.045,-.13],[.05,-.085],[.012,-.045],[0,0],[.012,.045],[.05,.085],[.045,.13],[0,.155]],out=(s:number)=>-3.42-pad(s)*1.0;
    const run=(a:number,b:number)=>{kit.at();kit.coat({c:[.36,.36,.345],kind:STEEL,rough:.5,metal:.72});const rows:P3[][]=[],n=Math.round((b-a)/2);for(let i=0;i<=n;i++){const s=mix(a,b,i/n),end=Math.min(s-a,b-s),dip=-.42*smooth(5,0,end);rows.push(beam.map(([d,v])=>beside(s,out(s)+d-.05,.60+v+dip)));}kit.sheet(rows,false);kit.sheet(rows.map(r=>r.map(q=>[q[0],q[1],q[2]] as P3)),true);
      for(let s=a+1;s<b;s+=4){const p=roadAt(s),[x,,z]=beside(s,out(s)-.13);kit.put(x,p.y,z,-p.heading);kit.coat({c:[.26,.26,.25],kind:STEEL,rough:.6,metal:.7});kit.box(-.055,-1.2,-.055,.055,.78,.055);kit.box(.04,.47,-.05,.12,.73,.05);if(Math.round((s-a)/4)%3===1){const [q,w,e,r]=SIGNS.band;kit.coat({c:[1,1,1],kind:SIGN,rough:.5});kit.quad([.056,.80,.03],[.056,.80,-.03],[.056,.92,-.03],[.056,.92,.03],[q,w+(r-w)*.6,e,r]);kit.coat({c:[.3,.3,.29],kind:STEEL,rough:.6,metal:.7});kit.box(-.02,.78,-.035,.054,.93,.035);}}};
    run(118,LOOKOUT.s-20);run(LOOKOUT.s+20,400);}
  // ------------------------------------------------------------ the two mouths of the tunnel
  for(const [s,g] of [[TUNNEL.a,1],[TUNNEL.b,-1]] as const){const p=roadAt(s);kit.put(p.x,p.y,p.z,-p.heading+(g>0?Math.PI:0));/* the kit's +z looks out of the mouth */
    const wide=BORE.side+.06,hole:[number,number][]=[[-wide,-1.2]];for(let i=0;i<=63;i++){const a=Math.PI-i/63*Math.PI;hole.push([Math.cos(a)*wide,BORE.spring+Math.sin(a)*wide]);}hole.push([wide,-1.2]);
    const face:[number,number][]=[[-9.6,-1.2],...hole,[9.6,-1.2],[9.6,7.5],[5.6,7.5],[5.2,8.4],[-5.2,8.4],[-5.6,7.5],[-9.6,7.5]];
    kit.coat({c:[.150,.128,.103],kind:STONE,rough:.95});kit.plate(face,1.0);
    // a ring of cut stone round the opening, sixty centimetres deep; the lining of the tunnel ends behind it
    const inner=BORE.side-.05,deep=-.60,arc=(r:number,z:number)=>Array.from({length:43},(_,i)=>{const a=Math.PI-i/42*Math.PI;return [Math.cos(a)*r,BORE.spring+Math.sin(a)*r,z] as P3;});
    kit.coat({c:[.095,.082,.067],kind:STONE,rough:1});kit.sheet([arc(inner+.014,.05),arc(inner+.014,deep)],true);kit.sheet([arc(inner+.014,deep),arc(BORE.side+.05,deep)],true);kit.sheet([arc(inner+.014,.006),arc(BORE.side+.14,.006)]);
    kit.coat({c:[.205,.180,.148],kind:STONE,rough:.9});for(let i=0;i<21;i++){const a=Math.PI-(i+.03)/21*Math.PI,b=Math.PI-(i+.97)/21*Math.PI,r0=inner,r1=BORE.side+(i===10?.74:.55),q=(w:number,r:number,z:number):P3=>[Math.cos(w)*r,BORE.spring+Math.sin(w)*r,z],zz=i===10?.13:.08;kit.quad(q(b,r0,zz),q(b,r1,zz),q(a,r1,zz),q(a,r0,zz));kit.quad(q(b,r1,zz),q(b,r1,-.02),q(a,r1,-.02),q(a,r1,zz));kit.quad(q(b,r0,zz),q(b,r0,-.02),q(b,r1,-.02),q(b,r1,zz));kit.quad(q(a,r0,-.02),q(a,r0,zz),q(a,r1,zz),q(a,r1,-.02));kit.quad(q(a,r0,zz),q(a,r0,deep),q(b,r0,deep),q(b,r0,zz));kit.quad(q(a,r0,deep-.004),q(a,BORE.side+.05,deep-.004),q(b,BORE.side+.05,deep-.004),q(b,r0,deep-.004));}
    for(const h of [-1,1])for(let i=0;i<4;i++){const y0=-.1+i*.655,y1=y0+.635;kit.box(h>0?inner:-BORE.side-.55,y0,deep,h>0?BORE.side+.55:-inner,y1,.08,.012);}
    // the two narrow walks come down to the road outside
    kit.coat({c:[.130,.108,.086],kind:STONE,rough:.95});for(const h of [-1,1]){const P=(u:number,y:number,z:number):P3=>[u*h,y,z],a=BORE.walk,b=BORE.side+.12,q=(...c:[P3,P3,P3,P3])=>h>0?kit.quad(...c):kit.quad(c[3],c[2],c[1],c[0]);q(P(a,BORE.step+.002,.02),P(a,BORE.step+.002,.40),P(b,BORE.step+.002,.40),P(b,BORE.step+.002,.02));q(P(a,BORE.step+.002,.40),P(a,.03,1.75),P(b,.03,1.75),P(b,BORE.step+.002,.40));q(P(a,-.05,.02),P(a,-.05,1.75),P(a,.03,1.75),P(a,BORE.step+.002,.40));q(P(a,-.05,.02),P(a,BORE.step+.002,.40),P(a,BORE.step+.002,.02),P(a,-.05,.02));}
    // coping, the lettering, the year
    for(const [x0,x1,y] of [[-9.7,-5.6,7.5],[5.6,9.7,7.5],[-5.75,5.75,8.4]])kit.box(x0,y,-1.1,x1,y+.24,.14,.02);
    kit.box(-2.55,7.02,-.01,2.55,8.26,.07,.02);sign('portal',0,7.12,.078,1,false);if(g<0)sign('year',-6.9,1.3,.012,1,false);
    kit.coat({c:[.055,.048,.040],kind:STONE,rough:1});kit.quad([-BORE.side+.03,BORE.spring+3.2,.0835],[BORE.side-.03,BORE.spring+3.2,.0835],[BORE.side-.03,BORE.spring+3.2,.0835],[-BORE.side+.03,BORE.spring+3.2,.0835]);}
  // ------------------------------------------------------------ the look-out
  {const {s:S,half,deep}=LOOKOUT,edge=(s:number)=>-ROAD.kerb*-1-pad(s)+.10;/* its outer rim */
    kit.at();const posts:P3[]=[];for(let i=0;i<=22;i++){const s=S-half-3+(2*half+6)*i/22;posts.push(beside(s,edge(s)));}
    kit.coat({c:[.23,.205,.172],kind:STONE,rough:.92});for(let i=0;i<22;i++){const a=posts[i],b=posts[i+1],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz),m=new THREE.Matrix4().compose(new THREE.Vector3((a[0]+b[0])/2,Math.min(a[1],b[1]),(a[2]+b[2])/2),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.atan2(-dz,dx),0)),new THREE.Vector3(1,1,1));kit.at(m);kit.box(-l/2-.02,-.8,-.14,l/2+.02,.34,.14,.02);}
    kit.at();kit.coat({c:[.055,.125,.118],kind:PAINT,rough:.55});for(const y of [.62,.88,1.12])kit.tube(posts.map(q=>[q[0],q[1]+y,q[2]] as P3),y>1?.034:.020,8);for(let i=0;i<=22;i++)kit.tube([[posts[i][0],posts[i][1]+.30,posts[i][2]],[posts[i][0],posts[i][1]+1.13,posts[i][2]]],.026,8);
    // the board: what is known about it
    stand(S-9.5,edge(S-9.5)+1.0,Math.PI/2-.10);kit.coat({c:[.075,.055,.038],kind:WOOD,rough:.8});for(const x of [-.98,.98])kit.box(x-.05,-.4,-.10,x+.05,2.28,0,.008);kit.box(-1.03,2.18,-.12,1.03,2.27,.10,.008);kit.box(-.95,.92,-.075,.95,2.16,-.02);sign('board',0,.98,-.012,1.02,false);
    // the telescope on its iron column
    stand(S+1.2,edge(S+1.2)+.85,Math.PI/2);kit.coat({c:[.05,.115,.125],kind:PAINT,rough:.45});kit.lathe([[.21,0],[.21,.03],[.115,.07],[.085,.20],[.075,.80],[.10,.98],[.10,1.06],[.062,1.10],[.062,1.19]],18);kit.box(-.11,.62,.04,.11,.90,.105,.012);sign('scope',0,.655,.1062,.62,false);
    {const base=kit.frame.clone();kit.at(base.clone().multiply(new THREE.Matrix4().makeTranslation(0,1.36,0)).multiply(new THREE.Matrix4().makeRotationY(-.52)).multiply(new THREE.Matrix4().makeRotationX(.16)));kit.coat({c:[.30,.31,.30],kind:PAINT,rough:.35,metal:.3});for(const x of [-.085,.085]){const m=kit.frame.clone();kit.at(m.clone().multiply(new THREE.Matrix4().makeTranslation(x,0,0)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2)));kit.coat({c:[.30,.31,.30],kind:PAINT,rough:.35,metal:.3});kit.lathe([[.066,-.34],[.074,-.34],[.074,-.20]],28,true);kit.lathe([[.074,-.20],[.060,-.17],[.048,.10],[.040,.22]],28);
      kit.coat({c:[.016,.016,.017],kind:PAINT,rough:.85});kit.lathe([[.066,-.29],[.066,-.34]],28);kit.lathe([[.040,.212],[.048,.226],[.048,.30],[.037,.30],[.037,.284]],24,true);kit.coat({c:[.012,.016,.022],kind:CHROME,rough:.05,metal:.9});kit.lathe([[.0,-.291],[.066,-.291]],28);kit.lathe([[.037,.286],[.0,.286]],24);kit.at(m);}kit.coat({c:[.30,.31,.30],kind:PAINT,rough:.35,metal:.3});kit.box(-.10,-.075,-.16,.10,.065,.12,.02);kit.at(base);}
    // two benches with their backs to the road
    for(const s of [S-4.6,S+6.6]){stand(s,edge(s)+2.5,Math.PI/2);kit.coat({c:[.20,.18,.152],kind:STONE,rough:.92});for(const x of [-.62,.62])kit.box(x-.07,-.1,-.20,x+.07,.40,.20,.015);kit.coat({c:[.125,.082,.050],kind:WOOD,rough:.75});for(let i=0;i<4;i++)kit.box(-.88,.40,-.21+i*.108,.88,.436,-.115+i*.108,.006);}
    // the stop of the bus that does not come any more; a bin
    stand(S-15.2,-3.75,-.2);pole(0,-.04,2.5,.034,.6);sign('bus',0,1.62,0);stand(S+12.4,edge(S+12.4)+.9);kit.coat({c:[.05,.10,.085],kind:PAINT,rough:.6});kit.lathe([[.0,.0],[.17,.0],[.20,.62],[.215,.62],[.215,.66],[.185,.66],[.15,.10],[0,.10]],16);}
  // ------------------------------------------------------------ the way up to the hill top
  {stand(-54.6,6.45,-.95);kit.coat({c:[.085,.060,.038],kind:WOOD,rough:.85});for(const x of [-.42,.42])kit.box(x-.045,-.5,-.075,x+.045,1.32,-.005,.006);sign('trail',0,.78,.004,1,false);kit.coat({c:[.085,.060,.038],kind:WOOD,rough:.85});kit.box(-.6,.76,-.02,.6,1.30,.001);
    const track=PATH.map(([s,u])=>beside(s,u)),at=(t:number)=>{const i=Math.min(track.length-2,Math.floor(t)),f=t-i;return [mix(track[i][0],track[i+1][0],f),mix(track[i][2],track[i+1][2],f)] as const;};let last=at(0),run=0;
    for(let t=0;t<track.length-1;t+=.004){const q=at(t);run+=Math.hypot(q[0]-last[0],q[1]-last[1]);last=q;const a=at(Math.min(track.length-1.001,t+.05)),dx=a[0]-q[0],dz=a[1]-q[1],l=Math.hypot(dx,dz)||1,y0=ground(q[0],q[1]),y1=ground(q[0]+dx/l*.4,q[1]+dz/l*.4),steep=(y1-y0)/.4,need=steep>.22?Math.min(.42,.15/Math.max(steep,.2)+.02):.74;if(run<need)continue;run=0;const lean=Math.abs(ground(q[0]-dz/l*.45,q[1]+dx/l*.45)-ground(q[0]+dz/l*.45,q[1]-dx/l*.45))*.32,w=.40+.10*rnd(),d=steep>.22?.20:.17+.08*rnd(),v=rnd();
      kit.put(q[0]+(rnd()-.5)*.07,y0+(steep>.22?.055:.018)+lean,q[1]+(rnd()-.5)*.07,Math.atan2(-dx,-dz)+(rnd()-.5)*(steep>.22?.05:.4));kit.coat({c:[.135+.03*v,.115+.025*v,.092+.02*v],kind:STONE,rough:.95});kit.box(-w,-.17-lean*2,-d,w*(.86+.14*rnd()),.0+.012*rnd(),d,.018);}}
  {// the top: a flat stone with its height, a bench that looks at the planet
    const {x,z}=KNOLL,y=ground(x,z);kit.put(x-1.5,ground(x-1.5,z-2.4),z-2.4,.42);kit.coat({c:[.16,.142,.118],kind:STONE,rough:.95});kit.box(-.33,-.3,-.13,.33,.62,.13,.04);sign('summit',0,.17,.1318,1,false);
    kit.put(x+.9,y,z+.5,-18*RAD);kit.coat({c:[.155,.140,.118],kind:STONE,rough:.95});for(const q of [-.6,.6])kit.box(q-.09,-.25,-.17,q+.09,.38,.17,.02);kit.coat({c:[.115,.076,.046],kind:WOOD,rough:.8});kit.box(-.92,.38,-.20,.92,.435,-.005,.008);kit.box(-.92,.38,.005,.92,.435,.20,.008);
    /* the mast of the surveyors: red and white once, now rust and bone */kit.put(x-2.05,ground(x-2.05,z-2.8),z-2.8);for(let i=0;i<6;i++){kit.coat({c:i%2?[.46,.41,.34]:[.27,.055,.030],kind:PAINT,rough:.6});kit.tube([[.004*i,i?.43*i:-.5,0],[.004*(i+1),.43*(i+1),0]],.024,9);}}
  // ------------------------------------------------------------ poles of the old line across the valley
  {const at=(az:number,d:number):P3=>{const a=az*RAD,x=Math.sin(a)*d,z=-Math.cos(a)*d;return [x,ground(x,z),z];},line=[at(-34,262),at(-19,214),at(-4.65,183),at(6.4,176)],tops:P3[][]=[];
    line.forEach((q,i)=>{const n=line[Math.min(line.length-1,i+1)],b=line[Math.max(0,i-1)],yaw=Math.atan2(-(n[2]-b[2]),n[0]-b[0])+Math.PI/2;kit.put(q[0],q[1],q[2],yaw);kit.coat({c:[.19,.175,.155],kind:STONE,rough:.95});kit.tube([[0,-1,0],[0,8.6,0]],t=>.16-.05*t,9);kit.coat({c:[.11,.105,.10],kind:STEEL,rough:.7,metal:.4});kit.box(-.9,7.9,-.05,.9,8.0,.05);const m=kit.frame;tops.push([-.8,0,.8].map(x=>{const v=new THREE.Vector3(x,x===0?8.72:8.14,0).applyMatrix4(m);return [v.x,v.y,v.z] as P3;}));kit.coat({c:[.30,.28,.24],kind:PAINT,rough:.3});for(const x of [-.8,0,.8])kit.lathe([[.03,0],[.05,.04],[.03,.08],[.05,.12],[.02,.16]].map(([r,h])=>[r,h+(x===0?8.6:8.0)] as [number,number]),8);});
    kit.at();kit.coat({c:[.03,.03,.03],kind:PAINT,rough:.8});for(let i=0;i<tops.length-1;i++)for(let k=0;k<3;k++){const a=tops[i][k],b=tops[i+1][k],p:P3[]=[];for(let j=0;j<=14;j++){const t=j/14;p.push([mix(a[0],b[0],t),mix(a[1],b[1],t)-4*t*(1-t)*1.9,mix(a[2],b[2],t)]);}kit.tube(p,.014,4,false);}}
  const solid=createSolid(light,signs),geometry=kit.geometry(),mesh=new THREE.Mesh(geometry,solid),drop=dropMaterial(),shadow=new THREE.Mesh(geometry,drop);mesh.name='roche-solid';mesh.frustumCulled=false;shadow.frustumCulled=false;group.add(mesh);light.casters.add(shadow);
  return {group,solid,signs,near:[group] as THREE.Object3D[],dispose(){geometry.dispose();solid.dispose();drop.dispose();signs.value?.dispose();}};
}
export type RocheProps=ReturnType<typeof createProps>;
