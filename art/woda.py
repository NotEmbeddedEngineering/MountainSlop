"""Blender 5.3. Rebuild Woda.blend and the three game meshes."""
import bpy, json, struct, subprocess, random
from math import sin, cos, tau
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
profile = json.loads(subprocess.check_output(['node', 'art/water-profile.mjs'], cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(159)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
batches = {'valley': [], 'siklawa': [], 'sapphire': []}
collections = {}
for key, label in zip(batches, ['Dolina', 'Srebrna Siklawa', 'Grota']):
    c = bpy.data.collections.new(label)
    scene.collection.children.link(c)
    collections[key] = c

def surface(key, label, rows, color):
    # Game axes (east, up, south) to Blender (east, north, up).
    vertices, faces, flow, lookup = [], [], [], {}
    def vertex(i, j):
        if (i,j) not in lookup:
            x,y,z,u,v,kind,*_ = rows[j][i]
            lookup[i,j] = len(vertices)
            vertices.append((x,-z,y))
            flow.append((u,v,kind))
        return lookup[i,j]
    for j in range(len(rows)-1):
        # The final wide lake row and first narrow channel row share the
        # centre strip. Reuse its indices, including the animated vertices.
        width = len(rows[j+1])
        offset = (len(rows[j])-width)//2
        for i in range(width-1):
            quad = [(i+offset,j),(i,j+1),(i+1,j+1),(i+1+offset,j)]
            if len(rows[j][i])>6 and min(rows[b][a][6] for a,b in quad)>1.65:
                continue
            faces.append([vertex(a,b) for a,b in quad])
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    attr = mesh.attributes.new('flow','FLOAT_VECTOR','POINT')
    for item, value in zip(attr.data,flow):
        item.vector = value
    uv = mesh.uv_layers.new(name='Przeplyw')
    for loop in mesh.loops:
        u,v,k = flow[loop.vertex_index]
        x,y,_ = vertices[loop.vertex_index]
        uv.data[loop.index].uv = (u,v) if k else (x*.08,y*.08)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mat = bpy.data.materials.get(color)
    if not mat:
        mat = bpy.data.materials.new(color)
        mat.use_nodes = True
        mat.diffuse_color = tuple((c/255)**2.2 for c in bytes.fromhex(color))+(1,)
        shader = mat.node_tree.nodes.get('Principled BSDF')
        shader.inputs['Base Color'].default_value = mat.diffuse_color
        shader.inputs['Roughness'].default_value = .18
        shader.inputs['IOR'].default_value = 1.333
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(label,mesh)
    collections[key].objects.link(obj)
    batches[key].append(obj)

surface('valley','Modry Staw i potok pod kładką',profile['valley'],'208a94')
surface('valley','Żabi Stawek',profile['pond'],'477f73')

rows = []
for left,right,y,z,elapsed,weight in profile['creek']:
    row = []
    for i in range(13):
        u = i/6-1
        crest = .026*sin(3.2*z+u*5)*cos(8*u-z*.47) if z != -97 else 0
        row.append((left+(right-left)*i/12,y+crest,z,u,elapsed,weight))
    rows.append(row)
surface('valley','Dopływ Siklawy',rows,'3dabb5')

surface('sapphire','Szafirowy Staw',[
    [(108+i*.75,profile['poolLevel'],-119+j*.75,0,0,0,((i*.91)**2+j*j)**.5-9.4)
     for i in range(-13,14)] for j in range(-12,13)],'196483')

# A broad folded sheet joins the last creek section. Narrow filaments
# separate at the lip, accelerate in free fall and fan out at the basin.
left,right,lip,start,*_ = profile['creek'][-1]
for layer in range(21):
    main = layer==0
    cx = (left+right)/2 if main else -25+8*((layer*.618034)%1)
    w = (right-left)/2 if main else rng.uniform(.14,.81) if layer<11 else rng.uniform(.045,.19)
    throw = 10.1 if main else rng.uniform(8.45,12.2)
    phase = rng.random()*tau
    drift = rng.uniform(-.88,.88)
    n = 36 if main else 5
    rows = []
    for j in range(45):
        t = j/44
        row = []
        for i in range(n+1):
            u = 2*i/n-1
            x = cx+w*u
            fold = .55*sin(3*x+2*t)+.23*cos(7*x-4*t)+.19*sin(15*x+6*t)
            spread = 1+t*(.24 if main else .44*sin(phase+9*t)+.22)
            x = cx+u*w*spread+t*(.18*fold if main else drift+.11*sin(phase+10*t))
            y = lip-.42*t-36.25*t*t
            z = start+t*(throw+fold+.26*sin(t*9+phase))
            row.append((x,y,z,u,t,layer+1))
        rows.append(row)
    surface('siklawa','Próg' if main else f'Struga {layer:02}',rows,
            '409cae' if main else 'b2dfeb' if layer<11 else 'e6fbff')

# Export actual triangulated Blender geometry, preserving per-point flow.
for key,objects in batches.items():
    vertices,indices = [],[]
    for obj in objects:
        mesh = obj.data
        mesh.calc_loop_triangles()
        offset = len(vertices)
        for vert,attr in zip(mesh.vertices,mesh.attributes['flow'].data):
            x,y,z = obj.matrix_world @ vert.co
            vertices.append((x,z,-y,*attr.vector))
        for tri in mesh.loop_triangles:
            indices.extend(offset+i for i in tri.vertices)
    with (root/'src/scene'/f'{key}.mesh').open('wb') as out:
        out.write(struct.pack('<II',len(vertices),len(indices)))
        for p in vertices:
            out.write(struct.pack('<6f',*p))
        out.write(struct.pack(f'<{len(indices)}H',*indices))
    print(key,len(vertices),len(indices)//3)

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='MATERIAL'
            v.region_3d.view_distance=59
            v.region_3d.view_location=(-21,92,16)
            v.region_3d.view_rotation=Vector((.5,1,-.38)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Woda.blend'),compress=True)
