import {courtyardGuide} from './courtyard-guide.ts';
import {createSleepTimer,sleepDurations} from './sleep-timer.ts';
import {isAppleMobile,isMillenniumRoom} from './ios-rendering';
import { footstepSurface } from './footsteps';
import { ANYWHERE_HOME, createAnywhereDoor } from './sunset-anywhere-door';
import { createSkyVoyages } from './sunset-sky-voyages';
import { TRANSIT_STOPS, nextTransitArrival } from './sunset-transit';
import { PORT_ROOMS } from './sunset-city-navigation';
import { ISLAND_DOCK } from './sunset-dock-layout';
import { cityShore } from './sunset-city-layout';
import { createCityLife } from './sunset-city-life';
import { createSunsetClimate } from './sunset-climate';
import { createBridgeWalk } from './sunset-bridge-walk';
import { createCoastalTram, TRAM_STOPS } from './sunset-tram';
import { createPassengerFerry } from './sunset-ferry';
import { createSunsetIsland, sunsetGroundAt } from './sunset-island';
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import type { RoomSeat } from './room-kit.ts';
import { resolveRoom, roomDetails } from './room-directory.ts';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createInterior } from './interior';
import { loadAuthoredSunset } from './sunset-authored';
import { loadAuthoredBay } from './bay-authored';
import { createExterior } from './exterior';
import { bakeSunsetProbe } from './sunset-probe';
import { bakeAquaProbe } from './aqua-probe';
import { createDriftingSky, SUNSET_DIRECTION } from './sunset-weather';
import { advanceWalk } from './walking.ts';
import { createScreenInput } from './screen-input';
import { Ambience } from './audio';
import { DreamGallery, type LocationId } from './dream-gallery';
import { frameHall, ROOM_DIRECTORY, type HallDestination, type DreamDoor } from './portals';
import { SoftBloomPass } from './soft-bloom';
import { openPreferences, type ControlMode } from './preferences';
import { PRESETS, parseGraphics, graphicsPreset, reflectionSize, applySceneGraphics, RateGate, FrameMonitor, GpuTimer, type GraphicsSettings, type GraphicsPreset } from './performance';
import './style.css';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const appleMobile=isAppleMobile(navigator.userAgent,navigator.platform,navigator.maxTouchPoints);
const touch = matchMedia('(pointer: coarse)').matches;
const preferences=openPreferences(touch);
const settings=preferences.values;
let {controlMode,graphics}=settings;
let started=false,playing=false,seated=false,cleanView=false;
let quality:'high'|'low'=graphics.resolution==='native'?'high':'low';
let lastTime = performance.now();
let ready = false;
let toastTimer: ReturnType<typeof setTimeout>;
const keys = new Set<string>();
const targetPosition = new THREE.Vector3();
const SUNSET_EYE_HEIGHT=1.95;
const home = new THREE.Vector3(-.65, SUNSET_EYE_HEIGHT, 4.5);
const savedPosition = home.clone();
const HOME_YAW=-.075,HOME_PITCH=-.045;
let yaw = HOME_YAW;
let pitch = HOME_PITCH;
const ambience = new Ambience(undefined,settings.muted);

const dreamCaptions: Partial<Record<LocationId, {hint:string; intro:string}>> = {
  sunset:{hint:'窗前中央通向观景平台 · 右侧楼梯可下岛',intro:'身后有两扇门。<br />粉色任意门通往远方，白色门通往梦境圆厅。'},
  'after-school':{hint:'沿着斑马线，走回那条放学的路',intro:'下课铃响过了。<br />路边那家小店还亮着灯。'},
  'last-train':{hint:'沿过道往前走，靠窗的座位都空着',intro:'午后四点二十分，车厢里只剩你一个人。<br />海水漫过铁轨，列车正开往昨天。'},
  'millennium-town':{hint:'穿过前方铁道道口是大转盘 · 商厦东侧可登钟楼天台',intro:'二〇〇二年盛夏午后两点四十，蝉鸣刚起。<br />绿皮特快正要经过十字道口，冰柜里还冰着橘子汽水。'},
  'skylight-pool':{hint:'水面映着天窗 · 池边随时可以跳下去',intro:'上午十点四十二分，水是温的。<br />这里很大，没有别人。'},
  'tidal-eye':{hint:'沿栏杆往身后走，可以到露台',intro:'清晨五点十七分，海水淹过了街道。<br />十七楼的电梯，还在等人。'},
  'nap-town':{hint:'走出门洞就是午安路 · 斜对面的照相馆开着门',intro:'二〇〇二年七月二十三日，星期二，大暑。<br />下午两点十七分，全镇都在午睡，只有你醒着。'},
  mistworks:{hint:'沿高架走进雾里 · 右侧有一部电话',intro:'清晨六点十九分，雨刚停。<br />高架上所有的车，都往雾里开。'},
  cableway:{hint:'沿栈道往前走，尽头是缆车站 · 十二号，往对岸',intro:'傍晚七点四十四分，雨刚停。<br />楼缝里还剩最后一点光，十二号缆车正从对面过来。'},
  'roche-limit':{hint:'坐着就好 · 想下车走走，随时可以',intro:'下午四点十四分，它占去了小半边天。<br />你坐在副驾驶上，山路一直往海边下去。'},
  lagoon:{hint:'到床边躺下，或去书桌前听听深海',intro:'海面在天花板上晃动。<br />蝠鲼绕了一圈，又游回你的窗前。'},
  horizon:{hint:'到窗前看海，或去桌边唤醒电脑',intro:'八月的早上，海风拉开了白纱。<br />电脑里还留着一封没读的信。'},
  autumn:{hint:'沿小路去看晚霞，右手边的秋千可以坐',intro:'晚风吹过芒草。<br />树下的秋千还在等你。'},
  velvet:{hint:'走近高脚椅，可以在吧台前坐下',intro:'那盏小灯还亮着。<br />吧台给你留了一个位置。'},
  nocturne:{hint:'走上红色舞台，在琴凳上坐下',intro:'城市的灯一盏一盏亮了起来。<br />最后一曲，留到午夜再弹。'},
  azure:{hint:'沿花廊走到海边，或坐到钢琴前',intro:'窗纱被海风轻轻吹起。<br />白色的鸟飞过了琴键。'},
};

function toast(message: string) {
  $('toast').textContent = message; $('toast').classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('show'), 3000);
}

