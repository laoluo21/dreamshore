export const cityWeather = { wetness: { value: 0 }, rain: { value: 0 } };
/** The bay stays dry; only a slight marine haze breathes across the horizon. */
export function sunsetClimate(time:number) {
  return {rain:0,wetness:0,mist:.12*(.5+.5*Math.sin(time*Math.PI/300)),label:'晴朗黄昏'};
}
