import * as THREE from 'three';
import {StreetKit, feltRoof, rail, windowBand, ac, tree, steel} from './courtyard-kit.ts';
import {streetSignPost} from './courtyard-streetscape.ts';
import {bench, plant, sideWindow, stairFlight} from './courtyard-civic-buildings.ts';
import {bicycle} from './courtyard-buildings.ts';
import {canopy, clothesline, sewing, gableEnd} from './courtyard-housing.ts';

type Solid=(x:number,z:number,w:number,d:number)=>void;
type Home=(k:StreetKit,solid:Solid,cloth:ReturnType<typeof sewing>)=>void;
const stone='#ada896',iron='#54685e',ivory='#d4cbb4',brick='#a87761';

function door(k:StreetKit,x:number,y:number,z:number,color:string){
  k.box(x,y+1.03,z,1.07,2.06,.11,'#716e60');
  k.box(x,y+1.01,z+.06,.93,1.95,.055,color);
  k.box(x,y+1.51,z+.10,.67,.58,.028,'#6b8080','glass');
  k.box(x+.35,y+.98,z+.13,.043,.19,.06,steel,'metal');
}
function rear(k:StreetKit,x:number,y:number,z:number,w=1.35){
  k.box(x,y,z,w,1.22,.09,'#6a8080','glass');
  k.box(x,y,z-.062,.049,1.23,.06,ivory);
  k.box(x,y+.24,z-.063,w,.048,.06,ivory);
  k.box(x,y-.65,z-.07,w+.17,.10,.25,stone);
}
function aerial(k:StreetKit,x:number,y:number,z:number){
  k.rod([x,y,z],[x,y+2.1,z],.031,iron);
  k.rod([x-1.08,y+2,z],[x+.93,y+2,z],.024,iron);
  for(let j=0;j<6;j++){
    const xx=x-.95+j*.33,d=.48-j*.043;
    k.rod([xx,y+2,z-d],[xx,y+2,z+d],.018,steel);
  }
}
function plaque(k:StreetKit,x:number,y:number,z:number,text:string){
  k.box(x,y,z,1.16,.57,.085,ivory);
  k.sign([text],x,y,z+.046,1.09,.51,'#f1ead2','#476773');
}

// The gallery runs the full length. Paired half-flights turn at a landing on its open end.
const galleryBlock:Home=(k,solid,cloth)=>{
  const pitch=2.68,w=13.2,d=5.4;
  k.box(0,4.02,0,w,8.04,d,brick,'brick');solid(0,0,w,d);
  for(let f=0;f<3;f++){
    const y=f*pitch;
    k.box(0,y+.075,3.36,13.45,.15,1.45,stone);
    for(let bay=0;bay<4;bay++){
      const x=-5+bay*3.24;
      door(k,x-.70,y+.14,2.73,bay%2===0?'#626f61':'#8b7058');
      windowBand(k,x+.70,y+1.52,2.76,1.28,1.13,2,'#6c7f78');
      rear(k,x,y+1.47,-2.73,1.81);
    }
    if(f){rail(k,0,y+.14,4.04,13.3);clothesline(k,cloth,3.7-f*2,y+2.12,3.96,2.8,f);}
    if(f<2){
      stairFlight(k,7.33,3.48,y+.12,-1,8,.30,pitch/16,1.29);
      k.box(8.04,y+pitch/2+.03,.88,2.77,.18,1.03,stone);
      stairFlight(k,8.74,1.36,y+pitch/2+.12,1,8,.30,pitch/16,1.29);
      k.box(8.04,y+pitch+.05,3.83,2.8,.16,.93,stone);
    }
    sideWindow(k,-1,-6.63,y+1.54,.1,1.48,1.18);
  }
  solid(8.05,2.36,2.8,3.65);
  for(const x of [-6.48,-3.23,0,3.23,6.48])k.box(x,4.03,4.04,.16,8.06,.16,ivory);
  k.box(0,8.14,3.36,13.56,.19,1.72,stone);feltRoof(k,0,8.11,0,13.45,5.65);
  k.box(-3.1,8.53,-.52,2.45,.76,1.76,'#938d79','brick');aerial(k,-3,8.92,-.5);
  // Brick screen and a row of coal lockers fill the blind end below the turn.
  for(const x of [7.33,8.74])k.box(x,1.38,.96,.21,2.76,.21,stone);
  for(const xx of [-4.51,-3.58,-2.65]){
    k.box(xx,.55,-3.12,.91,1.10,.73,'#918676','brick');
    k.box(xx,.61,-3.51,.72,.84,.065,'#758479','metal');
    k.box(xx-.19,.67,-3.56,.12,.045,.03,'#494f48');solid(xx,-3.12,.91,.78);
  }
  k.piece('box',-3.58,1.17,-3.17,3.04,.11,1.13,'#898b7c','metal',0,-.1);
  plaque(k,-2.7,1.91,2.76,'棉纺一舍');bicycle(k,3.6,-3.42);solid(3.6,-3.42,1.7,.4);
};

