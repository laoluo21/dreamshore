import {Line,circle,inside,clamp,mix,type P2,type V3} from './pool-kit.ts';

/**
 * 天光泳池 · the plan.
 * Every number here was read off one picture: level camera, 1055 pixels of focal length for a frame of
 * 921 × 1541, horizon at row 861. With the eye 1.75 m above the water the rail comes out .94 m high, the
 * skylight a true circle and the mullions evenly spaced, so the picture is a place after all.
 * Plan coordinates: x to the right, Z ahead (the world's −z). The visitor starts at (0,0).
 */
export const EYE=1.75;
export const Y={floor:-1.45,shelf:-.32,beach:-.05,curb:.085,water:0,deck:.05,lip:4.18,soffit:4.46,mezz:5.06,ceiling:5.9,parapet:5.97,slab:6.3,eave:6.35,ridge:12.8} as const;
/** Towards the sun: from the right, a little ahead, high. World axes. */
export const SUN:V3=(()=>{const v=[.5,.85,-.18],l=Math.hypot(...v);return [v[0]/l,v[1]/l,v[2]/l] as const;})();
/** What the picture was taken with. */
export const PICTURE={width:921,height:1541,focal:1055,cx:460.5,horizon:861} as const;

// ------------------------------------------------------------ the sea wall: a plane turned 30 degrees, its right end nearer
const C=Math.cos(Math.PI/6),S=.5;
/** a metres along the sea wall (0 is straight ahead), d metres inside it. */
export const facade=(a:number,d=0):[number,number]=>[a*C-d*S,24.43-a*S-d*C];
export const toFacade=(x:number,z:number):[number,number]=>[x*C-(z-24.43)*S,-(x*S+(z-24.43)*C)];
export const SLOPE=(Y.ridge-Y.eave)/12.6;
export const roofAt=(x:number,z:number)=>Y.ridge-SLOPE*toFacade(x,z)[1];
export const FACADE={from:-8.45,left:-12.6,to:11.5,mullions:[-8.0,-6.2,-4.4,-2.6,-.829,.828,2.595,4.415,6.523,8.495,10.35],transoms:[10.35],round:{a:4.896,y:2.292,r:2.146},narrow:{a0:-.69,a1:.70,y0:.52,y1:4.53,transom:3.63},door:{a0:7.84,a1:9.25,y1:2.25}} as const;

// ------------------------------------------------------------ the hall
/** From the entrance round the left side to the pillar, over the lintel and along the front of the balcony. The room lies to the right. */
export const LEFT=new Line([[0,-4.7],[-2.6,-4.66],[-5.4,-4.1],[-7.9,-2.7],[-9.4,-.4],[-9.7,2.2],[-8.9,4.7],[-7.4,6.5],[-5.9,7.62],[-4.95,8.7],[-4.36,9.98],[-4.04,11.15],[-3.6,11.83],[-2.92,12.22],[-2.16,12.63],[-1.2,13.06],[-.35,13.33],[.45,13.46],[1.05,13.62],[1.48,13.96],[1.72,14.52]]);
/** Where the pillar ends, and where the balcony opens. */
export const PILLAR=LEFT.near(-3.98,11.28).s,JAMB=LEFT.near(-2.92,12.22).s;
/** From the sea wall round the right side back to the entrance. */
export const RIGHT=new Line([[...facade(FACADE.to)] as P2,[10.85,16.3],[11.5,13],[11.7,9],[11.4,5],[10.55,1.4],[8.9,-1.7],[6.3,-3.75],[3.2,-4.6],[0,-4.7]]);
/** The free edge of the ceiling, left to right. */
export const EDGE=new Line([[-2.92,12.2],[-2.5,11.8],[-2.13,11.36],[-1.75,10.97],[-1.45,10.7],[-1.06,10.4],[-.65,10.09],[-.1,9.76],[.9,9.32],[1.55,9.02],[2.32,8.73],[3.05,8.48],[3.9,8.36],[5,8.75],[6.4,9.95],[8.1,10.95],[9.9,11.35],[11.62,11.3]]);
export interface Well{x:number;z:number;r:number;bars:readonly (readonly [number,number,number,number])[]}
/** Round skylights; bars from (x,z) to (x,z), relative to the middle. */
export const WELLS:readonly Well[]=[
  {x:1.226,z:6.741,r:1.422,bars:[[-1.32,-.62,-.27,1.46],[-.28,-1.43,1.0,1.07],[-1.39,.43,1.22,-.80]]},
  {x:-6.3,z:1.1,r:1.25,bars:[[-.62,-1.08,.62,1.08],[-1.2,.35,1.02,-.72]]},
  {x:7.9,z:2.9,r:1.5,bars:[[-.9,-1.2,-.12,1.49],[.35,-1.45,.98,1.13],[-1.42,.48,1.38,-.58]]},
];
/** Downlights in the big ceiling; the first five are in the picture. */
export const LAMPS:readonly P2[]=[[-2.48,5.78],[-.98,6.56],[-2.99,8.62],[-.48,8.5],[-1.41,9.79],[-4.6,6.6],[-3.2,3.1],[-6.6,4.2],[-4.4,-.6],[-1.5,.6],[-1.7,-2.6],[1.7,-2.6],[4.3,-.9],[3.2,2.4],[6.4,-1.3],[9.4,.3],[10.1,5.6],[8.4,7.8]];
export const UNDER:readonly P2[]=[[-5.9,17.12],[-4.09,17.02],[-2.27,18.33],[-1.51,19.06],[.16,17.98],[.51,16.92],[-5.7,14.4],[-3.4,14.5],[-1.2,15.2],[1.3,15.6]];

