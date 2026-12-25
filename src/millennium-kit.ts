import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LETTER_OUTLINES } from './millennium-lettering.ts';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/** Shared aged enamel and ceramic; all details remain three-dimensional. */
export function agedMaterial(color:THREE.ColorRepresentation,tile=0,metalness=.05){
  const m=new THREE.MeshStandardMaterial({color,roughness:metalness>.5?.32:tile?.57:.72,metalness});m.userData.preserveShading=true;
  m.onBeforeCompile=s=>{
    s.uniforms.tileSize={value:tile};
    s.vertexShader='varying vec3 patinaWorld; varying vec3 patinaNormal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npatinaWorld=(modelMatrix*vec4(position,1.)).xyz;patinaNormal=normalize(mat3(modelMatrix)*normal);');
    s.fragmentShader=`varying vec3 patinaWorld; varying vec3 patinaNormal; uniform float tileSize;
      float patinaHash(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,43.12)))*43758.5453);}
      float patinaNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(patinaHash(i),patinaHash(i+vec3(1,0,0)),f.x),mix(patinaHash(i+vec3(0,1,0)),patinaHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(patinaHash(i+vec3(0,0,1)),patinaHash(i+vec3(1,0,1)),f.x),mix(patinaHash(i+vec3(0,1,1)),patinaHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    `+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float stain=patinaNoise(patinaWorld*7.3),grain=mix(.5,patinaNoise(patinaWorld*130.),1.-smoothstep(.012,.045,length(fwidth(patinaWorld))));
      float patinaGrout=0.;
      diffuseColor.rgb*=.90+.12*stain;
      float streak=patinaNoise(vec3(patinaWorld.x*22.,patinaWorld.y*1.3,patinaWorld.z*22.));
      float damp=(1.-smoothstep(.14,.72,patinaWorld.y))*smoothstep(.28,.72,stain);
      diffuseColor.rgb*=1.-smoothstep(.61,.86,streak)*.12-damp*.24;
      float chips=smoothstep(.65,.83,grain)*smoothstep(.40,.68,stain);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.18,.12),chips*.45);
      if(tileSize>0.){
        vec3 n=abs(patinaNormal);vec2 p=n.y>.6?patinaWorld.xz:n.x>.6?patinaWorld.zy:patinaWorld.xy;
        vec2 cell=p/tileSize,edge=min(fract(cell),1.-fract(cell));
        vec2 aa=max(fwidth(cell),vec2(.002));
        float grout=1.-min(smoothstep(.012,.012+aa.x,edge.x),smoothstep(.012,.012+aa.y,edge.y));
        patinaGrout=grout;
        diffuseColor.rgb*=mix(.91+patinaHash(vec3(floor(cell),2.))*.14,.58,grout);
      }
    `);
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+chips*.22+patinaGrout*.20+(stain-.5)*.14,.18,.96);
    `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Screen derivatives provide fine relief without additional texture samplers.
      float relief=(grain*.00065-chips*.0011-patinaGrout*.0015);
      vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
      vec3 r1=cross(dpdy,normal),r2=cross(normal,dpdx);
      float det=dot(dpdx,r1);
      vec3 grad=sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2);
      normal=normalize(abs(det)*normal-grad);
    `);
  };
  m.customProgramCacheKey=()=>`millennium-patina-v2-${tile}`;return m;
}

/** A single atlas keeps the many Chinese signs readable without dozens of draw calls. */
export class SignAtlas{
  canvas=document.createElement('canvas');ctx:CanvasRenderingContext2D;texture:THREE.CanvasTexture;material:THREE.MeshStandardMaterial;count=0;
  constructor(scale=1){this.canvas.width=2048*scale;this.canvas.height=4096*scale;this.ctx=this.canvas.getContext('2d')!;this.ctx.scale(scale,scale);this.texture=new THREE.CanvasTexture(this.canvas);this.texture.colorSpace=THREE.SRGBColorSpace;this.texture.anisotropy=8;this.material=new THREE.MeshStandardMaterial({map:this.texture,roughness:.82,alphaTest:.25});this.material.userData.preserveShading=true;}
  panel(parent:THREE.Object3D,lines:string[],x:number,y:number,z:number,w:number,h:number,color='#8f4640',bg='#ded6bb',icon?:'planet'|'rocket'|'phone'|'ice',yaw=0){
    const id=this.count++;if(id>=64)throw new Error('Millennium sign atlas capacity exceeded');
    const ox=(id%4)*512,oy=Math.floor(id/4)*256,c=this.ctx;
    c.save();c.translate(ox,oy);
    const transparent=bg==='#00000000';
    if(!transparent){
      // Soft vertical enamel sheen gives every signboard subtle architectural depth.
      const grad=c.createLinearGradient(0,0,0,256);
      grad.addColorStop(0,bg);grad.addColorStop(1,bg);
      c.fillStyle=grad;c.fillRect(0,0,512,256);
      c.fillStyle='rgba(255,250,235,0.09)';c.fillRect(0,0,512,92);
      c.fillStyle='rgba(20,24,22,0.08)';c.fillRect(0,206,512,50);
      c.strokeStyle=color+'88';c.lineWidth=4;c.strokeRect(10,10,492,236);
      c.strokeStyle=color+'38';c.lineWidth=1.5;c.strokeRect(18,18,476,220);
    }
    const stackedIcon=!!icon&&w/h<2;const iconWidth=icon&&!stackedIcon?100:0;
    const aspect=2*h/w;
    c.fillStyle=color;c.strokeStyle=color;c.textAlign='center';
    const maxLetters=Math.max(1,...lines.map(line=>[...line].reduce((n,ch)=>n+(/[\u3400-\u9fff]/.test(ch)?1:.56),0)));
    const availW=444-iconWidth,availH=stackedIcon?104:196;
    const fs=Math.min(availH/(lines.length*1.16),availW/(maxLetters*aspect));
    lines.forEach((line,i)=>{
      const lineWeight=i===0?'700':'500';
      const lineScale=lines.length>1&&i>0?.78:1;
      const fontSize=Math.max(12,fs*lineScale);
      c.save();
      c.translate(256+iconWidth*.4,(stackedIcon?184:128)+(i-(lines.length-1)/2)*Math.min(availH/lines.length,fs*1.36)+fontSize*.34);
      c.scale(aspect,1);
      c.font=`${lineWeight} ${fontSize}px "PingFang SC", "Hiragino Sans GB", "Songti SC", "Noto Sans CJK SC", sans-serif`;
      if(!transparent){
        c.fillStyle='rgba(15,18,16,0.16)';c.fillText(line,1.5,2);
        c.fillStyle=color;
      }
      c.fillText(line,0,0);
      c.restore();
    });
    if(icon){c.save();c.translate(stackedIcon?256:65,stackedIcon?65:125);const iconScale=Math.min(stackedIcon?1.20:1,(stackedIcon?360:95)/(110*aspect));c.scale(aspect*iconScale,iconScale);c.lineWidth=8;
      if(icon==='planet'){c.beginPath();c.arc(0,0,30,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(0,0,55,15,-.45,0,Math.PI*2);c.stroke();}
      if(icon==='rocket'){c.rotate(.45);c.beginPath();c.moveTo(0,-55);c.lineTo(-21,8);c.lineTo(0,23);c.lineTo(21,8);c.closePath();c.fill();c.fillRect(-7,24,14,27);}
      if(icon==='phone'){c.rotate(-.5);c.fillRect(-9,-40,18,80);c.fillRect(-18,-43,32,20);c.fillRect(-18,23,32,20);}
      if(icon==='ice'){c.beginPath();c.moveTo(-25,0);c.lineTo(25,0);c.lineTo(0,55);c.closePath();c.fill();c.beginPath();c.arc(0,-13,28,Math.PI,0);c.fill();}
      c.restore();
    }
    // Delicate patina flecks without cluttering typography.
    for(let j=0;j<(transparent?0:120);j++){const a=(j*73.17+id*17)%512,b=(j*31.71+id*11)%256;c.fillStyle=j%3?'#5c503514':bg+'66';c.fillRect(a,b,1+j%2,1+j%2);}
    c.restore();this.texture.needsUpdate=true;
    const g=new THREE.PlaneGeometry(w,h),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,(ox+4+uv.getX(i)*504)/2048,1-(oy+4+(1-uv.getY(i))*248)/4096);
    const mesh=new THREE.Mesh(g,this.material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);return mesh;
  }
  /** Authentic 2000s Chinese dual-band enamel street plaque: crisp header band + ivory lower strip. */
  streetPlaque(parent:THREE.Object3D,title:string,subtitle:string,x:number,y:number,z:number,w:number,h:number,band='#24557a',yaw=0){
    const id=this.count++;if(id>=64)throw new Error('Millennium sign atlas capacity exceeded');
    const ox=(id%4)*512,oy=Math.floor(id/4)*256,c=this.ctx;
    const aspect=2*h/w;
    c.save();c.translate(ox,oy);
    // Upper colored enamel band (64%) + crisp lower ivory strip (36%).
    c.fillStyle=band;c.fillRect(0,0,512,164);
    c.fillStyle='rgba(255,255,255,0.10)';c.fillRect(0,0,512,56);
    c.fillStyle='#f3efe2';c.fillRect(0,164,512,92);
    c.fillStyle='#d2c7ac';c.fillRect(0,162,512,4);
    c.strokeStyle='#f5f1e4';c.lineWidth=6;c.strokeRect(8,8,496,240);
    c.strokeStyle=band+'99';c.lineWidth=2;c.strokeRect(16,16,480,224);
    const titleLen=Math.max(1,[...title].reduce((n,ch)=>n+(/[\u3400-\u9fff]/.test(ch)?1:.56),0));
    const titleFs=Math.min(82,428/(titleLen*aspect));
    c.save();c.translate(256,88+titleFs*.34);c.scale(aspect,1);
    c.textAlign='center';c.font=`700 ${titleFs}px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif`;
    c.fillStyle='rgba(10,20,30,0.22)';c.fillText(title,1.5,2);
    c.fillStyle='#fbf8ee';c.fillText(title,0,0);
    c.restore();
    const subLen=Math.max(1,[...subtitle].reduce((n,ch)=>n+(/[\u3400-\u9fff]/.test(ch)?1:.56),0));
    const subFs=Math.min(44,442/(subLen*aspect));
    c.save();c.translate(256,210+subFs*.34);c.scale(aspect,1);
    c.textAlign='center';c.font=`600 ${subFs}px "PingFang SC", "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif`;
    c.fillStyle='#354957';c.fillText(subtitle,0,0);
    c.restore();
    c.restore();this.texture.needsUpdate=true;
    const g=new THREE.PlaneGeometry(w,h),uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,(ox+4+uv.getX(i)*504)/2048,1-(oy+4+(1-uv.getY(i))*248)/4096);
    const mesh=new THREE.Mesh(g,this.material);mesh.position.set(x,y,z);mesh.rotation.y=yaw;parent.add(mesh);return mesh;
  }
}

