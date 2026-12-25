import * as THREE from 'three';
import { boundary, track, type XZ } from './after-school-plan.ts';
import { schoolRandom } from './school-details.ts';

const pi=Math.PI;
const {left,right,z,inner,outer}=track;
const lanes=4,lane=(outer-inner)/lanes;

function sheet(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}
function rubber(paint=false){
  const r=schoolRandom(70802);
  const tile=sheet(512,512,g=>{
    const image=g.createImageData(512,512),pixels=image.data;
    for(let i=0;i<pixels.length;i+=4){
      const k=186+73*r()-(r()<.034?42:0);
      pixels[i]=pixels[i+1]=pixels[i+2]=k;pixels[i+3]=255;
    }
    g.putImageData(image,0,0);
    if(paint){
      // The paint wears through in chips to the rubber below. Keep larger
      // flaked patches irregular rather than tinting every line uniformly.
      g.globalCompositeOperation='destination-out';
      for(let i=0;i<3900;i++){
        g.fillStyle=i%3?'#ffffff85':'#ffffff';g.fillRect(r()*512,r()*512,1+r()*2,.9+r()*2);
      }
      for(let i=0;i<92;i++){
        const x=r()*512,y=r()*512;
        for(let j=0;j<18;j++){
          g.fillStyle=j%2?'#ffffffcc':'#ffffff';
          g.fillRect(x+(r()-.5)*15,y+(r()-.5)*8,1+4*r(),.7+2.1*r());
        }
      }
      return;
    }
    // Heat bleaching and heel scuffs accumulate in low-contrast patches.
    for(let i=0;i<22;i++){
      const x=57+r()*398,y=57+r()*398,f=g.createRadialGradient(x,y,0,x,y,56);
      f.addColorStop(0,i%3?'#f9dabf2b':'#422b2125');f.addColorStop(1,'#dfbb9500');
      g.fillStyle=f;g.fillRect(x-56,y-56,112,112);
    }
    for(let i=0;i<1600;i++){
      const x=r()*512,y=r()*512;
      g.fillStyle=i%2?'#64504721':'#ffefdd3f';
      g.fillRect(x,y,1+2.13*r(),1+1.62*r());
    }
    for(let j=0;j<15;j++){
      const x=38+r()*407,y=36+r()*419;
      g.strokeStyle=j%2?'#6a462e27':'#ffe5c632';g.lineWidth=.7+r();
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+5,y-1,x+9+r()*13,y-5+r()*10);g.stroke();
    }
  });
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;return tile;
}

// The footprint is shared by the four lanes and the half-circle end
// aprons. Tangent nodes coincide on every band, including the painted lines.
function oval(r:number){
  const points:XZ[]=[];
  for(const s of [1,-1]){
    const cx=s===1?right:left;
    for(let i=0;i<=80;i++){
      const t=(i/80-.5)*pi;
      points.push([cx+s*r*Math.cos(t),z+s*r*Math.sin(t)]);
    }
  }
  return points;
}

class RubberSurface {
  positions:number[]=[];texcoords:number[]=[];colors:number[]=[];indices:number[]=[];
  polygon(pts:XZ[],y:number,color:string){
    const start=this.positions.length/3,c=new THREE.Color(color);
    for(const [x,v] of pts){
      const light=.979+.024*Math.sin(.71*x-.19*v)+.023*Math.cos(.15*x+.53*v);
      this.positions.push(x,y,v);this.colors.push(c.r*light,c.g*light,c.b*light);
      this.texcoords.push(x/3.38,v/3.38);
    }
    const [a,b,d]=pts;
    const up=(b[1]-a[1])*(d[0]-a[0])>(b[0]-a[0])*(d[1]-a[1]);
    for(let j=1;j<pts.length-1;j++){
      if(up)this.indices.push(start,start+j,start+j+1);
      else this.indices.push(start,start+j+1,start+j);
    }
  }
  rect(x:number,v:number,w:number,d:number,y:number,col:string){
    const a=x-w*.5,b=x+w*.5,c=v-d*.5,e=v+d*.5;
    this.polygon([[a,c],[a,e],[b,e],[b,c]],y,col);
  }
  band(r0:number,r1:number,y:number,color:string){
    const a=oval(r0),b=oval(r1);
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      this.polygon([a[i],a[j],b[j],b[i]],y,color);
    }
  }
  add(parent:THREE.Group,map:THREE.Texture,paint:boolean){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.texcoords,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.indices);g.computeVertexNormals();
    const material=new THREE.MeshStandardMaterial({
      map,vertexColors:true,roughness:.94,bumpMap:paint?null:map,bumpScale:.012,
      alphaTest:paint?.49:0,polygonOffset:paint,polygonOffsetFactor:0,polygonOffsetUnits:-1,
    });
    const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;parent.add(mesh);
  }
}

