import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ambience } from '../src/audio.ts';

class Param {
  value = 0;
  cancelScheduledValues() {}
  setValueAtTime(value) { this.value = value; }
  linearRampToValueAtTime(value) { this.value = value; }
  exponentialRampToValueAtTime(value) { assert.ok(value > 0); this.value = value; }
  setTargetAtTime(value) { this.value = value; }
}
class Node {
  gain = new Param(); frequency = new Param(); detune = new Param(); pan = new Param();
  playbackRate = new Param();
  Q = new Param(); delayTime = new Param(); threshold = new Param(); knee = new Param();
  ratio = new Param(); attack = new Param(); release = new Param();
  connect(node) { assert.ok(node); this.destination=node; return node; }
  disconnect() { this.disconnected=true; }
  start() { this.started=true; }
  stop() { this.stopped=true; }
}
class Context {
  sampleRate = 8000; currentTime = 0; state = 'suspended'; destination = new Node(); oscillators = []; sources = [];
  async resume() { this.state = 'running'; }
  async close() { this.state = 'closed'; }
  createGain() { return new Node(); }
  createDynamicsCompressor() { return new Node(); }
  createConvolver() { return new Node(); }
  createDelay() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createStereoPanner() { return new Node(); }
  createBuffer(channels, length) { const data = Array.from({length:channels},()=>new Float32Array(length)); return { getChannelData:i=>data[i] }; }
  createOscillator() { const node = new Node(); this.oscillators.push(node); return node; }
  createBufferSource() { const node = new Node(); this.sources.push(node); return node; }
}

test('score starts only after activation and repeated start reuses the audio context', async () => {
  const ctx = new Context(); let created = 0;
  const audio = new Ambience(() => { created++; return ctx; });
  assert.equal(created, 0); assert.equal(audio.enabled, false);
  audio.setLocation('sunset');await audio.start();
  assert.equal(ctx.state, 'running'); assert.equal(audio.enabled, true);
  assert.ok(ctx.oscillators.length >= 10, 'pad and melody actually scheduled');
  const count = ctx.oscillators.length;
  await audio.start(); assert.equal(created, 1); assert.equal(ctx.oscillators.length, count, 'no duplicate score on re-enter');
  audio.dispose();
});

test('walking emits distance-based steps; idle, mute and background suppress them', async () => {
  const ctx = new Context(); const audio = new Ambience(() => ctx); await audio.start();
  const seaSources = ctx.sources.length;
  audio.updateMovement(.1); audio.updateMovement(.1);
  assert.equal(ctx.sources.length, seaSources);
  audio.updateMovement(.2);
  assert.equal(ctx.sources.length, seaSources + 1);
  audio.updateMovement(0); audio.updateMovement(0); assert.equal(ctx.sources.length, seaSources + 1);
  await audio.toggle(); assert.equal(audio.enabled, false);
  audio.updateMovement(2); assert.equal(ctx.sources.length, seaSources + 1);
  await audio.start(); assert.equal(audio.enabled, false, 're-enter does not undo explicit mute');
  await audio.toggle(); audio.setActive(false); audio.updateMovement(2);
  assert.equal(ctx.sources.length, seaSources + 1);
  ctx.currentTime+=1; audio.setActive(true); audio.updateMovement(1, true);
  assert.equal(ctx.sources.length, seaSources + 2);
  audio.dispose();
});

test('a long interruption or teleport does not schedule a backlog of footsteps or notes', async () => {
  const ctx = new Context(); const audio = new Ambience(() => ctx); await audio.start();
  const before = ctx.sources.length; audio.updateMovement(1000);
  assert.equal(ctx.sources.length, before, 'teleport is silent');
  audio.setActive(false); ctx.currentTime = 10000;
  const voices = ctx.oscillators.length; audio.setActive(true);
  assert.ok(ctx.oscillators.length - voices < 20, 'resume only schedules the short look-ahead');
  audio.dispose();
});

