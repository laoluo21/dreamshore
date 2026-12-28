// Original Web Audio scores for the themed rooms.
import { afterSchoolMeta, afterSchoolStep, type SchoolVoice } from './after-school-score.ts';
import { lastTrainMeta, lastTrainStep } from './last-train-audio.ts';
import { townMeta, townStep } from './town-audio.ts';
import { napMeta, napStep } from './nap-audio.ts';
import { tideMeta, tideStep } from './tide-audio.ts';
import { poolMeta, poolStep } from './pool-audio.ts';
import { mistMeta, mistStep } from './mist-audio.ts';
import { cableMeta, cableStep } from './cable-audio.ts';
import { rocheMeta, rocheStep } from './roche-audio.ts';

type AlbumId='autumn'|'velvet'|'nocturne'|'azure'|'horizon';
export type SuiteScoreId = 'after-school' | 'last-train' | 'millennium-town' | 'nap-town' | 'skylight-pool' | 'tidal-eye' | 'roche-limit' | 'mistworks' | 'cableway' | 'aqua' | 'school' | 'online' | 'lagoon' | AlbumId;

export type SuiteVoiceKind =
  | SchoolVoice
  | 'reed'
  | 'harp'
  | 'koto'
  | 'flute'
  | 'droplet'
  | 'rhodes'
  | 'kalimba'
  | 'piano'
  | 'bell'
  | 'bass';

export interface SuiteNoteEvent {
  voice: SuiteVoiceKind;
  midi: number;
  volume: number;
  duration: number;
  pan: number;
  offset?: number;
}

export interface SuitePadEvent {
  notes: readonly number[];
  level: number;
  attack: number;
  hold: number;
  release: number;
  cutoff: number;
}

export interface SuiteStepResult {
  pad?: SuitePadEvent;
  notes: SuiteNoteEvent[];
}

export interface SuiteSoundtrackMeta {
  id: string;
  title: string;
  stepSeconds: number;
  loopSteps: number;
  reverbSeconds: number;
  reverbSend: number;
  delayBeats: number;
  delayFeedback: number;
  delayEcho: number;
  ambience: {
    mode: 'breeze' | 'surf' | 'depth';
    cutoff: number;
    q: number;
    gain: number;
  };
}

export const SUITE_METADATA: Record<SuiteScoreId, SuiteSoundtrackMeta> = {
  'after-school':afterSchoolMeta,
  'last-train':lastTrainMeta,
  'millennium-town':townMeta,
  'nap-town':napMeta,
  'skylight-pool':poolMeta,
  'tidal-eye':tideMeta,
  'roche-limit':rocheMeta,
  mistworks:mistMeta,
  cableway:cableMeta,
  autumn:{
    id:'october-waltz',title:'十月的纸风车',stepSeconds:30/63,loopSteps:96,
    reverbSeconds:3.3,reverbSend:.36,delayBeats:1.5,delayFeedback:.12,delayEcho:.071,
    ambience:{mode:'breeze',cutoff:590,q:.55,gain:.196}
  },
  velvet:{
    id:'velvet-table',title:'留给你的那杯',stepSeconds:30/74,loopSteps:128,
    reverbSeconds:2.26,reverbSend:.175,delayBeats:0,delayFeedback:0,delayEcho:0,
    ambience:{mode:'breeze',cutoff:320,q:.68,gain:.058}
  },
  nocturne:{
    id:'glass-nocturne',title:'午夜八分',stepSeconds:30/51,loopSteps:128,
    reverbSeconds:4.26,reverbSend:.395,delayBeats:0,delayFeedback:0,delayEcho:0,
    ambience:{mode:'breeze',cutoff:236,q:.83,gain:.068}
  },
  horizon:{
    id:'august-stereo',title:'八月留声机',stepSeconds:30/67,loopSteps:128,
    reverbSeconds:3.21,reverbSend:.29,delayBeats:1.5,delayFeedback:.128,delayEcho:.092,
    ambience:{mode:'surf',cutoff:727,q:.63,gain:.45}
  },
  lagoon:{
    id:'drifting-light',title:'浮光慢游',stepSeconds:30/52,loopSteps:96,
    reverbSeconds:4.65,reverbSend:.43,delayBeats:3,delayFeedback:.125,delayEcho:.085,
    ambience:{mode:'depth',cutoff:195,q:.8,gain:.28}
  },
  azure:{
    id:'gull-sonata',title:'晴空来信',stepSeconds:30/71,loopSteps:96,
    reverbSeconds:3.51,reverbSend:.31,delayBeats:1.5,delayFeedback:.085,delayEcho:.057,
    ambience:{mode:'surf',cutoff:612,q:.54,gain:.34}
  },
  online: {
    id: 'last-online', title: '最后一次在线', stepSeconds: 60 / 68 / 2, loopSteps: 128,
    reverbSeconds: 3.7, reverbSend: .32, delayBeats: 1.5, delayFeedback: .16, delayEcho: .116,
    ambience: { mode: 'surf', cutoff: 440, q: .6, gain: .46 },
  },
  school: {
    id: 'school-lullaby', title: '风吹过空教室', stepSeconds: 60 / 42 / 2, loopSteps: 128,
    reverbSeconds: 4.8, reverbSend: .36, delayBeats: 0, delayFeedback: 0, delayEcho: 0,
    ambience: { mode: 'breeze', cutoff: 360, q: .56, gain: .065 },
  },
  aqua: {
    id: 'frutiger-aqua',
    title: '晴夏气泡',
    stepSeconds: 60 / 80 / 2, // 80 BPM, luminous Y2K Frutiger Aero 4/4 (16 bars = 48s)
    loopSteps: 128,
    reverbSeconds: 3.1,
    reverbSend: 0.40,
    delayBeats: 1.5,
    delayFeedback: 0.23,
    delayEcho: 0.16,
    ambience: { mode: 'breeze', cutoff: 580, q: 0.82, gain: 0.21 },
  },
};

