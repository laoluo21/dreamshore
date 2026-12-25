// The 2020 photographs show two different walls. Draw original reliefs, not
// copies of the indistinct portraits or inscriptions in the photograph.
import * as THREE from 'three';

const brush='"STKaiti","Kaiti SC","KaiTi","Noto Serif CJK SC","PingFang SC",serif';
const tau=Math.PI*2;
function surface(c:HTMLCanvasElement,bronze=false){
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:bronze?.69:.88,
    ...(bronze?{bumpMap:map,bumpScale:.031}:{})});
}

// Lettering and narrow columns of classical text on paper under the timber frame.
// The choice of passages, seal and arrangement are interpretive.
export function mottoPanels(){
  const c=document.createElement('canvas');c.width=1536;c.height=512;
  const g=c.getContext('2d')!;
  const passages=['三軍可奪帥也　匹夫不可奪志也','自古皆有死　民無信不立','己欲立而立人　己欲達而達人','樊遲問仁　子曰愛人'];
  for(const [i,title] of [...'志誠仁愛'].entries()){
    g.save();g.translate(i*384,0);
    const paper=g.createLinearGradient(0,0,384,512);
    paper.addColorStop(0,'#d0c7af');paper.addColorStop(.25,'#faf6e8');paper.addColorStop(.9,'#fffdf4');paper.addColorStop(1,'#dcd3be');
    g.fillStyle=paper;g.fillRect(0,0,384,512);
    g.fillStyle='#292120';g.textAlign='center';g.textBaseline='middle';
    g.save();g.transform(1,-.06,-.09,1,19,11);g.font='bold 191px '+brush;
    g.fillText(title,238,182);g.restore();
    g.fillStyle='#625852';g.font='22px '+brush;
    passages[i].split('　').forEach((line,k)=>[...line].forEach((ch,y)=>g.fillText(ch,89-k*32,92+y*31)));
    g.font='20px '+brush;g.fillText('論',58,349);g.fillText('語',58,373);
    g.fillStyle='#a33b29';g.fillRect(46,401,24,35);
    g.fillStyle='#ffe7ce';g.font='14px '+brush;g.fillText('稻',58,411);g.fillText('田',58,426);
    // A pale, hand-drawn spray of bamboo or rice beside the calligraphy.
    for(let k=0;k<3;k++){
      const x=369-k*21,y=299+17*i+k*28;
      g.strokeStyle='#746c5359';g.lineWidth=2.1;g.beginPath();g.moveTo(202,512);
      g.quadraticCurveTo(283,394,x,y);g.stroke();
      for(let j=0;j<6;j++){
        g.fillStyle='#66745948';g.beginPath();g.ellipse(x-j*8+(j%2?9:-13),y+j*9,5,23,j%2?.55:-.78,0,tau);g.fill();
      }
    }
    g.restore();
  }
  return surface(c);
}

