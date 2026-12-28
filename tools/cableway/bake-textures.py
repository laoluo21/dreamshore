#!/usr/bin/env python3
"""微光索道 · 30 surfaces of a city that has been rained on for forty years. numpy + Pillow only.
   python3 tools/cableway/bake-textures.py [--sheet preview.png]
Every layer is 512 px, tiles in both directions, and is written twice:
albedo.webp (sRGB colour) and height.webp (grey, 0..1 of the layer's own relief)."""
import sys,os,json
import numpy as np
from PIL import Image
N=512;ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));OUT=os.path.join(ROOT,'public/assets/cableway')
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
def tone(col,k):return col*k[...,None]
def pits(n,seed,r=.13,share=.28,soft=.05):
    d1,d2,R=worley(n,seed);return ss(r,r-soft,d1)*(R[...,0]<share)
def runs(seed,lo=1,hi=120,thin=.10):
    """rain that has been running down the same way for thirty years"""
    return noise(seed,1.6,lo,hi,thin,2.0)
# 0 plain
n=noise(1,1.2,3,220);layer('plain',1.,.0004,g3(.93+.018*n),n)
# 1 stone: cast stone rubbed by sleeves and rain; the grain runs the way the water runs, dark where it never dries
n=noise(11,2.2,1,60);f=noise(12,1.0,24,250);st=noise(13,1.5,2,160,.35,2.6);gr=noise(130,1.15,5,250,.10,5.);wet=ss(.15,1.6,noise(131,1.8,1,70,.24,2.4)+.35*n);chip=ss(2.0,2.7,noise(14,1.5,9,110,.8,1.3));cr=crack(16,2,.0028,.10)*ss(-.1,.8,noise(17,2.4,1,8));lich=ss(.95,1.7,noise(18,2.0,3,90)+.25*f)
col=g3(.60+.060*n+.022*f+.050*st+.024*gr);col=mix(col,np.array([.46,.40,.31]),ss(.2,1.6,noise(19,2.3,1,20))*.45);col=mix(col,np.array([.78,.72,.60]),ss(.5,1.7,st+.3*n)*.34);col=mix(col,np.array([.40,.42,.30]),lich*.30);col=mix(col,col*np.array([.50,.45,.40]),wet*.66);col=tone(col,(1-.15*ss(.9,2.2,gr))*(1-.26*chip)*(1-.50*cr));col*=.565/col.mean()
layer('stone',1.5,.006,col,.55+.09*n+.04*f+.06*st+.035*gr-.30*chip-.55*cr)
# 2 paving: dark flags, worn into shallow dishes
c,r,fx,fy,R=cells(3,4,.5,21);w=noise(22,1.8,3,60)*.010;fx2=np.clip(fx+w,0,1);fy2=np.clip(fy+w*1.2,0,1);b=bevel(fx2,fy2,.013,.015,(.035,.040));f=noise(23,1.0,20,250);n=noise(24,2.2,1,50);dish=-((fx-.5)**2+(fy-.5)**2)*(.4+.6*R[...,2]);chip=pits(34,25,.20,.22,.08)
col=g3(.46+.05*n+.028*f)*(1+.16*(R[...,0]-.5)*2)[...,None];col=col*(1+.05*((R[...,1]-.5)*2)[...,None]*np.stack([np.ones((N,N)),np.zeros((N,N)),-np.ones((N,N))],-1));col=mix(np.array([.13,.115,.095])*(1+.3*f)[...,None],col,b);col=tone(col,1-.22*chip)
layer('paving',1.8,.011,col,b*.62+.10*dish*b+.030*f*b+.045*n*b-.14*chip+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.30*b)
# 3 concrete with the marks of its boards
n=noise(31,2.2,1,70);f=noise(32,1.,20,250);br=runs(33);p=pits(30,34,.13,.30);bd=np.abs(((U*8)%1)-.5)*2;jl=ss(.965,.998,bd);R1=rng(35).random(8)[np.floor(U*8).astype(int)%8];col=g3(.52+.045*n+.024*f+.045*(R1-.5));col=mix(col,np.array([.30,.27,.225]),ss(.3,2.0,br)*.50);col=mix(col,np.array([.66,.64,.59]),ss(.9,2.0,-br)*.30);col=tone(col,1-.40*p-.20*jl);layer('concrete',2.4,.006,col,.5+.06*n+.05*f-.45*p-.22*jl+.06*(R1-.5))
# 4 plaster: three coats of paint, each with its own way of leaving
n=noise(41,2.2,1,90);f=noise(42,1.1,20,240);cr=crack(43,3,.0032,.10)*ss(-.3,.8,noise(44,2.4,1,12));a=noise(45,2.2,2,80);pe=ss(.78,.90,a);pe2=ss(1.35,1.45,a+.1*f);rim=ss(.60,.78,a)*(1-pe);br=runs(46)
col=g3(.80+.030*n+.016*f);col=tone(col,1+.06*rim);col=mix(col,np.array([.62,.60,.54])*(1+.05*f)[...,None],pe);col=mix(col,np.array([.42,.385,.33])*(1+.10*f)[...,None],pe2);col=mix(col,np.array([.42,.36,.28]),ss(.6,2.1,br)*.42);col=mix(col,np.array([.22,.20,.17]),cr*.7);layer('plaster',2.8,.005,col,.6+.06*n+.05*f-.22*pe-.16*pe2-.4*cr+.05*rim)
# 5 mosaic: glass paste, a third of it gone grey, some of it gone
c,r,fx,fy,R=cells(32,32,0,51);b=bevel(fx,fy,.055,.055,(.10,.10));t=np.where(R[...,0]<.5,.80,np.where(R[...,0]<.82,.70,.58))+.04*(R[...,1]-.5);gone=ss(1.55,1.6,noise(52,1.9,2,60))[(np.floor(V*32)*16+8).astype(int)%N,(np.floor(U*32)*16+8).astype(int)%N];br=runs(53);col=g3(t);col[...,0]*=1-.05*R[...,2]
col=mix(g3(.45+.05*noise(54,1.4,2,200)),col,b*(1-gone));col=mix(col,np.array([.35,.30,.24]),ss(.2,2.0,br)*.45);layer('mosaic',.8,.0018,col,b*.7*(1-gone)+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.24*b+.02*noise(55,1,20,220))
# 6 strip: long glazed tile
c,r,fx,fy,R=cells(5,20,.5,61);b=bevel(fx,fy,.018,.070,(.02,.09));br=runs(62);col=g3(.76+.085*(R[...,0]-.5)*2*.6+.014*noise(63,1,4,200));col[...,2]*=1-.05*R[...,1];col=mix(g3(.36+.06*noise(64,1.4,2,160)),col,b);col=mix(col,np.array([.36,.31,.25]),ss(.1,2.0,br)*.42);layer('strip',1.2,.0026,col,b*.72+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.17*b)
# 7 brick, smoked
c,r,fx,fy,R=cells(4,16,.5,71);w=noise(72,1.8,4,60)*.014;b=bevel(np.clip(fx+w,0,1),np.clip(fy+w*3.6,0,1),.018,.075,(.03,.11));f=noise(73,1.1,8,240);t=R[...,0];col=mix(G('#7a4638'),G('#95604c'),t);col=mix(col,G('#5a3d38'),ss(.72,.8,R[...,1]));col=tone(col,1+.14*f);sal=ss(.6,1.9,noise(74,2.4,1,30));col=mix(col,np.array([.48,.44,.40]),sal*.28);col=mix(np.array([.30,.28,.25])*(1+.12*f)[...,None],col,b);col=mix(col,np.array([.12,.10,.09]),ss(.2,2.2,runs(75))*.45)
layer('brick',1.,.0075,col,b*.72+.05*f*b+.06*(t-.5)*b)
# 8 board: the underside of somebody's floor; every leak has left a ring
n=noise(81,2.3,1,40);f=noise(82,1.1,16,240);g=noise(83,1.6,2,200,.4,5.);seam=np.maximum(ss(.0042,.0016,np.minimum(U,1-U)),ss(.0042,.0016,np.minimum(V,1-V)));seam=np.maximum(seam,ss(.0036,.0014,np.abs(V-.5)));q=noise(84,2.5,1,14);ring=np.exp(-((q-.75)/.07)**2)+.7*np.exp(-((q-1.35)/.06)**2);wet=ss(.70,.95,q)
col=tone(np.array([.62,.55,.42])*np.ones((N,N,1)),1+.06*n+.035*f+.05*g);col=mix(col,np.array([.36,.27,.165]),np.clip(ring,0,1)*.62);col=mix(col,np.array([.46,.39,.28]),wet*.55);col=mix(col,np.array([.20,.215,.13]),ss(1.4,2.2,q+.2*f)*.5);col=tone(col,1-.55*seam);layer('board',2.4,.004,col,.6+.04*n+.035*f+.03*g-.5*seam+.05*wet)
# 9 steel: rolled sections under four coats of red lead and one of grey
n=noise(91,2.1,1,100);f=noise(92,1.,20,250);k=ss(.55,.75,n+.15*f);br=runs(93);col=g3(.40+.03*f);col=mix(col,mix(G('#4c2f22'),G('#7e4a2c'),ss(-1,1.2,f+.6*n)),k);col=mix(col,np.array([.30,.155,.075]),ss(.5,1.9,br)*.55);col=mix(col,np.array([.10,.09,.085]),ss(.7,2.,noise(94,2.2,1,30))*.45);layer('steel',1.2,.003,col,.6-.22*k+.09*f*k+.03*f)
# 10 rust: paint of any colour, with rust coming through
n=noise(101,2.0,1,120);f=noise(102,1.,20,250);k=ss(1.0,1.18,n+.12*f);halo=ss(.30,1.1,n);br=runs(103);col=g3(.80+.022*f);col=mix(col,np.array([.52,.36,.24]),halo*.42);col=mix(col,np.array([.42,.25,.14]),ss(.7,2.,br)*.5);col=mix(col,mix(G('#5d3420'),G('#8f5230'),ss(-1,1,f)),k);layer('rust',1.3,.0024,col,.6-.25*k+.10*f*k+.02*f)
# 11 corrugated sheet
s=.5+.5*np.sin(2*np.pi*U*10);f=noise(111,1.6,1,120,1,.25);n=noise(112,2.1,1,60);br=runs(113);k=ss(.8,1.2,n+.35*br);col=g3(.70+.04*f)*(.74+.26*s)[...,None];col=mix(col,mix(G('#59372a'),G('#8d5a3c'),ss(-1,1,f))*(.8+.2*s)[...,None],k*.85);col=mix(col,np.array([.36,.25,.17]),ss(.3,1.8,br)*.35);layer('corrug',.76,.018,col,s)
# 12 shutter
p=V*10-np.floor(V*10);prof=np.sqrt(np.clip(1-((p-.52)/.50)**2,0,1));gro=ss(.0,.07,p)*ss(1.0,.95,p);f=noise(121,1.4,2,220,1.,.10);n=noise(122,2.2,1,30);col=g3(.70+.035*f+.03*n)*(.52+.48*gro)[...,None]*(.93+.07*prof)[...,None];col=mix(col,np.array([.36,.25,.18]),ss(.9,2.,runs(123))*.5);layer('shutter',.8,.011,col,prof*.82*gro+.18*gro)
# 13 wood that has been outside
c,r,fx,fy,R=cells(7,1,0,131);g=noise(132,1.7,2,250,.5,9.)+.5*noise(133,1.2,20,250,.7,12.);gap=ss(.0,.04,fx)*ss(1.,.96,fx);ring=.5+.5*np.sin((fx+.12*g+R[...,0]*7)*30);col=g3(.50+.07*g*.6+.09*(R[...,1]-.5)*2-.10*ring*.5);col=col*np.array([1,.95,.87]);col=tone(col,.22+.78*gap);layer('wood',1.05,.005,col,gap*.8+.07*g-.06*ring*gap)
# 14 cloth
w1=np.sin(2*np.pi*U*128);w2=np.sin(2*np.pi*V*128);wv=np.where((np.floor(U*128)+np.floor(V*128))%2>0,np.abs(w1),np.abs(w2));n=noise(141,2.4,1,12);layer('cloth',.42,.0012,g3(.84+.08*(wv-.6)+.03*n),wv*.6+.2*n*.3)
# 15 tarp: woven plastic, creased where it was folded
w1=np.abs(np.sin(np.pi*U*96));w2=np.abs(np.sin(np.pi*V*96));wv=np.where((np.floor(U*96)+np.floor(V*96))%2>0,w1,w2);cz=np.abs(noise(151,2.3,1,30));fold=ss(.10,.0,cz);n=noise(152,2.2,1,40);col=g3(.72+.05*(wv-.6)+.04*n);col=mix(col,np.array([.90,.89,.86]),fold*.35);col=mix(col,np.array([.34,.31,.26]),ss(.4,1.9,runs(153))*.45);layer('tarp',.9,.004,col,wv*.05+.16*n+.5*fold)
# 16 cement floor
n=noise(161,2.2,1,60);sw=noise(162,1.8,3,200,1.6,.6);f=noise(163,1,20,250);cr=crack(164,2,.0024,.13)*ss(-.6,.6,noise(165,2.4,1,8));col=g3(.40+.045*n+.026*sw+.016*f)*np.array([1,.98,.935]);col=mix(col,np.array([.13,.115,.10]),cr*.8);layer('cement',2.4,.004,col,.55+.07*n+.06*sw+.03*f-.5*cr)
# 17 checker plate
u=(U*16)%1;v=(V*16)%1;ce=(np.floor(U*16)+np.floor(V*16))%2;a=np.where(ce>0,u+v-1,u-v);l=np.where(ce>0,u-v,u+v-1);bar=ss(.115,.055,np.abs(a))*ss(.62,.50,np.abs(l));n=noise(171,2.1,1,60);f=noise(172,1,20,250);col=g3(.36+.03*f+.03*n);col=mix(col,np.array([.60,.58,.54]),bar*.55);col=mix(col,np.array([.30,.18,.10]),ss(.5,1.6,n)*(1-bar)*.5);layer('checker',.9,.0045,col,bar+.05*f)
# 18 terrazzo
d1,d2,R=worley(58,181);ch=ss(.44,.36,d1)*(R[...,0]<.88);base=np.array([.46,.47,.40]);k=R[...,1][...,None];colr=np.where(k<.42,np.array([.62,.60,.55]),np.where(k<.68,np.array([.32,.36,.30]),np.where(k<.86,np.array([.36,.24,.19]),np.array([.11,.11,.10]))));col=mix(base*(1+.03*noise(183,2,1,30))[...,None],colr,ch);col=mix(col,np.array([.20,.175,.145]),ss(.3,2.,noise(184,2.3,1,20))*.4);layer('terrazzo',1.2,.0008,col,.6+.1*ch+.03*noise(185,1,30,220))
# 19 square: white wall tile, some cracked, all with brown joints
c,r,fx,fy,R=cells(8,8,0,191);b=bevel(fx,fy,.014,.014,(.035,.035));col=g3(.80+.05*(R[...,0]-.5)*2+.012*noise(192,1.6,2,60));col[...,2]*=1-.06*R[...,1];col=mix(np.array([.30,.255,.20])*(1+.2*noise(193,1.5,1,160))[...,None],col,b);cr=crack(194,2,.0018,.06)*(R[...,5]<.16);col=tone(col,1-.5*cr);col=mix(col,np.array([.42,.36,.27]),ss(.4,2.,runs(195))*.42);layer('square',.8,.0024,col,b*.8+((fx-.5)*(R[...,3]-.5)+(fy-.5)*(R[...,4]-.5))*.10*b-.3*cr)
# 20 litter: wet leaves trodden into grit
h=np.zeros((N,N));col=tone(np.array([.16,.135,.10])*np.ones((N,N,1)),1+.25*noise(201,1.1,6,240));RR=rng(202)
for i in range(330):
    cx,cy=RR.random(2)*N;a=RR.random()*6.283;l=RR.uniform(9,25);w_=l*RR.uniform(.32,.55);dx=(xx-cx+N/2)%N-N/2;dy=(yy-cy+N/2)%N-N/2;u=(dx*np.cos(a)+dy*np.sin(a))/l;v=(-dx*np.sin(a)+dy*np.cos(a))/w_;e=1-np.abs(u)**1.7-np.abs(v)/np.maximum(.05,1-.35*u);m_=ss(0,.12,e);vein=ss(.09,.02,np.abs(v))*.5+ss(.12,.0,np.abs(((u*5+np.abs(v)*1.3)%1)-.5))*.18;t=RR.random();cc=mix(np.array([.36,.21,.075]),np.array([.50,.36,.13]),np.array(t)) if t<.75 else np.array([.20,.12,.06]);cc=np.array(cc)*RR.uniform(.55,1.15);hh=.2+i/330*.5+.25*(1-v*v)*np.clip(e,0,1)+.12*u;k=m_*(hh>h-.02);h=h*(1-k)+hh*k;col=col*(1-k)[...,None]+cc*(1-.25*vein)[...,None]*k[...,None]
