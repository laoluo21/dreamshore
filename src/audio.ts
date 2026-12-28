import { HALL_BEAT, HALL_LOOP_BEATS, hallBeat } from './hall-score.ts';
import { COURTYARD_LOOP_STEPS, COURTYARD_PULSE, PIANO_RATE, courtyardPad, courtyardStep, pianoRoot, renderPianoKey } from './courtyard-score.ts';
import { FOOTSTEP_RATE, FOOTSTEP_VARIANTS, synthesizeFootstep, type FootstepSurface } from './footsteps.ts';
import { SchoolInstruments } from './after-school-score.ts';
import { SchoolAudio } from './after-school-audio.ts';
import { TrainAudio, playReed, type TrainCue } from './last-train-audio.ts';
import { TownAudio, type TownCue } from './town-audio.ts';
import type { CrossingState } from './town-plan.ts';
import { NapAudio } from './nap-audio.ts';
import type { NapAmbient, NapCue } from './nap-play.ts';
import { TideAudio } from './tide-audio.ts';
import { PoolAudio } from './pool-audio.ts';
import type { PoolAmbient, PoolCue } from './pool-play.ts';
import { MistAudio, type MistAmbient } from './mist-audio.ts';
import { CableAudio } from './cable-audio.ts';
import type { CableAmbient, CableCue } from './cable-play.ts';
import { RocheAudio } from './roche-audio.ts';
import type { RocheAmbient, RocheCue } from './roche-play.ts';
import { SOUNDTRACK_TITLES, SUITE_METADATA, isSuiteScoreId, suiteStep, type SuiteNoteEvent } from './suite-scores.ts';
const BEAT = 60 / 64;
const CHORDS = [
  [48, 55, 59, 62, 64], // Cmaj9
  [45, 52, 55, 59, 60], // Am9
  [41, 48, 52, 55, 57], // Fmaj9
  [43, 50, 55, 57, 62], // Gsus9
];
// Eight unhurried bars: a small original music-box phrase above a soft pad.
const MELODY: (number | null)[] = [
  76, null, null, 79, null, null, 74, null,
  null, null, 71, null, 74, null, null, null,
  72, null, null, 76, null, 79, null, null,
  71, null, null, null, 69, null, null, null,
  69, null, null, 72, null, null, 76, null,
  null, null, 74, null, 72, null, null, null,
  74, null, null, 79, null, null, 81, null,
  79, null, null, 74, null, 71, null, null,
];
const frequency = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
type MixChannel = 'music' | 'ambience' | 'steps';

/** Original Web Audio score, sea ambience and distance-driven shoe sounds. */
export class Ambience {
  private context?: AudioContext;
  private master?: GainNode;
  private music?: GainNode;
  private sea?: GainNode;
  private seaFilter?: BiquadFilterNode;
  private bubbleBus?: GainNode;
  private nextBubble = 0;
  private summerBus?: GainNode;
  private schoolInstruments?: SchoolInstruments;
  private schoolBellPlayed=false;
  private schoolAudio?: SchoolAudio;
  private trainAudio?: TrainAudio;
  private townAudio?: TownAudio;
  private napAudio?: NapAudio;
  private poolAudio?: PoolAudio;
  private tideAudio?: TideAudio;
  private rocheAudio?: RocheAudio;
  private mistAudio?: MistAudio;
  private cableAudio?: CableAudio;
  /** Water between the music and the ears. */
  private poolVeil?: BiquadFilterNode;
  private steps?: GainNode;
  private reverbSend?: GainNode;
  private whiteNoise?: AudioBuffer;
  private pianoKeys = new Map<number, AudioBuffer>();
  private scoreBus?: GainNode;
  private scoreEffects: AudioNode[] = [];
  private retired = new Set<ReturnType<typeof setTimeout>>();
  private retiredEffects = new Set<AudioNode[]>();
  private cityBus?: GainNode;
  private rotorGain?: GainNode;
  private lastHarbourCall = -Infinity;
  private cityNodes: AudioNode[] = [];
  private rainGain?: GainNode;
  private weatherNodes: AudioNode[] = [];
  private location = 'hall';
  get soundtrack() {
    if (this.location === 'hall') return 'hall-afterglow';
    if (this.location === 'courtyard') return 'courtyard-lullaby';
    if (isSuiteScoreId(this.location)) return SUITE_METADATA[this.location].id;
    return 'dreamshore';
  }
  get soundtrackTitle() {
    return SOUNDTRACK_TITLES[this.soundtrack] ?? '落日未眠';
  }

  private headphones=false;
  wearHeadphones(on:boolean){
    if(on && this.location!=='horizon' && this.location!=='lagoon' && this.location!=='millennium-town')return;
    if(this.headphones===on)return;
    this.headphones=on;this.applySea();
    if(this.context&&this.music)this.music.gain.setTargetAtTime(this.levels.music*(on?1.27:1),this.context.currentTime,.28);
  }
  setLocation(location: string) {
    const previousScore=this.soundtrack;
    if(this.location!==location){
      this.wearHeadphones(false);
      this.resetGait();
    }
    this.location = location;
    if (location !== 'sunset' && this.context) {this.cityBus?.gain.setTargetAtTime(0, this.context.currentTime, .15);this.rainGain?.gain.setTargetAtTime(0,this.context.currentTime,.15);}
    if (previousScore===this.soundtrack || !this.context) return;
    this.resetScore();
    this.applySea();
    this.scheduleMusic();
  }

