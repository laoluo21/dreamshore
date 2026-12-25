import * as THREE from 'three';
import {common,skyChunk,sunChunk,POLE_GAP,POLE_X,type TrainLight,type Uniforms} from './last-train-light.ts';
import {CAR,CLOTH,GLOW,Joinery,PRINT,WOOD} from './last-train-kit.ts';
import {SEA_LAYER} from './last-train-stage.ts';

export const WATER=-1.32;
/** A CRT left switched on. */
export const SCREEN=10;

/** Tileable ripples: integer wave vectors only, slopes in rg, height in b. */
function waves(){
  const S=256,d=new Uint8Array(S*S*4),set:number[][]=[];let seed=77;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<34;i++){const k=2+Math.pow(rnd(),1.6)*19,a=rnd()*2*Math.PI;set.push([Math.round(k*Math.cos(a)),Math.round(k*Math.sin(a)),rnd()*6.283,1/Math.pow(k,.92)]);}
  const h=new Float32Array(S*S),gx=new Float32Array(S*S),gy=new Float32Array(S*S);let m=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){
    const i=y*S+x;for(const [a,b,p,w] of set){const q=2*Math.PI*(a*x+b*y)/S+p,s=Math.sin(q);h[i]+=w*s;gx[i]+=w*a*Math.cos(q);gy[i]+=w*b*Math.cos(q);}
    m=Math.max(m,Math.abs(gx[i]),Math.abs(gy[i]));
  }
  for(let i=0;i<S*S;i++){d[i*4]=127.5+127*gx[i]/m;d[i*4+1]=127.5+127*gy[i]/m;d[i*4+2]=Math.max(0,Math.min(255,127+h[i]*38));d[i*4+3]=255;}
  const t=new THREE.DataTexture(d,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}

