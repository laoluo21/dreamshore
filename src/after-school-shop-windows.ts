import * as THREE from 'three';

// These are the small restaurants *across* the road, separate from the
// school canteen. The counter stock and menus are period dressing only.
type Rect=[number,number,number,number];
const menus:Rect[]=[[0,0,512,248],[512,0,512,248]];
const stock:Rect[]=[[0,256,512,472],[512,256,512,472]];
const fan:Rect=[0,740,266,266],push:Rect=[275,740,90,119],poster:Rect=[380,740,218,268];
const storeSign:Rect=[620,740,400,110],lunch:Rect=[620,874,400,130];
function detailsAtlas(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const g=canvas.getContext('2d')!;
  const rect=(x:number,y:number,w:number,h:number,c:string)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const word=(x:number,y:number,s:string,p:number,c:string,w:number)=>{
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+p+'px "Songti SC",serif';g.fillText(s,x,y,w);
  };
  for(const i of [0,1]){
    const x=i*512;
    rect(x,0,512,248,'#d6c7a6');rect(x+4,5,504,238,'#8d3524');rect(x+9,10,494,228,'#e6d5aa');
    rect(x+9,10,494,58,'#942e1d');
    word(x+256,40,i?'米 粉　面 条　盖 码 饭':'家 常 小 炒',37,'#fae6aa',430);
    const dishes=i?['肉丝粉','排骨粉','牛肉面','酸菜肉末','香干肉丝','茄子豆角']:
      ['青椒肉丝','土豆丝','豆豉蒸蛋','香干炒肉','家常豆腐','西红柿炒蛋'];
    dishes.forEach((d,k)=>{
      const u=x+90+k%3*166,y=113+Math.floor(k/3)*78;
      word(u,y,d,25,'#583123',145);
      rect(u-66,y+25,132,2,'#b6885e');
    });
    const paper=['#9b372c','#e5af53','#acbba6','#698b88','#416588','#ac6543','#ead8ac','#92694a'];
    rect(x,256,512,472,i?'#453526':'#3c4036');
    for(let row=0;row<6;row++){
      const y=327+77*row;
      for(let k=0;k<(i?32:20);k++){
        const step=i?15.65:25;
        const u=x+k*step+4,h=29+(row*7+k*11+3)%25;
        const col=paper[(row*11+k*13+Math.floor(k/5))%8];
        if(i){
          rect(u,y-h,step-1,h,col);rect(u+2,y-h+3,step-5,3,'#f7efdc');
          rect(u+3,y-h+10,step-7,12,'#432b2566');rect(u,y-7,step-1,3,'#bfa572');
        }else{
          rect(u+8,y-h-11,9,7,'#aa5844');rect(u+6,y-h-5,14,8,col);
          rect(u+2,y-h,22,h,col);rect(u+2,y-h*.76,22,h*.49,'#e7d8a6');
          rect(u+4,y-h*.71,18,h*.30,col);rect(u+6,y-h+2,3,h-5,'#fff2ce57');
        }
      }
      rect(x,y,512,6,'#b8a283');rect(x,y+6,512,9,'#241a15');
      for(let col=0;col<4;col++)rect(x+21+126*col,y-2,34,10,'#e8d3a5');
    }
    for(const dx of [1,251,503])rect(x+dx,256,8,472,'#918470');
  }
  g.save();g.translate(133,873);
  g.fillStyle='#b6a590';g.beginPath();g.arc(0,0,123,0,Math.PI*2);g.fill();
  g.fillStyle='#474e43';g.beginPath();g.arc(0,0,118,0,Math.PI*2);g.fill();
  for(let i=0;i<3;i++){
    g.rotate(Math.PI*2/3);g.fillStyle='#71918c';g.beginPath();
    g.moveTo(-8,0);g.bezierCurveTo(-65,-73,-52,-117,23,-109);
    g.bezierCurveTo(74,-98,29,-48,12,-1);g.fill();
  }
  g.strokeStyle='#b6b19f';g.lineWidth=2.1;
  for(let i=0;i<40;i++){g.rotate(Math.PI/20);g.beginPath();g.moveTo(0,20);g.lineTo(0,120);g.stroke();}
  for(const r of [28,67,112,121]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
  g.fillStyle='#e4d5b3';g.beginPath();g.arc(0,0,23,0,Math.PI*2);g.fill();g.restore();
  rect(...push,'#d8ccae');word(320,797,'推',55,'#973725',70);
  rect(...poster,'#bf3930');rect(388,748,202,252,'#e4d69d');
  word(491,787,'凉 爽 一 夏',32,'#9a3120',192);
  rect(390,821,198,137,'#609ba3');
  for(let i=0;i<3;i++){
    const x=436+i*51;rect(x-7,842,14,23,'#efcfad');rect(x-15,858,30,83,['#822c21','#b9721f','#235667'][i]);
    rect(x-15,883,30,30,'#f5ca90');rect(x-10,838,20,7,'#bf4531');
  }
  word(490,981,'冰　镇　饮　料',20,'#703420',180);
  rect(...storeSign,'#5b7762');word(820,795,'笔 墨 纸 张　·　练 习 本',41,'#faf5de',378);
  rect(...lunch,'#99372b');word(820,939,'早　餐　供　应',53,'#f5d48c',370);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return map;
}

export function shopWindows(group:THREE.Group){
  const atlas=new THREE.MeshBasicMaterial({map:detailsAtlas(),color:'#ad9a7f',alphaTest:.45});
  const glassMaterial=new THREE.MeshStandardMaterial({
    transparent:true,color:'#94afb1',opacity:.16,depthWrite:false,roughness:.24,metalness:.28
  });
  glassMaterial.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float raking=1.-abs(dot(normal,normalize(vViewPosition)));
      diffuseColor.a+=.46*raking*raking;
      outgoingLight+=vec3(.029,.042,.048);
      #include <opaque_fragment>`);
  };
  glassMaterial.customProgramCacheKey=()=> 'after-school-shop-windows';
  function glass(x:number,y:number,z:number,w:number,h:number,yaw:number){
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),glassMaterial);
    pane.position.set(x,y,z);pane.rotation.y=yaw;group.add(pane);
  }
  // Ambient shading is baked into these small props. No point light, shadow
  // pass or per-product draw call is needed for the five display bays.
  const cube=new THREE.BoxGeometry(),can=new THREE.CylinderGeometry(.5,.5,1,9);
  type Stamp={matrix:THREE.Matrix4,color:THREE.Color};
  const pieces=new Map<THREE.BufferGeometry,Stamp[]>([[cube,[]],[can,[]]]);
  const pivot=new THREE.Object3D();
  function fit(id:number,x:number,front:number,base:number,w:number){
    const restaurant=id===6||id===13,buffet=id===13,bookshop=id===2||id===3;
    // The sign of Z points into the shop. Local x always increases eastward.
    const inward=restaurant?1:-1,depth=restaurant?(buffet?4.04:4.23):3.52;
    const facing=restaurant?Math.PI:0;
    function prop(a:number,y:number,z:number,width:number,h:number,d:number,col:string,
                  geometry:THREE.BufferGeometry=cube,turn=0,light=1){
      pivot.position.set(x+a,base+y,front+z*inward);pivot.rotation.set(0,turn,0);
      pivot.scale.set(width,h,d);pivot.updateMatrix();
      const ambient=(.54-.048*z)*(restaurant?.89:1);
      pieces.get(geometry)!.push({matrix:pivot.matrix.clone(),color:new THREE.Color(col).multiplyScalar(ambient*light)});
    }
    function print(region:Rect,a:number,y:number,z:number,w:number,h:number,yaw=facing){
      const [u,v,du,dv]=region;
      const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
      for(let k=0;k<uv.count;k++)uv.setXY(k,(u+1+(du-2)*uv.getX(k))/1024,1-(v+1+(dv-2)*(1-uv.getY(k)))/1024);
      const item=new THREE.Mesh(geo,atlas);
      item.position.set(x+a,base+y,front+z*inward);item.rotation.y=yaw;group.add(item);
    }
    const mid=depth*.5;
    prop(0,-.047,mid,w,.1,depth,'#b0a68b');
    prop(0,2.68,mid,w,.14,depth,'#b3ac97');
    prop(0,1.28,depth,w,2.72,.11,restaurant?'#b9ae91':'#817255');
    const paint=buffet?'#66857e':restaurant?'#9b6345':'#796e58';
    for(const s of [-1,1]){
      if(restaurant&&s===(buffet?1:-1))continue;
      prop(s*(w*.5-.035),1.326,mid,.072,2.65,depth,'#a7987f');
      prop(s*(w*.5-.073),.61,mid,.018,1.22,depth,paint);
      prop(s*(w*.5-.087),1.22,mid,.025,.045,depth,'#594934');
    }
    for(let i=1;i*.5<depth;i++)prop(0,.005,i*.5,w,.003,.008,'#645443');
    for(let i=-4;i<=4;i++)prop(i*.5,.006,mid,.008,.003,depth,'#685844');
    for(const s of [-1,1]){
      prop(s*1.14,2.55,1.16,1.24,.06,.154,'#bcb9a5');
      prop(s*1.14,2.511,1.16,1.19,.027,.111,'#fff4c8',cube,0,4.8);
    }
    if(restaurant){
      const sign=buffet?-1:1;
      prop(0,.62,depth-.06,w,1.24,.045,paint);
      prop(0,1.24,depth-.073,w,.034,.052,'#66503e');
      for(let i=-7;i<=7;i++)prop(i*.30,.65,depth-.09,.009,1.21,.012,'#736752');
      for(let i=1;i<=4;i++)prop(0,i*.30,depth-.09,w,.009,.012,'#736752');
      print(menus[buffet?1:0],.66*sign,1.90,depth-.104,2.50,1.12);
      if(buffet){
        print(poster,1.52,1.69,depth-.122,.81,1.098);
        print(fan,-w*.5+.165,2.1,1.72,.79,.79,Math.PI/2);
        prop(-w*.5+.105,1.91,1.72,.127,.46,.077,'#657064');
      }else{
        print(fan,-1.46,2.06,depth-.211,.75,.75);
        prop(-1.46,1.87,depth-.12,.085,.49,.12,'#657064');
        print(poster,w*.5-.11,1.76,2.91,.742,.965,-Math.PI/2);
      }
      prop(1.21*sign,.46,depth-.52,2.16,.89,.77,'#834f37');
      prop(1.21*sign,.925,depth-.52,2.26,.064,.88,'#d2c3a3');
      for(let i=0;i<6;i++){
        const u=sign*(.37+.33*i);
        prop(u,.989,depth-.52,.305,.077,.51,'#d4cdc1');
        prop(u,1.028,depth-.52,.26,.025,.464,['#a3512f','#9a8439','#618348'][i%3]);
      }
      for(const a of [.15,2.24])prop(sign*a,1.18,depth-.88,.036,.51,.044,'#b1afa0');
      prop(1.19*sign,1.45,depth-.72,2.14,.045,.39,'#c5bfa9');
      prop(1.14*sign,1.419,depth-.80,1.76,.01,.054,'#fff4ce',cube,0,4.7);
      if(buffet)print(lunch,-.17,2.34,-.155,1.15,.37);
      for(const [n,[tx,tz]] of [[-.05,1.11],[1.52,1.12],[-1.46,2.41]].entries()){
        const a=tx*sign;
        prop(a,.017,tz,1.17,.022,1.28,'#776b59');
        prop(a,.764,tz,.91,.077,.706,buffet?'#ddd1ae':'#d4995c');
        prop(a,.71,tz,.84,.05,.642,'#613c2a');
        for(const side of [-1,1]){
          for(const end of [-1,1])prop(a+side*.363,.36,tz+end*.26,.049,.72,.044,'#584734');
          const sx=a+(side+n%2)*.062,sz=tz+side*.505;
          const stool=buffet?'#a93e2d':n===1?'#b74b32':'#77452e';
          prop(sx,.464,sz,.36,.061,.33,stool,cube,.06*side);
          for(const i of [-1,1])for(const j of [-1,1])prop(sx+i*.124,.227,sz+j*.11,.045,.46,.048,stool);
          if(!buffet){
            for(const i of [-1,1])prop(sx+i*.147,.655,sz+side*.137,.034,.414,.031,stool);
            prop(sx,.826,sz+side*.137,.325,.119,.031,stool);
          }
        }
        prop(a-.24,.87,tz,.116,.136,.116,'#ac4f2b',can);
        prop(a-.24,.949,tz,.122,.025,.122,'#deb97a',can);
        prop(a-.093,.911,tz,.068,.217,.068,'#512823',can);
        prop(a-.093,1.031,tz,.048,.043,.048,'#b8331d',can);
        prop(a+.113,.866,tz,.119,.133,.119,'#e4d6b7',can);
        for(let i=0;i<6;i++)prop(a+.072+i*.015,1.015,tz+i%2*.028,.009,.204+(i%3)*.017,.009,'#8c5e39');
      }
      return;
    }
    // Side shelves stand perpendicular to the window. A second run along
    // the back wall stays visible through the space between the two displays.
    const bay=bookshop?1:0;
    for(const s of [-1,1]){
      print(stock[bay],s*1.20,1.24,depth-.07,2.345,2.41);
      print(stock[bay],s*2.317,1.23,1.91,2.84,2.25,-s*Math.PI/2);
      prop(s*1.63,.475,.733,1.41,.932,.656,bookshop?'#948364':'#8a7352');
      prop(s*1.63,.957,.733,1.46,.065,.727,'#dac89e');
      if(!bookshop){
        for(let row=0;row<3;row++){
          const y=1.276+row*.36;
          prop(s*1.63,y,.733,1.39,.03,.475,'#b7b398');
          for(let i=0;i<10;i++){
            const ax=s*(1.032+i*.131),tint=['#a13e2c','#d69535','#4e8077','#62859b'][(row+Math.floor(i/3)+id+(s>0?1:0))%4];
            prop(ax,y-.176,.589,.098,.217,.098,tint,can);
            prop(ax,y-.16,.589,.101,.087,.101,'#dece9a',can);
            prop(ax,y-.046,.589,.05,.06,.05,tint,can);
          }
        }
        for(const k of [-1,1])prop(s*1.63+k*.68,1.566,.729,.027,1.21,.044,'#c7c5b4');
      }else{
        const tones=['#567f81','#c27747','#7c9e66','#a45242','#bc9652','#616680'];
        for(let i=0;i<4;i++){
          const ax=s*(1.126+i*.323);
          for(let j=0;j<4+(i*3+id)%6;j++){
            prop(ax+.012*Math.sin(i+j),1.008+j*.029,.637,.278,.028,.364,tones[(i+j+id)%6]);
            prop(ax,1.011+j*.029,.451,.26,.018,.012,'#e4d9b9');
          }
          prop(ax,1.105,.944,.14,.217,.14,tones[(i+id)%6],can);
          for(let j=-3;j<=3;j++)prop(ax+.015*j,1.242,.946+(j%2)*.027,.011,.155+(j+4)%4*.013,.011,tones[(i+j+6)%6]);
        }
      }
    }
    if(id===3){
      // The second stationer's has exercise pads and rolled drawing paper.
      for(const s of [-1,1]){
        for(let k=0;k<6;k++){
          const a=s*(1.21+.17*k),h=.42+.28*((k*5)%7)/6;
          prop(a,1.28+h*.5,.91,.131,h,.131,['#e0d8bc','#a3b0a0','#d19764'][k%3],can);
          prop(a,1.28+h,.91,.088,.005,.088,'#5c4a35',can);
        }
        prop(s*1.67,.464,.393,1.17,.68,.033,'#826449');
        for(let k=-1;k<=1;k++)prop(s*1.67+k*.374,.471,.368,.339,.588,.018,['#8caa99','#cfa476','#c7b69d'][k+1]);
      }
    }else print(bookshop?storeSign:poster,bookshop?-.97:1.91,bookshop?2.32:1.61,-.079,bookshop?1.66:.66,bookshop?.41:.82);
    print(push,.657,1.22,-.082,.118,.165);
    glass(x,base+1.34,front+.03,w-.11,2.55,0);
    prop(0,1.26,-.067,.042,2.46,.034,'#a69d88');
    prop(0,.91,-.081,w-.11,.054,.012,'#9e342b');
  }
  function finish(){
    const mat=new THREE.MeshBasicMaterial({vertexColors:true});
    for(const [shape,list] of pieces){
      const colors:number[]=[],n=shape.attributes.normal;
      for(let i=0;i<n.count;i++){
        const a=.74+.23*n.getY(i)-.15*n.getX(i);
        colors.push(a,a*.967,a*.91);
      }
      shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      const mesh=new THREE.InstancedMesh(shape,mat,list.length);
      list.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);});
      mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  return {glass,fit,finish};
}
