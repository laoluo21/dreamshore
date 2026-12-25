"""2014–16 Shazitang Road entrance. Use Blender 4.5 in background from dreamshore/.
The street is +Z in the game and -Y in Blender. The origin is at pavement level.
"""
import bpy, math
from pathlib import Path
from mathutils import Vector
from math import sin,cos,pi
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def material(name,hex,rough=.73,metal=.0):
    m=bpy.data.materials.new(name)
    c=[int(hex[i:i+2],16)/255 for i in (0,2,4)]
    m.diffuse_color=tuple((v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4) for v in c)+(1,)
    m.roughness=rough;m.metallic=metal
    return m
ash=material('G654 | honed','72737A',.54)
slate=material('G654 | soffit','484954')
sill=material('Limestone | edge','e1d8be')
cream=material('Limestone | shaft','d1c8ad')
wash=material('Limestone | patina','afa58c')
dark=material('Granite | bedding','4d4c4e')
steel=material('Stainless | extrusions','b8b7b0',.28,.58)
rubber=material('Rubber','242529')
bronze=material('Oxidised grille','403b34',.56,.5)
def obj(name,pts,faces,mat,bevel=0,smooth=False):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata([(x,-z,y) for x,y,z in pts],[],faces);mesh.update()
    ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if bevel:
        be=ob.modifiers.new('Worn arris','BEVEL');be.width=bevel;be.segments=2;be.harden_normals=True
        be.limit_method='ANGLE'
    if smooth:
        for p in ob.data.polygons:p.use_smooth=True
    return ob
def profile(name,xy,front,back,m,bevel=0):
    if sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(xy,xy[1:]+xy[:1]))<0:xy=xy[::-1]
    n=len(xy)
    f=[list(range(n)),list(reversed(range(n,n*2)))]+[(j,i,i+n,j+n) for i in range(n) for j in [(i+1)%n]]
    return obj(name,[(x,y,z) for z in [front,back] for x,y in xy],f,m,bevel)
def box(name,x,y,z,w,h,d,m,b=.0):
    return profile(name,[(x-w/2,y-h/2),(x+w/2,y-h/2),(x+w/2,y+h/2),(x-w/2,y+h/2)],z+d/2,z-d/2,m,b)
def rod(name,a,b,r,m,n=8):
    a,b=Vector(a),Vector(b); z=(b-a).normalized()
    u=z.cross(Vector((0,1,0)) if abs(z.y)<.96 else Vector((1,0,0))).normalized()
    v=z.cross(u);pts=[c+r*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v) for c in (a,b) for i in range(n)]
    f=[(i,j,j+n,i+n) for i in range(n) for j in [(i+1)%n]]+[tuple(range(n-1,-1,-1)),tuple(range(n,n*2))]
    return obj(name,pts,f,m)
def turned(x,z,prof,m,flute=False):
    n=120 if flute else 32
    pts=[]
    for y,r in prof:
        for i in range(n):
            a=i*2*pi/n; rr=r*(1-(.043*sin(10*a)**2 if flute else 0))
            pts.append((x+rr*cos(a),y,z+rr*sin(a)))
    f=[(j*n+i,(j+1)*n+i,(j+1)*n+k,j*n+k) for j in range(len(prof)-1) for i in range(n) for k in [(i+1)%n]]
    return obj('Fluting' if flute else 'Turned stone',pts,f,m,smooth=True)
def column(cx,y0,z,h,s):
    def part(profile,m):
        turned(cx,z,[(y0+y*s,r*s) for y,r in profile],m)
    box('Pedestal',cx,y0+.37*s,z,.91*s,.74*s,.82*s,wash,.018)
    for y,w,t,m in [(.06,1,.12,wash),(.698,.95,.06,cream),(.778,1.025,.1,sill)]:
        box('Plinth',cx,y0+y*s,z,w*s,t*s,w*s*.89,m,.012)
    part([(.82,.43),(.86,.45),(.89,.45),(.933,.39),(.95,.36),(.98,.404),(1.033,.39),(1.06,.342)],cream)
    turned(cx,z,[(y0+1.05*s,.34*s),(y0+h*.53,.315*s),(y0+h-.795*s,.293*s)],cream,True)
    def cap(profile,m):turned(cx,z,[(y0+h+y*s,r*s) for y,r in profile],m)
    cap([(-.82,.295),(-.79,.333),(-.74,.32),(-.704,.34),(-.67,.302),(-.52,.307),(-.27,.419),(-.16,.45),(-.13,.47)],sill)
    for i in range(12):
        a=i*pi/6
        pts=[]
        for y,r,w in [(-.7,.3,.017),(-.53,.349,.087),(-.36,.434,.105),(-.279,.469,.064),(-.262,.498,.012)]:
            for j in [-1,0,1]:
                rr=r+(.017 if not j else 0)
                pts.append((cx+(rr*cos(a)+w*j*sin(a))*s,y0+h+y*s,z+(rr*sin(a)-w*j*cos(a))*s))
        obj('Capital | curled leaf',pts,[(j,j+1,j+4,j+3) for j in range(12) if j%3!=2],cream)
    box('Abacus',cx,y0+h-.091*s,z,1.012*s,.18*s,.95*s,sill,.016)
