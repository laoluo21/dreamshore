import * as THREE from 'three';
import { groveMaterial } from './horizon-grove.ts';
import { Paint, sequence, TAU, type Point } from './online-art.ts';

const waterLevel=-27;
type Clock=THREE.IUniform<number>;
const vertex=`
  varying vec3 p;
  void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
`;

/** Distances are in the bay's local frame. The slightly elevated vanishing line lets
 * the coast fill the high window without pitching all the furniture towards the eye. */
export function createHorizonCoast(scene:THREE.Scene, clouds:THREE.Texture, clock:Clock){
  const group=new THREE.Group();group.name='白沙湾 · 海面、林岬和沿海高架';
  group.position.set(.38478,1.646,3.678);group.rotation.set(.103,.566,0,'YXZ');scene.add(group);
  const random=sequence(54207);
  const data=new Uint8Array(256*256*4);
  for(let i=0;i<data.length;i++)data[i]=Math.floor(256*random());
  const grain=new THREE.DataTexture(data,256,256);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.generateMipmaps=true;
  grain.magFilter=THREE.LinearFilter;grain.minFilter=THREE.LinearMipmapLinearFilter;grain.needsUpdate=true;
  const sky=new THREE.Mesh(new THREE.SphereGeometry(2320,80,44),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{clouds:{value:clouds},clock},vertexShader:vertex,
    fragmentShader:`
      varying vec3 p;uniform sampler2D clouds;uniform float clock;
      void main(){
        vec3 dir=normalize(p);
        float az=atan(dir.x,-dir.z),alt=asin(dir.y);
        vec2 st=vec2(.475+az*1.348+.009*sin(.029*clock),.049+alt*4.76);
        st.x=1.-abs(mod(st.x,2.)-1.);
        vec3 c=texture2D(clouds,st).rgb;
        c=mix(c,vec3(.017,.274,.86),smoothstep(.78,1.04,st.y));
        c=mix(c,vec3(.054,.41,.997),.27*smoothstep(.026,.113,alt));
        c=mix(vec3(.38,.73,.95),c,smoothstep(-.033,-.006,alt));
        vec2 delta=vec2(az-.211,alt-.18);
        float r=length(delta),angle=atan(delta.y,delta.x);
        float ray=pow(abs(cos(angle*6.+.18)),26.)+.15*pow(abs(cos(angle*12.)),10.);
        vec3 flare=vec3(1.,.969,.831)*(14.*exp(-r*156.)+1.06*ray*exp(-r*76.)+.51*exp(-r*20.));
        gl_FragColor=vec4(c*1.1+flare,1.);
      }`
  }));
  sky.name='午前积云 · 山脊上方的太阳';sky.renderOrder=-50;sky.frustumCulled=false;group.add(sky);
  const boatPos={value:new THREE.Vector3(24,-186,1)};
  const sea=new THREE.Mesh(new THREE.PlaneGeometry(3650,3400).rotateX(-Math.PI/2).translate(0,waterLevel,-500),new THREE.ShaderMaterial({
    uniforms:{clock,grain:{value:grain},boat:boatPos},vertexShader:vertex,
    fragmentShader:`
      varying vec3 p;uniform float clock;uniform vec3 boat;uniform sampler2D grain;
      float noise(vec2 st){return textureLod(grain,st/256.,0.).r;}
      void main(){
        vec2 q=p.xz;float d=length(q),time=.65*clock;
        float angle=atan(q.x,-q.y);
        // The grazing view compresses the waves in depth. Filter that axis
        // separately so the specular line breaks into individual highlights.
        vec2 s=vec2(angle*215.,log(max(d,1.))*57.);
        float swell=noise(s*.129+vec2(time*.057,-time*.17));
        float mid=noise(s*vec2(.94,1.46)+vec2(-.15*time,.39*time)+swell*2.);
        float chop=noise(s*vec2(2.43,3.79)+vec2(.81*time,-time)+mid*1.3);
        float froth=noise(s*vec2(4.3,6.7)+vec2(-time,time*.63)+chop*.86);
        float w=.43*chop+.27*mid+.3*froth;
        vec3 color=mix(vec3(.003,.164,.433),vec3(.05,.461,.805),smoothstep(158.,527.,d));
        float edge=length((q-vec2(-83.,-320.))/vec2(99.,83.));
        float shallow=1.-smoothstep(.83,1.71,edge+.051*(.5-swell));
        float outer=1.-smoothstep(92.,204.,d+12.*swell+5.*sin(q.x*.129));
        color=mix(color,vec3(.006,.644,.748),max(outer,shallow));
        color=mix(color,vec3(.53,.957,.845),.72*(1.-smoothstep(.902,1.086,edge-.046*w)));
        float cove=1.-smoothstep(.92,1.17,edge+.059*w);
        color*=vec3(1.)-vec3(.61,.56,.39)*cove;
        color*=.681+.39*w+.23*swell+.09*mid;
        float a=(angle-.212+(mid-.5)*.061+.008*sin(d*.089));
        float lobe=exp(-pow(abs(a)*23.,1.66));
        float flash=pow(max(0.,(w-.392)*2.25),3.27);
        color+=vec3(1.,.987,.906)*(lobe*(.217+2.18*flash)+pow(lobe,.28)*flash*.051);
        color+=vec3(.36,.66,.91)*.54*smoothstep(298.,1290.,d);
        color+=vec3(.22,.32,.37)*(smoothstep(.78,.94,w)+.04*pow(chop,2.8));
        vec2 b=boat.xy-q;vec2 tangent=normalize(vec2(1.45,-1.04));
        float along=dot(b,tangent),across=abs(dot(b,vec2(-tangent.y,tangent.x)));
        float trail=max(0.,along);
        float path=across-.091*trail-(swell-.37)*.67;
        float wake=exp(-abs(path)*2.6/(1.+trail*.012))+.48*exp(-across*.59);
        float churn=exp(-across*.71)*exp(-.167*trail)*1.42;
        color+=vec3(.86,1.,.975)*(wake+churn)*smoothstep(-1.6,.4,along)*exp(-trail*.032)*(.07+1.8*w)*boat.z*1.66;
        gl_FragColor=vec4(color,1.);
      }`
  }));
  sea.name='透明浅滩 · 浪花和快艇尾波';group.add(sea);
  const boat=makeLaunch(group);
  makeIslands(group,grain,random);makeBridge(group);
  return (time:number)=>{
    const t=THREE.MathUtils.euclideanModulo(time+30,79);
    const x=20.6+1.45*(t-30),z=-214-1.04*(t-30);
    const visible=THREE.MathUtils.smoothstep(t,0,5)*(1-THREE.MathUtils.smoothstep(t,70,79));
    boat.position.set(x,waterLevel+.109*Math.sin(time*2.3),z);
    boat.rotation.set(.009*Math.cos(time*2),-.949,.031*Math.sin(3.4*time));
    boat.scale.setScalar(Math.max(visible,.0001));boat.visible=visible>0;
    boatPos.value.set(x,z,visible);
  };
}

