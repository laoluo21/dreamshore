#!/usr/bin/env python3
"""pack-light.py <work dir>  → public/assets/cableway/light-*.webp : floor plans side by side, one after another for the six directions"""
import sys,os,re,numpy as np
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));root=os.path.join(here,'../..');A=os.path.join(root,'public/assets/cableway');src=open(os.path.join(root,'src/cable-light.ts')).read()
SCALE=float(re.search(r'VOLUME_SCALE=([\d.]+)',src).group(1));only=sys.argv[2:]
for l in open(sys.argv[1]+'/volumes.txt'):
    p=l.split();name=p[0];nx,ny,nz=map(int,p[7:10])
    if only and name not in only:continue
    cols=int(re.search(name+r':box\([^)]*?\],(\d+)\)',src).group(1));v=np.fromfile(f'{sys.argv[1]}/{name}.f32',np.float32).reshape(6,nz,ny,nx,3);e=np.sqrt(np.clip(v/SCALE,0,1));rng=np.random.default_rng(3)
    rows=(6*ny+cols-1)//cols;im=np.zeros((rows*nz,cols*nx,3),np.uint8)
    for s in range(6):
        for y in range(ny):
            r,c=divmod(s*ny+y,cols);im[r*nz:(r+1)*nz,c*nx:(c+1)*nx]=np.clip(e[s,:,y]*255+rng.random((nz,nx,1)),0,255).astype(np.uint8)
    f=f'{A}/light-{name}.webp';Image.fromarray(im).save(f,lossless=True,quality=80,method=5);print(name,im.shape,os.path.getsize(f)//1024,'KB mean',v.mean((0,1,2,3)).round(3),'p99',np.percentile(v,99).round(3))
