import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DreamGallery} from '../src/dream-gallery.ts';
import {advanceWalk} from '../src/walking.ts';
import {LENS,LOOP,PLANET,SHIFT,SHOTS,TUNNEL,beside,lensAt,loomAt,onRoad,roadAt,way} from '../src/roche-plan.ts';
import {KNOLL,LOOKOUT,PATH,footL,footR,ground} from '../src/roche-land.ts';
import {FILM,PATIENCE,advance,carAt,createDrive,gazeAt} from '../src/roche-drive.ts';
import {DOOR,benchAt,floorAt,open} from '../src/roche-walk.ts';
import {rocheLens} from '../src/roche-room.ts';

// The room is built without a browser: no pictures arrive, everything else is as it will be drawn.
// Never hand a door, a mesh or a scene to assert.equal: when it fails, node writes out the whole world to explain itself and takes the computer's memory with it.
globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})})};
const gallery=new DreamGallery(new THREE.Scene(),[],undefined),arrival=await gallery.travel('roche-limit'),room=gallery.theme,scene=arrival.scene;
const near=(a,b,r=1e-3,what='')=>assert.ok(Math.abs(a-b)<=r,`${what} ${a} is not within ${r} of ${b}`),DEG=Math.PI/180;
const jeep=()=>scene.getObjectByName('roche-jeep'),gate=()=>scene.getObjectByName('roche-gate');

/** the part of the game around a room: seat, look, walk, one frame after the other */
function visitor(seat){
  const camera=new THREE.PerspectiveCamera(56,.5,.08,3400),said=[],heard=[];let time=0;
  const g={camera,said,heard,seat,yaw:0,pitch:0,saved:null,
    frame(dt=1/30,move){const p=camera.position;if(!g.seat&&move){const collides=(x,z)=>gallery.collides(x,z,.23,floorAt(p.x,p.z,p.y-1.7));advanceWalk(p,{x:0,y:move},g.yaw,true,1.5,dt,collides,(x,z)=>1.7+room.groundAt(x,z,p.y-1.7));}
      time+=dt;if(g.seat)p.lerp(g.seat.position,1-Math.exp(-4*dt));camera.rotation.set(g.pitch,g.yaw,0,'YXZ');room.keepsake.follow(camera,dt,g.seat,false);room.updateViewer(p,dt);const m=room.murmurs();if(m){if(m.toast)said.push(m.toast);heard.push(...m.rocheCues.map(c=>c.kind));}gallery.update(time,dt,true);camera.updateMatrixWorld();},
    wait(seconds,dt=1/30){for(let i=0;i<seconds/dt;i++)g.frame(dt);},
    stand(x,z,y){g.seat=undefined;camera.position.set(x,(y??ground(x,z))+1.7,z);g.frame();},
    /** walk to a place; fails when something stands in the way */
    walk(x,z,what='',near_=.4){let stuck=0;for(let i=0;i<9000;i++){const p=camera.position,d=Math.hypot(x-p.x,z-p.z);if(d<near_)return;g.yaw=Math.atan2(-(x-p.x),-(z-p.z));const bx=p.x,bz=p.z;g.frame(1/30,1);stuck=Math.hypot(p.x-bx,p.z-bz)<.01?stuck+1:0;assert.ok(stuck<25,`${what}: stuck at ${JSON.stringify(onRoad(p.x,p.z))}`);}assert.fail(what+': never got there');},
    face(x,y,z){const p=camera.position;g.yaw=Math.atan2(-(x-p.x),-(z-p.z));g.pitch=Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z));g.frame();},
    sit(){const s=room.seat(camera.position);assert.ok(s,'a seat within reach');g.seat=s;g.yaw=s.yaw;g.pitch=s.pitch;g.frame();return s;},
    rise(){const s=g.seat,to=s.leave?.();g.seat=undefined;if(to){camera.position.copy(to.position);g.yaw=to.yaw;g.pitch=to.pitch;if(to.toast)said.push(to.toast);}g.frame();return to;}};
  return g;
}
const at=(s,u)=>{const [x,,z]=beside(s,u);return [x,z];};

