"""Build the editable model of room 11 in Blender 4.5, in metres.
Coordinates are relative to the lens. The last step moves the lens to the in-game entrance.
"""
import bpy as b, os, random
from mathutils import Vector, Matrix
from math import *
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'public/assets/lagoon'
out.mkdir(parents=True,exist_ok=True)
A,F,H,cy,camx,camy=0,1430,1.28,700,0,0
rng=random.Random(127); rnd=rng.random
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.render.resolution_x=896;sc.render.resolution_y=1582;sc.render.resolution_percentage=int(os.getenv('SIZE','50'))
sc.render.image_settings.file_format='PNG'
sc.cycles.samples=int(os.getenv('SAMPLES','20'));sc.cycles.use_denoising=True
sc.cycles.max_bounces=6;sc.cycles.diffuse_bounces=2;sc.cycles.glossy_bounces=3;sc.cycles.transmission_bounces=5;sc.cycles.transparent_max_bounces=14;sc.cycles.sample_clamp_indirect=3
sc.cycles.use_adaptive_sampling=True
try:
 p=b.context.preferences.addons['cycles'].preferences;p.compute_device_type='METAL';p.refresh_devices()
 for item in p.devices:item.use=item.type=='METAL'
 if any(d.use for d in p.devices):sc.cycles.device='GPU'
except:pass
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy';sc.view_settings.exposure=.71
sc.world=b.data.worlds.new('Cool skylight');sc.world.use_nodes=True
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.32,.62,1,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.72
def group(name):
 global coll
 coll=b.data.collections.new(name);sc.collection.children.link(coll)
def link(obj):
 for c in list(obj.users_collection):c.objects.unlink(obj)
 coll.objects.link(obj)
 return obj
group('00   /   参考机位与日光')
cd=b.data.cameras.new('蓝海眠室 • 896 × 1582');cd.sensor_fit='VERTICAL';cd.sensor_height=36
cd.lens=36*F/1582;cd.shift_y=(cy-791)/1582;cd.clip_end=4000;cd.clip_start=.03
cam=b.data.objects.new('靠床尾 · 构图试验',cd);link(cam);cam.location=(camx,camy,H);cam.rotation_euler=(pi/2,0,A);sc.camera=cam
def solar(name,typ,pos,target,power,col,size):
 l=b.data.lights.new(name,typ);l.energy=power;l.color=col
 if typ=='AREA':l.shape='DISK';l.size=size
 else:l.angle=size
 o=link(b.data.objects.new(name,l));o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 return o