// Narrow concrete drain lids sit just outside the white line. Their centres
// follow the same tangent points as the coloured lanes and continue round
// both bends. Slots and weathering share the existing rubber-surface batch.
function shoulders(bed:RubberSurface){
  const r=schoolRandom(2071);
  const a=oval(outer+.038),b=oval(outer+.263);
  const stone=['#9e9e90','#bdb3a2','#a8a294','#afa99b','#b6b19e'];
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    const count=Math.max(1,Math.round(Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1])/.8));
    const pt=(u:number,v:number):XZ=>{
      const x0=a[i][0]+(a[j][0]-a[i][0])*u,x1=b[i][0]+(b[j][0]-b[i][0])*u;
      const z0=a[i][1]+(a[j][1]-a[i][1])*u,z1=b[i][1]+(b[j][1]-b[i][1])*u;
      return [x0+(x1-x0)*v,z0+(z1-z0)*v];
    };
    for(let k=0;k<count;k++){
      const lid=(lo:number,hi:number,inset:number,y:number,color:string)=>{
        const x=(k+lo)/count,u=(k+hi)/count;
        bed.polygon([pt(x,inset),pt(x,1-inset),pt(u,1-inset),pt(u,inset)],y,color);
      };
      lid(0,1,0,.016,'#56554b');
      const grate=(i+k)%9===3;
      lid(.009,.991,.045,.018,grate?'#787a72':stone[Math.floor(r()*stone.length)]);
      if(grate){
        for(let n=0;n<10;n++)lid(.043+n*.094,.092+n*.094,.15,.02,'#343633');
      }else{
        lid(.195,.423,.374,.02,'#5b5a52');lid(.58,.812,.374,.02,'#5b5a52');
      }
    }
  }
  // Mark the two busy starting zones with non-repeating scuff arcs.
  for(const side of [-1,1])for(let i=0;i<153;i++){
    const x=(side<0?right-3.3:left+3.3)+(r()-.5)*4.9;
    const v=z+side*(inner+(.5+Math.floor(r()*lanes))*lane+(r()-.5)*.76);
    const t=r()*1.5-.75,len=.033+r()*.127,w=.004+r()*.013;
    const dx=Math.cos(t)*len,dv=Math.sin(t)*len;
    const col=i%4===0?'#b76250':i%3?'#8a463a':'#904f40';
    bed.polygon([[x,v],[x+dx,v+dv],[x+dx*.53,v+dv*.5+w],[x+.015,v+w*.42]],.015,col);
  }
  // Curled plane-tree leaves catch against the drainage strip and the
  // sheltered side of the back straight. Keep the lane numbers readable.
  const colors=['#99783b','#89733b','#99713e','#776832','#b49155'];
  for(let i=0;i<214;i++){
    const x=-1.1+70*r(),side=i%5===2?1:-1,v=z+side*(outer+.19-(r()**3)*1.46);
    const theta=2*pi*r(),size=.032+.045*r();
    if(Math.abs(x-(side<0?right-2.58:left+2.58))<.59)continue;
    const p=(a:number,b:number):XZ=>[x+size*(Math.cos(theta)*a-Math.sin(theta)*b),v+size*(Math.sin(theta)*a+Math.cos(theta)*b)];
    const col=colors[i%colors.length];
    bed.polygon([p(-1,0),p(-.31,.47),p(.51,.32),p(1,0)],.023,col);
    bed.polygon([p(-1,0),p(-.32,-.38),p(.63,-.22),p(1,0)],.023,colors[(i+2)%colors.length]);
    bed.polygon([p(-1.41,-.045),p(-1.41,.052),p(.75,0)],.024,'#b19450');
  }
}

