import { waterEdge } from './after-school-pond.ts';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { schoolRandom } from './school-details.ts';
import type { buildGarden } from './after-school-garden.ts';
import type { Footprint } from './after-school-street.ts';

type XZ=[number,number];
type XYZ=[number,number,number];
const tau=Math.PI*2;
function paint(size:number,draw:(g:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=c.height=size;
  draw(c.getContext('2d')!);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
  return map;
}
function lawnMap(){
  const r=schoolRandom(4267);
  return paint(512,g=>{
    g.fillStyle='#546e40';g.fillRect(0,0,512,512);
    for(let j=0;j<46000;j++){
      const x=r()*512,y=r()*512;
      g.strokeStyle=['#98a74788','#384e2aa0','#636c25aa','#a8b455aa','#3a581d90','#769537ae'][j%6];
      g.lineWidth=.55+r()*1.9;g.beginPath();g.moveTo(x,y);
      g.lineTo(x+8*(r()-.5),y+9*(r()-.5));g.stroke();
    }
  });
}
function pebbleMap(){
  const r=schoolRandom(894);
  return paint(512,g=>{
    g.fillStyle='#877e69';g.fillRect(0,0,512,512);
    for(let j=-1;j<42;j++)for(let k=-1;k<36;k++){
      const x=(k+.49*(j%2)+r()*.21)*15,y=(j+r()*.29)*12.5;
      g.save();g.translate(x,y);g.rotate(.52-r()*1.04);
      const w=6.6+1.6*r(),h=5.4+1.29*r();
      const c=Math.floor(98+142*r());
      g.fillStyle='rgb('+c+','+(c-5)+','+(c-17)+')';
      g.beginPath();g.ellipse(0,0,w,h,0,0,tau);g.fill();
      g.strokeStyle='#fff3d866';g.lineWidth=1.62;g.beginPath();g.ellipse(0,0,w-.95,h-1,0,3.19,5.13);g.stroke();g.restore();
    }
  });
}
function mineralMap(inscription:boolean){
  const r=schoolRandom(381);
  return paint(512,g=>{
    g.fillStyle='#b1936c';g.fillRect(0,0,512,512);
    const noise=document.createElement('canvas');noise.width=noise.height=128;
    const ctx=noise.getContext('2d')!,pixels=ctx.createImageData(128,128);
    for(let i=0;i<pixels.data.length;i+=4){
      pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=r()*255;pixels.data[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);g.globalCompositeOperation='overlay';
    for(const [width,height,amount] of [[6,6,.42],[17,27,.33],[49,96,.24],[120,120,.28]]){
      g.globalAlpha=amount;g.drawImage(noise,0,0,width,height,0,0,512,512);
    }
    g.globalAlpha=.23;
    for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=128)g.drawImage(noise,x,y);
    g.globalAlpha=1;g.globalCompositeOperation='source-over';
    for(let i=0;i<100;i++){
      g.strokeStyle=i%3?'#3b322930':'#ffe6bc40';g.lineWidth=r()*3;
      let x=r()*512,y=r()*512;g.beginPath();g.moveTo(x,y);
      for(let j=0;j<11;j++){x+=(r()-.45)*21;y+=r()*7;g.lineTo(x,y);}g.stroke();
    }
    if(inscription){
      g.font='bold 194px "STKaiti","Kaiti SC","KaiTi","Noto Serif CJK SC",serif';
      g.textAlign='center';g.textBaseline='middle';
      g.fillStyle='#e2c18e';g.fillText('志',225,196);g.fillStyle='#632c20';g.fillText('志',222,191);
      g.fillStyle='#a02d26';g.fillText('志',225,193);
    }
  });
}

function foliageMap(bamboo:boolean){
  const r=schoolRandom(8051);
  return paint(256,g=>{
    if(!bamboo){
      g.fillStyle='#2e4621';g.fillRect(0,0,256,256);
      for(let i=0;i<2800;i++){
        const x=r()*256,y=r()*256;
        g.save();g.translate(x,y);g.rotate(r()*tau);
        g.fillStyle=['#385325','#71843a','#365324','#496027','#5f782e','#8f9e51'][i%6];
        g.beginPath();g.ellipse(0,0,6+r()*4,2+r()*3,0,0,tau);g.fill();
        g.strokeStyle='#bad17a5c';g.lineWidth=.85;g.beginPath();g.moveTo(-6,0);g.lineTo(5,0);g.stroke();g.restore();
      }
    }else{
      for(let j=0;j<4;j++){
        g.save();g.translate(126,229);g.scale(.75,.84);g.rotate((j-1.5)*.42);
        g.strokeStyle='#737844';g.lineWidth=2;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(25,-100,0,-173);g.stroke();
        for(let i=0;i<13;i++){
          g.save();g.translate(7,-50-i*9.4);g.rotate((i%2?1:-1)*(.47+r()*.87));
          const l=35+49*r(),w=3+r()*4;
          g.fillStyle=['#54702f','#758736','#899549','#46642b','#ada456'][i%5];
          g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w*1.6,-l*.36,-7,-l);
          g.quadraticCurveTo(-w*1.2,-l*.58,0,0);g.fill();g.restore();
        }
        g.restore();
      }
    }
  });
}