// A narrow stair lantern and stacked faceted sunrooms are visible from opposite sides of the tower.
const mosaicTower:Home=(k,solid,cloth)=>{
  const w=6.6,d=6.0,h=13,sea='#89aba1';
  k.box(0,h/2,0,w,h,d,'#c1c7b0','tile');solid(0,0,w,d);
  k.box(0,h/2,-3.38,2.38,h,.82,sea,'tile');solid(0,-3.38,2.38,.82);
  for(let f=0;f<5;f++){
    const y=f*2.6;
    for(const side of [-1,1]){
      const x=side*1.64;
      k.piece('post',x,y+.47,2.91,1.52,.94,1.29,sea,'tile');
      k.piece('post',x,y+2.48,2.91,1.58,.20,1.34,ivory);
      for(let j=-2;j<=2;j++){
        const angle=j*Math.PI/6;
        const px=x+1.45*Math.sin(angle),pz=2.91+1.23*Math.cos(angle);
        k.box(px,y+1.66,pz,.79,1.42,.085,(j+f)%3===0?'#899b97':'#617f82','glass',angle);
        k.box(px+.38*Math.cos(angle),y+1.66,pz-.38*Math.sin(angle),.055,1.48,.10,ivory,'metal',angle);
        k.box(px,y+1.99,pz+.03,.80,.047,.10,ivory,'metal',angle);
      }
      rear(k,side*2.3,y+1.36,-3.05,1.29);
      sideWindow(k,side,side*3.33,y+1.49,-.5,1.85,1.41);
    }
    if(f===1||f===3){
      k.box(2.24,y+.53,-3.22,.77,.51,.36,'#b5b2a3');
      for(let j=0;j<5;j++)k.box(2.24,y+.37+j*.073,-3.42,.62,.029,.046,'#7b8177','metal');
    }
    rear(k,0,y+1.92,-3.83,1.13);
  }
  for(const x of [-1.64,1.64])solid(x,3.46,3,1.3);
  feltRoof(k,0,h+.02,0,6.83,6.16);
  k.box(0,h+.85,-2.62,2.37,1.70,2.26,sea,'tile');
  for(const x of [-.61,0,.61])k.box(x,h+.88,-1.46,.43,.91,.07,'#637a76','glass');
  k.box(0,h+1.77,-2.61,2.66,.15,2.54,ivory);clothesline(k,cloth,-.35,h+1.48,.42,2.65,2);
  for(const xx of [-1.675,.975])k.rod([xx,h+.05,.42],[xx,h+1.49,.42],.03,iron);
  // Entrance on the east gable, away from the two projecting sunrooms.
  k.box(3.35,1.04,1.52,.11,2.08,1.13,iron);k.box(3.83,2.31,1.51,1.12,.14,1.85,ivory);
  k.sign(['青瓷里'],3.37,2.65,1.5,1.23,.41,ivory,iron,Math.PI/2);
};

