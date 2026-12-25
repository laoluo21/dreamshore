import * as THREE from 'three';
import { mainBlock, wings } from './after-school-plan.ts';
import type { Footprint } from './after-school-street.ts';

// Levels are counted from the open passage. The roof is visible in the 2022
// aerial view. The exact rise and run of the glazed inclines are estimates.
const rear=wings[0];
export const bridge={
  x:7.28,half:2.72,north:rear.z+rear.d/2,south:mainBlock.z-mainBlock.d/2,
  first:3.6375,step:3.53,entry:[8.36,9.98] as const,
};
const ramp0=-96.45,ramp1=-91.8;
export function linkHeight(z:number){
  return bridge.first+.68*THREE.MathUtils.clamp((z-ramp0)/(ramp1-ramp0),0,1);
}
export function overGarden(x:number,z:number,previous=0){
  return previous>2.9&&z>=bridge.north&&z<=bridge.south&&Math.abs(x-bridge.x)<=bridge.half;
}
export function linkBoundary(x:number,z:number,r:number,previous=0){
  if(!overGarden(x,z,previous))return false;
  if(z>bridge.south-.29-r||Math.abs(x-bridge.x)>bridge.half-.17-r)return true;
  return z<bridge.north+.17+r&&(x<bridge.entry[0]+r||x>bridge.entry[1]-r);
}

