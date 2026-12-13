"""Five mammals, rigged walk cycles and game export. Run in Blender 5.3."""
from math import sin, cos, pi, tau
import bpy
from mathutils import Vector, Quaternion
from pathlib import Path
import struct, random, json

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.frame_start, scene.frame_end = 1, 32
rng = random.Random(971)
ink, ivory, sand = 0x211c1b, 0xfff0d7, 0xe9bb8a
# Name, shoulder, half lengths, belly radius, head radius, coat, trim.
animals = [
    ('Sarna', .795, .554, .183, .246, .129, 0xc97437, 0x864524),
    ('Niedźwiedź', .89, .945, .454, .509, .293, 0x795138, 0x43281c),
    ('Ryś', .53, .49, .177, .202, .157, 0xd89554, 0x764225),
    ('Kozica', .731, .535, .214, .262, .131, 0x956844, 0x463526),
    ('Lis', .39, .393, .122, .138, .111, 0xe36524, 0x563122)
]
models = []
output = bytearray()

def xyz(p):
    return p[0], -p[2], p[1]

def joint(name, parent, p, q):
    joints.append((name, parent, p, q))
    return len(joints)-1

def add(p, color, bind, tint=1):
    vertices.append(xyz(p))
    colours.append([round(max(0,min(255,((color>>i)&255)*tint))) for i in [16,8,0]])
    weights.append(bind if isinstance(bind,tuple) else (bind,bind,0))
    return len(vertices)-1

# Cross-sections in the XY plane along the spine or XZ down a limb.
def sculpt(rows, paint, bone, along=True, n=10, shag=0):
    prev = []
    for j,(x,y,z,w,h,*bind) in enumerate(rows):
        ring = []
        for i in range(n):
            angle = tau*i/n
            a,b = cos(angle),sin(angle)
            p = (x+w*a,y+h*b,z) if along else (x+w*a,y,z+h*b)
            color = paint(a,b,j) if callable(paint) else paint
            skin = bind[0] if bind else bone
            k = add(p,color,skin,rng.uniform(.94,1.055))
            ring.append(k)
            if j and shag and rng.random()<.66:
                # A tapered lock rooted in a shared edge of the pelt.
                near = prev[i]
                length = shag*rng.uniform(.34,1.)
                q=(p[0]+a*length*.38,p[1]+(b*.4-.48)*length,p[2]-length)
                tip=add(q,color,skin,rng.uniform(.75,1.23))
                faces.append((near,prev[(i+1)%n],tip))
                faces.append((near,k,tip))
        if j:
            for i in range(n):
                faces.append((prev[i-1],prev[i],ring[i],ring[i-1]))
        else:
            faces.append(tuple(reversed(ring)))
        prev = ring
    faces.append(tuple(prev))

def oval(x,y,z,w,h,l,c,bone,tilt=0,detail=8):
    rows = []
    for t in [-.96,-.66,0,.66,.96]:
        r=(1-t*t)**.5
        rows.append((x,y+tilt*t,z+l*t,r*w,r*h))
    sculpt(rows,c,bone,n=detail)

def color(a,b,j):
    if b<-.56 and not bear:
        return ivory if fox or cat else sand
    if j<2 and deer and b<.6: return ivory
    if cat and abs(a)>.58 and rng.random()<.13: return 0x583625
    if b>.93 and not deer: return trim
    return coat

