import { bridge } from './after-school-link.ts';
import * as THREE from 'three';
import { buildClassroom, classroomOpenings } from './after-school-classroom.ts';

export type CampusWing = {
  x:number; z:number; w:number; d:number; floors:number;
  kind:'classroom'|'hall'|'annex'|'service'; angle?:number; joined?:boolean;
};
type P = [number,number,number];
type Rand = ()=>number;
const pi=Math.PI;

function texture(width:number,height:number,draw:(g:CanvasRenderingContext2D)=>void){
  if(typeof document==='undefined')return new THREE.Texture();
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d')!);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

// Ten-centimetre square tiles. Grime collects beneath the coping and in the
// joints. The relief comes from the projecting piers and sills, not a bump map.
function tileMap(rand:Rand){
  const map=texture(512,512,g=>{
    g.fillStyle='#a49e94';g.fillRect(0,0,512,512);
    for(let y=0;y<512;y+=16)for(let x=0;x<512;x+=16){
      const c=Math.round(210+rand()*17);
      g.fillStyle='rgb('+c+','+(c-3)+','+(c-10)+')';g.fillRect(x+.65,y+.7,15.35,15.3);
      g.fillStyle='#fffef035';g.fillRect(x+1,y+1,14,.85);
      g.fillStyle='#5b473523';g.fillRect(x+1,y+15,14,1);
    }
    for(let i=0;i<180;i++){
      const x=rand()*512,y=rand()*512,w=1+rand()*9,h=10+rand()*112;
      const drip=g.createLinearGradient(0,y,0,y+h);drip.addColorStop(0,'#54473715');drip.addColorStop(1,'#54473700');
      g.fillStyle=drip;g.fillRect(x,y,w,h);
    }
    for(let i=0;i<18000;i++){
      g.fillStyle=i%2?'#37281b0e':'#fff7e917';g.fillRect(rand()*512,rand()*512,1+rand(),1+rand());
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  return map;
}

// A shared atlas keeps curtains, classroom interiors, stair flights and notices
// sharp at eye level. The nearest steel grilles stand proud of the glazing.
const atlasRows=5;
function joinery(rand:Rand){
  return texture(1536,384*atlasRows,g=>{
    g.scale(1.5,1.5);
    const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
    for(let n=0;n<16;n++){
      g.save();g.translate(n%4*256,Math.floor(n/4)*256);
      g.beginPath();g.rect(0,0,256,256);g.clip();
      if(n<12){
        const door=n===10||n===11, blue=n===8||n===9;
        const glass=g.createLinearGradient(0,0,13,256);
        glass.addColorStop(0,blue?'#204960':'#182228');
        glass.addColorStop(.45,blue?(n===8?'#598da1':'#527b8a'):['#44575c','#506365','#56686c','#384e56'][n%4]);
        glass.addColorStop(1,blue?'#173c5b':'#1c2a2e');
        g.fillStyle=glass;g.fillRect(0,0,256,256);
        for(let j=0;j<30;j++){
          const x=rand()*256,w=4+rand()*42;
          rect(x,185+rand()*38,w,20+rand()*36,j%2?'#0b191c52':'#20262656');
          if(!blue)rect(x,182+rand()*26,w,3,'#99795f60');
        }
        if(!door&&!blue){
          for(const s of [-1,1]){
            const w=rand()*88+3;
            for(let i=0;i<w;i++){
              const a=.36+.09*Math.sin(i*.47)+.085*Math.cos(i*.14);
              rect(s<0?i:255-i,16+rand()*3,1.3,203+rand()*13,'rgba(221,208,179,'+a+')');
            }
          }
          if(n%3===1)rect(n===4?64:129,56,62,191,'#182326');
        }
        for(let i=0;i<4;i++)rect(i*64,0,64,256,i%3===n%3?'#b9dee82b':'#0d233216');
        for(let i=0;i<80;i++){
          const x=rand()*256;
          g.fillStyle=blue?'#16304859':'#0c262a48';g.beginPath();
          g.arc(x,218+18*Math.sin(.032*x)+rand()*45,rand()*15,0,2*pi);g.fill();
        }
        // Silhouettes sit behind the mullions. A thin break at each sheet
        // prevents the sky reflection from reading as one painted strip.
        if(blue){
          for(let j=0;j<4;j++){
            const x=j*64;
            const glow=g.createLinearGradient(x,0,x+64,0);
            glow.addColorStop(0,'#cee9ee22');glow.addColorStop(1,'#cee9ee00');
            g.fillStyle=glow;g.fillRect(x,7,64,236);
            for(let k=0;k<18;k++){
              const px=x+k*3.5,py=190+19*Math.sin(.034*px+n)+13*Math.cos(.072*px)+5*Math.sin(12*k);
              rect(px,py,3.6,240-py,'#132e4177');
            }
          }
          if(n===9){
            // Handrail and the staggered flight inside the stairwell.
            for(let j=0;j<18;j++){
              const x=16+j*12,y=207-j*7.2;
              rect(x,y,13,9,'#0d2d416d');rect(x+2,y-38,2,38,'#1838478d');
            }
            g.beginPath();g.moveTo(16,171);g.lineTo(230,41);g.strokeStyle='#1e3947a0';g.lineWidth=5;g.stroke();
          }
        }else if(!door){
          // Pale tubes, chalk ledges, books and a glimpse of old wooden desks.
          for(const x of [36,142])rect(x,32+n%3*5,71,2.1,'#f5eacd62');
          for(let j=0;j<4;j++){
            const x=9+60*j,y=192+8*Math.sin(32*j+n);
            rect(x,y,49,5,'#b6937359');
            for(const shift of [2,43])rect(x+shift,y+4,3,22,'#30342d99');
            if((j+n)%3===0){
              for(let k=0;k<5;k++)rect(x+5+k*4,y-11-k%3*3,3,11+k%3*3,['#bc74637a','#bbb19ab0','#84989193'][k%3]);
            }
          }
        }
        const frame=blue?'#253e4c':door?'#969f9d':'#c5c6be';
        for(let i=0;i<=4;i++)rect(i*64-2,0,4,256,frame);
        for(const y of [2,54,252])rect(0,y-2,256,5,frame);
        if(n===6){
          for(let i=0;i<16;i++)rect(8+i*16,0,1.7,256,'#a8b0aacc');
          for(let i=0;i<9;i++)rect(0,12+i*29,256,1.6,'#bcbdb9cf');
        }
        if(door){
          rect(0,211,256,43,n===11?'#4f736e':'#63767a');
          rect(0,207,256,5,frame);rect(0,127,256,3,'#b5aaa877');
          for(let i=0;i<2;i++){
            const u=128*i;
            rect(u+3,3,121,49,'#b6cbc32a');
            rect(u+6,207,115,3,'#f7f3d757');
            rect(u+7,136,114,7,n===10?'#ad684bcc':'#4e817dd6');
            for(let k=0;k<3;k++)rect(u+56+6*k,137,3,4,'#e5dbbaaf');
          }
        }
        const recess=g.createLinearGradient(0,0,0,47);
        recess.addColorStop(0,'#0c1620a3');recess.addColorStop(1,'#0c162000');
        g.fillStyle=recess;g.fillRect(0,0,256,47);
      }else if(n===12||n===13){
        rect(0,0,256,256,n===12?'#336052':'#535753');
        rect(6,6,244,244,n===12?'#2e5142':'#434f4c');
        g.textAlign='center';g.textBaseline='middle';
        g.font='bold 29px "KaiTi","Kaiti SC",serif';g.fillStyle='#e8d8ba';
        g.fillText(n===12?'公　告　栏':'学 习 园 地',128,25,105);
        rect(11,43,234,2,'#ceb789');
        // Everyday notes for the glazed cases. No student names or dates.
        const sheets=[
          ['图书借阅','请随身带好借书证。','翻到喜欢的那一页，','夹一枚书签就好。','暑假借回家的书，','开学记得带回来。'],
          ['失物招领','操场边拾到一件校服、','一只蓝色的铅笔盒。','另有一串自行车钥匙，','系着一根红绳。','请失主到值班室认领。'],
          ['值日安排'],['校园一角','树叶落在跑道上，','风一吹，又跑了半圈。'],
          ['读书笔记','把喜欢的句子抄下来，','也写下自己的想法。','别忘了在最后一行，','记上书名和页码。'],
          ['温馨提示','离开教室前，','请把椅子摆整齐，','关好门窗，','记得关灯、关电扇。'],
        ];
        for(let i=0;i<6;i++){
          const x=13+i%3*78,y=53+Math.floor(i/3)*95;
          g.save();g.translate(x,y);g.rotate((rand()-.5)*.06);
          rect(0,0,69,84,['#e5dfcb','#dbbd9c','#c6d5cc','#e6dcca'][i%4]);
          const [title,...lines]=sheets[i];
          g.fillStyle=i%2?'#8b4037':'#534838';g.font='bold 10px "Songti SC",serif';
          g.fillText(title,34.5,10.2,31);rect(8,16,53,.8,'#887e6999');
          if(i===2){
            for(let k=0;k<=5;k++)rect(5+k*11.4,20,.8,56,'#62786d');
            for(let k=0;k<=5;k++)rect(5,20+k*11.2,57,.8,'#62786d');
            g.fillStyle='#3a524a';g.font='7px "Songti SC",serif';
            for(let j=0;j<5;j++){
              g.fillText('一二三四五'[j],11+j*11.4,26);
              for(let k=0;k<4;k++)g.fillText(String((j+k)%5+1)+'组',11+j*11.4,37+k*11.2,9.1);
            }
          }else if(i===3){
            rect(6,20,56,29,'#9cafa9');rect(15,26,36,18,'#e3d8bc');
            for(let j=0;j<3;j++)for(let k=0;k<8;k++)rect(17+k*4.3,28+j*5,3,3.4,'#577579');
            for(let k=0;k<5;k++){
              g.fillStyle='#607b51';g.beginPath();g.ellipse(8+k*12,40,5,7+3*Math.sin(k),0,0,pi*2);g.fill();
            }
            rect(6,45,56,5,'#b3b292');
          }
          g.textAlign='left';g.fillStyle='#494738';g.font='8px "Songti SC",serif';
          lines.forEach((line,j)=>g.fillText(line,6,(i===3?59:25)+j*10.6,Math.min(57,line.length*5.25)));
          rect(31,1,4,3,'#9d4935');g.restore();
        }
      }else if(n===14){
        // The clock is stopped at the room's time of day.
        rect(0,0,256,256,'#36474b');g.fillStyle='#ded9c9';
        g.beginPath();g.arc(128,128,119,0,2*pi);g.fill();g.translate(128,128);
        for(let i=0;i<60;i++){
          rect(-1.6,-112,i%5?2:4,i%5?6:15,'#344041');g.rotate(pi/30);
        }
        for(const [t,l,w,c] of [[(5+46/60)/12,61,9,'#252d2d'],[46/60,92,6,'#252d2d'],[.33,98,2,'#b54831']] as const){
          g.save();g.rotate(t*2*pi);rect(-w/2,-l,w,l+14,c);g.restore();
        }
      }else{
        rect(0,0,256,256,'#484d4d');
        for(let j=0;j<24;j++){rect(0,2+j*10.7,256,6,'#939b94');rect(0,2+j*10.7,256,1.4,'#d6d1bf');}
      }
      g.restore();
    }
    // Fine grilles on the upper storeys are baked over four variations of
    // the glazing. Mipmaps keep the bars from sparkling across the courts.
    for(const [i,source] of [3,4,5,7].entries()){
      g.save();g.translate(i*256,1024);
      g.drawImage(g.canvas,source%4*384,Math.floor(source/4)*384,384,384,0,0,256,256);
      rect(0,0,256,256,'#a7babb40');
      for(let j=0;j<16;j++)rect(8+j*16,0,1.9,256,'#c5cbc5df');
      for(let j=0;j<7;j++)rect(0,12+j*38,256,2.1,'#c1c6bdde');
      g.restore();
    }
  });
}

// In the courtyard photographs thin trailing stems overlap the pale, tiled
// balcony fronts. Two crossed strips per planter preserve their silhouette.
function trailingPlants(rand:Rand){
  return texture(512,192,g=>{
    const shades=['#203b1f','#334f2c','#435931','#60763b','#78894a','#829951'];
    for(let i=0;i<160;i++){
      const x=23+rand()*466,y=52+rand()*18;
      const length=(i%9===0?95:25)*(.48+rand()*.73);
      const bow=(rand()-.5)*61;
      g.strokeStyle='#41492c';g.lineWidth=1.3;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+bow,y-26,x+bow,y+length);g.stroke();
      for(let j=0;j<18;j++){
        const f=j/18;
        const u=x+bow*f*(2-f)+(rand()-.5)*14,v=y+length*f*f-52*f*(1-f);
        g.fillStyle=shades[Math.floor(rand()*4)+(v<52?2:0)];
        g.beginPath();g.ellipse(u,v,2+rand()*2,4+rand()*6,(j%2?1:-1)*rand(),0,2*pi);g.fill();
      }
    }
  });
}

// Quad batches use building-local coordinates and an orthonormal wall frame.
// One set of materials serves all four elevations, including angled wings.
class Surfaces {
  xyz:number[]=[];uv:number[]=[];colors:number[]=[];indices:number[]=[];
  quad(a:P,b:P,c:P,d:P,tint:string,u0=0,v0=0,u1=1,v1=1,topShade=1){
    const start=this.xyz.length/3,col=new THREE.Color(tint);
    this.xyz.push(...a,...b,...c,...d);
    this.uv.push(u0,v0,u1,v0,u1,v1,u0,v1);
    for(let i=0;i<4;i++){
      const k=i<2?1:topShade;
      this.colors.push(col.r*k,col.g*k,col.b*k);
    }
    this.indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  addTo(group:THREE.Group,material:THREE.Material,cast:boolean){
    if(!this.indices.length)return;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    geo.setIndex(this.indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,material);mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);
  }
}

export function buildWings(parent:THREE.Group,buildings:readonly CampusWing[]){
  if(!buildings.length)return;
  let state=51937;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  const tiles=new THREE.MeshStandardMaterial({map:tileMap(rand),vertexColors:true,roughness:.69});
  const glass=new THREE.MeshStandardMaterial({map:joinery(rand),vertexColors:true,roughness:.38,metalness:.08});
  const leaves=new THREE.MeshStandardMaterial({map:trailingPlants(rand),vertexColors:true,roughness:.88,side:THREE.DoubleSide,alphaTest:.36});
  const trim=new THREE.MeshStandardMaterial({roughness:.69});
  const cube=new THREE.BoxGeometry();
  const shadow=new THREE.MeshBasicMaterial({
    transparent:true,depthWrite:false,map:texture(128,128,g=>{
      const a=g.createLinearGradient(0,0,0,128);
      a.addColorStop(0,'#24180fc0');a.addColorStop(.25,'#211b154d');a.addColorStop(1,'#23191000');
      g.fillStyle=a;g.fillRect(0,0,128,128);
    })
  });
  const warm='#d4ccbb',silver='#b1b3ab',slate='#707879',deep='#36464b';
  const names={classroom:'教学楼外廊',annex:'综合楼',hall:'蓝顶场馆',service:'校舍'};
  // The eastern end steps down and changes from open galleries to a bank
  // of windows. Preserve the original 25-bay grid and classroom openings.
  const ranges=buildings.flatMap((building):CampusWing[]=>{
    if(building.kind!=='classroom')return [building];
    const a=building.x-building.w/2,w=.34+(building.w-.34)*16/25,e=building.w-w;
    return [{...building,x:a+w/2,w},
      {...building,kind:'annex',joined:true,x:a+w+e/2,w:e,floors:5}];
  });
  for(const building of ranges){
    const {x,z,w,d,kind}=building;
    const room=kind==='classroom',hall=kind==='hall',utility=kind==='service';
    const group=new THREE.Group();
    group.name='稻田 · '+names[kind];
    group.position.set(x,0,z);group.rotation.y=building.angle??0;parent.add(group);
    const bays=new Surfaces(),openings=new Surfaces(),green=new Surfaces();
    const pieces:{matrix:THREE.Matrix4,color:THREE.Color}[]=[];
    const scratch=new THREE.Object3D();
    function box(x:number,y:number,z:number,w:number,h:number,d:number,col:string,yaw=0,pitch=0){
      scratch.position.set(x,y,z);scratch.scale.set(w,h,d);scratch.rotation.set(pitch,yaw,0,'YXZ');scratch.updateMatrix();
      pieces.push({matrix:scratch.matrix.clone(),color:new THREE.Color(col)});
    }
    const floors=Math.max(1,Math.round(building.floors));
    const level=utility?3.22:hall?3.92:3.53;
    const height=hall?Math.max(7.84,floors*level):floors*level;
    const arcade=room&&floors>1?Math.min(2.16,d*.22):0;
    const body=utility?'#e0d3bf':hall?'#efefee':room?'#f2f5f3':'#fff5eb';
    const band=hall?'#486782':utility?'#6f8377':room?'#8e9d9f':'#b48b75';
    const cap=utility?'#7f817a':'#a9a9a0';

    // A wall's local +x runs left to right as seen from the courtyard,
    // its +z points out of the building. The wall line is the collision edge.
    function facade(ox:number,oz:number,length:number,angle:number,front:boolean,back:boolean){
      const co=Math.cos(angle),si=Math.sin(angle),end=!front&&!back,trackSide=room&&back;
      const at=(u:number,y:number,v:number):P=>[ox+co*u+si*v,y,oz-si*u+co*v];
      const beam=(u:number,y:number,v:number,l:number,h:number,b:number,color:string)=>{
        const [X,Y,Z]=at(u,y,v);box(X,Y,Z,l,h,b,color,angle);
      };
      function ceramic(u:number,y:number,v:number,l:number,h:number,color=body,shade=1){
        const a=u-l/2,b=u+l/2,t=y+h;
        const scale=trackSide?5.6:3.2;
        bays.quad(at(a,y,v),at(b,y,v),at(b,t,v),at(a,t,v),color,a/scale,y/3.2,b/scale,t/3.2,shade);
      }
      function panel(u:number,y:number,v:number,l:number,h:number,id:number,col='#ffffff'){
        const a=u-l/2,b=u+l/2,t=y+h,tx=id%4,ty=atlasRows-1-Math.floor(id/4);
        openings.quad(at(a,y,v),at(b,y,v),at(b,t,v),at(a,t,v),col,
          (tx+.008)/4,(ty+.008)/atlasRows,(tx+.992)/4,(ty+.992)/atlasRows);
      }
      // Stand the ground-floor steel mesh off the windows. The player walks
      // within arm's reach of these bars, so their parallax matters.
      function guard(u:number,y:number,v:number,l:number,h:number){
        const depth=v+.164,count=Math.round(l/.184);
        for(let i=1;i<count;i++)beam(u-l/2+l*i/count,y+h*.5,depth,.014,h,.018,'#989d97');
        for(const t of [.07,.52,.93])beam(u,y+h*t,depth+.013,l,.025,.024,'#909891');
        for(const s of [-1,1])beam(u+s*l*.5,y+h*.5,depth,.032,h,.05,'#a7aaa1');
      }
      // In both court photographs the white tile runs between the windows
      // without a projecting frame on every bay. Model the recess itself.
      // Match the three see-through openings made by buildClassroom.
      function trackWindow(u:number,y:number,step:number,narrow:boolean,id?:number){
        const floor=y+(y>0?.1075:0),base=floor+.806,top=floor+2.954;
        const l=narrow?step*.43:step-.59,reveal=.098,left=u-l/2,right=u+l/2;
        // Wrap the live classroom's slab and plaster with the same tiles,
        // leaving its sill, window frames, open pane and sightline intact.
        const face=id===undefined?.024:0,bottom=id===undefined?y-.15:y;
        ceramic(u,bottom,face,step,base-bottom);
        ceramic(u,top,face,step,y+level-top);
        for(const s of [-1,1]){
          ceramic(u+s*(step+l)/4,base,face,(step-l)/2,top-base);
          if(id===undefined)continue;
          const x=u+s*l/2,a=s>0?-reveal:0,b=s>0?0:-reveal;
          bays.quad(at(x,base,a),at(x,base,b),at(x,top,b),at(x,top,a),'#babdb2',0,0,.036,.67);
        }
        if(id===undefined)return;
        bays.quad(at(left,top,-reveal),at(right,top,-reveal),at(right,top,0),at(left,top,0),'#979b94',0,0,l/5.6,.03);
        panel(u,base,-reveal,l,top-base,id);
        beam(u,base-.032,.01,l+.14,.076,.242,'#c4c4b9');
        if(y===0){
          guard(u,base,-.06,l,top-base);
          beam(u,top,.057,l+.11,.041,.16,'#949d98');
        }
      }
      function downpipe(u:number){
        const metal='#7e8b90',v=.153;
        // One round section per downpipe in the existing facade batch.
        for(let i=0;i<10;i++){
          const p=(k:number,y:number)=>at(u+.058*Math.sin(k*pi/5),y,v+.058*Math.cos(k*pi/5));
          bays.quad(p(i,.112),p(i+1,.112),p(i+1,height+.64),p(i,height+.64),metal,.01,.01,.018,.018);
        }
        for(let y=.57;y<height+.78;y+=level){
          beam(u,y,.068,.056,.072,.139,'#707774');
          beam(u,y,v,.14,.044,.13,'#8a9190');
        }
        beam(u,height+.616,.062,.131,.137,.193,metal);
        const [X,Y,Z]=at(u,.113,.207);
        box(X,Y,Z,.121,.194,.121,metal,angle,-.79);
      }
      function condenser(u:number,y:number,v:number){
        // Cantilevered steel cradle, louvred cover and condensate hose.
        for(const s of [-1,1]){
          beam(u+s*.292,y-.292,v+.199,.042,.046,.452,slate);
          beam(u+s*.292,y-.156,v+.031,.043,.35,.051,slate);
        }
        beam(u,y,v+.22,.826,.516,.37,'#c5c1b3');
        panel(u-.104,y-.204,v+.415,.531,.408,15);
        beam(u+.29,y+.143,v+.416,.131,.073,.022,'#637a85');
        beam(u+.454,y-.092,v+.145,.065,.21,.064,'#aaa897');
        beam(u+.289,y-.185,v+.158,.392,.04,.04,'#a5a399');
      }
      function vent(u:number,l:number){
        beam(u,1.915,.032,l+.136,.714,.075,'#8f9991');
        beam(u,1.915,.08,l,.595,.033,'#334443');
        for(let i=0;i<8;i++){
          const [X,Y,Z]=at(u,1.661+.073*i,.132);
          box(X,Y,Z,l,.029,.117,'#9fa69e',angle,.38);
        }
        beam(u,1.584,.101,l+.17,.057,.24,cap);
        beam(u,1.915,.16,.038,.61,.068,slate);
      }
      function sash(u:number,y:number,v:number,l:number,h:number,id:number,dim=false){
        beam(u,y+h/2,v+.021,l+.099,h+.084,.072,dim?'#394341':'#626966');
        panel(u,y,v+.082,l,h,id,dim?'#b3b7b2':'#ffffff');
        beam(u,y-.064,v+.105,l+.18,.095,.275,dim?'#94968c':'#bbb9ae');
        if(!dim&&y<3.2){
          guard(u,y,v,l,h);
          beam(u,y+h+.051,v+.094,l+.17,.093,.23,'#b7b6ac');
          for(const side of [-1,1])beam(u+side*(l/2+.038),y+h/2,v+.063,.07,h+.04,.139,silver);
        }
      }
      function entry(u:number,l:number){
        const h=hall?3.03:2.72;
        beam(u,h*.5,.041,l+.21,h+.14,.14,deep);
        panel(u,.065,.14,l,h-.056,utility?11:10);
        for(const a of [-.5,0,.5])beam(u+l*a,h/2,.147,.066,h,.086,silver);
        for(const a of [-.1,.1])beam(u+a,1.14,.21,.036,.66,.073,'#b3a892');
        beam(u,.053,.134,l+.26,.106,.38,slate);
        beam(u,h*.789,.149,l,.058,.083,silver);
        for(const a of [-.25,.25])beam(u+l*a,h*.39,.143,.042,h*.78,.063,'#969e97');
        beam(u,h+.213,.61,l+.85,.177,1.56,'#a9ada5');
        beam(u,h+.258,1.386,l+.89,.246,.078,band);
        for(const s of [-1,1])beam(u+s*(l*.45),h+.058,.47,.123,.136,1.08,slate);
        beam(u,h+.105,.81,l*.41,.039,.153,'#efe4c1');
      }
      function planter(u:number,y:number,width:number){
        beam(u,y+.52,.16,width,.305,.351,'#ba9f8d');
        beam(u,y+.68,.18,width+.073,.063,.404,'#d0b9a1');
        beam(u,y+.712,.182,width-.103,.023,.315,'#494831');
        for(const s of [-1,1])beam(u+s*width*.39,y+.328,.13,.072,.115,.317,slate);
        const h=.88+rand()*.41;
        for(const s of [-1,1]){
          const a=u-s*width*.553,b=u+s*width*.553;
          const top=y+.73+h*.36,bottom=top-h;
          const front=s<0?.42:.21,back=s<0?.16:.33;
          green.quad(at(a,bottom,front),at(b,bottom,front),at(b,top,back),at(a,top,back),
            s<0?'#f2efcf':'#b5cbac',0,0,1,1,1.25);
        }
      }
      const n=Math.max(1,Math.round((length-.34)/(hall?4.56:utility?3.18:3.65)));
      const pitch=(length-.34)/n;
      const center=(i:number)=>pitch*(i-(n-1)/2);
      const doorway=kind==='annex'?-1:front&&room?12:front?Math.floor((n-1)*.5):back&&room&&n>4?Math.round((n-1)*.74):-1;
      const under=front?arcade:0;
      // Both elevations describe the same two stairwells, viewed in reverse.
      const stairBays=room&&!end&&n>=13?[Math.floor(n*.24),Math.floor(n*.77)].map(i=>back?n-1-i:i):[];
      // The covered garden walk meets the south elevation near x = 7.1 m.
      const linkDoor=under?Math.round((7.1-x)/pitch+(n-1)/2):-1;
      if(kind!=='annex'){
        const shadowPlane=new THREE.Mesh(new THREE.PlaneGeometry(length+.16,1.03),shadow);
        shadowPlane.position.set(...at(0,.018,.49));shadowPlane.rotation.set(-pi/2,angle,0,'YXZ');
        group.add(shadowPlane);
      }
      // Leave real holes for the open door, the upper landing and the
      // classroom glazing. The pitch on the north face runs in reverse.
      function outside(opening:readonly [number,number],draw:(u:number,l:number)=>void){
        const [a,b]=opening,lo=back?x-b:a-x,hi=back?x-a:b-x;
        draw((lo-length/2)/2,lo+length/2);
        draw((hi+length/2)/2,length/2-hi);
      }
      const {entry:frontDoor,gallery,windows}=classroomOpenings;
      if(end&&arcade){
        // Above the solid ground floor the gallery is open on three sides.
        ceramic(0,0,0,length,level);
        ceramic(si*arcade/2,level,0,length-arcade,height-level);
      }else if(under){
        outside(frontDoor,(u,l)=>ceramic(u,0,0,l,level));
        outside(gallery,(u,l)=>ceramic(u,level,-under,l,level,'#c5c4b7',.7));
        ceramic(0,level*2,-under,length,height-level*2,'#c5c4b7',.7);
      }else if(trackSide){
        // The remaining wall is built around the recessed windows below.
        for(const s of [-1,1])ceramic(s*(length/2-.085),0,0,.17,height);
        ceramic(center(doorway),0,0,pitch,level);
      }else ceramic(0,0,0,length,height,body,.91);
      function plinth(u:number,l:number){
        beam(u,.258,.018,l+.06,.51,.105,utility?'#67736c':'#858783');
        beam(u,.52,.043,l+.08,.054,.128,'#a5a599');
      }
      if(under)outside(frontDoor,plinth);else plinth(0,length);

      if(hall){
        // High windows put the ball-safe wall and vents below the glazing.
        for(let i=0;i<n;i++){
          const u=center(i),l=pitch-.68;
          if(i===doorway)entry(u,Math.min(l,3.25));
          else if(i%3===1||end)vent(u,l*.55);
          else if(front&&i===doorway-1){
            const width=Math.min(l-.31,2.72);
            beam(u,1.68,.11,width+.154,1.48,.154,'#54696b');
            panel(u,1.02,.198,width,1.32,12);
            beam(u,2.464,.147,width+.243,.09,.362,band);
          }
          const base=Math.max(3.75,height*.47);
          sash(u,base,0,l,height-base-.83,8);
          for(const a of [-.25,0,.25])beam(u+l*a,(height+base-.83)/2,.114,.051,height-base-.83,.083,deep);
          beam(u,base+(height-base-.83)*.5,.105,l+.03,.07,.19,'#9aa7a8');
          beam(u,base-.16,.19,l+.34,.16,.41,band);
        }
        for(let i=0;i<=n;i++)beam((i-n/2)*pitch,height*.5,.056,.343,height,.324,'#c1c2bb');
        beam(0,height-.058,.078,length+.29,.59,.28,band);
        beam(0,3.42,.055,length+.19,.16,.28,'#858f91');
      }else{
        for(let f=0;f<floors;f++){
          const y=f*level,inside=under>0&&f>0,v=inside?-under:0;
          const openEnd=end&&arcade&&f>0;
          const span=openEnd?length-arcade:length;
          const shift=openEnd?si*arcade*.5:0;
          const count=openEnd?Math.max(1,Math.round((span-.34)/3.65)):n;
          const step=(span-.34)/count;
          for(let i=0;i<count;i++){
            const u=shift+(i-(count-1)/2)*step;
            if(f===0&&i===linkDoor)continue;
            if(building.joined&&front){
              const upper=f===floors-1;
              sash(u,y+.55,v,step-.52,upper?2.71:2.44,upper?9:5);
              if(upper||f===3)beam(u,y+1.84,.129,step-.47,.06,.064,silver);
              if((f===3||f===1)&&i%3===1)condenser(u+.32,y+.16,.079);
              continue;
            }
            if(room&&!end&&f===1){
              const span=front?gallery:windows,actualX=x+u*co;
              if(actualX>span[0]&&actualX<span[1]){
                if(trackSide)trackWindow(u,y,step,false);
                continue;
              }
            }
            if(f===0&&i===doorway){
              entry(u,Math.min(step-.53,2.83));continue;
            }
            if(trackSide){
              const narrow=f>0&&stairBays.includes(i);
              trackWindow(u,y,step,narrow,!f?i%3:narrow?4:16+Math.floor(rand()*4));
              continue;
            }
            if(inside&&stairBays.includes(i)){
              // Stair enclosures punctuate the long open galleries. Their
              // windows sit lower, at the landings between the classrooms.
              beam(u,y+level/2,-under*.5+.109,step,level,under+.236,'#b2b4ae');
              ceramic(u,y,.243,step,level,'#f7faf9');
              sash(u,y+.46,.243,step-.71,2.37,5);
              beam(u,y+1.625,.38,.072,2.43,.085,silver);
              if(f%2===0)condenser(u+step*.31,y+3.152,.243);
              continue;
            }
            if((stairBays.includes(i)||(!room&&front&&i===doorway))&&f>0){
              const l=step-.52;
              sash(u,y+.15,.015,l,level-.33,9);
              for(const a of [-.25,0,.25])beam(u+l*a,y+level*.5,.112,.053,level-.33,.081,deep);
              beam(u,y+level*.52,.116,l,.059,.086,'#697f80');
              continue;
            }
            if(inside&&i%3===1){
              panel(u,y+.095,v+.025,Math.min(1.45,step-.58),2.61,11,'#acafa4');
              beam(u,y+2.73,v+.09,1.65,.085,.18,'#8e8f83');
              continue;
            }
            if(utility&&f===0&&i%4===2){panel(u,1.82,.021,step*.58,.6,15);continue;}
            const l=Math.min(step-.58,step*(end?.56:.777));
            const id=!f?i%3:3+Math.floor(rand()*5);
            sash(u,y+(utility?1.11:.908),v,l,utility?1.56:2.125,id,inside);
            if(f>0&&!inside&&!utility){
              // Pairs of ventilating transoms and older outdoor units.
              if((i+3*f+(back?1:0))%5===1){
                const a=u+(i%2?1:-1)*l*.25;
                const [X,Y,Z]=at(a,y+2.792,.192);
                box(X,Y,Z,l*.485,.428,.043,'#374748',angle,-.37);
                beam(a,y+2.588,.277,l*.5,.038,.062,silver);
              }
              if(!end&&(i%6===2||i%6===4)&&(2*i+f)%5!==0)condenser(u-l*.27,y+.481,.015);
            }
          }
          if(inside){
            beam(0,y-.009,-under*.5,w+.12,.233,under+.28,'#94988e');
            const mouth=f===1?bridge.entry:[bridge.x-bridge.half,bridge.x+bridge.half] as const;
            function parapet(c:number,length:number){
              beam(c,y+.516,-.073,length,1.02,.151,'#b7b3a8');
              ceramic(c,y+.12,.012,length,.902,'#f8f8f7',.98);
              beam(c,y+1.05,-.027,length,.084,.238,'#bf9a90');
              beam(c,y+1.265,-.03,length,.046,.055,'#788180');
              const posts=Math.ceil(length/1.26);
              for(let k=0;k<=posts;k++)beam(c+length*(k/posts-.5),y+1.155,-.03,.03,.217,.03,'#848b87');
            }
            if(f<=4)outside(mouth,parapet);else parapet(0,w);
            for(let i=1;i<n;i+=2){
              if(i!==doorway&&!stairBays.includes(i)&&rand()>.13&&Math.abs(x+center(i)-bridge.x)>4)
                planter(center(i),y,Math.min(3.46,pitch*.91));
            }
            for(const side of [-1,1]){
              beam(side*(w/2-.068),y+.475,-under/2,.17,.865,under,'#b5b7ad');
              beam(side*(w/2-.068),y+1.065,-under/2,.064,.06,under,deep);
            }
            for(let i=1;i<n;i+=3)beam(center(i),y+level-.158,-under*.52,1.18,.08,.153,'#d1c7b0');
          }else if(f>0&&!trackSide){
            beam(shift,y-.08,.054,span+.065,.131,.205,utility?cap:band);
            if(!utility)beam(shift,y+.017,.074,span+.08,.064,.23,warm);
          }
        }
        if(under){
          for(let i=0;i<=n;i++){
            const u=(i-n/2)*pitch;
            beam(u,height/2,-.11,.32,height,.368,'#c7c6b9');
            beam(u,1.06,-.094,.334,2.12,.372,'#8b8e89');
          }
        }else if(trackSide){
          for(let i=3;i<n;i+=4)downpipe((i-n/2)*pitch);
        }else if(!end&&!utility){
          for(let i=0;i<=n;i++){
            const stair=stairBays.some(k=>i===k||i===k+1);
            const u=(i-n/2)*pitch;
            beam(u,height/2,.082,stair?.39:.199,height,stair?.48:.264,stair?'#a2afb0':'#c9c8bd');
            if(i>0&&i<n&&i%4===0){
              const out=stair?.346:.259;
              beam(u,height/2,out,.094,height,.11,'#999c96');
              for(let j=0;j<floors;j++)beam(u,j*level+.49,out,.132,.054,.133,'#737b73');
            }
          }
        }
        if(front&&room){
          // The two vertical school mottos flank the covered crossing. On
          // the right the open gallery meets the lower, windowed range.
          function inscription(str:string,u:number,y:number,width:number,h:number,vertical=false){
            const tw=vertical?160:768,th=vertical?str.length*213:192;
            const map=texture(tw,th,c=>{
              c.font='bold '+(vertical?105:157)+'px "STKaiti","Kaiti SC",KaiTi,serif';
              c.textBaseline='middle';c.textAlign='center';
              [...str].forEach((char,i)=>{
                const sx=vertical?tw/2:tw*(i+.5)/str.length,sy=vertical?th*(i+.5)/str.length:th*.52;
                c.fillStyle=vertical?'#7e6355':'#684932';c.fillText(char,sx+3,sy+4);
                c.fillStyle=vertical?'#fff5eb':'#e5b456';c.fillText(char,sx,sy);
              });
            });
            const o=new THREE.Mesh(new THREE.PlaneGeometry(width,h),new THREE.MeshStandardMaterial({map,alphaTest:.38,roughness:.57}));
            o.position.set(...at(u,y,vertical?.507:.224));o.receiveShadow=true;group.add(o);
          }
          const end=length/2;
          beam(end-3.9,height+.24,.08,7.74,1.25,.245,'#eee5d5');
          inscription('开慧楼',end-3.9,height+.235,3.86,1.07);
          for(const [j,u] of [-4,4].map(a=>a*pitch).entries()){
            beam(u,height/2+.41,.19,1.64,height+.82,.59,'#a1a3a7');
            for(let k=0;k<33;k++)beam(u,.57+k*.655,.489,1.63,.014,.012,'#767b7f');
            for(const s of [-1,1])beam(u+s*.46,height*.5,.491,.013,height,.012,'#797e81');
            beam(u,height+.862,.23,1.75,.107,.65,'#a46960');
            beam(u,height-1.54,.494,1.642,2.94,.014,'#9ea15b');
            beam(u,1.51,.494,1.642,2.85,.014,'#a2a161');
            inscription(j?'志诚仁爱':'敦品健身立志达才',u,j?14.44:10.42,1.36,j?7.1:14.5,true);
          }
        }
        if(front&&n>=3&&kind!=='annex'){
          const board=doorway>0?doorway-1:doorway+1;
          // A framed, glazed notice case raised in front of the ground-floor sash.
          const u=center(board),l=Math.min(pitch-.4,2.81);
          beam(u,1.429,.218,l+.136,1.46,.104,'#485850');
          panel(u,.754,.279,l,1.35,utility?13:12);
          beam(u,2.194,.263,l+.27,.085,.44,slate);
          for(const s of [-1,1])beam(u+s*(l/2-.083),.41,.215,.082,.82,.083,slate);
        }
      }
      for(const s of [-1,1]){
        const u=s*(length/2-.345);
        if(trackSide){downpipe(u);continue;}
        if(end&&arcade&&s*si<0)continue;
        beam(u,height/2,.176,.113,height,.121,'#acada8');
        for(let y=.59;y<height;y+=level)beam(u,y,.176,.166,.085,.174,'#747e7c');
      }
      if(!hall){
        ceramic(0,height,.008,length,.78);
        beam(0,height+.78,0,length+.14,.098,.22,cap);
        beam(0,height-.06,.038,length+.29,.14,.28,warm);
        if(!end&&front&&room&&length>20){
          const u=center(doorway);
          // The dial sits at the outside edge so the canopy cannot hide it
          // from somebody looking up at the entrance.
          beam(u,3.59,1.333,1.07,1.07,.175,deep);
          panel(u,3.09,1.432,1,1,14);
          for(const s of [-1,1])beam(u+s*.405,3.228,1.213,.058,.46,.098,slate);
        }
      }
    }
    facade(0,d/2,w,0,true,false);
    facade(0,-d/2,w,pi,false,true);
    facade(w/2,0,d,pi/2,false,false);
    if(!building.joined)facade(-w/2,0,d,-pi/2,false,false);

    if(hall){
      // A shallow segmental roof with standing seams, shaped fascia and
      // closed gables. The north/south overhangs shed water into box gutters.
      const rise=Math.min(2.93,d*.13),panels=16;
      const roof=(t:number)=>height+.16+rise*(1-t*t);
      for(let i=0;i<panels;i++){
        const a=i*2/panels-1,b=(i+1)*2/panels-1;
        const y0=roof(a),y1=roof(b),z0=a*(d/2+.49),z1=b*(d/2+.49);
        const pitch=-Math.atan2(y1-y0,z1-z0),run=Math.hypot(y1-y0,z1-z0);
        const y=(y0+y1)*.5,z=(z0+z1)*.5;
        box(0,y,z,w+1.04,.152,run+.028,i%3?'#477697':'#497999',0,pitch);
        for(const s of [-1,1]){
          const x=s*w*.5;
          const p:P=[x,height-.06,z0],q:P=[x,height-.06,z1],r:P=[x,y1,z1],t:P=[x,y0,z0];
          if(s>0)bays.quad(q,p,t,r,'#c6d1d3',z1/3.2,0,z0/3.2,(y1-height)/3.2);
          else bays.quad(p,q,r,t,'#c6d1d3',z0/3.2,0,z1/3.2,(y1-height)/3.2);
          box(s*(w/2+.52),y-.043,z,.12,.267,run+.047,'#adb9b7',0,pitch);
        }
        for(let x=-w/2+.34;x<w/2;x+=1.46)box(x,y+.1,z,.036,.066,run+.033,'#7898a7',0,pitch);
      }
      for(const s of [-1,1])box(0,height+.067,s*(d/2+.47),w+1.22,.24,.238,'#a3aba8');
    }else{
      box(0,height-.044,0,w+.24,.209,d+.29,'#bdbcb2');
      box(0,height+.367,0,w-.12,.668,d-.12,'#a6a59c');
      box(0,height+.716,0,w-.08,.079,d-.08,'#777975');
      if(room){
        box(0,height+.817,0,w-.295,.08,d-.12,'#6facc9');
        for(let j=-w/2+.3;j<w/2;j+=.52)box(j,height+.876,0,.031,.044,d-.17,'#8db5c1');
        for(const u of [-w/2+2,-3.4,w/2-2.2]){
          box(u,height+1.07,0,2.54,.23,3.82,slate);
          for(const s of [-1,1]){
            box(u+s*.542,height+1.89,0,1.031,1.41,3.44,'#d6d3c7');
            box(u+s*.542,height+1.94,1.742,.902,1.04,.059,deep);
            for(let k=0;k<9;k++)box(u+s*.542,height+1.524+k*.112,1.777,.915,.022,.02,cap);
          }
        }
      }else if(building.joined){
        const v=d/2-.13;
        box(0,height+1.99,v,w,.077,.088,slate);
        for(let j=-w/2+.18;j<w/2;j+=.178)box(j,height+1.39,v,.029,1.2,.039,slate);
      }else if(!utility&&w>=12&&d>=6){
        const stairX=(rand()-.5)*w*.58,stairD=Math.min(d-1.9,5.1);
        box(stairX,height+1.71,-.42,4.22,2.17,stairD,'#bcbcaf');
        box(stairX,height+2.844,-.42,4.56,.16,stairD+.34,cap);
        for(const s of [-1,1]){
          box(stairX,height+1.85,-.42+s*stairD*.5,2.61,.83,.071,deep);
          for(let i=0;i<6;i++)box(stairX,height+1.52+i*.132,-.42+s*(stairD*.5+.085),2.67,.046,.119,'#9c9d95');
        }
      }
    }
    bays.addTo(group,tiles,true);openings.addTo(group,glass,false);green.addTo(group,leaves,false);
    const details=new THREE.InstancedMesh(cube,trim,pieces.length);
    details.name='稻田 · 檐口、立柱与窗套';
    pieces.forEach(({matrix,color},i)=>{details.setMatrixAt(i,matrix);details.setColorAt(i,color);});
    details.castShadow=details.receiveShadow=true;details.computeBoundingSphere();group.add(details);
    if(room)buildClassroom(parent);
  }
}
