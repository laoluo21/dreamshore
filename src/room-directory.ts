/** Door numbers follow the order in the rotunda. Saves, pictures and deep links use stable ids. */
const rooms = [
  {id:'sunset', name:'落日未眠', color:'#efbf98', preview:new URL('./assets/sunset-door.webp',import.meta.url).href},
  {id:'courtyard', name:'千禧家属院', color:'#91b5c9', preview:new URL('./assets/courtyard-door.webp',import.meta.url).href},
  {id:'aqua', name:'琉璃晴夏', color:'#5ec2f6', preview:new URL('./assets/aqua-door.webp',import.meta.url).href},
  {id:'school', name:'向阳路小学', color:'#ef9b69', preview:new URL('./assets/school-door.webp',import.meta.url).href},
  {id:'online', name:'等你上线', color:'#9b92ff', preview:new URL('./assets/online-door.webp',import.meta.url).href},
  {id:'autumn', name:'秋千上的晚霞', color:'#ffaf43', preview:new URL('./assets/autumn-door.webp',import.meta.url).href},
  {id:'velvet', name:'红丝绒酒吧', color:'#ee775b', preview:new URL('./assets/velvet-door.webp',import.meta.url).href},
  {id:'nocturne', name:'午夜琴房', color:'#4268a2', preview:new URL('./assets/nocturne-door.webp',import.meta.url).href},
  {id:'azure', name:'海风奏鸣曲', color:'#4bdaff', preview:new URL('./assets/azure-door.webp',import.meta.url).href},
  {id:'horizon', name:'晴空彼岸', color:'#75c9ec', preview:new URL('./assets/horizon-door.webp',import.meta.url).href},
  {id:'lagoon', name:'蓝海眠室', color:'#56ccf2', preview:new URL('./assets/lagoon-door.webp',import.meta.url).href},
  {id:'after-school', name:'放学以后', color:'#f2be81', preview:new URL('./assets/after-school-door.webp',import.meta.url).href},
  {id:'last-train', name:'开往昨天', color:'#8fb7c9', preview:new URL('./assets/last-train-door.webp',import.meta.url).href},
] as const;

export type HallDestination = typeof rooms[number]['id'];
export const ROOM_DIRECTORY = rooms.map((room, index) => ({
  ...room, number: String(index + 1).padStart(2,'0'),
}));

export function roomDetails(id: HallDestination) {
  return ROOM_DIRECTORY.find(room => room.id === id)!;
}

// Keep previously shared links working. Current door numbers always take priority.
const legacyLinks = new Map<string,HallDestination>([
  ['millennium','courtyard'],
]);

export function resolveRoom(value: string | null): HallDestination | 'hall' {
  if (!value) return 'hall';
  const key = /^\d$/.test(value) ? '0' + value : value;
  return ROOM_DIRECTORY.find(room => room.id === key || room.number === key)?.id
    ?? legacyLinks.get(key) ?? 'hall';
}
