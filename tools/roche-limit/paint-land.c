/* 洛希极限 · paints the land once: what grows where, the sun of a quarter past four, the shade of the mountains, how much sky each slope can see.
   cc -O3 -march=native -ffast-math -o paint-land tools/roche-limit/paint-land.c -lm -lpthread
   ./paint-land <work folder>     reads heights.raw and lines.txt (export-land.mjs), writes land.ppm: light leaving the ground, no air in it yet, sRGB steps */
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <pthread.h>
#define W 4096
#define H 1024
#define SEA (-238.3f)
#define RAD ((float)M_PI/180)
static float *Y,*img;static int next_;static pthread_mutex_t lock=PTHREAD_MUTEX_INITIALIZER;
static inline float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static inline float ss(float a,float b,float x){float t=cl((x-a)/(b-a),0,1);return t*t*(3-2*t);}
static inline float mix(float a,float b,float t){return a+(b-a)*t;}
static const float Ua[]={-180,-80,-30,50,100,180},Up[]={0,570,1070,3070,3570,4096},Vr[]={30,150,400,3000,12000,64000},Vp[]={0,96,206,746,926,1024};
static float azAt(float p){int i=0;while(i<4&&Up[i+1]<=p)i++;return mix(Ua[i],Ua[i+1],(p-Up[i])/(Up[i+1]-Up[i]));}
static float uAt(float a){int i=0;while(i<4&&Ua[i+1]<=a)i++;return mix(Up[i],Up[i+1],(a-Ua[i])/(Ua[i+1]-Ua[i]));}
static float rAt(float p){p=cl(p,0,1024);int i=0;while(i<4&&Vp[i+1]<=p)i++;return Vr[i]*powf(Vr[i+1]/Vr[i],(p-Vp[i])/(Vp[i+1]-Vp[i]));}
static float vAt(float r){r=cl(r,30,64000);int i=0;while(i<4&&Vr[i+1]<=r)i++;return mix(Vp[i],Vp[i+1],logf(r/Vr[i])/logf(Vr[i+1]/Vr[i]));}
static float height(float x,float z){float r=sqrtf(x*x+z*z),u=uAt(atan2f(x,-z)/RAD)-.5f,v=vAt(r)-.5f;int i=(int)floorf(u),j=(int)floorf(v);float f=u-i,g=v-j;if(j<0){j=0;g=0;}if(j>H-2){j=H-2;g=1;}int a=(i+W)%W,b=(i+1+W)%W;return mix(mix(Y[j*W+a],Y[j*W+b],f),mix(Y[(j+1)*W+a],Y[(j+1)*W+b],f),g);}
static inline unsigned h2(int x,int y){unsigned h=(unsigned)x*374761393u+(unsigned)y*668265263u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
static inline float rnd2(int x,int y){return (h2(x,y)&0xffffff)/16777216.f;}
static float noise(float x,float y){int X=(int)floorf(x),Z=(int)floorf(y);float a=x-X,b=y-Z,u=a*a*a*(a*(a*6-15)+10),v=b*b*b*(b*(b*6-15)+10);
  #define G(i,j) ({float t=(h2(X+i,Z+j)&1023)*(6.2831853f/1024);cosf(t)*(a-i)+sinf(t)*(b-j);})
  return 1.5f*mix(mix(G(0,0),G(1,0),u),mix(G(0,1),G(1,1),u),v);}
static float fbm(float x,float y,int o,float g){float a=1,s=0,t=0;for(int i=0;i<o;i++){s+=a*noise(x,y);t+=a;a*=g;float n=x*1.62f-y*1.21f+13.7f;y=x*1.21f+y*1.62f-7.1f;x=n;}return s/t;}
/* tree crowns seen from the air: round tops with dark between them. returns 0…1, and the slope of the crown */
static float crowns(float x,float z,float size,float*gx,float*gz){x/=size;z/=size;int X=(int)floorf(x),Z=(int)floorf(z);float b=9,bx=0,bz=0;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){float px=X+i+.15f+.7f*rnd2(X+i,Z+j),pz=Z+j+.15f+.7f*rnd2(X+i+71,Z+j-37),k=.55f+.85f*rnd2(X+i-13,Z+j+99)*rnd2(X+i-13,Z+j+99)+.15f*rnd2(X+i+5,Z+j+9),dx=(x-px)/k,dz=(z-pz)/k,d=dx*dx+dz*dz;if(d<b){b=d;bx=dx;bz=dz;}}b=sqrtf(b);*gx=bx;*gz=bz;return cl(1.05f-b*.95f,0,1);}
/* lines from the plan */
typedef struct{int kind,n;float w,p[16][2];}Line;static Line L[400];static int nl;typedef struct{float x,z,w,deep,turn,h;}Box;static Box B[300];static int nb;
static float along(const Line*l,float x,float z){float b=1e18f;for(int i=0;i<l->n-1;i++){float ax=l->p[i][0],az=l->p[i][1],dx=l->p[i+1][0]-ax,dz=l->p[i+1][1]-az,t=cl(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz+1e-6f),0,1),ex=ax+dx*t-x,ez=az+dz*t-z,d=ex*ex+ez*ez;if(d<b)b=d;}return sqrtf(b);}
static float sx,sy,sz;
static void set(float*a,float r,float g,float b){a[0]=r;a[1]=g;a[2]=b;}
static void toward(float*a,float r,float g,float b,float t){a[0]=mix(a[0],r,t);a[1]=mix(a[1],g,t);a[2]=mix(a[2],b,t);}
static void pixel(int i,int j,float*o){
  float az=azAt(i+.5f),r=rAt(j+.5f),A=az*RAD,ex=sinf(A),ez=-cosf(A),x=ex*r,z=ez*r,y=Y[j*W+i],up=y-SEA;
  int i0=(i+W-1)%W,i1=(i+1)%W,j0=j>0?j-1:0,j1=j<H-1?j+1:j;float da=azAt(i1+.5f)-azAt(i0+.5f);if(da<0)da+=360;float hr=(Y[j1*W+i]-Y[j0*W+i])/(rAt(j1+.5f)-rAt(j0+.5f)),ha=(Y[j*W+i1]-Y[j*W+i0])/(r*da*RAD);
  float gx=ex*hr+cosf(A)*ha,gz=ez*hr+sinf(A)*ha,slope=sqrtf(gx*gx+gz*gz);
  /* ---- shade of the mountains */
  float sun=1;for(float t=r*.004f+3,k=0;k<54&&t<5200;k++,t*=1.135f){float q=(y+sy*t+r*.0006f+.6f-height(x+sx*t,z+sz*t))/t;sun=fminf(sun,cl(q*22+.5f,0,1));if(sun<=0)break;}
  float sky=0;for(int d=0;d<10;d++){float a=(d+.5f*rnd2(i,j))*.6283f,m=0,c=cosf(a),s=sinf(a);for(float t=r*.006f+4;t<2600;t*=1.7f){float q=(height(x+c*t,z+s*t)-y)/t;if(q>m)m=q;}sky+=(1-m/sqrtf(1+m*m))*.1f;}
  /* ---- what grows here */
  float al[3],n1=fbm(x*.006f,z*.006f,4,.5f),n2=fbm(x*.03f+9,z*.03f,3,.5f),cx=0,cz=0,bump=0,tree=0;
  if(up<.6f){set(al,.05f,.06f,.055f);}
  else if(r>4300){/* across the water */
    set(al,.040f,.062f,.040f);float f=fbm(az*3.1f,r*.0016f,5,.55f),low=ss(60,8,up);toward(al,.105f,.110f,.060f,ss(.05f,.5f,f)*.7f);
    if(r<12200){float c=crowns(x,z,mix(26,60,ss(6000,11000,r)),&cx,&cz);al[0]*=.55f+.8f*c;al[1]*=.55f+.8f*c;al[2]*=.55f+.8f*c;tree=.5f;bump=.4f;
      if(az<-2.4f&&az>-18&&r<8700){float s=ss(5.4f,3.0f,up);toward(al,.62f,.42f,.335f,s*(.62f+.38f*ss(-.3f,.3f,noise(az*2.2f,r*.011f))));if(az>-9.4f){float hut=ss(.02f,.20f,noise(az*5.f,r*.011f)+.45f*noise(az*21.f,r*.05f)-.25f*ss(7600,8200,r))*ss(-9.4f,-8.4f,az);toward(al,.045f,.058f,.065f,s*hut*.95f);toward(al,.16f,.19f,.20f,s*ss(-7.5f,-5,az)*.6f);}}
      if(az>1.f&&r>10200)toward(al,.62f,.47f,.36f,ss(9,3,up)*ss(1.1f,2.2f,az));
      /* the village at the point */
      if(az>-3.5f&&az<5.6f&&r<10500){float q=rnd2((int)floorf(az*17),(int)floorf(up/7)),e=ss(4,9,up)*ss(62,30,up);if(q>.62f)toward(al,.70f,.62f,.55f,e*ss(-3.4f,-1.f,az)*(.35f+.65f*rnd2((int)floorf(az*17)+5,(int)floorf(up/7))));}
    }else{float bare=ss(.22f,.42f,fbm(az*1.7f+3,r*.0007f,4,.5f)+.42f*expf(-powf((az-4.1f)/1.3f,2))*ss(420,40,up));toward(al,.34f,.25f,.185f,bare*.85f);}
    (void)low;}
  else{
    /* golden reed on our own hill and wherever the slope lies open; low dark wood everywhere else */
    float mine=ss(560,240,r)*ss(-75,-20,y),inside=ss(-8,30,x+.18f*z)*ss(-330,-180,z)*ss(150,60,z),gold=cl(mine*(inside*1.25f+.42f*ss(-.1f,.35f,n1))+ss(.18f,.46f,n1+.25f*n2)*ss(20,90,up)*.42f*ss(4000,900,r),0,1);if(z>70&&r<900)gold*=ss(130,70,z)*.8f;
    float wx=x+n2*5+3*noise(x*.11f,z*.11f),wz=z+3*noise(x*.11f+7,z*.11f),size=mix(4.6f,7.5f,ss(250,1800,r)),c=crowns(wx,wz,size,&cx,&cz),dx2,dz2,c2=crowns(wx+40,wz-17,size*2.9f,&dx2,&dz2);cx=cx*.7f+dx2*.6f;cz=cz*.7f+dz2*.6f;bump=1;tree=1;
    set(al,.036f,.044f,.0225f);toward(al,.080f,.074f,.031f,ss(-.2f,.6f,n2)*.55f);toward(al,.105f,.072f,.037f,ss(.0f,.6f,fbm(x*.017f+31,z*.017f,4,.55f))*.5f);
    float shrub=ss(-.05f,.3f,fbm(x*.0052f-11,z*.0052f,4,.5f)),k=mix((.48f+.75f*c)*(.70f+.42f*c2),.86f+.2f*c,shrub);for(int q=0;q<3;q++)al[q]*=k;tree=mix(1,.62f,shrub);
    float grass=gold;if(grass>0){float t=.72f+.40f*n2+.42f*fbm(x*.33f,z*.33f,3,.6f);toward(al,.245f*t,.160f*t,.070f*t,grass);bump=1-grass;tree=1-grass;}
    /* the floor of the valley, then the town */
    float flat=ss(34,12,up)*ss(.22f,.06f,slope);if(flat>0){float f=fbm(x*.0065f+3,z*.0065f,4,.55f);float g[3]={.060f,.066f,.030f};if(f>.08f){g[0]=.120f;g[1]=.104f;g[2]=.054f;}float t=.36f+.5f*c;toward(al,g[0]*t,g[1]*t,g[2]*t,flat*.8f);tree*=1-.2f*flat;}
    float u=cl((az+17)/2,0,1)*cl((31-az)/6,0,1)*cl((r-1290-fmaxf(0,-az-1)*52)/90,0,1)*cl((3950-r)/200,0,1)*ss(60,22,up);
    if(u>0){float ca=cosf(-24*RAD),sa=sinf(-24*RAD),p=x*ca-z*sa,q=x*sa+z*ca;float P=p/92,Q=q/74;int I=(int)floorf(P),J=(int)floorf(Q);float fp=P-I,fq=Q-J,street=fmaxf(ss(.93f,.965f,fmaxf(fp,1-fp)),ss(.915f,.955f,fmaxf(fq,1-fq)));float park=rnd2(I,J);
      float g[3];if(park<.40f){float t=.22f+.7f*c;set(g,.050f*t,.058f*t,.028f*t);}else{int a=(int)floorf(fp*7),b=(int)floorf(fq*5);float v=rnd2(I*7+a,J*5+b);if(v<.42f){float t=.25f+.7f*c;set(g,.052f*t,.058f*t,.030f*t);}else{float t=.05f+.17f*v*v;set(g,t*1.02f,t*.94f,t*.84f);}}
      toward(g,.085f,.080f,.074f,street*.8f);toward(al,g[0],g[1],g[2],u);tree=mix(tree,.35f,u);
      for(int b=0;b<nb;b++){float dx=x-B[b].x,dz=z-B[b].z;/* long shadows towards us */float l=(-dx*sx-dz*sz)/sqrtf(sx*sx+sz*sz),a=fabsf(dx*sz-dz*sx)/sqrtf(sx*sx+sz*sz),len=B[b].h*1.43f;if(l>-B[b].w*.5f&&l<len&&a<B[b].w*.55f)sun*=.12f+.88f*ss(B[b].w*.42f,B[b].w*.55f,a);if(dx*dx+dz*dz<B[b].w*B[b].w*1.2f)sky*=.62f;}}
    if(up<5.5f&&r>1500)toward(al,.30f,.26f,.20f,ss(5.5f,2.f,up)*.7f);
    for(int l=0;l<nl;l++){/* the tracks are drawn as the picture has them: in degrees */float d=L[l].kind?along(L+l,x,z):r>560&&r<1120?along(L+l,az,atanf((y-1.7f)/r)/RAD):1e9f;if(d>L[l].w*4)continue;if(L[l].kind==0){float e=noise(x*.02f,z*.02f+l*3.f);toward(al,.165f,.128f,.080f,ss(L[l].w*1.35f,L[l].w*.25f,d+e*.022f)*cl(.62f+.6f*noise(x*.008f+l*9,z*.008f),0,1));toward(al,.012f,.016f,.012f,ss(.05f,.02f,fabsf(d-.09f))*.3f);if(d<L[l].w*1.6f)tree*=.3f;}
      else if(L[l].kind==1){sun*=1-.75f*ss(16,6,d);toward(al,.16f,.145f,.12f,ss(24,12,d)*.7f);}else{toward(al,.21f,.125f,.066f,ss(21,12,d+5*noise(x*.03f,z*.03f))*.75f);toward(al,.115f,.108f,.10f,ss(8.6f,7.2f,d));if(d<14)tree=0;}}
  }
  float b=.62f*tree*bump*(r>4300?.5f:1),us=(r>4300?.45f:.92f)*tree*ss(40,160,r),nx=-gx+cx*b-ex*us,nz=-gz+cz*b-ez*us,q=1/sqrtf(nx*nx+1+nz*nz),nl_=cl((nx*sx+sy+nz*sz)*q,0,1);/* leaves let some of it through when the light comes from behind */
  float through=(tree+.0f)*.10f*sun;float E=2.4f*(nl_*sun+through),S=sky*(.55f+.45f*q);
  o[0]=al[0]*(E*1.00f+S*.43f);o[1]=al[1]*(E*.86f+S*.51f);o[2]=al[2]*(E*.68f+S*.61f);}
