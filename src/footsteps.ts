import { dockZ } from './sunset-dock-layout.ts';
import { diningInside } from './after-school-dining-plan.ts';
import { mainBlock } from './after-school-plan.ts';
import { townSurfaceAt } from './town-plan.ts';
import { napSurfaceAt } from './nap-plan.ts';

export type FootstepSurface = 'tile' | 'stone' | 'wood' | 'rug' | 'passage';
export const FOOTSTEP_RATE = 24000;
export const FOOTSTEP_VARIANTS = 8;

// Only metre-grid data is needed here. Don't load the classroom meshes or
// paint their textures when the player first enables sound in the hall.
export function schoolSpace(x:number,y:number,z:number){
  if(diningInside(x,z))return 'dining';
  if(Math.abs(x-mainBlock.passage)<3.62&&Math.abs(z-mainBlock.z)<=mainBlock.d/2)return 'passage';
  if(x>=5.4&&x<=10.27&&z>=-112.83&&z<=-104.5)return 'stairs';
  if(y>3.6&&x>=10.27&&x<=27.06&&z>=-106.66&&z<=-104.5)return 'gallery';
  if(y>3.6&&x>=12.23&&x<=23.36&&z>=-118.5&&z< -106.66)return 'classroom';
  if(x> -12.5&&x< -3.8&&z<1.96&&z> -4)return 'shop';
  return 'outside';
}

/** Match walkable flooring, not the scenery visible beyond the window. */
export function footstepSurface(location:string,x:number,y:number,z:number):FootstepSurface {
  if(location==='after-school'){
    const space=schoolSpace(x,y,z);
    if(space==='stairs'||space==='passage'||space==='gallery')return 'passage';
    if(space==='classroom'&&x>=21.04&&z>=-115.48&&z<=-109.48)return 'wood';
    return space==='outside'?'stone':'tile';
  }
  if(location==='lagoon')return Math.hypot(x-1.614,z-2.761)<1.398?'rug':'tile';
  if(location==='horizon')return x>-1.882&&x<.342&&z>.592&&z<3.912?'rug':'tile';
  if(location==='velvet'||location==='autumn')return 'rug';
  if(location==='nocturne')return y>1.76?'rug':'wood';
  if(location==='online')return z< -7.1?'wood':z< -3.2?'stone':'rug';
  if(location==='aqua')return Math.hypot(x-.14,z+1.05)<1.04?'rug':'wood';
  if(location==='school')return (z < -41 && z > -48.4 && Math.abs(x)<5) || (z < -37 && z > -44.4 && Math.abs(x-31)<5) ? 'tile' : 'stone';
  if(location==='last-train')return z<-15.8?'passage':'wood';
  if(location==='millennium-town')return townSurfaceAt(x,y,z);
  if(location==='nap-town')return napSurfaceAt(x,y,z);
  // Eyes below 1.6 m stand in water: there the splashes are heard, not the soles. The stairs are stone.
  if(location==='skylight-pool')return y<1.6?'rug':y>1.9&&y<6.6?'stone':'tile';
  if(location==='courtyard'||location==='tidal-eye')return 'stone';
  if(location==='hall')return 'tile';
  if(location==='sunset'){
    if(y>.9&&y<2.5&&Math.abs(x)<6&&z>-4.42&&z<5.5){
      const dx=x-2.85,dz=z+.15,c=Math.cos(-.24),s=Math.sin(-.24);
      return Math.abs(dx*c-dz*s)<2.2&&Math.abs(dx*s+dz*c)<1.5?'rug':'tile';
    }
    if(y< -4&&((Math.abs(x)<2&&z<=-13&&z>=dockZ(-62))||(Math.abs(x)<3.5&&z<dockZ(-61.9)&&z>dockZ(-78))))return 'wood';
    return 'stone';
  }
  return 'tile';
}

