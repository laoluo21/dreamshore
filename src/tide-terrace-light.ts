import * as THREE from 'three';
import { M, random } from './pool-kit.ts';

/**
 * One continuous height field, shared by the aggregate in the roof, the exposed
 * stone in the coping and the corroding steel. Alpha is a second, independent
 * relief: branching fractures with smaller chips coming away at the edges.
 */
function mortar(phone:boolean) {
  const n=phone?256:512, mask=n-1, random01=random(70118);
  const data=new Uint8ClampedArray(n*n*4), field=new Float32Array(n*n);
  const sample=new Float32Array(n*n);
  for(let size=4;size<=n;size*=2){
    for(let j=0;j<size*size;j++) sample[j]=random01()-.5;
    const freq=size/n, gain=Math.pow(4/size,.56);
    for(let y=0;y<n;y++){
      const i=y*freq|0,a=i*size,b=((i+1)%size)*size;
      let v=y*freq-i;v=v*v*(3-2*v);
      for(let x=0;x<n;x++){
        const j=x*freq|0,k=(j+1)%size,id=y*n+x;
        let u=x*freq-j;u=u*u*(3-2*u);
        const q=(sample[a+j]*(1-u)+sample[a+k]*u)*(1-v)+(sample[b+j]*(1-u)+sample[b+k]*u)*v;
        field[id]+=q*gain;
        if(size===16)data[id*4+2]=128+field[id]*165;
        if(size===n/4)data[id*4+1]=128+q*222;
      }
    }
  }
  for(let i=0;i<n*n;i++){
    data[4*i]=128+field[i]*158;
    data[4*i+1]+=(random01()-.5)*118;
  }
  function fracture(x:number,y:number,d:number,len:number,width:number,depth:number) {
    let turn=d;
    for(let i=0;i<len;i++){
      if(random01()<.072) turn=d+(random01()-.5)*1.12;
      const a=turn+(random01()-.5)*1.34;
      x+=Math.cos(a);y+=Math.sin(a);
      const thick=width*(1-i/len*.89)*(.66+random01()*.72);
      const step=Math.ceil(thick*2+1);
      for(let iy=-step;iy<=step;iy++)for(let ix=-step;ix<=step;ix++){
        const u=(x|0)+ix,v=(y|0)+iy,offset=((v&mask)*n+(u&mask))*4+3;
        const dist=Math.sqrt((u-x)**2+(v-y)**2);
        const weight=Math.max(0,Math.min(1,thick+.62-dist));
        data[offset]=Math.max(data[offset],Math.min(255,weight*220+54*Math.max(0,1-dist/(thick*2.6+.2))));
      }
      if(depth&&random01()<6/len)fracture(x,y,turn+(random01()<.5?1:-1)*(.48+random01()*.92),len*(.06+random01()*.19),width*.48,depth-1);
    }
  }
  for(let i=0;i<14;i++)fracture(random01()*n,random01()*n,(i%2)*Math.PI/2+(random01()-.5)*1.1,n*(.12+random01()*.5),(.65+random01()*.88)*n/512,2);
  const tex=new THREE.DataTexture(new Uint8Array(data.buffer),n,n);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.anisotropy=phone?2:4;tex.needsUpdate=true;
  return tex;
}

