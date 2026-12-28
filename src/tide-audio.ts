import type {SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';

/** Slow swells under a few distant notes, with long gaps for the surf. */
export const tideMeta:SuiteSoundtrackMeta={
  id:'signal-at-dawn',title:'海上报时台',stepSeconds:.66,loopSteps:96,
  reverbSeconds:5.4,reverbSend:.49,delayBeats:3,delayFeedback:.25,delayEcho:.14,
  ambience:{mode:'surf',cutoff:293,q:.58,gain:.55},
};
const phrases=[
  [[38,45,53,64],[65,64,57]],
  [[41,48,55,57],[60,67,69]],
  [[46,53,60,65],[69,65,62]],
  [[45,52,55,62],[64,57,55]],
  [[43,50,57,62],[58,62,69]],
  [[41,48,55,60],[67,64,60]],
  [[39,46,53,62],[65,62,58]],
  [[38,45,52,57],[57,64,62]],
] as const;
export function tideStep(tick:number):SuiteStepResult{
  const step=((tick%96)+96)%96,bar=Math.floor(step/12),beat=step%12;
  const [notes,lead]=phrases[bar],index=(bar%2?[1,6,8]:[3,5,10]).indexOf(beat);
  return {
    pad:beat===0?{notes,level:.011,attack:3.2,hold:4.1,release:4.9,cutoff:385}:undefined,
    notes:index<0?[]:[{voice:index===2&&bar%2?'bell':'rhodes',midi:lead[index],
      volume:index===2?.010:.019,duration:index===1?2.7:4.3,pan:index===1?.25:-.18}],
  };
}

/** Wind against the rail and a receiver that only picks up a time signal.
 * Everything goes through the room's ambience fader, including the radio. */
export class TideAudio {
  private ctx:AudioContext;
  private sources:AudioScheduledSourceNode[]=[];
  private nodes:AudioNode[]=[];
  private wind:GainNode;
  private air:BiquadFilterNode;
  private pan:StereoPannerNode;
  private tuning:GainNode;
  private speaker:StereoPannerNode;
  private pulse:GainNode;
  private carrier:OscillatorNode;
  private last=-1;
  private next=0;
  private on=false;
  private pip=0;
  constructor(ctx:AudioContext,bus:AudioNode){
    this.ctx=ctx;
    const noise=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.min(1,i/300,(data.length-i-1)/300);
    const hiss=ctx.createBufferSource();hiss.buffer=noise;hiss.loop=true;
    const air=this.air=ctx.createBiquadFilter();air.type='bandpass';air.Q.value=.82;air.frequency.value=370;
    const wind=this.wind=ctx.createGain();wind.gain.value=0;
    this.pan=ctx.createStereoPanner();
    hiss.connect(air).connect(wind).connect(this.pan).connect(bus);
    this.tuning=ctx.createGain();this.tuning.gain.value=0;
    this.speaker=ctx.createStereoPanner();
    const band=ctx.createBiquadFilter();band.type='bandpass';band.Q.value=1.9;band.frequency.value=2050;
    const staticLevel=ctx.createGain();staticLevel.gain.value=.044;
    hiss.connect(band).connect(staticLevel).connect(this.tuning).connect(this.speaker).connect(bus);
    this.pulse=ctx.createGain();this.pulse.gain.value=0;
    this.carrier=ctx.createOscillator();this.carrier.type='sine';
    this.carrier.connect(this.pulse).connect(this.tuning);
    this.sources=[hiss,this.carrier];
    this.nodes=[...this.sources,air,wind,this.pan,band,staticLevel,this.tuning,this.speaker,this.pulse];
    this.sources.forEach(s=>s.start());
  }
  update(x:number,z:number,yaw:number,on:boolean){
    const t=this.ctx.currentTime;
    if(t-this.last<.05&&on===this.on)return;
    this.last=t;
    const openness=Math.min(1,Math.max(.08,1+x*.166+(z>8?.32:0)));
    const gust=.52+.32*Math.sin(t*.494)+.16*Math.cos(t*.227);
    this.air.frequency.setTargetAtTime(198+openness*(170+401*gust),t,.4);
    this.wind.gain.setTargetAtTime((.10+.16*gust)*openness,t,.33);
    this.pan.pan.setTargetAtTime(.5*Math.sin(yaw+.83),t,.15);
    const dx=-2.49-x,dz=12.14-z,dist=Math.max(.6,Math.hypot(dx,dz));
    this.speaker.pan.setTargetAtTime((dx*Math.cos(yaw)-dz*Math.sin(yaw))/dist*.83,t,.09);
    if(on!==this.on){
      this.on=on;this.pip=0;this.next=t+.44;
      this.pulse.gain.cancelScheduledValues(t);this.pulse.gain.setValueAtTime(0,t);
      this.tuning.gain.setValueAtTime(on?1.7:0,t);
    }
    this.tuning.gain.setTargetAtTime(on?1/(1+.44*dist*dist):0,t,.08);
    if(on&&t>=this.next){
      const lastTone=this.pip===4;
      this.carrier.frequency.setValueAtTime(lastTone?932:622,t);
      this.pulse.gain.setValueAtTime(.0001,t);
      this.pulse.gain.linearRampToValueAtTime(.062,t+.008);
      this.pulse.gain.setValueAtTime(.054,t+(lastTone?.52:.092));
      this.pulse.gain.exponentialRampToValueAtTime(.0001,t+(lastTone?.75:.15));
      this.pip=(this.pip+1)%5;
      this.next=t+(lastTone?12:1);
    }
  }
  dispose(){this.sources.forEach(s=>s.stop());this.nodes.forEach(n=>n.disconnect());}
}
