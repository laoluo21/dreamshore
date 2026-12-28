import * as THREE from 'three';
import {createAirMaterials,type CableUniforms} from './cable-light.ts';
import type {Parts} from './cable-parts.ts';
import {random} from './cable-kit.ts';
import {EXIT} from './cable-plan.ts';

/** 微光索道 · nobody is ever seen. But the soup steams, the fans go round, and somebody upstairs is burning paper. */
/** x y z, size, how high it climbs, seconds, strength (negative: it answers when a lid is lifted). */
const PUFFS:readonly (readonly [number,number,number,number,number,number,number,number])[]=[
  [3.74,1.16,33.78,.62,1.5,3.4,-.15,7],[3.76,1.20,34.42,.74,1.7,3.8,-.20,9],[3.74,1.12,35.05,.56,1.3,3.1,-.13,6],/* the noodle stall */
  [2.50,1.74,-23.57,.24,.60,2.6,.11,4],/* hot water */
  [2.79,.40,20.98,.11,1.6,6.5,.12,8],/* incense */
  [-24,7.6,-18,2.2,9,17,.17,7],[-19,8.0,6,1.8,8,15,.15,6],[-9,-9.6,-22,2.6,7,20,.13,6],[-15.7,10.1,27,1.6,7,14,.16,6],[-35,14.8,-24,2.6,11,19,.15,6],/* kitchens that vent into the canyon */
  [-9,-13.8,6,5.5,2.4,34,.10,9],[-8,-13.8,-14,6.0,2.6,38,.11,9],[-10,-13.8,26,5.5,2.4,36,.10,8],/* what the water breathes out */
];
export function createLife(scene:THREE.Scene,uniforms:CableUniforms,parts:Parts,phone:boolean){
  const mat=createAirMaterials(uniforms),geometry:THREE.BufferGeometry[]=[],d=random(6021),group=new THREE.Group();group.name='cable-life';scene.add(group);
  const card=()=>{const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);geometry.push(g);return g;};
  const add=(g:THREE.BufferGeometry,m:THREE.Material,name:string,order:number)=>{const q=new THREE.Mesh(g,m);q.frustumCulled=false;q.renderOrder=order;q.name=name;q.matrixAutoUpdate=false;group.add(q);return q;};
  {const a:number[]=[],b:number[]=[];for(const [x,y,z,size,rise,life,k,n] of PUFFS)for(let i=0;i<(phone?Math.ceil(n*.6):n);i++){a.push(x,y,z,(i+d()*.4)/n);b.push(size,rise,life,k);}const g=card();g.instanceCount=a.length/4;g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(b),4));add(g,mat.puff,'steam',5);}
  {const g=new THREE.InstancedBufferGeometry(),n=14;g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([0,0,.22,0,0,-.26,-.62,0,-.10,0,0,-.26,0,0,.22,.62,0,-.10]),3));g.instanceCount=n;g.setAttribute('iA',new THREE.InstancedBufferAttribute(Float32Array.from({length:n*4},(_,i)=>i%4===3?d():d.in(-1,1)),4));geometry.push(g);add(g,mat.bird,'birds',1);}
  {const a:number[]=[],b:number[]=[];for(const [x,y,z] of [[.17,4.40,-1.1],[.17,4.40,-6.5],[.18,4.41,-11.9],[2.86,3.95,-8.0],[2.85,4.14,-14.3],[-.36,4.45,-6.2],[-.36,4.45,-2.6],[1.7,4.55,-3.3],[-2.6,3.0,-18.2],[-.5,4.4,-19.6],[2.92,3.55,16.4],[-1.0,4.35,37.6]] as const){a.push(x,y,z,d());b.push(d.in(2.2,6.4),y+.02);}const g=card();g.instanceCount=a.length/4;g.setAttribute('iA',new THREE.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('iB',new THREE.InstancedBufferAttribute(new Float32Array(b),2));add(g,mat.drip,'drips',5);}
  const tube=parts('mvTube');tube.position.set(.55,4.225,-27.2);let last=0;
  return {
    /** `lid`: how recently somebody looked into the pot. `open`: the folding gate, 0 … 1. */
    update(t:number,lid:number,open:number){const dt=Math.min(.1,Math.max(0,t-last));last=t;mat.boost.value=lid;
      parts('mvFan',0).rotation.y+=dt*2.3;parts('mvFan',1).rotation.y+=dt*1.7;parts('mvPole').rotation.y-=dt*1.25;
      /* a tube that has been about to start for years */const q=t%11.3,on=q<.07||q>.16&&q<.21||q>.42&&q<.50||q>3.1&&q<3.16||q>3.3&&q<4.9&&Math.sin(t*61)>-.2;tube.visible=on;
      const g=parts('mvFold');g.scale.x=1-.86*open;g.position.z=EXIT.z-EXIT.wide/2;},
    dispose(){for(const g of geometry)g.dispose();mat.dispose();},
  };
}
export type CableLife=ReturnType<typeof createLife>;
