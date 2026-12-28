import * as THREE from 'three';
import {Mesher,paint,type PackedMesh} from './cable-kit.ts';
import {iron,lamp,wood} from './cable-pieces.ts';
import {grille} from './cable-street.ts';
import {EXIT,LAMPS} from './cable-plan.ts';
import type {CableStage} from './cable-stage.ts';

/** 微光索道 · everything that turns, folds or slides is its own small thing, made around its own hinge. */
export function buildParts(m:Mesher){
  fittings(m);
  // the folding gate of 天龍大廈: hangs from its left-hand jamb
  m.place('mvFold',0,()=>{const p=paint('steel',0x7d8f86,{r:.5,s:.45,g:.6});grille(m,.02,EXIT.wide-.02,EXIT.high-.05,0,13,p);m.box(EXIT.wide-.10,.95,.012,EXIT.wide-.03,1.18,.05,paint('plain',0xb09a50,{r:.35,s:.8,g:.4}),'lrbtf');});
  // red, white and blue, for ever upwards
  m.place('mvPole',0,()=>{const c=[0xb8342a,0xe4ddcc,0x2f558f,0xe4ddcc];for(let i=0;i<4;i++)m.sheet((u,v)=>{const a=(i+u)*Math.PI/2+v*Math.PI*2.6;return [Math.sin(a)*.066,v*.62,Math.cos(a)*.066];},4,14,paint('plain',c[i],{r:.35,g:.15,e:.10}));});
}
/** Where the four cords hang. The bulbs are dead until somebody pulls. */
export function fittings(m:Mesher){m.place('lamps',0,()=>{const dead=paint('plain',0x5f5a50,{r:.15,g:.2}),enamel=paint('plain',0x3f5e52,{r:.35,g:.4}),cordp=paint('cloth',0xa89878,{r:.9}),knob=paint('wood',0xb89a68,{r:.45});
  LAMPS.forEach((l,i)=>{const [x,y,z]=l.at,[a,b,c]=l.hand;if(i<3){const top=y+(i===0?-.04:.03);m.tube([[x,top,z],[(x+a)/2,(top+b)/2+.10,(z+c)/2],[a,b+.10,c]],.0035,cordp,4);m.lathe(a,b-.02,c,[[0,0],[.013,.008],[.018,.045],[.010,.085],[0,.095]],knob,8);}
    if(i===1){/* a pole at the corner of the railing */m.tube([[x-.16,0,z-.10],[x-.17,1.4,z-.10],[x-.15,2.72,z-.09]],.034,wood,7);m.tube([[x-.15,2.62,z-.09],[x-.08,2.74,z-.05],[x,2.70,z],[x,y+.14,z]],.010,iron,5);m.block(x-.24,z-.18,x-.08,z-.02,0,2.6);}
    if(i===2)m.bar([x,y+.13,z],[x,3.96,z],.006,iron,4);
    if(i===1||i===2){m.lathe(x,y+.02,z,[[.15,0],[.145,.012],[.05,.09],[.028,.12],[.02,.15]],enamel,16);m.lathe(x,y+.022,z,[[.028,.10],[.05,.085],[.14,.012],[.148,0]],paint('plain',0xd8d2c0,{r:.5}),16);m.sphere(x,y,z,.036,dead,8,1.25);}
    if(i===3){/* a storm lantern somebody wired to the post */const Y=1.322;m.lathe(x,Y,z,[[0,0],[.085,0],[.09,.02],[.075,.06],[.03,.09],[.028,.11]],enamel,14);m.in('pane',()=>m.lathe(x,Y+.11,z,[[.045,0],[.068,.07],[.066,.13],[.042,.20]],{...paint('plain',0xffffff,{r:.1}),l:4},12));m.lathe(x,Y+.31,z,[[.050,0],[.075,.01],[.06,.05],[.035,.06],[.035,.09],[.05,.10],[.02,.13]],enamel,14);for(const s of [-1,1])m.tube([[x+s*.082,Y+.04,z],[x+s*.098,Y+.16,z],[x+s*.092,Y+.32,z],[x+s*.05,Y+.36,z]],.006,iron,5);m.tube([[x-.09,Y+.33,z],[x-.06,Y+.50,z],[x+.06,Y+.50,z],[x+.09,Y+.33,z]],.0045,iron,4);m.sphere(x,Y+.15,z,.012,dead,6);}});});
  m.place('mvBulb',0,()=>m.sphere(0,0,0,.037,lamp(0xffb45c,.78),9,1.25));
  m.place('mvTube',0,()=>m.tube([[-.55,0,0],[.55,0,0]],.0175,lamp(0xdcffe8,.44),6));
}
export type Parts=(zone:string,twin?:number)=>THREE.Group;
export function mountParts(stage:CableStage,packs:readonly PackedMesh[],scene:THREE.Scene):Parts{
  const own=new Map<string,PackedMesh[]>(),groups=new Map<string,THREE.Group>(),root=new THREE.Group();root.name='cable-parts';scene.add(root);
  for(const p of packs)if(p.zone.startsWith('mv')){const l=own.get(p.zone)??[];l.push(p);own.set(p.zone,l);}
  return (zone,twin=0)=>{const key=zone+twin;let g=groups.get(key);if(g)return g;g=new THREE.Group();g.name=key;
    for(const p of own.get(zone)??[]){const b=p.bucket==='trim'?'solid':p.bucket==='leaf'?'cloth':p.bucket,mesh=new THREE.Mesh(p.geometry,stage.materials[p.stamps?'stamped':'plain'][b]);mesh.renderOrder=b==='sign'?2:b==='pane'?4:b==='cloth'?1:0;mesh.name=zone+'-'+p.bucket;g.add(mesh);}
    root.add(g);groups.set(key,g);return g;};
}
