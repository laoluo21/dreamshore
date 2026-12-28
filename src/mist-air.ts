import * as THREE from 'three';
import type {Emission} from './mist-works.ts';
import {road,shotPoint,seed,smooth,type XYZ} from './mist-plan.ts';
import {AIR,type Weather} from './mist-light.ts';

function overcast(root:THREE.Object3D,w:Weather){
  const m=new THREE.ShaderMaterial({
    uniforms:w.u,depthWrite:false,side:THREE.BackSide,toneMapped:false,
    vertexShader:`
      varying vec3 vDir;
      void main(){
        vDir=position;
        vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
        gl_Position=p.xyww;
      }`,
    fragmentShader:AIR+`
      varying vec3 vDir;
      void main(){
        vec3 d=normalize(vDir);
        float y=max(0.,d.y),slant=smoothstep(.01,.63,y);
        vec2 q=d.xz/(.46+y)*.217;
        vec2 sweep=vec2(.0017,.00073)*uTime;
        vec4 a=texture2D(uFlow,q+sweep);
        vec4 b=texture2D(uFlow,q*2.34+sweep*.66+.074*a.gr);
        vec4 c=texture2D(uFlow,q*5.14+sweep*1.7+b.rg*.04);
        float curl=a.r*.45+b.r*.27+c.g*.17+texture2D(uFlow,q*13.4+c.rg*.03+sweep*2.).r*.11;
        vec3 low=vec3(.867,.832,.792);
        vec3 high=vec3(.41,.399,.382);
        vec3 col=mix(low,high,smoothstep(.268,.689,y));
        col+=vec3(.97,.99,1.)*(curl-.50)*(.13+.6*slant);
        col+=vec3(.046,.034,.024)*pow(max(0.,dot(d,normalize(vec3(.51,.44,-.88)))),6.);
        col-=vec3(.19,.171,.15)*smoothstep(.23,.85,-d.y);
        gl_FragColor=vec4(mix(col,vec3(.809,.785,.755),min(1.,uHaze*4.)),1.);
      }`,
  });
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1000,36,20),m);
  sky.name='Low cloud deck · rain easing at 06:19';sky.frustumCulled=false;sky.renderOrder=8;root.add(sky);
}

