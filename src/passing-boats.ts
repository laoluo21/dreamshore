import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Fixed pools and analytic schedules: no spawning allocations, timers or accumulated drift.
export function createPassingBoats(parent: THREE.Group, random = Math.random) {
  const group = new THREE.Group(); group.name = 'Passing traffic · speedboats, fishing boats and catamarans'; parent.add(group);
  const transform = new THREE.Object3D();
  const colors = [0xe9d6df, 0x8aaabc, 0xcdb2c7];
  const fleets: THREE.InstancedMesh[] = [];
  const routes: { start: number; end: number; z: number; speed: number; gap: number; phase: number; scale: number; kind: number }[] = [];
  for (let kind = 0; kind < 3; kind++) {
    const parts: THREE.BufferGeometry[] = [];
    function add(g: THREE.BufferGeometry, color: number) {
      const geo = g.index ? g.toNonIndexed() : g; if (geo !== g) g.dispose(); geo.deleteAttribute('uv');
      const c = new THREE.Color(color), n = geo.getAttribute('position').count;
      const values = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(values, i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(values, 3)); parts.push(geo);
    }
    function box(x: number,y: number,z: number,w: number,h: number,d: number,c: number) { add(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c); }
    const hull = (z: number, width: number) => add(new THREE.SphereGeometry(1,12,6).scale(kind===2?3.3:2.7,.32,width).translate(0,0,z),colors[kind]);
    if(kind===2){hull(-.86,.32);hull(.86,.32);box(-.1,.37,0,4.5,.18,2.25,colors[kind]);}
    else hull(0,kind===1?.88:.7);
    box(-.35,.55,0,kind===0?2.4:2.8,.65,kind===2?1.8:1.2,0x658aa5);
    box(-.4,.94,0,kind===0?2.65:3.1,.13,kind===2?2:1.5,0xf1e2db);
    box(1.3,.32,0,1,.12,1,0xe6bdbe);
    for(const side of [-1,1]) {
      box(-1,.48,side*(kind===2?1.06:.74),2.1,.045,.045,0xf5d6ac);
      box(-2.1,.35,side*.45,.14,.14,.12,side>0?0xffaaaa:0xa5d9c8);
    }
    if(kind===1){ // Working fishing launch, canopy, antenna and stern gear.
      box(-1.7,.55,0,1.1,.48,1.2,0x977f9a);
      box(-.7,1.6,0,.055,1.5,.055,0xd6ccd9);
      box(-.7,2.1,0,1.3,.055,.055,0xd6ccd9);
      for(const side of [-1,1])add(new THREE.TorusGeometry(.2,.06,5,10).rotateY(Math.PI/2).translate(-1.9,.55,side*.78),0x394555);
    }
    if(kind===2){ // Twin hull leisure catamaran with a small cabin and canopy.
      box(-.7,1.62,0,2.9,.12,2.15,0xe0c1da);
      for(const x of [-1.9,.6])for(const z of [-.94,.94])box(x,1.24,z,.045,.7,.045,0xd9dbe3);
    }
    const geometry=mergeGeometries(parts,false)!;parts.forEach(g=>g.dispose());
    const mesh=new THREE.InstancedMesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.2,roughness:.48}),3);
    mesh.name=['Passing speedboats','Passing fishing launches','Passing twin-hull cruisers'][kind];
    mesh.frustumCulled=false;mesh.userData.dynamic=true;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);group.add(mesh);fleets.push(mesh);
    for(let i=0;i<3;i++) {
      // Two unobstructed horizontal channels between the existing island bands.
      const direction=random()<.5?1:-1;
      routes.push({start:direction>0?-235:235,end:direction>0?235:-235,z:i%2===0?-76-random()*4:-156-random()*4,
        speed:(kind===0?1.4:kind===1?.7:.9)*( .85+random()*.3),gap:18+random()*45,
        phase:random()*650,scale:.75+random()*.45,kind});
    }
  }
  const wakeGeo=new THREE.PlaneGeometry(13,2.8);wakeGeo.rotateX(-Math.PI/2);wakeGeo.translate(-8.6,0,0);
  const wakes=new THREE.InstancedMesh(wakeGeo,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;void main(){float edge=exp(-pow((abs(vUv.y-.5)-mix(.43,.08,vUv.x))*24.,2.));float fade=smoothstep(0.,.3,vUv.x)*(1.-smoothstep(.85,1.,vUv.x));gl_FragColor=vec4(.94,.74,.77,edge*fade*.17);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }),routes.length);wakes.name='Passing boat wakes';wakes.renderOrder=5;wakes.frustumCulled=false;group.add(wakes);
  function update(time:number){
    routes.forEach((route,index)=>{
      const duration=Math.abs(route.end-route.start)/route.speed,cycle=duration+route.gap;
      const local=((time+route.phase)%cycle+cycle)%cycle;
      const lap=Math.floor((time+route.phase)/cycle);
      const noise=(salt:number)=>{const v=Math.sin(lap*127.1+index*311.7+salt)*43758.5453;return v-Math.floor(v);};
      const departure=noise(1)*route.gap*.5;
      const crossing=duration*(.82+.18*noise(2));
      const active=local>=departure&&local<departure+crossing;
      const progress=THREE.MathUtils.clamp((local-departure)/crossing,0,1);
      const direction=Math.sign(route.end-route.start);
      // Inactive slots stay below the sea; slots reappear outside the window's field of view.
      transform.position.set(THREE.MathUtils.lerp(route.start,route.end,progress),active?-11.72+Math.sin(time*.7+index)*.035:-40,route.z);
      transform.rotation.set(0,direction>0?0:Math.PI,Math.sin(time*.6+index)*.014);
      transform.scale.setScalar(route.scale*(.9+noise(3)*.2));transform.updateMatrix();fleets[route.kind].setMatrixAt(index%3,transform.matrix);
      transform.position.y=active?-11.83:-40;transform.rotation.z=0;transform.updateMatrix();wakes.setMatrixAt(index,transform.matrix);
    });
    fleets.forEach(m=>{m.instanceMatrix.needsUpdate=true;});wakes.instanceMatrix.needsUpdate=true;
  }
  update(0);return {update};
}
