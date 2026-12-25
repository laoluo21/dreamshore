import * as THREE from 'three';
import { Paint, Sparks, sequence, type Point } from './online-art.ts';

const glass=['#be3c16','#743016','#127133','#68233c','#d18423','#79360b','#9f101e','#664035','#3b1122','#277138'];
const paper=['#ffc34e','#e7ce97','#f6c73d','#f3ac53','#fbe0b7','#ffe081','#fff0cb','#ffdfb6','#fcdb9e','#e2dea8'];
const print=['#b42812','#852918','#81591a','#8a2036','#a2470f','#823217','#bc1f08','#a33625','#9a2632','#2b581f'];
const lids=['#be120d','#f7dcc2','#218739','#a82522','#f8c23c','#d9920b','#ae2816','#f6d19b','#db9717','#28682f'];
export function vintageBottle(p:Paint,x:number,y:number,z:number,h:number,style:number,wide=1){
  const k=style%glass.length,g=glass[k],ink=p.color(g),lo=ink.clone().multiplyScalar(.25),lit=ink.clone().multiplyScalar(1.31);
  const b=style%5;
  const r=h*[.193,.251,.227,.167,.293][b]*wide;
  const top=[.7,.57,.64,.728,.42][b],a=top*.22,l=top*.749;
  const profile:[number,number,string|THREE.Color][]=[
    [0,.89,lo],[.032,1,lo],[.087,1,g],[a,1,lit],[a+.008,1.02,print[k]],[a+.038,1.02,paper[k]],
    [l-.032,1.02,paper[k]],[l,1.02,print[k]],[l+.012,1,lit],[top-.014,.999,g],
    [top+.055,.849,lit],[top+.143,.414,g],[.885,.352,lo],[.894,.4,lids[k]],[.912,.424,paper[k]],[.956,.425,lids[k]],[.989,.441,lids[k]],[1,0,paper[k]],
  ];
  p.turn(x,z,profile.map(([u,v,c])=>[y+u*h,v*r,c]),10,1,.59);
  const front=z+1.028*r,height=y+(a+l)*h*.5;
  if(b%2){
    const w=r*.598,hh=h*.103;
    p.quad([x-w,height,front],[x,height-hh,front],[x+w,height,front],[x,height+hh,front],print[k]);
    p.box(x,height,front+.002,r*.31,h*.066,0,paper[k]);
  }else {
    p.box(x,height,front,r*.79,h*.115,0,print[k]);
    p.box(x,height+.005,front+.002,r*.4,h*.019,0,'#ffebaf');
    p.box(x,height-.016,front+.003,r*.568,h*.019,0,paper[k]);
  }
  p.box(x-r*.42,y+h*(top-.008),z+r*.892,r*.185,.056*h,0,'#ffe6b1');
}

export function drinks(p:Paint,x:number,y:number,z:number,melon=false){
  const pearl='#ffeacb',green=melon?'#59c634':'#e63c13';
  const bands:[number,number,string][]=[
    [0,.088,'#ffd79b'],[.01,.086,pearl],[.024,.017,pearl],[.157,.011,pearl],
    [.18,.022,'#ffddb8'],[.212,melon?.044:.073,green],[.247,melon?.092:.081,green],
    [.313,melon?.136:.081,melon?'#c5f463':'#ffbc28'],[.329,melon?.151:.081,'#fff2a6'],[.33,0,'#ffbf45']
  ];
  p.turn(x,z,bands.map(([dy,r,c])=>[y+dy,r,c]),12,1,.66);
  for(const s of [-1,1]){
    p.rod([x+s*(melon?.033:.076),y+.22,z],[x+s*(melon?.155:.085),y+.354,z],.008,pearl);
    if(!melon)p.rod([x+s*.085,y+.354,z],[x+s*.085,y+.421,z],.008,pearl);
  }
  const r=melon?.156:.085;
  for(let i=0;i<14;i++)p.rod([x+r*Math.sin(i*Math.PI/7),y+(melon?.354:.421),z+r*Math.cos(i*Math.PI/7)],
    [x+r*Math.sin((i+1)*Math.PI/7),y+(melon?.354:.421),z+r*Math.cos((i+1)*Math.PI/7)],.006,pearl);
  if(melon){
    p.rod([x,y+.31,z],[x-.134,y+.475,z],.009,'#fff4eb');
    p.ball(x+.113,y+.364,z,.056,.055,.018,'#ffaf17');
    p.ball(x+.11,y+.365,z+.014,.04,.04,.014,'#ffe331');
    p.ball(x+.09,y+.393,z+.036,.027,.026,.019,'#d21b13');
  }
}

