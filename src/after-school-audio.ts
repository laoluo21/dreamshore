import { schoolSpace } from './footsteps.ts';
import { diningX, diningZ } from './after-school-dining-plan.ts';
import { courts, eastGate } from './after-school-plan.ts';

// Short, original mono clips synthesised on first use. A stereo panner
// places the dry source in the world, independently of the music and its echo.
const rate=16000, tau=Math.PI*2;
const durations={compressor:4,fan:4,bus:6,bicycle:1.6,television:3.8,wok:2.9,ball:2.7,leaves:4.2,gate:1.45,dishes:1.55};
type Sound=keyof typeof durations;
type Place=readonly [number,number,number]; // x, height, z in metres
type Layer={sound:Sound,places:Place[],radius:number,level:number,first?:number,interval?:number};
const layers:Layer[]=[
  {sound:'compressor',places:[[-7.46,-.47,-.65]],radius:8,level:.55},
  {sound:'fan',places:[3.96,12.02,20.24,28.62].flatMap(x=>[1.67,6.26].map(z=>[diningX+x,3,diningZ+z] as const)),radius:15,level:.39},
  {sound:'dishes',places:[[diningX+15,1,diningZ+9.7],[diningX+32,1,diningZ+9.7]],radius:22,level:.56,first:2.1,interval:14},
  {sound:'bus',places:[[1,1,12]],radius:38,level:.45,first:6.5,interval:40},
  {sound:'bicycle',places:[[-12,1.1,5.2],[15.7,1.1,4.8]],radius:26,level:.36,first:1.2,interval:32},
  {sound:'television',places:[[-4.5,5.6,29.8],[-41,4.7,-177]],radius:14,level:.39,first:2.3,interval:16},
  {sound:'wok',places:[[5.3,4.9,25],[-5.6,1.1,22.8]],radius:12,level:.42,first:5,interval:18},
  {sound:'ball',places:courts.map(([x,z])=>[x+.8,.2,z+3.6]),radius:41,level:.83,first:2,interval:16},
  {sound:'gate',places:[[7.9,1.4,0],[0,1.3,40],[eastGate[0],1.3,eastGate[1]]],radius:15,level:.38,first:7.5,interval:34},
  {sound:'leaves',places:[[-2.4,4.2,-12],[9.9,4,-30],[-4.3,4.6,-58],[14.8,4.4,-47],[16,4,-94],[-3.16,4.2,32.78],
    [26,4,-123],[60,4,-123],[118,4.3,-149],[-27,4,-32],[-44,4,-85],[-59,4,-44],[-20,4,4.1],[32,4,4.1]],radius:25,level:.57,first:3,interval:12},
];

