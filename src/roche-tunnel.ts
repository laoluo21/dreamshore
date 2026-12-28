import * as THREE from 'three';
import {Kit,LAMP,PAINT,SIGN,STEEL,STONE,type P3} from './roche-kit.ts';
import {NEAR_GLSL,type RocheLight} from './roche-light.ts';
import {SIGNS} from './roche-signs.ts';
import {SHIFT,TUNNEL,roadAt} from './roche-plan.ts';

/** 洛希极限 · 望海隧道. One tunnel with two mouths: whoever drives in below comes out above. It is built straight, then bent along the road; its light is worked out by hand, lamp by lamp. */
export const HALF=(TUNNEL.to-TUNNEL.b);/* from the middle to either mouth */
/** the opening: side walls to `spring`, a round vault over them */
export const BORE={side:4.25,spring:2.5,walk:3.55,step:.17};
export const LAMPS={every:8,first:-52,count:14,y:6.28};
/** the middle of the road at σ metres from the middle of the hill, in the coordinates of the lower mouth */
export function tunnelAt(o:number){const lower=o<=0,p=roadAt(lower?TUNNEL.to+o:TUNNEL.from+o);return lower?{x:p.x,y:p.y,z:p.z,heading:p.heading}:{x:p.x-SHIFT[0],y:p.y-SHIFT[1],z:p.z-SHIFT[2],heading:p.heading};}
/** σ and u of a place on the road inside, from its station */
export const depthAt=(s:number)=>s>(TUNNEL.a+TUNNEL.b)/2?s-TUNNEL.to:s-TUNNEL.from;
const TILE=3,TAR=11;
/** the light inside, in the tunnel's own straight space: x = u, y = height, z = σ */
export const CAVE_GLSL=/* glsl */`
const vec3 SODIUM=vec3(1.,.50,.13);
float lampOn(float k){return k<0.||k>${(LAMPS.count-1).toFixed(1)}?0.:k==4.?0.:k==9.?.55+.45*step(.12,fract(sin(floor(uTime*9.)*12.99)*43758.5)*step(.86,sin(uTime*.7)*.5+.5)+step(sin(uTime*.7)*.5+.5,.86)):1.;}
/* daylight through the two mouths, as much of them as one can see from here */
vec3 mouth(vec3 p,vec3 n){vec3 e=vec3(0.);for(float g=-1.;g<2.;g+=2.){float d=max(${HALF.toFixed(1)}-g*p.z,.02);vec3 to=normalize(vec3(-p.x*.6,2.4-p.y,g*d));float open=1.-d/sqrt(d*d+17.);e+=mix(vec3(.40,.44,.47),vec3(.52,.50,.46),step(g,0.))*open*(.30+.95*max(dot(n,to),0.));}return e;}
vec3 lamps(vec3 p,vec3 n,vec3 v,float rough,out vec3 spec){vec3 e=vec3(0.);spec=vec3(0.);float k0=floor((p.z-(${LAMPS.first.toFixed(1)}))/${LAMPS.every.toFixed(1)}+.5);for(float i=-2.;i<3.;i++){float k=k0+i,on=lampOn(k);if(on<=0.)continue;vec3 l=vec3(0.,${LAMPS.y.toFixed(2)},${LAMPS.first.toFixed(1)}+k*${LAMPS.every.toFixed(1)})-p;float d2=dot(l,l);l/=sqrt(d2);float f=on*max(l.y*.72+.34,.10)/(d2+.6);e+=SODIUM*f*max(dot(n,l),0.)*5.2;vec3 h=normalize(l-v);float a=rough*rough,nh=max(dot(n,h),0.),q=nh*nh*(a*a-1.)+1.;spec+=SODIUM*f*max(dot(n,l),0.)*min(a*a/(3.1416*q*q),30.)*.9;}return e+SODIUM*(.075+.055*max(-n.y,0.));}`;