static void*work(void*_){(void)_;for(;;){pthread_mutex_lock(&lock);int j=next_++;pthread_mutex_unlock(&lock);if(j>=H)return 0;for(int i=0;i<W;i++)pixel(i,j,img+3*((size_t)j*W+i));}}
int main(int c,char**v){char f[600];if(c<2)return 1;Y=malloc(4*(size_t)W*H);img=malloc(12*(size_t)W*H);snprintf(f,600,"%s/heights.raw",v[1]);FILE*q=fopen(f,"rb");if(!q||fread(Y,4,(size_t)W*H,q)!=(size_t)W*H)return 2;fclose(q);
  snprintf(f,600,"%s/lines.txt",v[1]);q=fopen(f,"r");int k,n;float w;while(q&&fscanf(q,"%d %f %d",&k,&w,&n)==3){float p[16][2];for(int i=0;i<n;i++)if(fscanf(q,"%f %f",&p[i][0],&p[i][1])!=2)return 3;if(k==3){B[nb++]=(Box){p[0][0],p[0][1],w,p[1][1],p[1][0],p[2][0]};}else{L[nl].kind=k;L[nl].n=n;L[nl].w=w;memcpy(L[nl].p,p,sizeof p);nl++;}}if(q)fclose(q);
  float a=-50*RAD,e=35*RAD;sx=sinf(a)*cosf(e);sy=sinf(e);sz=-cosf(a)*cosf(e);
  pthread_t t[4];for(int i=0;i<4;i++)pthread_create(t+i,0,work,0);for(int i=0;i<4;i++)pthread_join(t[i],0);
  snprintf(f,600,"%s/land.ppm",v[1]);q=fopen(f,"wb");fprintf(q,"P6\n%d %d\n255\n",W,H);unsigned char*o=malloc((size_t)W*H*3);for(size_t i=0;i<(size_t)W*H*3;i++){float x=cl(img[i],0,1);x=x<=.0031308f?12.92f*x:1.055f*powf(x,1/2.4f)-.055f;o[i]=(unsigned char)(x*255+.5f);}
  /* row 0 of a picture is its top; the farthest ring goes there */
  for(int j=H-1;j>=0;j--)fwrite(o+(size_t)j*W*3,3,W,q);fclose(q);fprintf(stderr,"%d lines, %d towers\n",nl,nb);return 0;}
