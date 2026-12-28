import * as THREE from 'three';

/**
 * The submerged district. A single draw call for everything down to the bent
 * hoardings, lift houses, exposed floor plates and lengths of broken coping.
 * All dimensions are in metres. The register of facades continues below water.
 */
interface Block {
  x:number; z:number; y:number; w:number; d:number;
  angle:number; style:number; gleam:number; lean:number; seed:number;
}
const SEA=-185;
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
function random(seed:number){
  return ()=>{seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296;};
}

function district(){
  const all:Block[]=[],r=random(736);
  function block(x:number,z:number,y:number,w:number,d:number,angle:number,style:number,gleam:number,lean:number){
    all.push({x,z,y,w,d,angle,style,gleam,lean,seed:Math.floor(100000*r())+1});
  }
  // Surveyed from the opening view. Pin the seaward corner of each roof to a
  // feature in the 1180 x 2320 frame. The frontages fan out on three old grids.
  function roof(px:number,py:number,depth:number,w:number,d:number,a:number,style:number,gleam=0,lean=.013){
    const v=(1160-py)/1430, h=(px-590)/1430;
    const c=Math.cos(.26),s=Math.sin(.26),cp=Math.cos(.068),sp=Math.sin(.068);
    const f=depth/((cp+sp*v)*c-h*s);
    const x=f*(h*c+(cp+sp*v)*s),y=1.7+f*(cp*v-sp);
    const ca=Math.cos(a),sa=Math.sin(a);
    const side=(sa*x+ca*depth)>0&&sa*depth>ca*x?1:-1;
    block(x-(ca*w+side*sa*d)/2,-depth-(sa*w-side*ca*d)/2,y,w,d,a,style,gleam,lean);
  }
  // The big dark headland, then the narrow hospital slab with its lost crown.
  roof(392,639,554,38,37,.29,2,.22);
  roof(439,628,482,18,28,.24,1,.07);
  roof(452,760,446,16,21,.31,2,.02,.024);
  roof(398,773,407,27,31,.27,1,.97);
  roof(368,844,368,28,31,.19,0,.08);
  roof(458,965,383,15,27,.38,0,.01);
  roof(470,1018,350,15,15,.43,4,.1);
  roof(484,1079,321,15,21,.38,3,.02);
  roof(516,1109,289,13,15,.22,1,.04);
  roof(529,1204,271,13,12,.32,4,.12);
  roof(563,1239,253,14,18,.44,0,.025);
  roof(595,1303,234,12,17,.35,2,.04);
  roof(657,1410,216,14,15,.43,3,.04,.03);
  roof(613,1469,195,12,11,.23,4,.11);
  roof(685,1580,173,11,15,-.21,0,.01,.042);
  roof(677,1770,153,12,14,.38,1,.02);
  roof(729,1953,139,13,10,-.48,4,.08,.018);
  roof(793,2150,116,14,14,-.19,0,.04,.03);
  roof(911,2467,105,18,12,.6,2,.08);
  roof(997,2880,83,12,14,.45,3,.06);
  // Buildings along the bright street. Most of its east wall is in shade.
  roof(310,882,331,32,22,.39,3,.86);
  roof(276,850,287,29,23,.39,0,1.1,.027);
  roof(179,767,246,39,32,.39,0,1.24,.031);
  roof(151,755,199,25,29,.24,3,.075,.038);
  roof(36,801,146,24,20,.39,4,.08,.032);
  roof(397,986,298,21,19,.33,1,.57);
  roof(368,967,263,19,23,.33,0,.11);
  roof(415,1008,245,13,16,.35,2,.61);
  roof(321,1050,223,16,19,.21,0,.99,.018);
  roof(388,1115,198,14,17,.32,1,.035);
  roof(461,1176,213,14,17,.34,3,1.36,.021);
  roof(487,1236,197,13,12,.27,4,.36);
  roof(513,1284,177,14,14,-.18,2,.12);
  roof(557,1396,163,14,10,.32,0,.065);
  roof(575,1554,144,12,14,-.37,4,.04);
  roof(665,1773,123,11,12,.65,0,.08,.036);
  roof(653,1972,108,15,11,-.25,1,.03);
  roof(751,2118,91,13,12,.64,0,.09);
  roof(812,2471,75,10,11,-.3,3,.03);
  roof(374,1234,169,16,17,.47,1,.055);
  roof(383,1336,145,18,19,.202,2,1.42,.034);
  roof(483,1480,131,15,14,-.28,2,.09,.055);
  roof(565,1591,115,11,12,.34,0,.26,.015);
  roof(612,1746,95,14,14,-.39,3,.16,.026);
  roof(594,2031,77,16,17,.35,1,.08);
  roof(710,2371,61,12,11,.16,4,.12);
  roof(664,2730,48,11,10,-.15,3,.11);
  roof(316,1603,88,16,19,.29,1,.16);
  roof(429,1720,74,15,12,.21,2,.09);
  roof(511,1900,58,16,13,-.44,0,.042);
  roof(468,2210,42,12,12,.42,1,.1);
  roof(529,2561,26,10,13,.16,2,.055);
  // Split blocks along the water into uneven, terraced clusters of towers.
  // The backs of these plots are just visible from the corner of the balcony.
  const infill=random(28517);
  for(const b of [...all]){
    const depth=-b.z;
    if(depth>354||b.y>12)continue;
    const width=b.w,span=b.d;
    const k=clamp(.37+depth*.0013,.43,.81);
    const x0=b.x;
    b.w*=k;
    b.d*=.69+.31*k;
    b.x+=(width-b.w)*.43;
    if(depth<100)b.lean*=.76;
    const faces=depth<180?2:1;
    for(let i=0;i<faces;i++){
      const angle=b.angle+(infill()-.5)*.35;
      const w=width*(.31+infill()*.15),d=span*(.39+infill()*.18);
      const x=x0-width*(.22+.07*infill());
      const z=b.z+span*(i===0?.22:-.26);
      const y=b.y+(infill()-.5)*24;
      block(x,z,y,w,d,angle,Math.floor(infill()*5),infill()<.11?.58:.04,.014+infill()*.027);
    }
  }
  // The city continues both inland and behind the balcony. Leave an open
  // channel directly below the player and an undisturbed horizon out to sea.
  for(let row=0;row<43;row++){
    const z=-785+row*37;
    for(let col=0;col<18;col++){
      const x=-45-col*36+Math.sin(row*.39)*9;
      const w=17+r()*14,d=17+r()*14;
      if(r()<.12)continue;
      const y=-49+131*r()+65*Math.sin(z*.016+x*.023)+30*r();
      block(x+r()*5,z+r()*5,y,w,d,(r()-.15)*.42,Math.floor(5*r()),r()<.1?.45+r()*.6:.02+.15*r(),r()*.023-.006);
    }
  }
  // Partially submerged end of the wharf below, and the opposite headland.
  for(let row=0;row<26;row++){
    const z=36+row*26;
    for(let col=0;col<6;col++){
      const x=-21+col*23+Math.sin(row*.31)*10;
      const ground=Math.min(1,(z-23)/140);
      const top=-107+ground*134-1.4*x+r()*45;
      if(top<SEA+14||r()<.13)continue;
      block(x+r()*4,z+r()*6,top,13+r()*8,14+r()*8,.1-r()*.52,Math.floor(r()*5),r()<.12?.81:.06,r()*.041-.02);
    }
  }
  for(let i=0;i<23;i++){
    const z=-648+i*28;
    block(-22+r()*4,z,(z>-110?-69:-33)+r()*58,12+r()*6,16+r()*5,.21+r()*.18,Math.floor(5*r()),r()<.12?.74:.085,.015);
  }
  // A shallow crease in the street opens towards the reflected strip of sky.
  roof(458,1186,184,5.4,10,.36,3,1.3,.032);
  roof(406,1451,124,4.2,8,.27,2,.39,.021);
  return all.sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
}

