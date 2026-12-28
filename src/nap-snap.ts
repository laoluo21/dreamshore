import * as THREE from 'three';
import type {GraphicsSettings} from './performance.ts';
import type {NapStage} from './nap-stage.ts';
import type {NapLife} from './nap-life.ts';

/**
 * 午安镇 · 傻瓜相机. The street in the viewfinder is empty. The print is not:
 * the same second is exposed twice, once as it is seen and once as it is,
 * and the second one comes up slowly, the way things do in a tray.
 */
const BASE=(import.meta as {env?:{BASE_URL?:string}}).env?.BASE_URL??'/';
export const EXPOSURES=36;
const CSS=`
@font-face{font-family:NapHand;src:url(${BASE}assets/nap-town/hand.woff2) format('woff2');font-display:swap}
.nap-finder{position:fixed;left:50%;top:50%;translate:-50% -50%;z-index:6;pointer-events:none;opacity:0;transition:opacity .45s}
.nap-finder.on{opacity:.86}
.nap-finder i{position:absolute;width:26px;height:18px;border:solid #fffdf2;border-width:0;filter:drop-shadow(0 0 2px #0007)}
.nap-finder i:nth-child(1){left:0;top:0;border-width:1.5px 0 0 1.5px}.nap-finder i:nth-child(2){right:0;top:0;border-width:1.5px 1.5px 0 0}
.nap-finder i:nth-child(3){left:0;bottom:0;border-width:0 0 1.5px 1.5px}.nap-finder i:nth-child(4){right:0;bottom:0;border-width:0 1.5px 1.5px 0}
.nap-finder b{position:absolute;left:50%;top:50%;width:46px;height:30px;translate:-50% -50%;border:solid #fffdf2b8;border-width:0 1.5px;border-radius:5px;filter:drop-shadow(0 0 2px #0006)}
.nap-finder span{position:absolute;bottom:9px;font:600 13px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.09em;color:#ffb35c;text-shadow:0 0 7px #ff7a1a90,0 0 2px #0009}
.nap-finder .d{right:15px}.nap-finder .n{left:15px;color:#fffdf2;text-shadow:0 0 3px #000a}
.nap-flash{position:fixed;inset:0;z-index:7;background:#fffdf6;opacity:0;pointer-events:none}
.nap-print{position:fixed;left:50%;bottom:0;z-index:8;width:min(620px,86vw,calc(74vh*1.32));translate:-50% 112%;rotate:-3deg;pointer-events:none;transition:translate 1.05s cubic-bezier(.2,.85,.25,1),rotate 1.4s cubic-bezier(.2,.85,.25,1);filter:drop-shadow(0 18px 34px #120a0670) drop-shadow(0 2px 5px #0005)}
.nap-print.up{translate:-50% calc(-50vh + 50%);rotate:-1.2deg}
.nap-print figure{margin:0;padding:3.2% 3.2% 0;background:linear-gradient(172deg,#fdfbf4,#f3eee1);border-radius:2px}
.nap-print div{position:relative;overflow:hidden;background:#d9cbb2;aspect-ratio:3/2;box-shadow:inset 0 0 0 1px #0001}
.nap-print canvas{position:absolute;inset:0;width:100%;height:100%;filter:contrast(1.05) saturate(1.06)}
.nap-print canvas.wet{opacity:0;filter:contrast(.4) brightness(1.6) sepia(.5);transition:opacity 1.5s ease,filter 2.4s ease}
.nap-print canvas.wet.dry{opacity:1;filter:contrast(1.05) saturate(1.06)}
.nap-print canvas.people{opacity:0;transition:opacity 3.4s cubic-bezier(.45,0,.4,1)}
.nap-print canvas.people.here{opacity:1}
.nap-print figcaption{min-height:2.6em;padding:.42em .3em .5em;font:400 clamp(17px,3.5vmin,27px)/1.35 NapHand,"Kaiti SC",KaiTi,STKaiti,cursive;color:#35415c;letter-spacing:.05em;clip-path:inset(0 100% 0 0);transition:clip-path 2.6s linear}
.nap-print figcaption.told{clip-path:inset(0 0 0 0)}
.nap-shutter{position:fixed;right:max(30px,env(safe-area-inset-right));bottom:228px;z-index:9;width:66px;height:66px;border-radius:50%;border:2px solid #fff6e6d0;background:radial-gradient(circle at 50% 42%,#f6f1e6e0 0 52%,#d8d0c0a8 54% 100%);color:#5a4636;font-size:12px;letter-spacing:2px;box-shadow:0 3px 18px #2213;touch-action:manipulation;display:none}
body.screen-mode.playing .nap-shutter.on{display:block}
body:not(.playing) .nap-finder,body.clean-view .nap-finder{opacity:0}
.nap-lids{position:fixed;inset:0;z-index:5;display:grid;place-content:center;pointer-events:none;text-align:center;font:400 clamp(17px,3.2vmin,25px)/2 "Songti SC",STSong,"Noto Serif SC",serif;letter-spacing:.22em;color:#fff3dc;text-shadow:0 0 22px #ffb27890}
.nap-lids p{margin:0;opacity:0;transition:opacity 1.6s}.nap-lids p.on{opacity:.94}
body.nap-dozing :is(.masthead,.location-label,.play-hint,.tools,.interaction,#touch-interact,#touch-pause){opacity:.2;transition:opacity 2.4s}body.nap-dozing :is(.tools,.interaction,#touch-interact,#touch-pause):is(:hover,:focus-within,:active){opacity:1;transition-duration:.3s}
@media (prefers-reduced-motion:reduce){.nap-print,.nap-print *{transition-duration:.01s!important}}
@media (max-height:480px){.nap-shutter{bottom:180px;width:54px;height:54px}}
`;
// the date the camera believes in, in seven little bars
const BARS:Record<string,string>={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
function stamp(g:CanvasRenderingContext2D,w:number,h:number){
  const s=h*.030,gap=s*.36;g.save();g.lineWidth=s*.155;g.lineCap='round';g.strokeStyle='#ffa347';g.shadowColor='#ff6a10';g.shadowBlur=s*.5;g.globalAlpha=.92;let x=w-h*.052;const y=h-h*.052;
  for(const c of [...'02 7 23'].reverse()){if(c===' '){x-=s*.55;continue;}x-=s*.62;const X=x,W=s*.56,p:Record<string,[number,number,number,number]>={a:[0,-1,1,-1],b:[1,-1,1,-.5],c:[1,-.5,1,0],d:[0,0,1,0],e:[0,-.5,0,0],f:[0,-1,0,-.5],g:[0,-.5,1,-.5]};g.beginPath();for(const k of BARS[c]){const [a,b,q,r]=p[k];g.moveTo(X+a*W-b*s*.10,y+b*s);g.lineTo(X+q*W-r*s*.10,y+r*s);}g.stroke();x-=gap*.5;}
  g.font=`600 ${s*.9}px ui-monospace,monospace`;g.fillStyle='#ffa347';g.fillText("'",x-s*.30,y-s*.35);g.restore();
}
export interface SnapHost{
  stage:NapStage;life:NapLife;phone:boolean;
  /** Who is in the picture, as the owner of the studio would write it on the back. */
  caption(camera:THREE.PerspectiveCamera):string;
  sound(kind:'shutter'|'film'|'print'):void;say(text:string):void;
}
export function createSnap(host:SnapHost){
  const {stage,life,phone}=host,W=phone?768:1080,H=phone?512:720;
  let dom:{style:HTMLStyleElement;finder:HTMLElement;flash:HTMLElement;print:HTMLElement;button:HTMLButtonElement;count:HTMLElement;lids:HTMLElement;words:HTMLElement}|undefined;
  let left=EXPOSURES,raise=0,step=0,wait=0,shown=0,target:THREE.WebGLRenderTarget|undefined,caption='',street:HTMLCanvasElement|undefined,people:HTMLCanvasElement|undefined,reading=0;
  const eye=new THREE.PerspectiveCamera(50,1.5,.06,900);const kept:HTMLCanvasElement[]=[];
  function build(){
    if(dom||typeof window==='undefined')return dom;const add=(tag:string,cls:string,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;document.body.appendChild(e);return e;};
    const style=document.createElement('style');style.textContent=CSS;document.head.appendChild(style);
    const finder=add('div','nap-finder','<i></i><i></i><i></i><i></i><b></b><span class="n"></span><span class="d">’02 7 23</span>'),flash=add('div','nap-flash'),print=add('div','nap-print'),button=add('button','nap-shutter','快门') as HTMLButtonElement,lids=add('div','nap-lids','<p></p>');button.type='button';button.setAttribute('aria-label','按下快门');finder.setAttribute('aria-hidden','true');print.setAttribute('role','status');lids.setAttribute('aria-live','polite');
    button.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();api.press();});return dom={style,finder,flash,print,button,count:finder.querySelector('.n')!,lids,words:lids.querySelector('p')!};
  }
  /** What the viewfinder covers, in pixels: it fits the window whichever way up that is. */
  const cover=()=>{const w=innerWidth,h=innerHeight,fh=Math.min(.76*h,.90*w/1.5);return {w:fh*1.5,h:fh,k:fh/h};};
  async function lift(renderer:THREE.WebGLRenderer,which:'street'|'people'){
    reading++;const data=new Uint8Array(W*H*4);
    try{await renderer.readRenderTargetPixelsAsync(target!,0,0,W,H,data);}catch{renderer.readRenderTargetPixels(target!,0,0,W,H,data);}
    const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d')!,im=g.createImageData(W,H),row=W*4;for(let y=0;y<H;y++)im.data.set(data.subarray((H-1-y)*row,(H-y)*row),y*row);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;g.putImageData(im,0,0);stamp(g,W,H);
    if(which==='street')street=c;else people=c;reading--;if(street&&people)hang();
  }
  function hang(){
    const d=build();if(!d||!street||!people)return;const f=document.createElement('figure'),box=document.createElement('div'),text=document.createElement('figcaption');street.className='wet';people.className='people';box.append(street,people);text.textContent=caption;f.append(box,text);d.print.replaceChildren(f);
    const [s,p]=[street,people];kept.push(p);if(kept.length>4)kept.shift();api.onPrint?.(p);street=people=undefined;shown=.001;void d.print.offsetWidth;d.print.classList.add('up');host.sound('print');
    const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;setTimeout(()=>s.classList.add('dry'),calm?0:520);setTimeout(()=>p.classList.add('here'),calm?600:2700);setTimeout(()=>text.classList.add('told'),calm?600:4300);
  }
  const drop=()=>{if(!dom)return;dom.print.classList.remove('up');shown=0;};
  const api={
    onPrint:undefined as ((c:HTMLCanvasElement)=>void)|undefined,
    get left(){return left;},get busy(){return step>0||reading>0||raise>0;},get reviewing(){return shown>0;},get kept(){return kept as readonly HTMLCanvasElement[];},
    /** How far the camera has come up to the eye, 0..1. */
    get lifted(){return raise>0?Math.sin(Math.min(1,(1-raise)*1.35)*Math.PI*.5):0;},
    load(){left=EXPOSURES;build();void life.people;},
    press(){
      if(life.held!=='camera'||api.busy)return;if(shown>0){drop();return;}
      if(!left){host.say('胶卷拍完了。还回照相馆，会有新的一卷。');return;}raise=1;step=0;
    },
    /** Called once a frame after the player's own picture is done. */
    work(renderer:THREE.WebGLRenderer,camera:THREE.PerspectiveCamera,graphics:GraphicsSettings){
      if(raise>0){const d=dom;if(raise<=.22&&step===0&&wait===0){step=1;wait=1;left--;host.sound('shutter');d?.flash.animate([{opacity:.0},{opacity:.82,offset:.12},{opacity:0}],{duration:420,easing:'ease-out'});
          eye.copy(camera,false);eye.aspect=1.5;eye.fov=2*Math.atan(cover().k*Math.tan(camera.fov*Math.PI/360))*180/Math.PI;eye.updateProjectionMatrix();eye.updateMatrixWorld(true);caption=host.caption(eye);}}
      if(!step)return;target??=new THREE.WebGLRenderTarget(W,H,{depthBuffer:false});const show=life.inHand(false),f=new THREE.Vector3();
      if(step===1){stage.render(renderer,eye,graphics,target);void lift(renderer,'street');step=2;}
      else{const g=life.people;g.visible=true;eye.getWorldDirection(f);stage.cast(renderer,g,eye.position.x+f.x*22,eye.position.z+f.z*17,58,44);g.position.x=0;stage.render(renderer,eye,graphics,target);void lift(renderer,'people');stage.cast(renderer,undefined);g.visible=false;step=0;}
      show();
    },
    update(dt:number,playing:boolean){
      if(raise>0){raise=Math.max(0,raise-dt*2.1);if(!raise)wait=0;}
      const d=dom;if(!d)return;const on=life.held==='camera'&&shown===0;if(d.finder.classList.contains('on')!==on)d.finder.classList.toggle('on',on);const b=life.held==='camera';if(d.button.classList.contains('on')!==b)d.button.classList.toggle('on',b);
      if(b){const c=cover();d.finder.style.width=c.w.toFixed(0)+'px';d.finder.style.height=c.h.toFixed(0)+'px';const n=String(left);if(d.count.textContent!==n)d.count.textContent=n;}
      if(shown>0&&playing){shown+=dt;if(shown>11.5)drop();}
    },
    /** Words on the inside of the eyelids. */
    /** A line of the dream; while the eyes are shut everything else on the screen steps back. */
    whisper(text:string,shut=false){const d=build();if(!d)return;document.body.classList.toggle('nap-dozing',shut);if(!text){d.words.classList.remove('on');return;}if(d.words.textContent!==text)d.words.textContent=text;d.words.classList.add('on');},
    /** The room is left: put everything away. */
    away(){if(!dom)return;raise=0;step=0;wait=0;shown=0;dom.finder.classList.remove('on');dom.button.classList.remove('on');dom.print.classList.remove('up');dom.words.classList.remove('on');},
    dispose(){target?.dispose();if(!dom)return;document.body.classList.remove('nap-dozing');for(const e of [dom.style,dom.finder,dom.flash,dom.print,dom.button,dom.lids])e.remove();dom=undefined;},
  };
  return api;
}
export type NapSnap=ReturnType<typeof createSnap>;
