import { hyp, clamp, ss, riverX, riverY, creekX, creekY, ground, deck, trail } from '../world/terrain.js'
let ac,
  main,
  music,
  air,
  send,
  scoreMix,
  outside,
  outdoorCalls,
  stone,
  noise,
  wind,
  gust,
  leaf,
  fall,
  hiss,
  brook,
  ripple,
  lake,
  ember,
  breath,
  listener
let rng = Math.random,
  count = 0,
  chirpAt = 0,
  noteAt = 0,
  sparkAt = 0,
  splashAt = 0,
  bar = 0
let frogAt = 0,
  beamAt = 0,
  rain,
  roof,
  dripAt = 0,
  cavernAt = 0,
  sizzleAt = 0,
  thunderAt = 0
let volume = 0.74,
  musicLevel = 0.38,
  mute = false
function link(a, b) {
  a.connect(b)
  return a
}
function gain(v, dest) {
  let g = ac.createGain()
  g.gain.value = v
  return link(g, dest)
}
function pan(v, dest) {
  let x = ac.createStereoPanner()
  x.pan.value = clamp(v, -1, 1)
  return link(x, dest)
}
function filter(mode, freq, q, dest) {
  let f = ac.createBiquadFilter()
  f.type = mode
  f.frequency.value = freq
  f.Q.value = q
  return link(f, dest)
}
function slow(param, target, t = 0.24) {
  param.setTargetAtTime(target, ac.currentTime, t)
}
function field(type, hz, Q, rate, out = air) {
  let spatial = pan(0, out),
    level = gain(0.00001, gain(0.49, spatial)),
    f = filter(type, hz, Q, level),
    src = ac.createBufferSource()
  src.buffer = noise
  src.loop = true
  src.playbackRate.value = rate
  link(src, f)
  src.start(0, rng() * 4)
  return { spatial, level, f }
}
export function audioSettings(v, m, b) {
  volume = v
  musicLevel = m
  mute = b
  if (!ac) return
  slow(main.gain, b ? 0 : v, 0.074)
  slow(music.gain, m, 0.22)
}
export function soundStart() {
  if (!window.AudioContext) return
  if (ac) {
    ac.resume()
    return
  }
  ac = new AudioContext()
  const guard = ac.createDynamicsCompressor()
  guard.threshold.value = -14
  guard.knee.value = 12
  guard.ratio.value = 5
  guard.attack.value = 0.012
  guard.release.value = 0.28
  guard.connect(ac.destination)
  main = gain(0, guard)
  scoreMix = gain(1, main)
  music = gain(musicLevel, scoreMix)
  air = gain(0.01, main)
  outside = gain(1, air)
  const verb = ac.createConvolver(),
    ir = ac.createBuffer(2, ac.sampleRate * 3.1, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    let a = ir.getChannelData(ch)
    for (let i = 0; i < a.length; i++) a[i] = i < 1900 ? 0 : (rng() * 2 - 1) * (1 - i / a.length) ** 3.6
  }
  verb.buffer = ir
  link(verb, main)
  send = gain(0.43, verb)
  scoreMix.connect(send)
  outdoorCalls = gain(1, outside)
  outdoorCalls.connect(send)
  noise = ac.createBuffer(2, ac.sampleRate * 7, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    let a = noise.getChannelData(ch)
    for (let i = 0; i < a.length; i++) a[i] = rng() * 2 - 1
  }
  wind = field('lowpass', 239, 0.42, 0.78)
  gust = field('bandpass', 465, 1.87, 0.75)
  leaf = field('bandpass', 2980, 0.56, 0.63, outside)
  fall = field('lowpass', 1190, 0.35, 0.96)
  hiss = field('bandpass', 5100, 0.73, 1.03)
  brook = field('bandpass', 970, 0.61, 0.68, outside)
  ripple = field('bandpass', 3600, 0.39, 0.86, outside)
  lake = field('lowpass', 627, 0.43, 0.48)
  rain = field('highpass', 2130, 0.34, 0.92, outside)
  roof = field('bandpass', 542, 1.15, 0.82, outside)
  ember = field('bandpass', 416, 0.73, 0.53, outside)
  breath = field('bandpass', 820, 1.37, 0.64)
  ac.resume()
  audioSettings(volume, musicLevel, mute)
}
export function duck(paused = false) {
  if (ac) slow(air.gain, paused ? 0.27 : 1, 0.45)
}
function amp(vol, at, attack, decay, out) {
  let node = gain(0.00001, out)
  let a = node.gain
  a.setValueAtTime(0.00001, at)
  a.linearRampToValueAtTime(Math.max(0.00002, vol), at + attack)
  a.exponentialRampToValueAtTime(0.00001, at + attack + decay)
  return node
}
function note(freq, end, vol, at, dur, out, type = 'sine', attack = 0.015) {
  let osc = ac.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(freq, at)
  osc.frequency.exponentialRampToValueAtTime(end, at + dur * 0.74)
  link(osc, amp(vol, at, attack, dur, out))
  osc.start(at)
  osc.stop(at + dur + attack + 0.03)
  return osc
}
function puff(hz, q, vol, at, dur, out, attack = 0.011, mode = 'bandpass') {
  let src = ac.createBufferSource()
  src.buffer = noise
  src.playbackRate.value = 0.68 + rng() * 0.49
  link(src, filter(mode, hz, q, amp(vol, at, attack, dur, out)))
  src.start(at, rng() * 2)
  src.stop(at + attack + dur + 0.02)
}
function pluck(freq, v, t, out, p = 0) {
  let dest = pan(p, out)
  for (let [ratio, str, len] of [
    [1, 1, 3.8],
    [2.001, 0.32, 1.73],
    [3.002, 0.154, 1.27],
    [4.006, 0.052, 0.57],
    [5.01, 0.028, 0.45],
  ]) {
    note(freq * ratio * 1.001, freq * ratio, v * str, t, len, dest, 'sine', 0.009 + ratio * 0.002)
  }
  puff(1700, 1.9, v * 0.07, t, 0.122, dest)
}
function score(t) {
  const bass = [146.832, 109.999, 130.81, 97.998, 146.832, 123.47, 98, 110][bar % 8]
  let pattern = [
    [293.66, 440, 587.33, 659.26],
    [329.63, 440, 493.88, 659.26],
    [261.63, 392, 587.33, 523.25],
    [293.66, 392, 493.88, 587.33],
  ][bar % 4]
  let out = filter('lowpass', 710, 0.39, music)
  for (let f of [bass * 0.5, bass, bass * 1.5]) {
    let s = pan(rng() - 0.5, out)
    note(f * 0.998, f, 0.054, t, 8.9, s, 'triangle', 2.45)
    note(f * 1.003, f * 1.0001, 0.038, t, 10.4, s, 'sine', 2.75)
  }
  for (let j = 0; j < 4; j++)
    if (rng() > 0.27 || j === 0)
      pluck(
        pattern[j],
        0.057 + rng() * 0.032,
        t + 0.13 + [0, 1.041, 2.77, 3.46][j],
        music,
        (rng() - 0.5) * 1.12
      )
  bar++
  noteAt = t + (bar % 4 === 0 ? 16.65 : 5.54)
}
function direction(x, z, p = listener) {
  let dx = x - p.x,
    dz = z - p.z
  return (Math.cos(p.yaw) * dx - Math.sin(p.yaw) * dz) / Math.max(1, hyp(dx, dz))
}
function bird(t) {
  let hz = 1680 + rng() * 835,
    side = pan(rng() * 1.8 - 0.9, outdoorCalls)
  let call = Math.floor(rng() * 3)
  for (let i = 0; i < 3 + call; i++) {
    let a = t + i * (0.149 + 0.036 * call),
      len = 0.132 + rng() * 0.112
    let f = hz * [0.87, 1.16, 1.28, 0.96, 0.98][i]
    let o = note(f * 1.11, f * 0.76, 0.034 + rng() * 0.024, a, len, side, 'sine', 0.021)
    o.frequency.setValueAtTime(f, a)
    o.frequency.exponentialRampToValueAtTime(f * (i === 0 ? 1.39 : 1.13), a + len * 0.34)
    o.frequency.exponentialRampToValueAtTime(f * 0.86, a + len)
    note(f * 2, f * 1.76, 0.0051, a, len * 0.73, side)
  }
}
export function encounterSound(kind, p, source) {
  if (!ac || mute) return
  const t = ac.currentTime
  const dist = hyp(source.x - p.x, source.z - p.z)
  const out = pan(direction(source.x, source.z, p) * 0.85, air)
  if (stone && p.underground) out.connect(stone)
  if (kind === 'hit') {
    note(116, 35, 0.29, t, 0.54, out)
    puff(296, 0.6, 1.16, t, 0.38, out, 0.004)
    puff(1240, 0.74, 0.39, t, 0.18, out)
  } else if (kind === 'wings') {
    const v = ss(27, 1, dist)
    puff(154, 0.69, 0.97 * v, t, 0.62, out, 0.12)
    puff(720, 0.93, 0.26 * v, t + 0.11, 0.59, out, 0.19)
  } else if (kind === 'rage' || kind === 'snarl') {
    const throat = filter('lowpass', 640, 0.75, out)
    // Two ragged bursts for the initial roar, one for each turn.
    for (const delay of kind === 'rage' ? [0, 0.52] : [0]) {
      const start = t + delay
      puff(265, 1.4, 1.2, start, 0.81, out, 0.068)
      puff(928, 1.3, 0.29, start + 0.08, 0.56, out, 0.09)
      for (let i = 0; i < 9; i++) {
        const f = 118 + 28 * Math.sin(i * 0.49) + rng() * 12
        note(f, 49, 0.105, start + i * 0.052, 0.32, throat, 'sawtooth', 0.025)
        note(f * 0.52, 33, 0.072, start + i * 0.052, 0.28, throat, 'triangle', 0.016)
      }
    }
  } else if (kind === 'charge' || kind === 'rush' || kind === 'pursuit') {
    const stride = kind === 'rush' ? 0.105 : 0.167
    const count = kind === 'pursuit' ? 3 : 5
    for (let i = 0; i < count; i++) {
      const beat = t + stride * i
      note(91, 48, 0.094, beat, 0.27, out)
      puff(235, 0.51, 0.44, beat, 0.23, out)
    }
  } else if (kind === 'fire') {
    note(148, 42, 0.17, t, 0.9, out)
    for (let i = 0; i < 7; i++) {
      puff(268 + rng() * 115, 0.65, 0.9, t + i * 0.138, 0.62, out, 0.09)
      puff(1280 + rng() * 770, 0.74, 0.24, t + i * 0.138, 0.4, out, 0.064)
    }
  } else if (kind === 'roar' || kind === 'inhale') {
    const dragon = kind === 'inhale'
    const throat = filter('lowpass', dragon ? 580 : 426, 1.2, out)
    const hz = dragon ? 52 : 93
    for (let i = 0; i < 16; i++) {
      const f = hz * (1 + 0.35 * Math.sin(i * 0.27) + 0.14 * rng())
      note(f, f * 0.72, 0.077, t + i * 0.061, 0.31, throat, 'sawtooth', 0.038)
    }
    puff(251, 1.34, 1.35, t, 1.6, out, 0.21)
    puff(dragon ? 1230 : 490, 0.91, 0.44, t + 0.19, 0.84, out, dragon ? 0.92 : 0.24)
  }
}

