// iPadOS can request desktop sites and identify as a touch-enabled Mac.
export function isAppleMobile(agent:string,platform:string,touchPoints:number) {
  return /iPhone|iPod|iPad/i.test(agent) || (platform==='MacIntel' && touchPoints>1);
}

export function isMillenniumRoom(id:string) {
  return id==='courtyard'||id==='school';
}