test('18 · the room opens on the road above the bay with finite, compact geometry',()=>{
  assert.deepEqual([arrival.name,arrival.time,arrival.english],['洛希极限','16:14','18 / THE ROCHE LIMIT']);
  assert.ok(scene.userData.customLighting&&scene.userData.sceneryMode==='geometry');
  let triangles=0,meshes=0;scene.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry,p=g.getAttribute('position');for(const a of Object.values(g.attributes))for(let i=0;i<a.array.length;i+=7)assert.ok(Number.isFinite(a.array[i]),o.name);triangles+=(g.index?.count??p.count)/3*(o.isInstancedMesh?o.count:g.isInstancedBufferGeometry?g.instanceCount:1);});
  assert.ok(meshes>60&&meshes<520,`${meshes} meshes`);assert.ok(triangles<8.5e6,`${Math.round(triangles/1e3)}k triangles in the whole world`);
  assert.ok(scene.getObjectByName('roche-jeep')&&scene.getObjectByName('roche-gate')&&scene.getObjectByName('roche-deck'));
});

test('18 · planet and clouds stand where the four pictures have them, and rise from the second to the first',()=>{
  // the same marks found in every picture (pixels of 884 × 1754): a teal streak, a pale patch and the end of the peach band on the planet; three billows
  const planet=[{'1':[517,485],'4':[651,538],'3':[671,442],'2':[808,261]},{'1':[545,522],'4':[678,575],'3':[700,479],'2':[835,298]},{'1':[435,642],'4':[568,695],'3':[586,598],'2':[720,420]}];
  const clouds=[{'1':[540,750],'4':[671,805],'3':[687,709],'2':[818,534]},{'1':[500,840],'4':[630,894],'3':[645,799],'2':[775,624]},{'1':[340,900],'4':[470,952],'3':[484,856],'2':[612,679]}];
  const lens=k=>{const l=lensAt(k),c=new THREE.PerspectiveCamera(LENS,884/1754,.05,4000);c.rotation.order='YXZ';c.rotation.set(l.pitch,l.yaw,-l.roll);c.updateMatrixWorld();c.updateProjectionMatrix();return c;},cameras={'1':lens('1'),'2':lens('2'),'3':lens('3'),'4':lens('4')};
  const ray=(k,[x,y])=>new THREE.Vector3(x/442-1,1-y/877,.5).unproject(cameras[k]).normalize(),pixel=(k,d)=>{const v=d.clone().project(cameras[k]);return [(v.x+1)*442,(1-v.y)*877];};
  const frame=k=>{const m=loomAt(SHOTS[k].s),z=new THREE.Vector3(...way(PLANET.az+m.az,PLANET.el+m.el)).negate(),x=new THREE.Vector3(0,1,0).cross(z).normalize();return new THREE.Matrix4().makeBasis(x,z.clone().cross(x),z);};
  for(const mark of planet){const own=ray('1',mark['1']).applyMatrix4(frame('1').transpose());for(const k of ['2','3','4']){const [x,y]=pixel(k,own.clone().applyMatrix4(frame(k)));near(x,mark[k][0],19,`picture ${k}, column`);near(y,mark[k][1],21,`picture ${k}, row`);}}
  for(const mark of clouds){const d=ray('1',mark['1']),az=Math.atan2(d.x,-d.z)/DEG,el=Math.asin(d.y)/DEG;for(const k of ['2','3','4']){const m=loomAt(SHOTS[k].s),[x,y]=pixel(k,new THREE.Vector3(...way(az+m.cloud,el*(1-m.low))));near(x,mark[k][0],16,`picture ${k}, cloud, column`);near(y,mark[k][1],16,`picture ${k}, cloud, row`);}}
  // it goes by the place, never jumps, and comes up in front of whoever climbs the hill
  for(let s=TUNNEL.a;s<TUNNEL.b;s++){const a=loomAt(s),b=loomAt(s+1);assert.ok(Math.abs(a.el-b.el)<.16&&Math.abs(a.az-b.az)<.12);assert.ok(b.el>=a.el-1e-9);}assert.ok(loomAt(-45,20).el>loomAt(-45,8).el&&loomAt(-45,8).el>loomAt(-45,0).el);
  const l=lensAt('1');near(arrival.position.distanceTo(new THREE.Vector3(...l.position)),0,1e-6);near(arrival.yaw,l.yaw);near(arrival.pitch,l.pitch);
  assert.equal(rocheLens(884/1754,56),LENS);assert.ok(rocheLens(.42,56)>LENS&&rocheLens(16/9,56)===LENS&&rocheLens(.5039,70)>LENS+8,'narrow phones keep the width');
});

