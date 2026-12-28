import type {RocheAmbient,RocheCue} from './roche-play.ts';
import type {SuiteNoteEvent,SuiteSoundtrackMeta,SuiteStepResult} from './suite-scores.ts';

// 《近日无事》 · E major, a slow four, one phrase to nine seconds. Something enormous is in the sky and nobody says so:
// the bass lies very low and hardly moves, the piano says a few words over it and leaves the rest to the wind.
export const rocheMeta:SuiteSoundtrackMeta={
  id:'nothing-lately',title:'近日无事',stepSeconds:.57,loopSteps:128,
  reverbSeconds:5.6,reverbSend:.50,delayBeats:3,delayFeedback:.24,delayEcho:.14,
  ambience:{mode:'breeze',cutoff:300,q:.4,gain:.08}, // the hillside brings its own wind
};
type Lead=readonly [at:number,midi:number,length:number];
const PHRASES:readonly {bass:number;chord:readonly number[];lead:readonly Lead[];answer?:readonly [number,number]}[]=[
  {bass:28,chord:[47,54,56,63],lead:[[2,71,4],[7,68,3],[10,66,6]]},
  {bass:37,chord:[49,56,59,64],lead:[[3,64,3],[8,75,7]],answer:[14,80]},
  {bass:33,chord:[52,56,59,63],lead:[[2,73,3],[6,71,4],[11,68,5]]},
  {bass:35,chord:[47,54,59,64],lead:[[4,66,9]],answer:[13,83]},
  {bass:32,chord:[51,56,59,66],lead:[[1,71,3],[5,75,4],[10,73,6]]},
  {bass:33,chord:[49,56,61,64],lead:[[3,76,5],[9,71,6]],answer:[14,78]},
  {bass:30,chord:[49,52,57,64],lead:[[2,69,4],[7,68,3],[11,64,5]]},
  {bass:35,chord:[47,54,57,63],lead:[[3,66,10]]},
];
export function rocheStep(tick:number):SuiteStepResult{
  const {loopSteps,stepSeconds}=rocheMeta,step=((tick%loopSteps)+loopSteps)%loopSteps,k=Math.floor(step/16),beat=step%16,{bass,chord,lead,answer}=PHRASES[k],notes:SuiteNoteEvent[]=[];
  if(beat===0)notes.push({voice:'bass',midi:bass+12,volume:.030,duration:stepSeconds*12,pan:0});
  const note=lead.find(([at])=>at===beat);
  if(note)notes.push({voice:'piano',midi:note[1],volume:note[1]>=75?.030:.035,duration:Math.max(2.2,note[2]*stepSeconds*1.35),pan:-.06,offset:.018*((k+beat)%3)});
  // under it now and then an open fifth, rolled
  if(beat===(k%2?5:0)||beat===12&&k%4===2){notes.push({voice:'rhodes',midi:chord[0],volume:.012,duration:4.6,pan:-.24},{voice:'rhodes',midi:chord[1],volume:.010,duration:4.4,pan:.20,offset:.11});}
  if(answer&&beat===answer[0])notes.push({voice:'bell',midi:answer[1],volume:.0065,duration:4.2,pan:k%4===1?.42:-.42});
  return {pad:beat===0?{notes:chord,level:.0128,attack:3.6,hold:16*stepSeconds-3.1,release:4.4,cutoff:540}:undefined,notes};
}

const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
/** the song after the news, played by nobody in particular: beats from its beginning, midi, beats long */
const SONG:readonly Lead[]=[[0,64,2],[2,68,1],[3,71,3],[6,73,1],[7,71,1],[8,68,4],[12,66,2],[14,68,1],[15,64,5],[22,61,2],[24,64,2],[26,66,1],[27,68,3],[30,71,2],[32,73,4],[36,75,1],[37,73,1],[38,71,6],[46,68,2],[48,69,2],[50,68,1],[51,66,3],[54,64,2],[56,66,8]];

