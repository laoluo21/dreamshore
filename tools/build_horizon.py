"""Blender 4.5 · 晴空彼岸. Build an editable suite, game mesh batches and a Cycles diffuse atlas.
Run from the project root with Blender --background --factory-startup --python tools/build_horizon.py.
World units are metres. On import shift the room left 1.33m to align the door with the rotunda.
"""
import bpy as b, os, random
from mathutils import Vector, Matrix
from math import *
from pathlib import Path
root=Path(__file__).resolve().parents[1]
out=root/'public/assets/horizon'
out.mkdir(parents=True,exist_ok=True)
A,F,H,cy,camx,camy=.566,1607,1.646,605,1.71478,-3.678
rng=random.Random(127); rnd=rng.random
b.ops.wm.read_factory_settings(use_empty=True)
sc=b.context.scene
sc.render.engine='CYCLES'
sc.render.resolution_x=900;sc.render.resolution_y=1568;sc.render.resolution_percentage=int(os.getenv('SIZE','50'))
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
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.42,.644,1,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.38
def group(name):
 global coll
 coll=b.data.collections.new(name);sc.collection.children.link(coll)
def link(obj):
 for c in list(obj.users_collection):c.objects.unlink(obj)
 coll.objects.link(obj)
 return obj
group('00   /   参考机位与日光')
cd=b.data.cameras.new('海湾卧室 • 900 × 1568');cd.sensor_fit='VERTICAL';cd.sensor_height=36
cd.lens=36*F/1568;cd.shift_y=(cy-784)/1568;cd.clip_end=4000;cd.clip_start=.03
cam=b.data.objects.new('靠床尾 · 构图试验',cd);link(cam);cam.location=(camx,camy,H);cam.rotation_euler=(pi/2,0,A);sc.camera=cam
def solar(name,typ,pos,target,power,col,size):
 l=b.data.lights.new(name,typ);l.energy=power;l.color=col
 if typ=='AREA':l.shape='DISK';l.size=size
 else:l.angle=size
 o=link(b.data.objects.new(name,l));o.location=pos;o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 return o
solar('01  /  右上方的阳光','SUN',(2.8,7,5.72),(0,0,0),7.15,(1,.842,.694),.013)
solar('02  /  海面和天空的补光','AREA',(-.48,1.06,2.6),(-1,-1.2,.25),108,(.54,.737,1),3.2)
solar('03  /  房间漫反射','AREA',(1.14,-2.19,3.13),(-1,0,1.1),68,(.83,.87,1),3.1)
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
plaid=grain(mat('薄毯 • 海蓝','468bd4',.77),180,.24,.004)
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
group('01   /   大圆角窗与室内')
floor=mat('抛光微晶石','f2f2f5',.049,.38)
box('地面',(.2,-2.64,-.052),(6.22,7.37,.104),floor)
box('左侧墙',(-2.84,-2.57,1.9),(.15,7.35,3.8),wallmat)
box('抬高窗台',(.22,.99,.2),(6.46,.28,.4),white,.033)
box('窗顶',(.2,.904,3.65),(6.7,.13,.48),white,.038)
box('包边',(-2.49,.907,1.87),(1.03,.135,3.3),white,.042)
box('白色窗台',(.18,.83,.40),(5.81,.26,.06),white,.024)
box('天花',(.22,-2.59,3.748),(7,7.44,.14),white)
for y in [.36,.405]:box('顶面暗槽灯',(.28,y,3.671),(6.1,.011,.012),glow)
def arc(u,v):
 a=u*pi*.5;r=.27+v*.17
 return (-1.704-cos(a)*r,.844,3.136+sin(a)*r)
grid('大圆角，内口',32,1,arc,white,.072)
def trim(y,r,m):
 pts=[(-1.974,y,.42),(-1.974,y,3.136)]+[(-1.704-.27*cos(j*pi/64),y,3.136+.27*sin(j*pi/64)) for j in range(33)]+[(2.47,y,3.406)]+[(2.47+.27*sin(j*pi/64),y,3.136+.27*cos(j*pi/64)) for j in range(33)]+[(2.74,y,.414)]
 line('内缘高光',pts,r,m)
