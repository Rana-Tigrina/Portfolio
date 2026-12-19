"""Desktop thermal press. Arguments specify a new .blend file. Units Y-up in browser."""
import bpy,sys,math
from pathlib import Path
out=Path(sys.argv[-1])
if not bpy.app.background or out.suffix!='.blend' or out.exists(): raise ValueError('Use a fresh background .blend destination')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.name='MM 01 Desktop press'
materials={}
for name,rgb,m,r in [
 ('Enamel','fc4a09',.13,.3),('Parchment','edeae0',.09,.39),('Trim','b8b8b0',.38,.33),
 ('Graphite','242629',.2,.35),('Rubber','100f0e',.03,.68),('Nickel','c7c8c9',.92,.22),('Ember','aa2706',.2,.4)]:
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 color=[(int(rgb[i:i+2],16)/255)**2.2 for i in [0,2,4]]+[1.]
 bsdf=mat.node_tree.nodes.get('Principled BSDF')
 for k,v in [('Base Color',color),('Roughness',r),('Metallic',m)]:bsdf.inputs[k].default_value=v
 mat.diffuse_color=color;materials[name]=mat
def piece(name,x,y,z,w,h,d,bevel,mat):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,-z,y))
 obj=bpy.context.object;obj.name=name;obj.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 b=obj.modifiers.new('Radius','BEVEL');b.width=bevel;b.segments=6;b.harden_normals=True
 n=obj.modifiers.new('Finish','WEIGHTED_NORMAL');n.keep_sharp=True
 obj.data.materials.append(materials[mat])
for x in [-1.68,1.68]:
 for z in [-1.14,1.14]:piece('Foot',x,-1.374,z,.51,.165,.42,.062,'Rubber')
piece('Base',0,-1.2,0,4.24,.29,3.0,.126,'Graphite')
piece('Joint',0,-1.069,0,4.245,.054,3.01,.021,'Ember')
piece('Shell',0,-.573,0,4.4,.965,3.16,.162,'Enamel')
piece('Seal',0,-.089,0,4.302,.055,3.06,.021,'Rubber')
piece('Lid',0,.085,0,4.39,.326,3.132,.125,'Parchment')
piece('Frame',-.684,-.571,1.569,2.41,.647,.111,.052,'Ember')
piece('Bezel',-.684,-.571,1.603,2.364,.603,.112,.052,'Graphite')
piece('Slot',0,.262,-.73,3.87,.142,1.19,.068,'Trim')
piece('Bed',0,.306,-.73,3.76,.13,1.081,.058,'Graphite')
piece('Well',0,.257,.725,3.834,.061,1.201,.03,'Trim')
piece('Tray',0,.298,.725,3.763,.063,1.138,.031,'Rubber')
for x in [-1.772,1.772]:
 piece('Guide',x,.48,-.731,.238,.435,1.17,.105,'Parchment')
 piece('Bearing',x,.559,-.731,.27,.275,.702,.077,'Nickel')
for i in range(6):
 x=-1.555+(i%3)*.563; z=.461+.53*(i//3)
 piece('Key'+str(i),x,.43,z,.506,.288,.471,.072,['Parchment','Parchment','Parchment','Graphite','Graphite','Graphite'][i])
piece('Feed',.196,.438,.727,.646,.303,1.008,.083,'Graphite')
piece('PrintKey',1.208,.477,.727,1.207,.379,1.012,.099,'Enamel')
piece('Jack',2.196,-.553,-.906,.117,.58,.636,.057,'Ember')
for i in range(12):
 piece('Vent',2.201,-.561,.055+i*.101,.014,.492,.048,.006,'Ember')
 piece('VentInner',2.21,-.58,.055+i*.101,.012,.448,.027,.005,'Rubber')
bpy.ops.wm.save_as_mainfile(filepath=str(out))
bpy.ops.export_scene.gltf(filepath=str(Path(__file__).with_name('assembly.glb')),export_format='GLB',export_apply=True)