/** Sweep the silhouettes from east to west in sun space, storing the height of
 * the shadow at each address. One lookup gives even the small rooftops the
 * long shadows of their neighbours. The sun is stationary in this room. */
function shadowField(blocks:Block[]){
  const n=1024, h=new Uint8Array(n*n);
  for(const b of blocks){
    const u=(b.x*.54+b.z*.84)*.5+n/2,v=(b.x*.84-b.z*.54)*.5+n/2;
    const w=b.w*.25,d=b.d*.25,c=Math.cos(b.angle),s=Math.sin(b.angle),f=.54*c+.84*s,g=.84*c-.54*s;
    const R=Math.ceil(Math.hypot(w,d)),k=clamp(Math.round((b.y+205)/1.7),0,255);
    for(let j=Math.max(0,Math.floor(v-R));j<Math.min(n,v+R+1);j++){
      for(let i=Math.max(0,Math.floor(u-R));i<Math.min(n,u+R+1);i++){
        const a=i+.5-u,e=j+.5-v;
        if(Math.abs(a*f+e*g)<w&&Math.abs(a*g-e*f)<d)h[i+n*j]=Math.max(k,h[i+n*j]);
      }
    }
  }
  for(let i=0;i<n;i++){
    let ceiling=0;
    for(let j=n-1;j>=0;j--){
      const address=i+n*j;
      ceiling=Math.max(0,h[address],ceiling-.19/1.7);
      h[address]=Math.round(ceiling);
    }
  }
  const t=new THREE.DataTexture(h,n,n,THREE.RedFormat);
  t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
  return t;
}

