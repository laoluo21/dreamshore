/* 洛希极限 · the cumulus bank over the bay, ray-marched once.
   cc -O3 -march=native -ffast-math -o bake-clouds tools/roche-limit/bake-clouds.c -lm -lpthread
   ./bake-clouds out.raw bank|dome [scale] [samples] → float32 [h][w][3]: sun-lit part, sky-lit part, opacity
   Azimuth 0 is the way the first picture looks (−z), growing to the right (+x).  bank: azimuth −30…66, elevation 0…16 (even);  dome: the whole round, elevation 72°·t^1.6. */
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
#define RAD ((float)M_PI/180)
static V way(float az,float el){az*=RAD;el*=RAD;float c=cosf(el);return v3(sinf(az)*c,sinf(el),-cosf(az)*c);}
static unsigned long long S=88172645463325252ull;static float rnd(void){S^=S<<13;S^=S>>7;S^=S<<17;return (float)((S>>11)*(1.0/9007199254740992.0));}
#define T 96
static float wor[T][T][T],per[T][T][T];
static float worley(float *f,int n,float x,float y,float z){int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z);float b=9;for(int k=-1;k<2;k++)for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int a=((X+i)%n+n)%n,c=((Y+j)%n+n)%n,d=((Z+k)%n+n)%n;float*q=f+3*(a+n*(c+n*d));float dx=X+i+q[0]-x,dy=Y+j+q[1]-y,dz=Z+k+q[2]-z,r=dx*dx+dy*dy+dz*dz;if(r<b)b=r;}return sqrtf(b);}
static void tables(void){int fr[3]={6,12,24};float am[3]={.62f,.26f,.12f};for(int o=0;o<3;o++){int n=fr[o];float*f=malloc(12*n*n*n);for(int i=0;i<3*n*n*n;i++)f[i]=rnd();for(int z=0;z<T;z++)for(int y=0;y<T;y++)for(int x=0;x<T;x++)wor[z][y][x]+=am[o]*(1-cl(worley(f,n,(x+.5f)*n/T,(y+.5f)*n/T,(z+.5f)*n/T),0,1));free(f);}
  int pf[4]={4,8,16,32};float pa[4]={.5f,.27f,.15f,.08f};for(int o=0;o<4;o++){int n=pf[o];float*f=malloc(4*n*n*n);for(int i=0;i<n*n*n;i++)f[i]=rnd();for(int z=0;z<T;z++)for(int y=0;y<T;y++)for(int x=0;x<T;x++){float a=(x+.5f)*n/T,b=(y+.5f)*n/T,c=(z+.5f)*n/T;int A=(int)a,B=(int)b,C=(int)c;float u=a-A,v=b-B,w=c-C;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);float r=0;for(int k=0;k<8;k++){int i=(A+(k&1))%n,j=(B+(k>>1&1))%n,l=(C+(k>>2))%n;r+=f[i+n*(j+n*l)]*((k&1)?u:1-u)*((k&2)?v:1-v)*((k&4)?w:1-w);}per[z][y][x]+=pa[o]*r;}free(f);}}
static inline float tex(float t[T][T][T],float x,float y,float z){x=(x-floorf(x))*T;y=(y-floorf(y))*T;z=(z-floorf(z))*T;int a=(int)x,b=(int)y,c=(int)z;float u=x-a,v=y-b,w=z-c;a%=T;b%=T;c%=T;int A=(a+1)%T,B=(b+1)%T,C=(c+1)%T;
  float p=(t[c][b][a]*(1-u)+t[c][b][A]*u)*(1-v)+(t[c][B][a]*(1-u)+t[c][B][A]*u)*v,q=(t[C][b][a]*(1-u)+t[C][b][A]*u)*(1-v)+(t[C][B][a]*(1-u)+t[C][B][A]*u)*v;return p*(1-w)+q*w;}
