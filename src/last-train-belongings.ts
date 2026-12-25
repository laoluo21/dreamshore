import * as THREE from 'three';
import {CAR,CLOTH,GLOW,Joinery,METAL,PAINT,PRINT,VINYL,WOOD,WOVEN,bakeLight,bayZ,type Block} from './last-train-kit.ts';
import {common,roomChunk,skyChunk,sunChunk,type TrainLight} from './last-train-light.ts';
import {region,type PrintName} from './last-train-prints.ts';

type V=[number,number,number];
const TOP=.761,SEAT=.443,RACK=2.075;
const alloy={color:'#c9c8c0',kind:METAL,gloss:1};
/** Where the tickets lie. Also used by the interaction. */
export const TICKET=new THREE.Vector3(-1.24,TOP,bayZ(3)+.05),CAKE=new THREE.Vector3(1.27,TOP,bayZ(6)),CAT=new THREE.Vector3(-1.10,SEAT+.08,bayZ(9)-.60);

/** The passengers have only just stood up. Everything they were doing is still warm. */
export function createBelongings(scene:THREE.Scene,light:TrainLight,skin:THREE.Material){
  const j=new Joinery(),glass=new Joinery(),shade:number[]=[],blocks:Block[]=[];
  const shadow=(x:number,y:number,z:number,w:number,d:number,a=.55)=>{shade.push(x,y,z,w,d,a);};
  const print=(name:PrintName,gloss=.2,color='#ffffff')=>({color,kind:PRINT,gloss,uv:region(name)});
  const at=(x:number,y:number,z:number,yaw:number,build:()=>void,scale=1,tilt=0)=>{j.within([x,y,z],yaw,()=>{glassFrame(glass,[x,y,z],yaw,scale,tilt,build);},scale,tilt);};
  const flat=(name:PrintName,w:number,d:number,y=.0,yaw=0,gloss=.1)=>j.plane([0,y+.0015,0],w,d,print(name,gloss),[-Math.PI/2,0,yaw]);

  const mug=(x:number,z:number,yaw:number)=>{
    at(x,TOP,z,yaw,()=>{
      j.turn([0,0,0],[[.0001,.002],[.040,.002],[.044,.010],[.044,.088],[.047,.092],[.043,.092],[.040,.086],[.040,.076]],{color:'#f3f1e8',gloss:1},26);
      j.add(new THREE.CylinderGeometry(.0447,.0447,.074,26,1,true,-1.9,3.8),print('mug',1),[0,.049,0]);
      j.turn([0,.0765,0],[[.040,0],[.0001,0]],{color:'#8a4f1d',gloss:1},20);
      j.tube([[.043,.074,0],[.074,.070,0],[.078,.040,0],[.043,.022,0]],.0052,{color:'#24408a',gloss:1},7);
    });shadow(x,TOP,z,.15,.15);
  };
  const flask=(x:number,y:number,z:number)=>{
    at(x,y,z,.4,()=>{
      j.turn([0,0,0],[[.0001,.004],[.064,.004],[.066,.012],[.066,.20],[.064,.225],[.046,.262],[.030,.272]],{color:'#b23b34',gloss:.9},26);
      j.add(new THREE.CylinderGeometry(.0668,.0668,.15,26,1,true),print('tea',.9),[0,.11,0]);
      j.turn([0,.272,0],[[.031,0],[.033,.012],[.030,.050],[.018,.056],[.0001,.057]],alloy,20);
      j.tube([[-.066,.21,0],[-.105,.24,0],[-.092,.31,0],[0,.345,0],[.092,.31,0],[.105,.24,0],[.066,.21,0]],.0045,alloy,6);
      for(const h of [.016,.198])j.add(new THREE.TorusGeometry(.0665,.003,5,30).rotateX(Math.PI/2),alloy,[0,h,0]);
    });shadow(x,y,z,.22,.22);
  };
  const soda=(x:number,z:number,full=.6,flowers=false)=>{
    at(x,TOP,z,.6,()=>{
      glass.turn([0,0,0],[[.0001,.004],[.026,.004],[.029,.012],[.029,.10],[.024,.135],[.0125,.165],[.0115,.20],[.0135,.203],[.0135,.210]],{color:'#cfe6dc'},22);
      if(full>0)j.turn([0,.008,0],[[.0001,0],[.0262,0],[.0262,.14*full],[.0001,.14*full]],{color:flowers?'#9cc4b8':'#f08a24',gloss:.8,glow:flowers?0:.18},18);
      if(!flowers){j.add(new THREE.CylinderGeometry(.0296,.0296,.044,22,1,true),print('soda',.5),[0,.062,0]);j.rod([.004,.02,.002],[.022,.275,.012],.0026,{color:'#e8655c'},7);}
      else for(let i=0;i<6;i++){const a=i*1.13,h=.30+.028*Math.sin(i*4.1),r=.045+.020*Math.sin(i*2.7),p:V=[Math.cos(a)*r,h,Math.sin(a)*r];
        j.tube([[0,.03,0],[Math.cos(a)*.006,.19,Math.sin(a)*.006],p],.0016,{color:'#5f8a4c'},5);
        for(let k=0;k<9;k++){const b=k*6.283/9;j.ball([p[0]+Math.cos(b)*.0145,p[1],p[2]+Math.sin(b)*.0145],[.0095,.0024,.0075],{color:'#f7f4ea',kind:CLOTH},6);}j.ball([p[0],p[1]+.002,p[2]],[.0085,.0055,.0085],{color:'#e9b838'},8);}
    });shadow(x,TOP,z,.10,.10);
  };
  const book=(x:number,y:number,z:number,yaw:number,name:PrintName,w=.15,h=.19)=>{at(x,y,z,yaw,()=>{j.box([0,.006,0],[w-.004,.010,h-.004],{color:'#efe9d8'},.001);flat(name,w,h,.0115);});shadow(x,y,z,w*1.35,h*1.3,.4);};
  const apple=(x:number,y:number,z:number,color='#c23a2f',r=.034)=>{j.ball([x,y+r*.94,z],[r,r*.92,r],{color,gloss:.85},14);j.rod([x,y+r*1.7,z],[x+.004,y+r*2.25,z+.003],.0018,{color:'#5a3b22'},5);shadow(x,y,z,r*3.2,r*3.2,.5);};
  const straw=(x:number,y:number,z:number,tilt=0)=>{at(x,y,z,.5,()=>{const f={color:'#d9b878',kind:WOVEN,gloss:.1};
    j.turn([0,0,0],[[.205,.012],[.19,.004],[.108,.012],[.100,.030],[.094,.082],[.070,.100],[.0001,.104]],f,30);j.add(new THREE.CylinderGeometry(.098,.104,.024,30,1,true),{color:'#b5403a',kind:CLOTH},[0,.034,0]);},1,tilt);shadow(x,y,z,.46,.46,.5);};
  const satchel=(x:number,z:number,yaw:number)=>{at(x,SEAT,z,yaw,()=>{
    j.box([0,.155,0],[.32,.30,.13],{color:'#3f6a94',kind:WOVEN},.04);j.box([0,.215,.067],[.33,.18,.022],{color:'#35597d',kind:WOVEN},.012);
    for(const s of [-1,1]){j.box([s*.085,.16,.082],[.026,.15,.008],{color:'#c8a25a',kind:VINYL},.003);j.box([s*.085,.135,.088],[.032,.028,.006],alloy,.003);}
    j.tube([[-.10,.30,-.03],[-.05,.36,-.03],[.05,.36,-.03],[.10,.30,-.03]],.010,{color:'#c8a25a',kind:VINYL},7);
    j.ball([.13,.10,.10],[.022,.022,.012],{color:'#eac54d',gloss:.7},10);});shadow(x,SEAT,z,.42,.24,.6);};
  const suitcase=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,yaw=0)=>{at(x,y,z,yaw,()=>{
    j.box([0,h/2,0],[w,h,d],{color,kind:VINYL,gloss:.5},.022);
    for(const s of [-1,1]){j.box([s*w*.30,h/2,0],[.030,h+.006,d+.006],{color:'#7a4c2a',kind:VINYL,gloss:.6},.004);for(const e of [-1,1])for(const f of [0,1])j.box([s*(w/2-.018),f*h+(f?-.018:.018),e*(d/2-.018)],[.040,.040,.040],{color:'#c7a565',kind:METAL,gloss:1},.010);}
    j.tube([[-.06,h*.5,d/2+.004],[-.05,h*.5,d/2+.032],[.05,h*.5,d/2+.032],[.06,h*.5,d/2+.004]],.007,{color:'#5d3a22',kind:VINYL},7);
  });blocks.push([x-w/2,y,z-d/2,x+w/2,y+h,z+d/2]);};
  const sack=(x:number,y:number,z:number,w=.5,h=.30,d=.34)=>{at(x,y,z,0,()=>{
    // The red, white and blue bag everybody once owned.
    const n=15;for(let i=0;i<n;i++){const c=['#d8dad4','#c43f3a','#d8dad4','#3f64a8','#d8dad4'][i%5];j.box([-w/2+(i+.5)*w/n,h/2+.004*Math.sin(i*1.9),0],[w/n+.004,h+.010*Math.sin(i*2.3),d+.012*Math.sin(i*1.3)],{color:c,kind:WOVEN,gloss:.3},.004);}
    j.box([0,h+.004,0],[w*.92,.010,.018],{color:'#2f3f5c'},.003);for(const s of [-1,1])j.tube([[-.11,h*.8,s*(d/2+.006)],[-.08,h+.055,s*.05],[.08,h+.055,s*.05],[.11,h*.8,s*(d/2+.006)]],.008,{color:'#31508a',kind:CLOTH},6);
  });blocks.push([x-w/2,y,z-d/2,x+w/2,y+h,z+d/2]);};
  const quilt=(x:number,y:number,z:number)=>{at(x,y,z,0,()=>{
    j.add(new THREE.CylinderGeometry(.155,.155,.56,30,1).rotateX(Math.PI/2),{color:'#ffffff',kind:CLOTH,uv:region('quilt')},[0,.155,0]);
    for(const s of [-.16,.16])j.add(new THREE.TorusGeometry(.157,.008,6,34),{color:'#8a6a3c',kind:WOVEN},[0,.155,s]);});blocks.push([x-.15,y,z-.28,x+.15,y+.31,z+.28]);};
  const ballnet=(x:number,y:number,z:number)=>{j.ball([x,y,z],.118,{color:'#c4622d',gloss:.35},22);for(const [a,b] of [[0,0],[Math.PI/2,0],[0,Math.PI/2]])j.add(new THREE.TorusGeometry(.1185,.0022,4,36),{color:'#2a201b'},[x,y,z],[a,b,0]);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;j.tube([[x+Math.cos(a)*.09,y-.085,z+Math.sin(a)*.09],[x+Math.cos(a+.3)*.125,y,z+Math.sin(a+.3)*.125],[x+Math.cos(a+.1)*.07,y+.115,z+Math.sin(a+.1)*.07],[x,y+.21,z]],.0024,{color:'#4f9a6a',kind:CLOTH},4,false,4);}
    j.tube([[x,y+.21,z],[x*1.02,y+.30,z],[x*1.11,y+.37,z]],.003,{color:'#4f9a6a'},5);};

  // Bay by bay, from the entrance to the open platform.
  mug(1.20,bayZ(0)-.02,2.3);at(1.34,TOP,bayZ(0)+.02,.22,()=>flat('news',.33,.25));shadow(1.34,TOP,bayZ(0)+.02,.38,.30,.25);flask(1.46,TOP,bayZ(0)-.19);
  at(1.12,TOP,bayZ(0)+.19,1.2,()=>{j.box([0,.055,0],[.10,.11,.10],{color:'#2f7f86',gloss:.6},.008);j.plane([0,.055,.0508],.096,.10,print('biscuit',.6));j.plane([-.0508,.055,0],.096,.10,print('biscuit',.6),[0,-Math.PI/2,0]);});shadow(1.12,TOP,bayZ(0)+.19,.17,.17);
  soda(-1.17,bayZ(0)+.03);apple(-1.32,TOP,bayZ(0)-.14);apple(-1.25,TOP,bayZ(0)-.185,'#d9923a');straw(-1.18,SEAT,bayZ(0)-.62);
  // A Walkman, with a tape one was never to record over.
  at(-1.22,TOP,bayZ(1)-.04,.35,()=>{j.box([0,.017,0],[.088,.032,.118],{color:'#3d6fa8',gloss:.8},.007);j.box([.004,.0335,-.004],[.066,.003,.080],{color:'#1d2a38',gloss:1},.002);j.plane([.004,.0355,-.004],.058,.037,print('tape',.6),[-Math.PI/2,0,Math.PI/2]);
    for(let i=0;i<4;i++)j.box([.046,.020,-.036+i*.021],[.006,.013,.015],alloy,.002);
    j.tube([[0,.02,.06],[.02,.006,.12],[.12,.006,.13],[.17,.010,.05],[.15,.014,-.04]],.0021,{color:'#1c1d1f'},5);
    j.tube([[.10,.012,-.06],[.105,.075,-.075],[.15,.095,-.08],[.195,.075,-.085],[.20,.012,-.09]],.0035,alloy,6);for(const x of [.10,.20])j.ball([x,.018,x<.15?-.06:-.09],[.013,.022,.022],{color:'#e58a3c',kind:CLOTH},12);});shadow(-1.22,TOP,bayZ(1)-.04,.16,.18);
  book(-1.40,TOP,bayZ(1)+.14,-.3,'comic',.14,.175);
  soda(1.38,bayZ(1)+.02,.7,true);apple(1.16,TOP,bayZ(1)-.10,'#c23a2f',.032);
  // Holiday homework, two pages short.
  book(1.22,TOP,bayZ(2)+.02,.14,'book');j.rod([1.14,TOP+.018,bayZ(2)-.11],[1.24,TOP+.018,bayZ(2)-.17],.0036,{color:'#d9a531',gloss:.6},6);
  at(1.42,TOP,bayZ(2)-.10,.1,()=>{j.box([0,.012,0],[.07,.024,.19],{color:'#d9716a',gloss:.9},.008);j.ball([0,.025,.03],[.018,.003,.018],{color:'#f4e3b4',gloss:.6},10);});shadow(1.42,TOP,bayZ(2)-.10,.12,.24);
  satchel(1.14,bayZ(2)+.64,Math.PI-.12);
  // Somebody's rabbit, still watching the sea.
  at(-1.20,SEAT,bayZ(2)-.60,-1.92,()=>{const fur={color:'#efe3d6',kind:CLOTH},pink={color:'#dca7a0',kind:CLOTH};
    j.ball([0,.105,0],[.085,.105,.075],fur,18);j.ball([0,.245,.008],[.070,.065,.062],fur,18);
    for(const s of [-1,1]){j.ball([s*.034,.365,-.004],[.021,.080,.013],fur,12);j.ball([s*.034,.365,.007],[.012,.062,.006],pink,10);j.ball([s*.060,.030,.075],[.032,.028,.055],fur,12);j.ball([s*.088,.140,.030],[.022,.052,.022],fur,10);j.ball([s*.026,.256,.065],.0068,{color:'#201814',gloss:1},8);}
    j.ball([0,.236,.071],[.009,.006,.005],{color:'#b5655e'},8);j.box([.045,.188,.045],[.062,.034,.016],{color:'#3f8f9a',kind:CLOTH},.007);j.box([-.045,.188,.045],[.062,.034,.016],{color:'#3f8f9a',kind:CLOTH},.007);j.ball([0,.188,.052],.013,{color:'#3f8f9a',kind:CLOTH},8);});shadow(-1.20,SEAT,bayZ(2)-.60,.27,.26,.7);
  soda(-1.40,bayZ(2)+.13,.2);
  // Tea in a glass, and two card tickets to yesterday.
  at(-1.38,TOP,bayZ(3)-.12,0,()=>{glass.turn([0,0,0],[[.0001,.004],[.030,.004],[.033,.012],[.036,.105],[.034,.105]],{color:'#e2efe6'},22);j.turn([0,.010,0],[[.0001,0],[.0295,0],[.0322,.074],[.0001,.074]],{color:'#b98a34',gloss:.7,glow:.10},18);for(let i=0;i<7;i++)j.ball([.018*Math.cos(i*2.1),.018+.006*(i%3),.018*Math.sin(i*2.1)],[.010,.0025,.004],{color:'#5d7a35'},6);});shadow(-1.38,TOP,bayZ(3)-.12,.12,.12);
