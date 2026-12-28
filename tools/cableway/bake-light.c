// 微光索道 · what is left of the day, and where it goes.
// gcc -O3 -march=native -ffast-math -fopenmp tools/cableway/bake-light.c -lm -o bake-light
// ./bake-light city.tri sky.f32 volumes.txt out-dir [samples per cell] [paths per sample] [bounces] [rays per sample in the second look]
// Two looks. The first follows whole paths, few of them, and is grainy. The second sends hundreds of single rays from
// every point and reads what the first one left at the other end, so nothing is left to luck but where the edges are.
// Several boxes of air, each with six slabs, one for each way a surface can face. A box is fitted to irradiance
// measured on the surfaces inside it, so the two faces of a thin wall never share a value; open air is filled with probes.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
static int NX,NY,NZ;static long CELLS;static float MX,MY,MZ,SX,SY,SZ,OFF;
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

static int nt;static float *pos,*nrm,*uvs,*alb,*emi;static uint8_t*kind,*cast_;
static float*sky;enum{SW=256,SH=64};typedef struct{V p,c;float m;} Lamp;static Lamp*LP;static int nl_;
// ------------------------------------------------------------ tree
typedef struct{V a,e,f;int id;} Tri;typedef struct{V lo;int first;V hi;int count;} Node;
typedef float v4 __attribute__((vector_size(16)));typedef int i4 __attribute__((vector_size(16)));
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
typedef struct{float t,u,v;int id;} Hit;
static int walk(V o,V d,float tmax,int shadow,Hit*h,R*r){
  v4 ix=1.f/(v4){d.x,d.x,d.x,d.x}+0.f,iy=1.f/(v4){d.y,d.y,d.y,d.y},iz=1.f/(v4){d.z,d.z,d.z,d.z};v4 ox={o.x,o.x,o.x,o.x},oy={o.y,o.y,o.y,o.y},oz={o.z,o.z,o.z,o.z};int st[96],sp=0;float sd[96];st[sp]=0;sd[sp++]=0;h->t=tmax;h->id=-1;
  while(sp){sp--;if(sd[sp]>=h->t)continue;const Wide*w=&W[st[sp]];v4 a=(w->lx-ox)*ix,b=(w->hx-ox)*ix,c=(w->ly-oy)*iy,e=(w->hy-oy)*iy,f=(w->lz-oz)*iz,g=(w->hz-oz)*iz;
    float n[4];int o4[4],m=0;for(int j=0;j<4;j++){if(w->count[j]<0)continue;float lo=fmaxf(fmaxf(fminf(a[j],b[j]),fminf(c[j],e[j])),fmaxf(fminf(f[j],g[j]),0)),hi=fminf(fminf(fmaxf(a[j],b[j]),fmaxf(c[j],e[j])),fminf(fmaxf(f[j],g[j]),h->t));if(lo<=hi*1.0000004f){int q=m++;while(q&&n[q-1]<lo){n[q]=n[q-1];o4[q]=o4[q-1];q--;}n[q]=lo;o4[q]=j;}}
    for(int q=0;q<m;q++){int j=o4[q];if(!w->count[j]){st[sp]=w->child[j];sd[sp++]=n[q];}}
    for(int q=m-1;q>=0;q--){int j=o4[q];if(!w->count[j]||n[q]>=h->t)continue;for(int i=w->child[j];i<w->child[j]+w->count[j];i++){const Tri*t=&T[i];V p=cross(d,t->f);float det=dot(t->e,p);if(fabsf(det)<1e-12f)continue;float inv=1/det;V s=sub(o,t->a);float u=dot(s,p)*inv;if(u<0||u>1)continue;V k=cross(s,t->e);float v=dot(d,k)*inv;if(v<0||u+v>1)continue;float tt=dot(t->f,k)*inv;if(tt<=1e-4f||tt>=h->t)continue;int id=t->id;if(!cast_[id])continue;h->t=tt;h->u=u;h->v=v;h->id=id;if(shadow)return 1;}}}
  return h->id>=0;
}
static int trace(V*o,V d,float tmax,int shadow,Hit*h,R*r){return walk(*o,d,tmax,shadow,h,r);}
static V heaven(V d){if(d.y<0)return v3(.050f,.047f,.055f);float az=atan2f(d.x,-d.z)/6.2831853f+.5f,el=asinf(fminf(d.y,1))/1.5707963f;int x=(int)(az*SW),y=(int)(el*SH);x=x<0?0:x>=SW?SW-1:x;y=y<0?0:y>=SH?SH-1:y;const float*s=sky+(y*SW+x)*3;return v3(s[0],s[1],s[2]);}
static inline V around(V n,float a,float b){float s=n.z>=0?1.f:-1.f,k=-1/(s+n.z),q=n.x*n.y*k;V t=v3(1+s*n.x*n.x*k,s*q,-s*n.x),u=v3(q,s+n.y*n.y*k,-n.y);float r=sqrtf(a),p=6.2831853f*b;return unit(add(add(mul(t,r*cosf(p)),mul(u,r*sinf(p))),mul(n,sqrtf(fmaxf(1-a,0)))));}
static int BOUNCES=4;static uint64_t rays;
/** Bulbs are too small to be found by chance: ask them. pick: one of them by weight; otherwise every one that matters. */
static V lamplight(V p,V n,R*r,uint64_t*cnt,int pick){V s={0,0,0};float tot=0,w0=0;int best=-1;V bd={0,0,0};float bl=0;
  for(int i=0;i<nl_;i++){V d=sub(LP[i].p,p);float l2=dot(d,d);if(l2>LP[i].m)continue;float nl=dot(n,d);if(nl<=0)continue;float l=sqrtf(l2),w=nl/(l*(l2+.02f))*(LP[i].c.x+LP[i].c.y+LP[i].c.z);if(w<2e-4f)continue;
    if(pick){tot+=w;if(rnd(r)*tot<w){best=i;w0=w;bd=mul(d,1/l);bl=l;}}else{Hit h;V o=p;(*cnt)++;if(!trace(&o,mul(d,1/l),l-.12f,1,&h,r))s=add(s,mul(LP[i].c,nl/(l*(l2+.02f))));}}
  if(pick&&best>=0){Hit h;V o=p;(*cnt)++;if(!trace(&o,bd,bl-.12f,1,&h,r))s=mul(LP[best].c,tot/(LP[best].c.x+LP[best].c.y+LP[best].c.z));(void)w0;}return mul(s,1/3.14159265f);}
