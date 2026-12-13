"""Blender 4.3: three mountain ranges in polar grids, .1 m radial resolution."""
import bpy
import struct, random
from mathutils import noise, Vector
from math import cos, sin, tau, hypot
from pathlib import Path

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
cols,rows=768,18
ridge_names=['Turnie nad lasem','Pasmo zachodnie','Dalekie szczyty']
palette=[(.11,.18,.23),(.25,.36,.45),(.68,.76,.82)]
models=[]


def fb(x,y,k):
    return noise.noise(Vector((x,y,k)),noise_basis='PERLIN_NEW')


for layer,name in enumerate(ridge_names):
    points,faces=[],[]
    seed=layer*6.37
    rng=random.Random(384+layer)
    # Sky lines from individual peaks. Offset each range to expose saddles.
    n=14+layer*4
    ridges=[(tau*(i+rng.uniform(-.42,.42))/n, rng.uniform(137,235)+layer*92,
             rng.uniform(.58,1.08)) for i in range(n)]
    for i in range(cols):
        a=tau*i/cols
        x,y=cos(a),sin(a)
        # Exposed crags alternate with glacial saddles. Ridge lines migrate
        # along each buttress, forming long flutes rather than radial cones.
        large=fb(x*3,y*3,seed)
        medium=1-abs(fb(x*6,y*6,seed))
        needles=abs(fb(x*17,y*17,seed))
        crest=max(high-2*abs(sin((a-theta)/2))*(785+306*layer)*grade
                  for theta,high,grade in ridges)
        summit=crest+large*55+(medium-.72)*53+needles*19
        dist=466+layer*321
        width=425+116*fb(x*3,y*3,seed+7)
        for j in range(rows):
            t=j/(rows-1)
            r=dist+t*width
            off=(1-t)*fb(5*x,5*y,seed+1)
            flute=1-abs(fb(12*x+off,12*y-off,seed+2*t))
            gully=abs(fb(35*x+t,35*y,seed+3*t))
            h=-79+(summit+79)*(t**1.35)
            h+=t**.5*(28*(flute-.78)-16*gully+fb(49*x,49*y,seed+t*13)*11)
            points.append((r*x,99-r*y,h))
            if j<rows-1:
                k,m=i*rows+j,((i+1)%cols)*rows+j
                faces.append((k,k+1,m+1,m))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=palette[layer]+(1,)
    mesh.materials.append(mat)
    scene.collection.objects.link(bpy.data.objects.new(name,mesh))
    models.append(mesh)

with (root/'src/scene/panorama.mesh').open('wb') as out:
    out.write(struct.pack('<HHH',len(models),cols,rows))
    for mesh in models:
        for v in mesh.vertices:
            x,y,z=v.co
            out.write(struct.pack('<Hh',round(hypot(x,99-y)*10), round(z*10)))
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.clip_end=6500
            space.shading.color_type='MATERIAL'
            space.region_3d.view_distance=3100
            space.region_3d.view_location=(0,99,60)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Panorama.blend'),compress=True)
