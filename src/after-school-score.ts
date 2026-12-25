import type { SuiteNoteEvent, SuiteStepResult, SuiteSoundtrackMeta } from './suite-scores.ts';

// 《在巷口等你》 · G major, 54 bpm. Eight two-bar phrases. The second
// half of each line leaves a space for the guitar or sounds from the street.
const eighth=30/54;
export const afterSchoolMeta:SuiteSoundtrackMeta={
  id:'meet-at-the-lane',title:'在巷口等你',stepSeconds:eighth,loopSteps:128,
  reverbSeconds:2.8,reverbSend:.235,delayBeats:0,delayFeedback:0,delayEcho:0,
  ambience:{mode:'breeze',cutoff:405,q:.47,gain:.16},
};

type Stroke=readonly [at:number,key:number,length:number,touch:number];
interface Phrase { strings:number[]; piano:Stroke[]; guitar:Stroke[] }
const phrases:Phrase[]=[
  { // G6/9 · the first four notes return above a different bass in bar nine
    strings:[43,50,59,64],
    piano:[[0,62,2,.74],[2,67,1.5,.88],[3,69,1,.67],[5,71,3,1],[8,69,2,.80],[10,67,3,.68]],
    guitar:[[0,43,5,.83],[1,50,3,.61],[4,59,3,.54],[7,50,2,.49],[8,47,4,.65],[11,52,3,.5],[14,50,2,.43]],
  },
  { // D/F# · a suspension resolves in the second bar
    strings:[42,50,57,64],
    piano:[[1,64,2,.69],[3,62,2,.61],[6,69,3,.82],[9,67,1.6,.73],[11,66,3,.75],[15,62,1,.51]],
    guitar:[[0,42,5,.82],[2,50,3,.64],[4,57,3,.52],[5,62,2,.41],[8,45,4,.67],[10,52,2,.45],[13,57,2,.50]],
  },
  { // Em9 · the high D is the crest of the first verse
    strings:[40,47,55,62],
    piano:[[0,64,2,.74],[2,67,2,.84],[4,71,3,.95],[7,69,1,.58],[8,71,1.6,.81],[10,74,2.7,.84],[13,71,2,.70]],
    guitar:[[0,40,6,.93],[1,47,3,.58],[3,55,2,.46],[6,59,3,.49],[8,43,4,.67],[11,54,2,.43],[14,55,2,.5]],
  },
  { // Bm7 · the guitar takes over the end of the phrase
    strings:[47,54,57,62],
    piano:[[0,69,3,.79],[3,66,2,.64],[5,62,3,.69],[9,59,4,.59]],
    guitar:[[0,47,5,.79],[2,54,3,.63],[4,57,2,.51],[7,54,2,.49],[8,42,4,.66],[11,54,3,.49],[12,57,2,.56],[14,62,2,.62]],
  },
  { // Cmaj9 · open the left hand under the returning tune
    strings:[48,55,59,64],
    piano:[[0,62,2,.73],[2,67,1.5,.88],[3,69,1,.66],[5,71,2,.92],[7,72,3,.99],[10,71,1.7,.69],[12,67,3,.76]],
    guitar:[[0,48,5,.80],[1,55,3,.57],[4,59,3,.52],[6,64,2,.44],[8,43,4,.72],[10,52,2,.55],[13,55,2,.52],[15,52,1,.4]],
  },
  { // G/B
    strings:[47,50,55,62],
    piano:[[1,59,1.6,.54],[2,62,1.7,.69],[4,67,3,.85],[8,69,2,.78],[10,71,2,.86],[13,62,2,.56]],
    guitar:[[0,47,5,.81],[2,50,3,.54],[5,55,2,.58],[7,59,2,.47],[8,43,5,.76],[11,50,2,.49],[14,55,2,.46]],
  },
  { // Am7 to D9sus · the upper voices stay in place as the bass moves
    strings:[45,52,55,60],
    piano:[[0,64,2,.75],[2,67,2,.82],[5,72,2.5,.91],[8,71,2,.74],[10,69,2,.81],[12,67,1.5,.66],[14,66,2,.63]],
    guitar:[[0,45,5,.84],[1,52,3,.56],[4,60,3,.52],[7,55,2,.44],[8,50,5,.86],[10,57,3,.58],[13,60,2,.45]],
  },
  { // G6/9 · let the final G ring across the pickup on the next pass
    strings:[43,50,57,59],
    piano:[[0,67,4,.87],[4,62,2,.56],[6,64,2,.71],[9,59,2,.55],[11,55,4,.6]],
    guitar:[[0,43,6,.92],[2,50,3,.56],[3,59,3,.47],[7,47,2,.48],[8,43,5,.71],[10,50,3,.45],[12,57,2,.4]],
  },
];

