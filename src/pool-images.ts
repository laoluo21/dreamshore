import * as THREE from 'three';
import type {PoolImages} from './pool-stage.ts';
const BASE=(import.meta as {env?:{BASE_URL?:string}}).env?.BASE_URL??'/';
/** The blue board on the wall: where to go. Drawn here, in the hand of the picture. */
export function drawSign():THREE.Texture{
  const c=document.createElement('canvas');c.width=512;c.height=520;const g=c.getContext('2d')!;g.fillStyle='#0c3b88';g.fillRect(0,0,512,520);const s=g.createLinearGradient(0,0,512,520);s.addColorStop(0,'rgba(60,130,210,.35)');s.addColorStop(.6,'rgba(10,40,110,0)');g.fillStyle=s;g.fillRect(0,0,512,520);
  g.strokeStyle=g.fillStyle='#e9f6fb';g.lineCap=g.lineJoin='round';g.lineWidth=15;const line=(...p:number[])=>{g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke();};
  line(148,98,52,98);line(92,58,50,98,92,138);
  g.lineWidth=12;for(const y of [236,264,292]){g.beginPath();for(let x=46;x<=150;x+=4){const q=y+9*Math.sin((x-46)/104*Math.PI*4);if(x===46)g.moveTo(x,q);else g.lineTo(x,q);}g.stroke();}
  g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?23:52;g[i?'lineTo':'moveTo'](100+Math.cos(a)*r,430+Math.sin(a)*r);}g.closePath();g.fill();
  g.font='300 76px "Avenir Next","Century Gothic","Futura","Helvetica Neue",sans-serif';g.textBaseline='middle';for(const [t,y] of [['Pool',100],['Wave',210],['Atrium',312]] as const)g.fillText(t,206,y);
  for(const x of [330,430]){g.beginPath();g.arc(x,386,15,0,7);g.fill();g.lineWidth=x===330?24:26;line(x,424,x,452);g.lineWidth=11;line(x-7,458,x-7,492);line(x+7,458,x+7,492);line(x-20,418,x-23,452);line(x+20,418,x+23,452);if(x===430){g.beginPath();g.moveTo(x-14,424);g.lineTo(x+14,424);g.lineTo(x+27,472);g.lineTo(x-27,472);g.fill();}}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=8;return t;
}
export async function loadImages(phone:boolean):Promise<PoolImages>{
  const loader=new THREE.TextureLoader(),load=async(name:string,data:boolean)=>{const t=await loader.loadAsync(`${BASE}assets/skylight-pool/${name}.webp`);t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;t.minFilter=t.magFilter=THREE.LinearFilter;if(data)t.flipY=false;return t;};
  const [light,air,sky]=await Promise.all([load('light',true),load('air',true),load(phone?'sky-half':'sky',false)]);return {light,air,sky,sign:drawSign()};
}