/** Light arriving along a ray. back counts looks at the inside of things. */
static V radiance(V o,V d,R*r,int*back,uint64_t*cnt){
  V L={0,0,0},T_={1,1,1};for(int b=0;b<=BOUNCES;b++){Hit h;V p=o;(*cnt)++;if(!trace(&p,d,600,0,&h,r)){L=add(L,had(T_,heaven(d)));break;}
    if(!b&&h.t<.34f)back[1]++;int id=h.id,k=kind[id];const float*a=pos+id*9;V e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]),n=unit(cross(e,f));p=add(p,mul(d,h.t));int rear=dot(n,d)>0;
    if(rear){if(k==0||k==5||k==3){if(!b&&h.t<1.4f)back[0]++;break;}n=mul(n,-1);}
    V c=v3(alb[id*3],alb[id*3+1],alb[id*3+2]);L=add(L,had(T_,v3(emi[id*3],emi[id*3+1],emi[id*3+2])));
    float thru=k==1?.30f:k==2?.45f:0;V side=n;if(thru>0&&rnd(r)<thru)side=mul(n,-1);
    L=add(L,had(T_,had(c,lamplight(add(p,mul(side,2e-3f)),side,r,cnt,1))));
    T_=had(T_,c);float m=fmaxf(T_.x,fmaxf(T_.y,T_.z));if(b>1){if(rnd(r)>m)break;T_=mul(T_,1/m);}
    d=around(side,rnd(r),rnd(r));o=add(p,mul(side,2e-3f));}
  float m=fmaxf(L.x,fmaxf(L.y,L.z));if(m>4)L=mul(L,4/m);return L;
}
// what the first look found
typedef struct{int x,y,z;float mx,my,mz,sx,sy,sz,off;float*v;} Box;static Box BX[16];static int nbx,SECOND=0;
static V stored(V p,V n){int s[3]={n.x>0?0:1,n.y>0?2:3,n.z>0?4:5};float w[3]={n.x*n.x,n.y*n.y,n.z*n.z};
  for(int b=0;b<nbx;b++){const Box*q=&BX[b];if(!q->v)continue;float x=(p.x+n.x*q->off-q->mx)/q->sx-.5f,y=(p.y+n.y*q->off-q->my)/q->sy-.5f,z=(p.z+n.z*q->off-q->mz)/q->sz-.5f;if(b<nbx-1&&(x<0||y<0||z<0||x>q->x-1||y>q->y-1||z>q->z-1))continue;
    x=fminf(fmaxf(x,0),q->x-1.001f);y=fminf(fmaxf(y,0),q->y-1.001f);z=fminf(fmaxf(z,0),q->z-1.001f);int i=(int)x,j=(int)y,k=(int)z;float a=x-i,c=y-j,g=z-k;long cells=(long)q->x*q->y*q->z;V e={0,0,0};
    for(int m=0;m<8;m++){long id=((long)(k+(m>>2))*q->y+j+(m>>1&1))*q->x+i+(m&1);float u=((m&1)?a:1-a)*((m&2)?c:1-c)*((m&4)?g:1-g);for(int f=0;f<3;f++){const float*o=q->v+(s[f]*cells+id)*3;float t=u*w[f];e.x+=o[0]*t;e.y+=o[1]*t;e.z+=o[2]*t;}}return e;}
  return v3(0,0,0);}
