"""Build with Blender 4.5: blender -b -t 4 -P tools/build_school.py
Dimensions and input points are in the game's Y-up metres. The library is
laid out for inspection in the blend file. Each mesh has a local placement
origin and one vertex-colour material for instanced WebGL drawing.
"""
import bpy, bmesh, math, random
from math import sin,cos,pi,tau
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
from pathlib import Path

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(642)
rnd=random.random
def xyz(p): return V((p[0],-p[2],p[1]))
def rgb(h): return tuple((int(h[i:i+2],16)/255.)**2.2 for i in (0,2,4))
def mul(c,a):return tuple(min(1,v*a) for v in c)
verts=[];faces=[];colors=[];smooth=[]
def add(v,f,col,sm=False):
    base=len(verts)
    verts.extend(v)
    colors.extend([rgb(col)]*len(v) if isinstance(col,str) else col)
    faces.extend([tuple(base+i for i in poly) for poly in f])
    smooth.extend([sm]*len(f))
def put(name,layout,rough=.76,metal=0):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces);me.update()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    ob.location=xyz(layout)
    for p,s in zip(me.polygons,smooth):p.use_smooth=s
    vc=me.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT')
    vc.data.foreach_set('color',[n for c in colors for n in (*c,1.)])
    mat=bpy.data.materials.new(name+'Finish');mat.use_nodes=True
    nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
    bs.inputs['Roughness'].default_value=rough;bs.inputs['Metallic'].default_value=metal
    node=nt.nodes.new('ShaderNodeVertexColor');node.layer_name='Patina';node.location=(-480,210)
    nt.links.new(node.outputs['Color'],bs.inputs['Base Color']);me.materials.append(mat)
    verts.clear();faces.clear();colors.clear();smooth.clear()
    return ob
def box(p,dim,col,bevel=0,tilt=0,turn=0,segments=2):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1)
    bm.transform(Matrix.Diagonal((dim[0],dim[2],dim[1],1)))
    if bevel:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel,segments=segments,affect='EDGES',profile=.5,clamp_overlap=True)
    bm.verts.index_update()
    mat=Matrix.Rotation(turn,3,'Z')@Matrix.Rotation(tilt,3,'X')
    add([mat@v.co+xyz(p) for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],col)
    bm.free()
def pipe(points,r,col,n=8):
    ps=[xyz(p) for p in points];vs=[];fs=[]
    for i,p in enumerate(ps):
        d=(ps[min(len(ps)-1,i+1)]-ps[max(i-1,0)]).normalized()
        u=d.orthogonal().normalized() if not i else (u-d*u.dot(d)).normalized()
        v=d.cross(u);rad=r[i] if isinstance(r,list) else r
        for j in range(n):
            a=tau*j/n;vs.append(p+rad*(cos(a)*u+sin(a)*v))
            if i:
                q=(i-1)*n+j;w=(i-1)*n+(j+1)%n;fs.append((q,w,w+n,q+n))
    fs.extend([tuple(reversed(range(n))),tuple(range(len(vs)-n,len(vs)))])
    add(vs,fs,col,True)
def revolve(x,z,profile,col,n=24):
    pipe([(x,y,z) for y,r in profile],[r for y,r in profile],col,n)
def ring(c,r,t,col,n=28):
    x,y,z=c
    pipe([(x+r*cos(i*tau/n),y+r*sin(i*tau/n),z) for i in range(n+1)],t,col,6)
def strip(path,w,d,col):
    vs=[];fs=[]
    for i,(x,y,z) in enumerate(path):
        vs.extend(xyz((x+sx*w,y+sy*d,z)) for sx,sy in [(-1,-1),(1,-1),(1,1),(-1,1)])
        if i:
            for j in range(4):
                a=4*(i-1)+j;b=4*(i-1)+(j+1)%4;fs.append((a,a+4,b+4,b))
    add(vs,fs,col)
