// node --experimental-strip-types tools/draw-after-school.mjs
// The same metre grid is used for the walking surface, collision data and this print.
import {mkdirSync,writeFileSync} from 'node:fs';
import {walkToEast as walk,walkHome as home,westPath as west,alley,boundary,courts,eastCourt,eastGate,edgePoint,gateWidth,mainBlock,
  southGate,statue,tableSites,track,walls,wings} from '../src/after-school-plan.ts';
import {lane,eastCorner,westCorner,schoolRow} from '../src/after-school-frontages.ts';
import {classroomWalk,classroomOpenings} from '../src/after-school-classroom.ts';
import {diningWalk,diningX,diningZ,diningDoors,diningWing} from '../src/after-school-dining-plan.ts';

const W=1840,H=1410,scale=5.07,ox=604,oy=1090;
const ink='#183e36',quiet='#526b60',red='#b54129',cream='#f7f2e3',white='#fffbec',
  sea='#286d69',leaf='#7d9c75',wall='#566d5c',blue='#416e73',copper='#b76646';
const serif='Songti SC, STSong, Noto Serif CJK SC, SimSun, serif';
const sans='PingFang SC, Hiragino Sans GB, Microsoft YaHei, Noto Sans CJK SC, sans-serif';
const output=[];
const add=s=>output.push(s);
const f=n=>Math.round(n*100)/100;
const pair=([x,y])=>f(x)+','+f(y);
const points=p=>p.map(pair).join(' ');
const project=([x,z])=>[ox+x*scale,oy+z*scale];
const poly=(p,fill,stroke='none',w=0,extra='')=>add(`<polygon points="${points(p)}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`);
const line=(p,col,w,extra='')=>add(`<polyline points="${points(p)}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`);
const rect=(x,y,w,h,fill,stroke='none',sw=0,r=0,extra='')=>add(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`);
const dot=(x,y,r,col,stroke='none',w=0)=>add(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${col}" stroke="${stroke}" stroke-width="${w}"/>`);
const path=(d,fill,stroke='none',width=0,extra='')=>add(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" ${extra}/>`);
const label=(x,y,s,size,color=ink,anchor='middle',weight=500,font=sans,extra='')=>add(`<text x="${f(x)}" y="${f(y)}" text-anchor="${anchor}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${color}" ${extra}>${s}</text>`);
const group=(attrs='')=>add('<g '+attrs+'>'),end=()=>add('</g>');
const beginMap=()=>group(`transform="translate(${ox} ${oy}) scale(${scale})"`);
const coordinateTitle=(p,text,sz=22,color=ink)=>{const [x,y]=project(p);label(x,y+sz*.34,text,sz,color);};
let seed=1271131;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function arrow(x,y,angle,col,size=1){
  group(`transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${size})"`);
  poly([[10,0],[-7,-6],[-4,0],[-7,6]],col,col,1);end();
}
function tag([a,b],s,x,y,side='start',color=ink,size=23){
  const [px,py]=project([a,b]),space=side==='start'?-12:12;
  const tx=x+space,ty=y-size*.34;
  const knee=tx+Math.sign(px-tx)*Math.min(Math.abs(px-tx)*.51,58);
  const route=[[px,py],[knee,ty],[tx,ty]];
  line(route,cream,5);line(route,color,1.55);
  dot(px,py,4.4,color,cream,1.8);
  label(x,y,s,size,color,side,600);
}

add(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-labelledby="title desc" lang="zh-CN">
<title id="title">放学以后 · 长沙市稻田中学校园导览图</title>
<desc id="desc">游戏第十二号房。上北下南。南门西边是地下鐵，东边是商铺台阶。过砂子塘路，正对校门的巷口两侧也有台阶，沿巷子可回梦境圆厅。穿过徐特立广场与主楼到内院，向东绕过后排楼到运动场，经东门、北侧和西侧居民巷可走回南门。从蓝顶连廊尽头上二楼到教室，蓝顶场馆对面的一楼可进入食堂。南门右侧有校训墙，石桌旁是群英谱。二楼外廊有开放书架，通往运动场有紫藤架。食堂、书架与花架位置、教室布局与东门外观为推测。</desc>
<defs>
<linearGradient id="streetEnds"><stop offset="0" stop-color="${cream}"/><stop offset=".09" stop-color="${cream}" stop-opacity="0"/><stop offset=".86" stop-color="${cream}" stop-opacity="0"/><stop offset="1" stop-color="${cream}"/></linearGradient>
<pattern id="hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V9" stroke="#877851" stroke-width="1" opacity=".21"/></pattern>
<pattern id="paper" width="82" height="71" patternUnits="userSpaceOnUse">`);
for(let i=0;i<24;i++)dot(random()*82,random()*71,.22+random()*.5,'#a29a7b');
add('</pattern></defs>');
rect(0,0,W,H,cream);rect(0,0,W,H,'url(#paper)','none',0,0,'opacity=".18"');
rect(29,29,W-58,H-58,'none',ink,2);rect(37,37,W-74,H-74,'none','#98a08a',.9);
for(const i of [0,1])for(const j of [0,1]){
  const x=i?W-37:37,y=j?H-37:37;
  rect(x-4.4,y-4.4,8.8,8.8,cream,ink,1.5);
}

// Title, numbered bookplate and compass.
rect(78,74,78,78,'none',red,2.7,4);rect(83,79,68,68,'none',red,1.2,2);
label(117,108,'放学',25,red,'middle',700,serif);label(117,137,'以后',25,red,'middle',700,serif);
label(185,136,'稻田中学',69,ink,'start',700,serif,'letter-spacing="6"');
line([[521,86],[521,145]],'#8c9d87',1.8);
label(552,110,'校园导览图',34,ink,'start',600,serif,'letter-spacing="5"');
label(554,145,'长沙市雨花区  ·  砂子塘路',19,quiet,'start',500);
label(1742,88,'第 12 号房',21,quiet,'end',600,serif,'letter-spacing="3"');
line([[1558,103],[1744,103]],'#8a9981',1.4);

group('transform="translate(160 282)"');
dot(0,0,46,'none','#879b88',1.2);dot(0,0,39,'none','#b6b9a5',.9);
line([[-56,0],[56,0]],'#829482',1.4);line([[0,-60],[0,59]],'#829482',1.4);
poly([[0,-52],[-12,2],[0,-3],[12,2]],ink,ink,1);
poly([[-12,2],[0,49],[12,2],[0,-3]],cream,ink,1.3);dot(0,0,3.1,red);
label(0,-72,'北',22,ink,'middle',600,serif);end();

// Roads, perimeter and the actual playable buildings in the metric frame.
beginMap();
rect(-105,.11,166,22.43,'#b3ae97');rect(-105,.38,166,21.89,'#e8deca');
rect(-105,6.2,166,10.6,'#d4cbb2');
for(const [a,b] of [[-105,-45],[-5,61]])line([[a,11.4],[b,11.4]],'#eae3d0',.39,'stroke-dasharray="3.8 3.2"');
for(let i=0;i<12;i++)rect(-11.11,6.52+i*.856,4.04,.428,white);
rect(-105.4,-.21,166.8,23.1,'url(#streetEnds)');
line(alley,'#a8a88f',7.05);line(alley,'#e4dcc5',6.6);
poly(boundary,'#eae1c8','#9c9d82',.28);
// The narrow entry and the household block are inside the schematic map outline.
poly([[-64.7,-2],[-57.9,-24.5],[-3.7,-24.5],[-3.7,-1.1]],'#d7d0b9');
rect(-39,-11.6,33.1,11.3,'#b0b3a1','#8c9787',.28);
rect(-39,-11.6,33.1,11.3,'url(#hatch)');
rect(-57.4,-23.9,50.9,10.1,'#c7c5ab');
rect(-1.8,-64.8,8.7,63.4,'#f6ebd1');
rect(-8.5,-64.6,26.5,29,'#f2e7cc');
for(let i=0;i<6;i++)line([[-8.5,-63+i*4.8],[18,-63+i*4.8]],'#dbd2b7',.21);
for(const [p,q] of walls)line([p,q],wall,.75);
line([[-64.9,-1.8],[-3.7,-1]],wall,.75);line([[6,0],[11.45,0]],wall,.75);
line([[-57.9,-24.5],[-3.7,-24.5],[-3.7,-.6]],wall,.48);
line([[14,-1],[14,-34],[21.9,-34],[21.9,-65.9]],wall,.55);
rect(-38,-55,28,24,'#d5c4a2','#bca780',.31,1.7);
rect(-37.2,-54.2,26.4,22.4,'none','#e3d4b8',.24,1.3);

// Small botanical plan symbols are indicative, not a survey of individual trees.
const greens=['#9fb886','#91ab7c','#739a79','#a3b482','#789c70'];
function tree(x,z,r=2.2){
  const a=.8+random()*.4,base=greens[Math.floor(random()*greens.length)];
  dot(x+.44,z+.46,r*a,'#c1c5a1');dot(x,z,r*a,base,'#5f835f',.15);
  path(`M${f(x-r*a*.71)} ${f(z+.045*r)}q${f(r*.05)} ${f(-r*.84)} ${f(r*.84)} ${f(-r*.73)}`,'none','#ccdaae',.22);
  dot(x,z,r*.14,'#63815f');
}
function row(a,b,n,r){
  for(let i=0;i<n;i++){
    const u=i/(n-1);
    tree(a[0]+u*(b[0]-a[0])+random()*.6,a[1]+u*(b[1]-a[1])+random()*.6,r);
  }
}
row([-27.7,-159],[-27.7,-136],5,2.18);row([-25.4,-162],[-6.7,-162],5,2.3);
row([-47.8,-40],[-41.3,-68],6,2.1);row([-40.8,-60.9],[-9.1,-60.9],6,1.84);
row([-36.2,-32.63],[-13,-32.63],5,1.7);row([31.6,-41.2],[51.8,-75],7,2.4);
rect(-39.5,-29.66,29,4.22,'#8ba6a3',blue,.26);
for(let x=-39;x<-10.5;x+=1.05)line([[x,-29.48],[x,-25.63]],'#d5dfce',.18);
rect(152.18,-182.1,3.84,4,'#8ba6a3',blue,.25);
row([96,-160],[95,-154],2,2.45);row([95,-142],[95,-131],3,2.45);row([89.7,-127],[108,-120.6],5,2.18);
row([112,-121.4],[145,-132.4],7,1.73);row([160,-134.1],[191.3,-136.2],7,1.41);
row([156.4,-186],[187.4,-186],7,2.06);row([190.5,-186.5],[191,-157],6,1.84);
row([33.7,-84.7],[56.65,-84.7],6,1.9);
for(let i=0;i<14;i++)tree(34+random()*14,-94+random()*21,1.93+random()*.7);
for(const z of [-5,-12,-19,-27])for(const x of [-2.45,10.8])tree(x,z,1.79);
rect(-23,-101,26.8,16,'#a5bb87','#7d9e74',.24,1);
rect(10.2,-101,18.8,16,'#a5bb87','#7d9e74',.24,1);
rect(4.13,-104.5,5.94,22.5,'#c1d7ce',blue,.21);
for(let z=-103.26;z<-82;z+=2.54)line([[4.2,z],[10,z]],'#98b6ac',.18);
path('M3.8 -89.4 C-4 -89 -5 -98 -14 -90 S-19 -92 -23 -91 M-14.2 -85 C-19 -92 -7 -94 -18 -101 M10.2 -89.5 L13.9 -90.45 M15.45 -97.17 Q16.8 -99 14.8 -101 M18 -96 Q22 -96 29 -94.5 M19.3 -93.6 C30 -93 28 -87 18.6 -91 Q19 -88 26 -85','none',white,.94);
dot(15.6,-93.6,3.62,'none',white,1.01);
for(const p of [[-20,-88],[-13,-98.8],[-4,-96],[1,-98],[24,-97.2],[15,-93.6],[13,-87.7]])tree(...p,1.33);

function building({x,z,w,d,kind}){
  const a=x-w/2,b=z-d/2;
  const color=kind==='hall'?'#6d9ca7':kind==='classroom'?'#88a6a0':'#a9b4a6';
  rect(a+.92,b+1.04,w,d,'#c8bda4','none',0,.24);
  rect(a,b,w,d,color,blue,.43,.22);
  rect(a+.7,b+.72,w-1.4,d-1.44,'none','#d4e1cf',.23);
  for(let xx=a+2;xx<a+w-1;xx+=3.2){
    line([[xx,b+.8],[xx,b+1.73]],blue,.23);
    line([[xx,b+d-.8],[xx,b+d-1.73]],blue,.23);
  }
  if(kind==='classroom'){
    for(const k of [-1,1])rect(x+k*(w/2-5)-2.1,z-1.82,4.2,3.64,'#a4b9ae',blue,.23);
  }
}
for(const wing of wings)building(wing);
building({...mainBlock,kind:'classroom'});
// Mark the two rooms and their entrance bays in the same metric projection.
const [classLeft,classRight]=classroomOpenings.windows,school=wings[0];
const classEntryZ=school.z+school.d/2,stairX=classroomWalk[0][0];
const roomFill='#ead9af',roomEdge='#825630';
rect(classLeft,school.z-school.d/2+.76,classRight-classLeft,school.d-3,roomFill,roomEdge,.29);
rect(stairX-1.22,classroomWalk[1][1]-1.13,classroomWalk[2][0]-stairX+2.424,9.28,'#cfbd94',roomEdge,.26);
for(const u of [stairX,classroomWalk[2][0]]){
  for(let j=0;j<7;j++)line([[u-1.08,classEntryZ-1.81-j*.77],[u+1.08,classEntryZ-1.81-j*.77]],roomEdge,.16);
}
rect(diningX+.76,diningZ+.73,diningWing.w-1.52,diningWing.d-1.46,roomFill,roomEdge,.24);
for(const x of diningDoors)rect(diningX+x-1.52,diningZ-.51,3.04,1.84,cream);
const passage=mainBlock.passage;
rect(passage-3.6,mainBlock.z-mainBlock.d/2-.38,7.2,mainBlock.d+2.4,'#f7eed8',blue,.27);
for(const s of [-1,1])rect(passage+3.63*s-.31,-68.1,.63,3.11,blue);
rect(passage-3.92,-66.96,7.84,1.59,'none',blue,.3);
rect(statue[0]-1.57,statue[1]-1.57,3.14,3.14,'#986447',ink,.3);
dot(...statue,1.05,'#e0af65',ink,.29);
for(const [x,z] of tableSites){
  tree(14.8,z-1.05,1.33);dot(x,z,.88,'#f1e1b8',wall,.33);
  for(const q of [-1,1])dot(x,z+q*1.45,.35,wall);
  rect(20.08,z-2.47,1.36,4.94,leaf);
}

// Show the two wall designs separately and keep the trellis transparent
// under the route line. The tiny marks at the landing refer to floor two.
for(let i=0;i<4;i++){
  const z=-29.55+i*4.30;
  rect(12.83,z-1.8,.91,3.60,'#845e46');
  rect(13.02,z-.89,.48,1.78,white);
  rect(-9.24+i*2.69,-63.87,2.44,.64,'#8f6543');
}
for(const x of [71.28,74.72]){
  line([[x,-104.53],[x,-118.47]],'#6f8853',.52);
  for(let i=0;i<5;i++)dot(x,-104.9-i*3.3,.64,'#775f88',white,.18);
}
for(let i=0;i<10;i++)line([[70.87,-104.7-i*1.51],[75.13,-104.7-i*1.51]],'#819364',.26);
rect(7.99,-106.3,.56,1.4,'#714933');

// Metric athletics layout. The separate eastern court is turned 90 degrees.
const {left,right,z,outer,inner}=track;
rect(left-outer,z-outer,right-left+2*outer,outer*2,'#bf795e','#925640',.31,outer);
for(let i=0;i<=4;i++){
  const r=inner+i*(outer-inner)/4;
  rect(left-r,z-r,right-left+2*r,r*2,i===0?'#a6af83':'none','#f3dcc2',.15,r);
}
for(const x of [left-5.55,right+5.55]){
  rect(x-4.02,z-7.65,8.04,15.3,'#759d85');
  rect(x-3.05,z-6.7,6.1,13.4,'none',white,.17);
  for(const dz of [-1.98,0,1.98])line([[x-3.05,z+dz],[x+3.05,z+dz]],white,.14);
  for(const s of [-1,1])line([[x,z+s*1.98],[x,z+s*6.7]],white,.14);
}
function court([x,z],turned=false){
  group(`transform="translate(${x} ${z}) rotate(${turned?90:0})"`);
  if(turned)rect(-8.535,-16.33,17.07,32.66,'#759d85');
  rect(-7.5,-14,15,28,turned?'#d18b6d':'#759d85','#f8edd7',.3);
  if(turned)dot(0,0,1.8,'#b96547');
  line([[-7.5,0],[7.5,0]],white,.2);dot(0,0,1.8,'none',white,.24);
  for(const dir of [1,-1]){
    rect(-2.43,dir<0?-14:8.18,4.86,5.82,'#b96547',white,.17);
    dot(0,dir*8.18,1.79,'none',white,.19);
    line([[-.84,dir*12.76],[.84,dir*12.76]],ink,.37);
    dot(0,dir*12.23,.35,white,ink,.11);
    path(dir<0?'M-6.59 -14 V-11.64 A6.8 6.8 0 0 0 6.59 -11.64 V-14':'M-6.59 14 V11.64 A6.8 6.8 0 0 1 6.59 11.64 V14','none',white,.2);
  }
  end();
}
for(const c of courts)court(c);court(eastCourt,true);
// Keep the gate inset and the main map on the same stair profile.
function schoolSteps(){
  for(let j=0;j<3;j++)rect(schoolRow.lo,.4,schoolRow.hi-schoolRow.lo,schoolRow.edge-.4-j*schoolRow.run,
    ['#d7a482','#e7b795','#f1ceb1'][j],'#996a50',.1);
}
schoolSteps();
// Preserve the full walk home, including the turns around the shop windows.
rect(-4,21.7,8,lane.door-21.7,'#e8deca');
path('M-4.2 16.8 H4.2 Q2.25 16.8 2.25 18.75 V40 H-2.25 V18.75 Q-2.25 16.8 -4.2 16.8Z','#d4cbb2');
for(let i=-3;i<=3;i++)rect(i*.65-.165,17.34,.33,2.71,white);
for(const side of [-1,1]){
  group(`transform="scale(${side} 1)"`);
  path('M14 16.8 H4.2 Q2.25 16.8 2.25 18.75 V40','none','#9c9380',.17);
  for(const [x,z] of [[3.69,17.42],[2.87,18.51],[2.61,19.61]])dot(x,z,.24,quiet);
  const {outer,end:shopEnd}=side===1?eastCorner:westCorner;
  rect(4,21.7,outer-4,4.4,'#acaf9f',wall,.14);
  rect(4,26.1,8,6.5,'#d4ceb2',wall,.16);
  line([[4,32.6],[4,lane.door]],wall,.44);
  for(let i=0;i<3;i++){
    const a=2.62+i*.32,b=19.9+i*.34,c=shopEnd-i*.32;
    poly([[a,b],[outer,b],[outer,21.7],[4,21.7],[4,c],[a,c]],
      ['#bbb09c','#d4c9b6','#f0e2cb'][i],'#84765f',.12);
  }
  end();
}
for(const [x,z] of [[-3.1,33.3],[3.2,29.7],[3.4,36.9]])tree(x,z,1.17);
line([[-4,lane.door],[4,lane.door]],ink,.55);
line([[lane.doorX-1,lane.door],[lane.doorX+1,lane.door]],red,.85);
rect(-12.43,-.88,8.83,2.12,'#754333','#6a4633',.23);
rect(-12.43,.92,8.83,1.13,red);
for(const x of [-3.44,-.21,5.97,9.77])rect(x-.34,-1.06,.68,1.9,ink);
for(const dz of [-.5,.5]){
  const [x,z]=edgePoint(eastGate[1]+dz*gateWidth);dot(x,z,.75,ink);
}
end();

// The walking line is routed through the opening of the facades, not over them.
const dashed='stroke-dasharray="11 8"';
line(west.map(project),white,6);line(west.map(project),'#748777',2.8,'stroke-dasharray="4 5"');
line(home.map(project),white,9.5);line(home.map(project),sea,4.3,dashed);
line(walk.map(project),white,10);line(walk.map(project),red,5.1);
for(const [p,a] of [[[1.7,-24],-90],[[5.6,-57],-90],[[5.78,-91],-90],[[46,-103],0],
  [[73,-116],-90],[[84,-138],-31],[[119,-149],0],[[150,-155],-90]]){
  arrow(...project(p),a,red);
}
for(const [p,a] of [[[108,-172.8],180],[[13,-172.3],180],[[-36.7,-151.5],78],[[-47.4,-83.4],109],
  [[-65.5,-29.9],109],[[-46,5.6],0]])arrow(...project(p),a,sea);
for(const p of [eastGate,southGate,[-8.27,1.32],[5.6,mainBlock.z],[74,-131]]){
  dot(...project(p),7.3,white,red,3.4);
}

// Thin ochre branches leave the original 787 m outdoor circuit unchanged.
const branch='#9a571f',doorDot=(x,y)=>dot(x,y,4.85,white,branch,2.61);
const branchLine=p=>{line(p,white,6);line(p,branch,2.91);};
branchLine(classroomWalk.map(project));
branchLine(diningWalk.slice(1).map(project));
doorDot(...project([stairX,classEntryZ]));
for(const dx of diningDoors)doorDot(...project([diningX+dx,diningZ]));
const [cx,cy]=project(classroomWalk.at(-1));
dot(cx,cy,4.21,branch,white,1.69);
line([[cx+5,cy],[cx+27,cy]],roomEdge,1.5);
label(cx+34,cy+7,'二楼教室',21,ink,'start',600);
coordinateTitle([-14.65,mainBlock.z],'主楼 · 天问楼',20);
coordinateTitle([-6.5,school.z],'后排教学楼',20);
coordinateTitle([wings[1].x,wings[1].z],'蓝顶场馆',21);
coordinateTitle([diningX+(diningDoors[0]+diningDoors[1])/2,diningZ+4.19],'食堂（推测）',17,ink);
coordinateTitle([wings[3].x,wings[3].z],'附  楼',21);
coordinateTitle([-24,-43],'老操坪',20);
coordinateTitle([-9.4,-93.1],'内 院',20);
coordinateTitle([54,-179.25],'北 侧 居 民 巷',20,quiet);
coordinateTitle([-30,12.8],'砂　子　塘　路',23,ink);
const [wx,wy]=project([-59.3,-76]);
group(`transform="translate(${f(wx)} ${f(wy)}) rotate(-71.35)"`);
label(0,0,'西 侧 支 巷',19,quiet);end();

tag(eastGate,'东门',1210,128,'end',red,28);
tag([eastCourt[0]+14,eastCourt[1]],'东侧球场',1643,262,'start',ink,22);
tag([track.left-track.outer+1.2,track.z],'篮球场与跑道',326,412,'end',ink,23);
tag([-27,-27.5],'车棚',215,841,'end',ink,23);
tag([5.6,mainBlock.z],'穿堂',907,710);
tag([41,-86.8],'林荫道',1002,632);
tag([21.55,-55.6],'浮雕墙与石桌',878,801);
tag([13.34,-23.1],'校训墙',851,978);
tag([74.72,-111.5],'紫藤架',1040,577,'start',ink,21);
tag([8.24,-105.62],'二楼书架',302,599,'end',ink,21);
tag(statue,'徐特立广场',839,888);
tag(southGate,'南门',759,1066,'start',red,26);
tag([-8.27,1.32],'地下鐵',385,1069,'end',red,25);
tag([34,2],'门房旁的商铺台阶',941,1106,'start',ink,21);
tag([0,18.7],'校门对面的巷口',941,1178,'start',ink,21);
tag([lane.doorX,lane.door],'回圆厅的小门',450,1288,'end',red,21);
tag([2.8,31.1],'放学的路',783,1270,'start',ink,21);

const scaleX=95,scaleY=527;
for(let i=0;i<4;i++)rect(scaleX+i*12.5*scale,scaleY,12.5*scale,10,i%2?cream:ink,ink,1);
for(const [n,word] of [[0,'0'],[25,'25'],[50,'50 米']]){
  const x=scaleX+n*scale;
  line([[x,scaleY-4],[x,scaleY+10]],ink,1.35);label(x,scaleY-12,word,18,quiet,n?'middle':'start');
}

// The inset is the same entrance enlarged three times. It distinguishes
// the recessed service window from the arch on the elevated pavement.
const ix=1149,iy=642,iw=588,ih=333,ioX=1430,ioY=804,zoom=scale*3;
add(`<defs><clipPath id="gateDetail"><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}"/></clipPath></defs>`);
line([[ix,514],[ix+iw,514]],'#7c9580',1.65);
label(ix,568,'校门口的地下鐵',36,ink,'start',600,serif,'letter-spacing="2"');
label(ix+iw,566,'局部放大 3 倍',19,quiet,'end');
label(ix,610,'从窗口上台阶，向右进南门，沿树荫走到广场。',21,quiet,'start');
group('clip-path="url(#gateDetail)"');
rect(ix,iy,iw,ih,'#ebe2cb');
group(`transform="translate(${ioX} ${ioY}) scale(${zoom})"`);
rect(-22,6.2,44,11,'#cbc4b1');
for(let i=0;i<7;i++)rect(-11.12,6.65+i*.842,4.07,.398,'#f2ebd9');
line([[-21,6.18],[22,6.18]],'#a39b88',.11);
rect(-22,-14,18.21,14.33,'#465958','#394e4c',.13);
rect(-12.5,-.206,8.7,2.262,'#dbccb2','#a68e73',.092);
for(const x of [-12.49,-7.25])rect(x,1.96,x===-12.49?2.91:3.45,3.28,'#d5c7b2','#a08e73',.08);
rect(-9.58,1.96,2.33,3.28,'#f8efda','#99876c',.12);
for(let j=0;j<=8;j++)line([[-9.58,1.96+j*.41],[-7.25,1.96+j*.41]],'#958369',.08);
rect(-9.65,-.41,3.81,.84,'#463832','#403d30',.1);
rect(-9.77,.234,4.05,.485,red);
rect(-3.7,-11,.28,11.3,wall);rect(13.86,-11,.28,11.3,wall);
rect(10.23,-4.67,3.81,5.08,'#859a91',ink,.11);
rect(14,-12,9,12.3,'#9ea39a',wall,.14);
schoolSteps();
rect(9.5,-12,3.69,7.12,'#a3b783');rect(-3.34,-13,1.56,11,'#9fb27c');
tree(-2.4,-5.25,1.28);tree(-2.5,-10.1,1.4);tree(10.8,-7.11,1.37);
for(const x of [-3.43,-.45,6.49,9.76])rect(x-.46,-.91,.92,1.6,'#78867b',ink,.12);
rect(-3.56,-.38,3.33,.66,'#8b8e7a',ink,.12);
rect(-.006,-.56,6.024,1.15,'none',ink,.079,0,'stroke-dasharray=".24 .15"');
line([[-12.53,.02],[-12.53,5.08]],'#927b65',.16);
end();
const insetPoint=([x,z])=>[ioX+zoom*x,ioY+zoom*z];
const windowWalk=[[-8.27,1.32],[-8.27,5.6],[southGate[0],5.6],[southGate[0],-7.1]];
line(windowWalk.map(insetPoint),white,10);line(windowWalk.map(insetPoint),red,5.6);
arrow(...insetPoint([-3.15,5.6]),0,red,1.1);arrow(...insetPoint([1.7,-7]),-90,red,1.1);
dot(...insetPoint(windowWalk[0]),7.3,white,red,3.5);
label(1456,675,'往广场',19,ink);
label(1261,738,'地下鐵',25,white,'middle',600,serif);
label(1261,770,'双响炮取餐窗口',16,white);
line([[1312,776],[1312,796]],white,1.5);
label(1201,868,'台阶',20,ink);
line([[1231,861],[1282,861]],ink,1.4);
label(1503,751,'南门',23,ink,'start',600);
label(1615,775,'门房',17,ink);
label(1660,877,'商铺台阶',18,ink);
line([[1660,854],[1660,838]],ink,1.3);
label(1536,949,'砂 子 塘 路',21,ink);
end();
rect(ix,iy,iw,ih,'none','#7f8b77',1.65);
line([[ix,1019],[ix+iw,1019]],'#97a28e',1.2);

// Print key and source line.
const keys=[
  [1149,1070,red,'校园步行线',''],
  [1461,1070,sea,'经居民巷回南门',dashed],
  [1149,1120,'#748777','西侧支路','stroke-dasharray="4 5"']
];
for(const [x,y,col,caption,dash] of keys){
  line([[x,y],[x+70,y]],col,dash&&col!==sea?3:4.4,dash);
  if(col!=='#748777')arrow(x+44,y,0,col,.8);
  label(x+90,y+7,caption,21,ink,'start');
}
branchLine([[1461,1120],[1531,1120]]);doorDot(1496,1120);
label(1551,1127,'室内支线与入口',21,ink,'start');
label(ix,1180,'食堂、花架及书架位置均为推测。环线不含室内支线。',21,quiet,'start',500,serif);
label(ix,1231,'连廊尽头上二楼，外廊通往教室。',21,ink,'start',500,serif);
label(ix,1270,'沿跑道往东，蓝顶场馆对面可进食堂。',21,ink,'start',500,serif);
line([[79,1317],[1760,1317]],'#839783',1.2);
label(80,1352,'校界与街巷 © OpenStreetMap 贡献者（ODbL 1.0）　·　2012 年 8 月影像 © CNES / Airbus DS（Esri Wayback）',17,quiet,'start');
label(1757,1352,'游戏导览图　·　楼栋用途及东门样貌为推测',17,quiet,'end');
add('</svg>');
const folder=new URL('../artifacts/after-school/v2/',import.meta.url);
mkdirSync(folder,{recursive:true});
writeFileSync(new URL('plan.svg',folder),output.join('\n')+'\n');