trim(.839,.024,chrome);trim(.812,.010,white)
box('窗边内扶手',(.38,.79,.73),(4.73,.024,.022),chrome,.01)
for xx in (-1.93,.23,1.88):tube('护栏',(xx,.78,.417),(xx,.78,.73),.007,chrome)
def drape(u,v,wind=0):
 t=1-v
 x=.254+1.04*u+.101*cos(t*4+.4)-.32*wind*sin(t*2.9)**2*(1-u)**2+.033*sin(39*u+t)
 y=.537+.048*sin(45*u+1.28*t)+.035*sin(u*21+t*3)-wind*.165*sin(t*2.6)**2-.06*t
 return (x,y,3.64-3.245*t+.026*sin(14*u+2)*t**3+.19*wind*t**2)
cur=grid('风撩起白窗纱',110,45,drape,veil)
cur.shape_key_add(name='静止');blow=cur.shape_key_add(name='海风')
for j in range(46):
 for i in range(111):blow.data[j*111+i].co=drape(i/110,j/45,1)
for fr,val in [(1,.02),(27,.54),(42,1),(61,.02)]:blow.value=val;blow.keyframe_insert('value',frame=fr)
sc.frame_start=1;sc.frame_end=61;sc.render.fps=15;sc.frame_set(int(os.getenv('FRAME','1')))
group('02   /   透明书桌、抽屉与椅子')
box('一整块透明台面',(-1.09,.3425,.709),(2.18,.685,.052),glass,.022)
line('光沿前缘滑过',[(-2.153,-.001,.715),(-.02,-.001,.715)],.0045,edge)
for x in [-2.13,-1.999,-.41,-.028]:
 box('透明侧板',(x,.348,.36),(.022,.615,.66),glass,.009)
 for y in [.046,.65]:tube('切边',(x,y,.034),(x,y,.68),.0048,edge,n=12)
for x,w in [(-2.06,.167),(-.22,.41)]:
 box('底座',(x,.35,.035),(w,.63,.032),glass,.014)
 for z in (.022,.045):
  line('底座内棱',[(x+dx*w*.475,.35+dy*.305,z) for dx,dy in [(1,1),(1,-1),(-1,-1),(-1,1)]],.005,edge,True)
 for dx in [-1,1]:
  for dy in [-1,1]:tube('防滑脚',(x+dx*w*.385,.35+dy*.27,0),(x+dx*w*.385,.35+dy*.27,.021),.019,chrome,bevel=.002)
for i in range(3):
 z=.155+i*.207
 box('透明抽屉',(-.218,.068,z),(.371,.016,.195),glass,.007)
 box('透明搁板',(-.218,.342,z-.091),(.38,.575,.014),glass,.005)
 line('抽屉边',[(-.404,.052,z-.086),(-.034,.052,z-.086)],.0048,edge)
 for x in [-.394,-.043]:
  line('抽屉导轨',[(x,.064,z-.081),(x,.611,z-.081)],.0056,chrome)
  box('透明抽屉侧唇',(x,.337,z-.062),(.011,.543,.047),glass,.005)
  tube('水晶止挡',(x,.083,z-.068),(x,.083,z-.021),.008,edge)
 box('透明抽屉后唇',(-.218,.604,z-.042),(.356,.009,.078),glass,.004)
 tube('拉手',(-.261,.025,z+.037),(-.17,.025,z+.037),.012,chrome,bevel=.003)
 for x in [-.251,-.18]:tube('固定柱',(x,.028,z+.037),(x,.063,z+.037),.005,chrome)
