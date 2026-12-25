import * as THREE from 'three';
import { cityWeather } from './sunset-climate-state.ts';

export const SUNSET_DIRECTION = new THREE.Vector3(-30, 22, -260).normalize();

/** Photographic broken clouds drift westward above a fixed low sun. */
export function createDriftingSky(scene: THREE.Scene, texture: THREE.Texture) {
  const time = { value: 0 };
  (scene.userData.gpuTimes ??= []).push(time);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(2800, 32, 20), new THREE.ShaderMaterial({
    uniforms: { uSky: { value: texture }, uSunDirection: {value: SUNSET_DIRECTION}, uTime: time, uRain: cityWeather.rain },
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: `varying vec3 vDirection;
      void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D uSky; uniform vec3 uSunDirection; uniform float uTime; uniform float uRain; varying vec3 vDirection;
      float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cloudNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cloudHash(i),cloudHash(i+vec2(1.,0.)),f.x),mix(cloudHash(i+vec2(0.,1.)),cloudHash(i+1.),f.x),f.y);}
      float cloudField(vec2 p){return cloudNoise(p)*.55+cloudNoise(p*2.03)*.28+cloudNoise(p*4.1)*.12+cloudNoise(p*8.3)*.05;}
      void main(){
        vec3 d=normalize(vDirection);
        float azimuth=atan(d.x,-d.z);
        vec2 uv=vec2(fract(.365+(2.*azimuth-.3*sin(azimuth))/6.28318530718),clamp(asin(clamp(d.y,-1.,1.))*1.95+.085,.005,.995));
        // Positive UV travel moves clouds right to left when looking out toward the bay.
        // Uniform advection prevents time-dependent latitude shear / horizontal banding.
        uv.x=fract(uv.x+uTime*.00008);
        // Crossfade the panorama seam rather than exposing its discontinuous edges.
        vec2 seamUV=vec2(fract(uv.x+.5),uv.y);
        float seamWeight=1.-smoothstep(.0,.075,min(uv.x,1.-uv.x));
        vec3 color=mix(texture2D(uSky,uv).rgb,texture2D(uSky,seamUV).rgb,seamWeight)*.95;
        // Coral cloud light against a blue-violet sky, matching the reference's
        // warm horizon / cool upper sky rather than a grey yellow wash.
        float skyLuma=dot(color,vec3(.2126,.7152,.0722));
        color=mix(vec3(skyLuma),color,1.12);
        color.g*=mix(.67,.83,smoothstep(.2,.85,uv.y));
        color.b*=1.18;
        // The source is a horizon strip, not a spherical panorama. Replace its
        // clamped top before it stretches, using a continuous zenith cloud field.
        float elevation=asin(clamp(d.y,-1.,1.));
        vec2 overhead=d.xz/(max(d.y,0.)+.45)*2.8+vec2(uTime*.00055,0.);
        float cloud=cloudField(overhead*vec2(1.4,2.6));
        vec2 curl=vec2(cloudField(overhead*2.),cloudField(overhead*2.+7.));
        float fine=cloudField(overhead*vec2(3.5,16.)+curl*2.);
        float wisps=smoothstep(.44,.70,cloud);
        float filaments=smoothstep(.48,.69,fine)*smoothstep(.36,.61,cloud);
        vec3 upper=mix(vec3(.055,.065,.23),vec3(.18,.105,.34),smoothstep(.35,.9,1.-d.y));
        upper=mix(upper,vec3(.62,.18,.34),wisps*.38);
        upper=mix(upper,vec3(.87,.30,.42),filaments*.34);
        // Complete the transition before the strip reaches its clamped top.
        color=mix(color,upper,smoothstep(.27,.455,elevation));
        // The sun is a fixed angular light source while clouds travel independently.
        float sunAngle=acos(clamp(dot(d,uSunDirection),-1.,1.));
        float disc=1.-smoothstep(.0055,.0075,sunAngle);
        color+=vec3(7.,4.8,1.8)*disc;
        color+=vec3(.95,.46,.12)*exp(-sunAngle*sunAngle/.00048) + vec3(.38,.15,.04)*exp(-sunAngle*sunAngle/.004);
        float horizonMist=exp(-abs(d.y)*22.)*.12;
        color=mix(color,vec3(.95,.34,.19),horizonMist);
        color=mix(color,color*vec3(.68,.73,.87),uRain*.65);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.name = 'Sunset sky · continuous westward clouds'; sky.renderOrder = -1000;
  sky.onBeforeRender=(_renderer,_scene,camera)=>{sky.position.copy(camera.position);sky.updateMatrixWorld(true);};
  sky.frustumCulled = false; sky.userData.dynamic = true; scene.add(sky);
  return sky;
}
