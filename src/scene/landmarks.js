import { camp, hearth } from './camp.js'
import { sign } from './signs.js'
import * as T from 'three'
import {
  random,
  height,
  ground,
  solid,
  chains,
  east,
  west,
  southern,
  peak,
  hyp,
} from '../world/terrain.js'
import { scene, glow, U, geometry, mat } from '../render/view.js'
import { sideTrips, boatMotion } from './backcountry.js'
import { Batch } from '../render/batch.js'
import { readMesh } from '../render/mesh.js'
const rng = random(476),
  oak = 0x87512c,
  dark = 0x39271f,
  iron = 0x3e4543
const A = new Batch(),
  B = new Batch()

function architecture(assets) {
  const timber = mat()
  // The Blender meshes use a warm palette for timber and reserve amber for luminaires.
  timber.fragmentShader = timber.fragmentShader.replace(
    'vec3 finalColor=mist(c,P);',
    `
    float nearby=1.-smoothstep(12.,51.,distance(eye,P));
    if(C.r>.995 && C.g>.735 && C.b<.4){
      c=max(c,C*(1.+dusk*.25));
    }else if(C.r>C.b+.094 && C.g>C.b && nearby>.002){
      vec2 grain=abs(n.y)>.76?P.xz:vec2(P.x+P.z,P.y);
      if(P.y<4.2)grain=grain.yx;
      float burl=noise2(grain*vec2(1.7,3.8));
      float streak=noise2(grain*vec2(2.4,71.)+burl*2.7);
      float stain=noise2(grain*vec2(.34,3.6));
      c*=1.+nearby*(.29*(streak-.5)+.28*(stain-.5)+.09*(burl-.5));
    }
    vec3 finalColor=mist(c,P);
  `
  )
  for (const [bytes, x, y, z] of [
    [assets.lodge, 62, 0, 42],
    [assets.bridge, 3, 3.55, 99],
    [assets.upper, -25, 43.76, -129.3],
  ]) {
    const geometry = readMesh(bytes)
    geometry.computeVertexNormals()
    const item = new T.Mesh(geometry, timber)
    item.position.set(x, y, z)
    scene.add(item)
  }
}
function lodge() {
  for (const s of [-1, 1]) {
    solid(62 + s * 6.86, 42, 0.22, 4.49, true)
    solid(62 + 4 * s, 46, 3, 0.18, true)
    solid(62 + s * 4, 42, 1.51, 2, true)
    solid(62 + s * 4.94, 38.56, 1.16, 0.33, true)
    solid(62 + s * 2.33, 38.98, 0.52, 0.49, true)
    solid(62 + s * 4.62, 48.85, 2.66, 0.08, true)
  }
  solid(62, 38, 7.1, 0.24, true)
  solid(62, 38.86, 1.5, 0.87, true)
  sign('POD  LIMBĄ', 62, 7.32, 49.435, 3.98, 0.65)
  sign('1877 m n.p.m.', 62, 6.96, 39.205, 1.69, 0.39)
  hearth()
}
function bridge() {
  for (const s of [-1, 1]) {
    const v = s * 1.27
    for (let i = 0; i <= 6; i++) {
      const u = -7.8 + i * 2.6
      solid(-25 + u * 0.908 + v * 0.419, -129.3 - u * 0.419 + v * 0.908, 0.109)
    }
    solid(3, 99 + s * 1.68, 10.06, 0.092, true, 1.65)
  }
}
function marks() {
  for (let path of [east, west, southern])
    for (let j = 1; j < path.length - 1; j++) {
      let [x, z] = path[j]
      if (hyp(x - 62, z - 42) < 14 || hyp(x - 3, z - 99) < 15) continue
      let ang = Math.atan2(path[j - 1][0] - x, path[j - 1][1] - z)
      x += 2.05 * Math.cos(ang)
      z -= 2.05 * Math.sin(ang)
      let y = ground(x, z)
      let tall = y > 100 ? 2.36 : 1.55
      A.box(x, y + tall * 0.5 - 0.25, z, 0.18, tall + 0.54, 0.18, oak, 0, ang)
      A.box(x, y + tall - 0.3, z, 0.21, 0.39, 0.21, 0xfffcdd, 0, ang)
      B.box(
        x,
        y + tall - 0.3,
        z,
        0.218,
        0.14,
        0.218,
        path === west ? 0x2a88c6 : path === southern ? 0xdfbe21 : 0xe32b20,
        0,
        ang
      )
      if (y > 90)
        for (let k = 0; k < 4; k++)
          A.rock(x - 0.4, y + k * 0.21, z, 0.51 - k * 0.082, 0.22, 0.33, 0x938a7c, rng(), rng(), rng())
    }
  for (let [x, z, txt, a] of [
    [17.1, 102.8, 'SCHRONISKO  →', -0.26],
    [-11, 97, '←  SIKLAWA', 1.23],
    [75, 37, 'WIELKA TURNIA  ↑', -0.45],
    [60, -146, 'WIELKA TURNIA  →', 0],
    [78, -245, 'SZCZYT  ↑', 0.15],
    [24, 131, 'BIWAK  ↑', 3.13],
  ]) {
    let y = ground(x, z)
    // Place the complete board in front of the rotated post, then the lettering
    // in front of its timber backing. This keeps the centre clear at every angle.
    A.box(x, y + 0.99, z, 0.2, 2.69, 0.2, oak, 0, a)
    const board = (label, h) => {
      const dx = Math.sin(a),
        dz = Math.cos(a)
      A.box(x + 0.17 * dx, y + h, z + 0.17 * dz, 2.44, 0.49, 0.15, dark, 0, a)
      sign(label, x + 0.254 * dx, y + h, z + 0.254 * dz, 2.38, 0.444, a, true)
    }
    board(txt, 1.98)
    if (x === 17.1) board('←  SIKLAWA', 1.43)
    solid(x, z, 0.13)
  }
  let [x, z] = peak,
    y = 276
  for (let i = 0; i < 5; i++)
    A.rock(x, y + 0.28 * i, z, 1.06 - i * 0.149, 0.44, 0.98 - i * 0.138, 0x857867, 0.07, i * 0.68, 0.03)
  A.box(x, y + 2.39, z, 0.13, 5.21, 0.13, iron)
  A.box(x, y + 1.9, z + 0.14, 2.81, 0.94, 0.16, oak)
  sign('WIELKA TURNIA', x, y + 2.1, z + 0.23, 2.75, 0.45)
  sign('2148 m n.p.m.', x, y + 1.67, z + 0.23, 2.03, 0.36)
  solid(45, -375, 0.86)
  let pp = [],
    col = [],
    ii = []
  for (let i = 0; i < 20; i++) {
    let t = i / 19
    pp.push(45 + 2.22 * t, 280.93 - t * 0.16, -375, 45 + 2.22 * t, 279.9 + t * 0.87, -375)
    col.push(0.98, 0.19, 0.03, 1, 0.62, 0.05)
    let k = i * 2
    if (i) ii.push(k - 2, k - 1, k, k, k - 1, k + 1)
  }
  let m = glow.clone()
  m.uniforms = U
  m.vertexShader = m.vertexShader.replace(
    'NS=normal;',
    'NS=normal;P.z+=sin(time*5.-3.*P.x)*(P.x-45.)*.17;'
  )
  let f = new T.Mesh(geometry(pp, col, ii), m)
  scene.add(f)
}
function safety() {
  const loop = new T.TorusGeometry(0.045, 0.0135, 4, 8)
  let vertex = new T.Vector3(),
    yAxis = new T.Vector3(0, 1, 0)
  for (let chain of chains) {
    const chainMetal = new Batch()
    let prev = null
    for (let [x, z] of chain) {
      let y = height(x, z),
        pt = new T.Vector3(x, y + 1.01, z)
      chainMetal.beam([x, y - 0.35, z], [x, y + 1.1, z], 0.05, 0x41434a, 0.05, true)
      chainMetal.rock(x, y + 1.07, z, 0.087, 0.067, 0.087, 0xc0c9d0)
      chainMetal.box(x, y + 0.885, z, 0.116, 0.156, 0.116, 0xff6820)
      if (prev) {
        let d = pt.distanceTo(prev),
          count = Math.ceil(d / 0.156)
        for (let i = 0; i < count; i++) {
          let f = (i + 0.5) / count
          vertex.copy(prev).lerp(pt, f)
          vertex.y -= 0.14 * Math.sin(Math.PI * f)
          let delta = pt.clone().sub(prev)
          delta.y -= 0.44 * Math.cos(Math.PI * f)
          let q = new T.Quaternion().setFromUnitVectors(yAxis, delta.normalize())
          q.multiply(new T.Quaternion().setFromAxisAngle(yAxis, i % 2 ? 0.34 : 1.91))
          chainMetal.shape(
            loop,
            vertex.x,
            vertex.y,
            vertex.z,
            1,
            2.24,
            1.08,
            i % 2 ? 0xb8c3cb : 0x8c999e,
            q
          )
        }
      }
      prev = pt
    }
    chainMetal.mesh()
  }
}
export function landmarks(assets) {
  if (assets) architecture(assets)
  safety()
  sideTrips()
  lodge()
  bridge()
  marks()
  camp(assets?.camp)
  A.mesh()
  B.mesh(glow)
}
export function animateHut(t) {
  boatMotion(t)
}
