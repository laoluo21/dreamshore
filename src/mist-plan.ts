/** 雾城回响. The reference is a level, long-lens shot. Its useful rectangle was
 * 880 × 1744, excluding the phone's comment field. The camera is at z=0, +s runs
 * up the bridge towards the plant. Units are metres, including on the buildings. */
export type XYZ=[number,number,number];
export const SHOT={width:880,height:1744,focal:1650,horizon:1054,eye:2.165,arm:7.04,offset:.337};
export const EDGE=5.10, START=-13, END=335, RETURN_Z=12.6;
export const RADIO_S=24.6, HORN_S=321, BALCONY=[307,333] as const;
export const HALF_PI=Math.PI*.5, TAU=Math.PI*2;
export const sat=(x:number)=>Math.min(1,Math.max(0,x));
export const smooth=(a:number,b:number,x:number)=>{const f=sat((x-a)/(b-a));return f*f*(3-2*f);};
export const mix=(a:number,b:number,k:number)=>a+k*(b-a);
export function seed(initial:number){
  let n=initial;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};
}

/** A Hermite survey of the two painted stripes and the red cat's eyes.
 * Stations include the unseen approach, exchange hall, and inspection landing. */
type Knot=[number,number,number];
function section(knots:Knot[]){
  return (s:number)=>{
    let i=1;while(i<knots.length-1&&s>knots[i][0])i++;
    const [x,y,m]=knots[i-1],[x1,y1,m1]=knots[i],h=x1-x,t=sat((s-x)/h);
    return y+(y1-y)*t*t*(3-2*t)+h*t*(1-t)*(m*(1-t)-m1*t);
  };
}
export const axis=section([
  [-35,0,0],[0,0,0],[9,.17,.037],[17,.62,.069],[35,2.19,.091],[55,3.85,.053],
  [66,4.10,0],[80,3.63,-.078],[97,1.68,-.153],[122,-3.32,-.248],
  [148,-10.31,-.284],[185,-21.35,-.314],[217,-31.21,-.282],[247,-36.81,-.056],
  [272,-35.60,.119],[304,-32,0],[370,-32,0],
]);
export const level=section([
  [-36,0,0],[22,0,0],[35,.08,.018],[49,.56,.055],[69,1.93,.082],[94,4.29,.107],
  [133,8.95,.127],[185,15.95,.139],[234,22.22,.112],[272,25.60,.059],
  [302,26.5,0],[370,26.5,0],
]);
export const slope=(s:number)=>(level(s+.12)-level(s-.12))/.24;
export const drift=(s:number)=>(axis(s+.12)-axis(s-.12))/.24;
export const road=(s:number,u=0,y=0):XYZ=>[axis(s)+u,level(s)+y,-s];
export const shotPoint=(px:number,py:number,d:number):XYZ=>[(px-SHOT.width*.5)*d/SHOT.focal,SHOT.eye+(SHOT.horizon-py)*d/SHOT.focal,-d];
export function mistLens(aspect:number,angle:number){
  const half=SHOT.height/(SHOT.focal*2),wide=smooth(.62,1.76,aspect);
  return 2*Math.atan(half*Math.min(1.13,Math.max(1,.502/aspect))*(1-.058*wide))*180/Math.PI+(angle-56)*.73;
}