export const SOUNDTRACK_TITLES: Record<string, string> = {
  'hall-afterglow': '门厅微光',
  dreamshore: '落日未眠',
  'courtyard-lullaby': '楼上的灯慢慢熄了',
  ...Object.fromEntries(Object.values(SUITE_METADATA).map(score=>[score.id,score.title])),
};

export function isSuiteScoreId(location: string): location is SuiteScoreId {
  return Object.hasOwn(SUITE_METADATA,location);
}

type Mel = readonly [step: number, midi: number, dur: number, vol?: number];

// --- 03 · 琉璃晴夏 (Aqua): F Lydian / Cmaj9 Frutiger Aero water-droplet chimes + glossy Rhodes + kalimba ---
const AQUA_CHORDS: readonly (readonly number[])[] = [
  [53, 60, 64, 67, 71], // Fmaj9(#11)
  [55, 62, 64, 67, 71], // G6/9
  [52, 59, 62, 67, 71], // Em9
  [57, 60, 64, 67, 71], // Am9
  [50, 57, 60, 64, 69], // Dm9
  [55, 59, 62, 65, 69], // G13
  [48, 55, 59, 62, 67], // Cmaj9
  [48, 57, 60, 64, 67], // C6/9
];
const AQUA_BASS = [41, 43, 40, 45, 38, 43, 48, 48] as const;
const AQUA_MELODY: readonly Mel[][] = [
  [[0, 72, 3, .048], [4, 76, 3, .052]],
  [[0, 79, 4, .054], [6, 76, 2, .044]],
  [[0, 74, 3, .050], [3, 71, 3, .046]],
  [[0, 72, 5, .048]],
  [[0, 69, 2, .046], [2, 72, 2, .050], [4, 76, 4, .054]],
  [[0, 74, 4, .050], [4, 71, 3, .045]],
  [[0, 72, 3, .052], [3, 79, 5, .056]],
  [[2, 76, 5, .046]],
  [[0, 81, 3, .054], [3, 79, 3, .052], [6, 76, 2, .046]],
  [[0, 74, 4, .050], [4, 79, 4, .052]],
  [[0, 76, 3, .050], [3, 74, 3, .046]],
  [[0, 72, 6, .048]],
  [[0, 74, 2, .048], [2, 76, 2, .050], [4, 79, 4, .054]],
  [[0, 81, 4, .055], [4, 79, 3, .048]],
  [[0, 76, 3, .050], [3, 74, 2, .046], [5, 72, 3, .048]],
  [[0, 79, 6, .046]],
];

