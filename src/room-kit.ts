import type * as THREE from 'three';
import type { GraphicsSettings } from './performance.ts';
import type {createCourtyardAirship} from './courtyard-airship.ts';
import type { HallDestination } from './room-directory.ts';
import type { DreamDoor } from './portals.ts';
import type { TrainCue } from './last-train-audio.ts';
import type { TownCue } from './town-audio.ts';
import type { CrossingState } from './town-plan.ts';
import type { NapAmbient, NapCue } from './nap-play.ts';
import type { PoolAmbient, PoolCue } from './pool-play.ts';
import type { RocheAmbient, RocheCue } from './roche-play.ts';
import type { MistAmbient } from './mist-audio.ts';
import type { CableAmbient, CableCue } from './cable-play.ts';
import type { FootstepSurface } from './footsteps.ts';

export type ThemeId = Exclude<HallDestination,'sunset'>;
export interface PianoControls {
  press(midi:number):void;
  pick(ray:THREE.Raycaster):number|undefined;
}
export interface DeskComputer {
  setActive(active:boolean):void;
  readonly headphones:boolean;
  pick(ray:THREE.Raycaster):number|undefined;
  choose(id:number):void;
}
export interface RoomSeat {
  desktop?: DeskComputer;
  caption?: string;
  keepsakePosition?: THREE.Vector3;
  /** The swing updates its eye position as the ropes move. */
  position:THREE.Vector3;
  yaw:number;
  pitch:number;
  label:string;
  instrument?:PianoControls;
  /** What getting up is called here, in full and on a small button, when it is not simply that. */
  rise?:string;
  riseShort?:string;
  /** What sitting down is called on a small button, when it is not simply that. */
  labelShort?:string;
  /** For a seat that has travelled in the meantime: where one stands after getting up. */
  leave?():{position:THREE.Vector3;yaw:number;pitch:number;toast?:string};
}
export interface ThemeRoom {
  id: ThemeId;
  name: string;
  english: string;
  time: string;
  entry?: {
    position:[number,number,number];yaw:number;pitch:number;fov?:number;
    /** A short, interruptible look around the entry point. */
    glance?:{seconds:number;at:(elapsed:number,aspect:number)=>{yaw:number;pitch:number}};
    /** Optional dolly from the corridor. Movement and look input always take over. */
    approach?:{from:[number,number,number];seconds:number};
    /** The room begins in this seat. `still`: the player prefers not to be moved about. */
    aboard?:(still:boolean)=>RoomSeat;
    /** Vertical angle of view in degrees, for a room measured from a picture. Replaces `fov`. */
    lens?:(aspect:number,viewAngle:number)=>number;
  };
  startViews?: Record<string,{position:[number,number,number];yaw:number;pitch:number}>;
  returnDoorX?: number;
  returnDoorZ?: number;
  returnDoorYaw?: number;
  /** Rewind local simulation state when a cached room is entered again. */
  onEnter?:()=>void;
  /** In rooms with a playable avatar, switch between its eyes and a following camera. */
  perspective?:{readonly first:boolean;toggle():void};
  readonly mistAmbient?:MistAmbient;
  /** Along the canyon: where car twelve is, and whether the listener is in it. */
  readonly cableAmbient?:CableAmbient;
  readonly tideRadio?: boolean;
  keepsake?: {
    prompt(point:THREE.Vector3,forward:THREE.Vector3):string|undefined;
    use():void;
    readonly reading:boolean;
    readonly carrying:boolean;
    follow(camera:THREE.PerspectiveCamera,dt:number,seat?:RoomSeat,touch?:boolean):void;
    reset():void;
  };
  seat?: (point:THREE.Vector3)=>RoomSeat|undefined;
  /** Small things that can be used on the spot, standing or seated. */
  props?: {
    prompt(point:THREE.Vector3,forward:THREE.Vector3):{text:string;short:string}|undefined;
    use():{message:string;sound?:TrainCue;townSound?:TownCue};
  };
  /** Live crossing & time-of-day telemetry for the millennium town spatial soundscape. */
  townAmbient?: { readonly crossing: CrossingState; readonly nightFactor: number };
  /** What the ears of the napping town need to know. */
  readonly napAmbient?: NapAmbient;
  /** And the ears in the hall with the skylight: where they are, and whether they are under water. */
  readonly poolAmbient?: PoolAmbient;
  /** On the road above the bay: the car, the reeds, the tunnel. */
  readonly rocheAmbient?: RocheAmbient;
  /** What the soles meet; y is the height of the eyes. Without it `footstepSurface` decides. */
  footing?: (x:number,y:number,z:number)=>FootstepSurface;
  /** How fast somebody gets on here, as a share of the usual pace. Water is slow. */
  pace?: ()=>number;
  /** Something in the hand with a button of its own: a click, F, or its own touch button. */
  handheld?: {readonly held:boolean;press():void};
  /** Things that happened by themselves since the last frame. */
  murmurs?: ()=>{cues:readonly NapCue[];poolCues?:readonly PoolCue[];rocheCues?:readonly RocheCue[];cableCues?:readonly CableCue[];toast?:string}|undefined;
  /** A room that travels: metres covered so far and metres per second. */
  ride?: {readonly metres:number;readonly speed:number};
  /** For rooms where the hour passes. Both are read while the player is there. */
  clockLabel?: ()=>string;
  daylight?: ()=>boolean;
  /** Replaces the corridor glimpsed behind the return door with the room's own exit. */
  finishDoor?: (door:DreamDoor)=>void;
  bounds?: {minX:number;maxX:number;minZ:number;maxZ:number};
  colliders: THREE.Box3[];
  benchSeat?: (position:THREE.Vector3)=>THREE.Vector3|undefined;
  deskSeat?: (position:THREE.Vector3)=>THREE.Vector3|undefined;
  airship?: ReturnType<typeof createCourtyardAirship>;
  groundAt?: (x:number,z:number,previousFloor?:number)=>number;
  blocks?: (x:number,z:number,radius:number,previousFloor?:number)=>boolean;
  locationHint?: (position:THREE.Vector3)=>string;
  updateViewer?: (position:THREE.Vector3,dt:number)=>void;
  update: (time:number)=>void;
  /** Optional private render targets are owned by the room, including while cached. */
  render?: (renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings,seated?:boolean)=>void;
  dispose?: ()=>void;
}
