import * as THREE from 'three';
import { type ThemeRoom } from './room-kit.ts';
import { createPixelStage } from './pixel-stage.ts';
import { autumnCoast, autumnGround, autumnFloor, SHORE } from './autumn-coast.ts';
import { oldMaple, hangingSwing, SWING_X, SWING_Z } from './autumn-tree.ts';
import { autumnField, harvest, wheatEdge } from './autumn-field.ts';
import { pixelIcon, sequence, TAU } from './online-art.ts';

function october(scene:THREE.Scene){
  const random=sequence(10361);
  const rows=['.......d...','...d..dd...','d..dd.dd..d','dddmdddmd.d','dmffmmmmmdd','.dmffmmmd..','..ddmmmd...','....dd.....','...d.......'];
  const maps=[['#872002','#d93401','#ff7014'],['#a83602','#f67e0b','#ffcb32'],['#9e290a','#e15002','#ff9717']].map(([d,m,f])=>
    new THREE.MeshBasicMaterial({map:pixelIcon(rows,{d,m,f}),side:THREE.DoubleSide,alphaTest:.35,toneMapped:false}));
  const leaves=maps.map((mat,i)=>{
    const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,55);
    mesh.name='十月落叶 '+(i+1);mesh.frustumCulled=false;scene.add(mesh);return mesh;
  });
  const helper=new THREE.Object3D();
  const flight:{x:number;z:number;s:number;phase:number;speed:number;mesh:THREE.InstancedMesh;i:number}[]=[];
  for(const mesh of leaves)for(let i=0;i<mesh.count;i++){
    const a=random()*TAU,r=random()**.7*3.6,s=.063+random()*.107;
    const x=2.98+r*Math.cos(a),z=.598+r*Math.sin(a);
    if(i<11){
      flight.push({x,z,s,mesh,i,phase:random(),speed:.043+random()*.073});
    }else{
      helper.position.set(x,autumnFloor(x,z)+.018,z);
      helper.rotation.set(-1.32+(random()-.5)*.4,0,random()*TAU);
      helper.scale.setScalar(s);helper.updateMatrix();mesh.setMatrixAt(i,helper.matrix);
    }
  }
  return (time:number)=>{
    for(const {x,z,s,mesh,i,phase,speed} of flight){
      const k=(time*speed+phase)%1,t=k*16+phase*32;
      const xx=x+.41*Math.cos(t*.6)-k*.79,zz=z+.35*Math.sin(t);
      helper.position.set(xx,autumnFloor(xx,zz)+.044+3.88*(1-k),zz);
      helper.rotation.set(.526*Math.sin(t*1.9),t*.44,.66*Math.cos(t*.99)+.39);
      helper.scale.setScalar(s);helper.updateMatrix();mesh.setMatrixAt(i,helper.matrix);
    }
    leaves.forEach(m=>m.instanceMatrix.needsUpdate=true);
  };
}
export function createAutumnRoom(scene:THREE.Scene):ThemeRoom{
  scene.userData.sceneryMode='geometry';scene.userData.customLighting=true;
  scene.background=new THREE.Color('#ff9b17');
  scene.add(new THREE.HemisphereLight('#ffedc2','#e28d37',1.91));
  const clock={value:0}, stage=createPixelStage(scene,clock,{height:312,bloom:.62});
  autumnCoast(scene,clock);autumnGround(scene);autumnField(scene,clock);oldMaple(scene,clock);
  const swing=hangingSwing(scene),leaves=october(scene);
  const colliders:THREE.Box3[]=[];
  const solid=(x:number,z:number,w:number,d:number)=>colliders.push(new THREE.Box3(
    new THREE.Vector3(x-w/2,-1,z-d/2),new THREE.Vector3(x+w/2,4,z+d/2)));
  solid(SWING_X,SWING_Z,1.387,.671);
  for(const [x,z] of harvest)solid(x,z,.632,.482);
  const update=(time:number)=>{
    const t=clock.value=Math.floor(time*14)/14;
    swing.update(t);leaves(t);
  };
  update(0);
  return {
    id:'autumn',name:'秋千上的晚霞',english:'THE OCTOBER SWING',time:'17:26',
    entry:{position:[0,1.7,4.55],yaw:0,pitch:-.162},
    bounds:{minX:-10.23,maxX:10.23,minZ:SHORE+.265,maxZ:5.766},
    groundAt:autumnFloor,colliders,
    blocks(x,z,r){
      if(Math.hypot(x-3.806,z-.596)<.524+r)return true;
      const dx=x+7.617,dz=z+4.792;
      // Transform the visitor to the local axes of the little house.
      const across=dx*Math.cos(1.071)-dz*Math.sin(1.071);
      const depth=dx*Math.sin(1.071)+dz*Math.cos(1.071);
      if(Math.abs(across)<1.268+r&&depth> -1.78-r&&depth<.155+r)return true;
      if(x< -5.38+r&&Math.abs(z+3.518+.045*(x+5.46)/.524)<.089+r)return true;
      if(z>-3.45-r&&x<wheatEdge(z)+r&&x>-6.51-r)return true;
      return x>.142-r&&Math.abs(z+6.396+.25*Math.sin((x-.22)/.483*.394))<r+.105;
    },
    seat(point){
      if(Math.abs(point.x-SWING_X)>1.31||Math.abs(point.z-SWING_Z)>1.239)return;
      return {position:swing.eye,yaw:.338,pitch:-.087,label:'坐上秋千，看一会儿晚霞'};
    },
    ...stage,update
  };
}