function aquaStep(tick: number): SuiteStepResult {
  const step = ((tick % 128) + 128) % 128;
  const bar = Math.floor(step / 8);
  const s = step % 8;
  const pair = Math.floor(bar / 2);
  const chord = AQUA_CHORDS[pair];
  const pad: SuitePadEvent | undefined =
    step % 16 === 0
      ? {
          notes: chord,
          level: 0.023,
          attack: 1.5,
          hold: 3.4,
          release: 2.2,
          cutoff: 920,
        }
      : undefined;
  const notes: SuiteNoteEvent[] = [];

  // Warm rounded Y2K sub-bass pulse
  if (s === 0) {
    notes.push({ voice: 'bass', midi: AQUA_BASS[pair], volume: 0.045, duration: 2.1, pan: 0 });
  } else if (s === 5 && bar % 2 === 0) {
    notes.push({ voice: 'bass', midi: AQUA_BASS[pair] + 7, volume: 0.030, duration: 1.1, pan: 0 });
  }

  // Glossy translucent Rhodes chords on beat 1 and off-beat 4
  if (s === 0 || (s === 3 && bar !== 15)) {
    const scale = s === 0 ? 1 : 0.72;
    chord.slice(1, 4).forEach((midi, idx) => {
      notes.push({
        voice: 'rhodes',
        midi,
        volume: 0.022 * scale,
        duration: 1.9,
        pan: -0.22 + idx * 0.22,
      });
    });
  }

  // Sparkling Frutiger Aero water-droplet & kalimba bubbles
  if (s === 2 || s === 6) {
    const bubbleNote = chord[1 + ((bar + (s >> 1)) % (chord.length - 1))] + 12;
    notes.push({
      voice: s === 2 ? 'kalimba' : 'droplet',
      midi: Math.min(86, bubbleNote),
      volume: s === 2 ? 0.028 : 0.024,
      duration: 1.25,
      pan: s === 2 ? -0.34 : 0.34,
    });
  }

  // Crystal bell & piano sunlit melody
  const mel = AQUA_MELODY[bar].find(([pos]) => pos === s);
  if (mel) {
    notes.push({
      voice: bar >= 8 ? 'bell' : 'piano',
      midi: mel[1],
      volume: mel[3] ?? 0.050,
      duration: mel[2] * 0.42,
      pan: 0.10,
    });
  }
  return { pad, notes };
}

export function suiteStep(id: SuiteScoreId, tick: number): SuiteStepResult {
  switch (id) {
    case 'after-school': return afterSchoolStep(tick);
    case 'last-train': return lastTrainStep(tick);
    case 'millennium-town': return townStep(tick);
    case 'nap-town': return napStep(tick);
    case 'skylight-pool': return poolStep(tick);
    case 'tidal-eye': return tideStep(tick);
    case 'roche-limit': return rocheStep(tick);
    case 'mistworks': return mistStep(tick);
    case 'cableway': return cableStep(tick);
    case 'online': return onlineStep(tick);
    case 'school': return schoolStep(tick);
    case 'aqua': return aquaStep(tick);
    case 'lagoon': return lagoonStep(tick);
    default: return albumStep(id,tick);
  }
}

// 11 · 浮光慢游. Two bars of 6/8 per chord. The flute rises from G♯ to A
// over the change from Amaj9/C♯ to F♯m9, then makes room for the harp's reply.
const lagoonPhrases: readonly {chord: number[]; flute: Mel[]}[] = [
  {chord:[49,52,57,59,68], flute:[[2,68,3],[6,69,2],[8,73,3]]},
  {chord:[42,49,57,64,68], flute:[[0,76,4],[5,73,3]]},
  {chord:[50,57,61,64,66], flute:[[1,69,3],[4,68,2],[6,66,4]]},
  {chord:[40,47,56,61,64], flute:[[0,64,5],[7,61,2]]},
  {chord:[45,52,59,61,68], flute:[[2,68,3],[6,69,2],[8,73,2],[10,76,2]]},
  {chord:[47,54,57,61,64], flute:[[0,78,4],[4,76,2],[6,73,3]]},
  {chord:[45,52,57,61,66], flute:[[1,71,2],[3,69,4],[8,66,3]]},
  {chord:[40,47,56,61,64], flute:[[0,68,3],[4,64,4]]},
];
function lagoonStep(tick:number):SuiteStepResult {
  const {loopSteps,stepSeconds}=SUITE_METADATA.lagoon;
  const step=((tick%loopSteps)+loopSteps)%loopSteps;
  const phrase=Math.floor(step/12), beat=step%12;
  const {chord,flute}=lagoonPhrases[phrase];
  const notes:SuiteNoteEvent[]=[];
  const fade=4*stepSeconds;
  const pad=beat===0?{
    notes:chord, level:.0065, attack:fade, hold:12*stepSeconds, release:fade, cutoff:460,
  }:undefined;
  const pluck=(phrase%2===0?[0,2,4,6,9]:[0,1,3,6,8]).indexOf(beat);
  if(pluck>=0){
    const string=[0,1,3,2,1][pluck];
    notes.push({voice:'harp',midi:chord[string],volume:pluck===0?.032:.021,duration:3.25,pan:-.31+string*.11});
  }
  const lead=flute.find(([at])=>at===beat);
  if(lead)notes.push({voice:'flute',midi:lead[1],volume:lead[1]>=76?.014:.018,duration:lead[2]*stepSeconds,pan:.13});
  if(phrase%2===1 && beat===10){
    notes.push({voice:'droplet',midi:chord[3]+12,volume:.011,duration:2.75,pan:phrase%4===1?-.35:.35});
  }
  return {pad,notes};
}

