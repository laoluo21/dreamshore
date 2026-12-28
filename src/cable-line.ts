import {CAR} from './cable-plan.ts';

/**
 * 微光索道 · car 12 as an employee. It goes over and comes back, whether anybody is there or not;
 * it waits a little longer when it hears steps, and it never leaves with somebody on the plank.
 * Nothing in here knows about pictures: seconds go in, a position on the rope comes out.
 */
export type Stop='front'|'rear';
export type LineEvent='depart'|'arrive'|'plankdown'|'plankup'|'dooropen'|'doorshut'|'gateopen'|'gateshut'|'bell'|'pylon';
export interface Rider{/** Feet on the car's own floor. */aboard:boolean;/** On the plank, the flap or in the doorway. */between:boolean;/** Metres to the landing the car stands at. */away:number}
export const STOPS:Record<Stop,number>={front:CAR.front,rear:CAR.rear};
export const RAMP=.55,LONG=STOPS.rear-STOPS.front;
/** How long it stands: with nobody about, with somebody near, with somebody inside. */
export const PATIENCE={empty:24,near:80,inside:5.5,stay:17} as const;
const other=(s:Stop):Stop=>s==='front'?'rear':'front';
const DOOR=1.3,PLANK=2.5,GATE=.9,BREATH=.8;

export function createLine(start=-4.3,to:Stop='front'){
  let z=start,v=0,dest:Stop=to,at:Stop|undefined,phase:'ride'|'open'|'wait'|'shut'='ride',clock=0,door=0,plank=0,gate=0,idle=0,inside=0,called:Stop|undefined,pulled=false,first=true,push=0;
  v=CAR.speed*(to==='front'?-1:1)*.86;
  const events:LineEvent[]=[],say=(e:LineEvent)=>{events.push(e);};
  const line={
    get z(){return z;},get v(){return v;},get push(){return push;},get at(){return at;},get dest(){return dest;},get phase(){return phase;},get door(){return door;},get plank(){return plank;},get gate(){return gate;},get called(){return called;},
    /** Can one walk between the landing and the car right now? */
    get through(){return !!at&&door>.92&&(at==='front'?plank>.985:gate>.92);},
    /** The bell on a landing. */
    call(s:Stop):'here'|'coming'|'heard'{if(at===s&&phase!=='shut')return 'here';called=s;return phase==='ride'&&dest===s?'coming':'heard';},
    /** The cord inside the car. */
    pull(){pulled=true;say('bell');return phase==='ride'?'riding' as const:'soon' as const;},
    /** Put it somewhere, standing, doors open: for arriving in the middle of things. */
    stand(s:Stop){z=STOPS[s];v=0;at=s;dest=other(s);phase='wait';clock=idle=inside=0;door=1;plank=s==='front'?1:0;gate=s==='rear'?1:0;called=undefined;pulled=false;},
    set(where:number,towards:Stop,speed=1){z=where;dest=towards;at=undefined;phase='ride';door=plank=gate=0;v=CAR.speed*speed*(towards==='front'?-1:1);called=undefined;pulled=false;clock=0;},
    step(dt:number,who:Rider):readonly LineEvent[]{
      events.length=0;if(dt<=0)return events;clock+=dt;push=0;
      if(phase==='ride'){
        const goal=STOPS[dest],s=Math.sign(goal-z)||1,left=Math.abs(goal-z),want=Math.min(CAR.speed,Math.sqrt(2*RAMP*.82*Math.max(0,left-.02))+.035),was=v,speed=Math.abs(v)*(Math.sign(v)===s?1:0),next=speed<want?Math.min(want,speed+RAMP*dt):want,from=z;
        v=s*next;push=(v-was)/dt;if(next*dt>=left){z=goal;v=0;push=0;at=dest;dest=other(at);phase='open';clock=0;idle=inside=0;pulled=false;if(called===at)called=undefined;say('arrive');}else z+=v*dt;
        if(!at&&(from-6.2)*(z-6.2)<0)say('pylon');
      }else if(phase==='open'){
        const c=clock-.7;if(at==='front'){if(plank===0&&c>0)say('plankdown');plank=clamp(c/PLANK);const k=clamp((c-PLANK*.80)/DOOR);if(door===0&&k>0)say('dooropen');door=k;}
        else{if(gate===0&&c>0)say('gateopen');gate=clamp(c/GATE);const k=clamp((c-.35)/DOOR);if(door===0&&k>0)say('dooropen');door=k;}
        if(door>=1&&(at==='front'?plank:gate)>=1){phase='wait';clock=idle=0;}
      }else if(phase==='wait'){
        inside=who.aboard&&!who.between?inside+dt:0;idle=who.between?Math.min(idle,3):idle+dt;
        const wants=pulled?inside>.9:inside>(first?PATIENCE.inside:PATIENCE.stay),gone=!who.aboard&&(idle>(who.away<16?PATIENCE.near:PATIENCE.empty)||called!==undefined&&called!==at&&idle>1.5);
        if(!who.between&&(wants||gone)){phase='shut';clock=0;pulled=false;}
      }else{
        if(who.between&&door>.35){phase='open';clock=.7+(at==='front'?PLANK:0)+DOOR*door;return events;}
        if(door===1&&clock>.0)say('doorshut');door=clamp(1-clock/DOOR);const c=clock-DOOR;
        if(at==='front'){if(plank===1&&c>0)say('plankup');plank=clamp(1-c/PLANK);}else{if(gate===1&&c>0)say('gateshut');gate=clamp(1-c/GATE);}
        if(door===0&&plank===0&&gate===0&&clock>DOOR+(at==='front'?PLANK:GATE)+BREATH){phase='ride';at=undefined;clock=0;first=!who.aboard;say('depart');}
      }
      // stepping off starts a new journey: next time it leaves soon after you sit down
      if(!who.aboard&&phase!=='ride')first=true;
      return events;
    },
  };
  return line;
}
const clamp=(x:number)=>x<0?0:x>1?1:x;
export type CableLine=ReturnType<typeof createLine>;

/** The car on its hanger: a pendulum with a very good damper, held still by the guides at either end. */
export function createSwing(){
  let roll=0,rv=0,pitch=0,pv=0,t=0;const W=Math.sqrt(9.81/7.75);
  return {get roll(){return roll;},get pitch(){return pitch;},
    kick(a:number){rv+=a;},
    step(dt:number,push:number,z:number,wind=1){t+=dt;const free=Math.min(1,Math.max(0,Math.min(Math.abs(z-STOPS.front),Math.abs(z-STOPS.rear))/4)),n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;
      for(let i=0;i<n;i++){const gust=(Math.sin(t*.53)*.0042+Math.sin(t*1.31+1)*.0021)*wind;rv+=(-W*W*(roll-gust)-rv*.42)*h;roll+=rv*h;const lean=push/9.81*.42;pv+=(-W*W*(pitch-lean)-pv*.85)*h;pitch+=pv*h;}
      const hold=Math.exp(-dt*(1-free)*5);roll*=hold;rv*=hold;pitch*=hold;pv*=hold;return [roll*free,pitch*free] as const;},
  };
}
