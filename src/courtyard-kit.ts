import * as THREE from 'three';
import { SignAtlas } from './millennium-kit.ts';

export type Finish='paint'|'tile'|'glass'|'metal'|'lit'|'paving'|'asphalt'|'leaves'|'brick'|'fabric'|'roofTile'|'pane';
type Stamp={matrix:THREE.Matrix4;color:THREE.Color};
const material=(roughness:number,metalness=0)=>new THREE.MeshStandardMaterial({roughness,metalness});
export function courtyardMaterials(){
  const tile=material(.54),paving=material(.93),asphalt=material(.97),glass=material(.12,.70);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const brush=canvas.getContext('2d')!;
  let seed=48;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<410;i++){
    const angle=random()*Math.PI*2,r=Math.sqrt(random()),x=64+Math.cos(angle)*54*r,y=65+Math.sin(angle)*51*r;
    const brightness=Math.round(98+85*random()+(1-y/128)*59);
    brush.fillStyle='rgb('+brightness+','+brightness+','+brightness+')';
    brush.beginPath();brush.ellipse(x,y,2+random()*5,1.6+random()*3,angle,0,Math.PI*2);brush.fill();
  }
  const foliageMap=new THREE.CanvasTexture(canvas);foliageMap.colorSpace=THREE.SRGBColorSpace;
  const leaves=new THREE.MeshStandardMaterial({map:foliageMap,alphaTest:.4,side:THREE.DoubleSide,roughness:1});
  const brick=material(.91),roofTile=material(.87);
  const pane=new THREE.MeshStandardMaterial({transparent:true,opacity:.53,roughness:.16,metalness:.22,depthWrite:false});
  const fabric=new THREE.MeshStandardMaterial({roughness:1,side:THREE.DoubleSide,vertexColors:true});
  for(const [surface,spacing] of [[tile,.22],[paving,1.4],[asphalt,0],[brick,.27],[roofTile,.31]] as const){
    const masonry=surface===tile||surface===paving||surface===brick;
    surface.onBeforeCompile=shader=>{
      const normalVarying=masonry?'varying vec3 courtNormal;\n':'';
      shader.vertexShader=normalVarying+'varying vec3 courtPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`vec4 courtLocal=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        courtLocal=instanceMatrix*courtLocal;
        #endif
        courtPosition=${surface===roofTile?'courtLocal.xyz':'(modelMatrix*courtLocal).xyz'};
        ${masonry?'courtNormal=inverseTransformDirection(transformedNormal,viewMatrix);':''}
        #include <project_vertex>`);
      shader.fragmentShader=normalVarying+`varying vec3 courtPosition;
        float courtHash(vec2 p){return fract(sin(dot(p,vec2(41.21,73.7)))*4375.631);}
        float courtNoise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);
          return mix(mix(courtHash(a),courtHash(a+vec2(1,0)),f.x),mix(courtHash(a+vec2(0,1)),courtHash(a+1.),f.x),f.y);}
        `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
${surface===roofTile?`
          vec2 course=courtPosition.xz*vec2(4.8,2.85);
          vec2 aa=fwidth(course);
          float flute=.5+.5*cos(course.x*6.28318);
          float lip=smoothstep(.0,.085+aa.y,fract(course.y));
          float chip=courtNoise(floor(course)*.81);
          float visible=1.-smoothstep(.18,.85,max(aa.x,aa.y));
          diffuseColor.rgb*=mix(.85,(.76+.20*flute)*(.73+.27*lip)*(.86+.21*chip),visible);
          diffuseColor.rgb*=.93+.11*courtNoise(courtPosition.xz*.73);
        `:surface===asphalt?`
          vec2 lot=courtPosition.xz;
          float mottling=courtNoise(lot*.31)*.53+courtNoise(lot*2.1)*.30+courtNoise(lot*13.)*.17;
          float grit=mix(courtNoise(lot*51.),.5,smoothstep(.012,.07,length(fwidth(lot))));
          diffuseColor.rgb*=(.65+.58*mottling)*(.85+.26*grit);
        `:`
        vec3 wallN=normalize(courtNormal);
        vec3 n=abs(wallN);
        vec2 along=normalize(vec2(wallN.z,-wallN.x)+vec2(.000001));
        vec2 grid=(n.y>.65?courtPosition.xz:vec2(dot(courtPosition.xz,along),courtPosition.y)) /${(spacing||1).toFixed(2)};
        ${surface===brick?`grid.y*=2.7;grid.x+=.5*mod(floor(grid.y),2.);`:''}
        vec2 edge=.5-abs(fract(grid)-.5), aa=max(fwidth(grid),vec2(.001));
        float inset=min(smoothstep(.012,.018+aa.x,edge.x),smoothstep(.012,.018+aa.y,edge.y));
        float fleck=fract(sin(dot(floor(grid),vec2(12.9898,78.233)))*43758.5453);
        float runoff=.5+.5*sin(grid.x*2.4+sin(grid.y*.37));
        float dirt=courtNoise(grid*.48),fine=courtNoise(grid*6.);
        float drip=courtNoise(grid*vec2(2.,.055))*(1.-step(.7,n.y));
        float stain=smoothstep(.48,.85,dirt)*(.13+.26*exp(-abs(courtPosition.y)*.65));
        diffuseColor.rgb*= (.71+.29*inset)*(.87+.13*fleck)*(.89+.11*fine)*(1.-stain-.10*drip);
        ${surface===brick?`float mortar=(1.-inset)*(1.-smoothstep(.22,.80,max(aa.x,aa.y)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.24,.18),mortar*.68);`:''}
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.78,.67,.46),drip*runoff*.34);`}`);
    };
    surface.customProgramCacheKey=()=>'courtyard-grid-'+spacing;
  }
  // A broad sky stripe across each pane plus warm inhabited afternoon curtains and amber indoor glow.
  glass.onBeforeCompile=shader=>{
    const glassVaryings='varying vec3 glassWorld;\nvarying vec3 glassWorldNormal;\n';
    shader.vertexShader=glassVaryings+shader.vertexShader.replace('#include <project_vertex>',`mat4 paneToWorld=modelMatrix;
      #ifdef USE_INSTANCING
      paneToWorld=modelMatrix*instanceMatrix;
      #endif
      glassWorld=(paneToWorld*vec4(transformed,1.)).xyz;
      glassWorldNormal=normalize(transpose(inverse(mat3(paneToWorld)))*objectNormal);
      #include <project_vertex>`);
    shader.fragmentShader=glassVaryings+`
      float glassHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    `+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 facing=normalize(glassWorldNormal);
      vec3 reflected=reflect(normalize(glassWorld-cameraPosition),facing);
      float horizon=exp(-abs(reflected.y-.14)*3.6);
      float skyGlow=smoothstep(.05,.55,reflected.y);
      // Keep the projection axis consistent on diagonal panes, including after interpolation.
      bool alongX=abs(facing.z)+.0001>=abs(facing.x);
      vec2 viewAcross=(glassWorld.xz+reflected.xz*18.);
      float across=alongX?viewAcross.x:viewAcross.y;
      float height=glassWorld.y+reflected.y*18.;
      float roof=8.+3.*sin(floor(across/14.)*4.23);
      float block=step(fract(across/14.),.89)*(1.-smoothstep(roof-.13,roof+.13,height))*smoothstep(-1.,.05,height);
      vec2 windowGrid=vec2(across*.43,height*.48);
      vec2 window=abs(fract(windowGrid)-.5);
      float opening=(1.-smoothstep(.26,.34,window.x))*(1.-smoothstep(.17,.25,window.y));
      vec2 footprint=fwidth(windowGrid);
      opening=mix(opening,.252,smoothstep(.18,.85,max(footprint.x,footprint.y)));
      vec3 district=mix(vec3(.24,.23,.18),vec3(.045,.085,.12),opening);
      // Warm interior room presence (curtain drape + occasional 16:40 amber desk/shop lamp).
      float paneCoord=alongX?glassWorld.x:glassWorld.z;
      vec2 roomCell=floor(vec2(paneCoord*.52,glassWorld.y*.34));
      vec2 cellUv=fract(vec2(paneCoord*.52,glassWorld.y*.34));
      // Axis-aligned walls sit on integer normal components. Round to the nearest bin.
      float seed=glassHash(roomCell+floor(facing.xz*3.+.5));
      float litRoom=smoothstep(.64,.82,seed);
      float shopFloor=(1.-smoothstep(1.2,4.2,glassWorld.y))*smoothstep(.35,.65,seed);
      float curtain=.55+.45*sin(cellUv.x*18.84+seed*6.28);
      float lampHeight=(cellUv.y-.42)*2.4;
      float lampGrad=exp(-lampHeight*lampHeight)*(.72+.28*curtain);
      vec3 warmRoom=mix(vec3(.96,.72,.38),vec3(1.,.86,.58),fract(seed*13.7))*lampGrad*(litRoom*.18+shopFloor*.22);
      outgoingLight=mix(outgoingLight,outgoingLight*.56+district*.26,block*.72);
      outgoingLight+=vec3(.045,.075,.11)*horizon+vec3(.025,.055,.095)*skyGlow+warmRoom;
      #include <opaque_fragment>`);
  };
  glass.customProgramCacheKey=()=>'courtyard-glass-1640-v3';
  for(const m of [tile,paving,asphalt,glass,brick,fabric,roofTile,pane])m.userData.preserveShading=true;
  return {tile,paving,asphalt,glass,leaves,brick,fabric,roofTile,pane,paint:material(.78),metal:material(.40,.52),lit:new THREE.MeshBasicMaterial()};
}

