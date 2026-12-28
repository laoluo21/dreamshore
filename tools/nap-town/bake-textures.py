#!/usr/bin/env python3
"""午安镇 · 24 surfaces a county town was made of in 2002. numpy + Pillow only.
   python3 tools/nap-town/bake-textures.py [--sheet preview.png]
Every layer is 512 px, tiles in both directions, and is written twice:
albedo.webp (sRGB colour) and height.webp (grey, 0..1 of the layer's own relief)."""
import sys,os,json
import numpy as np
from PIL import Image
N=512;ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));OUT=os.path.join(ROOT,'public/assets/nap-town')
yy,xx=np.mgrid[0:N,0:N].astype(np.float64);U=(xx+.5)/N;V=(yy+.5)/N
FX=np.fft.fftfreq(N)[None,:]*N;FY=np.fft.fftfreq(N)[:,None]*N
def rng(s):return np.random.default_rng(s)
def noise(seed,beta=1.6,lo=1,hi=200,sx=1.,sy=1.):
    """periodic coloured noise, mean 0, unit deviation; sx/sy stretch it"""
    f=np.sqrt((FX*sx)**2+(FY*sy)**2);a=np.where((f>=lo)&(f<=hi),1/np.maximum(f,1e-6)**(beta/2+.5),0);a[0,0]=0
    n=np.fft.ifft2(np.fft.fft2(rng(seed).standard_normal((N,N)))*a).real
    return n/n.std()
def blur(a,s):
    g=np.exp(-2*(np.pi*s/N)**2*(FX**2+FY**2))
    return np.fft.ifft2(np.fft.fft2(a)*g).real if a.ndim==2 else np.stack([blur(a[...,i],s) for i in range(a.shape[2])],-1)
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):
    t=t[...,None] if np.ndim(a)==3 or (np.ndim(a)==1 and len(a)==3) or np.ndim(b)==3 or (np.ndim(b)==1 and len(np.shape(b))==1 and np.size(b)==3) else t
    return np.asarray(a)*(1-t)+np.asarray(b)*t
def srgb(h):
    c=np.array([int(h[i:i+2],16) for i in (1,3,5)])/255;return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def g3(v):return np.repeat(np.asarray(v)[...,None],3,-1)
def cells(nx,ny,offset=0.,seed=0):
    """brick layout: per-pixel tile ids, local coordinates and a stable random per tile"""
    r=np.floor(V*ny).astype(int);u=U*nx+offset*(r%2);c=np.floor(u).astype(int)%nx;R=rng(seed).random((ny,nx,6));return c,r,u-np.floor(u),V*ny-np.floor(V*ny),R[r,c]
def worley(n,seed,jit=.9):
    R=rng(seed).random((n,n,4));gx=np.floor(U*n).astype(int);gy=np.floor(V*n).astype(int);d1=np.full((N,N),9.);d2=d1.copy();best=np.zeros((N,N,2))
    for j in (-1,0,1):
        for i in (-1,0,1):
            q=R[(gy+j)%n,(gx+i)%n];px=gx+i+.5+(q[...,0]-.5)*jit;py=gy+j+.5+(q[...,1]-.5)*jit;d=np.hypot(U*n-px,V*n-py);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));best=np.where(m[...,None],q[...,2:],best);d1=np.where(m,d,d1)
    return d1,d2,best
def crack(seed,n=4,w=.012,warp=.09):
    a=noise(seed,2.2,1,40)*warp;b=noise(seed+1,2.2,1,40)*warp;R=rng(seed+2).random((n,n,2));u=(U+a)%1;v=(V+b)%1;gx=np.floor(u*n).astype(int);gy=np.floor(v*n).astype(int);d1=np.full((N,N),9.);d2=d1.copy()
    for j in (-1,0,1):
        for i in (-1,0,1):
            q=R[(gy+j)%n,(gx+i)%n];d=np.hypot(u*n-gx-i-q[...,0],v*n-gy-j-q[...,1]);d2=np.where(d<d1,d1,np.minimum(d2,d));d1=np.minimum(d1,d)
    return 1-ss(0,w*n,d2-d1)
