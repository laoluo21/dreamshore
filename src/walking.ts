// Movement is in metres per second. Only player input uses this multiplier,
// so room clocks, vehicles and scripted camera moves keep their original pace.
export const walkSpeedRange = { min:.5, max:3, step:.25, initial:1.5 } as const;

export function advanceWalk(
  position:{x:number;y:number;z:number}, velocity:{x:number;y:number},
  yaw:number, running:boolean, multiplier:number, dt:number,
  blocked:(x:number,z:number)=>boolean, eyeHeight:(x:number,z:number)=>number,
){
  const distance=(running?3.4:2.15)*multiplier*dt;
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  // Sample more than once per tread, even at maximum speed on a slow frame.
  const count=Math.max(1,Math.ceil(distance*Math.hypot(velocity.x,velocity.y)/.12));
  const dx=(velocity.x*cos-velocity.y*sin)*distance/count;
  const dz=(-velocity.x*sin-velocity.y*cos)*distance/count;
  const follow=1-Math.exp(-12*dt*Math.max(1,multiplier)/count);
  for(let i=0;i<count;i++){
    if(dx&&!blocked(position.x+dx,position.z))position.x+=dx;
    if(dz&&!blocked(position.x,position.z+dz))position.z+=dz;
    // Some multi-level rooms use the previous eye height to select the floor.
    position.y+=(eyeHeight(position.x,position.z)-position.y)*follow;
  }
}
