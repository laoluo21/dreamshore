"""Rebuild the school courtyard monument in Blender. Coordinates are Y-up, +Z faces the gate.
Run: Blender -b -t 2 -P tools/build_after_school_bronze.py
"""
from pathlib import Path
import bpy, math, struct
from math import cos, sin, pi, exp
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
parts=[]
def part(name, v, f):
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(v,[],f); mesh.update()
    ob=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(ob)
    parts.append(ob);return ob

def loft(name, sections, n=24, flutes=None):
    vv=[];ff=[]
    for j,(y,x,z,w,d) in enumerate(sections):
        for i in range(n):
            a=i/n*2*pi
            k,dy=flutes(a,y,j) if flutes else (1,0)
            vv.append((x+w*sin(a)*k,y+dy,z+d*cos(a)*k))
            if j:
                r=j*n+i;t=j*n+(i+1)%n
                ff.append((r-n,t-n,t,r))
    ff.extend([list(reversed(range(n))),list(range(len(vv)-n,len(vv)))])
    return part(name,vv,ff)

def egg(name,x,y,z,w,h,d,rz=0,n=12,v=8):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=v, radius=1)
    ob=bpy.context.active_object;ob.name=name;ob.scale=(w,h,d);ob.location=(x,y,z);ob.rotation_euler[2]=rz
    parts.append(ob);return ob

def beam(name,start,end,rx,rz=None):
    if rz is None:rz=rx
    a,b=Vector(start),Vector(end)
    ob=egg(name,*((a+b)*.5),rx,(b-a).length/2+rx*.41,rz,n=10,v=6)
    ob.rotation_mode='QUATERNION';ob.rotation_quaternion=(b-a).to_track_quat('Y','Z')
    return ob

for s in (-1,1):egg('Cloth shoe',s*.178,.041,.114-s*.037,.103,.052,.159,-.02*s)
# The drapery falls from the free hand and gathers over the two shoes.
def cloak(a,y,j):
    front=max(0,cos(a))
    k=1+.043*sin(9*a+1.9*y)+(.038+.051*(1-y/1.8))*sin(14*a+1.75*y)
    k+=.057*front*sin(17*y+6*cos(a*2.5)+2*sin(a*4))*max(0,1-y*.84)
    dy=.034*(1-y/1.85)*cos(6*a+1.2)+.01*sin(4*a+9*y)
    return k,dy
sections=[]
for j in range(33):
    t=j/32;y=.048+1.694*t
    w=.257+.124*max(0,1-t*1.81)**1.28+.033*exp(-((t-.87)/.1)**2)
    d=.156+.081*(1-t)**2+.022*exp(-((t-.71)/.17)**2)
    if t>.94:w-=.17*((t-.94)/.06)**1.92;d-=.049*((t-.94)/.06)**1.36
    sections.append((y,.019*cos(3*t)-.012,-.019+.02*sin(pi*t),w,d))
loft('Folds of long gown',sections,64,cloak)
loft('Stand collar',[(1.716,-.016,.006,.122,.117),(1.744,-.016,.007,.118,.108),(1.79,-.016,.005,.109,.10),(1.797,-.016,.005,.112,.101)],32)
for s in (-1,1):
    hold=s>0
    sections=[(.896,-.318,.076,.095,.097),(.922,-.318,.073,.10,.099),(1.08,-.313,.046,.086,.088),(1.22,-.304,-.012,.089,.092),(1.32,-.303,-.017,.089,.089),(1.48,-.286,-.013,.103,.108),(1.597,-.264,-.011,.106,.108),(1.651,-.245,-.018,.101,.097),(1.698,-.218,-.018,.049,.049)]
    if hold:sections=[(.981,.306,.214,.109,.089),(1.027,.307,.224,.114,.113),(1.09,.309,.187,.104,.116),(1.14,.308,.132,.099,.15),(1.205,.315,.073,.091,.146),(1.275,.304,.029,.082,.11),(1.326,.306,.004,.095,.107),(1.394,.291,-.009,.085,.104),(1.51,.28,-.018,.105,.104),(1.609,.25,-.012,.107,.102),(1.683,.181,-.009,.09,.069)]
    loft('Wide sleeve',sections,23,lambda a,y,j:(1+.07*cos(7*a+2.4*y)+.055*sin(47*y+4*a),sin(4*a+2*y)*.013))
