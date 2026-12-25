import * as THREE from 'three';
import { sequence, TAU } from './online-art.ts';

/** A canopy is made of sun-facing and shaded sprays of foliage. Six silhouettes
 * share one mipmapped atlas. The trunks and crowns are placed in world space,
 * so nearby trees occlude the hills differently as you walk along the window. */
export function groveMaterial(){
  const rand=sequence(4125);
  const plate=document.createElement('canvas');
  const size=224;
  plate.width=3*size;plate.height=size*2;
  const c=plate.getContext('2d')!;
  const oval=(x:number,y:number,w:number,h:number,angle:number,col:string)=>{
    c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,angle,0,TAU);c.fill();
  };
  const ramp=['#0a2826','#0d3429','#173f2a','#235433','#336a38','#4c8038','#709531','#99b83d','#c2d656','#e0e989','#f8f0a4'];
  for(let tile=0;tile<6;tile++){
    c.save();c.translate(size*(.5+tile%3),size*(.49+Math.floor(tile/3)));
    const boughs=[];
    // Sketch the main limbs first, then draw the more exposed leaves last.
    for(let k=0;k<33;k++){
      const a=k*2.39996+rand()*.38,r=71*Math.sqrt(k/33)*(.71+.47*rand());
      const x=r*Math.cos(a),y=.94*r*Math.sin(a);
      const light=(x*.47-y*.84)/72+.44*rand();
      const reach=(19+rand()*15)*(1-.16*r/70);
      c.lineWidth=k<5?4:2;c.strokeStyle=k%3?'#303a23':'#596444';c.beginPath();
      c.moveTo(1,102);c.quadraticCurveTo(1,45,x,y);c.stroke();
      boughs.push({x,y,light,reach});
    }
    boughs.sort((a,b)=>a.light-b.light);
    for(const {x,y,light,reach} of boughs){
      const index=(v:number)=>ramp[Math.max(0,Math.min(10,Math.floor(v)))];
      oval(x,y,reach*.91,reach*.79,rand()*.6-.3,index(1.1+light));
      for(let i=0;i<21;i++){
        const t=rand()*TAU,r=Math.sqrt(rand())*reach;
        const a=x+r*Math.sin(t),b=y+r*Math.cos(t)*.88;
        const lit=1.7+light*2.65+(a-x)*.044-(b-y)*.075+rand()*1.72;
        const w=4+rand()*5;
        oval(a,b,w*1.1,w*.85,rand()*TAU,index(lit-1.46));
        for(let j=0;j<10;j++){
          const u=a+(rand()-.5)*w*2.43,v=b+(rand()-.5)*w*2.11;
          oval(u,v,1.22+rand()*2.69,.75+rand()*1.56,rand()*TAU,index(lit+rand()*2.85-.15*(v-b)-1.13));
        }
      }
    }
    c.restore();
  }
  const map=new THREE.CanvasTexture(plate);map.colorSpace=THREE.SRGBColorSpace;
  return new THREE.ShaderMaterial({
    uniforms:{leafAtlas:{value:map}},vertexColors:true,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 v;varying vec3 tint;varying float fog;
      void main(){
        vec3 at=instanceMatrix[3].xyz;
        float x=length(instanceMatrix[0].xyz),y=length(instanceMatrix[1].xyz);
        vec3 toEye=normalize(-at);
        vec3 right=normalize(cross(vec3(0.,1.,0.),toEye)),up=cross(toEye,right);
        float tile=mod(float(gl_InstanceID),6.);
        v=(uv+vec2(mod(tile,3.),floor(tile/3.)))/vec2(3.,2.);
        vec3 spot=at+(right*x*position.x+up*y*position.y);
        tint=instanceColor*(.6+.65*uv.y);
        fog=1.-exp(-length(at.xz)*.00143);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(spot,1.);
      }`,
    fragmentShader:`
      uniform sampler2D leafAtlas;varying vec2 v;varying vec3 tint;varying float fog;
      void main(){
        vec4 leaf=texture2D(leafAtlas,v);
        if(leaf.a<.38)discard;
        vec3 color=leaf.rgb*tint+vec3(.003,.014,.018);
        gl_FragColor=vec4(mix(color,vec3(.132,.408,.75),fog),1.);
      }`
  });
}