test('18 · the road closes on itself inside the hill, is never steep, and the ground joins it',()=>{
  const a=roadAt(TUNNEL.from),b=roadAt(TUNNEL.to);near(b.x+SHIFT[0],a.x,1e-6);near(b.y+SHIFT[1],a.y,1e-6);near(b.z+SHIFT[2],a.z,1e-6);near(a.heading,b.heading,1e-6);assert.equal(LOOP,652);
  for(let s=TUNNEL.a+1;s<TUNNEL.b-1;s+=.5){const p=roadAt(s),q=roadAt(s+.12);assert.ok(p.y-q.y<.12*.26&&p.y>=q.y-1e-6,'downhill, gently');
    for(const u of [-2.9,-1.5,0,1.5,2.7,3.3]){const [x,,z]=beside(s,u);near(ground(x,z),p.y,.13,`the ground at ${s} / ${u}`);}}
  // nothing of the ground lies on its back, and the hill hides both tunnels from end to end, also the half of each that nobody walks in
  let banks=0;scene.traverse(o=>{if(o.name!=='roche-bank'&&o.name!=='roche-field'&&o.name!=='roche-deck')return;banks++;const n=o.geometry.getAttribute('normal');let down=0;for(let i=0;i<n.count;i++)down+=n.getY(i)<-.02?1:0;assert.ok(down<n.count*.004,`${o.name}: ${down} of ${n.count} normals look down`);});assert.equal(banks,6);
  for(const upper of [0,1])for(let d=upper?0:8;d<=(upper?108:116);d+=3){const low=d<=58,k=upper?(low?1:0):low?0:-1;for(const u of [-6,0,6]){const [x,y,z]=beside(low?TUNNEL.b+d:TUNNEL.from+d-58,u);assert.ok(ground(x+SHIFT[0]*k,z+SHIFT[2]*k)-y-SHIFT[1]*k>8.5,`bare tunnel ${upper?'above':'below'} at ${d}`);}}
  for(const [s,u] of [[20,2],[150,-1],[300,1.5],[455,.4],[-130,-2]]){const [x,,z]=beside(s,u),q=onRoad(x,z);near(q.s,s,.05);near(q.u,u,.02);}
});

test('18 · the opening ride passes through each of the four pictures',()=>{
  room.keepsake.reset();const g=visitor(room.entry.aboard(false));g.frame(0);assert.equal(g.seat.label,'坐上副驾驶');assert.equal(g.seat.rise,'下车，自己走走');
  const at_=k=>{const l=lensAt(k),c=g.camera;near(c.position.distanceTo(new THREE.Vector3(...l.position)),0,.02,`picture ${k}, place`);near(c.rotation.y,l.yaw,.004,`picture ${k}, yaw`);near(c.rotation.x,l.pitch,.004);near(c.rotation.z,-l.roll,.004);};
  at_('2');g.wait(3);assert.ok(gate().visible===false,'nothing stands in the way of the film');
  for(const k of ['3','4']){const s=SHOTS[k].s,q=gazeAt(s),l=lensAt(k);near(Math.hypot(...q.position.map((v,i)=>v-l.position[i])),0,1e-6);near(q.yaw,l.yaw,1e-6);near(q.pitch,l.pitch,1e-6);near(q.roll,l.roll,1e-6);}
  g.wait(10.5);at_('1');const p=g.camera.position.clone();g.wait(2);near(g.camera.position.distanceTo(p),0,.01,'it has come to rest');
  g.yaw=.6;g.pitch=-.2;g.frame();near(g.camera.rotation.y,lensAt('1').yaw+.6,.004,'the passenger may look elsewhere');near(g.camera.rotation.x,lensAt('1').pitch-.2,.004);
  g.wait(PATIENCE);assert.ok(g.said.some(w=>w.includes('没有人下车')));g.wait(3);assert.ok(g.camera.position.distanceTo(p)>3,'after a while it goes on by itself');
});