function construction(blocks:Block[],phone:boolean){
  const site:number[]=[],size:number[]=[],shape:number[]=[];
  for(const b of blocks){
    const {x,y,z,w,d,angle:a,lean,style,seed,gleam}=b,c=Math.cos(a),s=Math.sin(a);
    const r=random(seed),dist=Math.hypot(x,z),rubble=dist<290;
    // Each block's local origin is at its roof, with its plumb line at an
    // individual lean. Decorate the building before going on to the next one
    // so a lower detail level does not move the rest of the city.
    function box(u:number,h:number,v:number,W:number,H:number,D:number,finish:number,turn=0,tilt=0,light=0){
      site.push(x+c*u-s*v-lean*h,y+h,z+s*u+c*v,seed);
      size.push(W,H,D,finish);
      shape.push(a+turn,lean,tilt,light);
    }
    const height=y-SEA+23;
    box(0,-height/2,0,w,height,d,style,0,0,gleam);
    if(dist>(phone?405:575)){
      if(r()<.65)box(w*.06,3,0,w*.53,6,d*.49,6);
      continue;
    }
    // Raised mechanical housings on the roofs.
    const rx=w*(r()-.5)*.33,rz=d*(r()-.5)*.33,rw=w*(.22+.29*r()),rd=d*(.18+.25*r()),rh=1.7+r()*3.7;
    box(rx,rh/2,rz,rw,rh,rd,6);
    box(rx,rh,rz,rw+.36,.33,rd+.36,8,.021);
    if(r()<.38)box(0,-4.6,0,w+.94,.77,d+.88,6);
    if((dist>(phone?200:310)&&x<-42)||(x<-65&&z<0&&dist>130))continue;
    const cornice=r()<.7;
    if(cornice)box(0,-.45,0,w+.49,.6,d+.49,7);
    // Drainage risers and masonry reveals casting narrow vertical shadows.
    const ribs=(style===1||style===3)?4:2;
    for(let k=0;k<ribs;k++){
      const u=w*(k/(ribs-1)-.5)*.94;
      box(u,-height*.48,d*.5,.18+.58*r(),height*.95,.57,6);
      if(k%2===0)box(w*.5,-height*.48,d*(r()-.5)*.91,.47,height*.96,.3+.6*r(),8);
    }
    if(style===2||style===4){
      const step=style===2?2.23:4.92;
      for(let h=step+.3;h<Math.min(height-4,rubble?85:58);h+=step){
        if(r()<.16)continue;
        box(w*.5,-h,0,.65+r()*.8,.24,d*.87,7);
        if(style===4)box(-w*.14,-h,d*.5,w*.52,.3,.91,6);
      }
    }
    if(r()<.42){
      const m=1.1+r()*6;
      box(rx,rh+m*.5,rz,.15,m,.19,8,.1,.07*r());
      box(rx,rh+m*.82,rz,1.4,.11,.13,8,.44,.08);
    }
    if(y>6||dist>(phone?269:365))continue;
    // Crumbling parapets, a level of pillars where the last storey has
    // partly fallen in, and thin irregular roof debris with separate normals.
    for(const sign of [-1,1]){
      const h=.35+r()*1.18;
      box(w*.484*sign,h*.5,0,.36,h,d*.99,6,.008);
      box(w*(r()-.5)*.11,h*.39,d*.49*sign,w*(.46+r()*.47),h*.78,.28,7,.01);
    }
    const count=rubble?(phone?7:14):6;
    for(let k=0;k<count;k++){
      const u=(r()-.5)*w*.9,v=(r()-.5)*d*.9,H=.18+Math.pow(r(),3)*2.6;
      box(u,H*.31,v,.15+r()*1.59,H,.12+r()*1.31,6+Math.floor(3*r()),r()*2.9,(r()-.5)*1.27);
    }
    if(!rubble)continue;
    // Salt has stripped the edge of some roofs right back to the steel.
    if(x>0&&z<0&&dist<230){
      const torn=random(648+seed);
      const count=phone?7:13;
      for(let j=0;j<count;j++){
        const u=(torn()-.5)*w*.95,v=(torn()-.5)*d*.95;
        box(u,.35+torn()*.87,v,.07+.15*torn(),.04+.13*torn(),.74+torn()*2.9,9,torn()*3,.35*(torn()-.5));
      }
      if(torn()<.72){
        const x=w*(torn()-.5)*.59;
        const slope=(torn()-.5)*.42;
        box(x,2.52,0,w*.48,.21,d*.85,9,.19,slope);
        for(const q of [-1,1])box(x+q*.18*w,1.23+q*slope*.11*w,0,.25,2.66+q*slope*.22*w,d*.72,8,.19,slope*.4);
      }
    }
    // On the collapsed side, individual floor plates stick out past the shell.
    const debris=random(seed+117);
    if(debris()<.68)for(let j=0;j<8;j++){
      const u=(debris()-.5)*w*.66,k=debris(),off=j*2.86+1;
      box(u,-off,d*.5,w*(.14+k*.31),.15+debris()*.31,.36+debris()*.85,7,.22*(k-.5),.16*(debris()-.5));
      if(j%2===0)box(u,-off+.45,d*.5+.22,w*.035,1.15,.16,8,.06,.14*debris());
    }
    if(r()<.7){
      const h=1.6+3*r(),n=2+Math.floor(4*r()),off=d*(r()-.5)*.75;
      for(let k=0;k<n;k++){
        const U=w*(k/(n-1)-.5)*.74;
        box(U,h*.5,off,.25,h+.37*r(),.3,8,0,.14*(r()-.5));
      }
      box(0,h,off,w*.78,.27,.42,7,.01,.1*(r()-.5));
    }
    if(r()<.55){
      const off=(r()-.5)*d*.55;
      for(let k=0;k<4;k++)box(w*.32-k*.66,1.3,off,.3,2.65+r(),.35,8);
    }
    if(r()<.56){
      const H=2.8+r()*1.9;
      box(-w*.17,H*.5,-d*.16,w*.32,H,d*.23,6,.2,.22);
      box(-w*.17,H,-d*.16,w*.39,.28,d*.38,7,.21,.22);
    }
  }
  const g=new THREE.InstancedBufferGeometry(),cube=new THREE.BoxGeometry();
  g.setIndex(cube.index);g.setAttribute('position',cube.attributes.position);g.setAttribute('normal',cube.attributes.normal);
  for(const [name,values] of [['site',site],['sizeFinish',size],['shape',shape]] as const){
    g.setAttribute(name,new THREE.InstancedBufferAttribute(new Float32Array(values),4));
  }
  g.instanceCount=site.length/4;
  return g;
}