static V seen(V o,V d,R*r,int*back,uint64_t*cnt){Hit h;V p=o;(*cnt)++;if(!trace(&p,d,600,0,&h,r))return heaven(d);if(h.t<.34f)back[1]++;
  int id=h.id,k=kind[id];const float*a=pos+id*9;V e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]),n=unit(cross(e,f));p=add(p,mul(d,h.t));if(dot(n,d)>0){if(k==0||k==5||k==3){if(h.t<1.4f)back[0]++;return v3(0,0,0);}n=mul(n,-1);}
  float thru=k==1?.30f:k==2?.45f:0;V E=stored(p,n);if(thru>0)E=add(mul(E,1-thru),mul(stored(p,mul(n,-1)),thru));return add(v3(emi[id*3],emi[id*3+1],emi[id*3+2]),had(v3(alb[id*3],alb[id*3+1],alb[id*3+2]),E));}
/** A bulb has a size, and so do the edges of its shadows. */
static V lamplit(V p,V n,R*r,uint64_t*cnt){if(!SECOND)return lamplight(p,n,r,cnt,0);V s={0,0,0};for(int i=0;i<nl_;i++){V c=sub(LP[i].p,p);float m2=dot(c,c);if(m2>LP[i].m)continue;int many=m2<16?6:m2<64?3:1;for(int q=0;q<many;q++){float y=1-2*rnd(r),a=6.2831853f*rnd(r),h=sqrtf(fmaxf(0,1-y*y)),l0=sqrtf(m2),k=fminf(.055f,l0*.4f);V d=add(c,v3(h*cosf(a)*k,y*k,h*sinf(a)*k));float l2=dot(d,d),nl=dot(n,d);if(nl<=0)continue;float l=sqrtf(l2);if(nl/(l*(l2+.02f))*(LP[i].c.x+LP[i].c.y+LP[i].c.z)<2e-4f)continue;Hit t;V o=p;(*cnt)++;if(!trace(&o,mul(d,1/l),l-.12f,1,&t,r))s=add(s,mul(LP[i].c,nl/(l*(l2+.02f))/many));}}return mul(s,1/3.14159265f);}
static V gather(V p,V n,int N,R*r,float*bad,float*near,uint64_t*cnt){V s={0,0,0};int back[2]={0,0};float j=rnd(r),k=rnd(r);for(int i=0;i<N;i++){float a=(i+j)/N,b=i*.61803399f+k;b-=floorf(b);V q=add(p,mul(n,4e-3f)),d=around(n,a,b);s=add(s,SECOND?seen(q,d,r,back,cnt):radiance(q,d,r,back,cnt));}*bad=(float)back[0]/N;*near=(float)back[1]/N;return add(mul(s,1.f/N),lamplit(add(p,mul(n,6e-3f)),n,r,cnt));}
// ------------------------------------------------------------ the volume
typedef struct{V p,n,e;float w;int key;} S;
static int inbox(V p){return p.x>MX-SX&&p.x<MX+(NX+1)*SX&&p.y>MY-SY&&p.y<MY+(NY+1)*SY&&p.z>MZ-SZ&&p.z<MZ+(NZ+1)*SZ;}
static int where(V p,V n,int c[8],float w[8]){float x=(p.x+n.x*OFF-MX)/SX-.5f,y=(p.y+n.y*OFF-MY)/SY-.5f,z=(p.z+n.z*OFF-MZ)/SZ-.5f;x=fminf(fmaxf(x,0),NX-1.001f);y=fminf(fmaxf(y,0),NY-1.001f);z=fminf(fmaxf(z,0),NZ-1.001f);int i=(int)x,j=(int)y,k=(int)z;float a=x-i,b=y-j,g=z-k;for(int q=0;q<8;q++){c[q]=((k+(q>>2))*NY+j+(q>>1&1))*NX+i+(q&1);w[q]=((q&1)?a:1-a)*((q&2)?b:1-b)*((q&4)?g:1-g);}int m=0;for(int q=1;q<8;q++)if(w[q]>w[m])m=q;return c[m];}
static inline void slabs(V n,int s[3],float w[3]){s[0]=n.x>0?0:1;s[1]=n.y>0?2:3;s[2]=n.z>0?4:5;w[0]=n.x*n.x;w[1]=n.y*n.y;w[2]=n.z*n.z;}
static void*slurp(const char*f,size_t*n){FILE*q=fopen(f,"rb");if(!q){perror(f);exit(1);}fseek(q,0,SEEK_END);size_t z=ftell(q);rewind(q);void*b=malloc(z);if(fread(b,1,z,q)!=z)exit(1);fclose(q);if(n)*n=z;return b;}

