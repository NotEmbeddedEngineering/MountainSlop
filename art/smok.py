"""Smok Wawelski. Local +Z points towards the nose, dimensions in metres."""
from math import cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Model, Vector as V, save, shade

parts = {}


def part(key, label):
    parts[key] = Model(label)
    return parts[key]


jade, dark, green = 0x318570, 0x12393E, 0x52AC7F
brass, horn, ivory = 0xD18A3E, 0xEFBC71, 0xFFE2AB
ember, pupil = 0xFF650B, 0x160F1A


def hull(m, label, profile, tint, sides=14):
    # Cross-sections along the spine (z, y, horizontal and vertical radii).
    m.rings(label, [[(rx*cos(tau*i/sides), y+ry*sin(tau*i/sides), z)
                     for i in range(sides)] for z, y, rx, ry in profile], tint)


def spike(m, p, h, r):
    x, y, z = p
    m.pipe('Grzebień', [p, (x, y+h*.62, z-h*.38), (x, y+h, z-h)],
           [r, r*.62, .006], brass, 7)


body = part('body', 'Tułów')
hull(body, 'Grzbiet', [(-.97, -.09, .16, .15), (-.68, -.045, .34, .32),
                       (-.33, 0, .41, .4), (.12, .02, .445, .475),
                       (.47, .046, .38, .4), (.7, .07, .22, .25)], jade)
for j, (z, y, r) in enumerate([(-.63, -.235, .26), (-.45, -.272, .29), (-.27, -.29, .32),
                                (-.09, -.314, .34), (.09, -.337, .36), (.27, -.31, .346),
                                (.45, -.249, .31), (.59, -.168, .253)]):
    body.oval('Płyta brzuszna', (0, y, z), (r, .135, .16), shade(brass, .87+.045*j), 10)
for j in range(7):
    z = -.76+.21*j
    spike(body, (0, .45-.38*(z-.12)**2, z), .21+.09*sin(j*.81), .092)

head = part('head', 'Szyja i łeb')
head.pipe('Kark', [(0, .035, .36), (0, .094, .68), (0, .318, .83),
                   (0, .44, 1.06), (0, .415, 1.26)], [.31, .296, .252, .238, .216], jade, 14)
for i in range(4):
    head.oval('Gardło', (0, -.09+i*.116, .765+i*.079),
              (.214-i*.006, .125, .158), shade(horn, .87+.04*i), 10)
    spike(head, (0, .37+.11*i, .53+.14*i), .18+i*.033, .082)
hull(head, 'Czaszka', [(.92, .47, .139, .154), (1.095, .484, .315, .298),
                       (1.287, .48, .34, .273), (1.435, .463, .241, .191),
                       (1.56, .417, .201, .131), (1.774, .421, .226, .155),
                       (1.88, .404, .157, .092)], green)
head.oval('Podniebienie', (0, .288, 1.563), (.201, .066, .312), 0x441125)
jaw = part('jaw', 'Żuchwa')
hull(jaw, 'Żuchwa', [(1.149, .249, .175, .124), (1.39, .209, .237, .11),
                     (1.65, .203, .195, .084), (1.823, .232, .142, .065)], jade)