/* a cloud is a heap of puffs (azimuth, elevation, radius in degrees, all read off the picture) at one distance */
typedef struct{V lo,hi;float cell,base,top,dist,wisp,haze,size;int nx,ny,nz;float*g;}Cloud;
#define MC 64
static Cloud C[MC];static int nc;
typedef struct{float a,e,r;}Puff;
static V*P;static float*R;static int n;
static void put(V p,float r){if(n<120000){P[n]=p;R[n++]=r;}}
static void grow(float base,float dist,float wisp,float haze,float fine){
  Cloud*c=&C[nc++];if(!R)return;int l1=n;float mean=0;for(int i=0;i<l1;i++)mean+=R[i]/l1;
  for(int i=0;i<l1;i++)for(int k=0;k<11;k++){float a=rnd()*6.283f,z=-.25f+1.25f*rnd(),q=sqrtf(fmaxf(0,1-z*z));V d=v3(cosf(a)*q,z,sinf(a)*q);put(add(P[i],mul(d,R[i]*.78f)),R[i]*(.30f+.28f*rnd()));}
  int l2=n;for(int i=l1;i<l2;i++)for(int k=0;k<8;k++){float a=rnd()*6.283f,z=-.3f+1.3f*rnd(),q=sqrtf(fmaxf(0,1-z*z));V d=v3(cosf(a)*q,z,sinf(a)*q);put(add(P[i],mul(d,R[i]*.80f)),R[i]*(.26f+.28f*rnd()));}
  float m=mean*.55f;c->lo=v3(1e9,1e9,1e9);c->hi=v3(-1e9,-1e9,-1e9);for(int i=0;i<n;i++){float r=R[i]+m;c->lo.x=fminf(c->lo.x,P[i].x-r);c->lo.y=fminf(c->lo.y,P[i].y-r);c->lo.z=fminf(c->lo.z,P[i].z-r);c->hi.x=fmaxf(c->hi.x,P[i].x+r);c->hi.y=fmaxf(c->hi.y,P[i].y+r);c->hi.z=fmaxf(c->hi.z,P[i].z+r);}
  c->lo.y=fmaxf(c->lo.y,base-160);float vol=(c->hi.x-c->lo.x)*(c->hi.y-c->lo.y)*(c->hi.z-c->lo.z);c->cell=fmaxf(cbrtf(vol/fine),7);c->nx=(int)((c->hi.x-c->lo.x)/c->cell)+2;c->ny=(int)((c->hi.y-c->lo.y)/c->cell)+2;c->nz=(int)((c->hi.z-c->lo.z)/c->cell)+2;c->base=base;c->top=c->hi.y-m;c->dist=dist;c->wisp=wisp;c->haze=haze;c->size=mean;
  size_t N=(size_t)c->nx*c->ny*c->nz;c->g=malloc(4*N);for(size_t i=0;i<N;i++)c->g[i]=m*1.1f;
  for(int i=0;i<n;i++){float r=R[i]+m;int a0=(int)((P[i].x-r-c->lo.x)/c->cell),a1=(int)((P[i].x+r-c->lo.x)/c->cell)+1,b0=(int)((P[i].y-r-c->lo.y)/c->cell),b1=(int)((P[i].y+r-c->lo.y)/c->cell)+1,d0=(int)((P[i].z-r-c->lo.z)/c->cell),d1=(int)((P[i].z+r-c->lo.z)/c->cell)+1;
    a0=a0<0?0:a0;b0=b0<0?0:b0;d0=d0<0?0:d0;a1=a1>=c->nx?c->nx-1:a1;b1=b1>=c->ny?c->ny-1:b1;d1=d1>=c->nz?c->nz-1:d1;float k=fmaxf(R[i]*.34f,8);
    for(int z=d0;z<=d1;z++)for(int y=b0;y<=b1;y++){float*g=c->g+c->nx*(y+(size_t)c->ny*z);float Y=c->lo.y+y*c->cell-P[i].y,Z=c->lo.z+z*c->cell-P[i].z,YZ=Y*Y+Z*Z;if(YZ>r*r)continue;for(int x=a0;x<=a1;x++){float X=c->lo.x+x*c->cell-P[i].x,d=sqrtf(X*X+YZ)-R[i];if(d>g[x]+k)continue;float e=cl(.5f+.5f*(g[x]-d)/k,0,1);g[x]=g[x]*(1-e)+d*e-k*e*(1-e);}}}
  fprintf(stderr,"cloud %d: %d puffs, %dx%dx%d cells of %.0f m\n",nc,n,c->nx,c->ny,c->nz,c->cell);n=0;
}
/* spread: how deep the heap is, in puff radii */
static void bank(const Puff*f,int m,float dist,float base,float wisp,float haze,float spread,float fine){for(int i=0;i<m;i++){float r=f[i].r*RAD*dist,d=dist+(rnd()-.5f)*2*r*spread;put(mul(way(f[i].a,f[i].e),d),r);if(f[i].r>.7f){d=dist+(rnd()+.35f)*r*spread;put(mul(way(f[i].a+(rnd()-.5f)*.5f*f[i].r,f[i].e-(.1f+.3f*rnd())*f[i].r),d),r*(.8f+.2f*rnd()));}}grow(base,dist,wisp,haze,fine);}
static void heap(float az,float dist,float base,float w,float h,float wisp,float haze,float fine){V o=mul(way(az,0),dist),side=v3(cosf(az*RAD),0,sinf(az*RAD)),deep=v3(sinf(az*RAD),0,-cosf(az*RAD));o.y=base;int m=9+(int)(w/260);
  for(int i=0;i<m;i++){float t=(i+.5f)/m*2-1+(rnd()-.5f)*.2f,hh=h*(1-.75f*t*t)*(.55f+.55f*rnd()),r=w*(.09f+.05f*rnd());for(float y=r*.5f;;y+=r*.8f){put(add(add(o,mul(side,t*w*.42f+(rnd()-.5f)*r)),add(mul(deep,(rnd()-.5f)*w*.4f),v3(0,y,0))),r*(1-.35f*y/(h+1)));if(y+r>hh)break;}}grow(base,dist,wisp,haze,fine);}
