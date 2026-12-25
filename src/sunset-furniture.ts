import * as THREE from 'three';

const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
function mesh(parent:THREE.Object3D,geometry:THREE.BufferGeometry,material:THREE.Material){
  const object=new THREE.Mesh(geometry,material);object.castShadow=true;object.receiveShadow=true;parent.add(object);return object;
}
function line(parent:THREE.Object3D,points:THREE.Vector3[],radius:number,material:THREE.Material){
  return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),64,radius,6,false),material);
}
/** Rounded pressure-filled vinyl volumes. The welds actually pinch the surface. */
function inflated(width:number,height:number,depth:number,ribs=0){
  const geometry=new THREE.SphereGeometry(1,72,40),p=geometry.getAttribute('position');
  const power=(x:number,e:number)=>Math.sign(x)*Math.pow(Math.abs(x),e);
  for(let i=0;i<p.count;i++){
    const x=power(p.getX(i),.52),y=power(p.getY(i),.52),z=power(p.getZ(i),.52);
    const weld=ribs?Math.pow(.5+.5*Math.cos((x+1)*Math.PI*ribs),22)*.045:0;
    p.setXYZ(i,x*width/2,y*height/2*(1-weld),z*depth/2*(1-weld));
  }
  geometry.computeVertexNormals();return geometry;
}
export function createInflatableSofa(){
  const sofa=new THREE.Group();sofa.name='Sunset · pearlescent inflated lounge';
  const vinyl=new THREE.MeshPhysicalMaterial({name:'Sunset · opal air cushions',color:'#bac9e9',roughness:.13,metalness:.38,
    clearcoat:1,clearcoatRoughness:.065,iridescence:1,iridescenceIOR:1.42,iridescenceThicknessRange:[160,470],ior:1.46,envMapIntensity:1.65});
  vinyl.userData.sunsetProbe=true;
  const seam=new THREE.MeshPhysicalMaterial({color:'#bebee4',roughness:.17,metalness:.55,clearcoat:1,iridescence:.85,iridescenceThicknessRange:[140,450],envMapIntensity:1.3});seam.userData.sunsetProbe=true;
  const cushion=(w:number,h:number,d:number,x:number,y:number,z:number,ribs=0)=>{const o=mesh(sofa,inflated(w,h,d,ribs),vinyl);o.position.set(x,y,z);return o;};
  cushion(3.27,.43,1.87,0,.30,.02,5);
  cushion(2.73,.38,1.48,0,.60,.16,5);
  const back=cushion(3.15,1.22,.66,0,1.02,-.66,6);back.rotation.x=-.12;
  for(const x of [-1.50,1.50]){const arm=cushion(.69,.93,1.82,x,.76,.10,3);arm.rotation.z=x>0?-.07:.07;}
  for(let i=0;i<7;i++){
    const x=-1.22+i*.406;
    line(sofa,[v(x,.49,.88),v(x,.70,.82),v(x,.765,.38),v(x,.76,-.28),v(x,.98,-.30),v(x,1.45,-.38),v(x,1.60,-.63)],.0045,seam);
  }
  for(const x of [-1.52,1.52])for(let j=0;j<3;j++){
    const z=-.52+j*.55;
    line(sofa,[v(x-.27,.55,z),v(x-.25,1.05,z),v(x,1.22,z),v(x+.25,1.05,z),v(x+.27,.55,z)],.0045,seam);
  }
  // Tailored satin pillows have softly puckered edges rather than rectangular slabs.
  const satin=new THREE.MeshPhysicalMaterial({color:'#999ce1',roughness:.4,metalness:.1,sheen:1,sheenColor:'#d3b0f2',sheenRoughness:.5});
  const pillow=mesh(sofa,inflated(.88,.70,.31),satin);pillow.position.set(.68,1.0,-.13);pillow.rotation.set(-.24,.12,-.20);
  const second=mesh(sofa,inflated(.63,.58,.27),new THREE.MeshPhysicalMaterial({color:'#d7b9ce',roughness:.48,sheen:1,sheenColor:'#efcedb',sheenRoughness:.6}));
  second.position.set(-.82,.95,-.18);second.rotation.set(-.19,-.12,.23);
  const valve=mesh(sofa,new THREE.CylinderGeometry(.028,.03,.013,20),seam);valve.rotation.x=Math.PI/2;valve.position.set(1.66,.36,.78);
  return sofa;
}
export function createGlassCoffeeTable(){
  const group=new THREE.Group();group.name='Sunset · rounded glass coffee table';
  const clear=new THREE.MeshPhysicalMaterial({name:'Sunset · structural glass',color:'#e5dbfa',roughness:.07,metalness:.14,transmission:.72,thickness:.08,ior:1.45,clearcoat:1,iridescence:.3,envMapIntensity:1.5});
  const top=new THREE.MeshPhysicalMaterial({name:'Sunset · smoked glass tabletop',color:'#e5c6d0',roughness:.09,metalness:.48,transmission:.24,thickness:.04,ior:1.46,clearcoat:1,envMapIntensity:1.5});
  const rim=new THREE.MeshStandardMaterial({color:'#c6bdd7',roughness:.13,metalness:.94,envMapIntensity:1.8});
  for(const m of [clear,top,rim])m.userData.sunsetProbe=true;
  const surface=mesh(group,new THREE.CylinderGeometry(1.13,1.13,.06,96),top);surface.position.y=.68;
  for(const [radius,y,thick] of [[1.126,.68,.018],[.80,.10,.016],[.80,.55,.012]]){
    const ring=mesh(group,new THREE.TorusGeometry(radius,thick,8,96),rim);ring.rotation.x=Math.PI/2;ring.position.y=y;
  }
  // Three curved glass support panels leave clear gaps and a visible lower shelf.
  for(let i=0;i<3;i++){
    const panel=mesh(group,new THREE.CylinderGeometry(.80,.80,.47,32,1,true,i*Math.PI*2/3,.91),clear);panel.position.y=.34;
    for(const a of [i*Math.PI*2/3,i*Math.PI*2/3+.91]){
      const edge=mesh(group,new THREE.CylinderGeometry(.012,.012,.49,8),rim);edge.position.set(Math.sin(a)*.80,.34,Math.cos(a)*.80);
    }
  }
  const shelf=mesh(group,new THREE.CylinderGeometry(.81,.81,.025,80),clear);shelf.position.y=.095;
  return group;
}
/** A baked contact wash anchors furniture without another shadow-camera pass. */
export function contactShadow(parent:THREE.Object3D,x:number,z:number,w:number,d:number,opacity=.25){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{opacity:{value:opacity}},
    vertexShader:'varying vec2 uvShadow;void main(){uvShadow=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 uvShadow;uniform float opacity;void main(){vec2 p=(uvShadow-.5)*2.;float a=exp(-dot(p,p)*3.5)*(1.-smoothstep(.7,1.,length(p)));gl_FragColor=vec4(.055,.025,.085,a*opacity);}' });
  const o=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);o.rotation.x=-Math.PI/2;o.position.set(x,.005,z);o.renderOrder=3;parent.add(o);return o;
}
/** Soft indirect colour is baked onto the receiving wall, not added as a per-frame light. */
export function addLightWash(parent:THREE.Object3D,width:number,height:number,color:string,strength:number){
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{tint:{value:new THREE.Color(color)},strength:{value:strength}},
    vertexShader:'varying vec2 washUv;void main(){washUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 washUv;uniform vec3 tint;uniform float strength;void main(){vec2 p=(washUv-.5)*2.;float glow=exp(-dot(p,p)*2.8)*(1.-smoothstep(.7,1.,max(abs(p.x),abs(p.y))));gl_FragColor=vec4(tint*strength,glow);}`});
  const o=new THREE.Mesh(new THREE.PlaneGeometry(width,height),m);parent.add(o);return o;
}