export function cloneSurface<T extends THREE.Material>(source:T):T{const m=source.clone();m.onBeforeCompile=source.onBeforeCompile;m.customProgramCacheKey=source.customProgramCacheKey;return m;}

/** Hero glazing uses the renderer's scene refraction pass, preserving real interiors. */
export function thickGlass(source:THREE.MeshPhysicalMaterial,thickness=.12){
  if(source.userData.compact){
    const pane=cloneSurface(source);pane.opacity=.38;pane.thickness=thickness;
    return pane;
  }
  const m=source.clone();m.opacity=1;m.transmission=.96;m.thickness=thickness;
  m.color.set('#c2dbe3');m.roughness=.005;m.metalness=0;m.ior=1.46;m.attenuationColor.set('#abcbd6');m.attenuationDistance=4;
  m.envMapIntensity=3.2;m.userData.heroTransmission=true;return m;
}

export function modelKit(root:THREE.Group,compact=false){
  const palette={cream:agedMaterial('#d6ceb5'),mint:agedMaterial('#9bb9a7',.23),enamel:agedMaterial('#91afa2',0,.28),tile:agedMaterial('#d5d2bd',.25),blue:agedMaterial('#527589',0,.18),red:agedMaterial('#9e544b'),stone:agedMaterial('#96978c',.52),metal:agedMaterial('#889293',0,.78),dark:agedMaterial('#34423f',0,.4),wood:agedMaterial('#785e47'),green:agedMaterial('#546a49'),soil:agedMaterial('#4d4536'),paper:agedMaterial('#e1d5b6')};
  const glass=new THREE.MeshPhysicalMaterial({color:'#86acb7',transparent:true,opacity:.55,roughness:.10,metalness:.05,clearcoat:1,clearcoatRoughness:.08,ior:1.46,specularIntensity:1.3,side:THREE.FrontSide,depthWrite:false,envMapIntensity:3.2});
  glass.userData.preserveShading=true;glass.userData.compact=compact;
  glass.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
    diffuseColor.a=clamp(opacity*.65+grazing*.55,.12,.85);
    #include <opaque_fragment>
  `);};
  glass.customProgramCacheKey=()=> 'millennium-glass-fresnel-v1';
  const light=new THREE.MeshStandardMaterial({color:'#fff1ce',emissive:'#ffcf7d',emissiveIntensity:.9,roughness:.4});
  const screen=new THREE.MeshStandardMaterial({color:'#6b9caa',emissive:'#487d8c',emissiveIntensity:.4,roughness:.32});
  Object.values(palette).forEach(m=>m.userData.preserveShading=true);light.userData.preserveShading=true;screen.userData.preserveShading=true;
  function mesh(g:THREE.BufferGeometry,m:THREE.Material,parent:THREE.Object3D=root){const o=new THREE.Mesh(g,m);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o;}
  function box(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,r=0,parent:THREE.Object3D=root){const o=mesh(r?new RoundedBoxGeometry(w,h,d,compact?1:2,Math.min(r,w*.45,h*.45,d*.45)):new THREE.BoxGeometry(w,h,d),m,parent);o.position.set(x,y,z);return o;}
  function ball(x:number,y:number,z:number,rx:number,ry:number,rz:number,m:THREE.Material,parent:THREE.Object3D=root){const o=mesh(new THREE.SphereGeometry(1,compact?14:28,compact?9:16),m,parent);o.position.set(x,y,z);o.scale.set(rx,ry,rz);return o;}
  function cylinder(x:number,y:number,z:number,r:number,h:number,m:THREE.Material,rt=r,parent:THREE.Object3D=root){const o=mesh(new THREE.CylinderGeometry(rt,r,h,compact?16:32),m,parent);o.position.set(x,y,z);return o;}
  function tube(points:number[][],radius:number,m:THREE.Material,parent:THREE.Object3D=root){return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3().fromArray(p))),Math.min(compact?96:256,Math.max(8,points.length*(compact?3:5))),radius,compact?5:8),m,parent);}
  function ring(x:number,y:number,z:number,r:number,thick:number,m:THREE.Material,flat=false,parent:THREE.Object3D=root){const o=mesh(new THREE.TorusGeometry(r,thick,compact?5:8,compact?28:48),m,parent);o.position.set(x,y,z);if(flat)o.rotation.x=Math.PI/2;return o;}
  function rod(a:number[],b:number[],radius:number,m:THREE.Material,parent:THREE.Object3D=root){const v=new THREE.Vector3().fromArray(a),end=new THREE.Vector3().fromArray(b),delta=end.sub(v);const o=mesh(new THREE.CylinderGeometry(radius,radius,delta.length(),8),m,parent);o.position.copy(v).addScaledVector(delta,.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return o;}
  function raisedLetters(text:string,x:number,y:number,z:number,size:number,material:THREE.Material,curve=0){
    [...text].forEach((letter,index)=>{
      const path=new THREE.ShapePath();
      for(const [op,...values] of LETTER_OUTLINES[letter]??[]){
        const v=values as number[];
        if(op==='m')path.moveTo(v[0],v[1]);else if(op==='l')path.lineTo(v[0],v[1]);
        else if(op==='q')path.quadraticCurveTo(v[0],v[1],v[2],v[3]);
        else if(op==='c')path.bezierCurveTo(v[0],v[1],v[2],v[3],v[4],v[5]);
        else path.currentPath?.closePath();
      }
      const geometry=new THREE.ExtrudeGeometry(path.toShapes(false),{depth:5,bevelEnabled:!compact,bevelSize:.7,bevelThickness:.7,bevelSegments:1,curveSegments:5});
      geometry.translate(-50,-40,0);geometry.scale(size/100,size/100,size/100);
      const dx=(index-(text.length-1)/2)*size*1.13,object=mesh(geometry,material);
      object.position.set(x+dx,y,z-curve*dx*dx);object.rotation.y=curve*dx*1.5;
    });
  }
  function plant(x:number,y:number,z:number,s=.65){
    cylinder(x,y+s*.18,z,s*.20,s*.36,palette.red,s*.25);cylinder(x,y+s*.37,z,s*.21,.025,palette.soil);
    for(let i=0;i<12;i++){const a=i*2.399,tip=[x+Math.cos(a)*s*.33,y+s*(.65+(i%3)*.16),z+Math.sin(a)*s*.33];rod([x,y+s*.36,z],tip,.012,palette.green);const o=ball(tip[0],tip[1],tip[2],s*.12,s*.22,s*.04,palette.green);o.rotation.set(.6,a,.5);}
  }
  function ac(x:number,y:number,z:number,yaw=0){
    const first=root.children.length;
    box(.73,.50,.35,x,y,z,palette.cream,.04);
    const fan=ring(x-.12,y,z+.18,.17,.018,palette.metal);
    const recess=cylinder(x-.12,y,z+.18,.148,.014,palette.dark);recess.rotation.x=Math.PI/2;
    for(let i=0;i<5;i++){const a=i*Math.PI*.4;const blade=box(.07,.16,.015,x-.12+Math.sin(a)*.065,y+Math.cos(a)*.065,z+.193,palette.metal,.02);blade.rotation.z=-a+.3;}
    for(let i=-3;i<=3;i++){const yy=i*.041,ww=Math.sqrt(.15*.15-yy*yy);rod([x-.12-ww,y+yy,z+.205],[x-.12+ww,y+yy,z+.205],.006,palette.cream);}
    for(let i=0;i<6;i++)box(.22,.018,.02,x+.22,y-.18+i*.065,z+.18,palette.dark);
    for(const dx of [-.28,.28]){box(.045,.035,.48,x+dx,y-.28,z-.04,palette.metal);box(.045,.34,.035,x+dx,y-.13,z-.23,palette.metal);}
    tube([[x+.37,y-.1,z],[x+.45,y-.15,z-.1],[x+.45,y-.48,z-.21]],.019,palette.cream);
    if(yaw){const pieces=root.children.slice(first),mount=new THREE.Group();mount.position.set(x,y,z);root.add(mount);for(const piece of pieces){piece.position.sub(mount.position);mount.add(piece);}mount.rotation.y=yaw;}
    return fan;
  }
  function chair(x:number,y:number,z:number,red=false){
    const m=red?palette.red:palette.wood;
    box(.45,.065,.43,x,y+.42,z,m,.04);
    for(const a of [-1,1])for(const b of [-1,1])rod([x+a*.22,y,z+b*.23],[x+a*.16,y+.42,z+b*.16],red?.033:.022,red?m:palette.metal);
    if(red){
      tube([[x-.21,y+.42,z-.15],[x-.23,y+.72,z-.23],[x-.13,y+.94,z-.28],[x+.13,y+.94,z-.28],[x+.23,y+.72,z-.23],[x+.21,y+.42,z-.15]],.032,m);
      for(let i=-2;i<=2;i++)tube([[x+i*.063,y+.46,z-.18],[x+i*.072,y+.68,z-.25],[x+i*.068,y+.88-Math.abs(i)*.025,z-.27]],.018,m);
      for(const a of [-1,1])tube([[x+a*.2,y+.44,z+.15],[x+a*.24,y+.64,z+.10],[x+a*.23,y+.67,z-.20]],.025,m);
    }else{
      for(const a of [-1,1])rod([x+a*.18,y+.42,z-.2],[x+a*.18,y+.89,z-.25],.021,palette.metal);
      for(const yy of [.64,.80])box(.42,.11,.045,x,y+yy,z-.23,m,.015);
    }
  }
  function table(x:number,y:number,z:number){box(.85,.08,.68,x,y+.77,z,palette.paper,.025);for(const a of [-1,1])for(const b of [-1,1])rod([x+a*.34,y,z+b*.25],[x+a*.34,y+.74,z+b*.25],.025,palette.metal);cylinder(x+.2,y+.86,z,.045,.13,palette.cream);}
  function bicycle(x:number,y:number,z:number,yaw=0){
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
    for(const xx of [-.55,.55]){ring(xx,.38,0,.35,.025,palette.dark,false,g);ring(xx,.38,0,.31,.01,palette.metal,false,g);for(let j=0;j<12;j++){const a=j*Math.PI/6;rod([xx,.38,0],[xx+Math.cos(a)*.31,.38+Math.sin(a)*.31,0],.004,palette.metal,g);}}
    const points=[[-.55,.38,0],[-.12,.42,0],[-.28,.86,0],[.28,.83,0],[.55,.38,0],[-.12,.42,0],[-.28,.86,0],[-.55,.38,0]];
    for(let i=1;i<points.length;i++)rod(points[i-1],points[i],.022,palette.dark,g);
    rod([-.28,.86,0],[-.27,1,0],.025,palette.metal,g);box(.24,.05,.16,-.27,1,0,palette.dark,.025,g);
    rod([.28,.83,0],[.35,1.12,0],.025,palette.metal,g);tube([[.35,1.12,-.22],[.4,1.13,0],[.35,1.12,.22]],.025,palette.dark,g);
    // Open wire basket, mudguards and luggage rack instead of a solid toy-like box.
    for(const yy of [.80,1.0])for(const zz of [-.15,.15])rod([.35,yy,zz],[.63,yy,zz],.009,palette.metal,g);
    for(const xx of [.35,.63])for(const yy of [.80,1.0])rod([xx,yy,-.15],[xx,yy,.15],.009,palette.metal,g);
    for(let i=0;i<=4;i++)for(const zz of [-.15,.15])rod([.35+i*.07,.8,zz],[.35+i*.07,1,zz],.006,palette.metal,g);
    for(const xx of [.35,.63])for(let i=0;i<=4;i++)rod([xx,.8,-.15+i*.075],[xx,1,-.15+i*.075],.006,palette.metal,g);
    for(const xx of [-.55,.55])tube(Array.from({length:13},(_,i)=>[xx+Math.cos(i*Math.PI/12)*.38,.38+Math.sin(i*Math.PI/12)*.38,0]),.027,palette.metal,g);
    for(const zz of [-.09,.09])rod([-.83,.80,zz],[-.34,.80,zz],.012,palette.metal,g);
    for(let i=0;i<5;i++)rod([-.82+i*.12,.80,-.09],[-.82+i*.12,.80,.09],.009,palette.metal,g);
    ring(-.12,.42,.03,.1,.015,palette.metal,false,g);rod([-.12,.42,-.08],[-.12,.42,.15],.02,palette.metal,g);
  }
  function bench(x:number,y:number,z:number){for(let i=0;i<4;i++)box(1.8,.07,.10,x,y+.43,z-.17+i*.12,palette.wood,.012);for(let i=0;i<3;i++)box(1.8,.1,.06,x,y+.66+i*.14,z-.24,palette.wood,.015);for(const dx of [-.7,.7]){box(.06,.47,.4,x+dx,y+.22,z,palette.metal);box(.06,.9,.06,x+dx,y+.45,z-.26,palette.metal);}}
  return {root,raisedLetters,p:palette,glass,light,screen,mesh,box,ball,cylinder,tube,ring,rod,plant,ac,chair,table,bicycle,bench};
}
export type ModelKit=ReturnType<typeof modelKit>;

/** Bake each model independently, retaining glass sorting and actual shadow casting. */
export function bakeModel(root:THREE.Group,compact=false){
  root.updateWorldMatrix(true,true);const inverse=root.matrixWorld.clone().invert();
  // Transform and merge one material at a time. Keeping mesh indices avoids
  // expanding shared vertices into three complete attribute sets per triangle.
  const groups=new Map<THREE.Material,THREE.Mesh[]>();
  root.traverse(object=>{
    if(!(object instanceof THREE.Mesh)||Array.isArray(object.material))return;
    const meshes=groups.get(object.material)??[];
    meshes.push(object);groups.set(object.material,meshes);
  });
  for(const [material,meshes] of groups){
    // The untextured plaster, metal and glass use model-space shading. Only
    // texture-backed surfaces (including the sign atlas) need per-vertex UVs.
    const textured=Object.values(material).some(value=>value instanceof THREE.Texture);
    const parts=meshes.map(mesh=>{
      const geometry=mesh.geometry.clone();
      if(!textured)geometry.deleteAttribute('uv');
      geometry.applyMatrix4(inverse.clone().multiply(mesh.matrixWorld));
      if(!geometry.index){
        const count=geometry.getAttribute('position').count;
        const indices=count>65535?new Uint32Array(count):new Uint16Array(count);
        for(let i=0;i<count;i++)indices[i]=i;
        geometry.setIndex(new THREE.BufferAttribute(indices,1));
      }
      mesh.removeFromParent();mesh.geometry.dispose();
      return geometry;
    });
    const geometry=mergeGeometries(parts,false);
    if(!geometry)throw new Error('Could not merge '+root.name);
    parts.forEach(part=>part.dispose());meshes.length=0;
    // Rounded fixtures contain many identical triangle corners. Share their
    // full vertex records on phones, including normals, colours and sign UVs.
    const indexed=compact?mergeVertices(geometry,1e-6):geometry;
    if(indexed!==geometry)geometry.dispose();
    const surface=new THREE.Mesh(indexed,material);
    surface.name=root.name+' · '+(material.name||'surfaces');
    surface.castShadow=!material.transparent;surface.receiveShadow=true;root.add(surface);
  }
}
