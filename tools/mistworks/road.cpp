// A 12 x 30 metre period of the bridge deck, in metres. R is the repair mix,
// G is aggregate lost in cracks, B is water depth, A is flaking lane paint.
// Build and run like weather.cpp. This is a surface atlas, not a captured frame.
#include <webp/encode.h>
#include <cmath>
#include <cstdint>
#include <algorithm>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
constexpr int W=768,H=1920;
constexpr float scale=64;
using uchar=unsigned char;
static mt19937 rng(65555);
float rnd(){return rng()/4294967296.f;}
float sat(float x){return min(1.f,max(0.f,x));}
float smooth(float a,float b,float x){x=sat((x-a)/(b-a));return x*x*(3-2*x);}
float mix(float a,float b,float x){return a+(b-a)*x;}
int byteValue(float x){return int(sat(x)*255+.5f);}
float noise(float x,float y,int seed){
  int i=floorf(x),j=floorf(y);
  auto at=[&](int u,int v){uint32_t a=u*17497u+v*475661u+seed*183401u;a^=a>>17;a*=0x7feb352du;a^=a>>15;a*=0x846ca68bu;a^=a>>16;return a/4294967296.f;};
  float fx=smooth(0,1,x-i),fy=smooth(0,1,y-j);
  return mix(mix(at(i,j),at(i+1,j),fx),mix(at(i,j+1),at(i+1,j+1),fx),fy);
}
float fbm(float x,float y,int seed,int octave){
  float n=0,weight=1,full=0;
  for(int i=0;i<octave;i++){
    n+=weight*noise(x,y,seed);full+=weight;weight*=.61f;
    float a=x*1.82f+y*.96f,b=y*1.82f-x*.96f;x=a;y=b;
  }
  return n/full;
}
int indexOf(int i,int j){return ((j%H+H)%H)*W+((i%W+W)%W);}
float cracks[W*H]={},mixes[W*H],sides[W*H],ponds[W*H];
void fissure(float x,float y,float dir,float width,float length,int forks){
  float t=0,root=dir;
  while(t<length){
    float dl=.01f+rnd()*.061f,u=dir+(rnd()-.5f)*1.5f;
    dir+=.33f*(root-dir)+.9f*(rnd()-.5f);
    float dx=cosf(u)*dl,dy=sinf(u)*dl;
    for(int k=0;k<5;k++){
      float a=x+dx*scale*k*.2f,b=y+dy*scale*k*.2f;
      float w=(.48f+rnd()*.78f)*width*mix(1,.35f,t/length);int n=(int)ceilf(w+.65f);
      for(int j=(int)b-n;j<=(int)b+n;j++)for(int i=(int)a-n;i<=(int)a+n;i++){
        float d=hypotf(a-i,b-j),f=smooth(w+.64f,w*.16f,d);
        int id=indexOf(i,j);cracks[id]=max(cracks[id],f*(.60f+.4f*rnd()));
      }
    }
    if(forks>0&&rnd()<dl*.78f)fissure(x,y,u+(rnd()>.5?1:-1)*(.39f+.8f*rnd()),width*.67f,(.25f+.37f*rnd())*length,forks-1);
    x+=dx*scale;y+=dy*scale;t+=dl;
  }
}
int main(){
  for(int i=0;i<W*H;i++)mixes[i]=.5f;
  // The patching crew used a cutter for most repairs, but a few still have torn edges.
  for(int k=0;k<108;k++){
    const float x=rnd()*W,y=rnd()*H,rx=scale*(.22f+1.20f*rnd()),ry=scale*(.14f+2.35f*rnd());
    const float angle=(rnd()-.5f)*.075f,variation=.045f+.12f*rnd();
    const float light=.09f+.82f*rnd(),wet=rnd()-.5f;
    for(int j=int(y-ry-19);j<=y+ry+19;j++)for(int i=int(x-rx-19);i<=x+rx+19;i++){
      float a=fabsf(i-x+(j-y)*angle)-rx,b=fabsf(j-y-(i-x)*angle)-ry;
      float w=fbm(i*.092f,j*.092f,15+k,4)-.5f;
      float f=max(a,b)+(w*variation*scale)+(rnd()-.5f)*1.25f;
      int m=indexOf(i,j);float edge=smooth(2.f,-.9f,f);
      if(f>4)continue;
      float ragged=abs(f);
      mixes[m]=mix(mixes[m],light,edge);ponds[m]=mix(ponds[m],wet,edge);
      sides[m]=max(sides[m]*(1-edge),smooth(3.f,.03f,ragged)*(.44f+.53f*rnd()));
    }
  }
  for(int i=0;i<173;i++){
    float orientation=i%3?1.57f:0;
    fissure(rnd()*W,rnd()*H,orientation+(rnd()-.5f)*1.24f,.37f+rnd()*1.17f,.09f+4.66f*powf(rnd(),2.2f),2);
  }
  vector<uchar> rgba(W*H*4);
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){
    int m=indexOf(x,y);
    float a=fbm(x*.008f,y*.013f,7,7),b=fbm(x*.045f,y*.088f,12,5),u=fbm(x*.13f,y*.16f,49,4);
    float low=fbm(x*.022f,y*.016f,719,3);
    float flake=u*.35f+b*.39f+a*.26f+.07f*(rnd()-.5f);
    float paint=smooth(.328f,.472f,flake);
    float worn=max(cracks[m],sides[m]*.82f);
    float patches=.5f+(mixes[m]-.5f)*.70f+(b-.5f)*.42f;
    float puddle=smooth(.34f,.65f,.66f*a+.34f*low+.22f*ponds[m]+.13f*(u-.5f)-worn*.21f);
    rgba[m*4]=byteValue(patches)&0xf8;rgba[m*4+1]=byteValue(worn)&0xf0;
    rgba[m*4+2]=byteValue(puddle)&0xf8;rgba[m*4+3]=15|(byteValue(paint)&0xf0);
  }
  uint8_t* data=nullptr;
  auto size=WebPEncodeLosslessRGBA(rgba.data(),W,H,W*4,&data);
  auto fp=fopen("repairs.webp","wb");if(!fp||!size||fwrite(data,1,size,fp)!=size)return 1;
  fclose(fp);WebPFree(data);printf("repairs.webp: %zu bytes\n",size);
}