# The chair is independently rotated toward the display.
qx,qy=-.893,-.335
def seat(u,v):
 x=(u-.5)*.542;ang=v*1.06
 y=.204-.440*min(ang/.54,1.)-.157*max(0,ang-.55)
 z=.464+.036*(u*2-1)**4+.024*cos(min(ang/.54,1)*pi*2)+.88*max(ang-.547,0)
 if ang>.55:y+=.062*(u*2-1)**2
 return (qx+x*.999-y*.046,qy+y*.999+x*.046,z-.017-.035*(u*2-1)**4*v**2)
grid('一体透明弯板',36,60,seat,glass,.019)
for u in (0,1):line('椅背描边',[seat(u,j/60) for j in range(61)],.0047,cobalt)
for v in (0,1):line('椅面描边',[seat(i/36,v) for i in range(37)],.005,edge)
tube('气压杆',(qx,qy,.14),(qx,qy,.447),.024,chrome)
tube('椅座底盘',(qx,qy,.395),(qx,qy,.44),.036,dark,.128)
line('调节杆',[(qx,qy,.404),(qx+.146,qy-.052,.377),(qx+.207,qy-.061,.369)],.008,chrome)
ball('升降手柄',(qx+.21,qy-.061,.369),(.031,.011,.012),dark)
for i in range(5):
 a=i*2*pi/5+.29
 x,y=qx+.311*cos(a),qy+.311*sin(a)
 tube('五爪底座',(qx,qy,.157),(x,y,.094),.028,chrome,.014)
 tube('轮轴',(x,y,.043),(x,y,.099),.011,chrome)
 tube('脚轮',(x-.026,y,.037),(x+.026,y,.037),.037,dark,bevel=.008)
 tube('轮毂',(x-.028,y,.037),(x+.028,y,.037),.013,chrome,bevel=.003)


group('03   /   蓝白电脑与桌上物件')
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
angle=.71
def pc(x,y,z):return (-1.40+cos(angle)*x-sin(angle)*y,.399+sin(angle)*x+cos(angle)*y,z)
tube('底座',pc(0,0,.735),pc(0,0,.786),.208,blue,.13,.013,48)
rr('蓝水晶电脑外壳',pc(0,.087,1.053),.688,.530,.306,.088,glass,angle,.052)
rr('弧角电脑机壳',pc(0,-.034,1.053),.608,.497,.151,.075,white,angle,.028)
rr('屏幕黑色压边',pc(0,-.118,1.066),.493,.382,.015,.034,dark,angle)
lcd=selflit('显示面板 • 海的蓝色','61bfff',1.25)
rr('屏幕',pc(0,-.127,1.061),.449,.343,.007,.029,lcd,angle,.002)
ball('电源键',pc(0,-.111,.83),(.012,.012,.012),chrome)
for x,y in [(-1.886,.216),(-.821,.425)]:
 rr('音响',(x,y,.851),.153,.222,.137,.042,white,.57,.016)
 def speaker(d,z):return (x+d*sin(.57),y-d*cos(.57),z)
 for r,z,m,d in [(.056,.832,dark,.076),(.046,.832,blue,.083),(.035,.832,cobalt,.09),(.017,.832,dark,.094),(.015,.913,dark,.078)]:
  tube('扬声器',speaker(d-.008,z),speaker(d,z),r,m,bevel=.003,n=28)
box('圆角键盘',(-1.122,.219,.752),(.43,.137,.025),white,.012,.66)
for j in range(5):
 for i in range(15):
  x=(i-7)*.026;y=(j-2)*.024
  box('键帽',(-1.122+cos(.66)*x-sin(.66)*y,.219+sin(.66)*x+cos(.66)*y,.769),(.023,.020,.013),blue if i>12 or j==4 else porcelain,.003,.66)
