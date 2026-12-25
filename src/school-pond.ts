import * as THREE from 'three';
import {StreetKit} from './courtyard-kit.ts';
import type {Campus} from './school-buildings.ts';

const tau=Math.PI*2;
export function pond(ctx:Campus){
  const k=new StreetKit(ctx.scene,'听泉池 · 假山与锦鲤',ctx.atlas,ctx.surfaces);
  k.group.position.z=-32;
  // The elliptical wall and the underwater basin share the same footprint.
  k.piece('post',0,.12,0,4.35,.24,3.28,'#3a786d');
  for(let i=0;i<64;i++){
    const a=tau*i/64,x=4.42*Math.sin(a),z=3.34*Math.cos(a);
    const yaw=Math.atan2(3.34*Math.sin(a),4.42*Math.cos(a));
    const span=Math.hypot(4.42*Math.cos(a),3.34*Math.sin(a))*tau/64;
    k.box(x,.22,z,span+.02,.44,.29,'#767d67','brick',yaw);
  }
  for(const name of ['Coping','Limestone','OldPine'] as const)ctx.details.add(k.group,name,0,0,0);
  ctx.details.shade(k.group,0,.253,-.12,7.9,5.3,.89);
  ctx.details.shade(k.group,0,.008,0,11.1,8.8,.54);
  const basin=k.mesh(new THREE.CircleGeometry(1,80).rotateX(-Math.PI/2),0,.25,0,'paint','#317367');
  basin.scale.set(4.35,1,3.32);basin.castShadow=false;
  const surface=new THREE.Mesh(new THREE.CircleGeometry(1,96).rotateX(-Math.PI/2),
    new THREE.MeshPhysicalMaterial({color:'#59c6be',roughness:.19,metalness:.18,transparent:true,opacity:.37,depthWrite:false}));
  surface.scale.set(4.34,1,3.32);surface.position.y=.405;k.group.add(surface);
  // The flat water uses pond-local coordinates so wavelets stay in the water
  // when turning the camera. Highlights tighten towards a grazing view.
  const clock={value:0};
  surface.material.onBeforeCompile=s=>{
    s.uniforms.pondTime=clock;
    s.vertexShader='varying vec2 pondXZ;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npondXZ=position.xz*vec2(4.34,3.32);');
    s.fragmentShader='uniform float pondTime;varying vec2 pondXZ;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 p=pondXZ;
      float t=pondTime;
      p+=.051*vec2(sin(4.2*p.y+2.4*p.x+t),cos(3.7*p.x-2.8*p.y+t));
      float a=sin(p.x*11.+p.y*23.+sin(p.y*6.+t)+t*1.52);
      float b=cos(p.y*41.-p.x*7.+a*1.3-t*.87);
      float c=sin(p.x*25.+p.y*30.+b+t*.7);
      vec3 wave=vec3((a+.48*c)*.072,0.,(b+.53*a)*.097);
      normal=normalize(normal+mat3(viewMatrix)*wave);`).replace('#include <opaque_fragment>',`
      float glint=smoothstep(1.83,2.17,a+b*.67+c*.52)*(.55+.42*sin(p.x*6.4-p.y*3.3+t));
      float grazing=pow(clamp(1.-dot(normal,normalize(vViewPosition)),0.,1.),2.);
      outgoingLight+=vec3(.77,1.,1.07)*(.39*grazing+glint*.61);
      diffuseColor.a=clamp(.25+.52*grazing+.27*glint,.2,.88);
      #include <opaque_fragment>`);
  };
  ctx.animate.push(t=>clock.value=t);
  // Wind-pruned crown and crevice ferns follow the Blender branch tips.
  for(let i=0;i<12;i++){
    const a=i*2.4,h=3.93+i*.082,l=1-i*.053;
    const x=-.72+l*Math.cos(a),z=-.35+l*.68*Math.sin(a);
    for(let j=0;j<9;j++){
      k.piece('leaf',x+.27*Math.cos(j*2.4),h+.14+j*.022,z+.24*Math.sin(j*2.4),
        .53,.26,1,['#30552e','#617e37','#719446'][j%3],'leaves',j*2.4,.34*Math.cos(j));
    }
  }
  for(let i=0;i<122;i++){
    const a=i*2.4,r=.86+.19*Math.sin(i*2.83),dx=2.31*Math.cos(a)*r,dz=1.21*Math.sin(a)*r;
    k.piece('leaf',dx,.79+.19*Math.cos(i)*Math.sin(i*3),dz,.36,.355,1,i%3?'#588128':'#92b53f','leaves',i*2.4,-.43+Math.sin(i)*.56);
  }
  const pad=new THREE.CircleGeometry(1,32,.19,tau-.39).rotateX(-Math.PI/2);
  const padPos=pad.attributes.position;
  for(let i=1;i<padPos.count;i++)padPos.setY(i,.064+.028*Math.sin(i*1.17));
  pad.computeVertexNormals();
  for(let i=0;i<34;i++){
    const a=i*.09+1.1*(i%4),r=.76+.14*Math.cos(i*13.3),l=.142+.044*Math.sin(i*1.8);
    const x=4.2*Math.cos(a)*r,z=3.25*Math.sin(a)*r;
    k.piece(pad,x,.413,z,l,l,l*.91,i%2?'#609143':'#92ae52','paint',a);
    for(let j=0;j<9;j++){
      const b=a+j*tau/9;
      k.rod([x,.417,z],[x+.83*l*Math.cos(b),.424,z+.82*l*Math.sin(b)],.0016,'#b7c975');
    }
    if(i%5===0){
      k.piece('ball',x,.464,z,.033,.018,.033,'#efab36');
      for(let j=0;j<14;j++){
        const b=j*2.4;
        k.piece('ball',x+.049*Math.sin(b),.458,z+.049*Math.cos(b),.023,.015,.066,j<7?'#ed87a5':'#ffe1df','paint',b,j<7?-.23:-.82);
      }
    }
  }
  for(let i=0;i<9;i++)addKoi(k.group,ctx,i);
  for(let i=0;i<4;i++){
    const ripple=k.mesh(new THREE.RingGeometry(.964,1,40).rotateX(-Math.PI/2),1.02,.412,1.34,'paint','#cfebc5');
    ripple.material.transparent=true;ripple.material.depthWrite=false;ripple.castShadow=false;
    ctx.animate.push(t=>{const f=(t*.34+i*.25)%1;ripple.scale.setScalar(.1+f*.8);ripple.material.opacity=(1-f)*.6;});
  }
  k.sign(['听 泉 池'],0,.27,3.51,1.39,.39,'#ffe196','#4d5c51');
  k.finish();
}

