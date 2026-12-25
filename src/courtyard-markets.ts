import * as THREE from 'three';
import {StreetKit,tree} from './courtyard-kit.ts';
import {streetSignPost} from './courtyard-streetscape.ts';
import {SignAtlas} from './millennium-kit.ts';
import {bench} from './courtyard-civic-buildings.ts';
import {bicycle} from './courtyard-buildings.ts';
import {lantern,marketStock,type Solid} from './courtyard-market-goods.ts';
import {marketLots,buildMarket,type Poster} from './courtyard-market-buildings.ts';

function newYearPrints(scene:THREE.Scene):Poster{
  const paper=new THREE.MeshStandardMaterial({roughness:.88});
  paper.userData.preserveShading=true;
  if(typeof Image!=='undefined'){
    const url=new URL('../art/new-year-market-prints.webp',import.meta.url).href;
    const artwork=new THREE.TextureLoader().loadAsync(url).then(map=>{
      map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;paper.map=map;paper.needsUpdate=true;
    });
    scene.userData.assetsReady=Promise.all([scene.userData.assetsReady,artwork]);
  }
  const frames=Array.from({length:6},(_,cell)=>{
    const geo=new THREE.PlaneGeometry(1,1),uv=geo.getAttribute('uv');
    for(let j=0;j<4;j++)uv.setXY(j,(cell%3+.008+uv.getX(j)*.984)/3,(1-Math.floor(cell/3)+.008+uv.getY(j)*.984)/2);
    return geo;
  });
  return (k,cell,x,y,z,w,h,yaw=0)=>{
    const art=new THREE.Mesh(frames[cell],paper);art.position.set(x,y,z);art.rotation.y=yaw;art.scale.set(w,h,1);art.receiveShadow=true;k.group.add(art);
  };
}
function directory(k:StreetKit,x:number,z:number,yaw:number,title:string,sub:string,solid:Solid){
  streetSignPost(k,x,z,yaw,title,sub,'#85453c',solid);
}
function shoppingStreet(k:StreetKit,solid:Solid){
  const asphalt='#929487',paving='#b9b09a',iron='#728479';
  k.box(18.9,-.26,50.6,197,.44,78.1,'#a5a28b','asphalt');
  k.box(19,.002,46.8,182,.052,7.8,paving,'paving');
  k.box(19,.030,46.8,182,.038,4.2,asphalt,'asphalt');
  for(const x of [-20.6,35.8,101.2]){
    k.box(x,-.005,43.2,3.6,.059,71.8,'#a49f88','paving');
  }
  k.box(28.3,-.002,10.5,19.2,.052,2.85,paving,'paving');
  k.box(22.56,-.002,5.37,3.35,.050,11.58,paving,'paving');
  for(const [i,x] of [-67.2,-53.5,-14.4,1.7,40.1,63.9,99.0,107.3].entries()){
    const z=i%2?42.48:51.18;
    k.piece('post',x,2.40,z,.083,4.80,.083,iron,'metal');k.box(x,4.74,z,1.57,.094,.095,iron,'metal');
    for(const side of [-1,1])lantern(k,x+side*.68,4.14,z,.34);
    k.piece('ball',x,5.04,z,.264,.27,.264,'#ece0bc');
    solid(x,z,.25,.25);
  }
  for(const [i,[x,z,s]] of [[-66.5,59,1.83],[91.3,64.9,2.0],
    [-8.4,29.4,1.64],[39.3,24.1,1.71],[101.5,22.3,1.64],[-59.3,74.0,1.86]].entries()){
    tree(k,x,z,s,i+5);solid(x,z,s*1.60,s*1.10);
    bench(k,x,.034,z+2.48,2.28);solid(x,z+2.48,2.30,.65);
    k.box(x,.006,z,8.2,.074,8.45,'#b5ae97','paving');
  }
  const racks=[[-21.7,57.5],[88.0,54.9],[-31.4,19.8]];
  for(const [x,z] of racks){
    for(let j=0;j<4;j++){
      const xx=x+j*.84;
      k.rod([xx,.09,z-.38],[xx,.64,z-.20],.037,iron);
      k.rod([xx,.64,z-.20],[xx,.64,z+.22],.037,iron);
      k.rod([xx,.64,z+.22],[xx,.09,z+.39],.037,iron);
    }
    bicycle(k,x+.83,z+.27);solid(x+1.23,z+.05,3.16,1.05);
  }
  directory(k,6.2,2.6,0,'灯花南里 →','万家福百货 · 荷塘曲桥园',solid);
  directory(k,32.81,13.23,Math.PI,'灯 花 南 里','沿灯笼往前 · 前方路口',solid);
  directory(k,-23.7,11.33,Math.PI,'灯 花 南 里','进南院 · 沿街办年货',solid);
  directory(k,32.16,42.88,Math.PI,'灯 花 南 里','百货钟楼 · 荷塘 · 居民院',solid);
  directory(k,-66.92,48.19,Math.PI/2,'灯 花 南 里','年货南街 · 钟楼百货',solid);
}
export function addNewYearMarkets(scene:THREE.Scene,surfaces:StreetKit['surfaces'],obstacle:Solid){
  const atlas=new SignAtlas(.5),stock=marketStock(),poster=newYearPrints(scene);
  const street=new StreetKit(scene,'灯花南里 · 年货南街',atlas,surfaces);shoppingStreet(street,obstacle);street.finish();
  const shopGlass=surfaces.pane.clone();shopGlass.opacity=.21;shopGlass.metalness=.12;
  const finishes={...surfaces,pane:shopGlass};
  const light=new THREE.PointLight('#ffedcd',0,19,2);
  light.visible=false;scene.add(light);
  const shops=marketLots.map(l=>{
    const k=new StreetKit(scene,l.name,atlas,finishes);
    const yaw=l.turn*Math.PI/2,cos=Math.round(Math.cos(yaw)),sin=Math.round(Math.sin(yaw));
    k.group.position.set(l.x,0,l.z);k.group.rotation.y=yaw;
    const paving=new StreetKit(scene,l.name+' · 临街铺地',atlas,surfaces);
    paving.group.position.copy(k.group.position);paving.group.rotation.y=yaw;
    const curb={clock:16,depot:19,coop:12.9,ocean:17.2,sweets:18.5}[l.kind],front=l.d/2;
    paving.box(0,.006,front+1.62,l.w+1.05,.058,3.26,'#bcb39c','paving');
    paving.box(0,.030,(front+curb)/2,3.20,.030,curb-front,'#c3b59b','paving');
    paving.box(0,-.009,-front-1.92,l.w+1.20,.056,3.86,'#969a8a','asphalt');
    paving.finish();
    const solid:Solid=(x,z,w,d)=>obstacle(l.x+cos*x+sin*z,l.z-sin*x+cos*z,cos?w:d,cos?d:w);
    return {l,cos,sin,group:k.group,...buildMarket(k,l,stock,solid,poster),progress:0};
  });
  return {
    buildings:shops.map(s=>s.group),
    updateViewer(position:THREE.Vector3,dt:number){
      light.visible=false;
      for(const s of shops){
        const dx=position.x-s.l.x,dz=position.z-s.l.z;
        const x=dx*s.cos-dz*s.sin,z=dx*s.sin+dz*s.cos;
        s.interior.visible=x*x+z*z+(position.y-2)**2<76**2;
        if(position.y<s.l.eave && Math.abs(x)<s.l.w/2 && z>-s.front && z<s.front+1.3){
          const fade=1-THREE.MathUtils.smoothstep(z,s.front-2,s.front+1.3);
          light.position.set(s.l.x,Math.min(5.3,s.l.eave-.5),s.l.z);
          light.intensity=47*fade;light.visible=true;
        }
        const near=position.y<4 && Math.abs(z-(s.front-.16))<3.65 && Math.abs(x)<3.30;
        const next=THREE.MathUtils.clamp(s.progress+(near?1.80:-1.02)*dt,0,1);
        if(next===s.progress)continue;s.progress=next;
        const gap=next*next*(3-2*next)*(s.half-.08);
        s.leaves.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*(gap+s.half/2);});
      }
    },
    blocks(x:number,z:number,r:number){
      return shops.some(s=>{
        const dx=x-s.l.x,dz=z-s.l.z;
        if(Math.abs(dx*s.sin+dz*s.cos-(s.front-.16))>r+.06)return false;
        const xx=dx*s.cos-dz*s.sin;
        return s.leaves.some(leaf=>Math.abs(xx-leaf.position.x)<s.half/2+r);
      });
    },
  };
}
