"""Broadleaf woodland. Blender 4.3, metres in game axes. Run with bpy."""
from collections import defaultdict
from math import cos, sin, tau
from random import Random
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from sculpt import Model, save, Vector as V

UP = V((0, 1, 0))

# Stem path and crown islands are the same in all three meshes. A bend in
# the trunk, a gap in the canopy or the silhouette of a limb stays in place.
BEECH = [
    (0, -.60, 0, .54), (0, .20, 0, .53), (.04, .71, -.03, .44),
    (.09, 1.33, -.08, .389), (-.03, 2.48, -.12, .349), (-.28, 3.17, .01, .31),
    (-.29, 3.91, .21, .273), (.13, 4.72, .24, .231), (.31, 5.89, -.01, .21),
    (.20, 6.72, -.36, .141), (.36, 7.61, -.24, .125), (.07, 8.52, -.29, .094),
    (-.38, 9.91, -.39, .03)
]
BIRCH = [
    (0, -.6, 0, .291), (0, .17, 0, .263), (-.024, .79, -.026, .204),
    (-.07, 1.61, .016, .177), (-.08, 2.68, .082, .168), (.09, 3.47, .18, .159),
    (.31, 4.24, .21, .139), (.32, 5.07, .19, .134), (.17, 6.33, .04, .126),
    (.04, 7.48, -.04, .111), (.12, 8.61, -.28, .089), (.31, 9.82, -.32, .073),
    (.62, 11.84, -.32, .024)
]
# Branch origin on stem, x, height, z, spread
BOUGHS = [
    [(5, -2.91, 5.61, -.93, 1.46), (6, -.81, 6.39, 2.62, 1.6),
     (7, 2.68, 6.27, .99, 1.54), (6, .16, 6.65, -2.79, 1.59),
     (8, -2.29, 7.39, 1.02, 1.57), (8, 2.45, 7.79, -1.58, 1.51),
     (9, -1.53, 8.53, -1.81, 1.61), (9, 1.58, 8.38, 2.35, 1.61),
     (10, -.69, 9.20, 1.40, 1.58), (10, 1.41, 9.41, -.61, 1.53),
     (11, -.45, 10.02, -.49, 1.48)],
    [(5, 1.83, 5.64, -.59, 1.19), (6, -.53, 6.31, 1.84, 1.14),
     (6, -1.42, 6.97, -.74, 1.31), (7, 1.83, 7.76, 1.22, 1.33),
     (7, .82, 8.02, -1.64, 1.28), (8, -1.94, 8.42, .88, 1.39),
     (9, .18, 9.43, 1.71, 1.25), (9, -1.03, 9.70, -1.21, 1.31),
     (9, 1.88, 9.85, -.6, 1.20), (10, -.42, 10.81, .39, 1.18),
     (11, .77, 11.69, -.24, 1.05)]
]
BARK = [(0x534239, 0x726057, 0x89766A, 0x938271),
        (0x4C4142, 0xA39987, 0xDDD8C5, 0xEEEAD3)]
LEAVES = [(0x294935, 0x36592F, 0x4C7533, 0x67913C, 0x85AF42, 0xA9C957),
          (0x934120, 0xB5541E, 0xD5761D, 0xE9941C, 0xFFB528, 0xFFD358)]


def radial(yaw):
    return V((cos(yaw), 0, sin(yaw)))