ball('鼠标',(-.793,.198,.755),(.048,.069,.032),white,(0,0,.65))
hx,hy=-.548,.401
tube('耳机底座',(hx,hy,.733),(hx,hy,.754),.101,blue,bevel=.006)
tube('支杆',(hx,hy,.749),(hx,hy,1.038),.008,chrome)
def hp(a,r):return (hx+.87*r*cos(a),hy+.49*r*cos(a),.912+r*sin(a))
for r,m in [(.105,blue),(.114,white)]:line('耳机头梁',[hp(i*pi/48,r) for i in range(49)],.012,m)
for s in [-1,1]:
 for r,m in [(.081,blue),(.108,white),(.128,cobalt)]:
  ball('耳罩',(hx+.87*s*r,hy+.49*s*r,.859),(.024,.053,.065),m,(-.18,.06,.16))
group('04   /   绿植、圆灯和玻璃搁板')
leaves=[mat('叶绿 '+str(i),c,.4) for i,c in enumerate(['35764b','67a93c','8baa3e','216044','357f42'])]
def plant(x,y,z,s=1,palm=False):
 tube('陶盆',(x,y,z),(x,y,z+.172*s),.072*s,porcelain,.093*s,.01*s,36)
 tube('花盆托盘',(x,y,z+.004*s),(x,y,z+.017*s),.074*s,porcelain,.086*s,.004*s,32)
 line('陶盆卷边',[(x+.09*s*cos(a*pi/20),y+.09*s*sin(a*pi/20),z+.17*s) for a in range(40)],.005*s,porcelain,True)
 tube('土',(x,y,z+.17*s),(x,y,z+.174*s),.083*s,dark,n=36)
 for i in range(15 if palm else 16):
  a=i*2.4+.13*rnd();k=.28+rnd()*.72
  height=(.56 if not palm else .782)*s*(1.08-.46*k)*(.68+.42*rnd())
  reach=(.327 if not palm else .352)*k*s
  if abs(x+.295)<.001: # Leave headroom for the little boat in the bay.
   height*=.642
   reach*=1.063
  def pt(t,w):
   mid=sin(t*pi)**.74
   width=(.052 if not palm else .005)*s*mid*(.92+.08*cos(t*6.283))
   rr=reach*t**1.4
   return (x+cos(a)*rr+sin(a)*w*width,y+sin(a)*rr-cos(a)*w*width,z+.172*s+height*(t+.28*sin(pi*t)-.3*k*t*t)-abs(w)*width*.43+width*.18*sin(9*t))
  line('叶柄',[pt(t/10,0) for t in range(8)],.0019*s,leaves[0])
  grid('叶片',16,4,lambda u,v:pt(.27+.73*u,v*2-1),leaves[i%5])
  if palm:
   for j in range(7,23):
    u=j/26;p=Vector(pt(u,0));a0=Vector(pt(u+.016,0))
    for sign in (-1,1):
     l=(1.20-u)*s*.144
     vec=Vector((cos(a)*.51+sign*sin(a),sin(a)*.51-sign*cos(a),-.45))*l
     grid('羽叶',4,1,lambda t,v:p.lerp(a0,v*(1-t**1.5))+vec*t+Vector((0,0,l*.25*sin(t*pi))),leaves[(i+j)%5])
plant(-.295,.495,.737,1.16)
plant(-2.45,.144,0,2.49,True)
for z in [1.66,2.28,3.04]:
 box('左墙玻璃搁板',(-2.507,.219,z),(.494,1.12,.033),glass,.016)
 line('搁板收口',[(-2.269,-.324,z),(-2.269,.761,z)],.004,chrome)
for x in [-2.676,-2.302]:
 for y in [-.30,.717]:tube('吊柜支架',(x,y,1.63),(x,y,3.688),.009,chrome)
