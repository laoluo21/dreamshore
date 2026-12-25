// 《楼上的灯慢慢熄了》 — deep-sleep nocturnal lullaby in D major.
// 40 BPM (0.75s eighth-note pulse), 16 slow breathing bars (96s seamless loop).
// Keeps the warm low bass register as the anchor while keeping every response note
// soft and below B3 (MIDI 59), eliminating bright high-frequency transients for bedtime listening.
export const COURTYARD_PULSE = 60 / 40 / 2;
type PianoEvent = readonly [eighth: number, midi: number, touch: number];
const bars: readonly PianoEvent[][] = [
  [[0, 38, .62], [2, 45, .44], [4, 54, .38], [6, 52, .34]], // Dmaj9
  [[0, 50, .42], [3, 45, .36], [6, 50, .32]],
  [[0, 47, .58], [2, 54, .38], [5, 52, .34]],               // Bm9
  [[0, 50, .40], [4, 47, .36]],
  [[0, 43, .60], [2, 50, .42], [4, 57, .36], [6, 54, .34]], // Gmaj9
  [[0, 50, .38], [4, 47, .34]],
  [[0, 45, .56], [2, 52, .38], [5, 54, .34]],               // A6sus4
  [[0, 52, .36], [4, 45, .34]],
  [[0, 42, .58], [2, 50, .42], [4, 57, .36], [7, 54, .32]], // Dmaj9/F#
  [[0, 52, .38], [4, 50, .36]],
  [[0, 43, .60], [2, 50, .40], [5, 59, .34], [7, 57, .32]], // Gmaj7 (softest peak B3)
  [[0, 54, .36], [4, 50, .34]],
  [[0, 40, .58], [2, 47, .40], [4, 54, .35], [6, 52, .32]], // Em9
  [[0, 50, .36], [4, 47, .33]],
  [[0, 45, .56], [2, 52, .36], [5, 50, .34]],               // A9sus4
  [[0, 38, .58], [3, 45, .36], [6, 50, .30]],               // D2 warm cradle home
];

// Eight slow cello-register chords (one every 2 bars = 12s) that swell like breathing.
const sleepPads: readonly (readonly number[])[] = [
  [38, 45, 50, 54], // Dmaj9
  [47, 50, 54, 57], // Bm7
  [43, 50, 54, 59], // Gmaj7
  [45, 50, 52, 57], // A6sus4
  [42, 45, 50, 54], // D/F#
  [43, 47, 50, 54], // Gmaj7
  [40, 47, 50, 54], // Em9
  [45, 50, 52, 57], // A9sus4
];

export const COURTYARD_LOOP_STEPS = bars.length * 8;

export function courtyardStep(tick: number) {
  const step = ((tick % COURTYARD_LOOP_STEPS) + COURTYARD_LOOP_STEPS) % COURTYARD_LOOP_STEPS;
  const bar = bars[Math.floor(step / 8)];
  return bar.find(([eighth]) => eighth === step % 8);
}

export function courtyardPad(tick: number): readonly number[] | undefined {
  const step = ((tick % COURTYARD_LOOP_STEPS) + COURTYARD_LOOP_STEPS) % COURTYARD_LOOP_STEPS;
  if (step % 16 !== 0) return undefined;
  return sleepPads[Math.floor(step / 16)];
}

// These short mono samples share one felt-piano timbre across the keyboard.
export const PIANO_RATE = 22050;
export function pianoRoot(midi: number) {
  return Math.max(45, Math.min(69, 45 + 12 * Math.round((midi - 45) / 12)));
}

export function renderPianoKey(root: number) {
  const frequency = 440 * 2 ** ((root - 69) / 12);
  const duration = 5.6 - (root - 45) * .045;
  const pcm = new Float32Array(Math.ceil(duration * PIANO_RATE));
  for (let i = 0; i < pcm.length; i++) {
    const t = i / PIANO_RATE;
    const phase = 2 * Math.PI * frequency * t;
    const attack = 1 - Math.exp(-t / .014);
    const fundamental = (.68 * Math.sin(phase) + .32 * Math.sin(phase * 1.0009)) * Math.exp(-4.3 * t / duration);
    const harmonics = .28 * Math.sin(phase * 2.0006) * Math.exp(-1.65 * t)
      + .13 * Math.sin(phase * 3.0025) * Math.exp(-2.3 * t)
      + .055 * Math.sin(phase * 4.006) * Math.exp(-4.6 * t);
    const release = Math.min(1, (pcm.length - 1 - i) / (PIANO_RATE * .35));
    pcm[i] = (fundamental + harmonics) * attack * release * .72;
  }
  return pcm;
}
