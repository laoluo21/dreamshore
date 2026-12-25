import * as THREE from 'three';
import { floorLight } from './horizon-sun.ts';
import {canvasArt} from './horizon-desktop.ts';

type Uniform=THREE.IUniform<number>;
const vPrefix='varying vec3 localPoint; uniform float tradeWind;\n';
const fPrefix=vPrefix+`
  uniform float panelsOpen;
  float fleck(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1137,.13787));q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
`;

function acrylic(name:string,part:string){
  const rim=name.includes('切边'),solid=['Desk','Chair','Mac','Orb'].includes(part);
  const mat=new THREE.MeshPhysicalMaterial({
    name,color:rim?'#277e96':part==='Mac'?'#97dcf4':part==='Cabinet'?'#8ae1eb':'#f5fbff',
    roughness:rim?.08:.018,metalness:rim?.21:0,ior:1.434,clearcoat:.55,
    clearcoatRoughness:.036,specularIntensity:1.38,envMapIntensity:1.25,
    transmission:rim?0:solid?.986:.965,thickness:part==='Orb'?.155:solid?.014:.009,
    attenuationDistance:.45,attenuationColor:'#8bd2e7',side:THREE.FrontSide,
    transparent:!solid,opacity:rim?.99:solid?1:.56,depthWrite:solid,
  });
  if(part==='Chair'){
    // The bent acrylic must transmit the other glass layers beyond it, too.
    // Screen-space refraction only contains the opaque pass.
    mat.transmission=0;mat.transparent=true;mat.opacity=.189;mat.depthWrite=false;
    mat.color.set('#d1eafa');mat.metalness=.575;mat.envMapIntensity=1.25;
  }
  mat.userData.heroTransmission=solid;
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rimGloss=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.8);
      vec3 axis=reflect(-normalize(vViewPosition),normal);
      float strip=smoothstep(.988,.9994,abs(dot(axis,normalize(vec3(-.645,.331,.692)))));
      outgoingLight=outgoingLight*(.906-.33*rimGloss)+vec3(.013,.082,.114)*rimGloss;
      outgoingLight+=vec3(.95,1.,1.03)*(strip*.7+smoothstep(.72,1.,rimGloss)*.68);
      ${part==='Chair'?`
        float rayBand=abs(axis.y-.237*axis.x+.345);
        float streak=1.-smoothstep(.007,.048,rayBand);
        outgoingLight+=vec3(.81,.948,1.)*(.156+streak*.526);
        diffuseColor.a=clamp(.189+.608*rimGloss+.157*streak,.14,.81);
      `:''}
      #include <opaque_fragment>`);
  };
  mat.customProgramCacheKey=()=> 'horizon-clear-'+part;
  return mat;
}

