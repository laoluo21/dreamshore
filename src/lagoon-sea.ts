import * as THREE from 'three';

/** Distant reef and sunlit water meet above the light shafts. The shell is
 * world-anchored, with the fish and the ledges swimming in front of it. */
export function createOcean(parent:THREE.Group,reef:THREE.Texture,surface:THREE.Texture,arch:THREE.Texture,clock:THREE.IUniform<number>){
  const ocean=new THREE.Mesh(new THREE.SphereGeometry(28,96,64),new THREE.ShaderMaterial({
    side:THREE.BackSide,uniforms:{reef:{value:reef},surface:{value:surface},arch:{value:arch},clock},
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D reef,surface,arch;
      uniform float clock;
      varying vec3 direction;
      vec2 foldUV(vec2 p){return 1.-abs(mod(p,2.)-1.);}
      void main(){
        vec3 d=normalize(direction);
        float a=atan(d.x,-d.z),s=d.y/max(.12,length(d.xz));
        float t=clock*.39;
        float side=smoothstep(.237,.33,abs(a));
        float x=.498+a*1.374;
        float y=.301+s*1.99;
        vec2 uv=vec2(x,y);
        vec2 wobble=vec2(.003*sin(t*1.87+x*19.+y*6.)+.002*cos(t+y*31.),
                          .0027*cos(x*27.+t*1.14)+.0018*sin(62.*y-1.8*t));
        vec3 col=texture2D(reef,foldUV(uv+wobble*(.14+.9*smoothstep(.71,1.,y)))).rgb;
        // A separate arc-shaped reef spans the two side windows.
        float arcX=.501-.435*a;
        float arcY=.34+s*1.49+.052*sin(a*3.6);
        vec2 arcUV=vec2(arcX,arcY)+wobble*(.09+.67*smoothstep(.68,1.,arcY));
        vec3 archColor=texture2D(arch,foldUV(arcUV)).rgb;
        // Past each corner, look into another ravine. The rock skyline masks
        // the seam, without a mirror plane through the branches and fish.
        float edge=abs(a);
        float yaw=(edge-1.06)*.50;
        vec2 farUV=vec2(a<0.?(.112+yaw):(.908-yaw),.426+s*1.77+.105*sin(a*3.45));
        vec3 deep=texture2D(reef,foldUV(farUV+.13*wobble)).rgb;
        float join=smoothstep(.85,1.141,edge+.029*sin(s*35.+8.*a)+.022*sin(s*87.));
        archColor=mix(archColor,deep,join);
        archColor=mix(archColor,vec3(.004,.346,.762),smoothstep(.51,1.21,edge)*.189);
        col=mix(col,archColor,side);
        float depth=1.-smoothstep(-.24,.28,s);
        col*=mix(vec3(.624,.896,.977),vec3(.353,.59,.726),depth);
        float beam=(x-.5)/max(.45,1.5-y);
        float shafts=.48+.25*cos(beam*47.+t*1.1+sin(beam*9.+t))+.21*cos(beam*87.+.72*t);
        col+=vec3(.09,.26,.37)*shafts*exp(-6.2*abs(x-.5))*smoothstep(.05,1.,y);
        col=mix(vec3(.008,.061,.183),col,smoothstep(-.393,-.131,s));
        vec2 below=vec2(.5,.127)+d.xz/max(.23,d.y)*vec2(.265,-.207);
        vec2 w=below*vec2(21.,43.);
        vec2 wave=vec2(sin(w.y+t*1.6+1.2*cos(w.x*.66-t)),cos(w.x*.98+t*.9+sin(w.y+t*.8)));
        vec2 sway=vec2(.013,.006)*wave+vec2(.005,.0027)*cos(2.4*w+t*1.8);
        vec3 ripples=texture2D(surface,foldUV(below+sway)).rgb;
        ripples*=vec3(.366,.886,1.145);
        ripples+=vec3(.001,.031,.063);
        ripples+=vec3(.61,.415,.193)*smoothstep(.684,.888,ripples.g);
        col=mix(col,ripples,smoothstep(.296,.362,s));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  ocean.name='透光海面与远处的蓝色海沟';parent.add(ocean);
  // Suspended motes at several depths. These move very slowly with the current.
  let state=302623;
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({
    uniforms:{clock},depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,
    vertexShader:`
      uniform float clock;varying vec2 v;varying float light;
      void main(){
        vec4 p=instanceMatrix[3];
        p.x+=.13*sin(.38*clock+.7*p.y+p.z*.8);
        p.y+=.21*sin(.23*clock+p.x*.45);
        light=.49+.48*sin(clock*.86+p.z*17.);
        vec4 mv=modelViewMatrix*p;
        mv.xy+=position.xy*instanceMatrix[0][0];
        gl_Position=projectionMatrix*mv;
        v=uv-.5;
      }`,
    fragmentShader:`
      varying vec2 v;varying float light;
      void main(){gl_FragColor=vec4(.474,.862,1.,(1.-smoothstep(0.,.5,length(v)))*.396*light);}
    `
  }),450);
  const matrix=new THREE.Matrix4();
  for(let i=0;i<dust.count;i++){
    const r=.009+rand()*.026;
    matrix.makeScale(r,r,r);matrix.setPosition((rand()-.5)*18,rand()*9-4,-7-rand()*11);
    dust.setMatrixAt(i,matrix);
  }
  dust.name='水中浮游微粒';dust.frustumCulled=false;parent.add(dust);
  // The two specimen portholes in the cabin's aft bulkhead.
  for(const sign of [-1,1]){
    const disc=new THREE.Mesh(new THREE.CircleGeometry(.711,84),new THREE.MeshBasicMaterial({map:sign<0?surface:reef}));
    disc.geometry.attributes.uv.array.forEach((v,i,a)=>{a[i]=i%2?v:.5+(v-.5)*(sign<0?.66:.5);});
    disc.position.set(sign*2.411,2.27,5.915);disc.rotation.y=Math.PI;
    disc.name='舱门边的蓝色圆窗';parent.parent!.add(disc);
  }
}
