#!/usr/bin/env python3
"""pack-light.py prepare <dir>       → sky.f32, signs.rgba, foliage.rgba for bake-light
pack-light.py pack <out.f32>       → public/assets/nap-town/light.webp : 132 floor plans (22 heights × 6 directions), 12 to a row"""
import sys,os
import numpy as np
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));A=os.path.join(here,'../../public/assets/nap-town')
NX,NY,NZ,COLS=208,22,112,12
if sys.argv[1]=='prepare':
    d=sys.argv[2];s=np.asarray(Image.open(A+'/sky.webp').convert('L'),np.float32)/255;h=s.shape[0]//3
    bands=[np.asarray(Image.fromarray(s[i*h:(i+1)*h]).resize((512,128),Image.BOX)) for i in range(3)];np.stack(bands,-1).astype(np.float32).tofile(d+'/sky.f32')
    np.asarray(Image.open(A+'/signs.webp').convert('RGBA').resize((1024,1024),Image.BOX)).tofile(d+'/signs.rgba')
    f=Image.open(A+'/foliage.webp').convert('RGB');W,H=f.size;c=f.crop((0,0,W,H//2)).resize((1024,1024),Image.BOX);a=f.crop((0,H//2,W,H)).convert('L').resize((1024,1024),Image.BOX);c.putalpha(a);np.asarray(c).tofile(d+'/foliage.rgba')
else:
    v=np.fromfile(sys.argv[2],np.float32).reshape(6,NZ,NY,NX,3);print('mean',v.mean((0,1,2,3)),'max',v.max());e=np.sqrt(np.clip(v/4.,0,1))
    rows=(6*NY+COLS-1)//COLS;im=np.zeros((rows*NZ,COLS*NX,3),np.uint8)
    rng=np.random.default_rng(3)
    for s in range(6):
        for y in range(NY):
            k=s*NY+y;r,c=divmod(k,COLS);im[r*NZ:(r+1)*NZ,c*NX:(c+1)*NX]=np.clip(e[s,:,y]*255+.5,0,255).astype(np.uint8)
    p=A+'/light.webp';Image.fromarray(im).save(p,quality=93,method=6,use_sharp_yuv=True);print(im.shape,os.path.getsize(p)//1024,'KB')
