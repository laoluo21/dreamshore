import * as THREE from 'three';
import { sewing } from './courtyard-housing.ts';

const left = -39, right = -5.9, back = -11.6, face = -.32;
const base = -1.15, first = 2.93, storey = 2.86, top = first + 5 * storey;
const edges = [-5.9, -9.5, -13.42, -16.86, -20.25, -24.13, -27.7, -31.3, -35.35, -39];
const oxide = '#67564a', putty = '#b1a68e', iron = '#7e807d';
const linens = ['#bda690','#e2dece','#7e8fa4','#aeb8b6','#5d6778','#9e5554','#415365','#e4d3b4'];

function canvas(width: number, height: number) {
  const image = document.createElement('canvas');
  image.width = width; image.height = height;
  return image.getContext('2d')!;
}

function texture(ctx: CanvasRenderingContext2D) {
  const tex = new THREE.CanvasTexture(ctx.canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

type Random = () => number;

// A weathered wall sheet with brick, tiled repairs, drip stains and contact shade.
// Its courses and the window bays use the same metric grid as the model.
function streetWall(rand: Random) {
  const c = canvas(2048, 1152);
  const sx = c.canvas.width / (right - left), sy = c.canvas.height / (top - base);
  const X = (x: number) => (x - left) * sx, Y = (y: number) => (top - y) * sy;
  const drip = (x: number,y: number,w: number,h: number,opacity: number) => {
    const grad = c.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,'rgba(35,27,19,'+opacity+')');
    grad.addColorStop(1,'rgba(48,39,23,0)');
    c.fillStyle = grad; c.fillRect(x,y,w,h);
  };
  c.fillStyle = '#917967'; c.fillRect(0,0,2048,1152);
  for (let i=0;i<edges.length-1;i++) {
    const a = X(edges[i+1]), b = X(edges[i]), tile = [1,4,6].includes(i);
    c.save(); c.beginPath(); c.rect(a,0,b-a,1152); c.clip();
    const width = sx*(tile?.097:.245), height = sy*(tile?.097:.078);
    c.fillStyle = tile ? '#908575' : '#9f8a74'; c.fillRect(a,0,b-a,1152);
    const tones = tile ? ['#c4b8a2','#bfb39d','#b8ae9d','#b3a998'] :
      ['#985f49','#825647','#a56d54','#93634d','#976d59','#996952','#775744'];
    for (let j=0; j*height<1152; j++) {
      for (let x=a-(tile?0:j%2*width*.5);x<b;x+=width) {
        c.fillStyle=tones[Math.floor(rand()*tones.length)];
        c.fillRect(x,j*height,width-.49,height-.46);
      }
    }
    for (let j=0;j<5;j++) {
      const y=Y(first+j*storey);
      c.fillStyle='#887c69';c.fillRect(a,y-4,b-a,10);
      c.fillStyle='#b8ad97';c.fillRect(a,y-4,b-a,2);
      drip(a,y+4,b-a,23,.46);
      // Broad downwash and the slender dark lines from the edges of old sills.
      const band = (b-a)*.83, offset=a+(b-a-band)/2;
      drip(offset,y-49,band,61,.66);
      for (let k=0;k<20;k++) {
        const x=offset+rand()*band;
        drip(x,y-48,1+rand()*5,18+rand()*56,.09+rand()*.18);
      }
      for(const end of [offset,offset+band-3])drip(end,y-50,4,53+rand()*55,.29);
    }
    c.restore();
  }
  c.fillStyle='#817565';c.fillRect(0,Y(first),2048,1152);
  c.fillStyle='#534c41';c.fillRect(0,1098,2048,54);
  drip(0,Y(first),2048,90,.60);drip(0,0,2048,44,.69);
  for(let i=0;i<1100;i++)drip(rand()*2048,rand()*1152,rand()*8,12+rand()*80,.02+rand()*.17);
  // Low-frequency dirt mottling, combined with smaller grit. Stamping a
  // greyscale tile at several scales keeps this independent of the screen DPI.
  const noise = canvas(256,144), pixels=noise.createImageData(256,144);
  for(let i=0;i<pixels.data.length;i+=4) {
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=rand()*255;
    pixels.data[i+3]=255;
  }
  noise.putImageData(pixels,0,0);
  c.globalCompositeOperation='overlay';
  for(const [sample,alpha] of [[32,.23],[86,.16],[256,.12]]){
    c.globalAlpha=alpha;c.drawImage(noise.canvas,0,0,sample,sample*9/16,0,0,2048,1152);
  }
  c.globalAlpha=.15;
  for(let x=0;x<2048;x+=256)for(let y=0;y<1152;y+=144)c.drawImage(noise.canvas,x,y);
  return texture(c);
}

// Small details share one atlas. The folds and half-drawn curtains sit behind
// real sash bars and the cages, so they recede as you pass below the windows.
const litRooms=new Set([3,8,13,23]);
function householdAtlas(rand:Random) {
  const c=canvas(1024,1024);
  for(let n=0;n<32;n++) {
    c.save();c.translate(n%4*256,Math.floor(n/4)*128);c.beginPath();c.rect(0,0,256,128);c.clip();
    const grad=c.createLinearGradient(0,0,10,128);
    grad.addColorStop(0,'#141b1c');grad.addColorStop(.24,['#364449','#465256','#3d494e','#434f56'][n%4]);
    grad.addColorStop(.67,['#39423c','#2b3336','#293130'][n%3]);grad.addColorStop(1,'#1f211f');
    c.fillStyle=grad;c.fillRect(0,0,256,128);
    for(let j=0;j<9;j++) {
      c.fillStyle='rgba(10,18,17,.22)'; c.fillRect(rand()*256,82+rand()*38,rand()*34+6,61);
    }
    if(litRooms.has(n)){
      const glow=c.createRadialGradient(136,23,7,136,23,151);
      glow.addColorStop(0,'#fbe4a3');glow.addColorStop(.48,'#c58d4b');glow.addColorStop(1,'#42392f');
      c.fillStyle=glow;c.fillRect(0,0,256,128);
      c.fillStyle='#5d5145';c.fillRect(98,13,76,6);
      c.fillStyle='#fff5d2';c.fillRect(100,19,72,4);
      c.fillStyle='#694c38';c.fillRect(n%2?26:187,51,58,86);
      for(const yy of [63,85,107]){
        for(let k=0;k<7;k++){
          c.fillStyle=['#55402e','#825d34','#8e6946','#392e28'][(n+k)%4];
          c.fillRect((n%2?31:190)+7*k,yy,5,13+(n*k)%6);
        }
      }
      c.fillStyle='#3b362e';c.fillRect(0,113,256,16);
    }
    for(const side of [0,1]) {
      const end=rand()*(n%4===0?120:69)+4;
      c.fillStyle=['#ad8e82','#b9af96','#a7b6b4','#829a99','#bcb4a1'][n%5];
      for(let x=0;x<end;x++) {
        c.globalAlpha=(.43+.2*Math.sin(x*.54+side)+.10*Math.sin(x*1.24))*(n%6===3?.38:1);
        c.fillRect(side?255-x:x,5,1.2,119+3*Math.cos(x*.47));
      }
      c.globalAlpha=1;
    }
    c.fillStyle='rgba(15,17,13,.58)';c.fillRect(0,0,256,6);
    const dark=c.createLinearGradient(0,0,0,41); dark.addColorStop(0,'rgba(0,0,0,.63)');dark.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=dark;c.fillRect(0,0,256,44);
    if(n%5===2){c.fillStyle='rgba(13,18,18,.56)';c.fillRect(64,0,64,128);}
    if(n===30){
      c.fillStyle='#d0c7b1';c.fillRect(0,0,256,128);
      c.fillStyle='#484c4b';c.beginPath();c.arc(78,64,54,0,Math.PI*2);c.fill();
      c.strokeStyle='#c6c6bc';c.lineWidth=1.3;
      for(let r=11;r<55;r+=4){c.beginPath();c.arc(78,64,r,0,Math.PI*2);c.stroke();}
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        c.beginPath();c.moveTo(78,64);c.lineTo(78+54*Math.cos(a),64+54*Math.sin(a));c.stroke();
      }
      c.fillStyle='#aaa897';c.beginPath();c.arc(78,64,10,0,Math.PI*2);c.fill();
      c.fillStyle='#b6ad9a';c.fillRect(157,0,3,128);
      c.fillStyle='#637785';c.fillRect(178,19,50,11);c.fillStyle='#b56b55';c.fillRect(177,18,9,11);
      c.fillStyle='#877f72';for(let i=0;i<6;i++)c.fillRect(177,72+i*5,54,2);
    }
    if(n===31){
      c.fillStyle='#214e75';c.fillRect(0,0,256,128);
      c.strokeStyle='#cccabb';c.lineWidth=3;c.strokeRect(7,7,242,114);
      c.fillStyle='#ece8d5';c.font='bold 30px sans-serif';c.textAlign='center';
      c.fillText('砂 子 塘 路',128,51);c.font='bold 40px sans-serif';c.fillText('家属楼',128,102);
    }
    c.restore();
  }
  return texture(c);
}