const vertex=/* glsl */`
attribute vec4 site, sizeFinish, shape;
varying vec3 vWorld, vNormal;
varying vec2 vFace;
varying vec4 vBlock;
varying vec3 vEdges;
void main(){
  vec3 size=sizeFinish.xyz;
  vec3 p=position*size;
  float c=cos(shape.x),s=sin(shape.x);
  mat2 plan=mat2(c,s,-s,c);
  float l=cos(shape.z),m=sin(shape.z);
  mat2 pitch=mat2(l,m,-m,l);
  vec3 n=normal;
  n.xy=pitch*n.xy;
  n.xz=plan*n.xz;
  vNormal=n;
  vec3 q=p;
  q.xy=pitch*q.xy;
  q.xz=plan*q.xz;
  q.x-=shape.y*q.y;
  vWorld=site.xyz+q;
  bool end=abs(normal.x)>.5;
  float u=end?p.z:p.x;
  float w=end?size.z:size.x;
  vFace=abs(normal.y)>.5?p.xz:vec2(u+.5*w,size.y*.5-p.y);
  vEdges=vec3(u,size.y*.5-p.y,w);
  vBlock=vec4(sizeFinish.w,mod(site.w,937.),shape.w,normal.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`;

const fragment=/* glsl */`
uniform sampler2D uShadows;
uniform float uTime;
varying vec3 vWorld,vNormal;
varying vec2 vFace;
varying vec4 vBlock;
varying vec3 vEdges;
float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 f=fract(p);f=f*f*(3.-2.*f);
  vec2 i=floor(p);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float band(float p,float width,float aa){
  return 1.-smoothstep(width-aa,width+aa,abs(p));
}
void main(){
  float style=vBlock.x,seed=vBlock.y;
  float base=hash(vec2(seed,7.));
  float d=distance(vWorld,cameraPosition);
  vec3 n=vNormal;
  vec2 st=vFace+vec2(seed*.43,seed*.13);
  float dirt=noise(st*vec2(.63,.28))*.54+noise(st*vec2(2.41,.86))*.28+hash(floor(st*5.7))*.18;
  float tide=noise(st*vec2(.081,.087))-.5;
  vec2 fpos=vec2(dot(vWorld.xz,vec2(.54,.84)),dot(vWorld.xz,vec2(.84,-.54)));
  float ceiling=texture2D(uShadows,.5+(fpos+vec2(0.,3.4))/2048.).r*433.5-205.;
  float lit=smoothstep(-4.,2.5,vWorld.y-ceiling);
  float sun=max(0.,dot(n,vec3(.836,.097,-.538)))*lit;
  float high=smoothstep(-145.,65.,vWorld.y);
  float shade=mix(.63,1.,high)*mix(.75,1.,lit);
  float grime=clamp(.58+.84*dirt+.28*tide,.32,1.48);
  vec3 pigment=mix(vec3(.105,.151,.172),vec3(.220,.223,.209),base);
  vec3 col;
  if(abs(n.y)>.7){
    // Exposed tar and aggregate. The unglazed partition walls on top catch
    // scattered bits of the same low, warm light as the eastern windows.
    float tile=hash(floor(st*.65));
    col=mix(vec3(.087,.118,.127),vec3(.348,.302,.24),.09+.44*base+.26*tile)*grime;
    col*=(.59+lit*.41)*(.62+.62*noise(st*1.6));
    if(style==8.)col*=.65;
    if(style==9.)col+=vec3(.19,.161,.132)*smoothstep(.37,.61,dirt);
    if(style<5.){
      float mark=length(vFace*vec2(1.,.82));
      col*=.47+.54*smoothstep(0.,vEdges.z*.38,mark);
    }
  }else if(style>=6.){
    float gain=style<6.5?.74:(style>7.5?.53:1.32);
    col=(pigment*gain*grime+vec3(.226,.218,.203)*sun*(.14+.66*dirt))*mix(.76,1.,high);
  }else{
    bool ribbon=style==2.;
    bool deep=style==1.||style==4.;
    float pitch=ribbon?2.23:(deep?2.46:2.16+.5*base);
    float bays=max(2.,floor(vEdges.z/(deep?1.24:1.62)+.5));
    vec2 p=vec2(vFace.x*bays/vEdges.z,(vFace.y-.28)/pitch);
    vec2 cell=floor(p),q=fract(p)-.5;
    vec2 aa=clamp(fwidth(p)*.56,vec2(.016),vec2(.48));
    vec2 key=cell+vec2(seed,seed*.72);
    float house=hash(key),row=hash(vec2(seed,cell.y)),column=hash(vec2(cell.x,seed));
    // Some flats have only an empty opening. Elsewhere thin horizontal
    // bands of surviving glass catch a strip of the horizon.
    float wx=ribbon?.496:(deep?.395:.275+.14*column);
    float wy=ribbon?.343:(style==3.?.377:.239+.12*row);
    float frame=band(q.x,wx,aa.x)*band(q.y+.035,wy,aa.y);
    float jamb=band(q.x,wx+.046,aa.x)*band(q.y+.017,wy+.056,aa.y);
    float ledge=band(q.y-.33,.043,aa.y);
    float mullion=band(q.x,.018,aa.x);
    float open=step(.084,house+.18*tide);
    float stone=(.85+.24*column+.18*(row-.5))*grime;
    // Concrete apartment blocks, strip windows, abandoned curtain walls and
    // service cores have distinct rhythms to their piers and floor slabs.
    float pier=band(fract((p.x+.09)/3.)-.04,.04,aa.x/3.);
    float floorEdge=band(q.y-.405,.029,aa.y);
    if(style==0.){
      open*=1.-.9*step(.80,column);
      stone*=.75+.42*column+.32*floorEdge;
    }else if(style==1.){
      stone*=1.1+.54*pier;
      frame*=1.-.68*pier;
    }else if(style==3.){
      frame*=1.-.59*step(.83,row);
      stone*=1.04+.46*mullion;
    }else if(style==4.){
      frame*=1.-.68*step(.81,column)*step(.13,house);
      stone*=.81+.56*floorEdge+.29*pier;
    }
    float recess=1.11-.29*jamb-.32*band(q.y+.36,.095,aa.y);
    float edge=.5*vEdges.z-abs(vEdges.x);
    float corner=smoothstep(0.,.29,edge);
    float broken=smoothstep(.25,.76,dirt+house*.42);
    vec3 concrete=pigment*(stone*recess+.24*ledge+.08*mullion);
    concrete+=vec3(.063,.045,.027)*tide;
    vec3 glass=mix(vec3(.017,.036,.043),vec3(.122,.151,.164),.12+.58*house+.22*row);
    glass*=.29+.79*broken;
    glass*=mix(.74,1.,smoothstep(-.24,.18,q.y));
    glass+=vec3(.04,.063,.072)*(ledge+.4*mullion);
    col=mix(concrete,glass,frame*open*corner);
    float stain=noise(vec2(st.x*2.,st.y*.13));
    float lichen=smoothstep(.69,.87,dirt+.45*tide+.13*stain);
    col*=.54+.43*stain+.21*column+.13*row;
    col*=.64+.36*exp(-vEdges.y*.023);
    col+=vec3(.117,.119,.108)*lichen*(1.-.58*frame);
    col+=vec3(.073,.107,.122)*smoothstep(.78,.96,house)*broken*frame;
    col+=vec3(.056,.115,.132)*smoothstep(.65,.83,column)*frame*row;
    col+=vec3(.023,.061,.068)*floorEdge*step(.46,row);
    if(style==2.)col+=vec3(.076,.106,.109)*floorEdge;
    col*=shade;
    col+=sun*vec3(.115,.093,.071)*(.46+.4*base)*(1.-.8*frame)*grime;
    col*=1.-.21*band(fract((p.y+.1)/6.)-.04,.022,aa.y/6.);
    if(vBlock.w>.5){
      float glint=vBlock.z;
      // Beyond the few brilliant walls in the opening view, reflected sun
      // breaks into needle-thin strips and catches the surviving lintels.
      float slit=band(edge,.135,max(.03,.42*fwidth(vFace.x)));
      float seam=band(fract(p.x*.25)-.062,.045,aa.x*.25);
      float cut=smoothstep(.49,.79,noise(vec2(seed,st.y*.085))+.12*tide);
      glint+=cut*(.43*slit+.39*seam+.24*ledge*step(.66,house));
      glint+=.27*smoothstep(.81,.96,column)*step(.47,house)*frame;
      float intact=.67+.29*house+.19*column;
      float chip=mix(.09,1.,smoothstep(.052,.19,house+.075*tide));
      float light=mix(.37,1.,lit)*intact*(.69+.44*dirt)*chip;
      light*=mix(.76,1.11,smoothstep(.28,.74,noise(st*vec2(1.2,.24))));
      light*=mix(.73,1.,smoothstep(-68.,38.,vWorld.y));
      float end=(1.-smoothstep(.04,.32,edge));
      float flicker=.965+.035*sin(uTime*.29+seed*.42);
      col+=vec3(1.,.948,.879)*glint*light*(.83+.17*frame+.23*end)*flicker;
    }
    col*=.93+.075*smoothstep(.0,.32,edge);
    // Foam light on the seaward arrises and torn upper edges. The warmer
    // reflections are confined to facets which can see the low sun.
    float rim=1.-smoothstep(.06,.29,edge);
    float crest=1.-smoothstep(.14,.45,vEdges.y);
    float sliver=(.045+.7*pow(dirt,3.))*(rim+.75*crest);
    col+=vec3(.77,.855,.91)*sliver*(.44+.56*high);
    col+=vec3(.18,.155,.127)*sliver*lit;
  }
  float air=clamp((d-68.)/945.,0.,1.);
  float spray=(1.-smoothstep(-191.,-96.,vWorld.y))*(.18+.18*dirt+.20*tide);
  float steel=1.-smoothstep(.16,.48,col.r);
  col*=mix(vec3(1.),vec3(.914,.997,1.005),steel);
  col+=vec3(.002,.006,.008)*steel*high;
  vec3 haze=mix(vec3(.145,.263,.312),vec3(.424,.548,.595),smoothstep(450.,1040.,d));
  col=mix(col,haze,air);
  col=mix(col,vec3(.32,.415,.462),clamp(spray,0.,.67));
  col=max(col,vec3(.004));
  gl_FragColor=vec4(mix(col/12.92,pow((col+.055)/1.055,vec3(2.4)),step(.04045,col)),1.);
  #include <colorspace_fragment>
}`;

export function createTideCity(scene:THREE.Scene,phone:boolean){
  const blocks=district(),geometry=construction(blocks,phone),shadows=shadowField(blocks);
  const uniforms={uShadows:{value:shadows},uTime:{value:0}};
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,toneMapped:false});
  const city=new THREE.Mesh(geometry,material);
  city.name='潮下的旧城';city.frustumCulled=false;
  scene.add(city);
  return {
    update(t:number){uniforms.uTime.value=t;},
    dispose(){city.removeFromParent();geometry.dispose();material.dispose();shadows.dispose();},
  };
}