// One skinned silhouette per koi. The tail bends more than the head, with a
// travelling lateral wave shared by the flank, fins and coloured markings.
function addKoi(parent:THREE.Group,ctx:Campus,index:number){
  const points:number[]=[],colors:number[]=[],faces:number[]=[];
  const palette=['#fff4dc','#e3501b','#2c3540','#ed9c28','#e0b69b','#101515'].map(c=>new THREE.Color(c));
  function vertex(x:number,y:number,z:number,col:number){
    points.push(x,y,z);colors.push(...palette[col].toArray());return points.length/3-1;
  }
  const segments=18;
  for(let j=0;j<=28;j++){
    const t=j/28,z=.212-.428*t,w=.002+.078*Math.sqrt(Math.max(0,Math.sin(Math.PI*t)))*(1.3-1.03*t);
    for(let n=0;n<segments;n++){
      const a=n*tau/segments,xx=w*Math.cos(a),yy=.69*w*Math.sin(a);
      const f=Math.sin(17*t+index*8+xx*16)+.56*Math.sin(t*39+xx*44+index);
      const col=index%4===2?3:f>.12?1:index%3===0&&f<-.91?2:0;
      const v=vertex(xx,yy,z,col);
      if(j){
        const next=n===segments-1?v-segments+1:v+1;
        faces.push(v-segments,v,next,next,next-segments,v-segments);
      }
    }
  }
  for(const s of [-1,1]){
    const a=vertex(0,0,-.169,4),b=vertex(s*.073,.012,-.295,4),c=vertex(0,.003,-.254,0);
    const d=vertex(s*.041,0,.09,4),e=vertex(s*.113,-.018,.005,4),f=vertex(s*.062,0,-.009,0);
    faces.push(a,b,c,d,e,f);
    const eye=vertex(s*.046,.027,.15,5);
    for(let j=0;j<=8;j++){
      const angle=j*tau/8;
      const n=vertex(s*(.046+.004*Math.sin(angle)),.027-.007*Math.sin(angle),.15+.007*Math.cos(angle),5);
      if(j>0)faces.push(eye,n-1,n);
    }
  }
  const geo=new THREE.BufferGeometry();
  const pos=new THREE.Float32BufferAttribute(points,3);pos.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',pos);geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const fish=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:.39}));
  fish.name='锦鲤 '+(index+1);parent.add(fish);
  const speed=.16+index*.011,rx=3.27+.33*Math.sin(index),rz=2.38+.32*Math.cos(index);
  ctx.animate.push(t=>{
    const a=t*speed+index*2.4;
    fish.position.set(rx*Math.sin(a),.337,rz*Math.cos(a));
    fish.rotation.y=Math.atan2(rx*Math.cos(a),-rz*Math.sin(a));
    for(let i=0;i<pos.count;i++){
      const z=points[i*3+2],u=.21-z;
      pos.setX(i,points[i*3]+u*u*.37*Math.sin(t*5+z*13+index));
    }
    pos.needsUpdate=true;
  });
}