  private applySea() {
    const ctx = this.context;
    if (!ctx || !this.sea) return;
    const now = ctx.currentTime;
    if (this.location === 'sunset') {
      if (this.seaFilter) {
        this.seaFilter.type = 'lowpass';
        this.seaFilter.frequency.setTargetAtTime(420, now, .25);
        this.seaFilter.Q.setTargetAtTime(.7, now, .25);
      }
      this.sea.gain.setTargetAtTime(this.levels.ambience, now, .15);
      return;
    }
    if (isSuiteScoreId(this.location)) {
      const amb = SUITE_METADATA[this.location].ambience;
      if (this.seaFilter) {
        this.seaFilter.type = amb.mode === 'breeze' ? 'bandpass' : 'lowpass';
        this.seaFilter.frequency.setTargetAtTime(this.headphones?185:amb.cutoff, now, .25);
        this.seaFilter.Q.setTargetAtTime(amb.q, now, .25);
      }
      this.sea.gain.setTargetAtTime(this.levels.ambience * amb.gain*(this.headphones?.095:1), now, .15);
      return;
    }
    this.sea.gain.setTargetAtTime(0, now, .15);
  }

  private resetScore() {
    const ctx=this.context!;
    this.schoolAudio?.dispose();this.schoolAudio=undefined;
    this.trainAudio?.dispose();this.trainAudio=undefined;
    this.townAudio?.dispose();this.townAudio=undefined;
    this.napAudio?.dispose();this.napAudio=undefined;
    this.tideAudio?.dispose();this.tideAudio=undefined;
    this.rocheAudio?.dispose();this.rocheAudio=undefined;
    this.mistAudio?.dispose();this.mistAudio=undefined;
    this.cableAudio?.dispose();this.cableAudio=undefined;
    this.poolAudio?.dispose();this.poolAudio=undefined;this.poolVeil=undefined;
    this.schoolInstruments=undefined;this.schoolBellPlayed=false;
    this.summerBus?.gain.setTargetAtTime(0,ctx.currentTime,.036);
    this.summerBus=undefined;
    this.bubbleBus?.gain.setTargetAtTime(0,ctx.currentTime,.025);
    this.bubbleBus=undefined;
    if(this.scoreBus){
      const bus=this.scoreBus, nodes=this.scoreEffects;
      bus.gain.cancelScheduledValues(ctx.currentTime);
      bus.gain.setValueAtTime(1,ctx.currentTime);
      bus.gain.linearRampToValueAtTime(0,ctx.currentTime+.3);
      this.retiredEffects.add(nodes);
      const timer=setTimeout(()=>{nodes.forEach(n=>n.disconnect());this.retiredEffects.delete(nodes);this.retired.delete(timer);},400);
      this.retired.add(timer);
    }
    this.scoreBus=ctx.createGain();this.scoreBus.gain.setValueAtTime(0,ctx.currentTime);
    this.scoreBus.gain.linearRampToValueAtTime(1,ctx.currentTime+.35);
    const busNodes: AudioNode[] = [this.scoreBus];
    if (this.location === 'courtyard' || this.location === 'school' || this.location === 'after-school') {
      // Keep upper harmonics soft even in the reverb tail.
      const sleepFilter = ctx.createBiquadFilter();
      sleepFilter.type = 'lowpass';
      sleepFilter.frequency.value = this.location === 'after-school' ? 1680 : this.location === 'school' ? 640 : 460;
      sleepFilter.Q.value = .45;
      this.scoreBus.connect(sleepFilter).connect(this.music!);
      busNodes.push(sleepFilter);
    } else if (this.location === 'skylight-pool') {
      const veil = this.poolVeil = ctx.createBiquadFilter();
      veil.type = 'lowpass'; veil.frequency.value = 9000; veil.Q.value = .3;
      this.scoreBus.connect(veil).connect(this.music!);
      busNodes.push(veil);
    } else {
      this.scoreBus.connect(this.music!);
    }
    const suiteMeta = isSuiteScoreId(this.location) ? SUITE_METADATA[this.location] : undefined;
    if(suiteMeta?.ambience.mode==='depth'){
      // Follow the ambience fader and headphones, but retire this send with the room.
      this.bubbleBus=ctx.createGain();
      this.bubbleBus.connect(this.sea!);
      busNodes.push(this.bubbleBus);
      this.nextBubble=ctx.currentTime+1.1;
    }
    if(this.location==='after-school'){
      // Distant school bell only. The quiet wind and intermittent tree
      // sounds supply the outdoor ambience without a pitched insect loop.
      const outdoor=ctx.createGain(),distance=ctx.createBiquadFilter();
      distance.type='lowpass';distance.frequency.value=950;distance.Q.value=.42;
      outdoor.connect(distance).connect(this.sea!);
      this.summerBus=outdoor;busNodes.push(outdoor,distance);
      this.schoolInstruments=new SchoolInstruments();
      this.schoolAudio=new SchoolAudio(ctx,this.sea!,outdoor);
    }
    if(this.location==='last-train')this.trainAudio=new TrainAudio(ctx,this.sea!);
    if(this.location==='millennium-town')this.townAudio=new TownAudio(ctx,this.sea!);
    if(this.location==='nap-town')this.napAudio=new NapAudio(ctx,this.sea!);
    if(this.location==='tidal-eye')this.tideAudio=new TideAudio(ctx,this.sea!);
    if(this.location==='skylight-pool')this.poolAudio=new PoolAudio(ctx,this.sea!);
    if(this.location==='roche-limit')this.rocheAudio=new RocheAudio(ctx,this.sea!);
    if(this.location==='mistworks')this.mistAudio=new MistAudio(ctx,this.sea!);
    if(this.location==='cableway')this.cableAudio=new CableAudio(ctx,this.sea!);
    const reverb=ctx.createConvolver();
    const reverbSeconds = suiteMeta ? suiteMeta.reverbSeconds : this.location === 'courtyard' ? 4.2 : 3.6;
    const impulse=ctx.createBuffer(2,Math.floor(ctx.sampleRate*reverbSeconds),ctx.sampleRate);
    for(let c=0;c<2;c++){const data=impulse.getChannelData(c);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(1-i/data.length)**3*.34;}
    reverb.buffer=impulse;
    this.reverbSend=ctx.createGain();this.reverbSend.gain.value=suiteMeta ? suiteMeta.reverbSend : this.location === 'courtyard' ? .46 : this.soundtrack!=='dreamshore'?.22:.52;
    this.reverbSend.connect(reverb).connect(this.scoreBus);
    this.scoreEffects = [...busNodes, this.reverbSend, reverb];
    this.tick=0;this.nextNote=ctx.currentTime+.12;
    if (this.location === 'courtyard' || this.location === 'hall' || suiteMeta?.delayEcho === 0) return;
    const delay=ctx.createDelay(3);
    delay.delayTime.value=suiteMeta ? Math.min(2.5, suiteMeta.stepSeconds * 2 * suiteMeta.delayBeats * .5) : BEAT*.75;
    const feedback=ctx.createGain();feedback.gain.value=suiteMeta ? suiteMeta.delayFeedback : .22;
    const echo=ctx.createGain();echo.gain.value=suiteMeta ? suiteMeta.delayEcho : .16;
    this.reverbSend.connect(delay);delay.connect(feedback).connect(delay);delay.connect(echo).connect(this.scoreBus);
    this.scoreEffects.push(delay, feedback, echo);
  }
  private timer?: ReturnType<typeof setInterval>;
  private nextNote = 0;
  private tick = 0;
  private muted = false;
  private active = true;
  private travelled = 0;
  private foot = 0;
  private nextStride = .30;
  private lastStep = -Infinity;
  private stepBuffers = new Map<FootstepSurface, (AudioBuffer | undefined)[]>();
  private lastVariant = new Map<FootstepSurface, number>();
  private stepVoices = new Set<{source:AudioBufferSourceNode;gain:GainNode;pan:StereoPannerNode}>();