def body():
    global spine, neck, head, tail
    spine=joint('Grzbiet',-1,(0,H,-L*.61),(0,H,L*.61))
    spine_rows=[]
    for j,(t,w,h,d) in enumerate([
        (-1.09,.29,.45,.04),(-1,.72,.76,.045),(-.83,.96,.96,.02),
        (-.63,1.02,1.03,0),(-.38,.94,.87,0),(-.16,.9,.85,-.03),
        (.13,.99,1.,-.08),(.44,1.02,1.07,0),(.66,1,.99,.02),
        (.88,.86,.92,-.04),(1.04,.55,.69,0),(1.11,.22,.35,.08)]):
        if bear and t>.38:
            d+=.19
            h+=.17
        spine_rows.append((0,H+B*d,L*t,W*w,B*h))
    sculpt(spine_rows,color,spine,n=22,shag=.092 if bear else .045)
    Y = H+(.48 if hoof else .128 if bear else .161)
    Z = L*(1.28 if bear else 1.24 if fox else 1.32)
    a = Vector((0,H+.05,L*.66))
    b = Vector((0,Y,Z))
    neck=joint('Szyja',spine,a,b)
    head=joint('Głowa',neck,b,b+Vector((0,-.3*R,R)))
    rows=[]
    for i,w in enumerate((1.06,1.03,.96,.87,.79,.78,.72,.62)):
        t=i/7
        p = a.lerp(b,t)
        rows.append((*p,W*w*.83,W*w*(.91 if hoof else .96),
                     (spine,neck,.3+2*t) if i<3 else (neck,head,max(0,t-.65))))
    sculpt(rows,lambda a,b,i:ivory if (fox or cat) and (b>.37 if hoof else b<-.55) else coat,
           neck,not hoof,14,.056 if bear or cat else .03)
    def face(x,y,z,w,h,l,c,bind=head,tilt=0):
        oval(x*R,Y+y*R,Z+z*R,w*R,h*R,l*R,c,bind,tilt*R)
    muzzle=.67 if cat else 1.03 if bear else 1.34
    front=1+muzzle
    face(0,0,0,.99,1,1.14,coat)
    if bear:
        sculpt([(0,Y+y*R,Z+z*R,R*w,R*h) for y,z,w,h in [
            (-.13,.48,.83,.76),(-.16,1,.69,.49),(-.235,1.71,.535,.355),
            (-.32,front,.39,.244)]],
            lambda a,b,j: ink if b<-.78 else sand if b<.6 else coat,head,n=12)
        face(0,-.24,front,.405,.261,.232,ink)
        face(0,-.558,front-.35,.45,.089,.37,ink)
    else:
        sculpt([(0,Y-.13*R,Z+.48*R,R*.83,R*.76),
                (0,Y-.21*R,Z+R,R*.69,R*.6),
                (0,Y-.39*R,Z+(front-.32)*R,R*.51,R*.48),
                (0,Y-.45*R,Z+front*R,R*.36,R*.29)],
               lambda a,b,j:ivory if b<-.14 or goat else coat,head,n=12)
        face(0,-.38,front,.371,.244,.22,ink)
        face(0,-.67,front-.3,.36,.076,.31,trim)
    for s,side in [(-1,'L'),(1,'P')]:
        ear=joint('Ucho.'+side,head,(s*.59*R,Y+.59*R,Z),(s*R,Y+R*1.72,Z-.16*R))
        face(s*.69,.113,.72,.23,.22,.18,ink if goat else trim)
        face(s*.72,.16,.79,.152,.151,.152,ink)
        face(s*.735,.16,.899,.1,.116,.064,0xd99029 if cat or fox else 0x92502a)
        face(s*.736,.16,.951,.047,.09,.04,ink)
        face(s*.777,.207,.975,.041,.045,.032,ivory)
        if bear:
            face(s*.73,.89,-.21,.35,.39,.2,trim,ear)
            face(s*.73,.89,-.07,.23,.25,.13,0x986545,ear)
        else:
            etip=2.28 if deer else 1.84
            for scale,depth,c in [(1,-.15,trim),(.67,.07,0xe9b096)]:
                rows=[]
                for t,w in [(0,.21),(.36,.43),(.68,.32),(1,.028)]:
                    rows.append((s*R*(.58+t*(.92 if hoof else .47)),Y+R*(.61+t*scale*(etip-.61)),
                                 Z+R*(depth-.29*t),R*w*scale,R*w*.56*scale))
                sculpt(rows,c,ear,False,8)
            face(s*.66,.424,.73,.302,.093,.239,sand if deer else ivory)
        if fox or cat:
            sculpt([(s*R*x,Y+R*y,Z+.19*R,R*w,R*w) for x,y,w in [
                (.73,.24,.31),(.84,-.09,.46),(.93,-.61,.34),(1.15,-1.05,.018)]],
                ivory,head,False,10,.023)
            face(s*.27,-.55,front-.25,.35,.25,.28,ivory)
        if cat:
            sculpt([(s*R*x,Y+R*y,Z-.35*R,R*w,R*w) for x,y,w in
                    [(.94,1.59,.131),(1.1,2.1,.089),(1.19,2.68,.006)]],ink,ear,False,7)
        if goat:
            face(s*.58,.07,1.13,.185,.177,.65,ink,tilt=-.32)
            sculpt([(R*s*x,Y+R*y,Z+R*z,R*w,R*w) for x,y,z,w in [
              (.49,.65,0,.19),(.69,1.88,.18,.15),(.75,2.52,.27,.12),
              (.76,2.84,.13,.105),(.76,2.9,-.15,.092),(.76,2.76,-.38,.077),
              (.76,2.51,-.47,.014)]],ink,head,False,8)
    base = (0,H+.42*B,-.97*L)
    length = .64 if fox else .24 if cat else .13
    tail=joint('Ogon',spine,base,(0,H-.22,-L-length))
    radius=.108 if fox else .068
    sculpt([(0,base[1]-.57*length*sin(t*1.64),base[2]-t*length,radius*r,radius*r)
            for t,r in [(0,.49),(.19,.81),(.45,1.06),(.62,.95),(.76,.73),(.91,.42),(1,.03)]],
           lambda a,b,j: ink if cat and j>=3 else ivory if fox and j>=4 else coat,
           tail,True,10,.051 if fox else .012)
