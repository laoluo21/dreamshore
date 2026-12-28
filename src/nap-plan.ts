/**
 * 午安镇 · where everything stands. Pure data and arithmetic: no three.js, no DOM.
 *
 * 午安路 runs along x and has no end. The town repeats every PERIOD metres, the player is
 * quietly carried back by the same distance, and every function here wraps x by itself.
 * North (−z) is the sunlit side, south (+z) the shady one. Units are metres.
 */
export const PERIOD=208,HALF=PERIOD/2;
export const wrapX=(x:number)=>((x+HALF)%PERIOD+PERIOD)%PERIOD-HALF;
/** Copy of a repeating position that is nearest to `near`. */
export const nearestX=(x:number,near:number)=>x+Math.round((near-x)/PERIOD)*PERIOD;

/** Towards the sun at 14:17. Shadows fall north and a little east. */
export const SUN=(()=>{const v=[-.30,.85,.43],l=Math.hypot(...v);return v.map(q=>q/l) as [number,number,number];})();
export const KERB=.16;
export const STREET={south:0,southKerb:-5.4,northKerb:-19.6,north:-25,middle:-12.5} as const;
/** The way in: a covered passage through the ground floor of the southern flats. */
export const PASSAGE={x0:-1.6,x1:1.6,z0:0,z1:6.4,height:3.1} as const;
export const RETURN_DOOR={x:0,z:6.08} as const;
/** The camera shop, the cold-drink shop and the repair shop are open; their owners are asleep. */
export const SHOPS={
  photo:{x0:-14.2,x1:-6.8,z0:-31.4,z1:-25,floor:.30,height:3.5,door:[-9.4,-7.6]},
  cold:{x0:-6.2,x1:2.0,z0:-30.6,z1:-25,floor:.22,height:3.3,door:[-3.1,.9]},
  repair:{x0:6.8,x1:16.7,z0:-31.6,z1:-25,floor:.26,height:3.4,door:[11.2,14.2]},
} as const;
export const MARKET={x0:38.4,x1:53.6,z0:1.2,z1:35,floor:.16,mouth:[43.2,48.8]} as const;
export const POOL={x0:10,x1:47,z0:-64,z1:-34.5,deck:.30,water:{x0:15.5,x1:41.5,z0:-57.5,z1:-43},surface:.16,shallow:-.95,deep:-1.75} as const;
export const COURT={x0:-87,x1:-66.5,z0:-56,z1:-38,floor:.05} as const;
export const LANES=[
  {id:'fan',name:'蒲扇巷',x0:-83,x1:-79,z0:-56,z1:-25},
  {id:'pool',name:'泳池巷',x0:17,x1:21.5,z0:-34.5,z1:-25},
  {id:'mat',name:'凉席巷',x0:-40,x1:-36,z0:0,z1:24},
] as const;
export const CROSS={x0:68,x1:80,z0:-52,z1:27} as const;
export const BRIDGE={x0:-50.6,x1:-47.4,y:5.2,z0:-22,z1:-3,stairN:{x0:-47.4,x1:-37.6,z0:-22,z1:-20.1},stairS:{x0:-60.4,x1:-50.6,z0:-4.9,z1:-3}} as const;