solar('01   /   透过波浪的阳光','SUN',(.98,4.4,6.7),(0,0,0),5.9,(.92,.961,1),.095)
solar('02   /   珊瑚礁反射','AREA',(-2.2,5.4,2.3),(-.8,2,.63),184,(.37,.68,1),3.8)
solar('03   /   右舷柔光','AREA',(3.46,1.36,2.45),(-1,2.2,1.09),120,(.46,.72,1),3.3)
def rgb(h):
 if type(h)!=str:return (*h,1) if len(h)==3 else h
 return tuple((int(h.lstrip('#')[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1.,)
def mat(name,col,rough=.45,metal=0,glow=0,trans=0,clear=0):
 m=b.data.materials.new(name);m.diffuse_color=rgb(col);m.use_nodes=True
 tree=m.node_tree;n=tree.nodes;P=n['Principled BSDF'];links=tree.links
 for key,value in [('Base Color',rgb(col)),('Roughness',rough),('Metallic',metal),('Transmission Weight',trans),('Emission Color',rgb(col)),('Emission Strength',glow)]:P.inputs[key].default_value=value
 if clear:
  tr=n.new('ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.967,.991,1,1)
  lw=n.new('ShaderNodeLayerWeight');lw.inputs[0].default_value=.5
  f=n.new('ShaderNodeMath');f.operation='POWER';f.inputs[1].default_value=2.80;links.new(lw.outputs['Facing'],f.inputs[0])
  sub=n.new('ShaderNodeMath');sub.operation='SUBTRACT';sub.inputs[0].default_value=clear;links.new(f.outputs[0],sub.inputs[1])
  mix=n.new('ShaderNodeMixShader');links.new(sub.outputs[0],mix.inputs[0]);links.new(P.outputs[0],mix.inputs[1]);links.new(tr.outputs[0],mix.inputs[2]);links.new(mix.outputs[0],n['Material Output'].inputs[0])
 return m
def selflit(name,col,power=1):
 m=mat(name,col)
 t=m.node_tree;em=t.nodes.new('ShaderNodeEmission');em.inputs[0].default_value=rgb(col);em.inputs[1].default_value=power
 t.links.new(em.outputs[0],t.nodes['Material Output'].inputs[0]);return m
def grain(m,scale,amount,distance):
 t=m.node_tree;n=t.nodes;L=t.links
 noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=scale;noise.inputs['Detail'].default_value=3
 L.new(n.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs[0])
 bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=amount;bump.inputs['Distance'].default_value=distance
 L.new(noise.outputs[0],bump.inputs['Height']);L.new(bump.outputs[0],n['Principled BSDF'].inputs['Normal'])
 return m
white=mat('冷白烤漆','f1f6ff',.23,.06);porcelain=mat('陶瓷白','f3f3f1',.27)
wallmat=mat('珍珠色墙面','e3edf3',.44);chrome=mat('镀铬','c6dded',.15,.91)
glass=mat('桌板 • 水青透明亚克力','c5eefa',.036,.11,0,.78,.964)
edge=mat('青玻璃切边','2485ab',.068,.51,.008,.27,.06)
glow=mat('线性灯','c3edff',.19,0,3)
veil=mat('透风白纱','ffffff',.82,0,.44,.04,.52)
blue=mat('湖蓝色配件','479ed4',.28,.12);cobalt=mat('深蓝饰面','15416c',.24,.21)
dark=mat('滚轮和屏幕压条','091a30',.4,.1)
linen=grain(mat('被套 • 白棉','f7faff',.78),150,.24,.006)
plaid=grain(mat('薄毯 • 海蓝','88bbe4',.77),180,.24,.004)
def finish(o,name,m,bevel=0,smooth=False):
 link(o);o.name=name
 if m:o.data.materials.append(m)
 if smooth or bevel:
  for p in o.data.polygons:p.use_smooth=True
 if bevel:
  q=o.modifiers.new('圆润切边','BEVEL');q.width=bevel;q.segments=3;q.harden_normals=True
  o.modifiers.new('平面反光','WEIGHTED_NORMAL')
 return o
def box(name,pos,size,m,bevel=0,ang=0):
 b.ops.mesh.primitive_cube_add(size=1,location=pos);o=b.context.object;o.data.transform(Matrix.Diagonal((*size,1)))
 o.rotation_euler[2]=ang;return finish(o,name,m,bevel)
def ball(name,pos,size,m,rot=(0,0,0),seg=24):
 b.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=max(6,seg//2),location=pos)
 o=b.context.object;o.scale=size;o.rotation_euler=rot;return finish(o,name,m,0,True)
def tube(name,p,q,r,m,r2=None,bevel=0,n=20):
 d=Vector(q)-Vector(p)
 b.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=r if r2 is None else r2,depth=d.length,location=(Vector(q)+Vector(p))*.5)
 o=b.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();return finish(o,name,m,bevel,True)
def line(name,pts,r,m,cyclic=False):
 c=b.data.curves.new(name,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=1;c.resolution_u=1
 s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=cyclic
 s.points.foreach_set('co',[i for pt in pts for i in (*pt,1)])
 ob=link(b.data.objects.new(name,c));c.materials.append(m);return ob
def grid(name,nu,nv,fn,m,solid=0,smooth=True):
 v=[fn(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)]
 fs=[(k,k+1,k+nu+2,k+nu+1) for j in range(nv) for i in range(nu) for k in [j*(nu+1)+i]]
 mesh=b.data.meshes.new(name);mesh.from_pydata(v,[],fs);mesh.update()
 o=finish(b.data.objects.new(name,mesh),name,m,0,smooth)
 if solid: mod=o.modifiers.new('实体厚度','SOLIDIFY');mod.thickness=solid
 return o
def rr(name,center,w,h,depth,radius,m,angle=0,bv=.006):
 # Rounded front panel with a separate depth.
 pts=[]
 for i,(dx,dz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
  for j in range(9):
   a=i*pi/2+j*pi/16
   pts.append(((w/2-radius)*dx+radius*cos(a),(h/2-radius)*dz+radius*sin(a)))
 v=[Vector(center)+Matrix.Rotation(angle,3,'Z')@Vector((x,y,z)) for y in [-depth/2,depth/2] for x,z in pts]
 L=len(pts);fs=[tuple(range(L)),tuple(range(2*L-1,L-1,-1))]+[(j,j+L,(j+1)%L+L,(j+1)%L) for j in range(L)]
 mesh=b.data.meshes.new(name);mesh.from_pydata(v,[],fs);mesh.update()
 return finish(b.data.objects.new(name,mesh),name,m,bv)
def pillow(x,y,z,w,d,h,m,ang=.0,tilt=0):
 def pt(u,v):
  a=2*pi*u;q=pi*(v-.5)
  def soft(r,k=.355):return copysign(abs(r)**k,r)
  X=soft(cos(a))*w*.5*soft(cos(q));Y=soft(sin(a))*d*.5*soft(cos(q))
  Z=h*.5*soft(sin(q),.72)+.011*sin(38*a+q)*abs(cos(q))**5
  return Vector((x,y,z))+Matrix.Rotation(ang,3,'Z')@Matrix.Rotation(tilt,3,'X')@Vector((X,Y,Z))
 grid('软垫',52,22,pt,m)
 line('滚边缝线',[pt(i/96,.5) for i in range(96)],.005,white,True)
leaves=[mat('叶绿 '+str(i),c,.4) for i,c in enumerate(['35764b','67a93c','8baa3e','216044','357f42'])]
def plant(x,y,z,s=1,palm=False):
 tube('陶盆',(x,y,z),(x,y,z+.172*s),.072*s,porcelain,.093*s,.01*s,36)
 tube('花盆托盘',(x,y,z+.004*s),(x,y,z+.017*s),.074*s,porcelain,.086*s,.004*s,32)
 line('陶盆卷边',[(x+.09*s*cos(a*pi/20),y+.09*s*sin(a*pi/20),z+.17*s) for a in range(40)],.005*s,porcelain,True)
 tube('土',(x,y,z+.17*s),(x,y,z+.174*s),.083*s,dark,n=36)
 for i in range(15 if palm else 16):
  a=i*2.4+.13*rnd();k=.28+rnd()*.72
  height=(.56 if not palm else .674)*s*(1.08-.46*k)*(.68+.42*rnd())
  reach=(.327 if not palm else .409)*k*s
  def pt(t,w):
   mid=sin(t*pi)**.74
   width=(.052 if not palm else .005)*s*mid*(.92+.08*cos(t*6.283))
   rr=reach*t**1.4
   return (x+cos(a)*rr+sin(a)*w*width,y+sin(a)*rr-cos(a)*w*width,z+.172*s+height*(t+.286*sin(pi*t)-.384*k*t*t)-abs(w)*width*.43+width*.18*sin(9*t))
  line('叶柄',[pt(t/10,0) for t in range(8)],.0019*s,leaves[0])
  grid('叶片',16,4,lambda u,v:pt(.27+.73*u,v*2-1),leaves[i%5])
  if palm:
   for j in range(7,23):
    u=j/26;p=Vector(pt(u,0));a0=Vector(pt(u+.016,0))
    for sign in (-1,1):
     l=(1.20-u)*s*.169
     vec=Vector((cos(a)*.51+sign*sin(a),sin(a)*.51-sign*cos(a),-.45))*l
     grid('羽叶',4,1,lambda t,v:p.lerp(a0,v*(1-t**1.5))+vec*t+Vector((0,0,l*.25*sin(t*pi))),leaves[(i+j)%5])

group('01   /   海下观景舱 · 三面舷窗')
pool=mat('冰蓝烤漆','ccebf5',.2,.18)
sky=mat('湖水软垫','87bfeb',.69)
floor=mat('抛光微晶石','f1f5ff',.06,.1)
amber=mat('蜂蜜夜灯','ffcc80',.14,.04,1.7)
gold=mat('香槟金','db9950',.24,.8)
steel=mat('蓝钢','347890',.143,.85)
def poly(name,pts,m):
 mesh=b.data.meshes.new(name);mesh.from_pydata(pts,[],[list(range(len(pts)))]);mesh.update()
 return finish(b.data.objects.new(name,mesh),name,m)
def ring(name,x,y,z,r,thick,m):
 line(name,[(x+r*cos(a*pi/40),y+r*sin(a*pi/40),z) for a in range(80)],thick,m,True)
def frame(w,h,r):
 return [((w/2-r)*dx+r*cos(a),(h/2-r)*dz+r*sin(a)) for i,(dx,dz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(13) for a in [i*pi/2+j*pi/24]]
def bridge(name,a,b,m,smooth=False):
 n=len(a)
 pts=a+b;fs=[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]
 if name=='天花板':fs=[f[::-1] for f in fs]
 mesh=sc_mesh(name,pts,fs)
 return finish(mesh,name,m,0,smooth)
def sc_mesh(name,pts,faces):
 m=b.data.meshes.new(name);m.from_pydata(pts,[],faces);m.update();return b.data.objects.new(name,m)
perimeter=[(-3.86,-1.98),(3.86,-1.98),(3.86,4.54),(1.59,6.74),(-1.23,5.00),(-3.86,3.94)]
poly('地面',[(x,y,0.) for x,y in perimeter],floor)
for x in (-2.453,2.453):
 box('门侧墙',(x,-1.984,1.84),(2.814,.145,3.68),wallmat)
box('门顶',(0,-1.983,3.59),(2.386,.143,.105),wallmat)
def crown(y):return .536*max(0.,(4.54-y)/6.52)**2.6
def hull(p,q,left,right,sill,top,r,ledge=False):
 a=atan2(q[1]-p[1],q[0]-p[0]);w=dist(p,q);ux,uy=cos(a),sin(a)
 def loc(u,d,z):return p[0]+u*ux-d*uy,p[1]+u*uy+d*ux,z
 def opening(k,d):return [loc((w+left-right)/2+x,d,(sill+top)/2+z) for x,z in frame(w-left-right+2*k,top-sill+2*k,r+k)]
 def surround(d):
  return [loc(x,d,z) for x,z in [(w+.025,3.257+crown(q[1])),(-.025,3.257+crown(p[1])),(-.025,-.01),(w+.025,-.01)] for j in range(13)]
 bridge('舷窗外壁',surround(0),opening(.041,0),wallmat)
 bridge('边框切面',opening(.041,0),opening(.008,-.016),white)
 bridge('镜面窗框',opening(.008,-.016),opening(-.012,.061),chrome,True)
 bridge('门窗内壁',opening(-.012,.061),opening(-.01,.112),pool)
 for k,d,th,m in [(.044,-.002,.006,steel),(.025,-.012,.012,chrome),(.003,-.024,.0065,white),(-.01,.042,.009,chrome),(-.009,.061,.006,steel)]:
  line('弧形收口',opening(k,d),th,m,True)
 if ledge:
  box('抬高窗台',loc(w/2,-.164,sill*.5),(w+.009,.337,sill),white,.024,a)
  box('白色窗台',loc(w/2,-.182,sill+.005),(w+.015,.364,.046),porcelain,.019,a)
  line('悬浮灯带',[loc(u,-.332,sill-.046) for u in (.01,w-.01)],.009,glow)
 else:
  box('海蓝踢脚线',loc(w/2,-.03,.05),(w,.07,.102),pool,.02,a)
  line('踢脚线收边',[loc(u,-.05,.104) for u in (0,w)],.006,chrome)
# Counter-clockwise facade, the normal on the left points indoors.
hull(perimeter[1],perimeter[2],1.65,.21,.31,3.094,.42,True)
hull(perimeter[2],perimeter[3],.15,.19,.156,2.98,.32)
hull(perimeter[3],perimeter[4],.15,.627,.131,3.022,.298)
hull(perimeter[4],perimeter[5],.083,.152,.448,3.085,.344)
hull(perimeter[5],perimeter[0],.149,1.53,.678,3.084,.411,True)
# The ceiling steps up around the shared taller doorway.
box('门顶',(0,-1.99,3.732),(7.778,.166,.136),wallmat,.019)
# A rounded, recessed glass roof follows the bends of the front windows.
def ceiling(k,z):
 pts=[]
 for i,pt in enumerate(perimeter):
  last,here,nxt=[Vector(perimeter[j%len(perimeter)]) for j in [i-1,i,i+1]]
  s=(last-here).normalized();t=(nxt-here).normalized()
  center=here+(s+t).normalized()*k/sin(s.angle(t)*.5)
  # A re-entrant corner has its short bisector pointing out to sea.
  if s.x*t.y-s.y*t.x>0:center=here-(center-here)
  if i in (0,1):center.y+=.10
  for j in range(17):
   a=j/16;turn=center+(.812+k*.13)*((1-a)**2*s+a*a*t)
   pts.append((*turn,z+crown(turn.y)))
 return pts
outside=[(x,y,3.252+crown(y)) for x,y in perimeter for j in range(17)]
bridge('天花板',outside,ceiling(.684,3.252),wallmat)
bridge('天窗镀铬侧边',ceiling(.684,3.251),ceiling(.676,3.322),chrome,True)
for k,z,r,m in [(.684,3.252,.015,chrome),(.685,3.259,.007,steel),(.676,3.322,.011,chrome),(.674,3.329,.005,glow)]:
 line('环形天窗收口',ceiling(k,z),r,m,True)
# Top infill and sill under the cylindrical vitrine.
a=atan2(1.74,2.82)
box('抬高窗台',(-.596,5.11,.244),(1.51,.45,.488),white,.028,a)
box('白色窗台',(-.598,5.091,.488),(1.55,.48,.044),porcelain,.02,a)
group('02   /   通高玻璃展柜 · 月灯')
px,py=-.91,4.736
def barrel(x,y,r,low,hi):
 grid('水晶柱',96,1,lambda u,v:(x+r*cos(2*pi*u),y+r*sin(2*pi*u),low+(hi-low)*v),glass)
 for i in range(4):
  a=pi*i/2+.02
  line('展柱竖棱',[(x+r*cos(a),y+r*sin(a),z) for z in (low,hi)],.0016,chrome)
 for z in (low,hi):
  tube('柱座',(x,y,z-.021),(x,y,z+.02),r+.025,chrome,bevel=.013,n=64)
  ring('柱座灯边',x,y,z+.017,r+.018,.005,glow)
 for z in [1.413,1.855,2.312]:
  tube('玻璃托盘',(x,y,z-.02),(x,y,z+.013),r-.004,glass,bevel=.012,n=60)
  ring('圆盘银边',x,y,z-.008,r-.003,.005,chrome)
  ring('圆盘内棱',x,y,z+.01,r-.01,.003,edge)
barrel(px,py,.197,.502,3.257)
tube('金色灯座',(px,py,1.869),(px,py,1.905),.073,gold,.047,.006)
tube('灯芯',(px,py,1.891),(px,py,1.986),.011,gold,.007)
ball('吹制玻璃球',(px,py,1.979),(.092,)*3,glass,seg=48)
ball('琥珀球灯',(px,py,1.987),(.068,)*3,amber,seg=40)
tube('金色底碗',(px,py-.058,1.894),(px,py-.058,1.969),.009,gold,.034,.006)
plant(px,py,2.329,.533)
plant(-.536,4.928,.514,.965,True)
plant(-1.44,4.527,0,2.266,True)
barrel(1.774,6.124,.183,.048,3.245)


def orient(x,y,a):
 t=Matrix.Translation((x,y,0)) @ Matrix.Rotation(a,4,'Z')
 b.context.view_layer.update()
 for obj in coll.objects:obj.matrix_world=t@obj.matrix_world
group('03   /   透明书桌与悬臂椅')
box('一整块透明台面',(-1.09,.3425,.709),(2.18,.685,.043),glass,.022)
line('光沿前缘滑过',[(-2.153,-.001,.715),(-.02,-.001,.715)],.0045,edge)
for x in [-2.13,-1.999,-0.777,-0.389]:
 box('透明侧板',(x,.348,.36),(.022,.615,.66),glass,.009)
 for y in [.046,.65]:tube('切边',(x,y,.034),(x,y,.68),.0048,edge,n=12)
for x,w in [(-2.06,.167),(-0.590,.41)]:
 box('底座',(x,.35,.035),(w,.63,.032),glass,.014)
 for z in (.022,.045):
  line('底座内棱',[(x+dx*w*.475,.35+dy*.305,z) for dx,dy in [(1,1),(1,-1),(-1,-1),(-1,1)]],.005,edge,True)
 for dx in [-1,1]:
  for dy in [-1,1]:tube('防滑脚',(x+dx*w*.385,.35+dy*.27,0),(x+dx*w*.385,.35+dy*.27,.021),.019,chrome,bevel=.002)
for i in range(3):
 z=.155+i*.207
 box('透明抽屉',(-0.588,.068,z),(.371,.016,.195),glass,.007)
 box('透明搁板',(-0.588,.342,z-.091),(.38,.575,.014),glass,.005)
 line('抽屉边',[(-0.774,.052,z-.086),(-0.404,.052,z-.086)],.0048,edge)
 for x in [-0.764,-0.413]:
  line('抽屉导轨',[(x,.064,z-.081),(x,.611,z-.081)],.0056,chrome)
  box('透明抽屉侧唇',(x,.337,z-.062),(.011,.543,.047),glass,.005)
  tube('水晶止挡',(x,.083,z-.068),(x,.083,z-.021),.008,edge)
 box('透明抽屉后唇',(-0.588,.604,z-.042),(.356,.009,.078),glass,.004)
 tube('拉手',(-0.631,.025,z+.037),(-0.540,.025,z+.037),.012,chrome,bevel=.003)
 for x in [-0.621,-0.550]:tube('固定柱',(x,.028,z+.037),(x,.063,z+.037),.005,chrome)
for x in [-2.142,-2.007,-0.788,-0.408]:
 line('纵向亮棱',[(x,.039,.047),(x,.039,.69)],.003,chrome)
for z in [.687,.732]:line('桌沿高光',[(-2.15,.011,z),(-.017,.011,z)],.0043,chrome)
for x in [-0.772,-0.402]:
 line('侧柜折角',[(x,.06,.041),(x,.639,.041)],.0045,edge)
for i in range(3):
 z=.155+i*.207
 line('银边',[(-0.777,.048,z+.095),(-0.404,.048,z+.095)],.0038,chrome)

# One bent sheet with its return radius visible through the seat.
qx,qy=-1.578,-.226
def seatPos(x,y,z):
 return (qx+.956*x+.294*y,qy-.294*x+.956*y,z)
def bend(t):
 if t<.408:return (.207-t,.461+.022*(abs(t-.204)/.204)**2)
 if t<.55:
  a=(t-.408)/.142*1.41
  return (-.201-.091*sin(a),.483+.091*(1-cos(a)))
 return (-.291-.161*(t-.55),.559+.838*(t-.55))
def shell(u,v):
 x=(2*u-1);y,z=bend(v)
 return seatPos(x*(.24-.017*v),y+.033*x*x*v,z+.019*x*x*(1-v))
grid('一体透明弯板',34,68,shell,glass,.017)
for u in (0,1):line('椅背描边',[shell(u,j/80) for j in range(81)],.005,chrome)
for v in (0,1):line('椅面描边',[shell(i/36,v) for i in range(37)],.005,edge)
for x in [-.2,.2]:
 pts=[(.149,.43),(-.175,.43)]+[(-.175-.069*sin(a),.361+.069*cos(a)) for a in [i*pi/24 for i in range(1,13)]]
 pts+=[(-.244,.094)]+[(-.175-.069*cos(a),.094-.069*sin(a)) for a in [i*pi/24 for i in range(1,13)]]+[(.201,.025)]
 line('悬臂椅镀铬腿',[seatPos(x,y,z) for y,z in pts],.013,chrome)
 for y in [-.165,.16]:ball('防滑胶',seatPos(x,y,.012),(.024,.025,.012),dark,seg=14)
 for y in [-.124,.135]:tube('椅座螺帽',seatPos(x,y,.42),seatPos(x,y,.463),.018,steel,bevel=.004)
line('悬臂底边',[seatPos(x,.201,.025) for x in [-.202,.202]],.013,chrome)
# LCD and acrylic shell tilted backwards by eight degrees.
def screenPos(x,y,z):return (-1.204+x,.442+y,.719+z)
tube('屏幕脚',screenPos(0,0,0),screenPos(0,0,.03),.153,chrome,.132,.006,48)
tube('屏幕托架',screenPos(0,0,.021),screenPos(0,.022,.17),.053,white,.036)
for name,w,h,d,rad,ma,y,bv in [('蓝水晶电脑外壳',.663,.533,.154,.074,glass,.075,.032),('白色内壳',.59,.477,.066,.05,porcelain,.013,.021),('屏幕黑边',.489,.377,.017,.018,dark,-.028,.005),('屏幕',.47,.36,.006,.012,blue,-.038,.002)]:
 o=rr(name,screenPos(0,y,.313 if ma==dark or ma==blue else .299),w,h,d,rad,ma,0,bv)
 c=Vector(screenPos(0,0,.313))
 o.data.transform(Matrix.Translation(c)@Matrix.Rotation(-.115,4,'X')@Matrix.Translation(-c))
ball('操作键',screenPos(0,-.05,.098),(.013,.008,.013),chrome)
for x in [-1.587,-.832]:
 for d,r,m in [(0,.105,porcelain),(-.062,.09,chrome),(-.068,.082,cobalt)]:
  ball('椭圆音响',(x,.267+d,.832),(r,r*.82,r*1.14),m,seg=28)
 for r,z,m,d in [(.048,.812,steel,.128),(.033,.812,dark,.144),(.017,.812,chrome,.15),(.017,.879,dark,.135)]:
  tube('扬声器',(x,.267-d,z),(x,.267-d-.014,z),r,m,bevel=.003,n=24)
box('透明键盘',(-1.208,.107,.748),(.448,.153,.017),glass,.008)
for j in range(5):
 for i in range(15):
  box('键帽',(-1.208+(i-7)*.028,.108+(j-2)*.026,.761),(.026,.022,.009),pool if j==4 else porcelain,.003)
box('鼠标垫',(-.939,.13,.739),(.158,.188,.006),cobalt,.003)
ball('鼠标',(-.936,.128,.756),(.043,.068,.027),blue)
plant(-1.955,.445,.737,.583)
plant(-.498,.468,.735,.918)
lx,ly=-1.797,.342
tube('蘑菇灯脚',(lx,ly,.739),(lx,ly,.953),.055,porcelain,.044,.005,32)
tube('镀铬灯头',(lx,ly,.943),(lx,ly,1.027),.048,chrome,.021)
ball('灯芯',(lx,ly,1.022),(.039,)*3,glow)
grid('蘑菇灯罩',56,16,lambda u,v:(lx+.14*cos(2*pi*u)*cos(v*pi/2),ly+.14*sin(2*pi*u)*cos(v*pi/2),.996+.136*sin(v*pi/2)),glass,.006)
ring('灯罩收口',lx,ly,.998,.14,.006,chrome)
ring('灯罩白边',lx,ly,1.003,.131,.004,glow)
orient(.087+2.18*cos(.153),5.106-2.18*sin(.153),-.153)
group('04   /   水晶床架与充绒被')
def bedEdge(w,d,z,r,m):
 line('床架切边',[(x,y,z) for x,y in frame(w,d,.102)],r,m,True)
for z,th in [(.111,.052),(.317,.056)]:
 box('水晶床台',(0,0,z),(1.946,2.316,th),glass,.025)
 for h,thick,ma in [(z+.019,.007,edge),(z-.019,.006,chrome),(z+.026,.0034,glow)]:
  bedEdge(1.933,2.306,h,thick,ma)
for x in (-.919,.919):
 for y in (-1.083,1.083):
  tube('床脚',(x,y,0),(x,y,.105),.042,chrome,.036,.008,28)
  tube('玻璃床脚',(x,y,.085),(x,y,.313),.06,glass,.058,.009,32)
  for z in [.08,.144,.281,.305]:ring('圆角支座',x,y,z,.051,.005,chrome)
 box('水晶侧面',(x,0,.207),(.05,2.16,.17),glass,.021)
for y in (-1.115,1.115):
 for x in (-.818,.59,.818):
  tube('支座内芯',(x,y,.119),(x,y,.307),.015,chrome,.019,.003)
  for z in (.143,.29):ring('铬托圈',x,y,z,.033,.006,chrome)
 box('水晶床尾',(0,y,.209),(1.817,.047,.186),glass,.022)
 for x in (-.899,.894):
  line('水晶高光',[(x,y,.114),(x,y,.289)],.004,glow)
 for z in (.141,.284):line('冰蓝内棱',[(-.9,y,z),(.9,y,z)],.007,edge)
box('床垫',(0,.029,.409),(1.794,2.137,.155),linen,.076)
box('床头围板',(0,1.099,.593),(1.898,.093,.96),glass,.044)
for x in [-.457,.457]:
 pillow(x,1.039,.771,.915,.55,.172,linen,0,-1.543)
 pillow(x,.768,.689,.877,.525,.277,linen,.062*sin(x*6),.091)
 pillow(x,.823,.811,.816,.468,.212,sky if x<0 else linen,.072,-1.185)
pillow(.278,.675,.704,.521,.395,.175,linen,-.16,-1.021)
# The drop around the foot is a rolled section. Smaller creases converge
# inward from each edge. A separate throw follows the same folds.
def quilt(x,y,throw=False):
 ex=max(0,(abs(x)-.752)/.336);ey=max(0,(-y-.896)/.352)
 X=x if not ex else copysign(.752+.18*sin(ex*1.948),x)
 Y=y if not ey else -.896-.196*sin(ey*1.967)
 t=ex+ey
 r=(ex**3+ey**3)**(1/3)
 if r>0:
  X=copysign(.752+.174*sin(ex/r*min(r,1.2)*1.83),x) if ex else x
  Y=-.896-.194*sin(ey/r*min(r,1.2)*1.86) if ey else y
 # Gentle convex falloff over the rolled hem with no hard crease at the corner.
 h=.601-.235*(1-cos(min(1.,r)**1.25*1.577))-.012*ex*ey
 X+=.011*ex*sin(y*20+3*ex);Y+=.011*ey*sin(x*16+3.4*ey)+.027*ey**2*sin(x*5+1.7*ey)
 h+=.006*r*sin(x*22+y*17+sin(6*x))+.017*r*sin(7*x-9*y+.6*cos(y*11))
 h-=.018*r*cos(x*2.6+y*1.3)
 h+=.009*sin(x*7+y*5)+.009*sin(15*y-4*x+.54*sin(x*7))+.01*cos(8*x-6*y)
 h+=.005*sin(25*x+38*y+.62*sin(18*x))+.006*cos(45*x+13*y+1.8*sin(9*y))
 # Pockets and tapered pinches in the duvet cover.
 for u,v,w,f in [(.41,.27,.36,19),(-.36,-.75,.281,32),(.743,-.708,.323,24),(-.45,.211,.329,18),(.016,-1.061,.137,42)]:
  dx=x-u;dy=y-v
  h+=.018*exp(-(dx*dx+dy*dy)/w**2)*sin(f*dx+.8*sin(11*dy)+1.3*cos(10*dx+16*dy))
 a=.013*sin(60*x+5*y+sin(10*x))+.006*cos(107*x-8*y+.65*sin(33*x))+.004*sin(147*x+4*y)
 b=.012*sin(55*y+4*x)+.008*cos(94*y-9*x)
 h+=a*exp(-8*abs(y+.978))+b*exp(-8*abs(abs(x)-.849))
 X+=copysign(1,x)*b*ex;Y-=a*ey*(.91+.55*sin(5.34*x))
 h+=.005*sin(89*x+2.27*sin(y*12)+3.84*y)*exp(-8*abs(y+.97))
 h+=.003*sin(148*x+5.77*y+2.68*sin(y*11+x*9))*exp(-6*abs(y+.952))
 # The duvet is crushed into shallow seams along a handful of irregular gathers.
 for fold in [-.746,-.552,-.488,-.231,-.115,.132,.185,.374,.662,.794]:
  offset=x-fold+.088*sin(4.8*y+fold*16)*abs(y+.743)
  dent=.024*exp(-((offset/(.018+.011*sin(fold*52)))**2)-((y+1.056)/.216)**2)
  h-=dent*(1-ey*.74);Y+=dent*ey
  h+=.006*ey*exp(-(offset/.033)**2)*sin(ey*10+fold*32)
 h-=.028*exp(-((y-.57)/.053)**2)
 
 if throw:
  h+=.027+.008*sin(50*x+3.5*y+1.4*sin(7*y+4*x))+.005*sin(87*x+9*y)+.004*cos(176*x+12*y+.6*sin(y*17))
  Y-=ey*(.041+.009*sin(x*70)+.004*sin(x*112+y*4))
  h-=.008*ey**4
 return X,Y,h
def cover(u,v):return quilt((u-.5)*2.176,-1.248+v*1.889)
def runner(u,v):return quilt(-.034+u*.417+.036*sin(v*4+.8)+.013*cos(v*11),-1.248+v*1.697+.021*v*sin(7*u)+.015*v*cos(18*u),True)
for f,m,n,w,d,th in [(cover,linen,'蓬松棉被',198,129,.012),(runner,plaid,'柔软蓝毯',95,110,.011)]:
 grid(n,w,d,f,m,th)
 for u in [0,1]:line('包边缝线',[f(u,j/120) for j in range(121)],.004,m)
 for v in [0,1]:line('包边缝线',[f(i/120,v) for i in range(121)],.004,m)
# A single padded knot winds over and under itself, with a stitch tucked into the join.
knot=mat('海蓝绒球','378dda',.82)
def knotpath(t):
 a=2*pi*t
 return (.434+.056*(sin(a)+2*sin(2*a)),.171+.056*(cos(a)-2*cos(2*a)),.705+.077*sin(3*a))
o=line('软垫 · 编织结',[knotpath(i/180) for i in range(180)],.062,knot,True);o.data.bevel_resolution=4
orient(-.915,3.467,.862)


group('05   /   舷窗垂藤和阅读角')
def vine(x,y,z,length,count):
 for j in range(count):
  l=length*(.46+.54*rnd());phase=rnd()*6.28
  def pos(t):return Vector((x+.27*cos(j*2.4)+.067*sin(7*t+phase)+.047*cos(17*t+phase),y+.17*sin(j*2.4)+.072*sin(9*t+phase),z-t*l))
  line('垂藤',[pos(i/50) for i in range(51)],.0034,leaves[3])
  for i in range(int(l*19)):
   a=i*2.395+phase;radius=.037+.03*rnd();p=pos(i/(l*19))
   def leaf(u,v):
    mid=sin(pi*(.15+.85*u))**.87*(1-.51*u)
    return p+Vector((cos(a)*radius*(u+.08)+sin(a)*(2*v-1)*mid*radius,sin(a)*radius*(u+.08)-cos(a)*(2*v-1)*mid*radius,-radius*(1.63*u-.17*abs(2*v-1)+.24*cos(5*u))))
   grid('藤叶',7,3,leaf,leaves[(i+j)%5])
# The hanging basket is carried by two fine polished rails under the roof.
for x in [1.11,1.58]:
 line('吊篮支架',[(x,5.756,3.22),(x,4.166,3.219),(x,4.166,3.183)],.011,chrome)
box('垂藤玻璃花槽',(1.345,4.224,3.235),(.64,.332,.104),glass,.046)
box('花槽底边',(1.345,4.211,3.188),(.636,.334,.016),chrome,.008)
vine(1.358,4.228,3.202,1.522,9)
vine(-2.947,3.517,3.243,1.246,4)
plant(2.773,4.606,0,2.75,True)
plant(-3.343,3.264,0,2.65,True)
rug=grain(mat('圈绒白毯','ecf2fc',.92),135,.81,.037)
# A soft round rug with a tufted outline beside the reading seat.
rx,ry=1.614,1.339
tube('圈绒地毯',(rx,ry,.009),(rx,ry,.037),1.398,rug,bevel=.013,n=128)
for j in range(3):
 line('毛圈饰边',[(rx+cos(a)*r,ry+sin(a)*r,.034) for i in range(840) for a in [i*pi/420] for r in [1.368+j*.018+.019*rnd()]],.013,rug,True)
tx,ty=.642,1.112
tube('小桌底座',(tx,ty,.031),(tx,ty,.08),.269,chrome,.249,.014,48)
tube('小桌支架',(tx,ty,.052),(tx,ty,.568),.063,glass,.047,.009,36)
tube('圆形边几',(tx,ty,.545),(tx,ty,.593),.354,glass,bevel=.014,n=64)
ring('小桌银边',tx,ty,.56,.352,.005,chrome)
# A small split-leaf philodendron, low enough to see over.
def splitLeaf(x,y,z):
 tube('花盆',(x,y,z),(x,y,z+.123),.057,porcelain,.073,.009,36)
 tube('盆土',(x,y,z+.122),(x,y,z+.127),.063,dark)
 for i in range(11):
  a=i*2.4;l=.115+.097*rnd();reach=.115+.098*rnd();h=.179+.145*rnd()
  def stem(t):return Vector((x+reach*cos(a)*t*t,y+reach*sin(a)*t*t,z+.114+(h-.114)*t+.042*sin(t*pi)))
  line('叶柄',[stem(t/12) for t in range(13)],.0023,leaves[3])
  p=stem(1)
  def leaf(u,v):
   w=v*2-1
   width=l*.426*sin(pi*(.109+.891*u))**.72*(1-.28*u)
   for j in [1,2,3,4]:
    mid=j*.167+.064*abs(w)
    width*=1-.71*exp(-((u-mid)/.017)**2)*abs(w)**2
   return p+Vector((l*u*cos(a)+w*width*sin(a),l*u*sin(a)-w*width*cos(a),l*(.21*sin(pi*u)-.5*u*u)-abs(w)*width*.372))
  grid('叶片',44,6,leaf,leaves[3 if i%3 else 0])
  line('叶柄',[leaf(k/30,.5) for k in range(31)],.0012,leaves[0])
splitLeaf(tx-.063,ty+.071,.595)
ball('玻璃吊灯',(tx-.178,ty-.144,.684),(.09,)*3,glass,seg=36)
ring('小球底托',tx-.178,ty-.144,.604,.044,.007,chrome)
def readingChair(x,y,a):
 group('06   /   贝壳躺椅')
 tube('坐椅圆脚',(0,0,.04),(0,0,.084),.38,chrome,.32,.012,48)
 tube('承座',(0,0,.074),(0,0,.44),.062,steel,.104,.014)
 pillow(0,0,.45,1.043,.957,.242,linen)
 def cup(u,v):
  a=pi*(u-.5)*1.19;r=.482+.112*v+.057*sin(pi*v)
  return (r*sin(a),-r*cos(a),.437+.684*v*(.44+.56*sin(pi*u)))
 grid('贝壳靠背',56,18,cup,white,.063)
 line('椅背收口',[cup(i/90,1) for i in range(91)],.012,chrome)
 pillow(.015,-.276,.771,.687,.527,.247,plaid,.053,-1.175)
 orient(x,y,a)
readingChair(2.214,1.667,.916)
group('07   /   舱门与标本收藏')
for x in [-2.411,2.411]:
 box('收纳柜',(x,-1.674,.499),(2.427,.524,.982),white,.076)
 box('水晶柜面',(x,-1.681,1.009),(2.433,.511,.053),glass,.023)
 for i in range(4):
  a=x-.882+i*.588
  rr('海盐蓝衣柜门',(a,-1.392,.512),.568,.826,.052,.069,pool if i in [1,2] else white,pi,.014)
  tube('银拉手',(a-.082,-1.349,.747),(a+.082,-1.349,.747),.011,chrome)
 for r,m in [(.809,steel),(.787,chrome),(.763,white),(.725,edge)]:
  tube('舷灯',(x,-1.905,2.27),(x,-1.873+(1-r)*.12,2.27),r,m,bevel=.009,n=80)
 plant(x+copysign(.812,x),-1.683,1.036,1.353)
 for i in range(3):
  box('海洋图册',(x-copysign(.6,x),-1.643,1.067+i*.065),(.404,.312,.06),[pool,cobalt,porcelain][i],.013,.071*i)
 for i,r in enumerate([.094,.134,.065]):
  px=x-.25+i*.242
  ball('标本球',(px,-1.681,1.047+r),(r,)*3,glass,seg=28)
  ring('标本座',px,-1.681,1.048,r*.48,.006,chrome)
for sign in [-1,1]:
 for z in [.346,.783,1.251,1.716,2.177,2.71]:
  box('玻璃书板',(sign*3.63,-.833,z),(.43,1.093,.032),glass,.015)
  line('书板包边',[(sign*3.42,-1.36,z),(sign*3.42,-.30,z)],.006,chrome)
  for k in range(8):
   h=.178+.134*rnd();y=(-1.299+.063*k if int(z*2)%2==1 else -.395-.063*k)
   box('书册',(sign*3.646,y,z+.019+h/2),(.268,.054,h),[pool,porcelain,plaid,cobalt,white,sky][int(rnd()*6)],.004)
   for q in [.062,h*.92]:box('书脊',(sign*3.51,y,z+q),(.004,.039,.005),gold)
 for y in [-1.335,-.307]:
  for x in [3.453,3.801]:tube('展架银柱',(sign*x,y,.004),(sign*x,y,2.775),.014,chrome)
 plant(sign*3.611,-.781,2.731,.995)
plant(-3.195,.693,0,2.58,True)
# The camera offset places the aft hatch exactly on the shared portal.
for o in sc.objects:o.location.y-=4.1
sc.frame_set(1);b.ops.object.select_all(action='DESELECT')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/lagoon-room.blend'),compress=True)
print('EDITABLE SAVED',len(sc.objects),flush=True)
