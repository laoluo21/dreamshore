import * as THREE from 'three';
import { Paint, Sparks, TAU, sequence, type Point } from './online-art.ts';

type Clock = THREE.IUniform<number>;

/** Separate stepped solids and window grids. The perspective on the window
 * grid follows each facade all the way up to the glass. */
class Skyline {
  shell = new Paint();
  antennas = new Sparks();
  points: number[] = [];
  tex: number[] = [];
  styles: number[] = [];
  rand=sequence(9801);

  facade(a:Point,b:Point,c:Point,d:Point,nx:number,ny:number,style:number,seed:number) {
    this.points.push(...a,...b,...c,...a,...c,...d);
    this.tex.push(0,0,1,0,1,1,0,0,1,1,0,1);
    for(let i=0;i<6;i++)this.styles.push(nx,ny,style,seed);
  }
  tower(x:number,z:number,w:number,h:number,style:number,crown=0) {
    const p=this.shell, r=this.rand;
    const base=-17.5, height=h-base, depth=w*(.58+.35*r()),y=(base+h)*.5;
    const ink='#050817',gold='#d3ae57',t=.043*w;
    p.box(x,y,z-depth*.5,w,height,depth,ink,'#36405a','#080c1b');
    p.box(x,h-.045,z-depth*.5,w+.025,.095,depth+.022,'#040614','#141d2b');
    const left=x-w*.5,right=x+w*.5,bottom=base+.05;
    const cols=Math.max(3,Math.floor(8+w*1.06)),rows=Math.round(height*cols/w*(style===1?1.5:.86));
    this.facade([left+t,bottom,z+.013],[right-t,bottom,z+.013],[right-t,h-t,z+.013],[left+t,h-t,z+.013],cols,rows,style,r()*89);
    for (const s of [-1,1]){
      const xx=x+s*(w*.5+.012);
      this.facade([xx,bottom,z-depth+t],[xx,bottom,z-t],[xx,h-t,z-t],[xx,h-t,z-depth+t],Math.max(3,Math.round(cols*depth/w)),rows,5+style,r()*29);
    }
    if(style===2){
      for(const s of [-1,1])p.box(x+s*w*.34,y,z+.026,w*.026,height,.027,'#0a0e18');
    }
    if(!crown)return;
    const topZ=z-depth*.48;
    let elevation=h;
    for(let i=0;i<crown;i++){
      const cw=w*(1-(i+1)/(crown+.81));
      const ch=w*(crown===1?.104:.22);
      p.box(x,elevation+ch*.5,topZ,cw,ch,depth*(cw/w),ink,'#5b5a54');
      for(let k=0;k<3;k++)p.box(x+(k-1)*cw*.26,elevation+ch*.45,topZ+depth*cw/w*.51,cw*.118,ch*.51,0,r()>.4?gold:'#9b9784');
      elevation+=ch;
    }
    if(crown>1){
      p.turn(x,topZ,[[elevation,w*.064,ink],[elevation+w*.46,w*.022,ink],[elevation+w*.55,w*.019,'#bbb6a8']],6);
      this.antennas.add(x,elevation+w*.55,topZ,w*.23,w*.23,'#ffd787',.86,r()*TAU);
    }
  }
  finish(scene:THREE.Scene,clock:Clock,light:THREE.Texture) {
    this.shell.finish(scene,'对岸 · 摩天楼高低错落的轮廓');
    this.antennas.finish(scene,'塔尖信号灯',light,clock);
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.points,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.tex,2));
    g.setAttribute('style',new THREE.Float32BufferAttribute(this.styles,4));
    const m=new THREE.ShaderMaterial({
      side:THREE.DoubleSide,uniforms:{clock},
      vertexShader:`
        attribute vec4 style; varying vec4 tile; varying vec2 pane;
        void main(){
          tile=style;pane=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float clock; varying vec4 tile; varying vec2 pane;
        float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
        void main(){
          vec2 p=vec2(pane.x,1.-pane.y)*tile.xy;
          vec2 cell=floor(p),st=fract(p);
          float side=step(4.5,tile.z), mode=mod(tile.z,5.);
          float id=tile.w;
          float row=rand(vec2(cell.y,id));
          float n=rand(cell+id), group=rand(floor(cell/vec2(2.,3.))+id);
          vec3 frame=mix(vec3(.012,.019,.026),vec3(.10,.10,.111),fract(id*.81));
          vec3 ink=vec3(.009,.017,.033);
          float brick=step(.095,st.x)*step(.20,st.y);
          float on=step(.56,n*.81+group*.21);
          if(mode<.5){brick*=step(.32,st.y); on*=step(.13,row);}
          else if(mode<1.5){brick=step(.32,st.y)*step(.035,st.x);on=step(.476,row*.5+n*.28+group*.22);}
          else if(mode<2.5){brick=step(.37,st.x)*step(.102,st.y);on=step(.445,group*.23+n*.4+rand(vec2(cell.x,id))*.37);}
          else if(mode<3.5){brick*=step(.31,st.x);on=step(.54,n);}
          else{brick=step(.25,st.y)*step(.075,st.x);on=step(.52,n*.67+row*.33);}
          vec3 color=mix(ink,frame,brick);
          vec3 lights=mix(vec3(.62,.33,.012),vec3(1.,.729,.164),step(.32,group));
          lights=mix(lights,vec3(1.,.957,.758),step(.67,rand(cell.yx+id*.29)));
          if(mode==4.)lights=mix(lights,vec3(.69,.78,1.),.39);
          float pulse=1.-step(.962,n)*.86*smoothstep(.62,.92,sin(n*2388.+cell.y*.6+clock*.68));
          float value=.39+.54*rand(cell.yx+id*10.);
          vec3 outColor=mix(color,lights*(value*pulse),on*brick);
          outColor*=mix(1.,.52,side);
          gl_FragColor=vec4(outColor,1.);
        }`
    });
    const mesh=new THREE.Mesh(g,m);mesh.name='万家灯火 · 深夜仍亮着的窗户';scene.add(mesh);
  }
}

