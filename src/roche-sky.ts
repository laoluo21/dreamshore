import * as THREE from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {PLANET,SUN,expose,way,type Vec,type Loom} from './roche-plan.ts';

/** 洛希极限 · the air, the bank of cloud and the planet behind it. Colours are written down the way they print (read off the pictures) and turned back into light once. */
const AZ=[-180,-130,-90,-50,-24,-14,-4,10,40,70,110,150];
type Row=[number,...string[]];
const hex=(s:string):Vec=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)) as Vec;
/** elevation, then one colour for each azimuth above */
const AIR:Row[]=[
  [-4,'aab2b2','b0b6b4','c0c2be','c8c8c3','bfc3c4','b2bbbd','a9b2b2','a4aeae','a8b0b0','a8afb0','a8aeae','a8aeae'],
  [1.5,'aeb5b5','b4bab8','c5c7c3','cdcdc8','c7c9ca','bac2c4','b0b9b9','aab4b3','aeb6b5','aeb5b5','adb4b4','adb4b4'],
  [5,'b4bab9','bbc1be','cdcec8','d6d4cc','cfcfcf','c8c9c9','c0c3c2','bcc1c0','bbc0be','b6bbbb','b4b9b9','b5b9b9'],
  [9,'b4bbbc','bdc4c3','d0d3ce','dcdeD8','d5d9d9','ced2d3','c8cccd','c0c6c6','b6bebf','b0b9bb','aeb7ba','b0b9bb'],
  [12,'b0babd','b9c3c5','ced4d2','dbe0dc','d5dbdd','cfd5d7','c9ced1','bec6c7','b3bdbf','acb7bb','aab5ba','acb7bb'],
  [16,'aab7bd','b4c1c5','cbd4d3','dae2df','d2dddf','ccd8da','c6ced2','b8c3c7','adbabf','a6b4bb','a4b2ba','a6b4bb'],
  [22,'a2b4be','adbdc5','c7d4d6','dee6e3','c3d3dd','becfd9','b8c7d1','aebdc6','a4b5bf','9eb0bb','9caeba','9eb0bb'],
  [28,'9cb1bf','a8bbc6','c6d5d9','e8ede8','c1d6e2','bacedc','b3c3d0','a8bac6','9eb2bf','99aebc','97acbb','98adbc'],
  [34,'96adbe','a2b7c4','c2d2d8','eef0ea','bfd4e2','b0c4d3','a8bbc7','a0b5c3','98afbf','94abbc','92a9bb','93aabc'],
  [45,'8ea7bc','98afc0','b4c8d2','e0e8e6','bcd0dc','b0c7d6','a6bece','9cb5c7','92acc0','8da7bc','8aa5bb','8ba5bb'],
  [60,'86a2ba','8ca6bc','9eb6c6','c4d4da','b0c6d5','a6bed0','9eb8cb','94afc5','8aa5bd','85a1ba','839fb9','84a0b9'],
  [90,'7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6','7e9bb6']];
/** the warm layer lying on the land, up to eleven degrees */
const BAND:Row[]=[
  [0,'a8b0b0','aeb4b2','c0c2bd','c9c9c4','c6c8c9','b8c1c2','aeb7b6','a9b2b1','adb5b4','adb4b4','acb3b3','acb3b3'],
  [1.5,'aeb5b5','b4bab8','c5c7c3','cdcdc8','c8c9c9','bcc3c4','b1b9b8','acb5b3','afb6b5','aeb5b5','adb4b4','adb4b4'],
  [3,'b4b8b7','babebb','cbcbc5','d4d1ca','cccbcb','c9c8c7','c4c3bb','b8bbb8','b7bbb9','b4b9b8','b2b7b7','b3b7b7'],
  [5,'b7bab9','bec1be','d1d0c9','dad6ce','d3d1d0','cfccc9','c6c4c1','bebfbd','bcbfbd','b7bbba','b4b9b9','b5b9b9'],
  [8,'b8bcbb','c0c4c1','d6d5ce','e1ddd4','deDAd7','ded8d4','d6d2cd','cacac7','c0c3c1','b7bcbc','b4babb','b5bbbb'],
  [12,'b6bcbc','bec4c3','d4d5d0','e0ded6','dedcd9','ddd9d5','dcd8d3','cccccA','bec2c0','b4bbbc','b1b9bb','b3babb']];
