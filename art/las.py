"""Build the woodland collection, near, medium and distant crowns. Blender 4.3."""
from math import sin, cos, tau, pi
import bpy
from mathutils import Vector as V
from pathlib import Path
from random import Random
import struct

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
z = V((0,0,1))
origin = V((0,0,0))
colors, points, faces = [], [], []
assets = bytearray()
sprays = []
# UV landmarks on the same helical rail of twigs at both detail levels.
heel, bud = (.5,.015), (.5,1.)
west, east = (.0,.46), (1.,.46)

def radial(a):
    return V((cos(a),sin(a),0))

def tint(rgb, gain=1):
    if isinstance(rgb,int):
        rgb = [(rgb>>i)&255 for i in [16,8,0]]
    return tuple(min(255,max(0,round(c*gain))) for c in rgb)

def point(p,c,uv=(0,0)):
    sprays.append(uv)
    points.append(p)
    colors.append(tint(c))
    return len(points)-1

def triangle(p,q,r,c):
    faces.append([point(p,tint(c,.73),heel), point(q,c,bud),point(r,tint(c,1.08),east)])

def tube(path, radii, col, n=5, rough=0, cap=True):
    axis = (path[-1]-path[0]).normalized()
    x = axis.orthogonal().normalized()
    y = axis.cross(x)
    ring = [(x*cos(tau*i/n)+y*sin(tau*i/n))*(1+rough*rand(-.17,.23)) for i in range(n)]
    previous = None
    for p,r in zip(path,radii):
        current = [point(p+d*r,tint(col, 1+rough*.29*sin(i*8.34))) for i,d in enumerate(ring)]
        if previous:
            for i in range(n):
                faces.append([previous[i-1],previous[i],current[i],current[i-1]])
        elif cap:
            faces.append(current[::-1])
        previous=current
    if cap:
        faces.append(previous)

def leaf(p,tip,width,c):
    middle = p.lerp(tip,.46)
    a = point(p,tint(c,.58),heel)
    b = point(middle-width,c,west)
    d = point(middle+width,tint(c,.91),east)
    v = point(tip,tint(c,1.11),bud)
    faces.extend([(a,b,v),(a,v,d)])

