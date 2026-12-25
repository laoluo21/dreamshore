import * as THREE from 'three';
import { Paint, Sparks, glowMap, TAU, type Point } from './online-art.ts';
import { addGrandPiano } from './pixel-piano.ts';
import { createPixelStage } from './pixel-stage.ts';
import { summerCoast } from './azure-coast.ts';
import { garden, back } from './azure-garden.ts';
import type { ThemeRoom } from './room-kit.ts';

const amber='#e58419',orange='#c74812',lemon='#ffcf3c',silk='#fff7cc',light='#fffde8';
type Clock=THREE.IUniform<number>;
type Solid=(x:number,z:number,w:number,d:number)=>void;
function teatime(parent:THREE.Object3D,clock:Clock,solid:Solid,x:number,z:number){
  const p=new Paint(),flashes=new Sparks(),s=.62;
  p.turn(x,z,[[.04,.061,orange],[.209,.067,lemon],[.239,.116,amber],[.308,.08,silk],
    [.716,.069,amber],[.761,.133,lemon],[.83,.413,orange],[.856,s,lemon],[.882,s,light],[.892,0,silk]],36,1,.75);
  for(let i=0;i<4;i++){
    const a=(i+.5)*Math.PI/2;
    const point=(r:number,h:number):Point=>[x+Math.sin(a)*r,h,z+Math.cos(a)*r];
    const bend=[point(.034,.28),point(.176,.236),point(.23,.16),point(.29,.059),point(.419,.041)];
    for(let j=1;j<bend.length;j++)p.rod(bend[j-1],bend[j],.035,amber);
    p.ball(...bend[4],.047,.039,.048,orange);
  }
  for(let i=0;i<80;i++){
    const a=i*TAU/80,b=(i+1)*TAU/80;
    const edge=(a:number,h:number,r:number):Point=>[x+Math.sin(a)*r,h,z+Math.cos(a)*r];
    const yellow=(Math.floor(i/4)%2)===1;
    const fade=yellow?lemon:silk,middle=yellow?'#ffab0b':'#fff4a0';
    const band=(a:number)=>edge(a,.531+.029*Math.cos(a*10),.646+.026*Math.cos(a*10));
    p.quad(edge(a,.893,s),edge(b,.893,s),edge(b,.898,.001),edge(a,.898,.001),fade,fade,light,silk);
    p.quad(edge(a,.886,s),edge(b,.886,s),band(b),band(a),fade,fade,middle,yellow?amber:lemon);
    p.rod(band(a),band(b),.009,'#fff2ae',5);
  }
  p.turn(x,z,[[.847,.627,orange],[.869,.632,amber],[.884,.624,lemon]],42,1,.5);
  const chairs=[];
  for(const side of [-1,1]){
    const cx=x+side*.934;
    for(const i of [-1,1])for(const j of [-1,1]){
      const foot:Point=[cx+i*.181,.019,z+j*.184];
      p.rod(foot,[cx+i*.151,.473,z+j*.159],.025,amber);
      p.ball(...foot,.031,.028,.031,orange);
    }
    p.turn(cx,z,[[.396,.209,orange],[.42,.243,amber],[.447,.242,lemon],[.462,.241,'#fd8134'],
      [.475,.236,'#ffb477'],[.511,.206,'#ffde7f'],[.521,0,'#fff4a5']],19,1,.42);
    const bx=cx+.191*side;
    for(const n of [-1,1]){
      p.rod([bx,.431,z+n*.179],[bx+side*.061,.883,z+n*.178],.024,orange);
      p.rod([bx,.463,z+n*.174],[bx+side*.061,.902,z+n*.166],.014,lemon);
    }
    for(let j=0;j<18;j++){
      const at=(a:number,r:number):Point=>[bx+.06*side-side*.072*Math.sin(a)*r,.839+r*.268*Math.cos(a),z+r*.194*Math.sin(a)];
      const a=j*TAU/18,b=(j+1)*TAU/18;
      p.quad(at(a,0),at(a,.93),at(b,.93),at(b,0),silk,amber,'#ffa457',lemon);
      p.rod(at(a,1),at(b,1),.025,orange);
      p.rod(at(a,.886),at(b,.886),.012,lemon);
    }
    flashes.add(bx,.875,z+.075,.35,.35,'#fff2ac',1.35,side+1.25);
    chairs.push({position:new THREE.Vector3(cx,1.236,z),yaw:side*1.24,pitch:-.164,label:'在花廊下坐一会儿'});
    solid(cx,z,.429,.429);
  }
  solid(x,z,1.165,1.163);
  flashes.add(x+.439,.908,z+.429,.686,.686,'#fffbb6',1.62,1.34);
  flashes.finish(parent,'茶桌上的阳光',glowMap(true),clock);
  p.finish(parent,'柠檬黄条纹桌布与两把金椅');
  return chairs;
}