plant(-2.411,.225,2.298,1.12);plant(-2.442,.436,3.063,1.04)
for i in range(6):box('竖排书脊',(-2.502,.438-.076*i,1.831),(.24,.062,.303),[porcelain,blue,cobalt,white][i%4],.003)
for j in range(3):
 k=rnd()
 def ivy(t):
  return (-2.331+.061*sin(8*t+j)+.08*t,.424-.232*j+.06*sin(8*t+2),3.224-t*(1.34-.27*j))
 line('垂藤',[ivy(i/40) for i in range(41)],.004,leaves[1])
 for i in range(23):
  x,y,z=ivy(i/24)
  ball('藤叶',(x+(-1)**i*.022,y-.02,z),(.033,.014,.055),leaves[(i+j)%5],(rnd(),.68*(-1)**i,rnd()),12)
gx,gy,gz=-1.994,.374,2.50
tube('吊线',(gx,gy,2.67),(gx,gy,3.693),.004,chrome)
tube('灯头',(gx,gy,2.654),(gx,gy,2.702),.02,chrome)
ball('玻璃吊灯',(gx,gy,gz),(.172,)*3,glass,seg=48)
line('吊灯赤道',[(gx+.17*cos(i*pi/32),gy+.17*sin(i*pi/32),gz) for i in range(64)],.003,chrome,True)
tube('灯芯',(gx,gy,2.5),(gx,gy,2.669),.008,chrome)
ball('灯珠',(gx,gy,2.49),(.022,)*3,glow)


group('05   /   床尾和云纹地毯')
box('床架',(-.448,-2.985,.22),(1.909,2.25,.33),glass,.086)
box('床垫',(-.448,-2.985,.415),(1.89,2.243,.264),linen,.099)
def bed(u,v,b=False):
 xx=(u-.5)*2.089-.448
 yy=-1.839-v*2.04
 if b:yy=-2.022-.88*v+.039*sin(4*u)+.022*sin(11*u+.4)*(.25+v)
 f=max(0,(u-.91)/.09)
 x=xx-.091*f**2+.072*max(0,(.085-u)/.085)**2
 k=sin(13*u+3*v)+.55*sin(24*u-4*v+.1)+.38*cos(35*u+38*v)
 t=.026*sin(8*v+3*u)+.019*k+.013*sin(37*v+17*u)*sin(20*u+2*v)
 z=.54+t-.205*f*f-.18*max(0,(.085-u)/.085)**2+.007*sin(76*u+16*v+6*sin(7*v))*sin(15*u-4*v)+.011*sin(u*99+v*4)*f
 if b:
  x+=.074*f
  z=bed(u,(-yy-1.839)/2.04,False)[2]+.089+.009*sin(21*v+5*u)+.007*sin(49*v+17*u)+.006*cos(59*v+11*u+5*sin(u*4))+.005*sin(51*u+v*7.2+3*cos(14*v))*v
 else:z-=.042*exp(-v*40)
 return (x,yy,z)
for isblue in [False,True]:
 grid('柔软蓝毯' if isblue else '蓬松棉被',86,64,lambda u,v:bed(u,v,isblue),plaid if isblue else linen,.025 if isblue else .068)
 line('滚边',[bed(i/110,0,isblue) for i in range(111)],.005,plaid if isblue else linen)
rug=grain(mat('云纹毛圈地毯','dceafa',.91),95,.88,.044)
rug2=grain(mat('蓝色圈绒','6392c6',.91),89,.87,.047)
mesh=grid('圆角云纹地毯',48,60,lambda u,v:(-.552+u*2.224,-.592-v*3.32,.018),rug,.008,False)
mesh.data.materials.append(rug2)
for j,f in enumerate(mesh.data.polygons):
 x,y=f.center.xy
 if sin(10*x+6*y+.7*sin(19*y))+cos(10*y-3*x+sin(x*7))>.47:f.material_index=1

