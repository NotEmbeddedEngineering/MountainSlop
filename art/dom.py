"""Blender 4.3 • Pod Limbą and the two footbridges.
Local coordinates in metres (east, up, south). The exported meshes are
relative to the centres used by deck() in src/world/terrain.js.
"""
from pathlib import Path
from math import sin, cos, tau, pi
import bpy
from mathutils import Vector
import struct
import random

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = random.Random(758)
materials = {}
drawings = {}
v, f, colors = [], [], []
oak, nut, fir, birch = 0x87512c, 0x40241c, 0x5d3525, 0xe6b579
pine, iron, red = 0x3d6456, 0x343d3d, 0xa82d21
gold, light, blue = 0xe59639, 0xffc258, 0x285866
wood = [0x996137, 0xb47345, 0xa8613b, 0x905330, 0xaf6c42]
stone = [0x837363, 0xa5917b, 0x977965, 0x695a4d, 0x7d685b]

def solid(coords, polygons, color):
    i = len(v)
    v.extend((x,-z,y) for x,y,z in coords)
    for p in polygons:
        f.append([i+j for j in p])
        colors.append(color)

def beam(a,b,w,c,d=None,n=4,r=1,angle=0):
    # Regular or tapered timber, with a stable upright cross section
    a,b = Vector(a),Vector(b)
    axis = (b-a).normalized()
    side = axis.cross(Vector((0,1,0) if abs(axis.y)<.98 else (0,0,1))).normalized()
    normal = axis.cross(side)
    if d is None: d=w
    size = .5 if n!=4 else .5**.5
    loop = [a,b]
    points=[]
    for j in range(2):
        for i in range(n):
            t = (i+.5)*tau/n+angle
            points.append(loop[j]+(side*(cos(t)*w)+normal*(sin(t)*d))*(size*(r if j else 1)))
    faces = [list(reversed(range(n))),list(range(n,n*2))]
    for i in range(n):
        k=(i+1)%n
        faces.append((i,k,n+k,n+i))
    solid(points,faces,c)

def box(x,y,z,w,h,d,c,rot=0):
    dx,dz=.5*w*cos(rot),-.5*w*sin(rot)
    beam((x-dx,y,z-dz),(x+dx,y,z+dz),d,c,h)

def disc(x,y,z,d,h,c,r=1,n=10):
    beam((x,y,z),(x,y+h,z),d,c,n=n,r=r)

