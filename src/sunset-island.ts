import * as THREE from 'three';
import { cityGroundAt } from './sunset-city-navigation.ts';
import { batchStaticSurfaces } from './static-batching.ts';

const GROUND=-7.2, DECK=.28, HALF=(GROUND+DECK)/2;
export { ISLAND_DOCK, dockRampHeight } from './sunset-dock-layout.ts';
import { ISLAND_DOCK, dockRampHeight, dockZ, DOCK_SCALE } from './sunset-dock-layout.ts';
const extensionWalls = [
  { x0: -30, x1: -29.7, z0: -5, z1: 5 },
  { x0: -30, x1: -20, z0: -5, z1: -4.7 },
  { x0: -30, x1: -20, z0: 4.7, z1: 5 },
  { x0: -20.3, x1: -20, z0: -5, z1: -1.5 },
  { x0: -20.3, x1: -20, z0: 1.5, z1: 5 },
  { x0: -28.7, x1: -27.4, z0: -3, z1: 2.8 },
  { x0: -26, x1: -23, z0: -3.5, z1: -2.1 },
  { x0: -26, x1: -23, z0: 2.1, z1: 3.5 },
];
type Surface={x0:number;x1:number;z0:number;z1:number;height:(z:number)=>number};
const surfaces:Surface[]=[
  {x0:-31,x1:-12,z0:-6,z1:6,height:()=>GROUND},
  {x0:-28,x1:-21,z0:-14,z1:-5,height:()=>GROUND},
  {x0:-2,x1:2,z0:dockZ(-62),z1:-13,height:dockRampHeight},
  {x0:-3.5,x1:3.5,z0:dockZ(-78),z1:dockZ(-61.9),height:()=>ISLAND_DOCK.floor},
  {x0:-1.15,x1:1.15,z0:-5.4,z1:-4.1,height:z=>DECK*THREE.MathUtils.clamp((-z-4.1)/.65,0,1)},
  {x0:-5.5,x1:8.8,z0:-8.2,z1:-5.2,height:()=>DECK},
  {x0:6.2,x1:8.8,z0:-5.2,z1:2,height:z=>DECK+(HALF-DECK)*THREE.MathUtils.clamp((z+5.2)/7.2,0,1)},
  {x0:6.2,x1:11.8,z0:2,z1:4.5,height:()=>HALF},
  {x0:9.2,x1:11.8,z0:-8,z1:2.1,height:z=>HALF+(GROUND-HALF)*THREE.MathUtils.clamp((2-z)/10,0,1)},
];
export function sunsetGroundAt(x:number,z:number,previousFloor:number,radius=.23):number|null{
  const cityFloor = cityGroundAt(x,z,previousFloor,radius);
  if (cityFloor !== null) return cityFloor;
  const candidates:number[]=[];
  // Upper lounge, including the rear doorway, retains its existing furniture collision.
  if(x>=-5.55&&x<=5.55&&z>=-4.42&&z<=6.75)candidates.push(0);
  for(const s of surfaces)if(x>=s.x0+radius&&x<=s.x1-radius&&z>=s.z0-.03&&z<=s.z1+.03)candidates.push(s.height(z));
  if(Math.hypot(x/19,(z-1)/20)<.81-radius/19){
    // Ground-floor building volume; island paths wrap around its actual walls.
    if(!(x>-6.25-radius&&x<6.25+radius&&z>-5.3-radius&&z<6.3+radius))candidates.push(GROUND);
  }
  if (previousFloor < -6.7 && extensionWalls.some(wall => x + radius > wall.x0 && x - radius < wall.x1 && z + radius > wall.z0 && z - radius < wall.z1)) return null;
  const valid=candidates.filter(y=>Math.abs(y-previousFloor)<.5).sort((a,b)=>b-a);
  return valid[0]??null;
}
export function createSunsetIsland(scene:THREE.Scene){
  const root=new THREE.Group();root.name='Sunset island · walkable terraces and switchback stairs';scene.add(root);
  const stone=new THREE.MeshStandardMaterial({color:'#c4ada0',roughness:.78});
  const wall=new THREE.MeshStandardMaterial({color:'#a695a0',roughness:.85});
  const rock=new THREE.MeshStandardMaterial({color:'#eee0d1',roughness:1,vertexColors:true,emissive:'#514839',emissiveIntensity:.18});
  const grass=new THREE.MeshStandardMaterial({color:'#697451',roughness:1});
  const metal=new THREE.MeshStandardMaterial({color:'#b5a4a6',metalness:.5,roughness:.4});
  const wood=new THREE.MeshStandardMaterial({color:'#856b61',roughness:.75});
  const glass=new THREE.MeshStandardMaterial({color:'#6b7183',metalness:.35,roughness:.35});
  const glow=new THREE.MeshBasicMaterial({color:'#ffc99a'});
  function box(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.receiveShadow=true;root.add(o);return o;}
  function rail(x0:number,z0:number,y0:number,x1:number,z1:number,y1:number){
    const a=new THREE.Vector3(x0,y0+1.05,z0),b=new THREE.Vector3(x1,y1+1.05,z1),v=b.clone().sub(a);
    const beam=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,v.length(),8),metal);beam.position.copy(a).add(b).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());root.add(beam);
    const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.2);
    for(let i=0;i<=n;i++){const t=i/n;box(THREE.MathUtils.lerp(x0,x1,t),THREE.MathUtils.lerp(y0,y1,t)+.51,THREE.MathUtils.lerp(z0,z1,t),.045,1.02,.045,metal);}
  }
  // A raised rocky garden island supports the two-storey pavilion above the sea.
  const vertices:number[]=[],colors:number[]=[],indices:number[]=[],rings=12,segments=128;
  for(let j=0;j<=rings;j++)for(let i=0;i<=segments;i++){
    const a=i/segments*Math.PI*2,r=j/rings,edge=1+.025*Math.sin(a*5)+.018*Math.cos(a*9);
    const y=r<=.82?GROUND:THREE.MathUtils.lerp(GROUND,-18.7,Math.pow((r-.82)/.18,.75));
    vertices.push(Math.cos(a)*19*r*edge,y,1+Math.sin(a)*20*r*edge);
    const c=new THREE.Color(r<.81?'#8b9469':r<.9?'#8a8175':'#b4a08a');c.multiplyScalar(.92+.08*Math.sin(a*17+j));colors.push(c.r,c.g,c.b);
    if(j<rings&&i<segments){const k=j*(segments+1)+i;indices.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();root.add(new THREE.Mesh(geo,rock));
  box(0,-3.6,.5,12.3,7.2,11.5,wall);
  // Recessed ground-floor facade, pilasters and warm window niches.
  for(const x of [-4.4,-1.5,1.5,4.4]){
    box(x,-4.3,-5.27,2.25,3.6,.09,wood);box(x,-4.3,-5.34,1.96,3.25,.07,glass);
    box(x,-2.5,-5.4,2.2,.05,.05,glow);
  }
  for(const x of [-6.1,6.1])for(const z of [-5.1,6.1])box(x,-3.6,z,.35,7.2,.35,stone);
  box(1.65,DECK-.14,-6.7,14.3,.28,3,stone);
  // Low threshold ramp conceals the existing window sill and makes the opening walkable.
  for(let i=0;i<12;i++){const z=-4.1-(i+.5)*1.3/12,y=DECK*THREE.MathUtils.clamp((-z-4.1)/.65,0,1);box(0,y-.035,z,2.3,.07,1.3/12+.01,stone);}
  for(const [x0,z0,x1,z1] of [[-5.5,-8.2,8.8,-8.2],[-5.5,-8.2,-5.5,-5.2],[8.8,-8.2,8.8,-5.2]])rail(x0,z0,DECK,x1,z1,DECK);
  for(const [x0,x1,z0,z1,from,to] of [[6.2,8.8,-5.2,2,DECK,HALF],[9.2,11.8,2,-8,HALF,GROUND]]){
    const n=22;
    for(let i=0;i<n;i++){const t=(i+.5)/n,z=THREE.MathUtils.lerp(z0,z1,t),y=THREE.MathUtils.lerp(from,to,i/n);box((x0+x1)/2,y-.12,z,x1-x0,.24,Math.abs(z1-z0)/n+.015,stone);box((x0+x1)/2,y+.008,z,x1-x0-.1,.015,.025,metal);}
    for(const x of [x0,x1]){
      rail(x,z0,from,x,z1,to);
      const a=new THREE.Vector3(x,from-.25,z0),b=new THREE.Vector3(x,to-.25,z1),v=b.clone().sub(a);
      const beam=new THREE.Mesh(new THREE.BoxGeometry(.15,v.length(),.2),metal);beam.position.copy(a).add(b).multiplyScalar(.5);beam.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());root.add(beam);
    }
  }
  for(const x of [6.3,11.7])for(const z of [2.2,4.3])box(x,(HALF+GROUND)/2,z,.22,HALF-GROUND,.22,stone);
  for(const x of [-5.3,6])box(x,(DECK+GROUND)/2,-8,.22,DECK-GROUND,.22,stone);
  box(9,HALF-.14,3.25,5.6,.28,2.5,stone);rail(6.2,2,HALF,6.2,4.5,HALF);rail(6.2,4.5,HALF,11.8,4.5,HALF);rail(11.8,4.5,HALF,11.8,2,HALF);
  // Continuous garden promenade with a visible perimeter railing at its safe boundary.
  for(let i=0;i<100;i++){
    const a=i/100*Math.PI*2,b=(i+1)/100*Math.PI*2;
    const x=Math.cos(a)*14.7,z=1+Math.sin(a)*15.5;
    const tile=box(x,GROUND+.025,z,.95,.05,2,stone);tile.rotation.y=-a;
    const exitToPier = z < -13 && Math.abs(x) < 2.8;
    const exitToCafe = x < -12 && Math.abs(z) < 6.8;
    if (!exitToPier && !exitToCafe) rail(Math.cos(a)*15.25,1+Math.sin(a)*16,GROUND,Math.cos(b)*15.25,1+Math.sin(b)*16,GROUND);
    if(i%8===0){box(x,GROUND+.5,z,.12,1,.12,metal);box(x,GROUND+1,z,.22,.13,.22,glow);}
  }
  for(const x of [-7.6,0,7.6]){
    box(x,GROUND+.48,-12,2.4,.18,.65,wood);box(x,GROUND+.9,-12.3,2.4,.7,.12,wood);
    for(const dx of [-.85,.85])box(x+dx,GROUND+.22,-12,.1,.45,.5,metal);
  }
  // Fine-grained surface variation stays in GPU textures, not thousands of extra meshes.
  function grain(base:string,repeat:number,seed:number){
    const size=128,data=new Uint8Array(size*size*4),c=new THREE.Color(base);
    for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const v=.83+(seed/4294967296)*.25+.035*Math.sin(x*.32+y*.11),k=(y*size+x)*4;
      data[k]=Math.min(255,c.r*255*v);data[k+1]=Math.min(255,c.g*255*v);data[k+2]=Math.min(255,c.b*255*v);data[k+3]=255;
    }
    const t=new THREE.DataTexture(data,size,size);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(repeat,repeat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
  }
  const terrainUV:number[]=[];
  for(let i=0;i<vertices.length;i+=3)terrainUV.push(vertices[i]/3,vertices[i+2]/3);
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(terrainUV,2));
  rock.map=grain('#ffffff',3,42);rock.bumpMap=rock.map;rock.bumpScale=.06;
  stone.map=grain('#ffffff',5,12);stone.bumpMap=stone.map;stone.bumpScale=.025;
  wall.map=grain('#ffffff',7,18);wall.bumpMap=wall.map;wall.bumpScale=.012;
  wood.map=grain('#ffffff',4,25);wood.bumpMap=wood.map;wood.bumpScale=.018;
  function ellipsoid(x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material,detail=1){
    const o=new THREE.Mesh(new THREE.IcosahedronGeometry(1,detail),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.receiveShadow=true;root.add(o);return o;
  }
  function stem(a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material){
    const v=b.clone().sub(a),o=new THREE.Mesh(new THREE.CylinderGeometry(r*.6,r,v.length(),6),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());o.receiveShadow=true;root.add(o);
  }
  // Layer the tall blank facade with a plinth, cornices and narrow timber fins.
  for(const y of [GROUND+.24,-2.1,-.3]){
    box(0,y,-5.31,12.45,.14,.22,stone);box(0,y,6.31,12.45,.14,.22,stone);
    for(const x of [-6.22,6.22])box(x,y,.5,.18,.14,11.6,stone);
  }
  for(let i=0;i<41;i++){
    const x=-6+i*.3;box(x,-1.2,-5.3,.035,1.55,.08,wood);
    box(x,-1.2,6.3,.035,1.55,.08,wood);
  }
  for(const x of [-4.4,-1.5,1.5,4.4]){
    for(const dx of [-1.05,0,1.05])box(x+dx,-4.3,-5.42,.045,3.4,.1,metal);
    for(const y of [-5.95,-4.45,-2.65])box(x,y,-5.43,2.15,.06,.12,metal);
    box(x,-6.18,-5.48,2.45,.18,.45,stone);
    // Slatted upper sun shades create a deeper, inhabited-looking window recess.
    for(let k=0;k<5;k++)box(x,-2.65+k*.14,-5.52,2.2,.035,.32,wood);
  }
  for(const side of [-1,1])for(const z of [-2,2.5]){
    box(side*6.18,-4.4,z,.09,3.3,2.7,wood);box(side*6.25,-4.4,z,.06,3.05,2.45,glass);
    for(const dz of [-1.25,0,1.25])box(side*6.3,-4.4,z+dz,.09,3.1,.05,metal);
    box(side*6.3,-6.05,z,.35,.14,2.8,stone);
  }
  // A proper paved forecourt connects the stair foot to the promenade.
  for(let ix=0;ix<24;ix++)for(let iz=0;iz<5;iz++){
    const x=-11.5+ix,z=-8.8-iz*.65;
    if(Math.hypot(x/19,(z-1)/20)>.74)continue;
    box(x,GROUND+.018,z,.97,.035,.62,(ix+iz)%7===0?wall:stone);
  }
  // Break up the former geometric shrubs with overlapping foliage and broad leaves.
  for(let i=0;i<44;i++){
    const a=i*2.399,x=Math.cos(a)*12.65,z=1+Math.sin(a)*13.35;
    if(x>5&&z<5&&z>-10)continue;
    if(z< -9.5&&Math.abs(x)<9)continue;
    for(let j=0;j<7;j++){
      const t=j*2.4+i,h=.3+(j%3)*.15;
      const leaf=ellipsoid(x+Math.cos(t)*.45,GROUND+h,z+Math.sin(t)*.45,.38,.18,.22,grass,2);leaf.rotation.set(.2,t,.3);
    }
    if(i%3===0)for(let j=0;j<8;j++){
      const t=j*Math.PI/4,tip=new THREE.Vector3(x+Math.cos(t)*.65,GROUND+.6+(j%3)*.22,z+Math.sin(t)*.65);
      stem(new THREE.Vector3(x,GROUND,z),tip,.018,wood);
      const leaf=ellipsoid(tip.x,tip.y,tip.z,.18,.06,.48,grass,1);leaf.rotation.set(.4,-t+Math.PI/2,.2);
    }
  }
  // Coastal outcrops sit beyond the walkable fence and soften the island silhouette.
  for(let i=0;i<65;i++){
    const a=i*2.399,r=.88+(i%4)*.025,x=Math.cos(a)*19*r,z=1+Math.sin(a)*20*r;
    const y=THREE.MathUtils.lerp(GROUND,-18.7,Math.pow((r-.82)/.18,.75));
    const o=ellipsoid(x,y+.3,z,.7+(i%3)*.35,.6+(i%5)*.2,.9,stone,1);o.rotation.set(i*.1,a,.3);
  }
  // Quiet rear pergola: open centre, slender posts, layered timber canopy.
  for(const x of [-3.4,3.4])for(const z of [9.3,12.8])box(x,GROUND+1.55,z,.16,3.1,.16,wood);
  for(const z of [9.3,12.8])box(0,GROUND+3.12,z,7.2,.2,.18,wood);
  for(let i=0;i<18;i++)box(-3.4+i*.4,GROUND+3.26,11.05,.12,.14,4,wood);
  for(const x of [-2.5,2.5]){
    box(x,GROUND+.48,12.4,1.5,.14,.65,wood);
    for(const dx of [-.5,.5])box(x+dx,GROUND+.23,12.4,.12,.46,.5,metal);
  }
  // Bench slats, end arms and discreet warm lights along the lower facade.
  for(const x of [-7.6,0,7.6]){
    for(let i=0;i<6;i++)box(x,GROUND+.58,-12.27+i*.1,2.45,.035,.075,wood);
    for(const dx of [-1.08,1.08]){box(x+dx,GROUND+.76,-12,.07,.38,.07,metal);box(x+dx,GROUND+.95,-12,.09,.06,.62,wood);}
  }
  for(const x of [-5.9,-2.95,2.95,5.9]){
    box(x,-3.8,-5.5,.18,.55,.22,metal);box(x,-3.8,-5.63,.11,.38,.04,glow);
  }
  // A sea-facing café and terrace extend the existing perimeter walk.
  box(-21.5,GROUND-.2,0,19,.4,12,stone);
  box(-24.5,GROUND-.2,-10,7,.4,8,stone);
  for (const x of [-30.5,-21.5,-13]) for (const z of [-5.5,5.5]) box(x,-12.9,z,.3,11.5,.3,wall);
  for (const wallBounds of extensionWalls.slice(0,5)) {
    const w=wallBounds.x1-wallBounds.x0,d=wallBounds.z1-wallBounds.z0;
    const windowWall = wallBounds.z0 === -5 && w > 1;
    const height = windowWall ? .9 : 3.3;
    box((wallBounds.x0+wallBounds.x1)/2,GROUND+height/2,(wallBounds.z0+wallBounds.z1)/2,w,height,d,wood);
  }
  // Tall windows are inset above low parapets, with real glazing on the sea side.
  const cafeGlass = new THREE.MeshStandardMaterial({ color: '#b0bccc', transparent: true, opacity: .22, roughness: .2, metalness: .15, depthWrite: false });
  cafeGlass.userData.preserveShading = true;
  box(-25,GROUND+2,-4.85,9.5,2.2,.07,cafeGlass);
  box(-25,GROUND+3.4,0,10.6,.22,10.6,stone);
  for (const x of [-29,-27,-25,-23,-21]) box(x,GROUND+2,-4.93,.055,2.2,.08,metal);
  box(-28.05,GROUND+.55,-.1,1.3,1.1,5.8,wood);
  box(-28.05,GROUND+1.13,-.1,1.5,.08,6,stone);
  for (const z of [-2,0,2]) {
    box(-28.1,GROUND+1.35,z,.32,.35,.45,metal);
    box(-28.1,GROUND+1.56,z,.24,.05,.34,glow);
  }
  for (const z of [-2.8,2.8]) {
    box(-24.5,GROUND+.74,z,1.6,.12,1.2,wood);
    box(-24.5,GROUND+.35,z,.1,.7,.1,metal);
    for (const x of [-25.6,-23.4]) {
      box(x,GROUND+.43,z,.65,.12,.65,wood);
      box(x,GROUND+.2,z,.08,.4,.08,metal);
    }
  }
  for (const x of [-27,-23]) box(x,GROUND+3.22,0,1.3,.04,.3,glow);
  rail(-31,-6,GROUND,-31,6,GROUND);rail(-31,6,GROUND,-13,6,GROUND);
  rail(-31,-6,GROUND,-28,-6,GROUND);rail(-21,-6,GROUND,-13,-6,GROUND);
  rail(-28,-6,GROUND,-28,-14,GROUND);rail(-28,-14,GROUND,-21,-14,GROUND);rail(-21,-14,GROUND,-21,-6,GROUND);
  box(-24.5,GROUND+.45,-12.5,3,.18,.7,wood);
  box(-24.5,GROUND+.85,-12.85,3,.7,.12,wood);
  const dockBox=(x:number,y:number,z:number,w:number,h:number,d:number,m:THREE.Material)=>box(x,y,dockZ(z),w,h,d*DOCK_SCALE,m);
  const dockRail=(x0:number,z0:number,y0:number,x1:number,z1:number,y1:number)=>rail(x0,dockZ(z0),y0,x1,dockZ(z1),y1);
  // Continuous sloping boardwalk reaches a low berth without a height teleport.
  for (let i=0;i<98;i++) {
    const z=-13-(i+.5)*.5,y=dockRampHeight(dockZ(z));
    dockBox(0,y-.12,z,4,.24,.51,wood);
    if (i%4===0) for (const x of [-1.9,1.9]) {
      dockBox(x,(y-18.5)/2,z,.18,y+18.5,.18,wall);
      dockBox(x,y+.45,z,.07,.9,.07,metal);
      dockBox(x,y+.95,z,.18,.1,.18,glow);
    }
    if (i%2===0) for (const x of [-1.95,1.95]) dockRail(x,z+.25,dockRampHeight(dockZ(z+.25)),x,z-.75,dockRampHeight(dockZ(z-.75)));
  }
  dockBox(0,ISLAND_DOCK.floor-.18,-70,7,.36,16,wood);
  for (const x of [-3.2,3.2]) for (const z of [-63,-69,-77]) dockBox(x,-17.7,z,.3,2.2,.3,wall);
  dockRail(-3.5,-62,ISLAND_DOCK.floor,-3.5,-78,ISLAND_DOCK.floor);
  dockRail(-3.5,-78,ISLAND_DOCK.floor,3.5,-78,ISLAND_DOCK.floor);
  dockRail(3.5,-62,ISLAND_DOCK.floor,3.5,-70,ISLAND_DOCK.floor);
  dockRail(3.5,-76,ISLAND_DOCK.floor,3.5,-78,ISLAND_DOCK.floor);
  for (const x of [-2.6,2.6]) for (const z of [-64,-68]) dockBox(x,ISLAND_DOCK.floor+1.5,z,.12,3,.12,metal);
  dockBox(0,ISLAND_DOCK.floor+3,-66,6,.18,5,stone);
  dockBox(-2.4,ISLAND_DOCK.floor+.45,-66,.7,.18,3,wood);
  dockBox(0,ISLAND_DOCK.floor+2.84,-66,2,.04,.25,glow);
  batchStaticSurfaces(root);return root;
}
