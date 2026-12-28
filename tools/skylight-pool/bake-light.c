// 天光泳池 · where the light goes: sky, sea and sun, white tiles, and a pool that bends and colours it.
// gcc -O3 -march=native -ffast-math -fopenmp tools/skylight-pool/bake-light.c -lm -o bake-light
// ./bake-light room.bin out.f32 [paths per texel] [bounces] [first part] [parts]
// room.bin comes from export-room.mjs. out.f32: rgb and buried share for every texel, then six colours for every probe.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
typedef struct{float x,y,z;} V;
static inline V v3(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v3(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float k){return v3(a.x*k,a.y*k,a.z*k);}
static inline V had(V a,V b){return v3(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V unit(V a){return mul(a,1.f/sqrtf(fmaxf(dot(a,a),1e-20f)));}
typedef struct{uint64_t s;} R;
static inline uint32_t pcg(R*r){uint64_t o=r->s;r->s=o*6364136223846793005ULL+1442695040888963407ULL;uint32_t x=(uint32_t)(((o>>18)^o)>>27),t=(uint32_t)(o>>59);return (x>>t)|(x<<((-t)&31));}
static inline float rnd(R*r){return (pcg(r)>>8)*(1.f/16777216.f);}
static R seed(uint64_t a){R r={a*0x9E3779B97F4A7C15ULL+0x7F4A7C15ULL};pcg(&r);pcg(&r);return r;}

static int nt,nx,np,ng;static float *pos,*alb,*tx,*pr,*gob;static uint8_t*kind;static V SUN,SUNE,SIG,LS;static float CW,FS,LK[4];
// ------------------------------------------------------------ tree
typedef struct{V a,e,f;int id;} Tri;typedef struct{V lo;int first;V hi;int count;} Node;
typedef float v4 __attribute__((vector_size(16)));
typedef struct{v4 lx,ly,lz,hx,hy,hz;int child[4],count[4];} Wide;
static Tri*T;static Node*B;static int nb;static Wide*W;static int nw;static V*C;static int*ord;static V*tl,*th;
static void bounds(Node*n){V lo={1e9,1e9,1e9},hi={-1e9,-1e9,-1e9};for(int i=n->first;i<n->first+n->count;i++){int t=ord[i];lo.x=fminf(lo.x,tl[t].x);lo.y=fminf(lo.y,tl[t].y);lo.z=fminf(lo.z,tl[t].z);hi.x=fmaxf(hi.x,th[t].x);hi.y=fmaxf(hi.y,th[t].y);hi.z=fmaxf(hi.z,th[t].z);}n->lo=lo;n->hi=hi;}
static float area(V lo,V hi){V d=sub(hi,lo);return d.x*d.y+d.y*d.z+d.z*d.x;}
static void split(int i){
  Node*n=&B[i];if(n->count<=3)return;V lo={1e9,1e9,1e9},hi={-1e9,-1e9,-1e9};for(int k=n->first;k<n->first+n->count;k++){V c=C[ord[k]];lo.x=fminf(lo.x,c.x);lo.y=fminf(lo.y,c.y);lo.z=fminf(lo.z,c.z);hi.x=fmaxf(hi.x,c.x);hi.y=fmaxf(hi.y,c.y);hi.z=fmaxf(hi.z,c.z);}
  enum{BINS=16};float best=1e30f;int ax=-1,cut=0;const float*L=(float*)&lo,*H=(float*)&hi;
  for(int a=0;a<3;a++){float w=H[a]-L[a];if(w<1e-6f)continue;V bl[BINS],bh[BINS];int bc[BINS]={0};for(int b=0;b<BINS;b++){bl[b]=v3(1e9,1e9,1e9);bh[b]=v3(-1e9,-1e9,-1e9);}
    for(int k=n->first;k<n->first+n->count;k++){int t=ord[k];int b=(int)((((float*)&C[t])[a]-L[a])/w*BINS);if(b>=BINS)b=BINS-1;if(b<0)b=0;bc[b]++;V*p=&bl[b],*q=&bh[b];p->x=fminf(p->x,tl[t].x);p->y=fminf(p->y,tl[t].y);p->z=fminf(p->z,tl[t].z);q->x=fmaxf(q->x,th[t].x);q->y=fmaxf(q->y,th[t].y);q->z=fmaxf(q->z,th[t].z);}
    float la[BINS];int lc[BINS];V p={1e9,1e9,1e9},q={-1e9,-1e9,-1e9};int c=0;for(int b=0;b<BINS;b++){c+=bc[b];p.x=fminf(p.x,bl[b].x);p.y=fminf(p.y,bl[b].y);p.z=fminf(p.z,bl[b].z);q.x=fmaxf(q.x,bh[b].x);q.y=fmaxf(q.y,bh[b].y);q.z=fmaxf(q.z,bh[b].z);la[b]=c?area(p,q):0;lc[b]=c;}
    p=v3(1e9,1e9,1e9);q=v3(-1e9,-1e9,-1e9);c=0;for(int b=BINS-1;b>0;b--){c+=bc[b];p.x=fminf(p.x,bl[b].x);p.y=fminf(p.y,bl[b].y);p.z=fminf(p.z,bl[b].z);q.x=fmaxf(q.x,bh[b].x);q.y=fmaxf(q.y,bh[b].y);q.z=fmaxf(q.z,bh[b].z);if(!c||!lc[b-1])continue;float s=la[b-1]*lc[b-1]+area(p,q)*c;if(s<best){best=s;ax=a;cut=b;}}}
  if(ax<0)return;if(n->count<=4&&best>area(n->lo,n->hi)*n->count)return;
  float w=H[ax]-L[ax];int l=n->first,r=n->first+n->count-1;while(l<=r){int b=(int)((((float*)&C[ord[l]])[ax]-L[ax])/w*BINS);if(b>=BINS)b=BINS-1;if(b<0)b=0;if(b<cut)l++;else{int s=ord[l];ord[l]=ord[r];ord[r--]=s;}}
  int k=l-n->first;if(!k||k==n->count)return;int c=nb;nb+=2;B[c].first=n->first;B[c].count=k;B[c+1].first=l;B[c+1].count=n->count-k;n->first=c;n->count=0;bounds(&B[c]);bounds(&B[c+1]);split(c);split(c+1);
}
static int widen(int i){int me=nw++;int k[4],m=0;k[m++]=B[i].first;k[m++]=B[i].first+1;while(m<4){int b=-1;float a=-1;for(int j=0;j<m;j++)if(!B[k[j]].count){float q=area(B[k[j]].lo,B[k[j]].hi);if(q>a){a=q;b=j;}}if(b<0)break;int c=B[k[b]].first;k[b]=c;k[m++]=c+1;}
  Wide w;memset(&w,0,sizeof w);for(int j=0;j<4;j++){if(j<m){Node*n=&B[k[j]];w.lx[j]=n->lo.x;w.ly[j]=n->lo.y;w.lz[j]=n->lo.z;w.hx[j]=n->hi.x;w.hy[j]=n->hi.y;w.hz[j]=n->hi.z;w.count[j]=n->count;w.child[j]=n->first;}else{w.lx[j]=w.ly[j]=w.lz[j]=1e30f;w.hx[j]=w.hy[j]=w.hz[j]=-1e30f;w.count[j]=-1;}}
  W[me]=w;for(int j=0;j<m;j++)if(!B[k[j]].count){int c=widen(k[j]);W[me].child[j]=c;}return me;}
typedef struct{float t;int id;} Hit;
static int trace(V o,V d,float tmax,int shadow,Hit*h){
  v4 ix=1.f/(v4){d.x,d.x,d.x,d.x}+0.f,iy=1.f/(v4){d.y,d.y,d.y,d.y},iz=1.f/(v4){d.z,d.z,d.z,d.z};v4 ox={o.x,o.x,o.x,o.x},oy={o.y,o.y,o.y,o.y},oz={o.z,o.z,o.z,o.z};int st[96],sp=0;float sd[96];st[sp]=0;sd[sp++]=0;h->t=tmax;h->id=-1;
  while(sp){sp--;if(sd[sp]>=h->t)continue;const Wide*w=&W[st[sp]];v4 a=(w->lx-ox)*ix,b=(w->hx-ox)*ix,c=(w->ly-oy)*iy,e=(w->hy-oy)*iy,f=(w->lz-oz)*iz,g=(w->hz-oz)*iz;
    float n[4];int o4[4],m=0;for(int j=0;j<4;j++){if(w->count[j]<0)continue;float lo=fmaxf(fmaxf(fminf(a[j],b[j]),fminf(c[j],e[j])),fmaxf(fminf(f[j],g[j]),0)),hi=fminf(fminf(fmaxf(a[j],b[j]),fmaxf(c[j],e[j])),fminf(fmaxf(f[j],g[j]),h->t));if(lo<=hi*1.0000004f){int q=m++;while(q&&n[q-1]<lo){n[q]=n[q-1];o4[q]=o4[q-1];q--;}n[q]=lo;o4[q]=j;}}
    for(int q=0;q<m;q++){int j=o4[q];if(!w->count[j]){st[sp]=w->child[j];sd[sp++]=n[q];}}
    for(int q=m-1;q>=0;q--){int j=o4[q];if(!w->count[j]||n[q]>=h->t)continue;for(int i=w->child[j];i<w->child[j]+w->count[j];i++){const Tri*t=&T[i];V p=cross(d,t->f);float det=dot(t->e,p);if(fabsf(det)<1e-12f)continue;float inv=1/det;V s=sub(o,t->a);float u=dot(s,p)*inv;if(u<0||u>1)continue;V k=cross(s,t->e);float v=dot(d,k)*inv;if(v<0||u+v>1)continue;float tt=dot(t->f,k)*inv;if(tt<=1e-4f||tt>=h->t)continue;h->t=tt;h->id=t->id;if(shadow)return 1;}}}
  return h->id>=0;
}
// ------------------------------------------------------------ the world outside
static inline float ss(float a,float b,float x){float t=(x-a)/(b-a);t=t<0?0:t>1?1:t;return t*t*(3-2*t);}
static V heaven(V d,V from){
  if(d.y<=0){ // the lagoon: bright over the sand, deeper further out
    float t=from.y/fmaxf(-d.y,1e-4f),r=t*sqrtf(fmaxf(0,1-d.y*d.y)),k=ss(12,130,r);return v3(.055f*(1-k)+.02f*k,.52f*(1-k)+.27f*k,.86f*(1-k)+.80f*k);}
  float e=d.y,q=expf(-e*3.4f),mu=fmaxf(dot(d,SUN),0),g=.20f*powf(mu,8)+.8f*powf(mu,64);V c=v3(.010f+.10f*q*q,.190f+.40f*q,.92f+.26f*q);
  // clouds on average: a third of the lower sky, less above
  float w=.34f*ss(.02f,.16f,e)*(1-ss(.35f,.85f,e))+.07f;V k=v3(.80f,.98f,1.20f);return v3(c.x*(1-w)+k.x*w+g,c.y*(1-w)+k.y*w+g,c.z*(1-w)+k.z*w+g*.9f);
}
static inline V around(V n,float a,float b){float s=n.z>=0?1.f:-1.f,k=-1/(s+n.z),q=n.x*n.y*k;V t=v3(1+s*n.x*n.x*k,s*q,-s*n.x),u=v3(q,s+n.y*n.y*k,-n.y);float r=sqrtf(a),p=6.2831853f*b;return unit(add(add(mul(t,r*cosf(p)),mul(u,r*sinf(p))),mul(n,sqrtf(fmaxf(1-a,0)))));}
static inline float fresnel(float c,float n1,float n2){float s2=(1-c*c)*(n1/n2)*(n1/n2);if(s2>=1)return 1;float t=sqrtf(1-s2),a=(n1*c-n2*t)/(n1*c+n2*t),b=(n1*t-n2*c)/(n1*t+n2*c);return .5f*(a*a+b*b);}
static inline V fade(float l){return v3(expf(-SIG.x*l),expf(-SIG.y*l),expf(-SIG.z*l));}
/** Patches of sun on the water that the picture has and the building would not let in. */
static float gobo(float x,float z){float s=0;for(int i=0;i<ng;i++){const float*g=gob+i*6;float c=cosf(g[4]),n=sinf(g[4]),a=((x-g[0])*c+(z-g[1])*n)/g[2],b=(-(x-g[0])*n+(z-g[1])*c)/g[3],r=sqrtf(a*a+b*b);s=fmaxf(s,g[5]*(1-ss(.72f,1.12f,r)));}return s;}
/** Is the way to the sun free? A piece of the sea wall does not count. */
static int trace(V o,V d,float tmax,int shadow,Hit*h);
static int blocked(V o){Hit h;if(!trace(o,SUN,80,1,&h))return 0;const float C=.8660254f,S=.5f;float z=-o.z-24.43f,d=-(o.x*S+z*C),v=-(SUN.x*S-SUN.z*C);if(d<=0||v>=0)return 1;float t=-d/v;V p=add(o,mul(SUN,t));float a=p.x*C-(-p.z-24.43f)*S;if(a<LK[0]||a>LK[1]||p.y<LK[2]||p.y>LK[3])return 1;
  float g=.05f/-v;if(t>g&&trace(o,SUN,t-g,1,&h))return 1;return trace(add(o,mul(SUN,t+.42f/-v)),SUN,80,1,&h);}
static int BOUNCES=5;static uint64_t rays;
/** Sunlight on a surface point; under water it comes through the surface first. */
static V sunAt(V p,V n,uint64_t*cnt){Hit h;if(p.y>=-.001f){float c=dot(n,SUN);if(c<=.001f)return v3(0,0,0);(*cnt)++;if(blocked(add(p,mul(n,2e-3f))))return v3(0,0,0);return mul(SUNE,c);}
  float c=dot(n,LS);if(c<=.001f)return v3(0,0,0);V q=add(p,mul(n,2e-3f));float l=-q.y/LS.y;(*cnt)+=2;if(l>0&&trace(q,LS,l,1,&h))return v3(0,0,0);V s=add(q,mul(LS,l));float g=gobo(s.x,s.z);s.y=1e-3f;if(g<.999f&&!blocked(s))g=1;if(g<=0)return v3(0,0,0);return had(mul(SUNE,g*SUN.y*(1-FS)/CW*c),fade(l));}
static V radiance(V o,V d,R*r,int*back,uint64_t*cnt){
  V L={0,0,0},T_={1,1,1};int wet=o.y<-.0005f,first=1;
  for(int b=0,step=0;b<=BOUNCES&&step<24;step++){Hit h;(*cnt)++;int hit=trace(o,d,400,0,&h);
    // the surface of the water lies between here and there?
    float tw=d.y!=0?-o.y/d.y:-1;int cross_=(wet?d.y>0:d.y<0)&&tw>1e-4f&&(!hit||tw<h.t);
    if(cross_){V p=add(o,mul(d,tw));p.y=0;if(wet){T_=had(T_,fade(tw));float F=fresnel(d.y,1.333f,1.f);if(rnd(r)<F){d.y=-d.y;p.y=-1e-3f;}else{float k=1.333f;d.x*=k;d.z*=k;d.y=sqrtf(fmaxf(0,1-d.x*d.x-d.z*d.z));p.y=1e-3f;wet=0;}}
      else{Hit q;V dn=v3(0,-1,0);(*cnt)++;if(!trace(v3(p.x,-2e-3f,p.z),dn,6,1,&q)){L=add(L,had(T_,heaven(d,o)));break;}float F=fresnel(-d.y,1.f,1.333f);if(rnd(r)<F){d.y=-d.y;p.y=1e-3f;}else{float k=1/1.333f;d.x*=k;d.z*=k;d.y=-sqrtf(fmaxf(0,1-d.x*d.x-d.z*d.z));p.y=-1e-3f;wet=1;}}
      o=p;first=0;continue;}
    if(!hit){L=add(L,had(T_,heaven(d,o)));break;}
    if(wet)T_=had(T_,fade(h.t));int id=h.id,k=kind[id];const float*a=pos+id*9;V e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]),n=unit(cross(e,f));V p=add(o,mul(d,h.t));int rear=dot(n,d)>0;
    if(rear){if(k==0){if(first&&h.t<2.5f)back[0]++;break;}n=mul(n,-1);}first=0;
    V c=v3(alb[id*3],alb[id*3+1],alb[id*3+2]);if(k==3){if(!rear)L=add(L,had(T_,c));break;}V side=n;if(k==2&&rnd(r)<.45f)side=mul(n,-1);
    L=add(L,had(T_,had(c,sunAt(p,side,cnt))));
    T_=had(T_,c);float m=fmaxf(T_.x,fmaxf(T_.y,T_.z));if(b>1){if(rnd(r)>m)break;T_=mul(T_,1/m);}
    d=around(side,rnd(r),rnd(r));o=add(p,mul(side,2e-3f));b++;}
  float m=fmaxf(L.x,fmaxf(L.y,L.z));if(m>7)L=mul(L,7/m);return L;
}
static void*slurp(const char*f){FILE*q=fopen(f,"rb");if(!q){perror(f);exit(1);}fseek(q,0,SEEK_END);size_t z=ftell(q);rewind(q);void*b=malloc(z);if(fread(b,1,z,q)!=z)exit(1);fclose(q);return b;}
int main(int c,char**v){
  if(c<3){puts("see the top of the file");return 1;}int N=c>3?atoi(v[3]):64;if(c>4)BOUNCES=atoi(v[4]);int part=c>5?atoi(v[5]):0,parts=c>6?atoi(v[6]):1;double t0=omp_get_wtime();
  char*raw=slurp(v[1]);uint32_t*u=(uint32_t*)raw;nt=u[1];nx=u[2];np=u[3];ng=u[4];float*f=(float*)(raw+32);SUN=unit(v3(f[0],f[1],f[2]));SUNE=v3(f[3],f[4],f[5]);SIG=v3(f[6],f[7],f[8]);memcpy(LK,f+9,16);f+=16;
  {float s=sqrtf(1-SUN.y*SUN.y),k=s/1.333f;CW=sqrtf(1-k*k);LS=unit(v3(SUN.x/s*k,CW,SUN.z/s*k));FS=fresnel(SUN.y,1.f,1.333f);}
  gob=f;f+=ng*6;pos=f;f+=nt*9L;alb=f;f+=nt*3L;tx=f;f+=nx*6L;pr=f;f+=np*3L;kind=(uint8_t*)f;
  C=malloc(nt*12L);tl=malloc(nt*12L);th=malloc(nt*12L);ord=malloc(nt*4L);for(int i=0;i<nt;i++){float*a=pos+i*9;tl[i]=v3(fminf(a[0],fminf(a[3],a[6])),fminf(a[1],fminf(a[4],a[7])),fminf(a[2],fminf(a[5],a[8])));th[i]=v3(fmaxf(a[0],fmaxf(a[3],a[6])),fmaxf(a[1],fmaxf(a[4],a[7])),fmaxf(a[2],fmaxf(a[5],a[8])));C[i]=mul(add(tl[i],th[i]),.5f);ord[i]=i;}
  B=malloc(sizeof(Node)*2L*nt);nb=1;B[0].first=0;B[0].count=nt;bounds(&B[0]);split(0);W=aligned_alloc(16,sizeof(Wide)*(size_t)(nb/2+2));widen(0);T=malloc(sizeof(Tri)*(size_t)nt);for(int i=0;i<nt;i++){int t=ord[i];float*a=pos+t*9;T[i].a=v3(a[0],a[1],a[2]);T[i].e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]);T[i].f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]);T[i].id=t;}
  printf("%d triangles, %d texels, %d probes, tree %.1fs\n",nt,nx,np,omp_get_wtime()-t0);fflush(stdout);
  float*out=calloc((size_t)nx*4+(size_t)np*18,4);
  #pragma omp parallel for schedule(dynamic,256) reduction(+:rays)
  for(int i=0;i<nx;i++){if(i%parts!=part)continue;R q=seed((uint64_t)i*7919+13);V p=v3(tx[i*6],tx[i*6+1],tx[i*6+2]),n=unit(v3(tx[i*6+3],tx[i*6+4],tx[i*6+5]));V s={0,0,0};int back[1]={0};uint64_t k=0;float a0=rnd(&q),b0=rnd(&q);V o=add(p,mul(n,4e-3f));for(int j=0;j<N;j++){float a=(j+a0)/N,b=j*.61803399f+b0;b-=floorf(b);s=add(s,radiance(o,around(n,a,b),&q,back,&k));}rays+=k;out[i*4]=s.x/N;out[i*4+1]=s.y/N;out[i*4+2]=s.z/N;out[i*4+3]=(float)back[0]/N;}
  printf("surfaces: %.1f M rays, %.1fs\n",rays/1e6,omp_get_wtime()-t0);fflush(stdout);
  int M=N<64?96:192;float*po=out+(size_t)nx*4;
  #pragma omp parallel for schedule(dynamic,32) reduction(+:rays)
  for(int i=0;i<np;i++){if(i%parts!=part)continue;R q=seed((uint64_t)i*104729+5);V p=v3(pr[i*3],pr[i*3+1],pr[i*3+2]),e[6];float w[6]={0};memset(e,0,sizeof e);int back[1]={0};uint64_t k=0;float a0=rnd(&q),b0=rnd(&q);for(int a=0;a<M;a++){float y=1-2*(a+a0)/M,g=6.2831853f*(a*.61803399f+b0),h=sqrtf(fmaxf(0,1-y*y));V d=v3(h*cosf(g),y,h*sinf(g));int before=back[0];V l=radiance(p,d,&q,back,&k);if(back[0]>before)continue;float dd[6]={d.x,-d.x,d.y,-d.y,d.z,-d.z};for(int j=0;j<6;j++)if(dd[j]>0){e[j]=add(e[j],mul(l,dd[j]));w[j]+=dd[j];}}
    rays+=k;float bad=(float)back[0]/M;for(int j=0;j<6;j++){float*o=po+(size_t)i*18+j*3;if(bad>.12f||w[j]<=0){o[0]=o[1]=o[2]=-1;}else{o[0]=e[j].x/w[j];o[1]=e[j].y/w[j];o[2]=e[j].z/w[j];}}}
  FILE*o=fopen(v[2],"wb");fwrite(out,4,(size_t)nx*4+(size_t)np*18,o);fclose(o);printf("total %.1f M rays, %.1fs\n",rays/1e6,omp_get_wtime()-t0);return 0;
}
