import * as THREE from 'three';

type Time=THREE.IUniform<number>;
// 8 x 8 periodic refracted irradiance fields. The two-pixel gutter wraps each
// tile separately, so a sample at the edge never touches the following frame.
const ripple=/* glsl */`
  varying vec3 cabinPoint;
  uniform float clock;
  uniform sampler2D irradiance;
  vec2 tileUV(vec2 p,float i){
    return (vec2(mod(i,8.),floor(i/8.))*512.+2.+fract(p)*508.)/4096.;
  }
  float caustic(vec3 p){
    vec2 hit=p.xz+p.y*vec2(-.146,.657);
    float f=mod(clock*(64./6.),64.);
    vec2 uv=hit/2.47+vec2(.13,.34)+.006*vec2(sin(.77*clock),cos(clock*.33));
    return mix(texture2D(irradiance,tileUV(uv,floor(f))).r,
      texture2D(irradiance,tileUV(uv,mod(floor(f)+1.,64.))).r,fract(f));
  }
  float hashGrain(vec2 p) {
    vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1137,.13787));q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
  }
`;
function glass(name:string,part:string,clock:Time,waves:THREE.Texture){
  const ice=part==='Ice',column=part==='Vitrine',rim=name.includes('切边'),chair=part==='Chair';
  const solid=!rim&&(ice||part==='Desk'||part==='Orb'||part==='Mac');
  const mat=new THREE.MeshPhysicalMaterial({
    name,color:rim?'#39869a':ice?'#aaeaf9':column?'#93e7ff':'#cdf4ff',
    roughness:rim?.094:.032,metalness:rim?.72:solid?0:.33,
    ior:1.452,clearcoat:.78,clearcoatRoughness:.039,specularIntensity:1.28,envMapIntensity:1.49,
    transmission:solid?.958:0,thickness:ice?.064:part==='Orb'?.136:.023,
    attenuationDistance:ice?.35:.62,attenuationColor:ice?'#21afd8':'#87daed',
    transparent:!solid&&!rim,opacity:rim||solid?1:column?.314:.177,depthWrite:solid||rim,
    side:THREE.FrontSide,
  });
  mat.userData.heroTransmission=true;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;shader.uniforms.irradiance={value:waves};
    shader.vertexShader='varying vec3 cabinPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cabinPoint=position;');
    shader.fragmentShader=ripple+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.45);
      vec3 a=reflect(-normalize(vViewPosition),normal);
      float ribbon=abs(a.y-.23*a.x+.31);
      float streak=1.-smoothstep(.002,.038,ribbon);
      float wave=caustic(cabinPoint);
      float shine=smoothstep(.69,.998,wave);
      outgoingLight+=vec3(.633,.894,1.)*(streak*.896+f*.47+shine*${column?'1.43':'.28'});
      ${column?`
        float causticStreak=pow(max(0.,cos(23.*a.x+5.*a.y+wave*5.+sin(cabinPoint.y*14.+a.x*19.))),16.);
        outgoingLight+=vec3(.707,1.28,1.48)*causticStreak*(.34+wave);
        diffuseColor.a+=.372*causticStreak;
        outgoingLight*=vec3(.568,.793,.841);
      `:''}
      ${ice?`
        outgoingLight*=vec3(.438,.898,.963);
        // Polished cut edges pick up a second, narrow image of the sill.
        float h=cabinPoint.y;
        float facet=abs(a.y+.25+.18*a.x);
        float band=1.-smoothstep(.003,.027,facet);
        float flare=smoothstep(.942,.998,abs(sin(a.x*16.+a.z*4.+h*9.)));
        float rail=smoothstep(.0,.041,abs(h-.199));
        vec3 blueGlass=vec3(.001,.046,.069)+vec3(.033,.24,.329)*wave;
        outgoingLight=mix(outgoingLight,blueGlass,.275*(1.-rail));
        outgoingLight+=vec3(.426,.818,.942)*(band*.59+flare*.129+pow(f,2.)*.32);
        outgoingLight+=vec3(.018,.099,.144)*rail*wave;
        outgoingLight*=.64+.486*smoothstep(.002,.039,abs(h-.139));
      
      `:''}
      ${!solid&&!rim?`
        diffuseColor.a=clamp(diffuseColor.a+f*.58+streak*.223+shine*.198,.1,.914);
        outgoingLight+=vec3(.124,.254,.375)*${chair?'.95':'.56'};
      `:''}
      #include <opaque_fragment>
    `);
  };
  mat.customProgramCacheKey=()=>['lagoon-crystal',part,rim].join('-');
  return mat;
}

function surface(source:THREE.MeshStandardMaterial,baked:boolean,bounce:boolean,light:THREE.Texture,clock:Time,waves:THREE.Texture){
  const name=source.name,leaf=name.startsWith('叶绿'),floor=name==='抛光微晶石';
  const cloth=/白棉|薄毯|软垫|绒球/.test(name),rug=name.includes('圈绒');
  const m=new THREE.MeshStandardMaterial({name,color:source.color,side:THREE.DoubleSide,
    roughness:source.roughness,metalness:source.metalness,vertexColors:bounce});
  if(baked)m.lightMap=light;
  if(floor){m.metalness=.037;m.roughness=.273;}
  if(name==='镀铬'){m.roughness=.089;m.envMapIntensity=1.82;}
  if(name==='线性灯'||name==='蜂蜜夜灯'){m.emissive.copy(source.color);m.emissiveIntensity=name==='线性灯'?1.16:2.32;}
  m.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;shader.uniforms.irradiance={value:waves};
    shader.vertexShader='varying vec3 cabinPoint;uniform float clock;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      cabinPoint=position;
      ${leaf?`
        transformed.x+=.005*sin(clock*1.028+position.z*3.+position.y*4.);
        transformed.z+=.006*sin(clock*.836+position.x*5.+position.y*3.);
      `:''}
    `);
    shader.fragmentShader=ripple+shader.fragmentShader.replace('#include <color_fragment>',`
      vec3 P=cabinPoint;
      float sun=caustic(P);
      sun=.799*sun+.201*caustic(P*1.732+vec3(1.8,0.,.64));
      ${cloth?`
        vec2 fiber=P.xz+P.y*vec2(.77,.32);
        diffuseColor.rgb*=.94+.117*hashGrain(floor(fiber*863.))+.024*sin(879.*fiber.x)*sin(1061.*fiber.y);
      `:''}
      ${rug?`
        float loops=hashGrain(floor(P.xz*226.));
        float threads=hashGrain(floor(P.xz*478.));
        diffuseColor.rgb*=.462+.556*threads+.436*loops+.104*sin(P.z*660.);
      `:''}
      ${leaf?`diffuseColor.rgb*=.69+.13*hashGrain(floor((P.xz+P.y*.722)*468.))+.061*sin(P.x*198.+P.z*177.+P.y*216.);`:''}
    `).replace('vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;',`
      vec3 waterlight=mix(vec3(.34,.474,.69),vec3(1.624,1.655,1.545),smoothstep(.055,.934,sun));
      ${baked?`
        vec3 bakedLight=texture2D(lightMap,vLightMapUv).rgb*4.;
        float exposure=smoothstep(.14,1.25,bakedLight.g);
        vec3 cabinLight=vec3(.031,.064,.1)+bakedLight*vec3(.549,.494,.392);
        cabinLight*=mix(vec3(.864,.962,1.064),waterlight,${cloth||floor||rug?'.238+.628*exposure':'.035+.173*exposure'});
        ${cloth?`
          // Reconstruct small-scale direct light from the actual folds. The
          // irradiance atlas supplies contact shadows at the head of the bed.
          vec3 N=inverseTransformDirection(normal,viewMatrix);
          float d=max(dot(N,normalize(vec3(.38,.738,-.67))),0.);
          float nd=clamp(.485*N.y+.515,0.,1.);
          vec3 ambient=vec3(.067,.144,.229)+nd*nd*vec3(.158,.238,.307);
          float occlusion=mix(.624,1.,smoothstep(.017,.83,bakedLight.g));
          vec3 direct=vec3(1.088,1.036,.951)*pow(d,1.6)*mix(vec3(.515,.635,.824),vec3(2.828,2.473,2.198),smoothstep(.172,.96,sun));
          cabinLight=(ambient+direct+vec3(.078,.103,.127)*sun)*occlusion;
          cabinLight+=vec3(.079,.131,.185)*pow(1.-abs(dot(normal,normalize(vViewPosition))),3.3);
        `:floor?`
          float blocked=smoothstep(.17,1.73,bakedLight.g);
          cabinLight*=mix(vec3(.437,.538,.653),vec3(1.053,1.026,.964),blocked);
          // Glass casts a blue penumbra, with a sharper line under the lower rail.
          vec2 q=P.xz-vec2(-.915,.633);
          vec2 p=abs(mat2(.651,.759,-.759,.651)*q)-vec2(.968,1.149);
          float edge=max(p.x,p.y);
          float shadow=1.-smoothstep(-.067,.28,edge);
          float railShadow=1.-smoothstep(0.,.067,abs(edge-.018));
          cabinLight*=mix(vec3(1.),vec3(.121,.349,.596),shadow)*(1.-railShadow*.38);
          cabinLight+=vec3(.072,.112,.153)*exp(-18.*abs(edge-.089))*sun;
        `:rug?`
          cabinLight=mix(cabinLight,vec3(.438,.587,.697),.289)*.792;
        `:'cabinLight=vec3(.066,.072,.081)+min(cabinLight*vec3(.641,.691,.724),vec3(.645,.776,.862));'}
        totalDiffuse=diffuseColor.rgb*cabinLight;
        totalSpecular*=${floor?'.19':'.59'};
      `:bounce?`
        vec3 indirect=vColor.rgb*vec3(2.51,2.36,1.95)+vec3(.038,.075,.121);
        indirect*=mix(vec3(1.),waterlight,${cloth?'.61':'.253'});
        totalDiffuse=mix(totalDiffuse*.75,diffuseColor.rgb*indirect*(1.-metalnessFactor),.78);
        ${cloth?`
          vec3 N=inverseTransformDirection(normal,viewMatrix);
          float directional=max(0.,dot(N,normalize(vec3(.534,.73,-.38))));
          totalDiffuse+=diffuseColor.rgb*directional*vec3(.339,.374,.4)*waterlight;
        `:''}
        ${leaf?'totalDiffuse+=diffuseColor.rgb*vec3(.405,.389,.131)*(.81+.56*normal.y);':''}
      `:'totalDiffuse*=mix(vec3(1.),waterlight,.52);'}
      vec3 outgoingLight=totalDiffuse+totalSpecular+totalEmissiveRadiance;
    `);
  };
  m.customProgramCacheKey=()=>['lagoon-shade',baked,bounce,cloth,floor,rug,leaf].join('-');
  return m;
}

export function shadeCabin(room:THREE.Group,light:THREE.Texture,clock:Time,waves:THREE.Texture){
  const originals=new Set<THREE.Material>();
  room.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const source=o.material as THREE.MeshStandardMaterial;originals.add(source);
    const part=o.parent===room?o.name:o.parent!.name;
    const clear=/亚克力|切边/.test(source.name);
    o.material=clear?glass(source.name,part,clock,waves):surface(source,part==='Lightmap',!!o.geometry.attributes.color,light,clock,waves);
    if(clear)o.renderOrder=part==='Chair'?5:part==='Desk'?4:part==='Ice'?3:2;
  });
  originals.forEach(m=>m.dispose());
}
