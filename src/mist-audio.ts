import type {SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';

/** 雾城回响 · a distant repeated two-note call, with most of each bar left to the city. */
export const mistMeta:SuiteSoundtrackMeta={
  id:'six-nineteen',title:'六点十九分的汽笛',stepSeconds:.695,loopSteps:128,
  reverbSeconds:6.4,reverbSend:.53,delayBeats:3,delayFeedback:.28,delayEcho:.14,
  ambience:{mode:'breeze',cutoff:262,q:.66,gain:.59},
};
const score=[
  [[38,45,52,53],[69,64,62]],
  [[36,43,50,55],[62,60,55]],
  [[41,48,52,57],[64,67,69]],
  [[40,47,50,55],[62,59,55]],
  [[38,45,50,53],[57,64,65]],
  [[43,50,53,58],[69,65,62]],
  [[41,48,53,55],[60,62,57]],
  [[38,45,52,57],[57,52,50]],
] as const;
export function mistStep(tick:number):SuiteStepResult{
  const t=((tick%128)+128)%128,bar=Math.floor(t/16),beat=t%16;
  const [chord,melody]=score[bar],i=(bar%2?[2,7,10]:[3,5,11]).indexOf(beat);
  return {
    pad:beat===0?{notes:chord,level:.0092,attack:3.7,hold:5.85,release:6.4,cutoff:312}:undefined,
    notes:i===-1?[]:[{voice:i===1&&bar%2===0?'bell':'rhodes',midi:melody[i],
      volume:i===1?.009:.016,duration:i===2?5.6:3.8,pan:i===0?-.27:i===1?.32:.14}],
  };
}
export type MistAmbient={cars:readonly {x:number;s:number;v:number}[];call:number;horn:number;haze:number};

/** All sound is local synthesis. No sound from the screen recording is shipped.
 * Listener space follows the person, even when the lens is seven metres behind. */
export class MistAudio{
  private ctx:AudioContext;
  private out:GainNode;
  private voices=new Set<AudioScheduledSourceNode>();
  private path:AudioNode[]=[];
  private spray:GainNode;
  private sprayPan:StereoPannerNode;
  private machinery:GainNode;
  private tyres:GainNode;
  private engine:OscillatorNode;
  private throb:GainNode;
  private passing:StereoPannerNode;
  private tick=-1;
  private previousCall=0;
  private previousHorn=0;
  private nextCall:number;
  private steps=0;
  private lastX=0;
  private lastZ=0;
  private rain:AudioBuffer;
  constructor(ctx:AudioContext,destination:AudioNode){
    this.ctx=ctx;
    this.out=ctx.createGain();this.out.gain.value=.88;this.out.connect(destination);
    this.path.push(this.out);
    this.nextCall=ctx.currentTime+9.2;
    const buffer=this.rain=ctx.createBuffer(1,ctx.sampleRate*6,ctx.sampleRate),a=buffer.getChannelData(0);
    let random=691423;
    for(let i=0;i<a.length;i++){
      random=(1664525*random+1013904223)>>>0;
      a[i]=(random/2147483648-1)*Math.min(1,i/256,(a.length-1-i)/256);
    }
    const bed=(frequency:number,q:number,volume:number,offset:number)=>{
      const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain(),pan=ctx.createStereoPanner();
      source.buffer=buffer;source.loop=true;
      filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=q;
      amp.gain.value=volume;
      source.connect(filter).connect(amp).connect(pan).connect(this.out);
      this.path.push(filter,amp,pan);this.voices.add(source);source.start(0,offset);
      return {amp,pan};
    };
    const steam=bed(1410,.72,.014,.4),rubber=bed(791,.92,0,2.7);
    this.spray=steam.amp;this.sprayPan=steam.pan;
    this.tyres=rubber.amp;this.passing=rubber.pan;
    this.machinery=bed(94,3.2,.23,1.54).amp;
    const patter=bed(5030,.6,.009,3.4);
    patter.pan.pan.value=-.48;
    this.throb=ctx.createGain();this.throb.gain.value=0;
    this.engine=ctx.createOscillator();this.engine.type='triangle';this.engine.frequency.value=56;
    this.engine.connect(this.throb).connect(this.passing);
    this.path.push(this.throb);this.voices.add(this.engine);this.engine.start();
    for(const [hz,amplitude,pan] of [[49.31,.022,-.25],[73.78,.009,.32],[98.83,.005,-.2],[147.47,.0023,.45]]){
      const osc=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
      osc.frequency.value=hz;g.gain.value=amplitude;p.pan.value=pan;
      osc.connect(g).connect(p).connect(this.out);
      this.path.push(g,p);this.voices.add(osc);osc.start();
    }
  }
  private release(src:AudioScheduledSourceNode,tail:AudioNode[],at:number){
    this.voices.add(src);
    src.onended=()=>{this.voices.delete(src);src.disconnect();tail.forEach(n=>n.disconnect());};
    src.stop(at);
  }
  private sound(hz:number,pan:number,level:number,at:number,attack:number,span:number,release:number,glide=0){
    const ctx=this.ctx,osc=ctx.createOscillator(),g=ctx.createGain(),p=ctx.createStereoPanner();
    osc.frequency.setValueAtTime(hz*.985,at);osc.frequency.linearRampToValueAtTime(hz,at+attack);
    osc.frequency.linearRampToValueAtTime(hz+glide,at+attack+span+release);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+attack);
    g.gain.linearRampToValueAtTime(level*.81,at+attack+span);
    g.gain.exponentialRampToValueAtTime(.00001,at+attack+span+release);
    p.pan.value=pan;osc.connect(g).connect(p).connect(this.out);
    osc.start(at);this.release(osc,[g,p],at+attack+span+release+.04);
  }
  private whistle(t:number,pan:number,level:number,len:number,filtered=false){
    for(const [harmonic,gain] of [[1,.70],[1.505,.48],[2,.24],[2.009,.13],[3.01,.074],[4.98,.03]]){
      const hz=(filtered?171.4:98.05)*harmonic;
      this.sound(hz,pan,level*gain,t,.34,len,2.72,-harmonic*1.29);
      this.sound(hz*.998,-pan*.57,level*.22*gain,t+.38,.42,len,3.5,-harmonic*.8);
    }
  }
  private sprinkle(t:number,pan:number,intensity:number){
    const ctx=this.ctx,noise=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain(),p=ctx.createStereoPanner();
    noise.buffer=this.rain;noise.playbackRate.value=.91+.13*Math.sin(t*17.1);
    f.type='bandpass';f.frequency.value=1860+590*Math.sin(t*3.71);f.Q.value=1.42;
    p.pan.value=pan;g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(intensity,t+.016);
    g.gain.exponentialRampToValueAtTime(.00001,t+.215);
    noise.connect(f).connect(g).connect(p).connect(this.out);
    noise.start(t,t%4);this.release(noise,[f,g,p],t+.24);
  }
  update(x:number,z:number,yaw:number,data:MistAmbient){
    const t=this.ctx.currentTime;
    if(this.previousCall!==data.call){
      this.previousCall=data.call;
      for(const delay of [.01,.17]){
        this.sound(747,.32,.016,t+delay,.005,.062,.12);
        this.sound(951,.32,.009,t+delay,.005,.05,.10);
      }
      this.whistle(t+.62,-.16,.034,.98,true);
      this.whistle(t+2.19,.59,.017,1.27);
    }
    if(this.previousHorn!==data.horn){
      this.previousHorn=data.horn;
      this.whistle(t+.08,-.26,.149,1.44);
      this.whistle(t+2.19,.77,.082,1.14);
      this.nextCall=t+34;
    }
    if(t-this.tick<.046)return;
    const distance=Math.hypot(x-this.lastX,z-this.lastZ);
    if(this.tick>=0&&distance<1.4)this.steps+=distance;
    if(this.steps>.82){
      this.steps%=.82;
      this.sprinkle(t+.019,Math.sin(t*8.9)*.17,.044+.038*Math.sin(z*.83)**2);
    }
    this.lastX=x;this.lastZ=z;this.tick=t;
    const pan=(dx:number,dz:number)=>.85*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.4,Math.hypot(dx,dz));
    let nearest=1e6,strength=0,v=0,bearing=0;
    for(const car of data.cars){
      if(car.s< -26||car.s>354)continue;
      const dx=car.x-x,dz=-car.s-z,d=Math.hypot(dx,dz);
      if(d>=nearest)continue;
      nearest=d;v=car.v;
      strength=Math.min(1,(car.s+26)/14,(354-car.s)/18)/(1+(d/7.1)**1.54);bearing=pan(dx,dz);
    }
    this.passing.pan.setTargetAtTime(bearing,t,.096);
    this.tyres.gain.setTargetAtTime(.115*strength*Math.min(1,v*.165),t,.16);
    this.engine.frequency.setTargetAtTime(43.6+v*3.13+.77*Math.sin(3*t),t,.22);
    this.throb.gain.setTargetAtTime(strength*(.041+.0034*v),t,.11);
    this.spray.gain.setTargetAtTime(.024+.012*Math.sin(t*.39)+data.haze*.234,t,.32);
    this.sprayPan.pan.setTargetAtTime(pan(-29-x,-221-z)*.66,t,.35);
    this.machinery.gain.setTargetAtTime(.22+.15*Math.max(0,-z/335)+.039*Math.cos(t*.29),t,.76);
    if(t>this.nextCall){this.whistle(t,pan(-32-x,-346-z),.024,1.62);this.nextCall=t+35+8*Math.sin(t);}
  }
  dispose(){
    for(const src of this.voices){src.stop();src.disconnect();}
    this.voices.clear();this.path.forEach(n=>n.disconnect());this.path=[];
  }
}