test('18 · for those who would rather not be moved, the car stands still until it is told to go',()=>{
  room.keepsake.reset();const g=visitor(room.entry.aboard(true)),p=new THREE.Vector3(...lensAt('1').position);g.wait(30,.05);near(g.camera.position.distanceTo(p),0,.01);assert.equal(g.said.length,0);
  g.yaw=Math.atan2(.72,.40);g.pitch=-Math.atan2(.55,.82);g.frame();
  // turn towards the hand brake until it answers
  let prompt;for(let yaw=.2;yaw<1.6&&!prompt;yaw+=.05)for(let pitch=-1.05;pitch<-.3&&!prompt;pitch+=.05){g.yaw=yaw;g.pitch=pitch;g.frame();const q=room.props.prompt(g.camera.position,g.camera.getWorldDirection(new THREE.Vector3()));if(q?.short==='继续走')prompt=q;}
  assert.ok(prompt,'the hand brake is within reach');assert.ok(room.props.use().message.includes('自己往前开'));g.wait(5);assert.ok(g.camera.position.distanceTo(p)>5);
});

test('18 · the car goes round for ever on its own side of the road and slows down for the view',()=>{
  const d=createDrive(FILM.to,carAt(FILM.to));let t=0,wraps=0,slowest=9,last=gazeAt(d.s);const seen=new Set();
  while(wraps<2&&t<400){const before=d.s,r=advance(d,1/30,true);t+=1/30;assert.ok(d.v>=0&&d.v<8.6&&Math.abs(d.u)<2,'speed and lane');assert.ok(Math.abs(d.steer)<.5);if(r.wrapped)wraps++;else{assert.ok(d.s>=before);const g=gazeAt(d.s);assert.ok(Math.abs(g.yaw-last.yaw)<.5*DEG,'the gaze never jerks');last=g;}if(r.wrapped)last=gazeAt(d.s);if(t>30&&d.s>150&&d.s<260)slowest=Math.min(slowest,d.v);seen.add(Math.floor(d.s/50));}
  assert.equal(wraps,2);assert.ok(t<230&&t>150,`${t.toFixed(0)} s for two rounds`);assert.ok(slowest<4,'slowly past the look-out');assert.ok(seen.size>=13);
  d.braked=true;let s=0;while(d.v>0&&s<8){advance(d,1/30,true);s+=1/30;}assert.ok(d.v===0&&s<6.5,'the hand brake holds');
});

test('18 · getting off, walking round the car, getting on again',()=>{
  room.keepsake.reset();const g=visitor(room.entry.aboard(false));g.wait(12);const to=g.rise();assert.ok(to&&to.toast.includes('柏油路'));assert.ok(gate().visible,'now the door stands by the road');
  const q=onRoad(g.camera.position.x,g.camera.position.z);assert.ok(q.u>1&&q.u<3.2,'on the right, clear of the wall');near(g.camera.position.y-1.7,ground(g.camera.position.x,g.camera.position.z),.05);assert.equal(gallery.collides(g.camera.position.x,g.camera.position.z,.23,g.camera.position.y-1.7),false);
  g.wait(2);const car=onRoad(jeep().position.x,jeep().position.z);near(car.s,0,.6);assert.ok(gallery.collides(jeep().position.x,jeep().position.z),'nobody walks through it');
  g.walk(...at(4.2,1.6),'ahead of the car');g.walk(...at(4.2,-2),'round the bonnet');g.walk(...at(-1.6,-1.9),'along the driver’s side');
  const s=g.sit();assert.equal(s.caption,'副驾驶 · 它认得路');for(let i=0;i<20;i++){g.frame();assert.ok(Math.hypot(g.camera.position.x-jeep().position.x,g.camera.position.z-jeep().position.z)<4.2);}
  assert.ok(g.heard.includes('start')&&g.heard.includes('step-in')&&g.heard.includes('step-out'));g.wait(5);assert.ok(onRoad(g.camera.position.x,g.camera.position.z).s>6,'and off it goes');
  // stepping off beside the door never puts anybody inside its frame
  for(const s0 of [-10.4,-9.2,-8.2,-7]){room.keepsake.reset();const w=visitor(room.entry.aboard(false));w.wait(.2);while(onRoad(w.camera.position.x,w.camera.position.z).s<s0)w.frame();w.rise();const p=w.camera.position;assert.equal(gallery.collides(p.x,p.z,.23,p.y-1.7),false,`off at ${s0}`);}
});