export function creature(k, x, z) {
  if (!ac || !listener || mute || listener.cave > 0.45) return
  let t = ac.currentTime,
    s = pan(direction(x, z), outdoorCalls),
    v = ss(42, 1, hyp(x - listener.x, z - listener.z))
  if (k === 1) {
    puff(161, 1.54, 0.9 * v, t, 1.7, s, 0.16)
    for (let i = 0; i < 8; i++)
      note(87 - i * 2.7, 53, 0.052 * v, t + 0.088 * i, 0.26, s, 'triangle', 0.043)
  } else if (k === 4) {
    for (let i = 0; i < 2; i++) {
      let bark = filter('lowpass', 985, 0.58, s)
      note(612, 342, 0.041 * v, t + i * 0.31, 0.324, bark, 'triangle', 0.013)
      puff(817, 0.87, 0.15 * v, t + i * 0.31, 0.214, bark, 0.026)
    }
  } else if (k === 2) {
    let out = filter('lowpass', 925, 0.5, s)
    let o = note(350, 179, 0.086 * v, t, 1.02, out, 'sawtooth', 0.174)
    o.frequency.exponentialRampToValueAtTime(384, t + 0.31)
    puff(861, 1.4, 0.15 * v, t, 0.79, s, 0.09)
  } else {
    puff(682, 1.29, 0.21 * v, t, 0.54, s, 0.05)
    note(k === 0 ? 422 : 1130, k === 0 ? 205 : 835, 0.023 * v, t, 0.45, s, 'triangle', 0.027)
  }
}
export function stepSound(p, climb, run, wet) {
  if (!ac || mute) return
  let { x, z } = p,
    t = ac.currentTime,
    h = p.feet ?? ground(x, z),
    s = pan(count++ % 2 ? 0.13 : -0.13, air),
    k = run ? 1.14 : 0.89
  let underground = p.cave > 0.1,
    soft = h > 158 && !underground,
    rock = h > 89 || climb || underground,
    plank = deck(x, z) > h - 0.08 || (h > 46 && hyp(x + 180, z - 175) < 5.5)
  if (stone && p.cave > 0) s.connect(stone)
  if (wet && !underground) {
    puff(984, 0.7, 0.39, t, 0.62, s, 0.043)
    for (let i = 0; i < 6; i++)
      note(240 + rng() * 410, 764 + rng() * 490, 0.021, t + rng() * 0.154, 0.19, s)
  } else if (plank && !underground) {
    note(135 + rng() * 25, 78, 0.075 * k, t, 0.318, s)
    note(245, 188, 0.027 * k, t, 0.188, s, 'triangle')
    puff(520, 0.4, 0.42 * k, t, 0.21, s)
  } else {
    note(98 + rng() * 23, 42, 0.059 * k, t, 0.21, s)
    puff(187, 0.67, 0.67 * k, t, 0.235, s, 0.018)
    puff(
      soft ? 2460 : rock ? 1870 : trail(x, z) < 1.86 ? 1480 : 3810,
      0.51,
      soft ? 0.17 : rock ? 0.115 : 0.127,
      t + 0.041,
      climb ? 0.43 : 0.26,
      s,
      0.023
    )
    for (let i = 0; i < (soft ? 11 : 6); i++)
      puff((rock ? 1390 : 2650) + rng() * 1740, 1.36, 0.063, t + rng() * 0.123, 0.065 + rng() * 0.072, s)
    if (climb) {
      puff(630, 1.9, 0.105, t + 0.19, 0.39, s, 0.052)
      if (p.chain) {
        let pitch = 960 + rng() * 270
        for (let i = 0; i < 2; i++) {
          note(pitch * (1 + i * 0.047), pitch, 0.013, t + 0.09 * i, 0.35, s, 'sine', 0.003)
          note(pitch * 2.35, pitch * 2.34, 0.009, t + 0.08 * i, 0.216, s, 'sine', 0.002)
        }
      }
    }
  }
}
export function bell(big = false) {
  if (!ac) return
  let t = ac.currentTime,
    dest = gain(1, air)
  dest.connect(send)
  let list = big ? [146.83, 220, 293.66, 440, 493.88, 587.33, 880, 1174.66] : [587.33, 880]
  list.forEach((f, i) =>
    pluck(
      f,
      (big ? 0.105 : 0.042) / (1 + i * 0.12),
      t + i * (big ? 0.315 : 0.21),
      dest,
      Math.sin(i) * 0.27
    )
  )
}
function fieldAt(ch, v, x, z) {
  slow(ch.level.gain, v)
  if (x !== undefined) slow(ch.spatial.pan, direction(x, z) * 0.82, 0.12)
}

