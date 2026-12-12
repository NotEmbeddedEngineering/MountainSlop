import * as T from 'three'
import {
  random,
  noise,
  ss,
  hyp,
  clamp,
  height,
  ground,
  trail,
  clearing,
  water,
  slope,
  riverX,
  riverW,
  solid,
} from './terrain.js'
import { scene, camera, geometry, basic, leaf, grass } from './view.js'
const V = T.Vector3,
  tau = Math.PI * 2
const cube = new T.BoxGeometry(),
  ico = new T.DodecahedronGeometry(1, 0),
  gem = new T.IcosahedronGeometry(1, 0),
  palo = new T.CylinderGeometry(1, 1, 1, 8)
export class Batch {
  p = []
  c = []
  ind = []
  tri(a, b, c, col, f = 1) {
    let k = this.p.length / 3,
      colour = new T.Color(col).multiplyScalar(f)
    this.p.push(...a, ...b, ...c)
    for (let i = 0; i < 3; i++) this.c.push(colour.r, colour.g, colour.b)
    this.ind.push(k, k + 1, k + 2)
  }
  shape(g, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
    let start = this.p.length / 3,
      t = new T.Matrix4(),
      v = new V(),
      c = new T.Color(col)
    let q = rx?.isQuaternion ? rx : new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    t.compose(new V(x, y, z), q, new V(w, h, d))
    let p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(t)
      this.p.push(v.x, v.y, v.z)
      this.c.push(c.r, c.g, c.b)
      if (!g.index) this.ind.push(i + start)
    }
    if (g.index) for (let k of g.index.array) this.ind.push(k + start)
  }
  box(...args) {
    this.shape(cube, ...args)
  }
  rock(...args) {
    this.shape(ico, ...args)
  }
  gem(...args) {
    this.shape(gem, ...args)
  }
  beam(a, b, w, col, d = w, round = false) {
    let v = new V(...a),
      end = new V(...b),
      dir = end.clone().sub(v),
      l = dir.length()
    v.lerp(end, 0.5)
    let q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), dir.normalize())
    this.shape(round ? palo : cube, v.x, v.y, v.z, w, l, d, col, q)
  }
  geo() {
    return geometry(this.p, this.c, this.ind)
  }
  mesh(material = basic, parent = scene) {
    let m = new T.Mesh(this.geo(), material)
    parent.add(m)
    return m
  }
}
const rng = random(11556)
const tint = (c, f) => new T.Color(c).multiplyScalar(f)
function fir(kind, far) {
  const b = new Batch(),
    r = random(33 + kind),
    h = [12.3, 9.3, 10.8, 11.4][kind],
    w = [2.09, 2.1, 1.66, 1.94][kind]
  let trunk = 0x5d3925,
    green = [0x235342, 0x296047, 0x2a5445, 0xd78f27][kind],
    light = [0x609052, 0x75a84e, 0x5b8252, 0xfacb52][kind]
  let n = far ? 4 : 9
  if (!far) b.shape(new T.CylinderGeometry(0.065, 0.24, h, 8), 0, h * 0.45, 0, 1, 1, 1, trunk)
  else b.box(0, 1, 0, 0.26, 3.8, 0.26, trunk)
  for (let j = 0; j < n; j++) {
    const t = j / n,
      m = far ? 6 : 11,
      base = h * (0.12 + t * 0.86),
      tip = j == n - 1 ? h : base + h * (far ? 0.36 : 0.207) * (1 - 0.47 * t)
    let R = w * (1.125 - t) * (0.87 + r() * 0.24)
    let c = new T.Color(green).lerp(new T.Color(light), t * 0.72)
    let ring = []
    for (let i = 0; i < m; i++) {
      let a = tau * (i / m + j * 0.048),
        v = R * (r() * 0.36 + 0.71)
      ring.push([v * Math.cos(a), base - (far ? 0.14 : r() * 0.6) * R * 0.58, v * Math.sin(a)])
    }
    for (let i = 0; i < m; i++) {
      const a = ring[i],
        d = ring[(i + 1) % m],
        top = [0, tip, 0]
      if (far) b.tri(top, a, d, c, 0.82 + r() * 0.31)
      else {
        let mid = [(a[0] + d[0]) * 0.28, base + R * 0.215, (a[2] + d[2]) * 0.28]
        let tip2 = [a[0] * 1.18, a[1] + 0.09, a[2] * 1.18],
          m2 = [d[0] * 0.78, d[1] + 0.31, d[2] * 0.78]
        let shade = 0.64 + r() * 0.57
        b.tri(top, tip2, mid, c, shade)
        b.tri(mid, tip2, m2, c, shade * 1.11)
        b.tri(mid, m2, top, c, shade * 0.86)
        b.tri([0, base + 0.14, 0], a, d, c, 0.55)
        if (i % 2 == 0) {
          b.tri(
            [a[0] * 0.17, base + 0.47, a[2] * 0.17],
            [a[0] * 1.24, base - 0.68 * R * 0.4, a[2] * 1.24],
            [d[0] * 0.52, base - 0.13, d[2] * 0.52],
            c,
            1.1
          )
        }
      }
    }
  }
  return b.geo()
}
let forest = [],
  near = [],
  far = [],
  details = [],
  prevX = 998,
  prevZ = 998
