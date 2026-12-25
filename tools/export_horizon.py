"""Open art/blender/horizon-room.blend in background mode and run this exporter.
Edits apply to the export copy only.  Re-run this file after hand-editing the blend.
"""
from pathlib import Path
import bpy as b, os
from mathutils import Matrix
root=Path(__file__).resolve().parents[1]
out=root/'public/assets/horizon'
out.mkdir(parents=True,exist_ok=True)
sc=b.context.scene
sc.frame_set(1)
def select(objects):
 b.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 b.context.view_layer.objects.active=objects[0]
def join(objects):
 select(objects)
 if len(objects)>1:b.ops.object.join()
 return b.context.object
def planar(o):
 # Export the atlas as TEXCOORD_0 even if these meshes started as primitives.
 while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
 o.data.uv_layers.new(name='Baked')
for o in list(sc.objects):
 if o.name in ('风撩起白窗纱','屏幕'):b.data.objects.remove(o,do_unlink=True)
select([o for o in sc.objects if o.type in ('CURVE','MESH')])
b.ops.object.convert(target='MESH')
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
receivers=('地面','左侧墙','右侧墙','门侧墙','门顶','窗顶','天花','包边','右窗边墙','抬高窗台','白色窗台','圆角云纹地毯','床垫','柔软蓝毯','蓬松棉被','床头围板','软包床头','海盐蓝衣柜门','收纳柜','展台','大圆角','圆角右上')
def tag(o):
 if o.name.startswith(receivers):return 'Lightmap'
 if o.name.startswith('耳机') or o.name.startswith('耳罩') or o.name=='支杆':return 'Phones'
 if o.name.startswith(('叶片','叶柄','羽叶','藤叶','垂藤')):return 'Leaves'
 if o.name.startswith('一整块'):return 'Desk'
 if o.name.startswith('一体透明'):return 'Chair'
 if o.name.startswith('玻璃吊灯'):return 'Orb'
 if o.name.startswith('蓝水晶电脑'):return 'Mac'
 if o.name.startswith('透明') or o.name in ('底座','底座.001'):return 'Cabinet'
 if o.name.startswith('软垫'):return 'Cushions'
 return 'Furniture'
groups={}
for o in list(sc.objects):
 if o.type!='MESH' or not o.data.polygons:continue
 for a in list(o.data.uv_layers):o.data.uv_layers.remove(a)
 key=tag(o)
 groups.setdefault(key,[]).append(o)
merged={}
for key,objs in groups.items():
 obj=join(objs);obj.name=key;merged[key]=obj
 print('BATCH',key,len(objs),len(obj.data.vertices),flush=True)
