export const districts = [
  {id:'south',name:'灯花南里',park:'荷塘曲桥园',shop:'万家福百货超市',ink:'#8a4940'},
  {id:'central',name:'槐荫里',park:'月台音乐园',shop:'丰登供销超市',ink:'#6c6850'},
  {id:'west',name:'水杉西里',park:'棋廊公园',shop:'大丰仓储超市',ink:'#52715e'},
  {id:'north',name:'梧桐学府',park:'星星儿童公园',shop:'团圆食品大卖场',ink:'#87683d'},
  {id:'east',name:'银杏东里',park:'晨光健身园',shop:'海星量贩广场',ink:'#466c7c'},
] as const;
export type DistrictId=typeof districts[number]['id'];
export type PlaceKind='住宅'|'超市'|'邻里设施'|'公园'|'外围住宅';
export type StreetAddress={name:string;district:DistrictId;kind:PlaceKind;x:number;z:number};
export function districtAt(x:number,z:number):DistrictId{
  if(x< -76)return 'west';
  if(x>112 || (x>=90 && z< -40 && z>=-101))return 'east';
  if(z< -118 || (z< -68 && x>=-29))return 'north';
  if((z>12 && (x<34 || z>=46.8)) || x< -29)return 'south';
  return 'central';
}

export type DirectoryPlace=StreetAddress & {w:number;d:number};
export function drawDistrictMap(canvas:HTMLCanvasElement,places:DirectoryPlace[],here:{x:number;z:number},selected?:DistrictId){
  const c=canvas.getContext('2d');if(!c)return;
  const scale=canvas.width/446,px=(x:number)=>(x+229)*scale,py=(z:number)=>(z+204)*scale;
  c.fillStyle='#f4efdf';c.fillRect(0,0,canvas.width,canvas.height);
  // Subtle blueprint frame and street-grid lines anchor the five county neighbourhoods.
  c.strokeStyle='#cfc4a8';c.lineWidth=2.5*scale;
  c.strokeRect(5*scale,5*scale,canvas.width-10*scale,canvas.height-10*scale);
  const xs=[-210,-79,-76,-29,34,90,112,117,198],zs=[-182,-118,-101,-68,-40,12,15,46.8,89];
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2;
    if(z>15 && (x< -79||x>117))continue;
    const district=districts.find(d=>d.id===districtAt(x,z))!;
    c.fillStyle=district.ink;c.globalAlpha=selected && selected!==district.id ? .06:.16;
    c.fillRect(px(xs[i-1]),py(zs[j-1]),(xs[i]-xs[i-1])*scale,(zs[j]-zs[j-1])*scale);
  }
  // Highlight the primary cross-avenues so visitors can orient from the central crossroads.
  c.globalAlpha=.85;c.strokeStyle='#ffffff';c.lineWidth=5.2*scale;
  c.beginPath();
  c.moveTo(px(0),py(5));c.lineTo(px(0),py(-79));
  c.moveTo(px(-198),py(-25));c.lineTo(px(153),py(-25));
  c.moveTo(px(-198),py(-64));c.lineTo(px(153),py(-64));
  c.moveTo(px(-198),py(-143));c.lineTo(px(153),py(-143));
  c.moveTo(px(-72),py(46.8));c.lineTo(px(110),py(46.8));
  c.stroke();
  c.strokeStyle='#c9be9e';c.lineWidth=1.1*scale;c.stroke();
  for(const p of places){
    const district=districts.find(d=>d.id===p.district)!;
    c.globalAlpha=selected && selected!==p.district ? .34:1;
    c.fillStyle=p.kind==='外围住宅'?'#9a9b88':p.kind==='公园'?'#6d965a':p.kind==='超市'?'#b54c3c':district.ink;
    c.fillRect(px(p.x-p.w/2),py(p.z-p.d/2),p.w*scale,p.d*scale);
  }
  c.globalAlpha=1;c.textAlign='center';c.textBaseline='middle';
  c.font='bold '+(13.5*scale)+'px "PingFang SC", "Songti SC", sans-serif';
  for(const district of districts){
    const park=places.find(p=>p.name===district.park);if(!park)continue;
    const x=px(park.x),y=py(park.z)-7*scale;
    c.lineWidth=3.2*scale;c.strokeStyle='#f7f2e2';c.strokeText(district.name,x,y);
    c.fillStyle='#2a3b36';c.fillText(district.name,x,y);
  }
  const x=px(here.x),y=py(here.z);
  c.fillStyle='#fff6d4';c.beginPath();c.arc(x,y,4.6*scale,0,Math.PI*2);c.fill();
  c.fillStyle='#b83228';c.beginPath();c.arc(x,y,2.7*scale,0,Math.PI*2);c.fill();
  c.textAlign='left';c.fillStyle='#2e4c44';c.font='bold '+(9.5*scale)+'px "PingFang SC", sans-serif';
  c.fillText('北 ↑　槐荫大街 · 人民大道',10*scale,14*scale);
}
