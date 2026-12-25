"""Reference bay hero assets: editable Blender source, real geometry and Cycles land irradiance."""
import bpy, math, random, os, sys, json
from mathutils import Vector
from math import sin,cos,pi
ROOT=sys.argv[sys.argv.index('--')+1];OUT=ROOT+'/public/assets/sunset-bay';os.makedirs(OUT,exist_ok=True)
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
random.seed(6043)
# Reuse the existing UV atlas and irradiance when only hero models change.
reuse_bake='--reuse-bake' in sys.argv
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=48;scene.cycles.use_denoising=True
scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.36,.28,.49,1);scene.world.node_tree.nodes['Background'].inputs[1].default_value=.28
scene.render.bake.margin=12
lands=json.load(open(ROOT+'/art/blender/bay-layout.json'))
def xyz(x,y,z):return (x,-z,y)
def mat(name,c,rough=.7,metal=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;return m
sand=mat('Bay baked · weathered sandstone',(.36,.23,.16));grass=mat('Bay baked · tropical earth',(.10,.14,.065))
stone=mat('Bay baked · tidal stone',(.18,.135,.11));bark=mat('Palm · fibrous trunk',(.18,.12,.065),.94)
leaves=[mat('Palm · olive leaf '+str(i),(.075+i*.012,.14+i*.012,.035+i*.006),.67) for i in range(5)]
for m in leaves:
 b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Subsurface Weight'].default_value=.075;b.inputs['Subsurface Radius'].default_value=(.12,.25,.06)
metal=mat('Tower · warm anodized mullions',(.24,.20,.28),.50,.28)
glass=mat('Tower · smoked violet curtainwall',(.105,.10,.17),.43,.18)
sideglass=mat('Tower · blue recessed glazing',(.065,.08,.145),.46,.18)
lantern=mat('Tower · crown champagne stone',(.27,.20,.23),.62,.12)
windows=mat('Tower · occupied amber rooms',(.43,.27,.13),.4)
b=windows.node_tree.nodes.get('Principled BSDF');b.inputs['Emission Color'].default_value=(.65,.32,.095,1);b.inputs['Emission Strength'].default_value=.6
baked=[];hero=[]
def mesh(name,verts,faces,material):
 g=bpy.data.meshes.new(name);g.from_pydata(verts,[],faces);g.update();o=bpy.data.objects.new(name,g);scene.collection.objects.link(o);o.data.materials.append(material);return o
def cube(name,p,scale,m,bevel=0):
 x,y,z=p;w,h,d=scale
 verts=[xyz(x+sx*w/2,y+sy*h/2,z+sz*d/2) for sx,sy,sz in [(-1,-1,-1),(1,-1,-1),(1,1,-1),(-1,1,-1),(-1,-1,1),(1,-1,1),(1,1,1),(-1,1,1)]]
 o=mesh(name,verts,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)],m)
 if bevel:
  mod=o.modifiers.new('Soft manufactured edges','BEVEL');mod.width=bevel;mod.segments=3;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=mod.name)
 return o
def radius(a,l):
 phase=l['phase']
 return 1+.13*sin(a*3+phase)+.07*sin(a*5-phase)+.025*cos(a*9+phase)+l.get('erosion',0)*(.032*sin(a*11+phase*2)+.018*cos(a*17-phase)-.065*(.5+.5*cos(a*4+phase))**8)
def height(x,z,l):
 r=math.hypot((x-l['x'])/l['rx'],(z-l['z'])/l['rz']);a=math.atan2((z-l['z'])/l['rz'],(x-l['x'])/l['rx']);r/=radius(a,l)
 return -11.84+l['h']*max(0,1-r*r)**1.8+sin(x*.6)*cos(z*.5)*.12*max(0,1-r)
