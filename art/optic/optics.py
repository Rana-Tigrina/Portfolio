"""Optic 50. Rebuild with Blender in a fresh, background process only."""
from math import sin,cos,pi,atan2,hypot
from pathlib import Path
import bpy,sys
if not bpy.app.background or sys.argv[-2]!='--' or not sys.argv[-1].endswith('.blend'):
    raise SystemExit('Use blender -b --factory-startup -P optics.py -- /path/to/new.blend')
output=Path(sys.argv[-1])
if output.exists(): raise FileExistsError(output)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name="Optic 50"
M=[]
for name,col,metal,rough in [
 ('Ceramic black',(.018,.021,.025),.43,.23),
 ('Palladium',(.62,.64,.69),.98,.21),
 ('Graphite',(.065,.069,.074),.9,.33),
 ('Vermilion',(.99,.065,.002),.36,.28),
 ('Titanium',(.32,.324,.341),.97,.28),
 ('Coated crystal',(.036,.066,.59),.72,.1),
 ('Vitreous rim',(.5,.71,1),.88,.084),
 ('Copper',(.86,.26,.078),.9,.21)]:
    m=bpy.data.materials.new(name);m.use_nodes=True
    node=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value=(*col,1)
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=rough
    m.diffuse_color=(*col,1)
    M.append(m)
K,S,G,O,T,B,E,C=range(8)
V=[];F=[];smooth=[];material=[]
def vertex(x,y,z):
    V.append((x,-z,y))
    return len(V)-1
def face(v,mat,s=False):
    F.append(v);material.append(mat);smooth.append(s)
def finish(name,z=0):
    g=bpy.data.meshes.new(name);g.from_pydata(V,[],F)
    for mat in M:g.materials.append(mat)
    g.polygons.foreach_set('material_index',material)
    g.polygons.foreach_set('use_smooth',smooth)
    g.update()
    o=bpy.data.objects.new(name,g);scene.collection.objects.link(o);o.location=(0,-z,0)
    V.clear();F.clear();smooth.clear();material.clear()
    return o
# Profiles rotate about the optical axis. Each bevel is real geometry.
def spin(profile,c,n=128,x=0,y=0,close=True,flat=False):
    rings=[]
    for r,z in profile:
        rings.append([vertex(x+r*cos(i*2*pi/n),y+r*sin(i*2*pi/n),z) for i in range(n)])
    for a,b in zip(rings,rings[1:]+rings[:int(close)]):
        for i in range(n):
            j=(i+1)%n
            face([a[i],a[j],b[j],b[i]],c,not flat)
def ring(r,R,z,w,c,b=.008,n=128):
    b=min(b,w*.47,(R-r)*.47)
    spin([(R-b,z),(R,z+b),(R,z+w-b),(R-b,z+w),(r+b,z+w),(r,z+w-b),(r,z+b),(r+b,z)],c,n)
def sector(a,b,r,R,z,w,c,n=2):
    rings=[]
    for i in range(n+1):
        t=a+(b-a)*i/n
        rings.append([vertex(d*cos(t),d*sin(t),h) for d,h in [(R,z),(R,z+w),(r,z+w),(r,z)]])
    for p,q in zip(rings,rings[1:]):
        for j in range(4):
            k=(j+1)%4;face([p[j],q[j],q[k],p[k]],c)
    face(rings[0],c);face(rings[-1][::-1],c)
def ribs(r,z,w,count,R,c,frac=.53,offset=0):
    for i in range(count):
        a=(i+offset)*2*pi/count
        sector(a,a+2*pi/count*frac,r,R,z,w,c,1)
def Torus(r,z,width,c):
    spin([(r+cos(i*pi/5)*width,z+sin(i*pi/5)*width) for i in range(10)],c)
def bolts(r,z,n=8):
    for i in range(n):
        a=2*pi*(i+.5)/n;x=r*cos(a);y=r*sin(a)
        spin([(.042,z),(.039,z+.014),(.035,z+.019),(.019,z+.019),(.018,z+.001)],T,18,x,y)
        spin([(.019,z+.009),(.00001,z+.009)],K,6,x,y,False,True)