  private resetGait() { this.travelled=0;this.nextStride=.30; }
  private clearSteps() {
    for(const voice of this.stepVoices){voice.source.onended=null;voice.source.stop();voice.source.disconnect();voice.gain.disconnect();voice.pan.disconnect();}
    this.stepVoices.clear();this.resetGait();
  }
  private levels = { music: .65, ambience: .3, steps: .65 };
  enabled = false;

  private createContext: () => AudioContext;
  constructor(createContext: () => AudioContext = () => new AudioContext(),startMuted=false) { this.createContext = createContext;this.muted=startMuted; }

  async start() {
    if (!this.context) this.init();
    await this.context!.resume();
    this.enabled = !this.muted;
    this.applyMaster();
    this.scheduleMusic();
    if (!this.timer) this.timer = setInterval(() => this.scheduleMusic(), 100);
    return this.enabled;
  }

  async toggle() {
    this.muted = this.enabled;
    if(this.muted){this.clearSteps();this.schoolAudio?.stop();}
    return this.start();
  }

  setVolume(channel: MixChannel, value: number) {
    this.levels[channel] = Math.max(0, Math.min(1, value));
    const node = channel === 'music' ? this.music : channel === 'ambience' ? this.sea : this.steps;
    if (channel === 'ambience') {
      if(!this.levels.ambience)this.schoolAudio?.stop();
      this.applySea();
    }
    else if (node && this.context) node.gain.setTargetAtTime(this.levels[channel]*(channel==='music'&&this.headphones?1.27:1), this.context.currentTime, .12);
  }

  private sleepLevel=1;
  setSleepLevel(level:number){
    if(level===this.sleepLevel)return;
    this.sleepLevel=level;this.applyMaster();
  }

  suspendForSleep() {
    this.setActive(false);
    if(this.timer)clearInterval(this.timer);
    this.timer=undefined;
    void this.context?.suspend().catch(()=>{});
  }

  setActive(active: boolean) {
    this.active = active;
    this.resetGait();
    if(!active){this.clearSteps();this.schoolAudio?.stop();}
    this.applyMaster();
    if (active) this.scheduleMusic();
  }

  updateMovement(distance: number, surface: FootstepSurface | boolean = 'tile', running = false) {
    if (!this.context || this.context.state!=='running' || !this.enabled || !this.active || !Number.isFinite(distance) || distance < .0001 || distance > 2) {
      this.resetGait();
      return;
    }
    this.travelled += distance;
    if (this.travelled >= this.nextStride && this.context.currentTime-this.lastStep >= (running?.24:.32)) {
      this.travelled = 0;
      this.lastStep=this.context.currentTime;
      // Distance keeps cadence tied to actual walking, with unhurried natural stride variation.
      this.nextStride=(running?1.22:1.01)*(.96+Math.random()*.08);
      this.footstep(typeof surface==='boolean'?(surface?'rug':'tile'):surface,running);
    }
  }

  updateSchool(x:number,y:number,z:number,yaw:number){
    if(this.schoolAudio&&this.enabled&&this.active&&this.levels.ambience>0&&this.context?.state==='running')
      this.schoolAudio.update(x,y,z,yaw);
  }