export type Side='n'|'s';
export type Skin='strip'|'mosaic'|'square'|'plaster'|'pebble'|'concrete'|'brick';
export type Front='shut'|'half'|'glass'|'open'|'none';
export interface Bay{sign?:string;width:number;front:Front;goods?:string;awning?:number;blade?:string;note?:string;scale?:number;door?:'wood'|'glass'|'iron'}
export interface Lot{
  id:string;side:Side;x0:number;x1:number;floors:number;depth:number;skin:Skin;tint:number;band:number;glass:number;frame:number;
  bays:Bay[];cages:number;balcony?:boolean;fins?:boolean;curtain?:boolean;setback?:number;height?:number;special?:'mall'|'palace'|'hotel'|'bank'|'cold'|'entry'|'market';seed:number;
}
const lot=(id:string,side:Side,x0:number,x1:number,floors:number,skin:Skin,tint:number,band:number,bays:Bay[],o:Partial<Lot>={}):Lot=>({id,side,x0,x1,floors,skin,tint,band,bays,depth:12,glass:0x3d6f86,frame:0xc9cdca,cages:.6,seed:Math.abs(Math.round(x0*31+(side==='n'?7:3)))+floors,...o});
export const LOTS:readonly Lot[]=[
  // ---- north, in the sun
  lot('clothes','n',-104,-90,4,'strip',0xf4f1e8,0xb5504a,[{sign:'clothes',width:7.2,front:'glass',goods:'sh_cloth',awning:0xc8372d},{sign:'shoes',width:6.4,front:'shut',blade:'v_shoe',note:'n_sale'}]),
  lot('salon','n',-90,-83,3,'plaster',0xe9d59c,0xa86b3c,[{sign:'salon',width:6.6,front:'half',goods:'hair1',blade:undefined,note:'n_230'}],{frame:0x6d8f7b,cages:.25}),
  lot('drug','n',-79,-63,5,'strip',0xf0efe9,0x7a8f6a,[{sign:'drug',width:8.2,front:'glass',goods:'sh_med',blade:'v_drug',note:'n_hours'},{sign:'hardware',width:7.2,front:'half',goods:'sh_daily'}],{glass:0x4c7c74}),
  lot('mall','n',-63,-35,5,'square',0xf3f2ee,0x2f6f9f,[{sign:'mall',width:12,front:'glass'}],{special:'mall',depth:18,curtain:true,cages:0,glass:0x2c6f9c}),
  lot('books','n',-35,-24,3,'pebble',0xd9d2bf,0x9c6a4a,[{sign:'books',width:8.2,front:'glass',goods:'sh_book',note:'n_soon'}],{fins:true,frame:0x5c7f6c,cages:.1}),
  lot('post','n',-24,-14.5,4,'square',0xeaf0e8,0x1e7a52,[{sign:'post',width:7.8,front:'shut',note:'n_nap'}],{glass:0x477f70,cages:.2}),
  lot('photo','n',-14.5,-6.5,3,'mosaic',0xe9dfc8,0x8a4a34,[{sign:'photo',width:7.4,front:'open',blade:'v_photo'}],{cages:.3,frame:0x8b6b4c}),
  lot('cold','n',-6.5,6.5,2,'strip',0xf6f4ee,0x3f8fbf,[{sign:'cold',width:8.4,front:'open',blade:'v_cold'},{sign:'phonebar',width:4.2,front:'half',goods:'sh_cig',scale:.93,note:'n_self'}],{special:'cold',cages:0,balcony:true}),
  lot('repair','n',6.5,17,4,'strip',0xefece2,0x4a78a8,[{sign:'repair',width:9.8,front:'open',blade:'v_repair'}],{cages:.75,depth:9.2}),
  lot('palace','n',21.5,45.5,3,'mosaic',0xe6e0cf,0xb0563a,[],{special:'palace',depth:9.2,cages:0,height:12.6}),
  lot('toys','n',45.5,58,5,'strip',0xf3efe4,0xc48a3a,[{sign:'toys',width:5.6,front:'glass',goods:'sh_snack',awning:0x2f7fc4,note:'n_back'},{sign:'copy',width:5.6,front:'shut',note:'n_knock'}],{depth:9.2}),
  lot('bank','n',58,68,3,'square',0xd8dad8,0x0d6c74,[{sign:'credit',width:9.4,front:'glass'}],{special:'bank',cages:.9,glass:0x2a4f55}),
  lot('hotel','n',80,104,6,'square',0xf2efe6,0x2b5ba6,[{sign:'hotel',width:10.5,front:'glass'},{sign:'resto',width:7.8,front:'half',goods:'sh_drink',awning:0xd98a20,note:'n_230'}],{special:'hotel',depth:16,cages:.05,glass:0x2f6a97}),
  // ---- south, in the shade
  lot('alu','s',-104,-88,4,'strip',0xece9de,0x7d8a92,[{sign:'alu',width:7,front:'half',goods:'sh_daily'},{sign:'moto',width:6.6,front:'shut',note:'n_stamp'}]),
  lot('seeds','s',-88,-74,3,'pebble',0xcfc8b4,0x5f7f56,[{sign:'seeds',width:6.4,front:'shut',note:'n_nap'},{sign:'tailor',width:5,front:'glass',goods:'sh_cloth',note:'n_shh'}],{fins:true,frame:0x5c7f6c,cages:.3}),
  lot('quilt','s',-74,-58,5,'strip',0xf1eee4,0xa85a48,[{sign:'quilt',width:7,front:'half',goods:'sh_daily',awning:0x3f8a5a},{sign:'optics',width:6.2,front:'glass',goods:'sh_med',note:'n_230'}]),
  lot('agri','s',-58,-40,3,'plaster',0xd9d2b6,0x8a5a3c,[{sign:'agri',width:9.4,front:'shut',note:'n_230'},{sign:'dental',width:5.4,front:'glass',goods:'sh_med',note:'n_soon'}],{frame:0x7a5a3c,cages:.2}),
  lot('net','s',-36,-20,5,'strip',0xeeebe0,0x4d7f9a,[{sign:'net',width:7.2,front:'half',goods:'sh_vcd',blade:'v_net',note:'n_dog'},{sign:'game',width:5.4,front:'shut',note:'n_cat'}]),
  lot('av','s',-20,-8,4,'mosaic',0xe2ddd2,0x6d4a8c,[{sign:'av',width:7,front:'glass',goods:'sh_vcd',note:'n_back',scale:.94},{sign:'tea',width:4.6,front:'half',goods:'sh_drink',scale:.9,awning:0xe08aa6}],{cages:.4}),
  lot('entry','s',-8,8,5,'strip',0xf0ede2,0x9c5a48,[{sign:'lotto',width:5.2,front:'shut',note:'n_nap'},{width:3.6,front:'none'},{sign:'barber',width:4.8,front:'half',goods:'hair2',note:'n_230'}],{special:'entry'}),
  lot('noodle','s',8,20,4,'plaster',0xe6d8b4,0x9a5236,[{sign:'noodle',width:6.4,front:'glass',goods:'n_menu',awning:0xb8342a,blade:'v_noodle',scale:.88},{sign:'stationery',width:5.2,front:'half',goods:'sh_book',scale:.8,note:'n_soon'}],{frame:0x6d8f7b,cages:.35}),
  lot('grain','s',20,38,5,'strip',0xf2efe6,0xb06a4a,[{sign:'grain',width:6.6,front:'shut',scale:.92,note:'n_nap'},{sign:'cake',width:5.4,front:'glass',goods:'sh_snack',scale:.94,awning:0xd9a441},{sign:'lady',width:5.4,front:'glass',goods:'sh_cloth',scale:.94,note:'n_230'}]),
  lot('market','s',38,54,2,'square',0xe9ecec,0x2f6f9f,[],{special:'market',depth:36,cages:0,height:8.2}),
  lot('people','s',54,68,4,'strip',0xefeadd,0xa8423a,[{sign:'people',width:10,front:'glass',goods:'sh_drink',note:'n_230'}],{curtain:true,glass:0x35667a,cages:.1}),
  lot('corner','s',80,92,4,'strip',0xf0ede3,0x5f8a74,[{sign:'game',width:5.4,front:'shut',note:'n_knock'},{sign:'optics',width:5.6,front:'half',goods:'sh_med',scale:.92}]),
  lot('last','s',92,104,3,'pebble',0xd3ccb8,0x8f5f44,[{sign:'barber',width:4.8,front:'glass',goods:'hair1',note:'n_nap'},{sign:'copy',width:5.6,front:'shut',note:'n_stamp'}],{fins:true,frame:0x5c7f6c,cages:.2}),
];
export const FLOOR1=3.95,FLOOR=3.1;
export const lotHeight=(l:Lot)=>l.height??FLOOR1+(l.floors-1)*FLOOR;