layer('litter',.72,.012,col,h)
# 21 paper: advertisements pasted over advertisements
col=tone(np.array([.52,.49,.43])*np.ones((N,N,1)),1+.05*noise(211,2,1,60));h=np.zeros((N,N));RR=rng(212)
for i in range(64):
    w_,l=RR.uniform(26,90),RR.uniform(26,110);cx,cy=RR.random(2)*N;a=RR.normal()*.06;dx=(xx-cx+N/2)%N-N/2;dy=(yy-cy+N/2)%N-N/2;u=dx*np.cos(a)+dy*np.sin(a);v=-dx*np.sin(a)+dy*np.cos(a);tn=noise(300+i%9,1.8,3,120);e=np.minimum(w_-np.abs(u),l-np.abs(v))+np.minimum(0,tn+.6)*14;k=ss(0,1.2,e)*.94;t=RR.random();cc=np.array([.74,.71,.62]) if t<.55 else np.array([.66,.55,.30]) if t<.70 else np.array([.55,.22,.17]) if t<.80 else np.array([.38,.46,.52]) if t<.9 else np.array([.60,.62,.60]);cc=cc*RR.uniform(.62,1.02);ink=(np.floor(v/5.5)%2==0)*(rng(500+i).random((40,60))[(np.floor(v/5.5).astype(int))%40,(np.floor(u/3.).astype(int))%60]<.62)*(np.abs(u)<w_*.82)*(np.abs(v)<l*.84);head_=(v<-l*.52)*(v>-l*.82)*(np.abs(u)<w_*.7);cc2=cc[None,None]*(1-.55*ink-.0*head_)[...,None];cc2=mix(cc2,np.array([.42,.10,.08]) if t<.5 else np.array([.12,.12,.13]),head_*.75);col=col*(1-k)[...,None]+cc2*k[...,None];h=h*(1-k)+(.1+i/64*.8)*k
