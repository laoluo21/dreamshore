import type { SuiteNoteEvent, SuiteSoundtrackMeta, SuiteStepResult } from './suite-scores.ts';
import { RAIL_Z, ROUNDABOUT, type CrossingState } from './town-plan.ts';

/**
 * Original 2000s Summer Nostalgia Score for Room 14 · 千禧十字镇:
 * 《千禧盛夏 · 2002》 — G Major / Lydian, 72 BPM (16 bars = 128 eighth-note steps).
 * 8 lush harmonic phrases blending warm electric Rhodes, plucked summer guitar,
 * sparkling Frutiger celesta chimes, and soft bass.
 */
export const townMeta: SuiteSoundtrackMeta = {
  id: 'millennium-summer-2002',
  title: '千禧盛夏 · 2002',
  stepSeconds: 60 / 72 / 2, // ~0.4167s per eighth note (calm nostalgic summer pulse)
  loopSteps: 128,
  reverbSeconds: 3.2,
  reverbSend: 0.34,
  delayBeats: 1.5,
  delayFeedback: 0.14,
  delayEcho: 0.085,
  ambience: { mode: 'breeze', cutoff: 640, q: 0.58, gain: 0.18 },
};

type LeadNote = [stepInPhrase: number, midi: number, durBeats: number];

// 8 phrases × 16 eighth-notes = 128 steps.
// Progression: Gmaj7 -> D/F# -> Em9 -> Bm7 -> Cmaj7 -> G/B -> Am9 -> D9sus4
const PHRASES: readonly { chord: readonly number[]; bass: number; lead: readonly LeadNote[]; sparkle?: number }[] = [
  { chord: [55, 62, 66, 71], bass: 43, lead: [[0, 74, 2.5], [3, 76, 1.5], [6, 79, 4.0], [12, 78, 2.5]], sparkle: 86 },
  { chord: [54, 62, 66, 69], bass: 42, lead: [[0, 74, 3.0], [4, 73, 1.5], [6, 74, 4.5], [12, 71, 2.5]] },
  { chord: [52, 59, 66, 67], bass: 40, lead: [[0, 71, 2.5], [3, 74, 1.5], [6, 76, 3.5], [10, 74, 2.0], [13, 71, 2.5]], sparkle: 83 },
  { chord: [47, 54, 62, 66], bass: 47, lead: [[0, 69, 3.5], [6, 71, 2.5], [10, 74, 4.5]] },
  { chord: [48, 55, 59, 64], bass: 48, lead: [[0, 76, 3.0], [4, 74, 1.5], [6, 71, 3.5], [11, 74, 3.5]], sparkle: 88 },
  { chord: [47, 55, 62, 67], bass: 47, lead: [[0, 79, 2.5], [4, 78, 2.0], [8, 74, 4.5]] },
  { chord: [45, 55, 59, 64], bass: 45, lead: [[0, 72, 2.5], [3, 74, 1.5], [6, 76, 3.5], [11, 74, 3.0]] },
  { chord: [50, 57, 62, 67], bass: 50, lead: [[0, 74, 3.5], [6, 73, 2.0], [10, 69, 4.5]], sparkle: 81 },
];