function inst(g, n, m) {
  let o = new T.InstancedMesh(g, m, n)
  o.count = 0
  o.frustumCulled = false
  scene.add(o)
  return o
}
function plant(x, z, s, k, rx = 0) {
  let y = height(x, z)
  if (clearing(x, z)) {
    rng()
    rng()
    rng()
    rng()
    return
  }
  if (z > 43 && z < 110 && Math.abs(x - (29 + 0.49 * (110 - z))) < 2.8 + 0.146 * (110 - z)) return
  let obj = new T.Object3D()
  obj.position.set(x, y - 0.22 * s, z)
  obj.scale.set(s * (0.85 + rng() * 0.28), s, s)
  obj.rotation.set(rx, rng() * tau, (rng() - 0.5) * 0.084)
  obj.updateMatrix()
  let f = 0.67 + rng() * 0.54
  forest.push({ x, z, mat: obj.matrix, kind: k, col: new T.Color(f, f, 0.98 * f) })
  if (s > 0.49) solid(x, z, s * 0.2)
}
export function outdoors() {
  for (let i = 0; i < 29500; i++) {
    let x = rng() * 866 - 433,
      z = rng() * 864 - 526
    let y = height(x, z),
      g = trail(x, z),
      v = noise(x * 0.019, z * 0.019) + 0.44 * noise(x * 0.067, z * 0.067)
    if (
      g < 2.6 ||
      y > 107 + 17 * v ||
      water(x, z) > y - 0.79 ||
      slope(x, z) > 1.05 ||
      v < -0.35 + rng() * 0.47
    )
      continue
    if (
      hyp(x - 62, z - 42) < 15 ||
      hyp(x - 70, z - 290) < 11 ||
      hyp(x - 3, z - 99) < 15 ||
      hyp(x - 23, z - 104) < 13 ||
      hyp(x + 21, z + 94) < 14
    )
      continue
    if (z > 69 && z < 105 && x > -2 && x < 54) continue
    let k = rng() < 0.084 ? 3 : Math.floor(rng() * 3)
    plant(x, z, (0.48 + rng() * 0.96) * (0.4 + 0.6 * ss(123, 85, y)), k)
  }
  for (let [x, z, s, k] of [
    [11, 97, 1.52, 0],
    [12, 94, 1.02, 1],
    [9, 96, 0.68, 3],
    [16.4, 94.6, 0.6, 2],
    [13, 89, 1.32, 2],
    [10, 87, 0.66, 1],
    [39.9, 100, 1.37, 2],
    [42, 97, 0.85, 1],
    [41, 98, 0.74, 3],
    [42, 87, 0.69, 3],
    [40, 89, 1.12, 1],
    [42, 81, 0.98, 0],
    [48, 61, 1.07, 0],
    [51, 57, 0.67, 3],
    [51, 45, 1.1, 0],
    [74, 47, 1.35, 0],
    [75, 46, 0.71, 2],
    [51, 34, 0.86, 0],
    [70, 32, 1.3, 2],
    [59, 29, 1.53, 1],
    [53, 25, 1.2, 3],
    [-32, -84, 1, 0],
    [-36, -87, 0.75, 1],
  ]) {
    if (height(x, z) > water(x, z)) plant(x, z, s, k)
  }
  for (let k = 0; k < 4; k++) {
    near.push(inst(fir(k, false), 1350, leaf))
    far.push(inst(fir(k, true), 5200, leaf))
  }
  for (let i = 0; i < 12; i++) {
    let b = new Batch()
    for (let j = 0; j < 870; j++) {
      let x = rng() * 784 - 392,
        z = rng() * 775 - 490
      let y = height(x, z),
        r = 0.35 + Math.pow(rng(), 2) * (y > 85 ? 3.9 : 2.1)
      if (
        clearing(x, z) ||
        y < water(x, z) - 0.63 ||
        trail(x, z) < r + 1.6 ||
        hyp(x - 62, z - 42) < 14 ||
        hyp(x - 70, z - 290) < 10 ||
        hypotStart(x, z) < 10 ||
        (Math.abs(x - 3) < 12 && Math.abs(z - 99) < 3.8)
      )
        continue
      if (y > 98 || slope(x, z) > 0.58 || rng() < 0.22) {
        let h = r * (rng() * 0.7 + 0.46)
        b.gem(
          x,
          y - 0.14 * r,
          z,
          r,
          h,
          r * 0.91,
          tint(y > 152 && rng() < 0.66 ? 0xd4e1e7 : 0x887f71, 0.63 + rng() * 0.52),
          rng() * 0.6,
          rng() * 3,
          rng() * 0.7
        )
        if (r > 0.83) solid(x, z, 0.63 * r)
      } else {
        for (let k = -1; k <= 1; k++)
          b.gem(
            x + k * r * 0.45,
            y,
            z + rng() * 0.55,
            r * 0.57,
            r * (0.42 + 0.4 * rng()),
            r * 0.7,
            tint(rng() < 0.09 ? 0xb95c28 : 0x50803d, 0.63 + rng() * 0.64),
            0.25,
            k,
            1
          )
      }
    }
    b.mesh()
  }
  // Damp stones and gravel by the stream
  let b = new Batch()
  for (let i = 0; i < 2000; i++) {
    let z = 75 + 282 * rng(),
      x = riverX(z) + (rng() < 0.5 ? 1 : -1) * (riverW(z) + rng() * 3 - 1.6),
      r = 0.07 + 0.65 * rng() ** 4
    b.gem(
      x,
      height(x, z),
      z,
      r,
      r * 0.75,
      r * 0.87,
      tint(0x736855, 0.73 + rng() * 0.6),
      rng(),
      rng(),
      rng()
    )
  }
  b.mesh()
  for (let i = 0; i < 6; i++)
    details.push(inst(tuft(i), i === 0 ? 16000 : 4100, i === 5 ? basic : grass))
}
const deckZone = (x, z) =>
  (Math.abs(x - 185) < 1.87 && z >= 178.5 && z < 191.6) ||
  (Math.abs(x + 180) < 1.62 && z > 179.6 && z < 201.55)
