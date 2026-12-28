import * as THREE from 'three';
import {Mesher,type V3} from './pool-kit.ts';
import {HAZY,KENTIA,blade,coco,potted,rib} from './pool-palms.ts';
import {EYE,PICTURE,Y} from './pool-plan.ts';

/**
 * 天光泳池 · the leaves of the picture, one by one.
 * Points are pixels of the picture; how far away they hang makes places of them. Walk round them and they
 * are ordinary plants; stand where the picture was taken and every leaf is where it was.
 */
export const seen=(px:number,py:number,Z:number):V3=>[(px-PICTURE.cx)/PICTURE.focal*Z,EYE-(py-PICTURE.horizon)/PICTURE.focal*Z,-Z];
/** A soft line through some points. */
const through=(p:readonly V3[],n=20):V3[]=>new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(q[0],q[1],q[2])),false,'centripetal').getPoints(n).map(q=>[q.x,q.y,q.z] as V3);
type Rib=readonly [points:readonly (readonly [number,number])[],near:number,roll:number];
/** Ribs drawn in an enlargement of the picture: scale and origin of the cut, distance of the plant, then the points. */
const ribs=(k:number,x0:number,y0:number,Z:number,list:readonly Rib[],extra:{blade?:number;pairs?:number;wide?:number;lift?:number;hang?:number}={})=>list.map(([p,near,roll])=>({path:through(p.map(([x,y],i)=>seen(x/k+x0,y/k+y0,Z+near*i/(p.length-1)))),roll,...extra}));