// ------------------------------------------------------------ water's edge
/** The left deck, from its end post round to the wall. */
export const CRESCENT=new Line([[-.03,2.0],[-.17,2.64],[-.22,3.25],[-.265,3.57],[-.36,3.99],[-.5,4.55],[-.69,5.02],[-1.0,5.6],[-1.7,6.53],[-2.38,7.18],[-3.16,7.65],[-3.9,7.86],[-4.7,7.95],[-5.6,7.9]]);
/** The rest of the pool's edge: past the end post, round the entrance, to the big column. */
export const NEARSIDE=new Line([[-.03,2.0],[.25,1.55],[.9,1.18],[1.9,1.05],[3.2,1.35],[4.4,2.2],[5.2,3.4],[5.55,4.6],[5.5,5.65]]);
export const COLUMN={x:4.05,z:6.7,r:1.5,plinth:1.78} as const;
/** From behind the stairs to the way out. */
export const FARSIDE=new Line([[5.35,8.05],[5.95,8.9],[6.7,10.2],[7.2,12],[7.5,14.4],[7.6,16.8],[7.4,19.1],[6.92,20.43]]);
/** Edge of the upper basin. A low white curb runs along it; the water stands knee-deep behind, and only a finger deep below the wall with the sign. */
export const SHELF=new Line([[-4.45,7.95],[-4.1,8.9],[-3.77,9.37],[-3.49,9.87],[-2.78,11.26],[-1.94,13.58],[-1.05,15.9],[-.18,18.19],[.42,20.15],[.70,21.35],[.80,22.4],[...facade(.95)] as P2]);
/** Steps into the pool: along the near side between these two points. */
export const STEPS={from:NEARSIDE.near(1.95,1.05).s,to:NEARSIDE.near(4.7,2.55).s,count:6,run:.31} as const;

// ------------------------------------------------------------ the balcony and its stairs
const RUN:P2=[Math.cos(62.5*Math.PI/180),-Math.sin(62.5*Math.PI/180)];
export const STAIR={x:1.9,z:14.6,run:RUN,side:[-RUN[1],RUN[0]] as P2,width:1.2,steps:25,rise:(Y.mezz-Y.deck)/25,tread:.311,thick:.60} as const;
export const onStair=(l:number,w:number):[number,number]=>[STAIR.x+RUN[0]*l+STAIR.side[0]*w,STAIR.z+RUN[1]*l+STAIR.side[1]*w];
export const toStair=(x:number,z:number):[number,number]=>{const a=x-STAIR.x,b=z-STAIR.z;return [a*RUN[0]+b*RUN[1],a*STAIR.side[0]+b*STAIR.side[1]];};
/** The inner edge of the balcony floor, from the top of the stairs round the light well to the sea wall. */
export const WELL_EDGE=new Line([[...onStair(-.02,1.2)] as P2,[2.98,15.55],[2.62,16.65],[1.55,17.72],[.42,18.55],[-.02,19.7],[-.2,21.5],[-.27,23.1],[...facade(-.32)] as P2]);
/** Left end of the balcony, seen from inside with the room to the right. */
export const LOUNGE=new Line([[...facade(FACADE.from)] as P2,[-7.36,24],[-7.38,18],[-7.2,15.2],[-6.5,13.5],[-5.3,12.75],[-4.1,12.62],[-3.04,12.62]]);