export function pendant(p:Paint,lamps:Sparks,x:number,z:number,ceiling:number,base:number){
  p.turn(x,z,[[ceiling-.08,.034,'#d48728'],[ceiling-.032,.113,'#b15014'],[ceiling,.127,'#ffe084']]);
  p.rod([x,ceiling-.07,z],[x,base+.37,z],.013,'#a35112');
  const rows:[number,number,string][]=[
    [0,0,'#994518'],[.013,.118,'#ae5a13'],[.036,.156,'#ffd071'],[.051,.157,'#be6219'],
    [.072,.139,'#fff577'],[.153,.121,'#fffef3'],[.225,.1,'#fffabe'],[.257,.089,'#febb31'],
    [.268,.105,'#a95d14'],[.286,.104,'#ffde5d'],[.309,.061,'#e58022'],[.355,.062,'#ffd06b'],[.376,.027,'#a85810']
  ];
  p.turn(x,z,rows.map(([h,r,c])=>[base+h,r,c]),12,1,.65);
  for(const s of [-1,1])p.rod([x+s*.14,base+.04,z],[x+s*.083,base+.269,z],.013,'#c07620');
  lamps.add(x,base+.15,z+.13,2.07,2.07,'#ffb526',.91);
  lamps.add(x,base+.15,z+.15,.817,.817,'#ffde7d',1.26);
}

function sconce(p:Paint,lights:Sparks,x:number,z:number){
  p.ball(x,2.37,z+.009,.208,.197,.071,'#ae5618');
  p.ball(x,2.369,z+.05,.166,.164,.065,'#ffd134');
  p.rod([x,2.378,z],[x,2.287,z+.286],.041,'#9e4f09');
  p.turn(x,z+.282,[[2.253,.051,'#ffbd11'],[2.321,.074,'#96510c'],[2.367,.118,'#ce7614'],[2.398,.12,'#84410a'],[2.399,.041,'#ffe76c'],[2.544,.023,'#ffab1a'],[2.553,.234,'#e98514'],[2.585,.236,'#fff354'],[2.841,.126,'#fffef2'],[2.855,.121,'#fff162'],[2.862,0,'#ffffad']],14,1,.91);
  lights.add(x,2.711,z+.429,1.287,1.31,'#ffd01c',.93);
  lights.add(x,2.71,z+.43,.739,.788,'#ffef91',1.35);
  for(let k=0;k<10;k++)p.ball(x+.035,2.228-k*.035,z+.266,k===9?.021:.011,k===9?.042:.012,.014,'#ffdf58',5);
}

/** Velvet folds are a continuous scalloped surface. The gold trim and bead
 * chains follow its depth instead of floating on a flat wall. */