interface SurfaceProfile {
  thudStart: number;
  thudEnd: number;
  thudGain: number;
  thudDecay: number;
  bandHz: number;
  bandQ: number;
  lowpassHz: number;
  heelGain: number;
  soleGain: number;
  rollGain: number;
  woodBody?: number;
  room: number;
}

const surfaces: Record<FootstepSurface, SurfaceProfile> = {
  // Indoor smooth stone/terrazzo tile: soft rubber-soled weight, warm mid-low touch, gentle room air.
  tile:  { thudStart: 122, thudEnd: 62, thudGain: .19, thudDecay: .028, bandHz: 560, bandQ: .85, lowpassHz: 1180, heelGain: .24, soleGain: .17, rollGain: .075, room: .07 },
  // Outdoor aged cement / stone lane: grounded dry sneaker step, muted warm grit, zero harsh hiss.
  stone: { thudStart: 112, thudEnd: 56, thudGain: .20, thudDecay: .030, bandHz: 460, bandQ: .78, lowpassHz: 940,  heelGain: .21, soleGain: .16, rollGain: .085, room: 0 },
  // Wooden pier / boardwalk: warm hollow plank resonance + muffled rubber contact.
  wood:  { thudStart: 108, thudEnd: 54, thudGain: .22, thudDecay: .042, bandHz: 380, bandQ: 1.05, lowpassHz: 820, heelGain: .19, soleGain: .15, rollGain: .070, woodBody: 158, room: 0 },
  // Thick woven rug / carpet: deeply damped soft fabric compression.
  rug:   { thudStart: 88,  thudEnd: 46, thudGain: .09, thudDecay: .024, bandHz: 230, bandQ: .70, lowpassHz: 390,  heelGain: .07, soleGain: .06, rollGain: .045, room: 0 },
  passage: { thudStart: 116, thudEnd: 59, thudGain: .19, thudDecay: .031, bandHz: 535, bandQ: .8, lowpassHz: 1120, heelGain: .22, soleGain: .17, rollGain: .08, room: .21 },
};

/** 2nd-order digital biquad filter (clean -12 dB/oct roll-off eliminates harsh high-frequency static). */
function biquad(kind: 'lowpass' | 'bandpass', freq: number, q: number, sampleRate: number) {
  const w0 = 2 * Math.PI * Math.min(freq, sampleRate * .42) / sampleRate;
  const cos = Math.cos(w0), alpha = Math.sin(w0) / (2 * q);
  let b0 = 0, b1 = 0, b2 = 0;
  if (kind === 'lowpass') {
    b0 = (1 - cos) / 2; b1 = 1 - cos; b2 = (1 - cos) / 2;
  } else {
    b0 = alpha; b1 = 0; b2 = -alpha;
  }
  const a0 = 1 + alpha, a1 = -2 * cos, a2 = 1 - alpha;
  const nb0 = b0 / a0, nb1 = b1 / a0, nb2 = b2 / a0, na1 = a1 / a0, na2 = a2 / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return (x: number) => {
    const y = nb0 * x + nb1 * x1 + nb2 * x2 - na1 * y1 - na2 * y2;
    x2 = x1; x1 = x; y2 = y1; y1 = y;
    return y;
  };
}

/**
 * Physically grounded soft-soled footsteps:
 * - Rounded sub-heel weight transfer (smooth pitch drop, zero percussive click)
 * - 2nd-order pink-weighted band-shaped surface contact (no harsh white-noise static)
 * - Gentle rolling forefoot weight shift & toe-off cushion
 */