function renderCue(ctx:AudioContext,sound:Sound){
  const seconds=durations[sound];
  const buffer=ctx.createBuffer(1,Math.round(seconds*rate),rate),pcm=buffer.getChannelData(0);
  let seed=731;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1;
  const sin=(hz:number,t:number)=>Math.sin(tau*hz*t);
  function add(at:number,length:number,wave:(t:number)=>number){
    const start=Math.round(at*rate),end=Math.min(pcm.length,start+Math.round(length*rate));
    for(let i=start;i<end;i++)pcm[i]+=wave((i-start)/rate);
  }
  function ring(at:number,freq:number,decay:number,level:number){
    add(at,decay*7,t=>level*Math.min(1,t/.002)*Math.exp(-t/decay)*sin(freq,t));
  }
  if(sound==='fan'||sound==='compressor'){
    const fan=sound==='fan';
    let air=0;
    // Integer cycles of the mains and motor over four seconds. Fade only
    // the random air at the seam, so the rotating blades never stop.
    add(0,seconds,t=>{
      air+=(noise()-air)*(fan?.14:.065);
      const sweep=(1+.19*sin(fan?.5:1.25,t))*(1+.07*sin(.75,t));
      const motor=fan?.058*sin(100,t)+.02*sin(173,t):.071*sin(50,t)+.061*sin(100,t)+.026*sin(148.5,t);
      return sweep*(motor+air*(fan?.28:.15)*Math.min(1,t*10,(seconds-t)*10));
    });
  }else if(sound==='ball'){
    // A basketball's shell rings down in pitch, with a short rubber slap
    // on each hit. The last bounces draw closer together and lose energy.
    for(const [at,energy] of [[0,.84],[.59,1],[1.21,.79],[1.72,.56],[2.13,.38],[2.46,.21]]){
      add(at,.23,t=>energy*Math.min(1,t/.0017)*(.61*Math.exp(-t*24)*Math.sin(tau*(92*t+.83*(1-Math.exp(-t*52))))+.21*noise()*Math.exp(-t*135)));
      ring(at+.038,201,.039,.081*energy);
    }
  }else if(sound==='bicycle'){
    for(const at of [0,.14,.26]){
      ring(at,1047,.27,.25);ring(at,1063,.21,.105);ring(at,2391,.055,.026);
    }
  }else if(sound==='gate'||sound==='dishes'){
    const gate=sound==='gate';
    for(const [at,energy] of gate?[[.08,.7],[.188,.93],[.62,.29]]:[[.01,.73],[.25,1],[.33,.42],[.94,.51]]){
      const root=(gate?186:731)*(1+.12*noise());
      ring(at,root,.105,energy*.3);ring(at,root*1.72,.076,energy*.22);ring(at,root*3.12,.09,energy*(gate?.13:.06));
      add(at,.06,t=>.2*energy*noise()*Math.exp(-t*96));
    }
    if(gate)add(.18,.44,t=>.041*sin(1.13,t)*Math.sin(tau*(547*t+96*t*t)));
  }else if(sound==='television'){
    // Indistinct syllabic contours through a closed upper window. No words
    // or recorded voices, and no intelligible conversation on the street.
    let air=0;
    for(const at of [.04,.27,.48,.72,1.26,1.51,1.75,2.49,2.78,3.02,3.31]){
      const pitch=152+noise()*35,inflection=105*noise(),length=.262+.055*noise();
      add(at,length,t=>{
        air+=(noise()-air)*.35;
        const p=tau*(t*pitch+t*t*inflection*.5);
        return sin(.5/length,t)**2*(.08*Math.sin(p)+.05*Math.sin(p*3)+.049*Math.sin(p*5)+.029*Math.sin(p*7)+.08*air);
      });
    }
  }else{
    let low=0,mid=0;
    add(0,seconds,t=>{
      const white=noise(),swish=sin(.5/seconds,t)**2;
      mid+=(white-mid)*.39;low+=(mid-low)*.058;
      if(sound==='bus'){
        const pitch=tau*(79*t-2.25*t*t);
        return swish*(.11*Math.sin(pitch)+.046*Math.sin(2*pitch)+.47*low+.068*mid);
      }
      if(sound==='leaves')return swish*(mid-low)*(.29+.076*sin(1.75,t)+.07*sin(3.51,t));
      return swish*((white-mid)*.126+.068*low)*(1+.23*sin(3.8,t));
    });
    if(sound==='wok'){
      ring(.18,407,.077,.26);ring(.24,975,.04,.17);ring(1.67,424,.069,.19);
      for(let i=0;i<57;i++)ring(.21+(noise()+1)*1.14,1580+noise()*680,.008,.045);
    }
  }
  // Soften the hiss of leaves and the kitchen through the shop window.
  if(sound==='leaves'||sound==='wok'){
    let smooth=0;
    for(let i=0;i<pcm.length;i++){smooth+=.42*(pcm[i]-smooth);pcm[i]=smooth;}
  }
  if(sound!=='fan'&&sound!=='compressor'){
    const end=pcm.length-1;
    for(let i=0;i<rate*.03;i++)pcm[end-i]*=i/(rate*.03);
  }
  pcm[0]=pcm[pcm.length-1]=0;
  return buffer;
}

interface Voice {source:AudioBufferSourceNode; gain:GainNode; pan:StereoPannerNode; at:number; position:Place}
interface SourceState { next?:number;voice?:Voice }

