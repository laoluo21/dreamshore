#!/usr/bin/env python3
"""微光索道 · the sky at 19:44, painted from numbers.

    python3 tools/cableway/bake-sky.py [--sheet preview.png]

Writes public/assets/cableway/sky.webp: azimuth across (bent, so that the gap between the towers gets most of the width), square root of
elevation up, square root of a quarter of the radiance. The palette below was chosen by eye and
by measuring dusk photographs; the clouds are layered noise, nothing is copied from anywhere.
"""
import sys, os, numpy as np
from PIL import Image
W,H=2048,768;root=os.path.join(os.path.dirname(__file__),'../..')
rng=np.random.default_rng(1944)
BEND=.6;q0=((np.arange(W)+.5)/W-.5)*2;az=(np.sign(q0)*np.abs(q0)**(1/BEND)*180-26.5+180)%360-180   # degrees, positive to the right; the gap in the middle, and most of the paint spent on it
el=((H-1-np.arange(H)+.5)/H)**2*90
A,E=np.meshgrid(az,el)
def value(nx,ny,seed):
    """tileable in x, not in y"""
    r=np.random.default_rng(seed);g=r.random((ny+3,nx));return g
def noise(u,v,nx,ny,seed):
    g=value(nx,ny,seed);x=u*nx;y=np.clip(v,0,1)*ny;i=np.floor(x).astype(int);j=np.floor(y).astype(int);f=x-i;h=y-j;f=f*f*f*(f*(6*f-15)+10);h=h*h*h*(h*(6*h-15)+10)
    a=g[j,i%nx];b=g[j,(i+1)%nx];c=g[j+1,i%nx];d=g[j+1,(i+1)%nx];return (a*(1-f)+b*f)*(1-h)+(c*(1-f)+d*f)*h
def fbm(u,v,nx,ny,seed,o=5,gain=.52):
    s=np.zeros_like(u);a=1.;t=0.
    for k in range(o):s+=a*noise(u,v,nx*2**k,ny*2**k,seed+k*17);t+=a;a*=gain
    return s/t
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
# --- palette, what the picture should show (linear light)
ek=np.array([0,6,12,17,21,24,27,29,31,33.5,36,40,46,56,70,90.])
warm=np.array([(.185,.158,.155),(.240,.190,.170),(.370,.260,.190),(.600,.370,.225),(.818,.495,.248),(.955,.621,.285),(.921,.553,.258),(.792,.421,.214),(.718,.387,.223),(.627,.366,.245),(.498,.332,.252),(.347,.266,.237),(.266,.231,.228),(.210,.194,.210),(.166,.160,.184),(.140,.136,.162)])
cool=np.array([(.150,.142,.158),(.180,.166,.180),(.215,.190,.200),(.245,.212,.218),(.265,.226,.232),(.275,.235,.240),(.280,.240,.246),(.280,.242,.250),(.276,.240,.250),(.268,.236,.250),(.258,.230,.248),(.242,.219,.242),(.218,.202,.230),(.186,.177,.208),(.158,.153,.183),(.138,.135,.163)])
col=lambda t:np.stack([np.interp(E,ek,t[:,i]) for i in range(3)],-1)
d=(A+26.5+180)%360-180;near=np.exp(-(d/21.)**2)*.92+np.exp(-(d/52.)**2)*.20;near=np.clip(near,0,1)[...,None];away=S(70,180,np.abs(d))[...,None]
c=col(cool)*(1-away*np.array([.38,.33,.20]))*(1-near)+col(warm)*near
# --- clouds: a flat sheet seen from below, so they crowd together towards the horizon
U=(A+180)/360;h=1/np.maximum(np.sin(np.radians(E+3.5)),.06);k=h/16.;V=np.clip(k,0,1)
wx=fbm(U,V,9,6,11)-.5;wy=fbm(U,V,8,6,29)-.5
sheet=fbm((U+wx*.05)%1,np.clip(V+wy*.10,0,1),14,9,3,6)
# around the gap they lean: torn upwards to the right, the way a wet brush lifts off the paper
lean=E-.34*d*np.exp(-(d/46.)**2);qx=fbm(U,np.clip(lean/90+.1,0,1),40,22,131,4)-.5;qy=fbm(U,np.clip(lean/90+.1,0,1),34,24,157,4)-.5
mass=fbm((U+qx*.030)%1,np.clip(lean/90+.1+qy*.060,0,1),30,17,201,5,.50);torn=fbm((U+qx*.022)%1,np.clip(lean/90+.1+qy*.040,0,1),64,58,233,5,.58);fine=fbm((U+qx*.02)%1,np.clip(lean/90+.1+qy*.03,0,1),150,110,263,4,.55)
body=S(.46,.66,sheet*.62+mass*.40);glow=near*S(12,22,E)[...,None]*(1-S(34,46,E))[...,None]
c=c*(1-body[...,None]*(.15-.10*glow)*np.array([1.,.93,.80]))
# undersides that still see the sun burn; what hangs in front of them stays mauve
def blur(q,r):
    w=np.exp(-.5*(np.arange(-int(3*r)-1,int(3*r)+2)/r)**2);w/=w.sum();o=len(w)//2;t=sum(k*np.roll(q,i-o,1) for i,k in enumerate(w));g=np.pad(t,((o,o),(0,0)),'edge');return sum(k*g[i:i+q.shape[0]] for i,k in enumerate(w))
