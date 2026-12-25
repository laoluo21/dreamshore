/** Metre-scale parcels behind the existing waterfront. No random runtime layout. */
export const INLAND_DISTRICTS = [
  {name:'西山书院',color:0xb4a38f,style:'campus'},
  {name:'红砖工坊',color:0xb58b7e,style:'workshop'},
  {name:'林荫庭院',color:0xc0b4a0,style:'courtyard'},
  {name:'中央商务花园',color:0x8fa8b2,style:'office'},
  {name:'东城花园住宅',color:0xc5a999,style:'terrace'},
  {name:'东湖文体社区',color:0xa9b7aa,style:'garden'},
] as const;
export type InlandParcel = {x:number;z:number;column:number;row:number;district:number;park:boolean;landmark:boolean};
export type InlandBuilding = {x:number;z:number;width:number;depth:number;height:number;district:number;variant:number};
export function inlandLayout() {
  const parcels:InlandParcel[]=[], buildings:InlandBuilding[]=[];
  for(let column=0;column<34;column++)for(let row=0;row<12;row++){
    const x=-1782+column*108,z=-570-row*108;
    // Existing central belt, hillside villas, and the observatory keep their own grounds.
    if(row<2&&Math.abs(x)<690)continue;
    if(row<2&&Math.abs(x+1460)<220)continue;
    const district=Math.min(5,Math.floor(column/6));
    const park=(column+row*3)%11===0 || Math.abs(x+54)<1;
    const landmark=row===4 && column===[2,8,14,20,26,32][district];
    parcels.push({x,z,column,row,district,park,landmark});
    if(park||landmark)continue;
    const style=INLAND_DISTRICTS[district].style;
    for(let i=0;i<4;i++){
      const variant=(column*13+row*7+i*3)%9;
      const low= x>-180 && x<100;
      const height=low?10+variant:style==='office'?32+variant*5:style==='workshop'?12+variant*1.5:style==='campus'?15+variant*2:22+variant*3;
      const bx=x+(i%2?24:-24),bz=z+(i<2?24:-24);
      // Keep a low wedge of workshop roofs behind the west beacon as seen from the balcony.
      const distanceFromBeaconRay=Math.abs(bx-(bz+8)*770/360);
      const heightLimit=12+Math.max(0,distanceFromBeaconRay-38)*.48;
      buildings.push({x:bx,z:bz,width:style==='workshop'?35:25+variant%3*3,depth:style==='campus'?34:25+variant%4*2,height:Math.min(height,heightLimit)*(row>8?1-(row-8)*.14:1),district,variant});
    }
  }
  return {parcels,buildings};
}
