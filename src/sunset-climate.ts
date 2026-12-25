import * as THREE from 'three';
import { cityWeather, sunsetClimate } from './sunset-climate-state.ts';
export function createSunsetClimate(scene:THREE.Scene){
  return {update(time:number,_camera?:THREE.Vector3,_vehicle?:THREE.Group,_tram?:boolean){
    const state=sunsetClimate(time);cityWeather.rain.value=0;cityWeather.wetness.value=0;
    if(scene.fog instanceof THREE.FogExp2)scene.fog.density=.00042+state.mist*.00016;
    return state;
  }};
}