export function createTunnel(light:RocheLight,signs:THREE.IUniform<THREE.Texture|null>,phone:boolean){
  const kit=new Kit(),L=HALF+.35,z=(o:number)=>-o;/* the kit's −z runs with the road */
  const rows=(points:readonly (readonly [number,number])[],from=-L,to=L,step=2)=>{const n=Math.ceil((to-from)/step),r:P3[][]=[];for(let i=0;i<=n;i++)r.push(points.map(([u,v])=>[u,v,z(from+(to-from)*i/n)]));return r;};
  // the road, two gutters, two narrow walks
  kit.coat({c:[.05,.045,.04],kind:TAR,rough:.72});kit.sheet(rows([[-2.80,0],[0,0],[2.80,0]]),true,undefined,undefined);
  kit.coat({c:[.115,.098,.080],kind:STONE,rough:.9});for(const g of [-1,1]){const p=[[2.80,.0],[BORE.walk,.015]].map(q=>[q[0]*g,q[1]] as const),w=[[BORE.walk,.015],[BORE.walk,BORE.step]].map(q=>[q[0]*g,q[1]] as const),t=[[BORE.walk,BORE.step],[BORE.side+.02,BORE.step]].map(q=>[q[0]*g,q[1]] as const);for(const q of [p,w,t])kit.sheet(rows(q),g>0);}
  // tiled sides, then the vault; both end behind the stone ring of the mouths
  const M=HALF-.45;
  kit.coat({c:[.36,.345,.295],kind:TILE,rough:.24});for(const g of [-1,1])kit.sheet(rows([[BORE.side*g,BORE.step],[BORE.side*g,1.2],[BORE.side*g,BORE.spring]],-M,M),g>0);
  kit.coat({c:[.120,.108,.094],kind:STONE,rough:.95});{const p:[number,number][]=[];for(let i=0;i<=20;i++){const a=i/20*Math.PI;p.push([-Math.cos(a)*BORE.side,BORE.spring+Math.sin(a)*BORE.side]);}/* in the same lengths as the tiles below it, or daylight shows in the joint */kit.sheet(rows(p,-M,M),false);}
  // a cable tray on one side, a pipe on the other, brackets every four metres
  kit.coat({c:[.14,.13,.12],kind:STEEL,rough:.7,metal:.5});const along=(u:number,y:number):P3[]=>[[u*1.05,y,z(-M+.18)],...rows([[0,0]],-M+.42,M-.42,3).map(r=>[u,y,r[0][2]] as P3),[u*1.05,y,z(M-.18)]];for(const y of [2.86,2.93])kit.tube(along(4.12,y),.022,6);kit.tube(along(-4.08,2.92),.062,8);
  for(let o=-56;o<=56;o+=4){kit.box(4.04,2.78,z(o)-.03,4.24,2.81,z(o)+.03);kit.box(-4.24,2.80,z(o)-.03,-4.0,2.83,z(o)+.03);}
  // lamps under the crown
  for(let k=0;k<LAMPS.count;k++){const o=LAMPS.first+k*LAMPS.every;kit.coat({c:[.11,.10,.09],kind:PAINT,rough:.7});kit.box(-.24,LAMPS.y+.06,z(o)-.42,.24,LAMPS.y+.20,z(o)+.42,.03);kit.box(-.02,LAMPS.y+.2,z(o)-.30,.02,6.75,z(o)-.26);kit.box(-.02,LAMPS.y+.2,z(o)+.26,.02,6.75,z(o)+.30);kit.coat({c:[1,.62,.22],kind:LAMP,glow:k===4?-.97:3.4});kit.shade(k);kit.box(-.19,LAMPS.y+.03,z(o)-.37,.19,LAMPS.y+.058,z(o)+.37);}
  const sign=(name:keyof typeof SIGNS,at:(u:number,v:number)=>P3,glow:number)=>{const [a,b,c,d]=SIGNS[name],P=at;kit.coat({c:[1,1,1],kind:SIGN,rough:.6,glow});kit.quad(P(0,0),P(1,0),P(1,1),P(0,1),[a,b,c,d]);};
  // the running man, the telephone in the very middle of the hill
  for(const o of [-29,0,29])for(const g of [-1,1]){const [, , , ,w,h]=SIGNS.way,y=1.55,x=(BORE.side-.05)*g;kit.coat({c:[.12,.13,.12],kind:PAINT});kit.box(g>0?x:x-.001,y-.03,z(o)-w/2-.03,g>0?BORE.side:-BORE.side+.05,y+h+.03,z(o)+w/2+.03);sign('way',(u,v)=>[x-.006*g,y+v*h,z(o)+(g>0?1:-1)*(u-.5)*-w*-1],1.1);}
  {const [, , , ,w,h]=SIGNS.sos,o=4.2,x=BORE.side;kit.coat({c:[.30,.13,.03],kind:PAINT,rough:.6});kit.box(x-.26,.95,z(o)-.30,x,2.05,z(o)+.30,.02);kit.coat({c:[.02,.02,.02],kind:PAINT});kit.box(x-.268,1.18,z(o)-.20,x-.255,1.86,z(o)+.20);kit.coat({c:[.25,.05,.03],kind:PAINT,rough:.4});kit.box(x-.34,1.30,z(o)-.05,x-.268,1.62,z(o)+.05,.02);sign('sos',(u,v)=>[x-.05,2.16+v*h,z(o)+(u-.5)*w],1.0);}
  // bend it all along the road, and keep where it was before
  const g=kit.geometry(),p=g.getAttribute('position') as THREE.BufferAttribute,n=g.getAttribute('normal') as THREE.BufferAttribute,own=new Float32Array(p.count*3),turned=new Float32Array(p.count*3),head=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getY(i),o=-p.getZ(i),r=tunnelAt(o),c=Math.cos(r.heading),s=Math.sin(r.heading),nx=n.getX(i),nz=n.getZ(i);own.set([u,v,o],i*3);turned.set([nx,n.getY(i),-nz],i*3);head.set([c,s],i*2);p.setXYZ(i,r.x+c*u,r.y+v,r.z+s*u);n.setXYZ(i,c*nx-s*nz,n.getY(i),s*nx+c*nz);}
  g.setAttribute('aOwn',new THREE.BufferAttribute(own,3));g.setAttribute('aTurn',new THREE.BufferAttribute(turned,3));g.setAttribute('aHead',new THREE.BufferAttribute(head,2));g.computeBoundingSphere();
  const material=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...light.uniforms,uSigns:signs},vertexShader:/* glsl */`in vec4 aCol,aMat;in vec3 aOwn,aTurn;in vec2 aHead;out vec3 vW,vN,vO,vT;out vec2 vUv,vH;out vec4 vC;flat out vec4 vM;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normal;vO=aOwn;vT=aTurn;vH=aHead;vUv=uv;vC=aCol;vM=aMat;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:NEAR_GLSL+CAVE_GLSL+/* glsl */`