test('18 · the wireless and the paper are within reach of the passenger',()=>{
  room.keepsake.reset();const g=visitor(room.entry.aboard(true));g.wait(.5);const found=new Map();
  for(let yaw=-.4;yaw<1.7;yaw+=.07)for(let pitch=-1.1;pitch<.2;pitch+=.07){g.yaw=yaw;g.pitch=pitch;g.frame(1/120);const q=room.props.prompt(g.camera.position,g.camera.getWorldDirection(new THREE.Vector3()));if(q&&!found.has(q.short))found.set(q.short,[yaw,pitch]);}
  assert.deepEqual([...found.keys()].sort(),['收音机','看报','继续走'].sort());
  g.yaw=g.pitch=0;g.frame();assert.ok(!room.props.prompt(g.camera.position,g.camera.getWorldDirection(new THREE.Vector3())),'nothing asks for attention while one looks ahead');
  const turn=k=>{[g.yaw,g.pitch]=found.get(k);g.frame();assert.equal(room.props.prompt(g.camera.position,g.camera.getWorldDirection(new THREE.Vector3())).short,k);return room.props.use().message;};
  assert.ok(turn('看报').includes('又近了一点'));assert.ok(turn('收音机').includes('人声'));assert.equal(room.rocheAmbient.radio,true);g.said.length=0;g.wait(62,.05);
  assert.ok(g.said.some(w=>w.includes('八八点三'))&&g.said.some(w=>w.includes('没有歌词')));assert.equal(room.rocheAmbient.reading,6);
});

test('18 · one can walk the whole road, through the hill, and arrive above where one began',()=>{
  room.keepsake.reset();const g=visitor();g.stand(...at(300,1.2));for(let s=310;s<=486;s+=8)g.walk(...at(s,1.2),`road ${s}`);assert.ok(room.locationHint(g.camera.position).includes('望海隧道'));
  let jumped=false;for(let i=0;i<400&&!jumped;i++){const p=g.camera.position.clone();const q=onRoad(p.x,p.z,480),h=roadAt(Math.min(495,q.s+2)).heading;g.yaw=-h;g.frame(1/30,1);jumped=g.camera.position.distanceTo(p)>100;}
  assert.ok(jumped,'the two tunnels are one');near(onRoad(g.camera.position.x,g.camera.position.z).s,TUNNEL.from,1.2);
  for(let s=-156;s<=-84;s+=8)g.walk(...at(s,1.2),`upper road ${s}`);assert.ok(room.rocheAmbient.tunnel<.6);g.wait(3);assert.ok(room.rocheAmbient.tunnel<.02,'out in the open');
  // and back up again
  g.walk(...at(-100,-1));for(let s=-108;s>=-160;s-=8)g.walk(...at(s,-1),`back ${s}`);const p=g.camera.position.clone();for(let i=0;i<300;i++){g.yaw=-roadAt(Math.max(-166,onRoad(g.camera.position.x,g.camera.position.z,-160).s-2)).heading+Math.PI;g.frame(1/30,1);if(g.camera.position.distanceTo(p)>200)break;}near(onRoad(g.camera.position.x,g.camera.position.z).s,TUNNEL.to,2);
});

