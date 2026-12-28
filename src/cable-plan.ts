/**
 * 20 · 微光索道 — the drawing everything else is built from. Metres; the walkway runs towards −z,
 * its floor is y=0, the canyon lies at x<0. The five cameras, the ropes, the car, every deck and
 * every lit window across the water were measured, not guessed: change a number here and the room
 * no longer lines up with the place it remembers.
 */
export const EYE=1.7;
/** The five standpoints the place was first seen from: x, eye height, z, yaw (left positive), pitch. */
export const SHOTS=[
  {at:[.62,1.70,6.71],yaw:.4417,pitch:.0707},{at:[.55,1.70,4.19],yaw:.4555,pitch:.0667},{at:[.52,1.70,1.92],yaw:.4554,pitch:.0635},
  {at:[.43,1.70,-.93],yaw:.4531,pitch:.0586},{at:[.36,1.72,-4.03],yaw:.4459,pitch:.0529},
] as const;
/** Half the vertical view of those pictures: 888 × 1757 at f=953.6. */
export const SHOT_TAN=.9213,SHOT_ASPECT=888/1757;

// ------------------------------------------------------------ the walkway
export const WALK={wide:3.0,start:46,end:-17.2,top:4.6,cover:2.5,coverEnd:-19.4} as const;
export const POST={first:.77,pitch:2.83,long:.26,deep:.24,cap:1.32,neck:1.196,rail:1.19,foot:.15} as const;
export const POSTS=Array.from({length:23},(_,i)=>POST.first+POST.pitch*(16-i-.0)).filter(z=>z<WALK.start-.2&&z>WALK.end-.1);

// ------------------------------------------------------------ the ropes and car 12
export const ropeX=(z:number)=>-7.10+(z+4.56)*.0439,ropeY=8.70;
export const ROPE={from:46.5,to:-38.6,second:1.2} as const;
export const CAR={across:2.24,along:4.07,eave:-5.68,bottom:-7.93,floor:-7.75,taper:.15,aside:.15,front:-29.4,rear:40.2,speed:2.5} as const;
export const FLOOR=.95;

// ------------------------------------------------------------ the building with the oblique face (RM), and the shack bridge
/** RM's face: from its right corner, s metres to the left. */
export const RM={x:-4.7,z:-33.8,ux:-.6006,uz:-.7996,long:17.7,roof:11,high:14.6,step:7.6} as const;
export const rmAt=(s:number,out=0):[number,number]=>[RM.x+RM.ux*s+out*RM.uz,RM.z+RM.uz*s-out*RM.ux];
/** The canyon-side edge of the shack bridge. */
export const SHACK={y:11,z0:-11.6,z1:-46.6,wide:2.0,under:10.64} as const;
export const shackX=(z:number)=>-17.1+(-12-z)*.1036;
export const NL={x:-16.3,z:-11.6,gallery:11,deep:1.35,end:40} as const;
export const WATER=-15;

/** The way back: the folding gate of 天龍大廈, in the inner wall. */
export const EXIT={x:3.0,z:4.5,wide:2.0,high:2.62} as const;

// ------------------------------------------------------------ the two stations
export const HALL={x0:-3.1,x1:2.8,z0:-33.4,z1:-22.7,aisle:-1.7,top:4.3} as const;
export const DOCK={x0:-4.4,x1:-3.1,z0:-31.2,z1:-28.0} as const;
/** The plank from the dock to the car's door: hinged at the dock's edge. */
export const BRIDGE={x:-4.4,z:-29.4,long:2.56,wide:1.04} as const;
/** Behind the waiting room: five flights up to the roof. Local x runs east from the west wall, the way in is at z, the flights go towards −z. */
export const STAIR_A={x:-.30,z:-33.65,wide:2.75,lane:1.25,land:1.15,run:2.75,steps:11,levels:[.95,2.96,4.97,6.98,8.99,11.0],top:13.7} as const;
/** At the other end of the street: six flights inside a tower, down from the iron footbridge. Seen from its own door, which is in the wall where the street stops. */
export const STAIR_B={x:2.75,z:46.35,wide:2.75,lane:1.25,land:1.15,run:2.5,steps:10,levels:[0,1.82,3.64,5.46,7.28,9.10,10.92],top:13.7,door:[1.50,2.58] as readonly [number,number]} as const;
/** The open corridor along the far houses, and the footbridge that turns the corner. */
export const LEDGE={x0:-17.65,x1:-16.2,z0:2,z1:41,y:10.92,top:13.62} as const;
export const CROSS={z0:46.45,z1:47.65,x1:0} as const;
export const REAR={x0:-3.72,x1:-1.5,z0:37.5,z1:43.2,gate:40.2,stairs:{z0:39.4,z1:41.0}} as const;

