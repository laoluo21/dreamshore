import * as THREE from 'three';
import { schoolRandom } from './school-details.ts';
import type { Footprint } from './after-school-street.ts';

const cx=-6.24,cz=-93.48,rx=4.08,rz=3.24,bridgeX=-8.69;
const tau=Math.PI*2;
export function waterEdge(x:number,z:number){
  return Math.hypot((x-cx)/rx,(z-cz)/rz);
}
export function plankHeight(x:number,z:number){
  if(Math.abs(x-bridgeX)>.81||Math.abs(z-cz)>3.81)return 0;
  return .057+.192*Math.max(0,1-((z-cz)/3.81)**2);
}
// The pool and the short timber bridge share a contour. Leave the walkway
// clear without a rectangular collision box across the pond.
export function pondEdge(x:number,z:number,r:number){
  return Math.abs(x-bridgeX)>.694-r&&waterEdge(x,z)<1.028+r/rz;
}

export function buildPond(parent:THREE.Group,blocks:Footprint[]){
  const group=new THREE.Group();group.name='内院 · 假山水池与小木桥';parent.add(group);
  const r=schoolRandom(91453),color=new THREE.Color();
  function mesh(geo:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,shadow=false){
    const o=new THREE.Mesh(geo,material);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;group.add(o);return o;
  }
  const drip={value:0};
  const water=new THREE.MeshStandardMaterial({color:'#687543',roughness:.28,metalness:.07,emissive:'#252d11'});
  water.userData.preserveShading=true;
  water.onBeforeCompile=s=>{
    s.uniforms.schoolSeconds=drip;
    s.fragmentShader='uniform float schoolSeconds;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec2 p = vGarden;
      float t = schoolSeconds;
      float waves = sin(p.x*32.0+p.y*11.0+t*1.8)*cos(p.y*18.0-t*.7);
      float d=length(p-vec2(.48,-.02));
      float ripple = sin(29.*d-6.5*t+waves*.47)*(1.-smoothstep(1.22,2.72,d));
      normal=normalize(normal+mat3(viewMatrix)*vec3(.036*(waves+ripple),0.,.047*sin(p.y*30.+p.x*14.+t)+ripple*.054));
      diffuseColor.rgb*=.77+.18*sin(p.x*1.6+p.y)+.11*waves+.07*ripple;
      diffuseColor.rgb+=vec3(.13,.18,.17)*pow(max(ripple,0.),10.)*.48;`);
    s.fragmentShader='varying vec2 vGarden;\n'+s.fragmentShader;
    s.vertexShader='varying vec2 vGarden;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGarden=position.xz;');
  };
  const pool=mesh(new THREE.CircleGeometry(1,96).rotateX(-Math.PI/2).scale(rx,1,rz),water,cx,.076,cz);
  pool.name='水面 · 倒影与环形水纹';
  // Solid folded rock spires with dark fissures and moss on upward faces.
  const p:number[]=[],colors:number[]=[],idx:number[]=[];
  function peak(x:number,z:number,w:number,h:number,d:number,shade:number){
    const count=13,start=p.length/3,phase=r()*tau;
    for(let j=0;j<=12;j++){
      const f=j/12;
      for(let i=0;i<count;i++){
        const a=i/count*tau,edge=(1-f*.56)*(1+.21*Math.sin(5*a+phase+f*3)+.12*Math.cos(a*3+f*7)+.28*(r()-.44));
        const rad=edge*(j===12?.038:j===11?.61:1);
        p.push(x+w*(rad*Math.cos(a)+.144*Math.sin(f*5)),.017+h*(f+(j===12?0:.052*(r()-.5))),z+d*(rad*Math.sin(a)+.19*Math.cos(4*f)));
        color.set(j>2&&r()<.16?'#6c793d':j===11?'#968976':'#756e5c').multiplyScalar((.43+1.07*r())*shade);
        colors.push(color.r,color.g,color.b);
        if(j){const k=start+j*count+i,b=start+j*count+(i+1)%count;idx.push(k-count,k,b,b,b-count,k-count);}
      }
    }
  }
  for(let i=0;i<19;i++){
    const a=i*2.4,k=Math.sqrt(i/19);
    peak(cx+.49+Math.cos(a)*k*1.18,cz+Math.sin(a)*k*1.62,.36+r()*.35,2.52*(1-.78*k)*(.83+.31*r()),.43+r()*.34,.88);
  }
  peak(cx+.56,cz,.41,2.73,.38,.97);
  for(let i=0;i<84;i++){
    const a=i/84*tau;
    if(Math.abs(cx+rx*Math.cos(a)-bridgeX)<1.01)continue;
    peak(cx+rx*Math.cos(a),cz+rz*Math.sin(a),.22+r()*.061,.146+.067*r(),.223,1.66);
  }
  const rock=new THREE.BufferGeometry();
  rock.setAttribute('position',new THREE.Float32BufferAttribute(p,3));rock.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  rock.setIndex(idx);rock.computeVertexNormals();
  const stoneMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.79});
  stoneMat.userData.preserveShading=true;
  stoneMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 pRock;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npRock=position;');
    s.fragmentShader='varying vec3 pRock;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 q=pRock*vec3(1.3,.67,1.);
      float pits=sin(48.*q.x+15.*sin(q.y*4.))*sin(39.*q.z-13.*q.y);
      float grit=fract(sin(dot(floor(q*174.),vec3(12.98,73.65,59.43)))*4567.);
      diffuseColor.rgb*=.81+.32*pits+.41*grit;
      diffuseColor.rgb+=vec3(.044,.036,.021)*smoothstep(.61,1.,pits);`);
  };
  mesh(rock,stoneMat,0,0,0,true);

  const boxes:THREE.Matrix4[]=[],paints:THREE.Color[]=[],dummy=new THREE.Object3D();
  function timber(x:number,y:number,z:number,w:number,h:number,d:number,tint:string,tilt=0,yaw=0){
    dummy.position.set(x,y,z);dummy.rotation.set(tilt,yaw,0,'YXZ');dummy.scale.set(w,h,d);dummy.updateMatrix();
    boxes.push(dummy.matrix.clone());paints.push(new THREE.Color(tint));
  }
  const dz=7.62/44;
  for(let j=0;j<44;j++){
    const z=cz-3.81+dz*(j+.5),y=plankHeight(bridgeX,z);
    const pitch=Math.atan(.384*(z-cz)/3.81**2);
    timber(bridgeX,y-.042,z,1.612,.084,dz-.006,['#966448','#855635','#794f36','#885e41'][j%4],pitch);
    for(const s of [-1,1]){
      const x=bridgeX+s*.747;
      for(const top of [.18,.83])timber(x,y+top,z,.086,.086,dz+.013,'#623824',pitch);
      if(j%5===2){
        timber(x,y+.406,z,.126,1.07,.126,'#71442b');
        timber(x,y+.963,z,.143,.047,.143,'#a06c46');
      }else timber(x,y+.526,z,.043,.69,.043,'#77422a');
    }
  }
  for(const s of [-1,1])blocks.push([bridgeX+s*.747-.062,bridgeX+s*.747+.062,cz-3.81,cz+3.81]);
  for(const [x,z,a] of [[-4.05,-89.53,-.41],[-4.04,-97.46,.42]]){
    for(let j=-5;j<=5;j++){
      const b=j*.058,u=2.87*Math.sin(b),v=2.87*(1-Math.cos(b));
      const px=x+u*Math.cos(a)+v*Math.sin(a),pz=z-u*Math.sin(a)+v*Math.cos(a);
      timber(px,.448,pz,.179,.141,.451,'#c39778',0,a-b);
      if(Math.abs(j)===4)timber(px,.191,pz,.16,.392,.346,'#a5765b',0,a-b);
      blocks.push([px-.09,px+.09,pz-.194,pz+.194]);
    }
  }
  const wood=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.79}),boxes.length);
  boxes.forEach((v,i)=>{wood.setMatrixAt(i,v);wood.setColorAt(i,paints[i]);});wood.castShadow=wood.receiveShadow=true;group.add(wood);

  // Use ballistic droplets and a fading spray, never a vertical transparent
  // billboard. Their motion follows the same clock as the room's drifting leaves.
  const count=2320,particles=new THREE.BufferGeometry(),coords=new Float32Array(count*3);
  const velocity=Array.from({length:count},(_,i)=>{
    const a=r()*tau,jet=i%3===0,speed=jet?.17+r()*.4:.71+r()*1.38;
    const v=jet?4.3+r()*1.58:2.86+r()*2.43;
    return [Math.cos(a)*speed,v,Math.sin(a)*speed,r(),(v+Math.sqrt(v*v+51.4))/9.81];
  });
  const positions=new THREE.BufferAttribute(coords,3).setUsage(THREE.DynamicDrawUsage);
  particles.setAttribute('position',positions);particles.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2.12,0),4.36);
  const mist=new THREE.Points(particles,new THREE.PointsMaterial({color:'#d0e7e7',transparent:true,opacity:.38,depthWrite:false,size:.013}));
  mist.position.set(cx+.51,0,cz-.094);group.add(mist);
  function update(t:number){
    drip.value=t;
    for(let i=0;i<count;i++){
      const [vx,vy,vz,delay,life]=velocity[i],age=(t+delay*life)%life;
      positions.setXYZ(i,vx*age,2.692+vy*age-4.905*age*age,vz*age);
    }
    positions.needsUpdate=true;
  }
  update(0);return update;
}
