import * as THREE from 'three';
import { schoolRandom, type SchoolDetails } from './school-details.ts';
import type { buildGarden } from './after-school-garden.ts';
import type { Surfaces } from './after-school-street.ts';

type Point=readonly [number,number];
type XYZ=[number,number,number];
type Segment={
  start:Point; length:number; tx:number; tz:number; nx:number; nz:number;
  yaw:number; first:boolean; last:boolean; startCut:number; endCut:number;
};
const tau=Math.PI*2;
const rust='#745145',slate='#535855',lead='#393635',putty='#b8ad95',dark='#282a28',zinc='#a5a496';

function canvas(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new THREE.Texture();
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d')!);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// Three strips of old plaster, exposed brick and patched render. The last
// strip is shared by notices, a newspaper case and the little delivered-milk boxes.
function wallAtlas(){
  const r=schoolRandom(6542);
  return canvas(1280,1280,g=>{
    function fill(x:number,y:number,w:number,h:number,color:string){
      g.fillStyle=color;g.fillRect(x,y,w,h);
    }
    for(let id=0;id<3;id++){
      g.save();g.translate(0,id*320);g.beginPath();g.rect(0,0,1280,320);g.clip();
      fill(0,0,1280,320,'#99897a');
      for(let y=-1;y<32;y++)for(let x=-1;x<28;x++){
        const p=48*x+24*(y%2),q=y*10.4;
        const color=['#885741','#9c624c','#865645','#a76f58','#7b5142','#99624e','#995f4b'];
        fill(p,q,46.9,9.3,color[Math.floor(r()*7)]);
        fill(p,q,47,.9,'#e0bd9948');fill(p,q+8.2,47,1,'#53423480');
      }
      if(id!==1){
        g.beginPath();g.moveTo(0,0);g.lineTo(1280,0);
        for(let x=1280;x>=0;x-=4){
          const edge=306-70*Math.pow(.5+.5*Math.sin(x/60+id),6)-35*Math.abs(Math.cos(x/120))**11-r()*17;
          g.lineTo(x,edge);
        }
        g.closePath();g.fillStyle=id?'#b8b19f':'#c7b899';g.fill();
        for(let i=0;i<180;i++){
          const x=r()*1280;
          fill(x,18+r()*140,40+r()*121,1+r()*5,'#715d4610');
        }
        if(id===2){
          fill(0,198,1280,122,'#707e72c7');fill(0,193,1280,4,'#566259ca');
          fill(0,197,1280,2,'#d9d8caae');
        }
      }
      for(let j=0;j<125;j++){
        const x=r()*1280,y=r()*.12*320,l=17+r()**3*256;
        const streak=g.createLinearGradient(x,0,x,l);
        streak.addColorStop(0,'#402c2280');streak.addColorStop(1,'#57463000');
        g.fillStyle=streak;g.fillRect(x,y*.23,1+r()**2*21,l);
      }
      for(let j=0;j<18;j++){
        let x=r()*1280,y=r()*320;
        g.strokeStyle='#47352756';g.lineWidth=.55+r()*.75;g.beginPath();g.moveTo(x,y);
        for(let i=0;i<16;i++){x+=r()*10-4;y+=1+r()*5;g.lineTo(x,y);}g.stroke();
      }
      for(let i=0;i<10800;i++){
        const x=r()*1280,y=r()*320;
        fill(x,y,1+r()*3,1+r()*2,i%2?'#100d092b':'#fffbd728');
      }
      const damp=g.createLinearGradient(0,0,0,320);
      damp.addColorStop(0,'#271d15a8');damp.addColorStop(.16,'#271d1500');
      damp.addColorStop(.59,'#1e241400');damp.addColorStop(1,'#2d3423a8');
      g.fillStyle=damp;g.fillRect(0,0,1280,320);g.restore();
    }
    g.save();g.translate(0,960);
    fill(0,0,768,320,'#446664');
    g.font='bold 29px "Kaiti SC","STKaiti",serif';g.fillStyle='#ffedbe';g.textAlign='center';
    g.fillText('社 区 读 报 栏',384,39);
    for(let n=0;n<4;n++){
      g.save();g.translate(111+n*182,178);g.rotate(.028*r()-.014);
      fill(-86,-118,172,244,'#2a302a');fill(-87,-120,172,243,['#e2dbc5','#dbd5c5','#d1ccba','#ddd8c8'][n]);
      g.fillStyle=n%2?'#393738':'#a54a3e';g.font='bold 21px "Kaiti SC","STKaiti",serif';
      g.fillText(['长沙晚报','副　刊','城市生活','文化周刊'][n],0,-94);
      fill(-77,-81,150,2,'#4e4539');
      for(let j=0;j<3;j++)for(let k=0;k<37;k++){
        const x=-77+52*j,y=-72+k*5;
        if(j!==1&&k<10&&(j+n)%2===0){
          fill(x,y,46,5,['#968a74','#817d76','#777e7b','#697372'][n]);
          fill(x+r()*26,y,21,4,'#ebd6b657');
        }else fill(x,y,k%10?41+r()*6:25+r()*15,k%10?1.7:3.4,k%10?'#766d60a5':'#51493e');
      }
      g.restore();
    }
    fill(768,0,256,320,'#e3d4b5');g.strokeStyle='#8e4137';g.lineWidth=3;g.strokeRect(779,11,234,298);
    g.font='bold 36px "Songti SC",serif';g.fillStyle='#983d32';g.fillText('通　知',896,63);
    fill(792,77,208,2,'#97362f');g.font='21px "Kaiti SC",serif';g.fillStyle='#544638';
    ['请各位住户','将自行车摆放整齐，','保持巷道畅通。','谢谢大家配合！'].forEach((s,i)=>g.fillText(s,896,124+i*35));
    g.font='18px "Kaiti SC",serif';g.fillText('居民小组',933,282);
    for(let i=0;i<3;i++){
      const y=i*106;
      fill(1024,y,256,106,['#35635b','#1c527e','#963e2d'][i]);
      g.strokeStyle='#d6d3bb';g.lineWidth=2;g.strokeRect(1031,y+7,242,91);
      g.fillStyle='#eee5cd';g.font='bold 39px "Songti SC",serif';
      g.fillText(['牛 奶 箱','请勿停车','请勿张贴'][i],1152,y+67,217);
    }
    g.restore();
  });
}

function segments(path:readonly Point[]){
  const result:Segment[]=[];
  for(let i=1;i<path.length;i++){
    const start=path[i-1],x=path[i][0]-start[0],z=path[i][1]-start[1],length=Math.hypot(x,z);
    if(length<.0001)continue;
    const tx=x/length,tz=z/length;
    result.push({start,length,tx,tz,nx:-tz,nz:tx,yaw:Math.atan2(tz,-tx),
      first:i===1,last:i===path.length-1,startCut:0,endCut:0});
  }
  // Intersect the two parallel offset lines at each bend. Both strips share
  // exactly the same edge, including the deep outside corner behind the school.
  for(let i=1;i<result.length;i++){
    const prev=result[i-1],next=result[i];
    const turn=(prev.tx*next.nx+prev.tz*next.nz)/Math.max(.001,1+prev.tx*next.tx+prev.tz*next.tz);
    prev.endCut=turn;next.startCut=-turn;
  }
  return result;
}
function at(seg:Segment,s:number,offset:number):Point{
  return [seg.start[0]+seg.tx*s+seg.nx*offset,seg.start[1]+seg.tz*s+seg.nz*offset];
}

function concreteLane(group:THREE.Group,parts:Segment[],surfaces:Surfaces){
  const points:number[]=[],tex:number[]=[],tints:number[]=[],indices:number[]=[];
  const widths=[-3.3,-3.15,-3,-2.9,-2.76,-2.38,-1.73,-1.21,-.57,0,.55,1.2,1.71,2.34,2.75,2.87,3,3.15,3.3];
  const rand=schoolRandom(1625);
  for(const seg of parts){
    const {last,startCut,endCut,length}=seg;
    const count=Math.max(1,Math.round(length/4.76)),cols=widths.length;
    let previous=-1;
    function row(f:number,brightness:number){
      const base=points.length/3;
      for(let j=0;j<cols;j++){
        const d=widths[j],start=startCut*d;
        const end=last&&seg.tz>.1 ? (.05-seg.start[1]-seg.nz*d)/seg.tz : length+endCut*d;
        const s=start+(end-start)*f,[x,z]=at(seg,s,d);
        const gutter=Math.exp(-((Math.abs(d)-2.93)**2)/.012),edge=Math.abs(d)/3.3;
        const y=z>-.95||x>149?.008:.003*Math.sin(x*1.2+z*.7)+.003*Math.sin(z*1.3)-gutter*.011;
        points.push(x,y,z);tex.push(x/5.32,-z/5.32);
        const grey=brightness*(.98-.13*edge**4-.25*gutter-.054*rand());
        tints.push(grey*1.02,grey,grey*.96);
        if(previous>=0&&j>0){
          const p=previous+j-1,k=base+j-1;
          indices.push(p,p+1,k,p+1,k+1,k);
        }
      }
      previous=base;
    }
    for(let i=0;i<count;i++){
      const tone=.975+.055*rand();
      for(const [u,shade] of [[0,.67],[.005,1.03],[.115,.98],[.44,1],[.8,.975],[.995,.94]])row((i+u)/count,shade*tone);
    }
    row(1,.7);
  }
  const road=new THREE.BufferGeometry();
  road.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  road.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
  road.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  road.setIndex(indices);road.computeVertexNormals();
  const concrete=surfaces.concrete.clone();
  concrete.vertexColors=true;concrete.onBeforeCompile=surfaces.concrete.onBeforeCompile;
  concrete.customProgramCacheKey=()=> 'daotian-back-lane';
  concrete.userData.preserveShading=true;
  const lane=new THREE.Mesh(road,concrete);lane.name='巷口 · 水泥路';lane.receiveShadow=true;group.add(lane);
}

/** Exterior side of the lane is the left normal (-dz, dx), while the school
 * remains on the other side. Local +Z faces into the lane, local +X runs back
 * towards the previous bend. The centre 5.4 m is reserved for walking. */
export function buildAlley(parent:THREE.Group,path:readonly Point[],garden:ReturnType<typeof buildGarden>,
  surfaces:Surfaces,details?:SchoolDetails){
  if(path.length<2)return;
  const group=new THREE.Group();group.name='家属院 · 回砂子塘路的小巷';parent.add(group);
  const parts=segments(path);concreteLane(group,parts,surfaces);
  const r=schoolRandom(1361),pose=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  const origin=new THREE.Matrix4(),v=new THREE.Vector3(),temp=new THREE.Vector3();
  const mat=new THREE.MeshStandardMaterial({roughness:.81});
  const sheet=new THREE.MeshStandardMaterial({map:wallAtlas(),roughness:.92,vertexColors:true});
  sheet.userData.preserveShading=true;
  const signs={p:[] as number[],uv:[] as number[],rgb:[] as number[],indices:[] as number[]};
  const cube=new THREE.BoxGeometry(),shaft=new THREE.CylinderGeometry(1,1,1,8);
  const post=new THREE.CylinderGeometry(.58,1,1,10);
  const groups=new Map<THREE.BufferGeometry,{m:THREE.Matrix4,c:THREE.Color}[]>();
  function anchor(seg:Segment,s:number,k:number,tilt=0){
    const [x,z]=at(seg,s,k);origin.makeRotationY(seg.yaw+tilt).setPosition(x,0,z);
  }
  function piece(geometry:THREE.BufferGeometry,color:string){
    pose.updateMatrix();
    let group=groups.get(geometry);
    if(!group){group=[];groups.set(geometry,group);}
    group.push({m:new THREE.Matrix4().multiplyMatrices(origin,pose.matrix),c:new THREE.Color(color)});
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,color:string,tilt=0){
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(tilt,0,0);piece(cube,color);
  }
  function rod(a:XYZ,b:XYZ,radius:number,color:string,shape=shaft){
    v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    pose.scale.set(radius,v.length(),radius);pose.quaternion.setFromUnitVectors(up,v.normalize());
    pose.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);piece(shape,color);
  }
  function panel(x:number,y:number,z:number,w:number,h:number,u:number,v:number,du:number,dv:number,tint='#ffffff',angle=0){
    const base=signs.p.length/3,c=new THREE.Color(tint),si=Math.sin(angle),co=Math.cos(angle);
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      const dx=(a-.5)*w,dy=(b-.5)*h;
      temp.set(x+dx*co-dy*si,y+dx*si+dy*co,z).applyMatrix4(origin);
      signs.p.push(temp.x,temp.y,temp.z);signs.rgb.push(c.r,c.g,c.b);
      signs.uv.push((u+1.6+a*(du-3.2))/1280,1-(v+1.6+(1-b)*(dv-3.2))/1280);
    }
    signs.indices.push(base,base+1,base+2,base,base+2,base+3);
  }
  const paper=(x:number,y:number,z:number,a=0)=>panel(x,y,z,.34,.425,768,960,256,320,'#fff9ee',a);
  function readCase(){
    box(0,1.408,.076,2.24,1.012,.122,'#375b54');panel(0,1.408,.144,2.185,.94,0,960,768,320);
    for(const side of [-1,1]){
      box(side*1.109,1.411,.12,.048,1.034,.086,zinc);
      box(0,1.408+side*.485,.115,2.22,.046,.102,'#9e9e8d');
    }
    box(0,1.41,.158,.025,.951,.044,zinc);
    box(0,1.97,.121,2.38,.075,.324,'#386557',.19);
    box(0,1.923,.28,2.37,.066,.045,'#28463c');
  }
  function milkBoxes(){
    for(const j of [-1,0,1]){
      const x=.305*j;
      box(x,1.142,.131,.282,.345,.228,j===0?'#45645a':'#39586b');
      box(x,1.326,.131,.302,.025,.254,'#728784');
      box(x,1.245,.247,.182,.029,.014,lead);
      panel(x,1.155,.249,.208,.085,1024,960,256,106);
      box(x+.084,1.023,.257,.035,.041,.033,zinc);
    }
  }
  let gates=0;
  function gate(){
    const id=gates++,paint=['#476168','#65483c','#416159','#696962'][id%4];
    for(const s of [-1,1]){
      box(s*1.219,1.16,.046,.264,2.32,.286,'#b1a993');
      box(s*1.219,2.323,.047,.329,.083,.347,'#817d72');
      box(s*.531,1.06,.065,1.047,2.034,.037,paint);
      for(const y of [.187,1.375,1.982])box(s*.534,y,.104,1.051,.058,.06,'#3f4643');
      for(let j=0;j<6;j++)box(s*(.095+j*.166),.772,.089,.019,1.11,.017,'#313b36');
      box(s*.53,1.684,.088,.963,.52,.018,'#252c28');
      for(let j=0;j<8;j++)box(s*(.075+j*.13),1.689,.119,.017,.557,.022,paint);
      box(s*.029,1.05,.125,.044,2.066,.035,slate);
      box(s*.107,1.025,.139,.026,.188,.043,zinc);
      if(id%3===1){
        for(let j=0;j<5;j++)box(s*(.27+j*.13),2.382,.116,.069,.038,.554,'#65625c',.135);
      }
    }
    box(0,2.138,.031,2.22,.144,.198,slate);
    box(0,2.316,.096,2.92,.12,.453,id%2?'#646159':'#7d8179',.114);
    box(0,2.229,.315,2.949,.093,.046,id%2?'#8c4935':'#355d60');
    box(0,.057,.064,2.38,.114,.451,'#8e877a');
    if(id%3!==0)panel(.51,1.078,.135,.46,.19,1024,1066,256,106);
    else paper(-.55,1.113,.132,.043);
  }
  function bin(){
    box(0,.398,0,.486,.692,.404,'#3b6653');
    for(const side of [-1,1]){
      box(side*.207,.394,.207,.031,.617,.028,'#497663');
      box(side*.21,.061,-.128,.073,.116,.13,dark);
    }
    box(0,.742,0,.524,.074,.47,'#2b5543');
    box(0,.787,-.02,.49,.031,.393,'#537661',-.055);
    box(0,.763,.231,.28,.03,.053,'#8a9175');
    for(const y of [.145,.681])box(0,y,.2,.455,.021,.02,'#4c7265');
  }
  function drain(){
    box(0,.005,0,.698,.017,.313,dark);
    for(const s of [-1,1])box(0,.012,s*.149,.69,.014,.019,'#605e55');
    for(let j=-6;j<=6;j++)box(j*.054,.012,0,.026,.017,.28,'#57574d');
  }
  let lastWires:XYZ[]|undefined,poles=0;
  function pole(seg:Segment,s:number){
    anchor(seg,s,3.039);
    const index=poles++;
    rod([0,-.05,0],[0,7.45,0],.144,'#8c8b81',post);
    for(let i=0;i<5;i++){
      const h=.197*i;
      rod([0,h,0],[0,h+.178,0],.145-i*.0017,i%2?'#c5bca6':'#8e5848');
    }
    for(const y of [4.69,6.93]){
      box(0,y,0,.109,.073,y>6?1.246:.642,slate);
      for(const side of [-1,1])rod([0,y-.22,0],[0,y,side*(y>6?.477:.238)],.014,slate);
    }
    if(index%2===0){
      rod([0,5.73,0],[0,6.249,1.283],.037,zinc);
      rod([0,5.327,0],[0,6.135,1.013],.016,slate);
      box(0,6.215,1.434,.318,.121,.635,'#9c9c92');
      box(0,6.148,1.463,.269,.049,.524,'#eee1b5');
    }else{
      box(0,2.077,.169,.301,.421,.153,'#82867f');
      box(0,2.078,.251,.259,.373,.022,'#9b9c8e');
      for(let j=0;j<4;j++)box(-.012,1.939+j*.023,.26,.133,.011,.011,lead);
      rod([.085,2.16,.181],[.076,4.66,.106],.018,lead);
    }
    const next:XYZ[]=[];
    for(const [y,z] of [[7.06,-.507],[7.06,-.18],[7.06,.17],[7.06,.507],[4.79,-.247],[4.79,.247]]){
      rod([0,y-.129,z],[0,y+.035,z],.041,'#554b40');
      rod([0,y-.026,z],[0,y+.004,z],.055,'#7e7264');
      temp.set(0,y+.025,z).applyMatrix4(origin);next.push([temp.x,temp.y,temp.z]);
    }
    origin.identity();
    if(lastWires)for(let i=0;i<next.length;i++){
      const a=lastWires[i],b=next[i],span=Math.hypot(b[2]-a[2],b[0]-a[0]);
      const segments=Math.max(3,Math.ceil(span/3.25)),sag=span*(.009+r()*.018);
      let prev=a;
      for(let j=1;j<=segments;j++){
        const t=j/segments;
        const q:XYZ=[a[0]+t*(b[0]-a[0]),a[1]-4*sag*t*(1-t),a[2]+t*(b[2]-a[2])];
        rod(prev,q,i===5?.015:.0075,dark);prev=q;
      }
    }
    lastWires=next;
  }
  function wall(seg:Segment,a:number,b:number,h:number,finish:number){
    const count=Math.max(1,Math.round((b-a)/6.6)),w=(b-a)/count;
    const base=['#ac9e87','#826554','#9c9e91'][finish];
    const tint=['#fffdf7','#ebe6db','#f7eeeb','#e3dfd6','#fdf5e6'];
    for(let i=0;i<count;i++){
      const center=a+(i+.5)*w;
      anchor(seg,center,3.318);
      box(0,h/2-.053,-.116,w+.005,h+.111,.219,base);
      panel(0,h/2,.003,w+.003,h,0,finish*320,1280,320,tint[Math.floor(r()*tint.length)]);
      box(0,.093,.004,w+.002,.184,.043,finish===2?'#5b6051':'#6e6656');
      box(0,h+.017,-.095,w+.007,.082,.321,finish===1?'#796455':'#928c80');
      box(0,h-.04,-.074,w+.007,.039,.244,'#726c60');
      if(i===0)box(w*.5,h*.5,-.063,.174,h+.13,.324,base);
      box(-w*.5,h*.5,-.063,.174,h+.13,.324,base);
      box(-w*.5,h+.079,-.062,.268,.075,.374,'#a29b87');
    }
  }
  let lots=0,bikes=0;
  for(const seg of parts){
    const begin=seg.first?6.84:3.416*seg.startCut-.058;
    const end=seg.last&&seg.tz>.1 ? (-5.86-seg.start[1])/seg.tz : seg.length+3.416*seg.endCut+.058;
    if(end<=begin+2)continue;
    const taken:{s:number,radius:number}[]=[];
    const clear=(s:number,radius:number)=>s>begin+radius&&s<end-radius&&
      !taken.some(t=>Math.abs(s-t.s)<radius+t.radius+.32);
    const reserve=(s:number,radius:number)=>taken.push({s,radius});
    const polesInRun=Math.max(1,Math.round((end-begin-9)/30));
    for(let i=0;i<=polesInRun;i++){
      const s=begin+4.48+(end-begin-8.96)*i/polesInRun;
      if(!clear(s,1.07))continue;
      pole(seg,s);reserve(s,1.07);
      const [x,z]=at(seg,s,3.039);details?.shade(group,x,.013,z,.81,.81,.36);
    }
    const yards=Math.max(1,Math.round((end-begin)/38)),run=(end-begin)/yards;
    for(let i=0;i<yards;i++){
      const id=lots++,a=begin+i*run,b=a+run;
      const finish=[0,1,2,0,2,1,0,1,2,0,1][id%11];
      const h=[2.22,2.054,2.381][finish]+.12*r();
      const preferred=a+run*(.37+r()*.29);
      const door=[preferred,preferred+4,preferred-4,(a+b)*.5].find(s=>s>a+5&&s<b-5&&clear(s,1.54));
      if(!door||id%5===3){wall(seg,a,b,h,finish);continue;}
      wall(seg,a,door-1.27,h,finish);wall(seg,door+1.27,b,h,finish);
      anchor(seg,door,3.325);box(0,1.105,-.061,2.54,2.21,.103,dark);gate();reserve(door,1.5);
      const side=id%2===0?-1:1;
      const feature=door+side*3.34;
      if(clear(feature,1.29)){
        anchor(seg,feature,3.3);
        if(id%4===0)readCase();
        else if(id%4===1)milkBoxes();
        else if(id%4===2)paper(0,1.437,.028,-.052);
        else panel(0,1.554,.029,.551,.23,1024,1172,256,106);
        reserve(feature,1.18);
      }
      if(details&&id%3!==1){
        for(let j=0;j<(id%4?1:2);j++){
          const s=door-side*(3.3+2.14*j);
          if(!clear(s,.92))continue;
          const [x,z]=at(seg,s,3.005),yaw=seg.yaw+Math.PI*(bikes%2)+.072*(r()-.5);
          details.add(group,'Bicycle',x,.003,z,yaw,.92+r()*.044,['#e6dfda','#f9ede0','#deebed'][bikes++%3]);
          for(const sign of [-1,1])details.shade(group,x+sign*.494*Math.cos(yaw),.012,z-sign*.494*Math.sin(yaw),.75,.46,.38);
          reserve(s,.92);
        }
      }
      if(id%3===1||id%4===0){
        const s=door+side*5.7;
        if(clear(s,.365)){
          anchor(seg,s,2.994);bin();reserve(s,.367);
          const [x,z]=at(seg,s,2.994);details?.shade(group,x,.013,z,.91,.92,.56);
        }
      }
    }
    // Young roadside trees sit just inside the wall. Keep long gaps in the
    // row at the pocket gates and leave the two street junctions clear.
    for(let s=begin+8+r()*4;s<end-5;s+=7.9+r()*8.31){
      if(!clear(s,1.61))continue;
      const [x,z]=at(seg,s,3.213);
      if(x>143||z>-10)continue;
      garden.tree(x,z,6.55+r()*2.01);reserve(s,1.6);
    }
    for(let s=begin+7;s<end-4;s+=15.7+r()*6){
      if(clear(s,.406)){anchor(seg,s,2.925);drain();}
    }
  }
  for(const [geo,list] of groups){
    const mesh=new THREE.InstancedMesh(geo,mat,list.length);
    mesh.name='巷子里的院墙、门窗和旧电杆';
    list.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
    mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
  if(signs.indices.length){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(signs.p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(signs.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(signs.rgb,3));
    geo.setIndex(signs.indices);geo.computeVertexNormals();
    const faces=new THREE.Mesh(geo,sheet);faces.name='旧砖、墙报与牛奶箱';faces.receiveShadow=true;group.add(faces);
  }
}