// Room changes must replace the entire dry + reverb path, including queued pad tails.
test('room transitions select distinct scores, isolate tails and respect mute', async () => {
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  audio.setLocation('courtyard');
  assert.equal(audio.soundtrack,'courtyard-lullaby');
  assert.equal(ctx.oscillators.length,0,'selection before a gesture never autoplays');
  await audio.start();
  const yardBus=audio.scoreBus,voices=ctx.oscillators.length;
  assert.equal(audio.sea.gain.value,0,'the courtyard does not play a river ambience');
  audio.setVolume('ambience',.8);assert.equal(audio.sea.gain.value,0);
  audio.setLocation('courtyard');assert.equal(ctx.oscillators.length,voices,'same room never restarts or duplicates notes');
  audio.setLocation('hall');
  assert.equal(audio.soundtrack,'hall-afterglow');assert.equal(yardBus.gain.value,0,'departing score fades to exact silence');
  assert.notEqual(audio.scoreBus,yardBus,'old delay and reverb cannot leak into new score');
  assert.equal(audio.sea.gain.value,0);
  const hallBus=audio.scoreBus;
  audio.setLocation('aqua');assert.notEqual(audio.scoreBus,hallBus);assert.equal(audio.soundtrack,'frutiger-aqua');assert.ok(audio.sea.gain.value>0 && audio.sea.gain.value<.8);
  const aquaBus=audio.scoreBus;audio.setLocation('online');assert.notEqual(audio.scoreBus,aquaBus,'distinct rooms isolate score buses');assert.equal(aquaBus.gain.value,0);assert.equal(audio.soundtrack,'last-online');
  const onlineBus=audio.scoreBus;audio.setLocation('online');assert.equal(audio.scoreBus,onlineBus,'same suite keeps current bus');
  audio.setLocation('sunset');assert.equal(audio.soundtrack,'dreamshore');assert.equal(audio.sea.gain.value,.8);
  await audio.toggle();const mutedVoices=ctx.oscillators.length;
  audio.setLocation('courtyard');assert.equal(audio.enabled,false);
  assert.equal(ctx.oscillators.length,mutedVoices,'muted travel never schedules music');
  await audio.toggle();assert.ok(ctx.oscillators.length>mutedVoices);
  audio.setActive(false);const pausedVoices=ctx.oscillators.length;
  audio.setLocation('hall');audio.setLocation('courtyard');
  assert.equal(ctx.oscillators.length,pausedVoices,'hidden tab stays quiet during travel');
  audio.setActive(true);audio.dispose();assert.equal(audio.retired.size,0);
});

test('every room and hall has its own bespoke soundtrack, looping score and ambient bed', async t => {
  const { SUITE_METADATA, suiteStep } = await import('../src/suite-scores.ts');
  const { ROOM_DIRECTORY } = await import('../src/portals.ts');
  const ctx = new Context(), audio = new Ambience(() => ctx);
  t.after(() => audio.dispose());
  await audio.start();
  const seenScores = new Set();
  const locations = ['hall', ...ROOM_DIRECTORY.map(r => r.id)];
  for (const loc of locations) {
    audio.setLocation(loc);
    assert.ok(!seenScores.has(audio.soundtrack), `${loc} should not share soundtrack ${audio.soundtrack}`);
    seenScores.add(audio.soundtrack);
    assert.ok(audio.soundtrackTitle.length > 0, `${loc} has a displayable title`);
  }
  const suiteIds = Object.keys(SUITE_METADATA).sort();
  assert.deepEqual(suiteIds, ['after-school', 'aqua', 'autumn', 'azure', 'cableway', 'horizon', 'lagoon', 'last-train', 'millennium-town', 'mistworks', 'nap-town', 'nocturne', 'online', 'roche-limit', 'school', 'skylight-pool', 'tidal-eye', 'velvet']);
  audio.setLocation('hall');
  for (const id of suiteIds) {
    const meta = SUITE_METADATA[id];
    assert.ok(meta.stepSeconds > .25 && meta.stepSeconds < .75, `${id} has a calm musical pulse`);
    assert.ok(meta.loopSteps >= 64 && meta.loopSteps <= 128);
    let padCount = 0, noteCount = 0;
    for (let i = 0; i < meta.loopSteps; i++) {
      const step = suiteStep(id, i);
      assert.deepEqual(step, suiteStep(id, i + meta.loopSteps), `${id} loops cleanly at ${meta.loopSteps}`);
      if (step.pad) {
        padCount++;
        assert.ok(step.pad.notes.length >= 3 && step.pad.notes.length <= 6);
        for (const midi of step.pad.notes) assert.ok(midi >= 36 && midi <= 88);
      }
      for (const note of step.notes) {
        noteCount++;
        assert.ok(note.midi >= 36 && note.midi <= 90, `${id} midi out of bounds: ${note.midi}`);
        assert.ok(note.volume > 0 && note.volume < 1, `${id} volume out of bounds`);
        assert.ok(note.duration > 0 && note.duration < 10, `${id} duration out of bounds`);
        assert.ok(note.pan >= -1 && note.pan <= 1, `${id} pan out of bounds`);
      }
    }
    assert.equal(padCount, 8, `${id} shifts harmony across 8 phrases`);
    assert.ok(noteCount >= 20, `${id} carries a full musical arrangement`);

    // Schedule a complete loop through Ambience and verify transition cleanup.
    const prevBus = audio.scoreBus;
    audio.setLocation(id);
    assert.notEqual(audio.scoreBus, prevBus);
    assert.equal(prevBus.gain.value, 0);
    assert.ok(audio.sea.gain.value > 0, `${id} enables its tailored ambient bed`);
    const oscBefore = ctx.oscillators.length;
    const srcBefore = ctx.sources.length;
    const baseTime = ctx.currentTime + .12;
    for (let i = 0; i <= meta.loopSteps; i++) {
      ctx.currentTime = baseTime + i * meta.stepSeconds;
      audio.scheduleMusic();
    }
    assert.ok(ctx.oscillators.length > oscBefore || ctx.sources.length > srcBefore, `${id} schedules real voices`);
  }
});

