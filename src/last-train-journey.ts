/**
 * 13 · 开往昨天. The timetable: where the train is, and what hour it is there.
 * Everything is a pure function of the room clock, so a pause or a cached return
 * always resumes on the same metre of track.
 */
export const LEG=120;
const CRUISE=9.5,EASE=6,OMEGA=2*Math.PI/LEG;
/** Metres between two platforms, and once around the whole line. */
export const LEG_LENGTH=CRUISE*LEG;
export const STATIONS=[
  {name:'今天',pinyin:'JIN TIAN',hour:'午后',minutes:16*60+20},
  {name:'昨天',pinyin:'ZUO TIAN',hour:'黄昏',minutes:18*60+46},
  {name:'小时候',pinyin:'XIAO SHI HOU',hour:'星夜',minutes:22*60+8},
  {name:'外婆家',pinyin:'WAI PO JIA',hour:'清晨',minutes:29*60+24},
] as const;
export const LINE_LENGTH=LEG_LENGTH*STATIONS.length;

/** The train drifts past every platform and opens up over the water in between. */
export const travelled=(t:number)=>CRUISE*t-EASE/OMEGA*Math.sin(OMEGA*t);
export const speedAt=(t:number)=>CRUISE-EASE*Math.cos(OMEGA*t);
export const phaseAt=(t:number)=>{const p=(t/LEG)%STATIONS.length;return p<0?p+STATIONS.length:p;};

export function hourAt(t:number){
  const p=phaseAt(t),i=Math.floor(p),f=p-i,a=STATIONS[i].minutes;
  let b:number=STATIONS[(i+1)%STATIONS.length].minutes;
  if(b<a)b+=24*60;
  const m=Math.floor(a+(b-a)*f)%(24*60);
  return String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
}
export function stationHint(t:number){
  const p=phaseAt(t),near=Math.round(p)%STATIONS.length,off=Math.abs(p-Math.round(p));
  if(off<.055)return {at:STATIONS[near],next:STATIONS[(near+1)%STATIONS.length]};
  return {next:STATIONS[Math.ceil(p)%STATIONS.length]};
}

/** Turning the wall clock doesn't cut to another sky: the train really covers the distance. */
export class Journey {
  private from=0;private to=0;private began=0;private seconds=0;
  /** How far the wall clock has run ahead of the room clock. */
  ahead=0;rushing=0;
  at(clock:number){
    if(this.seconds>0){
      const x=Math.min(1,Math.max(0,(clock-this.began)/this.seconds));
      const s=x*x*x*(x*(6*x-15)+10);
      this.ahead=this.from+(this.to-this.from)*s;
      this.rushing=30*x*x*(x-1)*(x-1)/1.875;
      if(x>=1){this.ahead=this.to;this.seconds=0;this.rushing=0;}
    }
    return clock+this.ahead;
  }
  /** Ride on to just before the next platform. Returns its station. */
  windForward(clock:number){
    const now=this.at(clock),seconds=5.2,lead=5;
    // While already winding, a further turn aims for the stop after that one.
    // A platform that is already in sight arrives by itself, so ride on to the one behind it.
    const base=this.seconds>0?this.began+this.seconds+this.to+lead+1:now+lead+seconds+12;
    const stop=Math.floor(base/LEG)+1;
    this.from=now-clock;this.to=stop*LEG-lead-(clock+seconds);
    this.began=clock;this.seconds=seconds;
    return STATIONS[stop%STATIONS.length];
  }
}

