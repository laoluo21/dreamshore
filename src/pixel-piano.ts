import * as THREE from 'three';
import type { PianoControls } from './room-kit.ts';
import { Paint, Sparks, glowMap, type Point } from './online-art.ts';

interface PianoPlacement {x:number;y:number;z:number;yaw:number;scale:number;blue?:boolean}

/** Local origin is the floor below middle C, +Z faces the pianist. */
export function addGrandPiano(parent:THREE.Object3D,options:PianoPlacement){
  const {x,y,z,yaw,scale,blue}=options;
  const root=new THREE.Group();root.position.set(x,y,z);root.rotation.y=yaw;root.scale.setScalar(scale);
  root.name=blue?'海蓝三角钢琴':'黑漆三角钢琴';parent.add(root);
  const p=new Paint(), keys=new Paint(), glints=new Sparks(), pulse={value:0};
  const ink=blue?'#010b2a':'#080611', dark=blue?'#061d43':'#171520', polish=blue?'#133d69':'#413f4c';
  const light=blue?'#316492':'#777581',gloss=blue?'#79b6d1':'#d5d5df',metal=blue?'#e8bd66':'#deb968';
  const hand=blue?-1:1;
  // Rounded tail, bent rim and soundboard. Positive X is the long hinge side.
  const ribs=[[-.27,-1.08,1.08],[-.74,-1.08,1.08],[-.97,-1.045,1.08],[-1.13,-.96,1.08],
    [-1.31,-.82,1.08],[-1.45,-.62,1.08],[-1.54,-.42,1.08],[-1.64,-.23,1.08],
    [-1.79,-.086,1.08],[-2.06,.015,1.08],[-2.34,.065,1.075],[-2.51,.16,1.031],[-2.61,.28,.95],
    [-2.67,.46,.83],[-2.686,.59,.71]];
  const lidAngle=.59;
  function lid(u:number,v:number,up=0):Point{
    return [hand*(1.08+(u-1.08)*Math.cos(lidAngle)),1.142+(1.08-u)*Math.sin(lidAngle)+up,v];
  }
  for(let j=1;j<ribs.length;j++){
    const [a,l,r]=ribs[j-1], [b,m,n]=ribs[j];
    function plate(h:number,col:string){
      p.quad([hand*l,h,a],[hand*r,h,a],[hand*n,h,b],[hand*m,h,b],col);
    }
    plate(.688,ink);plate(1.015,'#bd7226');
    for(const [u,v] of [[l,m],[r,n]]){
      const row=(h:number,col:string,k:number,c:string)=>{
        p.quad([u*hand,h,a],[v*hand,h,b],[v*hand,k,b],[u*hand,k,a],col,col,c,c);
      };
      row(.688,ink,.732,dark);row(.732,dark,1.067,j<3?polish:dark);
      row(1.067,polish,1.094,light);row(1.094,ink,1.127,ink);
      p.rod([u*hand,1.125,a],[v*hand,1.125,b],.014,metal,5);
      p.quad(lid(u,a),lid(v,b),lid(v,b,.059),lid(u,a,.059),ink,ink,light,polish);
      p.rod(lid(u,a,.06),lid(v,b,.06),.012,gloss,5);
    }
    p.quad(lid(l,a),lid(r,a),lid(n,b),lid(m,b),polish,dark,dark,polish);
    p.quad(lid(l,a,.059),lid(r,a,.059),lid(n,b,.059),lid(m,b,.059),light,ink,dark,polish);
    if(j===1||j===ribs.length-1){
      const [end,left,right]=ribs[j===1?0:j];
      p.quad(lid(left,end),lid(right,end),lid(right,end,.059),lid(left,end,.059),ink,ink,polish,light);
      p.rod(lid(left,end,.061),lid(right,end,.061),.016,metal);
    }
  }
  p.box(0,.853,-.273,2.155,.332,.068,polish,light,ink,dark);
  p.box(0,.969,-.221,2.05,.233,.055,polish,light,ink,dark);
  p.box(0,1.081,-.184,2.057,.019,.022,light);
  for(let i=0;i<62;i++){
    const u=(i+.5)/62, len=1.16+1.39*THREE.MathUtils.smoothstep(u,.15,.67);
    p.rod([hand*(-.99+u*1.97),1.042,-.38],[hand*(-.53+1.45*u),1.046,-len],.006,i%4?'#ffdd82':'#fff7ce',4);
  }
  for(let i=0;i<4;i++)p.rod([hand*(-.81+i*.51),1.06,-.4],[hand*(-.39+i*.431),1.06,-1.26-i*.38],.03,'#ffe196');
  p.rod([-hand*.49,1.071,-.91],lid(-.74,-.638),.028,ink);
  p.rod([-hand*.475,1.08,-.896],lid(-.73,-.626),.009,gloss);
  // Folded music desk and a tiny brass lyre on the fallboard.
  p.quad([-.54,1.105,-.307],[.54,1.105,-.307],[.49,1.418,-.414],[-.49,1.418,-.414],dark,polish,light,polish);
  p.rod([-.49,1.419,-.414],[.49,1.419,-.414],.014,gloss);
  p.box(0,1.1,-.281,1.15,.033,.118,ink,metal);
  for(let i=-2;i<=2;i++)p.box(i*.014,.97+.003*Math.abs(i),-.188,.008,.025+Math.abs(i)*.007,0,metal);
  p.box(0,.71,-.052,2.191,.126,.462,ink,polish,dark,ink);
  p.box(0,.754,.181,2.175,.017,.021,light,gloss,ink);
  for(const s of [-1,1]){
    p.box(s*1.042,.845,-.047,.102,.176,.456,dark,light,polish,ink);
    p.box(s*1.045,.939,-.16,.09,.019,.16,gloss);
  }
  p.box(0,.803,-.143,1.984,.015,.032,'#b32a3b');
  const keyWidth=1.982/52, indices=new Map<number,number>();
  let white=0;
  for(let midi=21;midi<=108;midi++){
    const sharp=[1,3,6,8,10].includes(midi%12);
    const at=-.991+(white+(sharp?0:.5))*keyWidth;
    indices.set(midi,(midi-21)*24);
    if(sharp)keys.box(at,.832,-.053,keyWidth*.619,.073,.189,ink,polish,ink,ink);
    else{
      keys.box(at,.793,.016,keyWidth*.973,.035,.309,'#e1dfdc','#fffdf3','#8b8d98','#a6afc7');
      white++;
    }
  }
  const keyMesh=keys.finish(root,'象牙与乌木 · 88 键');
  const pos=keyMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
  pos.setUsage(THREE.DynamicDrawUsage);
  const rest=Float32Array.from(pos.array);
  const moving=new Map<number,number>();
  // Brass casters, tapered legs and a three-pedal lyre.
  for(const [u,v] of [[-.942,-.171],[.942,-.171],[hand*.6,-2.31]]){
    p.turn(u,v,[[.026,0,ink],[.031,.067,ink],[.068,.062,metal],[.097,.042,gloss],
      [.144,.043,dark],[.54,.062,polish],[.624,.092,dark],[.673,.115,light],[.715,.1,ink]],10,1,.35);
    p.ball(u,.033,v,.045,.032,.052,dark);
  }
  for(const s of [-1,1]){
    p.box(s*.149,.42,-.241,.044,.55,.05,dark,gloss,ink);
    p.rod([s*.14,.147,-.25],[s*.256,.72,-.84],.013,polish);
  }
  p.box(0,.14,-.24,.36,.061,.104,ink,polish);
  for(const s of [-1,0,1])p.rod([s*.085,.129,-.24],[s*.085,.107,-.074],.024,metal);
  for(const a of [-1,1])for(const b of [-1,1]){
    const u=.677*a,v=.68+b*.172;
    p.turn(u,v,[[.002,.044,ink],[.027,.05,dark],[.051,.034,light],[.357,.046,dark],[.411,.055,polish]],8);
  }
  p.box(0,.407,.68,1.51,.094,.429,ink,light,ink);
  p.box(0,.478,.68,1.558,.117,.475,dark,polish,ink,ink);
  p.box(0,.539,.68,1.51,.018,.434,polish,light);
  for(let i=0;i<6;i++)for(let j=0;j<2;j++)p.ball((i-2.5)*.245,.547,.566+j*.211,.016,.005,.016,dark,6);
  p.finish(root,'弧形琴身 · 支盖杆 · 三踏板与琴凳');
  for(const [u,h,v] of [lid(-1.08,-.27,.063),[-hand*1.05,.914,.184],[hand*.759,.54,.906],[hand*.98,.103,-.156]]){
    glints.add(u,h,v,.38,.38,blue?'#c1efff':'#fff5ce',1.3,(h+v)*2+4);
  }
  glints.finish(root,'琴盖星芒',glowMap(true),pulse);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const local=(X:number,Z:number)=>[((X-x)*c-(Z-z)*s)/scale,((X-x)*s+(Z-z)*c)/scale];
  const bench=new THREE.Vector3(x+s*.702*scale,y+1.333*scale,z+c*.702*scale);
  const instrument:PianoControls={
    press(midi){if(indices.has(midi))moving.set(midi,pulse.value);},
    pick(ray){
      const index=ray.intersectObject(keyMesh,false)[0]?.faceIndex;
      // Each key is one six-sided box in ascending MIDI order.
      return index==null?undefined:21+Math.floor(index/12);
    }
  };
  return {
    blocks(X:number,Z:number,radius:number){
      const [u,v]=local(X,Z),r=radius/scale;
      if(Math.abs(u)<.787+r&&Math.abs(v-.68)<.238+r)return true;
      if(v>.18+r||v< -2.69-r)return false;
      const i=ribs.findIndex(([depth])=>depth<v+r);
      const section=ribs[Math.max(0,(i<0?ribs.length:i)-1)];
      return u*hand>section[1]-r && u*hand<section[2]+r;
    },
    seat(point:THREE.Vector3){
      const [u,v]=local(point.x,point.z);
      if(Math.abs(u)>1.32||v<.204||v>1.71)return;
      return {position:bench,yaw,pitch:-.553,label:'坐到琴凳上',instrument};
    },
    update(time:number){
      pulse.value=time;
      if(!moving.size)return;
      for(const [midi,start] of moving){
        const t=time<start?.5:time-start;
        const d=.029*THREE.MathUtils.clamp(Math.min(t/.046,(.41-t)/.13),0,1);
        const offset=indices.get(midi)!;
        for(let i=offset;i<offset+24;i++)pos.setY(i,rest[i*3+1]-d*(.4+3*(rest[i*3+2]+.13)));
        if(t>=.41)moving.delete(midi);
      }
      pos.needsUpdate=true;
    }
  };
}