group('06   /   床头、灯带和两侧起居区')
pool=mat('浅蓝烤漆','afd9ef',.33,.13)
sky=mat('湖水软垫','74c8e8',.67)
gold=mat('香槟金','e5bb84',.28,.71)
sunny=mat('青柠与晨光','dae98c',.42)
lamp=mat('磨砂灯罩','e6faff',.27,.04,1.49)
box('右侧墙',(3.303,-2.57,1.90),(.15,7.35,3.8),wallmat)
box('右窗边墙',(3.10,.914,1.915),(.72,.15,3.19),white,.036)
grid('圆角右上',32,1,lambda u,v:(.766-arc(u,v)[0],.844,arc(u,v)[2]),white,.072)
for x,w in [(-1.265,3.086),(2.858,.962)]:
 box('门侧墙',(x,-6.116,1.858),(w,.173,3.718),wallmat)
box('门顶',(1.33,-6.11,3.648),(2.207,.18,.184),wallmat)
for x in [-2.741,3.195]:
 box('细踢脚线',(x,-2.633,.071),(.061,6.95,.142),white,.015)
 box('蓝顶槽',(x,-2.604,3.573),(.104,6.928,.171),pool,.039)
 box('侧边灯带',(x-.066*copysign(1,x),-2.593,3.57),(.009,6.897,.017),glow)
for x in [-2.03,2.792]:box('窗侧反光条',(x,.815,1.884),(.016,.018,2.875),chrome,.008)
box('暗藏滑轨',(.364,.572,3.628),(4.98,.136,.075),white,.025)
for x in [-2.142,-2.007,-.418,-.038]:
 line('纵向亮棱',[(x,.039,.047),(x,.039,.69)],.003,chrome)
for z in [.687,.732]:line('桌沿高光',[(-2.15,.011,z),(-.017,.011,z)],.0043,chrome)
for x in [-.402,-.032]:
 line('侧柜折角',[(x,.06,.041),(x,.639,.041)],.0045,edge)
for i in range(3):
 z=.155+i*.207
 line('银边',[(-.407,.048,z+.095),(-.034,.048,z+.095)],.0038,chrome)
for i in range(12):
 a=i*.009
 line('后盖散热孔',[pc(-.208+a,.241,1.171),pc(-.208+a,.241,1.06)],.0027,blue)
for x in (-.202,.198):
 for i in range(7): ball('指示孔',pc(x+.0047*i,-.112,.845),(.0019,.002,.002),cobalt,seg=10)
line('透明鼠标线',[(-.778,.219,.753),(-.768,.382,.746),(-.885,.524,.745),(-1.151,.538,.746),(-1.326,.581,.822)],.0025,white)
# Beside the desk, a gallery of glass shelves and books visible in landscape.
for z in [.36,.74,1.12,1.505,1.91,2.36,2.80]:
 box('窄玻璃书架',(-2.568,-1.041,z),(.374,1.24,.025),glass,.011)
 box('釉边',(-2.38,-1.041,z),(.015,1.24,.023),chrome,.006)
for y in [-1.635,-.446]:
 for x in [-2.708,-2.402]:tube('书架立柱',(x,y,.041),(x,y,2.889),.014,chrome)
for i,z in enumerate([.373,.753,1.135,1.518,1.924,2.375]):
 for k in range(9 if i not in (1,4) else 5):
  h=.182+rnd()*.131;w=.038+rnd()*.008
  y=((-1.584+k*.049) if i%2==0 else (-.503-k*.049))
  ma=[blue,porcelain,linen,pool,white,cobalt,sky,porcelain,sunny][(i+k)%9]
  box('图书',(-2.548,y,z+h*.5),(.243,w,h),ma,.005)
  for a in [.044,.057,h-.031]:box('书脊烫色',(-2.425,y,z+a),(.002,w*.83,.004),gold if k%2==1 else white)
for z,y in [(1.127,-.837),(2.367,-1.371),(.751,-1.312)]:
 for i in range(4):
  box('画册',(-2.555,y,z+.016+i*.033),(.25,.34,.032),[pool,linen,chrome,blue][i],.004,.09*cos(i))
