"""Ridge tent, sleeping bag, hiking pack, lamp and fire ring for Blender."""
import random
from math import cos, sin, tau, pi
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from sculpt import Model, save, shade, Vector

fly = Model('Tropik')
kit = Model('Stelaż i ekwipunek')
bulb = Model('Latarnia')
pit = Model('Palenisko',(0,0,4))
ember = Model('Żar',(0,0,4))
red, amber, flax = 0xa43e20, 0xee892c, 0xf3cb8a
green, charcoal, brass = 0x285955, 0x262727, 0xdc9749
rng = random.Random(773)

def skin(s,u,v):
    # The ridge sags between supports. Diagonal creases tighten near guy lines.
    tension = sin(u*pi)*(.077+.051*cos(v*pi*2))
    ridge = (1-u)*(1.96-.116*cos(v*pi*.5))
    fold = sin(u*pi)*(.012*sin(v*28+u*5)+.011*sin(v*36-u*12))
    return (s*1.6*u,.055+ridge-tension+fold,v*1.76)

def cord(name,p,r,col):
    kit.pipe(name,p,[r]*len(p),col,6)

for s in (-1,1):
    for k in range(6):
        verts,faces=[],[]
        for i in range(9):
            for j in range(15):
                verts.append(skin(s,j/14,(k+i/8)/3-1))
                if j*i:
                    a=len(verts)-1
                    faces.append((a-16,a-1,a,a-15))
        fly.part('Klin',verts,faces,red if k in [0,5] else shade(amber,.98+.04*(k%2)))
    for k in range(7):
        cord('Szew',[skin(s,j/14,k/3-1) for j in range(15)],.009 if k%6 else .018,flax)
    cord('Obszycie',[skin(s,1,j/12-1) for j in range(25)],.021,green)
    for t in (-1,1):
        a,b = (0,1.966,t*1.67),(s*1.55,.046,t*1.67)
        kit.rod('Maszt',a,b,.027,charcoal)
        pin=(s*2.08,.054,2.1*t)
        kit.rod('Odciąg',skin(s,.56,t),pin,.009,flax,5)
        kit.rod('Szpilka',pin,(s*2.15,-.115,t*2.131),.026,brass)
    c,d=(1.03*s,.067,1.74),(0,1.59,1.74)
    fly.part('Drzwi',[a,b,c,d],[(0,1,2),(0,2,3)],amber)
    kit.rod('Zwinięta poła',c,d,.062,flax)
    for f in (.22,.73):
        kit.rod('Pasek',Vector(c).lerp(Vector(d),f),Vector(c).lerp(Vector(d),f+.04),.073,red)
fly.part('Tył',[(-1.543,.04,-1.67),(1.543,.04,-1.67),(0,1.966,-1.67)],[(0,1,2)],red)
cord('Kalenica',[skin(1,0,j/12-1) for j in range(25)],.024,red)
kit.rings('Podłoga',[[(x,y,z) for x,z in [(-1.6,-1.76),(-1.6,1.76),(1.6,1.76),(1.6,-1.76)]] for y in [-.09,.084]],0x213836)
for j in range(12):
    kit.oval('Puch',(-.045,.205,-.9+.188*j),(.55-.009*j,.173,.147),0x226568 if j<10 else 0x6a9490)
kit.oval('Poduszka',(-.06,.22,-1.214),(.47,.165,.35),flax)
kit.rod('Wieszak',(.79,.96,1.68),(.88,.96,1.815),.015,charcoal)
kit.lathe('Klosz',(.88,.78,1.815),(0,1,0),[(0,.14),(.049,.14),(.09,.064),(.1,.013),(.18,.013)],charcoal)
kit.rod('Stopka',(.88,.514,1.815),(.88,.569,1.815),.117,charcoal)
bulb.rod('Żarówka',(.88,.56,1.815),(.88,.783,1.815),.086,0xffdb96)
for j in range(5):
    x,z=.88+.094*sin(j*tau/5),1.815+.094*cos(j*tau/5)
    kit.rod('Okucie',(x,.567,z),(x,.81,z),.008,charcoal,5)

# External pockets, rolled mat, straps and metal flask on the pack.
kit.lathe('Plecak',(-1.31,.04,1.985),(0,1,0),[(0,.241),(.15,.295),(.564,.294),(.688,.21)],green,12,.69)
kit.oval('Kieszeń',(-1.31,.314,2.153),(.231,.211,.126),0x3c7168)
kit.oval('Klapa',(-1.31,.579,2.058),(.285,.137,.187),0x78472b)
kit.rod('Karimata',(-1.73,.778,1.953),(-.89,.778,1.953),.132,0x927554)
for s in (-1,1):
    x=-1.31+s*.149
    cord('Pas',[(x,.112,2.12),(x,.307,2.261),(x,.587,2.221),(x,.701,2.066)],.023,charcoal)
    kit.rod('Klamra',(x-.038,.412,2.251),(x+.038,.412,2.251),.026,brass,5)
    kit.rod('Taśma',(x-.025,.778,1.953),(x+.025,.778,1.953),.14,charcoal)
kit.lathe('Manierka',(-1.596,.102,2.132),(0,1,0),[(0,.073),(.317,.073),(.341,.051),(.377,.051)],0x99a6a4)
kit.rod('Korek',(-1.596,.466,2.132),(-1.596,.521,2.132),.059,red)

pit.oval('Popiół',(0,-.013,0),(1.07,.108,1.02),0x36261d)
for i in range(17):
    a=tau*i/17
    x,z=sin(a)*.917,cos(a)*.917
    obj=pit.oval('Kamień',(x,.081,z),(.23,rng.uniform(.15,.244),.22),shade(0x958476,rng.uniform(.64,1.12)),7)
    for v in obj.data.vertices:
        v.co+=Vector([rng.uniform(-.041,.041) for j in range(3)])
for i in range(84):
    a=tau*rng.random()
    r=.69*rng.random()**.5
    hot=rng.random()<.54
    (ember if hot else pit).oval('Węgiel',(r*sin(a),.099,r*cos(a)),(.062,.047,.085),
                                rng.choice([0xe44714,0xb91d06]) if hot else charcoal,5)

def log(a,b,r):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,1,0))).normalized()
    v=axis.cross(u)
    pit.rod('Szczapa',a,b,r,0x241a19)
    for end,sign in [(a,-1),(b,1)]:
        pit.rod('Rdzeń',end,end+.012*axis*sign,.71*r,0x72422e)
    for i in range(6):
        def p(t,offset):
            ang=tau*i/6+offset
            return a.lerp(b,t)+r*(cos(ang)*u+sin(ang)*v)
        ember.pipe('Pęknięcie',[p(.19,.13),p(.41,0),p(.53,.21),p(.87,.094)],
                    [.003,.008,.011,.003],0xff6512 if i%2 else 0x982608,5)
for s in (-1,1):
    log((-.64,.225,.24*s),(.67,.225,.24*s),.108)
    log((.225*s,.416,-.59),(.225*s,.416,.57),.088)
    log((.57*s,.166,.31*s),(.06*s,.639,.114*s),.074)
save('Biwak',dict(fly=fly,kit=kit,bulb=bulb,pit=pit,ember=ember),(0,.7,1.88),7)
