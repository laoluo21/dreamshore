"""Editable Blender source + Cycles irradiance bake + glTF runtime assets.
Run: blender -b --python tools/build_sunset.py -- /absolute/project/root
Coordinates below follow the existing Three.js world, converted to Blender Z-up.
"""
import bpy, math, random, sys, os
from mathutils import Vector
from math import sin, cos, pi
ROOT=sys.argv[sys.argv.index('--')+1]
OUT=os.path.join(ROOT,'public/assets/sunset-baked'); os.makedirs(OUT,exist_ok=True)
random.seed(621)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene
scene.render.engine='CYCLES'; scene.cycles.samples=96
scene.cycles.use_denoising=True
scene.cycles.max_bounces=8; scene.cycles.transmission_bounces=8
scene.render.bake.margin=12
scene.view_settings.view_transform='AgX'
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.23,.26,.43,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.22
baked=[]; exported=[]
def xyz(p):return (p[0],-p[2],p[1])
def mat(name,c,rough=.5,metal=0,trans=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*c,1)
 bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
 bs.inputs['Transmission Weight'].default_value=trans
 if trans:bs.inputs['IOR'].default_value=1.46;bs.inputs['Coat Weight'].default_value=.75
 return m
ivory=mat('Baked · warm ivory enamel',(.70,.66,.60),.25,.05)
plaster=mat('Baked · mineral plaster',(.53,.51,.55),.78)
floor=mat('Baked · pearl porcelain',(.52,.49,.53),.13,.08)
ceiling=mat('Baked · lilac ceiling',(.34,.29,.40),.65)
fabric=mat('Baked · lavender velvet',(.31,.22,.42),.88)
fabric.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.65
pink=mat('Baked · champagne satin',(.63,.39,.42),.39)
pink.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.8
chrome=mat('Polished champagne chrome',(.72,.62,.54),.12,.92)
glass=mat('Optical glass',(.84,.94,.99),.065,0,.97)
vinyl=mat('Pearl inflated vinyl',(.92,.96,.99),.065,.02,.91)
bs=vinyl.node_tree.nodes['Principled BSDF'];bs.inputs['Coat Weight'].default_value=1
bs.inputs['Thin Film Thickness'].default_value=380
bs.inputs['Thin Film IOR'].default_value=1.38
seam=mat('Heat welded seams',(.87,.94,.99),.12,.03,.66)
def emission(name,c,power):
 m=mat(name,c);bs=m.node_tree.nodes['Principled BSDF'];bs.inputs['Emission Color'].default_value=(*c,1);bs.inputs['Emission Strength'].default_value=power;return m
warm=emission('2700K cove', (1,.49,.17),5)
lilac=emission('Violet cove',(.52,.18,1),3)
def finish(o,name,m,bake=False):
 o.name=name;o.data.materials.append(m);exported.append(o)
 if bake:baked.append(o)
 for p in o.data.polygons:p.use_smooth=True
 return o