def save(label, location, needles=False):
    mesh=bpy.data.meshes.new(label)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    attr=mesh.color_attributes.new(name='Tint',type='BYTE_COLOR',domain='POINT')
    for cell,color in zip(attr.data,colors):
        cell.color_srgb=tuple(c/255 for c in color)+(1,)
    mat=bpy.data.materials.get('Runo')
    if not mat:
        mat=bpy.data.materials.new('Runo')
        mat.use_nodes=True
        nodes=mat.node_tree.nodes
        src=nodes.new('ShaderNodeVertexColor')
        src.layer_name='Tint'
        src.location=(-600,200)
        mat.node_tree.links.new(src.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(label,mesh)
    collection.objects.link(obj)
    obj.location=location
    mesh.calc_loop_triangles()
    index=[v for poly in mesh.loop_triangles for v in poly.vertices]
    chunk=bytearray(struct.pack('<II',len(mesh.vertices),len(index)))
    for p,cell in zip(mesh.vertices,attr.data):
        a,b,h=p.co
        chunk.extend(struct.pack('<hhhBBB',round(a*1000),round(h*1000),round(-b*1000),
                                 *(round(255*c) for c in cell.color_srgb[:3])))
    chunk.extend(struct.pack(f'<{len(index)}H',*index))
    if needles:
        uv = mesh.uv_layers.new(name='Igły')
        for loop in mesh.loops:
            uv.data[loop.index].uv=sprays[loop.vertex_index]
        # UV8 follows the index buffer. (0,0) marks uncut solid wood.
        chunk.extend(round(k*255) for pair in sprays for k in pair)
    assets.extend(chunk)
    sprays.clear()
    print(label,len(index)//3)
    points.clear()
    colors.clear()
    faces.clear()

def folder(name, hidden=False):
    c=bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    c.hide_viewport=hidden
    c.hide_render=hidden
    return c

def conifer(kind, lod):
    # Keep the trunk line, whorl spacing and primary tips identical at each
    # distance. Only the small forks, bark and roots consume the detail RNG.
    shape = Random(934 + kind * 57).uniform
    h, w, start, tiers, count, droop, bark, shade, light = [
        (14.2, 2.64, 2.63, 14, 7, .38, 0x684433, 0x21533f, 0x74a852),
        (11.4, 2.42, 2.28, 12, 8, .14, 0x795742, 0x296345, 0x9ec86a),
        (10.4, 3.17, 3.05, 10, 7, .06, 0x784735, 0x23544c, 0x80a56e),
        (13.7, 2.33, 2.95, 14, 6, .24, 0x835336, 0xa65716, 0xffdc5d),
    ][kind]
    pine = kind == 2
    lean = radial(kind*2.7)*[.26, .48, .93, .38][kind]
    thick = [.31, .34, .4, .265][kind]
    def stem(level):
        t = level/h
        return z*level + lean*(t*t + (.28 if pine else .1)*sin(t*8)*t)
    if lod == 0:
        tube([stem(y) for y in [-.94, .16, .46, .95, 1.94, 3.1, h*.44, h*.66, h*.87, h]],
             [thick*k for k in (1.66, 1.41, 1.2, 1, .9, .8, .64, .48, .26, .035)], bark, 14, 1)
        for i in range(8):
            a = i*tau/8 + rand(-.15,.15)
            d = radial(a)
            extent = rand(.91,1.58)
            bend = radial(a+rand(-.35,.35))
            r = thick * rand(.39,.65)
            knee = d*extent*.58 + z*rand(.16,.29)
            tube([stem(rand(.55,1.25)), d*thick+z*.37, knee, bend*extent-z*.21],
                 [r*.68, r, r*.56, .023], bark, 5, .82, False)
            if i%2 == 0:
                tube([knee, radial(a+.36)*extent*.96-z*.1], [r*.43,.02], bark, 4, .5, False)
        # Snapped lower branches, with patches of bare heartwood at the ends.
        for i in range(8):
            level = rand(1.05, start+.2)
            d = radial(i*2.39)
            stub = stem(level)
            tip = stub + d*rand(.42,.91) + z*rand(-.19,.21)
            tube([stub, stub+d*.34+z*.055, tip], [.108,.07,.031], bark, 5, .52, False)
            tube([tip, tip+d*.014], [.031,.025], 0xc98e56, 5)
    else:
        tube([z*(-.92),stem(1),stem(h*.48),stem(h*.96)],
             [thick*1.52, thick, thick*.62,.036],bark,6 if lod==1 else 3,.55,False)

    for j in range(tiers):
        t = j/tiers
        level = start + (h-start)*t
        if pine:
            radius = w*(.76+.44*sin(t*pi))*(1-t)**.23
        else:
            radius = w*(1-t)**(.65 if kind==1 else .79)
        radius *= shape(.89,1.08)
        section = int(count - 1.9*t + shape(0,1.3))
        phase = j*2.399 + shape(-.19,.19)
        col = [a*(1-t*.84)+b*t*.84 for a,b in zip(tint(shade),tint(light))]
        ring = []
        for i in range(section):
            angle = phase + (i+shape(-.18,.18))*tau/section
            d, side = radial(angle), radial(angle+pi/2)
            length = radius*shape(.71,1.13)
            width = min(length*.73, radius*shape(.33,.51))
            slope = (.25 if pine else .08) + .36*t*t + shape(-.12,.13)
            sag = droop*length*shape(.6,1.2)
            base = stem(level + shape(-.19,.22))
            elbow = base + d*length*.46 + side*width*shape(-.3,.3) + z*(slope*.6-sag*.23)
            tip = base + d*length + z*(slope-sag*.64)
            color = tint(col,shape(.76,1.17))
            if lod == 2:
                if j%2==0:
                    ring.append(point(tip-z*sag*.24,tint(color,1.07)))
                continue

            # A broad arched bough with drooping sides and an upturned bud.
            # The central rib carries the highlight, the shaded skirts overlap.
            loft = .19 + .27*length
            mid = elbow + z*loft*.47
            left = mid-side*width-z*(loft*.63+sag*.46)
            right = mid+side*width-z*(loft*.67+sag*.58)
            root = point(base-z*.12,tint(color,.55),heel)
            top = point(base+z*(loft+.38),tint(color,.86),heel)
            center = point(mid,tint(color,1.17),(.5,.46))
            end = point(tip,tint(color,1.22),bud)
            a,b = point(left,tint(color,.87),west),point(right,tint(color,.89),east)
            faces.extend([(top,a,center),(center,a,end),(center,end,b),(center,b,top),
                          (root,end,a),(root,b,end)])
            if lod:
                continue
            if j < tiers*.64 and length > .88:
                tube([base, elbow-z*.05, elbow.lerp(tip,.77)-z*.055],
                     [.027*length+.027,.022*length,.01],bark,4,.27,False)
            # Forked lateral fans, with a second layer of individual tips.
            for sign in (-1,1):
                for k in range(4 if j < tiers*.72 else 3):
                    u = .09 + .205*k + rand(-.04,.04)
                    joint = (base.lerp(mid,u*2) if u<.5 else mid.lerp(tip,2*u-1))
                    sweep = side * (sign*width*(1-u)*rand(1.31,1.88))
                    spur = d*length*rand(.19,.35) + sweep
                    height = -.19*loft + rand(-.72,.1)*sag + rand(-.21,.13)
                    if pine:
                        height += .25*length*rand(.1,.76)
                    q = joint + spur + z*height
                    flank = (d*sign-side*(.41+u*.36))*width*rand(.17,.33)
                    raised = z*loft*rand(.05,.29)
                    c = tint(color,rand(.88,1.23))
                    leaf(joint, q, flank+raised, c)
                    fork = joint.lerp(q,.43)+raised*.28
                    triangle(fork, q+flank*.87-z*sag*.24, fork+flank*1.14+raised*.58, c)
                    if k>0:
                        triangle(fork, fork-flank, q-flank*1.13+z*rand(-.16,.11), tint(c,1.11))
            shoot = tip.lerp(mid,.42)
            leaf(shoot, tip+d*.13+z*.12, side*width*.21+z*.061,tint(color,1.25))
        if ring:
            apex = point(stem(min(h,level+2.55)),tint(col,.94))
            bottom = point(stem(level-.18),tint(col,.64))
            for i in range(len(ring)):
                faces.extend([(apex,ring[i-1],ring[i]),(bottom,ring[i],ring[i-1])])

    # The leader projects above the last whorl.
    for i in range(5):
        d = radial(i*tau/5)
        triangle(stem(h-.24)-d*.113, stem(h+.46),stem(h-.85)+d*.26, light)

for lod in range(3):
    collection=folder(['Drzewa','Drzewa • średni plan','Drzewa • horyzont'][lod],lod!=0)
    for i,name in enumerate(['Świerk','Jodła','Limba','Modrzew']):
        rand=Random(i*33+12).uniform
        conifer(i,lod)
        save(name+f' LOD{lod}',(i*6.6,0,0),needles=lod<2)

collection=folder('Runo leśne')
rand=Random(610).uniform
for k,name in enumerate(['Jaskry','Zawilce','Dzwonki']):
    for j in range(3):
        a=j*2.4
        d=radial(a)
        p=d*.102
        q=p+d*.1+z*rand(.33,.56)
        tube([p-z*.09,q],[.009,.006],0x639035,3,0,False)
        for i in (-1,1):
            leaf(p,p+radial(a+i)*.152+z*.26,d*.044,0x678e39)
        for i in range(6):
            axis=radial((i+.31*j)*tau/6)
            tip=q+axis*.084+z*(.13 if k==2 else .032)
            leaf(q,tip,radial(i*tau/6+pi*.5)*.043,[0xffbf22,0xfffaeb,0x9775ff][k])
        tube([q,q+z*.035],[.034,.019],0xf4a52e,5,0,False)
    save(name,(2*k,-3,0))

for i in range(8):
    a=i*2.4
    d=radial(a)*rand(.36,.66)
    h=rand(.26,.55)
    color=tint(0x5d9c3d,rand(.72,1.15))
    def rachis(t):
        return d*t+z*(h*sin(t*2.27)-.038)
    tube([rachis(k/4) for k in range(5)],[.011,.008,.006,.005,.002],color,3,0,False)
    for j in range(7):
        t=.19+j*.105
        length=.165*(1.18-t)**.64
        for sign in (-1,1):
            leaf(rachis(t),rachis(t+.128)+radial(a+sign*1.53)*length-z*.024,d*.06,color)
    leaf(rachis(.84),rachis(1.05),radial(a+1.57)*.022,color)
save('Paproć',(6,-3,0))

for j in range(4):
    a=j*2.39
    d=radial(a)
    tip=d*.25+z*rand(.36,.62)
    tube([-z*.069,tip],[.015,.005],0x72583a,3,0,False)
    for i in range(8):
        u=radial(a+i*2.4)
        p=tip*(.4+i*.084)
        leaf(p,p+u*.129+z*.058,radial(a+i*2.4+1.57)*.049,tint(0x618f38,rand(.62,1.36)))
        if i%2==0:
            b=p+u*.051
            tube([b-z*.044,b-z*.012,b+z*.012],[.009,.032,.012],0x48539f,5)
save('Borówka',(8,-3,0))

for j in range(3):
    h=[.21,.134,.09][j]
    c=radial(j*2.2)*.13
    tube([c-z*.071,c+z*h],[h*.26,h*.124],0xebd2a4,6)
    tube([c+z*h*t for t in [.92,1,1.27,1.42]],[h*s for s in [.29,.65,.51,.28]],0xcf4625,8,.27)
    for i in range(6):
        a=tau*i/6
        v=c+radial(a)*(.34*h)+z*(1.393*h)
        triangle(v-radial(a+pi/2)*h*.086,v+radial(a+pi/2)*h*.086,
                 v-z*.126*h+radial(a)*.18*h,0xffedd6)
save('Muchomory',(10,-3,0))

x=V((1,0,0))
center=z*.17
path=[center+x*q for q in (-1.84,-1.56,-.52,.43,1.68)]
tube(path,[.238,.251,.209,.198,.162],0x5d3b29,12,1)
for sign,c,r in [(-1,path[0],.184),(1,path[-1],.131)]:
    for i,col in enumerate([0xbe8d56,0xecc88e,0xb87e43,0xe3aa6b]):
        tube([c+sign*x*(.001*i),c+sign*x*(.001*i+.001)],
             [r*(1-i*.24)]*2,col,10)
for j in range(6):
    p=center+x*rand(-1.51,1.55)
    unit=V((.28,rand(-1,1),rand(.18,.84))).normalized()
    tube([p,p+unit*rand(.38,.57)],[.078,.031],0x64462f,6,.45)
for j in range(16):
    p=center+x*rand(-1.52,1.57)+z*.167
    tube([p-z*.073,p+z*.027,p+z*.089],[.14,.167,.063],tint(0x6a872f,rand(.55,1.19)),5,.48)
save('Wiatrołom',(13,-3,0))

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.color_type='VERTEX'
            view.region_3d.view_distance=28
            view.region_3d.view_location=(9.9,-1,6)
            view.region_3d.view_rotation=V((-.21,1,-.28)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Las.blend'),compress=True)
(root/'src/scene/las.mesh').write_bytes(assets)