// ------------------------------------------------------------ lamps with a cord
export interface PullLamp{at:readonly [number,number,number];hand:readonly [number,number,number];power:number;light:string;off:string}
export const LAMPS:readonly PullLamp[]=[
  {at:[2.86,2.81,-5.45],hand:[2.80,1.72,-5.45],power:.95,light:'拉一下灯绳',off:'把灯拉灭'},
  {at:[-2.92,2.50,-20.98],hand:[-2.90,1.66,-20.86],power:.85,light:'拉一下灯绳',off:'把灯拉灭'},
  {at:[-2.72,3.12,38.95],hand:[-2.60,2.62,38.95],power:.95,light:'拉一下灯绳',off:'把灯拉灭'},
  {at:[-.13,1.53,23.28],hand:[-.12,1.45,23.28],power:.80,light:'点亮栏杆上的风灯',off:'把风灯拧灭'},
];

// ------------------------------------------------------------ where a foot can stand
export interface Floor{x:number;z:number;a:number;hx:number;hz:number;y:number;rise?:number;name:string}
export const FLOORS:Floor[]=[];
const flat=(name:string,x0:number,x1:number,z0:number,z1:number,y:number)=>FLOORS.push({name,x:(x0+x1)/2,z:(z0+z1)/2,a:0,hx:(x1-x0)/2,hz:(z1-z0)/2,y});
/** A flight: rises `rise` from its +z end to its −z end (or the other way when negative). */
const flight=(name:string,x0:number,x1:number,z0:number,z1:number,y:number,rise:number)=>FLOORS.push({name,x:(x0+x1)/2,z:(z0+z1)/2,a:0,hx:(x1-x0)/2,hz:(z1-z0)/2,y,rise});
flat('walk',0,WALK.wide,WALK.end,WALK.start,0);
flat('stairwell',WALK.wide-.02,EXIT.x+1.6,EXIT.z-.98,EXIT.z+.98,.02);
flat('terrace',-3.2,WALK.wide,-21.3,WALK.end,0);
flight('hall-steps',-.5,2.4,-22.7,-21.3,0,FLOOR);
flat('hall',HALL.x0,HALL.x1,HALL.z0,HALL.z1+.02,FLOOR);
flat('dock',DOCK.x0,DOCK.x1+.02,DOCK.z0,DOCK.z1,FLOOR);
flat('rear',REAR.x0,REAR.x1,REAR.z0,REAR.z1,FLOOR);
// ---- upstairs. Behind the last door of the waiting room, five flights; a passage; the roof; and the bridge people live on
/** A floor laid along a line: u metres from (ox,oz) in the direction (ux,uz), w metres to the right hand of somebody looking back along it. */
const along=(name:string,ox:number,oz:number,ux:number,uz:number,u0:number,u1:number,w0:number,w1:number,y:number)=>{const u=(u0+u1)/2,w=(w0+w1)/2;FLOORS.push({name,x:ox+ux*u-uz*w,z:oz+uz*u+ux*w,a:Math.atan2(-uz,ux),hx:(u1-u0)/2,hz:(w1-w0)/2,y});};
{const {x,z,wide:W,lane:A,land:B,run:R,levels:L}=STAIR_A,far=2*B+R,m=.28;flat('stair0',.80,1.30,z-.40,HALL.z0+.1,L[0]);
  for(const [k,y] of L.entries())if(k%2)flat('stair'+k,x+m,x+W-m,z-far+m,z-B-R,y);else flat('stair'+k,x+m,x+W-m,z-B,z-m,y);
  for(let i=0;i<L.length-1;i++)if(i%2)flight('stairs',x+m,x+A-.20,z-B-R,z-B,L[i+1],L[i]-L[i+1]);else flight('stairs',x+W-A+.20,x+W-m,z-B-R,z-B,L[i],L[i+1]-L[i]);}
