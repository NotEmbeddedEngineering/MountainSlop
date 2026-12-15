import { clamp, height, hyp, mix, slope, water } from '../world/terrain.js'
import { blocked } from './hike.js'

export const bearName = 'Kokainowy miś'

// Only HP belongs in a save. Animation timers and threats belong to the live encounter.
export function health() {
  return { quiet: 0, flash: 0, warning: '', source: '' }
}

export function updateHealth(p, state, dt, attack, sound) {
  state.flash = Math.max(0, state.flash - dt * 2.3)
  state.warning = attack?.warning || ''
  if (attack) {
    state.quiet = 0
    state.source = attack.name
    if (attack.damage) {
      p.hp = Math.max(0, p.hp - attack.damage)
      state.flash = 1
      sound('hit', p, attack)
    }
  } else {
    state.quiet += dt
    if (state.quiet > 8) p.hp = Math.min(100, p.hp + 6 * dt)
  }
}

export function bearGround(x, z) {
  const y = height(x, z)
  return y > water(x, z) + 0.01 && slope(x, z) < 1.19 && !blocked(x, z, y)
}

function openRun(a, p, d) {
  if (p.underground || p.mode === 'swim' || p.mode === 'climb') return false
  if (Math.abs(height(a.x, a.z) - p.feet) > 0.68 * d + 0.44) return false
  for (let r = 0.35; r < d; r += 0.35) {
    if (!bearGround(mix(a.x, p.x, r / d), mix(a.z, p.z, r / d))) return false
  }
  return true
}

function phase(a, action, seconds) {
  a.action = action
  a.timer = a.duration = seconds
  a.pace = a.velocity = 0
  a.target = a.yaw
}

function turn(a, angle, dt) {
  const delta = angle - a.yaw
  a.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-10 * dt))
}

function moveBear(a, angle, distance) {
  const x = a.x + Math.sin(angle) * distance
  const z = a.z + Math.cos(angle) * distance
  if (hyp(x - a.x0, z - a.z0) > (a.rage ? 38 : 24) || !bearGround(x, z)) return false
  a.x = x
  a.z = z
  return true
}

function rest(a) {
  phase(a, 'rest', a.rage ? 5.2 : 3.2)
  a.rage = 0
  a.until = 0.85
}

function finishCharge(a, hit) {
  a.hit = hit
  if (a.rage > 1.5 && a.charges < 3) phase(a, 'brake', hit ? 1.03 : 0.46)
  else rest(a)
}

// Close the distance in a weaving run. After an overshoot the bear hooks
// around the player, then plants its feet before committing to another dash.
function chase(a, p, dt, sound) {
  const d = hyp(p.x - a.x, p.z - a.z)
  const elapsed = a.duration - a.timer
  if (elapsed > 0.5 && d < 7.4 && openRun(a, p, d)) {
    phase(a, 'roar', 0.94)
    sound('snarl', p, a)
    return
  }
  if (a.timer <= 0) {
    rest(a)
    return
  }
  const bend = mix(1.7, 0.49 * Math.sin(elapsed * 7), clamp((d - 4) / 4))
  const desired = Math.atan2(p.x - a.x, p.z - a.z) + a.side * bend
  turn(a, desired, dt)
  const speed = clamp(d * 1.32, 4.1, 9.3)
  if (moveBear(a, a.yaw, speed * dt)) a.velocity = speed
  else {
    a.velocity = 0
    a.yaw += a.side * dt * 12
    if (moveBear(a, a.yaw + a.side * 0.83, 4 * dt)) a.velocity = 4
  }
}

// Only the straight part of a charge can hurt the player, at most once.
function charge(a, p, dt, attack) {
  const u = Math.sin(a.yaw),
    v = Math.cos(a.yaw)
  const dx = p.x - a.x,
    dz = p.z - a.z
  const front = dx * u + dz * v
  if (
    front >= -0.18 &&
    front < 2.36 &&
    Math.abs(dx * v - dz * u) < 0.94 &&
    Math.abs(p.feet - height(a.x, a.z)) < 1.38 &&
    openRun(a, p, hyp(dx, dz))
  ) {
    attack.damage = 34
    finishCharge(a, true)
  } else if (a.timer <= 0 || !moveBear(a, a.yaw, a.velocity * dt)) {
    finishCharge(a, false)
  }
}

function advanceBear(a, p, dt, attack, sound) {
  a.timer -= dt
  if (a.rage) {
    a.rage -= dt
    if (a.rage <= 0 || p.mode === 'swim') {
      rest(a)
      return
    }
  }
  if (a.action === 'rest' || a.action === 'brake') {
    const elapsed = a.duration - a.timer
    if (a.hit && elapsed > 0.28 && elapsed < 0.95) moveBear(a, a.yaw, -dt * 1.65)
    if (a.timer <= 0) {
      a.hit = false
      if (a.action === 'rest') a.action = null
      else {
        a.side *= -1
        phase(a, 'chase', 2.4)
        sound('pursuit', p, a)
      }
    }
  } else if (a.action === 'chase') {
    chase(a, p, dt, sound)
  } else if (a.action === 'roar') {
    if (a.timer > 0.4) a.target = Math.atan2(p.x - a.x, p.z - a.z)
    turn(a, a.target, dt)
    if (a.timer <= 0) {
      const speed = a.rage ? 14.6 : 10.6
      const d = hyp(p.x - a.x, p.z - a.z)
      phase(a, 'charge', clamp((d + 3.5) / speed, 0.4, 1.8))
      a.velocity = speed
      a.charges++
      sound(a.rage ? 'rush' : 'charge', p, a)
    }
  } else if (a.action === 'charge') charge(a, p, dt, attack)
}

export function bearStep(a, p, dt, sound, roll = Math.random) {
  const d = hyp(p.x - a.x, p.z - a.z)
  if (p.underground || d > (a.rage ? 26 : 19)) {
    a.alerted = false
    if (a.action && a.action !== 'rest') rest(a)
  }
  if (!a.action) {
    const running = p.mode === 'run'
    const reach = a.alerted ? 3.6 : running ? 14 : 9
    if (d > reach || !openRun(a, p, d)) return
    // One roll on approach, independent of frame rate. A calm bear only
    // defends its immediate space until the player leaves and returns.
    const reaction = a.alerted ? 1 : roll()
    a.alerted = true
    if (d > 3.6 && reaction >= (running ? 0.82 : 0.54)) {
      a.target = Math.atan2(p.x - a.x, p.z - a.z)
      a.until = 2.4
      a.pace = 0
      return
    }
    a.rage = reaction < (running ? 0.56 : 0.29) ? 10 : 0
    a.side = a.rage && roll() < 0.5 ? 1 : -1
    a.charges = 0
    a.hit = false
    phase(a, 'roar', 1.45)
    sound(a.rage ? 'rage' : 'roar', p, a)
  }
  const attack =
    a.action === 'rest'
      ? null
      : {
          name: bearName,
          warning: 'Uskocz w bok',
          x: a.x,
          z: a.z,
        }
  const n = Math.max(1, Math.ceil(dt * 60))
  for (let i = 0; i < n && a.action; i++) advanceBear(a, p, dt / n, attack, sound)
  if (!attack) return
  if (a.action === 'chase' || a.action === 'brake') attack.warning = 'Zmień kierunek'
  return attack
}
