import {districtAt,districts,drawDistrictMap,type DirectoryPlace,type DistrictId} from './courtyard-districts.ts';

export function courtyardGuide(){
  const panel=document.querySelector<HTMLDetailsElement>('#street-guide')!;
  const select=panel.querySelector('select')!,canvas=panel.querySelector('canvas')!;
  const list=panel.querySelector('.street-addresses')!,where=panel.querySelector('.street-here')!;
  let places:DirectoryPlace[]=[],lastX=Infinity,lastZ=Infinity,position={x:0,z:0};
  for(const d of districts)select.add(new Option(d.name,d.id));
  function paint(){
    const local=districts.find(d=>d.id===districtAt(position.x,position.z))!;
    where.textContent='你在'+local.name+'　·　红点定位，绿色为公园，砖红为超市';
    drawDistrictMap(canvas,places,position,select.value as DistrictId);
    lastX=position.x;lastZ=position.z;
  }
  function addressList(){
    list.replaceChildren();
    const members=places.filter(p=>p.district===select.value);
    for(const kind of ['公园','超市','邻里设施','住宅','外围住宅']){
      const entries=members.filter(p=>p.kind===kind);if(!entries.length)continue;
      const group=document.createElement(kind==='外围住宅'?'details':'div');
      const title=document.createElement(kind==='外围住宅'?'summary':'strong');
      title.textContent=kind;const text=document.createElement('p');
      text.textContent=entries.map(p=>p.name.replace('家属楼 · ','')+(kind==='外围住宅'?'号楼':'')).join('、');
      group.append(title,text);list.append(group);
    }
    paint();
  }
  panel.addEventListener('toggle',()=>{if(panel.open){select.value=districtAt(position.x,position.z);addressList();}});
  select.addEventListener('change',addressList);
  return {
    enter(items:DirectoryPlace[]|undefined){
      panel.open=false;panel.hidden=!items;places=items??[];list.replaceChildren();
    },
    locate(x:number,z:number){
      position.x=x;position.z=z;
      if(panel.open && panel.offsetWidth && Math.hypot(x-lastX,z-lastZ)>.9)paint();
    }
  };
}