// Two early wall returns feed the existing stereo impulse. No feedback loop,
// extra convolution, or new delay line for each footstep.
function rockReflections() {
  const input = gain(0, gain(1.48, send))
  for (const [seconds, side, level, cutoff] of [
    [0.063, -0.62, 0.34, 3850],
    [0.162, 0.71, 0.21, 2130],
  ]) {
    const delay = ac.createDelay(0.2)
    delay.delayTime.value = seconds
    const reflected = gain(level, pan(side, air))
    reflected.connect(send)
    input.connect(delay)
    delay.connect(filter('lowpass', cutoff, -3, reflected))
  }
  return input
}

function cavern(t, depth, x, y, z, pool) {
  if (!stone) stone = rockReflections()
  const chamber = ss(30, 4, hyp(x - 244, z + 95, y - 21))
  slow(stone.gain, depth * (0.63 + 0.22 * chamber + 0.35 * pool), 0.13)
  if (mute || t < cavernAt) return
  const wet = Math.max(chamber, pool)
  cavernAt = t + (0.72 + rng() * 2.85) * (1 - 0.65 * wet)
  const targetX = chamber > 0 ? 244 : pool > 0 ? 108 : x
  const targetZ = chamber > 0 ? -95 : pool > 0 ? -119 : z
  const side = direction(targetX + rng() * 12 - 6, targetZ + rng() * 12 - 6)
  const drop = pan(side * 0.86, air)
  drop.connect(stone)
  const intensity = depth * (0.46 + wet * 0.34) * (0.61 + rng() * 0.66)
  const hz = (0.72 + rng() * 0.77) * (pool > 0.4 ? 395 : 795)
  // A short splash, then a bubble contracting under the surface.
  puff(3150, 0.58, intensity * 0.093, t, 0.077, drop, 0.001)
  note(hz, hz * 2.36, intensity * 0.057, t + 0.009, 0.234, drop, 'sine', 0.004)
  note(hz * 1.87, hz * 3.26, intensity * 0.014, t + 0.012, 0.121, drop, 'sine', 0.001)
  if (rng() < 0.28 + chamber * 0.24) {
    note(hz * 1.21, hz * 2.64, intensity * 0.029, t + 0.18 + rng() * 0.17, 0.152, drop, 'sine', 0.002)
  }
}

