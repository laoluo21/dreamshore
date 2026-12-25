import * as THREE from 'three';
import { canvasArt } from './horizon-desktop.ts';
import type { DeskComputer } from './room-kit.ts';

// The light shafts and the little cluster of glass bubbles stay in motion even
// when the chair is empty. The canvas holds just the foreground of the desktop.
const wallpaper = /* glsl */ `
  varying vec2 v;
  uniform sampler2D desktop;
  uniform float clock;
  uniform bool awake;

  vec3 pearl(vec3 water, vec2 p, float size) {
    vec2 q=p/size;
    float radius=length(q);
    float edge=smoothstep(.69,1.,radius);
    float glint=max(0.,1.-length((q-vec2(-.33,.48))*vec2(1.,1.25)));
    vec3 glass=mix(vec3(.018,.11,.27),vec3(.24,.94,1.),clamp(.38-.6*q.y+.3*q.x,0.,1.));
    glass+=vec3(.7,.96,1.)*(edge+.93*pow(glint,4.)+.49*max(0.,q.y-.31));
    return mix(water,glass,1.-smoothstep(.91,1.03,radius));
  }

  void main() {
    vec2 edge=abs(v-.5)-vec2(.451,.435);
    if(length(max(edge*vec2(1.33,1.),0.))>.065)discard;
    vec2 p=(v-vec2(.475,.50))*vec2(1.33,1.);
    float r=length(p);
    float a=atan(p.y,p.x)+.045*sin(clock*.42+r*3.)+.075*sin(r*6.+clock*.15);
    float light=.5+.5*cos(12.*a+1.85*sin(a*5.+.24*clock));
    float streak=.5+.5*cos(31.*a+2.*sin(8.*a+.1*clock)-3.*r);
    float ray=pow(light,7.)*(.43+.57*streak)+.24*pow(streak,9.);
    float flare=1./(1.+49.*r*r);
    vec3 water=mix(vec3(.005,.047,.42),vec3(.009,.32,.78),clamp(.44-.49*p.x-.36*p.y,0.,1.));
    water+=vec3(.15,.46,.41)*(ray*exp(-3.8*r)+.92*flare);
    water+=vec3(.52,.75,.8)*exp(-18.*abs(p.y-.17*p.x+.08*p.x*p.x)-4.*r);
    vec2 drift=.004*vec2(sin(.5*clock),cos(.69*clock));
    water=pearl(water,p+vec2(.043,.008)+drift,.036);
    water=pearl(water,p-vec2(.042,.027)-drift,.05);
    water=pearl(water,p+vec2(-.003,.026)+drift,.043);
    water=pearl(water,p-vec2(.114,.09)-drift,.014);
    if(awake) {
      vec4 ui=texture2D(desktop,v);
      water=mix(water,ui.rgb,ui.a);
    }
    float sheen=smoothstep(.64,1.12,v.y-.29*v.x);
    gl_FragColor=vec4(water*1.1+vec3(.04,.085,.12)*sheen,1.);
  }
`;