iron='435b59';dark='242d2a';oak='bd8148';edge='936039';brass='caa169'
def furniture(lab):
    top='d5cbb4' if lab else 'd59a56'
    # worn hardwood nosing, open book well, notched shelf and a steel frame
    box((0,.742,0),(.896,.05,.53),top,.012,segments=3)
    box((0,.709,0),(.874,.022,.51),edge if not lab else iron,.004)
    box((0,.525,-.008),(.814,.029,.443),edge,.005)
    box((0,.615,-.213),(.806,.171,.022),'68452d')
    for s in [-1,1]:
        x=s*.393
        box((x,.614,-.004),(.024,.176,.43),oak,.004)
        pipe([(x,.055,-.19),(x,.65,-.19),(x,.682,-.18),(x,.69,-.15),(x,.69,.16),(x,.677,.193),(x,.65,.20),(x,.055,.2)],.017,iron)
        pipe([(x,.212,-.19),(x,.212,.2)],.012,iron)
        for dz in [-.19,.2]:
            pipe([(x,.044,dz),(x,.093,dz)],.021,dark)
            pipe([(x,.62,dz),(x,.658,dz)],.019,'818981')
        for dz in [-.18,.18]:
            revolve(x,dz,[(.767,.006),(.768,.005)],brass,8)
    pipe([(-.39,.26,-.19),(.39,.26,-.19)],.014,iron)
    for j,c in enumerate(['495f7b','8c4135','728550']):
        h=.551+j*.033
        box((-.14+j*.023,h,.046),(.316,.026,.228),'e7d3a3')
        box((-.14+j*.023,h+.014,.046),(.323,.004,.235),c)
    put('LabDesk' if lab else 'OakDesk',(-5 if lab else -6,0,0),.58)
furniture(False);furniture(True)
# Moulded ply chair with a bowed back plate and exposed carriage bolts
for s in [-1,1]:
    x=s*.174
    pipe([(x,.05,-.135),(x,.39,-.108),(x,.421,-.088),(x,.426,.09),(x,.401,.122),(x,.05,.143)],.014,iron)
    pipe([(x,.255,.128),(x,.47,.143),(x,.67,.17),(x,.788,.19)],.014,iron)
    for z in [-.135,.143]:pipe([(x,.044,z),(x,.076,z)],.018,dark)
    for y in [.658,.748]:pipe([(x,y,.139),(x,y,.17)],.009,brass)
for z in [-.105,.11]:pipe([(-.17,.33,z),(.17,.33,z)],.012,iron)
box((0,.45,0),(.425,.036,.331),'c28b50',.013)
for i in range(9):
    x=(i-4)*.046
    box((x,.705,.172-.51*x*x),(.047,.148,.026),'c0864a',.002,-.12,x)
put('Chair',(-6,0,.5),.53)
# Early beige cathode ray terminal, recessed bezel, ventilation ribs and keyboard.
beige='dbd3bc'
box((0,.802,-.058),(.323,.062,.301),'afa88f',.021)
revolve(0,-.058,[(.832,.128),(.848,.12),(.864,.088)],'857e6c')
box((0,1.026,-.109),(.376,.319,.312),'c7bfa9',.051,segments=4)
box((0,1.027,.09),(.491,.391,.163),beige,.027,segments=4)
box((0,1.044,.173),(.42,.319,.026),'9e957e',.012)
box((0,1.044,.186),(.394,.296,.02),'313c41',.009)
for s in [-1,1]:
    for j in range(8):box((s*.191,1.02,-.202+j*.019),(.006,.107,.007),'736e60')
for i in range(15):box(((i-7)*.019,1.189,-.052),(.008,.004,.089),'777363')
for i in range(4):box((.078+i*.023,.862,.177),(.015,.011,.009),'857d68')
box((.192,.862,.174),(.031,.021,.014),'a9a28d',.004)
box((.16,.862,.176),(.01,.008,.008),'a3d743')
box((0,.786,.236),(.404,.029,.128),beige,.008)
for i in range(4):
    for j in range(14):
        if i==3 and 3<=j<=8:continue
        box(((j-6.5)*.027,.805,.193+i*.026),(.024,.009,.022),'a79f8c' if j>10 else 'd1c9b2')
box((-.026,.805,.271),(.156,.01,.022),'c7bfa9')
box((.356,.98,-.012),(.153,.421,.434),beige,.009)
for y in [1.131,1.067,1.009]:
    box((.356,y,.208),(.134,.049,.014),'b9b19e',.003)
    box((.356,y+.008,.216),(.11,.005,.003),dark)