test('city ambience is scoped to sunset and respects the existing ambient and master buses', async () => {
 const ctx=new Context(),audio=new Ambience(()=>ctx);await audio.start();
 const before=ctx.oscillators.length;
 audio.updateCity(25,1,300,true,500);assert.equal(ctx.oscillators.length,before);
 audio.setLocation('sunset');const sunsetVoices=ctx.oscillators.length;audio.updateCity(25,1,300,true,500);
 assert.equal(ctx.oscillators.length,sunsetVoices+3,'two loops and one harbour call');
 audio.updateCity(25.5,1,300,true,500);assert.equal(ctx.oscillators.length,sunsetVoices+3,'departure does not repeat per frame');
 audio.setLocation('hall');const hallVoices=ctx.oscillators.length;audio.updateCity(205,1,300,true,500);assert.equal(ctx.oscillators.length,hallVoices);
 await audio.toggle();audio.setLocation('sunset');audio.updateCity(205,1,300,true,500);assert.equal(ctx.oscillators.length,hallVoices);
 audio.dispose();
});

test('rain reuses one source and follows pause, mute, location and disposal',async()=>{
 const ctx=new Context(),audio=new Ambience(()=>ctx);
 await audio.start();audio.setLocation('sunset');
 const before=ctx.sources.length;audio.updateWeather(1,false);
 assert.equal(ctx.sources.length,before+1);
 for(let i=0;i<20;i++)audio.updateWeather(i/20,i%2===0);
 assert.equal(ctx.sources.length,before+1);
 audio.setActive(false);audio.updateWeather(1,false);
 audio.setLocation('hall');audio.updateWeather(1,false);
 assert.equal(ctx.sources.length,before+1);
 audio.dispose();assert.equal(ctx.state,'closed');
});


test('footsteps reuse bounded samples, alternate subtly, and release nodes on end/pause',async()=>{
 const ctx=new Context(),audio=new Ambience(()=>ctx);await audio.start();
 const base=ctx.sources.length;let previous;
 const voices=[];
 for(let i=0;i<40;i++){
  ctx.currentTime+=.6;audio.updateMovement(1.1,'stone');
  const voice=[...audio.stepVoices].at(-1);assert.ok(voice);
  assert.notEqual(voice.source.buffer,previous,'adjacent steps never reuse the same grain');
  previous=voice.source.buffer;assert.ok(Math.abs(voice.pan.pan.value)<.09);
  assert.equal(Math.sign(voice.pan.pan.value),i%2?1:-1);
  voices.push(voice);voice.source.onended();
  assert.equal(audio.stepVoices.size,0);assert.ok(voice.source.disconnected&&voice.gain.disconnected&&voice.pan.disconnected);
 }
 assert.equal(ctx.sources.length,base+40);assert.equal(audio.stepBuffers.get('stone').length,8);
 ctx.currentTime+=.6;audio.updateMovement(1.1,'wood');const voice=[...audio.stepVoices][0];
 audio.setActive(false);assert.ok(voice.source.stopped);assert.equal(audio.stepVoices.size,0);
 audio.dispose();assert.equal(audio.stepBuffers.size,0);
});

test('cadence follows travelled distance at different frame rates, rejects invalid jumps and stops immediately',async()=>{
 async function walk(fps){
  const ctx=new Context(),audio=new Ambience(()=>ctx);await audio.start();const before=ctx.sources.length;
  for(let i=0;i<fps*4;i++){ctx.currentTime=i/fps;audio.updateMovement(2.15/fps,'tile');}
  const steps=ctx.sources.length-before;audio.dispose();return steps;
 }
 assert.ok(Math.abs(await walk(30)-await walk(60))<=1);
 const ctx=new Context(),audio=new Ambience(()=>ctx);await audio.start();const before=ctx.sources.length;
 for(const d of [NaN,Infinity,-1,1000,0])audio.updateMovement(d);
 assert.equal(ctx.sources.length,before);
 ctx.currentTime+=1;audio.updateMovement(.31);assert.equal(ctx.sources.length,before+1,'first footfall responds within a short starting stride');
 for(let i=0;i<120;i++){ctx.currentTime+=1/60;audio.updateMovement(0);}
 assert.equal(ctx.sources.length,before+1,'no trailing step loop while standing');
 audio.dispose();
});

test('surface lookup follows actual rugs and never blankets the old street or lower island',async()=>{
 const {footstepSurface}=await import('../src/footsteps.ts');
  assert.equal(footstepSurface('nocturne',0,2.1,-.45),'rug');
  assert.equal(footstepSurface('nocturne',0,1.7,4),'wood');
  assert.equal(footstepSurface('azure',0,1.7,2),'tile');
  assert.equal(footstepSurface('lagoon',1.31,1.28,2.82),'rug');
  assert.equal(footstepSurface('lagoon',.04,1.28,4.1),'tile');
  assert.equal(footstepSurface('horizon',-.3,1.646,2.65),'rug');
  assert.equal(footstepSurface('horizon',-.3,1.646,-.13),'tile');
 assert.equal(footstepSurface('courtyard',-4,1.7,-12),'stone');
 assert.equal(footstepSurface('hall',-2,1.7,-12),'tile');
 assert.equal(footstepSurface('online',0,1.7,1),'rug');
 assert.equal(footstepSurface('online',-3,1.6,-4),'stone');
 assert.equal(footstepSurface('online',-11.43,1.6,-10),'wood');
 assert.equal(footstepSurface('aqua',.14,1.55,-1.05),'rug');
 assert.equal(footstepSurface('aqua',-2,1.55,-4),'wood');
 assert.equal(footstepSurface('sunset',2.85,1.95,-.15),'rug');
 assert.equal(footstepSurface('sunset',2.85,-5.25,-.15),'stone');
 assert.equal(footstepSurface('sunset',0,-15,-32),'wood');
 assert.equal(footstepSurface('sunset',0,1.95,4.5),'tile');
});

