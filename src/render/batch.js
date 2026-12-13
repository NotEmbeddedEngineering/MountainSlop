import * as T from 'three'
import { scene, basic, geometry } from './view.js'
import { smoothStoneNormals } from './surfaces.js'
const V = T.Vector3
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
    if (material.defines?.ROCK) smoothStoneNormals(m.geometry)
    parent.add(m)
    return m
  }
}
