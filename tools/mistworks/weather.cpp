// Offline density, light transport and turbulence for 雾城回响.
// c++ -std=c++17 -O3 -ffast-math weather.cpp -I/opt/homebrew/include -L/opt/homebrew/lib -lwebp -o /tmp/weather
// Run in public/assets/mistworks. No source photograph or video frame is used.
#include <webp/encode.h>
#include <cmath>
#include <cstdio>
#include <vector>
#include <thread>
#include <algorithm>
#include <atomic>
#include <cstdlib>
using namespace std;
using byte8=unsigned char;
using Bytes=vector<byte8>;
static unsigned mixbits(unsigned x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
static float clamp1(float x){return max(0.f,min(1.f,x));}
static float s(float x){x=clamp1(x);return x*x*(3-2*x);}
static float lerp(float x,float y,float a){return x+(y-x)*a;}
static int channel(float v){return int(clamp1(v)*255+.5f);}
static float tex[128*128*128];
static float noise(float x,float y,float z,int mask=127){
  int i=floorf(x),j=floorf(y),k=floorf(z);
  float a=s(x-i),b=s(y-j),c=s(z-k);
  int x1=(i+1)&mask,x0=i&mask,y1=((j+1)&mask)*128,y0=(j&mask)*128;
  auto plane=[&](int u){auto p=tex+((u&127)<<14);return lerp(lerp(p[y0+x0],p[y0+x1],a),lerp(p[y1+x0],p[y1+x1],a),b);};
  return lerp(plane(k),plane(k+1),c);
}
template<class Fn> void rows(int count,Fn fn){
  atomic<int> index(0);vector<thread> threads;
  for(int i=0;i<min(6u,max(1u,thread::hardware_concurrency()));i++)threads.emplace_back([&]{
    while(true){int y=index++;if(y>=count)return;fn(y);}
  });
  for(auto &t:threads)t.join();
}
static void save(const char *file,Bytes &pixels,int w,int h,bool exact=false){
  uint8_t* data=nullptr;
  auto n=exact?WebPEncodeLosslessRGBA(pixels.data(),w,h,w*4,&data):WebPEncodeRGBA(pixels.data(),w,h,w*4,93,&data);
  if(!n)abort();
  auto fp=fopen(file,"wb");if(!fp||fwrite(data,1,n,fp)!=n)abort();
  fclose(fp);WebPFree(data);printf("%s: %zu bytes\n",file,n);
}
// Two independent, exactly periodic fields. B and A are the signed slope, not the height.
static void turbulence(){
  const int N=512;
  Bytes pixels(N*N*4);
  auto field=[&](float x,float y,float z,float gain){
    float value=0,a=1;
    for(int d=4;d<=128;d*=2){value+=a*noise(x*d+z,y*d+13.7f,z+1.3f*d,d-1);a*=gain;}
    return value;
  };
  rows(N,[&](int j){for(int i=0;i<N;i++){
    float x=float(i)/N,y=float(j)/N;
    auto p=&pixels[(j*N+i)*4];const float h=1.f/N;
    p[0]=channel(.5f+.37f*field(x,y,4.38f,.53f));
    p[1]=channel(.5f+.35f*field(x,y,17.1f,.66f));
    p[2]=channel(.5f+2.0f*(field(x+h,y,29.4f,.69f)-field(x-h,y,29.4f,.69f)));
    p[3]=max(1,channel(.5f+2.0f*(field(x,y+h,29.4f,.69f)-field(x,y-h,29.4f,.69f))));
  }});
  save("flow.webp",pixels,N,N,true);
}
// March four different puffs. A separate sweep propagates skylight through the volume
// from the upper right, including a broad diffusion lobe for multiple scattering.
static void steam(){
  const int N=384,D=168,W=2*N;
  Bytes pixels(W*W*4);
  vector<float> density(N*N*D),column(N*D),illum(N*N*D);
  for(int k=0;k<4;k++){
    float r=k*19.31f+9.5f;
    rows(N,[&](int j){
      for(int i=0;i<N;i++){
        float x=(i+.5f)*2/N-1,y=1-(j+.5f)*2/N;
        for(int d=0;d<D;d++){
          float z=(d+.5f)*2/D-1;
          int loc=(j*N+i)*D+d;
          float l=x*x+y*y+z*z;
          if(l>1){density[loc]=0;continue;}
          float a=x*2.7f+r,b=y*2.7f+8.4f,c=z*2.7f+31;
          float wx=noise(a,b,c),wy=noise(a+18,b-15,c+2),wz=noise(a,b+19,c-5);
          float u=x+wx*.19f,v=y+wy*.19f,w=z+wz*.19f;
          float shape=.46f-u*u-v*v-w*w;
          float f=1,power=.24f;
          for(int e=0;e<6;e++){
            float t=noise((a+.43f*wy)*f,(b-.37f*wz)*f,(c+.46f*wx)*f);
            shape+=power*(.21f-fabsf(t));
            f*=2.03f;power*=.55f;
          }
          density[loc]=s((shape+.21f)*2.9f)*s((.99f-l)*6);
        }
      }
    });
    fill(column.begin(),column.end(),0);
    vector<float> next(N*D);
    for(int j=0;j<N;j++){
      for(int i=0;i<N;i++)for(int d=0;d<D;d++){
        int m=i*D+d,loc=j*N*D+m;
        auto prev=[&](int x,int z){return x>=0&&x<N&&z>=0&&z<D?column[x*D+z]:0.f;};
        float optical=.40f*prev(i,d)+.29f*prev(i+1,d)+.13f*prev(i+2,d+1)+.10f*prev(i,d+1)+.08f*prev(i-1,d);
        next[m]=optical+density[loc]*(6.f/N);
        illum[loc]=.56f+.26f*expf(-optical*1.7f)+.10f*expf(-optical*.34f);
      }
      swap(column,next);
    }
    rows(N,[&](int j){for(int i=0;i<N;i++){
      float t=1,l=0;
      for(int d=0;d<D;d++){
        int loc=(j*N+i)*D+d;
        float tr=expf(-density[loc]*(18.f/D));
        l+=t*(1-tr)*illum[loc];t*=tr;
      }
      auto p=&pixels[4*((j+N*(k/2))*W+i+N*(k%2))];
      p[0]=p[1]=p[2]=channel(l/(1-t+1e-6f));p[3]=channel(1-t);
    }});
  }
  save("steam.webp",pixels,W,W);
}
int main(){
  for(unsigned i=0;i<sizeof(tex)/sizeof(float);i++)tex[i]=(mixbits(i+3019u)/2147483648.f)-1;
  turbulence();steam();
}