// Two front gardens share a party wall. The two households have altered their porches independently.
const railwayPair:Home=(k,solid,cloth)=>{
  const gable=gableEnd();
  for(const side of [-1,1]){
    const x=side*3.12,y=side<0?4.75:5.16;
    k.box(x,y/2,0,6.24,y,5.65,side<0?'#b9a58a':'#c1b298','brick');solid(x,0,6.24,5.65);
    k.piece(gable,x,y,0,6.24,1.39,5.65,'#b39b81','brick');
    for(const end of [-1,1])k.piece('box',x,y+.67,end*1.49,6.47,.13,3.46,side<0?'#82665c':'#746e62','roofTile',0,end*.455);
    k.box(x,y+1.43,0,6.58,.18,.22,'#978574','roofTile');
    k.box(x+side*1.1,y+1.36,-.84,.58,1.34,.61,brick,'brick');
    door(k,x-side*1.22,.05,2.86,side<0?'#5d796d':'#795e4b');
    windowBand(k,x+side*.91,1.45,2.87,2.06,1.31,3,'#71837a');
    for(const xx of [-1.43,1.43]){windowBand(k,x+xx,3.67,2.87,1.64,1.20,2);rear(k,x+xx,3.6,-2.86);rear(k,x+xx,1.38,-2.86);}
    canopy(k,side<0?'tin':'canvas',x-side*1.18,2.35,2.88,2.20,side<0?'#79918a':'#a46e5f',1.02);
    sideWindow(k,side,x+side*3.15,3.61,-.35,1.59,1.24);
    // Gate openings lead from the lane into each narrow front garden.
    const fenceX=x+side*.99;
    k.box(fenceX,.34,5.62,4.18,.68,.18,brick,'brick');solid(fenceX,5.62,4.18,.18);
    rail(k,fenceX,.68,5.63,4.18);
    k.box(x+side*3.03,.41,4.23,.18,.82,2.86,'#a08970','brick');solid(x+side*3.03,4.23,.18,2.86);
    plant(k,x+side*1.32,.03,4.46,.95);
  }
  k.box(0,.53,4.28,.21,1.06,2.93,stone,'brick');solid(0,4.28,.21,2.93);
  clothesline(k,cloth,-3.1,2.12,-3.98,3.23,1);
  for(const x of [-4.715,-1.485])k.rod([x,0,-3.98],[x,2.13,-3.98],.034,iron);
  // A lean-to kitchen with a stove flue was added against the northern wall.
  k.box(3.78,1.03,-3.66,3.35,2.06,1.72,'#a1927b','brick');solid(3.78,-3.66,3.35,1.72);
  k.piece('box',3.78,2.14,-3.68,3.68,.13,2.09,'#829089','metal',0,-.15);
  rear(k,3.66,1.23,-4.56,1.68);k.rod([5.04,1.78,-4.10],[5.04,3.24,-4.10],.103,'#746f61');
  plaque(k,1.21,1.88,2.88,'铁路双户院');
};

// Upper flats bridge a through bicycle bay. Only the columns and stair core block passage below.
const worksFlats:Home=(k,solid,cloth)=>{
  const w=11.8,d=5.9,base=2.48,pitch=2.56;
  k.box(0,base+1.5*pitch,0,w,3*pitch,d,'#d4c5ab','tile');
  for(const x of [-5.47,0,5.47])for(const z of [-2.56,2.56]){
    k.box(x,1.24,z,.46,base,.48,'#a29b88');solid(x,z,.46,.48);
    k.box(x,.47,z,.48,.90,.50,'#7e9282');
  }
  k.box(-4.10,1.24,-.09,3.55,base,5.68,'#a8b19b','tile');solid(-4.1,-.09,3.55,5.68);
  door(k,-4.1,0,2.79,iron);plaque(k,-5.24,1.70,2.79,'轴承厂家属楼');
  for(const x of [-.95,1.6,3.56]){bicycle(k,x,-1.76);solid(x,-1.76,1.70,.4);}
  for(let f=0;f<3;f++){
    const y=base+pitch*f;
    k.box(0,y,0,w+.28,.19,d+.31,'#9aa78d');
    for(const x of [-3.92,0,3.92]){
      windowBand(k,x,y+1.35,3.00,2.51,1.43,3,'#648184');
      k.box(x,y+.15,3.39,3.09,.18,.93,stone);
      k.box(x,y+.54,3.81,3.08,.68,.14,'#88a49a','tile');
      for(const side of [-1,1])k.box(x+side*1.47,y+.55,3.39,.13,.69,.92,'#a9b39d');
      if((x===0)===(f===1))clothesline(k,cloth,x,y+2.12,3.65,2.9,f+3);
      rear(k,x,y+1.44,-3.0,2.04);
    }
    for(const side of [-1,1])sideWindow(k,side,side*5.93,y+1.45,.42,1.65,1.27);
  }
  const roof=base+3*pitch;feltRoof(k,0,roof,0,12.09,6.23);
  // Evacuated-tube solar heaters lie in pairs on pitched steel racks.
  for(const x of [-2.9,1.82]){
    for(const dx of [-.96,.96])k.rod([x+dx,roof+.12,-.70],[x+dx,roof+1.0,-.70],.045,iron);
    k.rod([x-1.15,roof+1.04,-.70],[x+1.15,roof+1.04,-.70],.24,'#b3b9ad');
    for(let j=0;j<12;j++)k.rod([x-.93+j*.17,roof+.98,-.68],[x-.93+j*.17,roof+.19,.72],.064,'#476b79');
    k.rod([x-1.08,roof+.18,.72],[x+1.08,roof+.18,.72],.07,steel);
  }
};