// Eight small, original stencils. Each joint is hand placed so the running,
// reaching, kicking and jumping figures read even through the row of trees.
function athletes(){
  type Point=[number,number];
  type Pose=[Point,Point,Point,Point,Point,Point,Point,Point,Point,Point,Point];
  // Head, shoulder, hips, elbows/hands, knees/ankles.
  const poses:Pose[]=[
    [[116,36],[106,58],[84,102],[76,58],[64,85],[124,83],[148,56],[124,112],[138,154],[69,139],[22,126]],
    [[109,44],[100,66],[86,111],[92,36],[121,17],[128,54],[142,20],[118,116],[151,145],[70,136],[86,173]],
    [[112,48],[99,69],[89,115],[69,71],[38,50],[120,84],[147,77],[121,131],[165,108],[79,146],[85,181]],
    [[127,65],[106,75],[70,108],[88,54],[61,31],[136,99],[169,90],[113,123],[122,163],[47,137],[12,133]],
    [[110,57],[97,78],[77,113],[70,51],[60,20],[126,72],[151,48],[118,109],[152,129],[55,140],[17,161]],
    [[120,54],[104,74],[80,123],[75,86],[41,80],[135,89],[166,67],[102,148],[142,172],[43,127],[24,167]],
    [[116,43],[105,65],[91,108],[76,85],[53,67],[133,51],[150,20],[123,121],[105,153],[68,142],[26,142]],
    [[111,36],[103,58],[95,104],[69,67],[42,53],[125,73],[132,106],[112,145],[149,181],[68,132],[61,174]],
  ];
  const r=schoolRandom(1602);
  return sheet(1536,768,g=>{
    for(let i=0;i<poses.length;i++){
      g.save();g.translate(i%4*384,Math.floor(i/4)*384);g.scale(1.92,1.92);
      g.beginPath();g.rect(0,0,200,200);g.clip();
      const [head,shoulder,hip,elbow1,hand1,elbow2,hand2,knee1,foot1,knee2,foot2]=poses[i];
      function disc(p:Point,radius:number){
        g.beginPath();g.arc(p[0],p[1],radius,0,2*pi);g.fill();
      }
      function limb(a:Point,b:Point,w:number,v:number){
        const theta=Math.atan2(b[1]-a[1],b[0]-a[0]),s=Math.sin(theta),c=Math.cos(theta);
        g.beginPath();g.moveTo(a[0]+s*w,a[1]-c*w);g.lineTo(b[0]+s*v,b[1]-c*v);
        g.lineTo(b[0]-s*v,b[1]+c*v);g.lineTo(a[0]-s*w,a[1]+c*w);g.closePath();g.fill();
        disc(a,w);disc(b,v);
      }
      // The small, almost monochrome figures sit directly on the limewash.
      g.fillStyle=i%3===1?'#323f3f':'#263a3a';
      limb(shoulder,hip,13.6,10.4);limb(head,shoulder,4.35,5.6);disc(head,10.36);
      for(const [elbow,hand] of [[elbow1,hand1],[elbow2,hand2]]){
        limb(shoulder,elbow,6.1,4.6);limb(elbow,hand,4.6,2.6);disc(hand,3.79);
      }
      for(const [knee,ankle] of [[knee1,foot1],[knee2,foot2]]){
        limb(hip,knee,9.91,5.8);limb(knee,ankle,5.8,3.66);
        const ahead=ankle[0]>knee[0]-13;
        limb(ankle,[ankle[0]+(ahead?12:3),ankle[1]+(ahead?2:12)],4,2.63);
      }
      g.fillStyle='#414b48';
      if(i===1)disc([131,15],11);
      if(i===2)disc([176,92],11);
      if(i===4)disc([161,30],10.5);
      if(i===5){
        limb(hand2,[175,55],2.2,1.53);g.beginPath();g.ellipse(178,51,7,11,.48,0,2*pi);g.fill();disc([190,32],2.5);
      }
      if(i===6)disc([160,16],9);
      // Patchy mineral paint applied over the wall, leaving the masonry visible.
      g.globalCompositeOperation='destination-out';
      for(let j=0;j<3600;j++){
        g.fillStyle=j%3?'#ffffff54':'#ffffffc9';g.fillRect(r()*200,r()*200,r()*1.39,.42+r()*.71);
      }
      g.restore();
    }
  });
}
function mural(group:THREE.Group){
  const [[ax,az],[bx,bz]]=boundary.slice(2,4);
  const slope=(bz-az)/(bx-ax);
  const ink=new THREE.MeshStandardMaterial({map:athletes(),alphaTest:.27,roughness:.98});
  ink.userData.preserveShading=true;
  const poses=[4,2,1,0,7,5,3,6,0,4,7,3,1,2,5,6];
  for(let j=0;j<poses.length;j++){
    const x=3.3+6.6*(j-2),id=poses[j],pitch=1.68+(j%3)*.07;
    const geo=new THREE.PlaneGeometry(pitch,pitch),uv=geo.attributes.uv;
    for(let v=0;v<uv.count;v++){
      uv.setXY(v,(id%4+.005+.99*uv.getX(v))/4,(1-Math.floor(id/4)+.005+.99*uv.getY(v))/2);
    }
    const face=new THREE.Mesh(geo,ink);
    face.rotation.y=-Math.atan(slope);
    face.position.set(x,1.53,az+slope*(x-ax)+.145);
    face.receiveShadow=true;group.add(face);
  }
}