def arch(x,w,h,top,rise,dep,front):
    outer=w*.5
    inner=outer-(1.095 if w>6 else .39)
    for side in [-1,1]:
        wide=outer-inner
        box('Gate pier',x+side*(outer+inner)/2,h/2,front-dep/2,wide,h,dep,ash,.015)
        box('Granite base',x+side*(outer+inner)/2,.31,front-dep/2,wide+.036,.62,dep+.041,dark,.009)
    xy=[(x-outer,h),(x-inner,h)]+[(x+inner*t,h+rise*(1-t*t)) for t in [j/20 for j in range(-19,21)]]+[(x+outer,h),(x+outer,top),(x-outer,top)]
    profile('Segmental arch',xy,front,front-dep,ash,.012)
    for t in [-.64,-.32,0,.32,.64]:
        y=h+rise*(1-t*t)
        light=box('Recessed light',x+inner*t,y-.017,front-dep*.5,.34 if w>6 else .14,.02,.32,sill)
        light.rotation_euler[1]=math.atan(2*rise*t/inner)
    for off,dh,dw,m in [(0,.076,.16,wash),(.102,.143,.3,sill),(.211,.06,.43,cream)]:
        box('Cornice',x,top+off,front-dep/2,w+dw,dh,dep+dw,m,.014)
mid=1.7
arch(mid,10.8,5.18,7.18,.918,1.66,.35)
for cx in (-3.16,6.56):column(cx,0,.49,7.125,1)
peak=9.83; eave=7.415
profile('Pediment',[(mid-5.26,eave),(mid+5.26,eave),(mid,peak)],.23,-1.2,ash,.01)
for side in [-1,1]:
    a=[(mid-5.47*side,eave-.055),(mid,peak-.04)]
    profile('Raking cornice',a+[(xx,yy+.178) for xx,yy in reversed(a)],.395,-1.39,sill,.019)
    profile('Shadow line',[(xx,yy-.064) for xx,yy in a]+list(reversed(a)),.295,-1.3,wash,.008)
rod('Enamel medallion',(mid,8.46,.21),(mid,8.46,.378),.871,sill,80)
arch(8.696,3.192,3.26,4.72,.493,1.32,.01)
column(10.09,0,.12,4.686,.61)
# Narrow iron wicket: repeated balusters and scrolled crown.
for x in [7.53,8.665,8.728,9.86]:box('Wicket',x,1.49,-.43,.06,2.97,.055,bronze,.005)
for y in [.085,.156,.52,2.51]:box('Crossbar',8.697,y,-.43,2.36,.049,.053,bronze)
for i in range(19):
    x=7.553+i*.127;y=3.16-.35*((x-8.7)/1.2)**2
    box('Bar',x,y/2,-.43,.026,y,.024,bronze)
    profile('Finial',[(x,y-.02),(x-.048,y+.05),(x,y+.167),(x+.048,y+.05)],-.4,-.458,bronze)
    if i<18:rod('Crown',(x,y-.095,-.43),(x+.127,3.065-.35*((x+.127-8.7)/1.2)**2,-.43),.025,bronze)
# Open telescoping stainless barrier to the left, leaving the central sightline open.
for i in range(13):
    x=-2.53+i*.189
    for z in (-.54,.017):
        box('Telescopic upright',x,.725,z,.04,1.343,.052,steel,.009)
        box('Collar',x,1.21,z,.059,.099,.061,rubber)
        if i<11:
            for flip in [1,-1]:
                rod('Cross link',(x,.72-.493*flip,z+.032),(x+.378,.72+.493*flip,z+.032),.018,steel,6)
        if not i%3: rod('Caster',(x,.09,z-.033),(x,.09,z+.033),.087,rubber,14)
    box('Bridge',x,1.392,-.262,.039,.042,.606,steel,.01)
box('Gate motor',-.105,.72,-.26,.293,1.41,.777,steel,.027)
box('LED',-.105,1.188,.137,.219,.218,.02,rubber)
for i in range(3):box('Vent',-.105,.289+.054*i,.137,.171,.015,.02,dark)
# A separate bevelled lintel for the dot-matrix display.
box('LED | frame',1.7,4.6,-.096,8.58,.855,.23,steel,.022)
box('LED | backing',1.7,4.6,-.096,8.48,.763,.251,rubber,.009)
for x in (-1.7,1.7,5.1):rod('Hanger',(x,4.92,-.09),(x,6.18,-.09),.022,steel)
# Preserve editable components in the .blend, export only geometry to the web.
bpy.context.scene.unit_settings.system='METRIC'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/after-school-gate.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'public/assets/after-school/gate.glb'),export_format='GLB',export_apply=True,export_yup=True,export_cameras=False,export_lights=False)
