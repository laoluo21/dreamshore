import * as THREE from 'three';
import { shopWindows } from './after-school-shop-windows.ts';
import { eastCorner, schoolRow, westCorner } from './after-school-frontages.ts';

// The first five are the adjacent shop fronts on the old school street.
// Names farther along the block fill in the less documented stretches.
const shops = [
  ['华融湘江银行', '24小时自助银行', '#e5dbcf', '#a9342a'],
  ['麦华食品店', '饮料　•　副食', '#a83427', '#ffedc5'],
  ['创新文具店', '晨光文具', '#b72621', '#fbebd4'],
  ['博爱文具', '学生用品', '#a82824', '#ffe4be'],
  ['芙蓉兴盛', '便利超市', '#af2e26', '#ffefd7'],
  ['打字复印', '照相　快印', '#397187', '#f6efdb'],
  ['仇氏快餐', '家常小炒', '#a52a1e', '#ffdc79'],
  ['小刘不锈钢', '铝合金门窗', '#527287', '#f5e4c6'],
  ['七杯茶', '茶饮专门店', '#db9a3c', '#5c291b'],
  ['好利来', '蛋糕　面包', '#9c2d2b', '#ffe8cf'],
  ['贵哥卤肉卷', '特色小吃', '#cc8a37', '#68251a'],
  ['砂塘图文', '广告制作', '#2d566e', '#f7e7cb'],
  ['新华书店', '教辅　杂志', '#8d2927', '#ecd2a3'],
  ['大众自助餐', '粉　面　饭', '#a53f2e', '#fbe3ad'],
  ['华联综合商店', '烟酒副食', '#905237', '#f5e8b3'],
  ['金色年华', '照相馆', '#265567', '#fff2da'],
  ['馄饨香', '手工馄饨', '#ad3c24', '#ffda90'],
  ['兰州拉面', '牛肉面馆', '#476349', '#e9dab4'],
  ['修理单车', '补胎　配匙', '#a79a73', '#492c22'],
  ['兴盛批发部', '冷饮　雪糕', '#826554', '#f6e6bf'],
  ['金太阳文具', '体育用品', '#89302e', '#f7e6cb'],
  ['老长沙米粉', '现炒盖码', '#76271c', '#efd28b'],
  ['时代音像', '唱片　磁带', '#265068', '#e6e2c7'],
  ['便民商店', '日用百货', '#685345', '#f5dfa0'],
] as const;

type Rand=()=>number;
type Rect=[number,number,number,number];
type Ink=CanvasRenderingContext2D;
const width=2048,height=2048;
const blockMap=(i:number):Rect=>[i%4*512,Math.floor(i/4)*384,512,384];
const shopMap=(i:number):Rect=>[i%4*512,768+Math.floor(i/4)*256,512,256];
const signMap=(i:number):Rect=>[i%4*512,1280+Math.floor(i/4)*128,512,128];
// Reuse one shop cell for the corner restaurants and side-alley details.
const [u,v]=shopMap(7);
const lightBox:Rect=[u+352,v,92,168];
const sash:Rect=[u,v,222,135],greenDoor:Rect=[u+226,v,122,254];
const notices:Rect=[u,v+139,221,116];
const brick:Rect=[u+446,v,66,256],menu:Rect=[u+352,v+170,92,86];

