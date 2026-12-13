"""Two windthrows for the valley. In game space the trunk runs from -4 to +4 m."""
from math import cos, sin, tau
from random import Random
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Model, Vector as V, save, shade


X, Y, Z = V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))


def radial(angle):
    return Y * cos(angle) + Z * sin(angle)


def windthrow(fresh):
    rng = Random(8291 if fresh else 11130)
    rand = rng.uniform
    tree = Model('Świerk po wichurze' if fresh else 'Próchniejąca sosna',
                 (0, 0, -1.9 if fresh else 1.9))
    bark = 0x644331 if fresh else 0x655041
    wood = 0xe7b575 if fresh else 0xb78255
    moss = 0x6a883d if fresh else 0x79963f

    def axis(x):
        return V((x, .305 - .022*x + .018*cos(x*1.6),
                  (.085 if fresh else -.12)*sin(.83*x)))

    def radius(x):
        return (.305 - .037*x + max(-3.05-x, 0)*.24) * (.93 if fresh else 1)

    # Long bark ridges open up into the splinters at the broken end.
    n = 13
    rings = []
    grooves = [rand(.93, 1.06) for _ in range(n)]
    for x in (-3.82, -3.1, -2.35, -1, .6, 1.9, 3.2, 3.8):
        ring = []
        for i in range(n):
            pos = x + (rand(.02, .55) if x == 3.8 else rand(-.09, .09))
            angle = tau*i/n + .12*sin(x*.93)
            ring.append(axis(pos) + radial(angle)*radius(x)*grooves[i])
        rings.append(ring)
    for i in range(n):
        strip = [p for ring in rings for p in (ring[i-1], ring[i])]
        tree.part('Spękana kora', strip,
                  [(j, j+1, j+3, j+2) for j in range(0, len(strip)-2, 2)],
                  shade(bark, rand(.76, 1.15)))
    # Thin strips of missing bark and dark seams following the actual facets.
    for i in (0, 2, 3, 4, 10, 11, 12):
        for j in (1, 2, 3, 4, 5):
            if (i+j) % 4 == 2:
                continue
            def patch(u, t):
                a, b = rings[j], rings[j+1]
                p = a[i-1].lerp(a[i], u).lerp(b[i-1].lerp(b[i], u), t)
                return p + (p-axis(p.x)).normalized()*.012

            exposed = (i+j*2) % 7 == 0
            width = .35 if exposed else .093
            u = .5 + .13*cos(i+j*3)
            t = .36 + .17*sin(j+i)
            tree.part('Ubytek kory', [patch(u, .04), patch(u+width, t),
                                      patch(u+.1, .9), patch(u-width, t+.11),
                                      patch(u, t)-radial(tau*(i-.5)/n)*.005],
                      [(k, (k+1)%4, 4) for k in range(4)],
                      shade(wood, .8) if exposed else shade(bark, .57))
    heart = axis(3.84)
    last = rings[-1]
    core = [p.lerp(heart, .31) for p in last]
    tree.part('Biel', last + core, [((i-1)%n, i, i+n, (i-1)%n+n) for i in range(n)], wood)
    tree.part('Twardziel', core + [heart], [((i-1)%n, i, n) for i in range(n)],
              shade(wood, .79))
    for i in (0, 3, 5, 6, 9):
        tree.rod('Drzazga', core[i]-X*.17, core[i]+X*rand(.14, .44),
                 .055, shade(wood, rand(.92, 1.1)), 4, .005)

    # The torn plate is flattened along the trunk. Its back is exposed to view.
    base = axis(-3.87)
    spokes = [radial(tau*i/15)*rand(.78, 1.12) for i in range(15)]
    plate = []
    for dx, width in ((-.46, .42), (-.18, 1), (.1, 1.04), (.34, .6)):
        plate.append([base + X*(dx + rand(-.08, .08)) +
                      V((0, max(-.61, d.y*width), d.z*width)) for d in spokes])
    tree.rings('Wilgotna ziemia', plate, 0x453123 if fresh else 0x493a2b)
    for i in range(11):
        a = (i-5)*.381 + rand(-.1, .1)
        d = radial(a)
        side = radial(a + 1.57)
        knuckle = base + d*rand(.7, .91) + X*rand(.14, .29)
        bend = base + d*rand(1, 1.27) + side*rand(-.16, .16) - X*.12
        tip = bend + d*rand(.08, .28) - X*rand(.23, .6) - Y*rand(.03, .28)
        tree.pipe('Nasada korzenia', [axis(rand(-3.3, -2.76)), knuckle, bend, tip],
                  [.17, .135, .068, .02], shade(bark, rand(.68, 1.12)), 4)
        for start in (knuckle, bend):
            p = start + side*rand(-.32, .32) + d*.14 - X*.19
            tree.pipe('Oderwany korzeń', [start, p, p-X*rand(.06, .34)-Y*rand(.17, .46)],
                      [.054, .033, .006], shade(bark, rand(.77, 1.19)), 3)
        if i % 2:
            tree.rod('Jasny przełom', tip.lerp(bend, .13), tip + (tip-bend)*.17,
                     .03, wood, 4, .013)
        p = base - X*.38 + d*.43
        tree.pipe('Korzeń w skarpie', [p + X*.21 - d*.39, p, bend],
                  [.142, .09, .037], shade(bark, .81), 3)

    # A folded, notched outline gives a spray bulk even at grazing angles.
    def spray(p, direction, width, tint):
        wing = direction.cross(Y).normalized()*width
        ridge = p + direction*.45 + Y*width*.42
        verts = [p, ridge, p + direction]
        faces = []
        for sign in (-1, 1):
            first = len(verts)
            for along, span in ((.41, 1), (.46, .57), (.78, .78), (.74, .36)):
                verts.append(p + direction*along + wing*span*sign - Y*width*.16)
            edge = [0, first, first+1, first+2, first+3, 2]
            for a, b in zip(edge, edge[1:]):
                faces.append((1, a, b) if sign > 0 else (1, b, a))
        tree.part('Pęd świerka', verts, faces, tint)

    for i in range(16):
        x = -2.62 + i*.395 + rand(-.11, .11)
        angle = (-1 if i % 2 else 1) * rand(.22, 1.96)
        full = fresh and i in (7, 10, 12, 13, 15)
        if full:
            angle = {7: -1.49, 10: 1.53, 12: .83, 13: -1.22, 15: -1.65}[i]
        d = radial(angle)
        start = axis(x) + d*(radius(x)*.68)
        extent = 1.07 if full else rand(.27, .73)
        elbow = start + d*extent*.51 - X*.069
        tip = start + d*extent + X*(.35 if full else rand(-.16, .2))
        tree.pipe('Konar', [start, elbow, tip], [.088, .065, .026],
                  shade(bark, rand(.75, 1.11)), 4)
        if full:
            for j in range(9):
                p = elbow.lerp(tip, .113*j)
                ray = d*.29 + X*(.43 if j % 2 else -.27) - Y*rand(.06, .27)
                spray(p, ray, rand(.13, .22), shade(0x356744, rand(.77, 1.31)))
        else:
            tree.rod('Sęk', tip.lerp(elbow, .17), tip+(tip-elbow)*.17,
                     .035, wood, 4, .017)
            if i % 3:
                tree.rod('Sucha gałązka', elbow, elbow + X*rand(.1, .42) + d*.18,
                         .034, shade(bark, .94), 3, .008)

    for i in range(7 if fresh else 11):
        x = rand(-3.41, -1.3 if fresh else 3.35)
        p = axis(x) + radial(rand(-.53, .53))*radius(x)*.9
        r = rand(.16, .46)
        tree.lathe('Poduszka mchu', p, Y, [(-.08, r*.77), (.022, r), (.096, r*.54)],
                   shade(moss, rand(.77, 1.14)), 5, .48)
    if not fresh:
        for x, sign in ((-2.2, 1), (-.47, -1), (1.45, 1)):
            for j in range(2):
                p = axis(x) + radial((.92+.32*j)*sign)*radius(x) + X*(j*.16)
                r = .19 - j*.033
                tree.lathe('Jasny brzeg huby', p, Y, [(-.057, r*.48), (0, r)],
                           0xe6cc9a, 5)
                tree.lathe('Kapelusz huby', p, Y, [(0, r*.97), (.075, r*.45)],
                           0x97562e, 5)
    return tree


save('Wykroty', {'spruce': windthrow(True), 'pine': windthrow(False)}, (0, .52, 0), 11)