function streetShapes(){
  return {box:new THREE.BoxGeometry(1,1,1),post:new THREE.CylinderGeometry(1,1,1,12),ball:new THREE.SphereGeometry(1,20,14),leaf:new THREE.PlaneGeometry(2,2)};
}
// The material palette belongs to one room visit and is shared by every building.
const shapeLibrary=new WeakMap<THREE.Material,ReturnType<typeof streetShapes>>();

export class StreetKit{
  readonly group=new THREE.Group();
  private batches=new Map<THREE.BufferGeometry,Map<Finish,Stamp[]>>();
  private readonly shapes:ReturnType<typeof streetShapes>;
  private transform=new THREE.Object3D();
  readonly atlas:SignAtlas;
  readonly surfaces:ReturnType<typeof courtyardMaterials>;
  constructor(parent:THREE.Object3D,name:string,atlas:SignAtlas,surfaces:ReturnType<typeof courtyardMaterials>){
    this.atlas=atlas;this.surfaces=surfaces;
    this.shapes=shapeLibrary.get(surfaces.metal)??streetShapes();
    shapeLibrary.set(surfaces.metal,this.shapes);
    this.group.name=name;parent.add(this.group);
  }
  private stamp(shape:keyof typeof this.shapes | THREE.BufferGeometry,finish:Finish,color:string){
    const geometry=typeof shape==='string'?this.shapes[shape]:shape;let sets=this.batches.get(geometry);
    if(!sets){sets=new Map();this.batches.set(geometry,sets);}
    const list=sets.get(finish)??[];this.transform.updateMatrix();
    list.push({matrix:this.transform.matrix.clone(),color:new THREE.Color(color)});sets.set(finish,list);
  }
  piece(shape:keyof typeof this.shapes | THREE.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color:string,finish:Finish='paint',yaw=0,tilt=0){
    this.transform.position.set(x,y,z);this.transform.scale.set(w,h,d);this.transform.rotation.set(tilt,yaw,0,'YXZ');this.stamp(shape,finish,color);
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,finish:Finish='paint',yaw=0){this.piece('box',x,y,z,w,h,d,color,finish,yaw);}
  rod(a:number[],b:number[],r:number,color='#8a8980'){
    const start=new THREE.Vector3().fromArray(a),delta=new THREE.Vector3().fromArray(b).sub(start);
    this.transform.position.copy(start).addScaledVector(delta,.5);this.transform.scale.set(r,delta.length(),r);
    this.transform.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());this.stamp('post','metal',color);
  }
  sign(text:string[],x:number,y:number,z:number,w:number,h:number,ink:string,paper:string,yaw=0){
    return this.atlas.panel(this.group,text,x,y,z,w,h,ink,paper,undefined,yaw);
  }
  plaque(title:string,subtitle:string,x:number,y:number,z:number,w:number,h:number,band='#24557a',yaw=0){
    return this.atlas.streetPlaque(this.group,title,subtitle,x,y,z,w,h,band,yaw);
  }
  mesh(g:THREE.BufferGeometry,x:number,y:number,z:number,finish:Finish,color:string){
    const mat=this.surfaces[finish].clone();mat.color.set(color);
    mat.onBeforeCompile=this.surfaces[finish].onBeforeCompile;mat.customProgramCacheKey=this.surfaces[finish].customProgramCacheKey;
    const mesh=new THREE.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.position.set(x,y,z);this.group.add(mesh);return mesh;
  }
  finish(){
    for(const [geometry,sets] of this.batches)for(const [finish,list] of sets){
      const mesh=new THREE.InstancedMesh(geometry,this.surfaces[finish],list.length);
      list.forEach((s,i)=>{mesh.setMatrixAt(i,s.matrix);mesh.setColorAt(i,s.color);});
      mesh.castShadow=finish!=='lit'&&finish!=='paving'&&finish!=='asphalt'&&finish!=='pane';mesh.receiveShadow=true;mesh.computeBoundingSphere();this.group.add(mesh);
    }
    this.batches.clear();return this.group;
  }
}

