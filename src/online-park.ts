import * as THREE from 'three';
import { Paint, Sparks, TAU, pixelIcon, type Point } from './online-art.ts';

export const BENCH_Z=-4.94;
export const EMPTY_X=-3.34;
export const PAIR_X=-.64;
export const WALK_Y=-.095;

/** The glints on each slat are modelled bands with a dark lower bevel. */
export function bench(x:number, z:number, frame:Paint) {
  const y=WALK_Y;
  for(const side of [-1,1]){
    const at=x+side*.85;
    for(const dz of [-.23,.22]){
      frame.box(at,y+.22,z+dz,.089,.44,.094,'#531e0c','#7d390a','#301306');
      frame.box(at-.019,y+.22,z+dz+.05,.024,.41,.008,'#bd5912');
      frame.box(at,y+.026,z+dz,.101,.049,.11,'#401402');
    }
    frame.box(at,y+.385,z,.11,.091,.64,'#673207','#ac601d','#321706');
    frame.rod([at*.98+x*.02,y+.31,z+.16],[at*.98+x*.02,y+.91,z+.255],.039,'#7d400e');
    frame.rod([at,y+.14,z-.21],[at,y+.36,z+.13],.031,'#602409');
  }
  for(let i=0;i<4;i++) {
    const zz=z-.25+i*.15;
    frame.box(x,y+.45,zz,2.06,.087,.135,'#b35b0b','#da8529','#5d240a','#592003');
    frame.box(x,y+.496,zz+.04,2.03,.009,.031,'#ffc269');
  }
  const slat=(yc:number,zc:number,w:number)=>{
    const rows:[number,number,string][]=[
      [-.058,.027,'#351306'],[-.052,.051,'#612500'],[-.023,.068,'#994308'],
      [.006,.068,'#c66a0b'],[.033,.061,'#f5a334'],[.042,.052,'#ffdf83'],[.057,.023,'#9c4b0a']
    ];
    frame.box(x,yc,zc,w-.026,.115,.066,'#612607','#ac5207','#451603');
    for(const s of [-1,1]){
      for(let i=1;i<rows.length;i++){
        const [a,u,c]=rows[i-1],[b,v,k]=rows[i];
        const width=w*.5-Math.max(0,Math.abs(a)-.032)*.9,end=w*.5-Math.max(0,Math.abs(b)-.032)*.9;
        frame.quad([x-width,yc+a,zc+s*u],[x+width,yc+a,zc+s*u],[x+end,yc+b,zc+s*v],[x-end,yc+b,zc+s*v],c,c,k,k);
      }
    }
    for(const s of [-1,1])frame.ball(x+s*(w*.5-.02),yc,zc,.036,.057,.061,'#87370a',8);
  };
  for(let i=0;i<3;i++)slat(y+.614+i*.155,z+.22+i*.027,1.997+i*.018);
  slat(y+.446,z+.268,2.09);
}