static inline float sdf(const Cloud*c,V p){float x=(p.x-c->lo.x)/c->cell,y=(p.y-c->lo.y)/c->cell,z=(p.z-c->lo.z)/c->cell;if(x<0||y<0||z<0||x>=c->nx-1||y>=c->ny-1||z>=c->nz-1)return 90;int a=(int)x,b=(int)y,d=(int)z;float u=x-a,v=y-b,w=z-d;const float*g=c->g+a+c->nx*(b+(size_t)c->ny*d);int Y=c->nx;size_t Z=(size_t)c->nx*c->ny;
  float r=(g[0]*(1-u)+g[1]*u)*(1-v)+(g[Y]*(1-u)+g[Y+1]*u)*v,q=(g[Z]*(1-u)+g[Z+1]*u)*(1-v)+(g[Z+Y]*(1-u)+g[Z+Y+1]*u)*v;return r*(1-w)+q*w;}
static inline float field(const Cloud*c,V p,int fine){float s=sdf(c,p);if(s>85)return s;float k=c->top-c->base,h=cl((p.y-c->base)/k,0,1),z=c->size/210;
  float warp=tex(per,p.x/(1900*z),p.y/(1900*z),p.z/(1900*z))-.5f;V q=v3(p.x+warp*300*z,p.y+warp*130*z,p.z-warp*300*z);
  float n_=(tex(wor,q.x/(1150*z),q.y/(1150*z),q.z/(1150*z))-.50f)*150*z,s0=s,o_=0;if(fine){n_+=(tex(wor,q.x/(400*z),q.y/(400*z)+.3f,q.z/(400*z))-.5f)*50*z;n_+=(tex(wor,q.x/(150*z)+.7f,q.y/(150*z),q.z/(150*z))-.5f)*20*z;o_=(tex(per,p.x/(620*z)+.2f,p.y/(420*z),p.z/(620*z))-.5f)*150*z*(1.35f-h)+(tex(per,p.x/(270*z),p.y/(270*z),p.z/(270*z))-.5f)*(95+150*c->wisp)*z*(1.8f-1.1f*h);}
  /* nothing grows out of thin air: further off the noise dies away */
  s=s0-(n_-o_)*ss(112*z,45*z,s0);
  float low=c->base+(tex(per,p.x/(1100*z),.2f,p.z/(1100*z))-.5f)*260*z;s=fmaxf(s,(low-p.y)*.50f+10);return s;}