// Sketch in height, then light the raised edges. The broad surfaces remain
// matte in the shade and the lettering is legible at a player's eye height.
export function historyRelief(index:number,rand:()=>number){
  const c=document.createElement('canvas');c.width=1024;c.height=400;
  const g=c.getContext('2d')!,W=c.width,H=c.height;
  const grey=(n:number)=>'rgb('+n+','+n+','+n+')';
  function line(points:number[],height:number,width=4,solid=false){
    g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(solid){g.closePath();g.fillStyle=grey(height);g.fill();}
    else{g.lineWidth=width;g.strokeStyle=grey(height);g.stroke();}
  }
  function slab(x:number,y:number,w:number,h:number,n:number){g.fillStyle=grey(n);g.fillRect(x,y,w,h);}
  function oval(x:number,y:number,rx:number,ry:number,angle:number,n:number){
    g.beginPath();g.ellipse(x,y,rx,ry,angle,0,tau);g.fillStyle=grey(n);g.fill();
  }
  g.lineJoin=g.lineCap='round';slab(0,0,W,H,49);
  for(let row=0;row<3;row++){
    const ridge=[-5,408];
    for(let x=-5;x<=1035;x+=5){
      const t=x+256*index+51*row;
      ridge.push(x,121+61*row+33*Math.cos(t/66)+21*Math.sin(t/39)+5*Math.sin(t/12)+3*Math.sin(t/4));
    }
    ridge.push(1035,408);line(ridge,63+row*15,1,true);
    for(let i=0;i<5;i++)line(ridge.slice(2,-2).map((v,k)=>k%2?v+i*7:v),82+row*14-i*4,2);
  }
  function academy(x:number,y:number,scale:number){
    g.save();g.translate(x,y);g.scale(scale,scale);
    for(let k=-1;k<=1;k++){
      const a=k*148,b=k?38:0;
      slab(a-74,b,148,124-b,136);
      for(let j=-2;j<=2;j++){
        slab(a+j*27-9,b+9,18,114-b,77);
        slab(a+j*27-1,b+10,2,114-b,145);
        for(let m=0;m<3;m++)slab(a+j*27-9,b+23+12*m,18,2,151);
      }
      for(let j=0;j<3;j++)slab(a-75,b+63+j*4,150,3,j%2?95:152);
      line([a-93,b+1,a-63,b-5,a-35,b-26,a+35,b-26,a+63,b-5,a+93,b+1,a+70,b+6,a-70,b+6],166,1,true);
      for(let j=-6;j<=6;j++)line([a+j*6,b-24,a+j*11,b+1],116,2);
    }
    for(let j=0;j<5;j++)slab(-240-j*6,124+j*6,480+j*12,4,172-j*6);
    g.restore();
  }
  function book(x:number,y:number,scale:number){
    g.save();g.translate(x,y);g.scale(scale,scale);
    for(const sign of [-1,1]){
      g.scale(sign,1);
      for(let j=4;j>=0;j--){
        const d=j*6;
        line([0,d,43,d-24,84,d-27,153+d*.4,d-21,179+d*.4,d+66,91,d+59,52,d+62,0,d+86],187-j*16,1,true);
        line([0,d+86,52,d+62,91,d+59,179+d*.4,d+66],98,2);
      }
      for(let j=0;j<6;j++)line([21,j*10+1,58,j*10-13,90,j*10-15,141+j*2,j*10-12],136,3);
      g.scale(sign,1);
    }
    g.restore();
  }
  function scholar(x:number,y:number,scale:number,dir:number,hair:number){
    g.save();g.translate(x,y);g.scale(dir*scale,scale);
    // Profiles, collars, sleeves and the seam of a long gown.
    line([-27,54,-25,89,-77,119,-107,232,99,232,69,127,14,89,13,61],143,1,true);
    line([-23,52,-37,17,-30,-16,8,-30,32,-11,34,15,46,33,35,36,29,64,21,71,-8,68],183,1,true);
    oval(-12,-7,44,33,-.37,124);oval(-34,12,21,32,-.15,133);
    if(hair===1)oval(-49,29,20,21,.1,150);
    if(hair===2)line([-52,8,-62,55,-51,94,-29,77,-25,16],121,1,true);
    for(let j=0;j<5;j++)line([-43-j,12+j*5,-44,-7+j*4,-29,-23+j*5,1,-33+j*5,28,-21+j*6],149,2.4);
    oval(-13,24,9,13,-.15,155);oval(-12,24,4,8,-.15,175);
    line([12,12,23,9,31,11],120,4);line([18,19,29,18],116,3);line([25,48,33,47],126,3);
    line([-31,73,0,91,16,76,19,101,2,115,-32,91],190,1,true);
    line([-31,94,15,125,30,213],98,5);
    for(let j=0;j<4;j++)line([13+2*j,139+j*16,22+2*j,138+j*16],177,4);
    for(let j=0;j<6;j++)line([-74+j*11,124+j*5,-69+j*13,162+j*6,-78+j*16,217],157+j*2,3);
    g.restore();
  }
  if(index===0){academy(231,158,.84);academy(927,209,.57);book(617,228,1.17);}
  if(index===1){scholar(134,115,1.12,1,0);scholar(311,146,.99,1,0);academy(752,168,.86);}
  if(index===2){academy(230,188,.76);scholar(756,124,1,-1,0);scholar(917,104,1.16,-1,0);book(455,228,.92);}
  if(index===3){scholar(143,119,1.08,1,1);scholar(323,128,1,1,2);scholar(493,139,.94,1,1);book(760,224,.95);}
  if(index===4){academy(531,123,1.11);book(131,236,.68);book(905,236,.68);}
  for(let i=0;i<8;i++){
    const water=[];
    for(let x=-4;x<1035;x+=5)water.push(x,303+i*11+14*Math.sin((x+index*139)/106+i*.31)+6*Math.cos(x/39+i*.19));
    line(water,119+i*9,6);
  }
  for(let i=0;i<33;i++){
    const x=(i*271+index*51)%1039,y=199+91*Math.sin(i*7.3)**2;
    if(x>91&&x<923)continue;
    line([x-41,397,x-17,y+60,x,y+7],156,3);
    for(let j=0;j<8;j++)oval(x-2*j+(j%2?4:-5),y+6*j,4,9,j%2?.68:-.81,183);
  }
  const title=['稻 田 群 英 谱','朱剑凡　徐特立','周世钊　田汉　周谷城','缪伯英　向警予　杨开慧','百 年 稻 田'][index];
  const tx=[610,711,309,729,513][index],ty=index===0?94:63;
  g.textAlign='center';g.textBaseline='middle';g.fillStyle=grey(225);
  g.font='bold '+[72,49,43,39,58][index]+'px '+brush;g.fillText(title,tx,ty);
  const field=g.getImageData(0,0,W,H),p=field.data;
  const heights=new Uint8Array(p.length/4);
  for(let i=0;i<heights.length;i++)heights[i]=p[i*4];
  for(let i=0;i<heights.length;i++){
    const d=heights[i],x=i%W,y=Math.floor(i/W);
    const dx=(x>2&&x<W-3)?heights[i+2]-heights[i-2]:0;
    const dy=(y>2&&y<H-3)?heights[i+2*W]-heights[i-2*W]:0;
    const light=48+d*.23+Math.max(-37,Math.min(72,(dx*.42+dy*.69)))+5*Math.sin(x*.081+y*.053);
    p[4*i]=light*1.1;p[4*i+1]=light*.884;p[4*i+2]=light*.734;
  }
  g.putImageData(field,0,0);
  for(let n=0;n<15000;n++){
    g.fillStyle=n%2?'#180c0a24':'#d4ae751c';g.fillRect(rand()*W,rand()*H,rand()*6,1+rand()*2);
  }
  return surface(c,true);
}