export function buildTrack(parent:THREE.Group){
  const group=new THREE.Group();group.name='操场 · 红跑道与北墙剪影';parent.add(group);
  const trackbed=new RubberSurface(),paint=new RubberSurface(),map=rubber();
  const ivory='#e6deca',rust='#ba5b47',base=.012,white=.019;
  for(let j=0;j<lanes;j++){
    trackbed.band(inner+lane*j,inner+lane*(j+1),base,['#a55444','#ad5948','#a85647','#aa5847'][j]);
  }
  for(let j=0;j<=lanes;j++){
    const center=inner+lane*j;
    paint.band(center-.026,center+.026,white,ivory);
  }
  // End aprons and narrow shoulders meet the separate central basketball pad.
  const rim=oval(inner);
  for(const s of [-1,1]){
    const east=s>0,x=east?right:left;
    const first=east?0:81;
    for(let j=0;j<80;j++)trackbed.polygon([[x,z],rim[first+j],rim[first+j+1]],base,rust);
    trackbed.rect((left+right)/2,z+s*(inner-.12),right-left,.24,base,rust);
    trackbed.rect(x-s*.005,z,.01,2*(inner-.24),base,rust);
    const mid=x+s*5.55;
    trackbed.rect(mid,z,8.04,15.3,.015,'#48836a');
    // Compact auxiliary court at each end, with the singles and service lines.
    for(const sign of [-1,1]){
      for(const dx of [2.59,3.05])paint.rect(mid+sign*dx,z,.049,13.43,white,ivory);
      for(const dz of [1.98,5.94,6.7])paint.rect(mid,z+sign*dz,6.1,.044,white,ivory);
      paint.rect(mid,z+sign*4.34,.042,4.72,white,ivory);
    }
    paint.rect(mid,z,6.13,.053,white,ivory);
  }
  const numbers=sheet(1024,256,g=>{
    g.font='italic bold 195px "Arial Narrow",Arial,sans-serif';
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=ivory;
    const r=schoolRandom(717);
    for(let n=0;n<lanes;n++)g.fillText(String(n+1),(n+.5)*256,139,151);
    g.globalCompositeOperation='destination-out';
    for(let j=0;j<6900;j++)g.fillRect(1024*r(),48+161*r(),.65+1.3*r(),.75+1.7*r());
    for(let j=0;j<62;j++){
      const x=1024*r(),y=55+145*r();
      for(let i=0;i<27;i++)g.fillRect(x+(r()-.5)*22,y+(r()-.5)*11,1+2*r(),1+r());
    }
  });
  const stencil=new THREE.MeshStandardMaterial({
    map:numbers,roughness:.95,alphaTest:.32,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1,
  });
  for(const s of [-1,1]){
    const start=s>0?left+3.4:right-3.4;
    const mid=z+s*(inner+outer)/2;
    paint.rect(start,mid,.072,outer-inner,white,ivory);
    paint.rect(left+right-start,mid,.057,outer-inner,white,ivory);
    const grid=new THREE.Mesh(new THREE.PlaneGeometry(outer-inner,.935),stencil);
    grid.rotation.set(-pi/2,-s*pi/2,0,'YXZ');grid.position.set(start-s*.82,.021,mid);
    grid.receiveShadow=true;group.add(grid);
    for(let j=0;j<lanes;j++){
      const radius=inner+(j+.5)*lane;
      for(const dx of [14,34,54]){
        paint.rect(start+dx*s,z+s*radius,.044,.31,white,ivory);
      }
    }
  }
  shoulders(trackbed);
  trackbed.add(group,map,false);paint.add(group,rubber(true),true);mural(group);
}
