import * as THREE from 'three';
import type { ModelKit } from './millennium-kit.ts';

/** Small details use the model's existing materials and are merged into its batches. */
export function flange(k:ModelKit,x:number,y:number,z:number,r=.19){
  k.cylinder(x,y,z,r,.065,k.p.metal);
  for(let i=0;i<6;i++){const t=i*Math.PI/3;k.cylinder(x+Math.cos(t)*r*.74,y+.042,z+Math.sin(t)*r*.74,.023,.04,k.p.dark);}
}
export function servicePipe(k:ModelKit,x:number,top:number,z:number){
  k.tube([[x,top,z-.15],[x,top-.15,z],[x,.50,z],[x+.17,.28,z+.10]],.035,k.p.metal);
  for(let y=.6;y<top;y+=.7){k.box(.13,.035,.04,x,y,z-.015,k.p.dark);k.ring(x,y,z,.048,.012,k.p.wood,true);}
}
export function weeds(k:ModelKit,x:number,y:number,z:number,seed=1){
  for(let i=0;i<8;i++){const a=i*2.4+seed,h=.09+(i%3)*.045;
    k.tube([[x,y,z],[x+Math.cos(a)*.04,y+h*.75,z+Math.sin(a)*.04],[x+Math.cos(a)*.10,y+h,z+Math.sin(a)*.10]],.006,k.p.green);
  }
}
export function chippedLedge(k:ModelKit,x:number,y:number,z:number,w:number,seed=1){
  for(let i=0;i<24;i++){
    const u=(((i*137+seed*73)%997+997)%997)/997,wide=.018+(i%4)*.014;
    k.box(wide,.012+(i%3)*.014,.008,x+(u-.5)*w,y+Math.sin(i*2.7)*.027,z,i%3?k.p.stone:k.p.wood);
    if(i%5===0)k.box(.009,.06+(i%4)*.025,.006,x+(u-.5)*w,y-.05,z-.001,k.p.wood);
  }
}
export function towel(k:ModelKit,x:number,y:number,z:number){
  const g=new THREE.PlaneGeometry(.36,.70,12,16),p=g.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const u=p.getX(i),v=(p.getY(i)+.35)/.7;
    p.setXYZ(i,u,y-(v>.38?(v-.38)*.68:0),z+(v<.38?v*.50:.19)+Math.sin(u*65)*.014);
  }
  g.computeVertexNormals();g.setIndex(Array.from(g.index!.array).reduce<number[]>((out,_,i,indices)=>{if(i%3===0)out.push(indices[i],indices[i+2],indices[i+1]);return out;},[]));g.computeVertexNormals();const m=k.mesh(g,k.p.paper);m.position.x=x;
}
export function seatedGuest(k:ModelKit,x:number,y:number,z:number,yaw:number){
  const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;k.root.add(g);const {p}=k;
  k.ball(0,.92,0,.087,.11,.083,p.paper,g);k.ball(0,.99,-.015,.091,.06,.083,p.dark,g);
  k.box(.22,.30,.16,0,.67,0,p.cream,.045,g);
  for(const side of [-1,1]){
    k.tube([[side*.055,.52,0],[side*.08,.45,.24],[side*.08,.12,.27]],.041,p.blue,g);
    k.tube([[side*.13,.77,0],[side*.17,.59,.15],[side*.12,.65,.31]],.029,p.paper,g);
    k.box(.09,.055,.18,side*.08,.08,.31,p.dark,.025,g);
  }
}
export function bottle(k:ModelKit,x:number,y:number,z:number,blue=false){
  const m=blue?k.p.blue:k.p.green;k.cylinder(x,y+.065,z,.035,.13,m);k.cylinder(x,y+.15,z,.017,.05,m);
  k.cylinder(x,y+.182,z,.019,.014,k.p.metal);k.cylinder(x,y+.07,z,.036,.042,k.p.paper);
}
export function cat(k:ModelKit,x:number,y:number,z:number){
  const {p}=k;k.ball(x,y+.12,z,.20,.12,.11,p.wood);k.ball(x+.15,y+.23,z,.085,.085,.075,p.wood);
  for(const side of [-1,1]){const ear=k.mesh(new THREE.ConeGeometry(.035,.10,4),p.wood);ear.position.set(x+.15+side*.05,y+.31,z);}
  k.tube([[x-.17,y+.14,z],[x-.30,y+.10,z+.06],[x-.31,y+.22,z+.11]],.024,p.wood);
  for(const zz of [-.045,.045])k.ball(x+.216,y+.24,z+zz,.009,.012,.009,p.dark);
}
