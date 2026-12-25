import * as THREE from 'three';
import { schoolRandom } from './school-details.ts';
import type { XZ } from './after-school-plan.ts';

// Two weather strips for the original render and the stone dado. These are
// sparse decals, so the aggregate in the existing wall still reads through.
function patina(){
  const r=schoolRandom(427013),w=1536,h=384;
  if(typeof document==='undefined')return new THREE.Texture();
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d')!;
  g.save();g.beginPath();g.rect(0,0,w,304);g.clip();
  const edge=g.createLinearGradient(0,0,0,304);
  edge.addColorStop(0,'#433a3076');edge.addColorStop(.09,'#70583e19');
  edge.addColorStop(.48,'#66523a00');edge.addColorStop(.92,'#78735412');edge.addColorStop(1,'#4d472e5b');
  g.fillStyle=edge;g.fillRect(0,0,w,304);
  for(let j=0;j<81;j++){
    const x=r()*w,span=4+25*r(),wet=21+r()**2*169;
    for(let k=0;k<7;k++){
      const len=wet*(.27+.73*r()),u=x+span*r(),width=1+span*.39*r();
      const drip=g.createLinearGradient(0,0,0,len);
      drip.addColorStop(0,k%3?'#42372238':'#72704c42');drip.addColorStop(1,'#463c2a00');
      g.fillStyle=drip;g.fillRect(u,0,width,len);
    }
  }
  for(let j=0;j<29;j++){
    const x=58+r()*(w-116),y=72+r()*171;
    g.strokeStyle=j%2?'#d9d1bc3a':'#695a3a2c';g.lineWidth=.65+r()*.8;
    g.beginPath();g.moveTo(x,y);
    for(let k=1;k<11;k++)g.lineTo(x+(r()-.5)*4+k*.81,y+3.8*k);
    g.stroke();
  }
  g.restore();
  const moss=['#605e357e','#47533264','#75844558','#56613666','#44452d47'];
  for(let j=0;j<75;j++){
    const x=51+r()*(w-102),rise=6+r()**2*52;
    for(let k=0;k<156;k++){
      const u=x+(r()-.5)*76,v=rise*r()**2*Math.max(0,1-((u-x)/40)**2);
      g.fillStyle=moss[k%5];g.fillRect(u,304-v,.8+4*r(),1.2+4*r());
      g.fillRect(u,382-v*.85,.71+3*r(),1+r()*3.44);
    }
  }
  for(let j=0;j<14500;j++){
    g.fillStyle=j%2?'#f6eedc2c':'#372d2427';g.fillRect(r()*w,r()*h,.62+1.21*r(),.7+2.83*r());
  }
  for(let i=0;i<124;i++){
    const x=9+r()*(w-18);
    g.fillStyle='#59564f47';g.fillRect(x,308,1+3*r(),6+24*r());
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.anisotropy=4;
  return map;
}

// Clusters of Virginia creeper spill over a few joints. One cut-out texture
// supplies all three variations, with branching stems and lobed leaves.
function ivy(){
  const r=schoolRandom(43115);
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=1152;c.height=384;
  const g=c.getContext('2d')!;
  const colors=['#617936','#4a672f','#6a7e35','#537239','#7e8e47','#556836','#819852','#416129'];
  function leaf(x:number,y:number,angle:number,size:number){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size);
    g.fillStyle=colors[Math.floor(r()*colors.length)];
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-5,-4,-11,0,-13,4);
    g.lineTo(-7,5);g.lineTo(-10,13);g.lineTo(-4,10);g.lineTo(1,20);
    g.lineTo(5,10);g.lineTo(10,12);g.lineTo(7,4);g.lineTo(11,1);
    g.quadraticCurveTo(7,-3,0,0);g.fill();
    g.strokeStyle='#bac4827c';g.lineWidth=.84;g.beginPath();g.moveTo(0,-3);g.lineTo(.7,13);g.stroke();
    g.restore();
  }
  for(let id=0;id<3;id++){
    g.save();g.translate(id*384,0);
    g.beginPath();g.rect(2,0,380,381);g.clip();
    for(let j=0;j<29;j++){
      const x=33+320*r(),length=(.26+r()**2*.74)*(336-.58*Math.abs(193-x));
      const angle=.6*(r()-.5),phase=r()*6.28;
      const branch=(y:number)=>x+y*angle+15*Math.sin(y*.037+phase)+3*Math.sin(y*.119+phase);
      g.strokeStyle=j%2?'#66602e':'#3c5328';g.lineWidth=1.85;
      g.beginPath();g.moveTo(branch(0),0);for(let y=5;y<=length;y+=5)g.lineTo(branch(y),y);g.stroke();
      for(let y=3;y<length-3;y+=6+r()*9)leaf(branch(y),y,(r()-.5)*3,.43+r()*.82);
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function wallWeather(group:THREE.Group){
  const r=schoolRandom(91581);
  const stains=new THREE.MeshBasicMaterial({map:patina(),transparent:true,depthWrite:false,opacity:.63,
    blending:THREE.MultiplyBlending,premultipliedAlpha:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const plant=new THREE.MeshStandardMaterial({map:ivy(),alphaTest:.48,roughness:.89,side:THREE.DoubleSide});
  return function age([x0,z0]:XZ,[x1,z1]:XZ,h:number,both=true,north=false){
    const dx=x1-x0,dz=z1-z0,w=Math.hypot(dx,dz),nx=-dz/w,nz=dx/w,angle=-Math.atan2(dz,dx);
    const panel=(u:number,y:number,offset:number,width:number,height:number,mat:THREE.Material,left:number,right:number,bottom:number,top:number)=>{
      const geo=new THREE.PlaneGeometry(width,height),uv=geo.attributes.uv;
      for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)?right:left,uv.getY(i)?top:bottom);
      const mesh=new THREE.Mesh(geo,mat);
      mesh.position.set(x0+dx*u+nx*offset,y,z0+dz*u+nz*offset);
      mesh.rotation.y=angle+(offset<0?Math.PI:0);mesh.receiveShadow=true;
      group.add(mesh);
    };
    const low=north?.68:both?.459:.421;
    const upper=both?h-.021:h,dado=north?.604:.383;
    for(const side of both?[1,-1]:[1]){
      const offset=r();
      panel(.5,(upper+low)/2,(both?.139:.144)*side,w-.12,upper-low,stains,offset,offset+w/14.3,81/384,1);
      panel(.5,dado/2+.016,.178*side,w-.12,dado,stains,offset+.25,offset+.25+w/14.3,0,76/384);
    }
    if(w<11)return;
    const count=Math.ceil(w/22);
    for(let i=0;i<count;i++){
      const u=(i+.22+.55*r())/count,variation=i%3,span=(1.23+r()*1.37)*(north?.52:1);
      // The leaves clear both the cap and the projecting piers.
      panel(u,h+.085-span/2,.202,span*1.05,span,plant,(variation+.006)/3,(variation+.994)/3,0,1);
    }
  };
}