export function curtain(p:Paint,sign:number,inner:number,outer:number,z:number,top:number,base:number){
  const fabric=(u:number,v:number):Point=>{
    const intercept=Math.sin(u*2.71+.77)*.18+.4;
    const x=inner+(outer-inner)*u+(1-u)*(.61*(1-v)**2+.31*Math.sin(v*Math.PI));
    return [sign*x,base+(top-base)*v+intercept*(1-v),z+Math.sin(u*44+v*.42)*.107+.05*Math.sin(u*78)+.14*Math.sin(v*Math.PI)];
  };
  const color=(u:number,v:number)=>{
    const shine=.52+.43*Math.sin(u*44+v*.42)+.14*Math.cos(u*82);
    return new THREE.Color(v<.018||v>.129&&v<.176?'#ffbe28':'#f70515').multiplyScalar(Math.max(.2,shine+.17+.19*v));
  };
  for(let i=0;i<78;i++){
    const a=i/78,b=(i+1)/78,vs=[0,.017,.028,.109,.135,.164,.19,.29,.4,.6,.8,1];
    for(let j=1;j<vs.length;j++){
      const v=vs[j-1],w=vs[j],mid=(v+w)/2;
      p.quad(fabric(a,v),fabric(b,v),fabric(b,w),fabric(a,w),color(a,mid),color(b,mid),color(b,mid),color(a,mid));
    }
  }
  const drape=(u:number,v:number):Point=>{
    const fall=Math.pow(u,.722)*1.22+.288*Math.sin(u*Math.PI);
    return [sign*(inner+(outer-inner)*u),top+.014-fall*v,z+.303+.181*u+Math.sin(28*v+u*.74)*.063];
  };
  const fold=(u:number,v:number)=>{
    const shade=.6+.38*Math.cos(28*v+u*.74)+.065*Math.cos(u*42);
    return new THREE.Color(v>=.975?'#ad000c':'#f7010a').multiplyScalar(shade);
  };
  for(let j=0;j<36;j++)for(let i=0;i<42;i++){
    const a=i/42,b=(i+1)/42,v=j/36,w=(j+1)/36;
    p.quad(drape(a,v),drape(b,v),drape(b,w),drape(a,w),fold(a,v),fold(b,v),fold(b,w),fold(a,w));
  }
  const chain=(u:number):Point=>{
    const [x,y,z]=drape(u,1);
    return [x,y-.058-.224*Math.sin(u*3*Math.PI+.21)**2,z+.133];
  };
  for(let i=0;i<=95;i++){
    const pt=chain(i/95),pendant=i%16===0;
    p.ball(pt[0],pt[1],pt[2],pendant?.028:.013,pendant?.046:.015,.014,'#ffd545',5);
    if(pendant)p.ball(pt[0],pt[1],pt[2]+.012,.015,.026,.011,'#c84e0c',5);
  }
  const tail=chain(.424);
  p.rod(tail,[tail[0],tail[1]-.282,tail[2]],.014,'#e29b1d');
  p.turn(tail[0],tail[2],[[tail[1]-.578,.092,'#e59713'],[tail[1]-.527,.099,'#f8be27'],[tail[1]-.366,.064,'#9e4818'],[tail[1]-.355,.054,'#ffcf36'],[tail[1]-.299,.034,'#c76113'],[tail[1]-.266,0,'#ffcf35']]);
  for(let i=0;i<17;i++){
    const [x,y,z]=drape(.046+.535*((i*.618)%1),.26+.7*((i*.791)%1));
    p.quad([x-.019,y,z+.021],[x,y+.032,z+.021],[x+.019,y,z+.021],[x,y-.032,z+.021],'#ffc92b');
  }
}