test('Foley grains are bounded, click-free, distinct, with a softer carpet and a small cache budget',async()=>{
 const {synthesizeFootstep,FOOTSTEP_RATE,FOOTSTEP_VARIANTS}=await import('../src/footsteps.ts');
 const rms=data=>Math.sqrt(data.reduce((s,v)=>s+v*v,0)/data.length);
 let bytes=0;const levels={};
 for(const surface of ['tile','stone','wood','rug']){
  let sum=0,previous;
  for(let i=0;i<FOOTSTEP_VARIANTS;i++){
   const sample=synthesizeFootstep(surface,i);bytes+=sample.byteLength;sum+=rms(sample);
   assert.ok(sample.every(Number.isFinite));assert.ok(sample.every(v=>Math.abs(v)<.8),'ample mix headroom');
   assert.equal(sample[0],0);assert.ok(Math.abs(sample.at(-1))<.0001,'no abrupt tail cut');
   assert.ok(rms(sample)>.003,'audible signal');assert.notDeepEqual(sample,previous);
   assert.deepEqual(sample,synthesizeFootstep(surface,i),'stable reusable variants');previous=sample;
   assert.ok(rms(sample.subarray(Math.round(FOOTSTEP_RATE*.08),Math.round(FOOTSTEP_RATE*.18)))>.0005,'sole and scuff remain after the heel');
  }
  levels[surface]=sum/FOOTSTEP_VARIANTS;
 }
 assert.ok(levels.rug<levels.tile*.6,'carpet absorbs impact');
 assert.ok(bytes<1.2*1024*1024,'all surfaces together use under 1.2 MiB');
});

test('courtyard plays its own looping sleep score and clears it when returning to the hall',async()=>{
  const {courtyardPad, courtyardStep, COURTYARD_LOOP_STEPS, COURTYARD_PULSE}=await import('../src/courtyard-score.ts');
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  audio.setLocation('courtyard');await audio.start();
  assert.equal(audio.soundtrack,'courtyard-lullaby');assert.equal(audio.sea.gain.value,0);
  assert.equal(COURTYARD_LOOP_STEPS * COURTYARD_PULSE, 96);
  const start = .12;
  const pads = [];
  for (let i=0; i<=COURTYARD_LOOP_STEPS; i++) {
    assert.deepEqual(courtyardStep(i), courtyardStep(i+COURTYARD_LOOP_STEPS));
    assert.deepEqual(courtyardPad(i), courtyardPad(i+COURTYARD_LOOP_STEPS));
    const pad = courtyardPad(i);
    if (pad) {
      pads.push(pad);
      for (const midi of pad) assert.ok(midi >= 36 && midi <= 59, `sleep pad stays warm and low: ${midi}`);
    }
    ctx.currentTime = start + i * COURTYARD_PULSE;
    audio.scheduleMusic();
  }
  const keys = ctx.sources.filter(source => !source.loop);
  const phrase = Array.from({length:COURTYARD_LOOP_STEPS}, (_, i) => courtyardStep(i)).filter(Boolean);
  assert.equal(keys.length, phrase.length+1, 'one gentle stroke per written note through the loop seam');
  assert.ok(phrase.length < COURTYARD_LOOP_STEPS / 2);
  for (const [, midi, touch] of phrase) {
    assert.ok(midi >= 38 && midi <= 59, `courtyard sleep note stays warm and below B3: ${midi}`);
    if (midi >= 52) assert.ok(touch <= .45, `mid-register notes stay softer than the low bass: ${midi} @ ${touch}`);
  }
  assert.equal(pads.length, 9, 'eight breathing sleep chords plus loop seam');
  assert.ok(audio.pianoKeys.size >= 2 && audio.pianoKeys.size <= 3);
  assert.equal(keys[0].buffer, keys.at(-1).buffer);
  for (const buffer of audio.pianoKeys.values()) {
    const pcm = buffer.getChannelData(0);
    assert.equal(pcm[0], 0);
    assert.equal(Math.abs(pcm.at(-1)), 0);
    assert.ok(pcm.every(v => Number.isFinite(v) && Math.abs(v)<1));
    assert.ok(pcm.some(v => v>.4));
  }
  const bus=audio.scoreBus;audio.setLocation('hall');assert.equal(bus.gain.value,0);
  assert.equal(audio.soundtrack,'hall-afterglow');audio.dispose();
});