// Successively shorter floors leave a roof garden over the lower flat at each end.
const terraceHouse:Home=(k,solid,cloth)=>{
  const floors=[{x:0,w:12.6},{x:-1.64,w:9.32},{x:-3.28,w:6.04}];
  solid(0,0,12.6,6.5);
  floors.forEach(({x,w},f)=>{
    const y=f*2.85,top=y+2.85;
    k.box(x,y+1.425,0,w,2.85,6.5,'#c6a187','paint');
    feltRoof(k,x,top,0,w+.19,6.68);
    for(let j=0;j<3-f;j++){
      const xx=-4.58+j*3.23;
      if(f===0&&j===0)door(k,xx,.05,3.30,'#657665');
      else windowBand(k,xx,y+1.58,3.30,1.93,1.37,3,'#6d8084');
      rear(k,xx,y+1.57,-3.29,1.65);
    }
    sideWindow(k,-1,-6.33,y+1.44,-.34,1.53,1.3);
    sideWindow(k,1,x+w/2+.035,y+1.44,-1.52,1.42,1.25);
    if(f<2){
      const xx=x+w/2-1.56;
      for(const zz of [-3.18,3.18])rail(k,xx,top+.17,zz,3.04);
      for(const zz of [-2.9,-.9,1.1,2.92])k.box(x+w/2-.09,top+.56,zz,.06,.87,.06,iron);
      k.box(x+w/2-.09,top+.97,0,.065,.075,6.17,iron);
      // The next flat opens directly onto the roof of the floor below.
      const end=floors[f+1].x+floors[f+1].w/2;
      k.box(end+.055,top+1.09,.92,.12,2.06,1.07,iron);
      k.box(end+.13,top+1.43,.92,.05,.86,.79,'#819191','glass');
      k.box(end+.16,top+1.67,.92,.06,.045,.83,ivory);
      for(const zz of [-2.32,-.96])plant(k,xx+.57,top+.10,zz,.82);
      bench(k,xx,top+.07,1.95,1.84);
    }
  });
  plaque(k,-5.73,1.88,3.31,'石榴台');canopy(k,'hood',-4.58,2.47,3.33,1.74,'#809587');
  const top=8.55;
  for(const x of [-5.72,-5.22])k.rod([x,.14,-3.56],[x,top+.66,-3.56],.034,iron);
  for(let y=.45;y<top+.6;y+=.38)k.rod([-5.72,y,-3.56],[-5.22,y,-3.56],.027,iron);
  for(const x of [-5.72,-2.20])for(const z of [-1.72,1.43])k.box(x,top+.99,z,.10,1.92,.10,'#8d755a');
  for(let j=0;j<8;j++)k.box(-5.85+j*.55,top+1.99,-.14,.16,.15,3.72,'#977b5c');
  for(const z of [-1.72,1.43])k.box(-3.97,top+1.87,z,4.31,.15,.14,'#836c55');
  for(let j=0;j<10;j++)k.piece('leaf',-5.61+(j%5)*.46,top+2.09,-1.31+Math.floor(j/5)*.64,.52,.40,1,'#7c875c','leaves',j,.92);
  clothesline(k,cloth,-3.95,top+1.67,1.43,3.48,4);ac(k,-1.88,1.99,3.46);
};