export function cabinet(scene:THREE.Scene,lamps:Sparks,flares:Sparks){
  const p=new Paint(),rng=sequence(39128);
  const center=.59,span=4.453,startY=1.183;
  p.box(0,2.266,-3.069,15.3,4.66,.29,'#ae3837','#781421','#550e18','#430c1c');
  const pillars=[center-span,center,center+span];
  for(const x of pillars){
    p.box(x,2.16,-2.604,.763,4.32,.517,'#ffbe54','#e9993f','#753322','#710d16');
    p.box(x,1.982,-2.333,.663,1.861,.036,'#bb603b','#ffcd5c','#b25c39','#711122');
    for(const s of [-1,1])p.box(x+s*.368,2.02,-2.311,.031,1.922,.05,'#f28e44');
    p.box(x,3.244,-2.326,.72,.629,.051,'#ffdd68','#fbad37','#ff9e57','#e68335');
    sconce(p,lamps,x,-2.263);
  }
  const bottleColors=[7,0,4,6,1,5,2,7,8,6,2,0,9,2,1,4,7,9,8,1,3,6,5,8,7];
  for(const sig of [-1,1]){
    const middle=center+span*.5*sig;
    p.box(middle,2.045,-2.903,span-.753,1.952,.205,'#632832','#4f1d26','#54221c','#390b16');
    for(let j=0;j<=3;j++){
      const y=startY+.601*j;
      p.box(middle,y-.023,-2.558,span-.738,.085,.471,'#6b2c1c','#d07c35','#8f4515','#430d0b');
      p.box(middle,y,-2.307,span-.739,.035,.035,'#ed892e','#ffbc58','#65320d','#a04d18');
      if(j===3)continue;
      for(let i=0;i<14;i++){
        const dx=(i-6.5)*.254;
        if(j===2&&Math.abs(dx)<.415)continue;
        const id=bottleColors[(i+3*j+(sig>0?8:0))%bottleColors.length];
        const h=.344+rng()*.161;
        vintageBottle(p,middle+dx*sig,y+.021,-2.52+rng()*.052,h,id,.977);
      }
      for(let i=0;i<4;i++){
        const pos=middle+(i-1.5)*.872;
        p.box(pos,y+.556,-2.46,.088,.028,.09,'#ffe579');
        lamps.add(pos,y+.324,-2.255,.563,.646,'#ffbf73',.184);
      }
    }
    const yy=startY+1.506;
    p.box(middle,yy,-2.546,.84,.568,.484,'#ce6926','#ffba36','#a6441c');
    p.box(middle,yy,-2.292,.794,.536,.025,'#f79e18','#ffbb33','#994110','#e2781e');
    p.ball(middle,yy,-2.27,.26,.19,.019,'#ffec67',15);
    p.ball(middle,yy,-2.247,.211,.157,.018,'#fffadb',16);
    lamps.add(middle,yy,-2.18,.891,.832,'#ffda31',1.57);
    lamps.add(middle,yy,-2.162,1.327,1.15,'#ffab28',.64);
    pendant(p,lamps,middle,-2.061,4.215,3.103);
    lamps.add(middle,3.312,-2.469,2.339,1.675,'#ffc650',.73);
    flares.add(middle-.314,3.486,-2.066,.613,.726,'#fff0b7',.83,9+sig);
    curtain(p,sig,sig<0?4.034:5.118,7.743,-2.199,3.868,.412);
  }
  // The scalloped cornice carries two arches in line with the light boxes.
  const arch=(x:number,height:number,depth:number):Point=>{
    return [x,3.625+.436*(.5-.5*Math.cos((x-center)/span*Math.PI*2))+height,depth];
  };
  const archColor=(x:number,h:number)=>{
    const dist=Math.cos((x-center)/span*Math.PI*4);
    const c=new THREE.Color('#b64317').lerp(new THREE.Color('#ffd863'),Math.pow((1-dist)*.5,3.65));
    return c.multiplyScalar(h);
  };
  for(let i=0;i<192;i++){
    const x=i/192*15.4-7.7,next=x+15.4/192;
    p.quad(arch(x,0,-2.739),arch(next,0,-2.739),arch(next,0,-2.057),arch(x,0,-2.057),'#701913','#51151c','#9a3d20','#7c1c23');
    p.quad(arch(x,0,-2.057),arch(next,0,-2.057),arch(next,.165,-2.057),arch(x,.165,-2.057),archColor(x,1),archColor(next,1.1),archColor(next,.67),archColor(x,.64));
    p.quad(arch(x,.165,-2.057),arch(next,.165,-2.057),[next,4.56,-2.057],[x,4.56,-2.057],'#8e221b','#90241b','#42101e','#480f1d');
    for(const h of [.008,.165]){
      p.quad(arch(x,h,-2.045),arch(next,h,-2.045),arch(next,h+.027,-2.045),arch(x,h+.027,-2.045),'#6d1b0e');
    }
  }
  p.finish(scene,'金箔曲梁 · 三层玫瑰木酒柜');
}