function makeLaunch(parent:THREE.Group) {
  const boat=new THREE.Group();boat.name='潮汐号 · 白色快艇';parent.add(boat);
  const hull=new Paint();
  hull.ball(0,.19,0,.746,.458,2.43,'#f3fdff',12);
  hull.ball(0,.594,-.12,.588,.305,.961,'#fdffff',10);
  hull.ball(0,.699,-.301,.558,.241,.533,'#1d6f9d',9);
  hull.finish(boat,'快艇船舱');
  return boat;
}

function makeBridge(group:THREE.Group){
  const route=new THREE.CatmullRomCurve3([
    [174,-106],[95,-152],[56,-188],[27,-237],[18,-263],[28,-302],[40,-348],
    [37,-391],[32,-449],[46,-494],[80,-532]
  ].map(([x,z])=>new THREE.Vector3(x,waterLevel+5.3,z)));
  const mesh=new Paint();
  const edge=(t:number,s:number,h:number):Point=>{
    const p=route.getPointAt(t),a=route.getTangentAt(t);
    return [p.x-a.z*s,p.y+h,p.z+a.x*s];
  };
  for(let i=0;i<174;i++){
    const a=i/174,b=(i+1)/174;
    const top=(w:number,h:number,colour:string)=>mesh.quad(edge(a,-w,h),edge(a,w,h),edge(b,w,h),edge(b,-w,h),colour);
    top(1.318,0,'#879da8');top(.05,.023,'#f6ead9');
    for(const s of [-1,1]){
      const x=s*1.31;
      mesh.quad(edge(a,x,.143),edge(a,x,-.79),edge(b,x,-.79),edge(b,x,.143),'#eef9ff','#6b8a9f','#7294b0','#f8fcff');
      mesh.quad(edge(a,x,.061),edge(b,x,.061),edge(b,x*.83,.061),edge(a,x*.83,.061),'#ffffff');
      mesh.quad(edge(a,x,-.79),edge(a,x*.55,-1.16),edge(b,x*.55,-1.16),edge(b,x,-.79),'#5e7d91');
    }
  }
  for(let i=0;i<51;i++){
    const t=(i+.5)/51;
    for(const side of [-1,1]){
      const q=side*.63;
      mesh.rod(edge(t,q,-5.48),edge(t,q,-1.08),.259,'#93acbd',8);
      mesh.rod(edge(t,q,-1.88),edge(t,side*1.15,-.71),.327,'#a3bdca',7);
      const [x,,z]=edge(t,q,-5.3);
      mesh.quad([x-.38,-26.974,z],[x+.29,-26.974,z],[x-2.4,-26.974,z+4],[x-3.3,-26.974,z+4],'#16364f');
      const far=1.138;
      mesh.quad([x-.36,-26.974,z],[x+.36,-26.974,z],[x*far+1.12,-26.974,z*far],[x*far-1.12,-26.974,z*far],'#033454','#0e4660','#4282a1','#4282a1');
    }
  }
  for(let i=0;i<25;i++){
    const t=(i+.3)/25,side=i%2===0?1:-1;
    const [x,y,z]=edge(t,side*.59,.158);
    mesh.box(x,y,z,.43,.26,.61,i%6===1?'#e88354':i%3===1?'#fff2db':'#597594');
  }
  // Footings cast soft, broken reflections at water level.
  const deck=mesh.finish(group,'沿着岛屿拐弯的跨海长桥');
  deck.material.transparent=true;deck.material.depthWrite=true;
  deck.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 at;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nat=position;');
    shader.fragmentShader='varying vec3 at;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(at.y < -26.97 && at.y > -26.98)diffuseColor.a=.118+.219*abs(sin(1.17*at.z+5.*sin(at.x*5.)));
      else outgoingLight=mix(outgoingLight,vec3(.23,.56,.84),smoothstep(160.,690.,-at.z)*.69);
      #include <opaque_fragment>`);
  };
}