const homes=[
  {name:'棉纺一舍',x:-63,z:-71,side:1,build:galleryBlock},
  {name:'青瓷里',x:-40,z:-80,side:-1,build:mosaicTower},
  {name:'铁路双户院',x:-62,z:-91,side:1,build:railwayPair},
  {name:'轴承厂家属楼',x:-40,z:-101,side:-1,build:worksFlats},
  {name:'石榴台',x:-61,z:-110.6,side:1,build:terraceHouse}
];

function laneEdges(yard:StreetKit,obstacle:Solid){
  for(const [x,z,w,d] of [[-68.8,-83.4,3.4,4.8],[-32,-105,3.6,4],[-48.4,-119,4.2,2.4]]){
    yard.box(x,.10,z,w+.21,.20,d+.21,'#a29580','brick');
    yard.box(x,.20,z,w,.05,d,'#7d725b','asphalt');obstacle(x,z,w+.21,d+.21);
    for(let zz=-d/2+.38;zz<d/2;zz+=.62)for(let xx=-w/2+.32;xx<w/2;xx+=.62){
      const a=xx+zz;
      for(let i=0;i<3;i++)yard.piece('leaf',x+xx,.44+.026*i,z+zz,.26,.23,1,i===0?'#5e774e':'#8c995d','leaves',a+i*2, .74);
    }
  }
  for(const z of [-66,-83,-100,-117]){
    const x=-54.7;
    yard.piece('post',x,2.83,z,.108,5.66,.108,'#938d7d');
    yard.box(x,5.36,z,1.31,.12,.12,'#786a57');obstacle(x,z,.22,.22);
    for(const dx of [-.50,.50]){
      yard.piece('post',x+dx,5.53,z,.083,.25,.083,ivory);
      if(z===-117)continue;
      for(let j=0;j<6;j++){
        const point=(i:number)=>[x+dx,5.66-.54*Math.sin(Math.PI*i/6),z-17*i/6];
        yard.rod(point(j),point(j+1),.021,'#5b6055');
      }
    }
    yard.rod([x,4.49,z],[x+1.28,4.84,z],.039,iron);
    yard.piece('ball',x+1.31,4.78,z,.30,.13,.21,'#c1c1ae','metal');
  }
}

export function addResidentLane(scene:THREE.Scene,yard:StreetKit,atlas:StreetKit['atlas'],surfaces:StreetKit['surfaces'],obstacle:Solid){
  const cloth=sewing();
  yard.box(-51,-.315,-93,50,.55,65,'#aba796','asphalt');
  yard.box(-47,-.016,-64,11,.036,3.7,'#898c81','asphalt');
  yard.box(-51,-.018,-91,4.9,.037,56,'#898c81','asphalt');
  streetSignPost(yard,-46.9,-63.15,0,'榆 荫 里 ↑','棉纺一舍 · 铁路双户院','#24557a',obstacle);
  for(const [x,z,s] of [[-65,-60,2.12],[-46,-71,1.67],[-62,-82,1.82],[-44,-91.7,1.55],[-63,-103,2.0],[-42,-116,2.05]]){
    tree(yard,x,z,s,-z);obstacle(x,z,1.60*s,1.10*s);
  }
  laneEdges(yard,obstacle);
  return homes.map(({name,x,z,side,build})=>{
    const k=new StreetKit(scene,name,atlas,surfaces);k.group.position.set(x,0,z);k.group.rotation.y=side*Math.PI/2;
    const solid:Solid=(lx,lz,w,d)=>obstacle(x+side*lz,z-side*lx,d,w);
    const end=x+side*2;
    yard.box((end-51)/2,-.003,z,Math.abs(end+51),.040,2.5,'#b6b09e','paving');
    build(k,solid,cloth);return k.finish();
  });
}
