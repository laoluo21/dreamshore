import {LEG_LENGTH} from './last-train-journey.ts';
import type {SuiteNoteEvent,SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';

// 《靠窗的位置》 · D major, 3/4. Eight two-bar phrases for a tremolo harmonica and a soft guitar.
// The tune is left alone for the last phrase, so that the rails can be heard.
export const lastTrainMeta:SuiteSoundtrackMeta={
  id:'window-seat',title:'靠窗的位置',stepSeconds:30/63,loopSteps:96,
  reverbSeconds:3.1,reverbSend:.30,delayBeats:1.5,delayFeedback:.10,delayEcho:.06,
  ambience:{mode:'surf',cutoff:520,q:.55,gain:.30},
};
type Lead=[at:number,midi:number,length:number];
const phrases:readonly {chord:number[];lead:Lead[];by:'reed'|'piano'}[]=[
  {chord:[50,57,64,66],by:'reed',lead:[[0,69,3],[3,71,1],[4,74,6]]},
  {chord:[49,57,61,64],by:'reed',lead:[[1,73,2],[3,71,1],[4,69,6]]},
  {chord:[47,54,62,66],by:'reed',lead:[[0,66,3],[3,69,1],[4,71,4],[9,74,3]]},
  {chord:[42,54,57,64],by:'reed',lead:[[0,73,3],[4,69,7]]},
  {chord:[43,55,59,66],by:'piano',lead:[[0,71,3],[3,74,1],[4,78,5],[10,76,2]]},
  {chord:[42,54,57,62],by:'piano',lead:[[0,74,3],[4,69,3],[8,71,4]]},
  {chord:[40,55,59,66],by:'reed',lead:[[0,67,2],[2,69,2],[4,71,3],[8,74,4]]},
  {chord:[45,55,62,64],by:'reed',lead:[[0,73,3],[4,71,2],[6,69,5]]},
];
export function lastTrainStep(tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=lastTrainMeta,step=((tick%loopSteps)+loopSteps)%loopSteps;
  const n=Math.floor(step/12),beat=step%12,{chord,lead,by}=phrases[n],notes:SuiteNoteEvent[]=[];
  if(beat%2===0){
    const string=[0,2,3,1,3,2][beat/2];
    notes.push({voice:'harp',midi:chord[string],volume:string===0?.036:.023,duration:string===0?3.4:2.3,pan:-.24+string*.07});
  }
  const note=lead.find(([at])=>at===beat);
  if(note)notes.push(by==='reed'
    ?{voice:'reed',midi:note[1],volume:.021,duration:note[2]*stepSeconds*.96,pan:.14}
    :{voice:'piano',midi:note[1],volume:.27,duration:3.6,pan:.12});
  if(beat===10&&n%4===3)notes.push({voice:'bell',midi:chord[3]+12,volume:.010,duration:2.8,pan:-.3});
  const pad=beat===0?{notes:chord,level:.0062,attack:1.6,hold:12*stepSeconds-1.2,release:2.4,cutoff:520}:undefined;
  return {pad,notes};
}

/** A tremolo harmonica: every hole holds two reeds that don't quite agree. */
export function playReed(ctx:AudioContext,note:SuiteNoteEvent,time:number,out:AudioNode,send:AudioNode){
  const hz=440*2**((note.midi-69)/12),end=time+Math.max(.3,note.duration),level=ctx.createGain(),tone=ctx.createBiquadFilter(),pan=ctx.createStereoPanner();
  level.gain.setValueAtTime(0,time);level.gain.linearRampToValueAtTime(note.volume*.8,time+.075);level.gain.linearRampToValueAtTime(note.volume,time+.26);
  level.gain.setValueAtTime(note.volume,Math.max(time+.27,end-.16));level.gain.linearRampToValueAtTime(0,end+.10);
  tone.type='lowpass';tone.Q.value=.6;tone.frequency.setValueAtTime(900,time);tone.frequency.linearRampToValueAtTime(1900,time+.22);
  pan.pan.value=note.pan;level.connect(tone).connect(pan);pan.connect(out);pan.connect(send);
  const reeds=[[1,1,'triangle'],[1.0031,.8,'triangle'],[2.002,.16,'sawtooth']].map(([ratio,gain,type])=>{
    const osc=ctx.createOscillator(),g=ctx.createGain();osc.type=type as OscillatorType;
    // The breath reaches pitch from just below.
    osc.frequency.setValueAtTime(hz*Number(ratio)*.991,time);osc.frequency.linearRampToValueAtTime(hz*Number(ratio),time+.09);
    g.gain.value=Number(gain);osc.connect(g).connect(level);osc.start(time);osc.stop(end+.14);return {osc,g};});
  reeds[0].osc.onended=()=>{for(const {osc,g} of reeds){osc.disconnect();g.disconnect();}level.disconnect();tone.disconnect();pan.disconnect();};
}

export type TrainCue='wind'|'breath'|'purr'|'paper';
/** Metres between two rail joints, and the wheelbase that makes them come in pairs. */
const JOINT=12.5,WHEELS=2.4;

/** Rolling, wind and rail joints. All of it hangs on the ambience fader. */
export class TrainAudio {
  private ctx:AudioContext;private bus:GainNode;private rumble:GainNode;private wind:GainNode;private hiss:BiquadFilterNode;
  private noise:AudioBuffer;private nodes:AudioNode[];private source:AudioBufferSourceNode;
  private joint?:number;private leg?:number;private lastClack=-Infinity;private lastUpdate=-Infinity;private place=0;
  constructor(ctx:AudioContext,send:AudioNode){
    this.ctx=ctx;this.noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate);
    const d=this.noise.getChannelData(0),fade=Math.round(ctx.sampleRate*.05);let low=0;
    for(let i=0;i<d.length;i++){low=(low+(Math.random()*2-1)*.09)/1.03;d[i]=low*2.4*Math.min(1,i/fade,(d.length-1-i)/fade);}
    this.bus=ctx.createGain();this.bus.gain.setValueAtTime(0,ctx.currentTime);this.bus.gain.linearRampToValueAtTime(1,ctx.currentTime+1.2);this.bus.connect(send);
    this.source=ctx.createBufferSource();this.source.buffer=this.noise;this.source.loop=true;
    const body=ctx.createBiquadFilter();body.type='lowpass';body.frequency.value=135;body.Q.value=.8;
    this.rumble=ctx.createGain();this.rumble.gain.value=0;
    this.hiss=ctx.createBiquadFilter();this.hiss.type='bandpass';this.hiss.frequency.value=420;this.hiss.Q.value=.5;
    this.wind=ctx.createGain();this.wind.gain.value=0;
    this.source.connect(body).connect(this.rumble).connect(this.bus);this.source.connect(this.hiss).connect(this.wind).connect(this.bus);this.source.start();
    this.nodes=[this.source,body,this.rumble,this.hiss,this.wind,this.bus];
  }
  update(metres:number,speed:number,z:number){
    const now=this.ctx.currentTime;
    if(!Number.isFinite(metres+speed+z)||now-this.lastUpdate<.03)return;
    this.lastUpdate=now;
    const k=Math.min(1.7,Math.max(0,speed)/15.5),out=Math.min(1,Math.max(0,(-13.6-z)/2.6));this.place=out;
    this.rumble.gain.setTargetAtTime((.30+.62*k)*(1+.35*out),now,.35);
    this.wind.gain.setTargetAtTime((.05+.34*k)*(.30+1.15*out),now,.35);this.hiss.frequency.setTargetAtTime(300+260*k+180*out,now,.5);
    const joint=Math.floor(metres/JOINT);
    if(this.joint!==undefined&&joint!==this.joint&&now-this.lastClack>.30){
      this.lastClack=now;const gap=Math.min(.34,WHEELS/Math.max(3,speed));
      this.clack(now+.02,1);this.clack(now+.02+gap,.78);
    }
    this.joint=joint;
    // The station announces itself with two soft notes, a little before the platform.
    const leg=Math.floor((metres+46)/LEG_LENGTH);
    if(this.leg!==undefined&&leg===this.leg+1){this.chime(83,now+.05);this.chime(79,now+.62);this.chime(74,now+1.24);}
    this.leg=leg;
  }
  private clack(at:number,touch:number){
    const ctx=this.ctx,osc=ctx.createOscillator(),thump=ctx.createGain(),tick=ctx.createBufferSource(),edge=ctx.createGain(),band=ctx.createBiquadFilter(),v=touch*(.16+.10*this.place)*(.9+Math.random()*.2);
    osc.frequency.setValueAtTime(104,at);osc.frequency.exponentialRampToValueAtTime(58,at+.09);
    thump.gain.setValueAtTime(0,at);thump.gain.linearRampToValueAtTime(v,at+.007);thump.gain.exponentialRampToValueAtTime(.0001,at+.17);
    tick.buffer=this.noise;band.type='bandpass';band.frequency.value=640;band.Q.value=.9;
    edge.gain.setValueAtTime(0,at);edge.gain.linearRampToValueAtTime(v*1.5,at+.004);edge.gain.exponentialRampToValueAtTime(.0001,at+.07);
    osc.connect(thump).connect(this.bus);tick.connect(band).connect(edge).connect(this.bus);
    osc.onended=()=>{for(const n of [osc,thump,tick,edge,band])n.disconnect();};
    tick.start(at,Math.random()*2.5);tick.stop(at+.1);osc.start(at);osc.stop(at+.2);
  }
  private chime(midi:number,at:number,level=.075){
    const ctx=this.ctx,osc=ctx.createOscillator(),g=ctx.createGain();osc.frequency.value=440*2**((midi-69)/12);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+1.9);
    osc.connect(g).connect(this.bus);osc.onended=()=>{osc.disconnect();g.disconnect();};osc.start(at);osc.stop(at+2);
  }
  /** Small things done by hand: winding the clock, blowing out candles, a cat, a paper ticket. */
  cue(kind:TrainCue){
    const ctx=this.ctx,now=ctx.currentTime+.02;
    if(kind==='wind'){for(let i=0;i<9;i++)this.chime(96+(i%2)*3,now+i*.085,.016);return;}
    const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=this.noise;f.type='bandpass';
    const [hz,q,level,length]=kind==='breath'?[780,.5,1.5,.62]:kind==='paper'?[2300,.8,1.6,.16]:[92,1.2,1.1,1.7];
    f.frequency.value=hz;f.Q.value=q;g.gain.setValueAtTime(0,now);
    if(kind==='purr')for(let i=0;i<42;i++){const a=now+i*.04;g.gain.linearRampToValueAtTime(level*Math.sin(Math.PI*(i+1)/43),a+.012);g.gain.linearRampToValueAtTime(level*.18*Math.sin(Math.PI*(i+1)/43),a+.038);}
    else{g.gain.linearRampToValueAtTime(level,now+length*.2);g.gain.exponentialRampToValueAtTime(.0001,now+length);}
    s.connect(f).connect(g).connect(this.bus);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};s.start(now,Math.random());s.stop(now+length+.05);
  }
  dispose(){
    const now=this.ctx.currentTime,nodes=this.nodes;this.bus.gain.cancelScheduledValues(now);this.bus.gain.setTargetAtTime(0,now,.06);
    this.source.onended=()=>nodes.forEach(n=>n.disconnect());this.source.stop(now+.4);
  }
}
