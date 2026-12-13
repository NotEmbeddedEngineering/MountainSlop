import * as T from 'three'
import {
  random,
  noise,
  ss,
  hyp,
  clamp,
  height,
  trail,
  clearing,
  water,
  slope,
  riverX,
  riverW,
  solid,
} from '../world/terrain.js'
import {
  scene,
  camera,
  basic,
  stoneMat,
  leaf,
  grass,
  timber,
  needles,
  leafy,
  treeShadowLayer,
  mat,
} from '../render/view.js'
import { readMesh } from '../render/mesh.js'
import { Batch } from '../render/batch.js'
import { windthrows } from './windthrow.js'
const tau = Math.PI * 2
const rng = random(11556)
const grove = random(814362)
// Radius at chest height for spruce, fir, stone pine, larch, beech and birch.
const trunk = [0.31, 0.34, 0.4, 0.265, 0.41, 0.19]
const tint = (c, f) => new T.Color(c).multiplyScalar(f)
// Packed Blender collection, ordered by detail level then species (art/las.py).
// The headless path simulator only needs the same transforms and collisions.
function collection(bytes) {
  if (!bytes) return []
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const meshes = []
  let offset = 0
  while (offset < bytes.byteLength) {
    const n = data.getUint32(offset, true),
      count = data.getUint32(offset + 4, true)
    const length = 8 + 9 * n + count * 2
    const g = readMesh(bytes.subarray(offset, offset + length))
    offset += length
    if (meshes.length < 8) {
      // The first two conifer levels carry normalised UV8 for the needle fan.
      const uv = bytes.subarray(offset, offset + 2 * n)
      if (uv.length !== 2 * n) throw Error('Niekompletne współrzędne igliwia')
      g.setAttribute('uv', new T.BufferAttribute(uv, 2, true))
      offset += uv.length
    }
    meshes.push(g)
  }
  if (meshes.length !== 19) throw Error('Niekompletny model lasu')
  return meshes
}
let forest = [],
  close = [],
  understory = [],
  near = [],
  far = [],
  details = [],
  casters = [],
  prevYaw = 0,
  prevHalf = 0,
  zoomed = false,
  grassX = 998,
  grassZ = 998,
  prevX = 998,
  prevZ = 998