def limbs():
    for s,side in [(-1,'L'),(1,'P')]:
        for f,end in [(-1,'Tył.'),(1,'Przód.')]:
            x = s*W*.61
            z = f*L*.625
            q = H*(.116 if hoof else .101 if bear else .143)
            width = W*(.57 if bear else .46 if hoof else .56)
            bend = z-f*q
            hock = z if f>0 else z-.75*q
            upper=joint('Ramię.'+end+side,spine,(x,H,z),(x,H*.581,bend))
            lower=joint('Goleń.'+end+side,upper,(x,H*.581,bend),(x,H*.31,hock))
            ankle=joint('Pęcina.'+end+side,lower,(x,H*.31,hock),(x,H*.106,z))
            foot=joint('Stopa.'+end+side,ankle,(x,H*.106,z),(x,.04,z+.09))
            legs.append((upper,s*f,f))
            w = .36 if hoof else .56
            profile = [
                (1.19,z,.6,(spine,upper,.34)),(1.02,z,1.,(spine,upper,.6)),
                (.83,z*.53+bend*.47,1.08 if f<0 else .91,upper),
                (.68,bend,.86,upper),(.581,bend,.67,(upper,lower,.5)),
                (.47,.5*bend+.5*hock,.52,lower),(.32,hock,w*1.14,(lower,ankle,.5)),
                (.22,.55*hock+.45*z,w,ankle),(.107,z,w*1.13,(ankle,foot,.35)),
                (.07,z,w,foot)]
            sculpt([(x,H*y,zc,width*r,width*r*(1.46 if y>.57 else 1.08),bind)
                    for y,zc,r,bind in profile],lambda a,b,i:trim if i>5 else coat,
                   upper,False,10,.025 if bear else 0)
            toe = width*(.33 if hoof else .71)
            if hoof:
                for pad in [-1,1]:
                    oval(x+.58*pad*toe,toe*1.27,z+.9*toe,toe*.72,toe*1.39,toe*1.83,ink,foot,-toe*.4)
            else:
                oval(x,toe*.62,z+.41*toe,toe,toe*.67,toe*1.36,trim if bear else sand,foot)
                for pad in range(-1,2):
                    oval(x+pad*.56*toe,toe*.41,z+1.31*toe,toe*.38,toe*.45,toe*.66,
                         trim if bear else ivory,foot,detail=6)

def bear_jaw():
    # Keep the new pivot after the leg chains. Upper teeth stay on the
    # skull, lower teeth and tongue move together with the chin.
    _, y, z = joints[head][2]
    jaw = joint('Żuchwa', head, (0,y-.57*R,z+.72*R), (0,y-.73*R,z+1.93*R))
    sculpt([(0,y+h*R,z+d*R,w*R,r*R) for h,d,w,r in [
        (-.52,.47,.59,.395),(-.67,.82,.62,.34),(-.74,1.24,.54,.27),
        (-.73,1.68,.478,.21),(-.686,1.91,.37,.146),(-.66,2,.259,.087)]],
        lambda a,b,j: 0x401820 if b>.47 else ink if b>.04 else 0xb8845e, jaw,n=14)
    oval(0,y-.504*R,z+1.42*R,.342*R,.085*R,.467*R,0x9b3940,jaw,.033*R,12)
    oval(0,y-.614*R,z+1.274*R,.42*R,.097*R,.55*R,0x411721,head,0,12)
    for s in (-1,1):
        for parent,base,d,x,size in [(head,-.519,1.79,.335,-.362),
                                     (jaw,-.615,1.67,.348,.236)]:
            sculpt([(s*x*R,y+(base+t*size)*R,z+(d-.046*t*t)*R,
                     r*R,r*R) for t,r in [(0,.089),(.51,.068),(.88,.035),(1,.008)]],
                   0xf3dcad,parent,False,8)
        for i in range(3):
            oval(s*(.045+i*.093)*R,y-.599*R,z+(1.988-.012*i)*R,
                 .051*R,.109*R,.064*R,0xeed4a1,head,0,6)
        for i in range(2):
            oval(s*.383*R,y-.626*R,z+(1.346+i*.184)*R,
                 .06*R,.108*R,.064*R,0xe1c79b,head,0,6)
    return jaw