function neighborhoodSheet(rand:Rand) {
  const c=document.createElement('canvas');c.width=width;c.height=height;
  const g=c.getContext('2d')!;
  const fill=(x:number,y:number,w:number,h:number,col:string)=>{
    g.fillStyle=col;g.fillRect(x,y,w,h);
  };
  function shade(x:number,y:number,w:number,h:number,color:string) {
    const grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,color);grad.addColorStop(1,'#27160600');
    g.fillStyle=grad;g.fillRect(x,y,w,h);
  }
  function run(rect:Rect,draw:(g:Ink)=>void){
    const [x,y,w,h]=rect;
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw(g);g.restore();
  }
  for(let n=0;n<8;n++)run(blockMap(n),()=>{
    const blank=n>=6, modern=n===4||n===5;
    fill(0,0,512,384,['#cdc4ad','#d3c8b2','#b29881','#ad8d75','#afa99d','#acb3b2','#bcaf9b','#998b79'][n]);
    // Small square ceramic tile or faded brick courses on the older blocks.
    if(!modern&&!blank)for(let y=0;y<384;y+=4){
      fill(0,y,512,.56,'#56412f66');
      const pitch=n<2?4:11,off=n>=2?(y%8)*1.3:0;
      for(let x=off;x<512;x+=pitch)fill(x,y,.53,4,'#59443377');
    }
    for(let j=0;j<440;j++) {
      const x=rand()*512,y=rand()*384;
      fill(x,y,rand()*3+1,rand()*26+4,j%2?'#5a453417':'#ede4cc13');
    }
    for(let j=0;j<3;j++){
      const y=j*128;
      fill(0,y,512,4,'#32291c45');fill(0,y+2,512,2,'#ffebc340');
      shade(0,y+4,512,15,'#25181242');
      if(blank){
        shade(0,y,512,24,'#45332030');
        if(n===6)continue;
      }
      for(let k=0;k<3;k++){
        if(blank&&k!==1)continue;
        const wide=!blank&&(k===0||(k===2&&n%2===0));
        const w=blank?41:modern?110:wide?138:91,h=blank?51:modern?81:wide?78:64;
        const x=Math.round((k+.5)*512/3-w/2),t=y+(blank?38:wide?17:27);
        const color=rand()>.7?'#676b62':'#c1bcac';
        fill(x-3,t-3,w+6,h+7,'#403830');
        fill(x-2,t-1,w+4,h+3,color);
        const pane=g.createLinearGradient(x,t,x+w*.11,t+h);
        pane.addColorStop(0,'#253033');pane.addColorStop(.64,['#596369','#617175','#5a6966','#48575f'][Math.floor(rand()*4)]);
        pane.addColorStop(1,'#323c3e');g.fillStyle=pane;g.fillRect(x,t,w,h);
        if(!blank){
          // Drawn curtains, an open casement and a few warm interiors under the slab.
          const curtain=['#84604d','#998e77','#7f8986','#afb0a1'][Math.floor(rand()*4)];
          const end=rand()*w*.53;
          for(let m=0;m<end;m+=2)fill(x+m,t,2,h-2,curtain+(m%6===0?'96':'c4'));
          if(rand()<.22)fill(x+w*.48,t,w*.26,h,'#1b272a');
          if(rand()<.12)fill(x,t,w,h,'#ffcf7730');
        }
        const count=modern?3:wide?5:3;
        for(let m=0;m<=count;m++)fill(x+Math.round(w*m/count),t,2,h,color);
        fill(x,t+h*.22,w,2,color);
        if(!modern&&rand()<.64) {
          for(let m=0;m<w;m+=6)fill(x+m,t,1.2,h,'#acafa9cc');
          for(const dh of [.12,.81])fill(x,t+dh*h,w,1.5,'#b0b1a8ce');
        }
        if(!blank&&!modern&&rand()<.37){
          for(let m=0;m<3;m++)fill(x+6+20*m,t+23,12+rand()*6,20+rand()*15,
            ['#b7b9ad','#796969','#505c75','#a28672'][Math.floor(rand()*4)]);
          fill(x,t+23,w,1,'#544c43');
        }
        shade(x,t,w,18,'#15161688');
        fill(x-4,t+h+2,w+8,4,'#bdb29e');shade(x-4,t+h+6,w+8,16,'#20190d79');
        for(let m=0;m<4;m++)shade(x+w*rand(),t+h+5,rand()*3+1,20+rand()*19,'#3727163d');
        if(!wide&&!blank&&rand()>.4){
          fill(x+w-31,t+h+10,34,23,'#3f35293d');fill(x+w-32,t+h+8,34,20,'#cfcbbd');
          g.fillStyle='#666962';g.beginPath();g.arc(x+w-21,t+h+18,8,0,Math.PI*2);g.fill();
          for(let m=0;m<6;m++)fill(x+w-30,t+h+10+3*m,17,1,'#aaa698');
        }
      }
    }
  });
  for(let n=0;n<8;n++)run(shopMap(n),()=>{
    fill(0,0,512,256,'#242825');
    const bank=n===0,shut=n===6;
    if(shut) {
      fill(0,0,512,256,'#71766e');
      for(let j=0;j<256;j+=8){
        fill(0,j,512,2,'#46473f');fill(0,j+2,512,1,'#99998a');
      }
      fill(0,246,512,10,'#544f43');
    } else if(bank){
      fill(0,0,512,256,'#b1b0a2');fill(0,43,512,29,'#9c3b30');
      for(const x of [48,308]){
        fill(x,70,149,178,'#495454');fill(x+9,81,130,153,'#707979');
        fill(x+28,94,94,52,'#30484d');fill(x+36,100,78,38,'#598591');
        fill(x+14,160,121,11,'#404745');fill(x+43,188,64,9,'#413b30');
      }
    } else {
      const pack=['#ba6b43','#bf9f5d','#acb4a0','#798966','#68818c','#5a6157','#e1c7a4'];
      fill(0,0,512,256,'#23211d');
      for(const x of [0,342]){
        fill(x,34,170,205,'#474135');
        for(let shelf=0;shelf<5;shelf++) {
          const yy=72+shelf*36;
          for(let m=0;m<11;m++) {
            const h=rand()*15+11,xx=x+4+m*15;
            fill(xx,yy-h,12,h,pack[Math.floor(rand()*pack.length)]);
            fill(xx,yy-h*.88,10,h*.24,'#f0d1985e');fill(xx+4,yy-h-3,5,4,'#b6ae98');
          }
          fill(x,yy,170,4,'#ae8e63');shade(x,yy+4,170,11,'#2f180fcc');
        }
      }
      fill(174,22,163,217,'#242420');fill(189,77,138,147,'#34352d');
      for(const u of [31,199,369]){
        fill(u,17,111,4,'#d6cfa8');fill(u,21,111,7,'#d0ab622e');
      }
      if(n%3===2) {
        fill(27,62,107,173,'#bcbaad');fill(35,83,91,142,'#394f55');
        for(let m=0;m<5;m++)fill(35,97+m*25,91,3,'#85a09d');
        fill(29,64,103,18,'#962f22');
      }
    }
    if(!shut) {
      const gl=g.createLinearGradient(0,0,0,256);
      gl.addColorStop(0,'#82a1b15d');gl.addColorStop(.37,'#60838b45');
      gl.addColorStop(.71,'#403d353b');gl.addColorStop(1,'#11141395');
      g.fillStyle=gl;g.fillRect(0,0,512,256);
      for(const x of [0,169,332,506]){
        fill(x,0,6,256,'#aba99d');fill(x+6,0,4,256,'#32302488');
      }
      fill(0,48,512,4,'#9fa396');fill(0,180,512,6,'#942f25c0');
    }
    shade(0,0,512,77,'#1c1412b0');fill(0,249,512,7,'#554d43');
  });
  // Reuse three bays of the same atlas. The food counter, copy counter
  // and school supplies should read differently even before seeing the sign.
  for(const n of [3,4,5])run(shopMap(n),()=>{
    const line=(text:string,x:number,y:number,size:number,col:string,w:number)=>{
      g.fillStyle=col;g.textAlign='center';g.textBaseline='middle';
      g.font='bold '+size+'px "Songti SC",serif';g.fillText(text,x,y,w);
    };
    const pack=['#b34d3a','#e6bc74','#abc1ba','#72918a','#647ea3','#c37a65','#e1d8ba'];
    fill(0,0,512,256,n===3?'#403931':'#363e40');
    fill(0,0,512,35,'#5a5346');
    for(const x of [18,193,359]){
      fill(x,14,125,6,'#eceaca');fill(x,20,125,6,'#edcf8e4a');
    }
    fill(173,48,163,196,'#222621');
    for(const x of [5,341]){
      if(n===3){
        // Books with cloth spines, stacks of exercise pads and cups of pens.
        fill(x,52,164,185,'#5f5141');
        for(let row=0;row<5;row++){
          const y=90+row*35;
          if(row===1||row===4){
            for(let i=0;i<4;i++){
              const a=x+4+i*40;
              for(let j=0;j<6;j++){
                fill(a+(i+j)%3,y-5*j-4,34,4,pack[(i+row+j)%7]);
                fill(a+2,y-5*j-3,31,2,'#d9cfb8');
              }
            }
          }else if(row===3){
            for(let i=0;i<6;i++){
              const a=x+4+i*26;
              for(let j=0;j<7;j++)fill(a+j*3,y-23-(i*3+j*5)%10,2,20,pack[(i+j)%7]);
              fill(a,y-15,21,15,i%2?'#c4b9a2':'#6d9993');
              fill(a-1,y-15,23,2,'#e8e2d0');
            }
          }else for(let j=0;j<18;j++){
            const h=20+(j*13+row)%12,a=x+3+j*8.8;
            fill(a,y-h,8,h,pack[(j*3+row+x)%7]);
            fill(a+1,y-h+3,5,1.6,'#efe5d5');fill(a+1,y-6,6,2,'#654e38');
          }
          fill(x,y,162,4,'#b19b72');shade(x,y+4,164,8,'#26190c96');
        }
        fill(x+20,38,125,21,'#8c302b');line(x<100?'笔 墨 本 册':'绘 图 用 品',x+82,49,14,'#f1e4c8',115);
      }else if(n===4){
        // A lit food counter and metal serving pans behind the plate glass.
        fill(x,50,164,187,'#8e806b');
        for(let i=0;i<4;i++){
          fill(x+5+i*39,55,36,52,'#e2d4b9');fill(x+6+i*39,56,34,8,'#b35439');
          for(let j=0;j<4;j++)fill(x+11+i*39,71+j*8,24,2,'#847261');
        }
        for(let i=0;i<3;i++){
          const y=132+i*29;
          for(let j=0;j<4;j++){
            const u=x+4+40*j;
            fill(u,y-15,38,15,'#b5afa0');fill(u+3,y-14,32,9,['#8a5432','#857440','#b1834d','#756238'][(i+j)%4]);
            for(let k=0;k<10;k++)fill(u+3+k*3,y-12+Math.sin(k*13+j)*2,2,4,k%3?'#e6ba6277':'#64562b');
          }
          fill(x,y,164,4,'#ccc6b7');shade(x,y+4,164,10,'#3f322a7c');
        }
        fill(x,197,164,43,'#724431');line(x<100?'粉　面　饭':'家 常 小 炒',x+82,218,18,'#ead5a8',136);
      }else{
        fill(x,49,164,188,'#938c7f');
        for(let j=0;j<6;j++){
          const a=x+7+51*(j%3),b=53+43*Math.floor(j/3);
          fill(a,b,48,40,'#d7d2bc');fill(a+3,b+3,42,24,pack[(j+x)%7]);
          fill(a+3,b+30,30,2,'#5e534a');fill(a+3,b+35,41,1,'#8e806f');
        }
        fill(x+9,167,142,63,'#b5b5ac');fill(x+17,144,113,29,'#e2dac9');fill(x+22,149,103,11,'#3c4641');
        for(let j=0;j<3;j++)fill(x+28,181+j*14,99,4,'#5d635b');
        fill(x+110,165,35,8,'#51737a');
      }
    }
    const pane=g.createLinearGradient(0,0,0,256);
    pane.addColorStop(0,'#20262c94');pane.addColorStop(.42,'#80a2a637');pane.addColorStop(1,'#181c22ab');
    g.fillStyle=pane;g.fillRect(0,0,512,256);
    for(const x of [2,170,332,507])fill(x,0,5,256,'#9c9c90');
    fill(0,50,512,4,'#c2b79c');fill(0,241,512,15,'#675e50');
    fill(175,170,156,5,'#982b28');fill(293,94,30,40,'#e1d2b5');
    line('推',308,114,21,'#a73526',26);shade(0,0,512,47,'#15181f80');
  });
  run(sash,()=>{
    const paint=g.createLinearGradient(0,0,31,135);
    paint.addColorStop(0,'#263633');paint.addColorStop(.45,'#657579');paint.addColorStop(1,'#323421');
    g.fillStyle=paint;g.fillRect(0,0,222,135);
    for(let k=0;k<79;k++){
      fill(2+k,4,2,125-k%9,['#b6a58a94','#86856da1','#a7a592ad'][Math.floor(k/3)%3]);
      fill(219-k*.47,4,1,125-k%6,k%3?'#b6a58a94':'#755c4e8a');
    }
    for(let j=0;j<6;j++)fill(81+j*13,77+j%3*9,11,54,['#544737','#67614a','#545d62'][j%3]);
    shade(0,0,222,32,'#1d1b19b8');
  });
  run(greenDoor,()=>{
    fill(0,0,122,254,'#435f59');
    for(let k=0;k<14;k++)fill(k*9,0,2,254,'#1a343541');
    for(const x of [5,64]){
      fill(x,8,52,90,'#334347');fill(x,107,52,132,'#698278');
      fill(x+3,110,46,126,'#485b50');
      for(let j=0;j<8;j++)fill(x+3+j*6,9,3,89,j%2?'#88725768':'#53666678');
    }
    for(let k=0;k<220;k++)fill(k*83%122,k*47%254,2+k%4,1+k%6,'#bcad8536');
    shade(0,0,122,65,'#171c1aa0');
  });
  run(notices,()=>{
    fill(0,0,221,116,'#385850');
    g.textBaseline='middle';g.textAlign='center';g.fillStyle='#e3d6b4';g.font='bold 15px "Songti SC",serif';
    g.fillText('居 民 信 息 栏',110,16,150);
    for(let k=0;k<3;k++){
      const x=9+k*69;
      fill(x,30,64,79,k===1?'#dcc3ab':'#e0d3b9');
      g.fillStyle='#984736';g.font='bold 10px "Songti SC",serif';
      g.fillText(['温馨提示','文明楼栋','邻里互助'][k],x+32,42,57);
      for(let j=0;j<7;j++)fill(x+6,53+j*6,49-(j*7+k*17)%14,2,'#74645494');
      fill(x+38,98,19,2,'#8b433f');
    }
  });
  run(brick,()=>{
    fill(0,0,66,256,'#b59e87');
    for(let row=0;row<24;row++)for(let i=-1;i<3;i++){
      const x=i*32+(row%2)*16,y=row*11;
      fill(x,y,31,10,['#955e48','#905b45','#9f6850','#a06345'][(i+row*3+4)%4]);
      fill(x,y+9,31,1,'#48241155');fill(x,y,31,1,'#ecbd962c');
    }
  });
  run(lightBox,()=>{
    fill(0,0,92,168,'#9c2218');
    g.strokeStyle='#df7051';g.lineWidth=1.8;g.strokeRect(4,4,84,160);
    g.fillStyle='#f8ebce';g.beginPath();g.ellipse(46,67,30,38,0,0,Math.PI*2);g.fill();
    g.fillStyle='#302e2c';g.beginPath();g.ellipse(46,67,24,32,0,0,Math.PI*2);g.fill();
    g.fillStyle='#ffefd2';g.beginPath();g.arc(46,72,19,0,Math.PI);g.fill();fill(38,91,16,3,'#ffefd2');
    g.strokeStyle='#ffefd2';g.lineWidth=3;
    for(const x of [40,50]){
      g.beginPath();g.moveTo(x,67);g.bezierCurveTo(x+8,57,x-7,56,x+1,46);g.stroke();
    }
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffdb82';
    g.font='bold 19px "Kaiti SC",serif';g.fillText('仇氏快餐',46,130,74);
  });
  run(menu,()=>{
    fill(0,0,92,86,'#e4d6b2');fill(0,0,92,22,'#9a3426');
    g.fillStyle='#fff4cc';g.font='bold 14px "Songti SC",serif';g.textAlign='center';
    g.fillText('今 日 供 应',46,16,77);g.fillStyle='#5b3929';g.font='12px "Songti SC",serif';
    for(const [i,line] of ['辣椒炒肉','小炒黄牛肉','西红柿炒蛋'].entries())g.fillText(line,46,38+i*17,77);
  });
  shops.forEach(([title,extra,paper,ink],i)=>run(signMap(i),()=>{
    fill(0,0,512,128,paper);
    const sized=i===0||i%3===2;
    if(sized)fill(0,0,117,128,i===0?'#ac3932':'#f2d9a3');
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=ink;
    const family=' "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
    g.font=i===6?'bold 87px "Kaiti SC","STKaiti",serif':'bold '+(sized?59:68)+'px'+family;
    if(i===6){g.shadowColor='#55251c';g.shadowOffsetY=4;g.shadowBlur=3;}
    g.fillText(title,sized?315:256,sized?68:54,sized?351:461);
    g.fillStyle=sized?(i===0?'#f9ede0':'#903322'):ink;
    g.font='bold '+(sized?21:18)+'px'+family;
    g.fillText(extra,sized?59:256,sized?77:104,sized?108:400);
    if(sized) {
      g.font='bold 25px'+family;
      g.fillText(i===0?'24H':i===2?'M&G':'●',58,41,90);
    }
    for(let j=0;j<320;j++)fill(rand()*512,rand()*128,rand()*1.6,rand()*3+1,'#39231626');
    shade(0,0,512,24,'#20120559');fill(0,123,512,5,'#1a0e0942');
  }));
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