async function boot() {
  $('enter-button').setAttribute('disabled','');$('quality-button').setAttribute('disabled','');
  const scene = new THREE.Scene();
  scene.userData.performanceSunset=true;
  scene.background = new THREE.Color('#8f6cbb');
  scene.fog = new THREE.FogExp2('#d19caa', .00115);
  const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, .08, 3400);
  camera.userData.primaryBayView=true;
  camera.position.copy(home); camera.rotation.order = 'YXZ';
  const renderer = new THREE.WebGLRenderer({ antialias: !appleMobile, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  function pixelRatio(destination:LocationId) {
    const requested=graphics.resolution==='native'?devicePixelRatio:Math.min(devicePixelRatio,1.5);
    return appleMobile ? Math.min(requested,isMillenniumRoom(destination)?1.25:1.75) : requested;
  }
  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(pixelRatio('sunset'));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.transmissionResolutionScale = graphics.transmission === 'full' ? 1 : .5;
  renderer.shadowMap.enabled = graphics.shadows !== 'off';
  renderer.shadowMap.autoUpdate = graphics.shadows === 'live';
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  $('world').appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', '可探索的晚霞观景房');

  const composer = new EffectComposer(renderer);
  // MSAA must be enabled on the postprocessing targets, not just the canvas.
  // Otherwise fine grout, glass rims and foliage remain visibly stair-stepped.
  composer.renderTarget1.samples = appleMobile ? 0 : 4;
  composer.renderTarget2.samples = appleMobile ? 0 : 4;
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .20, .6, 1.1);
  const softBloom = new SoftBloomPass();
  composer.addPass(bloom); composer.addPass(softBloom); composer.addPass(new OutputPass());
  bloom.enabled = graphics.bloom === 'full'; softBloom.enabled = graphics.bloom === 'soft';
  const monitor = new FrameMonitor(), gpuTimer = new GpuTimer(renderer);
  renderer.info.autoReset = false;
  const animationGate = new RateGate(), renderGate = new RateGate(), uiGate = new RateGate(), statsGate = new RateGate(), shadowGate = new RateGate();
  let samplingAfter = 0, previousDoors = '',preparingGraphics=false,graphicsRevision=0;

  const hemi = new THREE.HemisphereLight('#b9c3ef', '#564557', .57); scene.add(hemi);
  const sunLight = new THREE.DirectionalLight('#ffc18c', 3.0);
  sunLight.position.copy(SUNSET_DIRECTION).multiplyScalar(263);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  Object.assign(sunLight.shadow.camera, { left: -13, right: 13, top: 10, bottom: -10, near: 230, far: 300 });
  sunLight.shadow.bias = -.00025; sunLight.shadow.normalBias = .025;
  sunLight.shadow.radius = 3; sunLight.target.position.set(0, 0, 0); scene.add(sunLight, sunLight.target);
  $('loading-bar').style.width = '25%';
  // The game opens in the hall. Keep the large sunset city out of memory until its door is used.
  const gallery=new DreamGallery(scene,[],undefined,1,appleMobile);
  let changingRoom=false;
  let doorNearby:DreamDoor|null=null;
  let interior:ReturnType<typeof createInterior>;
  let exterior:ReturnType<typeof createExterior>;
  let passengerFerry:ReturnType<typeof createPassengerFerry>;
  let coastalTram:ReturnType<typeof createCoastalTram>;
  let cityLife:ReturnType<typeof createCityLife>;
  let skyVoyages:ReturnType<typeof createSkyVoyages>;
  let anywhereDoor:ReturnType<typeof createAnywhereDoor>;
  let climate:ReturnType<typeof createSunsetClimate>;
  let selectedTransport:typeof passengerFerry|typeof coastalTram;
  let sunsetReady=false;
  async function prepareSunset(){
    if(sunsetReady)return;
    const [authoredRoom,authoredBay,texture]=await Promise.all([
      loadAuthoredSunset(),loadAuthoredBay(),
      new THREE.TextureLoader().loadAsync(import.meta.env.BASE_URL+'assets/sunset-sky-v3.png'),
    ]);
    interior=createInterior(scene,authoredRoom);gallery.setSunsetEntrance(interior.colliders,interior.door);
    scene.userData.quality=quality;
    exterior = createExterior(scene, authoredBay);
    createSunsetIsland(scene);
    passengerFerry = createPassengerFerry(scene);
    coastalTram = createCoastalTram(scene);
    createBridgeWalk(scene);
    cityLife=createCityLife(scene);
    skyVoyages=createSkyVoyages(scene);
    anywhereDoor=createAnywhereDoor(scene,skyVoyages.vehicles);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.background = texture;
    scene.backgroundRotation.y = Math.PI / 2;
    scene.backgroundIntensity = .95;
    createDriftingSky(scene, texture);
    climate = createSunsetClimate(scene);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(texture).texture;
    pmrem.dispose();
    scene.environmentIntensity = .34;
    scene.environmentRotation.y = Math.PI / 2;
    bakeSunsetProbe(renderer,scene);
  
    selectedTransport=passengerFerry;sunsetReady=true;
  }
  let sunsetTime = 0;
  let pixelTime = 0;
  let ridingTransport = false;
  let transportInteraction = '';
  let ridingAirship=false;
  let waitUntil: number | null = null;
  const riderLocal = new THREE.Vector3();
  $('loading-bar').style.width = '65%';

  // A neutral environment for the hall and rooms without a local light probe.
  const dayCanvas = document.createElement('canvas'); dayCanvas.width = 256; dayCanvas.height = 128;
  const dayCtx = dayCanvas.getContext('2d')!; const dayGradient = dayCtx.createLinearGradient(0, 0, 0, 128);
  dayGradient.addColorStop(0, '#75bdf0'); dayGradient.addColorStop(.5, '#e2f5ff'); dayGradient.addColorStop(1, '#b8d8d1');
  dayCtx.fillStyle = dayGradient; dayCtx.fillRect(0, 0, 256, 128);
  const dayMap = new THREE.CanvasTexture(dayCanvas); dayMap.colorSpace = THREE.SRGBColorSpace; dayMap.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem=new THREE.PMREMGenerator(renderer);
  const dayEnvironment = pmrem.fromEquirectangular(dayMap).texture;
  dayEnvironment.userData.sharedLighting=true;
  dayMap.dispose(); pmrem.dispose();

  // One blended, soft planar reflection for the polished floor.
  const reflectorShader = (Reflector as typeof Reflector & { ReflectorShader: { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string } }).ReflectorShader;
  const reflectionShader = {
    uniforms: {...THREE.UniformsUtils.clone(reflectorShader.uniforms), reflectionOpacity: {value: .40}, clearFloor: {value: 0}},
    vertexShader: reflectorShader.vertexShader,
    fragmentShader: 'uniform float reflectionOpacity, clearFloor;\n' + reflectorShader.fragmentShader
      .replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
        vec2 uv = vUv.xy / vUv.w;
        vec2 blur = vec2(.0018, .0028) * (1.+.35*sin(uv.x*23.)*sin(uv.y*17.));
        vec4 base = texture2D(tDiffuse, uv) * .40;
        base += texture2D(tDiffuse, uv + vec2(blur.x, 0.)) * .15;
        base += texture2D(tDiffuse, uv - vec2(blur.x, 0.)) * .15;
        base += texture2D(tDiffuse, uv + vec2(0., blur.y)) * .15;
        base += texture2D(tDiffuse, uv - vec2(0., blur.y)) * .15;
      `)
      .replace('blendOverlay( base.rgb, color ), 1.0', 'mix(blendOverlay(base.rgb, color), base.rgb, clearFloor), reflectionOpacity'),
  };
  const initialReflectionSize=reflectionSize(innerWidth,innerHeight,renderer.getPixelRatio(),graphics.reflection);
  const reflection = new Reflector(new THREE.PlaneGeometry(12.1, 11.3), {
    color: 0xaaa1b2, textureWidth: initialReflectionSize[0], textureHeight: initialReflectionSize[1], clipBias: .003,
    multisample: 0, shader: reflectionShader,
  });
  reflection.rotation.x = -Math.PI / 2; reflection.position.set(0, -.008, .5);
  const reflectionMaterial = reflection.material as THREE.ShaderMaterial;
  reflectionMaterial.transparent = true; reflectionMaterial.depthWrite = false;
  reflection.visible = graphics.reflection !== 'off'; scene.add(reflection);
  const reflectionGate=new RateGate(), renderReflection=reflection.onBeforeRender.bind(reflection);
  let reflectionDirty=true,reflectionFrames=0;
  reflection.onBeforeRender=(...args)=>{
    reflectionFrames++;
    if(!reflectionDirty&&(reflectionFrames<Math.max(1,60/Number(graphics.reflectionRate))||!reflectionGate.due(performance.now(),Number(graphics.reflectionRate))))return;
    reflectionDirty=false;reflectionFrames=0;
    const scale=renderer.transmissionResolutionScale;
    if(graphics.reflection==='balanced')renderer.transmissionResolutionScale=Math.min(scale,.35);
    try{renderReflection(...args);}finally{renderer.transmissionResolutionScale=scale;}
  };

  $('loading-bar').style.width = '100%';
  $('loading-text').textContent = '正在准备光影…';
  applySceneGraphics(scene,graphics);
  renderer.info.reset();
  $('loading-text').textContent = '黄昏已经准备好了';

  syncGraphicsUi(); applySceneGraphics(scene,graphics);

  const sofaPosition = new THREE.Vector3(3, 1, -1);
  const arcadePosition = new THREE.Vector3(-4, 1, -2.6);
  let nearby: 'sofa' | 'arcade' | 'desk' | 'bench' | 'seat' | null = null;
  let arcadeMode = 0;
  let activeSeat:RoomSeat|undefined;
  function useSeat(seat?:RoomSeat){
    if(activeSeat?.desktop!==seat?.desktop){
      activeSeat?.desktop?.setActive(false);ambience.wearHeadphones(false);
      seat?.desktop?.setActive(true);
      if(seat?.desktop)ambience.wakeDesktop();
    }
    const framingChanged=!!activeSeat?.desktop!==!!seat?.desktop;
    activeSeat=seat;
    if(framingChanged){updateView();reflectionDirty=true;}
    document.body.classList.toggle('at-desktop',!!seat?.desktop);
    document.body.classList.toggle('room-seated',!!seat);
    document.body.classList.toggle('at-piano',!!seat?.instrument);
    const caption=dreamCaptions[gallery.location];
    if(caption)$('location-detail').textContent=seat?.desktop&&controlMode==='screen'?(gallery.location==='lagoon'?'轻触图鉴、水听器或信封':gallery.location==='millennium-town'?'轻触屏幕图标切换 QQ、千千静听或相册':'轻触屏幕里的相册、耳机或信封'):seat?.caption??(seat?.instrument
      ? controlMode==='screen'?'轻触琴键弹奏':'数字 1 至 8 弹奏 · E 起身'
      : seat ? gallery.location==='autumn'?'风吹过十月的芒草':gallery.location==='velvet'?'今夜的吧台还亮着灯':gallery.location==='azure'?'花影下的海风':'窗边的烛光席' : gallery.theme?.locationHint?.(camera.position)??caption.hint);
  }
  function computerAction(id:number){
    const pc=activeSeat?.desktop;
    if(!pc||!playing||!seated||changingRoom)return;
    pc.choose(id);
    ambience.wearHeadphones(pc.headphones);
  }
  function playNote(midi:number){
    const instrument=activeSeat?.instrument;
    if(!instrument || !seated || !playing || changingRoom)return;
    instrument.press(midi);ambience.playPianoKey(midi);
  }
  let savedYaw = 0;
  let savedPitch = 0;
  const canvas = renderer.domElement;
  let overview=false;
  let approach:{from:THREE.Vector3;to:THREE.Vector3;seconds:number;elapsed:number}|undefined;
  let glanceTime:number|undefined;
  function lookAround(dx:number,dy:number,scale:number){
    if(dx||dy){approach=undefined;glanceTime=undefined;}
    const deltaYaw=-dx*scale*settings.sensitivity,deltaPitch=-dy*scale*settings.sensitivity;
    if(ridingAirship && gallery.theme?.airship){
      gallery.theme.airship.lookAround(deltaYaw,deltaPitch);
    }else{
      yaw+=deltaYaw;
      pitch=THREE.MathUtils.clamp(pitch+deltaPitch,-1.1,1.1);
    }
  }
  const screenInput = createScreenInput(canvas, (dx,dy)=>lookAround(dx,dy,.003));

  function startOverviewAction(){
    if(!overview || !ready || changingRoom || gallery.openingHallDoor || preparingGraphics || cleanView || !$('settings').hidden)return false;
    if(!playing){
      void ambience.start().then(syncSoundUi).catch(()=>{});
      setPlaying(true);
    }
    return true;
  }
  function lockForWalk(){
    if(controlMode==='keyboard' && !document.pointerLockElement){
      try { void canvas.requestPointerLock()?.catch(()=>{}); } catch { /* Drag-to-look stays available. */ }
    }
  }
  function selectRoom(destination:HallDestination){
    if(!startOverviewAction())return;
    lockForWalk();
    gallery.openHallDoor(destination);
  }
  for(const room of ROOM_DIRECTORY){
    const button=document.createElement('button'),number=document.createElement('span');
    button.type='button';number.textContent=room.number;
    button.append(number,document.createTextNode(room.name));
    button.addEventListener('click',()=>selectRoom(room.id));
    $('hall-rooms').append(button);
  }
  // Intersect the actual doorway planes. Static scene batches do not retain mesh IDs.
  const tapStart=new THREE.Vector2();
  canvas.addEventListener('pointerdown',event=>tapStart.set(event.clientX,event.clientY));
  canvas.addEventListener('pointerup',event=>{
    const instrument=activeSeat?.instrument;
    const pc=activeSeat?.desktop;
    if((!instrument&&!pc)||!seated||!playing||changingRoom||event.button!==0)return;
    if(Math.hypot(event.clientX-tapStart.x,event.clientY-tapStart.y)>8)return;
    const screen=new THREE.Vector2();
    if(document.pointerLockElement!==canvas){
      const r=canvas.getBoundingClientRect();
      screen.set(2*(event.clientX-r.left)/r.width-1,1-2*(event.clientY-r.top)/r.height);
    }
    const ray=new THREE.Raycaster();ray.setFromCamera(screen,camera);
    if(pc){
      const id=pc.pick(ray);
      if(id!==undefined)computerAction(id);return;
    }
    const key=instrument?.pick(ray);
    if(key!==undefined)playNote(key);
  });
  // Whatever is in the hand goes off on a click. Without pointer lock a click is also how the view is dragged, so F and the touch button cover that.
  canvas.addEventListener('pointerdown',event=>{
    if(event.button===0&&document.pointerLockElement===canvas&&playing&&!changingRoom)gallery.theme?.handheld?.press();
  });
  canvas.addEventListener('click',event=>{
    if(!overview || changingRoom || Math.hypot(event.clientX-tapStart.x,event.clientY-tapStart.y)>8)return;
    const rect=canvas.getBoundingClientRect();
    const pointer=new THREE.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    const picker=new THREE.Raycaster();picker.setFromCamera(pointer,camera);
    const hit=new THREE.Vector3();
    for(const [id,door] of gallery.hall.doors){
      const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(door.normal,door.center);
      if(!picker.ray.intersectPlane(plane,hit) || hit.y<0 || hit.y>4.26)continue;
      if(Math.hypot(hit.x-door.center.x,hit.z-door.center.z)<=1.28){selectRoom(id);return;}
    }
    if(ready && !ambience.enabled)void ambience.start().then(syncSoundUi).catch(()=>{});
  });
  $('hall-walk').addEventListener('click',()=>{
    if(!startOverviewAction())return;
    overview=false;camera.clearViewOffset();
    $('location-detail').textContent='开门即可进入 · 点左上角返回选房';
    camera.position.set(0,1.7,0);targetPosition.copy(camera.position);
    resize();applyUi();lockForWalk();
  });
  function applyUi() {
    document.body.classList.toggle('playing', playing);
    document.body.classList.toggle('on-airship',ridingAirship);
    document.body.classList.toggle('hall-overview',overview);
    $('hall-picker').hidden=!overview;
    const screen = controlMode === 'screen';
    document.body.classList.toggle('screen-mode', screen);
    $('play-hint').hidden = !playing || screen || overview;
    $('screen-controls').hidden = !playing || !screen || overview;
    $('keyboard-hint').hidden = screen;
    $('screen-hint').hidden = !screen;
    ($('control-select') as HTMLSelectElement).value = controlMode;
    document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.control === controlMode));
    });
    $('control-button').setAttribute('aria-pressed', String(screen));
    $('control-button').setAttribute('aria-label', screen ? '切换到键鼠操控' : '切换到屏幕操控');
    $('control-button').title = screen ? '切换到键鼠操控' : '切换到屏幕操控';
    screenInput.setState(playing && !overview, screen);
    $('intro').setAttribute('aria-hidden', String(playing || overview));
    $('intro').inert = playing || overview;
    $('enter-button').tabIndex = playing ? -1 : 0;
    if (!playing || overview) { $('interaction').hidden = true; nearby = null; doorNearby = null; }
  }
  function setPlaying(value: boolean) {
    playing = value; keys.clear(); applyUi();
    if(value)monitor.reset(); samplingAfter=performance.now()+1000; renderGate.reset(); lastTime=performance.now();
    if (playing) { started = true; $('settings').hidden = true; }
    else if (started) {
      $('intro-title').innerHTML = '梦境，<br />还在<span>等你。</span>';
      $('enter-button').querySelector('span')!.textContent = '继续漫游';
    }
  }
  function pause() {
    gallery.cancelHallEntry();
    setCleanView(false);
    if (document.pointerLockElement) document.exitPointerLock();
    setPlaying(false);
  }
  async function enter() {
    if (!ready) return;
    void ambience.start().then(syncSoundUi).catch(() => toast('点击声音按钮开启音乐。'));
    setPlaying(true);
    if (!overview && controlMode === 'keyboard') {
      try { await renderer.domElement.requestPointerLock(); }
      catch { toast('按住画面拖动环视，WASD 移动'); }
    }
  }
  const streetGuide=courtyardGuide();
  const letter=document.createElement('aside');
  letter.className='counter-letter';letter.hidden=true;
  letter.setAttribute('role','status');
  letter.innerHTML='<small>给你</small><p>你说过好多次的那家店，<br>我终于找到啦。</p><p>双响炮，给你。<br>今天我来接你放学。</p><span>♡</span>';
  document.body.append(letter);
  function renderWorld() {
    const theme=gallery.theme;
    if(theme?.render) theme.render(renderer,camera,graphics,seated);
    else composer.render();
  }
  async function switchLocation(destination: LocationId, resetView = false) {
    if (changingRoom) return;
    gallery.cancelHallEntry();
    letter.hidden=true;
    approach=undefined;glanceTime=undefined;
    const transitionStarted=performance.now();
    anywhereDoor?.reset();
    ridingAirship=false;
    ridingTransport = false; transportInteraction = ''; waitUntil = null; selectedTransport = passengerFerry;
    changingRoom = true; keys.clear(); screenInput.clear(); doorNearby = null;
    $('room-transition').classList.add('visible');
    $('transition-name').textContent = destination === 'hall' ? '梦境圆厅' : roomDetails(destination).name;
    try {
      await new Promise(resolve => setTimeout(resolve, 240));
      reflection.removeFromParent();
      const ratio=pixelRatio(destination);
      if(renderer.getPixelRatio()!==ratio){
        renderer.setPixelRatio(ratio);composer.setPixelRatio(ratio);
      }
      if(destination==='sunset')await prepareSunset();
      const leavingSchool=gallery.location==='after-school';
      const arrival = await gallery.travel(destination);
      overview=destination==='hall';
      if(overview&&leavingSchool&&cleanView)setCleanView(false);
      if(overview && document.pointerLockElement)document.exitPointerLock();
      camera.clearViewOffset();
      const lagoon=destination==='lagoon',brightSuite=lagoon||destination==='horizon';
      if (destination !== 'sunset' && (!gallery.theme?.render || destination==='after-school')) {
        arrival.scene.environment = arrival.scene.userData.environmentTexture ?? dayEnvironment;
        arrival.scene.environmentIntensity = destination === 'aqua' ? 1.15 : brightSuite?.71:destination==='after-school'?.145:.5;
      }
      renderer.transmissionResolutionScale=graphics.transmission==='full'||destination==='aqua'?1:.5;
      applySceneGraphics(arrival.scene,graphics);
      renderer.toneMapping=brightSuite?THREE.NeutralToneMapping:THREE.ACESFilmicToneMapping;
      if (destination === 'aqua'||brightSuite) bakeAquaProbe(renderer, arrival.scene);
      // Warm shaders, texture uploads and environment conversions behind the transition veil.
      $('transition-name').textContent='正在准备光影…';
      await renderer.compileAsync(arrival.scene,camera);
      renderPass.scene = arrival.scene;
      if(gallery.theme?.render||brightSuite){
        pixelTime=lagoon?(playing?0:1.33):.41;
        gallery.theme?.update(pixelTime);
      }
      ambience.setLocation(destination);
      $('audio-track-title').textContent = `声音 · ${ambience.soundtrackTitle}`;
      // Keep the mirror inside the sill when looking down over the cliff.
      if(lagoon){
        reflection.position.set(0,.004,1.72);
        reflection.scale.set(7.72/12.1,8.72/11.3,1);
      }else if(brightSuite){
        reflection.position.set(-1.093,.005,2.688);
        reflection.scale.set(6.012/12.1,6.825/11.3,1);
      }else{
        reflection.position.set(0,-.008,.5);reflection.scale.setScalar(1);
      }
      reflectionMaterial.uniforms.clearFloor.value=Number(brightSuite);
      reflection.renderOrder=brightSuite?-2:0;
      arrival.scene.add(reflection);
      reflection.visible = graphics.reflection !== 'off' && destination !== 'hall' && destination!=='after-school' && !gallery.theme?.render && !isMillenniumRoom(destination); reflectionDirty=true;
      renderer.shadowMap.needsUpdate=true; previousDoors=''; animationGate.reset();
      reflectionMaterial.uniforms.reflectionOpacity.value = destination === 'sunset' ? .40 : destination === 'aqua' ? .19 : lagoon?.325:brightSuite?.495:.15;
      renderer.toneMappingExposure = destination === 'sunset' ? .95 : destination === 'aqua' ? .98 : brightSuite?1.03:.93;
      camera.position.copy(resetView ? home : arrival.position);
      const startKey=!ready?new URL(location.href).searchParams.get('start'):null;
      const views=gallery.theme?.startViews;
      const start=startKey&&views&&Object.hasOwn(views,startKey)?views[startKey]:undefined;
      if(start)camera.position.set(...start.position);
      const track=start?undefined:gallery.theme?.entry?.approach;
      if(track&&(playing||gallery.theme?.perspective)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        approach={from:new THREE.Vector3(...track.from),to:arrival.position.clone(),seconds:track.seconds,elapsed:0};
        camera.position.copy(approach.from);
      }
      yaw = resetView ? HOME_YAW : start?.yaw??arrival.yaw; pitch = resetView ? HOME_PITCH : start?.pitch??arrival.pitch;
      updateView();
      const glance=start?undefined:gallery.theme?.entry?.glance;
      if(glance){
        ({yaw,pitch}=glance.at(0,camera.aspect));
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)glanceTime=0;
      }
      camera.rotation.set(pitch,yaw,0,'YXZ');
      seated = false; useSeat(); nearby = null; targetPosition.copy(camera.position);
      // Some rooms begin in a seat, which may already be moving.
      const aboard=start?undefined:gallery.theme?.entry?.aboard?.(matchMedia('(prefers-reduced-motion: reduce)').matches);
      if(aboard){
        savedPosition.copy(camera.position);savedYaw=yaw;savedPitch=pitch;
        seated=true;targetPosition.copy(aboard.position);camera.position.copy(aboard.position);
        yaw=aboard.yaw;pitch=aboard.pitch;camera.rotation.set(pitch,yaw,0,'YXZ');useSeat(aboard);
      }
      document.body.classList.toggle('horizon',brightSuite);
      document.body.classList.toggle('after-school',destination==='after-school');
      document.body.classList.toggle('last-train',destination==='last-train');
      document.body.classList.toggle('nap-town',destination==='nap-town');
      document.body.classList.toggle('skylight-pool',destination==='skylight-pool');
      document.body.classList.toggle('tidal-eye',destination==='tidal-eye');
      document.body.classList.toggle('mistworks',destination==='mistworks');
      document.body.classList.toggle('cableway',destination==='cableway');
      syncPerspective();
      document.body.classList.toggle('roche-limit',destination==='roche-limit');
      document.body.classList.toggle('daylight', !['sunset','online','velvet','nocturne','after-school'].includes(destination)&&(gallery.theme?.daylight?.()??true));
      $('location-name').textContent = arrival.name;
      $('location-detail').textContent = (start&&gallery.theme?.locationHint?.(camera.position)) ?? dreamCaptions[destination]?.hint ?? (destination === 'hall' ? '点选门或房名进入' : destination === 'courtyard' ? '院门右侧可搭乘槐荫号飞艇' : destination === 'online' ? '沿着小路去江边，左边的长椅还空着' : destination === 'school' ? '左边是操场，右边是篮球场 · 穿过池塘边的回廊去教室' : '身后的门可以返回圆厅');
      streetGuide.enter(arrival.scene.userData.streetDirectory);
      $('world-time').textContent = gallery.theme?.clockLabel?.() ?? arrival.time;
      $('world-description').textContent = arrival.name;
      $('scene-number').textContent = arrival.english;
      $('scene-description').textContent = destination === 'hall' ? '每一扇门，都是另一个梦境' : arrival.name;
      $('intro-copy').innerHTML = dreamCaptions[destination]?.intro ?? (destination === 'hall' ? '房门沿前方展开，点选想去的房间。' : destination === 'courtyard' ? '院门右侧是槐荫号飞艇站。<br />看门口的街坊图，去公园走走，或登艇看屋顶。' : destination === 'online' ? '二〇〇四年夏天，晚上九点三十六分。<br />江面上，最后一班游船正从桥下经过。' : destination === 'school' ? '二〇〇一年六月，放学铃刚刚响过。<br />小卖部的冰柜里，还剩最后几支绿豆冰棍。' : '这里没有任务，只有窗外的世界。<br />身后的门，通向梦境圆厅。');
      canvas.setAttribute('aria-label', `${arrival.name} · 可行走的三维梦境`);
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      renderer.info.reset();renderWorld();
      await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
      if(!overview&&!glance&&(playing||(!brightSuite&&destination!=='after-school')))toast(`已抵达 · ${arrival.name}`);
    } catch (error) {
      if(overview && document.pointerLockElement)document.exitPointerLock();
      console.error('Room transition failed:', error); gallery.scene.add(reflection); toast('这扇门暂时没有打开，请再试一次。');
    } finally {
      keys.clear(); screenInput.clear(); $('room-transition').classList.remove('visible'); changingRoom = false;
      $('world').dataset.transitionMs=String(Math.round(performance.now()-transitionStarted));
      $('world').dataset.transitionCache=String(gallery.lastTravelCacheHit);
      applyUi();monitor.reset();samplingAfter=performance.now()+1000;lastTime=performance.now();
    }
  }
  async function reset() {
    if (changingRoom) return;
    await switchLocation('hall');
    keys.clear(); screenInput.clear();
    $('settings').hidden = true; toast('回到了梦境圆厅。');
  }

  // Use the same target for keyboard, touch and the interaction prompt.
  function selectSunsetDoor(p:THREE.Vector3,look:THREE.Vector3){
    doorNearby=gallery.nearbyDoor(p,look);
    if(ridingTransport || seated || !anywhereDoor.near(p,look,gallery.sunsetDoor.center))return false;
    doorNearby=null;
    return true;
  }
  function interact() {
    if (!playing || overview || changingRoom || preparingGraphics) return;
    const keepsake=gallery.theme?.keepsake;
    if(keepsake?.prompt(camera.position,camera.getWorldDirection(forward))){
      keepsake.use();letter.hidden=!keepsake.reading;
      if(gallery.location==='millennium-town'){
        ambience.townCue('soda');
        toast(keepsake.carrying?'拿了一瓶冰镇橘子汽水，瓶壁还挂着水珠。':'把橘子汽水轻轻放回了冰柜。');
      }
      return;
    }
    const props=gallery.theme?.props;
    if(!doorNearby&&props?.prompt(camera.position,camera.getWorldDirection(forward))){
      const {message,sound,townSound}=props.use();
      toast(message);if(sound)ambience.trainCue(sound);if(townSound)ambience.townCue(townSound);
      return;
    }
    const airship=gallery.theme?.airship;
    if(airship && (ridingAirship || (airship.canBoard(camera.position) && !doorNearby))){
      ridingAirship=!ridingAirship;
      applyUi();
      if(ridingAirship){
        airship.beginTour();
        airship.passengerPosition(camera.position);
        ({yaw,pitch}=airship.passengerView(camera.position,0));
      }else{
        airship.landingPosition(camera.position);
        yaw=0;pitch=0;
      }
      targetPosition.copy(camera.position);walkVelocity.set(0,0);keys.clear();screenInput.clear();
      $('location-detail').textContent=ridingAirship?'槐荫号 · 地标随机巡游':'院门看街坊总图 · 设置里可查五片街坊';
      transportInteraction='';
      toast(ridingAirship?'已登艇 · 随机环游院内地标，拖动可环顾':'已回到院门飞艇站');
      return;
    }
    if (gallery.location === 'sunset' && selectSunsetDoor(camera.position,camera.getWorldDirection(forward))) {
      anywhereDoor.toggle();
      toast(anywhereDoor.state().opened ? `门后是 · ${anywhereDoor.state().away ? '落日未眠' : anywhereDoor.state().destination} · 向前穿门` : '门关上了，下次打开会遇见另一处风景。');
      return;
    }
    if (gallery.location === 'sunset' && waitUntil !== null && !ridingTransport) {
      sunsetTime = waitUntil + .05;
      passengerFerry.update(sunsetTime); coastalTram.update(sunsetTime);
      waitUntil = null; transportInteraction = '';
      keys.clear(); screenInput.clear();
      toast('坐着看了一会儿海，下一班已经靠站。');
      return;
    }
    if (gallery.location === 'sunset' && transportInteraction) {
      const state = selectedTransport.state();
      if (!state.docked) return;
      ridingTransport = !ridingTransport;
      camera.position.copy(ridingTransport ? selectedTransport.boardingPoint() : selectedTransport.shorePoint());
      camera.position.y += SUNSET_EYE_HEIGHT;
      targetPosition.copy(camera.position);
      keys.clear(); screenInput.clear();
      toast(selectedTransport === coastalTram ? ridingTransport ? '已登上滨海电车 · 到站后在车门按 E 下车' : `已抵达 · ${TRAM_STOPS[state.dock].name}` : ridingTransport ? '已登船 · 甲板可以走动，靠岸后在舷门按 E 下船' : state.dock === 0 ? '已抵达近岛 · 沿步道返回黄昏房' : '已抵达暮湾 · 前方是候船厅与港仓唱片馆');
      transportInteraction = '';
      return;
    }
    if (gallery.location==='hall'){
      const selection=gallery.nearbyDoor(camera.position,camera.getWorldDirection(forward));
      if(selection?.destination)gallery.openHallDoor(selection.destination);
      return;
    }
    if (doorNearby && !seated) {
      doorNearby.toggle();
      toast(doorNearby.opened ? '门开了，向前走进去。' : '门轻轻关上了。');
      return;
    }
    if (seated) {
      // A seat that has travelled says where one gets off.
      const down=activeSeat?.leave?.();
      if(down){savedPosition.copy(down.position);savedYaw=down.yaw;savedPitch=down.pitch;}
      screenInput.clear();seated = false; useSeat(); camera.position.copy(savedPosition); targetPosition.copy(savedPosition); yaw = savedYaw; pitch = savedPitch;
      toast(down?.toast??'站起来，继续逛逛。');
    } else if (nearby === 'seat') {
      const seat=gallery.theme?.seat?.(camera.position);
      if(!seat)return;
      savedPosition.copy(camera.position); savedYaw=yaw; savedPitch=pitch;
      screenInput.clear(); seated=true; targetPosition.copy(seat.position);
      yaw=seat.yaw; pitch=seat.pitch; useSeat(seat);
    } else if (nearby === 'bench') {
      const seat=gallery.theme?.benchSeat?.(camera.position);
      if(!seat)return;
      savedPosition.copy(camera.position); savedYaw=yaw; savedPitch=pitch;
      screenInput.clear(); seated=true; targetPosition.copy(seat);
      yaw=Math.atan2(seat.x,36); pitch=.025;
    } else if (nearby === 'desk') {
      const seat=gallery.theme?.deskSeat?.(camera.position);
      if(!seat)return;
      savedPosition.copy(camera.position); savedYaw=yaw; savedPitch=pitch;
      screenInput.clear(); seated=true;targetPosition.copy(seat);
      yaw=Math.atan2(seat.x,seat.z+48.18);pitch=.07;
      toast('四年级二班 · 你的座位还在。');
    } else if (nearby === 'sofa') {
      savedPosition.copy(camera.position); savedYaw = yaw; savedPitch = pitch;
      screenInput.clear();seated = true; targetPosition.set(1.7, 1.6, .35); yaw = .38; pitch = .025;
      toast('坐一会儿吧，时间很充裕。');
    } else if (nearby === 'arcade') {
      arcadeMode = (arcadeMode + 1) % 3;
      scene.userData.arcadeMode = arcadeMode;
      toast(['街机 · 落日频道', '街机 · 星海频道', '街机 · 梦境频道'][arcadeMode]);
    }
  }
  const sleepDialog=$<HTMLDialogElement>('sleep-ended');
  const sleepSelect=$<HTMLSelectElement>('sleep-duration');
  for(const n of sleepDurations)sleepSelect.add(new Option(n+' 分钟',String(n)));
  sleepSelect.value=String(settings.sleepMinutes);
  sleepSelect.addEventListener('change',()=>preferences.save({sleepMinutes:Number(sleepSelect.value)}));
  let lastWake='';
  const bedtime=createSleepTimer({
    now:Date.now,
    request:navigator.wakeLock?()=>navigator.wakeLock.request('screen'):undefined,
    changed(){
      const seconds=bedtime.remaining();
      if(bedtime.active)ambience.setSleepLevel(Math.min(1,seconds/10));
      const time=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
      const wake=bedtime.wake;
      const status=wake==='held'?'正在保持亮屏':wake==='unavailable'?'系统未允许保持亮屏':'正在申请保持亮屏';
      $('sleep-status').textContent=bedtime.active?'剩余 '+time+' · '+status:'保持亮屏，到时暂停声音和画面，恢复系统自动锁屏。';
      $('sleep-start').textContent=bedtime.active?'重新计时':'开始定时';
      $('sleep-cancel').hidden=!bedtime.active;
      $('sleep-retry').hidden=!bedtime.active || wake!=='unavailable' || !navigator.wakeLock;
      if(wake==='unavailable' && lastWake!==wake)toast('睡眠定时继续，系统暂未允许保持亮屏。');
      lastWake=wake;
    },
    expired(){
      pause();$('settings').hidden=true;ambience.suspendForSleep();
      if(!sleepDialog.open)sleepDialog.showModal();
    }
  });
  bedtime.cancel();
  $('sleep-start').addEventListener('click',()=>{
    bedtime.start(Number(sleepSelect.value));void enter();
  });
  $('sleep-cancel').addEventListener('click',()=>{bedtime.cancel();ambience.setSleepLevel(1);});
  $('sleep-retry').addEventListener('click',()=>bedtime.retry());
  sleepDialog.addEventListener('cancel',event=>event.preventDefault());
  $('sleep-resume').addEventListener('click',()=>{
    sleepDialog.close();ambience.setSleepLevel(1);ambience.setActive(true);void enter();
  });
  $('enter-button').addEventListener('click', enter);
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement && playing && !overview && controlMode === 'keyboard') pause();
  });
  document.addEventListener('pointerlockerror', () => toast('按住画面拖动环视，WASD 移动'));
  $('home-button').addEventListener('click', e => { e.preventDefault(); pause(); reset(); });
  $('reset-button').addEventListener('click', reset);
  function syncPerspective(){
    const pov=gallery.theme?.perspective,button=$('perspective-button');
    button.hidden=!pov;
    const label=pov?.first?'切换到跟随视角':'切换到第一人称';
    button.title=label+' · V';button.setAttribute('aria-label',label);button.setAttribute('aria-pressed',String(!!pov?.first));
    document.body.classList.toggle('following-walker',!!pov&&!pov.first);
  }
  function changePerspective(){
    const pov=gallery.theme?.perspective;
    if(!pov||changingRoom||seated)return;
    pov.toggle();syncPerspective();
    toast(pov.first?'第一人称视角':'跟随视角');
  }
  $('perspective-button').addEventListener('click',changePerspective);
  $('touch-pause').addEventListener('click', pause);
  $('touch-interact').addEventListener('click', interact);
  $('portal-return').addEventListener('click',()=>{
    if(gallery.location!=='sunset'||!anywhereDoor.state().away||changingRoom)return;
    const arrival=anywhereDoor.returnHome(camera.position);
    ridingTransport=false;seated=false;waitUntil=null;keys.clear();screenInput.clear();walkVelocity.set(0,0);
    yaw=arrival.yaw;pitch=0;targetPosition.copy(camera.position);toast('已回到落日未眠的任意门旁。');
  });
  document.addEventListener('keydown', e => {
    if(sleepDialog.open)return;
    const input=e.target as HTMLElement;
    if(input.matches('input,select') && !(input.id==='flight-speed' && ['KeyE','Escape','KeyH'].includes(e.code)))return;
    if (!overview && ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code) && playing) e.preventDefault();
    if(activeSeat?.desktop&&playing&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&/^Digit[0-3]$/.test(e.code)){
      computerAction(Number(e.code.slice(-1)));return;
    }
    if(activeSeat?.instrument && playing && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && /^Digit[1-8]$/.test(e.code)){
      playNote([60,62,64,65,67,69,71,72][Number(e.code.slice(-1))-1]);return;
    }
    if (e.code === 'KeyV' && !e.repeat && !e.metaKey && !e.ctrlKey && playing)changePerspective();
    if (e.code === 'KeyH' && !e.repeat) setCleanView(!cleanView);
    if (e.code === 'Escape' && playing) pause();
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'KeyF' && !e.repeat && playing && !changingRoom) gallery.theme?.handheld?.press();
    if (e.code === 'KeyR' && playing && !e.repeat) reset();
    keys.add(e.code);
  });
  document.addEventListener('keyup', e => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); screenInput.clear(); if (playing) pause(); });
  function syncVisibility(){
    bedtime.setVisible(!document.hidden);ambience.setActive(!document.hidden && !sleepDialog.open); if (document.hidden && playing) pause();
  }
  document.addEventListener('visibilitychange',syncVisibility);
  window.addEventListener('pageshow',syncVisibility);

  canvas.addEventListener('pointermove', event => {
    if (!playing || overview || changingRoom || document.pointerLockElement !== canvas) return;
    lookAround(event.movementX,event.movementY,.0018);
  });
  async function changeControlMode(mode: ControlMode) {
    controlMode = mode;
    if(activeSeat)useSeat(activeSeat);
    keys.clear();
    preferences.save({controlMode:mode});
    applyUi();
    if (mode === 'screen' && document.pointerLockElement) document.exitPointerLock();
    if (mode === 'keyboard' && playing && !overview) {
      try { await canvas.requestPointerLock(); } catch { toast('按住画面拖动环视，WASD 移动'); }
    }
    if (!playing || mode === 'screen') toast(mode === 'screen' ? '屏幕操控 · 长按方向键移动，拖动画面环视' : '键鼠操控 · WASD 移动，鼠标环视');
  }
  document.querySelectorAll<HTMLButtonElement>('[data-control]').forEach(button => {
    button.addEventListener('click', () => changeControlMode(button.dataset.control as ControlMode));
  });
  $('control-select').addEventListener('change', event => changeControlMode((event.target as HTMLSelectElement).value as ControlMode));
  $('control-button').addEventListener('click', () => changeControlMode(controlMode === 'screen' ? 'keyboard' : 'screen'));
  applyUi();

  function syncSoundUi() {
    const on = ambience.enabled;
    $('sound-button').classList.toggle('active', on);
    $('sound-button').setAttribute('aria-label', on ? '关闭音乐与音效' : '开启音乐与音效');
    $('sound-button').title = on ? '关闭音乐与音效' : '开启音乐与音效';
    $('sound-waves').setAttribute('d', on ? 'M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14' : 'm16 9 5 6m0-6-5 6');
    $('audio-track-title').textContent = `声音 · ${ambience.soundtrackTitle}`;
  }
  $('sound-button').addEventListener('click', async () => {
    try {
      const on = await ambience.toggle(); preferences.save({muted:!on});syncSoundUi();
      toast(on ? `已开启 · 《${ambience.soundtrackTitle}》与环境音` : '音乐与音效已关闭');
    } catch { toast('声音暂时无法播放，请再试一次。'); }
  });
  (['music', 'ambience', 'steps'] as const).forEach(channel => {
    const slider = $<HTMLInputElement>(`${channel}-volume`);
    slider.value=String(settings[channel]);
    ambience.setVolume(channel,settings[channel]/100);
    $(`${channel}-value`).textContent=`${slider.value}%`;
    slider.addEventListener('input', () => {
      preferences.save({[channel]:Number(slider.value)});
      ambience.setVolume(channel, Number(slider.value) / 100);
      $(`${channel}-value`).textContent = `${slider.value}%`;
    });
  });
  window.addEventListener('pagehide', event => { bedtime.setVisible(false);if (!event.persisted){bedtime.cancel();ambience.dispose();} });
  function setCleanView(value: boolean) {
    if(value)screenInput.clear();
    cleanView=value;
    document.body.classList.toggle('clean-view',value);
    $('clean-view-button').setAttribute('aria-pressed',String(value));
    $('restore-view').hidden=!value;
  }
  $('clean-view-button').addEventListener('click',()=>setCleanView(!cleanView));
  $('restore-view').addEventListener('click',()=>setCleanView(false));
  const angleSlider=$<HTMLInputElement>('view-angle');
  angleSlider.value=String(settings.viewAngle);
  $('view-angle-value').textContent=`${settings.viewAngle}°`;
  angleSlider.addEventListener('input',()=>{
    preferences.save({viewAngle:Number(angleSlider.value)});
    $('view-angle-value').textContent=`${settings.viewAngle}°`;updateView();reflectionDirty=true;
  });
  const walkSlider=$<HTMLInputElement>('walk-speed');
  function syncWalkSpeed(){
    walkSlider.value=String(settings.walkSpeed);
    $('walk-speed-value').textContent=`${settings.walkSpeed}×`;
    walkSlider.setAttribute('aria-valuetext',`${settings.walkSpeed} 倍`);
  }
  syncWalkSpeed();
  walkSlider.addEventListener('input',()=>{
    preferences.save({walkSpeed:walkSlider.valueAsNumber});
    syncWalkSpeed();
  });
  function syncAirshipSpeed(){
    for(const id of ['airship-speed','flight-speed']){
      $<HTMLInputElement>(id).value=String(settings.airshipSpeed);
      $(id+'-value').textContent=`${settings.airshipSpeed}×`;
    }
  }
  syncAirshipSpeed();
  for(const id of ['airship-speed','flight-speed']){
    const slider=$<HTMLInputElement>(id);
    slider.addEventListener('input',()=>{preferences.save({airshipSpeed:Number(slider.value)});syncAirshipSpeed();});
  }
  $('photo-button').addEventListener('click', () => {
    reflectionDirty=true;renderer.info.reset();renderWorld();
    canvas.toBlob(blob => {
      if (!blob) { toast('画面保存失败，请重试。'); return; }
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `dreamshore-${Date.now()}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000); toast('已收藏 · '+gallery.name);
    }, 'image/png');
  });
  $('quality-button').addEventListener('click', () => {
    if(changingRoom)return;
    if (playing) pause();
    $('settings').hidden = !$('settings').hidden;
  });
  $('close-settings').addEventListener('click', () => $('settings').hidden = true);
  $('quality-select').addEventListener('change', e => {
    const preset=(e.target as HTMLSelectElement).value as GraphicsPreset;
    if(preset==='custom')return;
    graphics={...PRESETS[preset],stats:graphics.stats};configureGraphics();
  });
  for(const key of Object.keys(graphics) as (keyof GraphicsSettings)[]){
    $(`graphics-${key}`).addEventListener('change',event=>{
      const input=event.target as HTMLInputElement;
      graphics=parseGraphics(JSON.stringify({...graphics,[key]:key==='stats'?input.checked:input.value}));void configureGraphics(key!=='stats');
    });
  }
  function syncGraphicsUi(){
    ($('quality-select') as HTMLSelectElement).value=graphicsPreset(graphics);
    for(const key of Object.keys(graphics) as (keyof GraphicsSettings)[]){
      const input=$<HTMLInputElement>(`graphics-${key}`);
      if(key==='stats')input.checked=graphics.stats;else input.value=String(graphics[key]);
    }
    $('performance-panel').hidden=!graphics.stats;
  }
  async function configureGraphics(warm=true){
    preferences.save({graphics});
    quality=graphics.resolution==='native'?'high':'low';
    renderer.setPixelRatio(pixelRatio(gallery.location));
    composer.setPixelRatio(renderer.getPixelRatio());
    renderer.transmissionResolutionScale=graphics.transmission==='full'?1:.5;
    renderer.shadowMap.enabled=graphics.shadows!=='off';renderer.shadowMap.autoUpdate=graphics.shadows==='live';renderer.shadowMap.needsUpdate=true;
    bloom.enabled=graphics.bloom==='full';softBloom.enabled=graphics.bloom==='soft';
    gallery.scene.userData.quality=quality;applySceneGraphics(gallery.scene,graphics);
    reflection.visible=graphics.reflection!=='off'&&gallery.location!=='hall'&&gallery.location!=='after-school'&&!gallery.theme?.render&&!isMillenniumRoom(gallery.location);reflectionDirty=true;reflectionGate.reset();
    animationGate.reset();monitor.reset();samplingAfter=performance.now()+1000;resize();syncGraphicsUi();
    if(warm){
      const revision=++graphicsRevision;preparingGraphics=true;
      if(graphics.stats)$('performance-panel').textContent='正在准备画面…';
      try{await renderer.compileAsync(gallery.scene,camera);}catch(error){console.error('Graphics warmup failed:',error);toast('画面设置暂未准备完成，请重试。');}
      finally{if(revision===graphicsRevision){preparingGraphics=false;monitor.reset();samplingAfter=performance.now()+1000;lastTime=performance.now();}}
    }
  }
  const sensitivitySlider=$<HTMLInputElement>('sensitivity');
  sensitivitySlider.value=String(settings.sensitivity);
  sensitivitySlider.addEventListener('input',()=>preferences.save({sensitivity:Number(sensitivitySlider.value)}));
  $('fullscreen-button').addEventListener('click', async () => {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
    catch { toast('当前浏览器暂不支持全屏。'); }
  });
  function updateView(){
    camera.aspect=innerWidth/innerHeight;
    // A portrait display needs a wider vertical lens in wide panoramic rooms, whereas the aqua suite uses a natural 28mm interior lens.
    const minAspect=gallery.location==='school'?.45:gallery.location==='aqua'?.55:.6;
    const baseAngle=gallery.location==='aqua'?Math.min(settings.viewAngle,58):settings.viewAngle;
    camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(baseAngle/2))/THREE.MathUtils.clamp(camera.aspect,minAspect,1)));
    const entry=gallery.theme?.entry;
    if(entry){
      const base=(entry.fov??56)+(settings.viewAngle-56)*.78;
      const widen=THREE.MathUtils.clamp(1.66/camera.aspect,1,2.25);
      camera.fov=entry.lens?entry.lens(camera.aspect,settings.viewAngle):THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(base/2))*widen));
    }
    if(gallery.location==='horizon'||gallery.location==='lagoon'){
      const lagoon=gallery.location==='lagoon';
      const half=THREE.MathUtils.degToRad(((lagoon?57.895:52)+(settings.viewAngle-56)*.74)/2);
      const widen=activeSeat?.desktop
        ? Math.max(1,.967/camera.aspect*Math.tan(THREE.MathUtils.degToRad(26))/Math.tan(half))
        : THREE.MathUtils.clamp((lagoon?.566:.574)/camera.aspect,1,1.4);
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(half)*widen));
      // Architectural two-point perspective. Match the vertical tilt-shift of the Blender camera.
      camera.setViewOffset(innerWidth,innerHeight,0,innerHeight*(lagoon?91/1582:.114)/widen,innerWidth,innerHeight);
    }
    if(gallery.location==='tidal-eye'){
      // The reference has a 1430 px focal length on a 1180 × 2320 image.
      // Keep the crest and the parapet in shot even on narrower phones.
      const wide=THREE.MathUtils.smoothstep(camera.aspect,.55,1.6);
      const half=THREE.MathUtils.degToRad((78-17*wide+(settings.viewAngle-56)*.72)/2);
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(half)*THREE.MathUtils.clamp(.509/camera.aspect,1,1.19)));
    }
    if(gallery.location==='skylight-pool'){
      // The picture this hall was measured from: a level camera, 72 degrees from top to bottom, with the horizon
      // below the middle of a tall frame. Tall displays keep its whole width, wide ones nearly all of its height.
      const tall=.7303,tan=Math.max(Math.tan(THREE.MathUtils.degToRad((70+(settings.viewAngle-56)*.74)/2)),Math.min(.4365/camera.aspect,1.12));
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(tan));
      camera.setViewOffset(innerWidth,innerHeight,0,-innerHeight*.0587*Math.min(1,tall/tan),innerWidth,innerHeight);
    }
    if(gallery.location==='after-school'){
      const perspective=THREE.MathUtils.degToRad((52+(settings.viewAngle-56)*.75)/2);
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(perspective)*THREE.MathUtils.clamp(1.28/camera.aspect,1,1.8)));
    }
    if(gallery.location==='online'){
      // The original park is a shallow, wide composition. Preserve the two
      // lamps on landscape displays, and favour the benches on tall screens.
      const half=THREE.MathUtils.degToRad((37.65+(settings.viewAngle-56)*.72)/2);
      const widen=THREE.MathUtils.clamp(1.63/camera.aspect,1,2.45);
      camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(half)*widen));
    }
    if(overview){frameHall(camera,innerWidth,innerHeight,camera.fov);targetPosition.copy(camera.position);}
    camera.updateProjectionMatrix();
  }
  function resize() {
    updateView();
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    const size=reflectionSize(innerWidth,innerHeight,renderer.getPixelRatio(),graphics.reflection);
    reflection.getRenderTarget().setSize(size[0],size[1]);reflectionDirty=true;
    monitor.reset();gpuTimer.reset();samplingAfter=performance.now()+1000;
  }
  window.addEventListener('resize', resize);
  resize();
  function collides(x: number, z: number) {
    if(gallery.location==='sunset'){
      if(anywhereDoor.blocks(x,z,camera.position.y))return true;
      const skyFloor=anywhereDoor.floor(x,z);
      if(skyFloor!==undefined)return skyFloor===null;
    }
    if(ridingTransport&&gallery.location==='sunset')return !selectedTransport.canWalk(x,z);
    const previousFloor=gallery.location==='sunset'?camera.position.y-SUNSET_EYE_HEIGHT
      :gallery.theme?.groundAt?.(camera.position.x,camera.position.z,camera.position.y-1.7);
    return gallery.collides(x,z,.23,previousFloor);
  }
  function walkingEyeHeight(x:number,z:number){
    if(gallery.location!=='sunset')return 1.7+(gallery.theme?.groundAt?.(x,z,camera.position.y-1.7)??0);
    if(ridingTransport)return selectedTransport.root.position.y+SUNSET_EYE_HEIGHT;
    const floor=camera.position.y-SUNSET_EYE_HEIGHT;
    return (anywhereDoor.floor(x,z)??sunsetGroundAt(x,z,floor)??floor)+SUNSET_EYE_HEIGHT;
  }
  const forward = new THREE.Vector3();
  const walkVelocity = new THREE.Vector2();
  const towardSofaScratch=new THREE.Vector3(),towardArcadeScratch=new THREE.Vector3(),bufferSizeScratch=new THREE.Vector2();
  function animate(now: number) {
    requestAnimationFrame(animate);
    // A room entry or resume can reset the clock after this frame was scheduled.
    if(sleepDialog.open||now<lastTime||document.hidden||changingRoom||!renderGate.due(now,playing?(graphics.targetFps==='60'?60:1000):15))return;
    const frameInterval=now-lastTime;
    const dt = Math.min(frameInterval / 1000, .05); lastTime = now;
    if (playing && !changingRoom && !preparingGraphics && gallery.location === 'sunset') sunsetTime += dt;
    const roomClock=gallery.theme?.render||gallery.location==='horizon'||gallery.location==='lagoon';
    if (playing && !preparingGraphics && roomClock) pixelTime+=dt;
    const t = gallery.location === 'sunset' ? sunsetTime : roomClock ? pixelTime : now / 1000;
    if (gallery.location === 'sunset') {
      anywhereDoor.carryBefore(camera.position);
      skyVoyages.update(sunsetTime);
      anywhereDoor.carryAfter(camera.position);
      anywhereDoor.update(playing&&!changingRoom&&!preparingGraphics?dt:0);
      if (ridingTransport) selectedTransport.root.worldToLocal(riderLocal.copy(camera.position));
      passengerFerry.update(sunsetTime);
      coastalTram.update(sunsetTime);
      if (ridingTransport) camera.position.copy(selectedTransport.root.localToWorld(riderLocal));
    }
    const airship=gallery.theme?.airship;
    if(airship && playing && !preparingGraphics){
      airship.advance(dt,ridingAirship,settings.airshipSpeed);
      if(ridingAirship){
        airship.passengerPosition(camera.position);
        ({yaw,pitch}=airship.passengerView(camera.position,dt));
        const label=airship.subject?`槐荫号 · ${airship.subject}`:'槐荫号 · 转场飞行中';
        const detail=$('location-detail');
        if(detail.textContent!==label)detail.textContent=label;
      }
    }
    if(gallery.location==='courtyard' && !appleMobile && graphics.transmission==='balanced'){
      const classroom=gallery.scene.userData.classroomPosition as THREE.Vector3;
      const reach=renderer.transmissionResolutionScale===1?19:15;
      renderer.transmissionResolutionScale=camera.position.distanceToSquared(classroom)<reach*reach?1:.5;
    }
    const running=keys.has('ShiftLeft')||keys.has('ShiftRight');
    const previousX = camera.position.x;
    const previousZ = camera.position.z;
    if (playing && !overview && !ridingAirship && !seated && !changingRoom && !preparingGraphics && !gallery.openingHallDoor) {
      let x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft')) + screenInput.movement.x;
      let z = Number(keys.has('KeyW') || keys.has('ArrowUp')) - Number(keys.has('KeyS') || keys.has('ArrowDown')) + screenInput.movement.z;
      const length = Math.hypot(x, z); if (length > 1) { x /= length; z /= length; }
      if(length){approach=undefined;glanceTime=undefined;}
      const glance=gallery.theme?.entry?.glance;
      if(glance&&glanceTime!==undefined){
        glanceTime+=dt;
        ({yaw,pitch}=glance.at(Math.min(glanceTime,glance.seconds),camera.aspect));
        if(glanceTime>=glance.seconds)glanceTime=undefined;
      }
      if(approach){
        approach.elapsed+=dt;
        const t=THREE.MathUtils.smoothstep(approach.elapsed,0,approach.seconds);
        camera.position.lerpVectors(approach.from,approach.to,t);
        if(t>=1)approach=undefined;
      }
      const ramp=1-Math.exp(-14*dt);
      // Gentle acceleration with immediate release: no drift through doorways or furniture.
      walkVelocity.x=x===0?0:THREE.MathUtils.lerp(walkVelocity.x,x,ramp);
      walkVelocity.y=z===0?0:THREE.MathUtils.lerp(walkVelocity.y,z,ramp);
      advanceWalk(camera.position,walkVelocity,yaw,running,settings.walkSpeed*(gallery.theme?.pace?.()??1),dt,collides,walkingEyeHeight);
    }
    if(playing&&!changingRoom&&!preparingGraphics&&gallery.location==='sunset'&&!ridingTransport){
      const arrival=anywhereDoor.cross(camera.position,yaw,pitch);
      if(arrival){yaw=arrival.yaw;pitch=arrival.pitch;keys.clear();screenInput.clear();walkVelocity.set(0,0);seated=false;targetPosition.copy(camera.position);toast(anywhereDoor.state().away ? `抵达 · ${arrival.name} · 身后的门可以回家` : '已回到落日未眠。');}
    }
    if(!playing||seated||changingRoom||ridingAirship)walkVelocity.set(0,0);
    if(gallery.location==='after-school')ambience.updateSchool(camera.position.x,camera.position.y,camera.position.z,yaw);
    const townAmbient=gallery.theme?.townAmbient;
    if(townAmbient)ambience.updateTown(camera.position.x,camera.position.y,camera.position.z,townAmbient.crossing,townAmbient.nightFactor);
    const napAmbient=gallery.theme?.napAmbient;
    if(napAmbient)ambience.updateNap(camera.position.x,camera.position.y,camera.position.z,yaw,napAmbient);
    if(gallery.location==='tidal-eye')ambience.updateTide(camera.position.x,camera.position.z,yaw,!!gallery.theme?.tideRadio);
    const poolAmbient=gallery.theme?.poolAmbient;
    if(poolAmbient)ambience.updatePool(camera.position.x,camera.position.y,camera.position.z,yaw,poolAmbient);
    const mistAmbient=gallery.theme?.mistAmbient;
    if(mistAmbient)ambience.updateMist(camera.position.x,camera.position.z,yaw,mistAmbient);
    const cableAmbient=gallery.theme?.cableAmbient;
    if(cableAmbient)ambience.updateCable(camera.position.x,camera.position.y,camera.position.z,yaw,cableAmbient);
    const rocheAmbient=gallery.theme?.rocheAmbient;
    if(rocheAmbient)ambience.updateRoche(camera.position.x,camera.position.y,camera.position.z,camera.rotation.y,rocheAmbient);
    const ride=gallery.theme?.ride;
    if(ride)ambience.updateTrain(ride.metres,ride.speed,camera.position.z);
    const surface=gallery.theme?.footing?.(camera.position.x,camera.position.y,camera.position.z)??footstepSurface(gallery.location,camera.position.x,camera.position.y,camera.position.z);
    ambience.updateMovement(playing && !ridingAirship && !seated && !changingRoom && !preparingGraphics ? Math.hypot(camera.position.x - previousX, camera.position.z - previousZ) : 0, surface, running);
    if (seated) camera.position.lerp(activeSeat?.position??targetPosition, 1 - Math.exp(-4 * dt));
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    const updateUi=uiGate.due(now,10);
    if(updateUi){
      $('world').dataset.location=gallery.location;
      if(gallery.location==='courtyard')streetGuide.locate(camera.position.x,camera.position.z);
      if(gallery.location==='online'){
        const {x,z}=camera.position;
        const detail=seated ? '二〇〇四年的夏夜 · 江边长椅' :
          z < -7.6 ? '白鹭码头 · 往回走是滨江公园' :
          x < -8 && z > -2.7 ? '听风亭 · 江边有一座木栈桥' :
          x > 7 && z > -2.7 ? '星星冷饮店 · 今晚已经打烊了' :
          z < -3.25 ? '沿江走到木栈桥，或沿小路回圆厅' :
          '沿着小路去江边，左边的长椅还空着';
        if($('location-detail').textContent!==detail)$('location-detail').textContent=detail;
      }
      if(gallery.location==='school'){
        const {x,z}=camera.position;
        const detail=seated ? '四年级二班 · 二〇〇一年六月一日' :
          z< -41 && z> -48.4 && Math.abs(x)<5 ? '四年级二班 · 靠近课桌可以坐下' :
          z< -37 && z> -44.4 && Math.abs(x-31)<5 ? '计算机房 · 第八课　用画图画出我的学校' :
          x< -19 ? '西操场 · 经过小卖部回到南门' :
          x>18 && z> -33 ? '篮球场 · 北面是科技楼' :
          z< -23 && Math.abs(x)<10 ? '听泉池 · 绕过假山，四年级二班开着门' :
          x< -4 && x> -13 && z< -1 && z> -6 ? '红领巾小卖部 · 绿豆冰棍五角一支' :
          '左边是操场，右边是篮球场 · 穿过池塘边的回廊去教室';
        if($('location-detail').textContent!==detail)$('location-detail').textContent=detail;
      }
      $('world').dataset.portal=JSON.stringify(anywhereDoor?.state()??{});
      $('portal-return').hidden=gallery.location!=='sunset'||!anywhereDoor.state().away;
      $('world').dataset.position=`${camera.position.x.toFixed(3)},${camera.position.y.toFixed(3)},${camera.position.z.toFixed(3)}`;
      $('world').dataset.transport=JSON.stringify({...selectedTransport?.state(),kind:selectedTransport===coastalTram?'tram':'ferry',riding:ridingTransport,time:sunsetTime});
      $('world').dataset.heading=`${yaw.toFixed(4)},${pitch.toFixed(4)}`;
    }
    const updateScenery=animationGate.due(now,playing?Number(graphics.animationRate):10);
    for(const uniform of gallery.scene.userData.gpuTimes??[])uniform.value=t;
    if (updateScenery && gallery.location === 'sunset') {
      cityLife.update(t);
      const weather = climate.update(t,camera.position,ridingTransport ? selectedTransport.root : undefined,selectedTransport===coastalTram);
      const p=camera.position;
      const inRoom=(p.y>0&&Math.abs(p.x)<6&&p.z>-5)
        || (p.x>-30&&p.x<-20&&Math.abs(p.z)<5&&p.y<0)
        || PORT_ROOMS.some(r=>Math.abs(p.x-r.x)<r.width/2&&Math.abs(p.z-r.z)<r.depth/2);
      ambience.updateWeather(weather.rain,inRoom||ridingTransport);
      sunLight.intensity = 3 - weather.rain * .7;
      $('world').dataset.weather = weather.label;
      interior.update(t);
      exterior.update(t);
      const ferry = exterior.cityTraffic.ferryPosition;
      const helicopter = exterior.cityAir.helicopterPosition;
      const ferryDistance = Math.hypot(camera.position.x - ferry.x, camera.position.z - ferry.z);
      const helicopterDistance = exterior.cityAir.helicopterVisible()
        ? Math.hypot(camera.position.x - helicopter.x, camera.position.y - (helicopter.y - 6.5), camera.position.z - helicopter.z)
        : Infinity;
      ambience.updateCity(t, THREE.MathUtils.smoothstep(-camera.position.z, 1, 7), ferryDistance, exterior.cityTraffic.ferryDeparting(t), helicopterDistance);
    }
    const keepsake=gallery.theme?.keepsake;
    if(keepsake){
      keepsake.follow(camera,playing?dt:0,activeSeat,controlMode==='screen');
      letter.hidden=!playing||!keepsake.reading;
    }
    if(updateUi&&gallery.theme?.locationHint){
      const detail=activeSeat?.caption??gallery.theme.locationHint(camera.position);
      if($('location-detail').textContent!==detail)$('location-detail').textContent=detail;
    }
    if(updateUi&&gallery.theme?.clockLabel){
      const time=gallery.theme.clockLabel();
      if($('world-time').textContent!==time)$('world-time').textContent=time;
    }
    if(updateUi&&gallery.theme?.daylight)document.body.classList.toggle('daylight',gallery.theme.daylight());
    gallery.theme?.updateViewer?.(camera.position,dt);
    const murmur=playing?gallery.theme?.murmurs?.():undefined;
    if(murmur){for(const cue of murmur.cues)ambience.napCue(cue);for(const cue of murmur.poolCues??[])ambience.poolCue(cue);for(const cue of murmur.rocheCues??[])ambience.rocheCue(cue);for(const cue of murmur.cableCues??[])ambience.cableCue(cue);if(murmur.toast)toast(murmur.toast);}
    gallery.update(t,dt,updateScenery);
    if(graphics.shadows==='cached'){
      const doorState=gallery.doors.map(d=>d.progress.toFixed(2)).join('/');
      if(doorState!==previousDoors&&shadowGate.due(now,30)){renderer.shadowMap.needsUpdate=true;previousDoors=doorState;}
    }
    if (playing && !ridingAirship && !changingRoom && !preparingGraphics) { const passage = gallery.passage(camera.position); if (passage) void switchLocation(passage); }
    if (playing && !overview && updateUi) {
      const p = camera.position;
      const roomSeat=gallery.theme?.seat?.(p);
      nearby = roomSeat ? 'seat' : gallery.theme?.benchSeat?.(p) ? 'bench' : gallery.theme?.deskSeat?.(p) ? 'desk' : null;
      camera.getWorldDirection(forward);
      const towardSofa = towardSofaScratch.copy(sofaPosition).sub(p); towardSofa.y = 0;
      const towardArcade = towardArcadeScratch.copy(arcadePosition).sub(p); towardArcade.y = 0;
      if (gallery.location === 'sunset' && p.y > 0 && towardSofa.length() < 2.8 && forward.dot(towardSofa.normalize()) > .15) nearby = 'sofa';
      if (gallery.location === 'sunset' && p.y > 0 && towardArcade.length() < 2.3 && forward.dot(towardArcade.normalize()) > .2) nearby = 'arcade';
      let portalNearby=false;
      if(changingRoom || ridingAirship || gallery.openingHallDoor)doorNearby=null;
      else if(gallery.location==='sunset')portalNearby=selectSunsetDoor(p,forward);
      else doorNearby=gallery.nearbyDoor(p,forward);
      transportInteraction = ''; waitUntil = null;
      if(airship && (ridingAirship || (airship.canBoard(p) && !doorNearby)))transportInteraction=ridingAirship?'下艇 · 返回院门飞艇站':'乘坐槐荫号 · 低空环游';
      if (!ridingTransport && gallery.location === 'sunset') {
        for (const vehicle of [passengerFerry,coastalTram]) {
          const gate=vehicle.shorePoint();
          if (vehicle.state().docked && Math.hypot(p.x-gate.x,p.z-gate.z)<3 && Math.abs(p.y-SUNSET_EYE_HEIGHT-gate.y)<.6) selectedTransport=vehicle;
        }
      }
      if (gallery.location === 'sunset' && !seated && selectedTransport.state().docked) {
        const gate = ridingTransport ? selectedTransport.boardingPoint() : selectedTransport.shorePoint();
        if (Math.hypot(p.x-gate.x,p.z-gate.z)<3 && Math.abs(p.y-SUNSET_EYE_HEIGHT-gate.y)<.6) transportInteraction = selectedTransport === coastalTram ? ridingTransport ? '下车，沿街漫步' : '登上滨海电车' : ridingTransport ? '下船，沿岸漫步' : '登上暮湾轮渡';
      }
      if (gallery.location === 'sunset' && !ridingTransport && !transportInteraction && !seated) {
        const stop = TRANSIT_STOPS.find(s => Math.hypot(p.x-s.x,p.z-s.z)<3 && Math.abs(p.y-SUNSET_EYE_HEIGHT-s.floor)<.6);
        if (stop) {
          selectedTransport = stop.kind === 'tram' ? coastalTram : passengerFerry;
          const arrival = nextTransitArrival(stop.kind,stop.dock,sunsetTime);
          if (arrival > sunsetTime) {
            waitUntil = arrival;
            transportInteraction = `坐下等${stop.kind === 'tram' ? '电车' : '轮渡'} · 跳过 ${Math.ceil(arrival-sunsetTime)} 秒候车`;
          }
        }
      }
      if (gallery.location === 'sunset' && (ridingTransport || Math.abs(p.z-ISLAND_DOCK.z)<5 && Math.abs(p.x)<5)) {
        const state = selectedTransport.state();
        $('location-detail').textContent = ridingTransport ? `${state.docked ? '停靠中' : '行进中'} · ${selectedTransport === coastalTram ? TRAM_STOPS[state.dock].name : state.docked ? state.dock===0 ? '近岛码头' : '暮湾码头' : state.returning ? '近岛码头' : '暮湾码头'} · ${Math.ceil(state.remaining)} 秒` : state.docked && state.dock === 0 ? '轮渡已靠岸 · 靠近右侧舷门按 E 登船' : '暮湾轮渡运行中 · 可在候船棚等候';
      } else if (gallery.location === 'sunset') {
        const station=TRAM_STOPS.find(stop=>Math.hypot(p.x-stop.x,p.z-(cityShore(stop.x)-14.6))<9);
        $('location-detail').textContent = station ? `${station.name}电车站 · 车辆停靠后靠近车门按 E 乘坐` : p.z < -250 ? '暮湾市 · 滨海电车串联码头与桥头 · 候船厅前方可乘船回近岛' : p.y < -3 ? '近岛步道 · 西侧是临海咖啡屋' : dreamCaptions.sunset!.hint;
      }
      if(gallery.location==='sunset'&&anywhereDoor.state().away)$('location-detail').textContent=`${anywhereDoor.state().destination} · 穿过任意门可返回落日未眠`;
      const centerChoice=gallery.atHallCenter(p);
      const doorHint=doorNearby?gallery.doorLabel(doorNearby,centerChoice):'';
      const prop=doorNearby?undefined:gallery.theme?.props?.prompt(p,forward);
      const keepsakeHint=keepsake?.prompt(p,forward)??prop?.text;
      $('interaction').hidden = changingRoom || (!keepsakeHint && !portalNearby && !seated && !nearby && !doorNearby && !transportInteraction);
      const words = keepsakeHint || (portalNearby?anywhereDoor.hint():'') || transportInteraction || (doorNearby ? doorHint : seated ? activeSeat?.rise ?? '起身，继续漫步' : roomSeat ? roomSeat.label : nearby === 'bench' ? '坐下，看一会儿烟花' : nearby === 'desk' ? '坐回课桌前' : nearby === 'sofa' ? '坐下，看一会儿落日' : '切换街机的梦境频道');
      // A prompt that has faded in a seat comes back when it says something new.
      if($('interaction-text').textContent!==words){$('interaction-text').textContent=words;const box=$('interaction');box.classList.remove('fresh');void box.offsetWidth;box.classList.add('fresh');}
      $('touch-interact').style.display = !changingRoom && (keepsakeHint || portalNearby || seated || nearby || doorNearby || transportInteraction) ? 'block' : 'none';
      $('touch-interact').textContent = prop ? prop.short : keepsakeHint ? (keepsake?.reading?'收好':keepsake?.carrying?'读信':'拿起') : portalNearby ? anywhereDoor.state().opened?'关门':'开任意门' : transportInteraction ? waitUntil !== null ? '等下一班' : ridingAirship ? '下艇' : ridingTransport ? '离开载具' : '乘坐' : doorNearby ? doorNearby.destination ? '进入' : doorNearby.opened ? '关门' : '开门' : seated ? activeSeat?.riseShort ?? '起身' : roomSeat?.labelShort ?? (roomSeat?.label.startsWith('躺下') ? '躺下' : roomSeat || nearby === 'bench' ? '坐下' : '互动');
      $('touch-interact').setAttribute('aria-label', keepsakeHint || (portalNearby?anywhereDoor.hint():'') || transportInteraction || (doorNearby ? doorHint : seated ? activeSeat?.rise ?? '起身' : roomSeat?.label ?? '与附近物品互动'));
    }
    if(changingRoom||preparingGraphics)return;
    renderer.info.reset();if(graphics.stats)gpuTimer.begin(now);
    const cpuStart=performance.now();
    if(gallery.location==='sunset')anywhereDoor.preview(renderer,sunsetTime,camera);
    renderWorld();const cpuMs=performance.now()-cpuStart;
    if(graphics.stats)gpuTimer.end();
    if(playing&&now>samplingAfter)monitor.record(frameInterval,cpuMs,graphics.stats?gpuTimer.poll():null);
    if(statsGate.due(now,2)){
      const stats=monitor.summary();const buffer=renderer.getDrawingBufferSize(bufferSizeScratch);
      const report={...stats,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:buffer.x,height:buffer.y,location:gallery.location,preset:graphicsPreset(graphics),reflectionWidth:reflection.getRenderTarget().width,reflectionHeight:reflection.getRenderTarget().height,transmissionScale:renderer.transmissionResolutionScale,shadows:graphics.shadows};
      $('performance-panel').dataset.metrics=JSON.stringify(report);
      if(graphics.stats)$('performance-panel').textContent=stats.frames<20?'进入游戏后采样 · 目标 60 FPS':`${!playing?'已暂停 · 最近采样\n':''}${stats.fps.toFixed(1)} FPS · ${stats.frameMs.toFixed(1)} ms\nP95 ${stats.p95.toFixed(1)} ms · CPU ${stats.cpuMs.toFixed(1)} ms · GPU ${stats.gpuMs===null?'暂不可用':`${stats.gpuMs.toFixed(1)} ms`}\n${report.calls} 次绘制 · ${(report.triangles/1000).toFixed(0)}k 三角形\n${buffer.x} × ${buffer.y} · 目标 16.7 ms`;
    }
  }
  const entryUrl=new URL(location.href);
  const requestedRoom=entryUrl.searchParams.get('room');
  const initialRoom=resolveRoom(requestedRoom);
  if(requestedRoom && requestedRoom!==initialRoom){
    if(initialRoom==='hall')entryUrl.searchParams.delete('room');
    else entryUrl.searchParams.set('room',initialRoom);
    history.replaceState(history.state,'',entryUrl);
  }
  await switchLocation(initialRoom);
  ready = true;
  $('enter-button').removeAttribute('disabled');$('quality-button').removeAttribute('disabled');
  setTimeout(() => { $('loading').style.opacity = '0'; setTimeout(() => $('loading').hidden = true, 600); }, 400);
  $('intro-title').innerHTML=initialRoom==='cableway'?'微光<span>索道</span>':initialRoom==='mistworks'?'雾城<span>回响</span>':initialRoom==='after-school'?'放学<span>以后</span>':initialRoom==='last-train'?'开往<span>昨天</span>':initialRoom==='millennium-town'?'千禧<span>十字镇</span>':initialRoom==='nap-town'?'午安<span>镇</span>':initialRoom==='tidal-eye'?'潮汐<span>之眼</span>':initialRoom==='roche-limit'?'洛希<span>极限</span>':initialRoom==='skylight-pool'?'天光<span>泳池</span>':initialRoom==='lagoon'?'蓝海<span>眠室</span>':initialRoom==='horizon'?'晴空<span>彼岸</span>':'推开门，<br />走进<span>另一个梦。</span>';
  $('enter-button').querySelector('span')!.textContent='开始漫游';
  requestAnimationFrame(animate);
  // A read-only snapshot is useful for local QA without exposing scene internals.
  Object.defineProperty(window, '__dreamshore', { get: () => ({ ready, playing, seated, quality, fov:camera.fov, graphics:{...graphics},performance:monitor.summary(),controlMode,position:camera.position.toArray(),yaw,pitch,nearby,location:gallery.location,doorNearby:doorNearby?.group.name,changingRoom}) });
  // Development-only views allow side-by-side art review without replaying every corridor.
  if (import.meta.env.DEV) {
    const preview = new URLSearchParams(location.search).get('preview');
    const cityViews: Record<string,{position:[number,number,number];yaw:number;pitch?:number}> = {
      'sunset-inland':{position:[300,160,-550],yaw:0,pitch:-.40},
      'sunset-inland-west':{position:[-650,170,-550],yaw:.65,pitch:-.42},
      'sunset-inland-east':{position:[850,170,-550],yaw:-.55,pitch:-.42},
      'sunset-door':{position:[ANYWHERE_HOME.x,SUNSET_EYE_HEIGHT,ANYWHERE_HOME.z-2.5],yaw:Math.PI},
      'sunset-west-view':{position:[0,2.23,-7.8],yaw:1.13},
      'sunset-east-view':{position:[0,2.23,-7.8],yaw:-1.25},
      'sunset-tram-arrival':{position:[24,-15.25,-275],yaw:.04,pitch:.09},
      'sunset-view':{position:[0,2.23,-7.8],yaw:0},
      'sunset-bridge':{position:[196.1,-15.3,-315],yaw:Math.PI},
      'sunset-canal':{position:[530,-15.5,-346],yaw:-Math.PI/2},
      'sunset-cafe':{position:[-22,-5.25,0],yaw:Math.PI/2},
      'sunset-records':{position:[-72,-15.5,-350],yaw:0},
    };
    if (preview === 'sunset-entry') await switchLocation('sunset');
    const cityView=cityViews[preview??''];
    if(cityView){
      if(preview==='sunset-tram-arrival')sunsetTime=55;
      await switchLocation('sunset'); camera.position.set(...cityView.position);
      targetPosition.copy(camera.position); yaw=cityView.yaw; pitch=cityView.pitch??0;
    }
    if(preview==='school-class'){
      if(gallery.location!=='school')await switchLocation('school');
      camera.position.set(-1.34,1.7,-42.03);
      targetPosition.copy(camera.position);yaw=0;pitch=-.1;
    }
    const courtViews:Record<string, [number[],number[]]>={
      'courtyard-activity':[[38.0,9.6,-26.6],[32,3.35,-12]],
      'courtyard-youth':[[45.4,6.8,-26.6],[51,4.55,-12]],
      'courtyard-library':[[29.3,8.85,-21.5],[32,3.85,-38]],
      'courtyard-market':[[43.1,4.9,-25.1],[51,3.05,-38]],
      'courtyard-community':[[9,39,28],[0,0,-25]],
      'courtyard-north':[[-1.4,8.8,-34],[-1.8,3.2,-53]],
      'courtyard-electronics':[[-3.5,5.0,-16],[-11,6.0,-33]],
      'courtyard-hotel':[[6.3,4.4,-22.5],[12,3.8,-36]],
      'courtyard-flats':[[3.7,7.2,-10.4],[-15,5.6,-12]],
      'courtyard-arcade':[[7,3.3,.1],[13,2.65,-9]],
    };
    const courtView=courtViews[preview??''];
    if(courtView){
      if(gallery.location!=='courtyard')await switchLocation('courtyard');
      camera.position.fromArray(courtView[0]);camera.lookAt(new THREE.Vector3().fromArray(courtView[1]));
      yaw=camera.rotation.y;pitch=camera.rotation.x;targetPosition.copy(camera.position);
    }
    const previewRoom=ROOM_DIRECTORY.find(room=>room.id===preview);
    if(previewRoom && gallery.location!==previewRoom.id) void switchLocation(previewRoom.id);
  }
}
boot().catch(error => {
  console.error('Dreamshore could not start:', error);
  $('loading').hidden = true; $('error-panel').hidden = false;
  $('error-text').textContent = '场景加载失败。请刷新重试，或使用支持 WebGL 2 的新版 Chrome、Edge、Safari。';
});
