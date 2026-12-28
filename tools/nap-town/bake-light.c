// 午安镇 · where the light goes after it has hit something.
// gcc -O3 -march=native -ffast-math -fopenmp tools/nap-town/bake-light.c -lm -o bake-light
// ./bake-light town.tri sky.f32 signs.rgba foliage.rgba out.f32 [samples per cell] [paths per sample] [bounces]
// The volume has six slabs, one for each way a surface can face. It is fitted to irradiance measured on the
// surfaces themselves, so the two faces of a thin wall never share a value; open air is filled with probes.
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
#include <omp.h>
#define NX 208
#define NZ 112
#define NY 22
#define LOW 12
#define HALFX 104.f
#define Z0 (-66.f)
#define OFF .52f
#define CELLS (NX*NY*NZ)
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

static int nt;static float *pos,*nrm,*uvs,*alb,*emi;static uint8_t*kind,*cast_;static V SUN,SUNE;
static float*sky;enum{SW=512,SH=128};static uint8_t*signs,*leaf;enum{TW=1024};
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
static inline int opaque(int id,float u,float v,R*r){int k=kind[id];if(k<2||k==5)return 1;const float*q=uvs+id*6;float a=1-u-v,s=q[0]*a+q[2]*u+q[4]*v,t=q[1]*a+q[3]*u+q[5]*v;int x=(int)(s*TW);x=x<0?0:x>=TW?TW-1:x;
  if(k==3){int y=(int)((1-t)*TW);y=y<0?0:y>=TW?TW-1:y;return signs[(y*TW+x)*4+3]>rnd(r)*255;}int y=(int)((1-t)*TW);y=y<0?0:y>=TW?TW-1:y;return leaf[(y*TW+x)*4+3]>110;}