export function midnightSkyline(scene:THREE.Scene,clock:Clock,glow:THREE.Texture,star:THREE.Texture){
  const sky=new THREE.Mesh(new THREE.SphereGeometry(220,48,24),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray; void main(){
      ray=position; gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);
    }`,
    fragmentShader:`varying vec3 ray;void main(){
      vec3 r=normalize(ray);float y=r.y;
      float mist=exp(-pow(abs(y-.024)*10.,2.));
      float west=exp(-pow(abs(r.x+.32)*3.6,2.));
      vec3 c=mix(vec3(.002,.025,.115),vec3(.00025,.003,.042),smoothstep(.06,.57,y));
      c+=vec3(.0,.49,.58)*mist;
      c+=vec3(.0001,.23,.40)*west*exp(-pow(abs(y-.114)*5.,2.));
      c+=vec3(.0,.35,.17)*exp(-pow(abs(r.x+.348)*6.,2.))*smoothstep(.10,.50,y);
      c+=vec3(.0,.069,.12)*exp(-pow(abs(r.x+.04)*6.,2.))*smoothstep(.16,.38,y);
      gl_FragColor=vec4(c,1.);
    }`
  }));
  sky.name='空中琴房 · 午夜蓝的天空';sky.frustumCulled=false;sky.renderOrder=-20;scene.add(sky);
  const stars=new Sparks(),shimmer=new Sparks(),r=sequence(581);
  for(let i=0;i<500;i++){
    const x=(r()-.5)*220,y=3.5+r()*64,z=-83;
    const s=.43+Math.pow(r(),4)*1.79;
    stars.add(x,y,z,s,s,i%4?'#c1eeff':'#fffddc',1.7);
    if(i%8===3)shimmer.add(x,y,z,s*3,s*3,'#cfffff',.68,r()*29);
  }
  for(const [x,y,s] of [[-3.9,33,1.38],[41,31,1.77],[47,6,1.24],[25,11,1.52],[-17,14,1.84],[-31,25,1.54],[-44,31,1.38]]){
    stars.add(x,y,-78,s,s,'#f1fbff',1.72);
    shimmer.add(x,y,-78,s*2.67,s*2.67,'#dbfeff',.85,x+47);
  }
  stars.finish(scene,'蓝色天幕 · 星群',glow,clock);
  shimmer.finish(scene,'深夜 · 闪烁的星',star,clock);
  const city=new Skyline();
  // Lay out the skyline in angular coordinates from the entrance to keep the
  // distinct roofline, then give each tier its own depth for walking parallax.
  const eye=4.65;
  for(const [depth,width,lo,hi] of [[76,.055,.005,.043],[52,.062,-.008,.089],[35,.073,-.045,.062],[23,.093,-.064,.004],[15,.101,-.17,-.058],[10,.136,-.37,-.193]]) {
    let a=-1.72;
    while(a<1.72){
      const w=width*(.51+r()*.87),x=a+w*.5,d=depth*(1+r()*.076);
      const t=lo+r()*(hi-lo);
      const crown=r()>.86?2:r()>.69?1:0;
      if(!(depth===52&&Math.abs(x-.05)<.092))city.tower(x*d,eye-d,w*d,1.7+t*d,Math.floor(r()*5),crown);
      a+=w+.003;
    }
  }
  for(const [x,d,w,h,kind,crown] of [
    [.051,58,.122,.219,1,0],[-.049,47,.042,.101,2,3],[.389,46,.037,.105,2,3],
    [.785,44,.047,.049,4,2],[-.18,38,.042,.079,2,2],[.127,37,.081,.042,3,0],
    [.016,33,.068,.012,1,2],[-.39,42,.085,.099,2,2],[.225,32,.064,-.012,0,0],
    [.654,32,.072,-.015,4,0],[-.77,35,.062,.08,4,1],[.902,52,.08,.1,3,1],
    [.974,32,.11,.01,3,2],[1.09,44,.046,.18,1,0],[-1.07,43,.074,.13,2,2]
  ])city.tower(x*d,eye-d,w*d,1.7+h*d,kind,crown);
  city.finish(scene,clock,glow);
  // Streets are below eye level and appear only when the player approaches a window.
  const streets=new Paint(),traffic=new Sparks();
  streets.box(0,-17.59,-38,150,.28,73,'#122038','#0d1225');
  for(let i=0;i<380;i++){
    const x=r()*40-20,z=-4.5-r()*27;
    if(i%2)streets.box(x,-17.425,z,.08,.012,1.2,'#735744');
    traffic.add(x,-17.32,z,.4,.4,i%3?'#ffd691':'#ff6532',1.68);
  }
  streets.finish(scene,'楼下纵横的街道');traffic.finish(scene,'窗外的路灯',glow,clock);
}
