import { CatmullRomCurve3, Vector3 } from 'three'
import { caveSection, passages } from '../world/cave.js'
import { clamp, hyp, ss } from '../world/terrain.js'
import { vault } from '../world/vault.js'

// The two branches share the chamber and fork. Follow their actual survey
// points, smoothing the turns and advancing in metres rather than node indices.
const loop = [...passages[2], ...passages[1].slice(1, -1).reverse()]
const path = new CatmullRomCurve3(
  loop.map(([x, z]) => new Vector3(x, 0, z)),
  true
)
const length = path.getLength()
const inhale = 1.65,
  exhale = 1.18
export function dragon() {
  return {
    distance: length - 55,
    direction: 1,
    action: 'fly',
    timer: 0,
    age: 0,
    wing: 0,
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    pitch: 0,
    heat: 0,
    reach: 0,
    hit: false,
  }
}

function open(x, y, z) {
  const section = caveSection(x, z)
  return section.clearance > 0.72 && y > section.floor + 0.23 && y < vault(x, z, section) - 0.32
}

export function seesPlayer(a, p) {
  if (!p.underground) return false
  const dx = p.x - a.x,
    dz = p.z - a.z,
    d = hyp(dx, dz)
  if (d > 36) return false
  for (let i = 0.4; i < d; i += 0.4) {
    const f = i / d
    if (!open(a.x + dx * f, a.y + (p.feet + 1.34 - a.y) * f, a.z + dz * f)) return false
  }
  return true
}

function turn(a, yaw, dt) {
  const delta = yaw - a.yaw
  a.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-7 * dt))
}

function patrol(a, p, dt, sound) {
  // Choose the patrol direction once on entry. Otherwise the dragon can
  // cruise just ahead of a walker following the compass for the whole loop.
  if (a.age === 0) a.direction = p.x < passages[2].at(-1)[0] ? 1 : -1
  a.distance = (a.distance + length + a.direction * dt * 3.85) % length
  const pos = path.getPointAt(a.distance / length)
  const dir = path.getTangentAt(a.distance / length)
  a.x = pos.x
  a.z = pos.z
  const section = caveSection(a.x, a.z)
  const yaw = Math.atan2(dir.x * a.direction, dir.z * a.direction)
  if (a.age === 0) a.yaw = yaw
  else turn(a, yaw, dt)
  const altitude =
    section.floor + 2.34 + 0.2 * Math.sin(a.age * 4.5) + 0.55 * ss(4, 7, section.clearance)
  a.y = a.age === 0 ? altitude : a.y + (altitude - a.y) * (1 - Math.exp(-7 * dt))
  a.wing -= dt
  if (a.wing <= 0 && hyp(p.x - a.x, p.z - a.z) < 27) {
    sound('wings', p, a)
    a.wing = (2 * Math.PI) / 4.5
  }
}

// The same axis, pitch and wall-limited reach drive both fire and damage.
// Distances here run from the body centre, with the jaws at 1.7 m.
function breathe(a, p, attack) {
  const u = Math.sin(a.yaw),
    v = Math.cos(a.yaw)
  const front = (p.x - a.x) * u + (p.z - a.z) * v
  const side = Math.abs((p.x - a.x) * v - (p.z - a.z) * u)
  const max = 1.7 + 11.8 * ss(0, 0.48, exhale - a.timer)
  a.reach = 0
  for (let r = 0.25; r <= max; r += 0.25) {
    if (!open(a.x + r * u, a.y + 0.28 + r * a.pitch, a.z + r * v)) break
    a.reach = r
  }
  if (
    !a.hit &&
    a.reach > 1.7 &&
    front >= 0 &&
    front <= a.reach &&
    side < 0.69 + 0.083 * front &&
    Math.abs(a.y + 0.28 + front * a.pitch - (p.feet + 1.15)) < 1.18 &&
    seesPlayer(a, p)
  ) {
    attack.damage = 40
    a.hit = true
  }
}

export function dragonStep(a, p, dt, sound) {
  if (!p.underground) return
  a.timer -= dt
  if (a.action === 'fly') {
    patrol(a, p, dt, sound)
    a.age += dt
    if (a.timer > 0 || hyp(p.x - a.x, p.z - a.z) > 12 || !seesPlayer(a, p)) return
    a.action = 'inhale'
    a.timer = inhale
    a.hit = false
    sound('inhale', p, a)
  } else a.age += dt

  const attack = { name: 'Smok Wawelski', warning: 'Zejdź z linii ognia', x: a.x, z: a.z }
  if (a.action === 'inhale') {
    const d = hyp(p.x - a.x, p.z - a.z)
    const floor = caveSection(a.x, a.z).floor
    a.y += (floor + 1.66 - a.y) * (1 - Math.exp(-4.5 * dt))
    if (a.timer > 0.68) {
      turn(a, Math.atan2(p.x - a.x, p.z - a.z), dt)
      a.pitch = clamp((p.feet + 1.15 - a.y - 0.28) / Math.max(3, d), -0.53, 0.42)
    }
    a.heat = ss(0, inhale, inhale - a.timer)
    if (a.timer <= 0) {
      a.action = 'fire'
      a.timer = exhale
      sound('fire', p, a)
    }
  }
  if (a.action === 'fire') {
    if (a.timer <= 0) {
      a.action = 'fly'
      a.timer = 3.4
      a.heat = a.reach = a.pitch = 0
      return
    }
    a.heat = ss(0, 0.28, a.timer)
    breathe(a, p, attack)
  }
  return attack
}
