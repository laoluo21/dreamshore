import * as THREE from 'three';
import { schoolRandom } from './school-details.ts';
import type { Footprint } from './after-school-street.ts';

const tau=2*Math.PI;
const point=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);

// Three sprays of pinnate leaves and a single tapered raceme. The stem starts
// at the top centre of each tile so shoots keep their attachment as they bend.
function wisteriaMap(){
  const c=document.createElement('canvas');c.width=c.height=512;
  const g=c.getContext('2d')!,r=schoolRandom(819);
  for(let n=0;n<4;n++){
    g.save();g.translate((n%2)*256+128,n>=2?256:0);
    const bow=[18,-12,6,-5][n];
    const stalk=(t:number)=>4*t*(1-t)*bow;
    g.strokeStyle='#859246';g.lineWidth=2.6;
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(bow*2,103,0,206);g.stroke();
    if(n===3){
      for(let j=0;j<37;j++){
        const t=j/36,a=j*2.4,scale=1.13-.65*t;
        const x=stalk(t)+Math.sin(a)*(47-34*t),y=29+193*t;
        g.strokeStyle='#8f8454';g.lineWidth=1.6;g.beginPath();g.moveTo(stalk(t),206*t);
        g.lineTo(x,y);g.stroke();g.save();g.translate(x,y);g.rotate(-Math.sin(a)*.6);g.scale(scale,scale);
        g.fillStyle=['#9c82b0','#8973ac','#bb9ccb','#9782bf'][j%4];
        g.beginPath();g.ellipse(0,9,12,16,0,0,tau);g.fill();
        g.fillStyle=['#dccae8','#cbc0eb','#e3cfeb'][j%3];
        g.beginPath();g.ellipse(0,2,17,10,.2,0,tau);g.fill();
        g.fillStyle='#fff0cb';g.fillRect(-3,3,6,4);g.restore();
      }
    }else{
      const pairs=4+n;
      for(let j=0;j<=pairs*2;j++){
        const end=j===pairs*2,t=end?1:.09+.77*(j+.12)/(pairs*2);
        const w=end?19:15+r()*6,len=end?45:56+28*Math.sin(t*3)+r()*7;
        g.save();g.translate(stalk(t),t*206);
        g.rotate(end?-.13:(j%2?1:-1)*(1.57-.68*t+.24*(r()-.5)));
        g.fillStyle=['#6f943d','#91ac45','#537832','#789342','#809d38','#94ad51'][Math.floor(r()*6)];
        g.beginPath();g.moveTo(0,0);g.bezierCurveTo(w*.96,5,w*1.62,len*.45,1,len);
        g.bezierCurveTo(-w*.51,len*.81,-w*1.93,len*.26,0,0);g.fill();
        g.fillStyle='#273d2936';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-5,len*.5,1,len);
        g.bezierCurveTo(-w*.51,len*.81,-w*1.93,len*.26,0,0);g.fill();
        g.strokeStyle='#eadf9688';g.lineWidth=1.2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-5,len*.5,1,len*.94);g.stroke();
        for(let i=0;i<4;i++){
          g.strokeStyle='#effab23b';g.lineWidth=.9;g.beginPath();
          const y=(.17+i*.135)*len;g.moveTo(-w*.68,y+8);g.lineTo(-1.6,y);g.lineTo(w*.63,y+7);g.stroke();
        }
        g.restore();
      }
    }
    g.restore();
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

// A small neutral grain darkens the flutes in the bark and the damp feet
// of the precast posts. Both materials reuse it with different UV scales.
function grainMap(){
  const c=document.createElement('canvas');c.width=128;c.height=256;
  const g=c.getContext('2d')!,r=schoolRandom(713);
  g.fillStyle='#fbfbfa';g.fillRect(0,0,128,256);
  for(let i=0;i<1650;i++){
    const x=r()*128,y=r()*256,w=r()*1.7,h=r()**4*39+1;
    g.fillStyle=i%3?'#66584133':'#f9f6ed88';
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-1.4,y+h*.35,x+.65,y+h);
    g.quadraticCurveTo(x+w,y+h*.37,x,y);g.fill();
  }
  const wash=g.createLinearGradient(0,185,0,256);
  wash.addColorStop(0,'#47432f00');wash.addColorStop(1,'#5a563549');
  g.fillStyle=wash;g.fillRect(0,185,128,71);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;return map;
}

