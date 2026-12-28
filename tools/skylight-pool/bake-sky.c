/* 天光泳池 · the same clouds as over 午安镇, hung where the picture has them.
   cc -O3 -march=native -ffast-math -o bake-sky tools/skylight-pool/bake-sky.c -lm -lpthread
   ./bake-sky out.raw [width] [height] [from] [to degrees]     → float32 [height][width][3]: sun-lit part, sky-lit part, opacity
   Azimuth 0 looks north (−z) and grows towards the east (+x); row 0 is the zenith, elevation = 90°·t^1.5. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V norm(V a){return mul(a,1.f/sqrtf(dot(a,a)));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static unsigned long long S=88172645463325252ull;static float rnd(void){S^=S<<13;S^=S>>7;S^=S<<17;return (float)((S>>11)*(1.0/9007199254740992.0));}
#define T 96
static float wor[T][T][T],per[T][T][T];
static float worley(float *f,int n,float x,float y,float z){int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);float b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int a=((X+i)%n+n)%n,c=((Y+j)%n+n)%n,d=((Z+k)%n+n)%n;float*q=f+3*(a+n*(c+n*d));float dx=X+i+q[0]-x,dy=Y+j+q[1]-y,dz=Z+k+q[2]-z,r=dx*dx+dy*dy+dz*dz;if(r<b)b=r;}return sqrtf(b);}
static void tables(void){int fr[3]={6,12,24};float am[3]={.62f,.26f,.12f};for(int o=0;o<3;o++){int n=fr[o];float*f=malloc(12*n*n*n);for(int i=0;i<3*n*n*n;i++)f[i]=rnd();for(int z=0;z<T;z++)for(int y=0;y<T;y++)for(int x=0;x<T;x++)wor[z][y][x]+=am[o]*(1-cl(worley(f,n,(x+.5f)*n/T,(y+.5f)*n/T,(z+.5f)*n/T),0,1));free(f);}
  int pf[4]={4,8,16,32};float pa[4]={.5f,.27f,.15f,.08f};for(int o=0;o<4;o++){int n=pf[o];float*f=malloc(4*n*n*n);for(int i=0;i<n*n*n;i++)f[i]=rnd();for(int z=0;z<T;z++)for(int y=0;y<T;y++)for(int x=0;x<T;x++){float a=(x+.5f)*n/T,b=(y+.5f)*n/T,c=(z+.5f)*n/T;int A=(int)a,B=(int)b,C=(int)c;float u=a-A,v=b-B,w=c-C;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;for(int k=0;k<8;k++){int i=(A+(k&1))%n,j=(B+(k>>1&1))%n,l=(C+(k>>2))%n;r+=f[i+n*(j+n*l)]*((k&1)?u:1-u)*((k&2)?v:1-v)*((k&4)?w:1-w);}per[z][y][x]+=pa[o]*r;}free(f);}}
static inline float tex(float t[T][T][T],float x,float y,float z){x=(x-floorf(x))*T;y=(y-floorf(y))*T;z=(z-floorf(z))*T;int a=(int)x,b=(int)y,c=(int)z;float u=x-a,v=y-b,w=z-c;a%=T;b%=T;c%=T;int A=(a+1)%T,B=(b+1)%T,C=(c+1)%T;
  float p=(t[c][b][a]*(1-u)+t[c][b][A]*u)*(1-v)+(t[c][B][a]*(1-u)+t[c][B][A]*u)*v,q=(t[C][b][a]*(1-u)+t[C][b][A]*u)*(1-v)+(t[C][B][a]*(1-u)+t[C][B][A]*u)*v;return p*(1-w)+q*w;}
typedef struct{V lo,hi;float cell,base,top,dist,wisp,haze,rag,thick;int nx,ny,nz;float*g;}Cloud;
static int LOOSE=0;/* 1: a heap of puffs with a ragged underside instead of towers on a flat floor */
static inline float softness(const Cloud*c,float y){float k=1-cl((y-c->base)/(c->top-c->base),0,1);return c->rag>0?(30+c->wisp*95)*(1+3.2f*k*k):18+c->wisp*60;}
#define MC 96
static Cloud C[MC];static int nc;
static void cloud(float az,float dist,float base,float w,float h,float wisp,float lean){
  Cloud*c=&C[nc++];c->haze=expf(-dist/26000.f);c->rag=LOOSE;c->thick=LOOSE?.0115f:.030f;az*=M_PI/180;V o=v3(sinf(az)*dist,base,-cosf(az)*dist);V side=v3(cosf(az),0,sinf(az)),deep=v3(sinf(az),0,-cosf(az));
  static V p[14000];static float r[14000];int n=0;int tall=h/w>.62f;
  #define PUT(ox,oy,oz,R) {p[n]=add(add(o,mul(side,(ox))),add(mul(deep,(oz)),v3(0,(oy),0)));r[n++]=(R);}
  if(LOOSE){int N=9+(int)(rnd()*4);float peak=(rnd()-.5f)*.5f+lean*3;for(int i=0;i<N;i++){float t=(i+.5f)/N*2-1,q=t-peak,e=fmaxf(.16f,1-powf(fabsf(q)/(1.05f+fabsf(peak)),1.35f))*(.62f+.5f*rnd()),R=w*(.105f+.080f*rnd())*(1-.34f*fabsf(t));R=fminf(R,h*.40f+w*.02f);float top=fmaxf(h*e-R,R*.3f);PUT(t*w*.42f,top,(rnd()-.5f)*w*.30f,R)if(rnd()<.8f)PUT(t*w*.40f+(rnd()-.5f)*R,top*(.25f+.4f*rnd()),(rnd()-.5f)*w*.36f,R*(.75f+.5f*rnd()))if(h>w*.62f)for(float y=R*.5f;y<top-R*.5f;y+=R*.9f)PUT(t*w*.42f+(rnd()-.5f)*R*1.2f,y,(rnd()-.5f)*w*.34f,R*(.85f+.45f*rnd()))}}
  else{int ring=tall?13:8;for(int i=0;i<ring;i++){float a=(i+rnd()*.7f)/ring*6.283f,q=.55f+.40f*rnd(),R=w*(.10f+.045f*rnd());PUT(cosf(a)*q*w*.42f,R*(.30f+.45f*rnd()),sinf(a)*q*w*.30f,R)}
  int towers=tall?7:4;static const float TX[7]={0,-.17f,.20f,-.32f,.09f,.35f,-.09f},TH[7]={1.f,.80f,.63f,.42f,.88f,.36f,.55f},TR[7]={.185f,.165f,.170f,.150f,.150f,.135f,.180f};
  for(int k=0;k<towers;k++){float full=TH[k]*(.93f+.14f*rnd()),ox=TX[k]*w+(rnd()-.5f)*.07f*w+(k==0?lean*w:0),oz=(rnd()-.5f)*.30f*w,R0=w*TR[k]*(.9f+.25f*rnd());if(!tall)R0=fminf(R0*1.05f,h*.46f*full+w*.03f);float R=R0,y=R*.45f,H=h*full;
    for(int i=0;i<18&&y+R*.72f<H;i++){PUT(ox,y,oz,R)for(int q=0;q<2;q++){float a=rnd()*6.283f;PUT(ox+cosf(a)*R*.66f,y+R*(rnd()-.4f)*.5f,oz+sinf(a)*R*.66f,R*(.62f+.22f*rnd()))}y+=R*(.52f+.24f*rnd());ox+=(rnd()-.46f)*R*.42f+lean*R*.5f;oz+=(rnd()-.5f)*R*.40f;R=R0*(1.f-.30f*powf(y/H,1.6f))*(.84f+.30f*rnd());}
    R=R0*(.80f+.18f*rnd());PUT(ox,fmaxf(H-R*.92f,R*.4f),oz,R)}}
  int l1=n,K1=LOOSE?10:15,K2=LOOSE?3:11;for(int i=0;i<l1;i++)for(int k=0;k<K1;k++){float a=rnd()*6.283f,z=-.15f+1.15f*rnd(),q=sqrtf(fmaxf(0,1-z*z));V d=v3(cosf(a)*q,z,sinf(a)*q);float R=r[i]*(LOOSE?.24f+.30f*rnd():.30f+.24f*rnd());p[n]=add(p[i],mul(d,r[i]*(LOOSE?.93f:.86f)));r[n++]=R;}
  int l2=n;for(int i=l1;i<l2;i++)for(int k=0;k<K2&&n<13990;k++){float a=rnd()*6.283f,z=-.2f+1.2f*rnd(),q=sqrtf(fmaxf(0,1-z*z));V d=v3(cosf(a)*q,z,sinf(a)*q);float R=r[i]*(.28f+.26f*rnd());p[n]=add(p[i],mul(d,r[i]*.88f));r[n++]=R;}
  float m=fmaxf(110,w*.05f);c->lo=v3(1e9,base-90,1e9);c->hi=v3(-1e9,0,-1e9);for(int i=0;i<n;i++){c->lo.x=fminf(c->lo.x,p[i].x-r[i]-m);c->lo.z=fminf(c->lo.z,p[i].z-r[i]-m);c->hi.x=fmaxf(c->hi.x,p[i].x+r[i]+m);c->hi.y=fmaxf(c->hi.y,p[i].y+r[i]+m);c->hi.z=fmaxf(c->hi.z,p[i].z+r[i]+m);}
  float ext=fmaxf(c->hi.x-c->lo.x,fmaxf(c->hi.y-c->lo.y,c->hi.z-c->lo.z));c->cell=fmaxf(ext/190,9);c->nx=(int)((c->hi.x-c->lo.x)/c->cell)+2;c->ny=(int)((c->hi.y-c->lo.y)/c->cell)+2;c->nz=(int)((c->hi.z-c->lo.z)/c->cell)+2;c->base=base;c->top=c->hi.y-m;c->dist=dist;c->wisp=wisp;
  size_t N=(size_t)c->nx*c->ny*c->nz;c->g=malloc(4*N);for(size_t i=0;i<N;i++)c->g[i]=m*1.2f;
  for(int i=0;i<n;i++){float R=r[i]+m;int a0=(int)((p[i].x-R-c->lo.x)/c->cell),a1=(int)((p[i].x+R-c->lo.x)/c->cell)+1,b0=(int)((p[i].y-R-c->lo.y)/c->cell),b1=(int)((p[i].y+R-c->lo.y)/c->cell)+1,d0=(int)((p[i].z-R-c->lo.z)/c->cell),d1=(int)((p[i].z+R-c->lo.z)/c->cell)+1;
    if(a0<0)a0=0;if(b0<0)b0=0;if(d0<0)d0=0;if(a1>=c->nx)a1=c->nx-1;if(b1>=c->ny)b1=c->ny-1;if(d1>=c->nz)d1=c->nz-1;float k=fmaxf(r[i]*(c->rag>0?.075f:.16f),8);
    for(int z=d0;z<=d1;z++)for(int y=b0;y<=b1;y++){float*g=c->g+c->nx*(y+(size_t)c->ny*z);float Y=c->lo.y+y*c->cell-p[i].y,Z=c->lo.z+z*c->cell-p[i].z;for(int x=a0;x<=a1;x++){float X=c->lo.x+x*c->cell-p[i].x,d=sqrtf(X*X+Y*Y+Z*Z)-r[i];float e=cl(.5f+.5f*(g[x]-d)/k,0,1);g[x]=g[x]*(1-e)+d*e-k*e*(1-e);}}}
}
static inline float sdf(const Cloud*c,V p){float x=(p.x-c->lo.x)/c->cell,y=(p.y-c->lo.y)/c->cell,z=(p.z-c->lo.z)/c->cell;if(x<0||y<0||z<0||x>=c->nx-1||y>=c->ny-1||z>=c->nz-1)return 90;int a=(int)x,b=(int)y,d=(int)z;float u=x-a,v=y-b,w=z-d;const float*g=c->g+a+c->nx*(b+(size_t)c->ny*d);int Y=c->nx;size_t Z=(size_t)c->nx*c->ny;
  float r=(g[0]*(1-u)+g[1]*u)*(1-v)+(g[Y]*(1-u)+g[Y+1]*u)*v,q=(g[Z]*(1-u)+g[Z+1]*u)*(1-v)+(g[Z+Y]*(1-u)+g[Z+Y+1]*u)*v;return r*(1-w)+q*w;}