const hypotStart = (x, z) => hyp(x - 22, z - 100)
function tuft(k) {
  let b = new Batch()
  if (k === 5) b.gem(0, 0.01, 0, 0.182, 0.098, 0.145, 0xa59884, 0.3, 0.06, 1)
  else
    for (let j = 0; j < (k === 0 ? 11 : k === 1 ? 8 : 4); j++) {
      let a = rng() * tau,
        v = Math.sin(a),
        w = Math.cos(a),
        x = v * rng() * 0.36,
        z = w * rng() * 0.36,
        h = 0.13 + rng() * (k === 0 ? 0.37 : 0.64)
      let y = k > 1 ? h * 0.78 : h,
        col = tint(k > 1 ? 0x628239 : k === 1 ? 0xe1b345 : 0x92ad43, 0.69 + rng() * 0.52)
      b.tri(
        [x - 0.043 * w, -0.08, z + 0.043 * v],
        [x + 0.043 * w, -0.08, z - 0.043 * v],
        [x + v * 0.16, h, z + w * 0.16],
        col
      )
      if (k === 1)
        b.tri(
          [x + v * 0.16, h, z + w * 0.16],
          [x + v * 0.13 - 0.03, h - 0.09, z + w * 0.13],
          [x + v * 0.24, h + 0.145, z + w * 0.24],
          0xfed378
        )
      if (k > 1) {
        x += v * 0.16
        z += w * 0.16
        let pet = [0, 0, 0xfdb91c, 0xfff9d5, 0x8e78ff][k]
        if (k === 4) {
          b.gem(x, h, z, 0.064, 0.148, 0.061, pet, 0.15, 0, -0.17)
          b.gem(x + 0.024, h + 0.13, z, 0.041, 0.09, 0.041, 0xc0adff, 0.15, 0, -0.17)
        } else {
          for (let p = 0; p < 5; p++) {
            let a = (tau * p) / 5,
              A = (tau * (p + 0.89)) / 5,
              r = 0.083
            b.tri(
              [x, h - 0.02, z],
              [x + r * Math.cos(a), h + 0.037, z + r * Math.sin(a)],
              [x + r * Math.cos(A), h + 0.027, z + r * Math.sin(A)],
              pet,
              1.24
            )
          }
          b.gem(x, h + 0.011, z, 0.036, 0.028, 0.036, 0xe89a15)
        }
      }
    }
  return b.geo()
}
export function updateForest(q, force = false) {
  let { x, z } = camera.position
  if (!force && hyp(x - prevX, z - prevZ) < 9) return false
  prevX = x
  prevZ = z
  for (let o of [...near, ...far, ...details]) o.count = 0
  for (let a of forest) {
    let d = hyp(x - a.x, z - a.z)
    if (d > (q === 0 ? 320 : 535)) continue
    let o = (d < [73, 121, 165][q] ? near : far)[a.kind]
    if (o.count < o.instanceMatrix.count) {
      o.setMatrixAt(o.count, a.mat)
      o.setColorAt(o.count++, a.col)
    }
  }
  let obj = new T.Object3D(),
    c = new T.Color()
  const r = [36, 53, 64][q]
  for (let i = Math.floor(x) - r; i < x + r; i++)
    for (let j = Math.floor(z) - r; j < z + r; j++) {
      let d = hyp(i - x, j - z)
      if (d > r) continue
      let rand = random((Math.imul(i, 919857) ^ Math.imul(j, 1210301)) >>> 0)
      for (let k = 0; k < (d < r * 0.54 ? 4 : d < r * 0.84 ? 2 : 1); k++) {
        let u = i + rand(),
          v = j + rand(),
          h = height(u, v),
          path = trail(u, v),
          f = noise(u * 0.16, v * 0.16)
        if (
          deckZone(u, v) ||
          h < water(u, v) - 0.025 ||
          h > 151 ||
          hyp(u - 62, v - 42) < 8.6 ||
          slope(u, v, 1.2) > 1.49
        )
          continue
        let kind = 0
        if (path < 1.46 || h > 96 || rand() < 0.064) {
          if (rand() < (path < 1.46 ? 0.62 : 0.83)) continue
          kind = 5
        } else if (rand() < 0.104 + f * 0.115)
          kind =
            2 +
            Math.floor(clamp((noise(u * 0.28 + 11, v * 0.28) + 1.08 + rand() * 0.36) * 1.23, 0, 2.99))
        else if (rand() < 0.17 + f * 0.27) kind = 1
        let o = details[kind]
        if (o.count >= o.instanceMatrix.count) continue
        let s = (rand() * 0.86 + 0.45) * (kind == 5 && path < 1.46 ? 0.49 : 1) * (0.78 + f * 0.39)
        obj.position.set(u, h, v)
        obj.rotation.y = rand() * tau
        obj.scale.setScalar(s)
        obj.updateMatrix()
        let b = 0.76 + rand() * 0.48
        c.setRGB(b, b, b)
        o.setMatrixAt(o.count, obj.matrix)
        o.setColorAt(o.count++, c)
      }
    }
  for (let o of [...near, ...far, ...details]) {
    o.instanceMatrix.needsUpdate = true
    if (o.instanceColor) o.instanceColor.needsUpdate = true
  }
  return true
}
