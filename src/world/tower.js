import spec from './tower.json' with { type: 'json' }

export const tower = spec
export const platform = spec.base + spec.rise
const turn = Math.PI * 2
const risePerRad = spec.rise / (turn * spec.turns)
const opening = (turn * spec.openingSteps) / spec.perTurn
const inside = spec.inner + 0.32,
  outside = spec.outer - 0.32
const frameEdge = spec.frame * Math.cos(Math.PI / 8)

// Many floors share an XZ coordinate. Unwrap the angle on the turn closest
// to the walker's previous foot height. Never infer the floor from XZ alone.
export function towerFloor(x, z, feet) {
  const dx = x - spec.x,
    dz = z - spec.z
  const radius = Math.hypot(dx, dz)
  if (radius > spec.deck || !Number.isFinite(feet)) return -999
  const a = Math.atan2(dx, dz)
  if (feet >= platform - 0.3 && !(a < 0 && a > -opening && radius > spec.inner && radius < spec.outer))
    return platform
  if (radius < spec.inner || radius > spec.outer) return -999
  const phase = a + turn * Math.round(((feet - spec.base) / risePerRad - a) / turn)
  const h = Math.min(platform, Math.max(spec.base, spec.base + phase * risePerRad))
  return Math.abs(feet - h) < 1 ? h : -999
}

export function towerStep(x, z, nx, nz, feet) {
  if (Math.abs(nx - spec.x) > 6 || Math.abs(nz - spec.z) > 6) return [nx, nz]
  let dx = nx - spec.x,
    dz = nz - spec.z
  let a = Math.atan2(dx, dz),
    d = Math.hypot(dx, dz)
  const atRadius = (r) => [spec.x + r * Math.sin(a), spec.z + r * Math.cos(a)]
  const prev = Math.atan2(x - spec.x, z - spec.z)
  const prevR = Math.hypot(x - spec.x, z - spec.z)
  const hole = a < 0 && a > -opening
  const stairs = (radius) => radius >= inside && radius <= outside
  const along = () => atRadius(Math.max(inside, Math.min(d, outside)))

  if (feet >= platform - 0.3 && !(prev < 0 && prev > -opening && stairs(prevR))) {
    // Exit onto the terrace. Block side entry through the rails around the stairwell.
    if (hole && d > spec.inner - 0.31 && d < spec.outer + 0.31) {
      if (prev >= 0 && prev < 0.4 && stairs(d)) return [nx, nz]
      if (prevR <= spec.inner - 0.31) return atRadius(spec.inner - 0.31)
      if (prevR >= spec.outer + 0.31) return atRadius(spec.outer + 0.31)
      return [x, z]
    }
    return atRadius(Math.min(d, spec.deck - 0.61))
  }
  if (prevR < spec.outer && feet > spec.base + 0.001) {
    return along()
  }
  // The only ground-level gap is the south bay. Its west half leads to the first tread.
  if (dz > 0 && dx >= -1.32 && dx <= 0) {
    return d < inside ? atRadius(inside) : [nx, nz]
  }
  if (prevR <= outside + 0.01 && prev > -0.8 && prev <= 0.12) {
    if (a >= 0) return along()
    if (dx < -1.32) return [x, z]
    return along()
  }
  const face = (Math.round((a * 8) / turn) * turn) / 8
  const edge = (frameEdge + 0.55) / Math.cos(a - face)
  if (prevR < edge && z > spec.z && x >= spec.x - 1.33 && x <= spec.x) {
    return [x, nz]
  }
  return d < edge ? atRadius(edge) : [nx, nz]
}

export function stairDirection(p) {
  const x = p.x - spec.x,
    z = p.z - spec.z
  if (Math.abs(x) > 5 || Math.abs(z) > 6.7) return 0
  if (p.feet >= platform - 0.001) return x >= 0 && x < 1.6 && z > 1.91 && z < 3.79 ? -1 : 0
  if (p.feet > spec.base + 0.001 && Math.hypot(x, z) < spec.outer) {
    const facing = -Math.sin(p.yaw) * z + Math.cos(p.yaw) * x
    return facing >= 0 ? 1 : -1
  }
  return x >= -1.42 && x <= (z > 4.8 ? 1.36 : 0.05) && z > 1.8 ? 1 : 0
}

// Optional handrail guidance uses the same collision checks as free walking.
export function followStairs(p, hold, dt) {
  if (!hold) p.stairGuide = 0
  if (!hold || p.stairGuide === 2) return
  const dir = p.stairGuide || stairDirection(p)
  if (!dir) return
  p.stairGuide = dir
  const x = p.x - spec.x,
    z = p.z - spec.z
  const radius = (spec.inner + spec.outer) / 2
  const angle = Math.atan2(x, z)
  let a = angle + 0.24 * dir
  let tx = radius * Math.sin(a),
    tz = radius * Math.cos(a)
  if (p.feet <= spec.base + 0.001) {
    if (dir === 1 && z > 4.7 && x > 0) {
      tx = -0.67
      tz = 5
    } else if (dir === 1 && z > 3.32) {
      tx = -0.62
      tz = 2.86
    } else if (dir === -1 && (x < -0.47 || z > 3.6)) {
      tx = -0.8
      tz = 6.9
    }
  }
  if (p.feet >= platform - 0.001 && dir === -1 && x > 0.46) {
    tx = 0.12
    tz = radius
  }
  if ((dir === 1 && p.feet >= platform - 0.001 && x > 0.95) || (dir === -1 && z > 5.7)) {
    p.stairGuide = 2
    return
  }
  const yaw = -Math.atan2(tx - x, z - tz),
    diff = yaw - p.yaw
  p.yaw += Math.atan2(Math.sin(diff), Math.cos(diff)) * (1 - Math.exp(-9 * dt))
  p.pitch *= Math.exp(-5 * dt)
  return yaw
}
