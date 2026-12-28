import {Batch,STEEL,IRON,tint,type Lamp} from './mist-kit.ts';
import {shotPoint as mark,SHOT,TAU,seed,type XYZ} from './mist-plan.ts';

/** Access steelwork sits in front of the process units. The numbers in the survey
 * are columns and rows of recognisable joints in the opening shot, plus their range. */
export function buildGalleries(b:Batch,lamps:Lamp[],mobile:boolean){
  const rnd=seed(272786),frame=0x363c37,shade=0x282f2c;
  const iron=()=>tint([0x665e4b,0x414841,0x636055,0x605041][Math.floor(4*rnd())],.78+.31*rnd());
  const lamp=(x:number,y:number,z:number,d:number,hot=false)=>{
    b.box(x,y-.14,z-.08,.21,.41,.19,shade);
    lamps.push({p:[x,y,z+.13],col:hot?0xff9964:0xffdeb0,size:d,gain:hot?1.38:1.09});
  };
  // Half the platforms are pairs of narrow rolled sections, the others carry
  // a suspended pipe and steps down to the next landing.
  for(const [a,c,row,range,stairs] of [
    [106,213,618,433,0],[205,314,564,394,1],[288,414,445,422,1],[277,405,397,449,0],
    [349,480,304,456,1],[405,503,248,489,0],[478,633,208,488,0],[571,715,197,507,1],
    [523,627,376,428,1],[624,754,356,445,0],[293,483,585,381,0],[216,347,689,383,1],
    [355,480,663,354,0],[512,655,468,385,0],[470,674,617,377,1],[138,378,728,355,1],
    [252,547,761,354,0],[296,508,804,365,1],[148,413,840,378,0],[47,217,667,430,0],
  ]){
    const [x,y,z]=mark(a,row,range),length=(c-a)*range/SHOT.focal,r=x+length;
    const bays=Math.ceil(length/(mobile?6.5:4.6)),span=length/bays;
    b.box((x+r)/2,y,z-1.1,length,.52,2.36,shade);
    b.box((x+r)/2,y-.36,z-.16,length,.24,.47,iron());
    b.bar([x,y+1.44,z],[r,y+1.44,z],.093,frame,4);
    b.bar([x,y+.81,z],[r,y+.81,z],.049,frame,4);
    if(stairs)b.bar([x,y-1.18,z-.62],[r,y-1.18,z-.62],.43,iron(),7,STEEL,true);
    for(let j=0;j<=bays;j++){
      const u=x+j*span;
      b.bar([u,y,z],[u,y+1.54,z],.092,frame,4);
      if(j<bays&&!mobile)b.bar([u+span*.5,y,z],[u+span*.5,y+1.46,z],.075,shade,4);
      if(j%3===0){
        b.bar([u,y-.36,z],[u,y-4.7,z-3.7],.18,iron(),4);
        const depth=Math.max(19,533-range);
        b.box(u,y-.41,z-depth*.5,.41,.54,depth+.2,shade);
        const bottom=range<387?32:Math.max(26,y-44);
        b.bar([u,bottom,z-3.7],[u,y,z-3.7],.29,frame,4);
        if(j===0||j+3>bays){
          // Lean the cantilevers back into the braced line of columns.
          b.bar([u,y-.4,z-1],[u,y-10,z-15],.24,shade,4);
          b.box(u,(y+22)/2,z-15,.97,y-22,1.01,frame);
          b.box(u,y-.43,z-3.7,1,.73,8.2,frame);
        }
        if(rnd()<.43)lamp(u,y+1.76,z,.43+rnd()*.30,rnd()>.53);
      }
    }
    if(!stairs)continue;
    const end=rnd()<.5?x+length*.37:r-.9;
    for(const side of [-.52,.43]){
      b.bar([end-6,y-4.62,z+side],[end,y,z+side],.15,frame,4);
      b.bar([end-6,y-3.31,z+side],[end,y+1.3,z+side],.067,iron(),4);
    }
    for(let j=0;j<12;j++){
      const x0=end-.5*j,y0=y-.385*j;
      b.box(x0,y0,z,.52,.108,1.05,frame);
      if(j%3===0)b.bar([x0,y0,z+.43],[x0,y0+1.28,z+.43],.075,shade,4);
    }
    b.box(end-6.79,y-4.62,z-1.96,2.09,.38,5.05,frame);
  }
  // Thin safety cages and instruments silhouetted against the cooling towers.
  for(const [px,top,bottom,d] of [
    [24,521,609,569],[140,410,526,556],[155,456,585,544],[267,385,459,458],
    [315,247,355,503],[336,300,398,482],[374,275,383,449],[466,224,333,468],
    [490,160,299,477],[544,208,361,458],[572,98,242,502],[608,37,204,528],
    [673,86,277,489],[722,160,308,537],[748,246,451,453],[424,486,585,409],
    [572,483,612,386],[233,584,721,394],[504,441,611,382],[334,649,781,353],
  ]){
    const [x,h,z]=mark(px,top,d),v=mark(px,bottom,d)[1],size=.77+rnd()*.47;
    for(const f of [-1,1])b.bar([x+f*.36*size,v,z],[x+f*.36*size,h+2,z],.072*size,frame,4);
    const steps=Math.round((h-v)/.75);
    for(let j=0;j<=steps;j+=mobile?3:1){
      const y=v+(h-v)*j/steps;
      b.bar([x-.41*size,y,z],[x+.41*size,y,z],.073,shade,4);
      if(j%6===0){
        b.bar([x-.26,y,z],[x-.26,y,z-2.2],.116,iron(),4);
        if(!mobile)b.hoop(x,y,z+.24,.73,.053,frame,7);
      }
    }
    b.bar([x+.89,v-3,z-.45],[x+.89,h+1.9,z-.45],.15+rnd()*.24,iron(),6,STEEL,true);
    if(rnd()<.48)lamp(x+.87,h+2.18,z,.59,true);
  }
  // Pressure bypasses: unequal pipe diameters, return elbows and double unions.
  const pipe=(d:number,w:number,nodes:number[][])=>{
    const r=w*d/(2*SHOT.focal),points=nodes.map(([x,y,dd])=>mark(x,y,d+(dd||0)));
    b.pipe(points,r,iron(),Math.max(.97,r*2.6),w>6?10:6);
    for(let j=0;j<points.length;j+=points.length-1){
      const [x,y,z]=points[j];b.ball(x,y,z,r,r,r,frame,STEEL,7,4);
      b.bar([x,y,z],[x,y,Math.min(z-25,-505)],r,iron(),6,STEEL,true);
    }
    for(let j=1;j<points.length;j++){
      const [x,y,z]=points[j-1],[a,h,c]=points[j],v:XYZ=[a-x,h-y,c-z],len=Math.hypot(...v);
      if(len<8*r)continue;
      const n=Math.max(1,Math.floor(len/Math.max(4.1*r,6)));
      const pos=(t:number):XYZ=>[x+t*v[0],y+t*v[1],z+t*v[2]];
      for(let i=0;i<n;i++){
        const t=(i+1)/(n+1),half=.13*r/len;
        b.bar(pos(t-half),pos(t+half),r*1.19,shade,8,IRON,true);
        if(w>5)b.bar(pos(t+half),pos(t+half*2.32),r*1.14,0x696253,7,STEEL,true);
      }
    }
  };
  pipe(371,11,[[261,685],[261,643],[282,599],[282,573],[304,555],[352,555],[352,601]]);
  pipe(382,6,[[292,628],[301,569],[338,503],[337,457],[418,438],[418,470]]);
  pipe(353,12,[[320,727],[320,688],[355,677],[458,681],[476,696],[476,733]]);
  pipe(351,5,[[367,757],[367,711],[391,688],[451,689],[451,722]]);
  pipe(375,7,[[221,697],[221,642],[250,625],[250,668]]);
  pipe(394,8,[[364,562],[364,476],[384,458],[418,444],[418,397],[391,397]]);
  pipe(396,4,[[354,543],[354,472],[367,453],[404,440],[404,381],[449,381]]);
  pipe(388,7,[[582,437],[582,403],[609,403],[609,369],[628,369],[628,413]]);
  pipe(397,8,[[536,504],[536,456],[616,455],[616,479],[645,479],[645,516]]);
  pipe(397,11,[[558,461],[571,461],[581,445],[613,445],[622,464],[636,464],[636,516]]);
  pipe(408,5,[[620,460],[620,426],[687,426],[687,582]]);
  pipe(411,7,[[492,419],[517,419],[517,394],[595,394],[595,354]]);
  pipe(415,4,[[516,375],[564,375],[564,360],[612,360],[612,325]]);
  pipe(443,6,[[303,371],[303,304],[326,304],[326,278],[341,278],[341,352]]);
  pipe(456,7,[[409,340],[409,299],[438,286],[438,256],[456,256],[456,301]]);
  pipe(472,5,[[421,307],[421,276],[443,276],[443,243],[474,243],[474,337]]);
  pipe(481,6,[[556,216],[570,216],[570,172],[633,172],[633,255]]);
  pipe(471,5,[[571,392],[571,319],[596,319],[596,290],[622,290],[622,372]]);
  pipe(489,4,[[645,286],[645,169],[669,169],[669,124],[689,124],[689,205]]);
  pipe(532,4,[[115,610],[115,522],[135,522],[135,481]]);
  // Bolted inspection hatches that stand proud of the large cast elbows.
  for(const [px,py,d,radius] of [[313,642,371,11],[260,566,385,15],[373,485,392,7],[446,659,355,9],[389,701,345,12],[497,444,395,8],[609,456,387,10],[622,472,385,9],[651,351,410,7],[568,399,390,6],[381,306,451,8],[440,256,471,7]]){
    const [x,y,z]=mark(px,py,d),r=radius*d/SHOT.focal;
    b.bar([x,y,Math.min(z-12,-462)],[x,y,z],r*.76,iron(),12,STEEL,true);
    b.bar([x,y,z-.43],[x,y,z],r,frame,14,STEEL,true);
    b.bar([x,y,z],[x,y,z+.26],r*.85,iron(),14,STEEL,true);
    for(let j=0;j<8;j++){
      const a=j*TAU/8,X=x+.92*r*Math.cos(a),Y=y+.92*r*Math.sin(a);
      b.bar([X,Y,z-.18],[X,Y,z+.21],.087*r,0x847864,5,STEEL,true);
    }
  }
  // A few windows on the evening shift are lost whenever a cloud passes.
  for(const [px,py,range] of [[282,452,390],[273,466,386],[289,460,390],[287,448,392],[286,578,376],[224,654,365],[198,683,360],[344,713,341],[342,721,341],[389,763,341],[426,742,340],[354,548,375],[472,260,456],[572,216,450],[629,331,408],[562,512,383],[715,288,439],[407,389,404],[432,324,424],[535,466,369],[374,630,360]]){
    const [x,y,z]=mark(px,py,range);
    b.bar([x,y,z],[x,y-.34,Math.min(z-12,-490)],.108,frame,4);
    lamp(x,y,z,.64+rnd()*.38,rnd()>.6);
  }
}
