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

def radial(a):
    return V((cos(a),sin(a),0))

def tint(rgb, gain=1):
    if isinstance(rgb,int):
        rgb = [(rgb>>i)&255 for i in [16,8,0]]
    return tuple(min(255,max(0,round(c*gain))) for c in rgb)

def point(p,c):
    points.append(p)
    colors.append(tint(c))
    return len(points)-1

def triangle(p,q,r,c):
    faces.append([point(p,tint(c,.73)), point(q,c),point(r,tint(c,1.08))])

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
    a = point(p,tint(c,.58))
    b = point(middle-width,c)
    d = point(middle+width,tint(c,.91))
    v = point(tip,tint(c,1.11))
    faces.extend([(a,b,v),(a,v,d)])

def save(label, location):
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
    assets.extend(chunk)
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

def conifer(kind,lod):
    h=[12.3,9.3,10.8,11.4][kind]
    w=[2.19,2.1,1.64,1.92][kind]
    base=[0x23533c,0x356e47,0x325952,0xc17a26][kind]
    sun=[0x699f53,0x86b861,0x799e78,0xffdb5b][kind]
    amber=kind==3
    bark=0x654231 if not amber else 0x7d5032
    lean=radial(kind*2.7)*[.23,.51,.38,.28][kind]
    def stem(a):
        return z*a+lean*((a/h)**2+.11*sin(a*.82))
    if lod==0:
        tube([stem(y) for y in [-.57,.14,.53,1.02,2.85,h*.46,h*.79,h]],
             [.41,.37,.31,.25,.203,.146,.081,.013],bark,11,1)
        for i in range(7):
            a=i*tau/7+rand(-.22,.22)
            d=radial(a)
            extent=rand(.72,1.36)
            tube([z*rand(.36,.67),d*.39+z*.28,d*extent*.76+z*.17,
                  radial(a+.27)*extent-z*.36],[.16,.145,.09,.019],bark,4,.86,False)
        for i in range(9):
            level=rand(.83,2.3)
            d=radial(i*2.39)
            tube([stem(level),stem(level)+d*rand(.27,.64)+z*rand(-.03,.22)],[.064,.017],bark,4,.5)
    else:
        tube([z*(-.55),stem(h*.82)],[.29,.078],bark,5 if lod==1 else 3,0,False)
    # Whorls with broken edges, spurs and individual drooping lateral sprays.
    n=[12,10,5][lod]
    for j in range(n):
        t=j/n
        y=h*(.151+t*.806)
        radius=w*(1-t)**.74
        depth=radius*[.57,.63,.36,.33][kind]
        if amber:
            y+=.88*(1-t)
        layers=[7,6,6][lod] if t<.7 else [6,5,6][lod]
        top=stem(min(h,y+h*.89/n+radius*[.43,.5,.65][lod]))
        if j==n-1:
            top=stem(h)
        root=stem(y)
        previous=[]
        for i in range(layers):
            a=tau*i/layers+j*2.39+rand(-.13,.13)
            d=radial(a)
            length=radius*rand(.73,1.18)
            col=tint([p*(1-t)+q*t for p,q in zip(tint(base),tint(sun))],rand(.78,1.19))
            tip=root+d*length-z*depth*rand(.08,.63)+z*.09
            if lod==2:
                previous.append(point(tip,col))
                continue
            width=radial(a+pi/2)*length*rand(.31,.53)
            hinge=tip.lerp(root,.46)+z*depth*.17
            mid=point(hinge,tint(col,1.13))
            apex=point(top,tint(col,.71))
            left=point(hinge-width-z*depth*.26,tint(col,.91))
            right=point(hinge+width-z*depth*.35,tint(col,.9))
            end=point(tip,tint(col,1.24))
            start=point(root-z*depth*.13,tint(col,.5))
            faces.extend([(apex,left,mid),(apex,mid,right),(left,end,mid),(mid,end,right),
                          (left,start,end),(start,right,end)])
            if lod==0:
                if j<4:
                    tube([root,hinge,tip.lerp(hinge,.23)],[.046,.028,.008],bark,3,0,False)
                for side in (-1,1):
                    for step in (.24,.48,.7):
                        b=root.lerp(tip,step)
                        q=b+d*length*rand(.17,.37)+width*side*(1.1-step)*1.46-z*depth*rand(.22,.47)
                        leaf(b+z*.11,q,width*.34+z*.094,tint(col,rand(.87,1.2)))
        if lod==2:
            apex=point(top,tint(base,1.14))
            for i in range(layers):
                faces.append([apex,previous[i-1],previous[i]])

for lod in range(3):
    collection=folder(['Drzewa','Drzewa • średni plan','Drzewa • horyzont'][lod],lod!=0)
    for i,name in enumerate(['Świerk','Jodła','Limba','Modrzew']):
        rand=Random(i*33+12).uniform
        conifer(i,lod)
        save(name+f' LOD{lod}',(i*5,0,0))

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
            view.region_3d.view_distance=21
            view.region_3d.view_location=(7,-1,5)
            view.region_3d.view_rotation=V((-.21,1,-.28)).to_track_quat('-Z','Y')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/Las.blend'),compress=True)
(root/'src/scene/las.mesh').write_bytes(assets)