/** The way of the handrail beside the left deck, with its height above the water. It sinks towards the pool and dives in. */
export const HANDRAIL=new Line([[-5.62,7.52],[-4.8,7.36],[-3.9,7.02],[-3.2,6.62],[-2.57,6.21],[-2.0,5.94],[-1.46,5.62],[-.87,5.03],[-.55,4.4],[-.36,3.8],[-.2,3.25],[-.08,2.77]]);
const keyed=(k:readonly P2[])=>(s:number)=>{let i=0;while(i<k.length-2&&k[i+1][0]<s)i++;const [a,u]=k[i],[b,v]=k[i+1],m=(j:number)=>j<=0||j>=k.length-1?0:(k[j+1][1]-k[j-1][1])/(k[j+1][0]-k[j-1][0]),h=b-a,t=clamp((s-a)/h,0,1),q=t*t,c=q*t;return u*(2*c-3*q+1)+m(i)*h*(c-2*q+t)+v*(3*q-2*c)+m(i+1)*h*(c-q);};
export const RAIL_TOP=keyed([[0,1.02],[2,1.06],[3.1,1.045],[3.87,.95],[4.6,.815],[5.42,.69],[6.62,.655],[7.41,.655],[7.85,.625]]),RAIL_LOW=keyed([[0,.52],[2,.55],[3.1,.54],[4.54,.385],[5.45,.29],[6.56,.275],[7.41,.29],[7.85,.27]]);
export const RAIL_POSTS:readonly (readonly [number,number,number])[]=[[-4.27,7.16,1],[-3.3,6.68,1],[-2.57,6.21,1],[-1.46,5.62,1],[-.87,5.05,.62],[-.385,3.89,1]];
/** The front of the balcony, where its rail runs. */
export const FRONT=LEFT.offset(-.1);

// ------------------------------------------------------------ below the balcony
/** The wall with the arch and the sign; the hall lies to the right of travel. */
export const SCREEN=new Line([[-7.9,18.95],[-6.4,18.8],[-5,18.72],[-3.9,18.72],[-3.1,18.95],[-2.42,19.45],[-1.95,20.12],[-1.58,20.9],[-1.12,22],[-.68,23.12]]);
/** The dark side of the space under the balcony. */
export const THICK=.42;
const heel=((q:P2,r:P2):P2=>[q[0]-r[0]*THICK,q[1]-r[1]*THICK])(LEFT.at(PILLAR),LEFT.right(PILLAR));
export const CAVE=new Line([[-7.86,18.95],[-8.15,17.2],[-7.9,15],[-6.9,13.2],[-5.6,12.0],heel]);
/** Where the finger-deep part of the upper basin begins, from the wall with the sign to the curb. */
export const BEACH=new Line([[-3.42,18.78],[-3.2,17.9],[-2.75,17.0],[-2.1,16.2],[-1.35,15.55],[-1.12,15.42]]);export const CURB=.21;
/** The walk of arches: a straight line out over the sea. Metres along it are d, metres to the right of its middle w. */
const AX=-14.07*Math.PI/180;
export const WALK={x:-5.08,z:18.76,dir:[Math.sin(AX),Math.cos(AX)] as P2,side:[Math.cos(AX),-Math.sin(AX)] as P2,r:1.6,spring:2.34,ring:1.46,wide:1.78,thick:.5,floor:-.62,rotunda:3.3,
  /** Behind the wall lies a dim pool with a painted sky in its ceiling. The way in slants to the left, and so does the way on. */
  den:{from:1.5,to:18.3,left:-3.1,right:1.88,top:4.44,skew:-.30,on:-.42},
  /** Two pieces of its floor are glass bricks with lamps below: what lies across the water in the picture as bars of light. */
  glow:[[2.8,8.2],[15.3,17.9]] as readonly P2[],lamp:{d0:3.0,d1:6.6,w0:-2.55,w1:1.35,y:4.58},
  /** Then a wide bay that narrows again to the first ring, */
  bay:{from:18.8,flare:28.4,to:31.8,wide:2.45,neck:1.60},
  /** and rings, half a metre thick, with a vault between each two. */
  rings:[31.8,45.1,58.6,72.1],
  /** Here the vault is open from the water on the right over the top to the left shoulder: the light lies across the whole walk. */
  slits:[[19.4,25.0],[40.4,44.6],[46.0,52.5]] as readonly P2[],foot:.26,over:118*Math.PI/180,
  /** The left cheek of the narrowing is a round window of glass bricks, bent like the vault: along the walk, up the wall from its foot, radius, how deep it sits. */
  eye:{d:30.2,y:2.5,r:1.42,deep:.22},
  /** Portholes to the sea, all on the left. */
  ports:[27.15,34.6,38.1,55.9,62.2,65.8,69.4],port:1.1,portY:1.86,
  /** The round room at the end is a lantern: tall strips of glass bricks, the first two where the picture has its two pillars of light. */
  pillars:[0,1,2,3,4,5,9,10,11,12].map(k=>-.30+k*Math.PI*2/13),pillar:{half:.075,y0:-.40,y1:3.55}} as const;
