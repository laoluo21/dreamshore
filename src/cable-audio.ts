import type {CableAmbient,CableCue} from './cable-play.ts';
import type {SuiteNoteEvent,SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';
import {ROPE,WALK,rmAt,ropeX} from './cable-plan.ts';

// 《对岸的灯》 · B minor leaning on D, four slow beats at 54. An electric piano keeps the lamp burning; the tune is
// passed across the water: first a piano on this side, then, much later, a harmonica on the other.
export const cableMeta:SuiteSoundtrackMeta={
  id:'lamps-across',title:'对岸的灯',stepSeconds:60/54/2,loopSteps:128,
  reverbSeconds:5.0,reverbSend:.42,delayBeats:3,delayFeedback:.14,delayEcho:.07,
  ambience:{mode:'breeze',cutoff:300,q:.5,gain:.07}, // the canyon brings its own wind
};
type Lead=readonly [at:number,midi:number,length:number];
const BARS:readonly {chord:readonly number[];lead:readonly Lead[]}[]=[
  {chord:[47,57,61,62,66],lead:[[2,78,2],[4,76,1],[5,74,3]]},{chord:[43,54,59,62,66],lead:[[1,71,6]]},
  {chord:[40,55,59,62,66],lead:[[2,74,1],[3,76,1],[4,78,2],[6,81,2]]},{chord:[45,55,59,62,64],lead:[[0,76,6]]},
  {chord:[38,57,61,64,66],lead:[[2,73,2],[4,74,1],[5,76,3]]},{chord:[42,52,57,61,64],lead:[[0,69,5]]},
  {chord:[43,54,57,59,62],lead:[[2,71,2],[4,74,2],[6,78,2]]},{chord:[],lead:[]},
  {chord:[40,55,59,62,67],lead:[[1,79,2],[3,78,2],[5,76,3]]},{chord:[42,52,58,61,64],lead:[[0,73,3],[4,70,4]]},
  {chord:[47,54,59,62,66],lead:[[0,71,5]]},{chord:[45,54,59,62,66],lead:[[2,74,1],[3,73,1],[4,71,2],[6,69,2]]},
  {chord:[43,54,59,62,66],lead:[[0,66,3],[4,69,4]]},{chord:[43,55,58,62,64],lead:[[0,70,3],[4,67,4]]},
  {chord:[42,57,62,66,69],lead:[[0,69,7]]},{chord:[],lead:[]},
];
export function cableStep(tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=cableMeta,step=((tick%loopSteps)+loopSteps)%loopSteps,bar=Math.floor(step/8),beat=step%8,{chord,lead}=BARS[bar],notes:SuiteNoteEvent[]=[],far=bar>=8;
  if(chord.length){
    if(beat===0)notes.push({voice:'rhodes',midi:chord[0],volume:.030,duration:stepSeconds*7.4,pan:-.06});
    const k=[0,0,2,0,3,0,1,0][beat];if(k)notes.push({voice:'rhodes',midi:chord[k],volume:.013+.003*(beat===4?1:0),duration:stepSeconds*4.6,pan:-.22+k*.12,offset:.018*((bar+beat)%3)});
  }
  const note=lead.find(([at])=>at===beat);
  if(note)notes.push(far?{voice:'reed',midi:note[1],volume:.0125,duration:note[2]*stepSeconds*.97,pan:-.42}:{voice:'piano',midi:note[1],volume:.20,duration:Math.max(2.6,note[2]*stepSeconds*1.4),pan:.16,offset:.022*((bar*5+beat)%3)});
  if(bar%8===7&&(beat===2||beat===5))notes.push({voice:'bell',midi:(bar===7?[86,81]:[78,74])[beat===2?0:1],volume:.0075,duration:4.2,pan:-.5+.2*(beat===2?0:1)});
  return {pad:chord.length&&beat===0&&bar%2===0?{notes:chord.slice(1),level:.0056,attack:2.8,hold:16*stepSeconds-3.0,release:4.2,cutoff:420}:undefined,notes};
}

const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
/** Brought within a few decibels of a footstep, by measuring each one. */
const LOUD:Partial<Record<CableCue['kind'],number>>={gong:.85,bell:.84,depart:.46,arrive:.57,plankup:1.4,dooropen:3.2,doorshut:.81,gateopen:1.2,gateshut:1.2,cord:2.5,answer:1.3,knock:1.2,water:2.1,scale:1.75,slap:.77,phone:1.8,incense:2,lid:1.2,radio:3,purr:.47,pebble:1.64,plop:2.5,paper:2.8,reel:.9,coo:1.15,pop:1.1,tile:4.6,bird:2.7};
/** Where the last of the rain comes down. */
const DRIPS:readonly [number,number][]=[[.17,-1.1],[.17,-6.5],[.18,-11.9],[2.86,-8.0],[2.85,-14.3],[-.36,-2.6],[1.7,-3.3],[-2.6,-18.2],[-.5,-19.6],[2.92,16.4],[-1.0,37.6]];

export class CableAudio{
  private readonly ctx:AudioContext;private readonly bus:GainNode;private readonly outside:BiquadFilterNode;private readonly outGain:GainNode;private readonly hands:GainNode;private readonly echo:GainNode;private readonly white:AudioBuffer;private readonly brown:AudioBuffer;
  private readonly loops:{stop():void}[]=[];private readonly timers=new Set<ReturnType<typeof setTimeout>>();private last=-Infinity;private x=0;private z=6;private yaw=0;private gust=.4;private aim=.4;private speed=0;
  private next={gust:0,drip:0,tiles:0,horn:0,chop:0,creak:0,tap:0,voice:0,song:0,flap:0,coo:0,board:0};private state?:CableAmbient;
  private readonly wind:GainNode;private readonly wires:GainNode;private readonly city:GainNode;private readonly water:GainNode;private readonly cabin:GainNode;private readonly rattle:GainNode;private readonly rotor:OscillatorNode[]=[];private readonly motor:GainNode;
  private readonly places:{x:number;y:number;z:number;ref:number;level:number;out:GainNode;pan:StereoPannerNode;on:(s:CableAmbient)=>number}[]=[];private readonly moving:{out:GainNode;pan:StereoPannerNode;noise:BiquadFilterNode};private readonly radio:GainNode;private readonly set:GainNode;
  constructor(ctx:AudioContext,send:AudioNode){
    this.ctx=ctx;const now=ctx.currentTime,buffer=(brown:boolean)=>{const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0),n=d.length,f=Math.round(ctx.sampleRate*.06);let low=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;low=(low+w*.09)/1.03;d[i]=brown?low*2.4:w*.5;}for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k);}return b;};
    this.white=buffer(false);this.brown=buffer(true);
    this.bus=ctx.createGain();this.bus.gain.setValueAtTime(0,now);this.bus.gain.linearRampToValueAtTime(5,now+1.8);this.bus.connect(send);
    this.outside=ctx.createBiquadFilter();this.outside.type='lowpass';this.outside.frequency.value=7000;this.outside.Q.value=.3;this.outGain=ctx.createGain();this.outside.connect(this.outGain).connect(this.bus);
    this.hands=ctx.createGain();this.hands.connect(this.bus);
    // two walls and the water between them: everything comes back once, darker
    this.echo=ctx.createGain();this.echo.gain.value=.5;{const room=ctx.createConvolver(),n=Math.floor(ctx.sampleRate*2.3),imp=ctx.createBuffer(2,n,ctx.sampleRate),dark=ctx.createBiquadFilter();for(let c=0;c<2;c++){const d=imp.getChannelData(c);let low=0;for(let i=0;i<n;i++){const t=i/ctx.sampleRate,k=.10+.55*Math.exp(-t*3.2);low+=((Math.random()*2-1)-low)*k;d[i]=low*Math.exp(-t*2.5)*(t<.018?.12:1)*.20;}for(const [at,v] of [[.031,.30],[.064,.22],[.118,.17],[.171,.10]] as const){const j=Math.floor((at+c*.0043)*ctx.sampleRate);for(let i=0;i<60&&j+i<n;i++)d[j+i]+=v*(Math.random()*2-1)*(1-i/60);}}
      room.buffer=imp;dark.type='lowpass';dark.frequency.value=3200;dark.Q.value=.3;this.echo.connect(room).connect(dark).connect(this.bus);this.loops.push({stop:()=>{this.echo.disconnect();room.disconnect();dark.disconnect();}});}
    this.wind=this.loop(this.brown,'lowpass',290,.4,this.outside).g;this.wires=this.loop(this.white,'bandpass',610,9,this.outside).g;this.city=this.loop(this.brown,'bandpass',150,.6,this.outside).g;this.water=this.loop(this.white,'bandpass',820,.6,this.outside).g;
    // inside car twelve
    this.cabin=this.loop(this.brown,'lowpass',210,.6,this.bus).g;this.rattle=this.loop(this.white,'bandpass',2700,3,this.bus).g;
    this.motor=ctx.createGain();this.motor.gain.value=0;{const soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.value=330;this.motor.connect(soft).connect(this.bus);for(const [f,v,type] of [[49,.50,'sine'],[98,.30,'triangle'],[147.6,.15,'triangle'],[294,.035,'sawtooth']] as const){const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;o.connect(g).connect(this.motor);o.start(now);this.rotor.push(o);this.loops.push({stop(){o.stop();o.disconnect();g.disconnect();}});}this.loops.push({stop:()=>{this.motor.disconnect();soft.disconnect();}});}
    // and heard from the street: wheels on a rope
    {const out=ctx.createGain(),pan=ctx.createStereoPanner();out.gain.value=0;out.connect(pan).connect(this.outside);const a=this.loop(this.white,'bandpass',420,1.1,out,.55),b=this.loop(this.brown,'lowpass',160,.7,out,.9);void b;this.hum(98,.05,'triangle',out);this.moving={out,pan,noise:a.f};this.loops.push({stop(){out.disconnect();pan.disconnect();}});}
    const place=(x:number,z:number,ref:number,level:number,on:(s:CableAmbient)=>number=()=>1,y=2.4)=>{const out=ctx.createGain(),pan=ctx.createStereoPanner();out.gain.value=0;out.connect(pan).connect(this.outside);this.places.push({x,y,z,ref,level,out,pan,on});this.loops.push({stop(){out.disconnect();pan.disconnect();}});return out;};
    const run=(s:CableAmbient)=>s.car.speed/2.5;
    // the big wheel at one end, the sheaves at the other
    for(const [x,z] of [[ropeX(ROPE.from)+.6,ROPE.from],[-7.6,-38.5]] as const){const o=place(x,z,6.5,.42,run,9);this.loop(this.brown,'bandpass',118,1.6,o,.9);this.loop(this.white,'bandpass',980,2.4,o,.035);this.hum(74,.10,'triangle',o);}
    // soup
    {const o=place(3.76,34.4,1.9,.62),w=ctx.createGain(),l=ctx.createOscillator(),d=ctx.createGain();w.gain.value=.55;l.frequency.value=7.3;d.gain.value=.26;l.connect(d).connect(w.gain);l.start(now);w.connect(o);this.loop(this.white,'bandpass',480,1.6,w,.62);this.loop(this.brown,'bandpass',230,2,w,.7);this.loop(this.white,'highpass',3600,.4,o,.045);this.loops.push({stop(){l.stop();for(const n of [l,d,w])n.disconnect();}});}
    // the freezer in the corner shop, the tube in the waiting hall, the urn
    {const o=place(4.9,17.2,2.3,.12);this.hum(50,.5,'sine',o);this.hum(100,.35,'triangle',o);this.hum(201,.05,'triangle',o);}
    {const o=place(.55,-27.2,2.6,.055);this.hum(100,.30,'sawtooth',o);this.hum(200.4,.22,'triangle',o);this.loop(this.white,'bandpass',4300,2,o,.05);}
    {const o=place(2.5,-23.55,1.2,.34);this.loop(this.white,'highpass',2600,.5,o,.10);this.loop(this.brown,'bandpass',310,2.2,o,.5);}
    {const o=place(.55,-28.1,3.2,.30);for(const [k,hz] of [[0,.62],[1,.47]] as const){const w=ctx.createGain(),l=ctx.createOscillator(),d=ctx.createGain();w.gain.value=.5;l.frequency.value=hz*4;d.gain.value=.38;l.connect(d).connect(w.gain);l.start(now);w.connect(o);this.loop(this.brown,'lowpass',260+k*90,.5,w,.5);this.loops.push({stop(){l.stop();for(const n of [l,d,w])n.disconnect();}});}}
    // one radio nobody has switched off; one television with one channel
    const box=(x:number,z:number,ref:number,level:number)=>{const o=place(x,z,ref,level),a=ctx.createBiquadFilter(),b=ctx.createBiquadFilter();a.type='highpass';a.frequency.value=380;b.type='lowpass';b.frequency.value=2300;const g=ctx.createGain();g.connect(a).connect(b).connect(o);this.loops.push({stop(){g.disconnect();a.disconnect();b.disconnect();}});this.loop(this.white,'bandpass',1500,.5,g,.05);return g;};
    this.radio=box(4.0,30.3,2.2,.9);this.set=box(2.32,-32.9,2.4,.8);
    // upstairs: a projector with nobody beside it, water for the goldfish, the ice chest of the shop on the other roof, supper on the corridor
    {const [x,z]=rmAt(14.35,-9.55),o=place(x,z,2.7,.34,()=>1,12.4),w=ctx.createGain(),l=ctx.createOscillator(),d=ctx.createGain();w.gain.value=.42;l.type='sawtooth';l.frequency.value=17.8;d.gain.value=.42;l.connect(d).connect(w.gain);l.start(now);w.connect(o);this.loop(this.white,'bandpass',2650,2.4,w,.34);this.loop(this.brown,'bandpass',420,1.4,w,.5);this.hum(50,.10,'triangle',o);this.loops.push({stop(){l.stop();for(const n of [l,d,w])n.disconnect();}});}
    {const o=place(-15.4,-34.7,1.5,.42,()=>1,12.2),w=ctx.createGain(),l=ctx.createOscillator(),d=ctx.createGain();w.gain.value=.5;l.frequency.value=6.1;d.gain.value=.34;l.connect(d).connect(w.gain);l.start(now);w.connect(o);this.loop(this.white,'bandpass',620,3.2,w,.55);this.hum(100,.05,'triangle',o);this.loops.push({stop(){l.stop();for(const n of [l,d,w])n.disconnect();}});}
    {const o=place(-19.0,-7.9,2.0,.13,()=>1,12.0);this.hum(50,.5,'sine',o);this.hum(100,.35,'triangle',o);this.hum(201,.05,'triangle',o);}
    {const o=place(-18.8,22.9,1.5,.30,()=>1,12.2);this.loop(this.white,'highpass',3000,.4,o,.05);this.loop(this.white,'bandpass',900,.7,o,.10);}
    // a tap that has never quite closed
    {const o=place(3.2,22.7,1.3,.5);this.loop(this.white,'bandpass',2100,3,o,.05);}
    for(const k of Object.keys(this.next) as (keyof typeof this.next)[])this.next[k]=now+rnd(1.5,6);this.next.horn=now+rnd(14,34);this.next.tiles=now+rnd(5,14);
  }
  private loop(buffer:AudioBuffer,type:BiquadFilterType,hz:number,q:number,out:AudioNode,level=0){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=buffer;s.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=level;s.connect(f).connect(g).connect(out);s.start(this.ctx.currentTime,Math.random()*2);this.loops.push({stop(){s.stop();s.disconnect();f.disconnect();g.disconnect();}});return {g,f};}
  private hum(hz:number,level:number,type:OscillatorType,out:AudioNode){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.value=level;o.connect(g).connect(out);o.start();this.loops.push({stop(){o.stop();o.disconnect();g.disconnect();}});}
  private hear(x:number,z:number,ref:number){const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz),c=Math.cos(this.yaw),s=Math.sin(this.yaw),side=(dx*c-dz*s)/Math.max(d,1);return {gain:1/(1+(d/ref)**2),pan:Math.max(-.85,Math.min(.85,side*.85)),d};}
  /** A short sound in one place; `wet`: how much of it the canyon keeps. */
  private spot(at:number,length:number,x?:number,z?:number,ref=4,loud=1,wet=.35){const g=this.ctx.createGain(),p=this.ctx.createStereoPanner(),e=this.ctx.createGain();if(x===undefined||z===undefined){g.gain.value=loud;p.pan.value=0;}else{const h=this.hear(x,z,ref);g.gain.value=h.gain*loud;p.pan.value=h.pan;}e.gain.value=wet;g.connect(p);p.connect(this.hands);p.connect(e).connect(this.echo);this.later(at-this.ctx.currentTime+length+.6,()=>{g.disconnect();p.disconnect();e.disconnect();});return g;}
  private later(seconds:number,run:()=>void){const t=setTimeout(()=>{this.timers.delete(t);run();},seconds*1000);this.timers.add(t);}
  private tone(out:AudioNode,type:OscillatorType,f0:number,f1:number,at:number,length:number,level:number,attack=.004){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,at+length*.7);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);o.connect(g).connect(out);o.onended=()=>{o.disconnect();g.disconnect();};o.start(at);o.stop(at+length+.03);}
  private puff(out:AudioNode,hz:number,q:number,at:number,attack:number,length:number,level:number,to=hz,brown=false){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=brown?this.brown:this.white;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,at);if(to!==hz)f.frequency.linearRampToValueAtTime(to,at+length);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);s.connect(f).connect(g).connect(out);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};s.start(at,Math.random()*2);s.stop(at+length+.04);}
  /** A cast bell: the partials of something that has been struck ten thousand times. */
  private ring(out:AudioNode,hz:number,at:number,length:number,level:number){for(const [r,v,d] of [[1,1,1],[2.003,.55,.7],[2.98,.28,.45],[4.21,.22,.30],[5.43,.12,.18]] as const)this.tone(out,'sine',hz*r,hz*r,at,length*d,level*v,.0015);this.puff(out,hz*3.1,1.2,at,.001,.018,level*1.2);}
  /** What a pigeon says: three notes in a bottle. */
  private coo(out:AudioNode,at:number,n:number){for(let k=0;k<n;k++){let t=at+k*rnd(.95,1.3);for(const [f,g,l,v] of [[318,392,.20,.5],[392,352,.42,1],[330,300,.26,.55]] as const){const r=rnd(.96,1.04);this.tone(out,'sine',f*r,g*r,t,l,.16*v,.04);this.tone(out,'triangle',f*r*2,g*r*2,t,l,.018*v,.05);this.puff(out,520,1.4,t,.03,l,.05*v);t+=l*.92;}}}
  /** Iron on iron. */
  private clank(out:AudioNode,at:number,level:number,hz=420){for(const [r,v] of [[1,1],[1.51,.6],[2.32,.45],[3.77,.25]] as const)this.tone(out,'triangle',hz*r*rnd(.98,1.02),hz*r,at,.10+.16/r,level*v*.4,.001);this.puff(out,hz*4,1,at,.001,.03,level);this.tone(out,'sine',hz*.32,hz*.22,at,.10,level*.9,.002);}
  /** Somebody speaking in the next room: a pitch, two formants and no words. */
  private talk(out:AudioNode,t:number,hz:number,n:number,level:number){const {ctx}=this,a=ctx.createBiquadFilter(),b=ctx.createBiquadFilter(),g=ctx.createGain(),s=ctx.createOscillator();a.type=b.type='bandpass';a.Q.value=5;b.Q.value=7;s.type='sawtooth';g.gain.value=0;s.connect(g);g.connect(a).connect(out);g.connect(b).connect(out);let q=t;s.start(q);
    for(let i=0;i<n;i++){const l=rnd(.10,.22),f=hz*rnd(.86,1.24);s.frequency.setTargetAtTime(f,q,.03);s.frequency.setTargetAtTime(f*rnd(.84,1.06),q+l*.5,.04);a.frequency.setTargetAtTime(rnd(320,780),q,.03);b.frequency.setTargetAtTime(rnd(1000,2000),q,.03);g.gain.setTargetAtTime(level*rnd(.6,1),q,.022);g.gain.setTargetAtTime(0,q+l,.03);q+=l+rnd(.03,.09)+(Math.random()<.15?rnd(.25,.6):0);}
    s.stop(q+.3);s.onended=()=>{for(const m of [s,a,b,g])m.disconnect();};return q-t;}
  update(x:number,y:number,z:number,yaw:number,state:CableAmbient){
    const now=this.ctx.currentTime;if(!Number.isFinite(x+y+z+yaw)||now-this.last<.045)return;const dt=Math.min(.2,now-this.last);this.last=now;this.x=x;this.z=z;this.yaw=yaw;this.state=state;const {car,next}={car:state.car,next:this.next};
    const hall=x>-3.2&&x<2.9&&z<-22.6&&z>-33.6?1:0,up=y>9?1:0,well=state.well,cover=z<WALK.cover&&z>-22&&!up&&x>-4?1:0,cab=car.aboard?1:0,shut=cab*(1-state.open*.8),brink=cab?1:Math.max(0,Math.min(1,1-(x-(z<-17?-3.6:-.3))/3.2))*(1-hall)*(1-.8*well);
    this.outside.frequency.setTargetAtTime(hall||well?2400:7600-5000*shut,now,.4);this.outGain.gain.setTargetAtTime(1-.35*hall-.40*well-.38*shut,now,.4);this.echo.gain.setTargetAtTime(.42+.35*cover+.55*well-.25*hall*(1-well)-.30*shut,now,.4);
    if(now>next.gust){next.gust=now+rnd(3,8);this.aim=rnd(.1,1)**1.5;}this.gust+=(this.aim-this.gust)*Math.min(1,dt*.5);const g=this.gust,high=cab?.5:up*(1-well)*.42;
    this.wind.gain.setTargetAtTime((.026+.060*g)*(.45+.55*brink+high),now,.4);this.wires.gain.setTargetAtTime(.012*g*g*(.4+.6*brink)*(1+high),now,.6);this.city.gain.setTargetAtTime(.030,now,.6);this.water.gain.setTargetAtTime((.0065+.0065*Math.sin(now*.33)**2)*(.25+.75*brink),now,.5);
    this.speed+=(car.speed-this.speed)*Math.min(1,dt*6);const v=this.speed/2.5;
    this.cabin.gain.setTargetAtTime(cab*(.02+.115*v),now,.15);this.rattle.gain.setTargetAtTime(cab*v*(.006+.010*g),now,.2);this.motor.gain.setTargetAtTime(cab*v*.042,now,.12);this.rotor.forEach((o,i)=>o.frequency.setTargetAtTime([49,98,147.6,294][i]*(.62+.38*v),now,.12));
    {const h=this.hear(car.x,car.z,6);this.moving.out.gain.setTargetAtTime(cab?0:h.gain*v*.42,now,.15);this.moving.pan.pan.setTargetAtTime(h.pan,now,.08);this.moving.noise.frequency.setTargetAtTime(300+160*v,now,.2);}
    for(const s of this.places){const h=this.hear(s.x,s.z,s.ref);/* a floor or two in between */const deaf=1/(1+(Math.max(0,Math.abs(y-s.y)-2.2)/s.ref)**2);s.out.gain.setTargetAtTime(h.d>s.ref*14?0:deaf*h.gain*s.level*s.on(state)*(1+(s.z>33&&s.z<36?state.lifted*1.6:0)),now,.22);s.pan.pan.setTargetAtTime(h.pan,now,.10);}
    if(now>next.drip){next.drip=now+rnd(.35,1.7);const near=DRIPS.filter(([a,b])=>Math.hypot(a-x,b-z)<11),d=near[Math.floor(Math.random()*near.length)];if(d&&!cab&&!up){const f=rnd(780,1750),o=this.spot(now,.5,d[0]+rnd(-.3,.3),d[1]+rnd(-.6,.6),3.2,.7,.9);this.tone(o,'sine',f,f*rnd(1.15,1.5),now+.02,rnd(.045,.09),rnd(.05,.16),.002);if(Math.random()<.35)this.tone(o,'sine',f*.62,f*.8,now+.07,.07,.07,.002);}}
    // upstairs across the water, the fourth player has gone home and they are playing anyway
    if(now>next.tiles){next.tiles=now+rnd(16,38);const o=this.spot(now,5,-16.5,rnd(-6,14),15,1,1.1),n=Math.floor(rnd(26,48));let t=now+.05;for(let i=0;i<n;i++){const k=Math.sin(Math.PI*(i+.5)/n);this.puff(o,rnd(2300,4200),3.5,t,.001,.016,.30*k*rnd(.4,1));if(Math.random()<.3)this.puff(o,rnd(900,1500),2,t,.001,.02,.18*k);t+=rnd(.018,.085);}for(let i=0;i<5;i++){t+=rnd(.22,.6);this.puff(o,rnd(1500,2100),2.6,t,.001,.028,.42);this.tone(o,'triangle',760,620,t,.04,.10,.001);}}
    // a boat, somewhere under the haze
    if(now>next.horn){next.horn=now+rnd(52,115);const o=this.spot(now,9,-30,rnd(-60,40),60,1,1.3),t=now+.1;for(const [d,l] of Math.random()<.5?[[0,3.4]]:[[0,1.5],[2.3,2.8]])for(const [f,k] of [[92.5,1],[138.6,.55],[185.4,.22]] as const){const a=this.ctx.createOscillator(),e=this.ctx.createGain(),q=this.ctx.createBiquadFilter();a.type='sawtooth';a.frequency.value=f;q.type='lowpass';q.frequency.value=260;e.gain.setValueAtTime(0,t+d);e.gain.linearRampToValueAtTime(.085*k,t+d+.5);e.gain.setValueAtTime(.085*k,t+d+l-.7);e.gain.linearRampToValueAtTime(0,t+d+l);a.connect(q).connect(e).connect(o);a.start(t+d);a.stop(t+d+l+.05);a.onended=()=>{a.disconnect();q.disconnect();e.disconnect();};}}
    // supper, behind the lit window in the passage
    if(now>next.chop){next.chop=now+rnd(4,11);const h=this.hear(3.7,-6.5,2.2);if(h.d<12){const o=this.spot(now,4,3.7,-6.5,2.2,.9,.5),n=Math.floor(rnd(5,13)),s=rnd(.15,.21);for(let i=0;i<n;i++){const t=now+.05+i*s*rnd(.95,1.06);this.puff(o,620,1.8,t,.001,.035,.40);this.tone(o,'sine',215,150,t,.055,.30,.001);}this.puff(o,1300,.7,now+.2+n*s,.04,.32,.16,2100);}}
    if(cab&&now>next.creak){next.creak=now+rnd(3.4,9);const o=this.spot(now,1.4,car.x+rnd(-1,1),car.z+rnd(-1.5,1.5),4,.5,.1),f=rnd(210,340),n=9+Math.floor(rnd(0,7));for(let i=0;i<n;i++)this.puff(o,f*(1+i*.016),14,now+.05+i*rnd(.030,.052),.004,.040,1.1*Math.sin(Math.PI*(i+1)/(n+1)));}
    if(cab&&v>.3&&now>next.tap){next.tap=now+rnd(.28,1.5);const o=this.spot(now,.3,car.x+rnd(-1.2,1.2),car.z+rnd(-2,2),4,.6,.05);this.puff(o,rnd(1600,3300),5,now+.01,.001,.02,rnd(.10,.30));}
    // washing in the wind
    if(!cab&&now>next.flap){next.flap=now+rnd(1.6,6)*(1.6-g);if(z<6&&z>-18&&g>.3){const o=this.spot(now,.9,-1.6,Math.max(-13,Math.min(2,z+rnd(-4,4))),3.4,.7*g,.25);for(let i=0;i<3;i++)this.puff(o,rnd(210,380),.9,now+.02+i*rnd(.10,.19),.02,.12,.42);}else if(up&&!well&&g>.25){const o=this.spot(now,.9,x+rnd(-4,4),z+rnd(-5,5),3.4,.55*g,.25);for(let i=0;i<4;i++)this.puff(o,rnd(190,420),.9,now+.02+i*rnd(.09,.17),.02,.12,.42);}}
    // white pigeons, talking in their sleep
    if(up&&now>next.coo){next.coo=now+rnd(7,19);const [a,b]=rmAt(16.55,-10.75),h=this.hear(a,b,3);if(h.d<16)this.coo(this.spot(now,2,a,b,3,.55,.3),now+.05,1+Math.floor(rnd(0,3)));}
    // the shacks: boards, under feet that are yours
    if(up&&!well&&z<-11.7&&z>-46.4&&x<-12.4&&now>next.board){next.board=now+rnd(2.2,6.5);const o=this.spot(now,1.2,x+rnd(-1,1),z+rnd(-3,3),3,.42,.2),f=rnd(150,260),n=6+Math.floor(rnd(0,7));for(let i=0;i<n;i++)this.puff(o,f*(1+i*.02),13,now+.05+i*rnd(.03,.055),.004,.045,1.1*Math.sin(Math.PI*(i+1)/(n+1)));}
    {const h=this.hear(2.32,-32.9,2.4);if(now>next.voice){next.voice=now+rnd(4,9);if(h.d<17)next.voice+=this.talk(this.set,now+.1,Math.random()<.5?205:122,Math.floor(rnd(5,17)),.24);}}
    // a very old song: a phrase, a wait, another phrase
    {const h=this.hear(4,30.3,2.2);if(now>next.song){const lines=[[74,78,76,74,71,-1,69,71],[69,71,74,76,-1,74,71,-1],[78,81,78,76,74,-1,76,71],[74,71,69,66,-1,69,71,-1]],line=lines[Math.floor(Math.random()*lines.length)],b=.62;if(h.d<18)line.forEach((n,i)=>{if(n<0)return;const hz=440*2**((n-69)/12),t=now+.1+i*b,l=line[i+1]===-1?1.15:.6;this.tone(this.radio,'triangle',hz*.995,hz,t,l,.20,.05);this.tone(this.radio,'sawtooth',hz*1.004,hz*1.004,t,l,.028,.08);if(i%2===0)this.tone(this.radio,'triangle',hz/2,hz/2,t,.5,.08,.02);});next.song=now+line.length*b+rnd(1.2,4.5);}}
  }
  cue({kind,x,z}:CableCue){
    const at=this.ctx.currentTime+.02,far=kind==='gong'?13:kind==='answer'?40:kind==='depart'||kind==='arrive'||kind==='pylon'||kind==='plankdown'||kind==='plankup'?8:3.4,out=(length=3,wet=.35)=>this.spot(at,length,x,z,far,LOUD[kind]??1,wet);
    switch(kind){
      case 'gong':{const o=out(6,.7);for(const [d,v] of [[0,1],[.24,.8],[.62,.95],[.86,.7]] as const)this.ring(o,932,at+d,2.6,.17*v);return;}
      case 'bell':{const o=out(4,.3);for(const [d,v] of [[0,1],[.21,.75]] as const)this.ring(o,1480,at+d,1.7,.13*v);this.puff(o,900,2,at-.01,.002,.03,.3);return;}
      case 'depart':{const o=out(4);this.clank(o,at,.55,250);this.tone(o,'sine',64,50,at+.05,1.6,.55,.06);this.puff(o,1700,.8,at+.02,.03,.5,.14,900);this.tone(o,'sawtooth',61,97,at+.15,1.7,.05,.5);return;}
      case 'arrive':{const o=out(4);this.tone(o,'sine',78,52,at,.34,.9,.008);this.clank(o,at+.05,.40,190);this.puff(o,2400,.7,at+.35,.05,.8,.16,1100);return;}
      case 'pylon':{const o=out(3);for(const [d,v] of [[0,1],[.17,.8],[.52,.6],[.69,.5]] as const){this.tone(o,'sine',118,74,at+d,.16,.62*v,.003);this.puff(o,640,1.4,at+d,.002,.06,.55*v);}return;}
      case 'plankdown':case 'plankup':{const o=out(5),n=26,up=kind==='plankup';for(let i=0;i<n;i++){const t=at+i*.088*(1+(up?-.2:.2)*(i/n-.5));this.puff(o,rnd(1700,2500),4,t,.001,.020,.42);this.tone(o,'triangle',rnd(880,960),820,t,.045,.06,.001);if(i%3===0)this.puff(o,3900,3,t+.03,.001,.02,.16);}if(up){this.clank(o,at+2.45,.55,300);}else{this.clank(o,at+2.40,.95,170);this.puff(o,240,.9,at+2.40,.003,.22,.9,150);this.clank(o,at+2.66,.35,520);}return;}
      case 'dooropen':case 'doorshut':{const o=out(3,.2),shut=kind==='doorshut';this.puff(o,560,.9,at,.09,1.12,.34,shut?430:700);this.puff(o,1900,2.2,at+.06,.2,.95,.07);for(let i=0;i<7;i++)this.puff(o,300,2,at+.12+i*.145,.004,.05,.32,260,true);this.tone(o,'sine',142,84,at+1.16,.18,shut?.85:.42,.003);this.puff(o,900,1.2,at+1.16,.002,.05,shut?.7:.35);return;}
      case 'gateopen':case 'gateshut':{const o=out(3,.3);for(let i=0;i<15;i++)this.puff(o,rnd(1200,2600),3,at+i*.055,.001,.03,.34);this.puff(o,700,1,at,.05,.85,.18,900);this.clank(o,at+.88,.62,340);return;}
      case 'cord':{const o=out(1,.2);this.puff(o,2500,2,at,.001,.014,.8);this.puff(o,1450,2,at+.052,.001,.020,1.0);this.tone(o,'sine',880,520,at+.052,.03,.16,.001);this.tone(o,'sine',100,100,at+.09,.8,.06,.02);return;}
      case 'answer':{const notes=[74,78,81,83,86,90].sort(()=>Math.random()-.5).slice(0,5);notes.forEach((n,i)=>{const o=this.spot(at,7,-18,this.z+rnd(-22,14),40,.85,1.5),hz=440*2**((n-69)/12),t=at+i*rnd(.34,.62);this.tone(o,'sine',hz,hz,t,3.4,.060,.03);this.tone(o,'sine',hz*2.01,hz*2.01,t,1.5,.016,.02);this.tone(o,'triangle',hz*.5,hz*.5,t,2.4,.018,.06);});return;}
      case 'reel':{const o=out(4,.15);this.tone(o,'triangle',84,99,at,3.2,.14,.35);for(let i=0;i<58;i++){const t=at+.18+i*.051*(1+.6*Math.exp(-i*.35)),k=Math.min(1,i/6)*Math.min(1,(58-i)/14);this.puff(o,rnd(2500,2900),2.6,t,.001,.014,.30*k);this.puff(o,430,1.6,t+.024,.002,.020,.42*k);}this.tone(o,'sine',760,760,at+2.2,.5,.05,.002);return;}
      case 'coin':{const o=out(4,.25);for(const [d,f,v] of [[0,2480,1],[.11,2210,.7],[.19,2620,.5],[.42,1240,.9]] as const){this.tone(o,'sine',f,f*.995,at+d,.34,.11*v,.001);this.tone(o,'sine',f*1.62,f*1.61,at+d,.20,.05*v,.001);this.puff(o,f*1.4,3,at+d,.001,.012,.3*v);}this.clank(o,at+.60,.35,310);for(let i=0;i<14;i++)this.puff(o,i%2?1900:2300,5,at+.95+i*.155,.001,.014,.20*(1-i/16));return;}
      case 'coo':{const o=out(4,.3);this.coo(o,at,2);for(let i=0;i<9;i++)this.puff(o,rnd(380,620),1,at+2.0+i*.068,.012,.055,.55*Math.sin(Math.PI*(i+1)/10));return;}
      case 'tile':{const o=out(2,.2);for(const [d,v] of [[0,.5],[.07,.35],[.16,.6],[.52,1]] as const){this.puff(o,rnd(2300,3600),3.4,at+d,.001,.018,.42*v);this.puff(o,rnd(1000,1500),2.4,at+d,.001,.030,.40*v);this.tone(o,'triangle',760,610,at+d,.045,.14*v,.001);}return;}
      case 'pop':{const o=out(4,.2);this.puff(o,2600,2,at,.001,.018,.4);this.tone(o,'sine',520,120,at+.012,.07,.55,.002);this.puff(o,900,1,at+.012,.002,.05,.6);this.tone(o,'sine',3100,3080,at+.17,.10,.06,.001);this.tone(o,'sine',3350,3330,at+.27,.07,.04,.001);this.puff(o,5600,.5,at+.05,.05,1.9,.13,3600);for(let i=0;i<14;i++){const t=at+.35+i*rnd(.07,.12);this.tone(o,'sine',rnd(1500,3100),rnd(2200,3900),t,.025,.022,.002);}return;}
      case 'bird':{const o=out(3,.4);let t=at;for(let i=0;i<7;i++){const f=rnd(3000,3900),l=rnd(.05,.11);this.tone(o,'sine',f,f*rnd(1.12,1.38),t,l,.075,.006);if(i%3===2){for(let j=0;j<5;j++)this.tone(o,'sine',f*1.1,f*.98,t+l+j*.036,.03,.05,.004);t+=.19;}t+=l+rnd(.05,.16);}return;}
      case 'knock':{const o=out(2,.4);for(const d of [0,.20,.41]){this.puff(o,760,2,at+d,.002,.06,.8);this.tone(o,'triangle',164,118,at+d,.12,.45);this.puff(o,3300,5,at+d+.01,.001,.05,.15);}return;}
      case 'ticket':{const o=out(2,.15);this.clank(o,at,.35,360);this.tone(o,'sine',170,110,at+.16,.10,.6,.002);this.puff(o,3000,.8,at+.22,.04,.24,.30,2100);this.ring(o,2100,at+.52,.7,.045);return;}
      case 'water':{const o=out(4,.15);this.tone(o,'triangle',1500,1950,at,.12,.05,.02);this.puff(o,640,1.6,at+.15,.10,2.0,.50,1750);this.puff(o,2600,.8,at+.15,.15,2.0,.10);for(let i=0;i<20;i++)this.tone(o,'sine',rnd(420,700)+i*24,rnd(600,900)+i*30,at+.2+i*.085,.05,.09,.004);this.tone(o,'triangle',1900,1400,at+2.1,.10,.05,.01);return;}
      case 'scale':{const o=out(3,.2);for(let i=0;i<11;i++)this.puff(o,230+i*9,12,at+i*.045,.006,.05,1.1*Math.sin(Math.PI*(i+1)/12));this.clank(o,at+.55,.28,480);for(let i=0;i<9;i++)this.puff(o,2300,5,at+.62+i*.052*(1+i*.10),.001,.014,.32);this.ring(o,1760,at+1.42,1.1,.07);return;}
      case 'slap':{const o=out(3,.2);for(const d of [0,.30]){this.puff(o,340,1,at+d,.002,.09,1.1,220);this.tone(o,'sine',150,88,at+d,.14,.8,.002);}this.puff(o,3400,.5,at+.33,.02,1.1,.24);this.puff(o,1300,3,at+.9,.1,.6,.12,2200);return;}
      case 'phone':{const o=out(6,.05);this.puff(o,1500,1.6,at,.002,.05,.8);this.tone(o,'sine',450,450,at+.35,.8,.05,.02);this.puff(o,1500,.6,at+1.1,.2,3.6,.05);for(let i=0;i<5;i++)this.puff(o,480,1.5,at+1.4+i*.52,.004,.08,.22);const v=this.ctx.createGain(),b=this.ctx.createBiquadFilter();b.type='bandpass';b.frequency.value=1200;b.Q.value=.6;v.connect(b).connect(o);this.talk(v,at+2.6,212,6,.34);this.later(6,()=>{v.disconnect();b.disconnect();});this.puff(o,1100,1.4,at+4.9,.002,.05,.6);return;}
      case 'incense':{const o=out(3,.15);this.puff(o,4200,.7,at,.012,.16,.55,2900);this.puff(o,1900,.6,at+.12,.05,.75,.22,900);this.puff(o,5200,.7,at+.1,.1,1.0,.05);return;}
      case 'lid':{const o=out(4,.25);this.clank(o,at,.35,690);this.puff(o,900,.6,at+.08,.18,1.9,.42,520);this.puff(o,3300,.5,at+.08,.2,1.6,.12);for(let i=0;i<16;i++)this.tone(o,'sine',rnd(180,340),rnd(260,430),at+.15+i*.10,.07,.12,.008);this.clank(o,at+2.3,.42,640);return;}
      case 'radio':{const o=out(5,.1);this.puff(o,1900,.5,at,.12,3.0,.14);this.puff(o,1100,4,at+.2,.1,.5,.2,1900);this.talk(o,at+.7,128,12,.20);return;}
      case 'purr':{const o=out(3,.05);for(let i=0;i<46;i++)this.puff(o,98,1.5,at+i*.042,.012,.036,1.5*Math.sin(Math.PI*(i+1)/47),88,true);return;}
      case 'paper':{const o=out(1,.1);for(let i=0;i<4;i++)this.puff(o,rnd(2200,3900),.8,at+i*rnd(.05,.11),.012,.09,rnd(.2,.42));return;}
      case 'pebble':case 'plop':{const o=out(3,.8);this.puff(o,1400,1.4,at,.001,.03,.35);this.tone(o,'sine',310,640,at+1.55,.09,.35,.004);this.puff(o,900,.9,at+1.55,.005,.22,.25);return;}
    }
  }
  dispose(){for(const t of this.timers)clearTimeout(t);this.timers.clear();for(const l of this.loops)try{l.stop();}catch{/* already silent */}this.loops.length=0;this.hands.disconnect();this.outside.disconnect();this.outGain.disconnect();this.bus.disconnect();}
}