export class SchoolAudio {
  private ctx:AudioContext;
  private send:GainNode;
  private outdoor:GainNode;
  private lastUpdate=-Infinity;
  private quietUntil=0;
  private states:SourceState[]=layers.map(()=>({}));
  private buffers=new Map<Sound,AudioBuffer>();
  private voices=new Set<Voice>();
  constructor(ctx:AudioContext,send:GainNode,outdoor:GainNode){
    this.ctx=ctx;this.send=send;this.outdoor=outdoor;
  }
  private start(layer:Layer,position:Place,now:number){
    const ctx=this.ctx,source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner();
    let clip=this.buffers.get(layer.sound);
    if(!clip){clip=renderCue(ctx,layer.sound);this.buffers.set(layer.sound,clip);}
    source.buffer=clip;source.loop=!layer.interval;
    source.playbackRate.value=source.loop?1:.94+.12*Math.random();
    const voice={source,gain,pan,position,at:now};
    source.connect(gain).connect(pan).connect(this.send);
    gain.gain.value=0;
    source.onended=()=>this.disconnect(voice);
    this.voices.add(voice);
    source.start();
    return voice;
  }
  private disconnect(v:Voice){
    v.source.onended=null;v.source.disconnect();v.gain.disconnect();v.pan.disconnect();this.voices.delete(v);
  }
  update(x:number,y:number,z:number,yaw:number){
    const now=this.ctx.currentTime;
    if(now-this.lastUpdate<.04||!Number.isFinite(x+y+z+yaw))return;
    const space=schoolSpace(x,y,z),indoors=space==='dining'||space==='classroom';
    const cover=indoors?.23:space==='stairs'?.37:space==='passage'?.51:space==='outside'?1:.68;
    this.outdoor.gain.setTargetAtTime(cover,now,.22);
    const rightX=Math.cos(yaw),rightZ=-Math.sin(yaw);
    const distance=([a,b,c]:Place)=>Math.hypot(a-x,b-y,c-z);
    for(let i=0;i<layers.length;i++){
      const layer=layers[i],s=this.states[i];
      const nearby=layer.places.reduce((a,b)=>distance(a)<distance(b)?a:b);
      const local=layer.sound==='fan'||layer.sound==='dishes';
      const inRange=distance(nearby)<layer.radius&&(!local||space==='dining');
      if(s.voice&&!this.voices.has(s.voice))s.voice=undefined;
      if(!inRange){
        s.next=undefined;
        if(s.voice){
          s.voice.gain.gain.setTargetAtTime(0,now,.055);
          s.voice.source.stop(now+.29);s.voice=undefined;
        }
        continue;
      }
      if(!s.voice){
        // Arm on approach, with a fresh quiet interval after tab suspension.
        if(layer.interval){
          if(s.next===undefined||now-this.lastUpdate>1)s.next=now+layer.first!;
          if(now<s.next||now<this.quietUntil)continue;
          s.next=now+layer.interval*(.8+Math.random()*.7);
          this.quietUntil=now+2.4;
        }
        s.voice=this.start(layer,nearby,now);
      }
      const v=s.voice;
      const [a,b,c]=v.source.loop?nearby:v.position;
      const dx=a-x+(layer.sound==='bus'?(now-v.at-3)*7:0),dz=c-z;
      const d=Math.hypot(dx,b-y,dz),u=Math.min(1,d/layer.radius);
      const level=layer.level*(1-u*u)**2/Math.sqrt(1+8*u*u);
      const direct=local||layer.sound==='compressor'?1:cover;
      v.gain.gain.setTargetAtTime(level*direct,now,v.source.loop?.16:.012);
      v.pan.pan.setTargetAtTime(.84*(dx*rightX+dz*rightZ)/Math.max(d,1.65),now,.065);
    }
    this.lastUpdate=now;
  }
  stop(){
    for(const v of this.voices){v.source.stop();this.disconnect(v);}
    this.states=layers.map(()=>({}));this.lastUpdate=-Infinity;this.quietUntil=0;
  }
  dispose(){
    this.stop();this.buffers.clear();
  }
}