// The 2012 aerial image resolves the loop and its eastern forks. The narrow
// western path, planting positions and rock shapes are photo-based estimates.
export function buildCourtyard(parent:THREE.Group,garden:ReturnType<typeof buildGarden>,blocks:Footprint[]){
  const group=new THREE.Group();group.name='稻田 · 志石与卵石路';parent.add(group);
  const r=schoolRandom(11749);
  function solid(x:number,z:number,w:number,d:number){blocks.push([x-w/2,x+w/2,z-d/2,z+d/2]);}
  function mesh(geo:THREE.BufferGeometry,mat:THREE.Material,x=0,y=0,z=0,cast=false){
    const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);
    o.receiveShadow=true;o.castShadow=cast;group.add(o);return o;
  }
  const lawn=new THREE.MeshStandardMaterial({map:lawnMap(),vertexColors:true,roughness:1});
  const gravel=pebbleMap();
  const pebbles=new THREE.MeshStandardMaterial({map:gravel,bumpMap:gravel,bumpScale:.018,roughness:.87});
  const shade=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(96,g=>{
    const soft=g.createRadialGradient(48,48,2,48,48,48);
    soft.addColorStop(0,'#261914ae');soft.addColorStop(.44,'#211a1666');soft.addColorStop(1,'#1c180d00');
    g.fillStyle=soft;g.fillRect(0,0,96,96);
  })});
  function ao(x:number,z:number,w:number,d:number){
    mesh(new THREE.PlaneGeometry(w,d),shade,x,.046,z).rotation.x=-Math.PI/2;
  }
  function grass(x0:number,x1:number){
    const w=x1-x0;
    const geo=new THREE.PlaneGeometry(w,16,Math.ceil(w/.67),24).rotateX(-Math.PI/2);
    const pos=geo.attributes.position,uv=geo.attributes.uv,color=[];
    for(let i=0;i<pos.count;i++){
      let u=pos.getX(i),v=pos.getZ(i);
      const a=Math.max(Math.abs(v)-6.91,0),b=Math.max(Math.abs(u)-w/2+1.09,0);
      if(a*a+b*b>1.09**2){
        const edge=1.09/Math.hypot(a,b);
        u-=Math.sign(u)*b*(1-edge);v-=Math.sign(v)*a*(1-edge);
      }
      pos.setXYZ(i,u,0,v);uv.setXY(i,u/3.66,v/3.66);
      const k=.96+.124*Math.sin(u*.92+v*.21)+.081*Math.sin(v*2.4-u)+.19*r();
      color.push(k*.93,k,k*.92);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    mesh(geo,lawn,(x0+x1)/2,.019,-93);
  }
  grass(-23,3.8);grass(10.2,29);

  const track:THREE.Vector3[]=[];
  let layer=0;
  function path(points:XZ[],width:number,loop=false){
    const c=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,0,z)),loop);
    const east=points[0][0]>10;
    const n=Math.ceil(c.getLength()/.23),verts:number[]=[],coords:number[]=[],idx:number[]=[];
    for(let j=0;j<=n;j++){
      const p=c.getPointAt(j/n),t=c.getTangentAt(j/n);track.push(p);
      for(const s of [1,-1]){
        const x=THREE.MathUtils.clamp(p.x-t.z*width*s*.5,east?10.2:-23,east?29:3.8);
        const z=THREE.MathUtils.clamp(p.z+t.x*width*s*.5,-101,-85);
        verts.push(x,.029+layer*.0015,z);coords.push(x/1.33,z/1.33);
      }
      const k=j*2;if(j<n)idx.push(k,k+2,k+1,k+1,k+2,k+3);
    }
    layer++;
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));geo.setIndex(idx);geo.computeVertexNormals();
    mesh(geo,pebbles);
  }
  path([[3.8,-89.4],[1.4,-89.3],[-1.8,-89.1],[-6.3,-88.67],[-8.69,-89.67],[-11.8,-92.4],
    [-14,-90],[-17.4,-89.3],[-20,-90.9],[-23,-91]],1.01);
  path([[-8.69,-97.29],[-10.68,-96.8],[-12.7,-93.7]],.92);
  path([[-8.69,-97.29],[-6.27,-98.39],[-2.24,-96.36],[-1.27,-92.55],[-1.8,-89.1]],.88);
  path([[-14.2,-85],[-15.2,-87.5],[-14,-90],[-12.7,-93.7],[-13.6,-96.6],[-17.2,-99],[-18,-101]],.94);
  path([[10.2,-89.5],[12.1,-89.8],[13.9,-90.45]],1.06);
  path([[11.9,-93.6],[12.85,-96.1],[15.45,-97.17],[18.14,-96.1],[19.33,-93.62],
    [18.56,-91.1],[16.32,-89.96],[13.9,-90.45],[12.35,-91.6]],1.02,true);
  path([[15.45,-97.17],[16.66,-98.96],[14.83,-100.99]],.99);
  path([[18.14,-96.1],[20.7,-95.94],[25.32,-94.47],[29,-94.54]],1.01);
  path([[19.33,-93.62],[22.33,-93.02],[26.28,-91.68],[26.72,-90.35],[25.16,-89.6],
    [21.64,-90.97],[18.56,-91.1]],.95);
  path([[18.56,-91.1],[19.77,-88.31],[22.49,-86.78],[26.47,-85]],1.07);

  const rockMap=mineralMap(false),engraved=mineralMap(true);
  const rock=new THREE.MeshStandardMaterial({map:rockMap,bumpMap:rockMap,bumpScale:.097,roughness:.93,flatShading:true});
  const glyph=new THREE.MeshStandardMaterial({map:engraved,bumpMap:engraved,bumpScale:.047,roughness:.89});
  function slab(x:number,z:number,yaw:number,scale:number,marked=false){
    // The almost vertical cut face has a small shoulder on the right. Only
    // that face carries the inscription. The weathered sides narrow behind it.
    const points=[[-.53,-.08],[.61,-.08],[.74,.27],[.68,.71],[.53,1.02],[.47,1.35],
      [.19,1.4],[-.06,1.376],[-.46,1.41],[-.62,1.23],[-.67,.79],[-.64,.36]];
    const shape=new THREE.Shape(points.map(([u,v])=>new THREE.Vector2(u,v)));
    const body=new THREE.ExtrudeGeometry(shape,{depth:.53,bevelSegments:1,bevelThickness:.101,bevelSize:.071,steps:1});
    const p=body.attributes.position,uv=body.attributes.uv;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),h=p.getY(i),q=p.getZ(i);
      uv.setXY(i,(a+q*.52)/1.29,h/1.42);
      p.setXYZ(i,a*(.95+.09*q)+.123*(q-.35),h,q-.26-h*.045+.047*Math.sin(7*a+5*h)*(.65-q));
    }
    body.computeVertexNormals();
    const stone=mesh(body,rock,x,.027,z,true);stone.rotation.y=yaw;stone.scale.setScalar(scale);
    if(marked){
      const front=new THREE.ShapeGeometry(shape);
      const q=front.attributes.position,tex=front.attributes.uv;
      for(let i=0;i<q.count;i++){
        const u=q.getX(i),v=q.getY(i);
        q.setXYZ(i,u*1.006+.035,v,.389-v*.045);tex.setXY(i,(u+.76)/1.54,(v+.081)/1.56);
      }
      front.computeVertexNormals();
      const face=mesh(front,glyph,x,.027,z);face.rotation.y=yaw;face.scale.setScalar(scale);
    }
    ao(x,z,3.2*scale,2.36*scale);solid(x,z,1.53*scale,1.17*scale);
  }
  function boulder(x:number,z:number,w:number,h:number,d:number){
    const geo=new THREE.DodecahedronGeometry(1,0);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),b=p.getY(i),c=p.getZ(i),s=1+.13*Math.sin(7*a+8*b+3*c);
      p.setXYZ(i,a*w*s*.5,b*h*s*.65,c*d*s*.5);
    }
    geo.computeVertexNormals();
    const o=mesh(geo,rock,x,.39*h,z,true);o.rotation.set(.08,r()*tau,.11);
    ao(x,z,w*1.69,d*1.72);if(h>.22)solid(x,z,w*.91,d*.93);
  }
  slab(14.53,-93.18,-.51,1.03,true);
  boulder(15.17,-92.59,.47,.32,.39);
  slab(-3.47,-87.86,.56,.84);
  boulder(-4.21,-87.69,.48,.29,.56);
  for(const [x,z] of [[23.8,-97.8],[-10.07,-99.2],[-19.55,-87.54],[27.58,-87.43]]){
    boulder(x,z,1.03,.61,.78);boulder(x+.57,z+.24,.54,.27,.52);boulder(x-.56,z-.11,.44,.36,.64);
  }
  const benchStone=new THREE.MeshStandardMaterial({map:rockMap,color:'#cdd0d0',roughness:.83});
  function seat(x:number,z:number,a:number){
    const c=Math.cos(a),s=Math.sin(a);
    for(const side of [-1,1]){
      const u=side*.663;
      mesh(new RoundedBoxGeometry(.215,.413,.395,1,.027),benchStone,x+u*c,.217,z-u*s,true).rotation.y=a;
      ao(x+u*c,z-u*s,.68,.68);
    }
    mesh(new RoundedBoxGeometry(1.92,.17,.469,2,.046),benchStone,x,.463,z,true).rotation.y=a;
    ao(x,z,2.72,1.24);solid(x,z,1.92*Math.abs(c)+.47*Math.abs(s),.47*Math.abs(c)+1.92*Math.abs(s));
  }
  seat(22.42,-97.17,-.27);seat(-10.9,-90.46,.25);
  garden.bench(-18.42,-95.56,-.08);solid(-18.42,-95.56,2.01,.81);

  // Bamboo stems, sheaths and the smaller woody forks share one instance set.
  const stemPos:THREE.Matrix4[]=[],stemTint:THREE.Color[]=[];
  const leavesPos:THREE.Matrix4[]=[],leavesTint:THREE.Color[]=[];
  const up=new THREE.Vector3(0,1,0),part=new THREE.Object3D();
  function stem(a:XYZ,b:XYZ,diam:number,color:string){
    const dir=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    part.position.set((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5);
    part.scale.set(diam,dir.length(),diam);part.quaternion.setFromUnitVectors(up,dir.normalize());
    part.updateMatrix();stemPos.push(part.matrix.clone());stemTint.push(new THREE.Color(color));
  }
  function bamboo(x:number,z:number,h:number){
    for(let j=0;j<11;j++){
      const a=j*2.4,k=.09+r()*.25,lean=.15+r()*.61,len=h*(.62+.38*r()),width=.024+r()*.031;
      const at=(t:number):XYZ=>[x+Math.cos(a)*(k+t*lean),.014+t*len,z+Math.sin(a)*(k+t*lean)];
      const tint=['#7d793d','#57652e','#81673d','#727c3e'][j%4];
      stem(at(0),at(1),width,tint);
      for(let i=1;i<9;i++){
        const t=i/9;
        stem(at(t),at(t+.0067),width*1.25,'#a39854');
        if(i<4||r()<.23)continue;
        const [bx,by,bz]=at(t),yaw=a+i*2.4;
        const tip:XYZ=[bx+Math.sin(yaw)*.382,by+.32,bz+Math.cos(yaw)*.382];
        stem([bx,by,bz],tip,.014,tint);
        part.position.set(tip[0],tip[1]+.08,tip[2]);
        part.rotation.set(.25+r()*1.48,yaw,(r()-.5)*1.7,'YXZ');
        part.scale.set(.79+r()*.49,.81+r()*.49,1);part.updateMatrix();
        leavesPos.push(part.matrix.clone());leavesTint.push(new THREE.Color(j%2?'#fffbcd':'#f6f4d6'));
      }
    }
    ao(x,z,2.45,2.25);solid(x,z,.86,.86);
  }
  bamboo(17.34,-93.82,4.4);bamboo(.44,-94.91,5.76);bamboo(-20.71,-97.1,4.31);
  const shrubMap=foliageMap(false);
  const shrubMat=new THREE.MeshStandardMaterial({map:shrubMap,roughness:.98,vertexColors:true});
  function shrub(x:number,z:number,radius:number){
    const h=radius*(1.12+r()*.49);
    for(let j=0;j<5;j++){
      const a=j*2.4,b:XYZ=[x+.09*Math.cos(a),.026,z+.085*Math.sin(a)];
      stem(b,[x+radius*.55*Math.cos(a),h-.03,z+radius*.51*Math.sin(a)],.032,'#5f4c31');
    }
    const geo=new THREE.SphereGeometry(1,14,9),p=geo.attributes.position,uv=geo.attributes.uv,colors=[];
    const tone=.77+.32*r();
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),v=p.getY(i),w=p.getZ(i);
      const scale=radius*(1+.059*Math.cos(8*u+11*w+v*15)+.047*Math.sin(8*w-9*v));
      p.setXYZ(i,u*scale,v*.82*scale,w*scale*.97);
      uv.setXY(i,uv.getX(i)*4,uv.getY(i)*2);
      const l=(.76+.37*v+.11*r())*tone;
      colors.push(l*.86,l,l*.84);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
    const bush=mesh(geo,shrubMat,x,h,z,true);bush.rotation.y=r()*tau;
    ao(x,z,radius*3.21,radius*2.97);solid(x,z,radius*1.48,radius*1.48);
  }
  for(const [x,z,radius] of [
    [-21.2,-88.2,.76],[-19.48,-93.56,.72],[-16.43,-92.1,.92],[-14.9,-95.3,.57],
    [-12.03,-98.53,.93],[-10.53,-97.86,.58],[-7.7,-96.52,.93],[-4.61,-97.93,.81],
    [-2.49,-98.24,.59],[.38,-98.89,.95],[1.96,-96.71,.67],[.44,-93.52,.81],
    [-.56,-87.19,.62],[-7,-87.68,.86],[-8.69,-87.42,.67],[-12.34,-87.43,.63],
    [12.32,-98.84,.73],[15.23,-95.41,.65],[18.96,-98.43,.72],[20.67,-98.69,.83],
    [26.09,-97.09,1.04],[27.47,-98.28,.72],[13.44,-87.29,.73],
    [16.64,-87.01,.96],[21.66,-89.09,.57],[27.42,-88.65,.53],
  ])if(waterEdge(x,z)>1.49)shrub(x,z,radius);
  // Willow streamers, cycad fronds and clipped evergreens follow the low
  // garden photograph. Generate them in clusters so the silhouettes overlap.
  const bladesP:number[]=[],bladesC:number[]=[],bladesI:number[]=[];
  function leaf(x:number,y:number,z:number,a:number,b:number,c:number,w:number,tint:string){
    const i=bladesP.length/3,l=Math.hypot(a,c)||1,dx=-c/l*w,dz=a/l*w;
    const u=x+a*.42,v=y+b*.42+w*.54,q=z+c*.42;
    bladesP.push(x,y,z,u+dx,v,q+dz,u,v+w*.62,q,u-dx,v,q-dz,x+a,y+b,z+c);
    bladesI.push(i,i+1,i+2,i,i+2,i+3,i+1,i+4,i+2,i+2,i+4,i+3);
    const tone=new THREE.Color(tint).multiplyScalar(.66+.61*r());
    for(const k of [.51,.96,1.1,.84,1.12])bladesC.push(tone.r*k,tone.g*k,tone.b*k);
  }
  function willow(x:number,z:number){
    solid(x,z,.53,.53);stem([x,0,z],[x+.12,2.76,z-.07],.31,'#655342');
    for(let j=0;j<12;j++){
      const a=j*2.4,len=1.32+1.04*r(),h=4.29+r()*2.24;
      const u=Math.cos(a),v=Math.sin(a),fork:XYZ=[x+.43*u,3.1+r()*.8,z+.43*v];
      stem([x+.09,2.13,z-.054],fork,.141,'#554835');
      const tip:XYZ=[x+len*u,h,z+len*v];stem(fork,tip,.073,'#70583e');
      for(let k=0;k<19;k++){
        const angle=a+(r()-.5)*1.49,fall=1.23+2.36*r(),offset=.34+r()*.94;
        let last=tip;
        for(let n=1;n<=8;n++){
          const t=n/8,radius=offset*Math.sin(t*1.67);
          const q:XYZ=[tip[0]+Math.cos(angle)*radius+t*t*.24,h+.71*Math.sin(t*Math.PI)-fall*t*t,tip[2]+Math.sin(angle)*radius];
          stem(last,q,.012*(1-.53*t),'#7d7a3f');
          for(let m=0;m<4;m++){
            const b=angle+m*2.4;
            leaf(last[0]+(q[0]-last[0])*m/4,last[1]+(q[1]-last[1])*m/4,last[2]+(q[2]-last[2])*m/4,
              Math.sin(b)*.125,-.21-r()*.176,Math.cos(b)*.139,.026,['#9cae4d','#829843','#6e8534','#a4b451'][m]);
          }
          last=q;
        }
      }
    }
    ao(x,z,4.59,3.19);
  }
  function cycad(x:number,z:number,size:number){
    const h=size*.92;solid(x,z,.39,.39);ao(x,z,size*2.42,size*2.43);
    stem([x,0,z],[x,h,z],size*.27,'#54412d');
    for(let j=0;j<19;j++){
      const a=j*2.4,u=Math.sin(a),v=Math.cos(a),raise=.6+.75*j/19,len=size*(1.19-j*.022);
      let last:XYZ=[x,h,z];
      for(let i=1;i<=14;i++){
        const t=i/14,d=len*t;
        const q:XYZ=[x+u*d,h+size*(raise*Math.sin(t*1.87)-.63*t*t),z+v*d];
        stem(last,q,.019,'#788444');last=q;
        const w=size*.208*(.28+.72*Math.sin(t*Math.PI));
        for(const s of [-1,1])leaf(...q,(u*.66+s*v)*w,w*.45,(v*.66-s*u)*w,.023,j%3?'#497537':'#80a145');
      }
    }
  }
  willow(20.74,-97.45);willow(-13.41,-96.51);
  for(const [x,z,s] of [[11.63,-87.24,1.26],[17.89,-95.14,.79],[25.58,-97.91,1.06],[-6.32,-86.36,1.39],[-11.64,-94.88,.97],[1.57,-97.64,.93]])cycad(x,z,s);
  // A pruned pine in front of the willow, with small flattened crowns.
  for(const [x,z,h] of [[17.03,-92.37,2.45],[24.18,-92.49,2.73],[-15.75,-86.83,2.39]]){
    stem([x,0,z],[x-.17,h,z],.132,'#463c2d');solid(x,z,.33,.33);
    for(let i=0;i<8;i++){
      const a=i*2.41,len=1.16-.128*i,b=h*(.39+i*.079);
      const u=x-.12+Math.sin(a)*len,v=z+Math.cos(a)*len;
      stem([x-.12,b-.27,z],[u,b,v],.063,'#514335');
      const tuft=mesh(new THREE.SphereGeometry(1,12,6),shrubMat,u,b+.055,v,true);
      tuft.geometry.setAttribute('color',new THREE.Float32BufferAttribute(Array(tuft.geometry.attributes.position.count).fill([.57,.78,.59]).flat(),3));
      tuft.scale.set(.58,.151,.47);
      for(let j=0;j<68;j++){
        const p=r()*tau,d=.47*Math.sqrt(r());
        leaf(u+d*Math.sin(p),b+.102,v+d*Math.cos(p),.18*Math.sin(p),r()*.2,.18*Math.cos(p),.053,j%2?'#385e37':'#527633');
      }
    }
  }
  for(const [x,z,k] of [[-11.3,-88.46,.68],[-12.96,-89.61,.51],[-4.47,-86.49,.65],[-.74,-99.46,.82],
    [1.41,-98.9,.51],[2.05,-92.42,.62],[11.35,-96.43,.46],[19.62,-89.89,.42],[20.8,-87.92,.74],
    [23.48,-89.22,.52],[24.71,-89.09,.41],[25.37,-88.49,.74],[27.57,-93.05,.79]])shrub(x,z,k);
  // Plant both sides of the paths, leaving the pebbles and bridge bare.
  for(let j=0;j<1640;j++){
    const a=tau*r(),t=track[Math.floor(r()*track.length)],bank=j<370;
    const x=bank?-6.24+4.32*Math.cos(a):t.x+.72*Math.cos(a),z=bank?-93.48+3.45*Math.sin(a):t.z+.72*Math.sin(a);
    if(x< -22.9||x>28.9||z< -100.99||z> -85.1||(x>3.76&&x<10.22)||waterEdge(x,z)<1.044||
      (Math.abs(x+8.69)<.87&&Math.abs(z+93.48)<3.9)||track.some(p=>(p.x-x)**2+(p.z-z)**2<.291))continue;
    for(let i=0;i<8;i++){
      const b=i*2.4+j,len=bank?.21:.134;
      leaf(x,.034,z,Math.sin(b)*len,(.044+r()*.18)*(bank?1.61:.73),Math.cos(b)*len,bank?.04:.022,bank?'#91ac40':'#557941');
    }
  }
  const green=new THREE.BufferGeometry();
  green.setAttribute('position',new THREE.Float32BufferAttribute(bladesP,3));
  green.setAttribute('color',new THREE.Float32BufferAttribute(bladesC,3));green.setIndex(bladesI);green.computeVertexNormals();
  mesh(green,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.88}),0,0,0,true);
  function instances(geo:THREE.BufferGeometry,mat:THREE.Material,poses:THREE.Matrix4[],tints:THREE.Color[],cast:boolean){
    const o=new THREE.InstancedMesh(geo,mat,poses.length);
    for(let i=0;i<poses.length;i++){o.setMatrixAt(i,poses[i]);o.setColorAt(i,tints[i]);}
    o.castShadow=cast;o.receiveShadow=true;o.computeBoundingSphere();group.add(o);
  }
  instances(new THREE.CylinderGeometry(.46,.5,1,6,1,true),new THREE.MeshStandardMaterial({roughness:.88}),stemPos,stemTint,true);
  const bambooMat=new THREE.MeshStandardMaterial({map:foliageMap(true),side:THREE.DoubleSide,alphaTest:.36,roughness:.88});
  instances(new THREE.PlaneGeometry(),bambooMat,leavesPos,leavesTint,true);
  const blades:number[]=[];
  for(let i=0;i<5;i++){
    const a=i*2.4,v=Math.sin(a),u=Math.cos(a),s=.04+r()*.066;
    blades.push(u*.028,v*.006,v*.028,u*.028-v*.019,0,v*.028+u*.019,u*s,.069+r()*.076,v*s);
  }
  const grassGeo=new THREE.BufferGeometry();
  grassGeo.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));grassGeo.computeVertexNormals();
  const grassPos:THREE.Matrix4[]=[],grassTint:THREE.Color[]=[];
  for(let i=0;i<1400;i++){
    const x=-22.81+51.6*r(),z=-85.23-r()*15.52;
    if(waterEdge(x,z)<1.08||(x>3.67&&x<10.37)||track.some(p=>(p.x-x)**2+(p.z-z)**2<.39))continue;
    part.position.set(x,.02,z);part.rotation.set(0,r()*tau,0);part.scale.set(1,.61+r()*.61,1);part.updateMatrix();
    grassPos.push(part.matrix.clone());grassTint.push(new THREE.Color(['#808d3b','#6a833a','#556d2c','#728835'][i%4]));
  }
  instances(grassGeo,new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide}),grassPos,grassTint,false);
}