flat('loft',-1.05,.02,-38.42,-37.88,RM.roof);along('loft',RM.x,RM.z,RM.ux,RM.uz,1.0,7.95,5.54,6.18,RM.roof);
along('roof',RM.x,RM.z,RM.ux,RM.uz,7.9,17.35,.45,11.6,RM.roof);along('roof',RM.x,RM.z,RM.ux,RM.uz,16.2,17.35,-.35,1.0,RM.roof);
/** The bridge's own frame: x along it from the far houses, z to the canyon side (its edge is z=0, its back z=−2). */
export const SPAN={x:shackX(SHACK.z0),z:SHACK.z0,ux:.10305,uz:-.99468,long:35.19} as const;
along('span',SPAN.x,SPAN.z,SPAN.ux,SPAN.uz,-1.0,35.9,-1.64,-1.20,SHACK.y);
flat('landing',-19.3,-16.9,-10.9,-8.7,10.92);flat('arcade',-17.55,-17.05,-8.9,2.2,10.92);
flat('ledge',LEDGE.x0+.28,LEDGE.x1-.42,LEDGE.z0-.4,LEDGE.z1+.1,LEDGE.y);flat('cross',LEDGE.x0+.28,LEDGE.x1-.30,LEDGE.z1-.1,CROSS.z1-.28,LEDGE.y);flat('cross',LEDGE.x0+.28,.32,CROSS.z0+.28,CROSS.z1-.28,LEDGE.y);
{const {z,wide:W,lane:A,land:B,run:R,levels:L,door}=STAIR_B,m=.28,far=z+2*B+R;flat('tower0',door[0]+.26,door[1]-.34,WALK.start-.4,z+.5,0);
  for(const [k,y] of L.entries())if(k%2)flat('tower'+k,m,W-m,z+B+R,far-m,y);else flat('tower'+k,m,W-m,z+m,z+B,y);
  for(let i=0;i<L.length-1;i++)if(i%2)flight('tower',W-A+.20,W-m,z+B,z+B+R,L[i],L[i+1]-L[i]);else flight('tower',m,A-.20,z+B,z+B+R,L[i+1],L[i]-L[i+1]);}
/* five steps up from the street, towards the water */
FLOORS.push({name:'rear-steps',x:-.75,z:(REAR.stairs.z0+REAR.stairs.z1)/2,a:Math.PI/2,hx:(REAR.stairs.z1-REAR.stairs.z0)/2,hz:.78,y:0,rise:FLOOR});

export function floorAt(f:Floor,x:number,z:number,grow=0):number|undefined{
  const c=Math.cos(f.a),s=Math.sin(f.a),dx=x-f.x,dz=z-f.z,u=dx*c-dz*s,w=dx*s+dz*c;if(Math.abs(u)>f.hx+grow||Math.abs(w)>f.hz+grow)return;
  if(!f.rise)return f.y;const t=Math.max(0,Math.min(1,(f.hz-w)/(2*f.hz)));return f.y+t*f.rise;
}
/** The highest floor a walker standing at `from` can step onto. */
export function standOn(x:number,z:number,from:number,step=.34):number|undefined{let best:number|undefined;for(const f of FLOORS){const y=floorAt(f,x,z);if(y!==undefined&&y<=from+step&&(best===undefined||y>best))best=y;}return best;}
const NAMES:Record<string,string>={terrace:'缆车站门口 · 十二号，往对岸','hall-steps':'缆车站门口 · 十二号，往对岸',hall:'候车厅 · 灯亮，就有车',dock:'月台 · 候车请立于线内',rear:'街尾站 · 街到这里为止','rear-steps':'街尾站 · 五级台阶',stair0:'天龙大厦 · 楼梯，上天台',stair1:'天龙大厦 二楼 · 吉祥旅社',stair2:'天龙大厦 三楼 · 百合裁缝',stair3:'天龙大厦 四楼 · 合记面厂',stair4:'天龙大厦 五楼 · 光明电器',stair5:'天龙大厦 · 顶楼',stairs:'天龙大厦 · 楼梯间',loft:'天龙大厦 · 通天台的过道',roof:'天台 · 今晚九时放映《夜航》',span:'天桥 · 有人住在这上面',landing:'对岸 · 桥头士多',arcade:'对岸 · 天台骑楼',ledge:'对岸 · 十五户人家的走廊',cross:'铁桥 · 回头看得见整条水',tower:'街尾楼梯 · 一层一盏灯',tower0:'街尾 · 楼梯，上铁桥',tower1:'街尾楼梯 · 一楼半',tower2:'街尾楼梯 · 二楼，窗外是整条街',tower3:'街尾楼梯 · 二楼半',tower4:'街尾楼梯 · 三楼，窗外是整条街',tower5:'街尾楼梯 · 三楼半',tower6:'铁桥头 · 楼梯，下到街尾',stairwell:'天龙大厦 · 回圆厅的门'};
export function floorName(x:number,z:number,y:number):string|undefined{for(const f of FLOORS){const h=floorAt(f,x,z);if(h!==undefined&&Math.abs(h-y)<.4)return f.name;}return undefined;}
/** What this place is called, if it has a name of its own. */
export function floorsNear(x:number,z:number,y:number):string|undefined{for(const f of FLOORS){const h=floorAt(f,x,z);if(h!==undefined&&Math.abs(h-y)<.4&&NAMES[f.name])return NAMES[f.name];}return undefined;}