  /** Rolling noise and rail joints follow the distance the train has actually covered. */
  updateTrain(metres:number,speed:number,z:number){
    if(this.trainAudio&&this.enabled&&this.active&&this.context?.state==='running')this.trainAudio.update(metres,speed,z);
  }
  trainCue(kind:TrainCue){
    if(this.trainAudio&&this.enabled&&this.active&&this.context?.state==='running')this.trainAudio.cue(kind);
  }
  updateTown(x:number,y:number,z:number,crossing:CrossingState,nightFactor:number){
    if(this.townAudio&&this.enabled&&this.active&&this.levels.ambience>0&&this.context?.state==='running')
      this.townAudio.update(x,y,z,crossing,nightFactor);
  }
  townCue(kind:TownCue){
    if(this.townAudio&&this.enabled&&this.active&&this.context?.state==='running')this.townAudio.cue(kind);
  }

  /** Cicadas, fans, breathing: all of it depends on where the player stands and which way they face. */
  updateNap(x:number,y:number,z:number,yaw:number,town:NapAmbient){
    if(this.napAudio&&this.enabled&&this.active&&this.context?.state==='running')this.napAudio.update(x,y,z,yaw,town);
  }
  /** The hall with the skylight: water near and far, and what it does to every sound once the ears are in it. */
  updatePool(x:number,y:number,z:number,yaw:number,hall:PoolAmbient){
    if(!this.poolAudio||!this.enabled||!this.active||this.context?.state!=='running')return;
    this.poolAudio.update(x,y,z,yaw,hall);
    this.poolVeil?.frequency.setTargetAtTime(9000*(1-hall.under)**2+360,this.context.currentTime,hall.under>.9?.05:.22);
  }
  updateTide(x:number,z:number,yaw:number,radio:boolean){
    if(this.tideAudio&&this.enabled&&this.active&&this.context?.state==='running')this.tideAudio.update(x,z,yaw,radio);
  }
  updateMist(x:number,z:number,yaw:number,city:MistAmbient){
    if(this.mistAudio&&this.enabled&&this.active&&this.context?.state==='running')this.mistAudio.update(x,z,yaw,city);
  }
  /** Two walls, the water between them, and car twelve on its rope. */
  updateCable(x:number,y:number,z:number,yaw:number,canyon:CableAmbient){
    if(this.cableAudio&&this.enabled&&this.active&&this.context?.state==='running')this.cableAudio.update(x,y,z,yaw,canyon);
  }
  cableCue(cue:CableCue){
    if(this.cableAudio&&this.enabled&&this.active&&this.context?.state==='running')this.cableAudio.cue(cue);
  }
  /** The hillside and the car on it. */
  updateRoche(x:number,y:number,z:number,yaw:number,road:RocheAmbient){
    if(this.rocheAudio&&this.enabled&&this.active&&this.context?.state==='running')this.rocheAudio.update(x,y,z,yaw,road);
  }
  rocheCue(cue:RocheCue){
    if(this.rocheAudio&&this.enabled&&this.active&&this.context?.state==='running')this.rocheAudio.cue(cue);
  }
  poolCue(cue:PoolCue){
    if(this.poolAudio&&this.enabled&&this.active&&this.context?.state==='running')this.poolAudio.cue(cue);
  }
  napCue(cue:NapCue){
    if(this.napAudio&&this.enabled&&this.active&&this.context?.state==='running')this.napAudio.cue(cue);
  }