/** Plane trees stand every 10.4 m, except where something has to be seen or walked through. */
export const TREES:readonly {x:number;z:number;seed:number;scale:number}[]=(()=>{
  const out:{x:number;z:number;seed:number;scale:number}[]=[];
  for(let i=-10;i<10;i++){const x=5.2+i*10.4,k=i+10;
    const n=!(x>-8&&x<8)&&!(x>-62&&x<-36)&&!(x>66&&x<82)&&!(x>30&&x<37);
    const s=!(x>-62&&x<-45)&&!(x>66&&x<82)&&!(x>42&&x<50);
    if(n)out.push({x:x+Math.sin(k*3.7)*.5,z:-20.75,seed:k*7+1,scale:.92+.16*(.5+.5*Math.sin(k*5.1))});
    if(s)out.push({x:x+Math.sin(k*2.3+1)*.5,z:-4.25,seed:k*7+4,scale:.95+.17*(.5+.5*Math.sin(k*4.3+2))});
  }
  return out;
})();
export const POLES:readonly number[]=[-96,-70,-32,-19,10.2,35,60,84];

export interface Rect{x0:number;x1:number;z0:number;z1:number}
const inside=(x:number,z:number,r:Rect,m=0)=>x>r.x0-m&&x<r.x1+m&&z>r.z0-m&&z<r.z1+m;
export type Place='passage'|'street'|'road'|'photo'|'cold'|'repair'|'market'|'pool'|'court'|'lane'|'bridge'|'cross';
export function placeAt(px:number,y:number,z:number):Place{
  const x=wrapX(px);
  if(y>2.4&&inside(x,z,{x0:BRIDGE.stairS.x0,x1:BRIDGE.stairN.x1,z0:BRIDGE.z0,z1:BRIDGE.z1},.4))return 'bridge';
  if(z>0&&z<6.8&&Math.abs(x)<1.8)return 'passage';
  for(const id of ['photo','cold','repair'] as const)if(inside(x,z,SHOPS[id]))return id;
  if(inside(x,z,MARKET))return 'market';
  if(inside(x,z,POOL))return 'pool';
  if(inside(x,z,COURT)&&!(x>-83&&x<-79&&z>-38))return 'court';
  if(z>STREET.southKerb&&z<=0||z>=STREET.north&&z<STREET.northKerb)return x>CROSS.x0&&x<CROSS.x1?'cross':'street';
  if(x>CROSS.x0&&x<CROSS.x1)return 'cross';
  return z<=STREET.southKerb&&z>=STREET.northKerb?'road':'lane';
}
const HINTS:Record<Place,string>={passage:'门洞里很凉',street:'午安路 · 树荫下',road:'午安路 · 正午的路中央',photo:'大众照相馆 · 师傅睡在里屋',cold:'小芳冷饮 · 冰柜还在响',repair:'宏达家电维修部 · 全是一样的画面',market:'午安农贸市场 · 摊子都盖着布',pool:'工人游泳池 · 水也在午休',court:'蒲扇巷 · 葡萄架下',lane:'巷子',bridge:'人行天桥 · 热风从东边来',cross:'十字街口 · 交警也睡了'};
export function hintAt(x:number,y:number,z:number,lap=0){
  const p=placeAt(x,y,z);
  if(p==='lane'){const w=wrapX(x);return LANES.find(l=>w>l.x0-1&&w<l.x1+1&&z>l.z0-1&&z<l.z1+1)?.name??'巷子';}
  if(p==='road'&&lap>=3)return '午安路 · 路面是一片天';
  if(p==='street'&&lap>=2)return '午安路 · 好像来过';
  return HINTS[p];
}

