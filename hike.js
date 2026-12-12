import { ground, water, clamp, mix, hyp, dist, peak, hut, deck, walls, onChain } from './terrain.js'
export function walker() {
  return {
    x: 20,
    z: 101,
    yaw: -0.287,
    pitch: 0.096,
    lift: 0,
    zoom: false,
    stamina: 1,
    velocity: 0,
    route: 0,
    done: false,
    seconds: 0,
    meters: 0,
    seen: {},
    checkpoint: null,
    walk: 0,
    locked: false,
    mode: 'idle',
    lastSound: 0,
    viewY: ground(20, 101) + 1.74,
  }
}
const blocks = new Map()
function hash(x, z) {
  return Math.floor(x / 12) + Math.floor(z / 12) * 200
}
export function solids() {
  blocks.clear()
  for (let w of walls) {
    let a = Math.ceil(Math.max(w.r, w.d) / 12)
    for (let i = -a; i <= a; i++)
      for (let j = -a; j <= a; j++) {
        let k = hash(w.x, w.z) + i + j * 200
        if (!blocks.has(k)) blocks.set(k, [])
        blocks.get(k).push(w)
      }
  }
}
function collide(x, z) {
  let near = blocks.get(hash(x, z))
  if (!near) return [x, z]
  for (let w of near) {
    let dx = x - w.x,
      dz = z - w.z,
      r = w.r + 0.315,
      b = w.d + 0.315
    if (Math.abs(dx) >= r || Math.abs(dz) >= b) continue
    if (w.box) {
      if (r - Math.abs(dx) < b - Math.abs(dz)) x = w.x + (dx < 0 ? -r : r)
      else z = w.z + (dz < 0 ? -b : b)
    } else {
      let d = hyp(dx, dz)
      if (d < r && d > 0.0001) {
        x = w.x + (dx / d) * r
        z = w.z + (dz / d) * r
      }
    }
  }
  return [x, z]
}
export function restHere(p) {
  if (dist(p.x, p.z, hut) < 10.3) return 'hut'
  if (hyp(p.x - 70, p.z - 290) < 9.7) return 'camp'
}
export function simulate(p, control, dt, sound) {
  let { x, z, yaw } = p,
    { fw, right, hold, run } = control
  p.seconds += dt
  let size = hyp(fw, right),
    move = clamp(size),
    dx = (Math.cos(yaw) * right - Math.sin(yaw) * fw) / (size || 1),
    dz = (-Math.sin(yaw) * right - Math.cos(yaw) * fw) / (size || 1)
  let y = ground(x, z),
    lake = water(x, z),
    wet = y < lake - 0.05,
    swim = y < lake - 1.08
  let gr = (ground(x + dx * 0.84, z + dz * 0.84) - y) / 0.84
  if (deck(x, z) > -500 || deck(x + dx * 0.84, z + dz * 0.84) > -500) gr = clamp(gr, -0.76, 0.76)
  const steep = gr > 0.94 && !swim && move > 0.01
  if (p.stamina <= 0.001) p.locked = true
  if (p.stamina > 0.47) p.locked = false
  let climb = steep && hold && !p.locked,
    sprint = move > 0 && run && !steep && !p.locked && !wet
  let rest = steep && hold && p.locked
  if ((steep && !climb) || rest) move = 0
  p.chain = climb && onChain(x, z)
  let speed = climb
    ? (p.chain ? 3.73 : 3.14) / Math.sqrt(1 + gr * gr)
    : swim
      ? 2.54
      : sprint
        ? 7.2
        : wet
          ? 3.08
          : 4.25
  if (!climb && !swim) speed *= 1 / (1 + 0.43 * Math.abs(gr))
  if (p.zoom) speed *= 0.54
  p.velocity = mix(p.velocity, speed * move, 1 - Math.exp(-dt * 13.4))
  if ((steep && !climb) || size < 0.02) p.velocity = 0
  let ds = p.velocity * dt
  let [nx, nz] = collide(clamp(x + dx * ds, -411, 411), clamp(z + dz * ds, -530, 326))
  let delta = hyp(nx - x, nz - z),
    ny = ground(nx, nz)
  p.x = nx
  p.z = nz
  let actual = delta > 0.0002
  p.mode = rest
    ? 'recover'
    : steep && !climb
      ? 'steep'
      : climb
        ? 'climb'
        : swim
          ? 'swim'
          : sprint
            ? 'run'
            : actual
              ? 'walk'
              : 'idle'
  if (Math.abs(p.x) >= 410.98 || p.z < -529.95 || p.z > 325.95) p.mode = 'edge'
  let loss = climb ? (p.chain ? 0.027 : 0.068) : sprint ? 0.049 : swim ? 0.016 : 0
  p.stamina = clamp(p.stamina + dt * (actual && loss > 0 && !p.locked ? -loss : actual ? 0.099 : 0.211))
  let steps = actual ? hyp(delta, ny - y) : 0
  p.meters += steps
  p.walk += steps * (climb ? 4.1 : swim ? 1.64 : sprint ? 1.82 : 2.48)
  if (actual && p.walk - p.lastSound > Math.PI) {
    p.lastSound = p.walk
    sound(p, climb, sprint, wet)
  }
  const targetY = Math.max(ny + 1.723, water(nx, nz) + 0.67)
  p.viewY = Math.max(ny + 1.41, mix(p.viewY, targetY, 1 - Math.exp(-dt * 18)))
  let elevation = actual ? clamp(Math.atan(gr) * 0.65, -0.67, 0.85) : p.lift
  if (steep) elevation = clamp(Math.atan(gr) * 0.65, 0.31, 0.89)
  p.lift = mix(p.lift, elevation, 1 - Math.exp(-dt * 3.4))
  if (!p.done && dist(nx, nz, peak) < 4.5 && ny > 275.55) {
    p.done = true
    return true
  }
  return false
}
export function region(p) {
  let x = p.x,
    z = p.z,
    y = ground(x, z)
  if (hyp(x + 180, z - 175) < 32) return 'Wieża na Bukowcu'
  if (hyp(x - 203, z + 57) < 32) return 'Kamienne Wrota'
  if (hyp(x - 185, z - 171) < 32) return 'Żabi Stawek'
  if (hyp(x - 45, z + 375) < 12) return 'Wielka Turnia'
  if (dist(x, z, hut) < 15) return 'Schronisko pod Limbą'
  if (hyp(x + 21, z + 91) < 28) return 'Srebrna Siklawa'
  if (hyp(x - 70, z - 290) < 21) return 'Biwak nad Zakolem'
  if (y > 199) return 'Cicha Grań'
  if (y > 126) return 'Wietrzne Siodło'
  if (y > 77) return 'Kozie Skały'
  if (z < -116) return 'Hala Świstaków'
  if (Math.abs(z - 99) < 4 && Math.abs(x - 3) < 12) return 'Kładka nad Potokiem'
  if (z > 112) return 'Dolina Potoku'
  if (hyp(x + 3, z) < 92) return 'Modry Staw'
  return 'Polana pod Limbą'
}