type Puff={base:XYZ;span:XYZ;style:[number,number,number,number];life:[number,number,number,number]};
export function buildAir(parent:THREE.Object3D,w:Weather,emitters:Emission[],mobile:boolean){
  overcast(parent,w);
  const rnd=seed(730291),puffs:Puff[]=[];
  function jet(e:Emission){
    const {p,width,rise,drift,dark}=e,n=Math.max(Math.ceil(rise/width*3.1),mobile?Math.ceil(e.count*.92):e.count);
    for(let j=0;j<n;j++){
      const speed=Math.max(.017,Math.min(.22,3.7/rise));
      puffs.push({base:p,span:[drift,rise,(rnd()-.5)*width*1.9],
        style:[width*(1.06+.37*rnd()),.90+.24*rnd(),dark,.63+.20*rnd()],
        life:[j/n,speed,rnd()*100,Math.floor(rnd()*4)]});
    }
  }
  for(const e of emitters){if(e.p[0]>20&&e.p[0]<50&&e.p[2]>-260&&e.p[2]<-190)continue;jet(e);}
  // These two plumes are *behind* the near stills at right. At the crest
  // the player walks through the smaller lower bank, under the sunlit one.
  function bank(px:number,py:number,d:number,width:number,height:number,opacity:number,dark=.02){
    const size=width*d/1650;
    puffs.push({base:shotPoint(px,py,d),span:[size*.045,size*.075,size*.02],
      style:[size,height/width,dark,opacity],life:[rnd(),0,rnd()*100,Math.floor(rnd()*4)]});
  }
  for(const [x,y,d,dx,dy,o] of [
    [792,780,365,691,561,.98],[918,574,366,413,353,.92],[775,677,350,385,379,.95],
    [967,721,329,542,552,.99],[711,719,325,460,376,.96],[559,777,322,321,290,.94],
    [605,682,315,243,216,.87],[767,542,312,181,187,.82],[933,455,325,272,240,.58],
    [865,632,293,296,301,.94],[675,838,307,416,376,.88],[542,907,291,382,224,.81],
    [120,956,286,399,332,.95],[253,917,301,308,235,.95],[351,909,274,239,222,.96],
    [386,959,260,344,231,.87],[96,862,248,188,191,.78],[223,935,250,308,238,.96],
    [147,951,218,265,261,.88],[311,950,231,219,145,.77],[443,910,244,243,164,.73],
    [303,941,157,298,220,.93],[209,951,176,298,262,.91],[390,923,178,290,206,.98],
    [222,987,187,247,169,.96],[88,967,203,201,215,.67],[574,934,284,286,190,.57],
    [-301,960,347,700,336,.71],[-607,822,374,652,469,.76],[1180,912,375,759,406,.71],
  ])bank(x,y,d,dx,dy,o);
  bank(175,69,766,471,415,.72,.91);
  bank(304,184,721,258,239,.52,.48);
  bank(61,57,672,332,345,.46,.74);
  for(let i=0;i<22;i++){
    const a=i/22*Math.PI*2,d=225+376*rnd();
    puffs.push({base:[Math.sin(a)*d,5+rnd()*28,Math.cos(a)*d],span:[8,9,2],
      style:[126+rnd()*115,.5+rnd()*.36,.13,.50+rnd()*.25],life:[rnd(),0,rnd()*100,Math.floor(rnd()*4)]});
  }
  for(const [s,side] of [[202,-1],[215,1],[238,-1]]){
    jet({p:road(s,side*6.7,-5.2),width:4.7,rise:29,drift:-side*19,dark:.035,count:13});
  }
  jet({p:[29,1.4,-207],width:2.8,rise:25,drift:-7.4,dark:.1,count:9});
  jet({p:[-21,7,-172],width:2.8,rise:24,drift:-13,dark:.08,count:8});

  // Smaller turbulent lobes break up the shoulders of the far bank.
  for(const [x,y,d,width,height,opacity,dark] of [
    [674,599,316,258,145,.70,.13],[752,505,314,134,111,.81,.07],
    [599,650,296,142,113,.77,.12],[585,641,310,131,97,.61,.08],
    [539,678,287,114,132,.78,.11],[520,758,302,104,88,.8,.06],
    [459,843,240,133,114,.83,.064],[436,894,213,191,143,.8,.06],
    [355,833,229,122,128,.77,.153],[275,862,236,92,107,.93,.18],
    [147,798,217,133,111,.88,.15],[191,824,218,108,116,.88,.14],
    [640,771,286,200,150,.61,.136],[834,694,291,284,246,.58,.163],
    [847,536,333,152,207,.82,.20],[809,601,312,94,90,.85,.16],
    [637,594,319,98,103,.77,.056],[674,545,323,69,84,.47,.15],
    [552,673,282,107,94,.73,.134],[250,948,164,190,161,.86,.142],
    [264,163,721,141,112,.43,.59],[258,187,727,190,173,.46,.58],
    [153,126,719,213,279,.88,.92],[114,30,677,244,276,.85,.89],
  ])bank(x,y,d,width,height,opacity,dark);
  bank(387,875,163,271,198,.95,.12);
  bank(308,891,152,252,144,.87,.14);
  bank(142,311,748,292,157,.29,.15);
  bank(91,350,741,204,81,.27,.07);
  bank(184,243,733,231,146,.32,.20);
  const material=new THREE.ShaderMaterial({
    uniforms:w.u,toneMapped:false,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float uTime;
      attribute vec3 origin,travel;
      attribute vec4 style,life;
      varying vec2 vUV;
      varying vec4 vStyle;
      varying float vDist,vRadius,vTwist;
      void main(){
        float t=life.y*uTime+life.x,age=fract(t),seed=life.z;
        float slow=seed+uTime*(.107+.031*sin(seed));
        vec3 p;float size,alpha;
        if(life.y>0.){
          p=origin+travel*vec3(pow(age,1.38),age,age*age);
          float gust=sin(3.95*age-uTime*.34+origin.z*.36);
          p.x+=style.x*((.06+.49*age)*sin(seed+age*7.+uTime*.18)+gust*age*.88);
          p.z+=.38*style.x*sin(9.*age+origin.x*.71+uTime*.27)*age;
          size=style.x*(.83+2.83*age+age*1.25*sin(seed+uTime*.19));
          alpha=style.w*smoothstep(0.,.016,age)*smoothstep(1.,.64,age);
        }else{
          p=origin+travel*vec3(sin(slow),cos(slow*.84),sin(slow*.59));
          size=style.x*(1.+.068*sin(slow*1.56));alpha=style.w;
        }
        vec4 v=viewMatrix*vec4(p,1.);
        vDist=-v.z;vRadius=size*.39;
        alpha*=smoothstep(.07,.83,vDist/max(size,.1));
        v.xy+=position.xy*vec2(size,size*style.y);
        vUV=uv;vStyle=vec4(style.z,alpha,seed,life.w);
        vTwist=sin(seed*11.4+uTime*.048)*(life.y>.0?.92:.26);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:AIR+`
      uniform sampler2D uSteam,uOpaque;uniform vec4 uClip;
      varying vec2 vUV;
      varying vec4 vStyle;
      varying float vDist,vRadius,vTwist;
      void main(){
        float a0=cos(vTwist),a1=sin(vTwist);
        vec2 p=mat2(a0,-a1,a1,a0)*(vUV-.5)+.5;
        vec2 q=p*.46+vStyle.z+vec2(-.012,.017)*uTime;
        vec2 t=texture2D(uFlow,q).rg-.5;
        vec2 w=texture2D(uFlow,q*2.99+t*.14+uTime*.0041).rg-.5;
        vec2 detail=texture2D(uFlow,q*8.01+w*.17-uTime*.007).rg-.5;
        p+=.176*t+.084*w+.034*detail;
        vec2 cell=vec2(mod(vStyle.w,2.),floor(vStyle.w*.5));
        vec4 a=texture2D(uSteam,(clamp(p,.003,.997)+cell)*.5);
        float d=smoothstep(.5,.365,length(vUV-.5));
        float alpha=a.a*vStyle.y*d*smoothstep(.12,.52,a.a+.27+.53*detail.y);
        if(uMirror<.5){
          float z=texture2D(uOpaque,gl_FragCoord.xy*uClip.xy).r;
          float sceneDepth=uClip.z*uClip.w/(uClip.w-z*(uClip.w-uClip.z));
          float overlap=(sceneDepth-vDist)/max(.03,vRadius);
          alpha*=smoothstep(-.48,.63,overlap);
        }
        if(alpha<.002)discard;
        float l=a.r+.162*t.x+.079*w.y+.033*detail.x;
        vec3 steam=vec3(1.,.966,.922)*(.288+.604*l);
        vec3 ash=vec3(.97,.96,.95)*(.201+.438*l);
        vec3 c=mix(steam,ash,vStyle.x);
        c=mix(c,vec3(.78,.759,.732),min(.68,.041*uHaze*vDist));
        gl_FragColor=vec4(c,alpha);
      }`,
  });
  // Sort individually on the CPU, draw the entire moving steam field in one call.
  const base=new THREE.PlaneGeometry(),g=new THREE.InstancedBufferGeometry();
  g.setIndex(base.index);g.setAttribute('position',base.getAttribute('position'));g.setAttribute('uv',base.getAttribute('uv'));
  const buf=(id:string,n:number)=>{const a=new THREE.InstancedBufferAttribute(new Float32Array(n*puffs.length),n).setUsage(THREE.DynamicDrawUsage);g.setAttribute(id,a);return a;};
  const orig=buf('origin',3),move=buf('travel',3),style=buf('style',4),life=buf('life',4);
  g.instanceCount=puffs.length;
  const mesh=new THREE.Mesh(g,material);mesh.name='Vent steam · four light-transport volumes';mesh.frustumCulled=false;mesh.renderOrder=9;mesh.layers.set(7);parent.add(mesh);
  const sorted=puffs.map(p=>({p,d:0})),forward=new THREE.Vector3();
  function update(camera:THREE.PerspectiveCamera){
    camera.getWorldDirection(forward);
    const t=w.u.uTime.value;
    for(const v of sorted){
      const {base,span,life}=v.p,age=life[1]?(life[0]+life[1]*t)%1:0;
      v.d=(base[0]+span[0]*age-camera.position.x)*forward.x+(base[1]+span[1]*age-camera.position.y)*forward.y+(base[2]+span[2]*age*age-camera.position.z)*forward.z;
    }
    sorted.sort((a,b)=>b.d-a.d);
    let n=0;
    for(const {p,d} of sorted){
      if(d<.001)continue;
      orig.setXYZ(n,...p.base);move.setXYZ(n,...p.span);style.setXYZW(n,...p.style);life.setXYZW(n,...p.life);n++;
    }
    g.instanceCount=n;
    for(const attr of [orig,move,style,life])attr.needsUpdate=true;
    const s=-camera.position.z;
    w.u.uHaze.value=smooth(161,212,s)*smooth(270,217,s)*.92;
  }
  return {update,mesh};
}
