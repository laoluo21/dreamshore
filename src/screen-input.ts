/** Pointer IDs keep movement and looking independent, including two-finger play. */
export function createScreenInput(canvas: HTMLCanvasElement, onLook: (dx: number, dy: number) => void) {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-move]'));
  const holds = new Map<number, HTMLButtonElement>();
  const keyboardHolds = new Set<HTMLButtonElement>();
  const movement = { x: 0, z: 0 };
  const forward=buttons.find(button=>button.dataset.move==='forward');
  const label=document.querySelector<HTMLElement>('.direction-label');
  let locked=false;
  let gesture:{id:number;x:number;y:number;start:number;raised:boolean}|null=null;
  const holdMs=200, swipeDistance=36;
  function raised(event:PointerEvent){
    if(!gesture || event.pointerId!==gesture.id)return false;
    const up=gesture.y-event.clientY;
    return up>=swipeDistance && up>Math.abs(event.clientX-gesture.x);
  }
  let active = false;
  let screenMode = false;
  let lookPointer: number | null = null;
  let lastX = 0;
  let lastY = 0;

  function updateMovement() {
    movement.x = movement.z = 0;
    const pressed = new Set([...holds.values(), ...keyboardHolds]);
    if(locked && forward)pressed.add(forward);
    forward?.classList.toggle('forward-locked',locked);
    forward?.setAttribute('aria-label',locked?'停止自动前进':'向前移动，按住并上滑锁定前进');
    if(label)label.textContent=locked?'自动前进 · 点 ■ 停止':gesture?.raised?'松开锁定前进':gesture?'↑ 上滑锁定':'漫 步';
    for (const button of buttons) {
      const down = pressed.has(button);
      button.classList.toggle('pressed', down);
      button.setAttribute('aria-pressed', String(down));
      if (!down) continue;
      if (button.dataset.move === 'left') movement.x--;
      if (button.dataset.move === 'right') movement.x++;
      if (button.dataset.move === 'forward') movement.z++;
      if (button.dataset.move === 'backward') movement.z--;
    }
  }

  function clear() {
    gesture=null;locked=false;
    for (const [pointerId, button] of holds) {
      if (button.hasPointerCapture(pointerId)) button.releasePointerCapture(pointerId);
    }
    holds.clear(); keyboardHolds.clear();
    if (lookPointer !== null && canvas.hasPointerCapture(lookPointer)) canvas.releasePointerCapture(lookPointer);
    lookPointer = null;
    updateMovement();
  }

  // Pointer cancellation alone does not suppress every mobile browser's long-press gesture.
  // Cancel the native touch gesture at its start without replacing our pointer-ID controls.
  for(const surface of [canvas,...buttons]){
    for(const type of ['touchstart','touchmove'])surface.addEventListener(type,event=>{
      if(active&&(surface===canvas||screenMode)&&event.cancelable)event.preventDefault();
    },{passive:false,capture:true});
    surface.addEventListener('dragstart',event=>{if(active)event.preventDefault();});
  }
  for(const type of ['selectstart','contextmenu'])document.addEventListener(type,event=>{
    const target=event.target as HTMLElement|null;
    if(active&&!target?.closest?.('input,textarea,select,[contenteditable="true"],#settings'))event.preventDefault();
  },{capture:true});

  for (const button of buttons) {
    button.addEventListener('pointerdown', event => {
      if (!active || !screenMode || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      if(button===forward && locked){
        locked=false;gesture=null;updateMovement();return;
      }
      if(button.dataset.move==='backward'){
        locked=false;gesture=null;
      }else if(button===forward && !gesture && ![...holds.values()].some(b=>b.dataset.move==='backward')){
        gesture={id:event.pointerId,x:event.clientX,y:event.clientY,start:event.timeStamp,raised:false};
      }
      holds.set(event.pointerId, button);
      button.setPointerCapture(event.pointerId);
      updateMovement();
    });
    button.addEventListener('pointermove',event=>{
      if(gesture?.id!==event.pointerId)return;
      const ready=raised(event) && event.timeStamp-gesture.start>=holdMs;
      if(ready!==gesture.raised){gesture.raised=ready;updateMovement();}
    });
    const release = (event: PointerEvent) => {
      if(gesture?.id===event.pointerId){
        if(event.type==='pointerup' && raised(event) && event.timeStamp-gesture.start>=holdMs)locked=true;
        gesture=null;
      }
      holds.delete(event.pointerId);
      updateMovement();
    };
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('lostpointercapture', release);
    button.addEventListener('contextmenu', event => event.preventDefault());
    button.addEventListener('keydown', event => {
      if (!active || !screenMode || !['Space', 'Enter'].includes(event.code)) return;
      event.preventDefault();
      if(event.repeat)return;
      if(button===forward && locked){locked=false;updateMovement();return;}
      if(button.dataset.move==='backward'){locked=false;gesture=null;}
      keyboardHolds.add(button);updateMovement();
    });
    button.addEventListener('keyup', event => {
      if (!['Space', 'Enter'].includes(event.code)) return;
      event.preventDefault(); keyboardHolds.delete(button); updateMovement();
    });
    button.addEventListener('blur', () => { keyboardHolds.delete(button); updateMovement(); });
  }

  canvas.addEventListener('pointerdown', event => {
    if (!active || document.pointerLockElement || lookPointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    lookPointer = event.pointerId; lastX = event.clientX; lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!active || document.pointerLockElement || event.pointerId !== lookPointer) return;
    onLook(event.clientX - lastX, event.clientY - lastY);
    lastX = event.clientX; lastY = event.clientY;
  });
  const releaseLook = (event: PointerEvent) => { if (lookPointer === event.pointerId) lookPointer = null; };
  canvas.addEventListener('pointerup', releaseLook);
  canvas.addEventListener('pointercancel', releaseLook);
  canvas.addEventListener('lostpointercapture', releaseLook);
  canvas.addEventListener('contextmenu', event => { if (active) event.preventDefault(); });
  window.addEventListener('blur', clear);
  window.addEventListener('resize', clear);
  document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });

  return {
    movement,
    clear,
    setState(isActive: boolean, useScreen: boolean) {
      active = isActive; screenMode = useScreen;
      clear();
    },
  };
}
