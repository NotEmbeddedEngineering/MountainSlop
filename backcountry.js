import * as T from 'three'
import { scene, basic, leaf, glow } from './view.js'
import { Batch } from './nature.js'
import { random, ground, solid, height, water, ss, branches, hyp } from './terrain.js'
const rng = random(992),
  tau = Math.PI * 2
const brown = 0x5c3621,
  oak = 0xad733c,
  burnt = 0x814121,
  steel = 0x343b3c,
  cream = 0xffe6be,
  teal = 0x166468
const wood = () => new T.Color(oak).multiplyScalar(0.69 + rng() * 0.49)
let hull
function lookout(sign) {
  const b = new Batch(),
    y = 61.4
  for (let j = 0; j < 4; j++)
    for (let s of [-1, 1]) {
      let x = -180 + s * 4.44,
        z = 175 + s * 4.44,
        t = 46 + j * 3.85,
        h = t + 3.85
      for (let f of [-1, 1]) {
        let X = -180 + f * 4.44,
          Z = 175 + f * 4.44
        b.beam([X, t, z], [X, h, z], 0.421, brown)
        b.beam([X, t, z], [X, h, z - s * 8.88], 0.227, oak)
        b.beam([x, t, Z], [x - s * 8.88, h, Z], 0.217, oak)
        b.box(X, h, z, 0.48, 0.325, 0.48, steel)
      }
      b.box(x, h - 0.16, 175, 0.335, 0.325, 9.12, burnt)
      b.box(-180, h - 0.16, z, 9.12, 0.325, 0.335, burnt)
    }
  // Boardwalk and two flights of stairs, with a continuous rail.
  for (let i = 0; i < 31; i++) b.box(-180, y - 0.105, 170.49 + i * 0.301, 9.36, 0.21, 0.286, wood())
  for (let i = 0; i < 72; i++) {
    let z = 179.68 + i * 0.3 + 0.15,
      v = 61.4 - (i * 15.4) / 72
    b.box(-180, v - 0.085, z, 2.88, 0.17, 0.312, wood())
    if (i % 6 === 0) {
      for (let f of [-1, 1]) {
        let x = -180 + f * 1.336
        b.box(x, (46 + v + 1.07) * 0.5, z, 0.168, v - 46 + 1.13, 0.168, brown)
        b.box(x, v + 0.959, z, 0.196, 0.16, 0.196, steel)
      }
    }
  }
  for (let s of [-1, 1]) {
    let x = -180 + s * 1.34
    for (let h of [-0.22, 0.52, 0.98])
      b.beam([x, y + h, 179.6], [x, 46 + h, 201.39], h < 0 ? 0.298 : 0.11, h < 0 ? brown : oak)
    solid(x, 190.51, 0.086, 10.81, true)
    b.box(-180 + s * 4.55, 53.42, 175, 0.23, 15.4, 0.37, brown)
    solid(-180 + s * 4.55, 175, 0.116, 4.62, true)
    solid(-180 + s * 2.99, 179.56, 1.545, 0.092, true)
    for (let i = 0; i <= 6; i++) {
      let k = -4.5 + i * 1.5
      b.box(-180 + 4.49 * s, y + 0.53, 175 + k, 0.151, 1.17, 0.151, brown)
      if (s === -1 || Math.abs(k) > 1.42)
        b.box(-180 + k, y + 0.53, 175 + 4.49 * s, 0.151, 1.17, 0.151, brown)
    }
    for (let h of [0.48, 1.06]) {
      b.box(-180 + 4.49 * s, y + h, 175, 0.142, 0.133, 9.1, oak)
      b.box(-180, y + h, 170.51, 9.12, 0.123, 0.14, oak)
      b.box(-180 + 3 * s, y + h, 179.49, 3.01, 0.14, 0.132, oak)
    }
  }
  solid(-180, 170.51, 4.54, 0.114, true)
  for (let s of [-1, 1])
    for (let f of [-1, 1]) b.box(-180 + s * 2, y + 2.25, 175 + f * 2, 0.18, 4.7, 0.18, oak)
  for (let s of [-1, 1]) {
    b.box(-180 + s * 1.56, y + 4.28, 175, 3.59, 0.195, 6.6, 0x4f6161, 0, 0, -s * 0.44)
    b.beam([-180, y + 4.98, 175 + s * 3.25], [-180, y + 4.98, 175 - s * 3.25], 0.21, brown)
    b.box(-180 + 2 * s, y + 3.92, 175, 0.194, 0.164, 6.34, brown)
  }
  b.box(-182.44, 47.41, 202, 0.176, 3.1, 0.176, brown)
  sign('BUKOWIEC', -182.44, 48.42, 202.1, 2.51, 0.62, 0, true)
  let compassX = -182.89
  b.box(compassX, y + 0.584, 171.08, 0.155, 1.19, 0.166, brown)
  b.box(compassX, y + 1.212, 171.08, 2.34, 0.096, 0.93, burnt, 0.287)
  sign('WIELKA TURNIA    ↗', compassX, y + 1.297, 171.53, 2.37, 0.38)
  b.mesh()
}
function arch() {
  const b = new Batch()
  let color = () => new T.Color(0x9e8770).multiplyScalar(0.68 + rng() * 0.59)
  for (let side of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      let r = 4.2 - (1.6 * j) / 8
      b.rock(
        203 + (rng() - 0.5) * 1.3,
        54.4 + j * 1.81,
        -57 + side * (7.95 - 0.17 * j),
        r * 1.38,
        4.2,
        r * 1.46,
        color(),
        side * 0.26,
        rng(),
        rng() * 0.23
      )
      b.rock(205, 55.6 + j * 0.99, -57 + side * 10.7, 3.67, 4.25, 3.41, color(), 0.2, 0, j * 0.06)
    }
    solid(203, -57 + 8.78 * side, 4.34, 5.25, true)
    for (let i = 0; i < 33; i++) {
      let x = 197 + rng() * 12,
        z = -57 + side * (4.17 + rng() * 11),
        y = height(x, z)
      b.rock(x, y, z, 0.67 + rng(), 0.79 + 1.22 * rng(), 1.24, color(), 0.21, rng() * 3, 0.37)
    }
  }
  for (let j = 0; j <= 11; j++) {
    const t = j / 11,
      a = t * Math.PI,
      x = 203 + 0.38 * Math.cos(4 * a),
      y = 63.86 + 6.14 * Math.sin(a),
      z = -57 + 6.23 * Math.cos(a)
    b.rock(x, y, z, 4.5, 2.63 + rng() * 0.7, 2.32, color(), a, 0.146, rng() * 0.19)
    b.gem(x, y + 2.36, z, 3.42, 1.12, 2.16, 0x708045, a, 0.148, 0)
  }
  for (let s of [-1, 1]) {
    let x = 196,
      z = -57 + s * 2.82
    for (let j = 0; j < 5; j++)
      b.rock(x, 54.84 + j * 0.29, z, 0.631 - j * 0.08, 0.246, 0.645 - j * 0.101, color(), 0, rng(), 0.13)
  }
  const gate = b.mesh()
  gate.position.y = -7
}
function pool() {
  const b = new Batch(),
    reed = new Batch(),
    petals = new Batch()
  for (let j = 0; j < 42; j++) b.box(185, 20.384, 178.63 + 0.311 * j, 3.306, 0.176, 0.3, wood())
  for (let i = 0; i < 4; i++)
    for (let s of [-1, 1]) {
      let x = 185 + 1.55 * s,
        z = 178.77 + 3.5 * i
      b.beam([x, 15.1, z], [x, 20.79, z], 0.14, brown, 0.14, true)
      b.beam([x, 20.64, z], [x, 20.71, z], 0.158, cream, 0.158, true)
    }
  let boat = new Batch()
  for (let f of [-1, 1]) {
    boat.box(f * 0.674, 0.238, 0, 0.115, 0.536, 3.38, teal, 0, 0, -0.17 * f)
    boat.box(f * 0.73, 0.52, 0, 0.118, 0.098, 3.41, cream)
    for (let d of [-1, 1]) {
      boat.tri([0, 0.03, 2.43 * d], [f * 0.69, 0.03, 1.64 * d], [0, 0.58, 2.43 * d], teal)
      boat.tri([0, 0.58, 2.43 * d], [f * 0.69, 0.03, 1.64 * d], [f * 0.725, 0.52, 1.64 * d], teal)
      boat.beam([0, 0.57, 2.43 * d], [f * 0.73, 0.51, 1.64 * d], 0.106, cream)
      boat.box(0, 0.381, d * 1.13, 1.35, 0.117, 0.377, wood())
    }
  }
  boat.box(0, 0.07, 0, 1.29, 0.19, 3.37, oak)
  boat.beam([-0.42, 0.55, 1.33], [0.4, 0.51, -1.62], 0.043, brown, 0.043, true)
  boat.box(0.47, 0.52, -1.78, 0.233, 0.049, 0.65, oak, 0, -0.26)
  hull = boat.mesh()
  hull.position.set(182.21, 19.02, 180.17)
  solid(182.21, 180.17, 0.743, 2.03, true)
  b.beam([183.47, 20.68, 178.83], [182.12, 19.4, 177.85], 0.032, brown)
  for (let i = 0; i < 2200; i++) {
    let a = rng() * tau,
      d = 15 + rng() * 7.2,
      x = 185 + (d * Math.cos(a)) / 0.89,
      z = 171 + (d * Math.sin(a)) / 1.12
    if (x > 180 && x < 188 && z > 176) continue
    let y = height(x, z)
    if (y < 18.39 || y > 19.47) continue
    let h = 0.721 + rng() * 0.827
    if (i % 5 == 1) {
      reed.beam([x, y, z], [x, y + h, z], 0.026, 0x719038)
      reed.rock(x, y + h, z, 0.069, 0.235, 0.061, 0x6a3719)
    }
    for (let j = 0; j < 5; j++) {
      let s = rng() * 0.25
      reed.tri(
        [x - 0.056, y, z + s],
        [x + 0.056, y, z + s],
        [x + Math.cos(j) * 0.34, y + h * (0.46 + 0.47 * rng()), z + 0.27 * Math.sin(j)],
        j % 2 ? 0x95ac41 : 0x70892e
      )
    }
  }
  for (let i = 0; i < 155; i++) {
    let a = rng() * tau,
      d = 7 + rng() * 9,
      x = 185 + d * Math.cos(a),
      z = 171 + 0.78 * d * Math.sin(a)
    if ((x > 180 && x < 188 && z > 176) || height(x, z) > 18.92) continue
    let w = 0.11 + rng() * 0.29
    petals.rock(x, 19.031, z, w, 0.032, w, 0x497e40, 0, a, 0.01)
    if (rng() < 0.24) {
      for (let j = 0; j < 7; j++)
        petals.gem(
          x + 0.102 * Math.cos(j),
          19.074,
          z + 0.102 * Math.sin(j),
          0.068,
          0.094,
          0.069,
          0xffe6da,
          0.52,
          -j,
          0.2
        )
      petals.gem(x, 19.117, z, 0.079, 0.062, 0.074, 0xffb52c)
    }
  }
  b.mesh()
  reed.mesh()
  petals.mesh()
}
export function sideTrips(sign) {
  lookout(sign)
  arch()
  pool()
  let b = new Batch()
  for (let route of branches)
    for (let [x, z] of route.slice(1, -2)) {
      let y = height(x - 2.11, z)
      b.box(x - 2.11, y + 0.52, z, 0.155, 1.44, 0.155, oak)
      b.box(x - 2.11, y + 0.96, z, 0.182, 0.34, 0.182, 0xfff0cf)
      b.box(x - 2.11, y + 0.96, z, 0.197, 0.153, 0.197, 0x008349)
    }
  b.mesh()
}
export function boatMotion(t) {
  hull.rotation.z = Math.sin(t * 1.68) * 0.034
  hull.rotation.x = Math.sin(t * 0.93) * 0.023
  hull.position.y = 19.03 + Math.sin(1.69 * t) * 0.032
}
