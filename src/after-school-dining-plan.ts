// The east annex is a provisional location, not an identified historical
// canteen. Keep the whole fit-out relative to its north-west corner.
import { wings } from './after-school-plan.ts';
export const diningWing=wings.find(w=>w.kind==='annex')!;
export const diningX=diningWing.x-diningWing.w/2,diningZ=diningWing.z-diningWing.d/2;
export const diningDoors=[4.4,27.6] as const;
export const diningTables=[1.88,6.96,9.18,11.40,13.62,15.8,18,20.2,22.4,24.6,30.04,32.2,34.36] as const;
export const diningRows=[1.61,4.055,6.50] as const;
export const diningHeight=.036;
export function diningInside(x:number,z:number){
  return x>=diningX&&x<=diningX+diningWing.w&&z>=diningZ&&z<=diningZ+diningWing.d;
}
export function diningHint(x:number,z:number){
  if(diningInside(x,z)){
    if(z>diningZ+7.65)return x>diningX+30?'食堂 · 餐具回收处':'食堂 · 窗口上方挂着手写的菜牌';
    if(x<diningX+5&&z>diningZ+5)return '学生食堂 · 靠墙是一排洗手池';
    return '学生食堂 · 找个靠窗的位子坐一会儿';
  }
  if(z>=diningZ-5.5&&z<=diningZ&&x>diningX-1&&x<diningX+37)return '东区 · 树荫下是学生食堂的入口';
}
export const diningWalk=[
  [98,-149],[diningX+diningDoors[0],-149],[diningX+diningDoors[0],diningZ+8.18],
  [diningX+diningDoors[1],diningZ+8.18],[diningX+diningDoors[1],-149]
] as const;
