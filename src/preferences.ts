import {GRAPHICS_KEY,parseGraphics,type GraphicsSettings} from './performance.ts';

import {walkSpeedRange} from './walking.ts';
import {sleepDurations} from './sleep-timer.ts';

export type ControlMode='keyboard'|'screen';
interface Preferences {
  controlMode:ControlMode;
  graphics:GraphicsSettings;
  viewAngle:number;
  sensitivity:number;
  walkSpeed:number;
  airshipSpeed:number;
  music:number;
  ambience:number;
  steps:number;
  muted:boolean;
  sleepMinutes:number;
}

const key='dreamshore-settings-v1';

function object(raw:string|null){
  try{
    const value:unknown=JSON.parse(raw??'null');
    if(value && typeof value==='object' && !Array.isArray(value))return value as Record<string,unknown>;
  }catch{/* A damaged preference can be replaced on the next save. */}
  return null;
}
function readCookie(){
  try{
    const part=document.cookie.split(';').map(item=>item.trim()).find(item=>item.startsWith(key+'='));
    if(part)return object(decodeURIComponent(part.slice(key.length+1)));
  }catch{/* Storage may be disabled. */}
  return null;
}
function stored(name:string){
  try{return localStorage.getItem(name);}catch{return null;}
}
function slider(value:unknown,fallback:number,min:number,max:number,step:number){
  if(typeof value!=='number' || !Number.isFinite(value))return fallback;
  return Number((Math.round(Math.min(max,Math.max(min,value))/step)*step).toFixed(2));
}
export function openPreferences(touch:boolean){
  const cookie=readCookie();
  const data=cookie??object(stored(key))??{};
  const mode=data.controlMode??stored('dreamshore-controls');
  const values:Preferences={
    controlMode:mode==='keyboard'||mode==='screen'?mode:touch?'screen':'keyboard',
    graphics:parseGraphics(data.graphics?JSON.stringify(data.graphics):stored(GRAPHICS_KEY),stored('dreamshore-quality')),
    viewAngle:slider(data.viewAngle,56,45,70,1),
    sensitivity:slider(data.sensitivity,1,.4,2,.1),
    walkSpeed:slider(data.walkSpeed,walkSpeedRange.initial,walkSpeedRange.min,walkSpeedRange.max,walkSpeedRange.step),
    airshipSpeed:slider(data.airshipSpeed,1,.25,3,.25),
    music:slider(data.music,65,0,100,1),ambience:slider(data.ambience,30,0,100,1),steps:slider(data.steps,65,0,100,1),
    sleepMinutes:sleepDurations.find(n=>n===data.sleepMinutes)??30,
    muted:data.muted===true
  };
  function save(change:Partial<Preferences>){
    Object.assign(values,change);
    const json=JSON.stringify({...values,...(readCookie()??object(stored(key))),...change});
    try{
      document.cookie=key+'='+encodeURIComponent(json)+'; Path=/; Max-Age=31536000; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
    }catch{/* Keep controls usable when cookies are unavailable. */}
    try{localStorage.setItem(key,json);}catch{/* The cookie also works independently. */}
  }
  if(!cookie)save({...values});
  return {values,save};
}