/** what distance fades into, looking level */
const HAZE:[number,string][]=[[-180,'9da7aa'],[-130,'a3abac'],[-90,'aeb4b2'],[-50,'b8bbb7'],[-24,'99a7ad'],[-14,'92a3aa'],[-10,'8d9ea6'],[-4,'849699'],[0,'788a8e'],[4,'708287'],[10,'6f8083'],[18,'6f8184'],[28,'768789'],[40,'839296'],[52,'929ea1'],[70,'9ca6a9'],[110,'9ea8ab'],[150,'9da7aa']];
/** the night side as it shows through the day */
const NIGHT:[number,string][]=[[-6,'78868b'],[1,'7b888b'],[3,'7f8c8f'],[6,'7e898d'],[10,'778488'],[16,'6e7e82'],[22,'5e7277'],[26,'5f7071'],[30,'5c6f70'],[36,'60747a']];
export const AIR_TOP=94;
const light=(c:Vec):Vec=>[expose(c[0],0),expose(c[1],1),expose(c[2],2)];
const lerp=(a:Vec,b:Vec,t:number):Vec=>[0,1,2].map(i=>a[i]+(b[i]-a[i])*t) as Vec;
/** smooth in both directions; azimuth goes round */
function field(rows:Row[]){
  const cr=(a:number,b:number,c:number,d:number,t:number)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  const table=rows.map(r=>(r.slice(1) as string[]).map(hex)),els=rows.map(r=>r[0]),n=AZ.length;
  const across=(j:number,az:number):Vec=>{let i=n-1;for(let k=0;k<n;k++)if(AZ[k]<=az)i=k;const a=AZ[i],b=i+1<n?AZ[i+1]:180,t=(az-a)/(b-a),g=(k:number)=>table[j][((k%n)+n)%n];return [0,1,2].map(k=>Math.min(Math.max(cr(g(i-1)[k],g(i)[k],g(i+1)[k],g(i+2)[k],t),Math.min(g(i)[k],g(i+1)[k])),Math.max(g(i)[k],g(i+1)[k]))) as Vec;};
  return (az:number,el:number):Vec=>{const e=Math.min(Math.max(el,els[0]),els[els.length-1]);let j=0;while(j<els.length-2&&els[j+1]<e)j++;const t=(e-els[j])/(els[j+1]-els[j]),s=t*t*(3-2*t);return lerp(across(j,az),across(j+1,az),t*.6+s*.4);};
}
const along=(t:[number,string][],round:boolean)=>(v:number):Vec=>{let i=t.length-1;for(let k=0;k<t.length;k++)if(t[k][0]<=v)i=k;if(!round){if(v<=t[0][0])return hex(t[0][1]);if(i===t.length-1)return hex(t[i][1]);}const a=t[i],b=t[(i+1)%t.length],x=i+1<t.length?b[0]:180;return lerp(hex(a[1]),hex(b[1]),(v-a[0])/(x-a[0]));};
export const clearAir=field(AIR),band=field(BAND),hazeAt=along(HAZE,true),nightAt=along(NIGHT,false);
const half=(w:number,h:number,at:(x:number,y:number)=>Vec,wrap:THREE.Wrapping=THREE.RepeatWrapping)=>{const d=new Uint16Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const c=light(at((x+.5)/w,(y+.5)/h)),o=(y*w+x)*4;for(let k=0;k<3;k++)d[o+k]=THREE.DataUtils.toHalfFloat(c[k]);d[o+3]=15360;}const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.HalfFloatType);t.wrapS=wrap;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;};