plant(-2.51,-.828,1.925,1.12)
plant(-2.568,-1.396,2.819,1.27)
ball('蓝色玻璃球',(-2.53,-1.28,1.651),(.127,)*3,blue)
# Upholstered leather bed surround, chrome ball posts, softly piped pillows.
rr('床头围板',(-.449,-4.113,.646),2.125,1.214,.144,.19,pool,0,.042)
rr('软包床头',(-.449,-4.016,.82),1.963,.77,.126,.152,linen,0,.055)
for x in [-1.45,.55]:
 tube('床柱',(x,-4.087,.069),(x,-4.087,1.22),.045,chrome)
 ball('水晶球床柱',(x,-4.087,1.235),(.075,)*3,blue)
for y in [-4,-1.922]:
 for x in [-1.246,.331]:tube('床脚',(x,y,.004),(x,y,.174),.05,chrome)
line('床底灯带',[(-1.365,-1.842,.22),(.451,-1.842,.22),(.519,-1.911,.22),(.519,-4.005,.22)],.013,glow)
def pillow(x,y,z,w,d,h,m,ang=.0,tilt=0):
 def pt(u,v):
  a=2*pi*u;q=pi*(v-.5)
  def soft(r,k=.355):return copysign(abs(r)**k,r)
  X=soft(cos(a))*w*.5*soft(cos(q));Y=soft(sin(a))*d*.5*soft(cos(q))
  Z=h*.5*soft(sin(q),.72)+.011*sin(38*a+q)*abs(cos(q))**5
  return Vector((x,y,z))+Matrix.Rotation(ang,3,'Z')@Matrix.Rotation(tilt,3,'X')@Vector((X,Y,Z))
 grid('软垫',52,22,pt,m)
 line('滚边缝线',[pt(i/96,.5) for i in range(96)],.005,white,True)
for i in range(2):
 x=-.884+i*.887
 pillow(x,-3.598,.714,.859,.644,.26,linen,.098*(-1)**i,-.18)
 pillow(x,-3.768,.929,.785,.465,.232,sky if i==0 else plaid,.056*(-1)**i,-1.21)
pillow(-.516,-3.39,.864,.514,.428,.181,linen,.097,-.922)
for x in [-1.794,.906]:
 box('床头透明矮柜',(x,-3.867,.34),(.522,.521,.619),glass,.055)
 box('柜顶',(x,-3.869,.655),(.522,.52,.035),white,.016)
 for z in [.094,.342,.56]:box('蓝色玻璃间隔',(x,-3.858,z),(.487,.49,.013),edge,.005)
 for z in [.211,.455]:tube('圆头拉手',(x,-3.614,z),(x,-3.568,z),.022,chrome)
tube('灯座',(.906,-3.863,.667),(.906,-3.863,.708),.158,chrome,bevel=.013)
tube('灯座',(.906,-3.863,.708),(.906,-3.863,1.065),.017,chrome)
ball('海蓝蘑菇灯',(.906,-3.863,1.092),(.191,.191,.124),lamp)
plant(-1.803,-3.864,.674,1.047)
# A swivel reading chair and a small turntable beside the far end of the window.
plant(2.878,.295,0,2.98,True)
plant(2.982,-2.65,0,2.14,True)
cx,yy=2.07,-.872
tube('转椅圆脚',(cx,yy,.012),(cx,yy,.061),.367,chrome,.295,.014,40)
tube('转椅脚',(cx,yy,.053),(cx,yy,.44),.054,chrome,.087,.015)
pillow(cx,yy,.458,.996,.896,.246,linen,.51)
def shell(u,v):
 a=pi*(u-.5)*1.189+.51
 r=.46+.098*v+.036*sin(pi*v)
 return (cx+r*sin(a),yy-r*cos(a),.426+.628*v*(.431+.569*sin(pi*u))+.032*cos(6.28*u))
