import type * as THREE from 'three';
import type { GraphicsSettings } from './performance.ts';
import type {createCourtyardAirship} from './courtyard-airship.ts';
import type { HallDestination } from './room-directory.ts';
import type { DreamDoor } from './portals.ts';
import type { TrainCue } from './last-train-audio.ts';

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
}
export interface ThemeRoom {
  id: ThemeId;
  name: string;
  english: string;
  time: string;
  entry?: {
    position:[number,number,number];yaw:number;pitch:number;fov?:number;
    /** Optional dolly from the corridor. Movement and look input always take over. */
    approach?:{from:[number,number,number];seconds:number};
  };
  startViews?: Record<string,{position:[number,number,number];yaw:number;pitch:number}>;
  returnDoorX?: number;
  returnDoorZ?: number;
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
    use():{message:string;sound?:TrainCue};
  };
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
  render?: (renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings)=>void;
  dispose?: ()=>void;
}
