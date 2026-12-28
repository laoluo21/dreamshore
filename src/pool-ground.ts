import {Line,clamp,inside,mix,rim,type P2} from './pool-kit.ts';
import {BALCONY,BASIN_FLOOR,BEACH_FLOOR,CAVE,COLUMN,CURB,DIP,FACADE,FIN,FRONT,HALL_FLOOR,HANDRAIL,HUB_D,JAMB,LEFT,LOUNGE,NEARSIDE,PILLAR,POOL_EDGE,PORCH,RAIL_FROM,RIGHT,SCREEN,SHELF,STAIR,STEPS,WALK,WALK_END,WELL_EDGE,Y,facade,inWalk,throughWall,toFacade,toStair,toWalk,vaultAt} from './pool-plan.ts';

/**
 * 天光泳池 · where one can go, and how deep the water is there.
 * Everything here takes plan coordinates (x to the right, z ahead); the room turns the world's −z round.
 */
export type Place='porch'|'deck'|'steps'|'pool'|'dip'|'basin'|'beach'|'curb'|'mouth'|'den'|'bay'|'walk'|'lantern'|'stairs'|'balcony'|'landing';
export interface Spot{place:Place;y:number}

/** Somebody who has taken a breath is this much lower than somebody who stands. */
export const DIVE=1.02;
const END=(STAIR.steps-1)*STAIR.tread,SLOPE=STAIR.rise/STAIR.tread,W=WALK,N=W.den,MID=(FACADE.door.a0+FACADE.door.a1)/2;
const light=(l:Line,from=0,to=l.length,step=.16)=>new Line(l.points(from,to,step),{straight:true});
/** A plan outline with its box, so that most questions end before they begin. */
const area=(poly:readonly P2[])=>{const x0=Math.min(...poly.map(p=>p[0])),x1=Math.max(...poly.map(p=>p[0])),z0=Math.min(...poly.map(p=>p[1])),z1=Math.max(...poly.map(p=>p[1]));return {poly,has:(x:number,z:number)=>x>=x0&&x<=x1&&z>=z0&&z<=z1&&inside(poly,x,z)};};
const deck=area(HALL_FLOOR),pool=area(POOL_EDGE),upstairs=area(BALCONY),basin=area(BASIN_FLOOR),beach=area(BEACH_FLOOR),dip=area(DIP),curb=area([...SHELF.points(0,SHELF.length,.15),...SHELF.offset(-CURB).points(0,SHELF.length,.15).reverse()]);
/** Walls of the ground floor, with what stands behind them left out. */
const walls:readonly {line:Line;box:readonly [number,number,number,number]}[]=[
  light(LEFT,PORCH.half,PILLAR),light(RIGHT,0,RIGHT.length-PORCH.half),light(CAVE),
  ...((c:number)=>[light(SCREEN,0,c-W.r-.02),light(SCREEN,c+W.r+.02,SCREEN.length)])(SCREEN.near(W.x,W.z).s),
  ...((b:Line)=>[light(b,b.near(-3.05,19.3).s,b.length)])(SCREEN.offset(-.3)),
  new Line([SCREEN.at(SCREEN.length),SCREEN.offset(-.3).at(SCREEN.length)] as P2[],{straight:true}),
  ...((w:number)=>[new Line([SCREEN.offset(-.3).at(SCREEN.offset(-.3).near(-3.05,19.3).s),inWalk(5.2,w),facade(throughWall(w)[1])] as P2[],{straight:true})])(N.right+.12),
].map(line=>({line,box:[Math.min(...line.x),Math.max(...line.x),Math.min(...line.z),Math.max(...line.z)] as const}));
const upper:readonly Line[]=[light(LOUNGE),light(FRONT,FRONT.near(...LEFT.at(JAMB)).s-.35),light(WELL_EDGE.offset(-.09)),new Line([FIN[0],FIN[1]],{straight:true}),new Line([LOUNGE.at(LOUNGE.length),LEFT.at(JAMB)] as P2[],{straight:true})];
const rail=light(HANDRAIL,RAIL_FROM);
/** Things that stand about: from here to there, this thick; upstairs or down. */
const chair=(x:number,z:number,turn:number,up:boolean,k=1):readonly [number,number,number,number,number,boolean]=>[x-Math.cos(turn)*.55*k,z-Math.sin(turn)*.55*k,x+Math.cos(turn)*1.24*k,z+Math.sin(turn)*1.24*k,.31*k,up];
export const THINGS:readonly (readonly [x0:number,z0:number,x1:number,z1:number,r:number,upstairs:boolean])[]=[
  chair(-2.46,13.12,1.05,true,.84),chair(.2,20.6,1.35,true),chair(-4.6,20.3,1.9,true),[-3.55,20.1,-3.55,20.1,.25,true],[-6.2,22.6,-6.2,22.6,.32,true],[-.93,14.02,-.93,14.02,.31,true],[-1.55,14.2,-1.55,14.2,.22,true],
  chair(9.55,9.1,.35,false),chair(9.6,5.3,-.04,false),[9.2,8.2,9.2,8.2,.24,false],[10.45,11.75,10.45,11.75,.38,false],[9.75,12.35,9.75,12.35,.26,false],[10.4,2.95,10.4,2.95,.35,false],
  [4.95-.57*Math.cos(.38),-2.62+.57*Math.sin(.38)*-1,4.95+.57*Math.cos(.38),-2.62+.57*Math.sin(.38),.21,false],[-4.35-.62*Math.cos(.48),-3.18-.62*Math.sin(.48),-4.35+.62*Math.cos(.48),-3.18+.62*Math.sin(.48),.20,false],
  [-3.32,4.62,-3.32,4.62,.37,false],[...COLUMN_AT(),COLUMN.r,false],
];
function COLUMN_AT():[number,number,number,number]{return [COLUMN.x,COLUMN.z,COLUMN.x,COLUMN.z];}
const from=(x:number,z:number,ax:number,az:number,bx:number,bz:number)=>{const u=bx-ax,v=bz-az,t=clamp(((x-ax)*u+(z-az)*v)/Math.max(1e-9,u*u+v*v),0,1);return Math.hypot(ax+u*t-x,az+v*t-z);};

