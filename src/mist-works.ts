import * as THREE from 'three';
import {Batch,IRON,STEEL,CEMENT,WORKS,addLights,tint,add,sub,scale,norm,blend,type Lamp} from './mist-kit.ts';
import {seed,TAU,SHOT,shotPoint as pt,type XYZ} from './mist-plan.ts';
import type {Finish} from './mist-light.ts';
import {buildGalleries} from './mist-gantries.ts';

export type Emission={p:XYZ;width:number;rise:number;drift:number;dark:number;count:number};
type Context={b:Batch;lamps:Lamp[];exhaust:Emission[];rnd:()=>number;mobile:boolean};
const coal=0x303937, iron=0x4c4c44, oxide=0x51453b, rail=0x363a34;
const lit=(ctx:Context,p:XYZ,r:number,hot=false)=>ctx.lamps.push({p,size:r,col:hot?0xff9057:0xffdfb4,gain:hot?1.26:.85});

function collar(b:Batch,x:number,y:number,z:number,r:number,h:number,c:number,n=16){
  b.vessel(x,z,[[y-h*.54,r*.88],[y-h*.49,r],[y+h*.49,r],[y+h*.55,r*.88]],c,IRON,n);
}
/** Circular catwalk and split-level guard, including the posts on the sky side. */
function crown(ctx:Context,x:number,y:number,z:number,r:number,k=1){
  const {b}=ctx,n=ctx.mobile?12:18;
  collar(b,x,y,z,r,.48*k,0x262e2b,n);
  b.hoop(x,y+1.53*k,z,r-.13*k,.085*k,iron,n);
  if(!ctx.mobile)b.hoop(x,y+.85*k,z,r-.13*k,.046*k,iron,n);
  for(let i=0;i<n;i++){
    const a=i*TAU/n,v=Math.sin(a),u=Math.cos(a),px=x+v*(r-.13*k),pz=z+u*(r-.13*k);
    b.bar([px,y,pz],[px,y+1.6*k,pz],.081*k,rail,4);
    if(i%3===0)b.bar([px,y-.2*k,pz],[x+v*(r-1.76*k),y-2.25*k,z+u*(r-1.76*k)],.18*k,rail,4);
  }
}
function stack(ctx:Context,x:number,z:number,top:number,r:number,bottom:number,stain:boolean,plume:number){
  const {b}=ctx;
  const h=top-bottom,dx=r*1.38;
  b.vessel(x,z,[[bottom,dx],[top-h*.51,r*1.16],[top-h*.15,r*1.01],[top,r],[top,r*.8],[top-2.7,r*.78]],stain?0x605f55:0x414743,stain?CEMENT:STEEL,18,r*2.5);
  for(const y of [top-2,top-h*.12,top-h*.31,top-h*.65]){
    const rr=r*(1+(top-y)/h*.36);
    collar(b,x,y,z,rr+.32,y===top-2?1.1:.51,stain?0x4b4840:coal);
  }
  crown(ctx,x,top-h*.145,z,r*1.09+1.02,1);
  if(r>3){
    b.bar([x+r*.40,bottom,z+dx+.3],[x+r*.40,top,z+r-.19],.155,rail,5);
    b.bar([x+r*.40+.66,bottom,z+dx+.3],[x+r*.40+.66,top,z+r-.19],.155,rail,5);
  }
  lit(ctx,[x+r,top+.6,z],.92,true);
  if(plume>0)ctx.exhaust.push({p:[x,top-.3,z],width:r*2.26,rise:plume,drift:-plume*.38,dark:stain?.35:.76,count:14});
}
function cooler(ctx:Context,px:number,py:number,width:number,d:number,shade:number){
  const {b}=ctx,[x,y,z]=pt(px,py,d),r=width*d/(2*SHOT.focal),h=r*5.4;
  const levels:[number,number][]=[[y-h,r*1.68]];
  // The shell sits on a concrete compression ring and a battered cooling house.
  const foot=y-h;
  b.vessel(x,z,[[-55,r*1.93],[foot-3.7,r*1.70],[foot-.21,r*1.82],[foot+.19,r*1.82]],0x434a45,CEMENT,32,r*1.47);
  b.box(x,foot*.5-14,z,r*3.44,foot+28,r*2.29,0x9ca09a,WORKS,43,.27,.13);
  for(let i=0;i<=18;i++){
    const u=i/18;
    levels.push([y-h+h*u,r*(.92+1.47*(u-.77)**2)]);
  }
  levels.push([y+.26,r*.985],[y+.30,r*.953],[y-4,r*.913]);
  b.vessel(x,z,levels,shade,CEMENT,40,r*1.7);
  collar(b,x,y-.76,z,r*1.035,1.55,0x585854,36);
  for(let j=1;j<=6;j++){
    const u=1-j*.139;
    collar(b,x,y-h*(1-u),z,r*(.92+1.47*(u-.77)**2)+.08,.27,0x545650,36);
  }
  crown(ctx,x,y,z,r*1.024,1.11);
  ctx.exhaust.push({p:[x,y-1,z],width:(px===203?.59:1.73)*r,rise:px===203?16:72,drift:px===203?-39:-91,dark:.17,count:12});
}
function vessel(ctx:Context,x:number,z:number,y:number,h:number,r:number,c:number,detail:number){
  const {b,rnd}=ctx;
  const bottom=y-h;
  if(detail){
    b.bar([x,bottom-r*1.70,z],[x,bottom+r*.76,z],r*.44,0x42483d,12,STEEL,true);
    for(const side of [-1,1])b.box(x+side*r*.71,bottom-r*.62,z,r*.17,r*2.3,r*.23,coal);
    b.box(x,bottom-r*1.34,z-r*.21,r*2.64,r*.33,r*1.62,0x343831,STEEL,r);
    b.pipe([[x,bottom-r*.43,z],[x,bottom-r*.43,z-r*1.91],[x,bottom-r*2.14,z-r*1.91]],r*.25,iron,.5*r,8);
  }
  const u=Math.min(1.65,Math.max(.54,r*.156)),n=detail===2?26:14;
  b.vessel(x,z,[[bottom,.29*r],[bottom+.22*r,.79*r],[bottom+.66*r,r],[y-.70*r,r],[y-.31*r,.91*r],[y-.07*r,.64*r],[y,.25*r],[y,0]],c,STEEL,n,Math.max(3.9,r*2.1));
  const bands=Math.max(3,Math.floor(h/(r*.94)));
  for(let j=0;j<bands;j++){
    const v=bottom+.68*r+(h-1.44*r)*j/(bands-1);
    collar(b,x,v,z,r+.21*u,(j===0||j===bands-1?.86:.46)*u,iron,n);
    if(j%3===1&&detail===2)collar(b,x,v+.57*u,z,r+.18*u,.18*u,0x292b26,n);
  }
  if(detail){
    crown(ctx,x,y-.44*r,z,r+u*1.33,u);
    if(detail===2)crown(ctx,x,bottom+.58*r,z,r+1.29*u,u);
    lit(ctx,[x-r*.48,y-.46*r,z+r*1.10],.67*u,rnd()<.5);
    const nn=detail===2?6:3;
    for(let j=0;j<nn;j++){
      const a=(j/nn-.5)*2.99+.15;
      const xx=x+Math.sin(a)*(r+.25*u),zz=z+Math.cos(a)*(r+.25*u);
      b.bar([xx,bottom+.3*r,zz],[xx,y-.49*r,zz],j===0?.34*u:(j===3?.17:.089)*u,j===1?oxide:coal,5);
    }
    const side=rnd()>.44?1:-1;
    b.pipe([[x,y-1,z],[x,y+3*u,z],[x+side*(r+2*u),y+3*u,z],[x+side*(r+2*u),bottom-6,z]],.55*u,0x625f52,1.8*u,8);
    if(detail===2)for(let i=0;i<5;i++){
      const side=i%2?-1:1,y0=bottom+r+rnd()*(h-2*r);
      b.bar([x+side*r*.64,y0,z+r*.57],[x+side*1.55*r,y0,z+r*.57],.22*u,coal,6);
    }
  }
}
function lattice(ctx:Context,x:number,z:number,y:number,h:number,w:number,full:boolean){
  const {b,rnd}=ctx,n=Math.round(h/Math.max(4,w*.84)),r=Math.max(.16,w*.039),f=z+w*.42;
  for(const a of [-1,1])for(const d of [-1,1])b.box(x+a*w*.5,y-h*.5,z+d*w*.42,r*1.86,h,r*1.86,coal);
  for(let j=0;j<n;j++){
    const v=y-h*j/n,v2=v-h/n;
    if(j%3===1||j===0){
      b.box(x,v,z,w*1.15,r*1.6,w*.98,0x2c3432);
      if(j>0&&full&&rnd()<.48)lit(ctx,[x+w*.4,v+.31,f+.22],r*2);
    }
    const side=j%2?-1:1;
    b.bar([x-w*.5*side,v,f],[x+w*.5*side,v2,f],r*.72,iron,4);
    if(full)b.bar([x+w*.5,v,z-w*.42*side],[x+w*.5,v2,z+w*.42*side],r*.66,iron,4);
  }
  if(full){
    b.bar([x,y-h,z],[x,y+1.7,z],w*.22,0x58564e,10,STEEL);
    b.bar([x-w*.38,y-h,z],[x-w*.38,y+w*.6,z],w*.067,coal,6);
    b.bar([x+w*.36,y-h,z],[x+w*.36,y+w*.29,z],w*.074,iron,6);
  }
}