# portrait surface
def bell(x,mu,a):return exp(-((x-mu)/a)**2)
vv=[];ff=[];n=56
for j in range(38):
    phi=-1.568+j/37*3.136
    for i in range(n):
        a=i/n*2*pi
        h=sin(phi);f=max(0,cos(a))**1.33
        x=.137*sin(a)*cos(phi)*(1+.11*bell(h,-.62,.24))
        y=1.941+.182*h
        z=.031+.135*cos(a)*cos(phi)+.038*bell(h,-.73,.39)
        z+=f*(.052*bell(x,0,.027)*bell(h,-.015,.32)+.025*bell(x,0,.041)*bell(h,-.12,.09)
              -.028*bell(abs(x),.057,.037)*bell(h,.12,.12)+.017*bell(abs(x),.061,.05)*bell(h,.245,.075)
              +.013*bell(abs(x),.068,.043)*bell(h,-.078,.16)
              +.013*bell(x,0,.062)*bell(h,-.352,.077)-.009*bell(x,0,.057)*bell(h,-.41,.037)
              +.024*bell(x,0,.065)*bell(h,-.63,.17)-.012*bell(abs(x),.062,.011)*bell(h,-.358,.19))
        vv.append((x-.013,y+.048*z,z))
        if j:
            r=j*n+i;t=j*n+(i+1)%n
            ff.append((r-n,t-n,t,r))
part('Cast portrait',vv,ff)
for s in (-1,1):
    egg('Ear',-.013+s*.132,1.937,.029,.023,.049,.028)
    egg('Eyes',-.013+s*.056,1.967,.147,.027,.006,.008,.08*s)
    beam('Superciliary arch',(-.013+s*.023,1.989,.162),(-.013+s*.092,1.982,.145),.008)
    beam('Moustache',(-.013+s*.002,1.911,.185),(-.013+s*.053,1.891,.171),.009)
    egg('Side hair',-.013+s*.12,2.001,-.009,.014,.07,.071,-s*.34)
egg('Hair',-.013,2.034,-.021,.12,.095,.107,0,24,12)
egg('Loose hand',-.312,.89,.102,.062,.088,.048)
for i in range(4):
    x=-.367+i*.025
    beam('Finger',(x,.889,.121),(x+.013,.791+.01*abs(i-1.5),.112),.014)
    beam('Finger tip',(x+.013,.791+.01*abs(i-1.5),.112),(x+.034,.775+.006*abs(i-1.5),.077),.014)
beam('Thumb',(-.265,.89,.126),(-.25,.842,.149),.019)
for i in range(6):egg('Cloth button',-.021,1.646-i*.104,.148+.014*sin(.8*i),.012,.009,.014)
# Threadbound volume, held in the left hand.
for dz,sz,sx in [(0,.051,.194),(.029,.011,.211),(-.029,.011,.211)]:
    bpy.ops.mesh.primitive_cube_add(size=1)
    ob=bpy.context.active_object;ob.name='Book';ob.location=(.235,1.11,.253+dz)
    ob.scale=(sx,.327,sz);ob.rotation_euler=(.046,.13,.355)
    parts.append(ob)
egg('Holding palm',.338,1.096,.266,.048,.069,.07)
for i in range(4):
    x=.32-i*.006;y=1.045+i*.031
    beam('Fingers',(x+.033,y,.303),(x-.049,y-.038,.324),.016)
    beam('Finger tip',(x-.049,y-.038,.324),(x-.066,y-.044,.297),.014)
beam('Thumb',(.33,1.139,.281),(.28,1.174,.275),.019)
# Write a compact triangle mesh to load synchronously with the room.
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join();obj=bpy.context.active_object
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
mesh=obj.data;mesh.calc_loop_triangles()
out=Path(__file__).resolve().parents[1]/'public/assets/after-school/monument.ply'
with out.open('wb') as stream:
    stream.write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\nproperty float x\nproperty float y\nproperty float z\nelement face %d\nproperty list uchar int vertex_indices\nend_header\n'%(len(mesh.vertices),len(mesh.loop_triangles))).encode())
    for v in mesh.vertices:stream.write(struct.pack('<fff',*v.co))
    for tri in mesh.loop_triangles:stream.write(struct.pack('<Biii',3,*tri.vertices))
print(out,len(mesh.vertices),len(mesh.loop_triangles))
