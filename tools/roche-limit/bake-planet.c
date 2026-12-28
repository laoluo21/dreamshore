/* 洛希极限 · the face the planet keeps towards us.
   cc -O3 -march=native -ffast-math -o bake-planet tools/roche-limit/bake-planet.c -lm -lpthread
   ./bake-planet out.ppm [size]
   Azimuthal equidistant map around the point under our feet: the middle is the nearest ground, the rim lies 78° of arc away.
   (From here 69° can be seen; the rest is there so that the planet can turn.)  Colours are sRGB, noon light, relief already in them. */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <pthread.h>
typedef struct{float x,y,z;}V;
static inline V v3(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v3(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V mul(V a,float s){return v3(a.x*s,a.y*s,a.z*s);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v3(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V norm(V a){return mul(a,1.f/sqrtf(dot(a,a)));}
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static inline unsigned h3(int x,int y,int z){unsigned h=(unsigned)x*374761393u+(unsigned)y*668265263u+(unsigned)z*2147483647u*0x9E3779B1u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=0x85ebca6bu;return h^(h>>13);}
static inline float g3(unsigned h,float x,float y,float z){switch(h&15){case 0:return x+y;case 1:return -x+y;case 2:return x-y;case 3:return -x-y;case 4:return x+z;case 5:return -x+z;case 6:return x-z;case 7:return -x-z;case 8:return y+z;case 9:return -y+z;case 10:return y-z;case 11:return -y-z;case 12:return x+y;case 13:return -y+z;case 14:return -x+y;default:return -y-z;}}
static float noise(V p){int X=(int)floorf(p.x),Y=(int)floorf(p.y),Z=(int)floorf(p.z);float x=p.x-X,y=p.y-Y,z=p.z-Z,u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),w=z*z*z*(z*(z*6-15)+10);
  #define G(i,j,k) g3(h3(X+i,Y+j,Z+k),x-i,y-j,z-k)
  float a=mix(mix(G(0,0,0),G(1,0,0),u),mix(G(0,1,0),G(1,1,0),u),v),b=mix(mix(G(0,0,1),G(1,0,1),u),mix(G(0,1,1),G(1,1,1),u),v);return mix(a,b,w);}
static float fbm(V p,int o,float gain){float a=1,s=0,t=0;for(int i=0;i<o;i++){s+=a*noise(p);t+=a;a*=gain;p=v3(p.x*2.03f+17.1f,p.y*2.03f-9.7f,p.z*2.03f+4.3f);}return s/t;}
static float ridge(V p,int o,float gain){float a=1,s=0,t=0;for(int i=0;i<o;i++){float n=1-fabsf(noise(p))*1.9f;s+=a*n*n;t+=a;a*=gain;p=v3(p.x*2.07f-3.1f,p.y*2.07f+8.2f,p.z*2.07f+1.7f);}return s/t;}
/* the planet's own axis: its north lies up and to the left, tipped a little towards us, so weather runs along the bright limb */
static V N_,E_,P_;static V sun;
/* great storms, in planet coordinates: direction, size, turn */
typedef struct{V c;float r,t;}Storm;static Storm st[9];static int ns;
static V twist(V q){for(int i=0;i<ns;i++){float d=dot(q,st[i].c);float a=acosf(cl(d,-1,1));if(a<st[i].r*2.6f){float k=st[i].t*expf(-a*a/(st[i].r*st[i].r)*1.3f);V x=cross(st[i].c,q);q=norm(add(add(mul(q,cosf(k)),mul(x,sinf(k))),mul(st[i].c,d*(1-cosf(k)))));}}return q;}
/* what the first picture shows of its face, as places on the sphere: a coast that follows the bright limb, a few patches behind it, streaks of cloud beside it */
typedef struct{float x,y,z,w;}Mark;
static const Mark COAST[]={{-0.052f,0.835f,0.548f,0.116f},{-0.212f,0.808f,0.550f,0.123f},{-0.319f,0.740f,0.592f,0.116f},{-0.406f,0.679f,0.612f,0.097f},{-0.499f,0.619f,0.606f,0.095f},{-0.593f,0.553f,0.585f,0.088f},{-0.659f,0.464f,0.592f,0.081f},{-0.695f,0.396f,0.601f,0.081f},{-0.704f,0.335f,0.626f,0.084f},{-0.705f,0.256f,0.662f,0.075f},{-0.688f,0.167f,0.707f,0.059f},{-0.668f,0.085f,0.739f,0.037f}},
  PATCH[]={{-.483f,.286f,.827f,.042f},{-.440f,.245f,.864f,.036f},{-.399f,.220f,.890f,.034f},{-.349f,.178f,.920f,.030f},{-.520f,.262f,.812f,.030f},{-.590f,.10f,.80f,.030f},{-.12f,-.30f,.946f,.16f},{.34f,.10f,.935f,.15f},{.30f,-.52f,.80f,.17f},{-.44f,-.42f,.794f,.13f},{.20f,.52f,.83f,.13f}},
  STREAK[]={{-.330f,.605f,.725f,.030f},{-.401f,.573f,.715f,.036f},{-.468f,.536f,.703f,.036f},{-.542f,.485f,.686f,.030f},{-.600f,.430f,.675f,.022f}},
  WISP[]={{-.360f,.548f,.755f,.026f},{-.336f,.567f,.752f,.032f},{-.278f,.588f,.759f,.034f},{-.194f,.584f,.788f,.036f},{-.10f,.570f,.815f,.040f}};
static float line(const Mark*m,int n,V q){float best=9;for(int i=0;i<n-1;i++){V a=v3(m[i].x,m[i].y,m[i].z),b=v3(m[i+1].x-a.x,m[i+1].y-a.y,m[i+1].z-a.z),e=v3(q.x-a.x,q.y-a.y,q.z-a.z);float t=cl(dot(e,b)/dot(b,b),0,1),w=mix(m[i].w,m[i+1].w,t);V d=add(e,mul(b,-t));float k=sqrtf(dot(d,d))/w;if(k<best)best=k;}return best;}
static float spots(const Mark*m,int n,V q){float s=0;for(int i=0;i<n;i++){V e=v3(q.x-m[i].x,q.y-m[i].y,q.z-m[i].z);s=fmaxf(s,expf(-dot(e,e)/(m[i].w*m[i].w)));}return s;}
#define CNT(a) (int)(sizeof(a)/sizeof*(a))
static float cloudy(V n){float a=line(STREAK,CNT(STREAK),n),b=line(WISP,CNT(WISP),n),rim=acosf(cl(n.z,-1,1))*57.3f,low=ss(.55f,.2f,fabsf(n.y+.02f))*ss(40,52,rim)*ss(74,64,rim)*ss(-.3f,-.6f,n.x);return .60f*expf(-a*a*.9f)+.44f*expf(-b*b*.8f)+.12f*low;}
static float cloud(V n){V q=v3(dot(n,E_),dot(n,P_),dot(n,N_));V s=twist(q);float lat=s.z;
  V w=v3(fbm(v3(s.x*2.1f+3.1f,s.y*2.1f,s.z*3.6f),4,.5f),fbm(v3(s.x*2.1f-7.7f,s.y*2.1f+4.f,s.z*3.6f),4,.5f),fbm(v3(s.x*2.1f,s.y*2.1f+9.f,s.z*3.6f+2.f),4,.5f));
  V p=v3(s.x*1.9f+w.x*1.25f,s.y*1.9f+w.y*1.25f,s.z*6.2f+w.z*1.5f);
  float big=fbm(p,5,.52f),streak=fbm(v3(p.x*2.2f,p.y*2.2f,p.z*3.9f),6,.56f);V f=v3(q.x*11.f+w.y*5,q.y*11.f+w.x*5,q.z*15.f+w.z*4);float fluff=fbm(f,7,.66f),cell=ridge(v3(f.x*1.7f,f.y*1.7f,f.z*1.7f),4,.55f),thread=ridge(v3(p.x*3.1f+w.z*2,p.y*3.1f,p.z*4.6f),5,.46f);
  float d=-.200f+big*1.05f+streak*.62f+(thread-.52f)*.26f+fluff*.80f-(cell-.5f)*.18f+.05f*cosf(lat*7.5f)+cloudy(n);
  for(int i=0;i<ns;i++){float a=acosf(cl(dot(q,st[i].c),-1,1))/st[i].r;d+=.16f*expf(-a*a*1.6f)-.30f*expf(-a*a*160.f);}
  return d;}
static float ground(V n){V q=v3(dot(n,E_),dot(n,P_),dot(n,N_));V w=v3(fbm(mul(q,2.6f),5,.5f),fbm(add(mul(q,2.6f),v3(5,2,1)),5,.5f),fbm(add(mul(q,2.6f),v3(1,8,4)),5,.5f));V r_=v3(n.x+.10f*fbm(mul(q,5.f),5,.55f),n.y+.10f*fbm(add(mul(q,5.f),v3(3,1,7)),5,.55f),n.z);float k=line(COAST,CNT(COAST),r_),e=fbm(mul(q,7.f),8,.62f);return fbm(add(mul(q,1.55f),mul(w,.55f)),9,.56f)*.55f-.105f+.30f*expf(-k*k*1.0f)+.21f*spots(PATCH,CNT(PATCH),n)+e*.34f;}
static int S=2560;static float*img;static int next_;static pthread_mutex_t lock=PTHREAD_MUTEX_INITIALIZER;
static void col(V n,float px,float*o){
  float g=ground(n),land=ss(.012f,.024f,g),shelf=ss(-.075f,.02f,g);V q=v3(dot(n,E_),dot(n,P_),dot(n,N_));
  float dry=ss(-.18f,.22f,fbm(add(mul(q,3.1f),v3(2,7,3)),5,.55f)+.30f*(1-fabsf(q.z)*2.2f)),hill=ridge(add(mul(q,9.f),v3(1,2,3)),6,.55f),tint=fbm(mul(q,21.f),5,.6f);
  float sea[3]={mix(.018f,.050f,shelf),mix(.058f,.128f,shelf),mix(.078f,.130f,shelf)};
  float wet[3]={.070f,.098f,.062f},sand[3]={.350f,.285f,.220f};float L[3],near=expf(-powf(line(COAST,CNT(COAST),n)*.8f,2)),arid=cl(dry*.45f+near*.95f,0,1);for(int k=0;k<3;k++)L[k]=mix(wet[k],sand[k],arid)*(.66f+.50f*hill+.75f*tint);
  float shoal=ss(.02f,.40f,fbm(add(mul(q,4.6f),v3(3,1,6)),7,.62f)+.12f);for(int k=0;k<3;k++){static const float SH[3]={.060f,.140f,.118f};sea[k]=mix(sea[k],SH[k],shoal*.75f)*(.86f+.5f*tint);}
  float e=.0045f;V t=norm(add(sun,mul(n,-dot(sun,n))));float c=cloud(n),c1=cloud(norm(add(n,mul(t,e)))),c2=cloud(norm(add(n,mul(t,e*3.6f))));
  float a=ss(.06f,.62f,c)*.92f,thick=ss(.28f,1.0f,c),relief=cl((c-c1)*3.6f+(c-c2)*1.5f,-.55f,.50f),drop=ss(.16f,.60f,c2);
  float gs=(ground(n)-ground(norm(add(n,mul(t,.004f)))))*9.f*land;
  for(int k=0;k<3;k++){float b=mix(sea[k],L[k]*(1+cl(gs,-.5f,.6f)),land)*(1-.42f*drop*(1-a));static const float W[3]={.80f,.745f,.68f},G[3]={.52f,.545f,.55f};float w=mix(G[k],W[k],thick)*(1+relief*(1.05f-.35f*thick));o[k]=mix(b,w,a*(.60f+.40f*thick));}(void)px;}
static void*work(void*_){(void)_;for(;;){pthread_mutex_lock(&lock);int j=next_++;pthread_mutex_unlock(&lock);if(j>=S)return 0;for(int i=0;i<S;i++){float x=(i+.5f)/S*2-1,y=1-(j+.5f)/S*2,r=sqrtf(x*x+y*y);if(r>1.02f){img[3*(j*S+i)]=.10f;img[3*(j*S+i)+1]=.13f;img[3*(j*S+i)+2]=.14f;continue;}float a=r*78*(float)M_PI/180,s=r<1e-6f?1:sinf(a)/r;col(v3(x*s,y*s,cosf(a)),1.f/S,img+3*(j*S+i));}}}
int main(int c,char**v){if(c>2)S=atoi(v[2]);float d=(float)M_PI/180;
  /* the frame of the disc: x right, y up, z towards us; the planet stands at azimuth 18.27°, elevation 14.40°, the sun at −50°, 35° */
  float pa=18.27f*d,pe=14.40f*d;V to=v3(sinf(pa)*cosf(pe),sinf(pe),-cosf(pa)*cosf(pe)),z=mul(to,-1),x=norm(cross(v3(0,1,0),z)),y=cross(z,x);float sa=-50*d,se=35*d;V s=v3(sinf(sa)*cosf(se),sinf(se),-cosf(sa)*cosf(se));sun=v3(dot(s,x),dot(s,y),dot(s,z));
  N_=norm(v3(-.70f,.66f,.22f));E_=norm(cross(v3(0,0,1),N_));P_=cross(N_,E_);
  float A[][4]={{.34f,.16f,.13f,2.0f},{.02f,-.42f,.14f,-1.9f},{-.12f,.88f,.11f,1.6f}};for(int i=0;i<3;i++){float r2=A[i][0]*A[i][0]+A[i][1]*A[i][1];V n=v3(A[i][0],A[i][1],sqrtf(fmaxf(0,1-r2)));st[ns].c=v3(dot(n,E_),dot(n,P_),dot(n,N_));st[ns].r=A[i][2];st[ns++].t=A[i][3];}
  img=malloc((size_t)S*S*12);pthread_t th[4];for(int i=0;i<4;i++)pthread_create(th+i,0,work,0);for(int i=0;i<4;i++)pthread_join(th[i],0);
  FILE*f=fopen(v[1],"wb");fprintf(f,"P6\n%d %d\n255\n",S,S);unsigned char*o=malloc((size_t)S*S*3);for(size_t i=0;i<(size_t)S*S*3;i++){float q=cl(img[i],0,1);q=q<=.0031308f?12.92f*q:1.055f*powf(q,1/2.4f)-.055f;o[i]=(unsigned char)(q*255+.5f);}fwrite(o,3,(size_t)S*S,f);fclose(f);fprintf(stderr,"sun in the frame of the disc: %.3f %.3f %.3f\n",sun.x,sun.y,sun.z);return 0;}