grid('珍珠白贝壳靠背',56,16,shell,white,.078)
line('椅背镀铬收口',[shell(i/84,1) for i in range(85)],.012,chrome)
pillow(cx+.115,yy-.181,.745,.608,.456,.203,sky,.5,-1.142)
tube('小桌底座',(2.474,-1.925,.012),(2.474,-1.925,.064),.287,chrome,.20,.012)
tube('小桌支架',(2.474,-1.925,.031),(2.474,-1.925,.604),.039,chrome)
tube('圆形边几',(2.474,-1.925,.574),(2.474,-1.925,.625),.418,glass,bevel=.017,n=52)
line('边几亮线',[(2.474+.414*cos(a*pi/32),-1.925+.414*sin(a*pi/32),.607) for a in range(64)],.007,edge,True)
for i in range(3):box('随手搁下的杂志',(2.464,-1.932,.642+i*.021),(.224,.29,.021),[blue,linen,pool][i],.004,.5+i*.14)
tube('柠檬苏打杯',(2.226,-1.976,.627),(2.226,-1.976,.86),.05,glass,.063,.004)
tube('青柠汽水',(2.226,-1.976,.64),(2.226,-1.976,.807),.046,sunny,.056,.003)
tube('吸管',(2.239,-1.99,.68),(2.285,-2.025,.951),.004,white)
# Built-in wardrobes, recessed bar handles and rear low console.
box('收纳柜',(-1.216,-5.793,1.512),(2.803,.463,3.005),white,.059)
for i in range(4):
 x=-2.245+.68*i
 rr('海盐蓝衣柜门',(x,-5.535,1.484),.667,2.782,.071,.057,pool if i%3==0 else white,pi,.016)
 xx=x+(.227 if i%2==0 else -.227)
 tube('衣柜银色拉手',(xx,-5.453,1.033),(xx,-5.453,1.421),.013,chrome)
 for z in [1.044,1.405]:tube('安装柱',(xx,-5.471,z),(xx,-5.512,z),.01,chrome)
for y in [-3.953,-4.887]:
 box('展台',(2.978,y,.432),(.444,.917,.846),white,.058)
 box('蓝边',(2.948,y,.848),(.49,.924,.044),glass,.021)
 for z in [.28,.621]:
  line('展示柜凹槽',[(2.75,y-.4,z),(2.75,y+.4,z)],.006,pool)
plant(2.922,-4.992,.882,1.5)
for i in range(3):box('未拆的唱片',(2.933,-4.212,.891+i*.023),(.312,.318,.021),[plaid,pool,white][i],.007,.04*i)
for y in [-3.305,-4.495]:
 box('海报铝框',(3.211,y,2.143),(.034,.926,1.143),chrome,.013)
 box('海报白卡',(3.188,y,2.143),(.022,.894,1.104),white,.004)
for y in [-2.243,-3.496]:
 box('画框',(-2.72,y,2.147),(.076,1.096,1.295),white,.016)
for x in [-2.311,-2.25,-2.189,-2.128]:
 for y in [.29,-.977]:tube('光影亮线',(x,y,3.62),(x,y,3.638),.004,chrome)
for r,ma in [(.313,chrome),(.294,white)]:
 tube('挂钟',(3.153,-1.07,2.179),(3.175,-1.07,2.179),r,ma,bevel=.009,n=56)
for i in range(12):
 a=i*pi/6
 ball('钟刻',(3.149,-1.07+.242*sin(a),2.179+.242*cos(a)),(.005,.009,.014),cobalt)
for a,l in [(8*pi/30,.19),((-2+8/60)*pi/6,.13)]:
 tube('指针',(3.137,-1.07,2.179),(3.137,-1.07+l*sin(a),2.179+l*cos(a)),.009,blue)
# Light is baked on the architectural shell. Other objects stay available for glossy lighting.
sc.frame_set(1)
b.ops.object.select_all(action='DESELECT')
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(root/'art/blender/horizon-room.blend'),compress=True)
print('EDITABLE SAVED',len(sc.objects),flush=True)