/** Outside the open door: four round steps, the lowest of them under the lagoon. */
const landing=(a:number,d:number)=>{const x=a-MID,q=d+.35;if(d>.32)return undefined;if(q>0)return Math.abs(x)<.72?Y.deck:undefined;for(let k=0;k<4;k++){const g=k*.34,l=Math.hypot(x,q)||1,ux=x/l,uy=q/l,R=1/Math.hypot(ux/2.9,uy/(2.9*1.05));if(l<=R+g)return Y.deck-k*.17;}return undefined;};
/** Stairs under somebody's feet: the height of the tread. */
const tread=(l:number)=>Math.max(Y.deck,Y.mezz-STAIR.rise*(Math.floor(l/STAIR.tread)+1));

/** What is under a point for somebody whose feet were at height p. Nothing: a wall, the open lagoon. */
export function spotAt(x:number,z:number,p:number=Y.deck):Spot|undefined{
  const [l,w]=toStair(x,z);if(w>=0&&w<=STAIR.width&&l>=0&&l<END+STAIR.tread){const y=tread(l);if(y>Y.deck+.01&&Math.abs(y-p)<.75)return {place:'stairs',y};}
  if(p>3.9)return upstairs.has(x,z)?{place:'balcony',y:Y.mezz}:undefined;
  if(z<=PORCH.z+.02&&Math.abs(x)<=PORCH.half)return z>PORCH.deep?{place:'porch',y:Y.deck}:undefined;
  if(deck.has(x,z))return {place:'deck',y:Y.deck};
  if(dip.has(x,z))return {place:'dip',y:(Y.deck+Y.shelf)/2};
  if(curb.has(x,z))return {place:'curb',y:Y.curb};
  if(pool.has(x,z)){const q=NEARSIDE.near(x,z),h=(Y.deck-Y.floor)/(STEPS.count+1),i=Math.floor(q.d/STEPS.run);if(q.s>STEPS.from&&q.s<STEPS.to&&i<STEPS.count){/* in the water one floats up over their ends */const side=Math.min(1,(q.s-STEPS.from)/.7,(STEPS.to-q.s)/.7);return {place:'steps',y:mix(Y.floor,Y.deck-h*(i+1),side)};}return {place:'pool',y:Y.floor};}
  if(beach.has(x,z))return {place:'beach',y:Y.beach};
  const [d,v]=toWalk(x,z);
  if(d>-.4&&d<N.from&&Math.abs(v-N.skew*clamp(d/N.from,0,1))<W.r+.05&&!basin.has(x,z))return {place:'mouth',y:Y.shelf};
  if(basin.has(x,z))return {place:'basin',y:Y.shelf};
  if(d>=N.from){
    if(d<N.to&&v>=N.left&&v<=N.right){const y=d<N.from+.5&&Math.abs(v-N.skew)<W.r+.05?(Y.shelf+W.floor)/2:W.floor;return {place:'den',y};}
    if(d<=W.bay.to)return d>=N.to&&Math.abs(v)<W.bay.wide+.02?{place:'bay',y:W.floor}:undefined;
    if(Math.hypot(d-HUB_D,v)<W.rotunda)return {place:'lantern',y:W.floor};
    if(d<HUB_D&&Math.abs(v)<W.wide)return {place:'walk',y:W.floor};return undefined;
  }
  const [a,k]=toFacade(x,z),y=landing(a,k);return y===undefined?undefined:{place:'landing',y};
}
export const groundAt=(x:number,z:number,p?:number)=>spotAt(x,z,p)?.y??Y.deck;