// A former pupil recalled a flowering trellis on the way to the track. Its
// precise site, construction and planting in the summer of 2012 are inferred.
export function buildWisteria(parent:THREE.Group,blocks:Footprint[]){
  const g=new THREE.Group();g.name='去操场的路 · 紫藤架';parent.add(g);
  const r=schoolRandom(912511),posts=[71.28,74.72],south=-104.9,span=3.3,centre=-111.5;
  const unit=new THREE.Object3D(),boxes:THREE.Matrix4[]=[],tint:THREE.Color[]=[];
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    unit.position.set(x,y,z);unit.scale.set(w,h,d);unit.updateMatrix();
    boxes.push(unit.matrix.clone());tint.push(new THREE.Color(color));
  }
  const leaves:number[]=[],uv:number[]=[],leafTint:number[]=[],leafIndex:number[]=[];
  // Three ribs per spray give the tips a gentle sag. Only the last few
  // flowers remain this late in the summer, out near the open sides.
  function spray(p:THREE.Vector3,az:number,pitch:number,len:number,flower=false){
    const n=flower?3:Math.floor(3*r()),i=leaves.length/3;
    const hue=new THREE.Color(flower?'#fff8ff':['#f9facf','#d4ebcb','#efeba6','#e6e9ce'][Math.floor(4*r())]);
    const c=Math.cos(az),s=Math.sin(az),width=len*(flower?.31:.36+r()*.14);
    const slope=flower?0:(r()-.5)*.81;
    for(let j=0;j<3;j++)for(const sign of [-1,1]){
      const t=j*.5,side=width*sign,reach=len*t*Math.cos(pitch);
      leaves.push(p.x+c*reach-s*side,p.y+len*t*Math.sin(pitch)+side*slope-(flower?0:len*.27*t*t),p.z+s*reach+c*side);
      uv.push(((n%2)+.5+sign*.494)*.5,1-(Math.floor(n/2)+.003+.994*t)*.5);
      const k=.69+t*.46;leafTint.push(hue.r*k,hue.g*k,hue.b*k);
    }
    leafIndex.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4,i+4,i+3,i+5);
  }
  const wood:number[]=[],barkUV:number[]=[],woodTint:number[]=[],woodIndex:number[]=[];
  function vine(path:THREE.Vector3[],radius:number,segments:number){
    const sides=radius>.023?7:4,first=wood.length/3;
    const curve=new THREE.CatmullRomCurve3(path);
    const {normals,binormals}=curve.computeFrenetFrames(segments,false);
    const bark=new THREE.Color(radius>.02?'#796142':'#75603b');
    const repeat=curve.getLength()/.87;
    for(let j=0;j<=segments;j++){
      const t=j/segments,p=curve.getPointAt(t);
      for(let k=0;k<sides;k++){
        const a=k*tau/sides+t*2,rad=radius*(1-.77*t)*(.96+.12*Math.sin(k*8+t*3));
        const q=p.clone().addScaledVector(normals[j],Math.cos(a)*rad).addScaledVector(binormals[j],Math.sin(a)*rad);
        barkUV.push(.5+.47*Math.sin(a+.27*t),t*repeat);
        wood.push(q.x,q.y,q.z);const v=.74+.52*r();woodTint.push(bark.r*v,bark.g*v,bark.b*v);
        if(!j)continue;
        const i=first+j*sides+k,b=first+j*sides+(k+1)%sides;
        woodIndex.push(i-sides,b-sides,i,b-sides,b,i);
      }
    }
  }
  for(const x of posts){
    const side=Math.sign(x-73);
    box(x,2.722,centre,.205,.224,14.06,'#534d40');
    box(x,2.63,centre,.221,.047,14.09,'#686660');
    for(let j=0;j<=4;j++){
      const z=south-span*j;
      box(x,1.38,z,.14,2.51,.14,'#48443c');
      box(x,2.579,z,.298,.089,.386,'#656357');
      box(x,2.51,z,.256,.079,.295,'#48483b');
      box(x,.163,z,.268,.32,.268,'#928f7e');
      box(x,.331,z,.288,.037,.288,'#b0b0a2');
      // Small collars at the foot of the metal posts.
      box(x,.013,z,.594,.026,.594,'#514331');
      for(const d of [-1,1]){
        box(x+d*.32,.037,z,.053,.074,.692,'#999788');
        box(x,.037,z+d*.32,.59,.074,.053,'#a8a494');
      }
      blocks.push([x-.347,x+.347,z-.347,z+.347]);
      const phase=r()*tau;
      function twist(t:number,a:number){
        const angle=phase+t*(7.3+1.15*Math.sin(phase*3))+.46*Math.sin(7*t)+.11*Math.sin(22*t+phase)+a;
        const rad=.205+.021*Math.sin(t*12+a)+.035*Math.exp(-t*9)+.012*Math.sin(28*t+phase);
        return point(side<0?x+.232+.055*Math.sin(angle):x+rad*Math.sin(angle),
            .02+2.92*t,z+rad*Math.cos(angle));
      }
      const trunk=Array.from({length:17},(_,k)=>twist(k/16,0));
      trunk.push(point(x-side*.33,3.006,z+.19),point(x-side*.84,3.073,z-.06));
      vine(trunk,.073,30);
      const cane=Array.from({length:15},(_,k)=>twist(k/14,.42*Math.cos(k*1.22)));
      vine(cane,.031,24);
      for(const k of [1,2,6+j,11,14]){
        const p=trunk[k],a=Math.atan2(p.z-z,p.x-x),len=k<=2?.18:.36;
        for(let h=0;h<4;h++)spray(p,a+(r()-.5)*2.5,.33+r()*.81,len*(.72+.57*r()));
      }
    }
  }
  // Main runners follow the long beams. The smaller branches pass across
  // the trellis between the slats, with a few new shoots draping inside.
  for(const x of posts){
    const runner=Array.from({length:51},(_,k)=>point(x+.045*Math.sin(k*1.1),3.041+.022*Math.sin(k),south+.22-k*span/12));
    vine(runner,.041,56);
  }
  for(let i=-2;i<=2;i++)box(73+i*.592,2.984,centre,.019,.019,13.98,'#6d7457');
  for(let j=0;j<=24;j++){
    const z=south-j*span/6;
    box(73,2.905,z,4.27,.086,.062,j%6?'#58554d':'#49473d');
    for(const x of posts){
      const side=Math.sign(x-73),len=.96+r()*1.26,phase=tau*r();
      const path=Array.from({length:9},(_,i)=>{
        const t=i/8;
        return point(x-side*len*t,3.052+Math.sin(8*t+phase)*.067,z+.22+Math.sin(6*t+phase)*t*.124);
      });
      vine(path,.021,10);
      for(let i=0;i<9;i++){
        const p=path[i];
        const count=i<3?6:4;
        for(let k=0;k<count;k++){
          const angle=r()*tau,fall=k===0&&i>2&&i<6&&j%3!==1;
          spray(p,angle,fall?-.99+r()*.28:-.53+r()*1.67,(fall?.41:.29)+r()*.34);
        }
      }
      if(r()<.66){
        const d=.22+.46*r(),x0=x+side*.315;
        const tip=point(x0+side*.15,2.95-d,z+.12);
        vine([path[0],point(x0,3.05,z+.095),point(x0+side*.154,2.88,z),tip],.014,7);
        for(let k=0;k<7;k++)spray(tip.clone().lerp(point(x0+side*.154,2.88,z),k/7),k*2.4,-.59+r()*.8,.2+r()*.15);
      }
      if((side<0?[0,11,21]:[3,16,24]).includes(j)){
        const p=path[j%2?3:4],length=.48+.09*Math.cos(j*.93);
        for(const a of [0,Math.PI/2])spray(p,a,-Math.PI/2,length,true);
      }
    }
  }
  // The June 2023 shot looks out at the track. Rolling shutters on the
  // left, open rails on the right and a pair of folded gates frame the view.
  const iron='#334240',rail='#6b726e',coping='#b6b4a4',inset='#848271';
  box(69.58,1.47,centre,3.12,2.94,13.91,'#8e8c81');
  box(69.62,2.95,centre,3.25,.12,14.04,'#76756b');
  blocks.push([68,71.59,-118.43,-104.55],[74.40,75.04,-118.43,-104.55]);
  for(let j=0;j<4;j++){
    const z=south-(j+.5)*span;
    box(71.417,1.36,z+span*.5,.185,2.64,.142,iron);
    box(71.28,1.37,z,.123,2.42,3.19,'#79756d');
    for(let k=0;k<35;k++){
      const y=.279+k*.065;
      box(71.36,y,z,.072,.056,3.13,k%3?'#a79e8e':'#9f9685');
      box(71.405,y+.023,z,.016,.013,3.12,'#cabfac');
    }
    box(71.42,2.652,z,.29,.275,3.184,'#726b61');
    box(71.43,.121,z,.444,.242,3.2,'#bab4a4');
    box(71.45,.259,z,.49,.041,3.22,coping);
    box(74.561,.068,z,.323,.136,3.243,inset);
    box(74.53,.389,z,.39,.081,3.281,coping);
    for(const q of [-1,0,1])box(74.546,.229,z+q*1.19,.254,.315,.137,inset);
    for(const h of [.453,1.049,1.21])box(74.67,h,z,.053,.046,3.27,rail);
    for(let k=0;k<25;k++)box(74.675,.757,z-1.557+k*.13,.023,.634,.026,rail);
  }
  for(let i=0;i<5;i++)box(73+(i-2)*.778,2.852,centre,.046,.093,13.94,iron);
  const poly=new THREE.MeshStandardMaterial({color:'#b1a39a',roughness:.17,metalness:.47,opacity:.49,
    transparent:true,side:THREE.DoubleSide,depthWrite:false,forceSinglePass:true});
  const canopy=new THREE.Mesh(new THREE.PlaneGeometry(3.75,13.87),poly);
  canopy.rotation.x=-Math.PI/2;canopy.position.set(73,2.968,centre);g.add(canopy);
  const finial=new THREE.MeshStandardMaterial({color:'#75827e',roughness:.16,metalness:.68});
  finial.userData.preserveShading=true;
  const curl=new THREE.MeshStandardMaterial({color:'#28332f',roughness:.65});
  for(const s of [-1,1]){
    const x=73+s*1.927,z=south+.27;
    box(x,1.055,z,.46,2.11,.428,'#807c71');
    for(let j=0;j<13;j++){
      const y=.084+j*.16;
      box(x,y,z,.48,.146,.459,j%2?'#dddac6':'#cdc9b7');
      box(x+.071*(j%2?1:-1),y,z+.231,.009,.151,.009,'#837f76');
    }
    box(x,2.117,z,.51,.081,.501,coping);
    const knob=new THREE.Mesh(new THREE.SphereGeometry(.148,20,12),finial);knob.position.set(x,2.309,z);g.add(knob);
    blocks.push([x-.246,x+.246,z-.234,z+.234]);
    const end=x+s*.847;
    box(end,1.002,z,.032,2.004,.055,iron);
    for(const h of [.094,.25,1.847,2.04])box(end,h,z,1.35,.042,.056,iron);
    for(let k=0;k<8;k++){
      const a=x+s*(.236+k*.176);
      box(a,1.038,z,.028,1.932,.041,iron);
      for(const y of [.17,1.95]){
        const scroll=new THREE.Mesh(new THREE.TorusGeometry(.078,.013,4,12),curl);
        scroll.position.set(a+s*.087,y,z);g.add(scroll);
      }
    }
    for(const y of [.62,1.451]){
      const scroll=new THREE.Mesh(new THREE.TorusGeometry(.29,.018,5,24),curl);
      scroll.position.set(end,y,z+.026);scroll.scale.x=1.21;g.add(scroll);
    }
    blocks.push([end-.679,end+.679,z-.056,z+.056]);
  }
  // Densest growth hangs over the entrance. The occupied headroom stays clear.
  for(let j=0;j<320;j++){
    const x=70.87+r()*4.26,z=-104.91+r()*.85;
    spray(point(x,3.064+r()*.211,z),r()*tau,r()*1.81-.76,.47+r()*.552);
  }
  for(let i=0;i<16;i++){
    const x=70.89+r()*4.19,z=-104.68+r()*.3,h=3.36+r()*.76;
    vine([point(x,2.99,z),point(x+.12,3.25,z),point(x-.03,h-.21,z),point(x+.18,h,z),point(x+.24,h-.083,z)],.008,17);
  }
  const grain=grainMap();
  const frame=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.92,map:grain}),boxes.length);
  boxes.forEach((m,i)=>{frame.setMatrixAt(i,m);frame.setColorAt(i,tint[i]);});
  frame.name='花架 · 棚架与卷闸';frame.castShadow=frame.receiveShadow=true;g.add(frame);
  function mesh(name:string,pos:number[],index:number[],colors:number[],material:THREE.MeshStandardMaterial){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(index);geo.computeVertexNormals();
    const part=new THREE.Mesh(geo,material);part.name=name;part.castShadow=part.receiveShadow=true;g.add(part);
    return geo;
  }
  const bark=new THREE.MeshStandardMaterial({map:grain,bumpMap:grain,bumpScale:.015,vertexColors:true,roughness:.97});
  mesh('紫藤 · 老枝',wood,woodIndex,woodTint,bark).setAttribute('uv',new THREE.Float32BufferAttribute(barkUV,2));
  const leaf=new THREE.MeshStandardMaterial({map:wisteriaMap(),vertexColors:true,alphaTest:.29,roughness:.89,side:THREE.DoubleSide});
  leaf.userData.preserveShading=true;
  mesh('紫藤 · 叶与花序',leaves,leafIndex,leafTint,leaf).setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
}
