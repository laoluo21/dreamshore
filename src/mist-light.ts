import * as THREE from 'three';
import type {GraphicsSettings} from './performance.ts';
import {smooth} from './mist-plan.ts';

/** All room surfaces use the same grey point and aerial perspective. The clock is
 * local to the room. Loading, pausing and revisiting do not run down the road. */
export function createWeather(phone:boolean){
  const flow={value:null as THREE.Texture|null},steam={value:null as THREE.Texture|null};
  const u={
    uFlow:flow,uSteam:steam,uOpaque:{value:null as THREE.DepthTexture|null},
    uClip:{value:new THREE.Vector4()},uTime:{value:0},uGust:{value:0},uMirror:{value:0},
    uPlane:{value:new THREE.Vector4(0,1,0,0)},uHeight:{value:1000},uLow:{value:phone?1:0},
    uHaze:{value:0},uSun:{value:new THREE.Vector3(.65,.68,.32).normalize()},
    uZinc:{value:null as THREE.Texture|null},uAsphalt:{value:null as THREE.Texture|null},
    uRepairs:{value:null as THREE.Texture|null},uWorks:{value:null as THREE.Texture|null},uWindows:{value:null as THREE.Texture|null},
  };
  let released=false;
  const assets=[['flow',flow],['steam',steam],['refinery',u.uWorks],['windows',u.uWindows],['zinc',u.uZinc],['asphalt',u.uAsphalt],['repairs',u.uRepairs]] as const;
  const ready=typeof window==='undefined'?Promise.resolve():Promise.all(assets.map(async([name,dest])=>{
    const t=await new THREE.TextureLoader().loadAsync('/assets/mistworks/'+name+'.webp');
    if(released){t.dispose();return;}
    t.name='Mistworks · '+name;t.colorSpace=THREE.NoColorSpace;
    if(name!=='steam')t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.anisotropy=name==='asphalt'?(phone?4:8):name==='flow'||name==='steam'?1:4;
    dest.value=t;
  }));
  return {u,ready,
    update(t:number){
      u.uTime.value=t;
      // The last gust of the entrance shot lifts the train to camera right.
      const first=smooth(2.1,3.61,t)*smooth(4.96,3.76,t);
      u.uGust.value=.41+.27*Math.sin(t*2.6-1.3)+.12*Math.sin(1.73*t+.54)+.15*Math.cos(t*.47)+.63*first;
    },
    quality(g:GraphicsSettings){u.uLow.value=phone||g.resolution==='balanced'?1:0;},
    dispose(){released=true;for(const [,dest] of assets){dest.value?.dispose();dest.value=null;}},
  };
}
export type Weather=ReturnType<typeof createWeather>;
export const AIR=`
  uniform float uTime, uHaze, uMirror, uGust, uLow;
  uniform vec4 uPlane;
  uniform vec3 uSun;
  uniform sampler2D uFlow;
  float sat(float v){return clamp(v,0.,1.);}
  float sq(float a){return a*a;}
  float hash(vec2 p){
    vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float passage(vec3 world){
    float s=-world.z;
    float a=smoothstep(10.8,29.,-s)*smoothstep(2.61,1.74,abs(world.x-3.24));
    float b=smoothstep(330.,355.,s)*smoothstep(3.84,2.84,abs(world.x+29.8));
    return 1.-.995*(a+b)*smoothstep(5.41,4.2,world.y-26.5*step(300.,s));
  }
  vec3 veil(vec3 col,vec3 world){
    vec3 v=world-cameraPosition;float d=length(v);
    float ash=smoothstep(0.,.42,v.y/max(1.,d));
    float low=1.-smoothstep(-60.,100.,world.y);
    float oc=.00033*d+.00000025*d*d+low*.00069*d;
    float base=(1.-exp(-oc))*(.82+.071*ash);
    vec3 tint=mix(vec3(.51,.564,.567),vec3(.614,.642,.624),ash);
    float far=smoothstep(540.,1400.,d);
    vec3 c=mix(col,tint,base);
    float stack=smoothstep(237.,447.,d)*smoothstep(22.,92.,world.y);
    c=mix(c,vec3(.272,.357,.337),.218*stack)+stack*vec3(.002,.013,.009);
    c=mix(c,vec3(.778,.758,.728),far*.89);
    // Integrate the local fog bank along this sightline, not uniformly over the sky.
    vec3 centre=vec3(-29.,22.,-217.),invR=vec3(.029,.041,.021);
    vec3 orig=(cameraPosition-centre)*invR,travel=v*invR;
    float along=clamp(-dot(orig,travel)/max(dot(travel,travel),.000001),0.,1.);
    float rho=length(orig+along*travel);
    float bank=smoothstep(1.28,.17,rho)*smoothstep(.0,.27,along)*smoothstep(0.,.37,1.-along);
    float mist=1.-exp(-d*.036*uHaze-2.36*bank);
    return mix(c,vec3(.799,.775,.743),mist);
  }
  vec3 skyLight(vec3 ray){
    float y=max(0.,ray.y);
    float sheen=smoothstep(.01,.22,y);
    return mix(vec3(.118,.143,.133),mix(vec3(.88,.84,.78),vec3(.45,.462,.46),smoothstep(.1,.83,y)),sheen);
  }
`;
export function createFinish(weather:Weather){
  const u=weather.u;
  const solid=new THREE.ShaderMaterial({
    uniforms:u,side:THREE.DoubleSide,toneMapped:false,
    vertexShader:`
      attribute vec3 tint;
      attribute float paint;uniform float uTime,uGust;
      varying vec3 vColor, vWorld, vNormal;
      varying vec2 vUv;
      varying float vPaint;
      void main(){
        vec3 pos=position;
        if(paint==10.){
          float loose=smoothstep(1.517,1.313,pos.y);
          pos.x+=loose*(.022*uGust+.012*sin(uTime*3.1+pos.y*23.));
          pos.z+=loose*.009*cos(uTime*3.7+pos.x*34.);
        }
        vec4 p=modelMatrix*vec4(pos,1.);
        vWorld=p.xyz;
        vNormal=mat3(modelMatrix)*normal;
        vColor=tint; vPaint=paint; vUv=uv;
        gl_Position=projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader:AIR+`
      uniform sampler2D uZinc,uWorks,uWindows,uAsphalt;
      varying vec3 vColor,vWorld,vNormal;
      varying vec2 vUv;
      varying float vPaint;
      void main(){
        if(uMirror>.5 && dot(uPlane,vec4(vWorld,1.))<-.10)discard;
        vec3 n=normalize(vNormal),v=normalize(cameraPosition-vWorld);
        if(dot(n,v)<0.)n=-n;
        vec3 refl=reflect(-v,n);
        float nv=sat(dot(n,v)),f=pow(1.-nv,3.);
        float top=n.y*.5+.5,edge=sat(dot(n,uSun));
        float soft=.39+.50*top+.26*edge+.045*n.x;
        float mid=pow(sat(dot(n,normalize(v+uSun))),14.);
        vec3 c=vColor;
        int k=int(vPaint+.5);
        vec2 q=vUv;
        if(k==1){
          vec3 machinery=texture2D(uWorks,q).rgb;
          float gleam=smoothstep(.48,.85,machinery.r)*smoothstep(.035,.14,machinery.r-machinery.b);
          c=machinery*vColor*(.51+.38*top+.19*edge)+gleam*vec3(.18,.085,.04);
        }else if(k==2){
          vec3 brick=texture2D(uWindows,q).rgb;
          vec2 a=q*vec2(6.,5.34)+vec2(.00,.01);
          vec2 st=fract(a);
          float room=hash(floor(a)+floor(vWorld.xz*.019));
          float pane=step(.112,st.x)*step(st.x,.895)*step(.118,st.y)*step(st.y,.844);
          float bar=smoothstep(.022,.036,abs(st.x-.505))*smoothstep(.013,.025,abs(st.y-.59));
          float lamp=pane*bar*step(.969,room)*smoothstep(.07,.12,brick.r);
          float film=texture2D(uFlow,q*vec2(3.12,.66)+.18).g;
          float fading=.68+.45*film+.24*room;
          float innerShade=.80+.23*smoothstep(.15,.86,st.y);
          c=brick*vColor*(.53+.47*top+.35*edge)*(.84+.22*room)*fading+lamp*vec3(.40,.284,.154)*innerShade;
          c+=pane*skyLight(refl)*.067*room+pane*.026*film;
        }else if(k==4){
          c*=1.17;
        }else if(k==5||k==6||k==7){
          // Lacquer, rain-washed glass, and nickel take different parts of the same street.
          float h=atan(refl.x,refl.z);
          vec2 city=vec2(h*.88+vWorld.x*.014,refl.y+.003*vWorld.y);
          float rim=.03+.29*texture2D(uFlow,vec2(h*.31,.546)).r;
          vec3 reflected=mix(texture2D(uWindows,city).rgb*.42,skyLight(refl),smoothstep(rim-.014,rim+.015,refl.y));
          float line=smoothstep(.064,.0,abs(refl.y-rim-.05));
          float droplet=texture2D(uZinc,q*2.).r;
          if(k==5)c=c*soft*(.62+.31*droplet)+reflected*(.17+f*.64)+.095*line+.12*mid;
          if(k==6){
            float view=.12+.55*smoothstep(-.06,.82,refl.y);
            vec3 opposite=texture2D(uWindows,city*.72+vec2(.37,.18)).rgb;
            float tint=.58+.53*smoothstep(.06,.88,q.y)+.23*(droplet-.43);
            c=(c*.44+vec3(.002,.010,.012)+opposite*.27+reflected*(.098+f*.41))*tint+.024*line;
            c+=vec3(.06,.055,.041)*smoothstep(.94,1.,q.y)*view;
          }
          if(k==7)c=vColor*(reflected*.83+.14*edge+.042)+.28*line+.21*mid;
        }else if(k==8||k==14){
          vec3 cloth=texture2D(uZinc,q*vec2(2.6,.84)).rgb;
          float fibre=texture2D(uFlow,q*vec2(6.,1.72)).r;
          float grime=texture2D(uAsphalt,q*.74).r;
          float light=.451+.374*top+.213*edge;
          c*=light*(.60+.48*cloth+.22*fibre+.19*grime);
          c+=vec3(.036,.032,.025)*(1.-nv);
          if(k==14){
            // Bias-cut panels pick up mud in the hem and in the trough of each pleat.
            vec2 uv=vec2(fract(q.x+.5),q.y);
            float swirl=texture2D(uFlow,uv*vec2(3.6,1.23)).g;
            float wash=texture2D(uFlow,uv*vec2(7.,1.43)+swirl*.094).r;
            float stain=texture2D(uAsphalt,uv*vec2(1.45,.76)+.34).r;
            float dirt=smoothstep(.54,.70,.69*wash+.31*swirl+.35*(.26-stain));
            float low=smoothstep(.64,.013,q.y);
            vec2 id=uv*vec2(161.,73.);
            float spot=hash(floor(id));
            vec2 d=fract(id)-.5;
            float speck=smoothstep(.36,.109,length(d))*step(.994-.037*low,spot);
            float seam=smoothstep(.11,.013,abs(fract(uv.x*9.-.11*q.y)-.5));
            float trim=smoothstep(.004,.0005,abs(q.y-.032));
            c*=1.-.07*seam-.17*trim;
            c*=1.-vec3(.81,.92,1.)*min(.86,dirt*(.14+.285*low)+speck*.57+.17*low*swirl);
            c*=.825+.33*swirl;
          }
        }else if(k==9){
          c*=vec3(.49,.46,.41)+vec3(.32,.36,.397)*top+vec3(.25,.23,.216)*edge;
          c+=.021*mid;
        }else if(k==10){
          float strand=texture2D(uZinc,q*vec2(3.45,.48)).r;
          c*=soft*(.5+strand);c+=vec3(.066,.070,.067)*pow(sat(refl.y),3.)*strand;
        }else if(k==11||k==13){
          float water=texture2D(uZinc,q).r;
          float damage=texture2D(uAsphalt,q*.68).r;
          c*=soft*(water*1.05+damage*1.65);
          if(k==13)c*=.83+.22*sin(q.y*141.);
        }else if(k==12){
          c*=soft*.87;
        }else{
          float zinc=texture2D(uZinc,q).r;
          float l=mix(.74,1.28,smoothstep(.27,.71,zinc));
          if(k==3){
            // Runoff under each seam leaves a long, uneven deposit of oxide.
            vec2 run=vec2(q.x*4.9,q.y*.47)+vWorld.xz*.0017;
            vec4 patina=texture2D(uFlow,run);
            float oxidation=smoothstep(.486,.683,patina.g*.59+zinc*.41);
            float chalk=texture2D(uWorks,q*vec2(.66,.56)+.17).r;
            float strip=pow(sat(dot(n,normalize(vec3(.32,.019,1.)))),10.);
            float skirt=.73+.49*zinc+.63*(chalk-.25);
            c*=mix(vec3(.96,1.01,1.02),vec3(.784,.645,.486),oxidation)*skirt;
            c+=vec3(.156,.158,.149)*(strip*.79+.13*edge)*(.49+patina.r)*smoothstep(.16,.46,zinc);
            l*=.63+.56*patina.g+.45*chalk;
          }
          float glint=k==3?.102:.028;
          c*=soft*l;
          c+=vec3(.93,.927,.89)*glint*(mid+.31*f+.64*pow(sat(refl.y),4.))*l;
        }
        gl_FragColor=vec4(veil(c,vWorld)*passage(vWorld),1.);
      }`,
  });solid.name='Mistworks · tarnish, glass, cloth and enamel';
  const lights=new THREE.ShaderMaterial({
    uniforms:u,toneMapped:false,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:`
      attribute float size;attribute vec3 tint;uniform float uHeight,uHaze;
      varying float vSize;varying vec3 vColor;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        float dist=max(.05,-view.z);
        float diameter=size*projectionMatrix[1][1]*.5*uHeight/dist;
        gl_Position=projectionMatrix*view;gl_Position.z-=.000002*gl_Position.w;
        gl_PointSize=clamp(diameter*6.6,4.,220.);
        vSize=clamp(diameter*.84,.11,1.);
        vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
        float dim=smoothstep(18.,30.,wp.z)*step(abs(wp.x-3.12),2.7)+smoothstep(338.,356.,-wp.z)*step(abs(wp.x+29.7),3.5);
        vColor=tint*exp(-dist*(.00087+.052*uHaze))*(1.-dim);
      }`,
    fragmentShader:`
      varying float vSize;varying vec3 vColor;
      void main(){
        vec2 q=(gl_PointCoord-.5)*2.;float r=length(q);
        float a=exp(-4.8*r)*.54+1.3*exp(-107.*r*r)+.066*exp(-12.*abs(q.y)-2.7*abs(q.x));
        gl_FragColor=vec4(vColor,vSize*a*smoothstep(1.,.63,r));
      }`,
  });
  lights.name='Mistworks · halation through wet air';
  return {solid,lights};
}
export type Finish=ReturnType<typeof createFinish>;