// 04 · 风吹过空教室. Two bars per phrase at 42 BPM in F major.
// A–C–G–F returns in the second half with a different bass and a longer rest.
// The last C and G are common tones with the opening, so the cadence can float.
type SchoolPhrase = {
  chord: readonly number[];
  keys: readonly [eighth: number, midi: number, touch: number][];
};
const schoolPhrases: readonly SchoolPhrase[] = [
  { chord: [41, 48, 55, 57], keys: [[1, 48, .29], [4, 57, .27], [6, 60, .23], [9, 55, .25], [12, 53, .22]] },
  { chord: [40, 48, 55, 60], keys: [[2, 52, .26], [5, 55, .24], [9, 60, .23], [11, 57, .20]] },
  { chord: [38, 45, 53, 60], keys: [[0, 50, .29], [4, 53, .24], [7, 57, .26], [10, 60, .21], [13, 57, .20]] },
  { chord: [46, 53, 57, 62], keys: [[2, 53, .26], [6, 50, .25], [10, 46, .24]] },
  { chord: [45, 48, 53, 60], keys: [[1, 48, .26], [4, 57, .26], [7, 60, .23], [9, 55, .22], [11, 53, .22]] },
  { chord: [43, 50, 53, 57], keys: [[2, 50, .27], [6, 53, .25], [8, 57, .22], [12, 55, .22]] },
  { chord: [43, 48, 53, 60], keys: [[1, 48, .27], [4, 55, .23], [8, 60, .22], [11, 57, .20], [13, 55, .19]] },
  { chord: [41, 48, 53, 55], keys: [[2, 53, .24], [6, 48, .23], [10, 55, .18]] },
];
function schoolStep(tick: number): SuiteStepResult {
  const {loopSteps, stepSeconds} = SUITE_METADATA.school;
  const step = ((tick % loopSteps) + loopSteps) % loopSteps;
  const phrase = schoolPhrases[Math.floor(step / 16)];
  const beat = step % 16;
  const key = phrase.keys.find(([at]) => at === beat);
  const notes: SuiteNoteEvent[] = [];
  if (key) {
    const [,midi,volume] = key;
    notes.push({voice:'piano', midi, volume, duration:5, pan:(midi - 57) * .012});
  }
  // The preceding chord fades for exactly as long as the new one swells.
  const fade = 6 * stepSeconds;
  const pad = beat === 0 ? {
    notes: phrase.chord, level: .0075, attack: fade, hold: 16 * stepSeconds,
    release: fade, cutoff: 380,
  } : undefined;
  return {notes, pad};
}