for i in range(6):box((.356,.809+i*.014,.206),(.109,.005,.006),'9e9889')
box((.388,.954,.208),(.024,.023,.017),'7c837c',.004)
pipe([(-.31,.79,.123),(-.347,.782,.081),(-.305,.78,-.087),(-.21,.786,-.122)],.004,'77786f')
box((-.314,.791,.179),(.068,.045,.111),'d4cdbb',.021,segments=4)
box((-.314,.814,.159),(.003,.002,.051),'74766d')
put('Terminal',(-5,.01,0),.48)
# School bag: piping, zip pulls, outer pocket, top loop and shoulder straps.
box((0,.234,0),(.293,.36,.151),'334f7e',.053,segments=4)
box((0,.176,.079),(.253,.164,.068),'587cb0',.029,segments=3)
for x in [-.153,.153]:
    box((x,.16,0),(.061,.153,.119),'496999',.026)
    pipe([(x*.68,.1,-.057),(x*.72,.23,-.128),(x*.76,.352,-.101),(x*.52,.4,-.035)],.019,'2c4267')
pipe([(-.058,.4,0),(-.044,.451,0),(.042,.451,0),(.058,.4,0)],.011,dark)
pipe([(-.139,.15,.052),(-.137,.35,.052),(-.104,.396,.052),(.104,.396,.052),(.137,.35,.052),(.139,.15,.052)],.005,'edc358')
box((0,.294,.078),(.118,.049,.011),'f4ddac',.004)
box((0,.18,.115),(.252,.012,.007),'f3b138')
box((.086,.227,.117),(.01,.046,.008),brass,.002)
put('Satchel',(-4,0,0),.87)
# Turned candy jar and soda bottles. Printed sleeves are added at runtime.
revolve(0,0,[(0,.117),(.011,.137),(.029,.141),(.285,.141),(.316,.135),(.345,.108),(.37,.108)],'e4ad52',28)
revolve(0,0,[(.351,.116),(.36,.126),(.396,.126),(.402,.119)],'b83520',28)
for j in range(28):
    a=tau*j/28;pipe([(.125*cos(a),.365,.125*sin(a)),(.125*cos(a),.39,.125*sin(a))],.0028,'e45327',4)
put('SweetJar',(-3,0,0),.24)
revolve(0,0,[(0,.039),(.008,.05),(.03,.051),(.174,.051),(.195,.047),(.227,.027),(.246,.021),(.289,.021),(.295,.025)],'45735b',18)
revolve(0,0,[(.292,.025),(.299,.027),(.309,.027),(.311,.023)],'efad3c',18)
put('Soda',(-2.6,0,0),.19)
# Step-through bicycle with spokes, mudguards, rack, crank and wire basket.
for x in [-.524,.524]:
    ring((x,.339,0),.311,.025,'303333',36)
    ring((x,.339,0),.284,.011,'b4b7b1',32)
    pipe([(x,.339,-.055),(x,.339,.055)],.029,'8c9496')
    for j in range(22):
        a=tau*j/22
        pipe([(x,.339,.036*(-1)**j),(x+.285*cos(a),.339+.285*sin(a),0)],.0025,'adb1b5',4)
    pipe([(x+.36*cos(a*pi/18),.339+.36*sin(a*pi/18),0) for a in range(1,18)],.016,'9faba9')
for x,y,u,v in [(-.524,.339,-.106,.327),(-.524,.339,-.22,.786),(-.106,.327,-.236,.863),(-.106,.327,.369,.785),(.524,.339,.315,1.04),(-.165,.57,.356,.85)]:
    pipe([(x,y,0),(u,v,0)],.019,'265953')
box((-.24,.876,0),(.236,.055,.143),dark,.025)
ring((-.106,.327,.034),.088,.009,'aaaa9e')
for s in [-1,1]:
    pipe([(-.106,.327,.051*s),(-.106+s*.123,.327,.057*s)],.01,'9e998b')
    box((-.106+s*.123,.327,.095*s),(.043,.021,.087),dark,.005)
    pipe([(.315,1.035,0),(.295,1.061,.186*s),(.19,1.032,.226*s)],.013,'c0c3be')
    pipe([(.246,1.048,.209*s),(.16,1.023,.235*s)],.018,dark)
    pipe([(-.524,.339,.039*s),(-.61,.739,.076*s),(-.28,.74,.076*s)],.009,iron)
