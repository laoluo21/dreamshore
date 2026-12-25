import * as THREE from 'three';
import { setDistantSurfaces } from './distant-materials.ts';
import { setGlassMode } from './optimized-glass.ts';

export interface GraphicsSettings {
  resolution: 'native' | 'balanced';
  reflection: 'off' | 'balanced' | 'full';
  reflectionRate: '15' | '30' | '60';
  transmission: 'off' | 'balanced' | 'reduced' | 'full';
  shadows: 'off' | 'cached' | 'live';
  bloom: 'off' | 'soft' | 'full';
  distantDetail: 'auto' | 'full';
  lighting: 'balanced' | 'full';
  animationRate: '30' | '60';
  targetFps: '60' | 'display';
  stats: boolean;
}
export type GraphicsPreset = 'high' | 'ultra' | 'low' | 'custom';
export const GRAPHICS_KEY = 'dreamshore-graphics-v2';
export const PRESETS: Record<Exclude<GraphicsPreset, 'custom'>, GraphicsSettings> = {
  high: { resolution:'native', reflection:'balanced', reflectionRate:'30', transmission:'balanced', shadows:'cached', bloom:'soft', distantDetail:'auto', lighting:'balanced', animationRate:'30', targetFps:'60', stats:false },
  ultra: { resolution:'native', reflection:'full', reflectionRate:'60', transmission:'full', shadows:'live', bloom:'full', distantDetail:'full', lighting:'full', animationRate:'60', targetFps:'display', stats:false },
  low: { resolution:'balanced', reflection:'off', reflectionRate:'15', transmission:'off', shadows:'cached', bloom:'off', distantDetail:'auto', lighting:'balanced', animationRate:'30', targetFps:'60', stats:false },
};
const choices: Record<Exclude<keyof GraphicsSettings,'stats'>, readonly string[]> = {
  resolution:['native','balanced'], reflection:['off','balanced','full'], reflectionRate:['15','30','60'],
  transmission:['off','balanced','reduced','full'], shadows:['off','cached','live'], bloom:['off','soft','full'],
  distantDetail:['auto','full'], lighting:['balanced','full'], animationRate:['30','60'], targetFps:['60','display'],
};
export function parseGraphics(raw: string | null, legacyQuality?: string | null): GraphicsSettings {
  const result = {...PRESETS[legacyQuality === 'low' ? 'low' : 'high']};
  try {
    const data = JSON.parse(raw ?? 'null');
    if (!data || typeof data !== 'object') return result;
    for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
      if (choices[key].includes(data[key])) (result as unknown as Record<string,unknown>)[key] = data[key];
    }
    if (typeof data.stats === 'boolean') result.stats = data.stats;
  } catch { /* Corrupt or unavailable storage uses the same defaults on every device. */ }
  return result;
}
export function graphicsPreset(settings:GraphicsSettings):GraphicsPreset {
  for(const name of ['high','ultra','low'] as const)if(Object.keys(choices).every(key=>settings[key as keyof typeof choices]===PRESETS[name][key as keyof typeof choices]))return name;
  return 'custom';
}
export function reflectionSize(width:number,height:number,dpr:number,mode:GraphicsSettings['reflection']) {
  const scale=mode==='full'?1:.5;
  const limit=mode==='full'?Infinity:1024*1024;
  const ratio=Math.min(1,Math.sqrt(limit/(width*height*dpr*dpr*scale*scale)));
  return [Math.max(1,Math.round(width*dpr*scale*ratio)),Math.max(1,Math.round(height*dpr*scale*ratio))] as const;
}

/** Absolute-time gates don't slow animation or accumulate elapsed simulation time. */
export class RateGate {
  private last=-Infinity;
  due(now:number,hz:number) {
    const step=1000/hz;
    if(now-this.last+.75<step)return false;
    this.last=Number.isFinite(this.last)&&now-this.last<step*2?this.last+step:now;return true;
  }
  reset(){this.last=-Infinity;}
}

