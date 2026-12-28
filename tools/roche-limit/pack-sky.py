#!/usr/bin/env python3
"""python3 tools/roche-limit/pack-sky.py <folder with bank.raw dome.raw planet.ppm> → public/assets/roche-limit/*.webp
Clouds: three grey bands on top of each other (sun-lit, sky-lit, opacity), roots of the light so that the dark side keeps its steps."""
import sys,os
import numpy as np
from PIL import Image
f=sys.argv[1];out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/roche-limit');os.makedirs(out,exist_ok=True)
def save(im,name,q):p=os.path.join(out,name);im.convert('RGB').save(p,quality=q,method=6);print(name,im.size,os.path.getsize(p)//1024,'KB')
for name,ratio in (('bank',6.),('dome',6.)):
    a=np.fromfile(os.path.join(f,name+'.raw'),np.float32);h=int(round((a.size/3/ratio)**.5));w=a.size//3//h;a=a.reshape(h,w,3)
    if name=='bank':# a photograph is never this sharp: a pixel and a bit of softness, a little more of it in the light than in the outline
        k=np.exp(-np.arange(-4,5)**2/(2*1.15**2));k/=k.sum();soft=lambda q:np.apply_along_axis(lambda r:np.convolve(np.pad(r,4,'edge'),k,'valid'),0,np.apply_along_axis(lambda r:np.convolve(np.pad(r,4,'edge'),k,'valid'),1,q));a=np.stack([soft(a[...,i]) for i in range(3)],-1)
    b=np.stack([np.sqrt(np.clip(a[...,0],0,1)),np.sqrt(np.clip(a[...,1],0,1)),np.clip(a[...,2],0,1)],0).reshape(3*h,w);im=Image.fromarray((b*255+.5).astype(np.uint8))
    save(im,name+'.webp',84);
    if name=='bank':save(im.resize((w//2,3*(h//2)),Image.LANCZOS),name+'-half.webp',84)
p=Image.open(os.path.join(f,'planet.ppm'));save(p,'planet.webp',86);save(p.resize((1280,1280),Image.LANCZOS),'planet-half.webp',86)
