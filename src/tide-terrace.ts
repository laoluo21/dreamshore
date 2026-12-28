import * as THREE from 'three';
import { Mesher, finish, random, smooth, type V3 } from './pool-kit.ts';
import { terraceLight } from './tide-terrace-light.ts';

/** The lift lobby, the last intact piece of the gallery and an uncovered end of the roof. */
const wall=finish('block',0x877f70), cement=finish('block',0x70695f), kerb=finish('block',0x524f48);
const tar=finish('block',0x332f2b), rust=finish('steel',0x77503b,{gloss:.22});
const iron=finish('steel',0x373531,{gloss:.32}), zinc=finish('steel',0x9c9d8e,{gloss:.6});
const black=finish('lacquer',0x171a19,{gloss:.05}), chrome=finish('mosaic',0xbec4bc,{gloss:.8});
const shell=finish('plaster',0x8c8877), cap=finish('stone',0x816f5e);
const lamp=(c:number,glow:number)=>finish('glow',c,{glow});

function structure(b:Mesher,phone:boolean) {
  const r=random(5544),j=(v:number)=>(r()-.5)*v;
  b.named('storm floor',()=>{
    b.box(-6,-.29,-9,.142,0,17,finish('deck',0x736f65));
    b.box(-6,-.36,-9,.103,-.29,17,tar);
    b.box(-6,-.4,-9,.09,-.36,17,cement);
  });
  // The first 25 cm of the cap are almost under the lens. The broken nosing and
  // the bevels are silhouettes, not bump mapping. Sections join on shared cuts.
  const coping=(z:number)=>1+.26*(1-smooth(-8.98,-5.1,z));
  const section=(z:number):V3[]=>{
    const y=coping(z)+j(.0015)+.0025*Math.sin(z*9.1);
    const chip=(d:number,w:number)=>Math.min(1,Math.max(0,1-Math.abs(z+d)/w)*1.86);
    const nick=chip(1.57,.186)+chip(3.39,.079)+chip(-.86,.115)+chip(-4.72,.183);
    const notch=chip(1.07,.062)+chip(2.43,.158)+chip(.53,.067)+chip(3.94,.172)+chip(-2.6,.197);
    const gouge=.029*Math.max(0,Math.sin(z*16.5)+.57*Math.sin(z*7.53)-.91)+.022*nick;
    const outer=.143+j(.011)-gouge+.004*Math.sin(z*28.43);
    const inner=-.194+j(.014)+.022*Math.max(0,Math.sin(z*23)-.68)+.033*notch;
    const cut=outer-.019+j(.018),end=inner+.013+j(.009);
    const h=y-.017*nick,k=y-.022*notch;
    return [[-.139,0,z],[-.139,y-.1,z],[inner,y-.089,z],[inner,k-.021+j(.013),z],[end,k-.006+j(.013),z],
      [inner+.050,y-.002+j(.005),z],[-.019,y+.0017+j(.001),z],[.065,y+j(.003),z],
      [Math.max(.073,cut),h-.006+j(.011),z],[outer,h-.027+j(.021),z],[outer,y-.087,z],[.116,y-.098,z],[.116,0,z]];
  };
  let old=section(-9);
  for(const [index,lo,hi] of [[0,-9,-3],[1,-3,2],[2,2,8],[3,8,17]]){
    b.named('parapet '+index,()=>{
      const count=Math.round((hi-lo)*(phone?20:index===1?65:31));
      for(let i=1;i<=count;i++){
        const row=section(lo+(hi-lo)*i/count);
        for(let k=0;k<row.length-1;k++){
          const a=old[k],d=old[k+1],q=row[k],c=row[k+1];
          // Side faces use their own vertical grain.
          b.quad(a,q,c,d,k===0||k===11?kerb:k===1||k===10?tar:k===2||k===9?cement:cap);
        }
        old=row;
      }
    });
  }
  b.named('ends',()=>{
    for(const [z,h] of [[-9,1.26],[16.79,1]]){
      b.box(-6,0,z,.13,h-.034,z+.198,kerb);
      b.box(-6,h-.064,z-.018,.139,h,z+.219,cement,'lrbkf');
      b.box(-6,h-.064,z-.018,.139,h,z+.219,cap,'t');
      b.box(-5.9,0,z+.03,-.08,.103,z+.22,tar);
    }
    for(let m=0;m<11;m++){
      const z=-8.25+m*2.42;
      b.box(-.18,.017,z-.054,-.126,coping(z)-.103,z+.054,kerb);
      b.box(-.177,0,z-.062,-.116,.063,z+.062,tar);
    }
    b.box(-.159,.002,-8.9,-.12,.069,16.86,tar);
  });
  // Layers of the burst slab. The break recedes on both plan axes.
  const lip=(z:number)=>1.218-.38*(1-smooth(-5.8,-2.98,z))-.149*Math.exp(-((z+4.04)**2)/.79)+.029*Math.sin(z*7.4)+.032*Math.sin(z*3.33)
    -.117*Math.pow(Math.max(0,Math.sin(z*4.48+.9)),5);
  const roof=(z:number,frac:number):V3[]=>{
    const x=lip(z),chink=j(.048),d=3.1+j(.012),k=frac**22;
    const row:[number,number][]=[[-6.11,3.1],[-2,3.1],[.28,3.1],[x-.2,d],[x-.087+chink,d+j(.023)],
      [x-.032+chink,d+.032+j(.06)],[x+j(.047),d+.095+j(.049)],[x-.011+chink,d+.154+j(.032)],
      [x+.01+j(.025),d+.216],[x-.038,3.37],[.14,3.37],[-2,3.37],[-6.11,3.37]];
    return row.map(([a,y])=>[a,y,z+k*(j(.11)+.1*Math.sin(a*5.1)+.123*a)]);
  };
  let prev=roof(-9,0);
  const count=phone?250:496;
  b.named('cantilever',()=>{
    for(let i=1;i<=count;i++){
      const row=roof(-9+16.78*i/count,i/count);
      for(let k=0;k<row.length-1;k++)b.quad(prev[k],prev[k+1],row[k+1],row[k],k<5?shell:k<8?(r()<.3?kerb:cement):wall);
      for(const [face,normal] of [[i===1?prev:undefined,-1],[i===count?row:undefined,1]] as const){
        if(!face)continue;
        for(let k=0;k<6;k++){
          const a=face[k],d=face[12-k],c=face[11-k],q=face[k+1];
          if(normal===1)b.quad(a,q,c,d,cement);else b.quad(a,d,c,q,cement);
        }
      }
      prev=row;
    }
  });
  b.named('exposed reinforcement',()=>{
    for(const z of [-7.4,-5.05,-4.83,-3.33,-1.37,-.27,2.4,5.87,6.37]){
      const x=lip(z),t=.088+r()*.197,y=3.127+j(.033);
      b.tube([[x-.21,3.17,z],[x-.09,y,z-.05],[x-.026,y-.045,z-.01],[x+.01,y-.085*r(),z+t*.64],[lip(z+t)-.05,3.158,z+t]],.0065,rust,6);
    }
    for(let k=0;k<27;k++){
      const x=.74-k*.239,z=7.8+x*.123,h=3.2+j(.09);
      b.tube([[x,h,z-.31],[x,h,z+.133],[x+j(.067),h-.07,z+.14+r()*.36]],.0093,rust,5,true);
    }
    // Rusting seams only show where the soffit has broken away.
    for(const x of [-4.43,-2.84,-1.68,-.43,.36]){
      for(let z=-8.62;z<6.74;){
        const l=Math.min(7.28-z,.11+r()*.73);
        const pts:V3[]=Array.from({length:11},(_,k)=>[x+j(.013),3.101-.019*Math.sin(k*.314)+j(.008),z+l*k/10]);
        b.tube(pts,.0035,r()<.8?kerb:tar,5);
        z+=l+.2+r()*1.4;
      }
    }
  });
  // Fragments of spalled concrete on the outside edge and in the wind shadow
  // close to the wall. Each fragment is a chipped polyhedron with a flat base.
  b.named('spall',()=>{
    for(let i=0;i<(phone?195:358);i++){
      const e=i%3===0,z=e?-8.6+r()*15.9:r()*25.44-8.72;
      const x=e?lip(z)-r()*.076:i%3===1?-.205-.42*r()**3:-5.61+.55*r()**2;
      if(!e&&x< -4&&Math.abs(z-3)<1.55)continue;
      const y=e?3.13:0,w=e?.018+r()*.055:.013+.083*r()**2;
      const top:V3=[x+j(w*.5),y+w*(e?-.59:.56),z+j(w*.52)],bottom:V3=[x,y+(e?.049:-.003),z];
      const ring:V3[]=Array.from({length:5},(_,idx)=>{
        const a=idx*Math.PI*.4;return [x+Math.cos(a)*w*(.46+r()*.57),y+j(w*.28),z+Math.sin(a)*w*(.61+r()*.58)];
      });
      const mat=e?kerb:r()<.36?cement:r()<.42?kerb:wall;
      for(let k=0;k<5;k++){
        const a=ring[k],d=ring[(k+1)%5];
        if(e){b.quad(a,d,top,top,mat);b.quad(d,a,bottom,bottom,mat);}
        else {b.quad(d,a,top,top,mat);b.quad(a,d,bottom,bottom,mat);}
      }
    }
  });
}