/** Shared by everything that has to know what the air looks like. */
export const AIR_GLSL=/* glsl */`
uniform sampler2D uAir,uBand,uHaze;uniform vec3 uSun;
const float DEG=57.29577951;
vec2 where(vec3 d){return vec2(atan(d.x,-d.z)*DEG,asin(clamp(d.y,-1.,1.))*DEG);}
vec3 clearAir(vec2 q){return texture(uAir,vec2(q.x/360.+.5,sqrt(clamp((q.y+4.)/94.,0.,1.)))).rgb;}
/* above eleven degrees the air is clean, below lies the warm layer; its upper side is almost a line */
vec3 air(vec2 q){float edge=11.05+.22*sin(q.x*.21+1.)+.10*sin(q.x*.83)+.05*sin(q.x*2.9),k=smoothstep(edge+.42,edge-.30,q.y);return mix(clearAir(q),texture(uBand,vec2(q.x/360.+.5,(clamp(q.y,0.,12.)/12.*15.+.5)/16.)).rgb,k);}
vec3 hazeAt(float az){return texture(uHaze,vec2(az/360.+.5,.5)).rgb;}`;

export interface SkyImages{bank:THREE.Texture;dome:THREE.Texture;planet:THREE.Texture}
export function createRocheSky(phone:boolean){
  const [sx,sy,sz]=way(SUN.az,SUN.el),[px,py,pz]=way(PLANET.az,PLANET.el),sun=new THREE.Vector3(sx,sy,sz),to=new THREE.Vector3(px,py,pz);
  const z=to.clone().negate(),x=new THREE.Vector3(0,1,0).cross(z).normalize(),y=z.clone().cross(x),axis=new THREE.Vector3(-.70,.66,.22).normalize();
  const air={
    uAir:{value:half(128,96,(u,v)=>clearAir((u-.5)*360,v*v*94-4)) as THREE.Texture},uBand:{value:half(128,16,(u,v)=>band((u-.5)*360,(v*16-.5)/15*12)) as THREE.Texture},uHaze:{value:half(256,1,u=>hazeAt((u-.5)*360)) as THREE.Texture},uSun:{value:sun},
  };
  const uniforms={...air,uNight:{value:half(64,1,u=>nightAt(u*42-6),THREE.ClampToEdgeWrapping) as THREE.Texture},uBank:{value:null as THREE.Texture|null},uDome:{value:null as THREE.Texture|null},uPlanet:{value:null as THREE.Texture|null},
    uPX:{value:x},uPY:{value:y},uPZ:{value:z},uAxis:{value:axis},uTurn:{value:0},uDrift:{value:0},uLoom:{value:new THREE.Vector2(0,1)},uSunOn:{value:1},uSoftSky:{value:0},uTime:{value:0}};
  const body=/* glsl */`
${AIR_GLSL}
uniform sampler2D uNight,uBank,uDome,uPlanet;uniform vec3 uPX,uPY,uPZ,uAxis;uniform vec2 uLoom;uniform float uTurn,uDrift,uSunOn,uSoftSky;
vec3 turn(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
vec3 sky(vec3 d){
  vec2 q=where(d);vec3 c=air(q);float s=max(dot(d,uSun),0.);
  c+=vec3(1.,.93,.80)*(pow(s,9.)*.10+pow(s,60.)*.34+pow(s,900.)*2.2)*(.4+.6*uSunOn);
  /* ---- the planet: sphere of radius R at distance one */
  const float R=${Math.sin(PLANET.radius*Math.PI/180).toFixed(6)},LIMB=${PLANET.radius.toFixed(3)};
  float b=-dot(d,uPZ),off=acos(clamp(b,-1.,1.))*DEG;
  if(off<LIMB+7.){
    float disc=max(b*b-1.+R*R,0.);vec3 h=(d*(b-sqrt(disc))+uPZ)/R;vec3 n=normalize(vec3(dot(h,uPX),dot(h,uPY),dot(h,uPZ)));
    vec3 sl=vec3(dot(uSun,uPX),dot(uSun,uPY),dot(uSun,uPZ)),m=turn(n,uAxis,uTurn);float a=acos(clamp(m.z,-1.,1.));vec2 uv=normalize(m.xy+1e-6)*a*DEG/78.*.5+.5;
    float e=.006+uSoftSky*.05;vec3 alb=textureLod(uPlanet,uv,0.).rgb;alb=mix(alb,texture(uPlanet,uv).rgb,.65);
    float mu=dot(n,sl),day=smoothstep(-.10,.42,mu)*(.35+.65*clamp(mu,0.,1.)),far=smoothstep(3.,24.,q.y);
    vec3 night=texture(uNight,vec2((q.y+6.)/42.,.5)).rgb,tone=alb/(.07+.55*max(alb.g,.02));
    float lum=dot(alb,vec3(.25,.65,.10));alb=mix(vec3(lum),alb,.74);
    vec3 p=night*(1.+clamp(lum-.105,-.08,.10)*(.7+1.7*far))*mix(vec3(1.),clamp(tone/1.05,.6,1.5),.26*far+.05);
    p+=alb*vec3(1.22,.98,.76)*day*(.40+1.30*far)*mix(.55,1.,smoothstep(10.,24.,q.y));
    /* its own air: a pale rim where the light comes from, thinning inwards */
    float inside=LIMB-off,lit=smoothstep(-.35,.75,dot(normalize(n.xy+1e-5),normalize(sl.xy)));
    p=mix(p,c*vec3(1.09,.975,.855),lit*.47*exp(-max(inside,0.)/5.6));p=mix(p,c*vec3(1.,1.02,1.02),lit*.95*exp(-max(inside,0.)/.30));p=mix(p,night*1.12,(1.-lit)*.5*exp(-max(inside,0.)/1.6));
    p+=vec3(.90,1.,1.)*lit*.095*smoothstep(1.5,6.,q.y)*exp(-pow((inside-.12)/.13,2.));/* low down the haze eats its edge */float low=smoothstep(5.5,.5,q.y),cover=smoothstep(-mix(.085,1.9,low),mix(.075,1.7,low),inside);p*=mix(.94,1.,smoothstep(4.,17.,q.y));
    vec3 glow=vec3(.80,.94,1.)*lit*exp(min(inside,0.)/1.5)*.075*smoothstep(.5,6.,q.y);c=mix(c+glow*step(inside,.2),p,cover*mix(.90,1.,smoothstep(0.,6.,q.y)));
  }
  /* ---- clouds: how much sun, how much sky, how much cloud; they stand up a little as one comes down the road */
  q=vec2(q.x-uLoom.x,q.y*uLoom.y);
  vec4 k=texture(uDome,vec2(fract((q.x+uDrift)/360.+1.),pow(clamp(q.y/72.,0.,1.),.625)));k*=smoothstep(.2,2.,q.y);
  vec2 w=vec2((q.x+uDrift+30.)/96.,q.y/16.);if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){vec4 t=textureLod(uBank,w,uSoftSky*4.);t=mix(t,texture(uBank,w),.5);k=t+k*(1.-t.a);}
  /* tones measured off the picture: five to one between the bright shoulder and the dark belly, blue below, cream above, and a flush of warmth where it hangs low */
  float ka=max(k.a,.001),L=k.r*k.r/ka,A=k.g*k.g/ka,e=.035+.09*A+mix(1.50,2.25,smoothstep(7.5,10.5,q.y))*pow(L,.62);
  float warm=smoothstep(8.6,5.2,q.y)*(.45+.55*sin(q.x*.9+2.*sin(q.y*.8)+1.3));vec3 tint=mix(vec3(.83,1.,1.16),mix(vec3(1.02,1.,.915),vec3(1.10,1.,.84),clamp(warm,0.,1.)),smoothstep(.12,.70,e));
  float here=smoothstep(-26.,-21.,q.x)*smoothstep(16.,11.,q.x),veil=max(.60*smoothstep(8.4,3.4,q.y)*mix(1.,.80,smoothstep(-6.,3.,q.x)),here*.97*smoothstep(6.3+.35*sin(q.x*1.7),4.5,q.y));
  c=mix(c,ka*e*tint+c*(1.-k.a),1.-veil);
  return c;
}`;
  const material=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,depthWrite:false,side:THREE.BackSide,vertexShader:'out vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader:`precision highp float;in vec3 vDir;layout(location=0) out vec4 o;${body}
    void main(){vec3 d=normalize(vDir);vec3 c=sky(d);float s=dot(d,uSun);c+=vec3(1.,.95,.86)*smoothstep(.999985,.999992,s)*90.*uSunOn;o=vec4(c,0.);}`});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,32),material);mesh.name='roche-sky';mesh.frustumCulled=false;mesh.renderOrder=20;
  // ------------------------------------------------------------ a small picture of the whole sky, for everything that shines
  const quad=new FullScreenQuad(),targets:THREE.WebGLRenderTarget[]=[];let images:SkyImages|undefined;
  const env=new THREE.WebGLRenderTarget(phone?256:512,phone?128:256,{type:THREE.HalfFloatType,depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});env.texture.wrapS=THREE.RepeatWrapping;
  const round=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...uniforms,uSoftSky:{value:1}},depthTest:false,depthWrite:false,vertexShader:'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;in vec2 vUv;layout(location=0) out vec4 o;${body}
    void main(){float a=(vUv.x-.5)*6.2831853,e=(vUv.y-.5)*3.14159265;vec3 d=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e));vec2 q=where(d);o=vec4(min(q.y<-.6?hazeAt(q.x)*.8:sky(d),vec3(12.)),1.);}`});
  return {
    air,uniforms,mesh,env,sun,
    setImages(v:SkyImages){images=v;},
    /** where the planet and the clouds are for somebody at this place of the road: see loomAt */
    loom(v:Loom){to.set(...way(PLANET.az+v.az,PLANET.el+v.el));z.copy(to).negate();x.set(0,1,0).cross(z).normalize();y.copy(z).cross(x);uniforms.uLoom.value.set(v.cloud,1/(1-v.low));},
    /** unfold the packed clouds; draw the small sky */
    prepare(renderer:THREE.WebGLRenderer){
      if(images){
        const unfold=(t:THREE.Texture,wrap:boolean)=>{const im=t.image as {width:number;height:number},r=new THREE.WebGLRenderTarget(im.width,Math.round(im.height/3),{depthBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});r.texture.anisotropy=Math.min(phone?2:8,renderer.capabilities.getMaxAnisotropy());if(wrap)r.texture.wrapS=THREE.RepeatWrapping;targets.push(r);
          const m=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{map:{value:t}},depthTest:false,depthWrite:false,vertexShader:'out vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;in vec2 vUv;layout(location=0) out vec4 o;uniform sampler2D map;void main(){float y=clamp(vUv.y,.002,.998);o=vec4(texture(map,vec2(vUv.x,(2.+y)/3.)).r,texture(map,vec2(vUv.x,(1.+y)/3.)).r,0.,texture(map,vec2(vUv.x,y/3.)).r);}'});
          quad.material=m;renderer.setRenderTarget(r);quad.render(renderer);m.dispose();t.dispose();return r.texture;};
        uniforms.uBank.value=unfold(images.bank,false);uniforms.uDome.value=unfold(images.dome,true);images.planet.anisotropy=Math.min(phone?2:8,renderer.capabilities.getMaxAnisotropy());uniforms.uPlanet.value=images.planet;images=undefined;
      }
      quad.material=round;renderer.setRenderTarget(env);quad.render(renderer);
    },
    update(time:number){uniforms.uTime.value=time;uniforms.uTurn.value=-.115*Math.sin(time/1900);uniforms.uDrift.value=3.2*Math.sin(time/520);},
    dispose(){for(const t of targets)t.dispose();env.dispose();material.dispose();round.dispose();mesh.geometry.dispose();quad.dispose();for(const u of [air.uAir,air.uBand,air.uHaze,uniforms.uNight])u.value.dispose();uniforms.uPlanet.value?.dispose();if(images)for(const t of Object.values(images))t.dispose();},
  };
}
export type RocheSky=ReturnType<typeof createRocheSky>;