export function townStep(tick: number): SuiteStepResult {
  const { loopSteps, stepSeconds } = townMeta;
  const step = ((tick % loopSteps) + loopSteps) % loopSteps;
  const phraseIdx = Math.floor(step / 16);
  const beat = step % 16;
  const phrase = PHRASES[phraseIdx];
  const notes: SuiteNoteEvent[] = [];

  // Warm grounded bass pulse on beats 0 and 8
  if (beat === 0 || beat === 8) {
    notes.push({
      voice: 'bass',
      midi: phrase.bass,
      volume: beat === 0 ? 0.082 : 0.056,
      duration: stepSeconds * 6.5,
      pan: -0.06,
    });
  }

  // Breezy sunlit acoustic/rhodes arpeggio pulse every 2 steps
  if (beat % 2 === 0) {
    const arpIdx = [0, 2, 1, 3, 2, 1, 3, 2][(beat / 2) % 8];
    const midi = phrase.chord[arpIdx];
    notes.push({
      voice: beat % 4 === 0 ? 'rhodes' : 'harp',
      midi,
      volume: beat % 4 === 0 ? 0.042 : 0.026,
      duration: stepSeconds * 3.8,
      pan: -0.28 + arpIdx * 0.16,
    });
  }

  // Nostalgic lyrical melody floating above
  const leadHit = phrase.lead.find(([at]) => at === beat);
  if (leadHit) {
    notes.push({
      voice: phraseIdx % 2 === 0 ? 'rhodes' : 'kalimba',
      midi: leadHit[1],
      volume: phraseIdx % 2 === 0 ? 0.068 : 0.052,
      duration: leadHit[2] * stepSeconds * 0.95,
      pan: 0.14,
    });
  }

  // Shimmering Frutiger summer bell sparkle on alternate phrase cadences
  if (beat === 14 && phrase.sparkle) {
    notes.push({
      voice: 'bell',
      midi: phrase.sparkle,
      volume: 0.016,
      duration: 2.9,
      pan: -0.26,
    });
  }

  const pad =
    beat === 0
      ? {
          notes: phrase.chord,
          level: 0.0068,
          attack: 1.5,
          hold: 16 * stepSeconds - 1.2,
          release: 2.4,
          cutoff: 660,
        }
      : undefined;

  return { pad, notes };
}

export type TownCue = 'clock' | 'soda' | 'tv' | 'ride' | 'phone';

/**
 * Spatial ambient sound engine for Room 14 · 千禧十字镇:
 * - Summer cicada chorus (fades into serene crickets as Clock Tower shifts to night!)
 * - Spatial fountain & lotus pond splash modulated by player distance
 * - Synchronized live railway crossing bell (`叮-叮-叮`) & express train rumble/horn
 * - Tactile interactive sound cues (Westminster chime, soda fizz pop, CRT click, kiddie jingle, IC payphone tone)
 */
export class TownAudio {
  private ctx: AudioContext;
  private bus: GainNode;
  private cicadaGain: GainNode;
  private waterGain: GainNode;
  private trainGain: GainNode;
  private cicadaSrc: AudioBufferSourceNode;
  private waterSrc: AudioBufferSourceNode;
  private trainSrc: AudioBufferSourceNode;
  private noiseBuf: AudioBuffer;
  private nodes: AudioNode[];
  private lastUpdate = -Infinity;
  private lastBellAt = -Infinity;
  private lastHornPhase = -1;

  constructor(ctx: AudioContext, send: AudioNode) {
    this.ctx = ctx;
    this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < data.length; i++) {
      const w = Math.random() * 2 - 1;
      lp = lp * 0.94 + w * 0.18;
      data[i] = lp * 2.2;
    }

