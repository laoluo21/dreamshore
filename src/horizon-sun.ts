import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { sequence, TAU } from './online-art.ts';

/** Extra detail below the resolution of the light atlas. In plan, R/G encode
 * contact and leaf shadows, B the pool of light concentrated by polished edges. */
export function floorLight(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1536;
  const c=canvas.getContext('2d')!,rand=sequence(1339);
  c.fillStyle='#ffff00';c.fillRect(0,0,1536,1536);
  c.setTransform(240,0,0,240,720,240);
  const line=(x:number,y:number,a:number,b:number,w:number,tone:string)=>{
    c.strokeStyle=tone;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  };
  function shade(x:number,y:number,rx:number,ry:number,strength:number){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const grad=c.createRadialGradient(0,0,0,0,0,1);
    grad.addColorStop(0,'rgba(0,10,0,'+strength+')');grad.addColorStop(.48,'rgba(0,10,0,'+strength*.51+')');
    grad.addColorStop(1,'rgba(0,10,0,0)');c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  }
  for(const [x,y,r] of [[-.89,.346,.5],[-2.436,-.144,.288],[2.08,.89,.522],[2.477,1.921,.375],[2.88,-.28,.385],[2.97,2.663,.25]]){
    shade(x,y,r*1.23,r,.52);
  }
  for(let i=0;i<5;i++){
    const a=i*TAU/5+.29;
    const x=-.893+.311*Math.cos(a),z=.335-.311*Math.sin(a);
    shade(x,z,.098,.078,.89);shade(x,z,.041,.041,.91);
    line(x,z,x-.05,z+.097,.038,'#20310087');line(x-.05,z+.097,-.96,.493,.03,'#2430007e');
  }
  for(const x of [-2.133,-2.,-.411,-.029]){
    shade(x,-.34,.127,.582,.65);
    line(x,-.629,x,-.059,.029,'#224000b8');
    for(const z of [-.628,-.057]){
      line(x,z,x-.32,z+.817,.024,'#343b005c');
      line(x+.013,z,x-.306,z+.817,.013,'#fffffff5');
      line(x-.015,z,x-.332,z+.817,.006,'#ffffffe8');
    }
  }
  for(const z of [.13,.33,.56,.864]){
    line(-.435-.41*z,z,-.037-.41*z,z,.017,'#35440065');
    line(-.423-.41*z,z+.016,-.011-.41*z,z+.016,.011,'#fffffff7');
  }
  // Soft silhouettes cast by the right-hand palm across the polished stone.
  c.save();c.filter='blur(4px)';
  for(let i=0;i<12;i++){
    const a=rand()*TAU,r=.52+rand()*.84;
    const x=1.126,z=1.31,dx=Math.cos(a)*r,dz=.71*Math.sin(a)*r;
    line(x,z,x+dx,z+dz,.011,'#2035005d');
    for(let j=0;j<10;j++){
      const t=.25+.073*j;
      for(const side of [-1,1]){
        const w=(1.12-t)*(.174+rand()*.163);
        c.fillStyle='rgba(35,58,0,'+(.233+rand()*.343)+')';
        c.beginPath();c.ellipse(x+dx*t-side*dz*w*.35,z+dz*t+side*dx*w*.32,w,.024+rand()*.017,a+side*.8,0,TAU);c.fill();
      }
    }
  }
  c.restore();
  const map=new THREE.CanvasTexture(canvas);
  map.flipY=false;map.anisotropy=4;
  return map;
}

/** A small second mirror sees just the opaque desk accessories. Its camera
 * never draws a second bay, refraction pass, or recursive floor mirror. */
export function deskPolish(room:THREE.Group,scene:THREE.Scene){
  const layer=7;
  room.traverse(o=>{
    if(o instanceof THREE.Mesh&&!o.material.transparent&&!o.material.isMeshPhysicalMaterial&&
      (['Furniture','Phones','Leaves'].includes(o.parent!.name)||o.name.startsWith('晴空桌面')))o.layers.enable(layer);
  });
  scene.traverse(o=>{if(o instanceof THREE.Light)o.layers.enable(layer);});
  const plane=new Reflector(new THREE.PlaneGeometry(2.143,.642),{textureWidth:512,textureHeight:320,clipBias:.001,multisample:0,color:0xbadbeb});
  plane.name='透明台面 · 小音箱的倒影';plane.camera.layers.set(layer);
  plane.rotation.x=-Math.PI/2;plane.position.set(-1.09,.736,-.343);
  plane.renderOrder=5;
  const material=plane.material as THREE.ShaderMaterial;
  material.transparent=true;material.depthWrite=false;
  material.uniforms.strength={value:.4};
  material.fragmentShader='uniform float strength;\n'+material.fragmentShader.replace(
    'blendOverlay( base.rgb, color ), 1.0','base.rgb, strength');
  const render=plane.onBeforeRender.bind(plane);
  let previous=-Infinity;
  plane.onBeforeRender=(...args)=>{
    const settings=scene.userData.bayGraphics;
    const visible=settings?.reflection!=='off' && args[2].userData.primaryBayView;
    material.uniforms.strength.value=visible?.47:0;
    if(!visible)return;
    const now=performance.now();
    if(now-previous<1000/Number(settings?.reflectionRate??30)-1)return;
    previous=now;
    const size=args[0].getDrawingBufferSize(new THREE.Vector2());
    const scale=Math.min(1,(settings?.reflection==='full'?1200:798)/Math.max(size.x,size.y));
    plane.getRenderTarget().setSize(Math.round(size.x*scale),Math.round(size.y*scale));
    render(...args);
  };
  room.add(plane);
  return ()=>plane.getRenderTarget().dispose();
}