typedef struct{float t,u,v;int id;} Hit;
static int walk(V o,V d,float tmax,int shadow,Hit*h,R*r){
  v4 ix=1.f/(v4){d.x,d.x,d.x,d.x}+0.f,iy=1.f/(v4){d.y,d.y,d.y,d.y},iz=1.f/(v4){d.z,d.z,d.z,d.z};v4 ox={o.x,o.x,o.x,o.x},oy={o.y,o.y,o.y,o.y},oz={o.z,o.z,o.z,o.z};int st[96],sp=0;float sd[96];st[sp]=0;sd[sp++]=0;h->t=tmax;h->id=-1;
  while(sp){sp--;if(sd[sp]>=h->t)continue;const Wide*w=&W[st[sp]];v4 a=(w->lx-ox)*ix,b=(w->hx-ox)*ix,c=(w->ly-oy)*iy,e=(w->hy-oy)*iy,f=(w->lz-oz)*iz,g=(w->hz-oz)*iz;
    float n[4];int o4[4],m=0;for(int j=0;j<4;j++){if(w->count[j]<0)continue;float lo=fmaxf(fmaxf(fminf(a[j],b[j]),fminf(c[j],e[j])),fmaxf(fminf(f[j],g[j]),0)),hi=fminf(fminf(fmaxf(a[j],b[j]),fmaxf(c[j],e[j])),fminf(fmaxf(f[j],g[j]),h->t));if(lo<=hi*1.0000004f){int q=m++;while(q&&n[q-1]<lo){n[q]=n[q-1];o4[q]=o4[q-1];q--;}n[q]=lo;o4[q]=j;}}
    for(int q=0;q<m;q++){int j=o4[q];if(!w->count[j]){st[sp]=w->child[j];sd[sp++]=n[q];}}
    for(int q=m-1;q>=0;q--){int j=o4[q];if(!w->count[j]||n[q]>=h->t)continue;for(int i=w->child[j];i<w->child[j]+w->count[j];i++){const Tri*t=&T[i];V p=cross(d,t->f);float det=dot(t->e,p);if(fabsf(det)<1e-12f)continue;float inv=1/det;V s=sub(o,t->a);float u=dot(s,p)*inv;if(u<0||u>1)continue;V k=cross(s,t->e);float v=dot(d,k)*inv;if(v<0||u+v>1)continue;float tt=dot(t->f,k)*inv;if(tt<=1e-4f||tt>=h->t)continue;int id=t->id;if(shadow&&!cast_[id])continue;if(!opaque(id,u,v,r))continue;h->t=tt;h->u=u;h->v=v;h->id=id;if(shadow)return 1;}}}
  return h->id>=0;
}
/** The street bites its own tail: leave at one end, come in at the other. */
static int trace(V*o,V d,float tmax,int shadow,Hit*h,R*r){for(int k=0;k<4;k++){float e=d.x>1e-7f?(HALFX-o->x)/d.x:d.x<-1e-7f?(-HALFX-o->x)/d.x:1e30f;if(e<0)e=0;if(walk(*o,d,fminf(tmax,e+1e-3f),shadow,h,r))return 1;if(e>=tmax)return 0;*o=add(*o,mul(d,e));o->x=d.x>0?-HALFX:HALFX;tmax-=e;if(o->y>32||o->z<-80||o->z>60)return 0;}return 0;}
static V heaven(V d){
  if(d.y<-.002f)return v3(.50f,.475f,.42f);float e=fmaxf(d.y,0),mu=fmaxf(dot(d,SUN),0);float q=expf(-e*2.1f),k=expf(-e*7.5f)*.92f,g=powf(mu,6)*.16f+powf(mu,48)*.35f;
  V c=v3(.105f+(.265f-.105f)*q,.265f+(.520f-.265f)*q,.640f+(.880f-.640f)*q);c=v3(c.x+(.93f-c.x)*k+g,c.y+(.985f-c.y)*k+g*.93f,c.z+(1.02f-c.z)*k+g*.80f);
  float az=atan2f(d.x,-d.z)/6.2831853f;az-=floorf(az);float el=powf(asinf(fminf(e,1))/1.5707963f,.6666667f);int x=(int)(az*SW)%SW,y=(int)((1-el)*SH);if(y>=SH)y=SH-1;const float*s=sky+(y*SW+x)*3;float a=s[0]*s[0]*2,b=s[1]*s[1];
  V l=v3(1.08f*a*1.62f+.50f*b*.8f,1.02f*a*1.62f+.63f*b*.8f,.94f*a*1.62f+.83f*b*.8f);float w=fminf(e/.10f,1);w=w*w*(3-2*w);V m=v3(c.x*(1-s[2])+l.x,c.y*(1-s[2])+l.y,c.z*(1-s[2])+l.z);return v3(c.x+(m.x-c.x)*w,c.y+(m.y-c.y)*w,c.z+(m.z-c.z)*w);
}
static inline V around(V n,float a,float b){float s=n.z>=0?1.f:-1.f,k=-1/(s+n.z),q=n.x*n.y*k;V t=v3(1+s*n.x*n.x*k,s*q,-s*n.x),u=v3(q,s+n.y*n.y*k,-n.y);float r=sqrtf(a),p=6.2831853f*b;return unit(add(add(mul(t,r*cosf(p)),mul(u,r*sinf(p))),mul(n,sqrtf(fmaxf(1-a,0)))));}
static const float SRGB(uint8_t c){float v=c/255.f;return v<=.04045f?v/12.92f:powf((v+.055f)/1.055f,2.4f);}static float LUT[256];
static V paintAt(int id,float u,float v){V a=v3(alb[id*3],alb[id*3+1],alb[id*3+2]);int k=kind[id];if(k!=2&&k!=3&&k!=4)return a;const float*q=uvs+id*6;float w=1-u-v,s=q[0]*w+q[2]*u+q[4]*v,t=q[1]*w+q[3]*u+q[5]*v;int x=(int)(s*TW),y=(int)((1-t)*TW);x=x<0?0:x>=TW?TW-1:x;y=y<0?0:y>=TW?TW-1:y;const uint8_t*c=(k==3?signs:leaf)+(y*TW+x)*4;V t_=had(a,v3(LUT[c[0]],LUT[c[1]],LUT[c[2]]));/* real leaves pass on more light than paint of the same green */if(k!=3)t_=v3(fminf(t_.x*2.3f,.62f),fminf(t_.y*2.2f,.66f),fminf(t_.z*1.7f,.4f));return t_;}
static int BOUNCES=4;static uint64_t rays;
/** Light arriving along a ray. back counts looks at the inside of things. */
static V radiance(V o,V d,R*r,int*back,uint64_t*cnt){
  V L={0,0,0},T_={1,1,1};for(int b=0;b<=BOUNCES;b++){Hit h;V p=o;(*cnt)++;if(!trace(&p,d,600,0,&h,r)){V s=heaven(d);L=add(L,had(T_,b?s:s));break;}
    if(!b&&h.t<.34f)back[1]++;int id=h.id,k=kind[id];const float*a=pos+id*9;V e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]),n=unit(cross(e,f));p=add(p,mul(d,h.t));int rear=dot(n,d)>0;
    if(rear){if(k==0||k==5){if(!b&&h.t<1.4f)back[0]++;break;}n=mul(n,-1);}
    V c=paintAt(id,h.u,h.v);if(k==3)L=add(L,had(T_,had(c,v3(emi[id*3]/fmaxf(alb[id*3],1e-3f),emi[id*3+1]/fmaxf(alb[id*3+1],1e-3f),emi[id*3+2]/fmaxf(alb[id*3+2],1e-3f)))));else{V m=v3(emi[id*3],emi[id*3+1],emi[id*3+2]);float t=fmaxf(m.x,fmaxf(m.y,m.z));if(t>5)m=mul(m,5/t);L=add(L,had(T_,m));}
    float thru=k==1?.30f:k==2||k==4?.52f:0;V side=n;if(thru>0&&rnd(r)<thru)side=mul(n,-1);
    float nl=dot(side,SUN);if(nl>.001f){Hit s;V q=add(p,mul(side,2e-3f));(*cnt)++;if(!trace(&q,SUN,60,1,&s,r))L=add(L,had(T_,had(c,mul(SUNE,nl))));}
    T_=had(T_,c);float m=fmaxf(T_.x,fmaxf(T_.y,T_.z));if(b>1){if(rnd(r)>m)break;T_=mul(T_,1/m);}
    d=around(side,rnd(r),rnd(r));o=add(p,mul(side,2e-3f));}
  float m=fmaxf(L.x,fmaxf(L.y,L.z));if(m>9)L=mul(L,9/m);return L;
}
static V gather(V p,V n,int N,R*r,float*bad,float*near,uint64_t*cnt){V s={0,0,0};int back[2]={0,0};float j=rnd(r),k=rnd(r);for(int i=0;i<N;i++){float a=(i+j)/N,b=i*.61803399f+k;b-=floorf(b);s=add(s,radiance(add(p,mul(n,4e-3f)),around(n,a,b),r,back,cnt));}*bad=(float)back[0]/N;*near=(float)back[1]/N;return mul(s,1.f/N);}
// ------------------------------------------------------------ the volume
static inline float layer(float y){return y<6?y*2:LOW+(y-6)/1.6f;}static inline float height(int j){return j<LOW?(j+.5f)*.5f:6+(j-LOW+.5f)*1.6f;}
typedef struct{V p,n,e;float w;int key;} S;
static int where(V p,V n,int c[8],float w[8]){float x=p.x+n.x*OFF+HALFX-.5f,y=layer(p.y+n.y*OFF)-.5f,z=p.z+n.z*OFF-Z0-.5f;y=fminf(fmaxf(y,0),NY-1);z=fminf(fmaxf(z,0),NZ-1);int i=(int)floorf(x),j=(int)y,k=(int)z;if(j>NY-2)j=NY-2;if(k>NZ-2)k=NZ-2;float a=x-i,b=y-j,g=z-k;for(int q=0;q<8;q++){int X=((i+(q&1))%NX+NX)%NX,Y=j+(q>>1&1),Z=k+(q>>2);c[q]=(Z*NY+Y)*NX+X;w[q]=((q&1)?a:1-a)*((q&2)?b:1-b)*((q&4)?g:1-g);}int m=0;for(int q=1;q<8;q++)if(w[q]>w[m])m=q;return c[m];}
static inline void slabs(V n,int s[3],float w[3]){s[0]=n.x>0?0:1;s[1]=n.y>0?2:3;s[2]=n.z>0?4:5;w[0]=n.x*n.x;w[1]=n.y*n.y;w[2]=n.z*n.z;}
static void*slurp(const char*f,size_t*n){FILE*q=fopen(f,"rb");if(!q){perror(f);exit(1);}fseek(q,0,SEEK_END);size_t z=ftell(q);rewind(q);void*b=malloc(z);if(fread(b,1,z,q)!=z)exit(1);fclose(q);if(n)*n=z;return b;}
int main(int c,char**v){
  if(c<6){puts("see the top of the file");return 1;}int K=c>6?atoi(v[6]):12,N=c>7?atoi(v[7]):32;if(c>8)BOUNCES=atoi(v[8]);for(int i=0;i<256;i++)LUT[i]=SRGB(i);double t0=omp_get_wtime();
  char*raw=slurp(v[1],0);int n0=((uint32_t*)raw)[1];float*f=(float*)(raw+8);SUN=unit(v3(f[0],f[1],f[2]));SUNE=v3(f[3],f[4],f[5]);f+=8;sky=slurp(v[2],0);signs=slurp(v[3],0);leaf=slurp(v[4],0);
  float*P=f,*Nn=P+n0*9L,*U=Nn+n0*9L,*A=U+n0*6L,*E=A+n0*3L;uint8_t*Kd=(uint8_t*)(E+n0*3L);
  // whatever straddles the seam exists on both sides of it
  int extra=0;for(int i=0;i<n0;i++){float lo=fminf(P[i*9],fminf(P[i*9+3],P[i*9+6])),hi=fmaxf(P[i*9],fmaxf(P[i*9+3],P[i*9+6]));if(lo<-HALFX||hi>HALFX)extra++;}
  nt=n0+extra;pos=malloc(nt*36L);nrm=malloc(nt*36L);uvs=malloc(nt*24L);alb=malloc(nt*12L);emi=malloc(nt*12L);kind=malloc(nt);cast_=malloc(nt);int m=0;
  for(int pass=0;pass<2;pass++)for(int i=0;i<n0;i++){float lo=fminf(P[i*9],fminf(P[i*9+3],P[i*9+6])),hi=fmaxf(P[i*9],fmaxf(P[i*9+3],P[i*9+6]));if(pass&&!(lo<-HALFX||hi>HALFX))continue;memcpy(pos+m*9,P+i*9,36);if(pass)for(int k=0;k<9;k+=3)pos[m*9+k]+=lo<-HALFX?2*HALFX:-2*HALFX;memcpy(nrm+m*9,Nn+i*9,36);memcpy(uvs+m*6,U+i*6,24);memcpy(alb+m*3,A+i*3,12);memcpy(emi+m*3,E+i*3,12);kind[m]=Kd[i];uint32_t h=(uint32_t)(i>>1)*2654435761u;h^=h>>15;h*=2246822519u;h^=h>>13;cast_[m]=Kd[i]==4?(h%100)<20:1;m++;}
  C=malloc(nt*12L);tl=malloc(nt*12L);th=malloc(nt*12L);ord=malloc(nt*4L);for(int i=0;i<nt;i++){float*a=pos+i*9;tl[i]=v3(fminf(a[0],fminf(a[3],a[6])),fminf(a[1],fminf(a[4],a[7])),fminf(a[2],fminf(a[5],a[8])));th[i]=v3(fmaxf(a[0],fmaxf(a[3],a[6])),fmaxf(a[1],fmaxf(a[4],a[7])),fmaxf(a[2],fmaxf(a[5],a[8])));C[i]=mul(add(tl[i],th[i]),.5f);ord[i]=i;}
  B=malloc(sizeof(Node)*2L*nt);nb=1;B[0].first=0;B[0].count=nt;bounds(&B[0]);split(0);W=aligned_alloc(16,sizeof(Wide)*(size_t)(nb/2+2));widen(0);T=malloc(sizeof(Tri)*(size_t)nt);for(int i=0;i<nt;i++){int t=ord[i];float*a=pos+t*9;T[i].a=v3(a[0],a[1],a[2]);T[i].e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]);T[i].f=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]);T[i].id=t;}
  printf("%d triangles, %d nodes, %.1fs\n",nt,nw,omp_get_wtime()-t0);fflush(stdout);
  if(getenv("PROBE")){V p,n;if(sscanf(getenv("PROBE"),"%f,%f,%f,%f,%f,%f",&p.x,&p.y,&p.z,&n.x,&n.y,&n.z)!=6)return 1;n=unit(n);R q=seed(5);float bad,near;uint64_t k=0;V e=gather(p,n,20000,&q,&bad,&near,&k);printf("E %.3f %.3f %.3f inside %.3f\n",e.x,e.y,e.z,bad);
    // what does it see? one line per sector
    for(int a=0;a<12;a++){V d=around(n,.5f,a/12.f);Hit h;V o=add(p,mul(n,4e-3f));int hit=trace(&o,d,600,0,&h,&q);int back[2]={0,0};uint64_t c2=0;V L={0,0,0};for(int i=0;i<200;i++)L=add(L,radiance(add(p,mul(n,4e-3f)),d,&q,back,&c2));L=mul(L,1/200.f);printf("  %5.2f %5.2f %5.2f  t %.2f kind %d id-colour %.2f %.2f %.2f  L %.3f %.3f %.3f back %d\n",d.x,d.y,d.z,hit?h.t:-1.f,hit?kind[h.id]:-1,hit?alb[h.id*3]:0,hit?alb[h.id*3+1]:0,hit?alb[h.id*3+2]:0,L.x,L.y,L.z,back[0]);}return 0;}
  // scatter points over every surface, then keep at most K for each cell and direction
  R r=seed(77);size_t cap=1<<21,ns=0;S*s=malloc(cap*sizeof(S));double total=0;
  for(int i=0;i<n0;i++){float*a=pos+i*9;V p=v3(a[0],a[1],a[2]),e=v3(a[3]-a[0],a[4]-a[1],a[5]-a[2]),q=v3(a[6]-a[0],a[7]-a[1],a[8]-a[2]);V g=cross(e,q);float ar=.5f*sqrtf(dot(g,g));if(ar<1e-9f)continue;if(C[i].z<-68||C[i].z>48||C[i].y>26)continue;total+=ar;int k=kind[i];float dens=k==4||k==2?6:26,w=1/dens;float cnt=ar*dens;int m=(int)cnt;if(rnd(&r)<cnt-m)m++;g=unit(g);
    for(int j=0;j<m;j++){float u=rnd(&r),b=rnd(&r);if(u+b>1){u=1-u;b=1-b;}S x;x.p=add(p,add(mul(e,u),mul(q,b)));if(x.p.x<-HALFX||x.p.x>=HALFX)continue;const float*nn=nrm+i*9;float o=1-u-b;x.n=unit(v3(nn[0]*o+nn[3]*u+nn[6]*b,nn[1]*o+nn[4]*u+nn[7]*b,nn[2]*o+nn[5]*u+nn[8]*b));if(k!=2&&k!=4&&dot(x.n,g)<.2f)x.n=g;if(k==1&&rnd(&r)<.5f)x.n=mul(x.n,-1);x.w=w;int cc[8];float ww[8];int cell=where(x.p,x.n,cc,ww);V aa=v3(fabsf(x.n.x),fabsf(x.n.y),fabsf(x.n.z));int d=aa.y>=aa.x&&aa.y>=aa.z?(x.n.y>0?2:3):aa.x>=aa.z?(x.n.x>0?0:1):(x.n.z>0?4:5);x.key=d*CELLS+cell;if(ns==cap){cap*=2;s=realloc(s,cap*sizeof(S));}s[ns++]=x;}}
  for(size_t i=ns-1;i>0;i--){size_t j=(size_t)(((uint64_t)pcg(&r)<<32|pcg(&r))%(i+1));S t=s[i];s[i]=s[j];s[j]=t;}
  int*seen=calloc(6L*CELLS,4);size_t ks=0;for(size_t i=0;i<ns;i++)if(seen[s[i].key]++<K)s[ks++]=s[i];long active=0;for(long i=0;i<6L*CELLS;i++)if(seen[i])active++;for(size_t i=0;i<ks;i++){int q=seen[s[i].key];if(q>K)s[i].w*=(float)q/K;}
  printf("%.0f m2, %zu points, %zu kept in %ld cells, %.1fs\n",total,ns,ks,active,omp_get_wtime()-t0);fflush(stdout);
  size_t dropped=0;
  #pragma omp parallel for schedule(dynamic,512) reduction(+:rays,dropped)
  for(size_t i=0;i<ks;i++){R q=seed(i*7919+13);float bad,near;uint64_t n=0;s[i].e=gather(s[i].p,s[i].n,N,&q,&bad,&near,&n);/* what stands right in front of a wall darkens that spot, not the whole metre: screen-space occlusion does that */float open=1-.92f*near;rays+=n;if(bad>.30f){s[i].w=0;dropped++;}else s[i].w*=(1-bad)*(1-bad)*open*open*open;}
  double t1=omp_get_wtime();printf("surfaces: %.1f M rays, %zu buried, %.1fs\n",rays/1e6,dropped,t1-t0);fflush(stdout);
  // open air
  float*vol=calloc(6L*CELLS*3,4),*sum=calloc(6L*CELLS,4);uint8_t*ok=calloc(6L*CELLS,1);float*air=calloc(6L*CELLS*3,4);uint8_t*airOk=calloc(CELLS,1);int AN=N<32?32:N<64?48:96;
  #pragma omp parallel for schedule(dynamic,16) collapse(2) reduction(+:rays)
  for(int k=0;k<NZ;k++)for(int i=0;i<NX;i++)for(int j=0;j<NY;j++){if(j>=LOW&&(i+k+j)%2)continue;int id=(k*NY+j)*NX+i;R q=seed((uint64_t)id*104729+5);V p=v3(i+.5f-HALFX,height(j),k+.5f+Z0);V e[6];float w[6]={0};memset(e,0,sizeof e);int back[2]={0,0};uint64_t n=0;float a0=rnd(&q),b0=rnd(&q);for(int a=0;a<AN;a++){float y=1-2*(a+a0)/AN,g=6.2831853f*(a*.61803399f+b0),h=sqrtf(fmaxf(0,1-y*y));V d=v3(h*cosf(g),y,h*sinf(g));int before=back[0];V l=radiance(p,d,&q,back,&n);if(back[0]>before)continue;float dd[6]={d.x,-d.x,d.y,-d.y,d.z,-d.z};for(int f=0;f<6;f++)if(dd[f]>0){e[f]=add(e[f],mul(l,dd[f]));w[f]+=dd[f];}}
    rays+=n;if(back[0]>AN*.16f)continue;airOk[id]=1;for(int f=0;f<6;f++)if(w[f]>0){float*o=air+(f*(long)CELLS+id)*3;o[0]=e[f].x/w[f];o[1]=e[f].y/w[f];o[2]=e[f].z/w[f];}}
  printf("air: %.1fs\n",omp_get_wtime()-t1);fflush(stdout);
  // first guess: weighted mean; then a few rounds of correction so that reading it back gives what was measured
  for(size_t i=0;i<ks;i++){if(s[i].w<=0)continue;int cc[8],sl[3];float ww[8],sw[3];where(s[i].p,s[i].n,cc,ww);slabs(s[i].n,sl,sw);for(int a=0;a<3;a++)if(sw[a]>.02f)for(int q=0;q<8;q++){long x=sl[a]*(long)CELLS+cc[q];float g=ww[q]*sw[a]*s[i].w;if(g<=0)continue;vol[x*3]+=s[i].e.x*g;vol[x*3+1]+=s[i].e.y*g;vol[x*3+2]+=s[i].e.z*g;sum[x]+=g;}}
  for(long x=0;x<6L*CELLS;x++){int id=x%CELLS;float a=airOk[id]?.012f:0,w=sum[x]+a;if(w>1e-4f){for(int q=0;q<3;q++)vol[x*3+q]=(vol[x*3+q]+air[x*3+q]*a)/w;ok[x]=1;}}
  float*cor=malloc(6L*CELLS*12);for(int it=0;it<6;it++){memset(cor,0,6L*CELLS*12);double err=0,ref=0;for(size_t i=0;i<ks;i++){if(s[i].w<=0)continue;int cc[8],sl[3];float ww[8],sw[3];where(s[i].p,s[i].n,cc,ww);slabs(s[i].n,sl,sw);V e={0,0,0};for(int a=0;a<3;a++)for(int q=0;q<8;q++){float*o=vol+(sl[a]*(long)CELLS+cc[q])*3,g=ww[q]*sw[a];e.x+=o[0]*g;e.y+=o[1]*g;e.z+=o[2]*g;}V d=sub(s[i].e,e);err+=dot(d,d)*s[i].w;ref+=dot(s[i].e,s[i].e)*s[i].w;for(int a=0;a<3;a++)if(sw[a]>.02f)for(int q=0;q<8;q++){float*o=cor+(sl[a]*(long)CELLS+cc[q])*3,g=ww[q]*sw[a]*s[i].w;o[0]+=d.x*g;o[1]+=d.y*g;o[2]+=d.z*g;}}
    for(long x=0;x<6L*CELLS;x++)if(sum[x]>1e-3f)for(int q=0;q<3;q++)vol[x*3+q]=fmaxf(vol[x*3+q]*.75f,vol[x*3+q]+cor[x*3+q]/(sum[x]+.02f)*.85f);printf("fit %d: rms %.3f of %.3f\n",it,sqrt(err/total),sqrt(ref/total));}
  // thin things are measured by few points: let such cells lean on their neighbours
  for(int it=0;it<3;it++){memcpy(cor,vol,6L*CELLS*12);for(int f=0;f<6;f++)for(int k=1;k<NZ-1;k++)for(int j=1;j<NY-1;j++)for(int i=0;i<NX;i++){long x=f*(long)CELLS+(k*NY+j)*NX+i;if(!ok[x]||sum[x]>2.5f)continue;float a[3]={0},w=0;const long D[6]={(i+1)%NX-i,(i-1+NX)%NX-i,NX,-NX,(long)NX*NY,-(long)NX*NY};for(int q=0;q<6;q++){long y=x+D[q];if(!ok[y])continue;float g=fminf(sum[y],1.5f)+.05f;for(int u=0;u<3;u++)a[u]+=cor[y*3+u]*g;w+=g;}if(w<=0)continue;float m=.42f/(1+sum[x]*1.6f);for(int u=0;u<3;u++)vol[x*3+u]=cor[x*3+u]*(1-m)+a[u]/w*m;}}
  // whatever is inside walls borrows from its neighbours, so that filtering never drags in black
  uint8_t*nx=malloc(6L*CELLS);for(int it=0;it<40;it++){long left=0;memcpy(nx,ok,6L*CELLS);for(int f=0;f<6;f++)for(int k=0;k<NZ;k++)for(int j=0;j<NY;j++)for(int i=0;i<NX;i++){long x=f*(long)CELLS+(k*NY+j)*NX+i;if(ok[x])continue;float a[3]={0},w=0;static const int D[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};for(int q=0;q<6;q++){int X=(i+D[q][0]+NX)%NX,Y=j+D[q][1],Z=k+D[q][2];if(Y<0||Y>=NY||Z<0||Z>=NZ)continue;long y=f*(long)CELLS+(Z*NY+Y)*NX+X;if(!ok[y])continue;float g=D[q][1]?.5f:1;for(int u=0;u<3;u++)a[u]+=vol[y*3+u]*g;w+=g;}if(w>0){for(int u=0;u<3;u++)vol[x*3+u]=a[u]/w;nx[x]=1;}else left++;}memcpy(ok,nx,6L*CELLS);if(!left)break;}
  FILE*o=fopen(v[5],"wb");fwrite(vol,4,6L*CELLS*3,o);fclose(o);printf("total %.1f M rays, %.1fs\n",rays/1e6,omp_get_wtime()-t0);return 0;
}
