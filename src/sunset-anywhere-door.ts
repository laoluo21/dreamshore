import {destinationDeck} from './destination-deck.ts';
export {destinationDeck} from './destination-deck.ts';
import {createPortalView,portalMapping,PORTAL_WIDTH,PORTAL_BOTTOM,PORTAL_TOP} from './portal-view.ts';
import * as THREE from 'three';
import {CityMesh,cityMaterial} from './sunset-city-mesh.ts';
import {SKYLINE_ROOFS} from './sunset-horizon.ts';
import type {SkyVehicle} from './sunset-sky-voyages.ts';
import {ANYWHERE_HOME, ENTRANCE_YAW} from './sunset-entrance.ts';
export {ANYWHERE_HOME} from './sunset-entrance.ts';

const homeMatrix = new THREE.Matrix4().makeRotationY(ENTRANCE_YAW).setPosition(ANYWHERE_HOME);
export const GROUND_DESTINATIONS = [
  {id:'port',name:'港仓唱片馆前街',x:-101,floor:-17.45,z:-339},
  {id:'canal',name:'运河住宅 · 花桥',x:530,floor:-17.13,z:-391},
  {id:'cafe',name:'近岛咖啡屋露台',x:-17,floor:-7.2,z:0},
];
export function createAnywhereDoor(scene:THREE.Scene,vehicles:SkyVehicle[],random=Math.random){
  const root=new THREE.Group();root.name='Sunset lounge · anywhere door';scene.add(root);
  const entries=[...SKYLINE_ROOFS.map(r=>({...r,vehicle:undefined as SkyVehicle|undefined})),...GROUND_DESTINATIONS.map(r=>({...r,vehicle:undefined as SkyVehicle|undefined})),...vehicles.map(v=>({id:v.id,name:v.name,x:0,z:-1,floor:0,vehicle:v}))];
  const next=destinationDeck(entries,random);
  let selected=entries[0],away=false,opened=false,progress=0,lastZ=2;
  const local=new THREE.Vector3(),carry=new THREE.Vector3();
  const frame=new CityMesh();
  for(const side of [-1,1])frame.box(side*1.1,1.605,0,.18,3.21,.22,0xd18ba4);
  frame.box(0,3.3,0,2.38,.18,.22,0xe1a2b4);frame.box(0,.03,0,2.2,.06,.35,0xd9b2aa);
  const door=new THREE.Group();door.position.copy(ANYWHERE_HOME);root.add(door);
  door.add(frame.mesh('Anywhere door · rose frame',cityMaterial()));
  const hinge=new THREE.Group();hinge.position.x=-1;door.add(hinge);
  const leaf=new CityMesh();leaf.box(1,1.62,0,1.96,3.2,.1,0xc982a3);
  leaf.box(1,1.7,.065,1.6,2.4,.025,0xdca2b8);leaf.ellipsoid(1.76,1.3,.18,.1,.1,.13,0xe8c49c);
  hinge.add(leaf.mesh('Anywhere door · hinged leaf',cityMaterial(),true));
  const target=new THREE.WebGLRenderTarget(640,1024,{type:THREE.HalfFloatType,depthBuffer:true});
  target.texture.colorSpace=THREE.LinearSRGBColorSpace;
  const windowMat=new THREE.MeshBasicMaterial({map:target.texture,side:THREE.FrontSide,toneMapped:false,fog:false});
  const window=new THREE.Mesh(new THREE.PlaneGeometry(PORTAL_WIDTH,PORTAL_TOP-PORTAL_BOTTOM),windowMat);window.position.set(0,(PORTAL_BOTTOM+PORTAL_TOP)/2,0);door.add(window);window.visible=false;
  const labelCanvas=document.createElement('canvas');labelCanvas.width=768;labelCanvas.height=128;
  const labelMap=new THREE.CanvasTexture(labelCanvas);labelMap.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Mesh(new THREE.PlaneGeometry(2.38,.40),new THREE.MeshBasicMaterial({map:labelMap,side:THREE.DoubleSide}));label.position.set(0,3.64,.09);door.add(label);
  const portalView=createPortalView(),exitMatrix=new THREE.Matrix4(),travelMatrix=new THREE.Matrix4();
  const exitOffset=new THREE.Matrix4().makeTranslation(0,0,-1),viewDirection=new THREE.Vector3();
  const renderSize=new THREE.Vector2(),viewport=new THREE.Vector4(),scissor=new THREE.Vector4();
  const apertureFrustum=new THREE.Frustum(),viewProjection=new THREE.Matrix4();
  function destinationMatrix(){
    if(away)return homeMatrix;
    if(selected.vehicle){selected.vehicle.root.updateWorldMatrix(true,false);return exitMatrix.copy(selected.vehicle.root.matrixWorld).multiply(exitOffset);}
    return exitMatrix.makeTranslation(selected.x,selected.floor,selected.z);
  }
  function title(){
    const c=labelCanvas.getContext('2d')!;
    c.fillStyle='#5d405e';c.fillRect(0,0,768,128);
    c.strokeStyle='#dcab99';c.lineWidth=3;c.strokeRect(9,9,750,110);
    c.fillStyle='#ffe1bc';c.textAlign='center';c.font='48px sans-serif';
    c.fillText(away?'返回落日未眠':opened?selected.name:'任意门 · 下一站会是哪儿',384,82,710);
    labelMap.needsUpdate=true;
  }
  function positionDoor(){
    if(away&&selected.vehicle){selected.vehicle.root.add(door);door.position.set(0,0,-1);}
    else {root.add(door);door.position.copy(away?new THREE.Vector3(selected.x,selected.floor,selected.z):ANYWHERE_HOME);}
    door.rotation.set(0,away?0:ENTRANCE_YAW,0);door.updateWorldMatrix(true,true);lastZ=2;
  }
  function near(p:THREE.Vector3,forward?:THREE.Vector3,otherDoor?:THREE.Vector3){
    door.worldToLocal(local.copy(p));
    if(Math.abs(local.x)>=2.5 || Math.abs(local.z)>=3.3 || local.y<=.5 || local.y>=3)return false;
    if(away || !forward)return true;
    // Both doors are in reach at spawn. Choose the one closest to the crosshair.
    const alignment=(center:THREE.Vector3)=>{
      const x=center.x-p.x,z=center.z-p.z;
      return (x*forward.x+z*forward.z)/Math.max(.001,Math.hypot(x,z));
    };
    const facing=alignment(ANYWHERE_HOME);
    return facing>.32 && (!otherDoor || facing>alignment(otherDoor));
  }
  function toggle(){if(!away&&!opened)selected=next();opened=!opened;title();}
  function reset(){
    away=false;opened=false;progress=0;window.visible=false;hinge.rotation.y=0;positionDoor();title();
  }
  function returnHome(p:THREE.Vector3){
    reset();
    p.copy(door.localToWorld(new THREE.Vector3(0,1.95,1.8)));
    return {yaw:0,pitch:0,name:'落日未眠'};
  }
  function cross(p:THREE.Vector3,yaw=0,pitch=0){
    door.worldToLocal(local.copy(p));const crossed=opened&&progress>.85&&Math.abs(local.x)<.86&&local.y>.5&&local.y<3&&lastZ>0&&local.z<=0;
    lastZ=local.z;if(!crossed)return null;
    portalMapping(door.matrixWorld,destinationMatrix(),travelMatrix);
    p.applyMatrix4(travelMatrix);
    viewDirection.set(-Math.sin(yaw),0,-Math.cos(yaw)).transformDirection(travelMatrix);
    const arrival=moveMapped(p);
    return {...arrival,yaw:Math.atan2(-viewDirection.x,-viewDirection.z),pitch};
  }
  function moveMapped(p:THREE.Vector3){
    away=!away;opened=false;progress=0;window.visible=false;hinge.rotation.y=0;positionDoor();
    door.worldToLocal(local.copy(p));local.z=Math.max(.28,local.z);
    p.copy(door.localToWorld(local));lastZ=.28;title();
    return {name:away?selected.name:'落日未眠'};
  }
  function blocks(x:number,z:number,y:number){
    door.worldToLocal(local.set(x,y,z));
    return Math.abs(local.z)<.2&&local.y>0&&local.y<3.4&&(Math.abs(Math.abs(local.x)-1.1)<.32||(!opened||progress<.85)&&Math.abs(local.x)<1.1);
  }
  function floor(x:number,z:number){
    if(!away||!selected.vehicle)return undefined;
    const v=selected.vehicle;v.root.worldToLocal(local.set(x,v.root.position.y,z));
    return Math.abs(local.x)<v.width/2-.3&&Math.abs(local.z)<v.depth/2-.3?v.root.position.y:null;
  }
  function preview(renderer:THREE.WebGLRenderer,_time:number,camera:THREE.Camera){
    if(!opened||progress<.01||camera.position.distanceTo(door.getWorldPosition(local))>25)return;
    window.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
    apertureFrustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!apertureFrustum.intersectsObject(window))return;
    if(!portalView.update(camera,door.matrixWorld,destinationMatrix()))return;
    renderer.getDrawingBufferSize(renderSize);
    // Match close-up detail to the screen, with bounded memory on high-DPI phones.
    const height=Math.min(1536,Math.max(512,Math.ceil(renderSize.y/128)*128));
    const width=Math.round(height*PORTAL_WIDTH/(PORTAL_TOP-PORTAL_BOTTOM));
    if(target.width!==width||target.height!==height)target.setSize(width,height);
    const oldTarget=renderer.getRenderTarget(),xr=renderer.xr.enabled,shadow=renderer.shadowMap.autoUpdate;
    const scissorTest=renderer.getScissorTest();renderer.getViewport(viewport);renderer.getScissor(scissor);
    const oldVisible=door.visible;door.visible=false;
    try{
      renderer.xr.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);
      renderer.setScissorTest(false);renderer.clear();renderer.render(scene,portalView.camera);
    }finally{
      renderer.setRenderTarget(oldTarget);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);
      renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=shadow;door.visible=oldVisible;
    }
  }
  positionDoor();title();
  return {root,door,toggle,near,blocks,floor,cross,preview,
    returnHome,reset,
    carryBefore(p:THREE.Vector3){if(away&&selected.vehicle)selected.vehicle.root.worldToLocal(carry.copy(p));},
    carryAfter(p:THREE.Vector3){if(away&&selected.vehicle)p.copy(selected.vehicle.root.localToWorld(carry));},
    update(dt:number){progress=THREE.MathUtils.damp(progress,opened?1:0,9,dt);hinge.rotation.y=-progress*Math.PI*.55;window.visible=opened;},
    state:()=>({away,opened,progress,destination:selected.name,id:selected.id,flying:away&&!!selected.vehicle}),
    hint:()=>opened?away?'向前穿门，返回落日未眠 · E 关门':'向前穿门 · E 关门换下一站':away?'打开回家的门':'打开任意门',
  };
}