function hearth(t, strength, camping, wet) {
  const x = camping ? 66 : 62,
    z = camping ? 291 : 39
  const damp = camping ? wet : 0
  const flutter = 0.91 + 0.12 * Math.sin(t * 3.91) + 0.08 * Math.cos(t * 8.29)
  fieldAt(ember, 0.39 * strength * flutter * (1 - damp * 0.26), x, z)
  if (mute || strength < 0.03) return
  if (t > sparkAt) {
    const crack = rng() < 0.22
    sparkAt = t + (0.049 + rng() * 0.36) * (1 + damp * 0.32)
    const side = pan(direction(x + rng() - 0.5, z + rng() - 0.5) * 0.82, outside)
    const v = strength * (0.53 + 0.45 * rng())
    puff(1460 + 1520 * rng(), 0.79, 0.19 * v, t, 0.084, side, 0.001)
    if (crack) {
      puff(355 + rng() * 258, 1.6, 0.43 * v, t + 0.003, 0.24, side, 0.004)
      puff(3460, 0.82, 0.13 * v, t + 0.039 + rng() * 0.046, 0.068, side, 0.001)
    }
  }
  if (damp > 0.13 && t > sizzleAt) {
    sizzleAt = t + (0.23 + rng() * 1.43) / damp
    const side = pan(direction(x, z) * 0.84, outside)
    puff(5450, 0.77, strength * damp * 0.092, t, 0.4 + rng() * 0.35, side, 0.021)
  }
}