/** In the walk everything is told by two numbers: how far along, how far from the middle. */
function walkBlocks(d:number,w:number,r:number){
  if(d<N.from+r)return Math.abs(w-N.skew*clamp(d/N.from,0,1))>W.r-r;
  if(d<N.to-r)return w<N.left+r||w>N.right-r;
  if(d<W.bay.from+r)return Math.abs(w-N.on)>W.ring-r;
  if(d>WALK_END+W.thick-.02){const q=Math.hypot(d-HUB_D,w);if(q<1.0+r)return true;return q>W.rotunda-r&&!(d<HUB_D&&Math.abs(w)<W.ring-r);}
  if(Math.abs(w)>vaultAt(d)-r)return true;
  return Math.abs(w)>W.ring-r&&W.rings.some(q=>d>q-r&&d<q+W.thick+r);
}
/** Whether somebody of radius r, feet at height p, bumps into something there. */
export function blocks(x:number,z:number,r:number,p:number=Y.deck):boolean{
  const s=spotAt(x,z,p);if(!s)return true;const [l,w]=toStair(x,z);
  if(s.place==='stairs')return s.y>Y.deck+.3&&(w<.06+r||w>STAIR.width-.06-r);
  const high=s.place==='balcony';for(const t of THINGS)if(t[5]===high&&Math.abs(x-(t[0]+t[2])/2)<3&&Math.abs(z-(t[1]+t[3])/2)<3&&from(x,z,t[0],t[1],t[2],t[3])<t[4]+r)return true;
  const [a,k]=toFacade(x,z);
  if(high){for(const q of upper)if(q.near(x,z).d<r+.035)return true;return k<(a<-2?.55:.30)+r;}
  if(s.place==='porch')return Math.abs(x)>PORCH.half-r||z<PORCH.deep+.35;
  if(s.place==='mouth'||s.place==='den'||s.place==='bay'||s.place==='walk'||s.place==='lantern')return walkBlocks(...toWalk(x,z),r);
  const D=FACADE.door;if(s.place==='landing'){const leaf=[D.a1-.06,-.2] as const;return k>-.45&&(a<D.a0+r-.02||a>D.a1-.14-r+.02)||from(a,k,leaf[0],leaf[1],leaf[0]+.31,leaf[1]-1.22)<r+.05;}
  if(k<r+.03&&!(a>D.a0+r-.02&&a<D.a1-.06-r+.02&&(s.place==='deck')))return true;
  // the stairs overhead
  if(w>-r&&w<STAIR.width+r&&l>0&&l<END+.4&&Y.mezz-STAIR.thick-SLOPE*l-p<1.84&&tread(clamp(l,0,END))-p>.29)return true;
  // the way through the wall with the sign has no wall
  const [d,v]=toWalk(x,z),through=d>-1&&Math.abs(v)<W.r-r;
  for(const q of walls){const b=q.box;if(x<b[0]-r||x>b[1]+r||z<b[2]-r||z>b[3]+r)continue;if(through&&z>17.6&&z<20)continue;if(q.line.near(x,z).d<r)return true;}
  if(s.place==='pool')return rim(POOL_EDGE,x,z).d<r&&!onSteps(x,z);
  return p>-.5&&z>1&&z<9&&x<.4&&rail.near(x,z).d<r+.03;
}
export const onSteps=(x:number,z:number)=>{const q=NEARSIDE.near(x,z);return q.s>STEPS.from&&q.s<STEPS.to;};


const WORDS:Readonly<Record<Place,string>>={
  porch:'身后的门可以返回圆厅',deck:'水面映着天窗 · 池边随时可以跳下去',steps:'台阶一直走进水里',pool:'水到肩膀 · 吸一口气，可以潜下去',dip:'浅水没过脚踝',basin:'拱门前的浅水 · 里面有回声',beach:'指示牌下面，水只有一指深',curb:'池沿',mouth:'拱门 · 里面有回声',den:'暗池 · 头顶是一块不动的天空',bay:'光从侧面落进长廊',walk:'长廊 · 左边的圆窗外是海',lantern:'灯笼厅 · 天光从很高的地方落下来',stairs:'往楼上走',balcony:'二楼 · 海在玻璃外面',landing:'露台 · 台阶一直走进海里',
};
export function hintAt(x:number,z:number,p:number,diving:boolean):string{
  if(diving)return '水底很安静';const s=spotAt(x,z,p);if(!s)return '天光泳池';
  if(s.place==='deck'){if(x>5.8)return z>4?'海边的躺椅 · 门开着，外面是露台':'右边的池台';if(z<-1.2)return '身后的门可以返回圆厅';}
  if(s.place==='beach'&&z>19.2&&x<-1)return '指示牌后面';
  return WORDS[s.place];
}