function tower(b:Mesher){
  const gl=finish('glass',0x293236,{gloss:.3}),r=random(98);
  b.named('hundred fathoms',()=>{
    b.box(-17,-201,-9,-.42,-.36,17,kerb);
    for(let level=0;level<58;level++){
      const y=-.41-level*3.32;
      b.box(-.42,y-.27,-9,.08,y,17,cement,'rbtfk');
      b.box(-.44,y-1.29,-9,-.36,y-.3,17,wall,'r');
      for(let bay=0;bay<7;bay++){
        const z=-8.91+bay*3.7;
        b.box(-.427,y-3.21,z,-.39,y-1.35,z+3.36,r()>.13?gl:tar,'r');
        if(level<13)b.box(-.42,y-3.27,z+1.57,-.28,y-1.26,z+1.64,iron);
      }
    }
    for(let i=0;i<8;i++){const z=-8.99+i*3.67;b.box(-.55,-193,z,-.09,-.35,z+.22,kerb);}
  });
}

function apartments(b:Mesher){
  const glass=finish('glass',0x394a4b),frame=finish('steel',0x76817a,{gloss:.4}), splash=finish('tile',0x72817a);
  for(const [name,z0,z1,windows] of [['north',-9,2.14,4],['south',3.86,17,5]] as const){
    b.named('gallery '+name,()=>{
      const cut=name==='north'?-.03:0;
      // A recess behind each jamb keeps the leaves hidden as they slide.
      b.box(-14,-.31,name==='south'?4.13:z0,-5.927,3.5,name==='north'?1.87:z1,wall);
      b.box(-6.135,-.31,name==='south'?3.86:1.865,-5.927,3.5,name==='north'?2.14:4.135,wall);
      b.box(-6.11,.073,z0,-5.904,.912,z1,splash);
      b.box(-6.09,0,z0,-5.86,.131,z1,tar);
      b.box(-6.09,.883,z0,-5.873,.935,z1,cement);
      b.box(-13,3.49,z0,-5.87,3.68,z1,cement);
      const lo=z0+(name==='south'?1.1:.34),hi=z1-(name==='north'?1.17:.34),width=(hi-lo)/windows;
      for(let i=0;i<windows;i++){
        const z=lo+(i+.5)*width;
        const l=z-.383*width,h=z+.383*width;
        b.box(-5.97,.997,l-.078,-5.872,2.56,h+.078,kerb);
        b.box(-5.938,1.05,l,-5.867,2.51,h,black);
        b.box(-5.865,1.075,l+.021,-5.856,2.495,h-.021,glass);
        b.box(-5.97,.957,l-.111,-5.688,1.047,h+.111,wall);
        b.box(-5.96,.947,l-.134,-5.72,.97,h+.134,kerb);
        for(const y of [1.061,2.077,2.473])b.box(-5.889,y,l-.029,-5.817,y+.038,h+.029,frame);
        for(const u of [l,z+cut,h])b.box(-5.876,1.058,u-.023,-5.811,2.49,u+.023,frame);
        b.box(-5.86,1.536,z-.018,-5.767,1.561,z+.114,zinc);
        if(i%3!==0){
          for(let k=1;k<=6;k++){
            const u=l+k*(h-l)/7;
            b.box(-5.752,1.04,u-.008,-5.732,2.098,u+.008,iron);
          }
          for(const y of [1.095,1.34,2.069])b.box(-5.76,y,l-.016,-5.721,y+.022,h+.016,iron);
        } else {
          for(const y of [2.164,2.23,2.296,2.362,2.428])
            b.tilt(-5.821,y,z,.0,.38,()=>b.box(-.03,-.025,l-z,.03,.025,h-z,frame));
        }
      }
    });
  }
  b.named('water pipes',()=>{
    const pipe=finish('steel',0x69766d,{gloss:.4});
    for(const z of [-8.53,-4.1,.89,5.03,9.71,14.56,16.68]){
      b.cyl(-5.738,.001,z,.058,3.52,pipe,12);
      for(const y of [.078,.56,2.19,2.72,3.01]){
        b.cyl(-5.738,y,z,.074,.052,iron,12);
        b.box(-5.956,y+.009,z-.085,-5.73,y+.038,z+.085,rust);
        for(const offset of [-.085,.085])b.tube([[-5.942,y+.025,z+offset],[-5.853,y+.025,z+offset]],.013,zinc,6,true);
      }
    }
    for(const x of [-5.42,-5.308]){
      b.tube([[x,3.01,-8.87],[x,3.01,6.88],[x,2.99,7.32],[x,2.91,7.36],[-5.91,2.91,7.39]],.035,iron,10);
      for(let k=0;k<8;k++){const z=-8.44+k*2.14;b.box(x-.044,2.952,z-.015,x+.044,3.116,z+.024,rust);}
    }
    for(const z of [-7.2,-3.5,6.86,14.81]){
      b.box(-5.963,2.571,z-.287,-5.77,2.848,z+.287,iron);
      b.pad(-5.78,2.587,z-.269,-5.713,2.828,z+.269,.012,frame,.008,3);
      for(let i=0;i<6;i++)b.box(-5.73,2.63+i*.024,z-.225,-5.705,2.638+i*.024,z+.225,black);
      b.tube([[-5.832,2.84,z-.144],[-5.832,2.951,z-.144],[-5.94,2.983,z-.135]],.019,iron);
    }
  });
  // The cut-out in the canopy is visible from the bench. A simple service wall
  // terminates the roof instead of leaving the apartment block open at the top.
  b.named('roofline',()=>{
    b.box(-14,2.72,-9,-5.92,3.501,17,wall);
    b.box(-13,3.49,-9,-5.849,3.683,17,cement);
    b.box(-13,3.68,-9,-5.787,3.74,17,kerb);
    for(const z of [-7,6,13.6]){
      b.box(-8.25,3.68,z-.93,-7.38,4.36,z+.93,cement);
      b.box(-8.28,4.35,z-.974,-7.34,4.43,z+.974,kerb);
      for(let k=0;k<6;k++)b.box(-7.41,3.8+.072*k,z-.82,-7.341,3.85+.072*k,z+.82,iron);
    }
  });
  b.named('aerial',()=>{
    const x=-6.49,z=10.33;
    b.cyl(x,3.7,z,.026,3.9,zinc,10,.017);
    for(let i=0;i<4;i++){
      const h=6.03+.47*i;
      b.tube([[x,h,z-.62+i*.066],[x,h,z+.62-i*.066]],.0095,iron,6);
      b.cyl(x,h-.024,z,.039,.052,rust,6);
    }
    for(const off of [-2.08,2.08])b.tube([[x,5.74,z],[-6.16,3.72,z+off]],.004,rust,4);
  });
}

