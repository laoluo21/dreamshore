import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScreenInput } from '../src/screen-input.ts';

class Surface extends EventTarget {
  constructor(direction) {
    super();
    this.dataset = { move: direction };
    this.captures = new Set();
    this.attributes = new Map();
    this.classes = new Set();
    this.classList = { toggle: (name, on) => on ? this.classes.add(name) : this.classes.delete(name) };
  }
  setPointerCapture(id) { this.captures.add(id); }
  hasPointerCapture(id) { return this.captures.has(id); }
  releasePointerCapture(id) { this.captures.delete(id); }
  setAttribute(key, value) { this.attributes.set(key, value); }
}
function dispatch(target, type, data = {}) {
  const event = new Event(type, { cancelable: true });
  const {at,...fields}=data;
  if(at!==undefined)Object.defineProperty(event,'timeStamp',{value:at});
  Object.assign(event, { pointerId: 1, pointerType: 'touch', button: 0, clientX: 0, clientY: 0 }, fields);
  target.dispatchEvent(event);
  return event;
}
function setup() {
  const buttons = Object.fromEntries(['forward', 'backward', 'left', 'right'].map(name => [name, new Surface(name)]));
  const canvas = new Surface();
  const doc = new EventTarget();
  doc.pointerLockElement = null; doc.hidden = false;
  doc.querySelector = () => null;
  doc.querySelectorAll = () => Object.values(buttons);
  globalThis.document = doc;
  globalThis.window = new EventTarget();
  const looks = [];
  const input = createScreenInput(canvas, (x, y) => looks.push([x, y]));
  input.setState(true, true);
  return { buttons, canvas, doc, input, looks };
}

test('independent movement and look fingers; releasing either keeps the other independent', () => {
  const { buttons, canvas, input, looks } = setup();
  dispatch(buttons.forward, 'pointerdown', { pointerId: 11 });
  dispatch(canvas, 'pointerdown', { pointerId: 22, clientX: 100, clientY: 100 });
  dispatch(canvas, 'pointermove', { pointerId: 22, clientX: 145, clientY: 85 });
  assert.deepEqual(input.movement, { x: 0, z: 1 });
  assert.deepEqual(looks, [[45, -15]]);
  dispatch(canvas, 'pointerup', { pointerId: 22 });
  assert.equal(input.movement.z, 1);
  dispatch(buttons.forward, 'pointerup', { pointerId: 11 });
  assert.deepEqual(input.movement, { x: 0, z: 0 });
  assert.equal(buttons.forward.attributes.get('aria-pressed'), 'false');
});

test('multiple direction holds, cancellation, and pointer capture loss do not stick', () => {
  const { buttons, input } = setup();
  dispatch(buttons.forward, 'pointerdown', { pointerId: 1 });
  dispatch(buttons.right, 'pointerdown', { pointerId: 2 });
  assert.deepEqual(input.movement, { x: 1, z: 1 });
  dispatch(buttons.forward, 'pointercancel', { pointerId: 1 });
  assert.deepEqual(input.movement, { x: 1, z: 0 });
  dispatch(buttons.right, 'lostpointercapture', { pointerId: 2 });
  assert.deepEqual(input.movement, { x: 0, z: 0 });
});

test('a second scene finger cannot steal an active view drag', () => {
  const { canvas, looks } = setup();
  dispatch(canvas, 'pointerdown', { pointerId: 7, clientX: 50, clientY: 50 });
  dispatch(canvas, 'pointerdown', { pointerId: 8, clientX: 200, clientY: 200 });
  dispatch(canvas, 'pointermove', { pointerId: 8, clientX: 300, clientY: 200 });
  dispatch(canvas, 'pointerup', { pointerId: 8 });
  dispatch(canvas, 'pointermove', { pointerId: 7, clientX: 60, clientY: 55 });
  assert.deepEqual(looks, [[10, 5]]);
});

test('pause, mode switch, backgrounding, and rotation clear held directions', () => {
  const { buttons, input, doc } = setup();
  const hold = () => dispatch(buttons.left, 'pointerdown', { pointerId: 4 });
  hold(); input.setState(false, true); assert.equal(input.movement.x, 0);
  dispatch(buttons.left, 'pointerdown', { pointerId: 4 }); assert.equal(input.movement.x, 0);
  input.setState(true, true); hold(); input.setState(true, false); assert.equal(input.movement.x, 0);
  input.setState(true, true); hold(); window.dispatchEvent(new Event('blur')); assert.equal(input.movement.x, 0);
  hold(); window.dispatchEvent(new Event('resize')); assert.equal(input.movement.x, 0);
  hold(); doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); assert.equal(input.movement.x, 0);
});