test('hall schedules its own sparse piano and sustained chords through the loop and clears both on exit',async t=>{
 const {HALL_BEAT,HALL_LOOP_BEATS,hallBeat}=await import('../src/hall-score.ts');
 const ctx=new Context(),audio=new Ambience(()=>ctx);t.after(()=>audio.dispose());
 assert.equal(audio.soundtrack,'hall-afterglow');
 await audio.start();
 const bus=audio.scoreBus,keys=[],pads=[];
 for(let i=0;i<=HALL_LOOP_BEATS;i++){
   const event=hallBeat(i);
   assert.deepEqual(event,hallBeat(i+HALL_LOOP_BEATS));
   if(event.key)keys.push(event.key);
   if(event.chord)pads.push(event.chord);
   ctx.currentTime=.12+i*HALL_BEAT;audio.scheduleMusic();
 }
 assert.equal(HALL_LOOP_BEATS*HALL_BEAT,60);
 assert.equal(pads.length,9);assert.ok(keys.length>16 && keys.length<26);
 assert.equal(ctx.sources.filter(s=>!s.loop).length,keys.length);
 assert.equal(ctx.oscillators.length,1+pads.flat().length*2);
 assert.equal(audio.sea.gain.value,0);
 audio.setLocation('courtyard');assert.equal(bus.gain.value,0);assert.notEqual(audio.scoreBus,bus);
 assert.equal(audio.soundtrack,'courtyard-lullaby');
});

test('sleep timer expires against wall time and releases late requests without touching a newer lock',async()=>{
 const {createSleepTimer}=await import('../src/sleep-timer.ts');
 let now=100000,ends=0;const pending=[];
 const makeLock=()=>Object.assign(new EventTarget(),{released:false,async release(){this.released=true;this.dispatchEvent(new Event('release'));}});
 const timer=createSleepTimer({now:()=>now,request:()=>new Promise(resolve=>pending.push(resolve)),changed(){},expired(){ends++;}});
 timer.start(30);timer.setVisible(false);timer.setVisible(true);
 const old=makeLock(),current=makeLock();
 pending[1](current);pending[0](old);await Promise.resolve();
 assert.ok(old.released);assert.ok(!current.released);assert.equal(timer.wake,'held');
 timer.setVisible(false);assert.ok(current.released);
 now+=31*60000;timer.setVisible(true);timer.setVisible(true);
 assert.equal(ends,1);assert.equal(timer.active,false);assert.equal(pending.length,2);
});

test('sleep countdown survives wake lock denial and revocation, and can be cancelled',async()=>{
 const {createSleepTimer}=await import('../src/sleep-timer.ts');
 let now=5000,tries=0,ends=0;
 const lock=Object.assign(new EventTarget(),{released:false,async release(){this.released=true;this.dispatchEvent(new Event('release'));}});
 const timer=createSleepTimer({now:()=>now,request:async()=>{if(++tries===1)throw Error('denied');return lock;},changed(){},expired(){ends++;}});
 timer.start(15);await Promise.resolve();assert.equal(timer.wake,'unavailable');
 now+=60000;timer.retry();await Promise.resolve();assert.equal(timer.remaining(),14*60);
 assert.equal(timer.wake,'held');await lock.release();assert.equal(timer.wake,'unavailable');
 timer.cancel();now+=30*60000;timer.setVisible(true);assert.equal(ends,0);
 const unsupported=createSleepTimer({now:()=>now,request:undefined,changed(){},expired(){ends++;}});
 unsupported.start(5);assert.equal(unsupported.wake,'unavailable');
 now+=5*60000;unsupported.setVisible(true);assert.equal(ends,1);
});

test('04 · the school lullaby crosses the loop on a sustained chord without a bell or bright attack',async t=>{
  const {SUITE_METADATA,suiteStep}=await import('../src/suite-scores.ts');
  const meta=SUITE_METADATA.school;
  const ctx=new Context(), audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());
  audio.setLocation('school');
  await audio.start();
  assert.equal(audio.soundtrack,'school-lullaby');
  assert.equal(audio.soundtrackTitle,'风吹过空教室');
  assert.ok(meta.loopSteps*meta.stepSeconds>90);
  assert.equal(meta.delayEcho,0);
  assert.ok(audio.sea.gain.value>0 && audio.sea.gain.value<.03);
  const filter=audio.scoreEffects.find(node=>node.type==='lowpass');
  assert.ok(filter && filter.frequency.value<=700);
  const attacks=[], pads=[];
  for(let i=0;i<meta.loopSteps;i++){
    const {notes,pad}=suiteStep('school',i);
    if(pad){
      pads.push([i,pad]);
      assert.ok(pad.level<.01 && pad.attack>=4 && pad.cutoff<=400);
    }
    for(const note of notes){
      assert.equal(note.voice,'piano');
      assert.ok(note.midi<=60 && note.volume<=.30);
      attacks.push(i);
    }
    ctx.currentTime=.12+i*meta.stepSeconds;
    audio.scheduleMusic();
  }
  for(let i=0;i<pads.length;i++){
    const [start,pad]=pads[i], [next,swell]=pads[(i+1)%pads.length];
    const ticks=(next-start+meta.loopSteps)%meta.loopSteps;
    assert.equal(pad.hold,ticks*meta.stepSeconds);
    assert.equal(pad.release,swell.attack,'each chord fades through the next chord’s attack');
  }
  assert.ok(attacks.length<=40);
  assert.ok(attacks[0]+meta.loopSteps-attacks.at(-1)>=6,'open space around the loop seam');
  assert.equal(ctx.sources.filter(s=>!s.loop).length,attacks.length);
  const bus=audio.scoreBus;
  audio.setLocation('hall');
  assert.equal(bus.gain.value,0);
  assert.notEqual(audio.scoreBus,bus);
});