export function lantern(p:Paint, halos:Sparks, x:number, z:number, ground=WALK_Y) {
  const navy='#163569', dark='#172855', blue='#568dc7', sky='#9ddaff', pearly='#f5ffff',gold='#ffc947';
  const spindle=(cx:number, bands:[number,number,string][], shine=.55)=>{
    p.turn(cx,z,bands.map(([y,r,c])=>[y+ground,r,c]),16,1,shine);
  };
  spindle(x,[
    [0,.179,dark],[.032,.184,blue],[.062,.163,sky],[.089,.16,'#3274b2'],
    [.112,.137,pearly],[.132,.14,navy],[.16,.108,blue],[.74,.076,sky],[.78,.089,dark],
    [.797,.092,pearly],[.82,.092,blue],[.844,.062,navy],[2.15,.057,sky],[2.17,.088,pearly],
    [2.19,.088,blue],[2.214,.077,navy],[2.25,.107,sky],[2.28,.107,dark],[2.33,.07,sky],
    [2.71,.073,'#4175af']
  ],.98);
  for(const s of [-1,1]){
    p.box(x+.015,ground+1.486,z+s*.062,.028,1.271,.012,pearly);
    p.box(x-.039,ground+1.486,z+s*.047,.014,1.27,.025,navy);
    p.box(x+.018,ground+.445,z+s*.089,.034,.553,.012,'#d2edfc');
    p.box(x+.023,ground+2.48,z+s*.069,.026,.328,.014,pearly);
  }
  for(const y of [.2,.86,1.52,2.04,2.304]){
    const r=y<.3?.111:.076;
    spindle(x,[[y-.023,r,navy],[y-.011,r+.007,pearly],[y+.014,r+.008,blue],[y+.026,r,navy]]);
  }
  const lanternHead=(cx:number,base:number,scale:number)=>{
    const profile:[number,number,string][]=[
      [0,.024,navy],[.06,.035,gold],[.09,.057,navy],[.117,.06,sky],
      [.159,.057,'#ffc85e'],[.34,.112,'#fffbd1'],[.413,.114,'#fffdde'],
      [.424,.136,navy],[.441,.153,sky],[.463,.129,blue],[.478,.119,dark],
      [.51,.104,sky],[.604,.019,blue],[.619,.034,pearly],[.645,.026,navy],
      [.667,.041,gold],[.69,.016,navy],[.751,.008,gold],[.774,0,pearly]
    ];
    spindle(cx,profile.map(([a,r,col])=>[base+a*scale,r*scale,col]));
    for(let i=0;i<6;i++){
      const angle=Math.PI*i/3+.13;
      p.rod([cx+.057*scale*Math.sin(angle),ground+base+.135*scale,z+.057*scale*Math.cos(angle)],
        [cx+.124*scale*Math.sin(angle),ground+base+.43*scale,z+.124*scale*Math.cos(angle)],.011*scale,navy);
    }
    p.ball(cx,ground+base+.742*scale,z,.018*scale,.019*scale,.018*scale,'#fff6ad',6);
    halos.add(cx,ground+base+.305*scale,z+.072*scale,.76*scale,.87*scale,'#ffe393',.54);
    halos.add(cx,ground+base+.27*scale,z-.101*scale,.92*scale,.85*scale,'#ffdf73',.42);
  };
  for(const s of [-1,1]){
    const a=x+s*.467;
    p.rod([x,ground+2.261,z],[a,ground+2.261,z],.043,navy);
    p.rod([x,ground+2.283,z+.024],[a,ground+2.283,z+.024],.019,sky);
    const curl=(dx:number,dy:number,r:number,direction:number)=>{
      let previous:Point|undefined;
      for(let j=0;j<=24;j++){
        const t=j/24,theta=-Math.PI*.5+direction*t*TAU*1.27,rad=r*(1-.81*t);
        const pt:Point=[x+s*(dx+Math.cos(theta)*rad),ground+dy+Math.sin(theta)*rad,z];
        if(previous) {
          p.rod(previous,pt,.024,navy);
          p.rod([previous[0]-.002,previous[1]+.006,z+.016],[pt[0]-.002,pt[1]+.006,z+.016],.012,sky);
        }
        previous=pt;
      }
    };
    curl(.306,2.425,.134,1);
    curl(.165,2.564,.094,-1);
    p.rod([x+s*.049,ground+2.531,z],[x+s*.305,ground+2.283,z],.026,blue);
    p.ball(a,ground+2.261,z,.061,.052,.064,sky);
    lanternHead(a,2.272,.95);
  }
  lanternHead(x,2.644,1.18);
}

