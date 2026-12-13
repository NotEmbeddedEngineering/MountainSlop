"""Rebuild the editable Blender scene and the compact offline game mesh.
Run under Blender 4.3 with --background --python art/bukowiec.py or with bpy 4.3.
All design coordinates are local game metres (x, height, z).
"""
from pathlib import Path
from math import sin, cos, pi, tau
from random import Random
import json
import struct
import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
spec = json.loads((ROOT / "src/world/tower.json").read_text())
R, r, H = spec["outer"], spec["inner"], spec["rise"]
N, M = spec["perTurn"], spec["perTurn"] * spec["turns"]
D = tau / N
F, B = spec["frame"], spec["deck"]
cut = spec["openingSteps"]
oak, cedar, dark, iron = 0xbc7540, 0x844328, 0x532e21, 0x303d43
jade, seam, brass = 0x296060, 0x49817a, 0xebaa4a
planks = [0xcd8952, 0xb87a46, 0xd19058, 0xb6753d, 0xc98a59]
rng = Random(82)
bpy.ops.wm.read_factory_settings(use_empty=True)
mats = {}
parts = {}


def pos(a, radius, h):
    return Vector((radius * sin(a), h, radius * cos(a)))


def part(name, vertices, faces, color):
    if color not in mats:
        mat = bpy.data.materials.new(f"{color:06x}")
        mat.diffuse_color = [((color >> i & 255) / 255) ** 2.2 for i in [16, 8, 0]] + [1]
        mats[color] = mat
    v, f, cols = parts.setdefault(name, ([], [], []))
    k = len(v)
    v.extend((x, -z, y) for x, y, z in vertices)
    f.extend(tuple(k + i for i in face) for face in faces)
    cols.extend([color] * len(faces))


def prism(name, a, b, color):
    n = len(a)
    faces = [tuple(reversed(range(n))), tuple(range(n))]
    faces.extend((i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n))
    part(name, a+b, faces, color)


def beam(name, a, b, w, color, depth=None, sides=4):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    x = axis.cross(Vector((0, 1, 0)))
    if x.length < 0.0001:
        x = Vector((1, 0, 0))
    x.normalize()
    z = axis.cross(x)
    w2 = w / (2*cos(pi/sides))
    offsets = [(x*cos((i+.5)*tau/sides)*w2 + z*sin((i+.5)*tau/sides)*w2*(depth or w)/w)
               for i in range(sides)]
    prism(name, [a+v for v in offsets], [b+v for v in offsets], color)


def arc(name, start, end, inside, outside, h, thick, color):
    def layer(y):
        return [pos(a, d, y) for a, d in ((start, inside),(start, outside),(end, outside),(end, inside))]
    prism(name, layer(h-thick), layer(h), color)


def vertical(name, angle, radius, bottom, top, size, color, sides=8):
    beam(name, pos(angle, radius, bottom), pos(angle, radius, top), size, color, sides=sides)


# Octagonal structural frame with a clear entrance in its southern bay.
for i in range(8):
    a, b = (i-.5)*pi/4, (i+.5)*pi/4
    vertical("Fundamenty", a, F, -.66, .52, .69, 0x776a5d)
    vertical("Słupy", a, F, .5, H-.18, .4, dark)
    vertical("Taras • podpory", a, B-.18, H, H+3.46, .225, cedar)
    for j in range(4):
        h, k = j*H/4, (j+1)*H/4
        if j or i:
            for u, v in [(a,b),(b,a)]:
                dist = F + (.092 if u == a else -.092)
                beam("Krzyżulce", pos(u,dist,h+.18),pos(v,dist,k-.22),.156,oak,.185)
        beam("Rygle",pos(a,F,k-.21),pos(b,F,k-.21),.34,cedar,.35)
        vertical("Okucia",a,F,k-.44,k-.04,.469,iron)
        beam("Nity",pos(a,F+.2,k-.22),pos(a,F+.28,k-.22),.098,brass,sides=8)
    beam("Wsporniki tarasu", pos(a,F,H-1.6),pos(a,B-.13,H-.26),.226,oak)
    beam("Oczep",pos(a,B-.18,H+3.27),pos(b,B-.18,H+3.27),.23,dark,.31)
    for u,v in [(a,b),(b,a)]:
        beam("Miecze",pos(u,B-.18,H+2.32),pos(u,B-.18,H+3.24).lerp(pos(v,B-.18,H+3.24),.24),.148,oak)
    # Pitched metal roof, exposed rafters and folded seams.
    peak = Vector((0,H+6.04,0))
    beam("Krokwie",pos(a,B+.61,H+3.21),peak,.175,cedar,.26)
    for k in range(8):
        u, v = [pos(a,B+.65,H+3.33).lerp(pos(b,B+.65,H+3.33),t/8) for t in (k,k+1)]
        part("Dach • patyna",[u,v,peak],[(0,1,2)], jade if k%2 else 0x306767)
        beam("Rąbki",u,peak,.068 if k==0 else .039,seam)
    beam("Okap",pos(a,B+.65,H+3.28),pos(b,B+.65,H+3.28),.134,dark,.22)
    beam("Listwy",pos(a,B+.71,H+3.33),pos(b,B+.71,H+3.33),.062,brass)