export const porcelain='#d1cbb9',blue='#244c79',steel='#898980',concrete='#888476';
// Tar-paper courses, pale parapet caps and one open scupper are visible from above.
export function feltRoof(k:StreetKit,x:number,y:number,z:number,w:number,d:number){
  k.box(x,y+.027,z,w,.055,d,'#777971','asphalt');
  const sheets=Math.ceil(w/1.12);
  for(let i=1;i<sheets;i++)k.box(x-w/2+i*w/sheets,y+.061,z,.033,.014,d-.12,'#88877c');
  for(const side of [-1,1]){
    k.box(x+side*(w/2-.06),y+.13,z,.12,.26,d,'#b8b3a2','tile');
    k.box(x,y+.13,z+side*(d/2-.06),w-.23,.26,.12,'#b8b3a2','tile');
  }
  k.box(x+w*.27,y+.20,z-d/2,.28,.11,.15,'#5c6159');
}

export function windowBand(k:StreetKit,x:number,y:number,z:number,w:number,h:number,panes:number,tint=blue){
  k.box(x,y,z,w,h,.11,tint,'glass');
  for(let i=0;i<=panes;i++)k.box(x-w/2+w*i/panes,y,z+.07,.04,h+.06,.055,steel,'metal');
  for(const dy of [-h/2,h*.27,h/2])k.box(x,y+dy,z+.075,w,.04,.055,steel,'metal');
}
export function rail(k:StreetKit,x:number,y:number,z:number,w:number){
  for(const height of [.32,.67])k.box(x,y+height,z,w,.045,.045,steel,'metal');
  const posts=Math.ceil(w/1.2);for(let i=0;i<=posts;i++)k.box(x-w/2+w*i/posts,y+.34,z,.045,.68,.045,steel,'metal');
}
export function ac(k:StreetKit,x:number,y:number,z:number){
  k.box(x,y,z,.77,.52,.38,'#c2baaa');k.piece('ball',x-.14,y,z+.195,.19,.19,.018,'#72756e');
  for(let i=-2;i<=2;i++)k.box(x-.14,y+i*.057,z+.22,.34,.018,.022,'#b6b3a6');
  for(let i=0;i<4;i++)k.box(x+.12+i*.049,y,z+.209,.018,.31,.02,'#817e72');
}
export function steps(k:StreetKit,x:number,z:number,w:number,count:number){
  for(let i=0;i<count;i++){const h=(count-i)*.13;k.box(x,h/2,z+i*.26,w,h,.28,concrete);}
}
export function tree(k:StreetKit,x:number,z:number,size:number,seed:number){
  // Layered granite tree-pit curb with recessed soil bed and sunlit multi-tone canopy.
  k.box(x,.11,z,size*1.58,.22,size*1.08,'#bfb6a2','paving');
  k.box(x,.23,z,size*1.50,.045,size*1.00,'#c9c1ad','tile');
  k.box(x,.245,z,size*1.36,.03,size*.88,'#5b5243');
  k.rod([x,0,z],[x+.09,size*1.92,z],size*.085,'#645141');
  const greens=['#6d8048','#889956','#95a35e','#4f6b43','#7e8e4f'];
  for(let i=0;i<44;i++){
    const a=i*2.4+seed,r=size*(.22+(i%7)*.095),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r,yy=size*(1.4+(i%5)*.17);
    if(i%4===0){const joint=[(x+xx)/2,size*1.45,(z+zz)/2];k.rod([x,size,z],joint,size*.05,'#6b5a46');k.rod(joint,[xx,yy,zz],size*.026,'#6b5a46');}
    k.piece('leaf',xx,yy,zz,size*.55,size*(.52+i%2*.14),1,greens[i%5],'leaves',a,(i%4-1)*.31);
  }
}