export function buildLink(parent:THREE.Group,blocks:Footprint[]){
  const g=new THREE.Group();g.name='天问楼 · 花园上方的连廊';parent.add(g);
  const {x,half,north,south,step}=bridge;
  const m=new THREE.Object3D(),frames:THREE.Matrix4[]=[],colors:THREE.Color[]=[];
  const white='#e5e0d4',lip='#b3847a',metal='#b8bdb7',steel='#596e72';
  function box(a:number,b:number,c:number,w:number,h:number,d:number,tint:string,tilt=0,roll=0){
    m.position.set(a,b,c);m.scale.set(w,h,d);m.rotation.set(tilt,0,roll,'ZXY');m.updateMatrix();
    frames.push(m.matrix.clone());colors.push(new THREE.Color(tint));
  }
  const tint=new THREE.MeshStandardMaterial({color:'#92b8bc',roughness:.21,metalness:.16,
    transparent:true,opacity:.145,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
  tint.userData.preserveShading=true;
  const glass:number[]=[];
  const roof=new THREE.MeshStandardMaterial({color:"#43a5ac",roughness:.39,metalness:.11,side:THREE.DoubleSide});
  const cuts=[north,-100.5,ramp0,ramp1,-87.26,south];
  for(let i=0;i<cuts.length;i++){
    const z=cuts[i];
    for(const s of [-1,1]){
      const a=x+s*half;
      if(i&&i<cuts.length-1){
        const h=linkHeight(z)+3*step+1.98;
        box(a,h/2,z,.273,h,.31,white);
        box(a,.46,z,.321,.92,.36,'#8b8f89');
        box(a,.966,z,.33,.093,.371,'#adaea1');
        blocks.push([a-.165,a+.165,z-.185,z+.185]);
        box(a+s*.201,h*.49,z,.067,h*.98,.072,'#929c95');
        for(let k=0;k<5;k++)box(a+s*.201,.64+3.51*k,z,.097,.052,.112,steel);
      }
    }
    if(!i)continue;
    const start=cuts[i-1],run=z-start,mid=(z+start)*.5;
    const up=linkHeight(z)-linkHeight(start),tilt=-Math.atan2(up,run),d=Math.hypot(run,up);
    for(let k=0;k<4;k++){
      const y=linkHeight(mid)+k*step;
      // The walk surface, the sill and the window heads follow one slope.
      box(x,y-.135,mid,half*2+.18,.267,d+.016,'#d2cfc1',tilt);
      for(let j=0;j<9;j++)box(x,y+.002,mid+(j/9-.5)*run,half*2-.18,.006,.011,'#9b9d92',tilt);
      box(x,y-.33,z-.106,half*2+.27,.183,.223,'#b6b6a9');
      box(x,y-.304,mid,1.44,.095,.29,steel,tilt);
      box(x,y-.366,mid,1.34,.047,.219,'#faf7e2',tilt);
      for(const s of [-1,1]){
        const a=x+s*half;
        box(a,y+.492,mid,.178,1.03,d,white,tilt);
        box(a,y+.996,mid,.226,.091,d,lip,tilt);
        box(a,y-.175,mid,.254,.153,d,lip,tilt);
        box(a-s*.102,y+.108,mid,.044,.153,d,steel,tilt);
        box(a-s*.12,y+1.081,mid,.086,.066,d,metal,tilt);
        if(k===3){
          box(a,y+1.282,mid,.054,.05,d,steel,tilt);
          for(let j=0;j<6;j++)box(a,linkHeight(start+run*j/6)+k*step+1.13,start+run*j/6,.028,.326,.03,steel);
          continue;
        }
        for(const h of [1.068,2.592,3.191])box(a,y+h,mid,.121,.059,d,metal,tilt);
        const height=(q:number)=>linkHeight(q)+k*step;
        for(let j=0;j<5;j++){
          const q=start+run*j/5;
          box(a,height(q)+2.124,q,.096,2.176,j?.045:.129,j?'#c4cabe':white);
          if(j%2===1)box(a-s*.051,height(q)+1.84,q-.044,.043,.19,.023,'#495856');
        }
        const lo=height(start),hi=height(z);
        glass.push(a,lo+1,start,a,hi+1,z,a,hi+3.2,z, a,hi+3.2,z,a,lo+3.2,start,a,lo+1,start);
        if(i!==3&&k>=1){
          box(a+s*.156,y+.504,mid,.319,.295,run*.65,'#bfab94');
          box(a+s*.156,y+.659,mid,.35,.052,run*.67,'#d4c0ae');
          box(a+s*.172,y+.689,mid,.263,.024,run*.63,'#5e5039');
          for(let j=0;j<17;j++)box(a+s*.24,y+.719+.042*Math.sin(j*4),mid+(j-8)*run*.036,.18,.115+.068*Math.cos(j),.132,j%2?'#596d3c':'#78844a',0,.44*Math.sin(j));
        }
      }
    }
    // A continuous barrel vault above the open top gallery. Lift the
    // transverse ribs off the skin by a few centimetres to avoid flicker.
    const high=(u:number,q:number)=>linkHeight(q)+step*3+2.14+1.19*Math.sqrt(Math.max(0,1-u*u));
    const skin:number[]=[],n=22;
    for(let j=0;j<n;j++){
      const a=Math.sin(Math.PI*(j/n-.5)),b=Math.sin(Math.PI*((j+1)/n-.5));
      const left=x+half*a,right=x+half*b;
      const u=[left,high(a,start),start],v=[right,high(b,start),start],w=[right,high(b,z),z],q=[left,high(a,z),z];
      skin.push(...u,...q,...w,...u,...w,...v);
      for(const t of [start,mid,...(i===cuts.length-1?[z]:[])])
        box((left+right)/2,(high(a,t)+high(b,t))/2+.026,t,Math.hypot(right-left,high(b,t)-high(a,t))+.014,.051,.066,'#85a9a8',0,Math.atan2(high(b,t)-high(a,t),right-left));
    }
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(skin,3));geo.computeVertexNormals();
    const top=new THREE.Mesh(geo,roof);top.receiveShadow=top.castShadow=true;g.add(top);
    for(const s of [-1,1]){
      const a=x+half*s,h=high(1,mid);
      box(a,h,mid,.171,.202,d,'#367a7b',tilt);
      for(let j=0;j<2;j++)box(a,(high(1,start)+high(1,z))/2-.547,mid+(j-.5)*run*.67,.092,1.266,.089,steel);
    }
  }
  const pane=new THREE.BufferGeometry();pane.setAttribute('position',new THREE.Float32BufferAttribute(glass,3));pane.computeVertexNormals();
  const windows=new THREE.Mesh(pane,tint);windows.name='连廊 · 朝向两座花园的窗';g.add(windows);
  for(let k=0;k<4;k++){
    const y=linkHeight(south)+k*step;
    box(x,y+1.61,south-.159,5.38,3.24,.129,'#e1ded2');
    for(const side of [-1,1]){
      box(x+side*.637,y+1.285,south-.244,1.261,2.57,.085,'#415953');
      box(x+side*.637,y+1.79,south-.292,1.025,1.24,.02,'#7e9591');
      box(x+side*.637,y+1.947,south-.316,1.05,.046,.03,metal);
      box(x+side*.121,y+1.06,south-.34,.035,.341,.056,'#ced1c7');
    }
    for(const a of [-1.31,1.31])box(x+a,y+1.31,south-.259,.101,2.62,.124,metal);
    box(x,y+2.611,south-.256,2.72,.081,.124,metal);
    // The west half of the second-floor landing is over the stairwell.
    if(!k){
      box(6.42,bridge.first+1.622,north+.066,3.846,3.244,.14,white);
      box(6.42,bridge.first+.551,north+.15,3.846,1.11,.043,'#8ba397');
    }
  }
  const shell=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.71}),frames.length);
  frames.forEach((mat,i)=>{shell.setMatrixAt(i,mat);shell.setColorAt(i,colors[i]);});
  shell.castShadow=shell.receiveShadow=true;g.add(shell);
}
