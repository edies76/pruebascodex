"""blender -b -t 3 --python pipeline/bake.py. Metres, Z up; export Y up."""
import bpy, json, math
from mathutils import Matrix,Vector
from pathlib import Path
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
manifest={}
root=Path.cwd()
def assign(obj):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
def join(objects):
    assign(objects[0])
    for obj in objects: obj.select_set(True)
    if len(objects)>1: bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return objects[0]
def optimize(obj,target):
    assign(obj)
    for typ in ['TRIANGULATE','DECIMATE']:
        m=obj.modifiers.new('lod',typ)
        if typ=='DECIMATE':
            m.ratio=min(1.,target/max(1,len(obj.data.polygons)))
        bpy.ops.object.modifier_apply(modifier=m.name)
def finish(o,name,count,scale=1):
    assign(o)
    low,high=Vector(o.bound_box[0]),Vector(o.bound_box[6])
    center=(low+high)*.5
    center.z=low.z
    o.data.transform(Matrix.Scale(scale,4) @ Matrix.Translation(-center))
    size=(high-low)*scale
    manifest[name]={'size':[round(s,4) for s in [size.x,size.z,size.y]], 'faces':[]}
    for i in range(2):
        if i:
            o=o.copy()
            o.data=o.data.copy()
            bpy.context.scene.collection.objects.link(o)
        o.name=name+str(i)
        optimize(o,count if not i else max(106,int(count*.18)))
        manifest[name]['faces'].append(len(o.data.polygons))
for key,src,n,scale in [
    ('bench','painted_wooden_bench',1100,1.09), ('hydrant','fire_hydrant',2650,1.15),
    ('bistro','outdoor_table_chair_set_01',2900,1.04), ('bin','metal_trash_can',1050,1),
    ('hatch','water_manhole_cover',1080,1.2),('sconce','street_lamp_02',1800,1)]:
    folder=root/'work'/'v6'/src
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(folder/(src+'.gltf')))
    objs=[]
    for o in set(bpy.data.objects)-before:
        if o.type!='MESH' or any(x in o.name for x in ('aged','rust','lid','chain')):
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        objs.append(o)
        for m in o.data.materials:
            bs=m.node_tree.nodes.get('Principled BSDF')
            for attr in ('Normal','Metallic','Roughness','Alpha'):
                for l in list(bs.inputs[attr].links): m.node_tree.links.remove(l)
            bs.inputs['Roughness'].default_value=.48
            bs.inputs['Metallic'].default_value=.37 if key!='bench' else .03
            m.surface_render_method='DITHERED'
            if 'glass' in m.name or 'bulb' in m.name:
                bs.inputs['Emission Color'].default_value=(1,.56,.21,1)
                bs.inputs['Emission Strength'].default_value=2
    finish(join(sorted(objs,key=lambda o:o.name)),key,n,scale)
for img in bpy.data.images:
    if '_diff_' in img.filepath or '_diff_' in img.name or '_diff_' in str(img.packed_file):
        img.scale(384,384)
        img.filepath_raw=str(root/'work'/'v6'/(img.name+'.jpg'))
        img.file_format='JPEG'
        img.save()
def metal(name,c,rough=.28,em=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value=.66 if rough<.5 else .08
    bs.inputs['Base Color'].default_value=(*c,1)
    bs.inputs['Roughness'].default_value=rough
    if em:
        bs.inputs['Emission Color'].default_value=(*c,1)
        bs.inputs['Emission Strength'].default_value=em
    return m
gold=metal('champagne',(.78,.404,.116))
iron=metal('gunmetal',(.067,.1,.14),.46)
sand=metal('travertine',(.66,.52,.384),.64)
glow=metal('incandescent',(1,.496,.113),.35,2.7)
ice=metal('azul',(.07,.65,1),.35,2.1)
def lathe(profile,material,N=32,scale=(1,1),matrix=Matrix.Identity(4),shift=0):
    verts=[]
    for j,(r,z) in enumerate(profile):
        for i in range(N):
            theta=2*pi*(i+shift)/N
            verts.append(matrix@Vector((scale[0]*r*cos(theta),scale[1]*r*sin(theta),z)))
    quads=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i)
           for j in range(len(profile)-1) for i in range(N)]
    mesh=bpy.data.meshes.new('lathe')
    mesh.from_pydata(verts,[],quads)
    o=bpy.data.objects.new('section',mesh)
    bpy.context.scene.collection.objects.link(o)
    mesh.materials.append(material)
    pieces.append(o)