/** The tall palm behind the glass. */
export function tallPalm(m:Mesher,fine:number){
  coco(m,3.0,0,-34.2,{height:14.26,lean:[4.2,0,0],crown:2.75,seed:11,fine,foot:.17,sway:.8,trunk:through([[2.9,-.3,-34.2],[3.05,1.2,-34.2],[3.3,2.8,-34.2],[4.0,5.2,-34.2],[5.35,7.3,-34.2],[6.55,9.0,-34.2],[6.98,11.0,-34.15],[7.2,14.26,-34.1]],30),ribs:ribs(4,595,375,34.1,[
    [[[345,362],[300,190],[245,112],[180,100],[124,152]],.8,1.15],
    [[[360,352],[392,210],[430,120],[482,62],[542,92]],-.5,1.2],
    [[[388,332],[440,270],[505,232],[590,222],[686,268]],.9,.45],
    [[[400,360],[480,362],[570,378],[640,430],[692,542]],-.7,.35],
    [[[395,400],[440,455],[490,520],[528,590],[546,655]],-1.1,.9],
    [[[382,408],[412,470],[440,545],[460,620],[470,694]],.5,1.0],
    [[[310,368],[230,372],[150,402],[84,460],[32,552]],-.5,.3],
    [[[318,390],[262,440],[196,508],[134,590],[88,682]],-1.2,.75],
    [[[320,350],[262,308],[190,288],[110,290],[34,326]],.7,.4],
  ],{blade:.31}),heart:4});
}
/** The one that looks in at the round window. */
export function windowPalm(m:Mesher,fine:number){
  coco(m,9.78,0,-36,{height:2.82,lean:[-.70,0,.1],crown:2.35,seed:13,fine,foot:.105,sway:.8,ribs:ribs(5,630,750,35.9,[
    [[[445,350],[400,250],[350,185],[290,152],[232,188]],.5,1.0],
    [[[475,345],[478,250],[465,170],[430,105],[375,60]],-.6,1.2],
    [[[490,350],[520,260],[555,205],[590,195],[625,235]],.4,1.0],
    [[[450,362],[370,335],[285,340],[200,380],[118,462]],-.4,.25],
    [[[445,408],[380,430],[310,475],[245,540],[188,642]],-.9,.5],
    [[[452,448],[425,500],[395,570],[365,650],[338,732]],-1.2,.9],
    [[[515,465],[545,520],[568,570],[582,610],[592,642]],.4,.9],
    [[[520,385],[570,388],[620,415],[655,460],[680,520]],-.5,.35],
    [[[515,365],[560,325],[610,310],[660,322],[700,360]],.8,.5],
  ],{blade:.31}),heart:5});
}
/** The little one at the right edge, further off. */
export function farPalm(m:Mesher,fine:number){
  const list:Rib[]=[];for(let i=0;i<9;i++){const a=(-24+i*28.5)*Math.PI/180,c=Math.cos(a),s=Math.sin(a),R=47+((i*7)%5)*2;list.push([[[791,622],[791+c*R*.35,622-s*R*.42-5],[791+c*R*.72,622-s*R*.72-5],[791+c*R,622-s*R*.86+7]],i%3-1,Math.abs(s)>.6?1.0:.4]);}
  coco(m,17.4,0,-58,{height:14.9,lean:[.82,0,.3],crown:2.9,seed:12,fine:fine*.8,foot:.17,sway:.8,look:HAZY,heart:3,ribs:ribs(1,0,0,57.7,list)});
}
/** The areca in the white pot and the small one beside it. */
export function balconyPlants(m:Mesher,fine:number){
  potted(m,-.93,Y.mezz+.74,-14.02,{kind:'areca',height:1.72,count:5,seed:41,fine,spread:.7,ribs:ribs(5,325,415,14.0,[
    [[[330,700],[296,480],[226,275],[122,166],[24,206]],-.25,.5],
    [[[326,700],[300,505],[232,352],[142,310],[60,356]],-.35,.4],
    [[[336,700],[310,525],[252,412],[192,376],[138,408]],.25,.5],
    [[[340,700],[324,430],[288,235],[240,118],[206,128]],.15,1.0],
    [[[350,700],[345,420],[344,220],[356,100],[380,42]],-.1,1.2],
    [[[354,700],[355,430],[385,232],[420,92],[462,42]],.2,1.2],
    [[[360,700],[372,430],[432,250],[492,132],[550,94]],-.2,.9],
    [[[365,700],[386,470],[462,292],[560,200],[648,206]],.2,.5],
    [[[366,700],[396,490],[482,342],[590,280],[672,306]],-.3,.4],
    [[[370,700],[400,510],[482,392],[580,350],[656,428]],.2,.4],
    [[[370,700],[400,540],[452,452],[520,410],[585,448]],-.35,.5],
    [[[376,700],[394,625],[424,580],[456,580],[480,618]],-.2,.6],
    [[[345,700],[334,520],[306,392],[262,322],[205,318]],-.4,.7],
    [[[356,700],[352,520],[374,398],[430,330],[492,322]],-.45,.8],
    [[[350,700],[352,560],[340,440],[312,352],[282,300]],-.5,1.0],
    [[[358,700],[366,540],[392,430],[440,372],[500,372]],-.55,.8],
  ],{blade:.150,pairs:27})});
  potted(m,-1.52,Y.mezz+.42,-14.2,{kind:'areca',height:.98,count:4,seed:46,fine:fine*.8,ribs:ribs(5,325,415,14.2,[
    [[[110,800],[104,640],[70,520],[10,486]],-.1,.6],[[[112,800],[110,620],[94,500],[56,438]],.1,1.0],[[[115,800],[118,620],[112,500],[98,436]],-.15,1.2],[[[118,800],[126,640],[170,520],[244,468]],.1,.8],[[[120,800],[136,660],[190,590],[254,602]],-.15,.5],[[[120,800],[136,690],[190,640],[248,664]],.1,.4],[[[108,800],[94,680],[50,620],[-6,642]],-.1,.4],[[[115,800],[122,690],[160,560],[204,496]],-.2,.9],[[[108,800],[98,650],[60,560],[4,560]],.15,.6],
  ],{blade:.21,pairs:22})});
}
/** The big plant by the entrance whose leaves hang into the picture from the left. */
export function cornerPlant(m:Mesher,x:number,y:number,z:number,fine:number){
  const base:readonly [number,number]=[-298,1102];
  potted(m,x,y,z,{kind:'kentia',height:3.35,count:11,seed:19,fine,from:1.25,to:5.5,ribs:ribs(1,0,0,4.62,[
    [[base,[-262,820],[-185,565],[-85,432],[0,396],[27,386]],-.1,.9],
    [[base,[-205,930],[-108,745],[-40,625],[0,583],[32,562],[64,563],[108,601]],-.35,.2],
    [[base,[-215,960],[-120,800],[-45,705],[0,672],[32,644],[78,648],[128,691]],-.2,.18],
    [[base,[-225,1000],[-140,890],[-55,815],[0,790],[20,769],[44,757],[74,761],[102,779]],-.42,.16],
    [[base,[-230,1020],[-150,930],[-60,872],[0,853],[24,842],[44,843],[71,864]],-.3,.15],
    [[base,[-230,1030],[-150,955],[-70,905],[-10,888],[12,890],[30,909]],-.5,.2],
    [[base,[-235,1050],[-160,1000],[-80,985],[-20,1005],[12,1028],[36,1078]],-.45,.8],
  ],{blade:.098,pairs:38,wide:.0092,lift:-.12,hang:1.0})});
  // the leaf in front of everything: broad blades that stand up on one side and hang on the other
  m.bucket='leaf';const old=m.sway,Z=4.36,F:V3=[-.18,-.12,1],up=(l:readonly (readonly number[])[],o:{tone:number;tip:number})=>{for(const [a,b,c,d,w,s] of l)blade(m,seen(a,b,Z+.0),seen(c,d,Z-.10+.0006*(b-d)),w/PICTURE.focal*Z,{n:F,sag:s/PICTURE.focal*Z,d:[.5,.8,0],look:KENTIA,sway:.25,tone:o.tone,tip:o.tip});};
  rib(m,through([seen(base[0],base[1],4.62),seen(-215,960,4.55),seen(-120,790,4.48),seen(-45,640,4.40),seen(3,573,Z),seen(48,513,Z),seen(85,489,Z),seen(118,474,Z),seen(158,470,Z),seen(192,479,Z-.03)],34),.0095,.0022,KENTIA);
  up([[-14,598,-46,500,20,0],[9,565,-8,466,20,1],[20,543,14,420,20.5,0],[37,522,54,411,19,2],[55,506,94,414,16.5,3],[74,493,124,428,12.5,3],[88,487,139,430,9.5,3],[102,480,166,450,9,4],[110,477,183,466,8,5],[142,472,197,477,6.5,3],[150,472,198,488,6,4]],{tone:.10,tip:4});
  up([[84,489,126,503,6,3],[66,501,113,523,6.5,5],[50,512,104,521,6,6],[38,524,109,528,6.5,8],[26,545,128,559,7.5,17],[14,560,96,572,7,12],[120,475,150,492,5,2]],{tone:.55,tip:1.6});
  m.sway=old;m.bucket='prop';
}