function elevator(b:Mesher) {
  const brass=finish('mosaic',0xab8e62,{gloss:.53});
  const door=finish('mosaic',0x7e837b,{gloss:.54}),liner=finish('mosaic',0xb2ad96,{gloss:.41});
  const orange=lamp(0xff9f51,.84),warm=lamp(0xffdfaa,.94);
  b.named('lift casing',()=>{
    b.box(-6.28,2.368,2.121,-5.896,3.1,3.879,wall);
    b.box(-6.27,.003,2.112,-5.785,.024,3.888,chrome);
    for(const x of [-6.15,-6.06,-5.975,-5.893])b.box(x,.021,2.117,x+.019,.026,3.883,black);
    for(const side of [-1,1]){
      const z=3+side*.861;
      b.box(-6.11,.0,z-.072,-5.75,2.422,z+.072,iron);
      b.box(-5.767,.027,z-.053,-5.734,2.424,z+.053,zinc);
      b.box(-5.745,.037,z-.019,-5.729,2.357,z+.019,chrome);
    }
    b.box(-6.087,2.316,2.067,-5.732,2.438,3.933,iron);
    b.box(-5.742,2.351,2.072,-5.727,2.422,3.928,zinc);
    b.box(-5.914,2.477,2.755,-5.774,2.721,3.245,zinc);
    b.box(-5.79,2.497,2.774,-5.757,2.704,3.226,black);
    // Amber seven-segment floor number. When seen from +X, screen right is −Z.
    const bar=(y:number,z:number,h:number,w:number)=>b.box(-5.761,y-h*.5,z-w*.5,-5.751,y+h*.5,z+w*.5,orange);
    for(const y of [2.564,2.628]){bar(y,3.078,.058,.012);bar(y,2.907,.058,.012);}
    bar(2.663,2.944,.011,.082);
    b.box(-5.903,1.029,4.087,-5.785,1.39,4.217,iron);
    b.box(-5.789,1.037,4.095,-5.769,1.381,4.209,brass);
    for(const y of [1.129,1.286]){
      b.tube([[-5.779,y,4.152],[-5.757,y,4.152]],.039,black,18,true);
      b.tube([[-5.77,y,4.152],[-5.751,y,4.152]],.031,y>1.2?orange:chrome,18,true);
      b.tube([[-5.752,y,4.152],[-5.75,y,4.152]],.024,door,18,true);
    }
    b.box(-5.92,2.907,2.36,-5.63,3.124,3.64,iron);
    b.box(-5.637,2.919,2.409,-5.595,3.01,3.591,lamp(0xddeee1,.56));
    b.box(-5.775,2.897,2.409,-5.603,2.922,3.591,lamp(0xddeee1,.76));
    for(let i=0;i<8;i++)b.box(-5.657,2.895,2.409+i*.168,-5.585,3.015,2.418+i*.168,iron);
  });
  for(const sign of [-1,1])b.named(sign<0?'lift left':'lift right',()=>{
    const z=3+sign*.4203;
    b.box(-5.991,.024,z-.419,-5.903,2.365,z+.419,door);
    // A dark rubber rebate behind the meeting stile keeps cabin light out when shut.
    if(sign<0)b.box(-5.998,.024,2.982,-5.973,2.365,3.008,black);
    b.box(-5.907,.029,z-sign*.404-.007,-5.897,2.363,z-sign*.404+.007,iron);
    b.box(-5.908,.035,z-.416,-5.898,.142,z+.416,iron);
    b.box(-5.907,.153,z-.415,-5.9,.161,z+.415,zinc);
  });
  b.named('lit car',()=>{
    b.box(-8.127,-.18,1.92,-5.988,.006,4.08,finish('mosaic',0x60584e));
    b.box(-8.108,.0,1.92,-8.048,2.43,4.08,liner);
    b.box(-8.115,2.41,1.92,-5.982,2.61,4.08,iron);
    b.box(-7.844,2.4,2.105,-6.181,2.417,3.895,warm);
    for(let k=0;k<7;k++){
      const z=1.944+k*.35;
      b.box(-8.053,.11,z-.008,-8.025,2.419,z+.008,brass);
      b.box(-7.92,2.388,z-.01,-6.122,2.412,z+.01,iron);
    }
    for(const z of [1.937,4.063]){
      b.box(-8.09,.005,z-.024,-5.959,2.419,z+.024,liner);
      b.box(-8.037,.017,z-.043,-6,.124,z+.043,brass);
      for(const x of [-7.61,-7.12,-6.63,-6.14])b.box(x-.008,.08,z-.031,x+.008,2.404,z+.031,brass);
    }
    b.box(-8.055,.019,1.955,-8.016,.125,4.045,brass);
    // Recessed bakelite call buttons on a brass strip just inside the car.
    b.box(-6.58,.895,1.952,-6.31,1.75,1.986,brass);
    for(let i=0;i<8;i++)for(const x of [-6.506,-6.386]){
      const y=1.011+i*.09;
      b.tube([[x,y,1.977],[x,y,1.999]],.032,black,10,true);
      b.tube([[x,y,1.996],[x,y,2.003]],.021,i===7&&x< -6.5?orange:chrome,10,true);
    }
    b.tube([[-6.21,.884,1.965],[-6.21,.884,2.05],[-7.91,.884,2.05],[-7.945,.884,2.102],[-7.945,.884,3.898],[-7.91,.884,3.95],[-6.21,.884,3.95],[-6.21,.884,4.035]],.024,brass,12);
  });
}

