import * as THREE from 'three';
import {STATIONS} from './last-train-journey.ts';

/** Everything lettered by hand: enamel plates, labels, notebooks, station boards. One shared sheet. */
const S=2048;
const sheet={
  board0:[0,0,768,384],board1:[768,0,768,384],board2:[0,384,768,384],board3:[768,384,768,384],
  route:[0,768,1024,192],times:[1536,0,512,640],clock:[1536,640,384,384],car:[1024,768,256,192],
  notice:[0,960,512,96],smoke:[512,960,256,96],quilt:[1280,768,256,256],rest:[0,1056,384,256],
  book:[384,1056,256,320],comic:[640,1056,256,320],news:[896,1056,512,384],mug:[1408,1056,512,192],
  soda:[1408,1248,256,192],tape:[1664,1248,256,160],calendar:[0,1312,320,448],tea:[320,1376,256,256],
  black:[896,1440,640,320],post:[1536,1440,256,192],phone:[1792,1408,256,256],biscuit:[576,1376,256,256],
  sheetA:[0,1760,288,288],sheetB:[288,1760,288,288],ticket:[576,1664,320,192],fare:[896,1760,512,288],number:[1536,1632,512,96],
  poster:[1408,1760,288,288],tv:[1696,1760,320,240],
} as const;
export type PrintName=keyof typeof sheet;
export function region(name:PrintName):[number,number,number,number]{
  const [x,y,w,h]=sheet[name],e=1.5;return [(x+e)/S,1-(y+h-e)/S,(w-2*e)/S,(h-2*e)/S];
}
const serif='"Songti SC","STSong","Noto Serif CJK SC",serif',sans='"PingFang SC","Heiti SC","Noto Sans CJK SC",sans-serif',kai='"Kaiti SC","STKaiti","KaiTi","Noto Serif CJK SC",serif';