for idx,l in enumerate([] if reuse_bake else lands):
 verts=[];faces=[];segments=192;rings=28
 # Single center vertex avoids degenerate radial triangles.
 verts.append(xyz(l['x'],height(l['x'],l['z'],l),l['z']))
 for j in range(1,rings+1):
  r=j/rings
  for i in range(segments):
   a=i/segments*2*pi;edge=radius(a,l);x=l['x']+cos(a)*l['rx']*r*edge;z=l['z']+sin(a)*l['rz']*r*edge;y=height(x,z,l);verts.append(xyz(x,y,z))
 for i in range(segments):faces.append((0,1+i,1+(i+1)%segments))
 for j in range(rings-1):
  for i in range(segments):
   a=1+j*segments+i;b=1+j*segments+(i+1)%segments;c=b+segments;d=a+segments;faces.append((a,b,c,d))
 o=mesh('Baked land '+str(idx),verts,[tuple(reversed(f)) for f in faces],grass);o.data.materials.append(sand)
 for p in o.data.polygons:
  p.use_smooth=True
 # Assign outer shore band by radial ring, retaining a narrow irregular sandy edge.
 for p in o.data.polygons:
  v=o.data.vertices[p.vertices[0]].co
  r=math.hypot((v.x-l['x'])/l['rx'],(-v.y-l['z'])/l['rz']);a=math.atan2((-v.y-l['z'])/l['rz'],(v.x-l['x'])/l['rx']);r/=radius(a,l)
  if r>.85:p.material_index=1
 baked.append(o)
 # Rough wave-cut boulders, several scales instead of a necklace of identical pebbles.
 for i in range(0 if l.get('erosion',0) else 65):
  a=i*2.399+l['phase']
  if sin(a*3+l['phase'])>.15:continue
  edge=radius(a,l)*random.uniform(.975,1.025);x=l['x']+cos(a)*l['rx']*edge;z=l['z']+sin(a)*l['rz']*edge
  bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=random.uniform(.25,1.2),location=xyz(x,-11.9,z));o=bpy.context.object;o.name='Baked shoreline rock';o.scale=(random.uniform(.8,1.7),random.uniform(.7,1.2),random.uniform(.3,.65));o.data.materials.append(stone);baked.append(o)
 # Wave-cut outcrops: a few groups, broken shelves and small embedded stones.
 if l.get('erosion',0):
  rng=random.Random(1127+idx)
  for cluster in range(7):
   center=cluster*2.399+l['phase']
   for k in range(rng.randint(4,8)):
    a=center+rng.uniform(-.10,.10);r=rng.uniform(.89,.985);edge=radius(a,l)*r
    x=l['x']+cos(a)*l['rx']*edge;z=l['z']+sin(a)*l['rz']*edge
    size=rng.uniform(.24,.65) if k>1 else rng.uniform(.8,1.4)
    floor=height(x,z,l);vertical=size*rng.uniform(.36,.65)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=xyz(x,floor-vertical*.28,z))
    o=bpy.context.object;o.name='Embedded foreground rock shelf'
    # Blender Z is world Y. Each stone is partly buried and follows its own bank.
    for v in o.data.vertices:
     v.co*=rng.uniform(.87,1.12)
    o.scale=(size*rng.uniform(.9,1.8),size*rng.uniform(.65,1.25),vertical)
    o.rotation_euler[2]=a+rng.uniform(-.6,.6);o.data.materials.append(stone);baked.append(o)
