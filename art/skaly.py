"""Broken limestone ribs, scree, granite gendarmes and two natural arches."""
from pathlib import Path
import sys, random
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import Model, save, sin, cos, tau, shade, pi

rng = random.Random(14327)
u = rng.uniform
stone = [0x888589,0x8b7e73,0x837973,0x787579,0x676875]

def block(model, p, size, angle, color, drift=0, cut=.62, tilt=0, label='Ławica', n=8):
    # Radial chipped blocks with a common bedding plane, cut and offset across faults.
    x,y,z = p
    w,h,d = size
    corners=[]
    for i in range(n):
        a=(i+u(-.24,.24))*tau/n
        radius=u(.79,1.08)
        corners.append((cos(a)*radius,sin(a)*radius))
    rows=[]
    for t,b in [(-1,.74),(-.58,1),(.48,.97),(1,cut)]:
        row=[]
        for a,c in corners:
            r=u(.89,1.075)*b
            px,pz=w*a*r,d*c*r
            row.append((x+px*cos(angle)-pz*sin(angle)+t*drift,
                y+h*(t+u(-.14,.12))+a*tilt,z+px*sin(angle)+pz*cos(angle)))
        rows.append(row)
    model.rings(label,rows,color)

def scree(model, p, r):
    block(model,p,(r,r*u(.51,1.01),r*.84),u(-3,3),rng.choice(stone),.08*r,.54,.22*r,'Piarg',6)

arch=Model('Kamienne Wrota')
for side in [-1,1]:
    # The opening is at least six metres wide. Ledges step in towards the springing.
    for j in range(4):
        px=u(-1,1)+(j-1)*1.45
        z=side*(8+j*1.6)
        height=[12.9,17.4,15,12][j]+u(-1.5,1.5)
        for k in range(6):
            w=1.6+u(.85,1.85)
            block(arch,(px+k*.1,k*height/6,z-.16*k*side),
                  (w,height/7.6,3.8-.22*k),.16,shade(rng.choice(stone),u(.9,1.12)),.11,.86,.48)
    for j in range(9):
        x=u(-4,4)
        z=side*u(6.8,12.9)
        h=u(2.4,5.9)
        block(arch,(x,h*.45-1,z),(1.4,h*.7,1.8),.04,rng.choice(stone),.37,.68,.22)
    for i in range(32):
        r=u(.16,1.08)
        x = u(-5,5)
        scree(arch,(x,-.27+min(0,x)*.24,side*(3.25+r+u(.12,6))),r)
    for i in range(5):
        block(arch,(-6,(-1.27 if side<0 else -1.67)+i*.21,side*2.85),(.53-i*.067,.14,.53-i*.068),u(-1,1),
              0xa39c8a,.03,.87,.02,'Kopczyk')
for i in range(-4,5):
    block(arch,(.23*cos(i*2),14.65-i*i*.21,1.38*i),
          (3.4+u(-.48,.76),u(1.38,1.92),1.96),.11,rng.choice(stone),-.12,.79,.52,'Zwornik')
    block(arch,(.38,16.05-i*i*.18,1.5*i),(3.1,1.06,2.1),-.09,0x858272,.04,.65,.27)

mouth=Model('Wylot groty',(0,0,26))
for side in [-1,1]:
    for j in range(7):
        block(mouth,(u(-.14,1),j*1.57,side*(5.17-.08*j)),(u(1.9,2.7),1.47,2.06),u(-.14,.14),
              rng.choice(stone),.17,.84,.29)
    for i in range(18):
        r=u(.13,.96)
        scree(mouth,(u(-2.16,-.1),r*.16,side*(2.88+r+u(.0,1.34))),r)
# A sloping apron of interlocking tapered ribs beds the entrance into the hillside.
for s in (-1,1):
    for i in range(5):
        h=u(3.2,7)
        block(mouth,(u(.5,1.52),h*.46-1,s*(6.36+i*.87)),(2.64,h*.72,1.63),
              u(-.1,.16),rng.choice(stone),1.6,.59,.63)
    for i in range(19):
        r=u(.24,.86)
        scree(mouth,(u(-2.2,-1),.13,s*u(4.4,8.5)),r)
for i in range(-4,5):
    y=7.51-i*i*.15
    for j in range(3):
        block(mouth,(.52+.3*j+u(-.37,.47),y+j*1.61,i*1.08),
            (2.14,u(1,1.51),1.68),.16,rng.choice(stone),.06,.77,.24,'Okap')

peak=Model('Grań · granitowe iglice',(-32,0,-12))
for j in range(16):
    x,z = ((0,0) if not j else (u(-9,9),u(-5,5)))
    h = 22-(abs(x)*1.34+abs(z)*.85)+u(-1.1,1.6)
    r = 5.2 if not j else u(1.75,3.9)
    col = rng.choice([0x808694,0x747681,0x8f8b8b,0x777885])
    block(peak,(x,-12,z),(r*1.67,16,r*1.68),.2,col,1,.85,1,'Podstawa')
    block(peak,(x+1,h*.31,z),(r*1.16,h*.72,r*1.32),.29,col,h*.107,.28,1.08,'Turnia',10)
    for k in range(4):
        q = k/4
        block(peak,(x+r*u(-.54,.48)+2*q,h*q,z+r*(.9-.83*q)),
            (r*.54,h*.235,r*.6),.26,shade(col,u(.79,1.08)),h*.052,.55,.69,'Żebro')

boulder=Model('Głaz',(11,0,0))
block(boulder,(0,0,0),(1.03,1,.92),0,0x807d77,.14,.51,.22,'Głaz',7)
rib=Model('Korytarz · przewieszka',(12,0,9))
for sign in [-1,1]:
    for i in range(7):
        a=i*pi/12
        block(rib,(sign*3.65*cos(a),1.4+4.57*sin(a),u(-.17,.17)),(.85,1.62,1.26),
              .25,rng.choice(stone),-.08*sign,.68,.25,'Żebro wapienne')
save('Skaly',{'gate':arch,'mouth':mouth,'peak':peak,'rock':boulder,'rib':rib},(0,7,0),37)