export function drawPrints(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=S;
  const c=canvas.getContext('2d')!;let seed=1998;
  const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const on=(name:PrintName,draw:(w:number,h:number)=>void)=>{const [x,y,w,h]=sheet[name];c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.translate(x,y);draw(w,h);c.restore();};
  const fill=(color:string,x=0,y=0,w=S,h=S)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const text=(s:string,x:number,y:number,size:number,color:string,font=sans,weight='600',align:CanvasTextAlign='center',max?:number)=>{
    c.font=`${weight} ${size}px ${font}`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';if(max)c.fillText(s,x,y,max);else c.fillText(s,x,y);};
  const frame=(w:number,h:number,inset:number,line:number,color:string)=>{c.strokeStyle=color;c.lineWidth=line;c.strokeRect(inset,inset,w-2*inset,h-2*inset);};
  const dot=(x:number,y:number,r:number,color:string)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,6.284);c.fill();};
  const rust=(w:number,h:number,n:number)=>{for(let i=0;i<n;i++){const e=Math.floor(rnd()*4),x=e<2?rnd()*w:e===2?rnd()*16:w-rnd()*16,y=e>1?rnd()*h:e===0?rnd()*12:h-rnd()*14;c.globalAlpha=.18+rnd()*.5;dot(x,y,1+rnd()*4.6,rnd()<.5?'#7a3f20':'#9a5a2e');}c.globalAlpha=1;};
  const flower=(x:number,y:number,r:number,petal:string,heart:string,n=6)=>{for(let i=0;i<n;i++){const a=i*6.283/n;c.fillStyle=petal;c.beginPath();c.ellipse(x+Math.cos(a)*r*.58,y+Math.sin(a)*r*.58,r*.52,r*.36,a,0,6.284);c.fill();}dot(x,y,r*.27,heart);};

  STATIONS.forEach((s,i)=>on(('board'+i) as PrintName,(w,h)=>{
    const a=STATIONS[(i+3)%4],b=STATIONS[(i+1)%4];
    fill('#f3efdf');fill('#2d6a5c',0,h-122,w,122);fill('#c9a45c',0,h-126,w,5);frame(w,h,10,5,'#2d6a5c');
    text(s.name.split('').join('　'),w/2,104,s.name.length>2?112:126,'#22302e',serif,'700');
    text(s.pinyin,w/2,206,34,'#4b5b57',sans,'500');
    text(a.name,136,h-62,46,'#f5efdc',serif,'600');text(b.name,w-136,h-62,46,'#f5efdc',serif,'600');
    c.strokeStyle='#f5efdc';c.lineWidth=6;c.beginPath();c.moveTo(268,h-61);c.lineTo(w-268,h-61);c.moveTo(w-296,h-79);c.lineTo(w-266,h-61);c.lineTo(w-296,h-43);c.stroke();
    rust(w,h,70);
  }));
  on('route',(w,h)=>{
    fill('#f4f1e6');frame(w,h,9,5,'#b5332c');
    text('今天',176,86,104,'#1f2a3a',serif,'700');text('外婆家',w-216,86,104,'#1f2a3a',serif,'700');
    c.strokeStyle='#b5332c';c.lineWidth=9;c.beginPath();c.moveTo(330,82);c.lineTo(620,82);c.moveTo(584,56);c.lineTo(622,82);c.lineTo(584,108);c.stroke();
    text('经由　昨天　小时候',w/2-36,146,30,'#b5332c',sans,'600');text('普 快　硬 座',w-216,160,24,'#51606a',sans,'500');rust(w,h,60);
  });
  on('times',(w,h)=>{
    fill('#e9e2ca');fill('#2d6a5c',0,0,w,92);text('列 车 时 刻 表',w/2,48,46,'#f5efdc',serif,'700');
    [['站　名','到　点','停　留']].concat([['今　天','16:20','一会儿'],['昨　天','18:46','不停车'],['小时候','22:08','一整夜'],['外婆家','05:24','吃完饭']]).forEach((r,i)=>{
      const y=140+i*88;if(i%2)fill('#ded5b8',14,y-42,w-28,84);
      r.forEach((t,k)=>text(t,[104,264,414][k],y,i?36:26,i?'#2b3533':'#8a5a35',i&&k===1?'Georgia,serif':serif,'600'));});
    text('本次列车不设终点。如遇熟人，请替我问好。',w/2,h-34,20,'#7b6b4d',kai,'500');frame(w,h,6,3,'#2d6a5c');rust(w,h,30);
  });
  on('clock',(w)=>{
    dot(w/2,w/2,w/2,'#f2ead2');dot(w/2,w/2,w/2-9,'#f8f2df');
    for(let i=0;i<60;i++){const a=i*Math.PI/30;c.save();c.translate(w/2,w/2);c.rotate(a);fill('#2d2a26',-(i%5?1.4:4),-(w/2-22),i%5?2.8:8,i%5?9:19);c.restore();}
    for(let i=1;i<=12;i++){const a=i*Math.PI/6;text(String(i),w/2+Math.sin(a)*128,w/2-Math.cos(a)*128,40,'#2d2a26','Georgia,serif','600');}
    text('梦 　 牌',w/2,w/2-52,22,'#a33a2c',serif,'700');text('JOURNEY',w/2,w/2+66,14,'#6b6456','Georgia,serif','500');
  });
  on('car',(w,h)=>{fill('#1f4d47');frame(w,h,8,4,'#e8d9ac');text('13',w/2,82,118,'#f4e6b8','Georgia,serif','700');text('硬 座 车',w/2,160,26,'#f4e6b8',sans);});
  on('notice',(w,h)=>{fill('#c9ccc6');frame(w,h,5,2,'#6e746f');text('请勿将头手伸出窗外　可以伸出耳朵',w/2,h/2,27,'#37423e',sans,'600','center',w-30);});
  on('smoke',(w,h)=>{fill('#a8302a');frame(w,h,5,3,'#f3e4c5');text('请 小 声 做 梦',w/2,h/2,32,'#f7ecd3',sans,'700','center',w-24);});
  on('number',(w,h)=>{for(let i=0;i<4;i++){fill('#e9e6d6',i*128+6,14,116,68);c.strokeStyle='#33504b';c.lineWidth=3;c.strokeRect(i*128+9,17,110,62);text(['靠窗','过道','靠窗','过道'][i],i*128+64,49,31,'#33504b',serif,'700');}void w;void h;});
  on('rest',(w,h)=>{
    fill('#ffffff');c.strokeStyle='#b9c6cf';c.lineWidth=2;for(let i=0;i<w;i+=16){c.beginPath();c.arc(i+8,h-14,8,0,3.1416);c.stroke();dot(i+8,h-22,2,'#a9bac6');}
    c.save();c.translate(w/2,h/2-16);c.strokeStyle=c.fillStyle='#7f9eb3';c.lineWidth=4;
    c.beginPath();c.moveTo(-86,-26);c.quadraticCurveTo(-24,-34,0,4);c.quadraticCurveTo(24,-34,86,-26);c.quadraticCurveTo(36,-14,14,18);c.lineTo(30,46);c.lineTo(0,24);c.lineTo(-30,46);c.lineTo(-14,18);c.quadraticCurveTo(-36,-14,-86,-26);c.fill();c.restore();
  });
  on('book',(w,h)=>{fill('#e7c64c');fill('#f6eccb',26,60,w-52,150);text('暑假作业',w/2,116,50,'#a5362b',serif,'700');text('三 年 级',w/2,172,26,'#3c4f48',sans);
    text('姓名　＿＿＿＿',w/2,250,24,'#59431a',kai);text('（还差最后两页）',w/2,286,19,'#7d6226',kai,'500');});
  on('comic',(w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2f4f93');g.addColorStop(1,'#ef9a78');c.fillStyle=g;c.fillRect(0,0,w,h);dot(w*.62,150,54,'#ffe2a0');fill('#2b3458',0,230,w,90);
    for(let i=0;i<7;i++){fill('#1f2847',i*42-6,204-(i*37%46),34,130);}text('月亮上的',w/2-20,48,38,'#fff3cf',serif,'700');text('游乐场',w/2+16,92,46,'#fff3cf',serif,'700');text('第 7 册',w-52,h-22,20,'#ffd9b8',sans);});
  on('news',(w,h)=>{fill('#d9d2bd');text('夏 日 晚 报',150,42,48,'#2b2a26',serif,'700');text('今日无大事',w-120,42,26,'#8e2f28',serif,'700');fill('#4b473f',18,76,w-36,3);
    for(let k=0;k<4;k++)for(let i=0;i<17;i++){if(k===1&&i<9)continue;fill('#6d685c',22+k*122,96+i*16,104-(i%5===4?rnd()*50:0),4.5);}fill('#8b8576',144,94,228-6,136);dot(256,160,34,'#cfc7b0');text('气象台：明天还是夏天',256,250,20,'#2b2a26',serif,'700');});
  on('mug',(w,h)=>{fill('#f3f1e8');fill('#24408a',0,0,w,14);fill('#24408a',0,h-8,w,8);flower(132,92,46,'#c93f3f','#f2c84c',7);flower(196,122,26,'#dc6c63','#f2c84c');c.fillStyle='#3c7a4f';for(const [x,y,a] of [[78,128,.6],[100,146,1.1],[214,78,-.8]]){c.beginPath();c.ellipse(x,y,28,10,a,0,6.284);c.fill();}
    text('奖',w-150,86,84,'#c0352f',kai,'700');text('三好学生',w-150,150,28,'#c0352f',kai,'700');for(let i=0;i<9;i++){dot(rnd()*w,rnd()<.5?h-6:9,3+rnd()*7,'#2b2f3a');}});
  on('soda',(w,h)=>{fill('#f39a2d');fill('#fff3d3',0,46,w,100);dot(56,96,32,'#f07f1f');dot(48,88,8,'#ffd08a');text('橘子',152,80,46,'#d0531b',serif,'700');text('汽　水',152,124,28,'#386b4b',serif,'700');text('退瓶两角',w/2,h-22,20,'#fff3d3',sans);});
  on('tape',(w,h)=>{fill('#efe6d0');fill('#cf5b45',0,96,w,20);fill('#e5a24a',0,116,w,14);fill('#4b8790',0,130,w,30);text('A　夏天录的歌',w/2,40,27,'#30363a',kai);text('别洗掉！！',w/2,76,20,'#b3402f',kai);});
  on('calendar',(w,h)=>{fill('#f5efdf');const g=c.createLinearGradient(0,0,0,210);g.addColorStop(0,'#5aa7cc');g.addColorStop(1,'#f0dfb2');c.fillStyle=g;c.fillRect(0,0,w,210);c.fillStyle='#fff8e8';for(const [x,y,r] of [[80,120,30],[112,104,38],[150,122,28],[230,86,22],[250,92,16]])dot(x,y,r,'#fff8e8');fill('#3f8f8c',0,168,w,42);
    text('8',72,268,96,'#c2392d','Georgia,serif','700');text('月　大',178,250,30,'#c2392d',serif,'700');text('宜　出远门、想念',200,290,19,'#5a5346',kai);
    for(let i=0;i<31;i++){const x=34+(i+2)%7*42,y=330+Math.floor((i+2)/7)*24;text(String(i+1),x,y,17,(i+2)%7===0?'#c2392d':'#3a3a36','Georgia,serif','600');}c.strokeStyle='#c2392d';c.lineWidth=3;c.beginPath();c.arc(34+(30+2)%7*42,330+Math.floor(32/7)*24,14,0,6.284);c.stroke();void h;});
  on('tea',(w,h)=>{fill('#b23b34');flower(80,96,52,'#e8807a','#f6d56b',8);flower(182,166,44,'#f0a59a','#f6d56b',8);c.fillStyle='#2f6b48';for(let i=0;i<7;i++){c.beginPath();c.ellipse(rnd()*w,rnd()*h,30,10,rnd()*3,0,6.284);c.fill();}});
  on('biscuit',(w,h)=>{fill('#2f7f86');fill('#f4e8c4',18,30,w-36,86);text('动物饼干',w/2,74,46,'#b5402c',serif,'700');for(let i=0;i<6;i++){const x=52+i%3*76,y=160+Math.floor(i/3)*54;dot(x,y,20,'#e2b565');dot(x+17,y-13,10,'#e2b565');dot(x+20,y-15,2.4,'#5a3b1c');}});
  on('black',(w,h)=>{fill('#24463d');frame(w,h,6,12,'#9b7446');c.globalAlpha=.9;text('暑 假 快 乐',w/2,130,86,'#eef0e6',kai,'700');text('八月三十一日　星期二　值日生：你',w/2,232,28,'#e9d58f',kai);flower(92,84,30,'#e7a7a0','#ead98c');flower(w-86,96,26,'#a7cfe0','#ead98c');c.globalAlpha=.07;for(let i=0;i<40;i++)fill('#ffffff',rnd()*w,rnd()*h,60+rnd()*140,8);c.globalAlpha=1;});
  on('post',(w,h)=>{fill('#1f6b46');text('信　箱',w/2,58,54,'#f2dd8a',serif,'700');fill('#0e3322',34,96,w-68,16);text('寄往从前　不收邮费',w/2,152,22,'#f2dd8a',sans);});
  on('phone',(w,h)=>{fill('#3f86a8');text('公用电话',w/2,44,46,'#fff6dc',sans,'700');fill('#24343d',50,78,w-100,156);fill('#b9d1b2',74,92,w-148,34);for(let i=0;i<12;i++)fill('#cfd5d0',80+i%3*36,138+Math.floor(i/3)*23,26,16);});
  on('ticket',(w,h)=>{fill('#c9a274');fill('#e3c79a',5,5,w-10,h-10);text('今天　→　昨天',w/2,64,42,'#3b2a1c',serif,'700');text('硬座　普通快车　全价 2.50 元',w/2,112,19,'#3b2a1c',serif);text('梦里有效　过站不作废',w/2,144,17,'#8a3a26',serif);text('No 001313',62,24,16,'#8a3a26','Georgia,serif','600');dot(w-30,96,13,'#00000055');});
  on('poster',(w,h)=>{fill('#efe3c5');fill('#cf5444',0,h-74,w,74);text('一路平安',w/2,h-37,46,'#fbeecb',serif,'700');dot(w/2,104,64,'#e8a24c');fill('#3e7c78',0,132,w,82);c.fillStyle='#2b4f4d';c.beginPath();c.moveTo(40,164);c.lineTo(w-40,164);c.lineTo(w-54,142);c.lineTo(58,142);c.fill();for(let i=0;i<6;i++)fill('#ffe7a8',70+i*26,147,16,10);});
  on('tv',(w,h)=>{['#d9d7cf','#d2c84a','#4fb9b6','#57a855','#b25aa5','#b8453f','#3f51a5'].forEach((k,i)=>fill(k,i*w/7,0,w/7+1,h*.72));fill('#20222b',0,h*.72,w,h*.28);text('小朋友，该睡觉了',w/2,h*.86,27,'#f2efe4',sans);});
  for(const [name,base,petal,heart] of [['sheetA','#f1efe6','#d88f8a','#e6c76a'],['sheetB','#cfe0e2','#f3eee0','#e1a85e']] as const)on(name,(w,h)=>{fill(base);for(let y=0;y<4;y++)for(let x=0;x<4;x++)flower(x*76+(y%2)*36+18,y*76+34,20+rnd()*8,petal,heart);void w;void h;});
  on('quilt',(w,h)=>{fill('#b8403c');for(let i=0;i<5;i++)flower(40+rnd()*(w-80),40+rnd()*(h-80),46,['#f0b7a7','#f4d9a4','#e58b86'][i%3],'#f3cf62',8);c.fillStyle='#2f6e53';for(let i=0;i<9;i++){c.beginPath();c.ellipse(rnd()*w,rnd()*h,26,9,rnd()*3,0,6.284);c.fill();}});
  on('fare',(w,h)=>{
    fill('#c39a6b');fill('#e6cda3',8,8,w-16,h-16);frame(w,h,17,2,'#a9744a');
    c.globalAlpha=.16;for(let y=26;y<h-20;y+=7){c.strokeStyle='#a4502e';c.lineWidth=1;c.beginPath();for(let x=20;x<w-18;x+=6)c.lineTo(x,y+2.6*Math.sin(x*.07+y));c.stroke();}c.globalAlpha=1;
    text('硬　座　普　通　快　车',w/2,44,19,'#5a3a25',sans);text('今　天',118,104,47,'#33241a',serif,'700');text('昨　天',w-118,104,47,'#33241a',serif,'700');
    c.strokeStyle='#33241a';c.lineWidth=4;c.beginPath();c.moveTo(206,104);c.lineTo(w-212,104);c.moveTo(w-228,93);c.lineTo(w-210,104);c.lineTo(w-228,115);c.stroke();
    text('经由　小时候　外婆家',w/2,152,20,'#8a3a26',kai);text('13 车　靠窗　随便坐',w/2,188,23,'#33241a',serif,'600');
    text('全价 2.50 元　　梦里有效　过站不作废',w/2,224,17,'#5a3a25',serif);text('N\u00ba 001313',78,258,17,'#a33a2c','Georgia,serif','600');text('八月三十一日',w-86,258,16,'#5a3a25',serif);
    dot(w-40,188,14,'#6d5138');c.globalAlpha=.5;c.strokeStyle='#a33a2c';c.lineWidth=3;c.beginPath();c.arc(86,200,31,0,6.284);c.stroke();text('已检',86,201,21,'#a33a2c',serif,'700');c.globalAlpha=1;
  });
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;return map;
}