export type RGB=readonly [number,number,number];
export interface Sky {
  zenith:RGB;mid:RGB;horizon:RGB;
  /** Direct light through the windows, and the glow it leaves around itself in the sky. */
  light:RGB;glow:RGB;elevation:number;
  cloud:RGB;shade:RGB;
  deep:RGB;shallow:RGB;
  lamp:number;stars:number;mist:number;exposure:number;
  tint:RGB;
}
const key=(at:number,s:Sky)=>({at,s});
// Linear-light colours. The afternoon and the evening each keep one complementary accent.
const hours=[
  key(0,{zenith:[.055,.205,.56],mid:[.17,.46,.82],horizon:[.60,.86,.95],light:[8.6,7.2,5.1],glow:[1.0,.92,.72],elevation:33,
    cloud:[1.95,1.78,1.52],shade:[.34,.50,.72],deep:[.016,.135,.17],shallow:[.17,.47,.44],lamp:.05,stars:0,mist:.10,exposure:1,tint:[1.03,1,.96]}),
  key(.56,{zenith:[.075,.17,.42],mid:[.36,.45,.60],horizon:[1.18,.78,.44],light:[9.4,5.2,2.1],glow:[2.0,1.02,.36],elevation:15,
    cloud:[2.1,1.32,.72],shade:[.36,.38,.56],deep:[.03,.10,.14],shallow:[.27,.33,.28],lamp:.22,stars:0,mist:.16,exposure:1.02,tint:[1.05,.99,.93]}),
  key(1,{zenith:[.070,.085,.27],mid:[.40,.20,.38],horizon:[1.30,.47,.26],light:[7.4,2.65,1.05],glow:[2.9,.80,.26],elevation:6.2,
    cloud:[2.0,.70,.42],shade:[.30,.19,.38],deep:[.045,.045,.12],shallow:[.24,.17,.24],lamp:.55,stars:.10,mist:.18,exposure:1.05,tint:[1.05,.97,.98]}),
  key(1.34,{zenith:[.028,.045,.17],mid:[.11,.115,.32],horizon:[.56,.26,.32],light:[0,0,0],glow:[.42,.13,.12],elevation:-3,
    cloud:[.26,.17,.27],shade:[.075,.082,.18],deep:[.012,.025,.075],shallow:[.05,.07,.13],lamp:.95,stars:.42,mist:.17,exposure:1.16,tint:[.99,.98,1.06]}),
  key(1.62,{zenith:[.007,.013,.052],mid:[.016,.032,.102],horizon:[.052,.090,.19],light:[0,0,0],glow:[0,0,0],elevation:12,
    cloud:[.055,.075,.13],shade:[.016,.024,.052],deep:[.003,.010,.028],shallow:[.010,.026,.050],lamp:1,stars:1,mist:.12,exposure:1.3,tint:[1.03,.985,.99]}),
  key(2.05,{zenith:[.005,.012,.046],mid:[.013,.034,.098],horizon:[.046,.102,.19],light:[.62,.92,1.42],glow:[.10,.15,.24],elevation:27,
    cloud:[.10,.145,.23],shade:[.014,.026,.056],deep:[.002,.011,.028],shallow:[.010,.032,.052],lamp:.9,stars:1,mist:.12,exposure:1.34,tint:[1.03,.985,.99]}),
  key(2.62,{zenith:[.014,.022,.080],mid:[.042,.060,.155],horizon:[.17,.16,.26],light:[0,0,0],glow:[0,0,0],elevation:18,
    cloud:[.12,.12,.19],shade:[.036,.045,.088],deep:[.006,.016,.040],shallow:[.024,.04,.065],lamp:.72,stars:.75,mist:.35,exposure:1.26,tint:[1,.98,1.05]}),
  key(3,{zenith:[.13,.22,.42],mid:[.44,.40,.52],horizon:[1.12,.70,.56],light:[5.6,3.3,2.0],glow:[1.65,.80,.46],elevation:8.5,
    cloud:[1.62,.98,.78],shade:[.34,.30,.44],deep:[.055,.10,.15],shallow:[.30,.32,.33],lamp:.12,stars:0,mist:.62,exposure:1,tint:[1.03,.985,1]}),
  key(3.5,{zenith:[.10,.31,.56],mid:[.34,.63,.75],horizon:[.92,1.00,.90],light:[6.6,5.6,4.0],glow:[1.2,1.0,.66],elevation:22,
    cloud:[1.80,1.68,1.44],shade:[.48,.60,.68],deep:[.035,.165,.165],shallow:[.27,.52,.44],lamp:.05,stars:0,mist:.42,exposure:1,tint:[1.01,1.01,.97]}),
];
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const blend=(a:RGB,b:RGB,t:number):RGB=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export function skyAt(phase:number):Sky{
  const n=hours.length;let i=n-1;
  for(let j=0;j<n;j++)if(phase>=hours[j].at)i=j;
  const a=hours[i],b=hours[(i+1)%n],end=i===n-1?STATIONS.length:b.at;
  let t=(phase-a.at)/(end-a.at);t=t*t*(3-2*t);
  const out={} as Record<string,number|RGB>;
  for(const [k,v] of Object.entries(a.s)){
    const w=b.s[k as keyof Sky];
    out[k]=typeof v==='number'?lerp(v,w as number,t):blend(v as RGB,w as RGB,t);
  }
  return out as unknown as Sky;
}
/** The moon takes over on the other side of the carriage once the sun has gone. */
export const moonlit=(phase:number)=>phase>=1.62&&phase<2.62;
export function lightDirection(phase:number,elevation:number):RGB{
  const e=elevation*Math.PI/180,side=moonlit(phase)?1:-1,az=(side>0?37:28)*Math.PI/180;
  return [side*Math.cos(az)*Math.cos(e),Math.sin(e),-Math.sin(az)*Math.cos(e)];
}