// 05 · 最后一次在线. A two-note bell answer above the soft electric piano.
// Each phrase spans two bars. The unfinished last phrase resolves on the loop.
const riverPhrases: readonly {chord:number[]; melody:[number,number,number][]}[] = [
  {chord:[48,55,59,64], melody:[[0,67,3],[3,71,1],[4,72,4],[9,71,2],[12,67,3]]},
  {chord:[47,55,62,66], melody:[[1,69,2],[4,67,3],[8,62,4],[13,64,2]]},
  {chord:[45,52,55,60], melody:[[0,64,3],[3,67,1],[4,71,3],[7,72,4],[12,76,3]]},
  {chord:[43,50,55,59], melody:[[0,74,4],[5,71,2],[8,67,4]]},
  {chord:[41,48,57,60], melody:[[0,69,2],[3,72,1],[4,76,4],[9,74,2],[12,72,3]]},
  {chord:[40,48,55,59], melody:[[0,71,3],[4,67,3],[9,64,3],[13,67,1],[14,69,2]]},
  {chord:[38,45,53,60], melody:[[1,65,3],[4,69,4],[8,72,3],[12,69,2]]},
  {chord:[43,50,57,62], melody:[[0,67,4],[5,62,3],[9,64,2],[12,62,3]]},
];
function onlineStep(tick:number):SuiteStepResult {
  const meta=SUITE_METADATA.online;
  const step=((tick%meta.loopSteps)+meta.loopSteps)%meta.loopSteps;
  const i=Math.floor(step/16),beat=step%16;
  const {chord,melody}=riverPhrases[i];
  const notes:SuiteNoteEvent[]=[];
  const key=melody.find(([at])=>at===beat);
  if(key)notes.push({voice:'rhodes',midi:key[1],duration:1.1+key[2]*meta.stepSeconds,volume:.046,pan:.068});
  if(beat===0 || beat===8)notes.push({voice:'bass',midi:chord[0],duration:2.95,volume:.031,pan:0});
  if([2,6,10,14].includes(beat)){
    const k=[1,2,3,2][(beat-2)/4];
    notes.push({voice:'harp',midi:chord[k],duration:1.66,volume:.018,pan:beat%8===2?-.29:.23});
  }
  if((i%2===1||i===0)&&(beat===11||beat===13)){
    notes.push({voice:'bell',midi:chord[beat===11?2:3]+12,duration:2.35,volume:.018,pan:-.2});
  }
  const pad=beat===0?{notes:chord,level:.009,attack:1.55,hold:5.7,release:3,cutoff:730}:undefined;
  return {pad,notes};
}

// Two bars per row. The outdoor pieces are in 3/4, the two interiors in 4/4.
// Each row contains the bass and its voicing, then the lead's eighth-note entries.
type Phrase=[number[],[number,number][]];
const album:Record<AlbumId,Phrase[]>={
  autumn:[
    [[43,50,59,62],[[0,67],[3,69],[4,71],[7,69],[10,67]]],
    [[42,50,57,62],[[0,66],[4,62],[8,57]]],
    [[40,47,55,59],[[1,59],[3,62],[6,67],[8,66],[9,62]]],
    [[38,45,54,62],[[0,64],[3,62],[6,57]]],
    [[36,48,55,64],[[0,64],[2,67],[4,71],[8,72],[10,71]]],
    [[47,50,55,62],[[0,71],[2,69],[4,67],[9,62]]],
    [[45,52,55,60],[[1,60],[3,62],[5,64],[6,67],[10,64]]],
    [[38,50,57,60],[[0,62],[3,57],[6,59],[8,62]]],
  ],
  velvet:[
    [[41,48,57,64],[[1,64],[3,65],[6,69],[9,72],[11,69],[14,67]]],
    [[43,50,58,65],[[0,65],[3,62],[7,60],[11,57]]],
    [[40,48,55,62],[[1,60],[4,62],[7,64],[9,67],[12,62]]],
    [[45,52,55,61],[[0,61],[5,64],[7,67],[11,69],[14,73]]],
    [[38,45,53,60],[[0,74],[3,72],[6,69],[10,65],[12,64]]],
    [[43,50,59,65],[[1,65],[4,62],[6,59],[9,62]]],
    [[36,48,55,64],[[0,67],[2,64],[6,62],[10,60],[13,64]]],
    [[36,46,52,57],[[0,60],[5,58],[7,57],[11,55]]],
  ],
  nocturne:[
    [[38,45,53,60],[[0,65],[4,69],[7,72],[10,76],[13,74]]],
    [[36,43,52,60],[[2,72],[5,67],[8,64],[12,60]]],
    [[46,53,57,62],[[0,62],[3,65],[5,69],[9,72],[14,69]]],
    [[45,52,55,61],[[0,67],[4,64],[9,61]]],
    [[43,50,58,62],[[1,62],[4,67],[6,70],[8,74],[11,77],[13,74]]],
    [[41,48,57,65],[[0,72],[5,69],[9,65],[13,64]]],
    [[40,47,55,62],[[0,62],[4,59],[7,62],[9,67],[11,71],[14,67]]],
    [[45,52,57,61],[[0,64],[5,61],[8,57],[13,64]]],
  ],
  horizon:[
    [[43,50,59,66],[[1,74],[4,78],[6,76],[10,71],[14,69]]],
    [[42,49,57,64],[[0,73],[4,69],[8,66],[13,69]]],
    [[40,47,55,62],[[0,71],[3,74],[7,78],[9,76],[13,71]]],
    [[38,45,54,61],[[0,69],[5,66],[8,64],[11,66]]],
    [[43,50,59,66],[[1,74],[4,78],[7,81],[10,83],[13,81]]],
    [[45,52,57,61],[[0,76],[4,73],[9,69],[12,71]]],
    [[47,54,62,69],[[0,74],[4,73],[6,71],[9,69],[12,66]]],
    [[45,52,59,62],[[0,64],[3,66],[8,69],[13,71]]],
  ],
  azure:[
    [[41,48,57,60],[[0,72],[2,69],[3,67],[6,65],[9,67]]],
    [[40,48,55,60],[[0,64],[2,67],[4,72],[8,76],[10,74]]],
    [[38,45,53,60],[[0,72],[4,69],[6,65],[9,64]]],
    [[46,53,58,62],[[1,62],[4,65],[7,70],[10,69]]],
    [[43,50,58,65],[[0,67],[3,70],[4,74],[7,77],[10,74]]],
    [[45,48,57,64],[[0,76],[2,72],[6,69],[8,67],[9,65]]],
    [[46,50,57,62],[[1,65],[3,69],[5,72],[7,74],[9,69]]],
    [[36,43,52,58],[[0,67],[4,64],[7,60],[10,67]]],
  ],
};