test('manual piano keys respect mute, validity and the music bus',async t=>{
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());
  await audio.start();audio.setLocation('nocturne');
  const start=ctx.sources.length;
  audio.playPianoKey(60);audio.playPianoKey(62);audio.playPianoKey(109);
  assert.equal(ctx.sources.length,start+2);
  await audio.toggle();audio.playPianoKey(64);assert.equal(ctx.sources.length,start+2);
});

test('the bedroom headphones change the mix locally and preserve mute when leaving',async()=>{
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  audio.setLocation('horizon');await audio.start();
  assert.equal(audio.soundtrackTitle,'八月留声机');
  const before=ctx.sources.length;
  audio.wakeDesktop();assert.equal(ctx.sources.length,before+3,'three soft notes as the display wakes');
  const surf=audio.sea.gain.value,music=audio.music.gain.value;
  assert.ok(surf>0&&music>0);
  audio.wearHeadphones(true);
  assert.ok(audio.sea.gain.value<.15*surf&&audio.music.gain.value>music);
  audio.wearHeadphones(false);assert.equal(audio.sea.gain.value,surf);
  await audio.toggle();audio.wearHeadphones(true);
  const muted=ctx.sources.length;audio.wakeDesktop();assert.equal(ctx.sources.length,muted);
  audio.setLocation('hall');
  assert.equal(audio.enabled,false);assert.equal(audio.music.gain.value,music);
  assert.equal(audio.sea.gain.value,0);
  audio.dispose();
});

test('11 · underwater bedroom keeps the bubbles on the ambience fader and the desktop on music',async t=>{
  const {SUITE_METADATA,suiteStep}=await import('../src/suite-scores.ts');
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());
  audio.setLocation('horizon');await audio.start();
  const music=audio.music.gain.value;
  audio.wearHeadphones(true);
  audio.setLocation('lagoon');
  assert.equal(audio.music.gain.value,music,'headphones stay at the previous desk');
  assert.equal(audio.soundtrackTitle,'浮光慢游');
  const {stepSeconds,loopSteps}=SUITE_METADATA.lagoon;
  const bars=Array.from({length:loopSteps},(_,i)=>suiteStep('lagoon',i));
  assert.deepEqual(new Set(bars.flatMap(bar=>bar.notes.map(n=>n.voice))),new Set(['harp','flute','droplet']));
  for(const {pad} of bars.filter(step=>step.pad)){
    assert.equal(pad.hold,12*stepSeconds);
    assert.equal(pad.attack,pad.release);
  }
  const sea=audio.sea.gain.value, bubbles=audio.bubbleBus;
  assert.equal(bubbles.destination,audio.sea);
  assert.equal(audio.seaFilter.type,'lowpass');
  assert.ok(audio.seaFilter.frequency.value<=220);
  const start=ctx.oscillators.length;
  audio.wakeDesktop();
  const chime=ctx.oscillators.slice(start);
  assert.ok(chime.length>0 && chime.every(osc=>osc.started && osc.stopped));
  audio.wearHeadphones(true);audio.setLocation('lagoon');
  assert.ok(audio.sea.gain.value<sea*.15 && audio.music.gain.value>music);
  audio.setVolume('ambience',0);assert.equal(audio.sea.gain.value,0);
  ctx.currentTime=audio.nextBubble;audio.scheduleMusic();
  const trail=()=>ctx.oscillators.filter(osc=>osc.destination?.destination?.destination===bubbles);
  assert.ok(trail().length>=2 && trail().length<=4);
  for(const osc of trail()){
    osc.onended();assert.ok(osc.disconnected && osc.destination.disconnected && osc.destination.destination.disconnected);
  }
  audio.setActive(false);
  const paused=ctx.oscillators.length;
  ctx.currentTime=10000;audio.scheduleMusic();audio.wakeDesktop();
  assert.equal(ctx.oscillators.length,paused);
  const before=trail().length;
  audio.setActive(true);
  assert.ok(trail().length-before<=4,'no backlog of bubble trails on resume');
  await audio.toggle();
  const muted=ctx.oscillators.length;
  audio.wakeDesktop();assert.equal(ctx.oscillators.length,muted);
  audio.setLocation('horizon');
  assert.equal(audio.music.gain.value,music);
  assert.equal(audio.bubbleBus,undefined);assert.equal(bubbles.gain.value,0);
  assert.equal(audio.enabled,false);
  audio.dispose();assert.ok(bubbles.disconnected);
});