function voile(scene:THREE.Scene,clock:Clock){
  // Pleated fabric panels gathered around the two outer pillars. Their hems
  // drift further than the points stitched to the rail.
  for(const s of [-1,1]){
    const fabric=new THREE.Mesh(new THREE.PlaneGeometry(1,1,32,30),new THREE.ShaderMaterial({
      uniforms:{clock,side:{value:s}},
      vertexShader:`uniform float clock,side;varying vec2 v;varying float fold;
        void main(){
          v=uv;float f=1.-uv.y;
          float wind=sin(clock*1.17+uv.x*2.2+f*2.4+side)*f;
          fold=sin(31.4*uv.x+.88*wind);
          float x=3.29-uv.x*(.72+.24*sin(f*3.8)+.86*pow(f,3.2))+.094*wind;
          vec3 p=vec3(x*side,3.19-f*3.12+.058*wind,.944+.13*fold+.31*wind+.338*f);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`varying vec2 v;varying float fold;
        void main(){
          vec3 c=mix(vec3(.555,.76,1.),vec3(1.),.5+.5*fold);
          float a=.23+.074*fold+.091*step(.989,v.x)+.14*step(v.y,.021)+.04*sin(v.x*72.);
          gl_FragColor=vec4(c,a);
        }`,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true
    }));
    fabric.name='海风中的薄纱';fabric.frustumCulled=false;fabric.renderOrder=3;scene.add(fabric);
  }
}

export function createAzureRoom(scene:THREE.Scene):ThemeRoom{
  const clock={value:0};
  scene.background=new THREE.Color('#a8eafc');
  const render=createPixelStage(scene,clock,{height:316,floor:0,extent:[-7.05,7.05,back-.084,6.66],bloom:.59,outline:.123});
  const coast=summerCoast(scene,clock);
  const colliders:THREE.Box3[]=[];
  const solid=(x:number,z:number,w:number,d:number)=>colliders.push(new THREE.Box3(
    new THREE.Vector3(x-w/2,-.25,z-d/2),new THREE.Vector3(x+w/2,3.6,z+d/2)
  ));
  garden(scene,clock,solid);
  voile(scene,clock);
  const bistro=teatime(scene,clock,solid,-2.766,-.694);
  teatime(scene,clock,solid,4.273,3.456).forEach(s=>bistro.push(s));
  const piano=addGrandPiano(scene,{x:.811,y:.011,z:-.21,yaw:-.968,scale:.809,blue:true});
  const update=(t:number)=>{const time=clock.value=Math.floor(t*16)/16;coast(time);piano.update(time);};
  update(.4);
  return {
    id:'azure',name:'海风奏鸣曲',english:'SONATA BY THE SEA',time:'10:08',
    entry:{position:[0,1.7,4.55],yaw:0,pitch:-.139},
    bounds:{minX:-6.684,maxX:6.684,minZ:back+.349,maxZ:5.672},colliders,
    blocks:piano.blocks,
    seat(point){return piano.seat(point)??bistro.find(s=>Math.hypot(s.position.x-point.x,s.position.z-point.z)<.882);},
    update,...render
  };
}
