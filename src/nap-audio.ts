import type {NapAmbient,NapCue} from './nap-play.ts';
import type {SuiteNoteEvent,SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';
import {TREES,nearestX,placeAt,wrapX} from './nap-plan.ts';

// 《两点十七分》 · F major, four slow beats. A piano that keeps nodding off: every phrase starts a
// little late, and twice in each round it forgets to play at all.
export const napMeta:SuiteSoundtrackMeta={
  id:'two-seventeen',title:'两点十七分',stepSeconds:60/52/2,loopSteps:128,
  reverbSeconds:3.4,reverbSend:.34,delayBeats:1.5,delayFeedback:.10,delayEcho:.05,
  ambience:{mode:'breeze',cutoff:520,q:.4,gain:.08}, // the town brings its own wind; the shared one stays in the background
};
type Lead=readonly [at:number,midi:number,length:number];
const BARS:readonly {chord:readonly number[];lead:readonly Lead[]}[]=[
  {chord:[41,57,60,64,67],lead:[[2,72,2],[4,69,2],[6,67,2]]},{chord:[41,55,60,64,69],lead:[[0,69,6]]},
  {chord:[38,57,60,64,65],lead:[[2,65,1],[3,67,1],[4,69,2],[6,72,2]]},{chord:[38,53,60,64,69],lead:[[0,76,3],[3,74,5]]},
  {chord:[34,53,57,60,62],lead:[[2,74,2],[4,77,2],[6,74,2]]},{chord:[36,55,57,60,64],lead:[[0,72,4],[5,69,3]]},
  {chord:[45,60,64,67,72],lead:[[1,67,2],[3,69,5]]},{chord:[],lead:[]},
  {chord:[43,58,62,65,69],lead:[[2,74,1],[3,72,1],[4,70,2],[6,69,2]]},{chord:[36,55,58,62,65],lead:[[0,67,5]]},
  {chord:[45,55,60,64,67],lead:[[2,72,2],[4,76,2],[6,79,2]]},{chord:[38,57,60,64,65],lead:[[0,77,3],[3,76,1],[4,74,4]]},
  {chord:[34,50,57,62,65],lead:[[2,74,2],[4,72,2],[6,69,2]]},{chord:[34,53,55,61,65],lead:[[0,68,4],[5,65,3]]},
  {chord:[41,55,57,60,67],lead:[[1,67,2],[3,69,5]]},{chord:[],lead:[]},
];
export function napStep(tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=napMeta,step=((tick%loopSteps)+loopSteps)%loopSteps,bar=Math.floor(step/8),beat=step%8,{chord,lead}=BARS[bar],notes:SuiteNoteEvent[]=[];
  if(chord.length){
    if(beat===0)notes.push({voice:'rhodes',midi:chord[0]+12,volume:.034,duration:stepSeconds*7,pan:-.10});
    const pluck=[0,0,1,3,0,2,4,0][beat];if(pluck&&(bar+beat)%5!==0)notes.push({voice:'harp',midi:chord[pluck],volume:.017+.004*(beat%3),duration:3.1,pan:-.30+pluck*.13,offset:.02*(beat%2)});
  }
  const note=lead.find(([at])=>at===beat);if(note)notes.push({voice:'piano',midi:note[1],volume:.21,duration:Math.max(2.4,note[2]*stepSeconds*1.3),pan:.10,offset:.028*((bar*3+beat)%3)});
  if(bar%8===7&&beat===4)notes.push({voice:'bell',midi:bar===7?84:79,volume:.0085,duration:3.4,pan:.28});
  return {pad:chord.length&&beat===0&&bar%2===0?{notes:chord.slice(1),level:.0052,attack:2.2,hold:16*stepSeconds-2.4,release:3.0,cutoff:480}:undefined,notes};
}

const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
/** Measured, not guessed: every short sound rendered on its own and brought within a few decibels of a footstep. */
const LOUD:Readonly<Record<string,number>>={shutter:1.4,film:4,print:2.5,coin:2,thump:.7,switch:4,lift:2.6,hang:2.6,asleep:4.2,dial:2.2,bite:3.2,purr:.6,radio:2,paper:3.2,tune:1.4};
/** Where somebody can be heard sleeping, if you stand close enough. */
const BREATH:readonly [number,number,number][]=[[-3.1,-29.0,1],[18.4,-3.0,.9],[-17.1,-20.7,1.15],[43.4,7.2,1.2],[-82.6,-49.4,1],[24.8,-3.9,.6],[74,-12.5,.8],[-28.6,-22.3,.7],[-7.35,-29.7,.8],[15.1,-28.4,1],[-75.4,-49.7,.5],[-21.3,-3.2,1.1]];

export class NapAudio{
  private ctx:AudioContext;private bus:GainNode;private outside:BiquadFilterNode;private outGain:GainNode;private hands:GainNode;private dream?:GainNode;private white:AudioBuffer;private brown:AudioBuffer;
  private loops:{stop():void}[]=[];private last=-Infinity;private gust=.4;private aim=.4;private nextGust=0;private x=0;private y=1.8;private z=4;private yaw=0;private px=0;private pz=0;private state?:NapAmbient;private nextBreath=0;private nextRing=0;private nextChirp=0;
  private readonly air:GainNode;private readonly leaves:GainNode;private readonly slosh:GainNode;
  private readonly insects:{level:GainNode;pan:StereoPannerNode;band:BiquadFilterNode;until:number;x:number;z:number}[]=[];
  private readonly places:{x:number;y:number;z:number;ref:number;level:number;out:GainNode;pan:StereoPannerNode;on:(s:NapAmbient)=>number}[]=[];
  constructor(ctx:AudioContext,send:AudioNode){
    this.ctx=ctx;const now=ctx.currentTime,buffer=(brown:boolean)=>{const b=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),d=b.getChannelData(0),n=d.length,f=Math.round(ctx.sampleRate*.06);let low=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;low=(low+w*.09)/1.03;d[i]=brown?low*2.4:w*.5;}for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k);}return b;};
    this.white=buffer(false);this.brown=buffer(true);
    this.bus=ctx.createGain();this.bus.gain.setValueAtTime(0,now);this.bus.gain.linearRampToValueAtTime(5,now+1.6);this.bus.connect(send);
    this.outside=ctx.createBiquadFilter();this.outside.type='lowpass';this.outside.frequency.value=7000;this.outside.Q.value=.3;this.outGain=ctx.createGain();this.outside.connect(this.outGain).connect(this.bus);
    this.hands=ctx.createGain();this.hands.connect(this.bus);
    this.air=this.loop(this.brown,'lowpass',300,.4,this.outside);this.leaves=this.loop(this.white,'bandpass',2500,.45,this.outside);this.slosh=this.loop(this.white,'bandpass',760,.7,this.bus);
    // cicadas: three of them, a long way up, each with something else on its mind
    for(let i=0;i<3;i++){const s=ctx.createBufferSource(),band=ctx.createBiquadFilter(),second=ctx.createBiquadFilter(),am=ctx.createGain(),beat=ctx.createOscillator(),depth=ctx.createGain(),soft=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner();
      s.buffer=this.white;s.loop=true;s.playbackRate.value=.93+i*.07;band.type=second.type='bandpass';band.frequency.value=3650+i*390;band.Q.value=9;second.frequency.value=3650+i*390;second.Q.value=2.2;soft.type='lowpass';soft.frequency.value=5200;am.gain.value=.62;beat.frequency.value=47+i*13;beat.type='sine';depth.gain.value=.34;level.gain.value=0;
      beat.connect(depth).connect(am.gain);s.connect(band).connect(second).connect(am).connect(soft).connect(level).connect(pan).connect(this.outside);s.start(now,i*.7);beat.start(now);
      this.loops.push({stop(){s.stop();beat.stop();for(const n of [s,band,second,am,beat,depth,soft,level,pan])n.disconnect();}});this.insects.push({level,pan,band,until:now+rnd(.5,2)+i*4.5,x:0,z:-4});}
    const place=(x:number,y:number,z:number,ref:number,level:number,on:(s:NapAmbient)=>number)=>{const out=ctx.createGain(),pan=ctx.createStereoPanner();out.gain.value=0;out.connect(pan).connect(this.bus);this.places.push({x,y,z,ref,level,out,pan,on});this.loops.push({stop(){out.disconnect();pan.disconnect();}});return out;};
    const calm=(s:NapAmbient)=>1-.9*s.asleep;
    // the freezer holds a low B flat, near enough
    const cold=place(-4.2,1,-28,2.6,.11,calm);this.hum(58.3,.55,'sine',cold);this.hum(116.6,.30,'triangle',cold);this.hum(233.4,.045,'triangle',cold);
    for(const [i,x,z] of [[0,-1,-27.45],[1,15,-26.9]] as const){const out=place(x,1.3,z,1.5,2.0,s=>(s.fans[i]?1:0)*calm(s)),wobble=ctx.createGain(),lfo=ctx.createOscillator(),d=ctx.createGain();wobble.gain.value=.72;lfo.frequency.value=5.3+i*.4;d.gain.value=.17;lfo.connect(d).connect(wobble.gain);lfo.start(now);wobble.connect(out);this.loops.push({stop(){lfo.stop();for(const n of [lfo,d,wobble])n.disconnect();}});this.loop(this.white,'lowpass',540,.5,wobble,.5);}
    // forty televisions, one test tone, turned down as far as it goes
    const tv=place(11.8,1.4,-30.6,2.4,.044,calm);this.hum(1000,.55,'sine',tv);this.loop(this.white,'highpass',5200,.4,tv,.10);
    const pool=place(29,.2,-46,11,1.1,calm);this.loop(this.white,'bandpass',620,.8,pool,.55);
    const tap=place(-85,.4,-47.4,2,3.6,calm);this.loop(this.white,'bandpass',1900,3,tap,.05);
  }
  private loop(buffer:AudioBuffer,type:BiquadFilterType,hz:number,q:number,out:AudioNode,level=0){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=buffer;s.loop=true;f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=level;s.connect(f).connect(g).connect(out);s.start(this.ctx.currentTime,Math.random()*2);this.loops.push({stop(){s.stop();s.disconnect();f.disconnect();g.disconnect();}});return g;}
  private hum(hz:number,level:number,type:OscillatorType,out:AudioNode){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.value=level;o.connect(g).connect(out);o.start();this.loops.push({stop(){o.stop();o.disconnect();g.disconnect();}});}
  private hear(x:number,z:number,ref:number){const dx=nearestX(x,this.x)-this.x,dz=z-this.z,d=Math.hypot(dx,dz),c=Math.cos(this.yaw),s=Math.sin(this.yaw),side=(dx*c-dz*s)/Math.max(d,1);return {gain:1/(1+(d/ref)**2),pan:Math.max(-.85,Math.min(.85,side*.85)),d};}
  /** A short sound in one place; returns where to plug it in. */
  private spot(at:number,length:number,x?:number,z?:number,ref=4,out:AudioNode=this.hands,loud=1){const g=this.ctx.createGain(),p=this.ctx.createStereoPanner();if(x===undefined||z===undefined){g.gain.value=loud;p.pan.value=0;}else{const h=this.hear(x,z,ref);g.gain.value=h.gain*loud;p.pan.value=h.pan;}g.connect(p).connect(out);this.later(at-this.ctx.currentTime+length+.6,()=>{g.disconnect();p.disconnect();});return g;}
  /** Tidying up once a sound is over. */
  private readonly timers=new Set<ReturnType<typeof setTimeout>>();
  private later(seconds:number,run:()=>void){const t=setTimeout(()=>{this.timers.delete(t);run();},seconds*1000);this.timers.add(t);}
  private tone(out:AudioNode,type:OscillatorType,f0:number,f1:number,at:number,length:number,level:number,attack=.004){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(f0,at);if(f1!==f0)o.frequency.exponentialRampToValueAtTime(f1,at+length*.7);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);o.connect(g).connect(out);o.onended=()=>{o.disconnect();g.disconnect();};o.start(at);o.stop(at+length+.03);}
  private puff(out:AudioNode,hz:number,q:number,at:number,attack:number,length:number,level:number,to=hz,brown=false){const s=this.ctx.createBufferSource(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();s.buffer=brown?this.brown:this.white;s.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,at);if(to!==hz)f.frequency.linearRampToValueAtTime(to,at+length);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);g.gain.exponentialRampToValueAtTime(.0001,at+length);s.connect(f).connect(g).connect(out);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};s.start(at,Math.random()*2);s.stop(at+length+.04);}
  update(x:number,y:number,z:number,yaw:number,state:NapAmbient){
    const now=this.ctx.currentTime;if(!Number.isFinite(x+y+z+yaw)||now-this.last<.045)return;const dt=Math.min(.2,now-this.last);this.last=now;const speed=Math.min(4,Math.hypot(nearestX(x,this.px)-this.px,z-this.pz)/Math.max(dt,.02));this.px=x;this.pz=z;this.x=wrapX(x);this.y=y;this.z=z;this.yaw=yaw;this.state=state;
    const p=placeAt(x,y,z),indoors=p==='photo'||p==='cold'||p==='repair'||p==='passage'?1:p==='market'?.6:0,awake=1-state.asleep,quiet=1-state.hush;
    this.outside.frequency.setTargetAtTime((indoors?1500+2600*(1-indoors):7200)*(1-.6*state.asleep),now,.5);this.outGain.gain.setTargetAtTime((1-.55*indoors)*(.12+.88*awake),now,.6);
    if(now>this.nextGust){this.nextGust=now+rnd(2.5,7);this.aim=rnd(.12,1)**1.6;}this.gust+=(this.aim-this.gust)*Math.min(1,dt*.55);
    const shade=TREES.reduce((m,t)=>Math.max(m,1-Math.hypot(nearestX(t.x,x)-x,t.z-z)/16),0);this.air.gain.setTargetAtTime((.024+.046*this.gust)*(.35+.65*quiet),now,.4);this.leaves.gain.setTargetAtTime((.030+.25*this.gust*this.gust)*(.25+.9*Math.max(0,shade))*(.2+.8*quiet),now,.35);
    this.slosh.gain.setTargetAtTime(state.wade*Math.min(1,speed/2.4)*.5,now,.12);
    for(const [i,c] of this.insects.entries()){if(now>c.until-.1){ // one long breath of song, then a silence of its own length
        const near=TREES.map(t=>({t,d:Math.hypot(nearestX(t.x,x)-x,t.z-z)})).sort((a,b)=>a.d-b.d),q=near[Math.min(near.length-1,Math.floor(rnd(0,5))+i)].t;c.x=q.x;c.z=q.z;const rise=rnd(2.4,4.2),hold=rnd(2.5,7.5),fall=rnd(2.6,4.6),rest=rnd(5,17)*(1+2*state.hush),k=rnd(.65,1),L=c.level.gain,h=this.hear(c.x,c.z,15);
        L.cancelScheduledValues(now);L.setTargetAtTime(0,now,.1);const v=.90*k*h.gain*quiet;L.setValueAtTime(.0001,now+.3);L.linearRampToValueAtTime(v*.35,now+.3+rise*.6);L.linearRampToValueAtTime(v,now+.3+rise);const n=Math.max(1,Math.round(hold/1.7));for(let j=1;j<=n;j++)L.linearRampToValueAtTime(v*rnd(.62,1),now+.3+rise+hold*j/n);L.linearRampToValueAtTime(v*.25,now+.3+rise+hold+fall*.5);L.linearRampToValueAtTime(0,now+.3+rise+hold+fall);
        c.band.frequency.setValueAtTime(c.band.frequency.value,now);c.band.frequency.linearRampToValueAtTime(rnd(3500,4600),now+rise);c.until=now+rise+hold+fall+rest;}
      c.pan.pan.setTargetAtTime(this.hear(c.x,c.z,15).pan,now,.12);}
    for(const s of this.places){const h=this.hear(s.x,s.z,s.ref);s.out.gain.setTargetAtTime(h.gain*s.level*s.on(state)*(h.d>45?0:1),now,.25);s.pan.pan.setTargetAtTime(h.pan,now,.10);}
    if(now>this.nextBreath&&awake>.5){let best:{x:number;z:number;d:number;k:number}|undefined;for(const [a,b,k] of BREATH){const d=Math.hypot(nearestX(a,x)-x,b-z);if(d<6.5&&(!best||d<best.d))best={x:a,z:b,d,k};}
      if(best){const g=this.spot(now,3.4,best.x,best.z,2.2,this.bus),k=best.k;this.puff(g,520,1.6,now+.05,.75,1.25,.90*k,640);this.puff(g,330,1.5,now+1.5,.5,1.7,1.05*k,250);if(k>1)for(let i=0;i<9;i++)this.puff(g,190,2.4,now+.35+i*.085,.02,.075,.72*k,170,true);this.nextBreath=now+rnd(3.6,4.7);}else this.nextBreath=now+.6;}
    if(state.ringing&&now>this.nextRing){this.nextRing=now+4.6;const g=this.spot(now,1.6,12.6,-20.6,13,this.outside);for(let i=0;i<22;i++)this.tone(g,'triangle',i%2?1180:1420,i%2?1180:1420,now+.03+i*.052,.085,.50,.006);}
    if(!state.ringing)this.nextRing=Math.max(this.nextRing,now+.6);
    if(now>this.nextChirp){this.nextChirp=now+rnd(7,19);if(!indoors&&awake>.6&&quiet>.4){const close=TREES.filter(q=>Math.abs(nearestX(q.x,x)-x)<16),t=close[Math.floor(Math.random()*close.length)];if(t){const g=this.spot(now,1.6,t.x,t.z,8,this.outside),n=2+Math.floor(Math.random()*3);for(let i=0;i<n;i++)this.tone(g,'sine',rnd(3300,3900),rnd(2700,3100),now+.05+i*rnd(.16,.24),.075,.30,.012);}}}
  }
  cue({kind,x,z}:NapCue){
    const at=this.ctx.currentTime+.02,far=kind==='tune'?9:kind==='bell'?7:3.2,out=()=>this.spot(at,kind==='tune'?26:3,x,z,far,this.hands,LOUD[kind]??1);
    switch(kind){
      case 'shutter':{const o=out();this.puff(o,2300,1.2,at,.002,.035,1.3);this.puff(o,1500,1.4,at+.048,.002,.045,1.0);this.tone(o,'sine',210,120,at,.05,.35);return;}
      case 'film':{const o=out();for(let i=0;i<26;i++)this.puff(o,900+(i%3)*160,3,at+i*.034,.003,.030,.34);this.tone(o,'sawtooth',146,171,at,.9,.045,.05);return;}
      case 'print':{const o=out();this.cue({kind:'film'});this.puff(o,2100,.8,at+.75,.05,.26,.42,1500);return;}
      case 'take':{const o=out();this.puff(o,1300,1,at,.004,.05,.5);this.tone(o,'sine',240,150,at,.06,.35);return;}
      case 'put':{const o=out();this.tone(o,'sine',190,110,at,.09,.6);this.puff(o,900,1,at,.003,.04,.4);return;}
      case 'coin':{const o=out();for(const [d,k] of [[0,1],[.13,.55],[.21,.35],[.27,.2]]){this.tone(o,'sine',3150,3150,at+d,.32,.11*k);this.tone(o,'sine',4870,4870,at+d,.20,.07*k);}return;}
      case 'tune':{const o=out(),beat=.36,song=[60,60,67,67,69,69,67,0,65,65,64,64,62,62,60,0,67,67,65,65,64,64,62,0,67,67,65,65,64,64,62,0,60,60,67,67,69,69,67,0,65,65,64,64,62,62,60];song.forEach((n,i)=>{if(!n)return;const t=at+i*beat,long=song[i+1]===0||i===song.length-1,hz=440*2**((n+12-69)/12);this.tone(o,'square',hz,hz,t,long?.75:.34,.050,.006);this.tone(o,'triangle',hz*2.004,hz*2.004,t,.22,.055,.004);if(i%2===0)this.tone(o,'triangle',hz/4,hz/4,t,.30,.10,.008);});return;}
      case 'bell':{const o=out();for(let i=0;i<9;i++){const t=at+i*.062+(i>4?.16:0),k=(i>4?.7:1)*(.7+.3*Math.random());for(const [f,v,d] of [[2380,.10,.55],[3170,.055,.42],[4790,.03,.26]])this.tone(o,'sine',f,f,t,d,v*k,.002);}return;}
      case 'thump':{const o=out();for(const d of [0,.27]){this.tone(o,'sine',168,92,at+d,.20,.95,.003);this.puff(o,420,1.2,at+d,.002,.05,.5);}return;}
      case 'slap':{const o=out();this.puff(o,520,.8,at,.002,.09,1.5,300);this.tone(o,'sine',150,90,at,.12,.7);this.puff(o,3600,.6,at+.05,.02,.7,.30);return;}
      case 'knock':{const o=out();for(const d of [0,.19,.38]){this.puff(o,700,2,at+d,.002,.07,.9);this.tone(o,'triangle',130,96,at+d,.14,.5);}return;}
      case 'click':{const o=out();this.tone(o,'sine',1250,840,at,.045,.42,.001);this.puff(o,1900,2,at,.001,.025,.55);return;}
      case 'switch':{const o=out();this.puff(o,2600,2,at,.001,.018,.9);this.puff(o,1500,2,at+.03,.001,.02,.6);return;}
      case 'lift':{const o=out();this.puff(o,1700,1.6,at,.002,.04,.8);this.tone(o,'sine',900,620,at+.03,.08,.10);return;}
      case 'hang':{const o=out();this.puff(o,1200,1.4,at,.002,.06,.9);this.tone(o,'sine',2100,2100,at+.02,.22,.04);return;}
      case 'asleep':{const o=out();for(let i=0;i<3;i++){this.puff(o,900,1.1,at+i*2.05,.55,.95,.17,1200);this.puff(o,620,1.1,at+i*2.05+1.02,.4,1.0,.20,480);}this.puff(o,2600,.7,at,.2,6.2,.022);return;}
      case 'dial':{const o=out();for(let i=0;i<3;i++)this.tone(o,'sine',450,450,at+i*.70,.35,.085,.012);return;}
      case 'lid':{const o=out();this.puff(o,680,.7,at,.10,.42,.75,1100);this.tone(o,'sine',120,84,at+.40,.12,.5);this.puff(o,4200,.5,at+.42,.15,.9,.07);return;}
      case 'bite':{const o=out();for(let i=0;i<5;i++)this.puff(o,rnd(1500,3400),1.8,at+i*rnd(.022,.046),.002,.03,rnd(.35,.75));return;}
      case 'purr':{const o=out();for(let i=0;i<46;i++){const k=Math.sin(Math.PI*(i+1)/47);this.puff(o,98,1.5,at+i*.042,.012,.036,1.5*k,88,true);}return;}
      case 'radio':{const o=out();this.puff(o,1900,.5,at,.12,3.4,.16);this.puff(o,1100,4,at+.3,.1,.5,.2,1900);[72,69,67,69].forEach((n,i)=>{const hz=440*2**((n-69)/12);this.tone(o,'triangle',hz,hz,at+.9+i*.42,.52,.10,.03);});return;}
      case 'paper':{const o=out();for(let i=0;i<4;i++)this.puff(o,rnd(2200,3900),.8,at+i*rnd(.05,.11),.012,.09,rnd(.2,.42));return;}
      case 'wake':this.wake(at);return;
      case 'rouse':{const d=this.dream;if(d){d.gain.cancelScheduledValues(at);d.gain.setTargetAtTime(0,at,.55);this.later(5,()=>d.disconnect());this.dream=undefined;}return;}
    }
  }
  /** Half past two, heard with the eyes shut: shutters, bells, voices without words, somebody with a fan. */
  private wake(t:number){
    const ctx=this.ctx,dream=this.dream=ctx.createGain(),soft=ctx.createBiquadFilter();soft.type='lowpass';soft.frequency.setValueAtTime(900,t);soft.frequency.linearRampToValueAtTime(2300,t+9);soft.frequency.setValueAtTime(2300,t+31);soft.frequency.linearRampToValueAtTime(700,t+38);dream.gain.setValueAtTime(0,t);dream.gain.linearRampToValueAtTime(2.7,t+2.5);dream.gain.setValueAtTime(2.7,t+31);dream.gain.linearRampToValueAtTime(0,t+39);soft.connect(dream).connect(this.bus);
    const side=(pan:number,level:number)=>{const g=ctx.createGain(),p=ctx.createStereoPanner();g.gain.value=level;p.pan.value=pan;g.connect(p).connect(soft);this.later(46,()=>{g.disconnect();p.disconnect();});return g;};
    for(const [d,p,k] of [[1.2,-.5,.8],[3.1,.6,.6],[4.4,-.1,1],[6.8,.75,.5],[9.2,-.7,.7],[12.5,.3,.5]]){const o=side(p,k*.8);for(let i=0;i<26;i++)this.puff(o,760+i*22,1.4,t+d+i*.055*(1+.3*Math.sin(i)),.004,.06,.50*(.6+.4*Math.random()));this.puff(o,320,1,t+d+1.55,.004,.16,.9);}
    // people: pitch, two formants, no words
    const talk=(d:number,p:number,k:number,hz:number,n:number)=>{const o=side(p,k),a=ctx.createBiquadFilter(),b=ctx.createBiquadFilter(),g=ctx.createGain(),s=ctx.createOscillator(),mix=ctx.createGain();a.type=b.type='bandpass';a.Q.value=5;b.Q.value=7;s.type='sawtooth';g.gain.value=0;mix.gain.value=1;s.connect(g);g.connect(a).connect(mix);g.connect(b).connect(mix);mix.connect(o);let q=t+d;s.start(q);
      for(let i=0;i<n;i++){const l=rnd(.10,.21),f=hz*rnd(.88,1.22);s.frequency.setTargetAtTime(f,q,.03);s.frequency.setTargetAtTime(f*rnd(.86,1.08),q+l*.5,.04);a.frequency.setTargetAtTime(rnd(320,780),q,.03);b.frequency.setTargetAtTime(rnd(1000,2000),q,.03);g.gain.setTargetAtTime(rnd(.20,.40),q,.022);g.gain.setTargetAtTime(0,q+l,.03);q+=l+rnd(.03,.09)+(Math.random()<.16?rnd(.25,.6):0);}
      s.stop(q+.3);s.onended=()=>{for(const m of [s,a,b,g,mix])m.disconnect();};};
    talk(4.5,-.6,.30,205,14);talk(7.4,-.45,.28,128,11);talk(10.2,.5,.26,232,16);talk(12.6,.62,.28,140,9);talk(16.0,-.2,.30,262,6);talk(16.9,-.25,.32,250,5);talk(20.6,.35,.36,214,7);talk(22.6,.28,.30,118,8);talk(25.5,-.7,.18,196,18);talk(27.5,.12,.30,222,9);
    const wheel=(d:number,p:number)=>{const o=side(p,.5);for(let i=0;i<7;i++)for(const [f,v] of [[2380,.07],[3170,.04]])this.tone(o,'sine',f,f,t+d+i*.066,.45,v,.002);};wheel(6.1,.7);wheel(14.4,-.6);wheel(23.8,.45);
    {const o=side(-.35,.7);for(let i=0;i<7;i++)this.puff(o,2100,.7,t+12.2+i*.92,.22,.55,.20,1300);}
    {const o=side(.55,.7);for(const d of [17.6,17.95,18.9,19.25,25.0,25.35])this.puff(o,1250,3,t+d,.002,.06,.95);}
    // slippers come close, stop, and somebody waves a palm leaf for a while
    {const o=side(.1,.9);for(let i=0;i<6;i++){this.puff(o,430,1,t+20.0+i*.56,.02,.14,.24+.05*i);this.puff(o,1700,1,t+20.05+i*.56,.02,.10,.05+.015*i);}}
    {const o=side(.0,1);for(let i=0;i<9;i++)this.puff(o,i%2?380:460,.6,t+24.2+i*1.36,.42,1.15,.42,i%2?250:300);}
  }
  dispose(){for(const t of this.timers)clearTimeout(t);this.timers.clear();const now=this.ctx.currentTime,{bus,loops,hands,outside,outGain,dream}=this;bus.gain.cancelScheduledValues(now);bus.gain.setTargetAtTime(0,now,.09);setTimeout(()=>{for(const l of loops)l.stop();for(const n of [bus,hands,outside,outGain,dream])n?.disconnect();},700);}
}
