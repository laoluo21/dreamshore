import * as THREE from 'three';
import {LOOKOUT,footL,footR,grade,ground} from './roche-land.ts';
import {ROAD,TUNNEL,beside,mix,onRoad,smooth} from './roche-plan.ts';
import {MAP_GLSL} from './roche-land.ts';
import {NEAR_GLSL,dropMaterial,type RocheLight} from './roche-light.ts';
import type {Uniforms} from './roche-ground.ts';

/** 洛希极限 · the ground under one's feet: old asphalt, a concrete gutter, a low wall, and the banks on either side. */
/** the near ground: a grid of four metres, and along the road a finer strip that lies exactly on what is walked on */
export const FIELD={x0:-132,z0:-444,step:4,nx:130,nz:166};
export const HOLE=[FIELD.x0+9,FIELD.z0+9,FIELD.x0+FIELD.step*(FIELD.nx-1)-9,FIELD.z0+FIELD.step*(FIELD.nz-1)-9] as const;
const CAP=24;
export function createRoad(light:RocheLight,land:THREE.IUniform<THREE.Texture|null>){
  const {nx,nz,step,x0,z0}=FIELD,H=new Float32Array(nx*nz),group=new THREE.Group();group.name='roche-road';
  const edge=new Float32Array(nx*nz*3);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=x0+i*step,z=z0+j*step,q=onRoad(x,z),k=j*nx+i;H[k]=ground(x,z);const inRow=Math.min(q.s-TUNNEL.a+CAP,TUNNEL.b+CAP-q.s),w=q.u>0?footR(q.s)+22-q.u:q.u+footL(q.s)+19;edge[k*3]=Math.max(-30,Math.min(30,Math.min(inRow,w)));edge[k*3+1]=q.u;edge[k*3+2]=q.s;}
  /** the grid as it is drawn, triangle by triangle */
  const gridAt=(x:number,z:number)=>{const f=(x-x0)/step,g=(z-z0)/step,i=Math.min(nx-2,Math.max(0,Math.floor(f))),j=Math.min(nz-2,Math.max(0,Math.floor(g))),a=f-i,b=g-j,k=j*nx+i;return a+b<1?H[k]+(H[k+1]-H[k])*a+(H[k+nx]-H[k])*b:H[k+nx+1]+(H[k+nx]-H[k+nx+1])*(1-a)+(H[k+1]-H[k+nx+1])*(1-b);};
  const geometries:THREE.BufferGeometry[]=[];
  const make=(pos:Float32Array,aEdge:Float32Array,index:number[])=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('aEdge',new THREE.BufferAttribute(aEdge,3));g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();geometries.push(g);return g;};
  // ------------------------------------------------------------ the grid
  const pos=new Float32Array(nx*nz*3),ix:number[]=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*3;pos[k]=x0+i*step;pos[k+1]=H[j*nx+i];pos[k+2]=z0+j*step;}
  for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i;if(Math.min(edge[k*3],edge[k*3+3],edge[(k+nx)*3],edge[(k+nx)*3+3])>.6)continue;ix.push(k,k+nx,k+1,k+1,k+nx,k+nx+1);}
  const field=make(pos,edge,ix);
  // ------------------------------------------------------------ the banks, in strips; e: metres beyond the edge of the road
  const outs=[0,.12,.3,.6,1.05,1.6,2.3,3.1,4,5,6.2,7.6,9.2,11,13,15.5,18.6,22],strips:THREE.BufferGeometry[]=[];
  const strip=(from:number,to:number,cols:number,at:(s:number,i:number)=>[number,number,number,number,number],flip:boolean)=>{const rows=Math.round(to-from)+1,p=new Float32Array(rows*cols*3),e=new Float32Array(rows*cols*3),q:number[]=[];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const s=from+r,k=(r*cols+c)*3,[x,y,z,u,d]=at(s,c);p[k]=x;p[k+1]=y;p[k+2]=z;e[k]=-d-.001;e[k+1]=u;e[k+2]=s;if(r<rows-1&&c<cols-1){const a=r*cols+c;if(flip)q.push(a,a+cols,a+1,a+1,a+cols,a+cols+1);else q.push(a,a+1,a+cols,a+1,a+cols+1,a+cols);}}
    const g=make(p,e,q);strips.push(g);return p;};
  const laid:Record<string,Float32Array>={},reach=(side:number,i:number)=>i===0?-.02:outs[i]*(side>0?1:19/18.6);
  for(const side of [1,-1]){const n=side>0?outs.length:outs.length-1;
    laid[side>0?'right':'left']=strip(TUNNEL.a,TUNNEL.b,n,(s,i)=>{const o=reach(side,i),u=side*((side>0?footR(s):footL(s))+o),[x,,z]=beside(s,u);const y=i===0?ground(...flat(beside(s,side*((side>0?footR(s):footL(s))+.001))),s)-.03:i===n-1?gridAt(x,z):ground(x,z,s);return [x,y,z,u,Math.max(o,0)];},side<0);}
  // over the two portals the hill closes again
  for(const [from,to,at] of [[TUNNEL.a-CAP,TUNNEL.a,TUNNEL.a],[TUNNEL.b,TUNNEL.b+CAP,TUNNEL.b]] as const)laid[at<0?'below':'above']=strip(from,to,45,(s,i)=>{const u=mix(-footL(at)-19,footR(at)+22,i/44),[x,,z]=beside(s,u),y=i===0||i===44||Math.abs(s-at)>CAP-.5?gridAt(x,z):grade(x,z,at<0?Math.min(s,at-.011):Math.max(s,at+.011),u);return [x,y,z,u,14+Math.abs(u)];},false);
  const uniforms:Uniforms={...light.uniforms,uLand:land,uLeaf:{value:null},uCover:{value:null},uStraw:{value:[new THREE.Vector4(),new THREE.Vector4()]}};
  const vertexShader=/* glsl */`in vec3 aEdge;out vec3 vW,vN,vE;void main(){vW=position;vN=normal;vE=aEdge;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
  const earth=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms,vertexShader,fragmentShader:NEAR_GLSL+MAP_GLSL+/* glsl */`