def section(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    mesh.update()
    palette=list(dict.fromkeys(colors))
    for c in palette:
        if c not in materials:
            mat=bpy.data.materials.new(f'{c:06x}')
            mat.diffuse_color=[((c>>i & 255)/255)**2.2 for i in (16,8,0)]+[1]
            materials[c]=mat
        mesh.materials.append(materials[c])
    for p,c in zip(mesh.polygons,colors):
        p.material_index=palette.index(c)
    obj=bpy.data.objects.new(name,mesh)
    collection.objects.link(obj)
    drawings.setdefault(collection.name,[]).append(obj)
    v.clear()
    f.clear()
    colors.clear()

def group(name,loc):
    col=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    col.instance_offset=loc
    return col

def export(name):
    points,indices=[],[]
    for obj in drawings[collection.name]:
        mesh=obj.data
        mesh.calc_loop_triangles()
        offset=len(points)
        cs=[None]*len(mesh.vertices)
        for t in mesh.loop_triangles:
            c=bytes.fromhex(mesh.materials[t.material_index].name)
            for i in t.vertices:
                cs[i]=c
                indices.append(offset+i)
        for item,c in zip(mesh.vertices,cs):
            x,y,z=item.co
            points.append(struct.pack('<hhh',round(1000*x),round(1000*z),round(-1000*y))+c)
        obj.location=collection.instance_offset
    with (root/'src/scene'/f'{name}.mesh').open('wb') as out:
        out.write(struct.pack('<II',len(points),len(indices)))
        out.writelines(points)
        out.write(struct.pack(f'<{len(indices)}H',*indices))
    print(name,len(points),len(indices)//3)

collection=group('Schronisko pod Limbą',(0,0,0))
for i in range(45):
    box(0,4.89,-4.56+i*.266,15.6,.1,.26,rng.choice(wood))
box(0,4.45,1.3,15.56,.86,12.0,0x5e5247)
for i in range(3):
    box(0,4.45+.16*i,8.11-.32*i,3.8,.24,.41,rng.choice(wood))
for i in range(33):
    for j in range(2):
        box(-7.59+i*.47+j*.1,4.45+j*.28,7.26,.45,.26,.23,rng.choice(stone),rng.uniform(-.1,.1))
section('Podmurówka i podłogi')

# Solid interlocked log walls. Ground-floor windows face the veranda.
for j in range(20):
    y=5.07+.254*j
    wide=14.32+.25*(j%2)
    beam((-wide/2,y,-4),(wide/2,y,-4),.37,rng.choice(wood),.292,8)
    if j>=10: beam((-wide/2,y,4),(wide/2,y,4),.37,rng.choice(wood),.292,8)
    for s in (-1,1):
        a,b=4.5-.16*(j%2),s*6.86
        beam((b,y,-a),(b,y,a),.38,rng.choice(wood),.29,8)
        if j<10:
            for lo,hi in ([(1,1.61),(3.09,4.43),(5.91,wide/2)] if 3<=j<=8 else [(1,wide/2)]):
                beam((s*lo,y,4),(s*hi,y,4),.37,rng.choice(wood),.292,8)
        for t in (-1,1):
            beam((b,y,a*t),(b,y,(a+.013)*t),.29,birch,.22,8)
box(0,7.83,0,13.7,.32,8.2,fir)
for i in range(6):
    box(0,7.55,-3.6+i*1.45,13.42,.26,.21,oak)
for s in (-1,1):
    for z in (-3.63,-.69,2.2,3.78):
        box(s*6.55,6.32,z,.21,2.76,.21,nut)
    box(1.05*s,6.19,4,.21,2.59,.52,nut)
box(0,7.49,4,2.57,.23,.55,oak)
section('Bale i strop')

for s in (-1,1):
    for j in range(13):
        box(6.88*s,10.06+.255*j,0,.24,.26,8.13-.63*j,oak)
    for j in range(32):
        x=-8.26+j*.53
        beam((x,13.53,0),(x,9.34,5.21*s),.525,rng.choice([red,0x972d1e,0xb23b21]),.26)
        beam((x+.249,13.7,0),(x+.249,9.51,5.21*s),.052,0xce5834,.077)
    for t in (-1,1):
        for y,c in [(13.53,birch),(13.28,nut)]:
            beam((8.5*t,y,0),(8.5*t,y-4.19,s*5.21),.19,c)
    box(0,9.26,s*5.16,17,.19,.28,nut)
    for i in range(15):
        box(-7.69+1.1*i,9.19,4.75*s,.19,.22,.93,fir)
box(0,13.61,0,17.2,.27,.39,red)
box(4.2,12,-.9,1.12,5.76,1.05,0x57443d)
for i in range(10):
    box(4.2,12.52+.25*i,-.9,1.18,.215,1.12,rng.choice(stone))
box(4.2,15,-.9,1.47,.24,1.41,iron)
section('Dach i komin')

for s in (-1,1):
    for j in (0,1):
        x=s*(2.35+2.82*j)
        for y in (6.43,8.83):
            if y>8:
                box(x,y,4.195,1.48,1.26,.05,light)
            for d in (-1,1):
                box(x+.794*d,y,4.09,.135,1.57,.51,nut)
                box(x+.255*d,y,4.22,.064,1.42,.09,birch)
                box(x,y+.706*d,4.1,1.71,.15,.51,oak)
                u=x+1.05*d
                box(u,y,4.25,.36,1.44,.14,pine)
                for k in (-1,1):
                    box(u,y+k*.48,4.336,.37,.075,.06,iron)
            box(x,y+.092,4.235,1.48,.074,.09,birch)
            box(x,y-.8,4.29,1.88,.113,.52,birch)
            if y<8:
                box(x,5.68,4.61,1.57,.26,.33,fir)
                for k in range(15):
                    u=x-.69+.1*k
                    disc(u,5.78,4.61,.14,rng.uniform(.09,.23),pine,1.53,6)
                    disc(u,5.93+rng.uniform(-.05,.08),4.61,.12,.1,rng.choice([red,0xe66642,birch]),.91,6)
    for z in (-1.75,1.61):
        box(7.08*s,6.44,z,.18,1.72,1.91,fir)
        box(7.19*s,6.44,z,.07,1.35,1.53,light)
        box(7.25*s,6.44,z,.06,1.45,.082,nut)
        box(7.25*s,6.44,z,.06,.082,1.57,nut)
section('Stolarka okienna i pelargonie')

beam((0,8.09,3.64),(0,7.56,7.34),16.33,red,.2)
box(0,7.46,7.21,16.33,.18,.23,nut)
for s in (-1,1):
    for j in range(3):
        x=s*(2.08+j*2.57)
        box(x,6.21,6.84,.22,2.74,.22,nut)
        for k in (-1,1):
            beam((x,6.72,6.84),(x+k*.81,7.51,6.84),.145,oak)
        for y in (5.18,5.95,6.59,7.29):
            box(x,y,6.84,.265,.1,.265,birch)
    box(s*4.64,5.88,6.86,5.35,.15,.17,oak)
    box(s*4.64,5.05,6.86,5.35,.12,.14,fir)
    for j in range(12):
        x=s*(2.35+j*.418)
        box(x,5.44,6.85,.09,.83,.09,oak)
        box(x,5.42,6.85,.22,.22,.11,birch)
        box(x,5.42,6.926,.12,.12,.05,pine)
    for y in (6.55,7.02):
        disc(s*1.48,y,4.41,.331,.074,iron)
    disc(s*1.48,6.61,4.41,.215,.41,light)
    box(s*1.48,6.99,4.28,.074,.072,.37,iron)
box(0,7.32,7.34,4.06,.71,.17,nut)
section('Weranda')

# Granite fireplace and firewood, woven runner.
box(0,6.32,-3.54,2.95,2.83,.98,0x514139)
box(0,5.64,-2.974,1.92,1.37,.19,0x251d18)
for j in range(8):
    for i in range(-2,3):
        if j<4 and abs(i)<2: continue
        box(i*.581,5.13+j*.345,-2.997,.564,.322,rng.uniform(.25,.36),rng.choice(stone))
box(0,6.47,-2.82,3.32,.19,.56,oak)
box(0,6.96,-3,1.9,.45,.39,nut)
box(0,5.04,-2.72,2.52,.19,.98,0x67584d)
for i in range(4):
    box(0,5.17+i*.041,-2.69,1.04,.11,.13,nut,.57*i-.77)
box(0,4.956,1,3.98,.025,5.14,0x9e3f2a)
for s in (-1,1):
    for j in range(5):
        for k in range(5-j):
            x=s*(2.33+.196*(k-2+j/2))
            y=5.04+.164*j
            z=-2.56+rng.random()*.05
            beam((x,y,-3.56),(x,y,z),.207,fir,n=8)
            beam((x,y,z),(x,y,z+.013),.161,birch,n=8)
    disc(1.16*s,6.56,-2.78,.084,.26,birch)
    disc(1.16*s,6.82,-2.78,.073,.11,light,.08)
    box(1.74*s,4.975,1,.08,.013,4.9,birch)
    box(0,4.974,1+s*2.39,3.49,.011,.09,birch)
    for i in range(12):
        box(1.54*s,4.976,-1.1+i*.38,.15,.014,.15,gold,.785)
for j in range(3):
    for i,c in enumerate([gold,blue,birch]):
        w=.94-.24*i
        box(0,4.975+.008*i,-.37+j*1.36,w,.013,w,c,.785)
section('Kominek i kilim')

for s in (-1,1):
    x=4*s
    for i in range(7):
        box(x-.891+i*.297,5.75,0,.29,.135,3.8,rng.choice(wood))
    for k in (-1,1):
        box(x+k*1.28,5.4,0,.46,.13,3.87,fir)
        box(x+k*1.28,5.486,0,.409,.06,3.69,pine if s==1 else red)
        for t in (-1,1):
            box(x+k*.83,5.32,t*1.61,.156,.79,.193,nut)
            box(x+k*1.28,5.15,t*1.61,.211,.44,.17,oak)
        # Tea and dishes
        u=x+k*.58
        disc(u,5.821,k*.78,.21,.203,blue if k<0 else red)
        disc(u,6.024,k*.78,.217,.015,birch)
        disc(u,6.039,k*.78,.178,.003,nut)
        for j in range(6):
            def handle(t):
                return (u+.087+.098*sin(t),5.918+.07*cos(t),.78*k)
            beam(handle(j*pi/6),handle((j+1)*pi/6),.024,birch,n=5)
        disc(u,5.819,k*1.25,.31,.043,birch,1.36)
        disc(u,5.861,k*1.25,.35,.006,0xf5edd2)
        for t in (-1,1):
            box(u+.258*t,5.838,k*1.25,.03,.021,.34,0xbdb7a7)
    disc(x,7.1,0,.044,.48,iron)
    disc(x,6.935,0,.746,.26,pine,.31,12)
    disc(x,6.918,0,.746,.024,gold)
    disc(x,6.84,0,.182,.075,light)
    for j in range(3):
        box(x-.25,5.85+j*.075,0,.392,.071,.51,[pine,birch,red][j],.38+j*.25)
    # Glass-fronted bookcase against the back wall
    u=4.94*s
    box(u,6.09,-3.72,2.28,2.3,.26,nut)
    for t in (-1,1):
        box(u+1.079*t,6.09,-3.47,.128,2.3,.64,oak)
        box(u+.51*t,5.26,-3.31,.989,.61,.29,pine)
        disc(u+.16*t,5.22,-3.143,.066,.059,gold)
    for j in range(5):
        y=5.59+j*.41
        box(u,y,-3.421,2.31,.067,.63,oak)
        if j==4: continue
        for i in range(18):
            h=rng.uniform(.196,.339)
            z=-3.27+rng.random()*.047
            a=u-.931+i*.109
            c=rng.choice([blue,birch,fir,pine,0x954335,0x735747])
            box(a,y+.033+.5*h,z,.101,h,.26,c)
            box(a,y+h-.035,z+.132,.09,.019,.009,gold)
section('Jadalnia i biblioteczki')
export('lodge')

for upper in (False, True):
    collection=group('Most nad Siklawą' if upper else 'Kładka nad Potokiem',
                     (0,32,0) if upper else (0,-28,0))
    half,w,n,posts=(7.8,1.27,48,6) if upper else (10,1.68,56,8)
    def p(u,v,h):
        if upper:
            return u*.908+v*.419,.098*u-.009*u*u+h,-.419*u+.908*v
        return u,-.005*u*u+h,v
    for i in range(n):
        u=(i+.5)*half*2/n-half
        d=w+rng.uniform(.118,.17)
        beam(p(u,-d,-.113),p(u,d,-.113),half*2/n-.014,rng.choice(wood),.225)
        for s in (-1,1):
            disc(*p(u,s*(w-.24),-.002),.052,.015,iron,n=6)
    section('Pomost')
    step=half*2/posts
    for s in (-1,1):
        z=w*s
        for i in range(posts+1):
            u=i*step-half
            beam(p(u,z,-.49),p(u,z,1.207),.185,oak)
            beam(p(u,z,1.125),p(u,z,1.17),.201,iron)
            beam(p(u,z,1.208),p(u,z,1.33),.294,iron,r=.31)
            if not upper and i in (1,posts-1):
                beam(p(u,z,-6.49),p(u,z,-.217),.379,nut)
                for k in (-1,1):
                    beam(p(u,z,-3.62),p(u+2.35*k,z,-.56),.27,oak)
            if i==posts: continue
            for y,width,c in [(-.39,.326,fir),(.186,.106,oak),(1.052,.145,oak)]:
                beam(p(u,z,y),p(u+step,z,y),width,c)
            if not upper:
                for k in (-1,1):
                    beam(p(u,z+k*.053,.55+k*.389),p(u+step,z+k*.053,.55-k*.389),.09,oak)
            else:
                for j in range(8):
                    def rope(t):
                        return p(u+t*step,z,.715-.209*sin(pi*t))
                    beam(rope(j/8),rope((j+1)/8),.05,birch,n=5)
    section('Balustrady i podpory')
    export('upperbridge' if upper else 'bridge')

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='MATERIAL'
            view.region_3d.view_distance=27
            view.region_3d.view_location=(0,0,8)
            view.region_3d.view_rotation=Vector((.44,1,-.28)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Dom.blend'),compress=True)