col=mix(col,np.array([.30,.26,.20]),ss(.1,2.,runs(213))*.5);layer('paper',1.5,.0016,col,h)
# 22 rope: laid steel
u=(U*3+V*8)%1;s=np.sqrt(np.clip(1-((u-.5)/.5)**2,0,1));w_=(U*21+V*34)%1;layer('rope',.24,.006,g3(.10+.30*s+.05*np.abs(w_-.5)),s+.12*np.abs(w_-.5))
# 23 felt: a flat roof, tarred over and over
n=noise(231,2.2,1,50);f=noise(232,.9,20,250);d=np.abs(((V*2)%1)-.5)*2;lap=ss(.93,.97,d);cr=crack(233,4,.004,.09)*.7;col=g3(.17+.02*f+.022*n);col=mix(col,np.array([.36,.34,.30]),ss(.7,1.9,noise(234,2.3,1,26))*.5);col=tone(col,1-.3*lap);layer('felt',2.4,.006,col,.4+.05*f+.08*n+.35*lap-.3*cr)
# 24 pebble: washed stone chips
d1,d2,R=worley(74,241);b=ss(.02,.22,d2-d1);k=R[...,0];col=mix(np.array([.46,.44,.39]),np.array([.62,.60,.56]),ss(.45,.6,k));col=mix(col,np.array([.20,.21,.20]),ss(.84,.86,k));col=mix(col,np.array([.36,.30,.24]),ss(.93,.94,k));col=tone(col,.86+.24*R[...,1]);col=mix(np.array([.32,.30,.265]),col,b);col=mix(col,np.array([.20,.175,.14]),ss(.2,2.,runs(242))*.5);layer('pebble',.62,.0042,col,ss(.7,.05,d1)*.8+.2*R[...,1]*b)
# 25 ribbed: rubber matting, or a slatted seat, or a radiator
s=np.sqrt(np.clip(1-(((U*24)%1-.5)/.42)**2,0,1));f=noise(251,1.2,8,250);layer('ribbed',.72,.005,g3(.42+.03*f+.18*s),s)
# 26 net: green gauze on bamboo
s=np.maximum(np.abs(np.sin(np.pi*U*64)),np.abs(np.sin(np.pi*V*64)));n=noise(261,2.2,1,40);layer('net',1.2,.002,g3(.60+.12*(s-.6)+.05*n),s*.5+.3*n)
# 27 granite kerb
f=noise(271,.6,10,250);n=noise(272,1.6,6,120);d1,d2,R=worley(120,273);k=R[...,0];col=g3(.36+.05*f+.03*n)*np.array([1,.985,.96]);col=mix(col,np.array([.10,.10,.105]),ss(.45,.3,d1)*(k<.24));col=mix(col,np.array([.58,.56,.53]),ss(.45,.3,d1)*(k>.80));layer('granite',.9,.0022,col,.5+.12*f)
# 28 mud and river wall
n=noise(281,2.2,1,70);f=noise(282,1.,16,250);c,r,fx,fy,R=cells(4,7,.5,283);w=noise(284,1.8,2,60)*.03;b=bevel(np.clip(fx+w,0,1),np.clip(fy+w*1.4,0,1),.02,.03,(.10,.14));col=g3(.30+.03*n+.03*f)*(1+.25*(R[...,0]-.5)*2)[...,None]*np.array([1,.96,.86]);col=mix(np.array([.08,.075,.06])*np.ones((N,N,1)),col,b);col=mix(col,np.array([.16,.19,.09]),ss(.2,1.8,noise(285,2.,2,90))*.45);layer('rubble',2.6,.03,col,b*.8+.08*f*b+.10*n)
# 29 ply: varnished, delaminating
g=noise(291,1.7,2,250,.45,7.);n=noise(292,2.2,1,40);col=tone(np.array([.60,.42,.24])*np.ones((N,N,1)),1+.10*g+.05*n);col=mix(col,np.array([.30,.19,.10]),ss(.8,2.,noise(293,2.2,1,40))*.5);layer('ply',1.2,.0012,col,.5+.08*g)
assert len(L)==30
COLS=6;ROWS=5
def enc(c):return np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,None)**(1/2.4)-.055)
def sheet(get,ch):
    out=np.zeros((ROWS*N,COLS*N,ch))
    for i,l in enumerate(L):y,x=divmod(i,COLS);out[y*N:(y+1)*N,x*N:(x+1)*N]=get(l)
    return out