gi=merged['Lightmap']
select([gi]);planar(gi)
b.ops.object.mode_set(mode='EDIT')
b.ops.mesh.select_all(action='SELECT')
b.ops.uv.smart_project(angle_limit=1.15,island_margin=.0025,scale_to_bounds=True)
b.ops.object.mode_set(mode='OBJECT')
if not os.getenv('MESH_ONLY'):
 prefs=b.context.preferences.addons['cycles'].preferences
 try:
  prefs.compute_device_type='METAL';prefs.refresh_devices()
  for d in prefs.devices:d.use=d.type=='METAL'
  if any(d.use for d in prefs.devices):sc.cycles.device='GPU'
 except:pass
 sc.cycles.samples=int(os.getenv('SAMPLES','56'))
 sc.cycles.max_bounces=4;sc.cycles.diffuse_bounces=3;sc.cycles.glossy_bounces=1
 sc.cycles.use_adaptive_sampling=True;sc.render.bake.margin=6
 sc.render.bake.margin_type='EXTEND'
 sc.cycles.transparent_max_bounces=22
 # Make transparent fixtures transmit sunlight during the bake.
 for n in ('桌板 • 水青透明亚克力','青玻璃切边'):
  t=b.data.materials[n].node_tree;transparent=t.nodes.new('ShaderNodeBsdfTransparent')
  transparent.inputs[0].default_value=(.897,.936,.961,1)
  t.links.new(transparent.outputs[0],t.nodes['Material Output'].inputs[0])
 if not os.getenv('SKIP_ATLAS'):
  img=b.data.images.new('Diffuse only',width=2048,height=2048,alpha=False,float_buffer=True)
  img.colorspace_settings.name='Non-Color'
  for m in gi.data.materials:
   t=m.node_tree;tex=t.nodes.new('ShaderNodeTexImage');tex.image=img
   for n in t.nodes:n.select=False
   tex.select=True;t.nodes.active=tex
  print('START CYCLES',flush=True)
  b.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},use_clear=True)
  sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=-2.
  sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=98;sc.render.image_settings.color_mode='RGB'
  # Denoise the indirect illumination before applying the 4x radiance scale and sRGB curve.
  sc.use_nodes=True
  tree=sc.node_tree;tree.nodes.clear()
  source=tree.nodes.new('CompositorNodeImage');source.image=img
  clean=tree.nodes.new('CompositorNodeDenoise')
  writer=tree.nodes.new('CompositorNodeOutputFile');writer.base_path=str(out)
  writer.file_slots[0].path='light_';writer.format.file_format='JPEG';writer.format.quality=96
  tree.links.new(source.outputs['Image'],clean.inputs[0])
  tree.links.new(clean.outputs[0],writer.inputs[0])
  sc.render.resolution_x=sc.render.resolution_y=16;sc.render.resolution_percentage=100;sc.cycles.samples=1
  b.ops.render.render()
  os.replace(out/'light_0001.jpg',out/'sun.jpg')
  print('BAKED',flush=True)
 # Bake on the small curved parts without dozens of texture islands. Keep the
 # linear irradiance in COLOR_0 and retain analytic reflections in the game.
 import numpy as np
 objects=[merged[n] for n in ('Furniture','Phones','Leaves','Cushions')]
 select(objects)
 for o in objects:
  attr=o.data.color_attributes.new(name='Bounce',type='FLOAT_COLOR',domain='CORNER')
  o.data.color_attributes.active_color=attr
 sc.cycles.samples=44
 b.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS',use_clear=True)
 for o in objects:
  attr=o.data.color_attributes.active_color
  values=np.empty(len(attr.data)*4,dtype='float32');attr.data.foreach_get('color',values)
  v=values.reshape((-1,4))
  print('IRRADIANCE',o.name,np.percentile(v[:,0],[5,25,50,90,97,99]),flush=True)
  # Reduce Monte Carlo speckles on upholstery and curved plastics. Shared
  # vertex lighting also lets the glTF writer weld duplicate corner samples.
  geom=o.data
  indices=np.empty(len(geom.loops),dtype=np.int32);geom.loops.foreach_get('vertex_index',indices)
  samples=np.zeros((len(geom.vertices),4),dtype=np.float32)
  v[:,3]=1
  np.add.at(samples,indices,v)
  samples/=np.maximum(1,samples[:,3:4])
  edges=np.empty(2*len(geom.edges),dtype=np.int32);geom.edges.foreach_get('vertices',edges)
  a=edges[::2];bidx=edges[1::2]
  for step in range(4 if o.name=='Cushions' else 2):
   acc=np.zeros_like(samples)
   np.add.at(acc,a,samples[bidx]);np.add.at(acc,bidx,samples[a])
   samples=samples*.55+.45*acc/np.maximum(1,acc[:,3:4])
  samples[:,:3]=np.clip(samples[:,:3]*.25,0,1);samples[:,3]=1
  print('MERGED',o.name,np.percentile(samples[:,0],[5,25,50,90,97,99]),flush=True)
  attr.data.foreach_set('color',samples[indices].ravel())
for o in merged.values():
 o.hide_render=False
# Preserve names and base colours. Dielectrics, transmission and cloth are set at runtime.
for m in b.data.materials:
 if not m.use_nodes:continue
 p=m.node_tree.nodes.get('Principled BSDF')
 if p:
  m.roughness=p.inputs['Roughness'].default_value;m.metallic=p.inputs['Metallic'].default_value
 m.use_nodes=False
select(list(merged.values()))
b.ops.export_scene.gltf(filepath=str(out/'room.glb'),export_format='GLB',use_selection=True,export_yup=True,export_texcoords=True,export_normals=True,export_vertex_color='ACTIVE',export_materials='EXPORT',export_animations=False)
print('EXPORTED',flush=True)