export const WALK_END=WALK.rings[WALK.rings.length-1];
/** Half the width of the vault, d metres along. */
export const vaultAt=(d:number)=>{const b=WALK.bay;return d<b.flare?b.wide:d<b.to?mix(b.wide,b.neck,(d-b.flare)/(b.to-b.flare)):WALK.wide;};
export const HUB_D=WALK_END+WALK.thick+Math.sqrt(WALK.rotunda**2-WALK.ring**2);
/** d metres along the walk of arches, w metres to its right. */
export const inWalk=(d:number,w:number):[number,number]=>[WALK.x+WALK.dir[0]*d+WALK.side[0]*w,WALK.z+WALK.dir[1]*d+WALK.side[1]*w];
export const toWalk=(x:number,z:number):[number,number]=>{const a=x-WALK.x,b=z-WALK.z;return [a*WALK.dir[0]+b*WALK.dir[1],a*WALK.side[0]+b*WALK.side[1]];};
/** Where a line along the walk, w metres to its right, meets the sea wall: [d, metres along the wall]. */
export const throughWall=(w:number):[number,number]=>{let lo=0,hi=30;for(let i=0;i<48;i++){const m=(lo+hi)/2;if(toFacade(...inWalk(m,w))[1]>0)lo=m;else hi=m;}return [lo,toFacade(...inWalk(lo,w))[0]];};

/** Sun sails under the glass: corners as (along the sea wall, inside it) at the height of the glass. Their edges are the edges of the light in the picture. */
export const SAILS:readonly (readonly P2[])[]=[[[5.58,9.55],[8.0,6.9],[5.7,6.2]],[[5.40,10.42],[6.12,12.02],[4.5,12.02]],[[9.75,6.1],[15.6,6.25],[11.3,11.6]],[[9.3,1.0],[12.9,.3],[16.1,4.15],[10.35,4.15]]];
/** A wall of white tiles that stands on the balcony where the curtains end, from the glass inwards: the bright piece behind the big pot. */
export const FIN:readonly [P2,P2]=[[...facade(-.87,.04)] as P2,[-2.02,22.15]];
/** Leaves the wind left on the glass: where the rib starts, its direction (along, inside) and length. */
export const FALLEN:readonly (readonly [number,number,number,number,number])[]=[[5.62,9.90,-.575,.818,2.05],[5.05,9.62,-.50,.866,1.75],[6.6,10.9,-1.3,.35,1.5]];
/** Blinds on top of the glass, hidden from below by the edge of the ceiling: (along, inside) of their corners. */
export const BLINDS:readonly (readonly P2[])[]=[[[2.6,10.9],[4.05,10.9],[4.05,12.65],[2.6,12.65]],[[4.3,12.0],[6.5,12.0],[6.5,12.65],[4.3,12.65]],[[4.52,11.52],[5.2,11.52],[5.2,12.02],[4.52,12.02]]];
/** Upstairs, under the glass. */
export const GLASS_ROOF:P2[]=(()=>{const cut=RIGHT.near(11.2,3.75).s,e:P2[]=[];for(let a=3.86;a<18.6;a+=.4)e.push(facade(a,12.6));return [...LOUNGE.points(0,LOUNGE.length,.25),...e.filter(([x,z])=>x<RIGHT.at(RIGHT.near(x,z).s)[0]-.02),...RIGHT.points(0,cut,.3).reverse()] as P2[];})();