os.makedirs(OUT,exist_ok=True)
q=lambda a:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8))
q(sheet(lambda l:enc(l[3]),3)).save(os.path.join(OUT,'albedo.webp'),quality=84,method=6)
q(sheet(lambda l:g3(l[4]),3)).save(os.path.join(OUT,'height.webp'),quality=86,method=6)
# macro grime: R blotches, G rain streaks, B speckle
m=lambda a:ss(-2.1,2.1,a)
mac=np.stack([m(noise(301,2.3,1,40)),m(noise(302,1.7,1,150,2.2,.16)),m(noise(303,1.1,6,200))],-1);q(mac).save(os.path.join(OUT,'macro.webp'),quality=88,method=6)
mean=[[round(float(v),3) for v in l[3].mean((0,1))] for l in L]
open(os.path.join(ROOT,'src/cable-surfaces.ts'),'w').write('// Generated by tools/cableway/bake-textures.py. Do not edit by hand.\n/** name → [layer, metres per repeat, relief in metres, mean linear albedo] */\nexport const SURFACES={\n'+'\n'.join(f"  {l[0]}:[{i},{l[1]},{l[2]},{json.dumps(mean[i],separators=(',',':'))}]," for i,l in enumerate(L))+'\n} as const satisfies Record<string,readonly [number,number,number,readonly [number,number,number]]>;\nexport type SurfaceName=keyof typeof SURFACES;\nexport const SHEET=['+f'{COLS},{ROWS}'+'] as const;\n')
for f in ('albedo','height','macro'):print(f,os.path.getsize(os.path.join(OUT,f+'.webp'))//1024,'KB')
if '--sheet' in sys.argv:
    s=np.array([-.45,-.55,.70]);s/=np.linalg.norm(s);h_=np.array([s[0],s[1],s[2]+1]);h_/=np.linalg.norm(h_)
    def lit(l):
        k=l[2]/(l[1]/N);gx=(np.roll(l[4],-1,1)-np.roll(l[4],1,1))*.5*k;gy=(np.roll(l[4],-1,0)-np.roll(l[4],1,0))*.5*k;n=np.stack([-gx,-gy,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);d=np.clip(n@s,0,1);sp=np.clip(n@h_,0,1)**90*.25;return enc(np.clip(l[3]*(.35+1.0*d)[...,None]+sp[...,None],0,1))
    q(sheet(lit,3)).resize((1800,1500),Image.LANCZOS).save(sys.argv[sys.argv.index('--sheet')+1])