def build(birch, lod):
    bark, leaves = BARK[birch], LEAVES[birch]
    name = 'Brzoza' if birch else 'Buk'
    model = Model(f'{name} • LOD{lod}', (birch * 8, 0, -lod * 10))
    pieces = defaultdict(lambda: ({}, []))
    rng = Random(503 + birch)
    rand = rng.uniform

    def face(label, rgb, *points):
        verts, faces = pieces[label, rgb]
        faces.append([verts.setdefault(tuple(p), len(verts)) for p in points])

    def branch(path, radii, n, label='Konary'):
        # Parallel transport along each bough keeps the ridges continuous.
        u = (path[1] - path[0]).orthogonal().normalized()
        previous = None
        trunk = label == 'Pień'
        for i, (p, r) in enumerate(zip(path, radii)):
            axis = (path[min(len(path)-1, i+1)] - path[max(i-1, 0)]).normalized()
            u = (u - axis * axis.dot(u)).normalized()
            v = axis.cross(u)
            row = []
            for j in range(n):
                turn = tau * j / n + i * .093
                flute = .04 if birch else .12
                rough = 1 + flute * sin(j * 2.7 + .57 * i)
                row.append(p + (cos(turn) * u + sin(turn) * v) * r * rough)
            if previous:
                for j in range(n):
                    t = 1 if j % 4 == 1 else 2 if j % 4 else 3
                    if label == 'Korzenie' or (trunk and i <= 2 and lod == 0):
                        t = 0 if j % 4 == 1 else 1
                    if birch and not trunk and r < .065:
                        t = 0
                    a, b = previous[j-1], previous[j]
                    c, d = row[j], row[j-1]
                    face(label, bark[t], a, b, c, d)
                    if trunk and not lod and i >= 2 and rand(0, 1) < .57:
                        # Offset the scars along the surface normal, following
                        # the flat facets of the trunk to avoid floating chips.
                        normal = (b-a).cross(d-a).normalized() * .004
                        h = rand(.08, .72)
                        width = rand(.37, .98)
                        dh = rand(.017, .085) if birch else rand(.07, .25)
                        def at(x, y):
                            return a.lerp(b, x).lerp(d.lerp(c, x), y) + normal
                        face('Kora', bark[0] if birch else 0x615044,
                             at(.02, h), at(width, h + dh * .34),
                             at(width * .86, h + dh), at(.15, h + dh * .79))
            previous = row

    trunk = BIRCH if birch else BEECH
    path = [V(p[:3]) for p in trunk]
    ids = [range(len(path)), (0, 2, 5, 7, 9, 12), (0, 6, 12)][lod]
    branch([path[i] for i in ids], [trunk[i][-1] for i in ids], (12, 6, 3)[lod], 'Pień')
    if lod == 0:
        scale = .69 if birch else 1
        for i in range(8):
            d = radial(.34 + tau*i/8 + rand(-.18, .18))
            side = d.cross(UP)
            root = d * rand(1.05, 1.65) * scale
            bend = side * rand(-.27, .27)
            points = [d*.21*scale + UP*rand(.66, 1.36)*scale,
                      d*.41*scale + UP*.47, root*.68 + bend + UP*.23,
                      root + bend*.7 + UP*.14, root*1.14 + bend - UP*.29]
            branch(points, [r*scale for r in (.135, .23, .137, .076, .019)], 5, 'Korzenie')
            branch([points[2], points[2] + side*.38 - UP*.22], [.081, .023], 4, 'Korzenie')

    def crown(origin, direction, radius, value):
        # Offset pillows overlap at the joints. Lighter leaves break the
        # contour and flat dark undersides leave negative space underneath.
        side = direction.cross(UP)
        high = .94 if birch else .76
        if lod == 2:
            lobes = [(origin, radius * 1.14)]
        else:
            lobes = [(origin + UP * .21 * radius, radius * .905)]
            for j in range(3):
                turn = tau * j / 3 + .15
                at = origin + radius * (direction * cos(turn) * .63
                                       + side * sin(turn) * .63 - UP * (.09 + .08 * j))
                lobes.append((at, radius * .591))
        for l, (center, size) in enumerate(lobes):
            n = [8, 5, 4][lod]
            level = value - (1 if l else 0)
            top = center + UP * size * high + side * size * .15
            low = center - UP * size * high * .8
            rim = []
            for j in range(n):
                a = tau * j / n + .84 * l
                d = direction * cos(a) + side * sin(a)
                rim.append(center + size * (d * rand(.88, 1.14) + UP * rand(-.26, .19)))
            for j, p in enumerate(rim):
                q = rim[j-1]
                face('Listowie', leaves[level + rng.choice((0, 0, 1))], p, q, top)
                face('Listowie', leaves[level - 1], q, p, low)
                if lod:
                    continue
                d = (p-center).normalized()
                run = d.cross(UP).normalized()
                for sign in (-1, 1):
                    fall = rand(.54, 1.14) if birch else rand(.06, .44)
                    tip = p + size * (run * sign * .15 + d * rand(.08, .31) - UP * fall)
                    start = p.lerp(top, rand(.10, .41))
                    m = start.lerp(tip, .45) + d * size * .14
                    width = run * rand(.09, .22) * size
                    face('Liście brzeżne', leaves[level], start, m-width, tip)
                    face('Liście brzeżne', leaves[level+1], start, tip, m+width)
                    if birch:
                        face('Liście brzeżne', leaves[level+1], m, m+width,
                             tip + width * 1.42 - UP * .19)
                    else:
                        face('Liście brzeżne', leaves[level+1], m, m+width,
                             m + d * .21 + UP * .19)
            if lod == 0 and l:
                branch([origin - UP * .38, center], [.036, .01], 3, 'Gałązki')

    for i, (k, x, y, z, size) in enumerate(BOUGHS[birch]):
        p = path[k]
        tip = V((x, y, z))
        direction = V((x-p.x, 0, z-p.z)).normalized()
        side = direction.cross(UP) * (1 if i % 2 else -1)
        knee = p.lerp(tip, .34) + side * .29 + UP * (.28 if birch else -.23)
        joint = p.lerp(tip, .66) + side * .23 - UP * .47
        r = trunk[k][3] * (.59 if birch else .69)
        if lod == 0:
            branch([p, knee, joint, tip - UP*.38], [r, r*.76, r*.48, .029], 5)
            fork = joint - .49 * side + UP * .62
            branch([knee, fork, tip - .65 * side], [r*.49, r*.24, .01], 3)
            # Kinked, leafless spur below the canopy.
            off = knee + side*.53 + direction*.23 + UP*.15
            branch([knee, off, off + side*.26 + UP*.37], [.049, .021, .005], 3)
        elif lod == 1:
            branch([p, joint, tip], [r, r*.57, .023], 3)
        elif i < 4:
            branch([p, tip], [r, .047], 3)
        crown(tip, direction, size, 3 if i < 5 else 4)
    def silhouette(p):
        # Keep the trunk broad for the flared roots, taper above the first fork.
        x, y, z = p
        scale = 1 - (.1 if birch else .21) * min(1, max(0, (y-1.6) / 1.65))
        return x * scale, y, z * scale

    for (label, rgb), (verts, faces) in pieces.items():
        model.part(label, [silhouette(p) for p in verts], faces, rgb)
    return model


trees = {f'{name}{lod}': build(i, lod) for lod in range(3)
         for i, name in enumerate(('beech', 'birch'))}
save('Lisciaste', trees, (4, 5, 0), 20)