test('12 · footsteps pick out the school passage, stair landing, classroom, dais and dining floor',async()=>{
  const {footstepSurface,synthesizeFootstep}=await import('../src/footsteps.ts');
  const at=(x,y,z)=>footstepSurface('after-school',x,y,z);
  assert.equal(at(0,1.59,22),'stone');
  assert.equal(at(-8.27,.55,1.32),'tile');
  assert.equal(at(5.6,1.7,-75),'passage');
  assert.equal(at(5.6,1.7,-86),'stone');
  assert.equal(at(6.66,3.5,-111.85),'passage');
  assert.equal(at(15.3,5.34,-105.6),'passage');
  assert.equal(at(13.29,5.34,-112.47),'tile');
  assert.equal(at(22.9,5.46,-114.4),'wood');
  assert.equal(at(114.4,1.74,-136),'tile');
  assert.equal(at(114.4,1.7,-149),'stone');
  const step=synthesizeFootstep('passage',2),tile=synthesizeFootstep('tile',2);
  const tail=s=>s.slice(6400,7500).reduce((sum,v)=>sum+v*v,0);
  assert.ok(tail(step)>tail(tile)*4,'stair walls return more of the heel transient');
  assert.ok(step.every(v=>Number.isFinite(v)&&Math.abs(v)<.5));
  assert.equal(step[0],0);assert.equal(step.at(-1),0);
});

test('12 · a quiet acoustic score leaves the first rest for a single distant bell',async t=>{
  const {SUITE_METADATA,suiteStep}=await import('../src/suite-scores.ts');
  const meta=SUITE_METADATA['after-school'],ctx=new Context(),audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());
  audio.setLocation('after-school');await audio.start();
  const score=audio.scoreBus,outdoor=audio.summerBus;
  assert.equal(audio.soundtrackTitle,'在巷口等你');
  assert.ok(score.destination.frequency.value<=1800&&score.destination.destination===audio.music);
  assert.ok(outdoor.destination.frequency.value<=1000&&outdoor.destination.destination===audio.sea);
  const steps=Array.from({length:meta.loopSteps},(_,k)=>suiteStep('after-school',k));
  const notes=steps.flatMap(s=>s.notes);
  assert.deepEqual(new Set(notes.map(n=>n.voice)),new Set(['nylon','felt']));
  assert.ok(notes.every(n=>n.midi<=74&&n.offset>=0&&n.offset<.07));
  assert.ok(steps.slice(12,16).every(s=>!s.notes.some(n=>n.voice==='felt')));
  const bells=()=>ctx.oscillators.filter(o=>o.destination?.destination===outdoor);
  const advance=i=>{ctx.currentTime=.12+i*meta.stepSeconds;audio.scheduleMusic();};
  for(let i=0;i<11;i++)advance(i);
  assert.equal(bells().length,0);
  for(let i=11;i<2*meta.loopSteps;i++)advance(i);
  assert.equal(bells().length,8,'one four-note signal, two partials each, across two full passes');
  assert.ok(bells().every(o=>o.frequency.value<850&&o.stopped));
  const loops=ctx.sources.filter(s=>s.loop);
  assert.equal(loops.length,1,'no continuous insect tone underneath the score');
  assert.equal(loops[0].buffer.getChannelData(0).length,ctx.sampleRate*6,'only the shared wind bed loops');
  const keys=ctx.sources.filter(s=>!s.loop);
  assert.ok(keys.length>=2*notes.length);
  const samples=new Set(keys.map(s=>s.buffer));
  assert.ok(samples.size<=18&&samples.size>3,'both instruments reuse a compact set of samples');
  for(const buffer of samples){
    const pcm=buffer.getChannelData(0);
    assert.ok(pcm.every(v=>Number.isFinite(v)&&Math.abs(v)<1.5));
    assert.ok(pcm[0]===0&&pcm.at(-1)===0,'no hard-cut sample boundaries');
  }
  audio.setVolume('ambience',0);
  assert.equal(audio.sea.gain.value,0);assert.equal(audio.music.gain.value,.65);
  audio.setLocation('hall');
  assert.equal(outdoor.gain.value,0);assert.equal(score.gain.value,0);
  assert.equal(audio.schoolInstruments,undefined);
  audio.setLocation('after-school');assert.equal(audio.schoolBellPlayed,false);
});

