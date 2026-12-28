#!/usr/bin/env python3
"""python3 tools/skylight-pool/pack-light.py folder [out.f32 …] → public/assets/skylight-pool/light.webp and air.webp
light.webp, upper part: colour of the light (its strongest channel is 1); lower part: log2 of that channel in 12 bits, high byte in red, rest in green.
air.webp: six directions × levels of the room, square roots."""
import sys,os,json
import numpy as np
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));D=sys.argv[1];meta=json.load(open(os.path.join(D,'room.json')));where=np.fromfile(os.path.join(D,'where.bin'),np.uint32)
W,H=meta['atlas'],(meta['height']+3)//4*4;q=meta['probes'];n=len(where);np_=q['nx']*q['ny']*q['nz']
files=sys.argv[2:] or [os.path.join(D,'out.f32')];raw=sum(np.fromfile(f,np.float32) for f in files);t=raw[:n*4].reshape(-1,4);pro=raw[n*4:].reshape(q['nz'],q['ny'],q['nx'],6,3)
E=np.zeros((H*W,3),np.float32);ok=np.zeros(H*W,bool);E[where]=t[:,:3];ok[where]=t[:,3]<.22;E=E.reshape(H,W,3);ok=ok.reshape(H,W);buried=int((~ok.reshape(-1)[where]).sum())
def fill(e,k,rounds=64):
    e=e*k[...,None];k=k.copy()
    for _ in range(rounds):
        if k.all() or not k.any():break
        P=np.pad(e,((1,1),(1,1),(0,0)));Q=np.pad(k.astype(np.float32),1);s=np.zeros_like(e);w=np.zeros(k.shape,np.float32)
        for y,x,g in ((0,1,1),(2,1,1),(1,0,1),(1,2,1),(0,0,.5),(0,2,.5),(2,0,.5),(2,2,.5)):s+=P[y:y+e.shape[0],x:x+e.shape[1]]*g*Q[y:y+k.shape[0],x:x+k.shape[1],None];w+=Q[y:y+k.shape[0],x:x+k.shape[1]]*g
        new=(~k)&(w>0);e[new]=s[new]/w[new][:,None];k|=new
    return e
def calm(e,k,steps=(1,2,4),sig=(.30,.16,.09)):
    for d,sg in zip(steps,sig):
        l=np.log2(np.maximum(e.max(-1),1e-4));h,w=k.shape;s=np.zeros_like(e);ws=np.zeros((h,w),np.float32);y0,x0=np.mgrid[0:h,0:w]
        for j in range(-2,3):
            for i in range(-2,3):
                y=np.clip(y0+j*d,0,h-1);x=np.clip(x0+i*d,0,w-1);g=(3-abs(i))*(3-abs(j))*np.exp(-((l[y,x]-l)/sg)**2*.5)*k[y,x];s+=e[y,x]*g[...,None];ws+=g
        good=ws>1e-6;e=np.where(good[...,None],s/np.maximum(ws,1e-6)[...,None],e)
    return e
for x,y,w,h in meta['rects']:
    e=E[y:y+h,x:x+w].copy();k=ok[y:y+h,x:x+w].copy()
    if not k.any():
        E[y:y+h,x:x+w]=.05;continue
    e=fill(e,k,24)
    if min(w,h)>3:e=calm(e,np.ones_like(k))
    E[y:y+h,x:x+w]=fill(e,np.ones_like(k))
rng=np.random.default_rng(3);m=np.maximum(E.max(-1),2.**meta['map']['min']*1.01);c=np.clip(E/m[...,None],0,1);L=np.clip((np.log2(m)-meta['map']['min'])/meta['map']['max'],0,1);bits=np.clip(np.floor(L*4095+rng.random(L.shape)),0,4095).astype(np.uint16)
top=np.clip(np.floor(np.sqrt(c)*255+rng.random(c.shape)),0,255).astype(np.uint8);low=np.zeros((H,W,3),np.uint8);low[...,0]=bits>>4;low[...,1]=(bits&15)*17
out=os.path.join(here,'../../public/assets/skylight-pool');os.makedirs(out,exist_ok=True);p=os.path.join(out,'light.webp');Image.fromarray(np.concatenate([top,low],0)).save(p,lossless=True,quality=90,method=5)
A=pro.copy()
for f in range(6):
    v=A[...,f,:];k=v[...,0]>=0;v=np.where(k[...,None],v,0)
    for _ in range(12):
        if k.all():break
        P=np.pad(v,((1,1),(1,1),(1,1),(0,0)));Q=np.pad(k.astype(np.float32),1);s=np.zeros_like(v);w=np.zeros(k.shape,np.float32);a,b,c_=k.shape
        for z,y,x in ((0,1,1),(2,1,1),(1,0,1),(1,2,1),(1,1,0),(1,1,2)):s+=P[z:z+a,y:y+b,x:x+c_]*Q[z:z+a,y:y+b,x:x+c_,None];w+=Q[z:z+a,y:y+b,x:x+c_]
        new=(~k)&(w>0);v[new]=s[new]/w[new][:,None];k=k|new
    A[...,f,:]=v
nx,ny,nz=q['nx'],q['ny'],q['nz'];air=np.zeros((6*nz,ny*nx,3),np.float32)
for f in range(6):
    for j in range(ny):air[f*nz:(f+1)*nz,j*nx:(j+1)*nx]=A[:,j,:,f,:]
p2=os.path.join(out,'air.webp');Image.fromarray((np.sqrt(np.clip(air/q['max'],0,1))*255+.5).astype(np.uint8)).save(p2,lossless=True,quality=90,method=5)
for x in (p,p2):os.chmod(x,0o644)
np.save(os.path.join(D,'light.npy'),E);print(f'{W}x{H}, {buried} buried texels, light {os.path.getsize(p)//1024} KB, air {os.path.getsize(p2)//1024} KB, median {np.median(E.reshape(-1,3)[where],0).round(3)}')