static inline float field(const Cloud*c,V p,int fine){float s=sdf(c,p);if(s>85)return s;float k=(c->top-c->base);float h=cl((p.y-c->base)/k,0,1);float scale=cl(k/2600,.42f,1.25f);
  float warp=(tex(per,p.x/2100,p.y/2100,p.z/2100)-.5f);V q=v3(p.x+warp*260*scale,p.y+warp*120*scale,p.z-warp*260*scale);
  s-=(tex(wor,q.x/(1500*scale),q.y/(1500*scale),q.z/(1500*scale))-.50f)*200*scale;if(fine){if(c->rag>0)s+=(tex(per,p.x/190,p.y/190,p.z/190)-.5f)*70*scale;s-=(tex(wor,q.x/(430*scale),q.y/(430*scale)+.3f,q.z/(430*scale))-.5f)*66*scale;s+=(tex(per,p.x/310,p.y/310,p.z/310)-.5f)*46*scale*(1.6f-h);}
  float floor_=c->base+(tex(per,p.x/900,.2f,p.z/900)-.5f)*110;if(c->rag>0)s+=(1-h)*(tex(per,p.x/520,p.y/420,p.z/520)-.42f)*330*scale;else s=fmaxf(s,(floor_-p.y)*.55f+14);return s;}