test('12 · the street and dining room follow distance, yaw, ambience and room changes',async t=>{
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());
  const hear=(x,y,z,yaw=0)=>{ctx.currentTime+=.12;audio.updateSchool(x,y,z,yaw);};
  hear(-8.4,.55,1);assert.equal(ctx.sources.length,0);
  await audio.start();const hall=ctx.sources.length;
  hear(-8.4,.55,1);assert.equal(ctx.sources.length,hall);
  audio.setLocation('after-school');
  const before=ctx.sources.length;
  hear(-8.4,.55,1);const motor=ctx.sources.at(-1);
  assert.equal(ctx.sources.length,before+1);
  assert.ok(motor.loop&&motor.started);
  const gain=motor.destination,pan=gain.destination;
  assert.equal(pan.destination,audio.sea);
  const close=gain.gain.value;
  assert.ok(pan.pan.value>0&&close>0);
  hear(-8.4,.55,1,Math.PI);assert.ok(pan.pan.value<0,'turning around reverses the same source');
  hear(-8.4,1.7,5.6);assert.ok(gain.gain.value<close);
  assert.equal(ctx.sources.length,before+1,'the motor uses a single loop');
  hear(3,1.7,-12);assert.ok(motor.stopped);motor.onended();
  assert.ok(motor.disconnected&&gain.disconnected&&pan.disconnected);
  hear(118,1.7,-140);const fan=ctx.sources.at(-1);
  assert.notEqual(fan,motor);assert.ok(fan.loop&&fan.started);
  assert.ok(audio.summerBus.gain.value<.3,'the walls quiet the outdoor bed');
  audio.setVolume('ambience',0);assert.ok(fan.stopped&&fan.disconnected);
  const quiet=ctx.sources.length;hear(118,1.7,-140);assert.equal(ctx.sources.length,quiet);
  audio.updateMovement(.5,'tile');assert.equal(ctx.sources.length,quiet+1,'steps retain a separate fader');
  audio.setVolume('ambience',.3);hear(118,1.7,-140);assert.equal(ctx.sources.at(-1).buffer,fan.buffer);
  await audio.toggle();assert.ok(ctx.sources.at(-1).stopped);
  const muted=ctx.sources.length;hear(-8.4,.55,1);assert.equal(ctx.sources.length,muted);
  await audio.toggle(); // Resuming the music can schedule a new plucked note.
  assert.ok(ctx.sources.slice(muted).every(s=>!s.loop),'no motor starts on unmute');
  const resumed=ctx.sources.length;
  audio.setActive(false);hear(-8.4,.55,1);assert.equal(ctx.sources.length,resumed);
  audio.setActive(true);hear(-8.4,.55,1);
  const last=ctx.sources.at(-1),school=audio.schoolAudio;
  assert.equal(last.buffer,motor.buffer);
  audio.setLocation('hall');assert.ok(last.stopped&&last.disconnected);
  assert.equal(school.voices.size,0);assert.equal(school.buffers.size,0);
  const end=ctx.sources.length;hear(-8.4,.55,1);assert.equal(ctx.sources.length,end);
});

test('12 · school sounds are sparse, bounded and do not replay a backlog on resume',async t=>{
  const ctx=new Context(),audio=new Ambience(()=>ctx);
  t.after(()=>audio.dispose());audio.setLocation('after-school');await audio.start();
  const school=audio.schoolAudio;
  for(const [x,z] of [[-8,1],[0,8],[0,24],[0,36],[15,-105],[24,-143],[128,-138]]){
    for(let i=0;i<140;i++){
      ctx.currentTime+=.1;audio.updateSchool(x,1.7,z,0);
      for(const v of school.voices)if(v.source.stopped||(!v.source.loop&&ctx.currentTime-v.at>6))v.source.onended();
    }
  }
  assert.deepEqual([...school.buffers.keys()].sort(),['ball','bicycle','bus','compressor','dishes','fan','gate','leaves','television','wok']);
  let bytes=0;
  for(const [sound,buffer] of school.buffers){
    const data=buffer.getChannelData(0);bytes+=data.byteLength;
    assert.ok(data.every(v=>Number.isFinite(v)&&Math.abs(v)<.8),sound);
    assert.ok(data.some(v=>Math.abs(v)>.1),sound);
    assert.equal(data[0],0);assert.equal(data.at(-1),0);
  }
  assert.ok(bytes<2.3*1024*1024);
  audio.setActive(false);ctx.currentTime+=7200;audio.setActive(true);
  const before=ctx.sources.length;
  audio.updateSchool(0,1.59,12,0);
  assert.equal(ctx.sources.length,before,'no stale events on the first frame');
});

test('19 · mist, passing tyres, the switchboard and an answering whistle follow the room',async t=>{
  const ctx=new Context(),audio=new Ambience(()=>ctx);t.after(()=>audio.dispose());
  audio.setLocation('mistworks');await audio.start();
  assert.equal(audio.soundtrack,'six-nineteen');assert.equal(audio.soundtrackTitle,'六点十九分的汽笛');
  const bed=audio.mistAudio,city={cars:[{x:3,s:6,v:6.3}],call:0,horn:0,haze:0};
  assert.ok(bed);
  const frame=(x,z,yaw)=>{ctx.currentTime+=.1;audio.updateMist(x,z,yaw,city);};
  frame(0,-6,0);const near=bed.tyres.gain.value,clear=bed.spray.gain.value;
  assert.ok(near>0&&bed.passing.pan.value>.7);
  frame(0,-6,Math.PI);assert.ok(bed.passing.pan.value<-.7);
  city.haze=.94;frame(-29,-215,0);
  assert.ok(bed.tyres.gain.value<near*.05&&bed.spray.gain.value>clear*4);
  const count=ctx.oscillators.length;
  city.call++;frame(0,-24,0);const call=ctx.oscillators.length;
  assert.ok(call-count>=16);frame(0,-24,0);assert.equal(ctx.oscillators.length,call);
  city.horn++;frame(-42,-321,0);
  assert.ok(ctx.oscillators.length>=call+20);
  const muted=ctx.oscillators.length;await audio.toggle();city.horn++;frame(-42,-321,0);
  assert.equal(ctx.oscillators.length,muted);
  const live=[...bed.voices];assert.ok(live.length>10);
  audio.setLocation('hall');assert.ok(!audio.mistAudio);
  assert.ok(live.every(s=>s.stopped&&s.disconnected));
  assert.equal(bed.voices.size,0);
});