# Palms: curved tapering trunks with leaf scars, irregular crown angles and slender twisted leaflets.
def palm(x,z,h,lean,seed):
 rng=random.Random(seed)
 banks=[l for l in lands if math.hypot((x-l['x'])/l['rx'],(z-l['z'])/l['rz']) < radius(math.atan2((z-l['z'])/l['rz'],(x-l['x'])/l['rx']),l)]
 assert banks, 'Hero palm root must lie on an actual headland'
 base=max(height(x,z,l) for l in banks)-.12
 h+=-11.6-base # Preserve the established crown elevation while grounding the root.
 heading=rng.uniform(-.5,.5);verts=[];faces=[];ns=50;nr=12
 def center(t):return Vector(xyz(x+lean*t*t,base+h*t,z+.6*sin(t*pi)*lean))
 for i in range(ns+1):
  t=i/ns;c=center(t);r=(.27*(1-t)+.13*t)*(1+.055*sin(t*ns*pi*2))
  for k in range(nr):verts.append(c+Vector((r*cos(k/nr*2*pi),r*sin(k/nr*2*pi),0)))
 for i in range(ns):
  for k in range(nr):a=i*nr+k;b=i*nr+(k+1)%nr;faces.append((a,b,b+nr,a+nr))
 trunk=mesh('Hero palm trunk '+str(seed),verts,faces,bark);hero.append(trunk)
 for p in trunk.data.polygons:p.use_smooth=True
 crown=center(1)
 for f in range(17):
  # Three crown tiers: upright spears, long arching fans, and old drooping leaves.
  # The previous equal-height 22-frond crown collapsed into a ragged umbrella.
  angle=f*2.399+rng.uniform(-.16,.16)
  if f<4:length=rng.uniform(2.3,3.6);rise=rng.uniform(3.1,4.2);droop=rng.uniform(.1,.5)
  elif f<12:length=rng.uniform(5.0,7.2);rise=rng.uniform(1.8,3.1);droop=rng.uniform(1.5,2.7)
  else:length=rng.uniform(4.6,6.3);rise=rng.uniform(.35,1.1);droop=rng.uniform(4.0,5.4)
  direction=Vector((cos(angle),sin(angle),0));side=Vector((-sin(angle),cos(angle),0));root=crown+Vector((0,0,rng.uniform(-.25,.3)))
  def mid(t):return root+direction*length*t+Vector((0,0,sin(t*pi)*rise-t*t*droop))
  vs=[];fs=[]
  # 54 paired leaflets, each gently bowed and tapered, with individual twist and length.
  for k in range(54):
   t=.035+k/54*.94;w=length*.18*sin(t*pi)**.72*(1-.24*t)*rng.uniform(.94,1.06)
   for sign in [-1,1]:
    a=mid(t);tip=a+side*w*sign+direction*(length*rng.uniform(.10,.14))+Vector((0,0,-w*rng.uniform(.3,.8)))
    start=len(vs);width=rng.uniform(.054,.075)*sin(t*pi)**.35
    for j in range(6):
     u=j/5;p=a.lerp(tip,u)+Vector((0,0,sin(u*pi)*w*.23));breadth=width*sin(u*pi)**.7
     for edge in [-1,1]:vs.append(p+direction*breadth*edge+Vector((0,0,breadth*edge*sign*.4)))
    for j in range(5):a0=start+j*2;fs.extend([(a0,a0+1,a0+3),(a0,a0+3,a0+2)])
  leaf=mesh('Hero palm frond '+str(seed)+' '+str(f),vs,fs,leaves[f%5]);hero.append(leaf)
  for p in leaf.data.polygons:p.use_smooth=True
  # Tapering central rachis.
  curve=bpy.data.curves.new('Frond rachis','CURVE');curve.dimensions='3D';curve.bevel_depth=.012;curve.bevel_resolution=1;spl=curve.splines.new('POLY');spl.points.add(17)
  for j in range(18):p=mid(j/17);spl.points[j].co=(*p,1);spl.points[j].radius=1-j/18*.85
  ob=bpy.data.objects.new('Palm rachis',curve);scene.collection.objects.link(ob);ob.data.materials.append(leaves[f%5]);bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.convert(target='MESH');hero.append(bpy.context.object);ob.select_set(False)