at(TICKET.x-.035,TOP,TICKET.z-.05,.95,()=>{j.box([0,.001,0],[.112,.0014,.067],{color:'#c9a274'},.0003);flat('ticket',.112,.067,.0012);});shadow(TICKET.x-.02,TOP,TICKET.z-.02,.17,.17,.35);
  at(1.30,TOP,bayZ(3)+.02,.2,()=>{// enamel lunch box
    j.box([0,.028,0],[.19,.052,.13],{color:'#d9dcd6',kind:METAL,gloss:1},.02);j.box([0,.056,0],[.196,.012,.136],{color:'#e0e3dc',kind:METAL,gloss:1},.006);j.rod([-.05,.066,.02],[.12,.068,-.02],.004,alloy,6);});shadow(1.30,TOP,bayZ(3)+.02,.27,.20);
  // Goldfish bowl. They don't seem to mind the journey.
  at(1.26,TOP,bayZ(4),0,()=>{glass.turn([0,0,0],[[.0001,.004],[.052,.004],[.088,.030],[.108,.078],[.104,.122],[.076,.160],[.080,.168]],{color:'#d8f0ee'},34);
    for(let i=0;i<34;i++){const a=i*2.4,r=.052*Math.sqrt(i/34);j.ball([Math.cos(a)*r,.013+.004*(i%3),Math.sin(a)*r],[.009,.006,.008],{color:['#8fb0b6','#c9bfa8','#6f8e94','#d9d3c3'][i%4],gloss:.5},7);}
    for(let i=0;i<5;i++)j.tube([[-.03+i*.009,.015,-.02],[-.036+i*.013,.055,-.024+i*.006],[-.028+i*.010,.098+.006*i,-.016]],.0024,{color:'#4f8a55'},5);});shadow(1.26,TOP,bayZ(4),.26,.26,.45);
  book(-1.26,TOP,bayZ(4)+.05,-.12,'news',.30,.21);apple(-1.40,TOP,bayZ(4)-.17,'#e0a040');
  // An unfinished game of xiangqi.
  at(-1.29,TOP,bayZ(5),0,()=>{j.box([0,.008,0],[.32,.015,.34],{color:'#c79a5b',kind:WOOD,gloss:.6},.003);
    for(let i=0;i<9;i++)j.box([0,.0160,-.142+i*.0355],[.282,.0006,.0016],{color:'#4b2f1b'},0);for(let i=0;i<9;i++)j.box([-.141+i*.03525,.0160,0],[.0016,.0006,.284],{color:'#4b2f1b'},0);
    [[0,0],[1,0],[3,0],[4,1],[6,0],[8,0],[1,2],[6,3],[4,3],[2,5],[4,5],[5,7],[4,8],[3,8],[8,6],[0,6]].forEach(([a,b],i)=>{j.add(new THREE.CylinderGeometry(.0148,.0155,.012,18),{color:'#e6c78e',kind:WOOD,gloss:.6},[-.141+a*.03525,.022,-.142+b*.0355]);j.add(new THREE.TorusGeometry(.0112,.0009,4,18).rotateX(Math.PI/2),{color:i<8?'#a5302a':'#26241f'},[-.141+a*.03525,.0283,-.142+b*.0355]);j.box([-.141+a*.03525,.0283,-.142+b*.0355],[.009,.0006,.0018],{color:i<8?'#a5302a':'#26241f'},0,[0,i*.9,0]);});});shadow(-1.29,TOP,bayZ(5),.40,.42,.4);
  mug(1.36,bayZ(5)+.12,-.5);apple(1.20,TOP,bayZ(5)-.06,'#dc8a2e');apple(1.25,TOP,bayZ(5)-.12,'#dc8a2e');
  // Birthday cake; nobody has blown out the candles.
  at(1.27,TOP,bayZ(6),0,()=>{j.turn([0,0,0],[[.0001,.003],[.128,.003],[.132,.008],[.128,.010]],{color:'#e7dfcb',gloss:.6},34);j.turn([0,.010,0],[[.098,0],[.100,.004],[.100,.066],[.094,.073],[.0001,.074]],{color:'#fbf3e4',gloss:.35},36);
    for(let i=0;i<14;i++){const a=i*6.283/14;j.ball([Math.cos(a)*.086,.088,Math.sin(a)*.086],[.013,.012,.013],{color:i%2?'#f3b9b7':'#fdf6ea',gloss:.35},9);j.ball([Math.cos(a)*.100,.016,Math.sin(a)*.100],[.013,.011,.013],{color:'#f3b9b7',gloss:.35},8);}
    j.ball([.02,.092,.03],[.014,.015,.014],{color:'#c9302c',gloss:.9},10);j.ball([-.03,.090,.012],[.013,.014,.013],{color:'#c9302c',gloss:.9},10);
    for(let i=0;i<5;i++){const a=i*1.2566+.4,x=Math.cos(a)*.042,z=Math.sin(a)*.042;j.rod([x,.083,z],[x,.135,z],.0032,{color:['#7fb2d6','#f0cb62','#e88f8b','#9fc58b','#c6a2d2'][i],gloss:.4},7);j.rod([x,.135,z],[x,.140,z],.0006,{color:'#2a211c'},4);}});shadow(1.27,TOP,bayZ(6),.32,.32,.5);
  soda(-1.20,bayZ(6)-.05,.9);soda(-1.31,bayZ(6)+.08,.4);satchel(-1.10,bayZ(6)-.64,.1);
  // Transistor radio, humming the tune one hears.
  at(-1.30,TOP,bayZ(7),1.45,()=>{j.box([0,.075,0],[.235,.15,.062],{color:'#7b3f2a',kind:WOOD,gloss:.8},.014);j.box([-.045,.075,.030],[.125,.122,.008],{color:'#d9c79b',kind:WOVEN},.004);j.box([.070,.100,.031],[.076,.040,.006],{color:'#f1e2b4',glow:.22,gloss:1},.003);j.rod([.052,.082,.0345],[.052,.118,.0345],.0009,{color:'#b5332c'},5);
    for(const y of [.028,.056])j.add(new THREE.CylinderGeometry(.013,.014,.014,18).rotateX(Math.PI/2),alloy,[.070,y,.036]);j.rod([.108,.148,-.018],[.215,.385,-.030],.0019,alloy,6);j.tube([[-.09,.148,0],[-.08,.186,0],[.06,.186,0],[.07,.148,0]],.0046,alloy,6);});shadow(-1.30,TOP,bayZ(7),.16,.32,.55);
  at(1.28,TOP,bayZ(7)-.03,0,()=>{for(const [x,y,z] of [[0,0,0],[.062,0,.018],[.018,0,.064],[-.044,0,.040],[.012,.050,.030],[.044,.046,.050]] as V[]){j.ball([x,y+.030,z],[.033,.030,.033],{color:'#e58b2c',gloss:.55},14);j.ball([x,y+.0595,z],[.0042,.0022,.0042],{color:'#4a6b33'},6);}});shadow(1.29,TOP,bayZ(7),.24,.24,.5);
  // Paper aeroplane folded out of a report card.
  at(-1.25,TOP+.012,bayZ(8),2.1,()=>{const f={color:'#f4efe0',kind:CLOTH};const tri=(a:V,b:V,c:V)=>j.patch(1,1,(u,v)=>u+v<.5?a:u>.5&&v<.5?b:c,f);tri([0,.030,.12],[-.075,.040,-.10],[-.006,.034,-.10]);tri([0,.030,.12],[.006,.034,-.10],[.075,.040,-.10]);tri([0,.030,.12],[-.006,.034,-.10],[0,.0,-.095]);tri([0,.030,.12],[0,.0,-.095],[.006,.034,-.10]);});shadow(-1.25,TOP,bayZ(8),.18,.20,.35);
  flask(1.42,TOP,bayZ(8)+.14);book(1.22,TOP,bayZ(8)-.08,.4,'comic',.14,.175);
  straw(1.20,TOP,bayZ(9)+.02,.05);mug(-1.22,bayZ(9)+.08,1.1);

  // Along the racks and by the door.
  suitcase(1.33,RACK,bayZ(0)+.30,.33,.24,.62,'#8a5a38');sack(-1.33,RACK,bayZ(0)-.25,.36,.29,.52);
  quilt(-1.33,RACK,bayZ(1)-.18);suitcase(1.33,RACK,bayZ(1)-.42,.34,.20,.52,'#3f5d58');
  sack(1.33,RACK,bayZ(2)-.35,.36,.30,.50);suitcase(-1.33,RACK,bayZ(3)+.1,.34,.23,.66,'#6b3a34');
  quilt(1.33,RACK,bayZ(4)+.1);suitcase(-1.33,RACK,bayZ(4)-.55,.32,.22,.48,'#a0783f');sack(-1.33,RACK,bayZ(6),.36,.30,.54);suitcase(1.33,RACK,bayZ(6)-.3,.34,.24,.60,'#4b5f7d');
  quilt(-1.33,RACK,bayZ(8));sack(1.33,RACK,bayZ(8)+.2,.36,.28,.50);
  ballnet(1.36,1.64,Z(1));
  suitcase(-1.20,0,5.56,.56,.42,.22,'#7f4e31');suitcase(-1.22,.42,5.56,.46,.17,.24,'#3f5d58');sack(-1.22,0,5.05,.48,.40,.40);quilt(-1.24,.40,5.02);
  at(-1.47,1.47,4.31,0,()=>{},1);
  j.within([-1.44,1.56,4.31],0,()=>{const f={color:'#d9b878',kind:WOVEN,gloss:.1};j.add(new THREE.LatheGeometry([[.205,.012],[.108,.012],[.094,.082],[.0001,.104]].map(([r,y])=>new THREE.Vector2(r,y)),30).rotateZ(-Math.PI/2),f);});
  // On the open platform: a chime, and a flower somebody planted in a biscuit tin.
  at(1.22,0,-16.92,.3,()=>{j.turn([0,0,0],[[.0001,.004],[.092,.004],[.092,.19],[.097,.194],[.092,.198],[.086,.190],[.0001,.168]],{color:'#2f7f86',gloss:.6},24);j.add(new THREE.CylinderGeometry(.0928,.0928,.13,24,1,true),print('biscuit',.5),[0,.10,0]);
    for(let i=0;i<11;i++){const a=i*2.399,r=.05+.075*((i*37%11)/11),h=.30+.17*((i*53%11)/11);const p:V=[Math.cos(a)*r,h,Math.sin(a)*r];j.tube([[Math.cos(a)*.02,.17,Math.sin(a)*.02],[Math.cos(a)*r*.6,h*.72,Math.sin(a)*r*.6],p],.0032,{color:'#4f7d43'},5);
      for(let k=0;k<3;k++)j.ball([p[0]*(.5+k*.2),h*(.55+k*.13),p[2]*(.5+k*.2)],[.034,.006,.024],{color:k%2?'#4b8247':'#5f9650',kind:CLOTH},8);
      for(let k=0;k<5;k++){const b=k*1.2566+i;j.ball([p[0]+Math.cos(b)*.019,p[1]+.008,p[2]+Math.sin(b)*.019],[.019,.009,.019],{color:i%3?'#d9503f':'#ee9c8b',kind:CLOTH},8);}}});shadow(1.22,0,-16.92,.34,.34,.6);

  const mesh=new THREE.Mesh(j.geometry(bakeLight(j,0,blocks)),skin);mesh.name='座位上还没收走的东西';mesh.frustumCulled=false;scene.add(mesh);

  // --- soft contact shadows -------------------------------------------------------------------------
  const contact=contactShadows(shade);
  contact.name='桌面上的接触阴影';contact.frustumCulled=false;contact.renderOrder=10;scene.add(contact);

  // --- bottles, bowl, chime ------------------------------------------------------------------------
  const u=light.uniforms;
  const chime=new THREE.Vector3(.92,2.33,-16.85);
  const clear=new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    vertexShader:'attribute vec3 tint;varying vec3 vP,vN,vT;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;vT=tint;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:common+skyChunk+sunChunk+roomChunk+`varying vec3 vP,vN,vT;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;
      float nv=max(dot(N,V),0.),F=.05+.95*pow(1.-nv,3.6);vec3 R=reflect(-V,N);
      vec3 seen=vP.z<${CAR.DOOR.toFixed(2).replace(/^-/,'0.-')}?skyBase(vec3(R.x,abs(R.y),R.z)):roomSeen(vP,R,.06);
      float s=sunlit(vP);seen+=uLightCol*s*(pow(max(dot(R,uLight),0.),260.)*5.+pow(max(dot(-V,uLight),0.),8.)*.10);
      vec3 body=vT*(uSkyL+uSkyR+uRoom)*.035;gl_FragColor=vec4(seen*F*.9+body,F*.62+.05);}`});
  const vessels=new THREE.Mesh(glass.geometry(),clear);vessels.name='汽水瓶、玻璃杯与鱼缸';vessels.frustumCulled=false;vessels.renderOrder=26;scene.add(vessels);
  const bellGlass=new Joinery();bellGlass.turn([0,-.13,0],[[.046,0],[.060,.022],[.062,.050],[.046,.082],[.014,.096]],{color:'#cfe8f2'},26);
  const bell=new THREE.Group();bell.name='车尾的风铃';bell.position.copy(chime);
  const bowl=new THREE.Mesh(bellGlass.geometry(),clear);bowl.renderOrder=26;bell.add(bowl);
  const slip=new Joinery();slip.rod([0,.20,0],[0,-.17,0],.0012,{color:'#8c4a3c'},4);slip.ball([0,-.095,0],[.008,.012,.008],{color:'#d8c37c',kind:METAL,gloss:1},8);slip.box([0,-.24,0],[.036,.15,.0012],{color:'#f3e9d2',kind:CLOTH},0);slip.box([0,-.24,.0009],[.020,.10,.0004],{color:'#7f9eb3',kind:CLOTH},0);for(let i=0;i<4;i++)slip.ball([.05*Math.cos(i*1.57),-.085,.05*Math.sin(i*1.57)],[.010,.008,.010],{color:'#c9423a',kind:PAINT},7);
  bell.add(new THREE.Mesh(slip.geometry(new Float32Array(slip.count*4).map((_,i)=>[.42,.42,0,.3][i%4])),skin));scene.add(bell);

  // --- goldfish and cat -----------------------------------------------------------------------------
  const koi=(color:string)=>{const f=new Joinery(),c={color,gloss:.8,glow:.06};f.ball([0,0,0],[.0078,.0088,.0185],c,14);f.patch(6,4,(p,q)=>[.0035*Math.sin(p*5)*q,(p-.5)*.030*(.35+q),-.016-.022*q],{...c,kind:CLOTH});f.patch(4,2,(p,q)=>[0,.007+.010*q*(1-p*.6),.008-p*.018],{...c,kind:CLOTH});for(const s of [-1,1])f.ball([s*.0068,.002,.012],.0019,{color:'#1b1512',gloss:1},6);
    const m=new THREE.Mesh(f.geometry(new Float32Array(f.count*4).map((_,i)=>[.16,.26,.05,.34][i%4])),skin);m.name='小金鱼';scene.add(m);return m;};
  const fish=[koi('#e8541c'),koi('#f0a24a')];
  const c=new Joinery(),fur={color:'#e9dcc6',kind:CLOTH},ginger={color:'#c9803e',kind:CLOTH};
  c.ball([0,.075,0],[.165,.082,.125],fur,24);c.ball([.02,.112,-.03],[.115,.052,.085],ginger,18);c.ball([-.125,.085,.085],[.062,.054,.058],fur,18);c.ball([-.128,.112,.078],[.045,.028,.042],ginger,14);
  for(const s of [-1,1]){c.add(new THREE.ConeGeometry(.021,.040,10),ginger,[-.130+s*.032,.142,.072],[.1,0,-s*.2]);c.ball([-.125+s*.022,.087,.139],[.010,.0016,.004],{color:'#5a4030'},6);}
  c.ball([-.125,.074,.142],[.006,.004,.004],{color:'#d08a80'},6);
  c.tube([[.15,.05,.03],[.17,.045,.11],[.08,.04,.155],[-.02,.038,.158],[-.07,.036,.150]],.020,ginger,9);c.ball([-.072,.036,.150],.020,fur,9);
  for(const x of [-.08,-.16])c.ball([x,.024,.150],[.022,.018,.034],fur,9);
  const nap=new THREE.Vector3(-1.10,SEAT,bayZ(9)-.60);
  const cat=new THREE.Mesh(c.geometry(bakeLight(shifted(c,nap))),skin);cat.position.copy(nap);cat.name='睡着的猫';scene.add(cat);

  // --- steam ----------------------------------------------------------------------------------------
  const steam=new THREE.InstancedBufferGeometry(),sheet=new THREE.PlaneGeometry(.12,.26,1,10).translate(0,.13,0);steam.index=sheet.index;steam.setAttribute('position',sheet.getAttribute('position'));steam.setAttribute('uv',sheet.getAttribute('uv'));
  const cups=[[1.20,TOP+.085,bayZ(0)-.02],[-1.38,TOP+.085,bayZ(3)-.12],[1.36,TOP+.085,bayZ(5)+.12],[-1.22,TOP+.085,bayZ(9)+.08]];steam.setAttribute('cup',new THREE.InstancedBufferAttribute(new Float32Array(cups.flat()),3));steam.instanceCount=cups.length;
  const vapour=new THREE.Mesh(steam,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:common+'attribute vec3 cup;varying vec2 vQ;varying vec3 vP;void main(){vQ=uv;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vP=cup+r*(position.x*(.55+uv.y*.8)+.018*uv.y*sin(uTime*1.1+uv.y*5.+cup.z))+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    fragmentShader:common+sunChunk+`varying vec2 vQ;varying vec3 vP;void main(){float n=texture2D(uNoise,vec2(vQ.x*.35+vP.z*.3,vQ.y*.30-uTime*.055)).r*.6+texture2D(uNoise,vec2(vQ.x*.8-vP.z,vQ.y*.55-uTime*.09)).r*.5;
      float x=abs(vQ.x-.5)*2.;float a=smoothstep(.42,.85,n)*smoothstep(1.,.25,x)*smoothstep(0.,.10,vQ.y)*smoothstep(1.,.35,vQ.y);
      gl_FragColor=vec4((uSkyL+uSkyR)*.20+uRoom*.6+uLamp*.12+uLightCol*sunlit(vP)*.22,a*.50);}`}));
  vapour.name='还冒着热气的茶';vapour.frustumCulled=false;vapour.renderOrder=28;scene.add(vapour);
  // The five flames, and the little warmth they leave on the table.
  const wick=new Joinery();for(let i=0;i<5;i++){const a=i*1.2566+.4;wick.ball([Math.cos(a)*.042,.1475,Math.sin(a)*.042],[.0034,.0088,.0034],{color:'#ffc65e',kind:CLOTH,gloss:0,glow:2.6},8);}
  const flames=new THREE.Mesh(wick.geometry(new Float32Array(wick.count*4)),skin);flames.name='生日蜡烛的火苗';flames.position.set(CAKE.x,TOP,CAKE.z);scene.add(flames);
  const warmth={value:1},pool=new THREE.Mesh(new THREE.PlaneGeometry(.78,.60).rotateX(-Math.PI/2),new THREE.ShaderMaterial({uniforms:{warmth,uStars:u.uStars},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec2 vQ;void main(){vQ=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vQ;uniform float warmth,uStars;void main(){float r=length(vQ);gl_FragColor=vec4(vec3(.62,.30,.09)*warmth*(.10+.90*uStars)*pow(max(0.,1.-r),2.),1.);}'}));
  pool.name='蜡烛照亮的桌面';pool.position.set(CAKE.x+.02,TOP+.004,CAKE.z);pool.renderOrder=12;scene.add(pool);
  // The upper ticket can be picked up.
  const card=new Joinery();card.box([0,0,0],[.116,.0657,.0022],{color:'#c9a274',kind:CLOTH,gloss:0},.0004);card.plane([0,0,.0013],.1152,.0648,print('fare',.12));
  const ticket=new THREE.Mesh(card.geometry(new Float32Array(card.count*4).map((_,i)=>[.30,.24,.10,.38][i%4])),skin);ticket.name='今天到昨天的硬板车票';ticket.frustumCulled=false;ticket.renderOrder=1;scene.add(ticket);
  const lying=new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2,0,1.25)),inHand=new THREE.Quaternion(),place=new THREE.Vector3(),turned=new THREE.Quaternion();
  let held=0,holding=false,blown=-Infinity,petted=-Infinity,clock=0;
  return {
    get holding(){return holding;},get lit(){return blown===-Infinity;},
    takeTicket(){holding=!holding;return holding;},
    blow(){blown=clock;},pet(){petted=clock;},
    /** Bring the ticket up in front of the eyes, or lay it back down. */
    present(camera:THREE.PerspectiveCamera,dt:number){
      held+=((holding?1:0)-held)*(1-Math.exp(-5.5*dt));if(!holding&&held<.002)held=0;
      const k=held*held*(3-2*held),narrow=Math.min(1,camera.aspect/1.2);
      inHand.setFromEuler(new THREE.Euler(-.10+.012*Math.sin(clock*1.3),.10*Math.sin(clock*.7),-.035+.01*Math.sin(clock*.9)));
      place.set(.045*narrow,-.062,-.235/narrow).applyQuaternion(camera.quaternion).add(camera.position);turned.copy(camera.quaternion).multiply(inHand);
      ticket.position.set(TICKET.x,TOP+.0052,TICKET.z).lerp(place,k);ticket.position.y+=.10*Math.sin(Math.PI*k);ticket.quaternion.copy(lying).slerp(turned,k);
    },
    update(t:number,speed:number){
    clock=t;if(t<blown||t-blown>75)blown=-Infinity;if(t<petted)petted=-Infinity;
    flames.visible=blown===-Infinity;const flick=.86+.10*Math.sin(t*11.3)*Math.sin(t*7.1)+.05*Math.sin(t*23.);flames.scale.set(1,.99+.012*flick,1);warmth.value=flames.visible?flick:0;
    fish.forEach((f,i)=>{const a=t*(i?-.42:.55)+i*2.6,r=.050+.012*Math.sin(t*.7+i*2);f.position.set(1.26+Math.cos(a)*r,TOP+.082+.022*Math.sin(t*.43+i*2.4),bayZ(4)+Math.sin(a)*r);f.rotation.y=(i?0:Math.PI)-a+.22*Math.sin(t*5+i);});
    const purr=Math.exp(-Math.max(0,t-petted)*.6),breath=Math.sin(t*1.5)+purr*.45*Math.sin(t*42.);cat.scale.set(1+.006*breath,1+.022*breath,1+.010*breath);
    const w=.35+.65*speed/15.5;bell.rotation.set(-.16*w+.09*Math.sin(t*2.3)*w,0,.07*Math.sin(t*1.7+1)*w);
  }};
}
/** Soft dark pools under things: x, y, z, width, depth, strength for each. */
export function contactShadows(spots:number[]){
  const quads=new THREE.InstancedBufferGeometry(),base=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);quads.index=base.index;quads.setAttribute('position',base.getAttribute('position'));quads.setAttribute('uv',base.getAttribute('uv'));
  const spot=new THREE.InstancedInterleavedBuffer(new Float32Array(spots),6);quads.setAttribute('spot',new THREE.InterleavedBufferAttribute(spot,3,0));quads.setAttribute('spread',new THREE.InterleavedBufferAttribute(spot,3,3));quads.instanceCount=spots.length/6;
  const mesh=new THREE.Mesh(quads,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.ZeroFactor,blendDst:THREE.SrcColorFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:'attribute vec3 spot,spread;varying vec2 vQ;varying float vA;void main(){vQ=uv*2.-1.;vA=spread.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(spot+position*vec3(spread.x,1.,spread.y)+vec3(0.,.0022,0.),1.);}',
    fragmentShader:'varying vec2 vQ;varying float vA;void main(){vec2 q=abs(vQ);float r=max(length(vQ),length(max(q-.35,0.))/.65);float a=vA*pow(1.-smoothstep(.12,1.,r),1.4);gl_FragColor=vec4(vec3(1.-a*.86,1.-a*.93,1.-a),1.);}'}));
  mesh.name='接触阴影';mesh.frustumCulled=false;mesh.renderOrder=10;return mesh;
}
const Z=(i:number)=>CAR.Z0-i*CAR.B+.02;
function shifted(j:Joinery,by:THREE.Vector3){const k=new Joinery();k.normal=j.normal;k.position=j.position.map((v,i)=>v+by.getComponent(i%3));return k;}
/** Clear parts share the placement of the opaque ones they belong to. */
function glassFrame(g:Joinery,at:V,yaw:number,scale:number,tilt:number,build:()=>void){g.within(at,yaw,build,scale,tilt);}