export function buildOldFlats(parent:THREE.Group):void {
  let seed=31972;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=new THREE.Group();group.name='砂子塘路 · 楼上人家';parent.add(group);
  const cube=new THREE.BoxGeometry(),tube=new THREE.CylinderGeometry(1,1,1,7),cloth=sewing();
  const chalk=new THREE.MeshStandardMaterial({roughness:.91});
  const metal=new THREE.MeshStandardMaterial({roughness:.57,metalness:.19});
  const cotton=new THREE.MeshStandardMaterial({roughness:.95,side:THREE.DoubleSide,vertexColors:true});
  const atlas=new THREE.MeshStandardMaterial({map:householdAtlas(rand),roughness:.42,metalness:.12});
  const amber=new THREE.MeshBasicMaterial({map:atlas.map,color:'#c4b7a1'});
  const wall=new THREE.MeshStandardMaterial({map:streetWall(rand),roughness:.95});
  const p=new THREE.Object3D(), up=new THREE.Vector3(0,1,0);
  const parts=new Map<THREE.BufferGeometry, Map<THREE.Material,{m:THREE.Matrix4,color:THREE.Color}[]>>();
  function stamp(shape:THREE.BufferGeometry,mat:THREE.Material,color:string) {
    let batch=parts.get(shape);
    if(!batch){batch=new Map();parts.set(shape,batch);}
    const list=batch.get(mat)??[];p.updateMatrix();
    list.push({m:p.matrix.clone(),color:new THREE.Color(color)});batch.set(mat,list);
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,color:string,mat=chalk,tilt=0) {
    p.position.set(x,y,z);p.rotation.set(tilt,0,0);p.scale.set(w,h,d);stamp(cube,mat,color);
  }
  function bar(a:number[],b:number[],radius=.012,color=iron){
    const from=new THREE.Vector3().fromArray(a),delta=new THREE.Vector3().fromArray(b).sub(from);
    p.position.copy(from).addScaledVector(delta,.5);p.scale.set(radius,delta.length(),radius);
    p.quaternion.setFromUnitVectors(up,delta.normalize());stamp(tube,metal,color);
  }
  function wire(x:number,y:number,z:number,xx:number,yy:number,zz:number,sag:number,thickness=.013,color='#393936'){
    let prev=[x,y,z];
    for(let i=1;i<=7;i++){
      const t=i/7,next=[x+(xx-x)*t,y+(yy-y)*t-4*sag*t*(1-t),z+(zz-z)*t];
      bar(prev,next,thickness,color);prev=next;
    }
  }
  // All textured faces of a given surface are coalesced by the room batcher.
  function sheet(mat:THREE.Material,x:number,y:number,z:number,w:number,h:number,
    u:number,v:number,du:number,dv:number,yaw=0) {
    const g=new THREE.PlaneGeometry(w,h),uv=g.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setXY(j,u+du*uv.getX(j),v+dv*uv.getY(j));
    const mesh=new THREE.Mesh(g,mat);mesh.receiveShadow=true;
    mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);
  }
  function pane(x:number,y:number,z:number,w:number,h:number,n:number,yaw=0) {
    sheet(litRooms.has(n)?amber:atlas,x,y,z,w,h,(n%4+.012)/4,(7-Math.floor(n/4)+.02)/8,.976/4,.96/8,yaw);
  }
  function wallSection(a:number,b:number,lo:number,hi:number){
    sheet(wall,(a+b)*.5,(lo+hi)*.5,face+.002,b-a,hi-lo,
      (a-left)/(right-left),(lo-base)/(top-base),(b-a)/(right-left),(hi-lo)/(top-base));
  }
  function shell(a:number,b:number,z0:number,z1:number,lo:number,hi:number,color:string) {
    block((a+b)/2,(lo+hi)/2,(z0+z1)/2,b-a,hi-lo,z1-z0,color);
  }
  // Leave an actual shop-sized void below the easternmost flat.
  shell(left,right,back,face,first,top,'#ad9e88');
  shell(left,edges[1],back,face,base,first,'#7e7567');
  shell(edges[1],right,back,-4.015,base,first,'#857969');
  wallSection(left,right,first,top);wallSection(left,edges[1],base,first);
  // Repaired render on the exposed end, layered with a mottled coat of lime.
  const end=canvas(512,768);
  end.fillStyle='#c2b59f';end.fillRect(0,0,512,768);
  for(let i=0;i<3300;i++){
    end.fillStyle=rand()>.5?'#503d3012':'#f2e1c919';
    end.fillRect(rand()*512,rand()*768,rand()*6,rand()*39);
  }
  for(let j=0;j<5;j++){
    const y=j*768/5;
    end.fillStyle='#5847382b';end.fillRect(0,y,512,2);
    const g=end.createLinearGradient(0,y,0,y+29);g.addColorStop(0,'#3a28182b');g.addColorStop(1,'#53443600');
    end.fillStyle=g;end.fillRect(0,y,512,29);
  }
  const render=new THREE.MeshStandardMaterial({map:texture(end),roughness:1});
  sheet(render,right+.004,(top+first)/2,(face+back)/2,face-back,top-first,0,0,1,1,Math.PI/2);
  function laundry(x:number,y:number,width:number,n:number){
    const z=.206;
    bar([x-width/2,y,z],[x+width/2,y,z],.013,'#756c58');
    const arrangements=[[cloth.shirt,cloth.trousers,cloth.shirt],[cloth.quilt,cloth.shirt],
      [cloth.trousers,cloth.shirt],[cloth.shirt,cloth.quilt],[cloth.quilt,cloth.trousers]];
    const shapes=arrangements[(n+Math.floor(n/7))%arrangements.length];
    shapes.forEach((shape,i)=>{
      const xx=x+width*((i+.5)/shapes.length-.5), isShirt=shape===cloth.shirt;
      const yy=y-(isShirt?.14:.03);
      p.position.set(xx,yy,z);p.rotation.set(0,.11*(rand()-.5),.065*(rand()-.5));
      p.scale.set(shape===cloth.quilt?width*.41:isShirt?.71:.42,isShirt?.65:.87,.47);
      stamp(shape,cotton,linens[(n+i*3)%linens.length]);
      if(isShirt){
        bar([xx,y+.015,z],[xx,yy+.04,z],.01);
        for(const s of [-1,1])bar([xx,yy+.04,z],[xx+s*.185,yy-.06,z],.008);
      }else for(const s of [-1,1])block(xx+s*.17,y,z,.028,.067,.025,'#bb855b');
    });
  }
  function compressor(x:number,y:number){
    block(x,y,-.078,.82,.51,.36,'#b5ae9f',metal);
    pane(x,y,.105,.811,.505,30);
    for(const s of [-1,1]){
      block(x+s*.254,y-.29,-.09,.048,.06,.48,'#655a4e',metal);
      bar([x+s*.254,y-.56,-.30],[x+s*.254,y-.29,.09],.022,'#645d4e');
    }
    wire(x+.41,y-.10,-.06,x+.63,y+.44,-.29,.18,.027,'#c8baa5');
  }
  function rainHood(x:number,y:number,w:number,col:string){
    block(x,y,-.019,w,.035,.61,col,metal,.20);
    block(x,y-.072,.276,w,.06,.025,'#877c6b',metal);
    for(const s of [-1,1]) {
      const xx=x+s*(w*.5-.11);bar([xx,y-.31,-.29],[xx,y-.06,.235],.017,iron);
    }
  }
  function flowerBox(x:number,y:number,n:number){
    block(x,y+.08,.086,.48,.16,.225,n%2?'#9d5841':'#887968');
    block(x,y+.17,.086,.52,.04,.25,'#ac8a6b');
    for(let j=0;j<12;j++){
      const px=x+(rand()-.5)*.46;
      p.position.set(px,y+.22+rand()*.12,.08+rand()*.08);p.rotation.set(.4*rand(),rand(),rand()*2-1);
      p.scale.set(.047,.18*rand()+.08,.044);stamp(cube,chalk,['#56612d','#52613c','#667340','#445132'][j%4]);
    }
  }
  function openSash(hinge:number,foot:number,z:number,width:number,h:number,angle:number){
    // Project the free edge of the frame and its glass about the same hinge.
    const cos=Math.cos(angle),sin=Math.sin(angle);
    function rail(offset:number,dh:number,w:number,height:number){
      p.position.set(hinge+offset*cos,foot+dh,z-offset*sin);
      p.rotation.set(0,angle,0);p.scale.set(w,height,.04);stamp(cube,metal,'#b3aa94');
    }
    for(const u of [0,width])rail(u,h/2,.037,h);
    for(const y of [.02,h-.02])rail(width/2,y,width,.04);
    const a=hinge+width*.5*cos,b=z-width*.5*sin;
    pane(a,foot+h/2,b,width-.025,h-.036,9,angle);
    pane(a,foot+h/2,b,width-.025,h-.036,9,angle+Math.PI);
  }
  function household(x:number,foot:number,n:number){
    // Sill depth runs from the sash to the outside grille. Keep small items
    // within it, and lean the long mop handle against the frame.
    if(n===0){
      p.position.set(x,foot+.124,.052);p.rotation.set(0,0,0);p.scale.set(.125,.244,.125);
      stamp(tube,chalk,'#567e79');
      p.position.y=foot+.245;p.scale.set(.139,.024,.139);stamp(tube,chalk,'#b0b3a3');
      p.position.y=foot+.26;p.scale.set(.112,.012,.112);stamp(tube,chalk,'#29423e');
      bar([x,foot+.19,.05],[x-.199,foot+1.085,-.03],.016,'#a27a51');
      for(const s of [-1,1])bar([x+.105*s,foot+.18,.11],[x+.035*s,foot+.09,.17],.008,'#8f9891');
    }else if(n===1){
      for(let k=0;k<2;k++){
        const xx=x+k*.06,y=foot+.109+k*.219;
        block(xx,y,.048,.356,.215,.255,k?'#916d4e':'#b6936e');
        block(xx,y,.179,.051,.215,.01,'#c6a474');
        block(xx-.089,y+.018,.181,.082,.052,.011,'#d0bfa2');
        block(xx,y+.109,.048,.051,.006,.256,'#c6a474');
      }
    }else{
      const tint=n===2?'#97533e':'#5b7979';
      block(x,foot+.102,.054,.49,.204,.226,tint);
      for(let k=0;k<6;k++)block(x-.205+k*.08,foot+.101,.17,.045,.109,.009,'#423932');
      for(let k=0;k<4;k++){
        const xx=x-.166+k*.114;
        bar([xx,foot+.16,.077],[xx,foot+.298,.077],.042,'#415534');
        bar([xx,foot+.298,.077],[xx,foot+.39,.077],.018,'#3c5131');
      }
    }
  }
  for(let i=0;i<edges.length-1;i++){
    const x=(edges[i]+edges[i+1])/2,span=edges[i]-edges[i+1];
    const bay=[0,1,3,4,6,7].includes(i);
    for(let j=0;j<5;j++){
      const b=first+j*storey, key=i*17+j*23;
      const width=span*(bay?.851:.64),h=bay?1.81:1.57;
      const foot=b+(bay?.715:.88),y=foot+h/2;
      const oldWood=i===0&&j===0 || key%7===0;
      const sash=oldWood?'#7e4936':key%6===1?'#767c78':key%9===3?'#4b655d':'#acaaa0';
      const enclosed=bay && (i!==0 || j!==0);
      const glassZ=enclosed?-.104:-.25;
      const rails=(i===0?j===1||j===3:(key%4!==0||i===1));
      if(enclosed) {
        block(x,b+.37,-.09,width+.11,.69,.475,key%3===1?'#978373':'#b0a28e');
        block(x,b+.11,-.064,width+.19,.12,.54,'#786d5f');
        block(x,b+.18,.151,width+.01,.029,.025,'#706153');
        block(x,b+.33,.152,.071,.37,.028,'#897861');
        for(const s of [-1,1]){
          block(x+s*(width/2+.01),y,-.201,.076,h+.06,.236,'#82796e');
          block(x+s*(width/2+.008),b+.41,.156,.05,.46,.019,'#716359');
        }
      }
      block(x,foot-.055,-.056,width+.19,.105,.54,putty);
      block(x,y,glassZ-.028,width+.062,h+.045,.054,'#3b3631');
      pane(x,y,glassZ+.002,width,h,key%30);
      const divisions=bay?5:3;
      for(let k=0;k<=divisions;k++) {
        const xx=x+width*(k/divisions-.5);
        block(xx,y,glassZ+.028,k===0||k===divisions?.055:.033,h+.025,.055,sash,metal);
      }
      for(const dy of [0,h-.34,h])block(x,foot+dy,glassZ+.03,width+.058,.039,.06,sash,metal);
      if(!rails&&(key%3===0||i===0))openSash(x-width*.5,foot,glassZ+.066,width/divisions,h-.34,-.64-key%4*.105);
      if(enclosed||j===4)block(x,foot+h+.075,-.065,width+.23,.11,.52,'#a69b8a');
      if(rails) {
        const grid=Math.round(width/.138), steel=key%3===1?'#929490':key%3===2?'#adaca3':'#737773';
        const z=.236;
        for(let k=0;k<=grid;k++){
          const xx=x+(k/grid-.5)*(width+.11);
          block(xx,y,z,k%6===0?.022:.013,h+.1,.015,steel,metal);
        }
        for(const dy of [-.04,.36,h-.255,h+.046]){
          block(x,foot+dy,z,width+.13,.021,.022,steel,metal);
          for(const s of [-1,1])block(x+s*(width*.5+.055),foot+dy,(glassZ+z)/2,.02,.022,z-glassZ,steel,metal);
        }
        for(const s of [-1,1])block(x+s*(width*.5+.055),y,(glassZ+z)/2,.016,h+.09,.018,steel,metal);
      }
      if((key%5===1 || key%7===3 || (i===0&&j===1))&&j!==4)laundry(x,b+2.11,width*.80,key);
      if(key%7===5 || (i===1&&j===0))flowerBox(x-.22,foot,key);
      if(i===0&&j===0)household(x+.565,foot,0);
      if(i===1&&j===1)household(x-.972,foot,1);
      if((key%7===3||key%9===0)&&j!==4)household(x+width*.345,foot,key%3+1);
      if((key%7===2||key%11===1)&&i<7&&j<4)flowerBox(x-width*.248,foot,key);
      if((i>0||j>0)&&((key%5===4&&!bay)||key%11===6||(i===0&&j===2)||(i===2&&j===1)))compressor(x+width*.22,b+.398);
      if(key%4===1 || (i===2&&j===0))rainHood(x,foot+h+.125,width+.22,['#a79579','#706c60','#74807b'][key%3]);
      const rearW=span*(bay?.69:.51),rearY=b+1.56;
      pane(x,rearY,back-.017,rearW,1.48,(key+7)%30,Math.PI);
      for(const k of [-1,0,1])block(x+k*rearW/2,rearY,back-.036,.043,1.56,.07,putty);
      for(const dy of [-.76,.39,.77])block(x,rearY+dy,back-.044,rearW+.11,.061,.11,putty);
    }
    if(i===0)continue;
    const door=i%3===1;
    block(x,base+1.29,face+.014,span-.32,2.58,.057,'#4c493f');
    if(door){
      const col=i===1?'#665247':'#59665f';
      for(const s of [-1,1]){
        const xx=x+s*(span-.54)*.25;
        block(xx,base+1.20,-.257,(span-.59)*.5,2.37,.051,col);
        for(const dy of [.1,.91,2.25])block(xx,base+dy,-.222,(span-.59)*.5,.051,.04,'#8c8676');
        block(x+s*.086,base+1.05,-.169,.034,.224,.073,'#aaa38f',metal);
      }
      pane(x,base+2.86,-.242,.43,.22,31);
      rainHood(x,base+2.59,span-.18,i===1?'#6e817a':'#948577');
    }else{
      block(x,base+1.23,-.275,span-.44,2.40,.061,i%2?'#6e776e':'#75716a',metal);
      for(let n=1;n<20;n++)block(x,base+n*.12,-.231,span-.47,.021,.027,'#534f46',metal);
      block(x,base+.04,-.21,span-.32,.076,.13,'#645b51');
    }
    block(edges[i]-.105,base+1.50,-.248,.21,3.05,.164,'#978c7d');
  }
  // Soil stacks, clips and cables follow the wall and do not cross the tea shop.
  for (const [i,x] of edges.entries()) {
    if(i%2===1||i===0)continue;
    const z=face+.097;
    bar([x,base,z],[x,top+.19,z],.061,i%4?'#827568':'#b6afa0');
    for(let j=0;j<6;j++)bar([x,first+j*storey-.15,z],[x,first+j*storey-.091,z],.079,'#675c52');
  }
  // A replacement downpipe connects the upper balconies to the old drain.
  const pipeX=-9.49;
  bar([pipeX,first+.05,.013],[pipeX,top+.07,.013],.047,'#ae9e89');
  for(let n=0;n<5;n++){
    const y=first+.57+n*storey;
    bar([pipeX,y,.013],[pipeX,y+.066,.013],.064,'#80634d');
    bar([pipeX,y+.062,.013],[pipeX+.146,y+.198,-.108],.035,'#b5ab94');
    block(pipeX,y-.199,-.115,.127,.04,.33,'#665a4b',metal);
  }
  for(const z of [-3.7,-8.31]){
    const x=right+.075;
    bar([x,first,z],[x,top+.13,z],.055,'#a49b8b');
    for(let j=0;j<5;j++)block(x,first+j*storey+.18,z,.151,.05,.15,'#756b61',metal);
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<8;i+=2){
      const y=first+.25+j*.058;
      wire(edges[i]-.11,y,.19,edges[i+2]-.10,y,.19,.15+j*.054,.011+j*.002);
    }
  }
  block((left+right)/2,top+.11,(face+back)/2,right-left+.38,.22,face-back+.34,'#827566');
  block((left+right)/2,top+.285,face-.05,right-left+.12,.24,.19,'#b3a590');
  for(const x of [-12.5,-25.7,-35.75]){
    block(x,top+1.12,-6.6,3.2,2.12,3.28,'#a79682');
    block(x,top+2.21,-6.6,3.52,.16,3.56,'#776f64');
    pane(x,top+1.33,-4.942,1.44,.71,14);
    bar([x+1.12,top+2.19,-6.8],[x+1.12,top+4.1,-6.8],.027);
    for(let j=0;j<3;j++)block(x+1.12,top+3.95-j*.18,-6.8,1.13-j*.19,.022,.024,iron,metal);
  }
  for(const [shape,batches] of parts)for(const [material,instances] of batches) {
    const mesh=new THREE.InstancedMesh(shape,material,instances.length);
    instances.forEach(({m,color},idx)=>{mesh.setMatrixAt(idx,m);mesh.setColorAt(idx,color);});
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();group.add(mesh);
  }
}
