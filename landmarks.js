import * as T from 'three'
import { random, height, ground, solid, chains, east, west, southern, peak, hyp, ss } from './terrain.js'
import { scene, basic, glow, U, geometry } from './view.js'
import { sideTrips, boatMotion } from './backcountry.js'
import { Batch } from './nature.js'
const rng = random(476),
  pi = Math.PI,
  oak = 0x87512c,
  wood = 0xb47b43,
  bark = 0x553320,
  dark = 0x39271f,
  pale = 0xe6bc7e,
  brick = 0xb43b21,
  iron = 0x3e4543,
  moss = 0x556632
const A = new Batch(),
  B = new Batch(),
  steam = [],
  fire = []
function timber() {
  return new T.Color(wood).multiplyScalar(0.64 + 0.46 * rng())
}
export function sign(text, x, y, z, w, h, ang = 0, light = false) {
  let canvas = document.createElement('canvas'),
    ct = canvas.getContext('2d')
  canvas.width = 1024
  canvas.height = (1024 * h) / w
  ct.fillStyle = light ? '#e1ac58' : '#422a1b'
  ct.fillRect(0, 0, 1024, canvas.height)
  ct.strokeStyle = ct.fillStyle = light ? '#322619' : '#f3d9a8'
  ct.lineWidth = 4
  ct.strokeRect(12, 12, 1000, canvas.height - 24)
  ct.font = 'bold ' + Math.min(canvas.height * 0.63, 1550 / text.length) + 'px Arial'
  ct.textAlign = 'center'
  ct.textBaseline = 'middle'
  ct.fillText(text, 512, canvas.height * 0.53, 932)
  let map = new T.CanvasTexture(canvas)
  map.anisotropy = 4
  let m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
  m.position.set(x, y, z)
  m.rotation.y = ang
  scene.add(m)
}
function furnishings() {
  // Stacked birch logs, a hearth, enamel mugs and two shaded reading lamps
  for (let side of [-1, 1]) {
    let x = 62 + side * 2.35
    for (let row = 0; row < 5; row++) {
      for (let j = 0; j < 4 - Math.floor(row * 0.55); j++) {
        let u = x + 0.19 * (j - 1.47 + row * 0.21),
          y = 5.04 + 0.164 * row,
          z = 39.42 + 0.049 * Math.sin(16 * j + row)
        A.beam([u, y, z - 0.8], [u, y, z], 0.104, oak, 0.102, true)
        A.beam([u, y, z], [u, y, z + 0.03], 0.082, pale, 0.082, true)
      }
    }
    for (let i = 0; i < 5; i++) {
      let x = 62 + side * (1.17 + 0.051 * (i % 2)),
        y = 5.093 + 0.29 * i
      A.box(x, y, 39.075, 0.455, 0.266, 0.29, new T.Color(0x88796b).multiplyScalar(1 - 0.095 * (i % 3)))
    }
    for (let j = 0; j < 3; j++) {
      let z = 39.1 + 2.9 * j
      A.box(62 + side * 4.32, 7.56, z, 4.87, 0.29, 0.221, bark)
      A.box(62 + side * 6.48, 6.35, z, 0.21, 2.77, 0.212, oak)
    }
    let u = 62 + side * 3.96
    A.beam([u, 7.62, 42], [u, 7.12, 42], 0.03, iron)
    A.shape(new T.CylinderGeometry(0.13, 0.41, 0.26, 12), u, 7.06, 42, 1, 1, 1, 0x59644b)
    B.rock(u, 6.91, 42, 0.152, 0.162, 0.151, 0xffdb8b)
    for (let j = 0; j < 2; j++) {
      let x = u + side * (j === 0 ? 0.37 : -0.46),
        z = 42.79 - j * 1.65
      A.beam([x, 5.793, z], [x, 6.009, z], 0.121, j === 0 ? 0xc02219 : 0x357476, 0.121, true)
      A.beam([x, 6.011, z], [x, 6.024, z], 0.126, creamWood, 0.125, true)
      A.beam([x, 6.023, z], [x, 6.028, z], 0.104, dark, 0.104, true)
      A.shape(new T.TorusGeometry(0.064, 0.014, 5, 11), x + 0.131, 5.92, z, 1, 1.08, 1, creamWood)
    }
    for (let j = 0; j < 3; j++)
      A.box(
        u - 0.29,
        5.85 + j * 0.071,
        41.96,
        0.37,
        0.065,
        0.51,
        j === 1 ? 0x204749 : 0x984338,
        0,
        0.24 + j * 0.16
      )
    let a = 62 + side * 1.08
    A.beam([a, 6.525, 39.08], [a, 6.78, 39.08], 0.059, 0xe99d43, 0.056, true)
    B.gem(a, 6.84, 39.08, 0.041, 0.09, 0.04, 0xffcc48, 0.13, 0.04, 0.16)
  }
  A.box(62, 5.04, 39.28, 2.52, 0.19, 0.98, 0x65574a)
  for (let j = 0; j < 4; j++)
    A.box(62, 5.177 + j * 0.045, 39.34, 1.04, 0.126, 0.118, 0x512a16, 0, 0.6 * j - 0.88)
  A.box(62, 7.58, 42.22, 4.31, 0.246, 8.13, bark)
  for (let i = 0; i < 4; i++) A.box(62, 7.51, 39.8 + 1.79 * i, 4.79, 0.179, 0.19, oak)
  A.box(62, 4.955, 43, 3.98, 0.024, 5.14, 0x973b28)
  for (let s of [-1, 1]) {
    A.box(62 + s * 1.76, 4.973, 43, 0.097, 0.012, 4.81, creamWood)
    A.box(62, 4.973, 43 + 2.34 * s, 3.54, 0.013, 0.081, creamWood)
    for (let i = 0; i < 12; i++) {
      A.box(62 + s * 1.54, 4.974, 40.92 + i * 0.38, 0.16, 0.012, 0.16, 0xf7a843, 0, 0.785)
    }
  }
  for (let j = 0; j < 3; j++) {
    A.box(62, 4.978, 41.66 + 1.33 * j, 0.915, 0.012, 0.915, 0xffaf55, 0, 0.785)
    A.box(62, 4.985, 41.66 + 1.33 * j, 0.73, 0.01, 0.73, 0x29443c, 0, 0.785)
    A.box(62, 4.993, 41.66 + 1.33 * j, 0.408, 0.01, 0.408, creamWood, 0, 0.785)
  }
}
const creamWood = 0xffdb98
function lodge() {
  furnishings()
  // A walk-in, two-storey timber hut with a south-facing veranda.
  A.box(62, 4.49, 43.3, 15.6, 0.76, 12.0, 0x645644)
  for (let i = 0; i < 45; i++) A.box(62, 4.9, 37.44 + i * 0.266, 15.62, 0.08, 0.253, timber())
  for (let i = 0; i < 3; i++) A.box(62, 4.45 + i * 0.16, 50.1 - i * 0.32, 3.8, 0.24, 0.41, wood)
  for (let i = 0; i < 60; i++)
    A.rock(54.4 + i * 0.259, 4.49, 49.19, 0.25, 0.35, 0.21, 0x807467, rng(), 0, rng())
  for (let j = 0; j < 20; j++) {
    let y = 5.07 + j * 0.254,
      c = timber(),
      ext = 0.13 * (j % 2)
    A.box(62, y, 37.96, 14.4 + ext, 0.244, 0.33, c)
    for (let f of [-1, 1]) {
      A.box(62 + f * 6.86, y, 42, 0.35, 0.242, 8.94 + ext, c)
      if (j < 10) A.box(62 + f * 3.94, y, 46, 5.86 + ext, 0.245, 0.31, c)
      else A.box(62, y, 46, 14.32, 0.245, 0.31, c)
    }
  }
  for (let s of [-1, 1]) {
    // Gable walls, barge boards and corrugated metal roof
    let x = 62 + s * 6.88
    A.tri([x, 10, 37.8], [x, 10, 46.2], [x, 13.43, 42], oak)
    A.box(62, 11.38, 42 + s * 2.52, 16.9, 0.37, 6.52, 0x9c2c1c, s * 0.68)
    A.box(62, 9.33, 42 + s * 5.05, 17, 0.32, 0.24, dark)
    for (let i = 0; i < 35; i++)
      A.box(53.61 + i * 0.493, 11.606, 42 + s * 2.52, 0.053, 0.085, 6.54, 0xe06a36, s * 0.68)
    for (let d of [-1, 1]) {
      A.beam([62 + d * 8.46, 13.48, 42], [62 + d * 8.46, 9.32, 42 + s * 5.13], 0.22, pale)
      A.beam([62 + d * 8.46, 13.12, 42], [62 + d * 8.46, 8.96, 42 + s * 5.13], 0.2, bark)
    }
    solid(x, 42, 0.22, 4.49, true)
    solid(62 + 4 * s, 46, 3, 0.18, true)
    A.box(62 + s * 1.04, 6.15, 46, 0.2, 2.52, 0.45, dark)
  }
  solid(62, 38, 7.1, 0.24, true)
  A.box(62, 13.54, 42, 17, 0.19, 0.28, brick)
  A.box(62, 7.93, 42.01, 13.61, 0.3, 7.84, bark)
  A.box(62, 7.8, 47.41, 16.4, 0.22, 3.74, 0x93321b, 0.14)
  A.box(62, 7.49, 49.16, 16.4, 0.19, 0.22, bark)
  A.box(66.2, 12.1, 41.1, 1.16, 5.75, 1.11, 0x746258)
  for (let j = 0; j < 11; j++) A.box(66.2, 12.66 + j * 0.22, 41.1, 1.22, 0.065, 1.19, 0xa18b72)
  A.box(66.2, 15.08, 41.1, 1.49, 0.28, 1.43, 0x443832)
  for (let s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      let x = 62 + s * (2.08 + j * 2.57)
      A.box(x, 6.22, 48.84, 0.22, 2.76, 0.22, bark)
      A.beam([x, 6.8, 48.84], [x - s * 0.74, 7.44, 48.84], 0.14, wood)
      solid(x, 48.84, 0.14)
    }
    A.box(62 + s * 4.64, 5.86, 48.86, 5.34, 0.16, 0.17, wood)
    for (let i = 0; i < 14; i++)
      A.box(62 + s * (2.19 + i * 0.382), 5.41, 48.85, 0.093, 0.88, 0.093, bark)
    solid(62 + s * 4.62, 48.85, 2.66, 0.08, true)
    for (let floor of [0, 1])
      for (let j of [0, 1]) {
        let x = 62 + s * (2.35 + j * 2.82),
          y = 6.4 + 2.55 * floor
        A.box(x, y, 46.18, 1.92, 1.65, 0.2, dark)
        B.box(x, y, 46.3, 1.49, 1.25, 0.04, 0xffb94e)
        A.box(x, y, 46.35, 1.66, 0.092, 0.1, oak)
        for (let f of [-1, 1]) {
          A.box(x + f * 0.245, y, 46.35, 0.067, 1.33, 0.1, oak)
          A.box(x + f * 1.11, y, 46.21, 0.39, 1.5, 0.14, moss)
        }
        A.box(x, y - 0.8, 46.29, 1.84, 0.13, 0.42, wood)
      }
    for (let i of [40.3, 43.32]) {
      let x = 62 + s * 7.07
      A.box(x, 6.39, i, 0.2, 1.8, 2, dark)
      B.box(x + s * 0.11, 6.4, i, 0.05, 1.38, 1.6, 0xffc46a)
      A.box(x + s * 0.15, 6.4, i, 0.08, 1.52, 0.083, oak)
      A.box(x + s * 0.16, 6.54, i, 0.1, 0.091, 1.7, oak)
    }
    let x = 62 + s * 4
    A.box(x, 5.75, 42, 2.14, 0.13, 3.87, wood)
    for (let d of [-1, 1]) {
      A.box(x + d * 1.24, 5.4, 42, 0.43, 0.14, 3.91, oak)
      for (let v of [-1, 1]) A.box(x + d * 0.85, 5.32, 42 + v * 1.67, 0.17, 0.82, 0.16, dark)
    }
    solid(x, 42, 1.41, 2, true)
    B.box(62 + s * 1.59, 6.8, 46.4, 0.22, 0.46, 0.25, 0xffdc87)
  }
  sign('POD  LIMBĄ', 62, 7.32, 49.29, 3.98, 0.65)
  A.box(62, 6.31, 38.49, 2.98, 2.82, 1.02, 0x7f6c59)
  A.box(62, 5.64, 39.04, 1.89, 1.38, 0.2, dark)
  solid(62, 38.61, 1.5, 0.58, true)
  A.box(62, 6.47, 39.1, 3.3, 0.19, 0.56, oak)
  sign('1877 m n.p.m.', 62, 6.96, 39.03, 1.69, 0.39)
  flames(62, 5.34, 39.24, 1.14)
}
function bridge() {
  function point(u, v, h) {
    return [
      -25 + u * 0.908 + v * 0.419,
      43.76 + u * 0.098 - 0.009 * u * u + h,
      -129.3 - u * 0.419 + v * 0.908,
    ]
  }
  for (let i = 0; i < 48; i++) {
    const u = -7.65 + i * 0.325
    A.beam(point(u, -1.36, -0.097), point(u, 1.36, -0.097), 0.302, timber(), 0.205)
  }
  for (let s of [-1, 1]) {
    let v = s * 1.27
    for (let i = 0; i <= 6; i++) {
      let u = -7.8 + i * 2.6
      A.beam(point(u, v, -0.49), point(u, v, 1.05), 0.153, oak)
      let a = point(u, v, 0)
      solid(a[0], a[2], 0.109)
      if (i < 6) {
        A.beam(point(u, v, -0.25), point(u + 2.6, v, -0.25), 0.219, bark)
        A.beam(point(u, v, 1), point(u + 2.6, v, 1), 0.115, wood)
      }
    }
  }
  for (let i = 0; i < 56; i++) {
    let x = -6.93 + i * 0.359,
      y = 1.32 - 0.005 * (x - 3) ** 2
    A.box(x, y - 0.1, 99, 0.342, 0.21, 3.57 + rng() * 0.16, timber(), 0, 0, -0.01 * (x - 3))
    for (let s of [-1, 1]) A.box(x, y + 0.008, 99 + s * 1.47, 0.045, 0.02, 0.046, iron)
  }
  for (let s of [-1, 1]) {
    let z = 99 + s * 1.68
    for (let i = 0; i <= 8; i++) {
      let x = -7 + i * 2.5,
        y = 1.32 - 0.005 * (x - 3) ** 2
      A.box(x, y - 0.65, z, 0.24, 3.94, 0.24, oak)
      A.box(x, y + 1.23, z, 0.27, 0.12, 0.27, iron)
      if (i == 8) continue
      let y2 = 1.32 - 0.005 * (x - 0.5) ** 2
      for (let h of [1.04, 0.46, -0.26])
        A.beam([x, y + h, z], [x + 2.5, y2 + h, z], h < 0 ? 0.29 : 0.135, h < 0 ? bark : wood)
      A.beam([x, y + 0.16, z], [x + 2.5, y2 + 0.98, z], 0.085, oak)
    }
    solid(3, z, 10.06, 0.092, true)
  }
}
function flames(x, y, z, size) {
  let b = new Batch()
  for (let j = 0; j < 7; j++) {
    let a = (j * 6.28) / 7,
      c = Math.cos(a),
      s = Math.sin(a)
    b.gem(
      0.22 * c,
      0.16,
      0.22 * s,
      0.16,
      0.22 + rng() * 0.36,
      0.16,
      j % 2 ? 0xffba24 : 0xff5d0c,
      0,
      a,
      0.14
    )
  }
  b.gem(0, 0.15, 0, 0.2, 0.39, 0.2, 0xffe270)
  const o = b.mesh(glow)
  o.position.set(x, y, z)
  o.scale.setScalar(size)
  o.userData.noShadow = true
  fire.push(o)
}
function camp() {
  let x = 70,
    y = 3.12,
    z = 290
  for (let s of [-1, 1]) {
    A.beam([x, y + 1.95, z + 1.7], [x + 1.65 * s, y, z + 1.7], 0.07, dark)
    A.box(x + 0.82 * s, y + 0.97, z, 2.57, 0.063, 3.57, 0xff8923, 0, 0, -s * 0.868)
    A.tri([x, y + 1.93, z + 1.66], [x + s * 1.63, y, z + 1.66], [x, y, z + 1.66], 0x4c3728)
    A.beam([x, y + 1.95, z - 1.6], [x + s * 2.31, y, z - 2.52], 0.028, pale)
  }
  A.tri([x, y + 1.93, z - 1.71], [x + 1.64, y, z - 1.71], [x - 1.64, y, z - 1.71], 0xff932d)
  solid(x, z, 1.63, 1.7, true)
  for (let i = 0; i < 13; i++)
    A.rock(
      66 + 0.85 * Math.sin(i * 0.48),
      3.22,
      291 + 0.85 * Math.cos(i * 0.48),
      0.25,
      0.21,
      0.23,
      0x877f79
    )
  for (let i = 0; i < 4; i++) A.box(66, 3.28, 291, 1.4, 0.18, 0.16, bark, 0, i)
  flames(66, 3.52, 291, 1.32)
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
    A.box(x, y + 0.99, z, 0.2, 2.69, 0.2, oak)
    A.box(x, y + 1.98, z, 2.38, 0.444, 0.157, oak, 0, a)
    sign(txt, x + 0.08 * Math.sin(a), y + 1.98, z + 0.08 * Math.cos(a), 2.38, 0.444, a, true)
    if (x === 17.1) {
      A.box(x, y + 1.43, z, 2.38, 0.444, 0.157, oak, 0, a)
      sign('←  SIKLAWA', x + 0.08 * Math.sin(a), y + 1.43, z + 0.08 * Math.cos(a), 2.38, 0.444, a, true)
    }
    solid(x, z, 0.13)
  }
  let [x, z] = peak,
    y = 276
  for (let i = 0; i < 5; i++)
    A.rock(x, y + 0.28 * i, z, 1.06 - i * 0.149, 0.44, 0.98 - i * 0.138, 0x857867, 0.07, i * 0.68, 0.03)
  A.box(x, y + 2.39, z, 0.13, 5.21, 0.13, iron)
  A.box(x, y + 1.99, z, 2.74, 0.65, 0.16, oak)
  sign('WIELKA TURNIA', x, y + 2.09, z + 0.082, 2.75, 0.48)
  sign('2148 m n.p.m.', x, y + 1.68, z + 0.087, 2.03, 0.37)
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
export function landmarks() {
  safety()
  sideTrips(sign)
  lodge()
  bridge()
  marks()
  camp()
  A.mesh()
  B.mesh(glow)
  for (let i = 0; i < 21; i++) {
    let g = new T.IcosahedronGeometry(1, 0),
      m = new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.2,
        color: 0xdfded4,
        depthWrite: false,
      })
    let o = new T.Mesh(g, m)
    o.userData.noShadow = true
    scene.add(o)
    steam.push(o)
  }
}
export function animateHut(t) {
  boatMotion(t)
  for (let i = 0; i < steam.length; i++) {
    let o = steam[i],
      p = (t * 0.135 + i / steam.length) % 1
    o.position.set(66.2 + p * p * 6 + 0.34 * Math.sin(7 * p + t), 15.25 + p * 8, 41.1 + p * 1.75)
    o.rotation.y = p * 3 + i
    o.scale.setScalar(0.32 + p * 1.68)
    o.material.opacity = 0.263 * (1 - p)
  }
  for (let o of fire) o.scale.y = o.scale.x * (1.07 + 0.24 * Math.sin(t * 7) + 0.21 * Math.sin(t * 11))
}