in vec3 vW,vN,vE;layout(location=0) out vec4 o;uniform sampler2D uLand,uLeaf,uCover;uniform vec4 uStraw[2];
/* last year's grass: the mats of the plant sheet, thrown over the soil one by one, each turned its own way */
vec4 thrown(vec2 p,vec2 dx,vec2 dy,float size,float turn,float many){
  float ct=cos(turn),st=sin(turn);mat2 M=mat2(ct,st,-st,ct);vec2 q=M*p/size,i=floor(q);float r=hash(i+turn*17.);if(r>many)return vec4(0.);
  float a=hash(i+turn*9.+11.)*6.2832;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a))*M;vec4 w=uStraw[r*7.>floor(r*7.)+.5?1:0];vec2 k=vec2(1.,1.32)*w.zw,f=mat2(cos(a),sin(a),-sin(a),cos(a))*(fract(q)-.5),uv=f*vec2(1.,1.32);
  if(max(abs(uv.x),abs(uv.y))>.49)return vec4(0.);vec2 X=R*dx/size*k,Y=R*dy/size*k,at=w.xy+(uv+.5)*w.zw;float lod=max(0.,.5*log2(max(dot(X,X),dot(Y,Y))*4194304.)),c=textureGrad(uCover,at,X,Y).r*(1.+.42*min(lod,4.));
  return vec4(textureGrad(uLeaf,at,X,Y).rgb*(.62+.55*fract(r*31.)),smoothstep(.24,.62,c));}
/* a stone here and there: which side of it is lit, and whether there is one. Drawn, not raised: a relief of a few pixels falls to pieces */
vec2 pebble(vec2 p,float size,float many,vec2 lit,float px){p/=size;px/=size;vec2 i=floor(p),f=fract(p)-.5-(vec2(hash(i+3.1),hash(i+7.7))-.5)*.42;float r=hash(i),R=.12+.22*hash(i+1.7),a=r*137.,l=dot(f,lit)/R;f=vec2(f.x*cos(a)+f.y*sin(a),(f.y*cos(a)-f.x*sin(a))*(1.2+.8*hash(i+5.3)));float d=length(f)/R;
  return step(r,many)*vec2(l,smoothstep(1.+px/R,1.-px/R-.06,d)*smoothstep(.13,.05,px));}