def ring(r,z,h,m,segments=32,scale=(1,1),matrix=Matrix.Identity(4)):
    lathe([(0,z),(r,z),(r,z+h),(0,z+h)],m,segments,scale,matrix)
pieces=[]
# Tapered, fluted column and turned Ionic capital
lathe([(0,0),(.51,0),(.51,.19),(.445,.22),(.445,.33),(.37,.4),(.36,.55),(.31,3.55),(.34,3.64),(.34,3.76),(.49,3.95),(.5,4.07),(0,4.07)],sand,24)
for r,z in [(.47,.26),(.4,.43),(.36,3.6),(.43,3.84)]: ring(r,z,.044,gold,24)
for i in range(16):
    t=i*pi/8
    lathe([(.037,.48),(.029,3.55)],sand,6,matrix=Matrix.Rotation(t,4,'Z')@Matrix.Translation((.352,0,0))@Matrix.Rotation(-.016,4,'Y'))
finish(join(pieces),'column',1650)
pieces=[]
# Armillary fountain, bronze gyroscope rotating about three different axes
lathe([(0,0),(4.6,0),(4.6,.18),(4.41,.21),(4.29,.59),(4.1,.64),(4,.53),(0,.53)],iron,64)
ring(4.41,.48,.056,ice,64)
ring(4,.531,.03,ice,64)
lathe([(.1,.55),(1.69,.55),(.8,.84),(.48,1.7),(.1,2.29)],gold)
for i in range(3):
    R=3.15-i*.56
    M=Matrix.Translation((0,0,4.45))@Matrix.Rotation(.91*i,4,'Z')@Matrix.Rotation(.83+.47*i,4,'X')
    lathe([(R-.19,-.1),(R,-.1),(R,.1),(R-.19,.1),(R-.19,-.1)],gold,64,matrix=M)
    lathe([(R,.012),(R+.008,.06)],glow,64,matrix=M)
lathe([(1.07*cos(i*pi/16),4.45+1.07*sin(i*pi/16)) for i in range(-8,9)],glow)
finish(join(pieces),'atlas',3150)
pieces=[]
# Concentric scalloped metal crown intersected by eight tapering ribs
for i in range(5):
    z=i*5.3
    r=11.6-i*1.91
    s=(1,1.34)
    lathe([(0,z),(r,z),(r,z+1.27),(.98*r,z+2.8),(.78*r,z+6.9),(0,z+6.9)],iron,24,s)
    for dz,q in ((.46,1.005),(1.01,1.005),(2.41,.993)):
        ring(r*q,z+dz,.174,glow,24,s)
    for j in range(16):
        M=Matrix.Diagonal((1,1.34,1,1))@Matrix.Rotation(j*pi/8,4,'Z')@Matrix.Translation((r,0,z))
        lathe([(.44,0),(.56,2.62),(.21,6.3),(.01,8.45)],gold,6,matrix=M)
        lathe([(.156,.3),(.128,4.25),(.02,7.81)],glow,5,matrix=M@Matrix.Translation((.445,0,0)))
lathe([(2.87,25),(2.41,28),(1,32),(.54,40),(.18,50)],gold,16)
for i in range(7): ring(2.72-.23*i,27+i*.85,.18,glow,16)
ring(.36,49.8,.62,glow)
finish(join(pieces),'crown',8400)
print('RESOURCES',manifest)
(root/'src'/'collection.json').write_text(json.dumps(manifest,indent=2)+'\n')
bpy.ops.export_scene.gltf(filepath=str(root/'art'/'collection.glb'),export_format='GLB',export_yup=True,
    export_animations=False,export_image_format='JPEG',export_jpeg_quality=82)