export const RIGHT=1,LEFT=-1;
export const vents=[{s:202,u:-6.7},{s:215,u:6.5},{s:238,u:-6.7}];
export const callBox=road(RADIO_S,EDGE-.27,1.18),siren=road(HORN_S,-11.17,1.12);
export const OLD_CAR={s:14.15,u:-2.474};
export const bridgeLamps=[49,60,71,82,93,105,117,129,141,153,165,177,189,201,213,225,237,249,261,273,285,297,309,321,333];
export const postSide=(s:number)=>s>=307?1:-1;
export function laneWidth(s:number,side:number){
  return side<0 && s>BALCONY[0]&&s<BALCONY[1]?12.05:EDGE;
}
export function nearParked(x:number,s:number,r:number){
  const d=s-OLD_CAR.s;
  return Math.abs(d)<2.074+r&&Math.abs(x-axis(OLD_CAR.s)-OLD_CAR.u-d*.098)<.835+r;
}
export function offBridge(x:number,z:number,r:number){
  const s=-z,u=x-axis(s);
  if(s<START-.24||s>END-r||s< -11.8&&Math.abs(x)>.89-r)return true;
  if(s>331.62-r&&u>-.94-r)return true; // posted staff-only tunnel
  if(u>EDGE-r||u< -laneWidth(s,-1)+r)return true;
  if(u<-EDGE+r&&(s<BALCONY[0]+r||s>BALCONY[1]-r))return true;
  if(nearParked(x,s,r))return true;
  if(Math.abs(s-RADIO_S)<.28+r&&u>EDGE-.5-r)return true;
  if(Math.abs(s-HORN_S)<.50+r&&u<-10.82+r)return true;
  if(s>305&&s<334&&u< -5.08&&Math.abs(s-311.2)<.33+r&&u>-9-r&&u< -6+r)return true;
  for(const l of bridgeLamps)if(Math.abs(l-s)<.16+r&&Math.abs(u-postSide(l)*(EDGE-.14))<.16+r)return true;
  return false;
}
export type CarSignal={x:number;s:number;u:number;v:number;heading:number;stop:number};
export const CAR_START=[[39.1,2.58,2.64],[50.8,1.58,2.83],[97.7,1.62,3.31],[182,2.04,4.1],[254,2.39,3.8],[-10.2,3.13,3.2]] as const;
/** A queue with car-following brakes. Never advance through a walker, even on a slow frame. */
export function traffic(){
  const cars:CarSignal[]=CAR_START.map(()=>({x:0,s:0,u:0,v:0,heading:0,stop:0}));
  function desiredLane(station:number,i:number){
    return mix(3.13,2.36+.20*Math.sin(.045*station+i),smooth(-5,19,station));
  }
  function place(c:CarSignal,steer=0){
    c.heading=-Math.atan(drift(c.s)+steer);c.x=axis(c.s)+c.u;
  }
  function reset(){
    cars.forEach((c,i)=>{const [s,u,v]=CAR_START[i];Object.assign(c,{s,u,v,stop:0});place(c);});
  }
  function tick(dt:number,t:number,x:number,s:number){
    for(let i=0;i<cars.length;i++){
      const car=cars[i],d=s-car.s;
      const beside=Math.abs(x-axis(s)-car.u);
      let space=d>0&&beside<1.55?d-3.21:999;
      for(const other of cars)if(other!==car&&other.s>car.s)space=Math.min(space,other.s-car.s-6.10);
      const cruise=CAR_START[i][2]*(1+smooth(3,14,t)*1.48);
      let target=Math.min(cruise,Math.sqrt(Math.max(0,space*5)));
      if(car.s>=359&&cars.some(c=>c.s< -21))target=0;
      car.stop=mix(car.stop,target<cruise-.35?1:0,1-Math.exp(-dt*8));
      car.v=Math.max(0,car.v+Math.min(1.4*dt,Math.max(-5*dt,target-car.v)));
      const advance=Math.max(0,Math.min(car.v*dt,space));
      car.s+=advance;
      if(car.s>359&&target>0&&!cars.some(c=>c.s< -21)){
        car.s=-32;car.u=3.13;place(car);continue;
      }
      // Do not steer sideways into someone who is walking alongside a stopped queue.
      const previousU=car.u;
      if(Math.abs(d)>3.68||beside>1.64){
        car.u=mix(car.u,desiredLane(car.s+3,i),1-Math.exp(-advance*(car.s<22?.24:.049)));
      }
      place(car,(car.u-previousU)/Math.max(advance,.01));
    }
  }
  function blocked(x:number,s:number,r:number){
    return cars.some(c=>Math.abs(s-c.s)<2.4+r&&Math.abs(x-axis(s)-c.u)<.93+r);
  }
  reset();return {cars,tick,reset,blocked};
}