void main(){
  if(vE.x>.6)discard;vec3 v=vW-cameraPosition,n=normalize(vN);float D=length(v);v/=D;
  float s=vE.z,out_=vE.x<0.?-vE.x:24.,side=vE.y;vec2 p=vW.xz;float cut=smoothstep(.86,.70,normalize(vN).y)*step(out_,30.);vec2 pt=mix(p,vec2(s,vW.y*1.15+side*.5),step(.5,cut));vec4 g=grain(pt*.86),g2=grain(pt.yx*.31+.37);float m1=puff(p*.13),m2=puff(p*.61+7.),m3=puff(p*.031+3.);
  /* what the slope is made of: red earth under straw, moss where it is damp, needles under the trees */
  float gold=smoothstep(-14.,24.,p.x+.18*p.y)*smoothstep(-330.,-200.,p.y)*smoothstep(150.,70.,p.y);gold=max(gold,smoothstep(12.,5.,out_)*smoothstep(-96.,-60.,s)*.8);
  g.b=mix(g.b,grain(pt*2.3+.21).b,.55);vec3 earth=mix(vec3(.082,.042,.023),vec3(.118,.066,.035),m2),straw=mix(vec3(.128,.070,.028),vec3(.176,.108,.050),g2.b),wood=mix(vec3(.055,.044,.026),vec3(.050,.058,.024),m2);
  float bank=gold*smoothstep(2.6,4.2,side)*smoothstep(26.,18.,side),cover=smoothstep(.20,.66,g.b+.30*(m1-.5)+.22*(gold-.6)+.16*bank);vec3 c=mix(mix(wood,earth,max(gold,.25)*smoothstep(.75,.25,m1)+.15),straw,cover*mix(.35,1.,gold));c*=.55+.9*g.b;c=mix(c,vec3(.034,.038,.014)*(.4+1.2*g.b),smoothstep(.62,.80,m2)*smoothstep(3.,.2,out_)*.5);
  /* rain has drawn its fingers down the cut; clods, roots, small stones */
  float finger=puff(vec2(s*2.7+m3*3.,vW.y*.42))*.6+puff(vec2(s*6.1,vW.y*.9+5.))*.4,clod=puff(pt*4.3)*.5+puff(pt*11.7+3.)*.32+puff(pt*29.)*.18*smoothstep(14.,4.,D)+.09*smoothstep(4.,14.,D);c*=mix(1.,.58+.84*finger,cut)*(.60+.80*clod);
  /* what lies about: clods and stones, and over them the straw of other years */
  float close=smoothstep(34.,20.,D),lump=0.,litter=0.;vec2 dx=dFdx(pt),dy=dFdy(pt);float px=max(length(dx),length(dy));
  if(close>0.){float bare=smoothstep(.0,.35,out_);vec2 lit=cut>.5?vec2(.35,.94):normalize(uSun.xz),s1=pebble(pt+3.,.075,.26,lit,px),s2=pebble(pt+8.,.21,.14,lit,px);float o1=puff(pt*6.3),o2=puff(pt*15.),o3=puff(pt*37.),f2=smoothstep(.016,.006,px),f3=smoothstep(.006,.002,px),soil=.5+(o1-.5)*.60+(o2-.5)*.34*f2+(o3-.5)*.22*f3;
    c*=mix(1.,.66+.68*smoothstep(.28,.72,soil),close);lump=(o1*.016+o2*.0055*f2+o3*.0016*f3)*smoothstep(.030,.010,px);vec2 st=s1.y>s2.y?s1:s2;c=mix(c,mix(c,vec3(.150,.118,.086)*(.55+.8*g.g),.72)*(1.+.50*st.x),st.y*bare*close);
    float many=clamp(.34+.62*gold+.5*(m1-.5)-.45*cut*smoothstep(.45,.62,m3),0.,1.);for(int i=0;i<3;i++){float k=float(i);vec4 h=thrown(pt+k*5.3,dx,dy,1.02+.21*k,.4+k*1.13,many);float a=h.a*close*bare;c*=1.-.30*a*(1.-h.a);c=mix(c,h.rgb*vec3(1.,.93,.86)*mix(.46,.60,k*.5),a*.94);litter=max(litter,a);}}
  /* little light gets down between the stalks */
  c*=mix(1.,.62,smoothstep(-.1,.5,out_)*smoothstep(40.,26.,out_));
  /* steep places show the bare cut */
  float steep=smoothstep(.80,.62,n.y);c=mix(c,earth*(.5+.8*g.b),steep*mix(.55,.26,bank));
  n=normalize(mix(bump(n,vW,g.b*.011*smoothstep(16.,4.,D)+lump,1.),n,litter*.6));
  float sun=sunAt(vW,normalize(vN)),sky=mix(.50,.95,smoothstep(0.,1.6,out_)*.6+.4);vec3 near=shine(c,n,v,sun*mix(1.,.55,gold*smoothstep(1.,3.,out_)),sky*mix(1.,.62,gold*smoothstep(.6,3.,out_)),.95,0.);
  /* from afar it is not the ground one sees but what grows on it */
  float far_=smoothstep(24.,90.,D)*smoothstep(2.,8.,out_);float t=(.70+.42*(m1-.5)+.5*(m3-.5)+.36*(g2.b-.45));float wide=max(length(dFdx(vW)),length(dFdy(vW))),tuft=puff(pt*1.35+3.)*.46+puff(pt*vec2(3.4,2.7)+8.)*.32+puff(pt*vec2(8.3,6.1))*.22;t*=mix(1.,.30+1.36*smoothstep(.24,.76,tuft),smoothstep(1.1,.12,wide)*.9);vec3 grass=mix(vec3(.040,.043,.021),vec3(.245,.150,.062),gold)*t;vec3 tall=grass*(SUN_C*max(dot(normalize(vN+vec3(0.,.25,0.)),uSun),0.)*sun*.62+skyFill(normalize(vN))*.8);
  c=mix(near,tall,far_);
  /* and further out the painted land takes over */
  vec2 q=mapAt(p);float paint=smoothstep(34.,70.,abs(side))*smoothstep(60.,150.,length(p))*(1.-gold*smoothstep(260.,160.,length(p)));vec3 l=texture(uLand,q).rgb*.55;c=mix(c,l,paint);
  o=vec4(distant(c,vW-cameraPosition),.9);}`});
  const add=(g:THREE.BufferGeometry,m:THREE.Material,name:string)=>{const mesh=new THREE.Mesh(g,m);mesh.name=name;group.add(mesh);return mesh;};
  add(field,earth,'roche-field');for(const g of strips)add(g,earth,'roche-bank');
  /** the height of the ground as it is drawn: between its rows a strip is flat, and whatever grows on it has to know, or its roots would show */
  const drawnAt=(x:number,z:number,near?:number):number=>{
    const {s,u}=onRoad(x,z,near),on=(p:Float32Array,cols:number,r:number,c:number,t:number,f:number)=>{const h=(a:number,b:number)=>p[((r+a)*cols+c+b)*3+1];return t+f<1?h(0,0)+(h(1,0)-h(0,0))*t+(h(0,1)-h(0,0))*f:h(1,1)+(h(0,1)-h(1,1))*(1-t)+(h(1,0)-h(1,1))*(1-f);};
    if(s<=TUNNEL.a||s>=TUNNEL.b){const low=s<=TUNNEL.a,at=low?TUNNEL.a:TUNNEL.b,l=footL(at)+19,c=(u+l)/(l+footR(at)+22)*44,r=s-(low?TUNNEL.a-CAP:TUNNEL.b);return r<0||r>=CAP||c<0||c>=44?gridAt(x,z):on(laid[low?'below':'above'],45,Math.floor(r),Math.floor(c),r%1,c%1);}
    const side=u<0?-1:1,cols=side>0?outs.length:outs.length-1,e=Math.abs(u)-(side>0?footR(s):footL(s));if(e<0)return ground(x,z,near);if(e>=reach(side,cols-1))return gridAt(x,z);
    let c=0;while(e>=reach(side,c+1))c++;const r=Math.min(Math.round(TUNNEL.b-TUNNEL.a)-1,Math.floor(s-TUNNEL.a)),a=reach(side,c);return on(laid[side>0?'right':'left'],cols,r,c,s-TUNNEL.a-r,(e-a)/(reach(side,c+1)-a));
  };

  // ------------------------------------------------------------ the road itself
  const us=[-1,-.93,-2.78,-2.2,-1.3,-.5,.2,.9,1.7,2.4,2.78,3.1,3.55,9],roadPos:number[]=[],roadE:number[]=[],ri:number[]=[],cols=us.length;let rows=0;
  for(let s=TUNNEL.a-.5;s<=TUNNEL.b+.5;s+=1,rows++)for(let c=0;c<cols;c++){const u=c===0?-footL(s)-.02:c===1?-footL(s)+.22:c===cols-1?footR(s)+.02:us[c],[x,y,z]=beside(s,u);roadPos.push(x,y+(Math.abs(u)<=ROAD.half?0:u>0?.02+.06*smooth(ROAD.half,ROAD.gutter,u):.03*smooth(ROAD.half,ROAD.half+.12,-u)),z);roadE.push(0,u,s);if(s+1<=TUNNEL.b+.5&&c<cols-1){const a=rows*cols+c;ri.push(a,a+1,a+cols,a+1,a+cols+1,a+cols);}}
  const deck=make(new Float32Array(roadPos),new Float32Array(roadE),ri);
  const asphalt=new THREE.ShaderMaterial({glslVersion:THREE.GLSL3,uniforms:{...light.uniforms,uPad:{value:new THREE.Vector4(LOOKOUT.s,LOOKOUT.half,LOOKOUT.deep,0)}},vertexShader,fragmentShader:NEAR_GLSL+/* glsl */`
