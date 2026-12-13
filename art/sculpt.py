"""Blender 4.3 helpers. Points in game axes (east, up, south), metres."""
import bpy
import struct
from mathutils import Vector
from math import cos, sin, tau, pi
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
materials = {}


def shade(rgb, strength):
    return int.from_bytes(bytes(max(0, min(255, round(v*strength))) for v in rgb.to_bytes(3, 'big')), 'big')


def blender(p):
    return (p[0], -p[2], p[1])


class Model:
    def __init__(self, label, origin=(0, 0, 0)):
        self.collection = bpy.data.collections.new(label)
        scene.collection.children.link(self.collection)
        self.origin = Vector(blender(origin))

    def part(self, name, verts, faces, rgb):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([blender(v) for v in verts], [], faces)
        mesh.update()
        if rgb not in materials:
            mat = bpy.data.materials.new(f'{rgb:06x}')
            mat.diffuse_color = tuple((v/255)**2.2 for v in rgb.to_bytes(3,'big')) + (1,)
            materials[rgb] = mat
        mesh.materials.append(materials[rgb])
        obj = bpy.data.objects.new(name, mesh)
        obj.location = self.origin
        self.collection.objects.link(obj)
        return obj

    def rings(self, name, rows, color):
        n = len(rows[0])
        verts = [p for row in rows for p in row]
        faces = [list(reversed(range(n))), list(range(len(verts)-n,len(verts)))]
        for j in range(len(rows)-1):
            for i in range(n):
                a, b = j*n+i, j*n+(i+1)%n
                faces.append((a,b,b+n,a+n))
        return self.part(name, verts, faces, color)

    def lathe(self, label, base, direction, profile, color, sides=16, flatten=1):
        axis = Vector(direction).normalized()
        u = axis.cross(Vector((0,1,0) if abs(axis.y)<.9 else (0,0,1))).normalized()
        v = axis.cross(u)*flatten
        rows=[]
        for h,r in profile:
            center = Vector(base)+axis*h
            rows.append([center + r*(cos(tau*i/sides)*u+sin(tau*i/sides)*v) for i in range(sides)])
        return self.rings(label, rows, color)

    def rod(self, name, a, b, r, color, sides=10, r2=None):
        axis = Vector(b)-Vector(a)
        return self.lathe(name, a, axis, [(0,r),(axis.length,r2 or r)], color, sides)

    def oval(self, name, p, radii, color, sides=12):
        return self.lathe(name,p,(0,1,0),[(radii[1]*sin(a*.5*pi),radii[0]*cos(a*.5*pi))
            for a in [-.94,-.68,-.38,0,.38,.68,.94]],color,sides,radii[2]/radii[0])

    def pipe(self, name, points, radii, color, n=10):
        pts = [Vector(q) for q in points]
        rows = []
        u = min((Vector(e) for e in [(1,0,0),(0,1,0),(0,0,1)]),key=lambda e:abs(e.dot(pts[1]-pts[0])))
        for i,p in enumerate(pts):
            a = (pts[min(len(pts)-1,i+1)]-pts[max(i-1,0)]).normalized()
            u = (u-a*a.dot(u)).normalized()
            v = a.cross(u)
            rows.append([p+radii[i]*(u*cos(j*tau/n)+v*sin(j*tau/n)) for j in range(n)])
        return self.rings(name,rows,color)

    def encode(self):
        points,indices = [],[]
        for obj in self.collection.objects:
            mesh = obj.data
            color = int(mesh.materials[0].name,16)
            base = len(points)
            mesh.calc_loop_triangles()
            for v in mesh.vertices:
                x,y,z = obj.matrix_world @ v.co - self.origin
                points.append(struct.pack('<hhh',round(1000*x),round(1000*z),round(-1000*y))+color.to_bytes(3,'big'))
            for tri in mesh.loop_triangles:
                indices.extend(base+i for i in tri.vertices)
        assert len(points)<65536
        return struct.pack('<II',len(points),len(indices))+b''.join(points)+struct.pack(f'<{len(indices)}H',*indices)


def save(filename, meshes, focus, distance):
    bpy.context.view_layer.update()
    with (ROOT/'src/scene'/f'{filename.lower()}.mesh').open('wb') as f:
        for key,model in meshes.items():
            raw=model.encode()
            f.write(struct.pack('<16sI',key.encode(),len(raw)))
            f.write(raw)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.shading.color_type='MATERIAL'
                space.region_3d.view_distance=distance
                space.region_3d.view_location=blender(focus)
                space.region_3d.view_rotation=Vector((.4,1,-.35)).to_track_quat('-Z','Y')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art'/f'{filename}.blend'),compress=True)