/** Does not touch textures, furniture geometry, or the main drawing resolution. */
export function applySceneGraphics(scene:THREE.Scene,settings:GraphicsSettings) {
  scene.userData.bayGraphics={reflection:settings.reflection,reflectionRate:settings.reflectionRate};
  setDistantSurfaces(scene,settings.distantDetail==='auto');
  setGlassMode(scene,settings.transmission);
  scene.traverse(object=>{
    if(object instanceof THREE.Light && object.userData.optionalLight)object.visible=settings.lighting==='full';
    if(object instanceof THREE.LOD && object.userData.distantFoliage){
      object.autoUpdate=settings.distantDetail==='auto';
      if(!object.autoUpdate)object.levels.forEach((level,i)=>level.object.visible=i===0);
    }
  });
}

export interface FrameSummary { fps:number; frameMs:number; p95:number; cpuMs:number; gpuMs:number|null; frames:number; slowPercent:number; }
/** RAF intervals describe delivered cadence; CPU submission and GPU timers are separate. */
export class FrameMonitor {
  private intervals:number[]=[];private cpu:number[]=[];private gpu:number[]=[];
  reset(){this.intervals=[];this.cpu=[];this.gpu=[];}
  record(interval:number,cpu:number,gpu:number|null=null){
    if(!Number.isFinite(interval)||interval<=0||interval>1000)return;
    this.intervals.push(interval);this.cpu.push(cpu);if(gpu!==null)this.gpu.push(gpu);
    if(this.intervals.length>240){this.intervals.shift();this.cpu.shift();}
    if(this.gpu.length>120)this.gpu.shift();
  }
  summary():FrameSummary {
    const mean=(a:number[])=>a.reduce((s,v)=>s+v,0)/(a.length||1),sorted=[...this.intervals].sort((a,b)=>a-b),ms=mean(this.intervals);
    return{fps:ms?1000/ms:0,frameMs:ms,p95:sorted[Math.max(0,Math.ceil(sorted.length*.95)-1)]??0,cpuMs:mean(this.cpu),gpuMs:this.gpu.length?mean(this.gpu):null,frames:this.intervals.length,slowPercent:this.intervals.filter(v=>v>18).length/(this.intervals.length||1)*100};
  }
}

/** Nonblocking timer queries, sampled sparsely. Unsupported/disjoint samples are omitted. */
export class GpuTimer {
  private gl:WebGL2RenderingContext;private ext:{TIME_ELAPSED_EXT:number;GPU_DISJOINT_EXT:number}|null;
  private active:WebGLQuery|null=null;private pending:WebGLQuery[]=[];private gate=new RateGate();
  constructor(renderer:THREE.WebGLRenderer){this.gl=renderer.getContext() as WebGL2RenderingContext;this.ext=this.gl.getExtension('EXT_disjoint_timer_query_webgl2');}
  begin(now:number){if(!this.ext||this.pending.length>=4||!this.gate.due(now,4))return;const q=this.gl.createQuery();if(q){this.active=q;this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT,q);}}
  end(){if(this.active&&this.ext){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.pending.push(this.active);this.active=null;}}
  reset(){if(this.active&&this.ext){this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);this.gl.deleteQuery(this.active);this.active=null;}for(const query of this.pending)this.gl.deleteQuery(query);this.pending=[];this.gate.reset();}
  poll():number|null {
    if(!this.ext||!this.pending.length)return null;
    const q=this.pending[0];if(!this.gl.getQueryParameter(q,this.gl.QUERY_RESULT_AVAILABLE))return null;
    const disjoint=this.gl.getParameter(this.ext.GPU_DISJOINT_EXT),ns=this.gl.getQueryParameter(q,this.gl.QUERY_RESULT);
    if(disjoint){for(const pending of this.pending)this.gl.deleteQuery(pending);this.pending=[];return null;}
    this.gl.deleteQuery(q);this.pending.shift();return disjoint?null:ns/1e6;
  }
}