function makeIslands(parent:THREE.Group,grain:THREE.Texture,random:()=>number){
  const canopy=groveMaterial();
  const landMat=new THREE.ShaderMaterial({
    vertexColors:true,side:THREE.DoubleSide,uniforms:{grain:{value:grain}},
    vertexShader:`varying vec3 v;varying vec3 c;
      void main(){
        c=color*(.63+.7*max(0.,dot(normal,normalize(vec3(.64,.61,-.35)))));
        v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`varying vec3 v;varying vec3 c;uniform sampler2D grain;
      void main(){
        vec2 coord=v.xz+v.y*.52;
        float n=texture2D(grain,coord*.014).x;
        vec3 shade=c*(.715+n*.39+.24*texture2D(grain,coord*.074).r);
        shade+=vec3(.12,.14,.073)*(1.-smoothstep(.02,.41,abs(v.y+27.)));
        gl_FragColor=vec4(shade,1.);
      }`
  });
  const island=(name:string,cx:number,d:number,rx:number,rz:number,h:number,count:number,scale:number,beach=false)=>{
    const step=count?72:48;
    const g=new THREE.PlaneGeometry(2*rx,2*rz,step,step).rotateX(-Math.PI/2);
    const pos=g.attributes.position,colors:number[]=[];
    function height(x:number,z:number){
      const r=Math.hypot(x/rx,z/rz);
      const detail=Math.sin(x*17/rx+z*2/rz)*.059+.023*Math.sin(z*39/rz+x*26/rx)+.066*Math.sin(z*8/rz+x*9/rx);
      const crest=Math.max(-.21,.914-r+detail*Math.min(1,(1-r)*3));
      const y=h*(Math.max(0,crest)**.86*(1+detail+.061*Math.sin(x*.87+z*1.04))+Math.min(0,crest)*2);
      return beach&&z>0&&x<52&&y>0?y*(.25+.75*THREE.MathUtils.smoothstep(y,2,10)):y;
    }
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),z=pos.getZ(i),y=height(x,z);
      pos.setXYZ(i,x+cx,waterLevel+y,z-d);
      const c=new THREE.Color(y<.85&&beach?'#ffeab6':y<1.4?'#777f77':'#236846');
      c.lerp(new THREE.Color('#7dbee8'),Math.min(.9,(d/1400)**1.25));
      colors.push(c.r,c.g,c.b);
    }
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();
    const m=new THREE.Mesh(g,landMat);m.name=name;parent.add(m);
    if(!count)return;
    forest(name,count,scale,()=>{
      const x=(2*random()-1)*rx,z=(2*random()-1)*rz,y=height(x,z);
      return y>(beach?1.54:.99)?[x+cx,waterLevel+y,z-d]:null;
    });
  };
  function forest(name:string,count:number,scale:number,place:()=>Point|null){
    const crown=new THREE.PlaneGeometry(2.47,2.47);
    const trees=new THREE.InstancedMesh(crown,canopy,count);
    const transform=new THREE.Object3D();
    for(let i=0;i<count;i++){
      const point=place();
      if(!point){i--;continue;}
      const s=scale*(.34+random()*.86);
      transform.position.set(point[0],point[1]+s*.37,point[2]);
      transform.scale.set(s,s*(.62+random()*.65),s*.925);
      transform.rotation.set(0,TAU*random(),0);
      transform.updateMatrix();trees.setMatrixAt(i,transform.matrix);
      const light=.54+random()*.94;
      trees.setColorAt(i,new THREE.Color(.67+.6*random(),.79+.45*random(),.73+.46*random()).multiplyScalar(light));
    }
    trees.name=name+' · 林冠';parent.add(trees);
  }
  island('薄雾群山',-202,1041,391,209,42,0,1);
  island('远岬',-109,748,175,168,26,0,1);
  island('银色远岛',277,932,171,170,31,0,1);
  island('浮在海上的小岛',82,538,29,57,12.5,1230,1.18);
  island('白沙湾北岸',-83,320,100,82,17,3200,1.78,true);
  island('长桥尽头',-44,593,103,115,18,510,2.7);
  island('西侧青山',-185,174,140,105,24,980,2.51,true);
  island('灯塔半岛',236,331,113,99,15,840,2.27,true);
  island('一粒绿岛',197,526,39,63,11,275,2.57);
  // A forested cliff immediately below the window. The steep drop opens up
  // as the visitor approaches the sill and reveals a tiny beach at the foot.
  function cliff(x:number,z:number){
    const north=-38+6*Math.sin(x*.126)+3*Math.cos(.29*x);
    const crown=19.26-x*.146+1.127*Math.sin(x*.44+z*.228)+.6*Math.sin(.747*x-z*.35);
    return Math.min(23.8,crown)-25*(1-THREE.MathUtils.smoothstep(z,north-16,north+4));
  }
  const land=new THREE.PlaneGeometry(154,65,103,64).rotateX(-Math.PI/2).translate(0,0,-34);
  const p=land.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,waterLevel+cliff(p.getX(i),p.getZ(i)));
  land.computeVertexNormals();
  const undergrowth=[];
  for(let i=0;i<p.count;i++){
    const f=.45+.78*Math.abs(Math.sin(p.getX(i)*5.217+p.getY(i)*3.01));
    undergrowth.push(.024*f,.087*f,.034*f);
  }
  land.setAttribute('color',new THREE.Float32BufferAttribute(undergrowth,3));
  const base=new THREE.Mesh(land,landMat);
  base.name='门前山崖';parent.add(base);
  forest('阳光中的雨林',4700,.893,()=>{
    const x=(random()-.5)*98,z=-8-random()*43,h=cliff(x,z);
    return h>1?[x,waterLevel+h,z]:null;
  });
  // A second, lower layer conceals the ground even at the steepest viewing angles.
  forest('悬崖灌木',4790,.713,()=>{
    const x=(random()-.5)*72,z=-5-random()*36,h=cliff(x,z);
    return h>.1?[x,waterLevel+h-.24,z]:null;
  });
  island('东岸岬角',218,103,96,76,20,1260,1.99);
  const village=new Paint();
  for(let i=0;i<84;i++){
    const a=.27+1.17*random(),w=.68+random()*.147,x=100*w*Math.cos(a),z=82*w*Math.sin(a);
    const h=1.41+random()*2.26,y=waterLevel+.21+Math.pow(.843-w,1.08)*13.46;
    const u=x-83,v=z-320;
    village.box(u,y+h/2,v,2.6,h,2.1,'#d2dfdb','#f5f3e9','#80a7af');
    village.box(u,y+h,v,2.78,.185,2.23,i%7?'#9eb6ba':'#e7a078');
    for(const off of [-.67,.24,.89])village.box(u+off,y+h*.65,v+1.06,.34,.41,.02,'#4a757f');
  }
  village.finish(parent,'海边的白房子');
}