/** Textured elevations carry the small distant windows. Real slabs, awnings,
 * jambs and AC units provide parallax on the three walkable street fronts. */
export function buildNeighborhood(parent:THREE.Group):void{
  let seed=168621;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const group=new THREE.Group();group.name='砂子塘路 · 沿街商铺与远处屋顶';parent.add(group);
  const sheet=neighborhoodSheet(rand),windows=shopWindows(group);
  const panels={position:[] as number[],uv:[] as number[],color:[] as number[],index:[] as number[]};
  function card(patch:Rect,x:number,y:number,z:number,w:number,h:number,yaw:number,tint='#ffffff') {
    const [u,v,du,dv]=patch,co=Math.cos(yaw),si=Math.sin(yaw),c=new THREE.Color(tint);
    const offset=panels.position.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      panels.position.push(x+(a-.5)*w*co,y+(b-.5)*h,z-(a-.5)*w*si);
      panels.uv.push((u+1.8+(du-3.6)*a)/width,1-(v+1.8+(dv-3.6)*(1-b))/height);
      panels.color.push(c.r,c.g,c.b);
    }
    panels.index.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  const pieces:{m:THREE.Matrix4,c:THREE.Color}[]=[];
  const pivot=new THREE.Object3D();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col:string,tilt=0) {
    pivot.position.set(x,y,z);pivot.scale.set(w,h,d);pivot.rotation.set(tilt,0,0);pivot.updateMatrix();
    pieces.push({m:pivot.matrix.clone(),c:new THREE.Color(col)});
  }
  // Local coordinates run from the corner along the shop wall. On the street
  // the first bay is a pair of doors. The returns along the lane are windows.
  function cornerShop(x:number,z:number,base:number,span:number,normal:-1|0|1,buffet:boolean){
    const side=normal!==0,along=buffet?-1:1;
    const yaw=side?normal*Math.PI/2:Math.PI;
    const trim=buffet?'#b5b19a':'#7e6752',frame=buffet?'#807865':'#534739';
    function slab(a:number,y:number,out:number,w:number,h:number,d:number,col:string){
      box(x+(side?normal*out:a*along),base+y,z+(side?a:-out),side?d:w,h,side?w:d,col);
    }
    function face(patch:Rect,a:number,y:number,out:number,w:number,h:number,tint?:string){
      card(patch,x+(side?normal*out:a*along),base+y,z+(side?a:-out),w,h,yaw,tint);
    }
    const split=side?span*.5:1.73;
    for(const a of [0,split,span-.13]){
      // The front and side share a single masonry pier at the street corner.
      if(!side||a!==0||buffet)slab(a,1.31,.018,.292,2.62,.325,buffet?'#bdb498':'#8a5743');
      if(!buffet)face(brick,a,1.31,side&&a===0?.15:.184,.292,2.62);
      slab(a,.074,.035,.311,.148,.343,'#696253');
    }
    for(const [lo,hi] of [[.145,split-.145],[split+.145,span-.275]]){
      const a=(lo+hi)/2,w=hi-lo,door=!side&&lo<split;
      const sill=door?.065:.444,h=2.58-sill;
      slab(a,sill/2,.057,w,sill,.184,frame);
      if(!door&&!buffet){
        const courses=Math.ceil(w/.31),strip=w/courses;
        for(let k=0;k<courses;k++)face([brick[0],brick[1],66,45],lo+strip*(k+.5),sill/2,.153,strip,sill);
      }
      slab(a,sill,.092,w,.058,.174,trim);
      windows.glass(x+(side?normal*.087:a*along),base+sill+h*.5,z+(side?a:-.087),w,h,yaw);
      for(const j of [lo,a,hi])slab(j,sill+h*.5,.115,.044,h,.075,frame);
      for(const y of [2.15,2.58])slab(a,y,.119,w,.048,.089,trim);
      if(door){
        for(const s of [-1,1])slab(a+s*.08,1.17,.181,.028,.54,.047,'#d0ba87');
        slab(a,.98,.155,w,.046,.008,'#983e2b');
      }else if(hi>split&&!buffet){
        slab(a+.12,1.28,.158,.435,.413,.028,frame);
        face(menu,a+.12,1.28,.176,.401,.376);
      }
    }
    const depth=side?.19:.53;
    slab(span/2,3.115,depth/2,span,.984,depth,buffet?'#8c3428':'#86291c');
    slab(span/2,2.618,depth*.5,span+.015,.102,depth+.038,'#d4c6a5');
    const start=side||buffet?0:.83;
    face(signMap(buffet?13:6),(span+start)/2,3.11,depth+.005,span-start-.036,.901);
    if(!side&&!buffet){
      // Projecting enamel light box and a short rain hood over the entrance.
      slab(.415,3.51,.616,.864,1.61,.366,'#87251b');
      face(lightBox,.415,3.51,.805,.833,1.583);
      slab(.89,2.551,.454,2.035,.118,.964,'#b5a790');
      slab(.89,2.493,.862,2.035,.047,.154,'#e2d5b5');
    }
  }
  // Recessed residential doors, opening lights and letter boxes occupy the
  // short stretch between the restaurant returns and the courtyard walls.
  function laneHouse(sign:number){
    const east=sign>0,near=east?25.93:25.74,far=east?32.5:32.7;
    const len=far-near,centre=(near+far)/2,yaw=-sign*Math.PI/2;
    const door=east?27.77:30.85,windowZ=east?30.81:28.16;
    const place=(out:number,y:number,z:number,d:number,h:number,w:number,col:string)=>
      box(sign*(4-out),y,z,d,h,w,col);
    const panel=(r:Rect,out:number,y:number,z:number,w:number,h:number,tint?:string)=>
      card(r,sign*(4-out),y,z,w,h,yaw,tint);
    const coat=blockMap(6);
    panel(coat,.009,2,centre,len,4,east?'#d9bda8':'#ede6ce');
    place(.018,.304,centre,.049,.608,len,east?'#796858':'#746c61');
    place(.026,.619,centre,.059,.072,len,'#97846d');
    place(.034,3.74,centre,.097,.106,len,'#968773');
    for(const z of [near+.14,far-.11]){
      place(.054,1.89,z,.105,3.78,.196,'#9d917c');
      place(.062,.321,z,.139,.64,.216,'#75695b');
    }
    const frame=east?'#88826d':'#b7af99';
    place(.039,1.19,door,.094,2.38,1.47,'#5d5241');
    panel(greenDoor,.091,1.184,door,1.333,2.297,east?'#b5ae8e':'#e6ebda');
    for(const offset of [-.68,0,.68])place(.102,1.213,door+offset,.043,2.342,.047,'#7b856e');
    for(const y of [.13,1.38,2.328])place(.105,y,door,.05,.053,1.376,'#778974');
    for(let j=-5;j<=5;j++)place(.125,1.85,door+j*.116,.026,.952,.024,'#777267');
    place(.141,.997,door+.103,.044,.217,.033,'#c2b593');
    place(.135,.073,door,.26,.146,1.536,'#948a77');
    place(.36,2.492,door,.816,.087,1.89,east?'#587f77':'#815c50');
    place(.76,2.443,door,.044,.116,1.893,'#655542');
    for(let i=-7;i<=7;i++)place(.38,2.538,door+.12*i,.797,.028,.026,'#a1937d');
    place(.20,2.39,door,.197,.092,.374,'#ddd0a4');
    place(.039,1.58,windowZ,.082,1.60,2.09,'#756656');
    panel(sash,.085,1.604,windowZ,1.986,1.482,east?'#b6cbd1':'#eae1b5');
    for(const j of [-1,0,1])place(.097,1.60,windowZ+j*.97,.054,1.49,.069,frame);
    for(const h of [.88,1.97,2.32])place(.099,h,windowZ,.064,.053,2.08,frame);
    for(let j=-8;j<=8;j++)place(.171,1.593,windowZ+j*.121,.018,1.54,.017,'#75756e');
    for(const y of [.843,1.217,2.29])place(.17,y,windowZ,.029,.03,2.074,'#78746b');
    place(.11,.815,windowZ,.228,.078,2.17,'#958b77');
    place(.106,2.397,windowZ,.214,.082,2.2,'#ab987b');
    // Six metal mailboxes. Two still have folded papers in the slot.
    for(let k=0;k<6;k++){
      const z=29.184+(k%2)*.294,y=1.54-Math.floor(k/2)*.227;
      if(!east&&k%2===0)continue;
      place(.119,y,z,.185,.218,.279,east?'#517268':'#737c78');
      place(.213,y+.044,z,.011,.029,.21,'#393b2f');
      place(.214,y-.046,z+.044,.012,.041,.093,'#c4b798');
      if(k===2||k===5)place(.221,y+.079,z,.016,.076,.154,'#d4c6a7');
    }
    const z=east?30.51:28.69;
    place(.24,3.071,z,.45,.512,.911,'#b8ac95');
    place(.469,3.071,z-.14,.017,.421,.495,'#5a5f58');
    for(let j=-4;j<=4;j++)place(.487,3.07+j*.045,z-.14,.021,.019,.488,'#aaa695');
    for(const k of [-1,1])place(.283,2.763,z+k*.336,.53,.056,.069,'#775642');
    place(.47,3.194,z+.27,.016,.053,.19,'#5f7c84');
    const board=east?34.24:37.68;
    place(.11,1.62,board,.159,.961,1.782,'#715f4b');
    panel(notices,.197,1.622,board,1.705,.873);
    place(.192,2.121,board,.365,.052,1.947,'#776e5e');
  }
  laneHouse(1);laneHouse(-1);
  const colors=['#baaa91','#c0b39d','#a9917b','#96806c','#b9b4a5','#a8adaa'];
  function block(x:number,z:number,w:number,d:number,floors:number,finish:number,
                 facing=1,merchants?:number[],base=0) {
    const near=!!merchants;
    const ground=near?base+3.66:0,dy=finish>=4?3.03:2.87;
    const high=ground+floors*dy,body=colors[finish];
    // Cut shop-sized rooms into the street wall, leaving the upper floors
    // and the solid rear of the block intact. Glazing is still a boundary.
    const recessed=merchants?.some(id=>[1,2,3,6,13].includes(id));
    if(recessed&&merchants){
      const front=z+facing*d*.5,span=w/merchants.length;
      const top=base+2.61;
      box(x,(high+top)/2,z,w,high-top,d,body);
      box(x,(base-.32)*.5,z,w,base+.32,d,'#8e8171');
      merchants.forEach((id,i)=>{
        const cut=id===6?4.23:id===13?4.04:[1,2,3].includes(id)?3.52:0;
        box(x-w*.5+(i+.5)*span,base+1.305,front-facing*(d+cut)*.5,span,2.61,d-cut,body);
      });
    }else box(x,high/2-.16,z,w,high+.32,d,body);
    box(x,high+.06,z,w+.29,.22,d+.26,'#837d71');
    box(x+w*.21,high+.85,z-.6,Math.min(4.13,w*.4),1.53,Math.min(d*.65,4.4),body);
    if(near||rand()<.56)box(x+w*.21,high+1.63,z-.6,Math.min(4.34,w*.43),.13,Math.min(d*.68,4.6),'#726b5c');
    const nx=Math.max(1,Math.round(w/10.6)),layers=Math.ceil(floors/3);
    for(const sign of [-1,1]) {
      const front=z+sign*(d/2+.013),yaw=sign===1?0:Math.PI;
      for(let j=0;j<layers;j++){
        const count=Math.min(3,floors-j*3),y=ground+(3*j+count/2)*dy;
        for(let i=0;i<nx;i++){
          const patch=blockMap(finish-(finish%2)+((i+j+finish)%2));
          patch[3]=128*count;
          card(patch,x-w/2+(i+.5)*w/nx,y,front,w/nx,dy*count,yaw,
            i%4===1?'#f8f3e9':i%4===2?'#efeee9':'#ffffff');
        }
        const side=blockMap(near&&finish<3?6:7);
        side[3]=128*count;
        card(side,x+sign*(w*.5+.013),y,z,d,dy*count,sign*Math.PI/2);
      }
      if(near){
        const end=x+sign*(w*.5+.013);
        const corner=sign<0?merchants[0]===6:merchants.at(-1)===13;
        if(!corner)card(blockMap(7),end,(ground+base)/2,z,d,ground-base,sign*Math.PI/2);
        if(base>0)box(end,base/2,z,.043,base,d,'#837c6d');
        if(!corner)box(end+sign*.025,base+1.31,z,.063,.18,d,'#736d61');
        for(const zz of [corner?z-d/2+4.56:z-d*.367,z+d*.37]){
          box(end+sign*.054,high*.5,zz,.1,high,.096,'#887d6e');
          for(let j=1;j<floors;j++)box(end+sign*.054,ground+j*dy,zz,.135,.062,.135,'#564f49');
        }
      }
    }
    if(!merchants)return;
    const front=z+facing*d*.5,yaw=facing===1?0:Math.PI;
    if(merchants[0]===6||merchants.at(-1)===13){
      // Give the two party walls different silhouettes above the turn:
      // a glazed stairwell by the restaurant, small barred windows opposite.
      const east=merchants[0]===6,sign=east?-1:1,end=x+sign*w/2;
      const side=(y:number,z:number,h:number,d:number,out:number,depth:number,color:string)=>
        box(end+sign*out,y,z,depth,h,d,color);
      const zz=front+(east?2.12:2.8);
      for(let j=0;j<floors;j++){
        const y=ground+j*dy;
        if(east){
          side(y+dy/2,zz,dy,2.94,.049,.065,j%3===1?'#557479':'#527174');
          for(let k=-2;k<=2;k++)side(y+dy/2,zz+k*.72,dy,.046,.11,.094,'#b2ab9c');
          for(const h of [.04,1.08,2.32])side(y+h,zz,.052,2.94,.114,.08,'#9e998c');
          side(y+.09,z,.145,d,.043,.068,'#894e3d');
        }else{
          side(y+1.53,zz,1.34,1.74,.046,.056,'#465456');
          for(const k of [-1,0,1])side(y+1.53,zz+k*.833,1.39,.045,.101,.073,'#c6c2b6');
          for(const h of [.85,1.89,2.21])side(y+h,zz,.055,1.74,.106,.067,'#c6c2b6');
          for(let k=-5;k<=5;k++)side(y+1.54,zz+k*.16,1.31,.018,.173,.018,'#797871');
          side(y+.81,zz,.092,1.95,.142,.29,'#ada591');
        }
      }
    }
    for(let j=0;j<floors;j++){
      const y=ground+j*dy;
      box(x,y+.035,front+.09*facing,w+.02,.106,.24,'#938673');
      for(let b=0;b<nx*3;b++){
        const pitch=w/(nx*3),xx=x-w*.5+(b+.5)*pitch;
        const bay=b%3===0;
        const sill=y+(bay?.74:.83),winW=pitch*(bay?.85:.61);
        box(xx,sill,front+.17*facing,winW,.087,.40,'#b2a68f');
        if(bay||rand()<.25) {
          box(xx,sill+1.83,front+.19*facing,winW+.13,.071,.49,'#98907c');
          for(const s of [-1,1])box(xx+s*(winW/2-.025),sill+.91,front+.078*facing,.052,1.79,.17,'#b1a490');
        }
        if(rand()<.22) {
          const ax=xx+pitch*.17;
          box(ax,y+.364,front+facing*.219,.77,.46,.41,'#c4bdaa');
          box(ax-.128,y+.364,front+facing*.425,.39,.374,.015,'#686963');
          for(let k=0;k<6;k++)box(ax-.128,y+.224+k*.055,front+facing*.442,.39,.014,.019,'#aaa79b');
        }
      }
    }
    const shopW=w/merchants.length;
    merchants.forEach((id,i)=>{
      const xx=x-w/2+(i+.5)*shopW;
      if(id===6||id===13){
        const buffet=id===13,cornerX=xx+(buffet?1:-1)*shopW/2;
        cornerShop(cornerX,front,base,shopW,0,buffet);
        cornerShop(cornerX,front,base,buffet?4.04:4.23,buffet?1:-1,buffet);
        windows.fit(id,xx,front,base,shopW);
        return;
      }
      const closed=id===18||id===7;
      const display=id===0?0:closed?6:[2,3,12,20,22].includes(id)?3:
        [10,13,16,17,21].includes(id)?4:[5,11,15].includes(id)?5:id%2?2:1;
      const signH=.81+(id%3)*.085;
      if([1,2,3].includes(id))windows.fit(id,xx,front,base,shopW);
      else card(shopMap(display),xx,base+1.33,front+.022*facing,shopW-.13,2.66,yaw);
      box(xx,base+2.64+signH/2,front+.205*facing,shopW-.028,signH+.076,.46,'#625245');
      card(signMap(id),xx,base+2.64+signH/2,front+.44*facing,shopW-.07,signH,yaw);
      box(xx,base+2.637,front+.23*facing,shopW-.03,.038,.52,'#ded3be');
      for(const s of [-1,1])box(xx+s*(shopW/2-.055),base+1.30,front+.063*facing,.106,2.62,.181,'#ada492');
      box(xx,base+.043,front+.135*facing,shopW-.06,.086,.34,'#8c8372');
      if(!closed){
        for(const s of [-1,1])box(xx+s*.159*shopW,base+1.32,front+.073*facing,.038,2.57,.1,'#777973');
        box(xx,base+2.123,front+.076*facing,shopW-.18,.042,.083,'#a9aba0');
        box(xx+.153*shopW,base+1.20,front+.144*facing,.026,.46,.051,'#c8beac');
      }
      if(id===0){
        // The two old cash machines sit behind separate projecting surrounds.
        for(const offset of [-1.265,1.265]){
          const mx=xx+offset;
          for(const k of [-1,1])box(mx+k*.69,base+.98,front+.115,.068,1.91,.226,'#a6a8a4');
          box(mx,base+1.94,front+.145,1.46,.074,.307,'#c7c3b8');
          box(mx,base+.94,front+.125,1.19,.052,.224,'#787d7a');
        }
      }
      if(id!==0&&id%3!==1){
        const shade=['#91604b','#ad4839','#5f776d','#926046'][id%4];
        box(xx,base+2.424,front+.514*facing,shopW-.205,.059,1.08,shade,.28*facing);
        box(xx,base+2.20,front+1.02*facing,shopW-.205,.18,.042,shade);
        for(const s of [-1,1])box(xx+s*(shopW/2-.16),base+2.38,front+.51*facing,.038,.036,1.05,'#746554',.28*facing);
      }
    });
  }
  // Keep the centre line open on the south side, looking into the return lane.
  block(29,-5.7,30,11.4,5,0,1,[0,1,2,3,4,5],schoolRow.height);
  block(-36.75,27.70,22.5,12,4,2,-1,[9,18,7,17,14]);
  block(-14.53,27.2,21.06,11,5,1,-1,[11,8,15,13],westCorner.height);
  block(14.10,27.1,20.20,10.8,5,3,-1,[6,16,20,19],eastCorner.height);
  block(36.44,28.6,23.12,13.8,4,0,-1,[21,10,22,23,12]);

  // Keep the mouth of the west lane clear. Rows on the far side of the
  // running track follow the apartment blocks north of the school.
  const northFlats=[
    [-11,-190,55,15,6,1],[46,-188,33,17,6,2],[89,-188,37,14,5,0]
  ];
  for(const [x,z,w,d,floors,finish] of [
    [-55,-6.6,30,12.8,5,3],[-96,-7.5,27,14,6,2],[-125,-8.5,27,15.8,7,4],
    [59,-7,28,13,5,3],[91,-10,32,19,6,2],[126,-9,34,16,5,1],
    [-87,-34,25,20,5,1],[-78,-69,33,16,5,3],[-77,-102,50,14,6,4],[-81,-140,65,13,7,2],
    [-81,-190,50,14,7,2],...northFlats,
    [129,-194,20,28,5,3],[172,-197,40,12,4,1],[217,-180,29,41,5,3],
    [61,-51,28,12,5,1],[83,-76,31,14,5,2],[125,-101,42,15,6,0],
    [135,-75,45,15,5,3],[130,-51,47,11,6,1],[177,-110,31,12,5,0],
    [213,-132,24,21,6,1],[79,-34,48,10,6,2],
  ])block(x,z,w,d,floors,finish);
  // Above the treetops on the track side, the older flats have enclosed
  // balconies. Reuse crops of the barred sashes on the same elevation atlas.
  // The structures project only above the ground floor, clear of the lane.
  for(const [x,z,w,d,floors,finish] of northFlats){
    const front=z+d/2,bays=Math.round(w/10.6),bay=w/bays,dy=2.87;
    for(let i=0;i<bays;i++){
      const offset=x-w/2+i*bay,xx=offset+bay/6;
      const depth=.78+.095*((i+finish)%3),wide=bay*.304,face=front+depth;
      const tile=finish===2?'#ae8873':finish===1?'#bdb8aa':'#c5bfb0';
      const pipe=offset+bay*.337;
      box(pipe,floors*dy/2,front+.091,.097,floors*dy,.102,'#8d9189');
      for(let level=1;level<floors;level++){
        const id=i*7+level+finish*3,y=level*dy;
        const [u,v]=blockMap(id%4);
        box(xx,y+dy/2,front+depth/2,wide,dy,depth,tile);
        box(xx,y+.055,front+depth/2,wide+.18,.144,depth+.23,'#8c8379');
        card([u+13,v+128*(id%3)+14,145,86],xx,y+1.78,face+.014,wide-.11,1.79,0,
          ['#d5e9f8','#e7f3f6','#f8e8dc','#eff8ff'][id%4]);
        for(const s of [-1,1])card([u+14,v+128*(id%3)+16,49,80],
          xx+s*(wide/2+.012),y+1.78,front+depth/2,depth-.04,1.72,s*Math.PI/2,'#d6e7ee');
        box(xx,y+.862,face+.034,wide+.089,.078,.137,'#b8b9ab');
        if(level===floors-1||id%4===0)
          box(xx,y+dy-.087,front+depth*.54,wide+.29,.077,depth+.55,id%3?'#627773':'#947064',.082);
        if(id%3!==1){
          const ac=offset+bay*.594;
          box(ac,y+.444,front+.25,.846,.538,.429,'#c9c8bc');
          box(ac-.101,y+.444,front+.47,.481,.404,.023,'#757970');
          for(let k=-2;k<=2;k++)box(ac-.101,y+.444+k*.074,front+.489,.5,.026,.02,'#a5aca5');
        }
      }
    }
  }
  for(const sign of [-1,1]){
    let south=49.1;
    for(let i=0;i<4;i++){
      const w=17+rand()*5;
      block(sign*(south+w/2),28.15+rand(),w,11.8,4+Math.floor(rand()*3),(i+2)%4,-1);
      south+=w+1.32;
    }
    block(sign*143,11,17,25,8,4);
    for(let i=0;i<4;i++)block(sign*(146+rand()*22+Math.max(0,sign)*96),-176+i*46,21,15,10+Math.floor(rand()*8),4+i%2);
  }
  for(let i=0;i<9;i++)block(-80+i*32,-223-rand()*11,25,15,6+Math.floor(rand()*7),i%6);
  for(let i=0;i<6;i++){
    const depth=56+rand()*13,floors=6+Math.floor(rand()*5);
    if(i===2)block(-10.64,61.94,21,14,5,2);
    else if(i===3)block(19.84,63.5,21,14,6,1);
    else block(-62+i*25,depth,22,14,floors,(i+3)%6);
  }
  block(4.55,81.16,34,11,5,2);
  windows.finish();
  const shell=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({roughness:.87}),pieces.length);
  pieces.forEach(({m,c},i)=>{shell.setMatrixAt(i,m);shell.setColorAt(i,c);});
  shell.castShadow=shell.receiveShadow=true;shell.computeBoundingSphere();group.add(shell);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(panels.position,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(panels.uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(panels.color,3));
  geo.setIndex(panels.index);geo.computeVertexNormals();
  const faces=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map:sheet,vertexColors:true,roughness:.73}));
  faces.receiveShadow=true;group.add(faces);
}
