#!/usr/bin/env python3
"""python3 tools/skylight-pool/pack-sky.py sky.raw 6144 1024 → public/assets/skylight-pool/sky.webp (three grey bands: sun-lit, sky-lit, opacity)"""
import sys,os
import numpy as np
from PIL import Image
f,W,H=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/skylight-pool')
a=np.fromfile(f,np.float32).reshape(H,W,3);b=np.stack([np.sqrt(np.clip(a[...,0]/2.,0,1)),np.sqrt(np.clip(a[...,1],0,1)),np.clip(a[...,2],0,1)],0).reshape(3*H,W)
for name,w,h in (('sky',W,3*H),('sky-half',W//2,3*H//2)):
    im=Image.fromarray((b*255+.5).astype(np.uint8));im=im if w==W else im.resize((w,h),Image.LANCZOS);p=os.path.join(out,name+'.webp');im.convert('RGB').save(p,quality=80,method=5);print(name,w,h,os.path.getsize(p)//1024,'KB')
