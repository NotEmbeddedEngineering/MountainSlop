"""First-person field equipment, with modular gloved grips."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from sculpt import Model, save, sin, cos, tau, shade

rubber, iron, gunmetal, anodized = 0x18222b,0x35424b,0x52636c,0x1d343b
trim, gold, label, lens = 0xe89939,0xfac25d,0xc3d7ce,0x2999be
hide, leather, pad, fabric = 0x52311f,0x99512a,0xc8803d,0x25515a
lamp=Model('01 · Latarka',(.35,0,0))
glass=Model('02 · Lornetka')
climb=Model('03 · Rękawica',(-.34,0,0))

def cylinder(m,name,x,z0,z1,r,c,y=0,n=28):
    return m.rod(name,(x,y,z0),(x,y,z1),r,c,n)

def fluting(m,x,z0,z1,r,n,col):
    for i in range(n):
        a=tau*i/n
        cylinder(m,'Moletowanie',x+r*cos(a),z0,z1,.0013,col,r*sin(a),6)

# Touring torch with concentric cooling fins, side switch, end cap and lanyard.
lamp.lathe('Korpus', (0,0,0),(0,0,1),
    [(-.175,.041),(-.172,.044),(-.128,.044),(-.103,.039),(-.085,.029),
     (-.071,.024),(.061,.024),(.071,.026),(.084,.026),(.089,.022)],iron,32)
for i in range(6):
    cylinder(lamp,'Radiator',0,-.144+i*.007,-.140+i*.007,.047-.001*i,anodized)
for z,r,c in [(-.172,.045,trim),(-.162,.045,gunmetal),(-.095,.035,trim),
              (-.076,.029,rubber),(.058,.027,trim),(.064,.028,rubber),(.08,.028,gunmetal)]:
    cylinder(lamp,'Pierścień',0,z,z+.003,r,c)
fluting(lamp,0,-.16,-.145,.044,28,iron)
fluting(lamp,0,.066,.08,.026,26,anodized)
cylinder(lamp,'Uszczelka',0,.088,.09,.019,rubber)
cylinder(lamp,'Dekiel',0,.09,.092,.014,gunmetal)
cylinder(lamp,'Soczewka',0,-.177,-.175,.038,0xfffcd3)
for h,r,c in [(.022,.016,rubber),(.026,.013,trim),(.029,.01,anodized),(.032,.004,0x92ffb7)]:
    lamp.rod('Włącznik',(0,h-.006,-.066),(0,h,-.066),r,c,16)
lamp.pipe('Smycz',[(.014,-.018,.08),(.03,-.065,.13),(.052,-.15,.151),
                  (.055,-.17,.142),(.037,-.14,.115),(.015,-.021,.067)],[.003]*6,rubber)

for sign in [-1,1]:
    x=sign*.045
    glass.lathe('Tubus',(x,0,0),(0,0,1),
                [(-.103,.036),(-.096,.04),(-.055,.04),(.002,.035),(.028,.03),
                (.034,.026),(.067,.026)],anodized,32)
    for z,b,r,c in [(-.105,.012,.041,rubber),(-.09,.003,.041,gold),
        (-.08,.04,.04,0x375050),(.025,.01,.031,iron),(.036,.004,.03,trim),
        (.042,.012,.029,gunmetal),(.055,.016,.029,rubber),(.072,.002,.025,iron),
        (.074,.001,.022,0x10161f),(.075,.001,.018,lens)]:
        cylinder(glass,'Okular',x,z,z+b,r,c)
    fluting(glass,x,.043,.053,.029,30,iron)
    glass.oval('Powłoka optyczna',(x,0,.076),(.017,.017,.0025),lens,20)
    glass.oval('Refleks',(x-.006,.007,.078),(.005,.002,.001),0x92dcf4)
    for k in range(9):
        a=(k-4)*.26
        cylinder(glass,'Podziałka',x+.026*sin(a),.046,.052 if k%4==0 else .049,.0015,
                 gold if k==4 else label,.017+.009*cos(a))
    glass.rod('Przegub',(0,0,.013),(x,0,.013),.016,iron)
    glass.rod('Mostek',(0,0,-.05),(x,0,-.05),.013,iron)
    glass.pipe('Pasek',[(sign*.075,-.02,.01),(sign*.098,-.066,.022),
        (sign*.11,-.16,.038),(sign*.084,-.24,.104)],[.005]*4,hide)
cylinder(glass,'Oś',0,-.067,.049,.012,rubber)
cylinder(glass,'Ostrość',0,.022,.05,.016,iron,.016)
fluting(glass,0,.022,.05,.014,18,rubber)
cylinder(glass,'Mosiądz',0,.05,.053,.014,trim,.016)

def sleeve(m,p,sign):
    x,y,z=p
    d=(.41*sign,-.77,.85)
    m.lathe('Mankiet',p,d,[(-.03,.038),(.02,.045),(.073,.047),(.08,.049)],hide,16)
    m.lathe('Pasek',p,d,[(.016,.047),(.04,.048)],rubber,16)
    m.lathe('Kurtka',p,d,[(.056,.048),(.067,.059),(.081,.061),(.09,.056),
        (.14,.069),(.154,.065),(.225,.077),(.48,.085)],fabric,16)
    m.lathe('Lamówka',p,d,[(.066,.059),(.072,.061)],trim,16)
    m.lathe('Odblask',p,d,[(.128,.067),(.135,.069)],label,16)

def grip(m,s,offset,r):
    def at(x,y,z):
        return (s*(offset+x),y,z)
    sleeve(m,at(r+.014,-.047,.042),s)
    m.oval('Śródręcze',at(r+.009,-.016,.003),(.031,.048,.065),leather)
    m.oval('Wzmocnienie',at(r+.03,-.009,.008),(.014,.035,.052),hide)
    # Index through little finger, curled around the upper barrel.
    for i in range(4):
        z=-.038+i*.025
        a=.005*i
        points=[at(r+.024,-.009,z),at(r+.016,r*.65,z-.002),at(r*.58,r+.008,z-.003),
              at(-.004+a,r+.01,z-.002),at(-r*.64+a,r*.78,z)]
        m.pipe('Palec',points,[.014,.015,.013,.012,.009],shade(leather,1.08-.04*i))
        m.oval('Opuszka',points[-1],(.009,.01,.01),hide)
        m.oval('Ochraniacz',points[1],(.014,.016,.012),pad,10)
    m.pipe('Kciuk',[at(r+.006,-.036,.039),at(0,-r-.01,.03),at(-r-.003,-r*.56,.016),
            at(-r-.006,.007,-.004)],[.023,.022,.019,.014],pad)
    m.oval('Naszywka',at(-r-.006,.007,-.004),(.014,.014,.016),leather)
grip(lamp,1,0,.024)
for side in [-1,1]:
    grip(glass,side,.045,.036)

# Open hand reaching for the next hold, mirrored at runtime for the left arm.
sleeve(climb,(.004,-.046,.012),1)
climb.oval('Dłoń',(0,.009,0),(.05,.074,.028),leather)
climb.oval('Wzmocnienie',(0,.023,.02),(.043,.047,.014),hide)
for i,length in enumerate([.088,.096,.088,.07]):
    x=-.036+.024*i
    climb.pipe('Palec',[(x,.041,0),(x,.074,.003),(x*1.16,.042+length*.77,-.008),
            (x*1.19,.049+length,-.038),(x*1.2,.045+length,-.049)],
            [.014,.013,.012,.011,.008],pad)
    climb.oval('Kostka',(x,.057,.018),(.012,.017,.012),leather)
climb.pipe('Kciuk',[(-.03,-.02,0),(-.055,.012,0),(-.073,.04,-.016),(-.073,.056,-.04)],
           [.022,.018,.016,.011],pad)
save('Sprzet',{'torch':lamp,'binos':glass,'hand':climb},(0,-.06,.02),1.01)
