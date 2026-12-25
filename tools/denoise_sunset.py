import bpy,sys,os
root=sys.argv[sys.argv.index('--')+1];out=os.path.join(root,'public/assets/sunset-baked')
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=1
s.render.resolution_x=16;s.render.resolution_y=16;s.render.resolution_percentage=100
bpy.ops.object.camera_add();s.camera=bpy.context.object
s.use_nodes=True;n=s.node_tree.nodes;n.clear()
im=n.new('CompositorNodeImage');im.image=bpy.data.images.load(os.path.join(out,'irradiance.exr'))
d=n.new('CompositorNodeDenoise');s.node_tree.links.new(im.outputs['Image'],d.inputs['Image'])
f=n.new('CompositorNodeOutputFile');f.base_path=out;f.file_slots[0].path='irradiance-clean-'
f.format.file_format='OPEN_EXR';f.format.color_depth='16';f.format.color_mode='RGB';f.format.exr_codec='ZIP';s.node_tree.links.new(d.outputs['Image'],f.inputs[0])
bpy.ops.render.render()
os.replace(os.path.join(out,'irradiance-clean-0001.exr'),os.path.join(out,'irradiance.exr'))
print('DENOISE_DONE')