function albumStep(id:AlbumId,tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=SUITE_METADATA[id],length=loopSteps/8;
  const step=((tick%loopSteps)+loopSteps)%loopSteps;
  const phrase=Math.floor(step/length),beat=step%length;
  const [chord,melody]=album[id][phrase],notes:SuiteNoteEvent[]=[];
  const play=(voice:SuiteVoiceKind,midi:number,volume:number,duration:number,pan=0)=>
    notes.push({voice,midi,volume,duration,pan});
  const lead=melody.find(([t])=>t===beat);
  const pad=beat===0?{notes:chord,level:id==='nocturne'?.005:.0075,attack:1.4,hold:length*stepSeconds-.9,release:2.5,cutoff:id==='azure'?820:565}:undefined;
  switch(id){
    case 'autumn':
      if(lead)play('harp',lead[1],.043,2.85,.11);
      if(beat%6===0)play('piano',chord[0],.212,3,-.19);
      if(beat%6===2||beat%6===4)play('rhodes',chord[beat%6===2?2:3],.023,1.52,-.12);
      if(beat===9&&phrase%2===1)play('bell',chord[3]+12,.011,2.68,.31);
      break;
    case 'velvet':
      if(lead)play('rhodes',lead[1],.05,1.62,.162);
      if(beat%4===0)play('bass',chord[beat/4%2],.037,1.37,-.06);
      if([0,5,10,15].includes(beat))for(let i=1;i<=3;i++)play('piano',chord[i],i===2?.151:.116,1.7,-.223);
      break;
    case 'nocturne':
      if(lead)play('piano',lead[1],.31,4.6,.135);
      if(beat%2===0&&beat!==14)play('piano',chord[[0,1,2,3,1,2,3][beat/2]],beat===0?.274:.174,3.84,-.185);
      break;
    case 'horizon':
      if(lead)play('piano',lead[1],.228,3.44,.13);
      if(beat%4===0)play('rhodes',chord[[0,1,2,1][beat/4]],.031,2.62,-.169);
      if(beat===6||beat===14)play('harp',chord[3]+12,.019,2.58,-.212);
      if(beat===10&&phrase%2===0)play('droplet',chord[2]+24,.013,2.43,.26);
      break;
    case 'azure':
      if(lead)play('piano',lead[1],.317,3.72,.119);
      if(beat%2===0)play('harp',chord[[0,1,2,1,3,2][beat/2]],.029,1.78,-.206);
      if(beat===7&&phrase%2===0)play('kalimba',chord[3]+12,.019,1.79,.24);
      break;
  }
  return {pad,notes};
}