jaw.oval('Język', (0, .277, 1.578), (.141, .045, .233), 0xDD4828)
jaw.oval('Żar', (0, .302, 1.378), (.166, .076, .136), ember)
for s in (-1, 1):
    head.pipe('Róg', [(s*.205, .625, 1.2), (s*.326, .805, 1.034),
                      (s*.383, .916, .82), (s*.36, 1.012, .696)],
              [.115, .09, .044, .004], horn, 9)
    head.oval('Oczodół', (s*.243, .53, 1.422), (.104, .111, .123), dark)
    head.oval('Tęczówka', (s*.254, .539, 1.47), (.085, .072, .104), ember)
    head.oval('Źrenica', (s*.28, .533, 1.558), (.018, .059, .019), pupil, 8)
    head.oval('Światło', (s*.299, .565, 1.541), (.013, .013, .014), ivory, 6)
    head.pipe('Łuk brwiowy', [(s*.105, .568, 1.535), (s*.236, .621, 1.489),
                              (s*.332, .687, 1.317), (s*.374, .775, 1.14)],
              [.05, .079, .091, .009], jade, 8)
    head.oval('Nozdrze', (s*.113, .484, 1.84), (.044, .036, .029), dark, 8)
    for i in range(3):
        y = .317+i*.103
        head.pipe('Kryza', [(s*.213, y, 1.39), (s*.369, y, 1.207),
                            (s*(.47+i*.033), y+.064*i, .943)],
                  [.068, .092, .01], shade(jade, 1.08+i*.1), 7)
        head.rod('Kieł', (s*.171, .34, 1.45+.136*i), (s*.152, .214-.036*i, 1.42+.135*i),
                 .037, ivory, 7, .005)
        jaw.rod('Ząb', (s*.164, .253, 1.51+.116*i), (s*.157, .343, 1.54+.116*i),
                .024, ivory, 6, .003)
    jaw.pipe('Wąs', [(s*.09, .17, 1.74), (s*.238, .065, 1.54), (s*.31, -.048, 1.29),
                    (s*.296, -.128, 1.154)], [.036, .031, .018, .003], horn, 6)

    for z, size in [(-.54, 1), (.39, .79)]:
        def leg(x, y, dz):
            return (s*x, y*size, z+dz*size)
        body.oval('Udo', leg(.319, -.197, 0), (.19*size, .295*size, .253*size), jade)
        body.pipe('Łapa', [leg(.345, -.15, 0), leg(.433, -.312, .06),
                          leg(.429, -.47, -.263), leg(.404, -.617, -.324)],
                  [.169*size, .13*size, .089*size, .067*size], dark, 9)
        for t in [-.076, 0, .076]:
            body.pipe('Szpon', [leg(.404, -.547, -.307), leg(.404+t, -.664, -.281),
                               leg(.404+1.35*t, -.67, -.138)], [.04, .039, .003], horn, 6)
    for i in range(7):
        z = -.61+.17*i
        x = .404-.19*z*z
        body.oval('Łuska', (s*x, -.13, z), (.045, .085, .122), shade(green, .8+.1*(i%3)), 7)

    wing = part('left' if s < 0 else 'right', 'Skrzydło ' + ('L' if s < 0 else 'P'))
    wrist = V((1.123*s, .87, .43))
    wing.pipe('Ramię', [(s*.236, .166, .257), (s*.651, .455, .025), wrist,
                        (s*1.204, 1.066, .568)], [.157, .113, .084, .012], jade)
    tips = [V((s*x, y, z)) for x, y, z in [(2.41, .31, -.29), (2.193, .115, -.86),
            (1.805, -.012, -1.32), (1.25, .026, -1.495), (.749, .022, -1.374), (.26, .046, -.581)]]
    for i, tip in enumerate(tips):
        wing.pipe('Palec', [wrist, wrist.lerp(tip, .54)+V((0, .086, 0)), tip],
                  [.064, .042, .006], dark, 7)
        if i == 0:
            continue
        # Scalloped trailing edge, cambered membrane and a warm, translucent rim.
        a = tips[i-1]
        rows = []
        for j in range(7):
            f = j/6
            rim = a.lerp(tip, f).lerp(wrist, .136*sin(f*tau/2))
            rows.append([wrist.lerp(rim, u) + V((0, sin(u*tau/2)*(.081-.096*sin(f*tau/2)), 0))
                         for u in (0, .27, .61, .937, 1)])
        for k, tint in enumerate([0x662839, 0x963735, 0xBB4E32, 0xEA9652]):
            verts = [pt for row in rows for pt in row[k:k+2]]
            faces = [(j, j+1, j+3, j+2) if k else (j, j+1, j+3) for j in range(0, 12, 2)]
            wing.part('Błona', verts, faces, shade(tint, 1-.055*i))

tail = part('tail', 'Ogon')
tip = part('tip', 'Kita')
tail.pipe('Nasada', [(0, -.046, -.49), (0, -.092, -.88), (0, -.126, -1.275),
                     (0, -.109, -1.65)], [.283, .217, .161, .119], jade)
tip.pipe('Bicz', [(0, -.11, -1.53), (0, -.111, -1.856), (0, -.033, -2.251),
                  (0, .099, -2.701)], [.13, .107, .073, .021], green)
for i in range(8):
    spike(tail if i < 4 else tip, (0, .094-.016*i, -.881-.186*i), .146-.009*i, .054)
tip.pipe('Grot', [(0, .033, -2.43), (0, .096, -2.654), (0, .24, -2.927)],
         [.053, .137, .005], brass, 5)
save('Smok', parts, (0, .1, -.41), 7.5)
