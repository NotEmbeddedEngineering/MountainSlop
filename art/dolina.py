"""Terrain exposure bake and calcite relief on the underground survey, Blender 4.3."""
from pathlib import Path
import bpy, json, struct, subprocess
from math import sin, cos, sqrt
from mathutils import noise, Vector

root=Path(__file__).resolve().parents[1]
out=root/'src/scene'
data=json.loads(subprocess.check_output(['node','art/dolina-profile.mjs'],cwd=root))
bpy.ops.wm.read_factory_settings(use_empty=True)


def model(name, vertices, faces):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def clamp(a):
    return min(1,max(0,a))


def tint(mesh, colors):
    layer=mesh.color_attributes.new(name='Skała',type='BYTE_COLOR',domain='POINT')
    for cell,color in zip(layer.data,colors):
        cell.color_srgb=(*color,1)


w=data['width']
terrain=[(x,-z,y) for x,y,z in data['terrain']]
faces=[]
for j in range(w-1):
    for i in range(w-1):
        a=j*w+i
        faces.append((a,a+w,a+1))
        faces.append((a+1,a+w,a+w+1))
valley=model('Dolina · mapa ekspozycji',terrain,faces)
# Horizon slopes along eight rays determine sky visibility. Leave path
# heights and water levels untouched, only bake light for the runtime grid.
heights=[p.co.z for p in valley.data.vertices]
sky=bytearray()
colors=[]
for i,h in enumerate(heights):
    x,y=i%w,i//w
    shade=0
    for u,v in [(0,1),(0,-1),(1,0),(-1,0),(1,1),(-1,-1),(-1,1),(1,-1)]:
        rise=0
        for stride in (1,3,7,15):
            a=x+stride*u
            b=y+stride*v
            if a<0 or a>=w or b<0 or b>=w:
                break
            rise=max(rise,(heights[b*w+a]-h)/(stride*3))
        shade+=rise/sqrt(u*u+v*v+rise*rise)
    exposure=clamp(1-shade/8)
    sky.append(round(exposure*255))
    colors.append(tuple(exposure*c for c in ((.42,.59,.29) if h<100 else (.94,.93,.91) if h>188 else (.6,.56,.52))))
tint(valley.data,colors)
(out/'dolina.mesh').write_bytes(sky)

pos,col,indices=(data[k] for k in ('pos','col','indices'))
verts,colors=[],[]
for i in range(0,len(pos),3):
    x,h,z=pos[i:i+3]
    c=col[i:i+3]
    # The roof follows mineral beds. Fade towards paired vertices along
    # the welded seam. The walkable floor retains exact survey elevations.
    if i%6==3:
        headroom=clamp((h-pos[i-2]-1.7)/2)
        fracture=noise.noise(Vector((x*.89,z*.89,h*.55)),noise_basis='PERLIN_NEW')
        bed=sin(1.7*x-.78*z+h*.5+fracture)
        ledge=headroom*(.25*bed+.23*fracture)
        h+=ledge
        c=[clamp(a*(1-.18*ledge-.11*headroom)) for a in c]
    verts.append((x,-z,h))
    colors.append(c)

cave=model('Grota · sklepienie i spąg',verts,[indices[i:i+3] for i in range(0,len(indices),3)])
mesh=cave.data
tint(mesh,colors)
mesh.calc_loop_triangles()
assert len(mesh.vertices)<65536
with (out/'podziemia.mesh').open('wb') as f:
    f.write(struct.pack('<II',len(mesh.vertices),len(mesh.loop_triangles)*3))
    for p,rgb in zip(mesh.vertices,colors):
        x,y,z=p.co
        f.write(struct.pack('<hhhBBB',round(x*100),round(z*100),round(-y*100),
                            *[round(c*255) for c in rgb]))
    for tri in mesh.loop_triangles:
        f.write(struct.pack('<HHH',*tri.vertices))
print(len(mesh.vertices),'vertices,',len(mesh.loop_triangles),'triangles')
valley.hide_set(True)
valley.hide_render=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_end=4000
            space.shading.color_type='VERTEX'
            space.region_3d.view_distance=231
            space.region_3d.view_location=(123,98,19)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Dolina.blend'),compress=True)