/** The six broad drums and the elbow-shaped ducts pass in front of several
 * successively deeper, open lattice structures. Coordinates are features in the shot. */
function heart(ctx:Context){
  const {b,rnd}=ctx;
  const floors=[
    [-100,612,220,1282,616],[10,579,211,1012,600],[124,517,366,873,584],[206,394,455,744,565],
    [271,354,418,572,552],[328,273,416,522,541],[352,250,652,501,564],
    [418,220,663,455,555],[483,145,646,417,576],[541,180,719,570,558],
    [613,209,736,522,566],[385,385,735,764,490],[276,465,573,760,481],
    [203,568,430,780,458],[110,690,474,1030,447],[280,701,698,1132,435],
    [549,479,803,1037,525],[143,755,695,1345,449],[543,532,920,1173,590],[740,451,960,1078,622],
  ];
  for(const [x,y,x2,y2,d] of floors){
    const [a,h,z]=pt(x,y,d),[c,l]=pt(x2,y2,d);
    b.box((a+c)/2,(h+l)*.5,z-21,c-a,h-l,42,tint(0xacae9e,.81+rnd()*.3),WORKS,56+rnd()*41,rnd(),rnd());
    for(let yy=l+6;yy<h;yy+=9+rnd()*11)b.box((a+c)/2,yy,z+.1,c-a+.62,.75,1.24,0x242d2b);
  }
  const towers=[
    [375,277,119,43,496,0x6f685a],[512,207,164,64,496,0x91816b],[561,219,136,22,478,0x625949],
    [711,340,147,58,465,0x887b6a],[407,473,113,54,441,0x7c705d],[580,479,162,55,436,0x80705e],
    [310,343,119,28,497,0x605846],[437,292,121,28,507,0x554437],[506,436,253,21,421,0x736b5c],
    [464,499,122,24,430,0x504a3e],[250,570,154,40,417,0x504734],[103,639,170,31,455,0x736b58],
    [668,271,149,29,511,0x5e584b],[399,255,91,23,497,0x454942],[625,261,148,24,509,0x776657],
  ];
  for(const [px,py,h,w,d,col] of towers){
    const [x,y,z]=pt(px,py,d);vessel(ctx,x,z,y,h*d/1650,w*d/3300,col,2);
  }
  const complexity=seed(74621);
  for(const [px,py,range,width] of [[19,574,535,74],[131,514,511,65],[214,413,515,47],[273,371,501,49],[339,295,496,59],[411,247,523,77],[483,163,526,58],[552,142,529,73],[647,160,520,57]]){
    for(let j=0;j<6;j++){
      const [x,y,z]=pt(px+j*.17*width,py+complexity()*37-23,range-complexity()*12);
      const w=(px<218?.55:1.05)+complexity()*(px<218?1.62:2.61),h=14+complexity()*23;
      b.vessel(x,z,[[y-h,w],[y-1,w],[y,w*.77],[y+.4,w*.29],[y+.4,0]],tint(0x56534b,.56+.39*complexity()),STEEL,9);
      b.pipe([[x,y-.5,z],[x,y+3,z],[x+w*1.52,y+3,z],[x+w*1.52,y-h-4,z]],w*.126,iron,1.2,5);
      for(const p of [.33,.76])collar(b,x,y-h*p,z,w+.27,.38,rail,9);
    }
  }
  // Recesses behind the pipe racks. At the north end the player sees the
  // cantilevers from below and can look through the gaps between the columns.
  for(const [x,z,w,d,h] of [[-57,-442,55,34,96],[-24,-420,32,38,97],
    [18,-428,46,38,119],[50,-447,22,39,96],[-21,-399,36,19,63],[19,-393,40,22,59]]){
    b.box(x,(h-36)*.5,z,w,h+36,d,0x919790,WORKS,49.5,complexity(),complexity());
    for(let i=0;i<=5;i++){
      const xx=x+w*(i/5-.5);
      b.box(xx,(h-36)*.5,z+d*.5,.98,h+37,.89,0x2b332f);
    }
    for(let j=0;j<5;j++)b.box(x,h-j*10,z+d*.5,w+.88,1.03,1.92,0x333a36);
  }
  const elbow=(points:number[][],width:number,d:number,c:number)=>{
    const path=points.map(([a,b,delta])=>pt(a,b,d+(delta||0))),r=width*.5*d/SHOT.focal;
    b.pipe(path,r,c,r*2.02,ctx.mobile?10:16);
    // Return both ends into the manifold instead of terminating in free space.
    for(const p of [path[0],path[path.length-1]]){
      b.bar([p[0],p[1],p[2]-.05],[p[0],p[1],Math.min(-490,p[2]-30)],r*.89,c,9,STEEL,true);
      if(width>5)b.ball(...p,r*1.012,r*1.012,r*1.012,c,STEEL,12,8);
    }
    for(let i=1;i<path.length;i++){
      const a=path[i-1],v=path[i],delta=sub(v,a),dir=norm(delta),m=Math.hypot(...delta);
      const count=Math.floor((m-r*2.75)/Math.max(2.7*r,3.7));
      for(let j=0;j<count;j++){
        const centre=blend(a,v,(j+1)/(count+1));
        b.bar(add(centre,scale(dir,-r*.089)),add(centre,scale(dir,r*.089)),r*1.066,0x2d3029,12,IRON,true);
      }
    }
  };
  elbow([[243,710,19],[252,594],[323,452],[495,412],[495,710]],26,407,0x4f5247);
  elbow([[211,722],[221,611],[295,471],[345,428],[461,398],[461,368]],6,387,0x686353);
  elbow([[230,747],[236,600],[308,448],[486,404],[486,683]],4.6,388,0x41453c);
  elbow([[317,682],[317,607],[458,603],[458,696]],29,389,0x343c36);
  elbow([[348,783],[348,704],[429,697],[429,745]],38,373,0x49483b);
  elbow([[310,679],[310,626],[446,621],[446,649],[609,649]],9,371,0x555445);
  elbow([[358,689],[358,655],[457,655],[465,683],[554,682]],8,363,0x665e4e);
  elbow([[516,681],[516,407],[575,407],[575,452]],14,404,0x58594d);
  elbow([[532,628],[532,437],[656,437],[656,571]],12,412,0x3d4237);
  elbow([[542,473],[542,421],[618,421],[618,512]],9,402,0x736854);
  elbow([[635,444],[635,338],[689,338],[689,366]],13,417,0x64584c);
  elbow([[664,447],[664,365],[752,365],[752,526]],7,441,0x4b5048);
  elbow([[332,497],[332,322],[409,322],[409,407]],6,458,0x474537);
  elbow([[532,384],[640,384],[640,434]],9,445,0x4a4338);
  elbow([[562,277],[562,184],[747,184],[747,392]],6,506,0x484b41);
  elbow([[447,849],[447,729],[586,729],[586,811]],16,365,0x646054);
  for(let i=0;i<36;i++){
    const x=196+rnd()*525,y=392+rnd()*426,d=392+rnd()*137;
    if(x<270&&y<566)continue;
    const w=25+rnd()*62;
    elbow([[x,y+52],[x,y],[x+w,y],[x+w,y+9+rnd()*75]],1.3+rnd()*3.5,d,rnd()<.5?iron:coal);
  }
  for(const [px,y,d] of [[283,452,399],[342,689,371],[466,252,491],[224,643,402],[283,557,405],[564,514,422],[396,400,450],[576,231,491],[356,549,411],[627,322,469],[646,563,417],[453,745,355],[560,432,386]]){
    lit(ctx,pt(px,y,d),.59+rnd()*.52,rnd()>.56);
  }
}
function skyline(ctx:Context){
  const {rnd,b}=ctx;
  cooler(ctx,203,374,88,728,0x73756f);
  cooler(ctx,789,233,65,696,0x494945);
  for(const [px,py,w,d,smoke] of [[379,-52,28,605,155],[564,-129,32,576,164],[657,-82,26,572,172],[709,95,15,549,93],[258,304,23,689,0],[70,512,13,611,0],[863,712,10,575,0],[461,293,9,534,0],[512,155,9,558,0]]){
    const [x,y,z]=pt(px,py,d);stack(ctx,x,z,y,w*d/3300,-30,px===379||px===258,smoke);
  }
  for(const [px,py,w,d,h] of [[24,537,16,590,243],[97,545,10,584,153],[144,422,22,566,259],[313,254,15,520,212],[487,161,14,556,233],[524,83,19,556,286],[553,26,27,530,308],[580,68,16,553,236],[623,37,33,545,253],[675,142,16,525,233],[729,198,12,540,214],[881,372,14,833,310],[614,180,18,585,244]]){
    const [x,y,z]=pt(px,py,d);lattice(ctx,x,z,y,h*d/1650,w*d/1650,true);
  }
  ctx.exhaust.push({p:pt(221,379,734),width:9,rise:22,drift:-53,dark:.25,count:17});
  for(let i=0;i<57;i++){
    const px=6+rnd()*778,d=451+rnd()*142;
    const py=(px<115?562:px<238?501:px<297?397:px<351?339:px<485?252:px<685?150:252)+rnd()*198;
    const [x,y,z]=pt(px,py,d),w=(2+rnd()*10)*d/1650;
    b.bar([x,y-63,z],[x,y,z],w*.5,rnd()<.5?0x50514b:coal,7,STEEL,true);
    if(i%4===0)lit(ctx,[x,y+.3,z],.49,true);
  }
}

