import * as THREE from 'three';
import {axis,level,seed} from './mist-plan.ts';
import {Batch,CEMENT,STEEL,WINDOWS,WORKS,SHUTTER,LIT,addLights,tint,type Lamp} from './mist-kit.ts';
import type {Finish} from './mist-light.ts';

/** The workers' flats and the machine shops. Industrial floors are considerably
 * taller than the housing rows. Nothing beyond the rail is camera attached. */
export function buildDistrict(parent:THREE.Object3D,finish:Finish,mobile:boolean){
  const b=new Batch(),lights:Lamp[]=[],rnd=seed(478560),rail=0x333730;
  const grey=()=>[0x615b4e,0x52534b,0x404741,0x4a4b3f][Math.floor(rnd()*4)];
  function building(x:number,z:number,w:number,d:number,y:number,kind=0,rich=false){
    const f=z+d*.5,l=x-w*.5,r=x+w*.5,ground=-58;
    const bay=w/Math.max(3,Math.round(w/(kind===0?3.51:4.95))),unit=bay*6;
    const h=y-ground,surface=kind===2?WORKS:WINDOWS;
    const c=tint([0xacae9f,0x878f88,0xb2b1a4][kind],.87+.39*rnd());
    const offset=(1-(h/unit)%1);
    b.box(x,y-h*.5,z,w,h,d,c,surface,kind===2?48:unit,Math.floor(rnd()*6)/6,offset);
    b.box(x,y+.17,z,w+.24,.39,d+.26,grey(),CEMENT);
    if(!rich&&rnd()<.49)return;
    b.box(x,y+.49,z,w,.39,d,0x3c413b,CEMENT);
    b.box(x,y+.54,z,w-.55,.36,d-.59,0x252e2a,CEMENT);
    const a=x+(rnd()-.5)*w*.48,j=z+(rnd()-.5)*d*.38,D=d*.42,W=w*(.23+rnd()*.21),H=1.68+rnd()*3.02;
    b.box(a,y+.40+H*.5,j,W,H,D,grey(),CEMENT,5);
    b.box(a,y+H+.46,j,W+.29,.20,D+.26,0x292f2b);
    if(!rich){
      if(rnd()<.4)b.bar([a,y,j],[a,y+H+2+rnd()*7,j],.12+rnd()*.2,rail,5);
      return;
    }
    b.box(a-W*.18,y+1.45,j+D*.5+.043,1.16,2.17,.11,0x242d2c,SHUTTER);
    for(const side of [-1,1]){
      const t=side<0?l:r;
      b.box(t,(ground+y)/2,f,.43,h,.59,grey(),CEMENT,3.4);
      b.box(x,y+.7,z+side*d*.5,w,.32,.19,rail,CEMENT);
      b.bar([l,y+1.34,z+side*d*.5],[r,y+1.34,z+side*d*.5],.056,rail,4);
      b.bar([t,y+1.34,z-d*.5],[t,y+1.34,z+d*.5],.056,rail,4);
      for(let i=0;i<=10;i++)b.bar([l+i*w/10,y+.6,z+side*d*.5],[l+i*w/10,y+1.35,z+side*d*.5],.046,rail,4);
      for(let i=0;i<=8;i++)b.bar([t,y+.6,z+d*(i/8-.5)],[t,y+1.35,z+d*(i/8-.5)],.044,rail,4);
      for(let i=0;i<2;i++){
        const px=t-side*(i+.4)*1.16;
        b.pipe([[px,ground,f+.27],[px,y+.79,f+.27],[px,y+.79,f-1.42]],.086,0x343832,.35,6);
      }
    }
    for(let i=1;i<w/bay-.2;i++){
      const ax=l+i*bay;
      b.box(ax,(ground+y)*.5,f+.10,.19,h,.30,tint(0x59594f,.68+rnd()*.32),CEMENT);
      if(i%3===1)b.bar([ax,ground,f+.34],[ax,y+1.13,f+.34],.091,rail,5);
    }
    for(let j=1;j<12;j++){
      const y0=y-j*unit/5.34;
      b.box(x,y0,f+.14,w,.165,.34,0x343832);
      for(const side of [-1,1])b.box(x+side*w*.5,y0,z,.27,.16,d,0x3b3c34);
      if(j%2===1){
        const ax=x+(rnd()-.5)*(w-4);
        b.box(ax,y0+.25,f+.44,1.53,.78,.71,grey(),SHUTTER,1);
        b.box(ax,y0+.69,f+.47,1.66,.09,.79,0x343832);
      }
    }
    for(let i=0;i<4;i++){
      const px=x+(rnd()-.5)*w*.77,pz=z+(rnd()-.5)*d*.68,ht=1.2+rnd()*4.8,R=.12+rnd()*.28;
      b.vessel(px,pz,[[y+.5,R],[y+ht,R],[y+ht+R*.1,R*1.3],[y+ht+R*.7,R*1.31],[y+ht+R*.73,0]],grey(),STEEL,9);
    }
    if(rnd()<.67){
      const ax=l+w*.20,top=y+7+rnd()*3;
      b.bar([ax,y,z],[ax,top,z],.049,rail,4);
      for(let i=0;i<4;i++)b.bar([ax-1.2,top-i*.41,z],[ax+.88,top-i*.41,z],.028,rail,4);
    }
    if(rnd()<.69){
      const px=x-.36*w,pz=z-.22*d,R=1.66;
      b.vessel(px,pz,[[y+1,R],[y+3.6,R],[y+3.87,R*.93],[y+4.12,.25]],0x544b3b,STEEL,14);
      for(let i=0;i<4;i++)b.hoop(px,y+1.23+i*.73,pz,R,.057,0x272e2a,14);
    }
    for(let k=0;k<6;k++){
      const a=Math.floor(w/bay*rnd()),j=Math.floor(rnd()*7);
      const px=l+(a+.5)*bay,py=y-(j+.5)*unit/5.34;
      if(k===0||rnd()>.83){
        b.box(px,py,f+.073,bay*.23,bay*.45,.06,0xb49463,LIT);
        b.box(px,py+.06,f+.13,bay*.27,.09,.08,0x222620);
      }
    }
  }
  // Two cut-off façades in the phone frame.
  building(-27.45,-99,21.5,20,16.15,0,true);
  building(32.9,-88,23.6,23,11.27,1,true);
  building(28,-135,19.5,24,3.1,0,true);
  building(-20.53,-143,17.4,16,4.66,0,true);
  building(-12.58,-187,17,14,-6.4,0,true);
  building(16.32,-78,13.12,12,-6.1,1,true);
  building(-45,-68,25,18,20,0,true);
  building(43,-46,21,21,17,0,true);
  building(-30,-42,13,21,6.5,1,true);
  building(59,-97,23,24,24,0,true);
  building(-68,-151,29,28,19,1,true);
  building(17.39,-52,14,22,-4.34,1,true);
  // Box stair on the near left roof and its visible spillway. The access room
  // breaks the long window rhythm just before the bridge disappears into vapour.
  b.box(-22.22,18.56,-93.94,5.78,3.69,5.25,0x6a6455,CEMENT,4.44);
  b.box(-22.22,20.39,-93.94,6.12,.24,5.59,0x343931,CEMENT);
  b.box(-20.55,18.07,-91.25,1.08,2.35,.16,0x242d28,SHUTTER);
  b.box(-23.22,18.85,-91.245,1.49,.79,.18,0xb7b2a4,WINDOWS,3.54);
  for(const dx of [-.6,.54])b.bar([-23.22+dx,18.43,-91.12],[-23.22+dx,19.23,-91.12],.048,rail,5);
  b.pipe([[-24.11,16.98,-91.07],[-24.11,20.68,-91.07],[-24.11,20.68,-92.81]],.076,0x605649,.27,7);
  b.pipe([[-24.22,-11,-88.27],[-24.22,17.84,-88.27],[-24.22,17.84,-91.53]],.143,0x625649,.44,8);
  b.vessel(-23.37,-94.56,[[20.42,.28],[20.61,.31],[20.68,.39],[20.91,.4],[21,.25],[21.05,0]],0x999384,STEEL,12);
  // Side elevations are seen broadside when looking over the parapet.
  for(const [x,z,length,y] of [[-16.68,-99,20,16.14],[21.08,-88,23,11.25],
    [-23.48,-42,21,6.45],[10.37,-52,22,-4.35],[32.49,-46,21,17]]){
    const sign=x>0?-1:1;
    for(let j=0;j<3;j++){
      const zz=z-length*(.31-j*.28);
      b.box(x+sign*.13,y-14,zz,.24,28,.21,0x474839,CEMENT,3.3);
      b.bar([x+sign*.30,y-19,zz+.25],[x+sign*.30,y+.89,zz+.25],.082,rail,6,STEEL);
      for(let k=0;k<6;k++){
        const h=y-3.77*k;
        b.bar([x,h,zz+.25],[x+sign*.47,h,zz+.25],.093,0x4b493b,5);
        if((j+k)%4!==2)continue;
        b.box(x+sign*.45,h-.75,zz-.91,.81,.69,1.49,0x666457,SHUTTER,1.84);
        b.box(x+sign*.49,h-.32,zz-.91,.95,.094,1.74,0x464739);
        for(const v of [-1,1])b.bar([x+sign*.75,h-1.07,zz-.88+.44*v],[x,h-1.82,zz-.88+.44*v],.039,rail,4);
      }
    }
  }
  b.attach(parent,finish.solid,'Lodgings · soot-stained mullions, roof tanks and television aerials');
  const sites:number[][]=[];
  for(const side of [-1,1]){
    for(let row=0;row<5;row++){
      for(let i=0;i<16;i++){
        const s=-85+i*31+(rnd()-.5)*11;
        if(s<165&&s>27&&row<2)continue;
        const w=14+rnd()*15,depth=14+rnd()*13,shift=(row+.5)*31+11;
        const x=axis(s)+side*(shift+rnd()*7);
        let top=level(s)-5+rnd()*22+row*4;
        if(row<2&&s>124&&s<270)top-=16;
        if(s>245&&s<335)top=12+row*6+rnd()*22;
        if(s<23&&row===0)top-=9;
        if(side===1&&s>135&&s<250&&row<2)top-=7;
        if(side<0&&s>306&&row===0)continue;
        sites.push([x,s,w,depth,top,row]);
      }
    }
  }
  for(let i=0;i<sites.length;i++){
    const [x,s,w,d,y,j]=sites[i];
    building(x,-s,w,d,y,Math.floor(rnd()*2.34),j===0&&(!mobile||i%2===0));
    if(i%32===31||i===sites.length-1)b.attach(parent,finish.solid,'Mill district · '+i);
  }
  // Distant tenements and the tank farms beyond them.
  for(let i=0;i<118;i++){
    const a=i*2.4,r=270+rnd()*470;
    const x=Math.sin(a)*r,z=Math.cos(a)*r-93;
    if(z< -190&&Math.abs(x)<92)continue;
    const w=18+rnd()*54,h=65+rnd()*88;
    b.box(x,h*.5-51,z,w,h,31+rnd()*25,tint(0xacaca4,.6+rnd()*.65),i%3?WINDOWS:WORKS,32+rnd()*26);
    if(i%3===0)b.bar([x,h-51,z],[x,h+1,z],.65+rnd()*1.1,ironTint(i),7,STEEL);
  }
  function ironTint(i:number){return i%2===0?0x555650:0x414943;}
  b.box(0,-55,-170,1880,2,1780,0x434945,CEMENT,17);
  b.attach(parent,finish.solid,'Tenement belt and factory yard');
  // Cross-town pipe bridges. Long beams recede underneath the carriageway.
  for(const s of [28,63,108,141,177,229,280,314]){
    const y=level(s)-8.2-rnd()*6,z=-s;
    b.box(0,y,z,279,.94,4.8,0x353e3b);
    for(let i=0;i<4;i++)b.bar([-142,y+1+i*.08,z-1.7+i*1.11],[142,y+1+i*.08,z-1.7+i*1.11],.46,grey(),9,STEEL);
    for(let j=-7;j<=7;j++){
      const x=j*19+5;
      b.box(x,(y-55)/2,z,1.17,y+55,3.8,0x40473f,CEMENT);
      b.bar([x,y-5,z+1.8],[x+5,y,z+1.8],.22,0x303936,4);
      b.bar([x,y-5,z+1.8],[x-5,y,z+1.8],.22,0x303936,4);
      if(j%3===0)lights.push({p:[x,y+1.91,z+2.03],size:.44,col:0xffbf7e});
    }
  }
  b.attach(parent,finish.solid,'Hot lines over the lower streets');
  addLights(parent,lights,finish.lights,'Lights under the viaduct');
}