export function afterSchoolStep(tick:number):SuiteStepResult{
  const n=afterSchoolMeta.loopSteps,step=((tick%n)+n)%n;
  const phrase=phrases[Math.floor(step/16)],k=step%16,notes:SuiteNoteEvent[]=[];
  // A little separation between the hands. Time is relative to the grid,
  // so a long session never accumulates drift across a loop.
  const play=(line:Stroke[],voice:SchoolVoice)=>{
    const stroke=line.find(s=>s[0]===k);
    if(!stroke)return;
    const [,midi,length,touch]=stroke,keys=voice==='felt';
    const delay=(keys?.028:.006)+(k%2?.021:0)+.008*Math.sin(step*2.19+midi);
    notes.push({voice,midi,duration:length*eighth,volume:touch*(keys?.055:.036),
      pan:keys?.068+(midi-65)*.009:-.19+(midi-50)*.005,offset:Math.max(0,delay)});
  };
  play(phrase.guitar,'nylon');play(phrase.piano,'felt');
  return {notes,pad:k===0?{notes:phrase.strings,level:.0046,attack:2.3,hold:14*eighth,release:2.4,cutoff:360}:undefined};
}

export type SchoolVoice='felt'|'nylon';
const rate=22050;

// A pair of slightly mistuned piano strings, or a single finger-plucked
// nylon string. The upper partials die away faster than the soundboard.
function makeString(ctx:AudioContext,voice:SchoolVoice,root:number){
  const piano=voice==='felt',hz=440*2**((root-69)/12);
  const buffer=ctx.createBuffer(1,Math.round(rate*(piano?4.4:3.9)),rate);
  const pcm=buffer.getChannelData(0);
  // A damped rotation avoids evaluating a bank of trig functions per frame.
  function mode(f:number,amplitude:number,decay:number,phase:number){
    const a=2*Math.PI*f/rate,loss=Math.exp(-decay/rate);
    const c=Math.cos(a)*loss,s=Math.sin(a)*loss;
    let x=Math.cos(phase)*amplitude,y=Math.sin(phase)*amplitude;
    const length=Math.min(pcm.length,Math.ceil(8*rate/decay));
    for(let i=0;i<length;i++){
      pcm[i]+=y;
      const next=x*c-y*s;y=x*s+y*c;x=next;
    }
  }
  const partials=piano?[.79,.326,.155,.067,.044,.024,.012]:[.70,.398,.192,.045,-.063,-.048,-.017,.008];
  partials.forEach((amp,i)=>{
    const n=i+1;
    const f=hz*n*Math.sqrt(1+(piano?.000115:.000036)*(n*n-1));
    const rolloff=1/(1+(f/(piano?1530:1230))**4);
    const decay=(piano?.91:1.38)+hz*.00083+i*(piano?.93:1.26);
    const phase=.22*Math.sin(n*root)+n*.37;
    if(piano){
      mode(f*.99946,amp*rolloff*.63,decay,phase);
      mode(f*1.00078,amp*rolloff*.37,decay*1.13,phase+.18);
    }else mode(f,amp*rolloff,decay,phase);
  });
  // Brief, low resonances of the case at the start of the note.
  mode(piano?188:104,.099,26,.13);mode(piano?397:211,.064,34,.87);
  const attack=1-Math.exp(-1/(rate*(piano?.010:.006)));
  let onset=0;
  for(let i=0;i<pcm.length;i++){
    pcm[i]*=onset*Math.min(1,(pcm.length-1-i)/(.26*rate));
    onset+=(1-onset)*attack;
  }
  return buffer;
}

// Short samples are shared within a minor third and only exist in this room.
export class SchoolInstruments {
  private samples=new Map<string,AudioBuffer>();
  play(ctx:AudioContext,voice:SchoolVoice,note:SuiteNoteEvent,time:number,dry:GainNode,wet:GainNode){
    const root=Math.round(note.midi/3)*3,key=voice+root;
    let sample=this.samples.get(key);
    if(!sample){sample=makeString(ctx,voice,root);this.samples.set(key,sample);}
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    source.buffer=sample;source.playbackRate.value=2**((note.midi-root)/12);
    const at=time+(note.offset??0),release=voice==='felt'?.68:.43;
    gain.gain.setValueAtTime(note.volume,at);
    gain.gain.setValueAtTime(note.volume,at+note.duration);
    gain.gain.exponentialRampToValueAtTime(.00001,at+note.duration+release);
    pan.pan.value=note.pan;source.connect(gain).connect(pan);pan.connect(dry);pan.connect(wet);
    source.onended=()=>{source.disconnect();gain.disconnect();pan.disconnect();};
    source.start(at);source.stop(at+note.duration+release+.02);
  }
}