// Small rotating exhibitions in low, inclined cases in the forecourt. The
// 2014 photo establishes the stands, not the content. Paint a summer art show.
export function forecourtExhibits(){
  const c=document.createElement('canvas');c.width=1536;c.height=768;
  const g=c.getContext('2d')!;
  for(let i=0;i<4;i++){
    g.save();g.translate(i%2*768,Math.floor(i/2)*384);
    g.fillStyle=['#44675d','#395269','#733a2d','#3b655f'][i];g.fillRect(0,0,768,384);
    g.strokeStyle='#d6caaa';g.lineWidth=2;g.strokeRect(9,9,750,366);
    g.fillStyle='#fff2d3';g.font='bold 34px '+brush;g.textAlign='center';
    g.fillText(['树 荫 下','湘 江 晚 照','墨 香 校 园','稻 田 拾 景'][i],384,54);
    for(let j=0;j<4;j++){
      g.save();g.translate(32+179*j,78);g.fillStyle='#eadfbe';g.fillRect(0,0,166,264);
      g.beginPath();g.rect(9,9,148,246);g.clip();
      if(i===2){
        g.fillStyle='#39302b';g.font='42px '+brush;
        [...['书山有路','宁静致远','天道酬勤','厚德载物'][j]].forEach((ch,k)=>g.fillText(ch,101,k*52+65));
        g.fillStyle='#a53726';g.fillRect(33,199,20,27);
      }else{
        const t=j+i*4;
        g.fillStyle=['#a7c7c6','#d9aa78','#d3d9b1','#89a9ad'][t%4];g.fillRect(0,0,166,262);
        g.fillStyle='#f1daac';g.beginPath();g.arc(62+42*Math.sin(t*8),73,24,0,tau);g.fill();
        for(let k=0;k<3;k++){
          g.fillStyle=['#839f91','#53796a','#3b5b54'][k];g.beginPath();g.moveTo(0,244);
          for(let x=0;x<175;x+=3)g.lineTo(x,129+32*k+24*Math.sin(t+x*.034+k)+5*Math.sin(t+x*.17));
          g.lineTo(175,245);g.fill();
        }
        if(i===1){
          g.fillStyle='#c1cab3';g.fillRect(0,179,166,84);
          for(let k=0;k<18;k++){g.fillStyle=k%3?'#8fa79e':'#f4e8bd';g.fillRect(k*53%155,181+(k*17+t*3)%70,12+k,3);}
          g.fillStyle='#4d4b45';g.fillRect(36+j*15,201,54,6);g.fillRect(56+j*15,161,3,40);
        }else if(i===3){
          g.fillStyle='#eae1c7';g.fillRect(0,122,160,135);
          for(let k=0;k<4;k++)for(let m=0;m<5;m++){
            g.fillStyle=(m+j)%4===0?'#628aa3':'#465952';g.fillRect(3+33*m,128+k*32,23,23);
          }
        }
        if(i!==1)for(let k=0;k<34;k++){
          g.fillStyle=['#456031','#739154','#527644','#a1ad57'][k%4];g.beginPath();
          g.arc(28+35*Math.sin(k*8.21+t),145+46*Math.sin(k*2.77+t),12+6*Math.sin(k),0,tau);g.fill();
        }
      }
      g.restore();
    }
    g.restore();
  }
  return surface(c);
}