export function landscape(p, weather, dt, night = 0) {
  if (!ac) return
  listener = p
  let t = ac.currentTime,
    { x, z } = p,
    y = p.feet ?? ground(x, z),
    high = ss(47, 207, y),
    indoor = +(Math.abs(x - 62) < 6.9 && z < 46 && z > 37.9),
    depth = clamp(p.cave || 0),
    world = 1 - indoor * 0.81
  // Soften the outside layer at both portals. The waterfall is mixed separately
  // below so its increasing level points the way to the exit behind the cascade.
  slow(outside.gain, (1 - depth) ** 2, 0.16)
  slow(outdoorCalls.gain, 1 - depth)
  slow(scoreMix.gain, 1 - depth * 0.61, 0.75)
  const pool = depth ? ss(36, 7, hyp(x - 108, z + 119, y - 1.5)) : 0
  if (depth > 0) cavern(t, depth, x, y, z, pool)
  else if (stone) slow(stone.gain, 0)
  let breeze =
    0.654 + 0.194 * Math.sin(t * 0.493) + 0.105 * Math.sin(t * 1.5) + 0.086 * Math.cos(t * 2.7)
  let cascade = ss(110, 1, hyp(x + 21, z + 91, y * 0.61)),
    bank = ss(39, 7, Math.abs(hyp(x + 3, z) - 78))
  let rz = clamp(z, 74, 360),
    rx = riverX(rz),
    d = hyp(x - rx, z - rz, y - riverY(rz))
  let cz = clamp(z, -175, -97),
    cx = creekX(cz),
    d2 = hyp(x - cx, z - cz, y - creekY(cz))
  if (d2 < d) {
    d = d2
    rx = cx
    rz = cz
  }
  let river = ss(44, 4, d)
  let hutFire = ss(13, 0, hyp(x - 62, z - 39)),
    campFire = ss(14, 0, hyp(x - 66, z - 291))
  let pond = ss(53, 12, hyp(x - 185, z - 171)),
    tower = ss(22, 4, hyp(x + 180, z - 175)),
    gate = ss(30, 7, hyp(x - 203, z + 57))
  if (pond > 0 && t > frogAt && !mute && depth < 0.5) {
    frogAt = t + 0.65 + rng() * 2.13
    let s = pan(0.8 * direction(185 + (rng() - 0.5) * 35, 171 + (rng() - 0.5) * 27), outside)
    let f = 245 + rng() * 125
    for (let i = 0; i < 6; i++)
      note(
        f * (1.16 - i * 0.012),
        f * (1 - i * 0.01),
        0.026 * pond,
        t + 0.047 * i,
        0.102,
        s,
        'triangle',
        0.013
      )
  }
  if (tower > 0 && t > beamAt && !mute) {
    beamAt = t + 1.7 + rng() * 3.24
    let s = pan(rng() - 0.5, air)
    puff(540, 5, 0.075 * tower, t, 0.58, s)
    for (let i = 0; i < 7; i++)
      note(230 + i * 9, 250, 0.014 * tower, t + i * 0.029, 0.12, s, 'triangle', 0.014)
  }
  let wet = weather * ss(158, 89, y),
    cover = +(
      indoor ||
      (Math.abs(x - 62) < 7.69 && z < 49.3 && z > 37.3) ||
      (Math.abs(x - 70) < 2 && Math.abs(z - 290) < 2.2)
    )
  fieldAt(rain, wet * (cover ? 0.016 : 0.083))
  fieldAt(roof, wet * (cover ? 0.39 : 0.085))
  if (wet > 0.12 && t > dripAt && depth < 0.8 && !mute) {
    dripAt = t + 0.022 + rng() * 0.108
    let s = pan(rng() * 1.74 - 0.87, outside)
    puff(cover ? 413 + rng() * 314 : 2690 + rng() * 2645, 1.1, wet * 0.104, t, 0.094, s, 0.002)
    if (cover) note(183 + rng() * 341, 119, 0.016 * wet, t, 0.089, s)
  }
  if (weather > 0.62 && t > thunderAt && !mute) {
    thunderAt = t + 29 + rng() * 45
    let rumble = pan(rng() - 0.5, outside)
    puff(92, 0.82, 0.404, t, 3.8, rumble, 0.45, 'lowpass')
    puff(62, 1.72, 0.34, t + 0.82, 4.91, rumble, 0.76, 'lowpass')
  }
  fieldAt(wind, world * ((1 - depth) * (0.233 + high * 0.49 + weather * 0.24) + depth * 0.15) * breeze)
  slow(wind.f.frequency, 239 - 113 * depth)
  fieldAt(
    gust,
    world *
      ((1 - depth) * (0.064 + 0.214 * high + 0.165 * weather + 0.148 * gate + 0.094 * tower) +
        0.095 * depth) *
      breeze ** 2
  )
  slow(
    gust.f.frequency,
    (1 - depth) * (355 + 322 * breeze + high * 150 - gate * 301) + depth * (161 + 65 * breeze),
    0.46
  )
  slow(gust.spatial.pan, Math.sin(t * 0.28) * 0.43)
  fieldAt(leaf, (1 - high) * world * (0.016 + 0.026 * breeze ** 2 + 0.009 * Math.sin(t * 0.4)))
  const portal = ss(59, 5, hyp(x + 21, z + 94, y * 0.62))
  fieldAt(fall, cascade * 0.678 * (1 - depth * (1 - 0.66 * portal)), -21, -91)
  fieldAt(hiss, cascade * 0.149 * (1 - depth * (1 - 0.41 * portal)), -21, -91)
  fieldAt(brook, river * 0.28, rx, rz)
  fieldAt(ripple, river * 0.111, rx, rz)
  // Reuse the lake bed in the pool chamber. No extra looping voices.
  fieldAt(
    lake,
    (1 - depth) * world * Math.max(bank, pond) * (0.118 + 0.054 * Math.sin(t * 1.77)) +
      depth * pool * (0.17 + 0.04 * Math.sin(t * 0.84)),
    pool ? 108 : pond ? 185 : 0,
    pool ? -119 : pond ? 171 : 0
  )
  hearth(t, Math.max(hutFire, campFire), campFire > hutFire, wet)
  fieldAt(breath, ss(0.76, 0.15, p.stamina) * (0.19 + 0.16 * Math.sin(t * 3.87)))
  if (t > noteAt && !mute) score(t + 0.02)
  if (t > chirpAt && !mute && depth < 0.45) {
    chirpAt = t + 2.55 + rng() * 3.32
    if (high < 0.53 && !indoor && wet < 0.49) {
      if (night < 0.5) {
        bird(t)
        if (rng() > 0.57) bird(t + 0.94 + rng() * 0.48)
      } else {
        let side = pan(rng() * 1.7 - 0.85, outdoorCalls)
        if (rng() < 0.25) {
          note(467, 396, 0.045, t, 0.53, side, 'sine', 0.115)
          note(434, 357, 0.036, t + 0.77, 0.91, side, 'sine', 0.16)
        } else
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 4; i++) note(3790, 4070, 0.007, t + j * 0.68 + i * 0.046, 0.036, side)
      }
    }
  }
  if ((river > 0.3 || bank > 0.48 || pond > 0.33) && t > splashAt && depth < 0.5 && !mute) {
    splashAt = t + 0.07 + rng() * 0.62
    let s = pan((rng() - 0.5) * 1.7, outside)
    let f = 350 + rng() * 825
    note(f, f * 1.72, 0.008 * world * (bank + river + pond), t, 0.139, s)
  }
}
export function shutter() {
  if (!ac) return
  let t = ac.currentTime
  for (let lag of [0, 0.088]) {
    puff(2242, 0.54, 0.29, t + lag, 0.068, air, 0.002)
    note(244, 136, 0.117, t + lag, 0.063, air, 'triangle', 0.003)
  }
}