/** The hillside, the car, the hill they drive through, and what stands over all of it. Everything passes the ambience fader. */
export class RocheAudio{
  private ctx:AudioContext;private root:GainNode;private out:GainNode;private hands:GainNode;private echo:GainNode;private white:AudioBuffer;private brown:AudioBuffer;private effects:AudioNode[]=[];private loops:{stop():void}[]=[];
  private last=-Infinity;private x=0;private z=0;private yaw=0;private tunnel=0;private near=0;private heat=0;private was=0;
  private readonly wind:GainNode;private readonly gust:{gain:GainNode;filter:BiquadFilterNode};private readonly reeds:GainNode[];private readonly weight:GainNode;private readonly breath:GainNode;private readonly bay:{gain:GainNode;pan:StereoPannerNode};private readonly tube:GainNode;
  private readonly car:{out:GainNode;pan:StereoPannerNode;dull:BiquadFilterNode;engine:AudioBufferSourceNode;fire:GainNode;whine:OscillatorNode;gears:GainNode;tyres:GainNode;ears:GainNode};
  private readonly set:{out:GainNode;pan:StereoPannerNode;hiss:GainNode;voice:GainNode;throat:OscillatorNode;mouth:BiquadFilterNode[]};
  private nextChirp=[1.2,2.1,3.4];private nextHorn=26;private nextKite=11;private nextDrip=0;private nextTink=0;private nextTick=0;private nextRattle=0;private spoken=0;private speech=0;private syllable=0;private song=-1;private songAt=0;private on=false;
  constructor(ctx:AudioContext,send:AudioNode){
    this.ctx=ctx;const now=ctx.currentTime,rate=ctx.sampleRate,buffer=(brown:boolean)=>{const b=ctx.createBuffer(1,rate*4,rate),d=b.getChannelData(0),n=d.length,f=Math.round(rate*.08);let low=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;low=(low+w*.09)/1.03;d[i]=brown?low*2.4:w*.5;}for(let i=0;i<f;i++){const k=i/f;d[i]=d[i]*k+d[n-f+i]*(1-k);}return b;};
    this.white=buffer(false);this.brown=buffer(true);
    this.root=ctx.createGain();this.root.gain.setValueAtTime(0,now);this.root.gain.linearRampToValueAtTime(5,now+2.2);this.root.connect(send);
    this.out=ctx.createGain();this.out.connect(this.root);this.hands=ctx.createGain();this.hands.gain.value=4.2;this.hands.connect(this.root);
    // two and a half seconds of tiled vault
    const hall=ctx.createConvolver(),L=Math.floor(rate*2.7),ir=ctx.createBuffer(2,L,rate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);let low=0;for(let i=0;i<L;i++){const t=i/rate,k=Math.exp(-t*2.1)*Math.min(1,t/.012);low+=((Math.random()*2-1)-low)*(.08+.5*Math.exp(-t*2.4));d[i]=low*k*.5;}}
    hall.buffer=ir;this.echo=ctx.createGain();this.echo.gain.value=0;this.echo.connect(hall).connect(this.root);this.hands.connect(this.echo);this.effects.push(hall);
    this.wind=this.loop(this.brown,'lowpass',300,.3,this.out).gain;this.gust=this.loop(this.white,'bandpass',420,.55,this.out);
    this.reeds=[this.loop(this.white,'bandpass',2500,.6,this.out).gain,this.loop(this.white,'bandpass',5200,.8,this.out).gain];
    this.tube=this.loop(this.brown,'bandpass',118,1.5,this.root).gain;
    // what stands over the bay: three low notes that never quite agree, and a slow breath in them
    this.weight=ctx.createGain();this.weight.gain.value=0;this.weight.connect(this.root);
    for(const [hz,level] of [[41.2,.50],[41.36,.42],[61.7,.24],[82.55,.085]] as const){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=hz;g.gain.value=level;o.connect(g).connect(this.weight);o.start(now);this.loops.push({stop(){o.stop();o.disconnect();g.disconnect();}});}
    this.breath=this.loop(this.brown,'bandpass',92,2.2,this.weight,0).gain;
    const bay=ctx.createGain(),bayPan=ctx.createStereoPanner();bay.gain.value=0;bay.connect(bayPan).connect(this.root);this.bay={gain:bay,pan:bayPan};this.loop(this.brown,'lowpass',170,.4,bay,.8);this.loop(this.white,'bandpass',340,.5,bay,.045);this.effects.push(bay,bayPan);
    // ---- the jeep: four cylinders, none of them quite like the next
    const out=ctx.createGain(),pan=ctx.createStereoPanner(),dull=ctx.createBiquadFilter();dull.type='lowpass';dull.frequency.value=5200;dull.Q.value=.3;out.gain.value=0;out.connect(dull).connect(pan).connect(this.root);pan.connect(this.echo);
    const M=Math.floor(rate*1.28),motor=ctx.createBuffer(1,M,rate),e=motor.getChannelData(0),each=M/32,own=[1,.80,.93,.74];for(let k=0;k<32;k++){const a=own[k%4]*(.92+.16*Math.random()),start=Math.floor(k*each+(Math.random()-.5)*each*.05),long=Math.floor(each*2.6);let low=0;for(let i=0;i<long;i++){const t=i/rate,n=Math.random()*2-1;low+=(n-low)*.22;const v=a*(Math.exp(-t*58)*(Math.sin(6.2832*78*t+.4)+.55*Math.sin(6.2832*157*t)+.24*Math.sin(6.2832*296*t+1))+.55*low*Math.exp(-t*90))*Math.min(1,t/.0016);e[(start+i+M)%M]+=v*.34;}}
    const engine=ctx.createBufferSource(),fire=ctx.createGain();engine.buffer=motor;engine.loop=true;engine.playbackRate.value=1;fire.gain.value=0;engine.connect(fire).connect(out);engine.start(now);
    const whine=ctx.createOscillator(),gears=ctx.createGain(),soft=ctx.createBiquadFilter();whine.type='triangle';whine.frequency.value=220;soft.type='lowpass';soft.frequency.value=900;gears.gain.value=0;whine.connect(soft).connect(gears).connect(out);whine.start(now);
    const tyres=this.loop(this.white,'bandpass',620,.5,out).gain,ears=this.loop(this.brown,'lowpass',560,.35,this.root).gain;
    this.loops.push({stop(){engine.stop();whine.stop();for(const n of [engine,fire,whine,soft,gears,out,dull,pan])n.disconnect();}});this.car={out,pan,dull,engine,fire,whine,gears,tyres,ears};
    // ---- the wireless: a small loudspeaker, a voice with no words left in it
    const speaker=ctx.createGain(),side=ctx.createStereoPanner(),thin=ctx.createBiquadFilter(),box=ctx.createBiquadFilter();speaker.gain.value=0;thin.type='highpass';thin.frequency.value=420;box.type='lowpass';box.frequency.value=2900;box.Q.value=.9;speaker.connect(thin).connect(box).connect(side).connect(this.root);side.connect(this.echo);
    const hiss=this.loop(this.white,'bandpass',1900,.7,speaker).gain,voice=ctx.createGain();voice.gain.value=0;const throat=ctx.createOscillator();throat.type='sawtooth';throat.frequency.value=118;const mouth=[620,1240,2500].map((hz,i)=>{const f=ctx.createBiquadFilter(),g=ctx.createGain();f.type='bandpass';f.frequency.value=hz;f.Q.value=7+i*2;g.gain.value=[1,.62,.24][i];throat.connect(f).connect(g).connect(voice);this.effects.push(f,g);return f;});voice.connect(speaker);throat.start(now);
    this.loops.push({stop(){throat.stop();for(const n of [throat,voice,speaker,thin,box,side])n.disconnect();}});this.set={out:speaker,pan:side,hiss,voice,throat,mouth};
    this.effects.push(this.root,this.out,this.hands,this.echo,this.weight);
  }
  private loop(b:AudioBuffer,type:BiquadFilterType,hz:number,q:number,to:AudioNode,level=0){const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=b;s.loop=true;s.playbackRate.value=rnd(.95,1.05);f.type=type;f.frequency.value=hz;f.Q.value=q;g.gain.value=level;s.connect(f).connect(g).connect(to);s.start(c.currentTime);this.loops.push({stop(){s.stop();s.disconnect();f.disconnect();g.disconnect();}});return {gain:g,filter:f};}
  /** somewhere on the hill: how loud and on which side */
  private at(x:number,z:number,ref:number):[level:number,pan:number]{const dx=x-this.x,dz=z-this.z,d=Math.hypot(dx,dz);return [ref/(ref+Math.max(0,d-ref*.4)),Math.max(-1,Math.min(1,(dx*Math.cos(this.yaw)-dz*Math.sin(this.yaw))/Math.max(d,.6)*Math.min(1,d/1.6)*.85))];}
  private place(level:number,pan:number,to:AudioNode=this.hands){const g=this.ctx.createGain(),p=this.ctx.createStereoPanner();g.gain.value=level;p.pan.value=pan;g.connect(p).connect(to);return {g,free(){g.disconnect();p.disconnect();}};}
  private tone(to:AudioNode,t:number,hz:number,level:number,attack:number,decay:number,type:OscillatorType='sine',glide?:number,done?:()=>void){const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);if(glide)o.frequency.exponentialRampToValueAtTime(glide,t+attack+decay);g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);o.connect(g).connect(to);o.onended=()=>{o.disconnect();g.disconnect();done?.();};o.start(t);o.stop(t+attack+decay+.02);return o;}
  private puff(to:AudioNode,t:number,hz:number,q:number,level:number,attack:number,decay:number,type:BiquadFilterType='bandpass',done?:()=>void){const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.white;s.playbackRate.value=rnd(.9,1.1);f.type=type;f.frequency.setValueAtTime(hz,t);f.Q.value=q;g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.exponentialRampToValueAtTime(.00001,t+attack+decay);s.connect(f).connect(g).connect(to);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();done?.();};s.start(t,rnd(0,2.5));s.stop(t+attack+decay+.02);}
  update(x:number,y:number,z:number,yaw:number,a:RocheAmbient){
    const t=this.ctx.currentTime,step=t-this.last;if(step<.05)return;const dt=Math.min(.5,step);this.last=t;this.x=x;this.z=z;this.yaw=yaw;this.tunnel=a.tunnel;const to=(p:AudioParam,v:number,k:number)=>p.setTargetAtTime(v,t,k),out=1-a.tunnel,c=a.car;void y;
    // wind: long gusts, a restlessness on top; it hisses where there are reeds
    const g=Math.max(0,.46+.30*Math.sin(t*.31)+.20*Math.sin(t*.173+1.3)+.13*Math.sin(t*.83+.4));
    to(this.wind.gain,(.046+.070*g)*(.35+.65*a.open)*(.12+.88*out),.5);to(this.gust.gain.gain,(.008+.042*g*g)*(.4+.6*a.open)*out,.45);to(this.gust.filter.frequency,300+330*g,.6);
    to(this.reeds[0].gain,(.022+.22*g*g)*a.reeds*out,.4);to(this.reeds[1].gain,(.011+.13*g*g*g)*a.reeds*out,.35);
    to(this.echo.gain,a.tunnel*.75,.3);to(this.tube.gain,a.tunnel*.13,.6);
    to(this.weight.gain,(.030+.030*a.open)*(1-.55*a.tunnel)*(.8+.2*Math.sin(t*.21)),1.2);to(this.breath.gain,.35+.55*Math.max(0,Math.sin(t*.137)),1.5);
    const [,side]=this.at(this.x+120,this.z-1500,900);to(this.bay.gain.gain,(.028+.034*a.open)*out,.8);to(this.bay.pan.pan,side*.6,.3);
    // the car: near it is everything, from the hill it is a small thing on a road
    const [near,pan]=a.aboard?[1,0]:this.at(c.x,c.z,5.5);this.near=near;const v=c.speed,load=Math.min(1,v/6);this.heat=Math.max(0,Math.min(1,this.heat+(c.engine>.5?dt/20:-dt/70)));
    to(this.car.out.gain,near*(a.aboard?1.24:1.45),.12);to(this.car.pan.pan,pan,.12);to(this.car.dull.frequency,a.aboard?4200:700+4200*near*near,.2);
    to(this.car.fire.gain,c.engine*(.25+.16*load),.10);to(this.car.engine.playbackRate,Math.max(.25,.38+c.revs*.52),.10);to(this.car.whine.frequency,90+v*61,.10);to(this.car.gears.gain,c.engine*load*.030,.15);to(this.car.tyres.gain,Math.pow(load,1.3)*.110,.15);to(this.car.ears.gain,a.aboard?load*load*.085*(.8+.3*g):0,.3);
    if(this.was>.5&&c.engine<=.5)this.nextTink=t+1.4;this.was=c.engine;
    // things in the car touch one another
    if(a.aboard&&v>1.5&&t>=this.nextRattle){this.nextRattle=t+rnd(.5,3.2)/(.4+load);const p=this.place(rnd(.25,1),rnd(-.5,-.1));this.tone(p.g,t,rnd(2350,2500),.010,.001,.16);this.tone(p.g,t,rnd(3700,3900),.005,.001,.09,'sine',undefined,p.free);}
    // and it ticks while it cools
    if(c.engine<.3&&this.heat>.15&&near>.45&&t>=this.nextTink){this.nextTink=t+rnd(.7,3.6)/(.3+this.heat);const p=this.place(near*this.heat,pan);this.tone(p.g,t,rnd(3100,4600),.012,.001,.045,'sine',undefined,p.free);}
    // autumn crickets, only where one stands still among the grass
    for(let i=0;i<3;i++)if(t>=this.nextChirp[i]){this.nextChirp[i]=t+rnd(.55,1.5)+(Math.random()<.2?rnd(2,5):0);const level=a.reeds*out*(a.aboard?.25:1)*(1-.5*g);if(level>.12){const p=this.place(level,[-.6,.15,.7][i]),hz=[4320,4710,5080][i],n=3+Math.floor(Math.random()*3);for(let k=0;k<n;k++)this.tone(p.g,t+k*.052,hz,.0052,.007,.028,'sine',undefined,k===n-1?p.free:undefined);}}
    if(t>=this.nextHorn){this.nextHorn=t+rnd(58,120);if(a.tunnel<.5){const p=this.place(.9*out*(.4+.6*a.open),side*.7);for(const [hz,l] of [[92.5,.040],[138.6,.026],[185,.012]] as const)this.swell(p.g,t,hz,l,.5,2.6);this.swell(p.g,t+3.6,92.5,.028,.4,1.7,p.free);}}
    // a black kite over the ridge
    if(t>=this.nextKite){this.nextKite=t+rnd(34,80);if(a.tunnel<.2){const p=this.place(rnd(.5,1)*(.5+.5*a.open),rnd(-.7,.7)),o=this.tone(p.g,t,2950,.0085,.10,1.25,'sine',undefined,p.free);o.frequency.cancelScheduledValues(t);o.frequency.setValueAtTime(2700,t);o.frequency.linearRampToValueAtTime(3050,t+.16);for(let k=0;k<17;k++)o.frequency.linearRampToValueAtTime(2960-k*36+(k%2?-85:75),t+.22+k*.058);}}
    if(a.tunnel>.4&&t>=this.nextDrip){this.nextDrip=t+rnd(1.6,6);const p=this.place(a.tunnel*(a.aboard?.4:1),rnd(-.8,.8));this.tone(p.g,t,rnd(900,1500),.018,.002,.09,'sine',rnd(1700,2400),p.free);}
    if(a.scope>.5&&t>=this.nextTick){this.nextTick=t+.25;this.puff(this.hands,t,3400,5,.010,.001,.018);}
    this.radio(t,a,near,pan);
  }
  private swell(to:AudioNode,t:number,hz:number,level:number,attack:number,hold:number,done?:()=>void){const o=this.ctx.createOscillator(),f=this.ctx.createBiquadFilter(),g=this.ctx.createGain();o.type='sawtooth';o.frequency.value=hz;f.type='lowpass';f.frequency.value=hz*3;f.Q.value=.5;g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(level,t+attack);g.gain.setValueAtTime(level,t+attack+hold*.5);g.gain.linearRampToValueAtTime(.00001,t+attack+hold+1.1);o.connect(f).connect(g).connect(to);o.onended=()=>{o.disconnect();f.disconnect();g.disconnect();done?.();};o.start(t);o.stop(t+attack+hold+1.15);}
  private radio(t:number,a:RocheAmbient,near:number,pan:number){
    const s=this.set,to=(p:AudioParam,v:number,k:number)=>p.setTargetAtTime(v,t,k);if(a.radio!==this.on){this.on=a.radio;this.spoken=0;this.song=-1;this.speech=0;}
    to(s.out.gain,a.radio?(a.aboard?1.35:near*near*1.35)*(1-.4*a.tunnel):0,.12);to(s.pan.pan,a.aboard?-.16:pan,.15);to(s.hiss.gain,a.radio?.030+.030*Math.max(0,Math.sin(t*.7))+a.tunnel*.16:0,.2);if(!a.radio){to(s.voice.gain,0,.05);return;}
    if(a.reading<this.spoken)this.spoken=0;
    if(a.reading>this.spoken){this.spoken=a.reading;this.speech=t+.5;this.song=-1;if(a.reading===1)for(let k=0;k<3;k++)this.tone(s.out,t+.05+k*.16,[784,988,1175][k],.09,.004,.5);if(a.reading>=6){this.song=0;this.songAt=t+4.6;}}
    // somebody reads the news in the next room of the ether
    if(t<this.speech+3.7&&t>=this.speech){if(t>=this.syllable){const rest=Math.random()<.13;this.syllable=t+(rest?rnd(.22,.42):rnd(.12,.21));const [f1,f2]=[[310,2250],[720,1220],[480,920],[560,1840],[340,840],[620,1650]][Math.floor(Math.random()*6)];to(s.mouth[0].frequency,f1,.018);to(s.mouth[1].frequency,f2,.022);s.throat.frequency.setTargetAtTime(rnd(104,142),t,.05);s.voice.gain.setTargetAtTime(rest?.02:rnd(.75,1.25),t,.022);s.voice.gain.setTargetAtTime(.18,t+.085,.03);}}
    else to(s.voice.gain,0,.05);
    // then the song: a few notes ahead, no more
    if(this.song>=0&&a.tunnel<.8){const beat=.52;while(this.song<SONG.length*2&&this.songAt+SONG[this.song%SONG.length][0]*beat+(this.song>=SONG.length?68*beat:0)<t+.25){const [b,m,l]=SONG[this.song%SONG.length],at=this.songAt+b*beat+(this.song>=SONG.length?68*beat:0),hz=440*2**((m-69)/12);if(at>=t-.05){const from=Math.max(t,at);this.tone(s.out,from,hz,.085,.03,l*beat*.95+.35,'triangle');this.tone(s.out,from,hz*2.003,.026,.02,l*beat*.6+.2);if(b%4===0)this.tone(s.out,from,hz/2*(m%12===4?1:.75),.050,.05,1.6,'triangle');}this.song++;}}
  }
  cue({kind,x,z}:RocheCue){
    const t=this.ctx.currentTime+.01,[level,pan]=x===undefined||z===undefined?[1,0]:this.at(x,z,3),p=this.place(level*1.8,pan),bus=p.g;
    if(kind==='brake'){for(let k=0;k<7;k++)this.puff(bus,t+k*.034+k*k*.0016,1500+k*90,5,.11,.001,.020);this.tone(bus,t+.31,92,.10,.004,.11);this.puff(bus,t+.31,700,1.4,.09,.002,.06,'bandpass',p.free);}
    else if(kind==='start'){for(let k=0;k<6;k++){this.tone(bus,t+.55+k*.135,88+k*4,.05,.02,.10,'sawtooth',72);this.puff(bus,t+.55+k*.135,900,1,.034,.02,.09);}this.puff(bus,t+1.4,340,.7,.16,.03,.42,'bandpass',p.free);}
    else if(kind==='step-in'){this.tone(bus,t,78,.10,.006,.13);this.puff(bus,t+.05,420,.8,.07,.02,.16);this.tone(bus,t+.16,340,.016,.05,.22,'triangle',296);this.puff(bus,t+.32,1900,.7,.030,.03,.20,'bandpass',p.free);}
    else if(kind==='step-out'){this.tone(bus,t,310,.014,.04,.18,'triangle',352);for(const d of [.12,.36]){this.tone(bus,t+d,84,.095,.005,.09);this.puff(bus,t+d,520,.8,.060,.006,.07);}this.puff(bus,t+.44,1700,.7,.020,.02,.14,'bandpass',p.free);}
    else if(kind==='dial'){this.puff(bus,t,2300,3,.10,.001,.016);this.puff(bus,t+.06,1500,.8,.055,.05,.34);this.tone(bus,t+.10,1900,.012,.05,.30,'sine',620,p.free);}
    else if(kind==='paper'){for(let k=0;k<6;k++)this.puff(bus,t+k*.085+rnd(0,.03),rnd(2600,5200),.8,rnd(.020,.046),.012,rnd(.05,.12),'bandpass',k===5?p.free:undefined);}
    else if(kind==='coin'){for(const [d,l] of [[0,1],[.085,.55],[.15,.32]] as const)for(const hz of [3130,4870,7020])this.tone(bus,t+d,hz*rnd(.995,1.005),.020*l,.001,.22);this.puff(bus,t+.42,260,1.2,.15,.002,.08);this.tone(bus,t+.42,128,.07,.003,.10,'sine',undefined,p.free);}
    else{this.puff(bus,t,1700,3,.09,.001,.022);this.tone(bus,t+.004,180,.04,.002,.05,'sine',undefined,p.free);}
  }
  dispose(){for(const l of this.loops)l.stop();this.loops=[];for(const e of this.effects)e.disconnect();this.effects=[];}
}
