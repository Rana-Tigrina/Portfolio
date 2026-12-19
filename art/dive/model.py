"""Build the modular arcade and the frog's sculpted body. Run with Blender in background, factory startup."""
import bpy, math, sys, os
from math import sin,cos,pi,sqrt,exp
from mathutils import Vector
from pathlib import Path
out = Path(__file__).resolve().parents[2]/'public/rana/dive'
if not bpy.app.background or len(sys.argv)<3 or sys.argv[-2]!="--" or not sys.argv[-1].endswith(".blend"):
    raise SystemExit("Run in a background Blender process with -- /path/to/new.blend")
if Path(sys.argv[-1]).exists():
    raise FileExistsError("Choose a new .blend destination to preserve existing work")
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.fps=30
sc.name="Monsoon | Elements"
# Coordinates in design space are y-up, the same as in the film.
def lin(h):
    return tuple((int(h[j:j+2],16)/255)**2.2 for j in (0,2,4))+(1.,)
v=[]; faces=[]; colors=[]; smooth=[]
def point(p,c):
    v.append((p[0],-p[2],p[1]));colors.append(lin(c) if isinstance(c,str) else c)
    return len(v)-1
def face(f,s=True):
    faces.append(f);smooth.append(s)
def surface(n,m,func,close=True,shaded=True,flip=False):
    ids=[[point(*func(i/n,j/m)) for j in range(m+int(not close))] for i in range(n+1)]
    for a,b in zip(ids,ids[1:]):
        for j in range(m):
            k=(j+1)%len(a)
            p=(a[j],a[k],b[k],b[j]);face(p[::-1] if flip else p,shaded)