def bevel(fx,fy,wx,wy,e):return ss(wx,wx+e[0],fx)*ss(wx,wx+e[0],1-fx)*ss(wy,wy+e[1],fy)*ss(wy,wy+e[1],1-fy)
L=[]
def layer(name,size,relief,col,h):
    h=np.asarray(h,float);h=(h-h.min())/max(1e-9,h.max()-h.min());L.append((name,size,relief,np.clip(col,0,1),h))
G=srgb
# 0 plain: anything smooth that only needs a colour
n=noise(1,1.2,3,220);layer('plain',1.,.0005,g3(.93+.018*n),n)
# 1 strip: the white tile every building of the nineties wore
c,r,fx,fy,R=cells(5,20,.5,11);b=bevel(fx,fy,.017,.068,(.02,.09));body=.90+.075*(R[...,0]-.5)*2*.55+.012*noise(12,1,4,200);col=g3(body);col[...,2]*=1-.05*R[...,1];col[...,0]*=1-.03*R[...,2]
gr=g3(.46+.07*noise(13,1.4,2,160));dirty=.90+.10*ss(.0,.5,fy);layer('strip',1.2,.0026,mix(gr,col*dirty[...,None],b),b*.72+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.17*b+.012*noise(14,1,10,220))
# 2 mosaic: 25 mm glass paste in three whites
c,r,fx,fy,R=cells(32,32,0,21);b=bevel(fx,fy,.055,.055,(.10,.10));t=np.where(R[...,0]<.52,.94,np.where(R[...,0]<.84,.83,.70))+.03*(R[...,1]-.5);col=g3(t);col[...,0]*=1-.05*R[...,2]
layer('mosaic',.8,.0018,mix(g3(.60+.05*noise(22,1.4,2,200)),col,b),b*.7+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.22*b+.02*noise(23,1,20,220))
# 3 square: 100 mm glazed kitchen tile
c,r,fx,fy,R=cells(8,8,0,31);b=bevel(fx,fy,.012,.012,(.035,.035));col=g3(.92+.03*(R[...,0]-.5)*2+.01*noise(32,1.6,2,60));col[...,2]*=1-.03*R[...,1]
layer('square',.8,.0024,mix(g3(.52+.10*noise(33,1.5,1,160)),col,b),b*.8+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.10*b+.02*noise(34,2,2,20))
# 4 plaster: limewash over cement, repainted, cracked
n=noise(41,2.2,1,90);f=noise(42,1.1,20,240);cr=crack(43,3,.0035,.10)*ss(-.2,.9,noise(44,2.4,1,12));sc=ss(1.0,1.5,noise(45,2.4,2,60));col=g3(.86+.030*n+.016*f)*np.array([1,.985,.95]);col=mix(col,np.array([.60,.565,.50]),sc*.55);col=mix(col,np.array([.30,.27,.24]),cr*.7);layer('plaster',2.6,.006,col,.5+.10*n+.05*f-.30*sc-.5*cr)
# 5 pebble: washed stone chips
d1,d2,R=worley(78,51);b=ss(.02,.22,d2-d1);k=R[...,0];col=mix(np.array([.62,.60,.55]),np.array([.80,.79,.76]),ss(.45,.6,k));col=mix(col,np.array([.27,.29,.28]),ss(.84,.86,k));col=mix(col,np.array([.46,.40,.33]),ss(.93,.94,k));col=col*(.86+.24*R[...,1])[...,None];layer('pebble',.62,.0042,mix(np.array([.44,.42,.38]),col,b),ss(.7,.05,d1)*.8+.2*R[...,1]*b)
# 6 brick
c,r,fx,fy,R=cells(4,16,.5,61);w=noise(62,1.8,4,60)*.012;b=bevel(np.clip(fx+w,0,1),np.clip(fy+w*3.6,0,1),.018,.075,(.03,.11));f=noise(63,1.1,8,240);t=R[...,0];col=mix(G('#8c4632'),G('#a65b3f'),t);col=mix(col,G('#6c3630'),ss(.86,.9,R[...,1]));col=col*(1+.13*f)[...,None];sal=ss(.7,1.9,noise(64,2.4,1,30));col=mix(col,np.array([.55,.50,.45]),sal*.30)
layer('brick',1.,.0075,mix(np.array([.40,.375,.335])*(1+.12*f)[...,None],col,b),b*.72+.045*f*b+.05*(t-.5)*b)
# 7 concrete
n=noise(71,2.1,1,80);f=noise(72,1.0,20,240);d1,d2,R=worley(26,73);pin=ss(.13,.05,d1)*(R[...,0]<.28);jl=np.maximum(ss(.004,.0012,np.abs(V-.5)),ss(.004,.0012,np.minimum(V,1-V)));col=g3(.50+.036*n+.026*f)*np.array([1,.985,.945]);col=col*(1-.45*pin-.22*jl)[...,None];layer('concrete',2.,.006,col,.5+.08*n+.06*f-.5*pin-.18*jl)
# 8 asphalt, bleached by ten summers
d1,d2,R=worley(100,81);st=ss(.50,.22,d1)*(R[...,0]<.62);n=noise(82,2.2,1,40);f=noise(83,.9,20,250);col=g3(.135+.016*n+.018*f);stone=mix(np.array([.21,.205,.195]),np.array([.36,.35,.33]),ss(.55,1.,R[...,1]));col=mix(col,stone,st*.62);layer('asphalt',2.2,.006,col,.34+st*.40+.07*f+.05*n)
# 9 paver: 250 mm square, nine raised pads, red against cream
c,r,fx,fy,R=cells(4,4,0,91);edge=bevel(fx,fy,.012,.012,(.018,.018));px=fx*3-np.floor(fx*3);py=fy*3-np.floor(fy*3);pad=bevel(px,py,.075,.075,(.07,.07));f=noise(92,1.2,6,240);n=noise(93,2.2,1,30);red=((c+r)%2)[...,None];col=mix(G('#a98d72')*1.02,G('#96543f'),red[...,0]);col=col*(1+.10*(R[...,0]-.5)*2)[...,None]*(1+.075*f)[...,None];wear=ss(-.2,1.3,n+.5*f);col=mix(col,np.array([.40,.365,.31]),wear*pad*.34);groove=np.array([.20,.175,.145]);h=edge*(.42+.58*pad);layer('paver',1.,.0085,mix(groove,col,np.clip(.25+.75*h,0,1)*edge),h+.05*f*pad)
# 10 terrazzo
d1,d2,R=worley(58,101);ch=ss(.44,.36,d1)*(R[...,0]<.88);e1,e2,R2=worley(150,102);ch2=ss(.42,.34,e1)*(R2[...,0]<.6);base=np.array([.60,.62,.52]);k=R[...,1][...,None];colr=np.where(k<.42,np.array([.80,.78,.72]),np.where(k<.68,np.array([.40,.45,.37]),np.where(k<.86,np.array([.42,.27,.21]),np.array([.13,.13,.12]))));col=mix(base*(1+.02*noise(103,2,1,30))[...,None],colr,ch);col=mix(col,np.where(R2[...,1][...,None]<.6,np.array([.76,.75,.69]),np.array([.25,.26,.23])),ch2*(1-ch)*.85);s=np.maximum(ss(.0045,.003,np.minimum(U,1-U)),ss(.0045,.003,np.minimum(V,1-V)));col=mix(col,np.array([.62,.52,.30]),s*.8);layer('terrazzo',1.2,.0008,col,.6+.1*ch-.3*s+.02*noise(104,1,30,220))
# 11 shutter: ten rolled slats
p=V*10-np.floor(V*10);prof=np.sqrt(np.clip(1-((p-.52)/.50)**2,0,1));gro=ss(.0,.07,p)*ss(1.0,.95,p);f=noise(111,1.4,2,220,1.,.10);n=noise(112,2.2,1,30);col=g3(.80+.030*f+.02*n)*(.60+.40*gro)[...,None]*(.93+.07*prof)[...,None];layer('shutter',.8,.011,col,prof*.82*gro+.18*gro)
# 12 corrugated sheet
s=.5+.5*np.sin(2*np.pi*U*10);f=noise(121,1.6,1,120,1,.25);layer('corrug',.76,.018,g3(.80+.035*f)*(.80+.20*s)[...,None],s)
# 13 wood: eight planks
c,r,fx,fy,R=cells(8,1,0,131);g=noise(132,1.7,2,250,.5,9.)+.5*noise(133,1.2,20,250,.7,12.);gap=ss(.0,.035,fx)*ss(1.,.965,fx);ring=.5+.5*np.sin((fx+.10*g+R[...,0]*7)*34);col=g3(.70+.075*g*.6+.06*(R[...,1]-.5)*2-.10*ring*.5);col=col*np.array([1,.93,.83]);col=col*(.30+.70*gap)[...,None];layer('wood',1.,.004,col,gap*.8+.06*g-.05*ring*gap)
# 14 cloth
w1=np.sin(2*np.pi*U*128);w2=np.sin(2*np.pi*V*128);wv=np.where((np.floor(U*128)+np.floor(V*128))%2>0,np.abs(w1),np.abs(w2));n=noise(141,2.4,1,12);layer('cloth',.42,.0012,g3(.86+.07*(wv-.6)+.022*n),wv*.6+.2*n*.3)
# 15 bark of the plane trees
a=noise(151,2.1,2,44,1.,1.7);b_=noise(152,2.1,2,50,1.,1.7);f=noise(153,1.,16,240);k1=ss(.10,.17,a);k2=ss(.85,.92,b_);col=mix(G('#cbc5a6'),G('#a3a688'),k1);col=mix(col,G('#857b67'),k2);col=mix(col,G('#e4dfbf'),ss(1.15,1.2,-a)*.9);col=col*(1+.055*f)[...,None];h=.35+.25*k1+.35*k2+.03*f;rim=np.abs(np.gradient(blur(h,1.),axis=0))+np.abs(np.gradient(blur(h,1.),axis=1));col=col*(1-np.clip(rim*5,0,.42))[...,None];layer('bark',1.4,.006,col,h)
# 16 dirt with last year's grass
n=noise(161,1.9,1,80);f=noise(162,.9,16,250);gx=ss(.55,1.5,noise(163,1.3,6,160,1.5,.5)+.5*n);col=mix(np.array([.30,.245,.175]),np.array([.40,.34,.25]),ss(-1,1.4,n))*(1+.13*f)[...,None];col=mix(col,np.array([.18,.235,.085])*(1+.3*f)[...,None],gx*.85);layer('dirt',2.,.02,col,.4+.14*n+.08*f+.2*gx)
# 17 bamboo mat
c,r,fx,fy,R=cells(1,34,0,171);p=np.sqrt(np.clip(1-((fy-.5)/.5)**2,0,1));nx=(U*2+R[...,0]*3)%1;node=ss(.012,.004,np.minimum(nx,1-nx));f=noise(172,1.4,2,250,8,.8);st=np.maximum.reduce([ss(.006,.003,np.abs(U-q)) for q in (.17,.5,.83)]);col=mix(G('#c79a55'),G('#ddb873'),R[...,1])*(1+.06*f)[...,None]*(.42+.58*p)[...,None];col=mix(col,G('#8a6230'),node*.5);col=mix(col,np.array([.62,.50,.34]),st*.7);layer('bamboo',.62,.004,col,p*.85+.15*node-.1*st)
# 18 granite
f=noise(181,.6,10,250);n=noise(182,1.6,6,120);d1,d2,R=worley(120,183);k=R[...,0];col=g3(.44+.05*f+.03*n)*np.array([1,.985,.96]);col=mix(col,np.array([.13,.13,.135]),ss(.45,.3,d1)*(k<.24));col=mix(col,np.array([.70,.68,.65]),ss(.45,.3,d1)*(k>.80));layer('granite',.9,.0022,col,.5+.12*f)
# 19 glazed roof tile
p=(U*5)%1;q=(V*4)%1;tube=np.sqrt(np.clip(1-((p-.5)/.30)**2,0,1));lip=q;col=mix(np.array([.30,.33,.30]),np.array([.93,.93,.90]),ss(.0,.2,tube+.35))*(.72+.28*ss(0,.10,q))[...,None]*(1+.05*noise(191,1.6,2,120))[...,None];layer('glazed',.9,.045,col,tube*.62+.30*lip)
# 20 rust breaking through paint
n=noise(201,2.0,1,120);f=noise(202,1.,20,250);k=ss(.95,1.15,n+.12*f);halo=ss(.35,1.05,n);col=g3(.86+.02*f);col=mix(col,np.array([.62,.42,.27]),halo*.42);col=mix(col,mix(G('#6d3a20'),G('#a35a2c'),ss(-1,1,f)),k);layer('rust',1.1,.0025,col,.6-.25*k+.10*f*k+.02*f)
# 21 pool
c,r,fx,fy,R=cells(16,16,0,211);b=bevel(fx,fy,.03,.03,(.06,.06));t=R[...,0];col=mix(G('#3f9ccb'),G('#6fc0dd'),t);col=mix(col,G('#2f86bd'),ss(.86,.88,R[...,1]));layer('pool',.8,.002,mix(np.array([.62,.72,.72]),col*(1+.02*noise(212,1.4,2,120))[...,None],b),b*.8+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.2*b)
# 22 cement floor, trowelled and walked on
n=noise(221,2.2,1,60);sw=noise(222,1.8,3,200,1.6,.6);f=noise(223,1,20,250);cr=crack(224,2,.0024,.13)*ss(-.6,.6,noise(225,2.4,1,8));col=g3(.42+.034*n+.022*sw+.014*f)*np.array([1,.98,.935]);col=mix(col,np.array([.17,.155,.135]),cr*.75);layer('cement',2.4,.004,col,.55+.05*n+.06*sw+.03*f-.5*cr)
# 23 floor: 600 mm polished tile
c,r,fx,fy,R=cells(2,2,0,231);b=bevel(fx,fy,.0032,.0032,(.004,.004));f=noise(232,.8,30,250);v=noise(233,2.,2,60);col=mix(np.array([.70,.655,.56]),np.array([.76,.72,.63]),R[...,0])*(1+.018*v+.022*f)[...,None];layer('floor',1.2,.0012,mix(np.array([.26,.235,.20]),col,b),b*.9+.01*f+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.12*b)
assert len(L)==24
def enc(c):return np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
def sheet(get,ch):
    out=np.zeros((4*N,6*N,ch))
    for i,l in enumerate(L):y,x=divmod(i,6);out[y*N:(y+1)*N,x*N:(x+1)*N]=get(l)
    return out