test('desktop users can hold direction buttons with a mouse; right-click is ignored', () => {
  const { buttons, input } = setup();
  dispatch(buttons.backward, 'pointerdown', { pointerType: 'mouse', button: 2 });
  assert.equal(input.movement.z, 0);
  dispatch(buttons.backward, 'pointerdown', { pointerType: 'mouse', button: 0 });
  assert.equal(input.movement.z, -1);
  dispatch(buttons.backward, 'pointerup', { pointerType: 'mouse' });
  assert.equal(input.movement.z, 0);
});


test('native touch long-press and selection are cancelled only during gameplay',()=>{
 const {buttons,canvas,input,doc}=setup();
 for(const surface of [buttons.forward,canvas])for(const event of ['touchstart','touchmove','dragstart']){
   assert.equal(dispatch(surface,event).defaultPrevented,true,event);
 }
 for(const type of ['selectstart','contextmenu'])assert.equal(dispatch(doc,type).defaultPrevented,true,type);
 dispatch(buttons.forward,'pointerdown',{pointerId:31});
 dispatch(buttons.forward,'touchstart');dispatch(buttons.forward,'contextmenu');
 assert.equal(input.movement.z,1,'suppression does not release a held direction');
 dispatch(buttons.forward,'pointerup',{pointerId:31});assert.equal(input.movement.z,0);
 input.setState(false,true);
 for(const event of ['touchstart','touchmove','dragstart'])assert.equal(dispatch(canvas,event).defaultPrevented,false);
 for(const event of ['selectstart','contextmenu'])assert.equal(dispatch(doc,event).defaultPrevented,false);
});

test('native form selection is preserved even while gameplay is active',()=>{
 const {doc}=setup();
 doc.closest=selector=>selector.includes('input')?{}:null;
 assert.equal(dispatch(doc,'selectstart').defaultPrevented,false);
 assert.equal(dispatch(doc,'contextmenu').defaultPrevented,false);
});

test('held upward swipe latches forward independently of looking and strafing, then a forward tap stops',()=>{
 const {buttons,input,canvas,looks}=setup();
 dispatch(buttons.forward,'pointerdown',{at:0,clientY:140});
 dispatch(canvas,'pointerdown',{pointerId:2});
 dispatch(buttons.forward,'pointermove',{at:350,clientY:85});
 dispatch(buttons.forward,'pointerup',{at:360,clientY:85});
 dispatch(buttons.forward,'lostpointercapture');
 dispatch(buttons.left,'pointerdown',{pointerId:3});
 dispatch(canvas,'pointermove',{pointerId:2,clientX:23,clientY:14});
 assert.deepEqual(looks,[[23,14]]);assert.deepEqual(input.movement,{x:-1,z:1});
 assert.ok(buttons.forward.classes.has('forward-locked'));
 dispatch(buttons.forward,'pointerdown');dispatch(buttons.forward,'pointerup');
 assert.deepEqual(input.movement,{x:-1,z:0});
});
test('slide must finish up after a hold, and interruption never commits the lock',()=>{
 for(const [type,x,y,at] of [['pointerup',0,110,500],['pointerup',0,48,90],['pointerup',95,48,300],
   ['pointercancel',0,48,300],['lostpointercapture',0,48,300]]){
  const {buttons,input}=setup();
  dispatch(buttons.forward,'pointerdown',{clientY:122,at:0});
  dispatch(buttons.forward,'pointermove',{clientY:48,at:220});
  dispatch(buttons.forward,type,{clientX:x,clientY:y,at});
  assert.equal(input.movement.z,0);
 }
});
test('backward, pause, backgrounding and orientation changes cancel automatic movement',()=>{
 const {buttons,input,doc}=setup();
 const lock=()=>{dispatch(buttons.forward,'pointerdown',{at:0,clientY:90});dispatch(buttons.forward,'pointerup',{at:240,clientY:40});assert.equal(input.movement.z,1);};
 lock();dispatch(buttons.backward,'pointerdown');assert.equal(input.movement.z,-1);dispatch(buttons.backward,'pointerup');assert.equal(input.movement.z,0);
 lock();input.setState(false,true);input.setState(true,true);assert.equal(input.movement.z,0);
 lock();doc.hidden=true;dispatch(doc,'visibilitychange');assert.equal(input.movement.z,0);
 lock();dispatch(window,'resize');assert.equal(input.movement.z,0);
});
