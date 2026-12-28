import * as THREE from 'three';
import type {GraphicsSettings} from './performance.ts';
import type {PoolStage} from './pool-stage.ts';
import {PICTURE} from './pool-plan.ts';

/**
 * 天光泳池 · the postcard behind the wall with the sign.
 * Its front is a photograph of this very room, taken from where the visitor came in: the room makes it
 * itself, once, when the card is picked up. Somebody wrote one line on the back.
 */
const CSS=`
.pool-card{position:fixed;left:50%;top:50%;z-index:8;width:min(430px,78vw,calc(80vh*.664));aspect-ratio:.664;translate:-50% 90vh;rotate:5deg;perspective:1500px;pointer-events:none;transition:translate 1s cubic-bezier(.2,.85,.25,1),rotate 1.3s cubic-bezier(.2,.85,.25,1);filter:drop-shadow(0 20px 36px #04283a90) drop-shadow(0 2px 5px #0004)}
.pool-card.up{translate:-50% -50%;rotate:-1.6deg}
.pool-card div{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .95s cubic-bezier(.45,.05,.25,1)}
.pool-card.back div{transform:rotateY(180deg)}
.pool-card.up.back{rotate:-91.3deg;scale:1.12}
@media (max-aspect-ratio:1/1){.pool-card.up.back{scale:.78}}
.pool-card canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:3px;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.pool-card canvas+canvas{transform:rotateY(180deg)}
@media (prefers-reduced-motion:reduce){.pool-card,.pool-card *{transition-duration:.01s!important}}
`;
const HAND='"Kaiti SC",KaiTi,STKaiti,"Songti SC",serif';
/** The back: a line down the middle, a stamp, a postmark, and what somebody wrote. */
function drawBack(w:number,h:number):HTMLCanvasElement{
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d')!,u=w/664;g.fillStyle='#f7f5ec';g.fillRect(0,0,w,h);
  const age=g.createRadialGradient(w*.5,h*.45,w*.2,w*.5,h*.5,h*.72);age.addColorStop(0,'rgba(255,255,255,.55)');age.addColorStop(1,'rgba(196,186,150,.22)');g.fillStyle=age;g.fillRect(0,0,w,h);
  // it is written across, so the card is turned a quarter
  g.save();g.translate(w,0);g.rotate(Math.PI/2);const W=h,H=w;g.strokeStyle='rgba(40,96,124,.55)';g.lineWidth=1.6*u;g.beginPath();g.moveTo(W*.52,H*.12);g.lineTo(W*.52,H*.88);g.stroke();for(let i=0;i<4;i++){g.beginPath();g.moveTo(W*.57,H*(.52+i*.105));g.lineTo(W*.94,H*(.52+i*.105));g.stroke();}
  g.fillStyle='rgba(40,96,124,.72)';g.font=`500 ${15*u}px "Avenir Next","Century Gothic",Futura,sans-serif`;g.textAlign='center';g.fillText('P O S T   C A R D',W*.52,H*.075);g.textAlign='left';g.font=`400 ${12*u}px "Avenir Next","Century Gothic",Futura,sans-serif`;g.fillText('SKYLIGHT POOL  ·  ROOM 16',W*.06,H*.945);
  // the stamp: a round skylight over water
  const sx=W*.815,sy=H*.10,sw=W*.125,sh=H*.255;g.fillStyle='#fffef8';g.fillRect(sx-7*u,sy-7*u,sw+14*u,sh+14*u);g.fillStyle='#f7f5ec';for(let i=0;i<=11;i++)for(const y of [sy-7*u,sy+sh+7*u]){g.beginPath();g.arc(sx-7*u+(sw+14*u)*i/11,y,3.4*u,0,7);g.fill();}for(let i=0;i<=15;i++)for(const x of [sx-7*u,sx+sw+7*u]){g.beginPath();g.arc(x,sy-7*u+(sh+14*u)*i/15,3.4*u,0,7);g.fill();}
  const sky=g.createLinearGradient(0,sy,0,sy+sh);sky.addColorStop(0,'#0f8f9c');sky.addColorStop(.62,'#27b7c4');sky.addColorStop(.63,'#0c69b0');sky.addColorStop(1,'#1fb6d6');g.fillStyle=sky;g.fillRect(sx,sy,sw,sh);g.fillStyle='#2f86ea';g.beginPath();g.ellipse(sx+sw*.54,sy+sh*.27,sw*.33,sh*.145,0,0,7);g.fill();g.strokeStyle='#f3fbff';g.lineWidth=2*u;g.stroke();g.fillStyle='#ffffff';for(const [x,y,r] of [[.42,.31,.07],[.50,.29,.10],[.60,.31,.08]]){g.beginPath();g.arc(sx+sw*x,sy+sh*y,sw*r,0,7);g.fill();}
  g.strokeStyle='rgba(225,250,255,.85)';g.lineWidth=1.6*u;for(let k=0;k<4;k++){g.beginPath();for(let i=0;i<=24;i++){const x=sx+sw*(.08+.84*i/24),y=sy+sh*(.70+k*.07)+Math.sin(i*.9+k*1.7)*1.9*u;g[i?'lineTo':'moveTo'](x,y);}g.stroke();}
  // the postmark never got further than the hour
  g.save();g.translate(W*.775,H*.30);g.rotate(-.24);g.strokeStyle=g.fillStyle='rgba(24,54,92,.62)';g.lineWidth=2.2*u;for(const r of [47,37]){g.beginPath();g.arc(0,0,r*u,0,7);g.stroke();}g.textAlign='center';g.font=`600 ${19*u}px "Avenir Next",Futura,sans-serif`;g.fillText('10:42',0,7*u);g.font=`500 ${8.5*u}px "Avenir Next",Futura,sans-serif`;g.fillText('DREAMSHORE',0,-14*u);g.fillText('A M',0,23*u);for(let k=0;k<5;k++){g.beginPath();for(let i=0;i<=30;i++){const x=(52+i*4.2)*u,y=(-20+k*10+Math.sin(i*.55)*3.2)*u;g[i?'lineTo':'moveTo'](x,y);}g.stroke();}g.restore();
  g.fillStyle='#24456b';g.font=`400 ${35*u}px ${HAND}`;g.save();g.translate(W*.065,H*.30);g.rotate(-.022);g.fillText('我曾向往的地方。',0,0);g.font=`400 ${23*u}px ${HAND}`;g.fillStyle='rgba(36,69,107,.86)';for(const [i,t] of ['水是温的，天一直没有暗。','我把鞋放在了门口，','忘了是哪一扇门。'].entries())g.fillText(t,0,(66+i*43)*u);g.restore();
  g.font=`400 ${23*u}px ${HAND}`;for(const [i,t] of ['下一个','　　走到这里的人　收'].entries())g.fillText(t,W*.585,H*(.505+i*.105));g.restore();return c;
}
export interface CardHost{stage:PoolStage;phone:boolean;sound(kind:'card'):void;say(text:string):void}
export function createCard({stage,phone,sound,say}:CardHost){
  const W=phone?664:996,H=Math.round(W/.664),edge=Math.round(W*.038);
  let dom:{style:HTMLStyleElement;box:HTMLElement;front:HTMLCanvasElement}|undefined,wanted=false,busy=false,taken=false,held=false,seen=false,side:'front'|'back'='front',target:THREE.WebGLRenderTarget|undefined,gone=false;
  function build(){
    if(dom||typeof document==='undefined'||!document.head)return dom;const style=document.createElement('style');style.textContent=CSS;document.head.appendChild(style);
    const box=document.createElement('div');box.className='pool-card';box.setAttribute('role','img');box.setAttribute('aria-label','一张明信片');const inner=document.createElement('div'),front=document.createElement('canvas');front.width=W;front.height=H;const g=front.getContext('2d')!;g.fillStyle='#fbfaf4';g.fillRect(0,0,W,H);g.fillStyle='#1d8fa6';g.fillRect(edge,edge,W-edge*2,H-edge*2);inner.append(front,drawBack(W,H));box.append(inner);document.body.append(box);return dom={style,box,front};
  }
  async function print(renderer:THREE.WebGLRenderer){
    const t=target!,w=t.width,h=t.height,data=new Uint8Array(w*h*4);busy=true;try{await renderer.readRenderTargetPixelsAsync(t,0,0,w,h,data);}catch{if(!gone)renderer.readRenderTargetPixels(t,0,0,w,h,data);}t.dispose();target=undefined;busy=false;if(!dom||gone)return;
    const g=dom.front.getContext('2d')!,im=g.createImageData(w,h),row=w*4;for(let y=0;y<h;y++)im.data.set(data.subarray((h-1-y)*row,(h-y)*row),y*row);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;g.putImageData(im,edge,edge);taken=true;if(held)dom.box.classList.add('up');
  }
  return {
    get held(){return held;},get side(){return side;},get seen(){return seen;},
    take(){held=true;side='front';sound('card');say(seen?'照片里的水，好像动了一下。':'照片里的地方，就是你站着的地方。');seen=true;const d=build();d?.box.classList.remove('back');if(taken)d?.box.classList.add('up');else wanted=true;},
    turn(){side='back';sound('card');say('背面有字。');dom?.box.classList.add('back');},
    away(silent=false){if(!held)return;held=false;wanted=false;dom?.box.classList.remove('up');if(!silent){sound('card');say('放回了毛巾上。');}},
    update(dt:number){void dt;},
    /** Right after the frame: the photograph, taken once. */
    work(renderer:THREE.WebGLRenderer,graphics:GraphicsSettings){
      if(!wanted||busy||taken)return;wanted=false;const w=W-edge*2,h=H-edge*2;target=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false});
      const c=new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2*Math.atan(PICTURE.height/2/PICTURE.focal)),w/h,.08,3400);c.position.set(0,1.75,0);c.setViewOffset(w,h,0,h*(.5-PICTURE.horizon/PICTURE.height),w,h);c.updateMatrixWorld(true);c.updateProjectionMatrix();
      stage.remeter();stage.render(renderer,c,{...graphics,reflection:'full',bloom:'full'},target);stage.remeter();void print(renderer);
    },
    dispose(){gone=true;target?.dispose();dom?.box.remove();dom?.style.remove();dom=undefined;},
  };
}
export type PoolCard=ReturnType<typeof createCard>;