static inline float dens(const Cloud*c,V p,int fine){float s=field(c,p,fine);float soft=softness(c,p.y);return ss(soft*.45f,-soft,s)*c->thick;}
static V sun;
static int hit(const Cloud*c,V d,float*t0,float*t1){float a=0,b=1e9;float o[3]={0,0,0},D[3]={d.x,d.y,d.z},lo[3]={c->lo.x,c->lo.y,c->lo.z},hi[3]={c->hi.x,c->hi.y,c->hi.z};for(int i=0;i<3;i++){float q=1/(fabsf(D[i])<1e-6f?1e-6f:D[i]),u=(lo[i]-o[i])*q,v=(hi[i]-o[i])*q;if(u>v){float s=u;u=v;v=s;}if(u>a)a=u;if(v<b)b=v;}*t0=a;*t1=b;return b>a;}
static float hg(float g,float c){float g2=g*g;return (1-g2)/powf(1+g2-2*g*c,1.5f);}
static void trace(V d,float out[3]){
  int ord[MC];float key[MC];int n=0;for(int i=0;i<nc;i++){float a,b;if(hit(&C[i],d,&a,&b)){int j=n++;while(j>0&&key[j-1]>C[i].dist){key[j]=key[j-1];ord[j]=ord[j-1];j--;}key[j]=C[i].dist;ord[j]=i;}}
  float R=0,A=0,Tt=1;float mu=dot(d,sun);
  for(int i=0;i<n&&Tt>.01f;i++){const Cloud*c=&C[ord[i]];float t,e;hit(c,d,&t,&e);float haze=c->haze;t+=8;
    for(int k=0;k<420&&t<e&&Tt>.01f;k++){V p=mul(d,t);float s=field(c,p,1);float soft=softness(c,p.y);if(s>soft*.45f){t+=fmaxf(10,s*.62f);continue;}
      float st=c->cell<14?9:13;float sg=ss(soft*.45f,-soft,s)*c->thick*(1-.95f*c->rag*powf(1-cl((p.y-c->base)/(c->top-c->base),0,1),1.5f));if(sg<1e-5f){t+=st;continue;}
      float od=0,ds=14;V q=p;for(int j=0;j<9;j++){q=add(q,mul(sun,ds*.5f));od+=dens(c,q,j<3)*ds;q=add(q,mul(sun,ds*.5f));ds*=1.72f;}
      if(c->rag>0)od*=2.6f;float L=0,a=1,b=1,g=1;for(int o=0;o<6;o++){L+=a*expf(-od*b)*(.72f*hg(.60f*g,mu)+.28f*hg(-.22f*g,mu));a*=.56f;b*=.42f;g*=.5f;}
      float up=0;ds=50;q=p;for(int j=0;j<4;j++){q.y+=ds;up+=dens(c,q,0)*ds;ds*=2;}float h=cl((p.y-c->base)/(c->top-c->base),0,1);
      float amb=(.30f+.70f*expf(-up*.05f))*(.55f+.45f*h);float powder=1-.45f*expf(-(od*.35f+sg*40));
      float w=1-expf(-sg*st);R+=Tt*w*L*powder*haze;A+=Tt*w*amb*haze;Tt*=1-w*haze-(1-haze)*w*0;if(haze<1){}
      t+=st;}
  }
  /* fair-weather cirrus, eight kilometres up */
  if(d.y>.05f){float t=8000/d.y;float x=d.x*t/26000,z=d.z*t/26000;float s=tex(per,x*1.9f+z*.35f,.37f,z*.42f+.1f)*.6f+tex(per,x*6.1f+z,.71f,z*1.1f)*.27f+tex(per,x*15.f,.13f,z*3.4f)*.13f;float m=tex(per,x*.62f+.31f,.9f,z*.62f+.18f);float a=ss(.50f,.78f,s)*ss(.44f,.68f,m)*.22f*ss(.05f,.30f,d.y);R+=Tt*a*.95f;A+=Tt*a*.6f;Tt*=1-a;}
  out[0]=R;out[1]=A;out[2]=1-Tt;
}
static int W=6144,H=1024,A0=0,A1=1<<30;static float*img;static int next;static pthread_mutex_t mu_=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*_){(void)_;for(;;){pthread_mutex_lock(&mu_);int j=next++;pthread_mutex_unlock(&mu_);if(j>=H)return 0;for(int i=0;i<W;i++){int q=(i+W/2)%W-W/2;if(A1<W&&(q<A0||q>A1))continue;float a[3]={0,0,0};int N=2;for(int s=0;s<N;s++){float t=1-(j+(s+.5f)/N)/H,el=powf(t,1.5f)*(float)M_PI/2,az=(i+(s?.25f:.75f))/W*2*(float)M_PI,o[3];float c=cosf(el);trace(v3(sinf(az)*c,sinf(el),-cosf(az)*c),o);for(int k=0;k<3;k++)a[k]+=o[k]/N;}memcpy(img+3*((size_t)j*W+i),a,12);}}}
/* px: middle, base and size of a cloud in the picture (921 wide, 1055 pixels of focal length, horizon at 861); w: metres across */
static void pic(int seed,float x,float yb,float wp,float hp,float w,float wisp,float lean,float haze){S=seed;float z=w*1055/wp,a=atanf((x-460.5f)/1055);cloud(a*180/M_PI,z/cosf(a),z*(861-yb)/1055,w,hp*z/1055,wisp,lean);C[nc-1].haze=haze;}
int main(int n,char**v){if(n>3){W=atoi(v[2]);H=atoi(v[3]);}if(n>5){A0=atoi(v[4])*W/360;A1=atoi(v[5])*W/360;}sun=norm(v3(.5f,.85f,-.18f));tables();
  LOOSE=1;
  /* through the round skylight */
  pic(5150,521,199,76,76,1700,.55f,-.10f,.90f);pic(77,600,268,128,68,2600,.30f,-.08f,.94f);pic(640,850,242,112,140,3300,.22f,.10f,.95f);pic(411,752,250,60,30,2000,.55f,.02f,.84f);
  /* through the glass upstairs */
  pic(203,566,449,82,56,2300,.45f,.03f,.90f);pic(207,506,434,64,18,1900,.80f,0,.66f);pic(930,722,387,112,27,2300,.75f,0,.74f);pic(31,814,425,70,63,2200,.40f,.05f,.90f);
  pic(88,800,508,84,50,2600,.35f,.06f,.90f);pic(1441,757,543,62,38,2300,.50f,0,.82f);pic(1447,830,563,50,34,2200,.45f,0,.84f);pic(1453,790,548,84,22,2900,.90f,0,.50f);
  pic(914,473,610,92,102,3000,.28f,-.16f,.88f);pic(52,631,628,74,80,2700,.32f,.06f,.84f);pic(1207,721,642,86,80,2800,.30f,.01f,.86f);pic(2718,834,608,38,42,2000,.40f,0,.82f);
  /* low over the sea, through the narrow and the round window */
  pic(1950,455,763,24,18,1900,.45f,0,.80f);pic(1953,476,783,22,16,1900,.50f,0,.70f);pic(3907,448,813,24,28,2500,.40f,0,.70f);pic(3911,472,822,24,27,2500,.40f,0,.72f);
  pic(5201,664,812,28,20,2100,.40f,0,.80f);pic(5203,613,826,20,21,2200,.40f,0,.74f);pic(5207,635,838,18,14,2300,.45f,0,.70f);pic(5209,618,801,9,9,1300,.6f,0,.66f);pic(5211,637,786,18,10,1700,.9f,0,.45f);pic(5213,560,846,50,18,3000,.5f,0,.56f);pic(5217,740,843,46,20,3000,.5f,0,.56f);
  /* the rest of the sky */
  LOOSE=0;
  S=641;cloud(48,9300,1000,3800,3900,.05f,.05f);S=207;cloud(66,12500,1000,5200,3300,.1f,0);S=640;cloud(86,9000,1000,3800,4200,.05f,.05f);S=203;cloud(103,12500,1000,5200,3300,.1f,0);S=411;cloud(271,8600,1000,3600,3900,.05f,-.06f);S=88;cloud(252,12800,1000,5000,3000,.1f,0);S=930;cloud(292,11500,1100,4200,2900,.1f,0);S=1441;cloud(318,12000,1100,4000,2500,.1f,0);S=77;cloud(337,10500,1050,3900,2900,.05f,0);S=1950;cloud(128,11000,1100,4200,2600,.1f,0);S=2718;cloud(160,12500,1100,5000,3000,.1f,0);S=3301;cloud(196,11500,1100,4600,2700,.1f,0);S=3907;cloud(226,10800,1100,3900,2500,.1f,0);
  S=5150;float f[][5]={{52,2100,700,300,.4f},{75,3300,1200,560,.2f},{112,2700,900,420,.3f},{140,4100,1500,700,.2f},{172,2900,800,380,.35f},{205,3700,1300,620,.2f},{236,2300,760,340,.4f},{262,4300,1500,700,.2f},{285,2600,860,380,.35f},{308,3500,1100,520,.25f},{325,1500,520,230,.6f},{95,5200,1700,760,.2f},{150,1500,560,240,.6f},{300,1700,600,250,.6f},{222,5300,1700,800,.2f},{66,5600,1500,650,.25f},{85,1300,520,220,.5f},{338,2900,900,380,.4f}};
  for(unsigned i=0;i<sizeof f/sizeof*f;i++)cloud(f[i][0],f[i][1],1300+rnd()*260,f[i][2],f[i][3],f[i][4],0);
  img=calloc((size_t)W*H,12);pthread_t th[4];for(int i=0;i<4;i++)pthread_create(th+i,0,work,0);for(int i=0;i<4;i++)pthread_join(th[i],0);FILE*o=fopen(v[1],"wb");fwrite(img,12,(size_t)W*H,o);fclose(o);fprintf(stderr,"%d clouds %dx%d\n",nc,W,H);return 0;}