def finish(name,loc=(0,0,0)):
    me=bpy.data.meshes.new(name)
    me.from_pydata(v,[],faces)
    me.polygons.foreach_set('use_smooth',smooth)
    col=me.color_attributes.new(name='Inlay',type='BYTE_COLOR',domain='POINT')
    col.data.foreach_set('color',[c for rgba in colors for c in rgba])
    me.update()
    obj=bpy.data.objects.new(name,me);sc.collection.objects.link(obj)
    obj.location=loc
    mat=bpy.data.materials.new(name+' | enamel')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    vc=nodes.new('ShaderNodeVertexColor');vc.layer_name=col.name
    mat.node_tree.links.new(vc.outputs[0],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.27
    mat.use_backface_culling=False
    me.materials.append(mat)
    print(name,len(v),len(faces))
    v.clear();faces.clear();smooth.clear();colors.clear()
    return obj
def oval(x,y,z,a,b,d,c,angle=0,n=10,m=6):
    def f(i,j):
        u=pi*(i-.5);w=2*pi*j
        X=a*cos(u)*cos(w);Y=b*sin(u)
        return (x+X*cos(angle)-Y*sin(angle),y+X*sin(angle)+Y*cos(angle),z+d*cos(u)*sin(w)),c
    surface(m,n,f,flip=True)
def lathe(x,y,z,profile,c,m=20,flute=0):
    def f(i,j):
        h,r=profile[round(i*(len(profile)-1))];t=2*pi*j;r*=1+flute*cos(10*t)
        return (x+r*cos(t),y+h,z+r*sin(t)),c
    surface(len(profile)-1,m,f,flip=True)
def box(x,y,z,w,h,d,c):
    a=[point((x+w*(i%2-.5),y+h*((i>>1)%2-.5),z+d*((i>>2)-.5)),c) for i in range(8)]
    for ids in ((0,2,3,1),(4,5,7,6),(0,4,6,2),(1,3,7,5),(2,6,7,3),(0,1,5,4)):
        face([a[i] for i in ids],False)
def tube(path,r,c,m=8):
    def f(i,j):
        k=round(i*(len(path)-1))
        tangent=(Vector(path[min(k+1,len(path)-1)])-Vector(path[max(k-1,0)])).normalized()
        axis=Vector((0,0,1)) if abs(tangent.z)<.97 else Vector((0,1,0))
        a=tangent.cross(axis).normalized();b=tangent.cross(a)
        return Vector(path[k])+r*(cos(j*2*pi)*a+sin(j*2*pi)*b),c
    surface(len(path)-1,m,f)
brass='df852b';gold='ffcc62';light='fff0ab';ink='112952';lapis='244d87';jade='15949c';rose='e51a4a';stone='446ea0'
def flower(x,y,z,r,count=8,missing=False):
    for k in range(count):
        if missing and k==2:continue
        t=k*2*pi/count
        oval(x+cos(t)*r*.6,y+sin(t)*r*.6,z,r*.4,r*.145,r*.12,light,t,6,4)
    oval(x,y,z+.02,.28*r,.28*r,.2*r,brass)
    oval(x,y,z+.07,.21*r,.21*r,.17*r,rose)
def jewel(x,y,z,r):
    for size,d,c in [(1,0,brass),(.85,.03,light),(.72,.07,rose)]:
        oval(x,y,z+d,r*size,r*size,.12,c,n=12)
# Lobed voussoirs, two raised rails, floral spandrels, a crown with one missing petal.
def curve(t,r=0):
    a=t*pi
    k=.16*abs(sin(9*a))**.74
    return (3.07+k+r)*cos(a),4.18+(3.69+k+r)*sin(a)+.38*(1-abs(cos(a)))**9
def rail(r,z,rad,c):
    tube([(*curve(i/144,r),z) for i in range(145)],rad,c)
for z in (-.52,.52):
    surface(144,1,lambda t,u:((curve(t)[0],curve(t)[1]*(1-u)+9.75*u,z),lapis),False,flip=z<0)
surface(144,1,lambda t,u:((*curve(t),u*1.04-.52),ink),False)
for r,z,rad,c in [(0,.53,.085,brass),(.055,.6,.04,light),(.18,.56,.09,jade),(.31,.54,.045,gold),(.38,.55,.022,light),(.72,.56,.055,gold),(.79,.55,.024,brass),(.08,-.52,.09,gold)]:
    rail(r,z,rad,c)
for i in range(45):
    x,y=curve((i+.5)/45,.537)
    if i%5==2:jewel(x,y,.59,.167)
    else:flower(x,y,.58,.134,6)
for s in (-1,1):
    x=s*3.55
    box(s*4.63,4.86,0,3.13,9.72,1.02,ink)
    box(s*4.79,7.3,.51,2.4,4.45,.12,lapis)
    for j in range(3):
        p=[]
        for i in range(71):
            u=i/70;t=2*pi*(1.35*u-j*.12)
            X=s*(2.98+j*.62+.27*sin(t));Y=6.66-j*.72+u*(2.43+j*.72)
            p.append((X,Y,.64))
            if i%7==3:
                oval(X+s*.116,Y,.647,.078,.21,.04,light,.83*s,6,4)
                oval(X-s*.116,Y,.647,.078,.21,.04,jade,-.83*s,6,4)
        tube(p,.024,gold,5)
    for j in range(3):flower(s*(3.02+j*.62),8.92-j*.6,.67,.32)
    for x1 in (4.83,5.95):
        box(s*x1,4.62,.58,.16,9.24,.24,brass)
        box(s*x1,4.62,.73,.05,9.24,.04,light)
    for j in range(10):
        a=s*5.39;b=.46+j*.92
        tube([(a,b-.46,.635),(a+.49,b,.635),(a,b+.46,.635),(a-.49,b,.635),(a,b-.46,.635)],.044,gold,6)
        flower(a,b,.66,.28,6)
    lathe(x,0,.45,[(0,.83),(.47,.83),(.69,.63),(.9,.57),(2.93,.415),(3.47,.44),(3.84,.66),(4.18,.62)],stone,40,.048)
    for h,r in [(.42,.89),(.69,.7),(.95,.61),(1.15,.59),(3.24,.48),(3.48,.54),(3.8,.73),(4,.71)]:
        lathe(x,h,.45,[(-.1,r*.85),(-.06,r),(0,r*1.04),(.06,r),(.1,r*.85)],gold,24)
    for j in range(12):
        t=pi*j/6
        lathe(x+.44*cos(t),1.16,.45+.44*sin(t),[(0,.035),(1.99,.018)],brass,6)
    for h,r,c in [(0,.87,ink),(.28,.79,brass),(4.21,.83,gold),(4.37,.97,ink),(4.53,.94,gold)]:
        box(x,h,0,r*2,.16,r*3,c)
    flower(x,4.97,1.21,.43,8)
    for j in range(7):jewel(x,1.33+j*.27,.99,.1)
for y,w,d,c in [(9.22,.14,1.35,gold),(9.47,.42,1.4,ink),(9.73,.12,1.74,brass),(9.86,.13,1.96,light)]:
    box(0,y,0,12.36,w,d,c)
for i in range(35):
    x=(i-17)*.343
    oval(x,9.46,.73,.11,.148,.064,gold,n=6,m=4)
flower(0,8.85,.73,.53,8,True)
finish('Arcade')
# Onion domes with narrow gilded ribs. Place only over the rooftop cupolas.
profile=[(0,1.13),(.13,1.22),(.26,1.06),(.39,1.07),(.6,1.2),(.88,1.27),(1.16,1.22),(1.46,1.06),(1.72,.8),(1.94,.51),(2.08,.23),(2.24,0)]
lathe(0,0,0,profile,lapis,64,.025)
for i in range(16):
    a=pi*i/8
    tube([((r*1.028)*cos(a),y,(r*1.028)*sin(a)) for y,r in profile],.026,gold,6)
lathe(0,0,0,[(2,.32),(2.12,.36),(2.21,.16),(2.28,.07),(2.46,.18),(2.52,.15),(2.61,.04),(3,0)],gold)
lathe(0,0,0,[(.18,1.25),(.26,1.28),(.33,1.21)],gold,40)
finish('Cupola',(0,0,10))
# Rana. Cubic longitudinal loft, raised orbital crests, racing stripes and ivory bib.
green='6fb934';cream='ffdb82'
def interpolate(points,t):
    t*=len(points)-1;j=min(int(t),len(points)-2);u=t-j
    A,B,C,D=[points[max(0,min(len(points)-1,j+k))] for k in (-1,0,1,2)]
    return [.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u**2+(-a+3*b-3*c+d)*u**3) for a,b,c,d in zip(A,B,C,D)]