def box(name,size,pos,m,bevel=.05,bake=True):
 bpy.ops.mesh.primitive_cube_add(size=1,location=xyz(pos));o=bpy.context.object;o.scale=(size[0],size[2],size[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  mod=o.modifiers.new('Manufactured edge radius','BEVEL');mod.width=bevel;mod.segments=5;bpy.ops.object.modifier_apply(modifier=mod.name)
  mod=o.modifiers.new('Weighted surface normals','WEIGHTED_NORMAL');bpy.ops.object.modifier_apply(modifier=mod.name)
 return finish(o,name,m,bake)
def curve(name,pts,r,m,closed=False):
 d=bpy.data.curves.new(name,'CURVE');d.dimensions='3D';d.resolution_u=2;d.bevel_depth=r;d.bevel_resolution=3
 s=d.splines.new('POLY');s.points.add(len(pts)-1)
 for p,co in zip(s.points,pts):p.co=(*xyz(co),1)
 s.use_cyclic_u=closed;o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH');o.select_set(False);return finish(o,name,m)
def roundrect(w,h,r):
 pts=[]
 for cx,cy,start in [(w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)]:
  for i in range(25):
   a=math.radians(start+i*90/24);pts.append((cx+r*cos(a),cy+r*sin(a)))
 return pts
# Full scale shell, with the existing rear doorway preserved.
box('Porcelain slab',(12.3,.14,11.5),(0,-.085,.5),floor,.015)
for x in [-6.1,6.1]:box('Plaster side',( .22,5.9,11.45),(x,2.91,.5),plaster)
for size,pos in [((1.4,5.9,.22),(-5.4,2.91,6.1)),((8.6,5.9,.22),(1.8,2.91,6.1)),((2.2,2.22,.22),(-3.6,4.75,6.1))]:box('Rear wall',size,pos,plaster)
box('Coved ceiling',(12.3,.24,11.45),(0,5.91,.5),ceiling)
box('Floating ceiling',(10.7,.12,9.8),(0,5.72,.45),ivory)
# Deep continuous rounded reveal, extruded between matching rounded contours.
outer=roundrect(12.12,5.94,.92);inner=roundrect(11,5.22,.77);verts=[]
for z,contour in [(-5.22,outer),(-4.78,outer),(-5.22,inner),(-4.78,inner)]:
 verts.extend(xyz((x,y+2.93,z)) for x,y in contour)
n=len(outer);faces=[]
for i in range(n):
 j=(i+1)%n
 for a,b in [(0,1),(1,3),(3,2),(2,0)]:faces.append((a*n+i,a*n+j,b*n+j,b*n+i))
d=bpy.data.meshes.new('Window reveal');d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new('Sculpted window reveal',d);scene.collection.objects.link(o);finish(o,o.name,ivory,True)
bpy.context.view_layer.objects.active=o;o.select_set(True);mod=o.modifiers.new('Soft reveal edges','BEVEL');mod.width=.055;mod.segments=4;bpy.ops.object.modifier_apply(modifier=mod.name);o.select_set(False)
box('Window sill',(11.05,.18,.62),(0,.17,-4.83),ivory,.07)
for w,h,r,z,ma in [(11.22,5.43,.86,-4.71,lilac),(11.02,5.25,.78,-4.70,warm)]:curve('Continuous window cove',[(x,y+2.91,z) for x,y in roundrect(w,h,r)],.014,ma,True)
for w,d,y,ma in [(11.35,10.5,5.65,lilac),(10.65,9.8,5.62,warm)]:curve('Ceiling cove',[(x,y,z+.5) for x,z in roundrect(w,d,1.2)],.018,ma,True)
# Individually cut grout joints, fine enough to avoid a checkerboard floor.
grout=mat('Ivory grout',(.26,.24,.29),.8)
for i in range(-5,6):box('Fine grout',(.006,.001,11.3),(i*1.1,-.013,.5),grout,0)
for i in range(-4,6):box('Fine grout',(12.1,.001,.006),(0,-.012,i*1.1),grout,0)
# Furniture uses pressure-shaped meshes, with weld channels and gentle asymmetry.
def inflated(name,size,pos,m,ribs=0,cloth=False,rot=0,bake=False):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=96,ring_count=64,radius=1)
 o=bpy.context.object
 for v in o.data.vertices:
  x,y,z=v.co
  p=lambda a:math.copysign(abs(a)**.48,a)
  x,y,z=p(x),p(y),p(z)
  pinch=(.5+.5*cos((x+1)*pi*ribs))**32*.026 if ribs else 0
  # Slightly different pressure in each chamber and soft gathered weld ends.
  if ribs:
   z+=sin(x*9.7+y*2.1)*.008*(1-abs(y))*(1-abs(x))
   # A shallow seat depression and gathered edge creases, not perfect air blocks.
   if name=='Air seat':z-=.075*math.exp(-((x-.15)**2+y*y)*4)*max(z,0)
   z+=sin(y*63+x*13)*.009*abs(x)**10*(1-abs(y))
  if cloth:
   wrinkles=(sin(x*38+y*11)+sin(y*43-x*7))*.009*(abs(x)**5+abs(y)**5)
   z=z*(1-.08*(abs(x)*abs(y))**3)+wrinkles
  v.co=(x*size[0]/2,-y*size[2]/2*(1-pinch),z*size[1]/2*(1-pinch))
 o.location=xyz(pos);o.rotation_euler.z=rot
 return finish(o,name,m,bake)
def sofa_point(x,y,z):
 a=-.24;return(3.1+x*cos(a)+z*sin(a),y,-.88-x*sin(a)+z*cos(a))
for name,sz,p,r in [('Air base',(3.3,.40,1.88),(0,.29,.02),6),('Air seat',(2.75,.40,1.5),(0,.61,.17),6),('Air back',(3.2,1.24,.65),(0,1.06,-.65),7),('Left air bolster',(.70,.99,1.86),(-1.49,.79,.11),3),('Right air bolster',(.70,.99,1.86),(1.49,.79,.11),3)]:inflated(name,sz,sofa_point(*p),vinyl,r,rot=.24)
for x in [-1.20,-.80,-.40,0,.40,.80,1.20]:curve('Weld seam',[sofa_point(x,y,z) for y,z in [(.51,.88),(.77,.72),(.79,-.22),(1.12,-.32),(1.59,-.58),(1.63,-.73)]],.006,seam)
for x,z,ma,rotation in [(.68,-.10,fabric,.15),(-.80,-.10,pink,-.2)]:
 o=inflated('Satin pillow',(.83,.72,.32),sofa_point(x,1.02,z),ma,cloth=True,rot=.24+rotation,bake=True)
# Thick rug with physically modeled tufts along its entire surface.
rug=box('Woven rug',(4.4,.055,3),(2.85,.028,-.15),fabric,.025);rug.rotation_euler.z=.24
verts=[];faces=[]
for i in range(26000):
 x=random.uniform(-2.18,2.18);z=random.uniform(-1.48,1.48);a=random.random()*2*pi;h=random.uniform(.018,.045);w=.007
 wx=2.85+x*cos(-.24)+z*sin(-.24);wz=-.15-x*sin(-.24)+z*cos(-.24)
 k=len(verts);verts.extend([xyz((wx-w*cos(a),.055,wz-w*sin(a))),xyz((wx+w*cos(a),.055,wz+w*sin(a))),xyz((wx+.01*sin(a),.055+h,wz+.01*cos(a))) ]);faces.append((k,k+1,k+2))
d=bpy.data.meshes.new('Tuft pile');d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new('Lavender cut pile',d);scene.collection.objects.link(o);finish(o,o.name,fabric,False)
# Optical glass with real thickness, plus slender concentric brass edging.
def cylinder(name,r,depth,pos,m):
 bpy.ops.mesh.primitive_cylinder_add(vertices=128,radius=r,depth=depth,location=xyz(pos));return finish(bpy.context.object,name,m)
cylinder('Thick optical tabletop',1.13,.070,(-.38,.68,1.1),glass)
cylinder('Glass lower shelf',.80,.025,(-.38,.11,1.1),glass)
for r,y in [(1.13,.68),(.80,.11),(.80,.55)]:curve('Rolled chrome rim',[(-.38+r*cos(i*2*pi/128),y,1.1+r*sin(i*2*pi/128)) for i in range(128)],.009,chrome,True)
for i in range(3):
 a=i*2*pi/3
 pts=[(-.38+r*cos(a),y,1.1+r*sin(a)) for r,y in [(.69,.13),(.76,.21),(.79,.44),(.76,.64)]];curve('Crystal table support',pts,.040,glass)
# Broad heat-welded arm perimeter gives the inflatable a readable shell thickness.
for side in [-1,1]:
 pts=[sofa_point(side*1.49+.26*cos(i*2*pi/96),.79+.39*sin(i*2*pi/96),.99) for i in range(96)]
 curve('Bolster pressure weld',pts,.0045,seam,True)
# Lighting rig: warm aperture, broad cool sky, shelf and arcade spill.
def area(name,pos,target,color,power,size,size_y=None):
 d=bpy.data.lights.new(name,'AREA');d.energy=power;d.color=color;d.shape='RECTANGLE';d.size=size;d.size_y=size_y or size
 o=bpy.data.objects.new(name,d);scene.collection.objects.link(o);o.location=xyz(pos);o.rotation_euler=(Vector(xyz(target))-o.location).to_track_quat('-Z','Y').to_euler()
area('Sunset aperture',(-3,3.8,-6),(0,0,2),(1,.43,.16),430,5,2.4)
area('Cool sky',(0,5,-5),(0,1,1),(.40,.52,1),230,8,2)
area('Warm shelves',(-5.3,3,-1.5),(-2,1,0),(1,.52,.22),110,3,3)
area('Arcade cyan',(-4.1,1.8,-2),(0,0,2),(.08,.64,1),65,1.3,2)
area('Ceiling lilac',(0,5.5,0),(0,0,0),(.65,.32,1),65,8,6)
# The same low sun direction as the runtime sky, water and exterior bake.
sun=bpy.data.lights.new('Low sunset through the aperture','SUN');sun.energy=2.25;sun.color=(1,.52,.24);sun.angle=.045
ob=bpy.data.objects.new('Low sunset through the aperture',sun);scene.collection.objects.link(ob);ob.rotation_euler=Vector(xyz((30,-22,260))).to_track_quat('-Z','Y').to_euler()
# Proxy furniture participates in the bake but is not exported.
proxies=[]
for size,pos in [((1.4,2.9,1.2),(-4.1,1.45,-2.4)),((.6,.8,.6),(-2.85,.4,-3.75))]:
 o=box('Bake occluder',size,pos,plaster,.08,False);exported.remove(o);proxies.append(o)
# Occlusion proxies for the real potted foliage, giving the window edge grounded leaf shadows.
for px,pz,scale in [(-2.85,-3.75,1.45),(-2,-4.45,.85)]:
 for i in range(9):
  a=i*2.399;h=.85+i%3*.34
  bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=1,location=xyz((px+cos(a)*.3*scale,h*scale,pz+sin(a)*.3*scale)))
  o=bpy.context.object;o.name='Leaf bake occluder';o.scale=(.15*scale,.025,.44*scale);o.rotation_euler=(sin(a)*.65,cos(a)*.4,a);o.data.materials.append(plaster);proxies.append(o)