def rig():
    arm=bpy.data.armatures.new(name)
    rig=bpy.data.objects.new(name,arm)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for n,parent,p,q in joints:
        b=arm.edit_bones.new(n)
        b.head,b.tail=xyz(p),xyz(q)
        if parent>=0: b.parent=arm.edit_bones[joints[parent][0]]
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.display_type='STICK'
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    fur=mesh.color_attributes.new(name='Sierść',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colours):
        fur.data[i].color_srgb=tuple(v/255 for v in c)+(1,)
    ob=bpy.data.objects.new(name+' • futro',mesh)
    scene.collection.objects.link(ob)
    ob.parent=rig
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    color=nodes.new('ShaderNodeVertexColor')
    color.layer_name='Sierść'
    mat.node_tree.links.new(color.outputs[0],nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(mat)
    groups=[ob.vertex_groups.new(name=n) for n,*_ in joints]
    for i,(a,b,t) in enumerate(weights):
        groups[a].add([i],1-t,'REPLACE')
        if t: groups[b].add([i],t,'REPLACE')
    ob.modifiers.new('Szkielet','ARMATURE').object=rig
    rig.location.x=(k-2)*1.59
    # Export motion in anatomical axes. Convert the identical cycle to
    # Blender bone-local rotations so the clip can also be played there.
    walk=[]
    for frame in range(9):
        phase=tau*frame/8
        angles=[0.]*len(joints)
        angles[neck]=.063*sin(phase*2)
        angles[head]=-.035*sin(phase*2)
        for j,s,f in legs:
            # Stagger fore and hind footfalls. Bears have a more lateral gait.
            lag=.68 if bear else 1.49 if hoof else 1.77
            t=phase+(pi if s<0 else 0)+(lag if f<0 else 0)
            swing=sin(t)*(.367 if bear else .442)
            lift=max(0.,cos(t))
            angles[j]=swing-f*.24*lift
            angles[j+1]=f*.48*lift
            angles[j+2]=.44*lift
            angles[j+3]=-sum(angles[j:j+3])+.25*lift
        for i,(n,*_) in enumerate(joints):
            pb=rig.pose.bones[n]
            axis=arm.bones[n].matrix_local.to_quaternion().inverted() @ Vector((1,0,0))
            pb.rotation_quaternion=Quaternion(axis,angles[i])
            pb.keyframe_insert('rotation_quaternion', frame=1+4*frame)
        walk.append([round(a,5) for a in angles])
    rig.animation_data.action.name=name+' • Krok'
    mesh.calc_loop_triangles()
    meta=dict(h=H,l=L,w=W,legs=[j for j,s,f in legs],walk=walk,
              bones=[(n,parent,*p) for n,parent,p,q in joints],
              count=len(vertices),size=3*len(mesh.loop_triangles))
    if bear: meta['jaw']=jaw
    models.append(meta)
    for vertex,c,(a,b,w) in zip(mesh.vertices,colours,weights):
        x,y,z=vertex.co
        output.extend(struct.pack('<hhh6B',round(x*1000),round(z*1000),round(-y*1000),*c,a,b,round(255*w)))
    for tri in mesh.loop_triangles:
        output.extend(struct.pack('<3H',*tri.vertices))
    print(name,len(vertices),len(mesh.loop_triangles))

for k,(name,H,L,W,B,R,coat,trim) in enumerate(animals):
    deer,bear,cat,goat,fox=[i==k for i in range(5)]
    hoof=deer or goat
    vertices, faces, colours, weights, joints, legs = [],[],[],[],[],[]
    body()
    limbs()
    if bear:
        state = rng.getstate()
        jaw = bear_jaw()
        rng.setstate(state)
    rig()
header=json.dumps(models,separators=(',',':')).encode()
(root/'src/scene/fauna.mesh').write_bytes(struct.pack('<I',len(header))+header+output)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active
            v.shading.color_type='VERTEX'
            v.region_3d.view_distance=9
            v.region_3d.view_location=(0,0,.7)
            v.region_3d.view_rotation=Vector((-.38,1,-.28)).to_track_quat('-Z','Y')
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Fauna.blend'),compress=True)