  updateCity(time: number, outside: number, ferryDistance: number, ferryDeparting: boolean, helicopterDistance: number) {
    const ctx = this.context;
    if (!ctx || !this.sea || !this.enabled || !this.active || this.location !== 'sunset') return;
    if (!this.cityBus) {
      this.cityBus = ctx.createGain();
      this.cityBus.gain.value = 0;
      this.cityBus.connect(this.sea);
      const engine = ctx.createOscillator();
      engine.type = 'triangle';
      engine.frequency.value = 53;
      const engineGain = ctx.createGain();
      engineGain.gain.value = .018;
      engine.connect(engineGain).connect(this.cityBus);
      engine.start();
      const rotor = ctx.createOscillator();
      rotor.type = 'sine';
      rotor.frequency.value = 72;
      this.rotorGain = ctx.createGain();
      this.rotorGain.gain.value = 0;
      rotor.connect(this.rotorGain).connect(this.cityBus);
      rotor.start();
      this.cityNodes = [engine, engineGain, rotor, this.rotorGain, this.cityBus];
    }
    this.cityBus.gain.setTargetAtTime(.12 + outside * .65, ctx.currentTime, .3);
    this.rotorGain!.gain.setTargetAtTime(Number.isFinite(helicopterDistance) ? .022 * Math.exp(-helicopterDistance / 300) * (.65 + .35 * Math.sin(time * 24)) : 0, ctx.currentTime, .04);
    if (ferryDeparting && time - this.lastHarbourCall > 120) {
      this.lastHarbourCall = time;
      const horn = ctx.createOscillator();
      const envelope = ctx.createGain();
      horn.type = 'sine';
      horn.frequency.value = 146;
      envelope.gain.setValueAtTime(.0001, ctx.currentTime);
      envelope.gain.exponentialRampToValueAtTime(.065 * Math.exp(-ferryDistance / 400), ctx.currentTime + .25);
      envelope.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + 1.8);
      horn.connect(envelope).connect(this.cityBus);
      horn.onended = () => { horn.disconnect(); envelope.disconnect(); };
      horn.start();
      horn.stop(ctx.currentTime + 2);
    }
  }

  updateWeather(rain: number, sheltered: boolean) {
    const ctx=this.context;
    if(!ctx||!this.sea||!this.whiteNoise||!this.enabled||!this.active||this.location!=='sunset')return;
    if(!this.rainGain){
      const source=ctx.createBufferSource();source.buffer=this.whiteNoise;source.loop=true;
      const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=3200;
      this.rainGain=ctx.createGain();this.rainGain.gain.value=0;
      source.connect(filter).connect(this.rainGain).connect(this.sea);source.start();
      this.weatherNodes=[source,filter,this.rainGain];
    }
    this.rainGain.gain.setTargetAtTime(Math.max(0,Math.min(1,rain))*(sheltered?.035:.09),ctx.currentTime,.5);
  }

  dispose() {
    this.pianoKeys.clear();
    this.clearSteps();this.stepBuffers.clear();this.lastVariant.clear();this.lastStep=-Infinity;
    if (this.timer) clearInterval(this.timer);
    this.timer = undefined;
    this.retired.forEach(t=>clearTimeout(t));this.retired.clear();
    this.retiredEffects.forEach(nodes=>nodes.forEach(n=>n.disconnect()));this.retiredEffects.clear();
    this.scoreEffects.forEach(n=>n.disconnect());this.scoreEffects=[];this.scoreBus=undefined;
    this.schoolAudio?.dispose();this.schoolAudio=undefined;
    this.trainAudio?.dispose();this.trainAudio=undefined;
    this.townAudio?.dispose();this.townAudio=undefined;
    this.napAudio?.dispose();this.napAudio=undefined;
    this.tideAudio?.dispose();this.tideAudio=undefined;
    this.rocheAudio?.dispose();this.rocheAudio=undefined;
    this.mistAudio?.dispose();this.mistAudio=undefined;
    this.cableAudio?.dispose();this.cableAudio=undefined;
    this.poolAudio?.dispose();this.poolAudio=undefined;this.poolVeil=undefined;
    this.schoolInstruments=undefined;this.summerBus=undefined;
    this.cityNodes.forEach(node => node.disconnect());
    this.cityNodes = [];
    this.weatherNodes.forEach(node=>node.disconnect());this.weatherNodes=[];this.rainGain=undefined;
    this.seaFilter = undefined;
    this.bubbleBus = undefined;
    this.cityBus = undefined;
    this.rotorGain = undefined;
    void this.context?.close();
    this.context = undefined;
    this.enabled = false;
  }

  private applyMaster() {
    if (!this.master || !this.context) return;
    this.master.gain.setTargetAtTime(this.enabled && this.active ? .72*this.sleepLevel : 0, this.context.currentTime, .2);
  }

  private init() {
    const ctx = this.createContext(); this.context = ctx;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18; compressor.knee.value = 14;
    compressor.ratio.value = 3; compressor.attack.value = .012; compressor.release.value = .35;
    compressor.connect(ctx.destination);
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(compressor);
    this.music = ctx.createGain(); this.music.gain.value = this.levels.music*(this.headphones?1.27:1); this.music.connect(this.master);
    this.sea = ctx.createGain(); this.sea.gain.value = this.levels.ambience; this.sea.connect(this.master);
    this.steps = ctx.createGain(); this.steps.gain.value = this.levels.steps;
    const stepWarmth = ctx.createBiquadFilter(); stepWarmth.type = 'lowpass'; stepWarmth.frequency.value = 1350; stepWarmth.Q.value = .65;
    this.steps.connect(stepWarmth).connect(this.master);

    this.resetScore();

    this.whiteNoise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const white = this.whiteNoise.getChannelData(0);
    for (let i = 0; i < white.length; i++) white[i] = Math.random() * 2 - 1;
    const seaBuffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const seaData = seaBuffer.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < seaData.length; i++) {
      brown = (brown + Math.random() * .04 - .02) / 1.025;
      const seamFade = Math.min(1, i / 1000, (seaData.length - i - 1) / 1000);
      seaData[i] = brown * 4 * seamFade;
    }
    const ocean = ctx.createBufferSource(); ocean.buffer = seaBuffer; ocean.loop = true;
    const seaFilter = ctx.createBiquadFilter(); seaFilter.type = 'lowpass'; seaFilter.frequency.value = 420;
    this.seaFilter = seaFilter;
    const swell = ctx.createGain(); swell.gain.value = .34;
    ocean.connect(seaFilter).connect(swell).connect(this.sea); ocean.start();
    const tide = ctx.createOscillator(); tide.frequency.value = .075;
    const tideDepth = ctx.createGain(); tideDepth.gain.value = .12; tide.connect(tideDepth).connect(swell.gain); tide.start();
    this.applySea();
    this.nextNote = ctx.currentTime + .12;
  }

  private scheduleMusic() {
    const ctx = this.context;
    if (!ctx || !this.enabled || !this.active || ctx.state !== 'running') return;
    if (this.nextNote < ctx.currentTime) this.nextNote = ctx.currentTime + .08;
    // Schedule only a short horizon, independent of animation frame rate.
    while (this.nextNote < ctx.currentTime + .55) {
      if (this.location === 'hall') {
        const {chord, key} = hallBeat(this.tick);
        if (chord) this.pad(chord, this.nextNote, .014);
        if (key) this.pianoNote(key[1], key[2], this.nextNote);
        this.tick = (this.tick + 1) % HALL_LOOP_BEATS;
        this.nextNote += HALL_BEAT;
        continue;
      }
      if (this.location === 'courtyard') {
        const sleepChord = courtyardPad(this.tick);
        if (sleepChord) this.pad([...sleepChord], this.nextNote, .019, 4.2, 6.5, 5.8, 340, 'sine');
        const note = courtyardStep(this.tick);
        if (note) this.pianoNote(note[1], note[2], this.nextNote, .038);
        this.tick = (this.tick + 1) % COURTYARD_LOOP_STEPS;
        this.nextNote += COURTYARD_PULSE;
        continue;
      }
      if (isSuiteScoreId(this.location)) {
        const meta = SUITE_METADATA[this.location];
        const event = suiteStep(this.location, this.tick);
        // Leave the melody's first rest for a single, distant end-of-day
        // signal. Don't ring again each time the arrangement wraps around.
        if(this.summerBus&&!this.schoolBellPlayed&&this.tick>=12&&this.tick<=15){
          const fundamental=frequency([67,62,64,59][this.tick-12]);
          for(const [ratio,level] of [[1,.072],[2.004,.006]]){
            const osc=ctx.createOscillator(),gain=ctx.createGain(),at=this.nextNote;
            osc.frequency.value=fundamental*ratio;
            gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.064);
            gain.gain.exponentialRampToValueAtTime(.00001,at+2.55);
            osc.connect(gain).connect(this.summerBus);osc.start(at);osc.stop(at+2.6);
            osc.onended=()=>{osc.disconnect();gain.disconnect();};
          }
          if(this.tick===15)this.schoolBellPlayed=true;
        }
        if (event.pad) {
          this.pad(
            [...event.pad.notes],
            this.nextNote,
            event.pad.level,
            event.pad.attack,
            event.pad.hold,
            event.pad.release,
            event.pad.cutoff,
            this.location === 'school' || this.location === 'lagoon' || this.location === 'after-school' ? 'crossfade' : 'standard',
          );
        }
        for (const note of event.notes) this.playSuiteNote(note, this.nextNote);
        if(this.bubbleBus && this.nextNote>=this.nextBubble){
          this.bubbleTrail(this.nextNote,this.bubbleBus);
          this.nextBubble=this.nextNote+4+Math.random()*7;
        }
        this.tick = (this.tick + 1) % meta.loopSteps;
        this.nextNote += meta.stepSeconds;
        continue;
      }
      if (this.tick % 16 === 0) this.pad(CHORDS[Math.floor(this.tick / 16) % CHORDS.length], this.nextNote);
      const note = MELODY[this.tick % MELODY.length];
      if (note !== null) this.bell(note, this.nextNote, Math.sin(this.tick * 1.7) * .3);
      this.tick = (this.tick + 1) % MELODY.length;
      this.nextNote += BEAT / 2;
    }
  }

  private bubbleTrail(time:number, bus:GainNode) {
    const ctx=this.context!;
    const side=Math.random()*1.3-.65;
    const count=2+Math.floor(Math.random()*3);
    // A short, rising resonance as each air pocket breaks free outside the glass.
    for(let i=0;i<count;i++){
      const osc=ctx.createOscillator(), gain=ctx.createGain(), pan=ctx.createStereoPanner();
      const hz=240+Math.random()*245+i*36, length=.085+Math.random()*.105;
      osc.type='sine';
      osc.frequency.setValueAtTime(hz,time);
      osc.frequency.exponentialRampToValueAtTime(hz*1.23,time+length*.65);
      gain.gain.setValueAtTime(0,time);
      gain.gain.linearRampToValueAtTime(.028+Math.random()*.023,time+.007);
      gain.gain.exponentialRampToValueAtTime(.0001,time+length);
      pan.pan.value=side+i*.035;
      osc.connect(gain).connect(pan).connect(bus);
      osc.onended=()=>{osc.disconnect();gain.disconnect();pan.disconnect();};
      osc.start(time);osc.stop(time+length+.01);
      time+=.055+Math.random()*.135;
    }
  }

  wakeDesktop(){
    const ctx=this.context;
    if(!ctx||!this.enabled||!this.active||ctx.state!=='running')return;
    if(this.location==='lagoon'){
      this.rhodesNote(61,ctx.currentTime+.04,.027,1.6,-.12);
      this.rhodesNote(68,ctx.currentTime+.16,.022,1.8,0);
      this.dropletNote(71,ctx.currentTime+.31,.014,2.25,.14);
      return;
    }
    if(this.location!=='horizon')return;
    for(const [seconds,key] of [[.04,69],[.136,76],[.26,78]]){
      this.pianoNote(key,.235,ctx.currentTime+seconds,.024);
    }
  }
  playPianoKey(midi:number){
    if(!this.context||!this.enabled||!this.active||this.context.state!=='running'||
      !Number.isInteger(midi)||midi<21||midi>108)return;
    this.pianoNote(midi,.42,this.context.currentTime);
  }

  private pianoNote(midi: number, touch: number, time: number, attack = 0) {
    const ctx = this.context!;
    const root = pianoRoot(midi);
    let buffer = this.pianoKeys.get(root);
    if (!buffer) {
      const samples = renderPianoKey(root);
      buffer = ctx.createBuffer(1, samples.length, PIANO_RATE);
      buffer.getChannelData(0).set(samples);
      this.pianoKeys.set(root, buffer);
    }
    const hammer = ctx.createBufferSource();
    hammer.buffer = buffer;
    hammer.playbackRate.value = 2 ** ((midi - root) / 12);
    const level = ctx.createGain();
    const targetGain = .24 * touch ** 1.4;
    if (attack > 0) {
      level.gain.setValueAtTime(0, time);
      level.gain.linearRampToValueAtTime(targetGain, time + attack);
    } else {
      level.gain.value = targetGain;
    }
    const pan = ctx.createStereoPanner();
    pan.pan.value = (midi - 57) * .012;
    hammer.connect(level).connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    hammer.onended = () => { hammer.disconnect(); level.disconnect(); pan.disconnect(); };
    hammer.start(time);
  }

  private playSuiteNote(note: SuiteNoteEvent, time: number) {
    switch (note.voice) {
      case 'felt':
      case 'nylon':
        this.schoolInstruments?.play(this.context!,note.voice,note,time,this.scoreBus!,this.reverbSend!);
        return;
      case 'reed':
        playReed(this.context!,note,time,this.scoreBus!,this.reverbSend!);
        return;
      case 'piano':
        this.pianoNote(note.midi, note.volume, time, this.location === 'school' ? .095 : 0);
        return;
      case 'bell':
        this.bell(note.midi, time, note.pan, note.volume, note.duration);
        return;
      case 'harp':
      case 'koto':
        this.pluckNote(note.midi, time, note.voice, note.volume, note.duration, note.pan);
        return;
      case 'flute':
        this.fluteNote(note.midi, time, note.volume, note.duration, note.pan);
        return;
      case 'droplet':
        this.dropletNote(note.midi, time, note.volume, note.duration, note.pan);
        return;
      case 'rhodes':
        this.rhodesNote(note.midi, time, note.volume, note.duration, note.pan);
        return;
      case 'kalimba':
        this.kalimbaNote(note.midi, time, note.volume, note.duration, note.pan);
        return;
      case 'bass':
        this.bassNote(note.midi, time, note.volume, note.duration, note.pan);
        return;
    }
  }

  private pluckNote(note: number, time: number, kind: 'harp' | 'koto', volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.25, duration);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + (kind === 'koto' ? .007 : .014));
    envelope.gain.exponentialRampToValueAtTime(.0001, time + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = kind === 'koto' ? 1.4 : .7;
    filter.frequency.setValueAtTime(kind === 'koto' ? 3600 : 2100, time);
    filter.frequency.exponentialRampToValueAtTime(kind === 'koto' ? 980 : 620, time + Math.min(.75, dur * .6));
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    envelope.connect(filter).connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    const specs = kind === 'koto'
      ? [{ ratio: 1, gain: 1, type: 'triangle' as const }, { ratio: 2.001, gain: .28, type: 'sine' as const }, { ratio: 3.004, gain: .11, type: 'sine' as const }]
      : [{ ratio: 1, gain: 1, type: 'triangle' as const }, { ratio: 2, gain: .18, type: 'sine' as const }];
    const partials = specs.map(({ ratio, gain, type }) => {
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      osc.type = type;
      osc.frequency.value = frequency(note) * ratio;
      level.gain.value = gain;
      osc.connect(level).connect(envelope);
      osc.start(time);
      osc.stop(time + dur + .04);
      return { osc, level };
    });
    partials[0].osc.onended = () => {
      partials.forEach(({ osc, level }) => { osc.disconnect(); level.disconnect(); });
      envelope.disconnect(); filter.disconnect(); pan.disconnect();
    };
  }

  private fluteNote(note: number, time: number, volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.35, duration);
    const attack = Math.min(.16, dur * .28);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + attack);
    envelope.gain.setValueAtTime(volume * .88, time + dur * .72);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + dur + .35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1750;
    filter.Q.value = .45;
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    envelope.connect(filter).connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    const voices = [-3.5, 3.5].map((detune, idx) => {
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency(note) * (idx === 0 ? 1 : 2);
      osc.detune.value = detune;
      level.gain.value = idx === 0 ? 1 : .12;
      osc.connect(level).connect(envelope);
      osc.start(time);
      osc.stop(time + dur + .4);
      return { osc, level };
    });
    voices[0].osc.onended = () => {
      voices.forEach(({ osc, level }) => { osc.disconnect(); level.disconnect(); });
      envelope.disconnect(); filter.disconnect(); pan.disconnect();
    };
  }

  private dropletNote(note: number, time: number, volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.4, duration);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + .018);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2300;
    filter.Q.value = .8;
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    envelope.connect(filter).connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    const partials = [
      { ratio: 1, gain: 1 },
      { ratio: 2.756, gain: .09 },
      { ratio: 4.01, gain: .028 },
    ].map(({ ratio, gain }) => {
      const osc = ctx.createOscillator();
      const level = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency(note) * ratio;
      level.gain.value = gain;
      osc.connect(level).connect(envelope);
      osc.start(time);
      osc.stop(time + dur + .05);
      return { osc, level };
    });
    partials[0].osc.onended = () => {
      partials.forEach(({ osc, level }) => { osc.disconnect(); level.disconnect(); });
      envelope.disconnect(); filter.disconnect(); pan.disconnect();
    };
  }

  private rhodesNote(note: number, time: number, volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.35, duration);
    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0, time);
    bodyEnv.gain.linearRampToValueAtTime(volume, time + .012);
    bodyEnv.gain.exponentialRampToValueAtTime(.0001, time + dur);
    const tineEnv = ctx.createGain();
    tineEnv.gain.setValueAtTime(0, time);
    tineEnv.gain.linearRampToValueAtTime(volume * .26, time + .006);
    tineEnv.gain.exponentialRampToValueAtTime(.0001, time + Math.min(.55, dur * .45));
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2800;
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    bodyEnv.connect(filter);
    tineEnv.connect(filter);
    filter.connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = frequency(note);
    body.connect(bodyEnv);
    const tine = ctx.createOscillator();
    tine.type = 'sine';
    tine.frequency.value = frequency(note) * 3.002;
    tine.connect(tineEnv);
    body.start(time); body.stop(time + dur + .04);
    tine.start(time); tine.stop(time + Math.min(.6, dur + .04));
    body.onended = () => {
      body.disconnect(); tine.disconnect(); bodyEnv.disconnect(); tineEnv.disconnect();
      filter.disconnect(); pan.disconnect();
    };
  }

  private kalimbaNote(note: number, time: number, volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.25, duration);
    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0, time);
    bodyEnv.gain.linearRampToValueAtTime(volume, time + .008);
    bodyEnv.gain.exponentialRampToValueAtTime(.0001, time + dur);
    const clickEnv = ctx.createGain();
    clickEnv.gain.setValueAtTime(0, time);
    clickEnv.gain.linearRampToValueAtTime(volume * .18, time + .004);
    clickEnv.gain.exponentialRampToValueAtTime(.0001, time + .085);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1850;
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    bodyEnv.connect(filter);
    clickEnv.connect(filter);
    filter.connect(pan);
    pan.connect(this.scoreBus!);
    pan.connect(this.reverbSend!);
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.value = frequency(note);
    body.connect(bodyEnv);
    const bar = ctx.createOscillator();
    bar.type = 'sine';
    bar.frequency.value = frequency(note) * 3.98;
    bar.connect(clickEnv);
    body.start(time); body.stop(time + dur + .04);
    bar.start(time); bar.stop(time + .11);
    body.onended = () => {
      body.disconnect(); bar.disconnect(); bodyEnv.disconnect(); clickEnv.disconnect();
      filter.disconnect(); pan.disconnect();
    };
  }

  private bassNote(note: number, time: number, volume: number, duration: number, stereo: number) {
    const ctx = this.context!;
    const dur = Math.max(.4, duration);
    const envelope = ctx.createGain();
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + .04);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    const pan = ctx.createStereoPanner();
    pan.pan.value = stereo;
    envelope.connect(filter).connect(pan);
    pan.connect(this.scoreBus!);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = frequency(note);
    osc.connect(envelope);
    osc.start(time);
    osc.stop(time + dur + .05);
    osc.onended = () => { osc.disconnect(); envelope.disconnect(); filter.disconnect(); pan.disconnect(); };
  }

  private pad(notes: number[], time: number, level = .027, attack = 2.3, hold = BEAT * 6, release = BEAT * 5, cutoff = 900, style: 'standard' | 'sine' | 'crossfade' = 'standard') {
    const pureSine = style !== 'standard';
    const ctx = this.context!;
    const end = hold + release;
    const center = (notes.length - 1) / 2;
    notes.forEach((note, index) => {
      const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = cutoff + index * (pureSine ? 30 : 80); filter.Q.value = .35;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(level, time + attack);
      gain.gain.setValueAtTime(level, time + hold);
      if (style === 'crossfade') gain.gain.linearRampToValueAtTime(0, time + end);
      else gain.gain.exponentialRampToValueAtTime(.0001, time + end);
      const pan = ctx.createStereoPanner(); pan.pan.value = (index - center) * .22;
      gain.connect(filter).connect(pan); pan.connect(this.scoreBus!); pan.connect(this.reverbSend!);
      const oscillators = [-4, 4].map(detune => {
        const osc = ctx.createOscillator(); osc.type = pureSine || index % 2 ? 'sine' : 'triangle';
        osc.frequency.value = frequency(note); osc.detune.value = detune;
        osc.connect(gain); osc.start(time); osc.stop(time + end + .1);
        return osc;
      });
      oscillators[1].onended = () => { oscillators.forEach(osc => osc.disconnect()); gain.disconnect(); filter.disconnect(); pan.disconnect(); };
    });
  }

  private bell(note: number, time: number, stereo: number, volume = .065, duration = 3.8) {
    const ctx = this.context!;
    const envelope = ctx.createGain(); envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(volume, time + .012);
    envelope.gain.exponentialRampToValueAtTime(.0001, time + duration);
    const pan = ctx.createStereoPanner(); pan.pan.value = stereo;
    envelope.connect(pan); pan.connect(this.scoreBus!); pan.connect(this.reverbSend!);
    const partials = [1, 2.002, 3.01].map((ratio, index) => {
      const osc = ctx.createOscillator(); osc.type = 'sine'; osc.frequency.value = frequency(note) * ratio;
      const level = ctx.createGain(); level.gain.value = [1, .14, .035][index];
      osc.connect(level).connect(envelope); osc.start(time); osc.stop(time + duration + .2);
      return { osc, level };
    });
    partials[0].osc.onended = () => { partials.forEach(({ osc, level }) => { osc.disconnect(); level.disconnect(); }); envelope.disconnect(); pan.disconnect(); };
  }

  private footstep(surface: FootstepSurface, running: boolean) {
    const ctx=this.context!;
    let buffers=this.stepBuffers.get(surface);
    if(!buffers){buffers=new Array(FOOTSTEP_VARIANTS);this.stepBuffers.set(surface,buffers);}
    // Choose among all variants except the last one; avoid a repeating left/right pair.
    const previous=this.lastVariant.get(surface)??-1;
    let variant=Math.floor(Math.random()*(FOOTSTEP_VARIANTS-(previous<0?0:1)));
    if(previous>=0&&variant>=previous)variant++;
    this.lastVariant.set(surface,variant);
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    // Build only the selected short grain; don't stall the first step generating a bank.
    if(!buffers[variant]){
      const samples=synthesizeFootstep(surface,variant),buffer=ctx.createBuffer(1,samples.length,FOOTSTEP_RATE);
      buffer.getChannelData(0).set(samples);buffers[variant]=buffer;
    }
    const rightFoot = this.foot++ % 2 === 1;
    source.buffer=buffers[variant]!;
    source.playbackRate.value=(running?1.08:1)*(rightFoot?1.01:.97)*(.97+Math.random()*.06);
    gain.gain.value=(running?.46:.34)*(rightFoot?1.03:.96)*(.92+Math.random()*.16);
    pan.pan.value=(rightFoot?1:-1)*(.045+Math.random()*.02);
    source.connect(gain).connect(pan).connect(this.steps!);
    const voice={source,gain,pan};this.stepVoices.add(voice);
    source.onended=()=>{source.disconnect();gain.disconnect();pan.disconnect();this.stepVoices.delete(voice);};
    source.start(ctx.currentTime);
  }
}