in vec3 vW,vN,vE;layout(location=0) out vec4 o;uniform vec4 uPad;
/* distance to the nearest crack of a net, and which field one stands on */
vec2 net(vec2 p){vec2 i=floor(p),f=fract(p);vec2 m=vec2(0.),mg=vec2(0.);float d=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),r=g+vec2(hash(i+g),hash(i+g+31.7))*.8+.1-f;float k=dot(r,r);if(k<d){d=k;m=r;mg=g;id=hash(i+g+5.1);}}d=9.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 g=mg+vec2(x,y),r=g+vec2(hash(i+g),hash(i+g+31.7))*.8+.1-f;if(dot(m-r,m-r)>1e-5)d=min(d,dot(.5*(m+r),normalize(r-m)));}return vec2(d,id);}
float line(float x,float half_){float w=fwidth(x)*.7+.004;return smoothstep(half_+w,half_-w,abs(x));}
void main(){
  vec3 v=vW-cameraPosition,n=normalize(vN);float D=length(v);v/=D;float u=vE.y,s=vE.z;vec2 p=vec2(u,s);
  vec4 g=grain(p),h=grain(p*.23+.4);float big=puff(p*vec2(.55,.12)),mid=puff(p*vec2(1.7,.6)+4.),near=smoothstep(30.,8.,D);
  /* asphalt that has seen thirty summers */
  float a=mix(.50,g.r,.35+.65*near);vec3 c=vec3(.083,.072,.061)*(.42+1.10*a);c*=.80+.26*big+.20*mid;c*=.90+.22*h.g;
  float track=exp(-pow((abs(u-(u>0.?1.32:-1.28))-.72)*2.6,2.));c*=1.+.085*track;float rough=.86-.10*track;
  /* patches, each with its seam of tar */
  float seam=0.;for(int i=0;i<9;i++){float k=float(i);vec2 at=vec2(mix(-1.9,1.9,hash(vec2(k,3.))),-92.+k*57.+30.*hash(vec2(k,8.))),e=vec2(.55+.75*hash(vec2(k,5.)),1.2+3.*hash(vec2(k,6.)));vec2 q=abs(p-at)-e;float d=max(q.x,q.y);c*=1.-.20*(1.-smoothstep(-.02,.02,d))*(.6+.6*hash(vec2(k,2.)));seam=max(seam,smoothstep(.035,.012,abs(d)));}
  /* cracks: a coarse net, a finer one where the road is tired; most were poured shut once */
  vec2 w=p+vec2(puff(p*1.9),puff(p*1.9+9.))*.9+vec2(puff(p*7.),puff(p*7.+4.))*.10;vec2 k1=net(w*vec2(.27,.085));float c1=smoothstep(.0030+.24*fwidth(k1.x),0.,k1.x-.0006)*smoothstep(.40,.56,puff(p*vec2(.30,.13)+2.));vec2 k2=net(w*vec2(2.3,1.7));float tired=smoothstep(.62,.78,puff(p*vec2(.35,.11)+11.));float c2=smoothstep(.030,.004,k2.x)*tired*near;
  seam=max(seam,c1*step(.35,k1.y));float crack=max(c1*step(k1.y,.35),c2*.8);c=mix(c,vec3(.036,.034,.032),seam*.52);rough=mix(rough,.62,seam);c*=1.-.46*crack;
  /* paint: a broken line in the middle, an edge line, the odd skewed bar; tyres and frost took their share */
  float wear=smoothstep(.20,.52,puff(p*vec2(3.1,2.3)+3.)*.55+g.r*.45+.10),rub=smoothstep(.72,.55,puff(p*vec2(.6,2.9)+21.));float mark=line(u-.06,.055)*smoothstep(.02,.0,abs(fract((s-16.3)/3.2+.5)-.5)*3.2-.62)*.95;
  float bar=0.;{float e=s+19.3+1.06*u;bar=line(e,.17)*step(-2.75,u)*step(u,2.4);}
  mark=max(mark,line(u-${ROAD.line.toFixed(2)},.062)*mix(1.,rub,.75));mark=max(mark,line(u+2.52,.05)*rub*.55);mark=max(mark,bar*.95);mark*=mix(.25,1.,wear);
  c=mix(c,vec3(.50,.485,.45)*(.80+.30*g.r),mark*.92);
  /* what the wind left: dust and straw towards the edges */
  float dust=smoothstep(1.7,2.75,abs(u)+.5*(mid-.5));c=mix(c,vec3(.200,.150,.100)*(.55+.8*g.b),dust*.42*smoothstep(.30,.62,g.b+.35*(big-.4)));
  float sky=1.;
  /* the concrete beside it: poured in lengths of three metres, stained, with weeds in the joint */
  float right=smoothstep(${(ROAD.half-.02).toFixed(2)},${(ROAD.half+.03).toFixed(2)},u),left=smoothstep(2.76,2.82,-u);float con=max(right,left);
  if(con>0.){vec3 q=vec3(.084,.064,.047)*(.55+.80*g.g);q*=.80+.34*puff(p*vec2(1.3,.42)+31.);float joint=line(fract(s/3.)*3.-1.5,.008)*(1.-left*.5),gap=line(abs(u)-2.80,.024);q*=1.-.7*joint;q=mix(q,vec3(.052,.046,.028)*(.5+g.b),gap*.9);q=mix(q,vec3(.138,.088,.050)*(.5+g.b),smoothstep(.36,.62,g.b+.45*(puff(p*.8+5.)-.45))*.55);q=mix(q,vec3(.050,.055,.024),smoothstep(.60,.78,puff(p*vec2(2.,.7)+17.))*.45);
    if(u<-3.2&&abs(s-uPad.x)<40.){/* the look-out: slabs */vec2 t=vec2(u,s)/vec2(1.6,1.6);vec2 f=abs(fract(t)-.5)*1.6;float e=max(line(f.x-.8,.010),line(f.y-.8,.010));q=vec3(.225,.205,.175)*(.55+.80*g.g)*(.80+.40*hash(floor(t)))*(1.-.65*e);q=mix(q,vec3(.055,.060,.028),e*step(.4,puff(p*1.7))*.7);}
    c=mix(c,q,con);rough=mix(rough,.92,con);sky=mix(sky,.80,right*smoothstep(3.1,3.6,u));}
  float bumpy=mix(g.a*.0042*(1.-mark*.7),g.g*.004,con);n=bump(n,vW,bumpy*smoothstep(13.,3.,D),1.);
  float sun=sunAt(vW,normalize(vN));sky*=carSky(vW);
  vec3 l=shine(c,n,v,sun,sky,rough,0.);
  o=vec4(distant(l,vW-cameraPosition),1.);}`});
  const surface=add(deck,asphalt,'roche-deck');
  // ------------------------------------------------------------ shadows: the slopes stand in the light as well
  const drop=dropMaterial();for(const g of [field,...strips]){const m=new THREE.Mesh(g,drop);m.frustumCulled=false;light.casters.add(m);}
  return {group,surface,gridAt,drawnAt,/** the plant sheet, for what has fallen */litter(sheet:Uniforms,windows:readonly THREE.Vector4[]){earth.uniforms.uLeaf=sheet.uLeaf;earth.uniforms.uCover=sheet.uCover;(earth.uniforms.uStraw.value as THREE.Vector4[]).forEach((w,i)=>w.copy(windows[i]));},near:[] as THREE.Object3D[],dispose(){for(const g of geometries)g.dispose();earth.dispose();asphalt.dispose();drop.dispose();}};
}
const flat=(p:readonly number[]):[number,number]=>[p[0],p[2]];
export type RocheRoad=ReturnType<typeof createRoad>;
