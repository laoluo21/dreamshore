// 《门厅微光》 — sixteen bars in 3/4, eight slow chord changes.
export const HALL_BEAT = 60 / 48;
type Key = readonly [beat: number, midi: number, touch: number];
type Phrase = { pad: number[]; keys: Key[] };
const phrases: Phrase[] = [
  {pad:[48,55,63], keys:[[0,68,.73],[2,67,.56],[4,63,.49]]}, // A♭maj7/C
  {pad:[43,58,63], keys:[[1,65,.61],[3,63,.48]]},
  {pad:[41,56,60], keys:[[0,67,.68],[2,65,.57],[5,60,.46]]},
  {pad:[49,56,65], keys:[[1,63,.56],[3,60,.50]]},
  {pad:[48,55,63], keys:[[0,68,.68],[3,70,.56],[4,67,.53]]},
  {pad:[46,53,61], keys:[[1,65,.62],[3,63,.52]]},
  {pad:[49,56,65], keys:[[0,68,.59],[2,65,.51],[4,60,.46]]},
  {pad:[51,58,65], keys:[[0,63,.54],[3,58,.43]]},
];
export const HALL_LOOP_BEATS = phrases.length * 6;
export function hallBeat(tick: number) {
  const phrase = phrases[Math.floor(tick / 6) % phrases.length];
  const beat = tick % 6;
  return {chord: beat === 0 ? phrase.pad : undefined, key: phrase.keys.find(key => key[0] === beat)};
}
