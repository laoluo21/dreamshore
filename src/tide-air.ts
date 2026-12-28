import * as THREE from 'three';

/** The same periodic, band limited fields drive the cirrus and salt spray.
 * Keep the octaves in separate channels so fine detail can travel faster. */
function windField() {
  const size=512, data=new Uint8Array(size*size*4);
  let seed=41221;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const fade=(x:number)=>x*x*x*(x*(x*6-15)+10);
  const clamp=(v:number)=>Math.min(255,Math.max(0,Math.round(128+v*127)));
  for(let c=0;c<2;c++){
    const cloud=new Float32Array(size*size),ruffle=new Float32Array(size*size);
    for(let n=8;n<=256;n*=2){
      const grid=Float32Array.from({length:n*n},()=>random()*2-1);
      const k=n/size,weight=(8/n)**.64;
      for(let y=0,i=0;y<size;y++){
        const y0=y*k|0,j=y0*n,j1=((y0+1)&(n-1))*n,fy=fade(y*k-y0);
        for(let x=0;x<size;x++,i++){
          const a=x*k|0,b=(a+1)&(n-1),fx=fade(x*k-a);
          const l=grid[j+a]+fx*(grid[j+b]-grid[j+a]),h=grid[j1+a]+fx*(grid[j1+b]-grid[j1+a]);
          const g=l+fy*(h-l);
          cloud[i]+=g*weight;
          if(n>=32)ruffle[i]+=g*weight*2.5;
        }
      }
    }
    for(let i=0;i<cloud.length;i++){data[i*4+c]=clamp(.79*cloud[i]);data[i*4+2+c]=clamp(.82*ruffle[i]);}
  }
  const map=new THREE.DataTexture(data,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.minFilter=THREE.LinearMipmapLinearFilter; map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

const vault=/* glsl */`
uniform sampler2D uWind;
uniform float uTime;
varying vec3 vRay;
vec4 flow(vec2 uv){return textureLod(uWind,uv,1.12)-.5;}
float bell(float x){return exp2(-x*x);}
vec3 linearize(vec3 c){return pow(max(vec3(.0),(c+.055)/1.055),vec3(2.4));}

// Nested cross sections of a receding, tilted wave barrel, in radians.
// Their centres climb as the wall comes towards us. Solve for the shell
// that the sightline hits, then transport the water along that shell.
vec2 section(vec2 p){
  float back=length(p*vec2(1.,.13/.164));
  if(back<=.13)return vec2(back,atan(p.y*.13/.164,p.x));
  float edge=max((p.y-.164)/4.10,(-p.y-.164)/.70);
  float r=max(abs(p.x),.13+max(edge,0.));
  // Start inside the barrel. Starting outside can converge to a different
  // branch near the zenith where the outer wall bends back over the viewer.
  for(int i=0;i<5;i++){
    float k=r-.13, a=.164+2.40*k;
    float v=(p.y-1.70*k)/a;
    float f=p.x*p.x/(r*r)+v*v-1.;
    float grad=p.x*p.x/(r*r*r)+v*(1.70+2.40*v)/a;
    r+=max(0.,.5*f/max(grad,.001));
  }
  float k=r-.13;
  return vec2(r,atan((p.y-1.70*k)*r/(.164+2.40*k),p.x));
}

vec3 storm(float az,float h){
  float t=uTime;
  vec2 p=vec2(az-.33-.097*(h-.21),h-.211);
  // Uneven silhouette where the near ridges break apart above the eye.
  vec2 w=flow(p*1.55+vec2(.002*t,-.003*t)).xy;
  vec2 q=p+.007*w+.002*flow(p*6.3-w*.03+vec2(0.,t*.005)).xy;
  vec2 shell=section(q);
  float r=shell.x,a=shell.y;
  float angle=a/6.2831853;
  // The angular coordinate is periodic. Integer laps keep the seam closed.
  vec2 uv=vec2(r*3.6,angle*2.-t*.009);
  vec4 eddy=flow(uv+vec2(.003*t,.0));
  vec4 rough=flow(uv*vec2(2.1,2.)+eddy.xy*.07+vec2(.0,-t*.01));
  float roll=eddy.x*.006+rough.y*.002;
  float s=r+roll;
  // The inner bore rolls over more quickly than the wall. Its curls make
  // a band around the lip, visible even while the camera is stationary.
  float tail=smoothstep(.082,.14,r)*(1.-smoothstep(.14,.20,r));
  vec4 swirl=flow(vec2(r*7.4+.055*eddy.x,angle*3.-t*.032+r*2.));
  s+=tail*(swirl.x*.012+sin(angle*18.85-t*.24)*.004);
  vec2 path=vec2(s*6.7+.02*eddy.y,angle*1.-t*.006);
  vec4 veil=flow(path);
  vec4 lace=flow(path*vec2(2.7,3.)+veil.xy*.013-vec2(0.,t*.013));
  vec4 thread=flow(path*vec2(6.1,5.)-vec2(0.,t*.012)+lace.xy*.013);
  float fold=.59*veil.r+.33*lace.g+.18*thread.b;
  float side=smoothstep(-.070,.151,p.x+.019*w.x);
  float lit=side*(1.-smoothstep(.65,1.04,h));
  float aperture=smoothstep(.084,.169,s-.012*fold);
  vec3 midnight=mix(vec3(.014,.081,.095),vec3(.062,.152,.192),(1.-smoothstep(.013,.22,h)));
  vec3 blue=mix(vec3(.040,.151,.211),vec3(.097,.25,.33),.52+.46*eddy.x+.2*rough.b);
  float ctr=smoothstep(.102,.137,s+.023*eddy.g+.011*rough.z);
  float crest=smoothstep(.113,.146,s+.017*fold);
  vec3 water=mix(midnight,blue,aperture*.48+crest*.52);
  // Dark rotors at the back, then a raised lip catching light from the right.
  float curl=bell((s-.145-.013*eddy.x)/.017);
  float scallop=dot(rough.xw,vec2(.52,.35))+.44*eddy.y+.23*lace.z;
  water+=curl*vec3(.074,.147,.178)*max(0.,.24+1.19*scallop);
  water+=vec3(.026,.085,.116)*bell((s-.133+.015*swirl.y)/.011)*smoothstep(-.20,.55,.5*eddy.z+swirl.r);
  water+=ctr*vec3(.064,.124,.161)*(.27+.67*fold+.3*eddy.x);
  float depth=smoothstep(.134,.234,s+.025*fold);
  vec3 spray=mix(vec3(.116,.286,.379),vec3(.56,.723,.816),depth);
  spray+=vec3(.176,.204,.222)*(fold+.4*eddy.x+.38*lace.w+.2*thread.b);
  water=mix(water,spray,lit*(.21+.78*depth)*smoothstep(.117,.204,s+.032*fold));
  // The main veil is broad and translucent. Sharper filaments in front
  // of it catch the light only at the steepest angle.
  vec4 strand=flow(vec2(13.8*r+.037*eddy.y+.015*rough.x,angle*2.-t*.010));
  float rib=fold*.41+.75*strand.g+.43*strand.a;
  float glass=bell((s-.237+.013*fold)/.055);
  float lip=bell((s-.227+.006*veil.x)/.012);
  float light=glass*(.547+.51*fold+.256*rib)+.31*lip+.19*bell((s-.27)/.036);
  light+=.29*bell((s-.193+.006*eddy.g)/.005)*(.68+.7*lace.g);
  light+=.19*bell((s-.267+.005*eddy.x)/.007)*(.84+.76*lace.g);
  light+=.11*bell((s-.166+.005*veil.r)/.007)*(.8+.64*eddy.b);
  water=mix(water,vec3(.953,.986,1.),clamp(light*lit,0.,.968));
  water+=vec3(.094,.101,.112)*lit*glass*(.62*lace.r+.49*thread.g+.4*veil.a);
  // Long waterfalls ahead of the dense white wall. Their feet disappear in spindrift.
  float band=az-.33-.097*(h-.21);
  float bow=.425*h+.111*(1.-exp(-h*7.5))-.119*h*h;
  float path2=band-bow+.003*eddy.x+.008*w.y;
  vec4 streak=flow(vec2(path2*3.2,h*.44-t*.010)+.035*w);
  path2+=.009*streak.y;
  float hairs=bell((path2-.216)/.018)*.43+bell((path2-.235)/.008)*.25+
              bell((path2-.32)/.027)*.235+bell((path2-.338)/.011)*.14+
              bell((path2-.425)/.022)*.175+bell((path2-.497)/.036)*.09+bell((path2-.572)/.045)*.06;
  float distant=smoothstep(.268,.365,s);
  vec3 rain=mix(vec3(.041,.133,.179),vec3(.23,.358,.431),.41+.42*streak.x+.13*eddy.g);
  rain+=vec3(.81,.903,.957)*hairs*(.84+.48*streak.z+.34*lace.x+.23*eddy.b);
  rain+=vec3(.1,.126,.142)*bell((path2-.21)/.24)*(.24+streak.y+streak.w*.44);
  vec3 wall=mix(water,rain,distant);
  float fleck=bell((path2-.157+.006*streak.g)/.013)+.41*bell((path2-.135)/.028);
  wall+=lit*fleck*vec3(.225,.284,.316)*(.75+lace.x+.42*streak.a)*smoothstep(.227,.30,s);
  return wall;
}

void main(){
  vec3 d=normalize(vRay);
  float az=atan(d.x,-d.z),h=asin(clamp(d.y,-1.,1.));
  float height=max(0.,h);
  vec2 cloud=flow((d.xz+d.y*vec2(.28,.48))*.72+vec2(.0008*uTime,.001*uTime)).xy;
  float haze=flow((d.xz+d.y*vec2(.41,.26))*1.7+cloud*.24).x;
  vec3 low=mix(vec3(.038,.129,.171),vec3(.14,.277,.354),.48+.55*cloud.x+.37*haze);
  vec3 sky=low+vec3(.11,.13,.16)*smoothstep(.38,1.55,height);
  if(az>-.79 && az<1.72 && h<1.18){
    float weight=smoothstep(-.79,-.05,az)*(1.-smoothstep(1.02,1.72,az))*(1.-smoothstep(.69,1.18,h));
    sky=mix(sky,storm(az,height),weight);
  }

  float light=bell((az-1.)/.315);
  sky+=vec3(.127,.106,.094)*light*exp(-height*11.);
  sky+=vec3(.189,.193,.19)*exp(-height*19.);
  float mist=exp(-pow(height*32.,1.6));
  sky=mix(sky,vec3(.879,.939,.968),mist);
  vec3 glow=vec3(.46,.25,.12)*exp(-pow(abs(az-1.)/.133,2.))*bell(height/.033);
  gl_FragColor=vec4(linearize(sky)+glow,1.);
}
`;

export function createTideAir(scene:THREE.Scene){
  const map=windField(),time={value:0},wind={value:map};
  const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({
    uniforms:{uTime:time,uWind:wind},side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 vRay;
      void main(){vRay=position;vec4 v=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=v.xyww;}`,
    fragmentShader:vault,
  }));
  sky.name='The rising tide · eye wall';sky.frustumCulled=false;sky.renderOrder=30;
  scene.add(sky);
  return {
    wind:map,
    update(t:number){time.value=t;},
    dispose(){sky.removeFromParent();sky.geometry.dispose();sky.material.dispose();map.dispose();},
  };
}
