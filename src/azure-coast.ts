import * as THREE from 'three';
import { Paint, sequence, TAU, type Point } from './online-art.ts';

type Clock=THREE.IUniform<number>;
const vertexShader=`varying vec3 world;void main(){
  world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;

/** The surf is below the terrace. The three rings of islands, cumulus and gulls
 *  have separate parallax, even when seen from the far ends of the colonnade. */
export function summerCoast(scene:THREE.Scene,clock:Clock){
  const random=sequence(71893);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(830,48,28),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,vertexShader,
    fragmentShader:`varying vec3 world;
      void main(){
        vec3 dir=normalize(world-cameraPosition);
        float a=dir.y;
        vec3 c=mix(vec3(.715,.937,1.),vec3(.46,.864,1.),smoothstep(-.03,.12,a));
        c=mix(c,vec3(.373,.773,.998),smoothstep(.114,.221,a));
        c=mix(c,vec3(.014,.765,.981),smoothstep(.204,.31,a));
        c=mix(c,vec3(.016,.473,.928),smoothstep(.38,.855,a));
        float sheen=sin(38.*a+sin(dir.x*4.))*sin(6.*a+dir.z*1.4);
        c+=vec3(.047,.025,.007)*sheen;
        c+=vec3(.54,.28,.15)*exp(-8.*distance(dir,normalize(vec3(.57,.31,-.9))));
        gl_FragColor=vec4(sRGBTransferEOTF(vec4(c,1.)).rgb,1.);
      }`
  }));
  sky.name='六月的长晴天';sky.renderOrder=-100;scene.add(sky);
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(1300,1300).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    uniforms:{clock},vertexShader,
    fragmentShader:`
      uniform float clock; varying vec3 world;
      float hash(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.123,.135,.091)); a+=dot(a,a.zyx+19.3);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        float d=abs(ray.y),t=clock*.65;
        vec3 c=mix(vec3(.02,.755,.798),vec3(.04,.906,.996),smoothstep(.004,.047,d));
        c=mix(c,vec3(.0,.553,.98),smoothstep(.07,.18,d));
        c=mix(c,vec3(.008,.34,.792),smoothstep(.14,.52,d));
        vec2 p=world.xz;
        float swell=sin(p.x*.48+p.y*1.63+t*.73)+.4*sin(-p.x*1.183+p.y*3.12+t);
        c+=vec3(.024,.036,.048)*swell;
        for(int i=0;i<2;i++){
          float k=1.+float(i)*1.35;
          vec2 a=vec2(atan(ray.x,-ray.z),d)*vec2(20.,74.)*k;
          float row=floor(a.y);
          a.x+=.28*sin(row*2.+t*.94)+row*2.83;
          float seed=hash(floor(a)+float(i));
          float pulse=.5+.5*sin(seed*117.+t*(.67+seed));
          vec2 uv=abs(fract(a)-.5);
          float glitter=step(.75,seed)*step(uv.x,.09+.193*pulse)*step(uv.y,.097+.085*pulse);
          c=mix(c,vec3(.902,1.,1.),glitter*(.48+.49*pulse)*smoothstep(.005,.024,d));
        }
        gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
      }`
  }));
  sea.name='青柠海 · 潮光';sea.position.y=-1.78;scene.add(sea);

  const land=new Paint();
  // Staggered ridges. The crest is shaded at each bend to give a cut-paper silhouette.
  function island(cx:number,cz:number,r:number,h:number,turn:number){
    const n=33,levels=9;
    let below:Point[]=[], shades:THREE.Color[]=[];
    const rim=Array.from({length:n},()=>.86+random()*.25);
    for(let j=0;j<=levels;j++){
      const f=j/levels;
      const now:Point[]=[],colors:THREE.Color[]=[];
      for(let i=0;i<n;i++){
        const a=i*TAU/n, k=r*(1-Math.pow(f,1.28))*rim[i];
        const u=Math.cos(a)*k+r*.122*f,v=Math.sin(a)*k*.53;
        const height=-2.1+f*(h+.32)+(random()-.5)*.36*Math.sin(f*Math.PI);
        now.push([cx+u*Math.cos(turn)-v*Math.sin(turn),height,cz+u*Math.sin(turn)+v*Math.cos(turn)]);
        const toward=Math.cos(a+turn+1.59), strip=Math.cos(4*a+f*.57);
        const shade=.79+.18*toward+.091*strip+.045*random();
        colors.push(new THREE.Color('#62a42c').lerp(new THREE.Color('#92c733'),f*.83).multiplyScalar(shade));
      }
      if(j)for(let i=0;i<n;i++){
        const a=(i+1)%n;
        land.quad(below[i],below[a],now[a],now[i],shades[i],shades[a],colors[a],colors[i]);
      }
      below=now;shades=colors;
    }
  }
  for(const [x,z,w,h] of [[-53,-52,10,4.8],[-36,-55,9,4.25],[-32,-48,6.8,3.85],[-28,-49,9,5.92],
    [-21,-45,5.7,3.32],[-14,-51,6.25,5.13],[3.3,-54,5.2,3.5],[12,-52,3.4,3.1],[17,-50,5.77,5.28],
    [30,-48,6.9,5.7],[36,-49,5.6,4.44],[52,-55,10,5.34]])island(x,z,w,h,(random()-.5)*.63);
  for(let i=0;i<27;i++){
    const a=.84+i*(TAU-1.68)/26;
    island(Math.sin(a)*54,-Math.cos(a)*54,4+random()*6,2.8+random()*4,a);
  }
  const islands=land.finish(scene,'远山 · 翡翠群岛');
  islands.scale.set(2.04,1.73,2.04);islands.position.y=1.25;

  const cloud=new Paint();
  function puff(x:number,y:number,z:number,w:number,h:number){
    const n=18;
    const profile:[number,number,string][]=[[0,0,'#a8ebff'],[.043,.64,'#c2efff'],[.15,.91,'#daf4ff'],
      [.39,1,'#e8faff'],[.61,.958,'#fffefc'],[.834,.72,'#ffffff'],[.965,.39,'#ffffff'],[1,0,'#ffffff']];
    const point=(j:number,i:number):Point=>[x+Math.sin(TAU*i/n)*w*profile[j][1],y+profile[j][0]*h,z+Math.cos(TAU*i/n)*w*.78*profile[j][1]];
    for(let j=1;j<profile.length;j++)for(let i=0;i<n;i++){
      const base=profile[j-1][2],top=profile[j][2];
      const sun=.987+.08*Math.cos((i+1.88)*TAU/n);
      const low=new THREE.Color(base).multiplyScalar(sun),high=new THREE.Color(top).multiplyScalar(sun+.024);
      cloud.quad(point(j-1,i),point(j-1,i+1),point(j,i+1),point(j,i),low,low,high,high);
    }
  }
  function cloudbank(x:number,y:number,z:number,r:number){
    puff(x,y,z,r*1.045,r*.092);
    for(const [a,b,c,d] of [[-.61,.02,.28,.33],[-.27,.024,.321,.493],[.04,.026,.348,.64],[.38,.012,.3,.432],[.626,.023,.237,.285],[.15,.01,.28,.34]]){
      puff(x+a*r,y+b*r,z+random()*r*.36,c*r,d*r*(1.05+.2*random()));
    }
  }
  for(let i=0;i<27;i++){
    const a=i/27*TAU+.19;
    for(let j=0;j<7;j++){
      const t=a+(random()-.5)*.26;
      puff(173*Math.sin(t),-9-random()*4,-173*Math.cos(t),7+random()*11,13+random()*12);
    }
  }
  cloudbank(-40,20.1,-70,11.8);cloudbank(34.4,18.25,-65,11.4);cloudbank(21.8,11.3,-64,6.36);
  cloudbank(-47,8,-66,6);cloudbank(-16,34,-73,13);
  for(let i=0;i<17;i++){
    const a=.91+i/16*(TAU-1.82);
    cloudbank(85*Math.sin(a),7+random()*27,-85*Math.cos(a),6+random()*14);
  }
  const cumulus=cloud.finish(scene,'奶油云与海上积云');

  const flock: {body:THREE.Group;wings:THREE.Group[];x:number;y:number;z:number;phase:number}[]=[];
  for(const [x,y,z,phase] of [[-1.66,6.79,-15.1,.2],[.52,6.43,-14.9,1.81],[5.05,5.89,-16,2.34],[20.1,6,-19,3.2],[-27,6.12,-12,1.43]]){
    const body=new THREE.Group();body.scale.setScalar(1.31);body.name='白鸥 · '+flock.length;scene.add(body);
    const form=new Paint();
    form.ball(0,0,0,.136,.06,.083,'#ecfdff',7);
    form.ball(-.123,.061,0,.065,.058,.059,'#ffffff',8);
    form.rod([-.178,.052,0],[-.26,.032,0],.014,'#d5a041');
    form.finish(body,'鸥羽');
    const wings:THREE.Group[]=[];
    for(const s of [-1,1]){
      const wing=new THREE.Group();body.add(wing);
      const part=new Paint(),tip='#0a2247';
      part.quad([-.036,.063,.007],[.105,.015,.002],[s*.44,.155,.094],[s*.34,.229,-.088],'#a0d5f9','#efffff','#ffffff','#ffffff');
      part.quad([s*.34,.229,-.088],[s*.44,.155,.094],[s*.695,-.017,.13],[s*.57,.139,.015],tip,'#315584',tip,tip);
      part.finish(wing,'墨色翅尖');wings.push(wing);
    }
    flock.push({body,wings,x,y,z,phase});
  }
  return (time:number)=>{
    cumulus.position.x=Math.sin(time*.022)*2.25;
    for(const {body,wings,x,y,z,phase} of flock){
      const t=time*.054;
      body.position.set(x-21*Math.sin(t)+.52*Math.cos(t*1.4+phase),y+.14*Math.sin(t*6+phase),z-2.9*Math.sin(t*2+phase));
      const flap=Math.sin(time*3.25+phase)*(.15+.21*Math.pow(.5+.5*Math.sin(time*1.5),2));
      body.rotation.z=Math.sin(time*.54+phase)*.106;
      wings[0].rotation.z=-flap;wings[1].rotation.z=flap;
    }
  };
}