export function propMaterial(u:Uniforms){
  return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:u,vertexShader:common+`
    attribute vec3 tint,mat;varying vec3 vP,vN,vTint,vMat;varying vec2 vUv2;
    void main(){vec4 p=vec4(position,1.);vec3 n=normal;
      #ifdef USE_INSTANCING
      p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
      #endif
      p=modelMatrix*p;
      // Washing hangs from a line two metres up; the rest of it belongs to the wind.
      if(mat.x==4.){float w=clamp((2.02-p.y)*.62,0.,1.);w*=w;float g=p.z+uTravel,a=sin(uTime*1.7+g*1.9)+.45*sin(uTime*3.1+g*4.3+p.y*2.);p.x+=w*(.20+.16*a)*mat.z;n.z-=w*.30*cos(uTime*1.7+g*1.9)*mat.z*sign(n.x+.0001);}
      vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);vTint=tint;vMat=mat;vUv2=uv;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:common+skyChunk+`
    varying vec3 vP,vN,vTint,vMat;varying vec2 vUv2;
    void main(){
      if(cameraPosition.y<${WATER.toFixed(2)}&&vP.y<${WATER.toFixed(2)})discard;
      vec3 e=cameraPosition-vP,V=normalize(e),N=normalize(vN);if(!gl_FrontFacing)N=-N;
      float kind=vMat.x;vec3 c=vTint;
      vec3 a=abs(N);vec2 q=a.y>.6?vP.xz+vec2(0.,uTravel):a.x>a.z?vec2(vP.z+uTravel,vP.y):vP.xy;
      if(vUv2.x>=0.){vec4 t=texture2D(uPrint,vUv2);if(t.a<.35&&kind==5.)discard;c=mix(c,c*t.rgb,t.a);}
      float g=texture2D(uNoise,q*.33).r,streak=texture2D(uNoise,q.yx*vec2(.09,.55)).a;
      if(kind<9.5)c*=.84+.28*g-.16*smoothstep(.55,.8,streak)*(1.-a.y);
      float wet=smoothstep(.34,.0,vP.y-(${WATER.toFixed(2)})-.12*g);c*=1.-.52*wet;
      float nl=dot(N,uLight),sun=max(nl,0.);
      if(kind==4.)sun=max(sun,.62*max(-nl,0.)+.12);                 // cotton on a washing line lets the sun through
      vec3 up=uMid*.62+uHor*.42+uZen*.42,down=uShallow*.55+uHor*.24;
      vec3 E=mix(down,up,N.y*.5+.5)*1.02+uLightCol*sun*.185;
      vec3 col=c*E;
      vec3 R=reflect(-V,N);float f=pow(1.-max(dot(N,V),0.),4.);
      col+=skyBase(vec3(R.x,abs(R.y),R.z))*f*(.10+vMat.y*.5+.25*wet);
      col+=uLightCol*pow(max(dot(normalize(V+uLight),N),0.),90.)*vMat.y*.35;
      float dark=min(1.,uLamp.r/1.55);if(kind==4.)dark=0.;
      if(kind>9.5){
        vec2 s=vUv2.x>=0.?vUv2:q;float row=floor(q.y*92.);
        float snow=hash1(vec2(floor(q.x*70.),row)+floor(uTime*17.)*vec2(7.,13.));
        float roll=smoothstep(.0,.25,fract(q.y*.9+uTime*.21))*.5+.5;
        vec3 shown=vUv2.x>=0.?c*(.80+.35*sin(q.y*560.))*(.86+.14*snow)*1.4:mix(vec3(.10,.17,.27),vec3(.62,.80,1.),snow);
        col+=shown*roll*vMat.z*(.22+dark);
      }else col+=vTint*vMat.z*(kind==8.?dark:.08+dark);
      gl_FragColor=vec4(aerial(col,-e),1.);
    }`});
}

export function createSea(scene:THREE.Scene,light:TrainLight,mirrorMap:THREE.IUniform,mirrorOn:THREE.IUniform){
  const u=light.uniforms,ripple=waves();
  const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const sky=new THREE.Mesh(tri,new THREE.ShaderMaterial({uniforms:u,depthWrite:false,vertexShader:`varying vec3 vD;
    void main(){vec4 q=inverse(projectionMatrix)*vec4(position.xy,1.,1.);vD=transpose(mat3(viewMatrix))*(q.xyz/q.w);gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:common+skyChunk+`varying vec3 vD;void main(){vec3 d=normalize(vD);d.y=max(d.y,-.002);gl_FragColor=vec4(skyColor(normalize(d)),1.);}`}));
  sky.name='夏天的天空';sky.frustumCulled=false;sky.renderOrder=8;scene.add(sky);

  const rings=[0,3,6,10,16,26,44,80,150,300,620,1400,3300],seg=48,pos=[0,0,0],idx:number[]=[];
  for(let r=1;r<rings.length;r++)for(let i=0;i<seg;i++){const a=2*Math.PI*i/seg;pos.push(Math.cos(a)*rings[r],0,Math.sin(a)*rings[r]);}
  for(let i=0;i<seg;i++)idx.push(0,1+(i+1)%seg,1+i);
  for(let r=1;r<rings.length-1;r++)for(let i=0;i<seg;i++){const a=1+(r-1)*seg+i,b=1+(r-1)*seg+(i+1)%seg,c=a+seg,d=b+seg;idx.push(a,b,c,b,d,c);}
  const disc=new THREE.BufferGeometry();disc.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));disc.setIndex(idx);
  const material=new THREE.ShaderMaterial({uniforms:{...u,uRipple:{value:ripple},uMirror:mirrorMap,uMirrorOn:mirrorOn,uView:{value:new THREE.Vector2(1,1)}},side:THREE.DoubleSide,
    vertexShader:'varying vec3 vP;varying vec4 vC;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vC=projectionMatrix*viewMatrix*vec4(vP,1.);gl_Position=vC;}',
    fragmentShader:common+skyChunk+sunChunk+`
    varying vec3 vP;varying vec4 vC;uniform sampler2D uRipple,uMirror;uniform float uMirrorOn;
    vec2 slope(vec2 p,float tile,vec2 drift){return texture2D(uRipple,p/tile+drift).rg*2.-1.;}
    void main(){
      vec3 e=cameraPosition-vP;float d=length(e);vec3 V=e/d;
      vec2 p=vec2(vP.x,vP.z+uTravel);float ax=abs(vP.x),behind=max(${CAR.TAIL.toFixed(2)}-vP.z,0.);
      // Long calm lanes between patches of breeze.
      float breeze=smoothstep(.36,.70,texture2D(uNoise,p*vec2(1./120.,1./240.)+uTime*.0006).r);
      vec2 s=slope(p,14.4,vec2(uTime*.011,uTime*.006))*.55+slope(p.yx,5.,vec2(-uTime*.017,uTime*.013))*.38+slope(p,45.,vec2(uTime*.004,-uTime*.003))*.5;
      s*=mix(.030,.092,breeze)*(1.-.75*uRush)/(1.+d*.0042);
      // The wake stands still beside the train while the sea runs past.
      float go=uSpeed/15.5,side=sign(vP.x);
      float edge=max(ax-1.5,0.),wake=exp(-edge*.23)*go*smoothstep(8.,2.,vP.z);
      float w1=sin(edge*3.4+vP.z*1.15+sin(vP.z*.31)*.7),w2=sin(edge*5.9+vP.z*2.3+1.7);
      s+=vec2(side*.86,.42)*(w1*.075+w2*.036)*wake*smoothstep(90.,8.,d);
      float trail=exp(-behind*.028)*step(.001,behind)*go*smoothstep(2.6+behind*.07,.7,ax);
      s+=slope(p,1.6,vec2(uTime*.05))*trail*.20;
      vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,V),.001);
      float F=mix(.035,1.,pow(1.-nv,4.2));
      vec3 R=reflect(-V,N);R.y=abs(R.y)+.004;R=normalize(R);
      vec3 mirror=skyColor(R);
      float gl=max(dot(R,uLight),0.);
      mirror+=uLightCol*(uMoon>.5?.75:.42)*(pow(gl,700.)*3.2+pow(gl,70.)*.16)*uDisc;
      if(uMirrorOn>.5){
        vec2 q=vC.xy/vC.w*.5+.5;q.y=1.-q.y;q+=vec2(-s.x,-abs(s.y)*1.4-s.y*.6)*.34/(1.+d*.010);
        vec4 m=texture2D(uMirror,clamp(q,.001,.999));mirror=mix(mirror,m.rgb/max(m.a,.01),m.a);
      }
      // Knee-deep water. Sand, ballast and sleepers show through where one looks straight down.
      vec2 b=p-V.xz/max(V.y,.12)*.42+s*.8;
      float ribs=texture2D(uNoise,b*vec2(.23,.16)).r,fine=texture2D(uNoise,b*1.3).r;
      vec3 bed=uShallow*(.62+.62*ribs+.12*fine);
      float c1=texture2D(uRipple,b*.128+uTime*.010).b,c2=texture2D(uRipple,b.yx*.151-uTime*.008+.3).b;
      bed+=uLightCol*uShallow*(.30*exp(-abs(c1-c2)*24.)+.10*exp(-abs(c1-c2)*7.))*smoothstep(.25,.75,fine*.5+ribs*.6)*uLight.y*1.6*(1.-uMoon)*smoothstep(26.,5.,d);
      float ballast=smoothstep(2.5,1.75,abs(b.x)+.35*fine);
      bed=mix(bed,uShallow*vec3(.52,.50,.47)*(.45+.95*texture2D(uNoise,b*1.9).g),ballast);
      float tie=smoothstep(.145,.12,abs(near(b.y,.6)))*smoothstep(1.28,1.25,abs(b.x));
      bed=mix(bed,uShallow*vec3(.46,.33,.25)*(.6+.7*texture2D(uNoise,b.yx*vec2(.3,2.)).a),tie*.92);bed*=1.-.42*tie;
      float clear=exp(-(.42/max(V.y,.05)+max(d-12.,0.)*.02)*.62);
      vec3 body=mix(uDeep+uShallow*.16,bed,clear);
      // The long shadow of the carriage, with its row of windows.
      float t=(uLight.x>0.?1.66-vP.x:-1.66-vP.x)/uLight.x;
      if(vP.x*uLight.x<0.&&uLight.y>.02){vec3 C=vP+uLight*max((sign(vP.x)*1.66-vP.x)/uLight.x,0.);float in_=smoothstep(2.95,2.8,C.y)*smoothstep(-17.7,-17.5,C.z)*smoothstep(30.,29.,C.z);
        float win=step(C.z,3.85)*step(-14.15,C.z)*smoothstep(.02,-.02,rbox(vec2(near(C.z-2.95,1.8),C.y-1.41),vec2(.58,.55),.1));body*=1.-.42*in_*(1.-.75*win);}
      vec3 col=mix(body,mirror,F);
      // Foam torn off by the wheels.
      float lace=texture2D(uNoise,p*vec2(.55,.21)+s*2.).r*.6+texture2D(uNoise,p*vec2(1.25,.30)+s).g*.5;
      float near1=exp(-pow((edge-.18-.12*sin(vP.z*.7))*2.3,2.))*go*smoothstep(7.,3.,vP.z)*step(${CAR.TAIL.toFixed(2)},vP.z);
      float foam=smoothstep(.52,1.08,lace+near1*.42+trail*.40-.12)*sat(near1+trail*.95);
      col=mix(col,(uMid*.4+uHor*.62+uLightCol*.13),foam*.78);
      gl_FragColor=vec4(aerial(col,-e),1.);
    }`});
  const water=new THREE.Mesh(disc,material);water.name='漫到铁轨的浅海';water.position.y=WATER;water.frustumCulled=false;water.renderOrder=7;scene.add(water);

  // --- telegraph line --------------------------------------------------------------------
  const prop=propMaterial(u),line=new THREE.Group();line.name='路边的电线杆';
  const j=new Joinery(),wood={color:'#6d5a48',kind:WOOD};
  j.rod([0,-1.9,0],[0,6.25,0],.125,wood,10,.085);
  for(const [y,w] of [[5.72,1.02],[5.16,.80]] as const){
    j.box([.07,y,0],[w*2,.10,.09],wood,.01);
    for(const s of [-1,1]){j.rod([s*.06,y-.5,.07],[s*w*.62,y-.04,.07],.014,{color:'#4b4643'});
      for(const k of [.95,.55])j.turn([s*w*k,y+.05,0],[[.012,0],[.012,.05],[.036,.055],[.040,.09],[.024,.115],[.034,.13],[.020,.165],[0,.17]],{color:'#dfe9e4',gloss:.9},9);}
  }
  const count=30,pole=new THREE.InstancedMesh(j.geometry(),prop,count),m=new THREE.Matrix4();
  for(let i=0;i<count;i++)pole.setMatrixAt(i,m.makeRotationY((i*7%5-2)*.012).setPosition(POLE_X,0,(i-22)*POLE_GAP));
  pole.frustumCulled=false;pole.layers.enable(SEA_LAYER);line.add(pole);
  const P:number[]=[],D:number[]=[],Q:number[]=[],I:number[]=[];
  for(let i=0;i<count-1;i++)for(const [x,y,sag] of [[-.97,5.93,.62],[-.56,5.93,.70],[.56,5.93,.58],[.97,5.93,.66],[-.76,5.37,.74],[.76,5.37,.63]] as const){
    const cut=10,base=P.length/3;
    for(let k=0;k<=cut;k++){const f=k/cut,z=(i-22+f)*POLE_GAP;for(const s of [-1,1]){P.push(POLE_X+x,y-sag*4*f*(1-f),z);D.push(0,-sag*4*(1-2*f)/POLE_GAP,1);Q.push(s);}}
    for(let k=0;k<cut;k++){const a=base+k*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const wire=new THREE.BufferGeometry();wire.setAttribute('position',new THREE.Float32BufferAttribute(P,3));wire.setAttribute('along',new THREE.Float32BufferAttribute(D,3));wire.setAttribute('side',new THREE.Float32BufferAttribute(Q,1));wire.setIndex(I);
  const lines=new THREE.Mesh(wire,new THREE.ShaderMaterial({uniforms:{...u,uPixel:{value:720}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`attribute vec3 along;attribute float side;varying vec3 vP;varying float vA;uniform float uPixel;
      void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 a=projectionMatrix*viewMatrix*w,b=projectionMatrix*viewMatrix*(w+vec4(along*.5,0.));
        float px=2./uPixel,asp=projectionMatrix[1][1]/projectionMatrix[0][0];
        vec2 d=(b.xy/max(b.w,.01)-a.xy/max(a.w,.01))*vec2(asp,1.);d=normalize(d+vec2(1e-6,0.));
        float real=.011*projectionMatrix[1][1]/max(a.w,.05),wide=max(real,px*.62);vA=clamp(real/wide*1.5,.10,1.);
        a.xy+=vec2(-d.y/asp,d.x)*side*wide*a.w;gl_Position=a;}`,
    fragmentShader:common+skyChunk+`varying vec3 vP;varying float vA;void main(){if(cameraPosition.y<${WATER.toFixed(2)}&&vP.y<${WATER.toFixed(2)})discard;
      vec3 e=cameraPosition-vP;gl_FragColor=vec4(aerial(uMid*.05+uHor*.045,-e),vA);}`}));
  lines.name='电线';lines.frustumCulled=false;lines.renderOrder=9;lines.layers.enable(SEA_LAYER);line.add(lines);scene.add(line);

  // --- rails ----------------------------------------------------------------------------
  const r=new Joinery();
  for(const s of [-1,1]){
    r.add(new THREE.BoxGeometry(.066,.03,620,1,1,40),{color:'#93877c',gloss:.9},[s*.72,WATER+.065,-292]);
    r.add(new THREE.BoxGeometry(.026,.11,620,1,1,40),{color:'#6b4733'},[s*.72,WATER,-292]);
  }
  const rails=new THREE.Mesh(r.geometry(),prop);rails.name='贴着水面的铁轨';rails.frustumCulled=false;rails.layers.enable(SEA_LAYER);scene.add(rails);
  return {prop,sky,water,line,pixel:(lines.material as THREE.ShaderMaterial).uniforms.uPixel,
    follow(eye:THREE.Vector3){water.position.x=eye.x;water.position.z=eye.z;},
    update(){line.position.z=-(u.uTravel.value%POLE_GAP);}};
}
export {CLOTH,GLOW,PRINT};