export function terraceLight(phone:boolean) {
  const stone=mortar(phone);
  const time={value:0}, lift={value:0}, radio={value:0};
  const material=new THREE.ShaderMaterial({
    name:'Salt, rain and shuttered glass',glslVersion:THREE.GLSL3,
    uniforms:{uMortar:{value:stone},uTime:time,uLift:lift,uRadio:radio},
    vertexShader:`
      in vec4 nrm, tint, mat;
      out vec3 vP, vN, vTint;
      out vec2 vUv;
      flat out int finish;
      flat out vec2 polish;
      void main(){
        vP=(modelMatrix*vec4(position,1.)).xyz;
        vN=mat3(modelMatrix)*nrm.xyz;
        vUv=uv;
        vTint=pow(tint.xyz,vec3(2.2));
        finish=int(mat.x*255.+.5);
        polish=mat.yz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`,
    fragmentShader:`
      precision highp float;
      uniform sampler2D uMortar;
      uniform float uTime, uLift, uRadio;
      in vec3 vP, vN, vTint;
      in vec2 vUv;
      flat in int finish;
      flat in vec2 polish;
      layout(location=0) out vec4 outColor;
      const vec3 sun=vec3(.837,.096,-.538);
      const vec3 cool=vec3(.71,.87,1.06);
      const vec3 gold=vec3(1.,.86,.68);
      float sat(float x){return clamp(x,0.,1.);}
      float sq(float x){return x*x;}
      float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      float line(float p,float width){float d=abs(fract(p+.5)-.5);return 1.-smoothstep(width,width+max(.0001,fwidth(p)*.8),d);}
      float cells(vec2 q,float w){return max(line(q.x,w),line(q.y,w));}
      // The bright seaward slit, seen at grazing incidence in water, glass and chrome.
      vec3 outside(vec3 r) {
        float rim=exp(-11.*abs(r.y));
        float flash=pow(max(dot(r,sun),0.),18.);
        vec3 sky=mix(vec3(.042,.082,.108),vec3(.79,.90,1.),rim);
        sky+=vec3(.24,.28,.3)*max(0.,-r.y)+gold*flash*(.33+rim);
        return sky*smoothstep(-.15,.68,r.x);
      }
      // Derivatives of a local relief, in metres, in the camera's tangent frame.
      vec3 roughen(vec3 n,vec3 p,float h){
        vec3 a=dFdx(p),b=dFdy(p),r=cross(b,n),s=cross(n,a);
        float d=dot(a,r);
        vec3 grad=(r*dFdx(h)+s*dFdy(h))*sign(d)/max(abs(d),1.e-11);
        return normalize(n-grad*min(1.,.59/max(length(grad),.01)));
      }
      void main(){
        vec3 p=vP,n=normalize(vN),V=normalize(cameraPosition-p);
        vec3 t=vTint;
        float gloss=polish.x, meter=polish.y;
        vec2 q=vUv;
        bool cap=finish==${M.stone}, ceiling=finish==${M.plaster}, deck=finish==${M.deck};
        bool mineral=cap||ceiling||deck||finish==${M.block}||finish==${M.tile};
        if(cap||ceiling)q=p.xz+vec2(0.,p.y*.041);
        vec4 s=texture(uMortar,q*.224+vec2(.672,.392));
        vec4 m=texture(uMortar,q*.873+vec2(.233,.917));
        vec4 f=texture(uMortar,q*3.82+vec2(.529,.397));
        float clouds=s.r-.5, pits=m.r-.5, grit=f.g-.5;
        float grit2=texture(uMortar,q*1.87).g-.5;
        float salt=smoothstep(.52,.79,m.r*.6+f.r*.32+f.g*.19+clouds*.32);
        float rust=smoothstep(.57,.78,s.r*.43+f.r*.27+m.r*.30+grit*.14);
        float crack=s.a*(.5+m.r)+.46*m.a*sat(.33+1.5*clouds);
        float streak=texture(uMortar,vec2(q.x*1.4,q.y*.089)+.147).r;
        float h=.0037*pits+.0023*(f.r-.5)+.00083*grit+.00184*grit2-.005*crack;
        if(cap)h=h*2.85-.0014*salt;
        else if(!mineral)h*=.056;
        vec3 N=roughen(n,p,h);
        float flatRoof=smoothstep(7.2,8.5,p.z);
        float sides=min(p.z+8.82,16.82-p.z);
        float under=sat(min(p.x+5.88,-.157-p.x));
        float base=smoothstep(-.07,.47,p.y);
        float atWall=sat((p.x+5.902)*.88);
        float room=clamp(1.-atWall,0.,1.);
        float lower=smoothstep(-1.4,-.18,p.y);
        float cabin=(1.-smoothstep(-6.32,-5.81,p.x))*(1.-smoothstep(1.07,1.18,abs(p.z-3.)));
        // The roof and the east parapet clip the strip of dawn which reaches the corridor.
        float rayH=p.y+(.15-p.x)*.115;
        float direct=smoothstep(.94,1.12,rayH)*mix(1.-smoothstep(3.01,3.22,rayH),1.,flatRoof);
        direct*=.48+.52*smoothstep(-9.3,-7.8,p.z-(.15-p.x)*.64);
        direct*=1.-cabin;
        vec3 bounce=cool*(.106+.056*n.y+.07*n.x+.1*flatRoof);
        bounce*=mix(.72,1.,base)*mix(.86,1.,atWall);
        vec3 beam=gold*max(dot(N,sun),0.)*(.91*direct);
        vec3 L=bounce+beam;
        vec3 R=reflect(-V,N);
        float rim=sat(1.-abs(dot(N,V)));
        vec3 spec=outside(R)*(.014+.32*pow(rim,4.))*gloss*(.32+.68*direct);
        float closeLift=exp(-.65*sq(p.z-3.)-.85*sq(p.x+5.84));
        // A single fluorescent lamp above the lift, with amber light escaping between its doors.
        float bulb=exp(-1.08*sq(p.z-3.)-.78*sq(p.x+5.68)-.72*sq(p.y-2.69));
        L+=vec3(.65,.88,.83)*bulb*.49;
        L+=vec3(1.,.77,.46)*(cabin*(.65+.31*n.y)+uLift*closeLift*.27);
        L*=.54+.46*smoothstep(-.02,.16,min(abs(p.y),abs(p.y-3.11)));
        if(p.x< -5.89&&p.y>.05&&p.y<2.68){
          float pipe=abs(min(min(abs(p.z-5.03),abs(p.z-.89)),min(abs(p.z+4.1),min(abs(p.z-9.71),abs(p.z-14.56)))));
          float groove=smoothstep(.015,.32,pipe);
          L*=.58+.42*groove;
        }
        if(mineral){
          float dirt=clamp(1.+clouds*.96+pits*.6+grit*.74+grit2*.31,.18,1.86);
          t*=dirt*mix(vec3(1.),vec3(.70,.46,.26),rust*.72);
          t*=1.-min(.89,crack*.83);
          t+=vec3(.028,.023,.017)*salt;
          if(cap){
            // Glazed ridge, porous broken shoulders and tar-black wet islands.
            float edge=1.-smoothstep(.003,.068,min(p.x+.193,.143-p.x)+.018*pits+.016*clouds);
            if(p.x<-.24)edge=1.-smoothstep(.0,.058,min(abs(p.z+8.78),abs(p.z-16.77)));
            vec2 stoneUV=q*.618+m.rb*.014;
            vec4 stone=texture(uMortar,stoneUV);
            float scar=smoothstep(.59,.73,m.r*.45+f.r*.34+stone.b*.28+.16*grit2+.075*edge);
            float drop=smoothstep(.51,.73,m.r*.66+f.r*.19+s.r*.18);
            float chip=smoothstep(.59,.75,f.r*.64+m.b*.18+stone.r*.24+.19*grit2);
            float granule=smoothstep(.48,.82,f.r*.43+m.r*.34+.205*stone.r+.25*grit2+.075*grit);
            float damp=1.-smoothstep(.365,.59,stone.r*.67+m.r*.34+.18*pits+.22*grit2);
            vec3 clay=mix(vec3(.049,.035,.024),vec3(.011,.008,.006),drop*.91);
            clay*=clamp(.79+.77*clouds+.205*grit2+.15*grit+.25*pits,.31,1.35);
            clay*=1.-.67*min(1.,chip+crack);
            vec3 aggregate=mix(vec3(.129,.106,.082),vec3(.297,.289,.262),edge);
            clay=mix(clay,aggregate,granule*(.19+.68*edge)*(.46+.74*scar));
            // Texture-space differences have a fixed physical width. Screen derivatives
            // of a fine height field would glitter at grazing angles on the whole rail.
            vec2 slope=vec2(texture(uMortar,stoneUV+vec2(.004,0.)).r,
                            texture(uMortar,stoneUV+vec2(0.,.004)).r)-stone.rr;
            vec3 G=normalize(mix(vec3(0.,1.,0.),n,.11+.58*edge)+vec3(slope.x,0.,slope.y)*(1.1+1.5*edge));
            vec3 S=reflect(-V,G);
            float wetShine=exp(-abs(S.y)*6.4)*(.026+.099*damp);
            float edgeShine=edge*sat(.141+.71*scar+.67*chip+.19*grit2)*(.48+.54*abs(G.x));
            spec=vec3(.78,.84,.88)*wetShine*mix(.21,1.,edge);
            spec+=vec3(.91,.897,.843)*(edgeShine*(.19+.52*max(0.,G.x))+.116*granule*granule);
            spec*=1.-min(.91,crack);
            float glint=smoothstep(.65,.81,f.g*.41+f.r*.36+stone.r*.17+.15*pits);
            spec+=vec3(.767,.744,.68)*glint*glint*edge;
            L=vec3(1.);
            t=clay;
            if(n.y<.14){ t*=.42; spec*=.095; }
          }else if(ceiling){
            // Long board marks, concrete pours, imperfect limewash and fracture shadows.
            vec2 form=(p.xz+vec2(.0,.18)+.041*vec2(pits,clouds)+.017*(f.rb-.5))/vec2(.73,1.98);
            float joints=cells(form,.0051)*smoothstep(.168,.69,s.r*.54+m.r*.48);
            float grain=texture(uMortar,p.xz*vec2(1.27,.083)).r;
            float split=texture(uMortar,(p.xz+vec2(.24,.47))*.392+.021*(m.rb-.5)).a;
            float fracture=texture(uMortar,p.zx*.582+.013*(m.br-.5)).a;
            float leakage=sat(s.a*.86+split*.93+fracture*.64+m.a*.34);
            float peel=smoothstep(.055,.44,leakage+max(0.,pits-.15)*.72);
            float stain=smoothstep(.45,.77,s.b*.44+m.r*.26+grain*.32+grit*.12);
            t*=mix(vec3(1.),vec3(.4,.42,.408),stain*.66);
            t*=clamp(1.09+(grain-.5)*.42-.43*joints-.79*leakage-.36*peel,.057,1.17);
            float daylight=smoothstep(-5.95,.78,p.x);
            L=vec3(.091,.091,.086)*(.31+.74*daylight)*(.8+.3*(1.-smoothstep(-7.,-3.,p.z)));
            L+=max(0.,dot(N,sun))*.17*gold;
            L+=bulb*.22*cool;
            spec=outside(R)*pow(rim,5.)*.032;
          }else if(deck){
            vec2 slab=(p.xz+vec2(.154,.117)) / vec2(1.44,1.93);
            float seam=cells(slab,.0024);
            t*=.87+.18*hash(floor(slab))-.47*seam;
            float open=smoothstep(.0,1.02,under)*smoothstep(-.04,.78,sides);
            float damp=smoothstep(.53,.655,s.r*.61+m.r*.27+f.b*.14);
            t*=.97-.46*damp;
            float bench=exp(-sq((p.x+2.54)/.57)-pow(abs((p.z-11.5)/1.38),6.));
            float feet=exp(-sq((abs(p.x+2.545)-.204)/.085)-sq((abs(p.z-11.5)-.897)/.12));
            L=(cool*(.11+.30*flatRoof)+bulb*.16+gold*closeLift*uLift*.25)*(.17+.83*open);
            L*=(1.-bench*.79)*(1.-.82*feet);
            vec3 refl=outside(reflect(-V,normalize(mix(N,n,damp*.85))));
            float cut=smoothstep(.94,1.16,p.y+R.y*(.12-p.x)/max(R.x,.01));
            spec=refl*(.035+damp*.2)*(.31+pow(rim,2.))*(.1+.9*cut)*(1.-bench);
            spec+=cool*bulb*damp*.036;
          }else{
            t*=.75+.44*streak;
            if(finish==${M.tile}){
              vec2 cell=(q+vec2(.36,.018))/vec2(.155,.075);
              t*=(.89+.18*hash(floor(cell)))*(1.-cells(cell,.025)*.56);
            }
          }
        }else if(finish==${M.steel}||finish==${M.mosaic}){
          float brushed=texture(uMortar,q*vec2(2.9,.09)).g;
          float dust=smoothstep(.59,.77,m.r*.39+f.r*.41+s.r*.22+grit*.16);
          float aged=finish==${M.steel}?1.:.28;
          t*=mix(vec3(.76,.79,.81),vec3(.48,.203,.082),aged*dust);
          t*=.79+.31*brushed+.24*(streak-.5)+.3*grit;
          vec3 shine=outside(R)*(.085+.27*pow(rim,2.));
          shine+=cool*bulb*.111+gold*cabin*.067;
          spec=shine*gloss*(1.-dust*.81)*(.72+.56*brushed);
        }else if(finish==${M.bark}){
          float wood=texture(uMortar,vec2((p.x+p.y)*3.12,p.z*.17)+pits*.058).r;
          t*=max(.17,.68+wood*.56+grit*.37+pits*.38-.84*crack);
          t=mix(t,vec3(.21,.19,.142),smoothstep(.61,.74,m.r*.54+wood*.17+s.r*.32));
          if(p.y<.44)t*=.8;
          if(p.y<.48)t*=1.-.82*exp(-sq((p.x+2.49)/.113)-sq((p.z-12.14)/.24));
        }else if(finish==${M.glass}){
          float grunge=sat(.58+.16*grit+.26*streak+.25*clouds);
          vec3 r=reflect(-V,n);
          float shade=1.-smoothstep(.0,.14,min(p.y-.89,2.56-p.y));
          float glare=smoothstep(-.12,.26,r.y+.02)*.6;
          spec=outside(r)*(.36+glare)*grunge*(.65+.35*r.x);
          spec*=.37+.63*smoothstep(.8,1.23,p.y+r.y*6.1);
          spec*=1.-.52*shade;
          t*=.43+.7*grunge;
        }else if(finish==${M.rib}){
          t*=.25+.74*line(q.y*118.,.21);
        }
        vec3 col=max(vec3(.0),L*t+spec);
        if(finish==${M.glow}){
          float flicker=1.+.013*sin(uTime*8.2)+.008*sin(uTime*17.9);
          col=t*(meter*4.)*flicker;
          if(p.z>12.&&p.z<12.6)col*=.32+uRadio*.91;
        }
        if(p.y<-.5){
          float mist=smoothstep(12.,192.,-p.y);
          col=mix(col*.59,vec3(.116,.174,.207),mist*.78);
        }
        outColor=vec4(col,1.);
      }`,
  });
  return {material,time,lift,radio,dispose(){material.dispose();stone.dispose();}};
}