static float*bake(const char*name,const char*dir,int K,int N,double t0){
  CELLS=(long)NX*NY*NZ;R r=seed(77);size_t cap=1<<20,ns=0;S*s=malloc(cap*sizeof(S));double total=0;float cell=cbrtf(SX*SY*SZ),dens=fminf(SECOND?190:90,(SECOND?11.5f:5.5f)/(cell*cell));
  for(int i=0;i<nt;i++){if(!inbox(C[i])){V q=v3(fminf(fmaxf(C[i].x,MX),MX+NX*SX),fminf(fmaxf(C[i].y,MY),MY+NY*SY),fminf(fmaxf(C[i].z,MZ),MZ+NZ*SZ));if(q.x<tl[i].x||q.x>th[i].x||q.y<tl[i].y||q.y>th[i].y||q.z<tl[i].z||q.z>th[i].z)continue;}
    float*a=pos+i*9;V p=v3(a[0],a[1],a[2]),e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),q=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]);V g=cross(e,q);float ar=.5f*sqrtf(dot(g,g));if(ar<1e-9f)continue;int k=kind[i];float w=1/dens,cnt=ar*dens;int m=(int)cnt;if(rnd(&r)<cnt-m)m++;g=unit(g);
    for(int j=0;j<m;j++){float u=rnd(&r),b=rnd(&r);if(u+b>1){u=1-u;b=1-b;}S x;x.p=add(p,add(mul(e,u),mul(q,b)));if(!inbox(x.p))continue;total+=w;const float*nn=nrm+i*9;float o=1-u-b;x.n=unit(v3(nn[0]*o+nn[3]*u+nn[6]*b,nn[1]*o+nn[4]*u+nn[7]*b,nn[2]*o+nn[5]*u+nn[8]*b));if(k!=2&&dot(x.n,g)<.2f)x.n=g;if(k==1&&rnd(&r)<.5f)x.n=mul(x.n,-1);x.w=w;x.e=v3(0,0,0);int cc[8];float ww[8];int id=where(x.p,x.n,cc,ww);V aa=v3(fabsf(x.n.x),fabsf(x.n.y),fabsf(x.n.z));int d=aa.y>=aa.x&&aa.y>=aa.z?(x.n.y>0?2:3):aa.x>=aa.z?(x.n.x>0?0:1):(x.n.z>0?4:5);x.key=d*CELLS+id;if(ns==cap){cap*=2;s=realloc(s,cap*sizeof(S));}s[ns++]=x;}}
  for(size_t i=ns-1;i>0;i--){size_t j=(size_t)(((uint64_t)pcg(&r)<<32|pcg(&r))%(i+1));S t=s[i];s[i]=s[j];s[j]=t;}
  int*met=calloc(6L*CELLS,4);size_t ks=0;for(size_t i=0;i<ns;i++)if(met[s[i].key]++<K)s[ks++]=s[i];long active=0;for(long i=0;i<6L*CELLS;i++)if(met[i])active++;for(size_t i=0;i<ks;i++){int q=met[s[i].key];if(q>K)s[i].w*=(float)q/K;}
  for(size_t i=0;i<ks;i++)s[i].w*=dens;/* weights in points, whatever the size of a cell */
  size_t dropped=0;uint64_t ry=0;
  #pragma omp parallel for schedule(dynamic,256) reduction(+:ry,dropped)
  for(size_t i=0;i<ks;i++){R q=seed(i*7919+13);float bad,near;uint64_t n=0;s[i].e=gather(s[i].p,s[i].n,N,&q,&bad,&near,&n);float open=1-.92f*near;ry+=n;if(bad>.30f){s[i].w=0;dropped++;}else s[i].w*=(1-bad)*(1-bad)*open*open*open;}
  float*vol=calloc(6L*CELLS*3,4),*sum=calloc(6L*CELLS,4);uint8_t*ok=calloc(6L*CELLS,1);float*air=calloc(6L*CELLS*3,4);uint8_t*airOk=calloc(CELLS,1);int AN=SECOND?240:N<40?40:N<64?56:96;
  #pragma omp parallel for schedule(dynamic,16) collapse(2) reduction(+:ry)
  for(int k=0;k<NZ;k++)for(int i=0;i<NX;i++)for(int j=0;j<NY;j++){if((i+k+j)%2)continue;long id=((long)k*NY+j)*NX+i;R q=seed((uint64_t)id*104729+5);V p=v3((i+.5f)*SX+MX,(j+.5f)*SY+MY,(k+.5f)*SZ+MZ);V e[6];float w[6]={0};memset(e,0,sizeof e);int back[2]={0,0};uint64_t n=0;float a0=rnd(&q),b0=rnd(&q);for(int a=0;a<AN;a++){float y=1-2*(a+a0)/AN,g=6.2831853f*(a*.61803399f+b0),h=sqrtf(fmaxf(0,1-y*y));V d=v3(h*cosf(g),y,h*sinf(g));int before=back[0];V l=SECOND?seen(p,d,&q,back,&n):radiance(p,d,&q,back,&n);if(back[0]>before)continue;float dd[6]={d.x,-d.x,d.y,-d.y,d.z,-d.z};for(int f=0;f<6;f++)if(dd[f]>0){e[f]=add(e[f],mul(l,dd[f]));w[f]+=dd[f];}}
    ry+=n;if(back[0]>AN*.16f)continue;airOk[id]=1;static const float D6[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};for(int f=0;f<6;f++)if(w[f]>0){V l=lamplit(p,v3(D6[f][0],D6[f][1],D6[f][2]),&q,&n);float*o=air+(f*CELLS+id)*3;o[0]=e[f].x/w[f]+l.x;o[1]=e[f].y/w[f]+l.y;o[2]=e[f].z/w[f]+l.z;}}
  for(size_t i=0;i<ks;i++){if(s[i].w<=0)continue;int cc[8],sl[3];float ww[8],sw[3];where(s[i].p,s[i].n,cc,ww);slabs(s[i].n,sl,sw);for(int a=0;a<3;a++)if(sw[a]>.02f)for(int q=0;q<8;q++){long x=sl[a]*CELLS+cc[q];float g=ww[q]*sw[a]*s[i].w;if(g<=0)continue;vol[x*3]+=s[i].e.x*g;vol[x*3+1]+=s[i].e.y*g;vol[x*3+2]+=s[i].e.z*g;sum[x]+=g;}}
  for(long x=0;x<6L*CELLS;x++){long id=x%CELLS;float a=airOk[id]?.012f:0,w=sum[x]+a;if(w>1e-4f){for(int q=0;q<3;q++)vol[x*3+q]=(vol[x*3+q]+air[x*3+q]*a)/w;ok[x]=1;}}
  float*cor=malloc(6L*CELLS*12);double e0=0,e1=0,rf=0;for(int it=0;it<6;it++){memset(cor,0,6L*CELLS*12);double err=0,ref=0,wt=0;for(size_t i=0;i<ks;i++){if(s[i].w<=0)continue;int cc[8],sl[3];float ww[8],sw[3];where(s[i].p,s[i].n,cc,ww);slabs(s[i].n,sl,sw);V e={0,0,0};for(int a=0;a<3;a++)for(int q=0;q<8;q++){float*o=vol+(sl[a]*CELLS+cc[q])*3,g=ww[q]*sw[a];e.x+=o[0]*g;e.y+=o[1]*g;e.z+=o[2]*g;}V d=sub(s[i].e,e);err+=dot(d,d)*s[i].w;ref+=dot(s[i].e,s[i].e)*s[i].w;wt+=s[i].w;for(int a=0;a<3;a++)if(sw[a]>.02f)for(int q=0;q<8;q++){float*o=cor+(sl[a]*CELLS+cc[q])*3,g=ww[q]*sw[a]*s[i].w;o[0]+=d.x*g;o[1]+=d.y*g;o[2]+=d.z*g;}}
    for(long x=0;x<6L*CELLS;x++)if(sum[x]>1e-3f)for(int q=0;q<3;q++)vol[x*3+q]=fmaxf(vol[x*3+q]*.75f,vol[x*3+q]+cor[x*3+q]/(sum[x]+.02f)*.85f);if(!it)e0=sqrt(err/wt);e1=sqrt(err/wt);rf=sqrt(ref/wt);}
  for(int it=0;it<3;it++){memcpy(cor,vol,6L*CELLS*12);for(int f=0;f<6;f++)for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=1;i<NX-1;i++){long x=f*CELLS+((long)k*NY+j)*NX+i;if(!ok[x]||sum[x]>2.5f)continue;float a[3]={0},w=0;const long D[6]={1,-1,NX,-NX,(long)NX*NY,-(long)NX*NY};for(int q=0;q<6;q++){long y=x+D[q];if(!ok[y])continue;float g=fminf(sum[y],1.5f)+.05f;for(int u=0;u<3;u++)a[u]+=cor[y*3+u]*g;w+=g;}if(w<=0)continue;float m=.42f/(1+sum[x]*1.6f);for(int u=0;u<3;u++)vol[x*3+u]=cor[x*3+u]*(1-m)+a[u]/w*m;}}
  uint8_t*nx=malloc(6L*CELLS);for(int it=0;it<60;it++){long left=0;memcpy(nx,ok,6L*CELLS);for(int f=0;f<6;f++)for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){long x=f*CELLS+((long)k*NY+j)*NX+i;if(ok[x])continue;float a[3]={0},w=0;static const int D[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};for(int q=0;q<6;q++){int X=i+D[q][0],Y=j+D[q][1],Z=k+D[q][2];if(X<0||X>=NX||Y<0||Y>=NY||Z<0||Z>=NZ)continue;long y=f*CELLS+((long)Z*NY+Y)*NX+X;if(!ok[y])continue;for(int u=0;u<3;u++)a[u]+=vol[y*3+u];w+=1;}if(w>0){for(int u=0;u<3;u++)vol[x*3+u]=a[u]/w;nx[x]=1;}else left++;}memcpy(ok,nx,6L*CELLS);if(!left)break;}
  char f[512];snprintf(f,sizeof f,"%s/%s.f32",dir,name);FILE*o=fopen(f,"wb");fwrite(vol,4,6L*CELLS*3,o);fclose(o);printf("%-7s %.0f m2, %zu points in %ld cells, %zu buried, fit %.3f → %.3f of %.3f, %.1f M rays, %.1fs\n",name,total,ks,active,dropped,e0,e1,rf,ry/1e6,omp_get_wtime()-t0);fflush(stdout);
  free(s);free(met);free(sum);free(ok);free(air);free(airOk);free(cor);free(nx);return vol;
}
int main(int c,char**v){
  if(c<5){puts("see the top of the file");return 1;}int K=c>5?atoi(v[5]):8,N=c>6?atoi(v[6]):32;if(c>7)BOUNCES=atoi(v[7]);double t0=omp_get_wtime();
  char*raw=slurp(v[1],0);uint32_t*hd=(uint32_t*)raw;nt=hd[1];nl_=hd[2];float*f=(float*)(raw+16);LP=malloc(sizeof(Lamp)*(nl_+1));for(int i=0;i<nl_;i++,f+=6){LP[i].p=v3(f[0],f[1],f[2]);LP[i].c=v3(f[3],f[4],f[5]);LP[i].m=(f[3]+f[4]+f[5])/2e-3f;}
  sky=slurp(v[2],0);pos=f;nrm=pos+nt*9L;alb=nrm+nt*9L;emi=alb+nt*3L;kind=(uint8_t*)(emi+nt*3L);cast_=malloc(nt);for(int i=0;i<nt;i++){uint32_t h=(uint32_t)(i>>1)*2654435761u;h^=h>>15;h*=2246822519u;h^=h>>13;cast_[i]=kind[i]==2?(h%100)<55:1;}
  C=malloc(nt*12L);tl=malloc(nt*12L);th=malloc(nt*12L);ord=malloc(nt*4L);for(int i=0;i<nt;i++){float*a=pos+i*9;tl[i]=v3(fminf(a[0],fminf(a[3],a[6])),fminf(a[1],fminf(a[4],a[7])),fminf(a[2],fminf(a[5],a[8])));th[i]=v3(fmaxf(a[0],fmaxf(a[3],a[6])),fmaxf(a[1],fmaxf(a[4],a[7])),fmaxf(a[2],fmaxf(a[5],a[8])));C[i]=mul(add(tl[i],th[i]),.5f);ord[i]=i;}
  B=malloc(sizeof(Node)*2L*nt);nb=1;B[0].first=0;B[0].count=nt;bounds(&B[0]);split(0);W=aligned_alloc(16,sizeof(Wide)*(size_t)(nb/2+2));widen(0);T=malloc(sizeof(Tri)*(size_t)nt);for(int i=0;i<nt;i++){int t=ord[i];float*a=pos+t*9;T[i].a=v3(a[0],a[1],a[2]);T[i].e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]);T[i].f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]);T[i].id=t;}
  printf("%d triangles, %d lamps, %d nodes, %.1fs\n",nt,nl_,nw,omp_get_wtime()-t0);fflush(stdout);
  if(getenv("PROBE")){V p,n;if(sscanf(getenv("PROBE"),"%f,%f,%f,%f,%f,%f",&p.x,&p.y,&p.z,&n.x,&n.y,&n.z)!=6)return 1;n=unit(n);R q=seed(5);float bad,near;uint64_t k=0;V e=gather(p,n,20000,&q,&bad,&near,&k);printf("E %.3f %.3f %.3f inside %.3f\n",e.x,e.y,e.z,bad);return 0;}
  int N2=c>8?atoi(v[8]):0;static char names[16][64];const char*only=getenv("ONLY");FILE*q=fopen(v[3],"r");while(nbx<16){Box*b=&BX[nbx];if(fscanf(q,"%63s %f %f %f %f %f %f %d %d %d %f",names[nbx],&b->mx,&b->my,&b->mz,&b->sx,&b->sy,&b->sz,&b->x,&b->y,&b->z,&b->off)!=11)break;nbx++;}fclose(q);
  float*fresh[16]={0};for(int look=0;look<(N2?2:1);look++){SECOND=look;for(int i=0;i<nbx;i++){Box*b=&BX[i];if(only&&!strstr(only,names[i])){/* somebody else's box: read what is on disk */if(!b->v){char f[512];snprintf(f,sizeof f,"%s/%s.f32",v[4],names[i]);FILE*t=fopen(f,"rb");size_t n=18L*b->x*b->y*b->z;if(t){b->v=malloc(n*4);if(fread(b->v,4,n,t)!=n){free(b->v);b->v=0;}fclose(t);}}continue;}
    NX=b->x;NY=b->y;NZ=b->z;MX=b->mx;MY=b->my;MZ=b->mz;SX=b->sx;SY=b->sy;SZ=b->sz;OFF=b->off;fresh[i]=bake(names[i],v[4],look?K*2:K,look?N2:N,t0);if(!look)b->v=fresh[i];}}
  return 0;
}
