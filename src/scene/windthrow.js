import * as T from 'three'
import { random, height, water, trail, clearing, hyp, clamp, solid, walls } from '../world/terrain.js'

// The axes match art/wykroty.py. Fit the whole eight-metre trunk to a
// straight grade, leaving room for the root plate and remaining branches.
function fit(x, z, scale, yaw, deckZone) {
  const dx = Math.cos(yaw),
    dz = -Math.sin(yaw)
  const span = 4 * scale
  const a = height(x - dx * span, z - dz * span),
    b = height(x + dx * span, z + dz * span)
  if (Math.abs(b - a) > span * 0.75) return
  const rise = Math.atan2(b - a, span * 2)
  const y = (a + b) * 0.5
  const run = scale * Math.cos(rise)
  for (let i = -5; i <= 5; i++) {
    const u = x + i * dx * run,
      v = z + i * dz * run
    const h = height(u, v)
    if (
      h > 89 ||
      h < water(u, v) + 0.45 ||
      trail(u, v) < 2.06 + scale ||
      Math.abs(h - y - i * scale * Math.sin(rise)) > 0.16 * scale ||
      clearing(u, v) ||
      deckZone(u, v) ||
      hyp(u - 62, v - 42) < 14 ||
      hyp(u - 70, v - 290) < 11
    )
      return
  }
  // Reject intersections with existing trunks, large rocks and other logs.
  for (const w of walls) {
    const rx = w.x - x,
      rz = w.z - z
    if (Math.abs(rx) > span + 2 + w.r || Math.abs(rz) > span + 2 + w.d) continue
    const along = clamp(rx * dx + rz * dz, -span, span)
    if (hyp(rx - dx * along, rz - dz * along) < w.r + (along < -2.9 * run ? 1.38 : 0.79) * scale) return
  }
  const obj = new T.Object3D()
  obj.position.set(x, y, z)
  obj.rotation.set(0, yaw, rise, 'YXZ')
  obj.scale.setScalar(scale)
  obj.updateMatrix()
  for (let i = -8; i <= 8; i++) {
    const t = i * 0.5
    solid(x + t * dx * run, z + t * dz * run, scale * (i === -8 ? 1.04 : 0.346 - 0.035 * t))
  }
  return obj.matrix
}

export function windthrows(trees, deckZone) {
  const fallen = [],
    rand = random(6743958)
  function place(x, z, scale, yaw, fresh) {
    if (fallen.some((p) => hyp(p.x - x, p.z - z) < 23)) return
    const mat = fit(x, z, scale, yaw, deckZone)
    if (mat) fallen.push({ x, z, mat, fresh })
  }
  place(28, 101, 0.96, 1.53, true)
  for (const tree of trees) {
    if (rand() > (trail(tree.x, tree.z) < 13 ? 0.56 : 0.13)) continue
    const yaw = rand() * Math.PI * 2
    place(
      tree.x + 3 * Math.sin(yaw),
      tree.z + 3 * Math.cos(yaw),
      0.78 + 0.4 * rand(),
      yaw,
      rand() < 0.47
    )
  }
  return fallen
}