export function lagoonComputer(parent: THREE.Group, photo: THREE.Texture) {
  const {ctx:c,texture}=canvasArt(800,600);
  const material=new THREE.ShaderMaterial({
    uniforms:{
      desktop:{value:texture},clock:{value:0},awake:{value:false},
      // Keep the source photo under the same room-cache ownership as its canvas.
      albumPhoto:{value:photo},
    },
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:wallpaper,
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.467,.357),material);
  screen.name='潮汐终端 · 第十一观测站';
  screen.userData.dynamic=true; // Preserve the original UV raycast target during furniture batching.
  parent.add(screen);

  const tau=2*Math.PI;
  let app=0,page=0,listening=false,frame=0;
  const gradient=(y:number,h:number,...colors:string[])=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  };
  function box(x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient,line?:string) {
    c.beginPath();c.roundRect(x,y,w,h,r);
    c.fillStyle=fill;c.fill();
    if(line){c.strokeStyle=line;c.lineWidth=2;c.stroke();}
  }
  function text(s:string,x:number,y:number,size:number,color='#083c61',center=false,weight=500) {
    c.fillStyle=color;c.font=weight+' '+size+'px "PingFang SC", "Microsoft YaHei", sans-serif';
    c.textAlign=center?'center':'left';c.fillText(s,x,y);
  }
  function button(label:string,x:number,y:number,w:number) {
    box(x,y,w,45,23,gradient(y,45,'#efffff','#6ce3ed','#28a7d6','#7de9fa'),'#298cbd');
    text(label,x+w/2,y+30,22,'#073b64',true,600);
  }
  function shortcuts() {
    const labels=['观测图鉴','水听器','漂流信件'];
    labels.forEach((label,i)=>{
      c.save();c.translate(78,75+146*i);
      if(app===i+1)box(-65,-53,130,136,17,'#c2ffff27','#c2ffff8c');
      c.shadowColor='#00275fb0';c.shadowBlur=7;c.shadowOffsetY=4;
      const enamel=gradient(-33,67,'#fff','#e2f9ff','#92e2f6','#70bbdc');
      if(i===0) {
        c.rotate(-.12);
        box(-34,-34,68,73,7,'#1174ad','#9ef4ff');
        box(-32,-32,67,66,5,enamel,'white');c.shadowBlur=c.shadowOffsetY=0;
        box(-23,-31,6,65,2,'#189ec0');
        box(-10,-25,37,44,3,gradient(-25,44,'#00cfdd','#0857a5'));
        c.fillStyle='#fffbca';c.beginPath();c.ellipse(6,-3,10,6,-.25,0,tau);
        c.moveTo(13,-5);c.lineTo(22,-12);c.lineTo(22,0);c.fill();
        box(-10,23,26,3,1,'#168fbf');
      } else if(i===1) {
        c.beginPath();c.arc(0,1,34,Math.PI,tau);c.strokeStyle=enamel;c.lineWidth=11;c.stroke();
        for(const side of [-1,1]) {
          box(side*32-11,-3,22,37,10,enamel,'#f6ffff');
          box(side*23-6,-6,12,42,6,listening?'#7dffe6':'#144986','#317c9a');
        }
      } else {
        box(-40,-23,80,57,6,enamel,'#efffff');
        c.shadowBlur=c.shadowOffsetY=0;
        c.beginPath();c.moveTo(-39,-20);c.lineTo(0,9);c.lineTo(39,-20);
        c.fillStyle='#f5ffff';c.fill();c.strokeStyle='#3689b8';c.lineWidth=3;c.stroke();
        box(-9,2,18,18,9,'#ff926f','#fff8c0');
      }
      c.restore();
      c.shadowColor='#002058';c.shadowBlur=5;c.shadowOffsetY=2;
      text((i+1)+'  '+label,78,145+i*146,22,'white',true,600);
      c.shadowBlur=c.shadowOffsetY=0;
    });
    box(0,547,800,53,0,gradient(547,53,'#e0fcffeb','#a6e6f8ed','#70bcdfee'),'#bdf9ff');
    text('第 11 观测站',34,583,24,'#06456c',false,600);
    if(listening)text('♫   水听器已接通',234,582,21);
    text(app?'0   关闭窗口':'08 : 17',678,582,22,'#06456c',true);
  }

  // Illustrations on two of the three field cards, drawn in the space of the
  // porthole. The middle card holds the actual reef photograph from this room.
  function fieldCard() {
    c.save();c.translate(192,133);
    c.beginPath();c.roundRect(0,0,534,291,10);c.clip();
    c.fillStyle=gradient(0,291,'#5cdafa','#127aae','#043c77');c.fillRect(0,0,534,291);
    if(page===1&&photo.image?.width&&photo.image?.height) {
      const {width,height}=photo.image;
      const scale=Math.max(534/width,291/height);
      c.drawImage(photo.image,(534-width*scale)/2,(291-height*scale)/2,width*scale,height*scale);
    } else {
      for(let i=0;i<9;i++) {
        const x=i*72-90;
        c.beginPath();c.moveTo(x,0);c.lineTo(x+38,0);c.lineTo(x*1.6-230,291);c.closePath();
        c.fillStyle='#baefff20';c.fill();
      }
      if(page===0) {
        c.save();c.translate(264,130);c.rotate(-.16);
        c.beginPath();
        for(const sign of [1,-1]){
          c.save();c.scale(sign,1);c.moveTo(0,-55);
          c.bezierCurveTo(11,-56,18,-55,22,-73);c.quadraticCurveTo(38,-61,32,-45);
          c.bezierCurveTo(84,-41,132,-90,200,-89);
          c.bezierCurveTo(157,-71,135,4,79,20);c.quadraticCurveTo(18,38,0,67);
          c.restore();
        }
        c.fillStyle=gradient(-85,145,'#00234d','#0a4573','#12859b');c.fill();
        c.beginPath();c.moveTo(-6,58);c.quadraticCurveTo(0,119,51,154);c.quadraticCurveTo(4,116,5,57);
        c.fillStyle='#0c6d88';c.fill();
        for(const sign of [1,-1]) {
          c.save();c.scale(sign,1);
          c.beginPath();c.moveTo(20,-36);c.quadraticCurveTo(58,-32,102,-56);
          c.quadraticCurveTo(47,-18,31,-6);c.fillStyle='#70c5d399';c.fill();
          for(let j=0;j<8;j++) {
            c.beginPath();c.arc(32+j*8,-25-j*3+Math.sin(j*2)*5,1+j%3,0,tau);
            c.fillStyle='#dcffffb0';c.fill();
          }
          c.restore();
        }
        c.restore();
      }
      const count=page===0?9:37;
      for(let i=0;i<count;i++) {
        c.save();c.translate(14+i*137%519,(page===0?213:123)+Math.sin(i*3.2)*39+i*31%94-28);
        c.rotate(-.16+.19*Math.sin(i));const size=page===0 ? .39 : .46+(i%5)*.16;
        c.scale(size,size);
        c.fillStyle=gradient(-9,18,'#3a8195','#ddfff8','#6eabc8');
        c.beginPath();c.moveTo(-25,0);c.quadraticCurveTo(-8,-17,18,-2);c.lineTo(30,-10);
        c.lineTo(26,0);c.lineTo(30,10);c.lineTo(18,2);c.quadraticCurveTo(-8,17,-25,0);c.fill();
        c.fillStyle='#153a63';c.beginPath();c.arc(-15,-1,2,0,tau);c.fill();c.restore();
      }
    }
    c.restore();
    text(['蝠鲼掠过天窗','窗下的珊瑚礁','银色的鱼群'][page],205,478,27);
    button('下一张  ›',598,446,124);
  }
  function hydrophone() {
    box(192,136,534,213,13,gradient(136,213,'#032951','#0b5681'),'#ebffff');
    text('水下声道   /   01',218,179,25,'#c1f5ff');
    for(let i=0;i<64;i++){
      const gain=Math.sin(i*.21+frame*.31)*Math.cos(i*.38-frame*.15);
      const h=listening?6+43*Math.abs(gain):2;
      box(220+i*7.5,262-h,4,2*h,2,'#8cf4df');
    }
    text(listening?'闭上眼睛。听见海底的回声了吗？':'水下声道已断开。',459,404,26,'#104967',true);
    button(listening?'断开水听器':'接通水听器',371,440,176);
  }
  function letter() {
    text('来自桥那头',205,166,26);
    text('2002 年 8 月 17 日',502,166,22,'#417592');
    box(202,184,513,2,1,'#96c4d0');
    [
      '那瓶蓝色的汽水，我收到了。',
      '我把回信卷好，塞进了空瓶子。',
      '如果你看见一只很大的蝠鲼，',
      '记得替我谢谢它。',
      '它游了一整夜，才找到你的窗户。',
    ].forEach((s,i)=>text(s,208,234+i*54,27));
  }
  function draw() {
    c.clearRect(0,0,800,600);
    shortcuts();
    if(app){
      c.shadowColor='#01264a99';c.shadowBlur=14;c.shadowOffsetY=7;
      box(169,57,580,458,20,gradient(57,458,'#f7ffff','#e4f6fc','#cfedfa'),'#c2faff');
      c.shadowBlur=c.shadowOffsetY=0;
      box(174,62,570,49,16,gradient(62,49,'#ddfcff','#76dbe6','#24a8d2','#46c7de'),'#fff');
      text(['','观测图鉴    '+(page+1)+' / 3','水听器','漂流信件'][app],195,96,25,'#05375e',false,600);
      box(700,67,37,37,19,gradient(67,37,'#ffe6c0','#f77454','#ff997a'),'#fff');
      text('×',719,96,32,'#713428',true);
      if(app===1)fieldCard();
      else if(app===2)hydrophone();
      else letter();
    }
    texture.needsUpdate=true;
  }
  const desktop:DeskComputer={
    setActive(active){
      material.uniforms.awake.value=active;app=page=0;listening=false;
      if(active)draw();
    },
    get headphones(){return listening;},
    choose(id){
      if(id===1){page=app===1?(page+1)%3:0;app=1;}
      else if(id===2){listening=!listening;app=2;}
      else if(id===3)app=app===3?0:3;
      else app=0;
      draw();
    },
    pick(ray){
      const uv=ray.intersectObject(screen,false)[0]?.uv;
      if(!uv)return;
      const x=uv.x*800,y=(1-uv.y)*600;
      if(x<156&&y>=16&&y<454)return 1+Math.floor((y-16)/146);
      if(app&&x>=681&&y<125)return 0;
      if(y>547&&x>575)return 0;
      if(x>169&&x<749&&y>118&&y<515&&(app===1||app===2))return app;
      return 0;
    },
  };
  return {screen,desktop,update(t:number){
    material.uniforms.clock.value=t;
    if(app!==2||!listening||!material.uniforms.awake.value)return;
    const next=Math.floor(t*12);
    if(frame!==next){frame=next;draw();}
  }};
}