for i in range(8):
    x=.444+i*.029
    pipe([(x,.99,-.154),(x,.786,-.119),(x,.786,.119),(x,.99,.154)],.004,iron,4)
for i in range(9):
    z=(i-4)*.038
    pipe([(.43,.99,z),(.43,.786,z*.78),(.66,.786,z*.78),(.66,.99,z)],.004,iron,4)
for s in [-1,1]:pipe([(.43,.99,.154*s),(.66,.99,.154*s)],.008,iron)
put('Bicycle',(-1,0,0),.49,.24)
# Gnarled plane tree, with a whitewashed trunk and graduated branch collars.
def branch(p,q,r,t,c,n=7):
    pipe([p,q],[r,t],c,n)
def grow(p,a,h,l,r,depth):
    x,y,z=p
    q=(x+cos(a)*l,y+h,z+sin(a)*l)
    branch(p,q,r,r*.63,'695237' if depth>1 else '705939',7 if depth>1 else 5)
    if depth:
        grow(q,a-.47-rnd()*.65,h*(.64+rnd()*.34),l*.77,r*.61,depth-1)
        grow(q,a+.4+rnd()*.6,h*(.51+rnd()*.49),l*.79,r*.57,depth-1)
pipe([(0,0,0),(.03,.21,.025),(.01,1.35,-.035)],[.26,.176,.148],'e9dfc4',12)
pipe([(.01,1.35,-.035),(-.026,1.83,-.026),(.09,2.4,.04),(.22,3.5,-.114),(.14,4.85,-.023)],[.151,.146,.135,.103,.028],'604e36',11)
for i in range(10):
    a=i*2.4;h=1.84+.23*i
    grow((.02,h,0),a,.64+rnd()*.54,.54+rnd()*.4,.082,3)
    branch((0,.4,0),(.46*cos(a),.02,.46*sin(a)),.11,.021,'bdb090')
put('PlaneTree',(5,0,-5))
# A continuous scholar's rock formed around two irregular voids. Voxel union
# removes buried surfaces. Displacement and occlusion are baked before export.
def rock_mass(p,r,tilt=0):
    bm=bmesh.new()
    bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
    bm.verts.index_update()
    trans=Matrix.Rotation(tilt,3,'Y')@Matrix.Diagonal((r[0],r[2],r[1]))
    add([xyz(p)+trans@v.co for v in bm.verts],[[v.index for v in f.verts] for f in bm.faces],'77766a')
    bm.free()
for x,y,z,a,b,c,t in [
    (-.3,.53,-.23,2.6,.53,1.31,0),(-1.87,.92,-.49,.68,.91,.72,-.36),
    (-1.53,1.72,-.47,.39,1,.47,.22),(-.44,1.18,-.48,.63,1.14,.7,.29),
    (-.81,2.33,-.43,.94,.43,.62,.23),(-.74,2.86,-.47,.43,.86,.48,-.05),
    (-.45,3.52,-.39,.7,.31,.51,.17),(-.02,2.69,-.48,.39,1.12,.49,-.24),
    (.55,1.94,-.37,.61,.51,.5,.23),(1.28,1.08,-.24,.53,.96,.69,.14),
    (1.58,1.76,-.13,.47,.81,.43,.38),(1.92,.9,-.09,.48,.65,.57,.24),
    (.26,1.25,.36,.39,.52,.38,-.24),(-.62,1.02,.61,.67,.48,.39,.04),
    (-1.63,.74,.57,.39,.61,.39,.26),(.93,.64,.82,.53,.31,.43,.26)]:
    rock_mass((x,y,z),(a,b,c),t)
stone=put('Limestone',(0,0,-5))
bpy.context.view_layer.objects.active=stone;stone.select_set(True)
stone.data.remesh_voxel_size=.041
bpy.ops.object.voxel_remesh()
me=stone.data
for v in me.vertices:
    p=v.co.copy()
    d=noise.fractal(p*2.36,1.04,2.1,4)*.183+noise.noise(p*10.3)*.034
    p+=v.normal*d
    p.z+=.022*sin(24*p.z+1.8*p.x+noise.noise(p*2.25)*2.2)
    v.co=p