function inst(g, n, m) {
  let o = new T.InstancedMesh(g, m, n)
  o.count = 0
  o.frustumCulled = false
  scene.add(o)
  return o
}
function plant(x, z, s, k, wild = false) {
  let y = height(x, z)
  if (clearing(x, z)) {
    rng()
    rng()
    rng()
    rng()
    return
  }
  if (z > 43 && z < 110 && Math.abs(x - (29 + 0.49 * (110 - z))) < 2.8 + 0.146 * (110 - z)) return
  // Broadleaf stands cluster in sheltered pockets. Older, thicker trees
  // break the skyline without changing the random stream for the rest of the world.
  if (wild) {
    const shelter = noise(x * 0.034 + 26, z * 0.034) * 0.44 + 0.4
    if (y < 64 && grove() < shelter * 0.49) {
      k = grove() < 0.33 ? 5 : 4
      s = Math.max(0.74, s * 0.97)
    }
    if (y < 76 && s > 1 && grove() < 0.14 && trail(x, z) > 5) s *= 1.33
  }
  let obj = new T.Object3D()
  obj.position.set(x, y - 0.22 * s, z)
  obj.scale.set(s * (0.85 + rng() * 0.28), s, s)
  obj.rotation.set(0, rng() * tau, (rng() - 0.5) * 0.084)
  obj.updateMatrix()
  let f = 0.67 + rng() * 0.54
  forest.push({
    x,
    z,
    detail: 0.94 + grove() * 0.12,
    mat: obj.matrix,
    kind: k,
    col: new T.Color(f, f, 0.98 * f),
  })
  solid(x, z, s * trunk[k])
}
export function outdoors(bytes, rock, broadleaf, fallen) {
  const meshes = collection(bytes)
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
    plant(x, z, (0.48 + rng() * 0.96) * (0.4 + 0.6 * ss(123, 85, y)), k, true)
  }
  for (let [x, z, s, k] of [
    [10.2, 92.4, 1.42, 0],
    [14, 92.9, 1.02, 1],
    [9, 94, 0.8, 5],
    [16.4, 94.6, 0.77, 5],
    [13, 89, 1.32, 2],
    [10, 87, 0.66, 1],
    [39.9, 100, 1.37, 4],
    [42, 97, 0.85, 1],
    [41, 98, 0.74, 3],
    [42, 87, 0.69, 3],
    [40, 89, 1.12, 4],
    [42, 81, 0.98, 0],
    [48, 61, 1.07, 0],
    [51, 57, 0.88, 5],
    [51, 45, 1.1, 0],
    [74, 47, 1.35, 0],
    [75, 46, 0.71, 2],
    [51, 34, 0.86, 0],
    [70, 32, 1.3, 2],
    [59, 29, 1.53, 4],
    [53, 25, 1.2, 3],
    [-32, -84, 1, 0],
    [-36, -87, 0.75, 1],
  ]) {
    if (height(x, z) > water(x, z)) plant(x, z, s, k)
  }
  for (let k = 0; k < 4; k++) {
    close.push(inst(meshes[k], 256, needles))
    near.push(inst(meshes[k + 4], 1350, needles))
    far.push(inst(meshes[k + 8], 5200, leaf))
  }
  for (const key of ['beech', 'birch']) {
    close.push(inst(broadleaf[key + '0'], 256, leafy))
    near.push(inst(broadleaf[key + '1'], 1350, leafy))
    far.push(inst(broadleaf[key + '2'], 5200, leaf))
  }
  for (const batch of [...close, ...near, ...far]) batch.userData.noShadow = true
  for (const batch of near) {
    const shadow = inst(batch.geometry, 1350, basic)
    shadow.layers.set(treeShadowLayer)
    casters.push(shadow)
  }
  for (let i = 0; i < 12; i++) {
    let b = new Batch()
    const outcrop = (...args) => b.shape(rock, ...args)
    const pebble = (...args) => b.gem(...args)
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
        const shape = rock && r > 1.17 ? outcrop : pebble
        shape(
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
    b.mesh(stoneMat)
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
  b.mesh(stoneMat)
  for (let i = 0; i < 6; i++) {
    const mesh = i >= 2 && i <= 4 ? meshes[i + 10] : tuft(i)
    details.push(inst(mesh, i === 0 ? 16000 : 4100, i === 5 ? basic : grass))
  }
  for (let i = 15; i < 19; i++)
    details.push(inst(meshes[i], 480, i === 15 || i === 16 ? grass : i === 18 ? timber : basic))
  seedUnderstory()
  birchLeaves()
  details.push(inst(fallen.spruce, 128, timber), inst(fallen.pine, 128, timber))
  const logs = windthrows(forest, deckZone)
  for (const log of logs) {
    const { x, z, mat, fresh } = log
    understory.push({ x, z, mat, kind: fresh ? 10 : 11, col: tint(0xffffff, 0.91 + 0.2 * grove()) })
  }
  return logs
}
const deckZone = (x, z) =>
  (Math.abs(x - 3) < 10.3 && Math.abs(z - 99) < 1.9) ||
  hyp(x - 66, z - 291) < 1.72 ||
  (Math.abs(x - 70) < 2.05 && Math.abs(z - 290) < 2.26) ||
  hyp(x - 217.5, z + 58.5) < 5 ||
  (Math.abs(x - 185) < 1.87 && z >= 178.5 && z < 191.6) ||
  hyp(x + 180, z - 175) < 5.33
const hypotStart = (x, z) => hyp(x - 22, z - 100)
// Place groundcover once. The seed is independent of tree and animal placement.
function seedUnderstory() {
  const rand = random(931785),
    obj = new T.Object3D()
  function place(kind, x, z, scale, yaw) {
    const y = height(x, z)
    if (
      clearing(x, z) ||
      deckZone(x, z) ||
      y > 95 ||
      y < water(x, z) + 0.12 ||
      trail(x, z) < 1.86 ||
      hyp(x - 62, z - 42) < 11 ||
      hyp(x - 66, z - 291) < 4.5
    )
      return
    const log = kind === 9
    let rise = 0
    if (log) {
      // Tilt the log to follow the local slope. Reject sharp ridges,
      // stream edges and locations that would obstruct the trails.
      const dx = 1.65 * scale * Math.cos(yaw),
        dz = -1.65 * scale * Math.sin(yaw)
      const low = height(x - dx, z - dz),
        high = height(x + dx, z + dz)
      if (Math.abs((low + high) * 0.5 - y) > 0.14 || Math.abs(high - low) > 1.4) return
      for (const sign of [-1, 1]) {
        const u = x + sign * dx,
          v = z + sign * dz
        if (trail(u, v) < 2.13 || clearing(u, v) || deckZone(u, v) || water(u, v) > height(u, v) - 0.11)
          return
      }
      rise = Math.atan2(high - low, 3.3 * scale)
      for (let i = -3; i <= 3; i++) solid(x + (dx * i) / 3, z + (dz * i) / 3, 0.19 * scale)
    }
    obj.position.set(x, y - (log ? 0.04 : 0), z)
    obj.rotation.set(0, yaw, rise, 'YXZ')
    obj.scale.setScalar(scale)
    obj.updateMatrix()
    understory.push({ x, z, kind, mat: obj.matrix.clone(), col: tint(0xffffff, 0.82 + rand() * 0.32) })
  }
  place(9, 17.4, 91.6, 0.82, 1.54)
  place(6, 17.57, 94.08, 1.21, 0.38)
  place(8, 18.19, 94.76, 1.29, 0.2)
  place(7, 17.27, 93.22, 1.35, 0.9)
  for (const tree of forest) {
    const count = Math.floor(rand() * 5)
    for (let i = 0; i < count; i++) {
      const a = rand() * tau,
        r = 0.68 + rand() * 1.8
      const roll = rand()
      const kind = roll < 0.51 ? 6 : roll < 0.78 ? 7 : roll < 0.978 ? 8 : 9
      place(kind, tree.x + Math.cos(a) * r, tree.z + Math.sin(a) * r, 0.63 + 0.73 * rand(), rand() * tau)
    }
  }
}

function birchLeaves() {
  const birches = forest.filter((tree) => tree.kind === 5)
  const b = new Batch(),
    rand = random(13278)
  const tip = [0, 0, 0.089],
    mid = [0, 0.012, 0],
    stem = [0, 0, -0.061]
  for (const side of [-1, 1]) {
    const a = [side * 0.038, 0, 0.01],
      base = [side * 0.03, 0.005, -0.04]
    b.tri(tip, mid, a, 0xffc42c)
    b.tri(a, mid, base, 0xfba51d)
    b.tri(mid, stem, base, 0xe68c16)
  }
  const flakes = inst(b.geo(), birches.length * 6, mat({ FLUTTER: 1 }))
  flakes.userData.noShadow = true
  const obj = new T.Object3D()
  for (const tree of birches)
    for (let j = 0; j < 6; j++) {
      const angle = j * 2.4 + rand(),
        radius = 1.1 + rand() * 1.72
      const x = tree.x + Math.cos(angle) * radius + 1.4,
        z = tree.z + Math.sin(angle) * radius
      const h = height(x, z)
      if (h < water(x, z) || slope(x, z) > 0.5 || deckZone(x, z)) continue
      obj.position.set(x, h + 0.026, z)
      obj.rotation.y = rand() * tau
      obj.scale.setScalar(0.62 + rand() * 0.45)
      obj.updateMatrix()
      flakes.setMatrixAt(flakes.count++, obj.matrix)
    }
}

function tuft(k) {
  let b = new Batch()
  if (k === 5) b.gem(0, 0.01, 0, 0.182, 0.098, 0.145, 0xa59884, 0.3, 0.06, 1)
  else
    for (let j = 0; j < (k === 0 ? 11 : 8); j++) {
      let a = rng() * tau,
        v = Math.sin(a),
        w = Math.cos(a),
        x = v * rng() * 0.36,
        z = w * rng() * 0.36,
        h = 0.13 + rng() * (k === 0 ? 0.37 : 0.64)
      const col = tint(k === 1 ? 0xe1b345 : 0x92ad43, 0.69 + rng() * 0.52)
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
    }
  return b.geo()
}
export function updateForest(q, force = false) {
  let { x, z } = camera.position
  const optics = camera.fov < 40
  // Both the lake reflection and the main view share this horizontal cone.
  // Widen it for the top corners when looking up, or the bottom ones looking down.
  const yaw = camera.rotation.y,
    pitch = Math.abs(camera.rotation.x)
  const v = (camera.fov * Math.PI) / 360
  const depth = Math.cos(pitch + v)
  const half = depth <= 0 ? Math.PI : Math.atan2(camera.aspect * Math.sin(v), depth)
  if (
    !force &&
    optics === zoomed &&
    hyp(x - prevX, z - prevZ) < 2.5 &&
    Math.abs(yaw - prevYaw) < 0.12 &&
    Math.abs(half - prevHalf) < 0.08
  )
    return false
  prevYaw = yaw
  prevHalf = half
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw)
  const cutoff = Math.cos(Math.min(Math.PI, half + 0.23))
  const groundUpdate = force || optics !== zoomed || hyp(x - grassX, z - grassZ) >= 9
  zoomed = optics
  prevX = x
  prevZ = z
  const trees = [...close, ...near, ...far]
  for (const o of trees) o.count = 0
  if (groundUpdate) for (const o of casters) o.count = 0
  for (let a of forest) {
    const dx = a.x - x,
      dz = a.z - z
    const d = Math.sqrt(dx * dx + dz * dz)
    if (groundUpdate && d < 235) {
      const o = casters[a.kind]
      if (o.count < o.instanceMatrix.count) o.setMatrixAt(o.count++, a.mat)
    }
    // Leave room for the widest crowns and for motion between list updates.
    if (dx * fx + dz * fz < cutoff * d - 14) continue
    if (d > (q === 0 ? 320 : 535)) continue
    const lodDistance = d * a.detail * (zoomed ? 0.61 : 1)
    let o = (lodDistance < [21, 37, 48][q] ? close : lodDistance < [73, 121, 165][q] ? near : far)[
      a.kind
    ]
    if (o.count >= o.instanceMatrix.count && o === close[a.kind]) o = near[a.kind]
    if (o.count >= o.instanceMatrix.count && o === near[a.kind]) o = far[a.kind]
    if (o.count < o.instanceMatrix.count) {
      o.setMatrixAt(o.count, a.mat)
      o.setColorAt(o.count++, a.col)
    }
  }
  upload(trees)
  if (!groundUpdate) return true
  upload(casters)
  grassX = x
  grassZ = z
  for (const o of details) o.count = 0
  let obj = new T.Object3D(),
    c = new T.Color()
  const r = [36, 53, 64][q]
  for (const a of understory) {
    const range = a.kind >= 10 ? r * (zoomed ? 3.5 : 2.2) : a.kind === 9 ? r * 1.4 : r * 0.65
    if (Math.abs(a.x - x) > range || Math.abs(a.z - z) > range || hyp(a.x - x, a.z - z) > range) continue
    const o = details[a.kind]
    if (o.count < o.instanceMatrix.count) {
      o.setMatrixAt(o.count, a.mat)
      o.setColorAt(o.count++, a.col)
    }
  }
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
  upload(details)
  return true
}
function upload(batches) {
  for (const o of batches) {
    if (!o.count) continue
    for (const attr of [o.instanceMatrix, o.instanceColor]) {
      if (!attr) continue
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, o.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
}
