"""Generate the cave props in Blender 4.3. Local Z is up, -Y is forward."""
import bpy, math, struct, random
from pathlib import Path
from mathutils import Vector
from math import sin, cos, tau, pi

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(243)
materials={}
iron,brass,bronze,wood,oak,amber=0x253342,0xe8a451,0x985938,0x76432d,0xbd7342,0xffd475
parts=[]

def shape(name,v,f,c):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    mesh.update()
    if c not in materials:
        mat=bpy.data.materials.new(f"{c:06x}")
        mat.diffuse_color=[((c>>i & 255)/255)**2.2 for i in [16,8,0]]+[1]
        materials[c]=mat
    mesh.materials.append(materials[c])
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    parts.append((obj,c))

def lathe(name,xyz,profile,n,color,axis=(0,0,1)):
    rot=Vector((0,0,1)).rotation_difference(Vector(axis).normalized())
    v=[]; f=[tuple(reversed(range(n)))]
    for j,(h,r) in enumerate(profile):
        for i in range(n):
            a=tau*i/n
            v.append(Vector(xyz)+rot@Vector((r*cos(a),r*sin(a),h)))
            k=j*n+i; l=j*n+(i+1)%n
            if j: f.append((k-n,l-n,l,k))
    f.append(tuple(range(len(v)-n,len(v))))
    shape(name,v,f,color)

def rod(p,q,r,c,name='Metal'):
    d=Vector(q)-Vector(p)
    lathe(name,p,[(0,r),(d.length,r)],7,c,d)
def box(x,y,z,w,d,h,c,tilt=0):
    v=[(x+i*w/2+tilt*k*h/2,y+j*d/2,z+k*h/2) for k in [-1,1] for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    shape('Belka',v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)

def bake(name,shift):
    vertices={};indices=[]
    for ob,c in parts:
        mesh=ob.data
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            for i in tri.vertices:
                x,y,z=mesh.vertices[i].co
                key=(round(x*1000),round(z*1000),round(-y*1000),c)
                indices.append(vertices.setdefault(key,len(vertices)))
        ob.location.x+=shift
    with (root/f'src/scene/{name}.mesh').open('wb') as out:
        out.write(struct.pack('<II',len(vertices),len(indices)))
        for x,y,z,c in vertices:
            out.write(struct.pack('<hhhBBB',x,y,z,c>>16,(c>>8)&255,c&255))
        out.write(struct.pack(f'<{len(indices)}H',*indices))
    print(name,len(vertices))
    parts.clear()

# Oil lamp. A fluted chimney, cast base, glass and a wire handle.
lathe('Podstawa',(0,0,0),[(0,.155),(.035,.167),(.052,.15),(.105,.136),(.133,.096)],16,bronze)
lathe('Klosz',(0,0,0),[(.12,.082),(.18,.116),(.25,.125),(.375,.091),(.42,.091)],14,amber)
lathe('Komin',(0,0,0),[(.413,.155),(.441,.137),(.472,.085),(.53,.08),(.543,.101),(.56,.064)],16,iron)
for z,r in [(.048,.159),(.128,.114),(.425,.156),(.503,.087)]:
    lathe('Opaska',(0,0,z),[(0,r),(.015,r)],16,brass)
for i in range(6):
    a=tau*i/6
    rod((.138*cos(a),.138*sin(a),.093),(.138*cos(a),.138*sin(a),.42),.009,iron)
for i in range(12):
    a,b=pi*i/12,pi*(i+1)/12
    rod((.155*cos(a),0,.424+.336*sin(a)),(.155*cos(b),0,.424+.336*sin(b)),.012,brass)
bake('lantern',-2)

def quartz(x,y,z,h,axis,c):
    lathe('Kryształ',(x,y,z),[(-.14*h,.17*h),(.64*h,.151*h),(.79*h,.134*h),(h,.006*h)],6,c,axis)
colors=[0x25d6de,0x72eff4,0x49ace5,0x6498fa,0x8befdf]
quartz(0,0,0,1.58,(.15,-.06,1),colors[1])
for i in range(13):
    a=tau*i/13
    quartz(.32*cos(a),.32*sin(a),0,rng.uniform(.39,1.21),(.6*cos(a),.6*sin(a),1),rng.choice(colors))
bake('quartz',-3.5)

# Narrow-gauge ore wagon with stay bolts, timber planks and flanged wheels.
box(0,0,.46,1.12,2.1,.19,iron)
for y in [-.67,.67]:
    rod((-.81,y,.273),(.81,y,.273),.079,iron)
    for s in [-1,1]:
        lathe('Koło',(s*.59,y,.273),[(-.08,.283),(-.035,.283),(-.034,.249),(.087,.249),(.088,.185),(.068,.173),(.069,.075),(.116,.074)],16,iron,(s,0,0))
        lathe('Piasta',(s*.59,y,.273),[(.11,.056),(.138,.052)],8,brass,(s,0,0))
        for i in range(6):
            a=tau*i/6
            rod((s*.67,y,.273),(s*.67,y+.181*sin(a),.273+.181*cos(a)),.016,bronze)
for s in [-1,1]:
    box(.52*s,0,.414,.17,2.46,.17,wood)
    for i in range(5):
        h=.57+.184*i
        box(s*(.55+i*.049),0,h,.11,2.11,.177,[oak,wood,0xa56439][i%3],.266*s)
        box(0,s*1.01,h,1.06+i*.098,.106,.177,[wood,oak,0x935b39][i%3])
    box(.78*s,0,1.444,.166,2.22,.079,iron)
    box(0,1.05*s,1.444,1.59,.119,.079,iron)
    for y in [-.951,0,.951]:
        box(.732*s,y,.982,.065,.114,.951,iron,.266*s)
        for i in range(5):
            lathe('Nit',(s*(.664+i*.049),y,.57+.184*i),[(0,.032),(.026,.023)],7,brass,(s,0,0))
for i in range(28):
    x=rng.uniform(-.57,.57);y=rng.uniform(-.91,.91)
    lathe('Ruda',(x,y,1.32),[(-.3,.215),(.067,.23),(.22,.083)],6,rng.choice([0x42404a,0x495968,0x6a6774]),(x,y,1))
for i in range(12):
    quartz(rng.uniform(-.44,.44),rng.uniform(-.78,.78),1.36,rng.uniform(.32,.68),(rng.random()-.5,rng.random()-.5,1),rng.choice(colors))
bake('orecart',0)

for i in range(8):
    a=i*2.39
    size=1.65 if i==0 else rng.uniform(.26,1.12)
    d=0 if i==0 else rng.uniform(.21,.56)
    lathe('Naciek',(d*cos(a),d*sin(a),0),[(-.25,.25),(.06,.23),(.28,.155),(.55,.122),(.74,.084),(.88,.044),(.96,.036),(1,.008)],8,rng.choice([0xa78a71,0xab9d80,0x887968]),(.08*cos(a),.08*sin(a),1))
    parts[-1][0].data.transform(__import__('mathutils').Matrix.Diagonal((size**.57,size**.57,size,1)))
bake('calcite',2)

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='MATERIAL'
            v.region_3d.view_distance=9
            v.region_3d.view_location=(-.7,0,.9)
            v.region_3d.view_rotation=Vector((-.38,1,-.38)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Grota.blend'),compress=True)