ridge=1-np.abs(torn*2-1)**1.25*1.75;burn=blur(S(.50,1.06,ridge*.78+fine*.18+(mass-.5)*.75)*S(16,22,E)*(1-S(29.5,37,E)),1.5);c=c+burn[...,None]*near*np.array([.085,.140,.062])
dark=blur(S(.48,.72,mass*.66+torn*.38)*S(19,25,E)*(1-S(44,58,E)),1.6);c=c*(1-dark[...,None]*near*np.array([.12,.20,.11]))
soft=S(.44,.66,(1-mass)*.6+fine*.4)*S(26,33,E)*(1-S(50,66,E));c=c+soft[...,None]*near*np.array([.050,.026,.012])
# low over the gap the sheet has come apart into wisps: bright, frayed, nearly level, with something duller in between
lw=E-.16*d*np.exp(-(d/50.)**2);q1=fbm(U,np.clip(lw/90+.1,0,1),70,40,331,4)-.5;q2=fbm(U,np.clip(lw/90+.1,0,1),90,60,347,4)-.5
wisp=fbm((U+q1*.020)%1,np.clip(lw/90+.1+q2*.022,0,1),46,74,359,5,.55);patch=fbm((U+q1*.03)%1,np.clip(lw/90+.1,0,1),34,34,373,4,.5);low=S(19.5,23.5,E)*(1-S(28.5,34,E))
lit=blur((S(.53,.68,wisp+(patch-.5)*.55)*.8+S(.60,.74,wisp)*.5)*low,1.1);c=c+(lit-.42*low)[...,None]*near*np.array([.064,.128,.074])
dull=blur(S(.50,.68,(1-wisp)*.7+(1-patch)*.35)*S(20,24,E)*(1-S(33,42,E)),1.5);c=c*(1-dull[...,None]*near*np.array([.12,.20,.15]))
pink=blur(S(.52,.72,torn*.6+fine*.4)*S(33,39,E)*(1-S(46,60,E)),1.6);c=c+pink[...,None]*near*np.array([.075,.030,.012])
c=np.clip(c,0,.975)
# --- what the film has to be given to show that (inverse of the curve in cable-stage.ts)
P,Q,R,T=2.35,.045,2.28,.62;K=.150
a=P-R*c;b=Q-T*c;x=(-b+np.sqrt(b*b+4*a*K*c))/(2*a)
lum=(x*np.array([.2126,.7152,.0722])).sum(-1,keepdims=True);x=np.minimum(x,3.6)
out=np.sqrt(np.clip(x/4,0,1));out=out+(rng.random(out.shape)-.5)/255*1.0
img=Image.fromarray((np.clip(out,0,1)*255).round().astype(np.uint8));dst=os.path.join(root,'public/assets/cableway');os.makedirs(dst,exist_ok=True)
img.save(os.path.join(dst,'sky.webp'),lossless=True,quality=90,method=6);print('sky',os.path.getsize(os.path.join(dst,'sky.webp'))//1024,'KB','max',x.max().round(2))
# the light baker wants plain light, not film: 256 x 64, elevation linear
small=np.stack([np.interp(np.linspace(0,1,1),[0,1],[0,1])]*1);ee=(np.arange(64)+.5)/64*90;jj=np.clip(H-1-(np.sqrt(ee/90)*H).astype(int),0,H-1);aa=((((np.arange(2048)+.5)/2048*360-180+26.5)/180+1)%2)-1;ii=np.clip(((.5+.5*np.sign(aa)*np.abs(aa)**BEND)*W).astype(int),0,W-1);b=c[jj][:,ii].reshape(64,256,8,3).mean(2).astype('<f4');open(os.path.join(os.path.dirname(__file__),'sky.f32'),'wb').write(b.tobytes())
if '--sheet' in sys.argv:
    s=np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055);Image.fromarray((np.clip(s,0,1)*255).astype(np.uint8)).save(sys.argv[sys.argv.index('--sheet')+1])