// ------------------------------------------------------------ outlines that more than one part needs
const reversed=(p:readonly P2[])=>p.slice().reverse();
export const HALL_FLOOR:P2[]=(()=>{const l=LEFT.points(0,LEFT.near(-5.62,7.9).s,.2),r=RIGHT.points(0,RIGHT.length,.2);return [...l,...reversed(CRESCENT.points(0,CRESCENT.length,.1)),...NEARSIDE.points(.001,NEARSIDE.length,.12),...plinthArc(),...FARSIDE.points(0,FARSIDE.length,.15),[...facade(FACADE.door.a0-.12)] as P2,...r] as P2[];})();
/** The free side of the column's plinth, from the near deck round by the water to the stairs. */
function plinthArc():P2[]{const {x,z,plinth:R}=COLUMN,a=Math.atan2(5.65-z,5.5-x),b=Math.atan2(8.05-z,5.35-x)-Math.PI*2,n=42,p:P2[]=[];for(let i=0;i<=n;i++){const t=mix(a,b,i/n),k=R*(1+.0*i);p.push([x+Math.cos(t)*k,z+Math.sin(t)*k]);}return p;}
export const POOL_EDGE:P2[]=[...CRESCENT.points(0,CRESCENT.near(-4.45,7.94).s,.12).reverse(),...NEARSIDE.points(.001,NEARSIDE.length,.12),...plinthArc(),...FARSIDE.points(0,FARSIDE.length,.15),[...facade(FACADE.door.a0-.12)] as P2,[...facade(.96)] as P2,...reversed(SHELF.points(0,SHELF.length,.15))];
export const BALCONY:P2[]=[...LEFT.points(JAMB,LEFT.length,.12),...[onStair(0,0) as P2],...WELL_EDGE.points(0,WELL_EDGE.length,.15),...LOUNGE.points(0,LOUNGE.length,.2)];
/** The knee-deep part of the upper basin, and the finger-deep one below the wall with the sign. */
export const [BASIN_FLOOR,BEACH_FLOOR]=(()=>{
  const c=SCREEN.near(WALK.x,WALK.z).s,inner=SHELF.offset(-CURB+.02,.1),b0=BEACH.at(0),b1=BEACH.at(BEACH.length),turn=inner.near(...b1).s,D=WALK.den.right+.1,edge=BEACH.points(0,BEACH.length,.12);
  return [[...inner.points(0,turn,.15),...edge.slice().reverse(),b0,SCREEN.at(SCREEN.near(...b0).s-.02),inWalk(-.05,1.7),SCREEN.at(c),[-8.2,18.9],[-8.3,17.2],[-8,15],[-7,13.2],[-5.6,11.6],[-5.9,9.6],[-5.62,7.9]] as P2[],
    [...edge,...inner.points(turn,inner.length,.15),[...facade(-4.35)] as P2,[...inWalk(8.4,D)] as P2,[...inWalk(.05,D)] as P2,[-3.55,18.95]] as P2[]] as const;})();
/** One step between the left deck and the upper basin, out of sight of the picture; the handrail begins to the right of it. */
export const DIP:readonly P2[]=[[-5.66,7.88],[-4.62,7.94],[-4.53,8.28],[-5.34,8.28]],RAIL_FROM=1.36;
/** At the bottom of the pool, behind the big column: the skylight has a twin. */
export const DEEP={x:6.3,z:13.4,r:.66,deep:.62} as const;
/** The way in: a short passage through the near wall, half its width, height, and where the door hangs. */
export const PORCH={half:.95,top:2.5,z:-4.7,door:-6.08,deep:-7.15} as const;
export {circle,inside,clamp};