    this.bus = ctx.createGain();
    this.bus.gain.setValueAtTime(0, ctx.currentTime);
    this.bus.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.0);
    this.bus.connect(send);

    // 1) Summer cicada/cricket textured shimmer
    const cicadaSrc = ctx.createBufferSource();
    this.cicadaSrc = cicadaSrc;
    cicadaSrc.buffer = this.noiseBuf;
    cicadaSrc.loop = true;
    const cicadaFilter = ctx.createBiquadFilter();
    cicadaFilter.type = 'bandpass';
    cicadaFilter.frequency.value = 4350;
    cicadaFilter.Q.value = 4.2;
    this.cicadaGain = ctx.createGain();
    this.cicadaGain.gain.value = 0.018;
    cicadaSrc.connect(cicadaFilter).connect(this.cicadaGain).connect(this.bus);
    cicadaSrc.start();

    // 2) Spatial fountain & lotus pond splash
    const waterSrc = ctx.createBufferSource();
    this.waterSrc = waterSrc;
    waterSrc.buffer = this.noiseBuf;
    waterSrc.loop = true;
    const waterFilter = ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 1180;
    waterFilter.Q.value = 0.7;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;
    waterSrc.connect(waterFilter).connect(this.waterGain).connect(this.bus);
    waterSrc.start();

    // 3) Passing express train low rumble
    const trainSrc = ctx.createBufferSource();
    this.trainSrc = trainSrc;
    trainSrc.buffer = this.noiseBuf;
    trainSrc.loop = true;
    const trainFilter = ctx.createBiquadFilter();
    trainFilter.type = 'lowpass';
    trainFilter.frequency.value = 170;
    this.trainGain = ctx.createGain();
    this.trainGain.gain.value = 0;
    trainSrc.connect(trainFilter).connect(this.trainGain).connect(this.bus);
    trainSrc.start();

    this.nodes = [
      cicadaSrc, cicadaFilter, this.cicadaGain,
      waterSrc, waterFilter, this.waterGain,
      trainSrc, trainFilter, this.trainGain,
      this.bus,
    ];
  }

  update(x: number, y: number, z: number, crossing: CrossingState, nightFactor: number) {
    const now = this.ctx.currentTime;
    if (!Number.isFinite(x + y + z) || now - this.lastUpdate < 0.05) return;
    this.lastUpdate = now;

    // Attenuate outdoor cicadas indoors & gently lower at night
    const indoors = x < -11.5 && x > -41.5 && z < -14.2 && z > -28.0 && y < 3.5;
    const cicadaTarget = (indoors ? 0.004 : 0.022) * (1 - nightFactor * 0.65) * (0.85 + 0.15 * Math.sin(now * 2.1));
    this.cicadaGain.gain.setTargetAtTime(cicadaTarget, now, 0.3);

    // Spatial distance to Roundabout Fountain (0, -36) & Park Lotus Pond (35.5, -15.7)
    const dFountain = Math.hypot(x - ROUNDABOUT.x, z - ROUNDABOUT.z);
    const dPond = Math.hypot(x - 35.5, z + 15.7);
    const dWater = Math.min(dFountain, dPond);
    const waterLevel = indoors ? 0 : 0.16 * Math.exp(-dWater / 16);
    this.waterGain.gain.setTargetAtTime(waterLevel, now, 0.25);

    // Live crossing bell (`叮-叮-叮`) every 0.58s while warning gate lowers
    const dRail = Math.hypot(x, z - RAIL_Z);
    if (crossing.bell && dRail < 58 && now - this.lastBellAt > 0.56) {
      this.lastBellAt = now;
      const att = Math.exp(-dRail / 28);
      this.ringBell(now + 0.01, 0.065 * att);
    }

    // Passing Express Train low rumble & distant air horn when entering town!
    if (crossing.trainX !== null) {
      const dTrain = Math.hypot(x - crossing.trainX, z - RAIL_Z);
      const rumble = 0.42 * Math.exp(-dTrain / 34) * (indoors ? 0.35 : 1);
      this.trainGain.gain.setTargetAtTime(rumble, now, 0.15);
      // Warm two-tone diesel horn as train enters from West (-95..-70)
      if (crossing.trainX > -98 && crossing.trainX < -72 && Math.abs(crossing.phase - this.lastHornPhase) > 10) {
        this.lastHornPhase = crossing.phase;
        this.trainHorn(now + 0.02, 0.055 * Math.exp(-dRail / 45));
      }
    } else {
      this.trainGain.gain.setTargetAtTime(0, now, 0.25);
    }
  }

  private ringBell(at: number, level: number) {
    for (const [hz, gain] of [[1046, 1.0], [2190, 0.45]] as const) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = hz;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level * gain, at + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.48);
      osc.connect(g).connect(this.bus);
      osc.onended = () => {
        osc.disconnect();
        g.disconnect();
      };
      osc.start(at);
      osc.stop(at + 0.52);
    }
  }

  private trainHorn(at: number, level: number) {
    for (const hz of [233, 293.6]) {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = hz;
      filt.type = 'lowpass';
      filt.frequency.value = 620;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level, at + 0.18);
      g.gain.setValueAtTime(level * 0.85, at + 0.95);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 1.55);
      osc.connect(filt).connect(g).connect(this.bus);
      osc.onended = () => {
        osc.disconnect();
        filt.disconnect();
        g.disconnect();
      };
      osc.start(at);
      osc.stop(at + 1.6);
    }
  }

  cue(kind: TownCue) {
    const now = this.ctx.currentTime + 0.015;
    if (kind === 'clock') {
      // Resonant 4-note Westminster town clock chime
      const notes = [76, 72, 74, 67]; // E5 -> C5 -> D5 -> G4
      notes.forEach((midi, idx) => {
        const at = now + idx * 0.42;
        const hz = 440 * 2 ** ((midi - 69) / 12);
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = hz;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.095, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 2.2);
        osc.connect(g).connect(this.bus);
        osc.onended = () => {
          osc.disconnect();
          g.disconnect();
        };
        osc.start(at);
        osc.stop(at + 2.3);
      });
      return;
    }
    if (kind === 'soda') {
      // Crisp bottle cap pop + fizzy effervescence
      const pop = this.ctx.createOscillator();
      const pg = this.ctx.createGain();
      pop.frequency.setValueAtTime(320, now);
      pop.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      pg.gain.setValueAtTime(0.14, now);
      pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
      pop.connect(pg).connect(this.bus);
      pop.onended = () => {
        pop.disconnect();
        pg.disconnect();
      };
      pop.start(now);
      pop.stop(now + 0.07);

      const fizz = this.ctx.createBufferSource();
      fizz.buffer = this.noiseBuf;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3400;
      const fg = this.ctx.createGain();
      fg.gain.setValueAtTime(0, now + 0.03);
      fg.gain.linearRampToValueAtTime(0.28, now + 0.09);
      fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      fizz.connect(hp).connect(fg).connect(this.bus);
      fizz.onended = () => {
        fizz.disconnect();
        hp.disconnect();
        fg.disconnect();
      };
      fizz.start(now + 0.03);
      fizz.stop(now + 0.6);
      return;
    }
    if (kind === 'ride') {
      // Cheerful 2000s toy kiddie-ride melody ("爸爸的爸爸叫爷爷" rhythm feel)
      const melody = [72, 76, 79, 76, 79, 84];
      melody.forEach((m, i) => {
        const at = now + i * 0.17;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.value = 440 * 2 ** ((m - 69) / 12);
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.042, at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
        osc.connect(lp).connect(g).connect(this.bus);
        osc.onended = () => {
          osc.disconnect();
          lp.disconnect();
          g.disconnect();
        };
        osc.start(at);
        osc.stop(at + 0.25);
      });
      return;
    }
    if (kind === 'phone') {
      // Classic 450 Hz Chinese payphone dial tone
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 450;
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.055, now + 0.04);
      g.gain.setValueAtTime(0.055, now + 0.72);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
      osc.connect(g).connect(this.bus);
      osc.onended = () => {
        osc.disconnect();
        g.disconnect();
      };
      osc.start(now);
      osc.stop(now + 0.96);
      return;
    }
    // 'tv' — subtle CRT channel click
    const click = this.ctx.createBufferSource();
    click.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1900;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(0.24, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    click.connect(bp).connect(cg).connect(this.bus);
    click.onended = () => {
      click.disconnect();
      bp.disconnect();
      cg.disconnect();
    };
    click.start(now);
    click.stop(now + 0.13);
  }

  dispose() {
    const now = this.ctx.currentTime;
    const nodes = this.nodes;
    this.bus.gain.cancelScheduledValues(now);
    this.bus.gain.setTargetAtTime(0, now, 0.06);
    this.cicadaSrc.onended = () => nodes.forEach(n => n.disconnect());
    for (const src of [this.cicadaSrc, this.waterSrc, this.trainSrc]) {
      try {
        src.stop(now + 0.35);
      } catch {
        /* already stopped */
      }
    }
  }
}