profile=[(-.795,.001,.321,.002),(-.765,.172,.314,.088),(-.67,.317,.321,.152),(-.49,.44,.35,.226),(-.3,.457,.36,.266),(-.13,.398,.34,.232),(.1,.39,.324,.254),(.35,.35,.32,.24),(.54,.268,.307,.18),(.666,.155,.308,.109),(.705,.002,.3,.002)]
def body(t,u):
    z,w,h,r=interpolate(profile,t);a=u*2*pi;x=w*cos(a)
    y=h+r*sin(a)+max(sin(a),0)**.75*.17*exp(-((z+.395)/.19)**2-((abs(x)-.246)/.154)**2)
    q=abs((u-.25)*2*pi);line= .72+.14*cos(6*z)
    c=(cream if sin(a)<-.22 else 'b4da38' if sin(a)<-.04 else green)
    if z>-.47 and sin(a)>-.03:
        if abs(q-line)<.29:c='075649'
        if abs(q-line)<.065:c=gold
        if abs(q-line-.39)<.045:c='d7e95b'
    return (x,y,z),c
surface(76,104,body)
for s in [-1,1]:
    oval(.254*s,.545,-.411,.208,.239,.22,green,n=40,m=24)
    oval(.137*s,.426,-.686,.023,.015,.027,'33422a',n=12)
    for i in range(8):
        a=i*.59
        oval(s*(.388+.01*cos(i)),.378+.048*sin(a*3),-.152+i*.029,.009,.012,.014,gold,n=7,m=4)
# Smile follows the snout in three dimensions
tube([(w*cos(a),h+r*sin(a),z-.006) for z,w,h,r,a in
      [(*interpolate(profile,.025+.33*abs(i/40)),pi+(.26-.5*(i/40)**4) if i<0 else -(.26-.5*(i/40)**4)) for i in range(-40,41)]],.009,'40241d',9)
finish('Rana',(0,-3,0))
# GLB and an editable separate Blender source file
sc.view_settings.view_transform='Standard'
bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1])
bpy.ops.export_scene.gltf(filepath=str(out/'monsoon.glb'),export_format='GLB',export_yup=True,export_texcoords=False,export_vertex_color='ACTIVE',export_normals=True)