static inline float soft(const Cloud*c,float y){float h=cl((y-c->base)/(c->top-c->base),0,1);return (30+c->wisp*110+118*(1-h)*(1-h))*c->size/210;}
static inline float dens(const Cloud*c,V p,int fine){float w=soft(c,p.y);return ss(w*.45f,-w,field(c,p,fine))*.046f;}
static V sun;static float DK=1.5f;
static int hit(const Cloud*c,V d,float*t0,float*t1){float a=0,b=1e9;float D[3]={d.x,d.y,d.z},lo[3]={c->lo.x,c->lo.y,c->lo.z},hi[3]={c->hi.x,c->hi.y,c->hi.z};for(int i=0;i<3;i++){float q=1/(fabsf(D[i])<1e-6f?1e-6f:D[i]),u=lo[i]*q,v=hi[i]*q;if(u>v){float s=u;u=v;v=s;}if(u>a)a=u;if(v<b)b=v;}*t0=a;*t1=b;return b>a;}
static float hg(float g,float c){float g2=g*g;return (1-g2)/powf(1+g2-2*g*c,1.5f);}
static void trace(V d,float out[3],float jit){
  int ord[MC];float key[MC];int m=0;for(int i=0;i<nc;i++){float a,b;if(hit(&C[i],d,&a,&b)){int j=m++;while(j>0&&key[j-1]>C[i].dist){key[j]=key[j-1];ord[j]=ord[j-1];j--;}key[j]=C[i].dist;ord[j]=i;}}
  float L_=0,A=0,Tt=1,mu=dot(d,sun);
  for(int i=0;i<m&&Tt>.01f;i++){const Cloud*c=&C[ord[i]];float t,e,z=c->size/210;hit(c,d,&t,&e);t+=8*jit;float keep=1-c->haze;
    for(int k=0;k<700&&t<e&&Tt>.01f;k++){V p=mul(d,t);float w0=soft(c,p.y),s=field(c,p,1);if(s>w0*.45f){t+=fmaxf(8*z,s*.55f);continue;}
      float st=8.5f*z,sg=ss(w0*.45f,-w0,s)*.046f/z;if(sg<1e-5f){t+=st;continue;}
      float od=0,ds=12*z;V q=p;for(int j=0;j<10;j++){q=add(q,mul(sun,ds*.5f));od+=dens(c,q,j<4)/z*ds;q=add(q,mul(sun,ds*.5f));ds*=1.62f;}
      float L=0,a=1,b=1,g=1;od*=DK;for(int o=0;o<7;o++){L+=a*expf(-od*b)*(.62f*hg(.55f*g,mu)+.38f*hg(-.25f*g,mu));a*=.54f;b*=.46f;g*=.50f;}
      float up=0;ds=42*z;q=p;for(int j=0;j<4;j++){q.y+=ds;up+=dens(c,q,0)/z*ds;ds*=2;}float h=cl((p.y-c->base)/(c->top-c->base),0,1),amb=(.20f+.80f*expf(-up*.050f))*(.52f+.48f*h),powder=1-.40f*expf(-(od*.35f+sg*z*40));
      float w=1-expf(-sg*st);L_+=Tt*w*L*powder*keep;A+=Tt*w*amb*keep;Tt*=1-w*keep;if(keep<.999f&&w>.02f&&Tt<c->haze+.02f)break;t+=st;}}
  out[0]=L_;out[1]=A;out[2]=1-Tt;}