/** Height of the floor. The footbridge and the road below it share x and z, so the last floor decides. */
export function groundAt(px:number,z:number,previous?:number):number{
  const x=wrapX(px),prev=previous??0;
  const reach=(y:number)=>y<=prev+.45;
  // footbridge
  const b=BRIDGE;
  if(inside(x,z,b)&&reach(b.y))return b.y;
  const n=b.stairN,s=b.stairS;
  if(inside(x,z,n)){const y=KERB+(b.y-KERB)*(1-(x-n.x0)/(n.x1-n.x0));if(reach(y))return y;}
  if(inside(x,z,s)){const y=KERB+(b.y-KERB)*((x-s.x0)/(s.x1-s.x0));if(reach(y))return y;}
  // rooms
  if(z>0){
    if(inside(x,z,MARKET))return MARKET.floor;
    if(Math.abs(x)<=1.8&&z<7)return KERB;
    if(x>CROSS.x0+2&&x<CROSS.x1-2)return 0;
    if(x>-40&&x<-36)return .06;
    return KERB;
  }
  if(z<STREET.north){
    for(const id of ['photo','cold','repair'] as const){const r=SHOPS[id];if(inside(x,z,r))return z>r.z1-.42&&r.floor-KERB>.12?KERB+(r.floor-KERB)*Math.min(1,(r.z1-z)/.30):r.floor;}
    if(x>CROSS.x0&&x<CROSS.x1)return x>CROSS.x0+2&&x<CROSS.x1-2?0:KERB;
    if(inside(x,z,POOL)){const w=POOL.water;
      if(x>w.x0&&x<w.x1&&z>w.z0&&z<w.z1){const steps=Math.min(1,(x-w.x0)/2.4);return x<w.x0+2.4?POOL.deck+(POOL.shallow-POOL.deck)*steps:POOL.shallow;}
      return POOL.deck;}
    if(x>17&&x<21.5&&z>POOL.z1-.01)return z<-33.6?POOL.deck-(POOL.deck-.06)*Math.min(1,(z+34.5)/.9):.06;
    if(x>-83&&x<-79&&z>COURT.z1)return .06;
    if(inside(x,z,COURT))return COURT.floor;
    return KERB;
  }
  // street, with a soft lip where the pavement is lowered for the side street
  if(x>CROSS.x0+2&&x<CROSS.x1-2)return 0;
  const camber=(d:number)=>.05*(1-Math.min(1,Math.abs(d)/7.1)**2);
  if(z>STREET.southKerb||z<STREET.northKerb)return KERB;
  return camber(z-STREET.middle);
}