palm(-12,-22,26.5,2.8,11);palm(-16,-31,23,2.1,19);palm(23,-37,29,-2.2,31)
# Two different landmark silhouettes, one broad deco crown and one slender flat lantern.
def tower(x,z,w,d,h,second=False):
 base=-10.95;stages=[(0,.70,1),(.70,.84,.80),(.84,.93,.59),(.93,1,.34)] if not second else [(0,.82,1),(.82,.94,.82),(.94,1,.55)]
 for j,(lo,hi,sc) in enumerate(stages):
  hh=h*(hi-lo);hero.append(cube('Landmark glass setback',(x,base+h*lo+hh/2,z),(w*sc,hh,d*sc),glass,.1))
  hero.append(cube('Landmark crown ledge',(x,base+h*hi,z),(w*sc+.38,.20,d*sc+.38),lantern,.045))
  # Recessed vertical glass bays articulate the body at a readable metre scale.
  for sign in [-1,1]:
   hero.append(cube('Recessed blue facade bay',(x+sign*w*sc*.30,base+h*lo+hh/2,z+d*sc/2+.035),(w*sc*.15,hh-.25,.06),sideglass))
  if j>0:
   for side in [-1,1]:
    hero.append(cube('Crown corner pier',(x+side*w*sc*.46,base+h*lo+hh/2,z+d*sc*.49),(.17,hh,.20),lantern))
  columns=max(3,round(w*sc/.8));rows=int(hh/1.05)
  for face in range(4):
   for col in range(columns+1):
    offset=(col/columns-.5)*w*sc
    if face<2:pos=(x+offset,base+h*lo+hh/2,z+(1 if face==0 else -1)*d*sc/2);dims=(.14 if col%3==0 else .055,hh,.10)
    else:pos=(x+(1 if face==2 else -1)*w*sc/2,base+h*lo+hh/2,z+offset*d/w);dims=(.10,hh,.14 if col%3==0 else .055)
    hero.append(cube('Vertical curtainwall rib',pos,dims,metal))
   for row in range(rows):
    y=base+h*lo+(row+.5)*1.05
    if face<2:pos=(x,y,z+(1 if face==0 else -1)*(d*sc/2+.025));dims=(w*sc,.055,.07)
    else:pos=(x+(1 if face==2 else -1)*(w*sc/2+.025),y,z);dims=(.07,.055,d*sc)
    hero.append(cube('Horizontal curtainwall spandrel',pos,dims,metal))
    for col in range(columns):
     # Room groups share an occupancy decision across adjacent floors and bays.
     block=.5+.5*sin((row//3)*17.17+(col//2)*41.73+face*8.9+j*3.7+x)
     if block<(.83 if j==0 else .69) or (row+col+face)%11==0:continue
     offset=((col+.5)/columns-.5)*w*sc
     if face<2:pos=(x+offset,y+.35,z+(1 if face==0 else -1)*(d*sc/2+.055));dims=(w*sc/columns*.7,.58,.02)
     else:pos=(x+(1 if face==2 else -1)*(w*sc/2+.055),y+.35,z+offset*d/w);dims=(.02,.58,d*sc/columns*.7)
     hero.append(cube('Occupied warm window',pos,dims,windows))
 # Layered podium with a shaded entrance arcade, glass lobby and planted terrace.
 hero.append(cube('Landmark limestone podium',(x,base+1.4,z),(w+5,2.8,d+5),metal,.15))
 hero.append(cube('Landmark lobby glazing',(x,base+1.25,z+(d+5)/2+.04),(w+3,1.9,.12),glass))
 for k in range(7):hero.append(cube('Lobby arcade column',(x+(k/6-.5)*(w+4),base+1.3,z+(d+5)/2+.20),(.18,2.6,.35),metal))
 hero.append(cube('Podium terrace parapet',(x,base+3.1,z+(d+5)/2),(w+5,.35,.22),metal))
 if not second:
  bpy.ops.mesh.primitive_cone_add(vertices=8,radius1=w*.15,radius2=.1,depth=4,location=xyz(x,base+h+2,z));o=bpy.context.object;o.data.materials.append(metal);hero.append(o)
  hero.append(cube('Needle spire',(x,base+h+6,z),(.11,8,.11),metal))
 else:
  # A slim luminous lantern and needle distinguishes the second landmark.
  hero.append(cube('Second crown lantern',(x,base+h+1.1,z),(w*.30,2.2,d*.30),sideglass,.08))
  for dx in [-1,1]:
   hero.append(cube('Lantern frame',(x+dx*w*.16,base+h+1.25,z+d*.16),(.14,2.5,.14),lantern))
  hero.append(cube('Lantern cap',(x,base+h+2.35,z),(w*.4,.22,d*.4),lantern,.04))
  hero.append(cube('Second needle',(x,base+h+4.1,z),(.09,3.5,.09),metal))
tower(74,-258,11.4,10,68);tower(111,-281,8.4,8.4,54,True)
print('BAY_MODELS_COMPLETE',flush=True)
# Join hero meshes per material (preserving palm vs tower names for live wind).
for family in ['Palm','Tower']:
 for material in list(bpy.data.materials):
  if not material.name.startswith(family):continue
  objs=[o for o in list(scene.objects) if o.type=='MESH' and o.data.materials and o.data.materials[0]==material]
  if not objs:continue
  bpy.ops.object.select_all(action='DESELECT')
  for o in objs:o.select_set(True)
  bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();objs[0].name=family+' hero '+material.name
if reuse_bake:
 # Load only the terrain object, preserving the exact atlas used by land-light.exr.
 with bpy.data.libraries.load(ROOT+'/art/blender/sunset-bay.blend',link=False) as (data_from,data_to):
  data_to.objects=['Bay_Cycles_Terrain']
 for terrain in data_to.objects:
  if terrain:scene.collection.objects.link(terrain)
 print('BAY_REUSED_TERRAIN_AND_BAKE',flush=True)
else:
 # Join terrain and rock bake receivers, unwrap shared atlas.
 bpy.ops.object.select_all(action='DESELECT')
 for o in baked:o.select_set(True)
 bpy.context.view_layer.objects.active=baked[0];bpy.ops.object.join();terrain=bpy.context.object;terrain.name='Bay_Cycles_Terrain'
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.006);bpy.ops.object.mode_set(mode='OBJECT')
 import bmesh
 bm=bmesh.new();bm.from_mesh(terrain.data)
 for face in bm.faces:
  if terrain.data.materials[face.material_index] in [grass,sand] and face.normal.z<0:face.normal_flip()
 bm.normal_update();bm.to_mesh(terrain.data);bm.free();terrain.data.update()
 assert all(p.normal.z > .7 for p in terrain.data.polygons if terrain.data.materials[p.material_index] in [grass,sand]), 'Terrain normals must face upward before baking'
 light=bpy.data.lights.new('Golden hour sun','SUN');light.energy=3.0;light.color=(1,.55,.28);light.angle=.06;o=bpy.data.objects.new('Golden hour sun',light);scene.collection.objects.link(o);o.rotation_euler=Vector(xyz(30,-22,260)).to_track_quat('-Z','Y').to_euler()
 image=bpy.data.images.new('Bay irradiance',width=2048,height=2048,float_buffer=True);image.colorspace_settings.name='Non-Color'
 for slot in terrain.material_slots:
  nodes=slot.material.node_tree.nodes;n=nodes.new('ShaderNodeTexImage');n.image=image;nodes.active=n
 scene.render.bake.use_pass_direct=True;scene.render.bake.use_pass_indirect=True;scene.render.bake.use_pass_color=False
 bpy.ops.object.select_all(action='DESELECT');terrain.select_set(True);bpy.context.view_layer.objects.active=terrain
 print('BAY_BAKE_START',flush=True)
 bpy.ops.object.bake(type='DIFFUSE');image.filepath_raw=OUT+'/land-light.exr';image.file_format='OPEN_EXR';scene.render.image_settings.file_format='OPEN_EXR';scene.render.image_settings.color_depth='16';image.save()
bpy.ops.wm.save_as_mainfile(filepath=ROOT+('/art/blender/sunset-bay-hero-v11.blend' if reuse_bake else '/art/blender/sunset-bay.blend'))
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT+'/bay.glb',export_format='GLB',use_selection=True,export_yup=True,export_materials='EXPORT',export_extras=True)
print('BAY_EXPORT_DONE')
