import {test} from 'node:test';
import assert from 'node:assert/strict';
import {openPreferences} from '../src/preferences.ts';
import {advanceWalk,walkSpeedRange} from '../src/walking.ts';
import {classroomHeight, classroomWalk} from '../src/after-school-classroom.ts';
import {sunsetGroundAt} from '../src/sunset-island.ts';

test('walking preferences migrate existing saves, persist and stay independent of airship speed',t=>{
  const key='dreamshore-settings-v1';
  const data=new Map([[key,JSON.stringify({airshipSpeed:2.25,muted:true})]]);
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),
  }});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  const prefs=openPreferences(false);
  assert.equal(prefs.values.walkSpeed,1.5);
  prefs.save({walkSpeed:2.75});
  assert.equal(prefs.values.walkSpeed,2.75);
  const reopened=openPreferences(true).values;
  assert.equal(reopened.walkSpeed,2.75);
  assert.equal(reopened.airshipSpeed,2.25);
  assert.equal(reopened.muted,true);
  for(const [bad,expected] of [[-1,.5],[12,3],[1.26,1.25],['2',1.5],[null,1.5]]){
    data.set(key,JSON.stringify({walkSpeed:bad}));
    assert.equal(openPreferences(false).values.walkSpeed,expected);
  }
});

test('every slider stop scales walking and running equally at different frame rates',()=>{
  for(const hz of [20,60,120])for(const running of [true,false]){
    for(let scale=walkSpeedRange.min;scale<=walkSpeedRange.max;scale+=walkSpeedRange.step){
      const p={x:0,y:1.7,z:0};
      for(let i=0;i<hz;i++)advanceWalk(p,{x:.6,y:.8},.53,running,scale,1/hz,()=>false,()=>1.7);
      assert.ok(Math.abs(Math.hypot(p.x,p.z)-(running?3.4:2.15)*scale)<1e-8);
      assert.equal(p.y,1.7);
    }
  }
});

test('maximum-speed running cannot skip narrow barriers or jam on stairs and ramps',()=>{
  const p={x:0,y:1.7,z:0};
  advanceWalk(p,{x:.6,y:.8},0,true,3,.05,x=>x>.14&&x<.29,()=>1.7);
  assert.ok(p.x<=.14&&p.z<-.4,'the other axis can slide along the barrier');

  function traverse(points,eye,floorAt){
    const pos={x:points[0][0],z:points[0][1],y:eye};
    const floor=(x,z)=>floorAt(x,z,pos);
    for(const [x,z] of points.slice(1)){
      const dx=x-pos.x,dz=z-pos.z,length=Math.hypot(dx,dz);
      const frames=Math.ceil(length/(3*3.4*.05));
      for(let i=0;i<frames;i++){
        advanceWalk(pos,{x:dx/length,y:-dz/length},0,true,3,length/(3*3.4*frames),
          (x,z)=>floor(x,z)===null,(x,z)=>floor(x,z)+eye);
      }
      assert.ok(Math.hypot(x-pos.x,z-pos.z)<1e-6,`blocked before ${x}, ${z}`);
    }
    return pos;
  }
  const school=classroomWalk.slice(0,5);
  const lesson=traverse([...school,...school.slice(0,-1).reverse()],1.7,(x,z,pos)=>{
    const next=classroomHeight(x,z);
    return Math.abs(next-classroomHeight(pos.x,pos.z))>.29?null:next;
  });
  assert.ok(Math.abs(lesson.y-1.7)<.001);
  const terrace=[[0,-3],[0,-6.5],[7.5,-6.5],[7.5,3.2],[10.5,3.2],[10.5,-9]];
  const home=traverse([...terrace,...terrace.slice(0,-1).reverse()],1.95,(x,z,pos)=>sunsetGroundAt(x,z,pos.y-1.95));
  assert.ok(Math.abs(home.y-1.95)<.02);
});