vertical("Iglica",0,0,H+5.92,H+7.61,.099,iron)
vertical("Iglica",0,0,H+5.91,H+6.3,.44,brass)
vertical("Iglica",0,0,H+7.59,H+7.81,.22,brass)
beam("Wiatrowskaz",(-1.19,H+7.12,0),(1.19,H+7.12,0),.064,brass)
part("Wiatrowskaz",[(x,H+7.12+y,0) for x,y in [(-1.39,0),(-.78,.31),(-.78,-.31),
      (.64,-.19),(.64,.19),(1.31,.39),(1.17,0),(1.31,-.39)]],[(0,1,2),(3,4,5,6,7)],brass)

for i in range(8):
    a = tau*i/8
    vertical("Trzon",a,r-.23,-.16,H-.19,.236,dark)
    for j in range(4):
        h = j*H/4
        beam("Trzon",pos(a,r-.23,h),pos(a+pi/4,r-.23,min(H-.24,h+H/4)),.15,cedar)
        beam("Trzon",pos(a,r-.23,h),pos(a+pi/4,r-.23,h),.17,oak)
for i in range(M):
    a,b,h,k = i*D,(i+1)*D,i*H/M,(i+1)*H/M
    arc(f"Stopnie • obrót {1+i//N}",a,b,r-.13,R+.06,k,.142,rng.choice(planks))
    arc("Noski",a,a+.012,r,R,k+.003,.063,0xe3ad6f)
    for radius in (r,R):
        beam("Policzki",pos(a,radius,h-.18),pos(b,radius,k-.18),.155,dark,.26)
        if i%2==0:
            vertical("Tralki schodów",a,radius,h-.25,h+1.12,.101,cedar)
        for t in (.52,1.12):
            beam("Poręcze schodów",pos(a,radius,h+t),pos(b,radius,k+t),
                 .118 if t>1 else .057,oak if t>1 else iron, sides=6)
    if i%6==0:
        beam("Legary schodów",pos(a,r-.23,h-.22),pos(a,F,h-.22),.17,cedar,.183)

# Leave full headroom over the final quarter-turn.
for i in range(N):
    a,b = i*D,(i+1)*D
    for inner,outer in [(0.088,r-.02),(r-.018,R+.06),(R+.063,B)]:
        if i>=N-cut and r-.1<inner<r: continue
        arc("Podest",a,b-.00025,inner,outer,H,.175,rng.choice(planks))
    beam("Fartuch",pos(a,B,H-.16),pos(b,B,H-.16),.14,cedar,.33)
    vertical("Tralki tarasu",a,B-.12,H,H+1.12,.102,cedar)
    for h in (.33,.69,1.125):
        beam("Balustrada",pos(a,B-.12,H+h),pos(b,B-.12,H+h),.133 if h>1 else .052,oak if h>1 else iron)
    if i>=N-cut:
        for radius in (r-.05,R+.06):
            vertical("Właz",a,radius,H,H+1.12,.087,cedar)
            for h in (.55,1.11):
                beam("Właz",pos(a,radius,H+h),pos(b,radius,H+h),.087,oak)
vertical("Podest",0,0,H-.175,H,.184,dark)
for h in (.55,1.11):
    beam("Właz",pos(-cut*D,r,H+h),pos(-cut*D,R,H+h),.098,oak)
for a in (-pi/8,pi/8):
    beam("Latarnie",pos(a,F,2.7),pos(a,F+.62,2.7),.083,iron)
    vertical("Latarnie",a,F+.51,2.52,2.72,.092,iron)
    vertical("Latarnie",a,F+.51,2.41,2.53,.39,iron)
    vertical("Latarnie",a,F+.51,2.03,2.42,.253,0xffcf78)
    vertical("Latarnie",a,F+.51,1.96,2.05,.34,iron)

# Bake a position + palette mesh. The .blend remains split into editable parts.
indices, vertices = [], {}
for name,(coords,faces,cols) in parts.items():
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(coords,[],faces)
    palette = sorted(set(cols))
    for c in palette: mesh.materials.append(mats[c])
    for face,c in zip(mesh.polygons,cols):
        face.material_index = palette.index(c)
    mesh.update()
    obj = bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        for index in tri.vertices:
            x,y,z = mesh.vertices[index].co
            key = (round(1000*x),round(1000*z),round(-1000*y),cols[tri.polygon_index])
            indices.append(vertices.setdefault(key,len(vertices)))

with (ROOT / 'src/scene/bukowiec.mesh').open('wb') as f:
    f.write(struct.pack('<II',len(vertices),len(indices)))
    for x,y,z,c in vertices:
        f.write(struct.pack('<hhhBBB',x,y,z,c>>16,(c>>8)&255,c&255))
    f.write(struct.pack(f'<{len(indices)}H',*indices))
# Present the whole lookout and its material colours when opening the .blend.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.shading.color_type = "MATERIAL"
            view.region_3d.view_location = (0,0,H*.68)
            view.region_3d.view_distance = 36
            view.region_3d.view_rotation = Vector((-.29,1,-.19)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/Bukowiec.blend'),compress=True)
print(len(vertices),len(indices)//3,'triangles')
