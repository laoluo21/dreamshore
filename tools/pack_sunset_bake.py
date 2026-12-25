import bpy,sys,os,json
root=sys.argv[sys.argv.index('--')+1]
p=os.path.join(root,'public/assets/sunset-baked/irradiance.exr')
im=bpy.data.images.load(p)
sc=bpy.context.scene;sc.render.image_settings.file_format='OPEN_EXR';sc.render.image_settings.color_depth='16';sc.render.image_settings.color_mode='RGB';sc.render.image_settings.exr_codec='ZIP'
im.save_render(p+'.tmp.exr',scene=sc);os.replace(p+'.tmp.exr',p)
samples=list(im.pixels)[::16]
print(json.dumps({'samples':len(samples),'min':min(samples),'max':max(samples),'mean':sum(samples)/len(samples),'bytes':os.path.getsize(p)}))