function surface(m:THREE.MeshStandardMaterial,baked:boolean,bounce:boolean,sun:THREE.Texture,clock:Uniform,light:THREE.Texture,gathered:Uniform){
  const cloth=/白棉|薄毯|软垫/.test(m.name), rug=/圈绒|地毯/.test(m.name),leaf=m.name.startsWith('叶绿');
  const floor=m.name==='抛光微晶石';
  const mat=new THREE.MeshStandardMaterial({color:m.color,name:m.name,metalness:m.metalness,roughness:m.roughness,side:THREE.DoubleSide});
  if(floor||rug){mat.aoMap=light;mat.aoMapIntensity=0;}
  mat.vertexColors=bounce;
  if(floor){mat.metalness=.055;mat.roughness=.23;}
  if(m.name==='镀铬'){mat.envMapIntensity=1.29;mat.roughness=.069;}
  if(/灯罩|线性灯/.test(m.name)){mat.emissive.copy(m.color);mat.emissiveIntensity=1.61;}
  if(baked)mat.lightMap=sun;
  if(rug)mat.color.set('#f3f6ff');
  if(!baked&&!bounce&&!cloth&&!leaf)return mat;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.tradeWind=clock;
    shader.uniforms.panelsOpen=gathered;
    shader.vertexShader=vPrefix+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      localPoint=position;
      ${leaf?`float breeze=.008*sin(tradeWind*1.79+position.y*3.+position.z*4.)+.003*sin(tradeWind*2.341+position.x*4.);
      transformed.x+=breeze*(.7+.38*sin(position.y*22.));transformed.z+=.73*breeze;`:''}
    `);
    shader.fragmentShader=fPrefix+shader.fragmentShader.replace('#include <color_fragment>',`
      // COLOR_0 stores vertex irradiance, separate from the surface colour.
      vec3 L=localPoint;
      ${leaf?`
        float fiber=sin(L.y*237.+L.x*176.+L.z*182.);
        diffuseColor.rgb*=.78+.043*fiber+.17*fleck(floor((L.xz+L.y*.59)*322.));
      `:''}
      ${cloth?`
        float clothLight=fleck(floor(vec2(L.x+L.y*.93,L.z+L.y*.6)*680.));
        diffuseColor.rgb*=.925+.15*clothLight+.024*sin((L.x+L.y)*968.)*sin((L.z+L.y)*919.);
      `:''}
      ${rug?`
        vec2 uvRug=L.xz;
        float thread=fleck(floor(uvRug*272.));
        float knot=fleck(floor(uvRug*108.));
        float pattern=sin(L.x*7.+sin(L.z*7.5)*1.1)+sin(L.z*8.7+sin(L.x*6.3)*1.2);
        diffuseColor.rgb=mix(vec3(.90,.948,1.),vec3(.098,.33,.69),smoothstep(.21,.39,pattern+.13*thread));
        diffuseColor.rgb*=.61+.38*thread+.21*knot+.057*sin(uvRug.y*622.);
      `:''}
    `).replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',`
      ${baked?`
        vec3 indirect=texture2D(lightMap,vLightMapUv).rgb*4.;
        vec3 sunlit=indirect*vec3(.723,.63,.525)+vec3(.038,.058,.088);
        ${floor||rug?`
          vec2 shadowUV=(L.xz+vec2(3.,1.))/6.4;
          shadowUV.x+=.003*sin(1.27*tradeWind+L.z*3.4)*smoothstep(.36,.77,L.x);
          vec3 projected=texture2D(aoMap,shadowUV).rgb;
          float pane=L.x+.4*(L.z+.584);
          float seam=mix(.364,2.105,panelsOpen)-.067*sin(tradeWind*1.25-1.6*L.z);
          float behind=smoothstep(seam-.052,seam+.037,pane)*(1.-smoothstep(2.71,2.9,pane));
          float pleat=.5+.5*sin((pane-seam)*20.+L.z*.98+1.4*sin(5.7*pane+tradeWind*.8));
          sunlit*=mix(vec3(1.),vec3(.58,.704,.865),behind*(.68+.31*pleat)*(1.-smoothstep(2.6,3.72,L.z)));
          sunlit*=mix(vec3(.105,.157,.278),vec3(1.),projected.rgg);
          sunlit+=vec3(1.,.891,.686)*projected.b*.97;
        `:''}
        totalDiffuse=diffuseColor.rgb*sunlit;
        totalSpecular*=${floor?'.25':'.7'};
      `:''}
      ${bounce?`
        vec3 bounceLight=vColor.rgb*vec3(2.97,2.62,2.29);
        vec3 wrap=vec3(.049,.074,.107)+.095*max(normal.y,0.);
        vec3 furnitureLight=wrap+bounceLight;
        totalDiffuse=mix(totalDiffuse*.76,diffuseColor.rgb*furnitureLight*(1.-metalnessFactor),.818);
      `:''}
      vec3 outgoingLight=totalDiffuse+totalSpecular+totalEmissiveRadiance;
      ${leaf?'outgoingLight+=diffuseColor.rgb*vec3(.329,.289,.083)*(.87+.72*normal.y);':''}
    `);
  };
  mat.customProgramCacheKey=()=>['horizon-fabric-v4',baked,bounce,cloth,floor,leaf,rug].join(':');
  return mat;
}
export function shadeInterior(room:THREE.Group,sun:THREE.Texture,time:Uniform,gathered:Uniform){
  const done=new Set<THREE.Material>(),light=floorLight();
  room.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const source=o.material as THREE.MeshStandardMaterial;done.add(source);
    const part=o.parent===room?o.name:o.parent!.name;
    const glass=source.name.includes('亚克力')||source.name.includes('切边');
    const baked=part==='Lightmap';
    o.material=glass?acrylic(source.name,part):surface(source,baked,!!o.geometry.attributes.color,sun,time,light,gathered);
    o.castShadow=!glass;o.receiveShadow=!baked&&!glass;
    if(glass)o.renderOrder=part==='Chair'?4:part==='Desk'?3:2;
  });
  done.forEach(m=>m.dispose());
}

/** Two pleated panels. The upper seam is fixed, and a slower front travels across the cloth. */
export function summerSheers(room:THREE.Group,clock:Uniform,gathered:Uniform){
  for(let i=0;i<2;i++){
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,94,55),new THREE.ShaderMaterial({
      uniforms:{clock,gathered,panel:{value:i}},side:THREE.DoubleSide,depthWrite:false,transparent:true,forceSinglePass:true,
      vertexShader:`
        uniform float clock,panel,gathered; varying vec2 v;varying float pleat;
        void main(){
          v=uv;
          float h=1.-uv.y,t=clock*.88;
          float breeze=.49+.36*sin(1.4*t-h*2.5)+.15*cos(2.87*t-h*2.65+uv.x*2.);
          float lift=sin(h*2.62)*smoothstep(0.,.77,h)*breeze;
          float fold=uv.x*22.+1.18*h*sin(h*5.21+uv.x*9.+t)+1.01*sin(uv.x*9.3+h*.41);
          pleat=sin(fold);
          float x=mix(.408,1.412,panel)+uv.x*mix(1.062,1.622,panel);
          x=mix(x,2.104+panel*.446+uv.x*.527,gathered);
          x+=.078*cos(4.14*h+.6)+.016*pleat;
          x-=lift*(.239-.13*uv.x)+h*.051*sin(t*1.68+h*3.)+.137*pow(h,5.);
          float z=-.591+.096*pleat+.046*sin(fold*.41)+lift*.372+h*.102;
          z=mix(z,min(z,-.574),gathered);
          float y=3.62-h*3.634+h*h*(lift*.28+.032*cos(fold*.38+t));
          gl_Position=projectionMatrix*modelViewMatrix*vec4(x,y,z,1.);
        }`,
      fragmentShader:`
        varying vec2 v;varying float pleat;
        void main(){
          float hem=1.-smoothstep(.007,.015,min(min(v.x,1.-v.x),v.y));
          float sheen=.46+.39*pleat+.12*sin(9.7*v.y+26.*v.x);
          float a=.29+.232*sheen+.21*hem+.073*sin(v.x*15.+v.y*2.)+.012*sin(v.x*511.)+.138*smoothstep(.23,.65,v.x);
          gl_FragColor=vec4(mix(vec3(.741,.771,.836),vec3(1.126,1.104,1.115),sheen),a);
        }`
    }));
    mesh.name='从海面吹来的风 · 窗纱 '+(i+1);mesh.frustumCulled=false;mesh.renderOrder=1;room.add(mesh);
  }
  return (point:THREE.Vector3,dt:number)=>{
    const open=1-THREE.MathUtils.smoothstep(point.z,1.24,3.15);
    gathered.value=THREE.MathUtils.damp(gathered.value,open,3.16,dt);
  };
}

export function prints(room:THREE.Group,photo:THREE.Texture,sky:THREE.Texture){
  const sheet=(x:number,z:number,angle:number,n:number)=>{
    const {texture,ctx:c}=canvasArt(512,640);
    c.fillStyle=n===1?'#167bb8':'#f7faf2';c.fillRect(0,0,512,640);
    if(n===0&&photo.image)c.drawImage(photo.image,405,48,957,1024,12,12,488,536);
    if(n===2&&sky.image)c.drawImage(sky.image,870,0,958,724,12,12,488,376);
    if(n===1||n===3){
      c.fillStyle=n===1?'#fdfff5':'#5295d2';c.beginPath();c.arc(249,242,169,0,Math.PI*2);c.fill();
      for(let j=0;j<24;j++){
        c.strokeStyle=j%3?'#98dae8':'#1a638f';c.lineWidth=3;c.beginPath();
        for(let i=0;i<=48;i++)c.lineTo(i*11,285+j*9+24*Math.cos(i*.157+j*.139));
        c.stroke();
      }
    }
    c.fillStyle=n===1?'#f4ffff':'#1d567c';c.font='italic 39px Georgia';c.fillText(['Summer, 2002','Blue tide','August','Ocean air'][n],24,601);
    if(n===2){
      c.font='15px Georgia';for(let i=1;i<=31;i++)c.fillText(String(i),56+((i+3)%7)*61,425+Math.floor((i+3)/7)*27);
    }
    const picture=new THREE.Mesh(new THREE.PlaneGeometry(n<2?.985:.812,n<2?1.19:1.025),new THREE.MeshBasicMaterial({map:texture}));
    picture.position.set(x,n<2?2.147:2.143,z);picture.rotation.y=angle;picture.name='八月旅行画报';room.add(picture);
  };
  sheet(-2.678,2.243,Math.PI/2,0);sheet(-2.678,3.496,Math.PI/2,1);
  sheet(3.17,3.305,-Math.PI/2,2);sheet(3.17,4.495,-Math.PI/2,3);
}