export function synthesizeFootstep(surface: FootstepSurface, variant: number, sampleRate = FOOTSTEP_RATE): Float32Array {
  const p = surfaces[surface];
  let seed = (variant + 1) * 7919 + Object.keys(surfaces).indexOf(surface) * 104729;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const duration = surface==='passage'?.48:.32;
  const data = new Float32Array(Math.ceil(sampleRate * duration));

  const pitch = .93 + random() * .14;
  const soleAt = .048 + random() * .018;
  const rollAt = .092 + random() * .022;
  const bandFilter = biquad('bandpass', p.bandHz * pitch, p.bandQ, sampleRate);
  const smoothLP = biquad('lowpass', p.lowpassHz * (.92 + random() * .16), .707, sampleRate);
  const subLP = biquad('lowpass', 185, .707, sampleRate);
  const rollBP = biquad('bandpass', p.bandHz * .72 * pitch, .65, sampleRate);

  // Pink-noise state (Paul Kellet 3-pole approximation) for natural organic warmth instead of white hiss.
  let pk0 = 0, pk1 = 0, pk2 = 0;
  let thudPhase = random() * .4, woodPhase = random() * Math.PI * 2;
  let dc = 0, prevIn = 0;

  const smoothEnv = (t: number, attack: number, decay: number) => {
    if (t <= 0) return 0;
    const a = 1 - Math.exp(-t / attack);
    return a * a * Math.exp(-t / decay);
  };

  for (let i = 0; i < data.length; i++) {
    const t = i / sampleRate;
    const white = random() * 2 - 1;
    pk0 = .99765 * pk0 + white * .0990460;
    pk1 = .96300 * pk1 + white * .2965164;
    pk2 = .57000 * pk2 + white * 1.0526913;
    const pink = (pk0 + pk1 + pk2 + white * .1848) * .22;

    // 1. Soft rounded heel weight thud (smooth downward pitch glide, no click).
    const thudFreq = (p.thudEnd + (p.thudStart - p.thudEnd) * Math.exp(-t / .022)) * pitch;
    thudPhase += 2 * Math.PI * thudFreq / sampleRate;
    const thud = Math.sin(thudPhase) * smoothEnv(t, .0055, p.thudDecay) * p.thudGain;

    // 2. Band-shaped surface texture for heel impact and forefoot sole settle.
    const texture = bandFilter(pink);
    const heelTouch = texture * smoothEnv(t, .0045, .021) * p.heelGain;
    const soleSettle = (texture * .65 + subLP(pink) * 1.15) * smoothEnv(t - soleAt, .009, .034) * p.soleGain;

    // 3. Soft natural forefoot roll-off (gentle muffled weight release, never sandy/scratchy).
    const roll = rollBP(pink) * smoothEnv(t - rollAt, .016, .040) * p.rollGain;

    // 4. Optional hollow board warmth on wood piers.
    let wood = 0;
    if (p.woodBody) {
      woodPhase += 2 * Math.PI * p.woodBody * pitch / sampleRate;
      wood = Math.sin(woodPhase) * smoothEnv(t, .006, .048) * .065;
    }

    const raw = smoothLP(thud + heelTouch + soleSettle + roll + wood);
    // Gentle DC blocker + clean click-free window fade on both ends.
    dc = raw - prevIn + .994 * dc;
    prevIn = raw;
    const edge = Math.min(1, t / .004, (duration - t) / .035);
    data[i] = dc * edge;
  }

  // Subtle warm indoor air tail on tile, softly low-passed so it never rings.
  if (p.room) {
    const dry = data.slice();
    // The opposed walls and stair landings return a short, diffuse series of
    // reflections. Bake these into each grain so they follow the steps fader.
    const reflections=surface==='passage'
      ? [[.019,1],[.031,.8],[.049,-.64],[.072,.56],[.094,.43],[.119,-.31],[.156,.22],[.187,.14],[.237,-.09],[.281,.05]]
      : [[.024,1],[.041,.45]];
    for (const [delay, weight] of reflections) {
      const offset = Math.round(delay * sampleRate);
      for (let i = offset; i < data.length; i++) data[i] += dry[i - offset] * p.room * weight;
    }
    const endFade = Math.round(.03 * sampleRate);
    for (let i = 0; i < endFade; i++) data[data.length - 1 - i] *= i / endFade;
  }

  data[0] = 0;
  data[data.length - 1] = 0;
  return data;
}