os.makedirs(OUT,exist_ok=True)
q=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
q(sheet(lambda l:enc(l[3]),3)).save(os.path.join(OUT,'albedo.webp'),quality=86,method=6)
q(sheet(lambda l:g3(l[4]),3)).save(os.path.join(OUT,'height.webp'),quality=88,method=6)
# macro grime: R blotches, G rain streaks, B speckle
m=lambda a:ss(-2.1,2.1,a)
mac=np.stack([m(noise(301,2.3,1,40)),m(noise(302,1.7,1,150,2.2,.16)),m(noise(303,1.1,6,200))],-1);q(mac).save(os.path.join(OUT,'macro.webp'),quality=88,method=6)
mean=[[round(float(v),3) for v in l[3].mean((0,1))] for l in L]
open(os.path.join(ROOT,'src/nap-surfaces.ts'),'w').write('// Generated by tools/nap-town/bake-textures.py. Do not edit by hand.\n/** name → [layer, metres per repeat, relief in metres, mean linear albedo] */\nexport const SURFACES={\n'+'\n'.join(f"  {l[0]}:[{i},{l[1]},{l[2]},{json.dumps(mean[i],separators=(',',':'))}]," for i,l in enumerate(L))+'\n} as const satisfies Record<string,readonly [number,number,number,readonly [number,number,number]]>;\nexport type SurfaceName=keyof typeof SURFACES;\n')
for f in ('albedo','height','macro'):print(f,os.path.getsize(os.path.join(OUT,f+'.webp'))//1024,'KB')
if '--sheet' in sys.argv:
    s=np.array([-.45,-.55,.70]);s/=np.linalg.norm(s);h_=np.array([s[0],s[1],s[2]+1]);h_/=np.linalg.norm(h_)
    def lit(l):
        k=l[2]/(l[1]/N);gx=(np.roll(l[4],-1,1)-np.roll(l[4],1,1))*.5*k;gy=(np.roll(l[4],-1,0)-np.roll(l[4],1,0))*.5*k;n=np.stack([-gx,-gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);d=np.clip(n@s,0,1);sp=np.clip(n@h_,0,1)**90*.35;return enc(np.clip(l[3]*(.35+1.0*d)[...,None]+sp[...,None],0,1))
    q(sheet(lit,3)).resize((1536*1,1024),Image.LANCZOS).save(sys.argv[sys.argv.index('--sheet')+1])