export type FootSurface='tile'|'stone'|'wood'|'rug'|'passage';
export function napSurfaceAt(px:number,_y:number,z:number):FootSurface{
  const p=placeAt(px,_y,z);
  return p==='passage'?'passage':p==='road'||p==='cross'||p==='lane'||p==='court'||p==='bridge'?'stone':'tile';
}

/** Side streets and lanes are open; everything between them on either building line is solid. */
export function openGround(px:number,z:number,r:number):boolean{
  const x=wrapX(px);
  if(z<=STREET.south-r&&z>=STREET.north+r)return true;
  const within=(a:Rect,m=r)=>x>a.x0+m&&x<a.x1-m&&z>a.z0+m&&z<a.z1-m;
  if(z>STREET.south-r){
    if(within({x0:PASSAGE.x0,x1:PASSAGE.x1,z0:-1,z1:7.2}))return true;
    if(within({...MARKET}))return true;
    if(within({x0:MARKET.mouth[0],x1:MARKET.mouth[1],z0:-1,z1:3}))return true;
    if(within({x0:-40,x1:-36,z0:-1,z1:23.4}))return true;
    return within({x0:CROSS.x0,x1:CROSS.x1,z0:-1,z1:CROSS.z1-.6});
  }
  if(within({x0:CROSS.x0,x1:CROSS.x1,z0:CROSS.z0+.6,z1:-24}))return true;
  for(const id of ['photo','cold','repair'] as const){const s=SHOPS[id];if(within(s))return true;if(within({x0:s.door[0],x1:s.door[1],z0:s.z1-1,z1:-24}))return true;}
  if(within({x0:17,x1:21.5,z0:-35.5,z1:-24}))return true;
  if(within(POOL))return true;
  if(within({x0:-83,x1:-79,z0:-39,z1:-24}))return true;
  return within(COURT);
}