static int W,H,dome,SPP=2;static float*img;static int next_;static pthread_mutex_t lock=PTHREAD_MUTEX_INITIALIZER;
static void*work(void*_){(void)_;for(;;){pthread_mutex_lock(&lock);int j=next_++;pthread_mutex_unlock(&lock);if(j>=H)return 0;for(int i=0;i<W;i++){float a[3]={0,0,0};for(int s=0;s<SPP;s++){float fy=(s+.5f)/SPP,fx=fmodf(.25f+s*.618f,1.f),t=1-(j+fy)/H,az,el,o[3];if(dome){el=72*powf(t,1.6f);az=(i+fx)/W*360;}else{el=16*t;az=-30+96*(i+fx)/W;}
  trace(way(az,el),o,fmodf(i*.7548f+j*.5698f+s*.5f,1.f));for(int k=0;k<3;k++)a[k]+=o[k]/SPP;}memcpy(img+3*((size_t)j*W+i),a,12);}}}
#define N(a) (int)(sizeof(a)/sizeof*(a))
int main(int argc,char**v){
  float scale=argc>3?atof(v[3]):1;SPP=argc>4?atoi(v[4]):2;dome=argc>2&&v[2][0]=='d';float saz=argc>5?atof(v[5]):-46,sel=argc>6?atof(v[6]):44;if(argc>7)DK=atof(v[7]);sun=way(saz,sel);tables();P=malloc(sizeof(V)*120000);R=malloc(4*120000);float fine=6e7f*fminf(1,scale*1.4f);
  if(!dome){W=2880*scale;H=480*scale;
    /* the four towers behind the front towers of the city, left to right */
    static const Puff A[]={{-5.4,9.2,.55},{-4.8,9.9,.55},{-4.1,10.45,.55},{-3.3,10.4,.6},{-2.6,10.1,.55},{-4.4,9.1,.9},{-3.4,9.1,1.},{-2.4,9.2,.9},{-5.0,8.2,.8},{-3.8,8.0,.95},{-2.8,8.0,.85},{-1.6,9.5,.7},{-.8,10.1,.6},{-1.5,8.5,.8},{-6.2,7.5,.6},{-5.9,6.5,.9},{-4.6,6.8,1.},{-3.2,6.8,1.},{-1.9,7.3,.9},{-6.6,5.6,.8},{-5.,5.6,.9},{-3.4,5.6,.9},
      {-1.95,11.2,.42},{-1.4,11.55,.5},{-.6,11.6,.55},{.2,12.1,.55},{.9,12.6,.5},{1.4,12.3,.42},{.6,11.3,.85},{-.5,10.8,.8},{1.2,11.1,.6},{.8,10.3,.6},{-.2,10.0,.7},{.9,12.0,.62},{.2,11.4,.85},{1.5,11.7,.42},{-.9,11.0,.75},{-1.7,10.6,.65},{.3,10.5,.85},{1.25,10.3,.6},{.5,9.7,.6},{-6.6,8.0,.5},{-7.4,6.4,.8}};
    static const Puff B[]={{2.6,13.1,.5},{3.1,13.2,.5},{3.7,12.8,.5},{4.3,12.2,.45},{4.8,12.05,.28},{3.0,12.1,.75},{3.8,11.5,.8},{2.8,11.0,.75},{3.6,10.5,.9},{2.7,10.0,.8},{2.2,9.3,.8},{3.2,9.1,.9},{4.2,9.5,.65},{4.75,9.6,.35},
      {6.1,12.3,.55},{6.7,12.45,.5},{7.3,12.1,.48},{7.85,12.0,.25},{8.2,12.05,.15},{5.4,11.5,.55},{6.2,11.4,.65},{7.0,11.2,.55},{4.8,10.7,.65},{5.6,10.5,.45},{7.5,10.8,.32},{6.6,11.9,.68},{5.8,11.9,.58},{7.25,11.6,.52},{6.0,10.9,.58},{5.2,10.9,.68},{6.9,10.7,.42},{4.6,10.2,.7},{7.7,11.6,.35},
      {1.5,8.1,.85},{.7,7.8,.65},{2.4,7.7,.9},{3.2,7.3,.8},{1.,6.9,.9},{0.,6.5,.75},{-.7,6.6,.45},{1.9,6.6,.9},{3.,6.3,.8},{-.9,5.9,.6},{-1.7,5.4,.5},{0.,5.5,.7},{1.2,5.6,.8},{2.4,5.7,.7},{3.6,6.3,.5},{.6,8.9,.35},{1.05,8.8,.38},{4.5,7.3,.42},{5.1,7.55,.38},{5.6,7.95,.22},{4.1,6.7,.42}};
    static const Puff D[]={{-17.2,4.3,.6},{-16.1,4.8,.75},{-15.5,5.7,.75},{-14.8,6.6,.7},{-14.3,7.3,.55},{-13.5,8.0,.55},{-12.7,8.5,.5},{-12.2,8.75,.38},{-12.9,7.3,.85},{-11.9,7.8,.7},{-11.1,8.35,.45},{-10.7,7.6,.55},{-11.8,6.6,1.},{-13.6,6.0,1.},{-14.6,5.0,.95},{-12.6,5.2,1.1},{-11.,5.6,1.},{-9.6,6.9,.65},{-8.8,7.2,.65},{-8.,7.45,.62},{-7.2,7.55,.55},{-9.3,5.8,1.},{-8.,6.2,1.},{-7.,6.6,.9},{-7.5,5.2,.9},{-9.,4.9,.8},{-10.3,4.9,.8}};
    static const Puff E[]={{-22.8,4.1,.5},{-22.1,4.8,.5},{-21.3,4.5,.6},{-20.2,4.3,.55},{-19.2,4.2,.5},{-19.9,6.3,.45},{-19.0,6.3,.42},{-18.5,5.8,.35},{-24.5,4.0,.6},{-26,4.3,.5},{-27.6,3.9,.6}};
    static const Puff F[]={{8.0,8.55,.25},{7.6,7.9,.42},{8.2,7.7,.55},{8.9,7.45,.42},{7.7,7.15,.42},{8.4,6.95,.42},{7.05,7.45,.26}};static const Puff G[]={{9.1,11.3,.30},{9.6,11.05,.24},{8.75,11.2,.16}};
    static const Puff K[]={{1.2,4.9,.4},{2.,5.,.42},{2.8,5.1,.45},{3.5,5.1,.4},{4.5,5.2,.22},{2.4,4.7,.4}};
    /* what the picture leaves out: the bank wears thin under the planet */
    static const Puff Q[]={{16.9,5.0,.6},{17.8,5.6,.7},{18.7,6.0,.7},{19.6,5.7,.8},{20.7,5.2,.8},{19.1,4.9,.9},{21.8,4.8,.7},{17.9,4.7,.7},{19.1,6.6,.45},{20.4,6.2,.42},{22.9,4.5,.5}};
    static const Puff X[]={{23.5,4.2,.6},{24.6,4.8,.7},{25.8,5.2,.75},{27.,5.5,.7},{28.1,5.0,.8},{29.4,4.6,.8},{30.7,4.3,.7},{26.4,4.2,.9},{26.6,6.2,.4},{27.7,6.1,.36},{32.,3.9,.5},{22.4,3.9,.4}};
    static const Puff Y[]={{21.,9.6,.3},{21.6,9.9,.32},{22.3,9.7,.3},{21.7,9.3,.36},{23.,9.4,.2}};static const Puff Z[]={{38.,3.6,.5},{39.2,4.1,.6},{40.4,4.3,.6},{41.7,3.9,.6},{43.,3.6,.5},{47.,3.4,.5},{48.4,3.8,.55},{50.,3.6,.55},{52.,3.3,.5},{57.,3.3,.5},{58.5,3.6,.5},{60.,3.4,.4}};
    S=771;bank(A,N(A),13600,1120,.02f,0,1.5f,fine);S=1402;bank(B,N(B),12900,1080,.02f,0,1.5f,fine);S=903;bank(D,N(D),16800,1300,.05f,.12f,1.4f,fine);S=66;bank(E,N(E),25000,1700,.10f,.55f,1.3f,fine*.3f);S=404;bank(F,N(F),11200,1250,.10f,.05f,1.2f,fine*.3f);S=17;bank(G,N(G),12000,2200,.30f,.10f,1.2f,fine*.2f);S=29;bank(K,N(K),15500,1240,.12f,.10f,1.2f,fine*.3f);
    S=5120;bank(Q,N(Q),15500,1150,.06f,.10f,1.4f,fine*.6f);S=815;bank(X,N(X),20500,1300,.10f,.30f,1.4f,fine*.5f);S=99;bank(Y,N(Y),13000,1900,.35f,.15f,1.2f,fine*.2f);S=222;bank(Z,N(Z),27000,1500,.12f,.50f,1.3f,fine*.4f);
  }else{W=3072*scale;H=512*scale;float g=fine*.12f;
    /* everything the pictures never turn round to see: fair weather, thinning out overhead */
    static const float f[][8]={{78,17000,1300,3000,1100,.08f,.34f,1},{86,21000,1300,6200,2700,.05f,.42f,2},{94,19500,1250,3900,1500,.08f,.40f,3},{113,14500,1250,2300,800,.12f,.26f,4},{131,18500,1300,5600,3100,.05f,.32f,5},{140,17500,1250,4200,1900,.06f,.32f,6},{147,21500,1300,3400,1300,.10f,.45f,7},{168,22500,1300,3000,1000,.10f,.50f,8},{187,16500,1250,4900,2500,.05f,.30f,9},{195,18000,1250,3300,1300,.08f,.34f,10},{221,20500,1300,2600,900,.12f,.45f,11},{239,19000,1300,5900,2600,.06f,.38f,12},{249,21000,1300,3700,1300,.10f,.46f,13},{275,22500,1300,3300,1000,.12f,.55f,14},{296,25500,1300,5600,1500,.12f,.64f,15},{307,27000,1300,4000,1000,.14f,.68f,16},
      {99,7900,1700,1500,480,.32f,.08f,17},{103,8300,1720,900,300,.45f,.08f,18},{126,5900,1800,640,220,.55f,.05f,19},{152,7100,1700,1800,560,.30f,.07f,20},{159,7600,1750,1000,320,.42f,.08f,21},{204,6400,1750,1300,420,.38f,.06f,22},{209,6900,1800,620,210,.55f,.07f,23},{246,8100,1700,1900,560,.32f,.09f,24},{262,6200,1800,700,230,.55f,.07f,25}};
    for(int i=0;i<N(f);i++){S=4001+(unsigned long long)f[i][7]*7919;heap(f[i][0],f[i][1],f[i][2],f[i][3],f[i][4],f[i][5],f[i][6],g);}}
  img=malloc((size_t)W*H*12);pthread_t th[4];for(int i=0;i<4;i++)pthread_create(th+i,0,work,0);for(int i=0;i<4;i++)pthread_join(th[i],0);FILE*o=fopen(v[1],"wb");fwrite(img,12,(size_t)W*H,o);fclose(o);fprintf(stderr,"%d clouds %dx%d\n",nc,W,H);return 0;}