/** Flanking districts extend around the camera, so turning and crossing the steam
 * reveal different silhouettes. The right works sit in front of the white plume. */
function satellite(ctx:Context,cx:number,cz:number,width:number,top:number,depth:number,rich:boolean){
  const {rnd,b}=ctx,base=-67;
  for(let j=0;j<6;j++){
    const x=cx+(j/5-.5)*width,w=width*(.195+rnd()*.19),h=top*(.36+rnd()*.43),z=cz+(rnd()-.48)*depth;
    b.box(x,(base+h)*.5,z,w,h-base,depth*.72,tint(0xabafaa,.75+rnd()*.38),WORKS,41+rnd()*26,rnd(),rnd());
    if(j%2===0)vessel(ctx,x,z+depth*.33,h+rnd()*.28*top,Math.max(12,h*.85),w*(.20+rnd()*.19),[0x706555,0x4b5045,0x918473][j/2],rich?1:0);
    if(j===1||j===4)lattice(ctx,x-w*.25,z,top*(.8+rnd()*.27),top*.84,Math.max(3.5,width*.06),rich);
    if(j===3||j===5){
      stack(ctx,x,z-.13*depth,top*(.83+rnd()*.34),Math.max(1.4,width*.038),h*.61,rnd()>.61,rich&&j===3?47:0);
    }
    for(let k=0;k<(rich?4:2);k++){
      const xx=x+(rnd()-.5)*w,yy=h+rnd()*top*.27;
      b.pipe([[xx,base,z+depth*.41],[xx,yy,z+depth*.41],[xx+w*.32,yy,z+depth*.41],[xx+w*.32,h-3,z]],w*(.013+.032*rnd()),iron,1.6,6);
      if(j%2===0)lit(ctx,[xx,yy+.13,z+depth*.42],.35+rnd()*.22,rnd()>.6);
    }
  }
}
export function buildPlant(root:THREE.Object3D,mat:Finish,mobile:boolean){
  const ctx:Context={b:new Batch(),lamps:[],exhaust:[],rnd:seed(918325),mobile};
  skyline(ctx);ctx.b.attach(root,mat.solid,'01 · Cooling towers and still columns');
  heart(ctx);ctx.b.attach(root,mat.solid,'02 · Fractionation hall and four pipe racks');
  buildGalleries(ctx.b,ctx.lamps,mobile);
  ctx.b.attach(root,mat.solid,'03 · Inspection ladders and pressure bypasses');
  const sites=[
    [35,-234,24,32,21],[-191,-442,116,133,79],[207,-488,124,134,70],
    [-304,-594,89,224,91],[275,-376,131,98,87],[-218,-197,95,79,46],
    [-110,-348,47,69,41],[93,-295,62,62,35],[108,-124,57,58,44],
    [-93,-71,46,44,29],[172,19,117,121,70],[-143,112,70,92,62],
    [43,224,133,135,63],[-95,328,132,162,84],[224,344,158,128,98],
    [-381,98,120,146,69],[388,-185,172,135,110],
  ];
  sites.forEach(([x,z,w,h,d],i)=>{
    satellite(ctx,x,z,w,h,d,i===0||i===2||i===6||i===8||i===11);
    if(i%4===3||i===sites.length-1)ctx.b.attach(root,mat.solid,'Cracking units · '+(i+1));
  });
  // A separate, lower cracking unit in the gap between the overpass and the
  // eastern housing block. Its chimney stands in front of the main cloud.
  const east:Context={...ctx,rnd:seed(415678)};
  const [eastX,eastY,eastZ]=pt(693,800,219);
  stack(east,eastX,eastZ,eastY,.51,8,false,0);
  lattice(east,eastX+4.08,eastZ+1.64,eastY-.55,30,1.71,true);
  vessel(east,eastX-6.31,eastZ-5.67,eastY-8.34,17.53,3.31,0x676254,1);
  east.b.box(eastX-1.14,3.51,eastZ-6.25,21.41,39.9,9.85,0x83877d,WORKS,18.38);
  for(let j=0;j<5;j++){
    const x=eastX-2+j*2.3,y=eastY-5.3-east.rnd()*9;
    east.b.pipe([[x,14,eastZ+.28],[x,y,eastZ+.28],[x+2.48,y,eastZ+.28],[x+2.48,18,eastZ-.91]],.096+east.rnd()*.14,rail,.77,6);
  }
  east.b.attach(root,mat.solid,'Eastern still · the little stack under the cloud');
  addLights(root,ctx.lamps,mat.lights,'Sodium beacons on the maintenance landings');
  return ctx.exhaust;
}
