import * as THREE from 'three';
import type { DeskComputer } from './room-kit.ts';

export function canvasArt(w:number,h:number){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d')!;
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return {canvas,ctx,texture};
}

/** The monitor stays in the room. Its physical screen is the hit target, including on touch. */
export function summerComputer(parent:THREE.Group,photo:THREE.Texture,sky:THREE.Texture,bridge:THREE.Texture,phones:THREE.Object3D) {
  const {ctx:c,texture}=canvasArt(800,600);
  const material=new THREE.ShaderMaterial({
    uniforms:{desktop:{value:texture}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;uniform sampler2D desktop;
    void main(){
      vec2 p=abs(v-.5)-vec2(.451,.435);
      if(length(max(p*vec2(1.33,1.),0.))>.065)discard;
      vec3 ink=texture2D(desktop,v).rgb;
      float sheen=smoothstep(.68,.95,v.y-.24*v.x);
      gl_FragColor=vec4(ink*1.26+vec3(.039,.09,.16)*sheen,1.);
    }`
  });
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.467,.357),material);
  const a=.71;
  screen.name='晴空桌面 · 2002 年暑假';
  screen.position.set(-1.40+Math.sin(a)*.129,1.066,-.399+Math.cos(a)*.129);screen.rotation.y=a;
  parent.add(screen);
  let on=false,app=0,headset=false,album=0,started=0,booting=false,lastFrame=-1,time=0;
  const gradient=(y:number,h:number,from:string,to:string)=>{
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,from);g.addColorStop(1,to);return g;
  };
  const rect=(x:number,y:number,w:number,h:number,col:string|CanvasGradient)=>{
    c.fillStyle=col;c.fillRect(x,y,w,h);
  };
  const text=(s:string,x:number,y:number,size:number,col='#153865',center=false)=>{
    c.font='500 '+size+'px "PingFang SC",sans-serif';c.fillStyle=col;c.textAlign=center?'center':'left';c.fillText(s,x,y);
  };
  function wallpaper(){
    if(photo.image)c.drawImage(photo.image,0,0,800,600);
    else rect(0,0,800,600,'#3b91dc');
  }
  function draw(frame:number){
    wallpaper();texture.needsUpdate=true;
    if(!on)return;
    if(booting){
      rect(0,0,800,600,gradient(0,600,'#084281','#428ee9'));
      text('S k y w a v e',400,282,49,'white',true);
      text('2 0 0 2',400,324,19,'#c5ecff',true);
      rect(275,381,252,8,'#06396c');rect(275,381,Math.min(252,frame*16),8,'#6bffc6');return;
    }
    const labels=['海边相册','戴上耳机','收件箱'];
    if(headset)labels[1]='摘下耳机';
    for(let i=0;i<3;i++){
      const y=27+i*146;
      if(i===0){
        rect(39,y+13,41,18,'#ffd66b');rect(39,y+23,72,51,gradient(y+23,51,'#fff4aa','#efab23'));
        rect(63,y+41,55,40,'#fff');if(photo.image)c.drawImage(photo.image,67,y+45,47,32);
      }else if(i===1){
        c.lineWidth=10;c.strokeStyle='#f0fcff';c.beginPath();c.arc(77,y+49,31,Math.PI,TAU);c.stroke();
        rect(37,y+46,19,37,'#173d88');rect(97,y+46,19,37,'#173d88');
      }else{
        rect(37,y+21,79,57,gradient(y,80,'#fff','#d9eaff'));
        c.lineWidth=3;c.strokeStyle='#537fbd';c.beginPath();c.moveTo(37,y+22);c.lineTo(77,y+58);c.lineTo(116,y+22);c.stroke();
      }
      c.shadowBlur=5;c.shadowColor='#04204f';text((i+1)+' '+labels[i],77,y+113,20,'white',true);c.shadowBlur=0;
    }
    rect(0,552,800,48,gradient(552,48,'#52aafa','#1456bc'));
    rect(0,552,125,48,gradient(552,48,'#a5d954','#408839'));
    text('✦  开始',19,584,24,'white');text('10:08',706,584,23,'white');
    if(headset)text('♫   八月留声机',149,584,21,'white');
    if(!app)return;
    const x=169,y=59;
    c.shadowColor='#00294a99';c.shadowBlur=13;rect(x,y,583,437,'#1461bd');c.shadowBlur=0;
    rect(x+4,y+4,575,429,'#f6f6f1');rect(x+4,y+3,575,48,gradient(y,48,'#60c0f8','#175abf'));
    text(['','我的相册   /   '+(album+1)+' · 3','海风随身听','未读邮件  ·  1 封'][app],x+17,y+35,23,'#fff');
    rect(703,y+8,36,34,gradient(y+8,34,'#ffa66e','#eb4724'));text('×',721,y+34,31,'white',true);
    if(app===1){
      if(album===1&&sky.image)c.drawImage(sky.image,855,47,1060,660,188,126,543,303);
      else if(photo.image){
        if(album===0&&bridge.image)c.drawImage(bridge.image,188,126,543,303);
        else c.drawImage(photo.image,0,491,685,423,188,126,543,303);
      }
      text(['去岛上的路','午后的云','放学后去游泳'][album],196,470,22);
      text('下一张  ›',621,470,22,'#1367ba');
    }else if(app===2){
      rect(200,145,519,173,gradient(145,173,'#153766','#185494'));
      text('AUG.     2002    /    STEREO',224,182,18,'#8be9ff');
      text('01    八月留声机',224,237,31,'white');
      for(let i=0;i<39;i++)rect(225+i*12,291,7,-(headset?6+31*(.5+.5*Math.cos(i*2.7+frame*.47)):4),'#8df7dc');
      text(headset?'海风变小了。现在只有你和这首歌。':'摘下耳机，又听见了窗外的浪。',213,378,24);
      text(headset?'Ⅱ   摘下耳机':'▷   戴上耳机',358,447,25,'#1666b3');
    }else{
      text('寄件人    海那边的我',200,155,23);text('2002 年 8 月 16 日',502,155,21,'#587694');
      rect(197,177,528,2,'#d4dee5');
      ['你醒啦？','我在桥那头的白沙滩等你。','冰箱里有两瓶橘子汽水，','带上蓝色那瓶，另一瓶留给明天。','对了，今天不用写暑假作业。'].forEach((s,i)=>text(s,206,231+i*51,25));
    }
  }
  const TAU=2*Math.PI;
  const desktop:DeskComputer={
    setActive(active){
      on=active;app=0;album=0;headset=false;phones.visible=true;booting=active;
      started=time;lastFrame=-1;draw(0);
    },
    get headphones(){return headset;},
    choose(id){
      booting=false;
      if(id===1){album=app===1?(album+1)%3:0;app=1;}
      else if(id===2){headset=!headset;phones.visible=!headset;app=2;}
      else if(id===3)app=app===3?0:3;
      else app=0;
      draw(lastFrame);
    },
    pick(ray){
      const uv=ray.intersectObject(screen,false)[0]?.uv;if(!uv)return;
      const x=uv.x*800,y=(1-uv.y)*600;
      if(x<156&&y<454)return Math.min(3,1+Math.floor(y/146));
      if(x>686&&y<119)return 0;
      if(app===1&&x>158&&y>110&&y<509)return 1;
      if(app===2&&x>158&&y>110&&y<509)return 2;
      if(x<130&&y>541)return 3;
      return 0;
    }
  };
  draw(0);
  return {desktop,update(t:number){
    time=t;if(!on||(!booting&&app!==2))return;
    const frame=Math.floor((t-started)*16);if(frame===lastFrame)return;
    if(frame>15)booting=false;lastFrame=frame;draw(frame);
  }};
}