# Recalculate outward normals after sculpting and coordinate conversion.
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type=='MESH':
  o.select_set(True);bpy.context.view_layer.objects.active=o
  bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
# Join only diffuse receivers. Shared lightmap avoids seams and binds one irradiance atlas.
bpy.ops.object.select_all(action='DESELECT')
for o in baked:o.select_set(True)
bpy.context.view_layer.objects.active=baked[0];bpy.ops.object.join();receiver=bpy.context.object;receiver.name='Baked_Architecture_and_Textiles'
# Joined receivers are exported through the scene, avoiding stale object handles.
# Stale joined object references are rebuilt from scene objects below.
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.008);bpy.ops.object.mode_set(mode='OBJECT')
image=bpy.data.images.new('Sunset irradiance',width=2048,height=2048,alpha=False,float_buffer=True)
image.colorspace_settings.name='Non-Color'
for m in receiver.data.materials:
 n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=image;n.select=True;m.node_tree.nodes.active=n
scene.render.bake.use_pass_direct=True;scene.render.bake.use_pass_indirect=True;scene.render.bake.use_pass_color=False
print('BAKE_START',flush=True)
bpy.ops.object.bake(type='DIFFUSE')
image.filepath_raw=os.path.join(OUT,'irradiance.exr');image.file_format='OPEN_EXR';image.save()
print('BAKE_DONE',flush=True)
for o in proxies:bpy.data.objects.remove(o,do_unlink=True)
# Preserve the full authoring scene, its UVs, bake targets, lights and camera.
bpy.ops.object.camera_add(location=xyz((-.65,1.95,4.5)));cam=bpy.context.object;cam.rotation_euler=(Vector(xyz((0,2,-5)))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=24;scene.camera=cam
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art/blender/sunset-room.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'room.glb'),export_format='GLB',use_selection=True,export_extras=True,export_yup=True)
print('EXPORT_DONE',flush=True)