export function couple(scene:THREE.Scene) {
  const pair=new THREE.Group();
  pair.name='并肩看烟花的两个人';
  pair.position.set(PAIR_X+.126,WALK_Y,BENCH_Z-.036);
  scene.add(pair);
  function sitter(girl:boolean){
    const p=new Paint(), face='#ffbf85',shadow='#c97755';
    const hair=girl?'#99400a':'#0b0812', edge=girl?'#662105':'#070518';
    const top=girl?'#fa2850':'#f7f8ff', shirt=girl?'#d71142':'#9db8e8';
    const trim=girl?'#ff8f9a':'#3465b6';
    const hip=girl?'#c21a48':'#713b86';
    const x=girl?-.214:.222;
    p.turn(x,0,[[.872,.084,shadow],[.945,.082,face],[1.098,.077,face]],12);
    // Knees, socks, shoes, rounded shoulders and hands are visible from the quay.
    for(const s of [-1,1]){
      const k=x+s*.092;
      p.rod([k,.556,.041],[k+s*.009,.53,-.351],.089,hip,10);
      p.ball(k,.51,-.342,.089,.095,.081,girl?face:hip);
      p.rod([k,.51,-.342],[k,.098,-.321],.064,girl?face:'#494173',9);
      p.turn(k,-.322,[[.067,.061,'#9eb2d0'],[.225,.067,'#f2f5ff'],[.248,.071,trim]],9);
      p.ball(k,.079,-.37,.084,.071,.138,girl?'#bc253f':'#232343',10);
      p.ball(k,.036,-.366,.086,.022,.142,'#ffeccd');
      p.rod([x+s*.13,.852,0],[x+s*.19,.684,-.096],.075,top,9);
      p.ball(x+s*.14,.833,-.01,.069,.079,.093,top);
      p.rod([x+s*.19,.698,-.098],[x+s*.121,.602,-.262],.047,face,9);
      p.ball(x+s*.118,.604,-.264,.056,.042,.068,face);
    }
    p.turn(x,0,[[.49,.17,hip],[.555,.197,hip],[.622,.164,shirt],[.8,.183,top],[.886,.177,top],[.953,.115,trim],[.985,.081,face]],14,.81);
    if(girl)p.turn(x,-.04,[[.48,.21,'#8a153e'],[.51,.226,'#ef3056'],[.563,.222,'#ff6985'],[.621,.163,'#e61e51']],14,1.08);
    else {
      p.turn(x,0,[[.887,.16,'#254f8a'],[.922,.128,'#98deff'],[.947,.091,'#447cb2']],16,.83);
      p.box(x,.821,-.148,.054,.108,.008,'#5792d8');
    }
    p.finish(pair,girl?'樱桃红连衣裙':'白色水手衫');
    const head=new Paint();
    const r=girl?.253:.271;
    head.ball(0,0,0,r*.95,r,r*.955,'#ffd9aa',16);
    for(const side of [-1,1]){
      head.ball(side*r*.99,-.045,-.004,.047,.061,.052,face);
      head.ball(side*r*.99,-.044,-.034,.021,.031,.011,shadow);
      const eye=side*.094;
      head.rod([eye-.026,.029,-r*.905],[eye+.022,.034,-r*.905],.006,'#85442e');
      head.ball(eye,-.036,-r*.883,.023,.043,.018,'#2e172e');
      head.ball(eye-.004,-.02,-r*.947,.009,.013,.006,'#fff8fb',6);
      head.ball(side*.14,-.096,-r*.746,.039,.017,.014,'#ff786c');
      head.rod([eye-.026,-.008,-r*.908],[eye+.025,-.008,-r*.908],.007,'#41222a');
      head.rod([0,-.122,-r*.848],[side*.032,-.107,-r*.839],.006,'#a33a46');
    }
    // A stepped band runs through the hair, including its curved specular streak.
    const bands:[number,number,string][]=[
      [-.235,.495,edge],[-.165,.897,hair],[-.079,1.02,hair],[.038,1.064,hair],
      [.083,1.051,girl?'#c7651c':'#211d2d'],[.105,1.039,girl?'#ffa54b':'#676674'],
      [.146,.956,girl?'#e88937':'#383443'],[.179,.884,hair],[.249,.61,hair],[.273,.31,edge],[.282,0,hair]
    ];
    const segments=24;
    const vertex=(i:number,j:number):Point=>{
      i%=segments;
      const angle=i*TAU/segments;
      const [y,m]=bands[j],front=THREE.MathUtils.smoothstep(-Math.cos(angle),.045,.72);
      const fringe=.315+Math.sin(i*3.2)*.043;
      const yy=y+front*fringe*Math.max(0,(.26-y)/.49);
      const bob=girl&&j<3?(3-j)*.019:0;
      const radius=(m*r+bob)*(1+.014*Math.sin(i*8.18));
      return [radius*Math.sin(angle),yy+(j<3&&girl?-.095*(1-front):0)+.017*Math.cos(angle*3.),radius*Math.cos(angle)+.023];
    };
    for(let i=0;i<segments;i++)for(let j=1;j<bands.length;j++){
      const col=bands[j][2], prev=bands[j-1][2];
      head.quad(vertex(i,j-1),vertex(i+1,j-1),vertex(i+1,j),vertex(i,j),prev,prev,col,col);
    }
    if(girl){
      for(const s of [-1,1])head.ball(s*.226,-.076,.023,.054,.198,.136,hair,10);
      head.ball(-.224,.128,-.111,.041,.031,.044,'#fff089');
      head.ball(-.257,.127,-.084,.031,.039,.037,'#ff4460');
    }else{
      for(let i=0;i<5;i++){
        const center=(i-2)*.041;
        head.rod([center,.247,.004],[center+.057*Math.sin(i*3.32),.31+.039*Math.sin(i*1.7),.038],.039,hair);
      }
    }
    const h=head.finish(pair,girl?'栗色短发':'黑色短发');
    h.position.set(x+(girl?.012:0),girl?1.031:1.254,0);
    h.rotation.z=girl?-.18:.066;
    h.rotation.y=girl?-.069:.051;
    return h;
  }
  const left=sitter(true),right=sitter(false);
  const heart=pixelIcon([
    '.pp..pp.','pwwppffp','pwfffffp','pfffffrp','.pfffrp.','..pfrp..','...pp...'
  ],{p:'#c71e74',w:'#fff5fc',f:'#ff66a5',r:'#f53280'});
  const hearts:THREE.Sprite[]=[];
  for(let j=0;j<8;j++){
    const icon=new THREE.Sprite(new THREE.SpriteMaterial({map:heart,transparent:true,depthWrite:false,toneMapped:false}));
    icon.name='心跳 '+(j+1);pair.add(icon);hearts.push(icon);
  }
  return (t:number)=>{
    left.rotation.z=-.19+.013*Math.sin(t*1.31);right.rotation.z=.058+.01*Math.sin(t*1.06);
    const beat=Math.floor(t*8)/8;
    hearts.forEach((sprite,i)=>{
      const u=(beat*.24+i*.254+(i>3?.116:0))%1;
      const side=i<4?-1:1;
      sprite.position.set(side*(.53+.132*Math.sin(u*Math.PI)-.36*u*u),1.20+u*.77,.108);
      sprite.scale.setScalar(.081+.046*u);
      sprite.material.opacity=.97*THREE.MathUtils.smoothstep(u,0,.15)*(1-THREE.MathUtils.smoothstep(u,.73,1));
    });
  };
}