test('18 · up the stone steps to the hill top, and down to the look-out; there is no other way off the road',()=>{
  room.keepsake.reset();const g=visitor();g.stand(...at(-46,1.2));g.walk(...at(-50,3.0),'lay-by');for(const [s,u] of PATH)g.walk(...at(s,u),`step ${s}/${u}`,.6);g.walk(KNOLL.x-1.4,KNOLL.z+1.8,'the top');g.walk(KNOLL.x+.3,KNOLL.z+1.5,'the bench');assert.ok(room.locationHint(g.camera.position).includes('山顶'));
  const s=g.sit();assert.ok(s.caption.includes('山顶'));g.wait(3);near(g.camera.position.y,ground(KNOLL.x+.9,KNOLL.z+.5)+1.24,.02);
  g.stand(...at(196,-1));g.walk(...at(204,-2.6),'look-out');g.walk(...at(LOOKOUT.s+1.2,-7.3),'telescope');const t=g.sit();assert.equal(t.label,'看望远镜');g.camera.fov=56;g.wait(2);assert.ok(g.camera.fov<20,'it brings the far shore near');assert.ok(room.rocheAmbient.scope>.99);g.rise();g.stand(...at(LOOKOUT.s,-5));g.wait(1.5);near(g.camera.fov,56,1e-6,'and lets go of it');
  for(const b of [LOOKOUT.s-4.6,LOOKOUT.s+6.6]){g.stand(...at(b,benchAt(b)+1.3));assert.ok(room.seat(g.camera.position).caption.includes('观景台'));}
  for(let s=TUNNEL.a+1;s<TUNNEL.b-1;s+=.5)for(const side of [1,-1]){const u=side*((side>0?footR(s)-.28:footL(s)+.5)),[x,,z]=beside(s,u);if(side>0&&s>-53.5&&s<-50.9)continue;assert.equal(open(x,z,.23,roadAt(s).y),false,`a gap at ${s} on the ${side>0?'right':'left'}`);}
});

test('18 · the car follows whoever walks away from it, but never while they look',()=>{
  room.keepsake.reset();const g=visitor(room.entry.aboard(false));g.wait(12);g.rise();g.wait(16);
  const facing=()=>{const p=g.camera.position,d=jeep().position.clone().sub(p).setY(0).normalize();return d.dot(new THREE.Vector3(-Math.sin(g.yaw),0,-Math.cos(g.yaw)));};
  const follow=from=>{for(let s=from;s<=from+92;s+=4){const b=jeep().position.clone();g.walk(...at(s,-.6),`down the road ${s}`);if(jeep().position.distanceTo(b)>5)return s;}return 0;};
  const s=follow(4);assert.ok(s>60,'it waits a good while first');assert.ok(facing()<-.5,'it appears behind them');
  const j=jeep().position;g.face(j.x,j.y+1,j.z);g.wait(1);assert.ok(g.said.some(w=>w.includes('你回头')));
  // far away again, but looking back all the time
  const still=j.clone();for(let i=0;i<30;i++){const q=onRoad(g.camera.position.x,g.camera.position.z);g.stand(...at(q.s+2.6,-.6));g.face(still.x,still.y+1,still.z);}
  g.wait(60,.05);assert.ok(g.camera.position.distanceTo(still)>70);near(jeep().position.distanceTo(still),0,1e-6,'under their eyes it stays');
});

test('18 · the lone door leads home, and shuts itself',()=>{
  room.keepsake.reset();const door=gallery.doors[0],g=visitor();assert.equal(door.group.visible,false,'the room brings a door of its own');near(door.center.x,at(DOOR.s,DOOR.u)[0]);
  g.stand(...at(-7.3,1.9));g.face(door.center.x,door.center.y,door.center.z);assert.ok(gallery.nearbyDoor(g.camera.position,g.camera.getWorldDirection(new THREE.Vector3()))===door,'the door can be opened from the road');
  const beyond=door.center.clone().addScaledVector(door.normal,-.47);assert.equal(gallery.collides(door.center.x,door.center.z),true);assert.equal(gallery.passage(beyond),null);
  door.toggle();g.wait(1.5);const leaf=gate().children.find(c=>c.isGroup);assert.ok(Math.abs(leaf.rotation.y)>1.5,'the leaf swings with it');for(const d of [1.4,.6,0,-.45]){const p=door.center.clone().addScaledVector(door.normal,d);assert.equal(gallery.collides(p.x,p.z,.23,ground(p.x,p.z)),false,`clear at ${d} m`);}assert.equal(gallery.passage(beyond),'hall');
  g.stand(...at(6,-1));g.wait(2);assert.equal(door.opened,false);assert.ok(door.progress<.05);
  g.stand(...at(-16.5,-.4));g.sit();g.wait(2);assert.equal(gate().visible,false);const p=new THREE.Vector3(door.center.x,roadAt(DOOR.s).y+1.7,door.center.z+1.2);assert.ok(gallery.nearbyDoor(p,door.normal.clone().negate())===null,'and it is not offered to people driving by');
});

