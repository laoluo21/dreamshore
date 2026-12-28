// Does anything that stands still reach into the space car 12 passes through?
//   node --experimental-strip-types --no-warnings tools/cableway/clearance.mjs
// The car runs along its own z axis, so one cross-section is enough: its silhouette from the front on a raster
// of two centimetres, every cell with how far the car reaches fore and aft there. What stands still is drawn on
// the same raster, and counts where both are at home and the car comes by.
globalThis.document??={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}}),set:()=>true})})};
const {buildCable}=await import('../../src/cable-room.ts'),{CAR,ropeX}=await import('../../src/cable-plan.ts');
const FROM=-29.4,TO=40.2,CELL=.02,X0=-2.2,Y0=-.6,W=230,TOP=7.45/* the rope and what grips it belong there */,H=Math.round((TOP-Y0)/CELL);
const yaw=Math.atan(.0439),C=Math.cos(yaw),S=Math.sin(yaw),OX=ropeX(0)+CAR.aside,FLOOR=.95;
const local=(x,y,z)=>{const dx=x-OX;return [dx*C-z*S,y-FLOOR,dx*S+z*C];},still=[],car=[];
for(const [name,b] of buildCable().melted()){const mine=/^car/.test(name);if(!mine&&/^mv/.test(name))continue;
  for(let i=0;i<b.ni;i+=3){const t=[];for(let j=0;j<3;j++){const v=b.idx[i+j]*3,p=[b.pos[v],b.pos[v+1],b.pos[v+2]];t.push(mine?p:local(...p));}(mine?car:still).push([name,t]);}}
const reach=new Float32Array(W*H*2).fill(NaN);
function raster([a,b,c],visit){
  const range=(k,o)=>[Math.floor((Math.min(a[k],b[k],c[k])-o)/CELL),Math.floor((Math.max(a[k],b[k],c[k])-o)/CELL)],[i0,i1]=range(0,X0),[j0,j1]=range(1,Y0);if(i1<0||j1<0||i0>=W||j0>=H)return;
  const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]),zs=[a[2],b[2],c[2]],low=Math.min(...zs),high=Math.max(...zs),plain=i1-i0<2&&j1-j0<2||Math.abs(d)<1e-7;
  for(let j=Math.max(0,j0);j<=Math.min(H-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(W-1,i1);i++){let lo=low,hi=high;
    if(!plain){const x=X0+(i+.5)*CELL,y=Y0+(j+.5)*CELL,u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d,v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,w=1-u-v,e=Math.min(.45,.7*CELL/Math.max(.02,Math.sqrt(Math.abs(d))));if(u<-e||v<-e||w<-e)continue;const z=u*a[2]+v*b[2]+w*c[2];lo=Math.max(lo,z-.05);hi=Math.min(hi,z+.05);}
    visit(i,j,lo,hi);}
}
for(const [,t] of car)raster(t,(i,j,lo,hi)=>{const o=(j*W+i)*2;if(!(reach[o]<=lo))reach[o]=lo;if(!(reach[o+1]>=hi))reach[o+1]=hi;});
const found=new Map();
for(const [name,t] of still){
  // a floor lies on edge in this view: its triangles are lines, and say nothing about how deep they are where
  const flat=Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]))<1e-4&&Math.max(...t.map(p=>p[2]))-Math.min(...t.map(p=>p[2]))>2;if(flat)continue;
  raster(t,(i,j,lo,hi)=>{const o=(j*W+i)*2;if(!(reach[o]<=reach[o+1])||hi<FROM/C+reach[o]||lo>TO/C+reach[o+1])return;
    const x=(t[0][0]+t[1][0]+t[2][0])/3,z=(t[0][2]+t[1][2]+t[2][2])/3,y=(t[0][1]+t[1][1]+t[2][1])/3+FLOOR,key=`${name} at x ${Math.round(x*C+z*S+OX)} y ${Math.round(y)} z ${Math.round(z*C-x*S)}`,e=found.get(key)??{cells:0,x:[9,-9],y:[9,-9]},X=X0+(i+.5)*CELL,Y=Y0+(j+.5)*CELL;
    e.cells++;e.x=[Math.min(e.x[0],X),Math.max(e.x[1],X)];e.y=[Math.min(e.y[0],Y),Math.max(e.y[1],Y)];found.set(key,e);});}
for(const [key,e] of found)console.log(`${key}: ${e.cells} cells, seen from the car x ${e.x.map(v=>v.toFixed(2)).join(' … ')}, y ${e.y.map(v=>v.toFixed(2)).join(' … ')}`);
if(!found.size)console.log('没有东西挡着');
process.exit(found.size?1:0);
