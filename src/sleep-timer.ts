// The deadline follows wall time so background suspension never grants extra minutes.
export const sleepDurations=[5,15,30,45,60,90,120] as const;

export function createSleepTimer(options:{
  now:()=>number;
  request:(()=>Promise<WakeLockSentinel>)|undefined;
  changed:()=>void;
  expired:()=>void;
}){
  let deadline=0,visible=true,revision=0;
  let wake:'idle'|'pending'|'held'|'unavailable'='idle';
  let lock:WakeLockSentinel|undefined;
  let timer:ReturnType<typeof setTimeout>|undefined;
  function remaining(){return Math.max(0,Math.ceil((deadline-options.now())/1000));}
  function drop(){
    revision++;
    const previous=lock;lock=undefined;wake='idle';
    if(previous)void previous.release().catch(()=>{});
  }
  function cancel(){
    clearTimeout(timer);deadline=0;drop();options.changed();
  }
  function tick(){
    clearTimeout(timer);
    if(!deadline)return;
    const left=deadline-options.now();
    if(left<=0){cancel();options.expired();return;}
    options.changed();
    if(visible)timer=setTimeout(tick,Math.min(left,1000));
  }
  async function acquire(){
    if(!deadline || !visible || wake==='pending' || lock)return;
    const version=revision;
    try{
      if(!options.request)throw new Error('unavailable');
      wake='pending';options.changed();
      const next=await options.request();
      if(version!==revision){void next.release().catch(()=>{});return;}
      if(next.released)throw new Error('released');
      lock=next;wake='held';
      next.addEventListener('release',()=>{
        if(lock!==next)return;
        lock=undefined;wake='unavailable';options.changed();
      },{once:true});
    }catch{if(version!==revision)return;wake='unavailable';}
    options.changed();
  }
  return {
    get active(){return deadline!==0;},get wake(){return wake;},remaining,cancel,
    start(minutes:number){cancel();deadline=options.now()+minutes*60000;tick();void acquire();},
    retry(){tick();void acquire();},
    setVisible(value:boolean){
      visible=value;
      if(!visible)drop();
      tick();if(visible)void acquire();
    }
  };
}