# Nine independently animated modules, ordered from back to front.
ring(.87,1.21,-.11,.19,T,.025)
ring(.92,1.29,.035,.045,S)
ring(.79,.939,-.146,.19,K)
ribs(1.14,-.16,.085,3,1.265,S,.17)
bolts(1.12,.08)
finish('Cell0',-.795)
ring(1.029,1.417,-.1,.172,G,.019)
ring(1.395,1.456,-.069,.031,S)
ring(1.35,1.436,.04,.057,O,.014)
ring(1.09,1.12,.07,.028,S)
ribs(1.403,-.037,.075,123,1.438,K)
ribs(1.14,.072,.012,54,1.28,T,.51)
finish('Cell1',-.598)
ring(.981,1.424,-.155,.304,K,.026)
ribs(1.405,-.142,.275,162,1.485,G,.625)
ring(1.339,1.469,-.164,.037,T)
ring(1.339,1.45,.138,.025,K)
for i in range(5):ring(1.07+.047*i,1.104+.047*i,.147,.009,T,.003)
finish('Cell2',-.323)
ring(1.035,1.439,-.114,.226,G,.017)
ring(1.421,1.447,-.082,.018,S)
ring(.98,1.063,-.046,.136,O)
for i in range(24):
    a=i*pi/12
    sector(a,a+.125,1.15,1.32,.1,.032,C,5)
    sector(a+.016,a+.075,1.435,1.451,-.052,.102,K)
bolts(1.38,.113,12)
finish('Cell3',-.025)
ring(1.133,1.451,-.106,.212,T,.017)
ring(1.07,1.193,-.084,.151,K)
ribs(1.444,-.095,.178,180,1.481,S,.41)
ring(1.367,1.479,.086,.031,S)
ring(1.23,1.29,.087,.03,G)
bolts(1.337,.106,10)
finish('Cell4',.221)
ring(1.094,1.445,-.075,.161,K)
ring(1.442,1.461,-.047,.109,O)
ring(1.434,1.471,.008,.014,S,.003)
ring(1.1,1.192,.053,.053,G)
ribs(1.18,.087,.008,110,1.31,S,.15)
finish('Cell5',.431)
ring(1.081,1.417,-.11,.197,G,.018)
ring(1.393,1.436,-.108,.034,T)
ribs(1.408,-.069,.139,155,1.449,K,.59)
ring(1.235,1.435,.067,.044,S)
ring(1.06,1.162,.056,.054,S)
finish('Cell6',.641)
# Lens carrier, rubber gasket and anti-reflective elements.
ring(.998,1.357,-.117,.123,K)
for i in range(5):ring(1.025+.038*i,1.052+.038*i,-.012,.027+i*.011,G,.004)
Torus(1.016,.021,.009,E)
ring(1.288,1.428,-.078,.167,T,.018)
ring(1.358,1.439,-.031,.038,K,.007)
ring(1.349,1.416,.07,.033,S)
finish('Cell7',.865)
ring(1.068,1.402,-.05,.109,G,.022)
ring(1.116,1.368,.046,.017,K,.004)
ring(1.081,1.101,.056,.013,S,.003)
ring(1.356,1.381,.044,.021,T,.004)
ring(1.059,1.076,.028,.024,O,.004)
ribs(1.39,-.026,.052,184,1.414,T,.435)
bolts(1.311,.063,4)
finish('Cell8',1.011)
# Optical blank with spherical curvature and a precision-ground rolled edge.
profile=[(1.044,-.086),(1.056,-.066),(1.056,.003),(1.045,.013)]
profile+=[(1.039*(1-i/22),.015+.188*(1-(1-i/22)**2)) for i in range(23)]
spin(profile,B,160,close=False)
finish('Crown',1.023)
# One shutter leaf reused in the motor; a bevel follows a skewed path.
def plate(a,b,c):
    rings=[]
    for z,scale in [(-.019,.984),(-.013,1),(.008,1),(.013,.986)]:
        p=[]
        for j in range(48):
            u=j*2*pi/48
            x=a*scale*cos(u);y=b*scale*sin(u)
            p.append(vertex(x,y+.19*x*x,z))
        rings.append(p)
    for r,s in zip(rings,rings[1:]):
        for j in range(48):face((r[j-1],r[j],s[j],s[j-1]),c,True)
    face(rings[0][::-1],c);face(rings[-1],c)
plate(.739,.237,T)
spin([(.067,.01),(.064,.021),(.016,.021),(.014,.009)],S,24,.58,.052)
finish('Leaf',.577)
bpy.ops.wm.save_as_mainfile(filepath=str(output))
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_name('assembly.glb')),export_format='GLB',export_normals=True,export_texcoords=False)