function waiting(b:Mesher) {
  const slat=(c:number)=>finish('bark',c,{gloss:.42});
  b.named('teak seat',()=>{
    const boards=[0x865b3e,0x795338,0x6b4634,0x6f4733,0x7d573b,0x714a30];
    for(let k=0;k<6;k++){
      const x=-2.77+k*.096;
      b.pad(x-.044,.405,10.36,x+.044,.455,12.64,.011,slat(boards[k]),.005,3);
      for(const z of [10.603,12.397])b.cyl(x,.453,z,.006,.0045,iron,8);
    }
    for(let k=0;k<4;k++){
      const x=-2.781-k*.02,y=.559+k*.105;
      b.tilt(x,y,11.5,0,.185,()=>b.pad(-.024,-.048,-1.14,.024,.048,1.14,.01,slat(boards[5-k]),.005,3));
      for(const z of [10.603,12.397])b.tube([[x+.021,y,z],[x+.027,y,z]],.006,iron,8,true);
    }
    for(const z of [10.603,12.397]){
      b.tube([[-2.877,.945,z],[-2.797,.449,z],[-2.776,.39,z],[-2.784,.08,z],[-2.828,.019,z]],.024,iron,10,true);
      b.tube([[-2.793,.38,z],[-2.397,.38,z],[-2.344,.342,z],[-2.307,.035,z]],.026,iron,10);
      b.tube([[-2.815,.653,z],[-2.368,.653,z],[-2.326,.65,z],[-2.314,.612,z],[-2.333,.356,z]],.017,iron,10);
      b.pad(-2.81,.659,z-.039,-2.33,.689,z+.039,.026,slat(0x78513a),.009,3);
      for(const x of [-2.792,-2.308]){
        b.pad(x-.081,.003,z-.047,x+.073,.027,z+.047,.018,iron,.005,3);
        for(const off of [-.052,.048])b.cyl(x+off,.025,z,.011,.011,rust,6);
      }
    }
    b.tube([[-2.784,.154,10.598],[-2.784,.154,12.406]],.018,iron,8);
  });
  b.named('transistor',()=>{
    const amber=lamp(0xffb354,.81),ivory=finish('lacquer',0xdfcb9c),bakelite=finish('lacquer',0x4c3027);
    const face=finish('mosaic',0xbf9865,{gloss:.2});
    b.at(-2.49,.455,12.136,.117,()=>{
      for(const x of [-.052,.052])for(const z of [-.147,.147])b.cyl(x,0,z,.016,.016,black,8);
      b.pad(-.078,.014,-.194,.076,.267,.194,.017,bakelite,.009,5);
      b.pad(.058,.022,-.185,.083,.26,.185,.009,ivory,.005,4);
      b.box(.079,.031,-.176,.087,.184,.176,face);
      b.box(.086,.043,-.166,.089,.174,.165,finish('rib',0x6b5943));
      for(let k=0;k<23;k++)b.box(.088,.043,-.163+k*.0146,.091,.174,-.161+k*.0146,face);
      b.box(.081,.194,-.175,.091,.25,.175,black);
      for(let k=0;k<48;k++){
        const z=-.085+k*.00532;
        b.box(.089,.213,z,.092,.213+(k%5===0?.024:.012),z+.0011,ivory);
      }
      b.box(.091,.202,.07,.093,.243,.073,amber);
      b.box(.091,.201,-.091,.093,.203,.166,face);
      for(const z of [-.149,-.108]){
        b.tube([[.09,.221,z],[.105,.221,z]],.018,chrome,16,true);
        b.tube([[.105,.221,z],[.107,.221,z]],.014,ivory,16,true);
      }
      for(const z of [-.158,.158])b.box(-.021,.26,z-.013,.022,.279,z+.013,chrome);
      b.tube([[0,.267,-.16],[0,.315,-.16],[0,.329,-.149],[0,.329,.149],[0,.315,.16],[0,.267,.16]],.009,black,8);
      b.tube([[-.049,.26,.13],[-.063,.53,.201],[-.075,.748,.262]],[.005,.003,.0016],chrome,8,true);
      b.sphere(-.075,.748,.262,.005,chrome,8);
    });
  });
}

export function createTideTerrace(scene:THREE.Scene,phone:boolean) {
  const b=new Mesher(), light=terraceLight(phone), root=new THREE.Group();
  root.name='17 · high water gallery';
  structure(b,phone); tower(b); apartments(b); elevator(b); waiting(b);
  const lifts:{mesh:THREE.Mesh;direction:number}[]=[];
  const pieces=b.build();
  for(const {zone,geometry} of pieces){
    const mesh=new THREE.Mesh(geometry,light.material);
    mesh.name='tide · '+zone;
    if(zone==='lift left'||zone==='lift right'){
      mesh.position.x=-.085;
      lifts.push({mesh,direction:zone==='lift left'?-1:1});
      mesh.userData.dynamic=true;
    } else mesh.matrixAutoUpdate=false;
    root.add(mesh);
  }
  scene.add(root);
  return {
    update(t:number,open=0,radioOn=false){
      light.time.value=t; light.lift.value=open;light.radio.value=radioOn?1:0;
      for(const leaf of lifts)leaf.mesh.position.z=leaf.direction*open*.858;
    },
    dispose(){
      root.removeFromParent();
      for(const {geometry} of pieces)geometry.dispose();
      light.dispose();
    },
  };
}