me.update()
mod=stone.modifiers.new('Preserve ridges','DECIMATE');mod.ratio=min(1,27500/len(me.polygons)/2)
bpy.ops.object.modifier_apply(modifier=mod.name)
me=stone.data;me.update()
bvh=BVHTree.FromPolygons([v.co.copy() for v in me.vertices],[p.vertices[:] for p in me.polygons])
for a in list(me.color_attributes):me.color_attributes.remove(a)
vc=me.color_attributes.new(name='Patina',type='BYTE_COLOR',domain='POINT')
for v in me.vertices:
    p,n=v.co.copy(),v.normal.copy()
    visibility=0
    for i in range(16):
        a=i*2.4;h=(i+.5)/8-1;l=math.sqrt(1-h*h)
        direction=(n+V((cos(a)*l,sin(a)*l,h))).normalized()
        hit=bvh.ray_cast(p+n*.008,direction,1.1)[3]
        visibility+=1 if hit is None else hit/1.1
    visibility/=16
    veins=noise.fractal(V((p.x*2,p.y*2,p.z*5.6)),.88,2.3,4)
    moss=min(1,max(0,(noise.noise(p*3.35)+n.z*.63-.29)*3.9))
    base=V(rgb('948f7c')).lerp(V(rgb('709033')),moss)
    tint=(.2+.87*visibility**1.5)*(.94+veins*.51+.26*noise.noise(p*15))
    if p.z<.56:tint*=.55
    vc.data[v.index].color=(*mul(base,tint),1)
for poly in me.polygons:poly.use_smooth=True
# Split trunk and tiered, wind-trained pine silhouette. Fine sprays are added to
# the branch tips in the renderer with the same textured foliage as the avenue.
pipe([(-.45,3.36,-.4),(-.52,3.86,-.42),(-.86,4.12,-.36),(-.88,4.38,-.38),(-.57,4.77,-.32)],[.126,.103,.089,.063,.032],'59402a')
for i in range(12):
    a=i*2.4;h=3.93+i*.082;l=(1-i*.053)*1.04
    x=-.72+l*cos(a);z=-.35+l*.68*sin(a)
    pipe([(-.72,h-.12,-.34),(-.72+l*.66*cos(a),h-.12,z),(x,h+.15,z)],[.044,.023,.008],'5e432d')
put('OldPine',(0,0,-5))
# Cut-stone edging, one continuous elliptical torus split into dressed blocks.
for i in range(64):
    col=random.choice(['c4b79c','d2c7aa','b8b29e','c9bfa9'])
    vs=[];fs=[]
    profile=[(-.187,.423),(.188,.423),(.215,.442),(.215,.515),(.193,.543),(-.187,.543),(-.214,.519),(-.214,.445)]
    for j in range(5):
        a=tau/64*(i+j*.245)
        for t,(d,y) in enumerate(profile):
            vs.append(xyz(((4.42+d)*sin(a),y,(3.34+d)*cos(a))))
            if j:
                b=(j-1)*8+t;c=(j-1)*8+(t+1)%8
                fs.append((b,b+8,c+8,c))
    fs.extend([tuple(reversed(range(8))),tuple(range(32,40))])
    add(vs,fs,col)
put('Coping',(0,0,-5))
# Flared bell and driver of the playground PA horn, facing +Z.
pipe([(0,0,z) for z in [-.37,-.245,-.18,-.12,-.04,.05,.122,.177,.218,.228,.213,.167,.106,.046,-.007,-.066]],
     [.087,.09,.064,.07,.082,.117,.169,.241,.31,.307,.286,.222,.156,.106,.079,.049],'a6b5b0',28)
pipe([(0,0,-.09),(0,0,.09),(0,0,.13)],[.068,.054,.04],'5c6d69',16)
ring((0,0,.219),.309,.012,'576966')
put('Horn',(2,1,0),.4,.28)
bpy.context.preferences.filepaths.save_version=0
out=root/'public/assets/school';out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/school-details.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(out/'school-details.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_normals=True,export_texcoords=False,export_animations=False)
