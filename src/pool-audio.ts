import type {PoolAmbient,PoolCue} from './pool-play.ts';
import type {Place} from './pool-ground.ts';
import type {SuiteNoteEvent,SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';

// 《水的天花板》 · D flat major, seventy-five to the minute and in no hurry. Light on a ceiling has no melody,
// so the drops keep choosing new notes from the same chord, and now and then an electric piano answers.
export const poolMeta:SuiteSoundtrackMeta={
  id:'water-ceiling',title:'水的天花板',stepSeconds:.40,loopSteps:128,
  reverbSeconds:4.6,reverbSend:.46,delayBeats:3,delayFeedback:.34,delayEcho:.17,
  ambience:{mode:'surf',cutoff:260,q:.4,gain:.08}, // the hall brings its own water
};
type Lead=readonly [at:number,midi:number,length:number];
const PHRASES:readonly {bass:number;chord:readonly number[];lead:readonly Lead[]}[]=[
  {bass:37,chord:[56,60,63,65,72],lead:[[5,77,3],[9,75,2],[12,72,4]]},{bass:42,chord:[53,58,60,68,70],lead:[[2,73,2],[4,75,2],[7,80,6]]},
  {bass:46,chord:[56,60,61,65,72],lead:[[6,77,2],[8,75,2],[11,73,5]]},{bass:44,chord:[54,58,61,65,70],lead:[[3,70,3],[8,68,6]]},
  {bass:42,chord:[53,58,61,65,68],lead:[[2,77,2],[5,80,3],[9,82,5]]},{bass:41,chord:[56,60,63,68,72],lead:[[4,79,3],[8,75,2],[11,72,5]]},
  {bass:39,chord:[54,58,61,65,73],lead:[[3,77,2],[6,75,2],[9,73,2],[12,70,4]]},{bass:44,chord:[54,58,61,63,70],lead:[[2,72,3],[7,68,7]]},
];
export function poolStep(tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=poolMeta,step=((tick%loopSteps)+loopSteps)%loopSteps,k=Math.floor(step/16),beat=step%16,{bass,chord,lead}=PHRASES[k],notes:SuiteNoteEvent[]=[];
  if(beat===0)notes.push({voice:'bass',midi:bass,volume:.034,duration:stepSeconds*11,pan:0});
  // drops: never on the beat they were on a phrase ago
  const drop=[1,3,4,6,9,10,13,15].indexOf(beat);if(drop>=0&&(k*5+drop*3)%4!==1){const i=(k*2+drop*3)%5,high=(drop+k)%3===0?24:12;notes.push({voice:'droplet',midi:Math.min(88,chord[i]+high),volume:.0105+.0035*((drop+k)%3),duration:2.9,pan:-.55+((drop*7+k*3)%11)*.11,offset:.03*((drop*3+k)%4)});}
  const note=lead.find(([at])=>at===beat);if(note)notes.push({voice:'rhodes',midi:note[1],volume:note[1]>=78?.025:.031,duration:Math.max(1.6,note[2]*stepSeconds*1.5),pan:.08,offset:.022*((k+beat)%3)});
  if(beat===14&&k%2===1)notes.push({voice:'bell',midi:k===3?87:k===7?84:80,volume:.0075,duration:3.8,pan:k%4===1?-.4:.4});
  return {pad:beat===0?{notes:chord.slice(0,4),level:.0125,attack:2.2,hold:16*stepSeconds-2.0,release:3.2,cutoff:760}:undefined,notes};
}

const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
/** How much water there is to hear, and how much of a tunnel the place is. */
const SPACE:Readonly<Record<Place,readonly [lap:number,tube:number,open:number]>>={porch:[.12,0,0],deck:[.55,0,.10],steps:[.9,0,.08],pool:[1,0,.08],dip:[.8,0,.05],basin:[.8,.10,.05],beach:[.55,.06,.10],curb:[.7,.05,.06],mouth:[.65,.45,0],den:[.6,.8,0],bay:[.5,.9,.22],walk:[.45,1,.16],lantern:[.5,.65,.05],stairs:[.35,0,.08],balcony:[.2,0,.16],landing:[.25,0,1]};
/** The open door and the round room, x and z ahead. (Copied from the plan, so that the sound of all rooms does not have to load it; a test compares them.) */
export const DOOR=[7.4002,20.1575] as const,HUB=[-23.4490,92.0526] as const;

export class PoolAudio{
  private ctx:AudioContext;private root:GainNode;private bus:GainNode;private veil:BiquadFilterNode;private hands:GainNode;private echo:GainNode;private tube:GainNode;private below:GainNode;private white:AudioBuffer;private brown:AudioBuffer;private effects:AudioNode[]=[];
  private loops:{stop():void}[]=[];private last=-Infinity;private x=0;private z=0;private yaw=0;private under=0;private nextLap=[0,0];private nextSwell=0;private nextGull=12;private nextBubble=0;private nextFar=6;private tunnel=0;
  private readonly laps:GainNode[];private readonly air:GainNode;private readonly swell:GainNode[];private readonly slosh:GainNode;private readonly deep:GainNode;
  private readonly places:{x:number;z:number;ref:number;level:number;out:GainNode;pan:StereoPannerNode}[]=[];
  constructor(ctx:AudioContext,send:AudioNode){
    this.ctx=ctx;const now=ctx.currentTime,buffer=(brown:boolean)=>{const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0),n=d.length,f=Math.round(ctx.sampleRate*.06);let low=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;low=(low+w*.09)/1.03;d[i]=brown?low*2.4:w*.5;}for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k);}return b;};
    this.white=buffer(false);this.brown=buffer(true);
    this.root=ctx.createGain();this.root.gain.setValueAtTime(0,now);this.root.gain.linearRampToValueAtTime(5,now+1.8);this.root.connect(send);
    this.veil=ctx.createBiquadFilter();this.veil.type='lowpass';this.veil.frequency.value=16000;this.veil.Q.value=.4;this.bus=ctx.createGain();this.bus.connect(this.veil).connect(this.root);
    this.hands=ctx.createGain();this.hands.connect(this.bus);this.below=ctx.createGain();this.below.gain.value=0;this.below.connect(this.root);
    // a room of tiles and water: it keeps every sound for four seconds
    const hall=ctx.createConvolver(),L=Math.floor(ctx.sampleRate*4.2),ir=ctx.createBuffer(2,L,ctx.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let low=0;for(let i=0;i<L;i++){const t=i/ctx.sampleRate,k=Math.exp(-t*1.55)*Math.min(1,t/.018),damp=Math.exp(-t*1.1);low+=((Math.random()*2-1)-low)*(.10+.62*damp);d[i]=low*k*.42;}}
    hall.buffer=ir;this.echo=ctx.createGain();this.echo.gain.value=.5;this.hands.connect(this.echo).connect(hall).connect(this.bus);
    // and a walk where sounds go back and forth between the ends
    this.tube=ctx.createGain();this.tube.gain.value=0;const delay=ctx.createDelay(1),back=ctx.createGain(),dull=ctx.createBiquadFilter();delay.delayTime.value=.31;back.gain.value=.52;dull.type='lowpass';dull.frequency.value=1500;this.hands.connect(this.tube).connect(delay).connect(dull);dull.connect(back).connect(delay);dull.connect(this.bus);dull.connect(this.echo);
    this.effects.push(hall,delay,back,dull);
    this.laps=[this.loop(this.white,'bandpass',520,.9,this.hands),this.loop(this.white,'bandpass',940,1.1,this.hands)];this.air=this.loop(this.brown,'lowpass',190,.3,this.bus,.10);this.slosh=this.loop(this.white,'bandpass',640,.7,this.hands);
    this.deep=this.loop(this.brown,'lowpass',150,.6,this.below,.27);this.loop(this.white,'bandpass',310,1.4,this.below,.05);
    const place=(x:number,z:number,ref:number,level:number)=>{const out=ctx.createGain(),pan=ctx.createStereoPanner();out.gain.value=0;out.connect(pan).connect(this.bus);this.places.push({x,z,ref,level,out,pan});this.loops.push({stop(){out.disconnect();pan.disconnect();}});return out;};
    // where the upper basin runs over into the pool
    const spill=place(-1.9,-13.6,3.0,1),shake=ctx.createGain();shake.gain.value=.5;shake.connect(spill);for(const [hz,d] of [[7.3,.22],[11.9,.17]] as const){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=hz;g.gain.value=d;o.connect(g).connect(shake.gain);o.start(now);this.loops.push({stop(){o.stop();o.disconnect();g.disconnect();}});}
    this.loop(this.white,'bandpass',1850,1.2,shake,.17);this.loop(this.white,'bandpass',780,1.4,shake,.20);this.loops.push({stop(){shake.disconnect();}});
    // the sea comes in by the open door
    const sea=place(DOOR[0],-DOOR[1],4.6,.52);this.swell=[this.loop(this.brown,'lowpass',380,.4,sea),this.loop(this.white,'bandpass',820,.35,sea)];
    // the lantern holds a chord nobody plays
    const chord=place(HUB[0],-HUB[1],3.6,.12);for(const [hz,k,r] of [[138.6,.5,.07],[207.65,.36,.11],[277.2,.24,.053],[349.2,.13,.089],[415.3,.09,.13]] as const){const o=ctx.createOscillator(),g=ctx.createGain(),l=ctx.createOscillator(),d=ctx.createGain();o.frequency.value=hz;g.gain.value=k*.6;l.frequency.value=r;d.gain.value=k*.4;l.connect(d).connect(g.gain);o.connect(g).connect(chord);o.start(now);l.start(now);this.loops.push({stop(){o.stop();l.stop();for(const n of [o,g,l,d])n.disconnect();}});}
  }
  private loop(buffer:AudioBuffer,type:BiquadFilterType,hz:number,q:number,out:AudioNode,level=0){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=buffer;s.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=level;s.connect(f).connect(g).connect(out);s.start(this.ctx.currentTime,Math.random()*2);this.loops.push({stop(){s.stop();s.disconnect();f.disconnect();g.disconnect();}});return g;}
  private hear(x:number,z:number,ref:number){const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz),c=Math.cos(this.yaw),s=Math.sin(this.yaw),side=(dx*c-dz*s)/Math.max(d,1);return {gain:1/(1+(d/ref)**2),pan:Math.max(-.85,Math.min(.85,side*.85)),d};}
  private readonly timers=new Set<ReturnType<typeof setTimeout>>();
  private later(seconds:number,run:()=>void){const t=setTimeout(()=>{this.timers.delete(t);run();},seconds*1000);this.timers.add(t);}
  /** A short sound in one place; returns where to plug it in. */
  private spot(at:number,length:number,x?:number,z?:number,ref=4,loud=1,out:AudioNode=this.hands){const g=this.ctx.createGain(),p=this.ctx.createStereoPanner();if(x===undefined||z===undefined){g.gain.value=loud;p.pan.value=0;}else{const h=this.hear(x,z,ref);g.gain.value=h.gain*loud;p.pan.value=h.pan;}g.connect(p).connect(out);this.later(at-this.ctx.currentTime+length+.6,()=>{g.disconnect();p.disconnect();});return g;}
  private tone(out:AudioNode,type:OscillatorType,f0:number,f1:number,at:number,length:number,level:number,attack=.004){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,at+length*.7);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);o.connect(g).connect(out);o.onended=()=>{o.disconnect();g.disconnect();};o.start(at);o.stop(at+length+.03);}
  private puff(out:AudioNode,hz:number,q:number,at:number,attack:number,length:number,level:number,to=hz,brown=false){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=brown?this.brown:this.white;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,at);if(to!==hz)f.frequency.linearRampToValueAtTime(to,at+length);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);s.connect(f).connect(g).connect(out);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};s.start(at,Math.random()*2);s.stop(at+length+.04);}
  private bubbles(at:number,n:number,length:number,level:number,out:AudioNode=this.below){for(let i=0;i<n;i++){const t=at+length*(i/n)**1.3+rnd(0,.05),f=rnd(230,620)*(1+.5*i/n);this.tone(out,'sine',f,f*rnd(1.5,2.3),t,rnd(.05,.13),level*rnd(.4,1)*(1-.5*i/n),.008);}}
  private drop(out:AudioNode,at:number,level:number,pitch=1){const f=rnd(880,1500)*pitch;this.tone(out,'sine',f*.72,f*1.45,at,.075,level,.002);this.tone(out,'sine',f*1.9,f*2.6,at+.018,.05,level*.35,.002);this.puff(out,2600*pitch,1.4,at,.001,.02,level*.5);}
  update(x:number,y:number,z:number,yaw:number,state:PoolAmbient){
    const now=this.ctx.currentTime;if(!Number.isFinite(x+y+z+yaw)||now-this.last<.045)return;this.last=now;this.x=x;this.z=z;this.yaw=yaw;const [lap,tube,open]=SPACE[state.place],under=state.under;this.tunnel=tube;
    if(Math.abs(under-this.under)>.01){this.under=under;this.veil.frequency.cancelScheduledValues(now);this.veil.frequency.setTargetAtTime(16000*(1-under)**3+330,now,under>.9?.035:.16);this.below.gain.setTargetAtTime(under>.9?1:under*.35,now,under>.9?.05:.25);}
    this.echo.gain.setTargetAtTime(.46-.16*tube-.38*open,now,.5);this.tube.gain.setTargetAtTime(.62*tube,now,.5);this.air.gain.setTargetAtTime(.10+.06*tube,now,.6);
    // small waves against the edge: a quick hand, a slow one
    for(let i=0;i<2;i++)if(now>this.nextLap[i]){const a=rnd(.10,.26),b=rnd(.5,1.3)*(i?.7:1),g=this.laps[i].gain,v=lap*rnd(.10,.34)*(i?.55:1);this.nextLap[i]=now+a+b*rnd(.7,1.8);g.cancelScheduledValues(now);g.setTargetAtTime(v,now,a*.6);g.setTargetAtTime(v*.16,now+a,b*.55);}
    this.slosh.gain.setTargetAtTime(state.wade*(1-Math.min(1,under))*.42,now,.10);
    if(now>this.nextSwell){const rise=rnd(2.2,3.4),fall=rnd(4,6.5),v=rnd(.55,1);this.nextSwell=now+rise+fall*.8;for(const [i,g] of this.swell.entries()){const k=(i?.34:.62)*(1+1.4*open);g.gain.cancelScheduledValues(now);g.gain.setTargetAtTime(v*k,now,rise*.5);g.gain.setTargetAtTime(v*k*.28,now+rise,fall*.42);}}
    for(const s of this.places){const h=this.hear(s.x,s.z,s.ref),k=s.ref===4.6?Math.max(h.gain,open*.85):h.gain;s.out.gain.setTargetAtTime(k*s.level*(h.d>60?0:1),now,.25);s.pan.pan.setTargetAtTime(h.pan*(open>.9?.3:1),now,.10);}
    // a gull, a long way off, only where one could be
    if(now>this.nextGull){this.nextGull=now+rnd(17,44);if(open>.07&&under<.5){const a=rnd(0,6.28),g=this.spot(now,3,this.x+Math.cos(a)*9,this.z+Math.sin(a)*9,6,.16*Math.min(1,open*4)),n=1+Math.floor(rnd(1,4));for(let i=0;i<n;i++){const t=now+.05+i*rnd(.34,.44),f=rnd(1180,1400);this.tone(g,'triangle',f,f*.72,t,.34,.55,.05);this.tone(g,'sine',f*2.01,f*1.42,t,.26,.16,.05);}}}
    if(under>.9&&now>this.nextBubble){this.nextBubble=now+rnd(1.6,4.8);this.bubbles(now+.02,Math.floor(rnd(2,7)),rnd(.25,.7),.20);}
    // far down the walk, water falls into water
    if(tube>.3&&under<.5&&now>this.nextFar){this.nextFar=now+rnd(2.4,7);const a=rnd(-1,1);this.drop(this.spot(now,1.5,this.x+a*5,this.z-rnd(3,10),4,.6),now+.02,.5,rnd(.6,1));}
  }
  cue({kind,x,z,k=1}:PoolCue){
    const at=this.ctx.currentTime+.02,wet=this.tunnel;
    switch(kind){
      case 'jump':{const o=this.spot(at,3,undefined,undefined,4,1.1*k);this.puff(o,430,.7,at,.004,.34,3.4,190);this.puff(o,1500,.5,at+.01,.02,.55,1.5,700);this.puff(o,3600,.5,at+.05,.09,1.0,.62,2400);for(let i=0;i<9;i++)this.drop(o,at+.25+i*rnd(.05,.11),.22,rnd(.7,1.4));this.tone(o,'sine',150,52,at,.30,1.5);this.bubbles(at+.10,26,1.5,.55*Math.min(1.3,k));return;}
      case 'under':{const o=this.spot(at,2,undefined,undefined,4,1.3);this.tone(o,'sine',330,96,at,.24,.8,.01);this.puff(o,620,.8,at,.03,.36,1.2,260);this.bubbles(at+.05,14,1.0,.42);return;}
      case 'rise':{const o=this.spot(at,3,undefined,undefined,4,1.1);this.puff(o,760,.6,at,.04,.42,1.9,1500);this.puff(o,2900,.5,at+.03,.08,.75,.72,1900);for(let i=0;i<8;i++)this.drop(o,at+.32+i*rnd(.07,.15),.24*(1-i*.08),rnd(.8,1.3));return;}
      case 'climb':{const o=this.spot(at,4,undefined,undefined,4,1.1);this.puff(o,560,.7,at,.10,.55,1.7,1200);this.puff(o,2300,.5,at+.12,.12,.8,.55);for(let i=0;i<13;i++)this.drop(o,at+.55+i*rnd(.08,.17),.20*(1-i*.055),rnd(.9,1.5));return;}
      case 'wade':{const o=this.spot(at,1.2,undefined,undefined,4,k);this.puff(o,rnd(420,560),.8,at,.05,.30,.85,rnd(700,900));this.puff(o,rnd(1500,2100),.7,at+.05,.05,.26,.24);if(Math.random()<.5)this.drop(o,at+rnd(.18,.34),.12,rnd(.8,1.3));return;}
      case 'drip':{this.drop(this.spot(at,1.5,x,z,3.4+2*wet,1.05),at,.62);return;}
      case 'ball':{const o=this.spot(at,1,x,z,3,.9*k);this.tone(o,'sine',236,148,at,.11,1.0,.003);this.tone(o,'triangle',472,330,at,.06,.22,.002);this.puff(o,900,1.4,at,.002,.05,.6);this.puff(o,520,.8,at+.05,.06,.35,.5);return;}
      case 'clap':{const hit=(t:number,v:number,hz=1250,far=false)=>{const o=far?this.spot(t,2,this.x-3,this.z-16,9,v):this.spot(t,1,undefined,undefined,4,v);for(const d of [0,.006,.011])this.puff(o,hz*rnd(.9,1.1),1.1,t+d,.001,.045,1.7);this.puff(o,hz*.5,1,t,.001,.06,.8);};
        const n=k%4;hit(at,2.4);if(n===0){hit(at+.55,.9,900,true);hit(at+1.10,.36,700,true);}else if(n===1){hit(at+1.9,1,900,true);}else if(n===2){hit(at+.6,.9,950,true);hit(at+.92,.9,950,true);}else hit(at+4.6,1.5,1000,true);return;}
      case 'card':{const o=this.spot(at,1,undefined,undefined,4,2.4);for(let i=0;i<3;i++)this.puff(o,rnd(2200,3700),.8,at+i*rnd(.05,.10),.012,.085,rnd(.2,.4));return;}
      case 'towel':{const o=this.spot(at,1,undefined,undefined,4,2);this.puff(o,820,.6,at,.05,.26,.55,1300);this.puff(o,1700,.6,at+.12,.04,.22,.30);return;}
    }
  }
  dispose(){for(const t of this.timers)clearTimeout(t);this.timers.clear();const now=this.ctx.currentTime,{root,bus,veil,hands,echo,tube,below,loops,effects}=this;root.gain.cancelScheduledValues(now);root.gain.setTargetAtTime(0,now,.09);setTimeout(()=>{for(const l of loops)l.stop();for(const n of [root,bus,veil,hands,echo,tube,below,...effects])n.disconnect();},700);}
}