in vec3 vW,vN,vO,vT;in vec2 vUv,vH;in vec4 vC;flat in vec4 vM;layout(location=0) out vec4 o;uniform sampler2D uSigns;
void main(){
  vec3 wv=vW-cameraPosition,n=normalize(vT);float D=length(wv);wv/=D;if(!gl_FrontFacing)n=-n;int k=int(vM.x+.5);vec3 c=vC.rgb;float rough=vM.y,near=smoothstep(22.,4.,D);
  /* the look along, turned into the straight space */
  vec3 v=normalize(vec3(dot(wv.xz,vH),wv.y,dot(wv.xz,vec2(vH.y,-vH.x))));float soot=smoothstep(1.4,6.4,vO.y);
  if(k==3){/* tiles, ten by twenty, laid in courses; some have fallen */vec2 p=vec2(vO.z,vO.y)/vec2(.20,.10);p.x+=.5*mod(floor(p.y),2.);vec2 i=floor(p),e=abs(fract(p)-.5);vec2 q0=vec2(vO.z/.20,vO.y/.10),fw=fwidth(q0);float jx=smoothstep(.478-fw.x*.8,.49+fw.x*.3,e.x)*smoothstep(.7,.15,fw.x),jy=smoothstep(.455-fw.y*.8,.48+fw.y*.3,e.y)*smoothstep(.7,.15,fw.y),joint=max(jx,jy);float r=hash(i+3.);c*=1.+(.22*r-.11)*smoothstep(1.2,.3,max(fw.x,fw.y));if(vO.y>2.08&&vO.y<2.28)c=vec3(.045,.135,.105)*(.8+.4*r);float gone=step(.992,hash(floor(i/vec2(2.,3.))+7.))*step(.3,r);c=mix(c,vec3(.12,.105,.085)*(.6+.7*grain(vO.zy).g),max(joint*.75,gone));rough=mix(rough,.9,max(joint,gone));float dirt=smoothstep(1.3,.1,vO.y)*.55+.30*smoothstep(.42,.72,puff(vec2(vO.z*.7,vO.y*.28)));c*=1.-.62*dirt;rough=mix(rough,.62,dirt);n.x+=(r-.5)*.030;n=normalize(n);
  }else if(k==11){vec4 g=grain(vec2(vO.x,vO.z));c*=.55+.95*g.r;float m=smoothstep(.062+.01,.050,abs(vO.x-.06))*step(abs(fract((vO.z)/3.2+.5)-.5)*3.2,.62)+smoothstep(.072,.052,abs(abs(vO.x)-2.55));c=mix(c,vec3(.36,.34,.30),clamp(m,0.,1.)*.75);float wet=smoothstep(.62,.74,puff(vec2(vO.x*.7,vO.z*.16)+3.));rough=mix(rough,.16,wet*.85);c*=1.-.45*wet;
  }else if(k==1){vec4 g=grain(vUv*.8);c*=.6+.8*g.g;c*=mix(1.,.34,soot);float drip=smoothstep(.62,.80,puff(vec2(vO.z*.9,vO.y*.10+vO.x*.1)));c=mix(c,vec3(.20,.17,.13),drip*.35);float seam=smoothstep(.03,.008,abs(fract(vO.z/8.+.5)-.5)*8.);c*=1.-.6*seam;
  }else if(k==5){c=texture(uSigns,vUv).rgb;rough=.5;}else if(k==2)c*=.7+.5*grain(vUv).g;
  if(k==4){float on=vC.a>90.?1.:lampOn(floor(vC.a+.5));o=vec4(c*(.02+on*vM.w*1.4),1.);return;}
  vec3 spec;vec3 e=lamps(vO,n,v,max(rough,.12),spec)+mouth(vO,n);
  /* the sun reaches a few steps in */
  float sun=sunAt(vW,normalize(vN))*smoothstep(${(HALF-26).toFixed(1)},${(HALF-14).toFixed(1)},abs(vO.z));vec3 l=c*(e+SUN_C*max(dot(normalize(vN),uSun),0.)*sun);
  /* wet floor and tiles carry the two bright mouths a long way */
  float gl=pow(1.-max(-dot(v,n),0.),4.)*(1.-rough);vec3 r=reflect(v,n);for(float g=-1.;g<2.;g+=2.){float d=${HALF.toFixed(1)}-g*vO.z;vec2 h=vO.xy+r.xy*d/max(r.z*g,.02);float in_=step(.02,r.z*g)*smoothstep(4.6+rough*3.,3.6,abs(h.x))*smoothstep(6.9+rough*3.,5.,abs(h.y));l+=vec3(.62,.66,.68)*in_*(.045+.9*gl)*(1.-rough);}
  l+=spec*(1.-rough)*.35+c*vM.w*(k==5?1.4:0.);
  o=vec4(l+vec3(.030,.017,.007)*(1.-exp(-D/60.)),1.);}`});
  const lower=new THREE.Mesh(g,material),upper=new THREE.Mesh(g,material);upper.position.set(...SHIFT);for(const m of [lower,upper]){m.name='roche-tunnel';}
  const group=new THREE.Group();group.name='roche-tunnels';group.add(lower,upper);void phone;
  return {group,near:[group] as THREE.Object3D[],/** only draw a tube when somebody can look into it */update(eye:THREE.Vector3){for(const m of [lower,upper]){const c=g.boundingSphere!.center;m.visible=Math.hypot(eye.x-c.x-m.position.x,eye.z-c.z-m.position.z)<230;}},dispose(){g.dispose();material.dispose();}};
}
export type RocheTunnel=ReturnType<typeof createTunnel>;