test('18 · feet are heard on asphalt, stone, grass and under the vault',()=>{
  const foot=(s,u,y)=>{const [x,,z]=beside(s,u);return room.footing(x,(y??ground(x,z))+1.7,z);};assert.equal(foot(20,1),'stone');assert.equal(foot(460,1,roadAt(460).y),'passage');assert.equal(foot(-40,9),'rug');assert.equal(foot(...PATH[2]),'stone');
});

test('18 · sound: score, hillside, car and wireless stay finite and are given back',async()=>{
  const {RocheAudio,rocheMeta,rocheStep}=await import('../src/roche-audio.ts');const made=[];let bad=0;
  class Param{value=0;set(v){if(!Number.isFinite(v))bad++;this.value=v;}cancelScheduledValues(){}setValueAtTime(v){this.set(v);}linearRampToValueAtTime(v){this.set(v);}exponentialRampToValueAtTime(v){assert.ok(v>0);this.set(v);}setTargetAtTime(v){this.set(v);}}
  class Node{constructor(){made.push(this);}gain=new Param();frequency=new Param();pan=new Param();Q=new Param();playbackRate=new Param();delayTime=new Param();open=0;connect(n){assert.ok(n);this.open=1;return n;}disconnect(){this.open=0;}start(){this.on=1;}stop(){this.on=0;}}
  const ctx={currentTime:0,sampleRate:8000,createBuffer:(c,n)=>({getChannelData:()=>new Float32Array(n)})};for(const k of ['Gain','BiquadFilter','StereoPanner','BufferSource','Oscillator','Convolver','Delay'])ctx['create'+k]=()=>new Node();
  const ears=new RocheAudio(ctx,new Node());room.keepsake.reset();const g=visitor(room.entry.aboard(false));
  for(let i=0;i<900;i++){ctx.currentTime+=.1;g.frame(.1);const a={...room.rocheAmbient,radio:i>200,reading:i>200?Math.min(6,Math.floor((i-200)/60)):0,scope:i>700?1:0},c=g.camera;ears.update(c.position.x,c.position.y,c.position.z,c.rotation.y,a);}
  for(const kind of ['brake','start','step-in','step-out','dial','paper','coin','click','latch'])ears.cue({kind,x:1,y:0,z:-3});
  assert.equal(bad,0);assert.ok(made.length>200);ears.dispose();
  const steps=Array.from({length:rocheMeta.loopSteps},(_,i)=>rocheStep(i));assert.equal(steps.filter(s=>s.pad).length,8);assert.deepEqual(rocheStep(-1),rocheStep(rocheMeta.loopSteps-1));for(const s of steps)for(const n of s.notes)assert.ok(n.midi>=36&&n.midi<=88&&n.volume>0&&n.volume<.06&&n.duration>0);
});

test('18 · a phone gets fewer plants and the same places; leaving frees everything',async()=>{
  const small=new DreamGallery(new THREE.Scene(),[],undefined,undefined,true);const count=s=>{let n=0;s.traverse(o=>{if(o.isMesh)n+=o.geometry.instanceCount<1e9?o.geometry.instanceCount:o.isInstancedMesh?o.count:0;});return n;};
  const {createRocheRoom}=await import('../src/roche-room.ts');const s=new THREE.Scene();s.userData.appleMobile=true;const r=createRocheRoom(s);assert.ok(count(s)<count(scene)*.75);assert.deepEqual(Object.keys(r.startViews),Object.keys(room.startViews));
  const live=new Set();s.traverse(o=>{if(!o.isMesh)return;for(const x of [o.geometry,...[o.material].flat()])if(!live.has(x)){live.add(x);x.addEventListener('dispose',()=>live.delete(x));}});assert.ok(live.size>40);r.dispose();assert.equal(live.size,0,[...live].map(x=>x.type+' '+x.name).join(', '));void small;
});
