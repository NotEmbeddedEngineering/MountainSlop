import { hyp, clamp, ss, riverX, riverY, creekX, creekY, ground, deck, trail } from './terrain.js'
let ac,
  main,
  music,
  air,
  send,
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
function field(type, hz, Q, rate) {
  let spatial = pan(0, air),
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
  music = gain(musicLevel, main)
  air = gain(0.01, main)
  const verb = ac.createConvolver(),
    ir = ac.createBuffer(2, ac.sampleRate * 3.1, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    let a = ir.getChannelData(ch)
    for (let i = 0; i < a.length; i++) a[i] = i < 1900 ? 0 : (rng() * 2 - 1) * (1 - i / a.length) ** 3.6
  }
  verb.buffer = ir
  link(verb, main)
  send = gain(0.43, verb)
  music.connect(send)
  noise = ac.createBuffer(2, ac.sampleRate * 7, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    let a = noise.getChannelData(ch)
    for (let i = 0; i < a.length; i++) a[i] = rng() * 2 - 1
  }
  wind = field('lowpass', 239, 0.42, 0.78)
  gust = field('bandpass', 465, 1.87, 0.75)
  leaf = field('bandpass', 2980, 0.56, 0.63)
  fall = field('lowpass', 1190, 0.35, 0.96)
  hiss = field('bandpass', 5100, 0.73, 1.03)
  brook = field('bandpass', 970, 0.61, 0.68)
  ripple = field('bandpass', 3600, 0.39, 0.86)
  lake = field('lowpass', 627, 0.43, 0.48)
  rain = field('highpass', 2130, 0.34, 0.92)
  roof = field('bandpass', 542, 1.15, 0.82)
  ember = field('bandpass', 563, 0.57, 0.53)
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
function direction(x, z) {
  let p = listener,
    dx = x - p.x,
    dz = z - p.z
  return (Math.cos(p.yaw) * dx - Math.sin(p.yaw) * dz) / Math.max(1, hyp(dx, dz))
}
function bird(t) {
  let hz = 1680 + rng() * 835,
    side = pan(rng() * 1.8 - 0.9, air)
  side.connect(send)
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
export function creature(k, x, z) {
  if (!ac || !listener) return
  let t = ac.currentTime,
    s = pan(direction(x, z), air),
    v = ss(42, 1, hyp(x - listener.x, z - listener.z))
  s.connect(send)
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
  if (!ac) return
  let { x, z } = p,
    t = ac.currentTime,
    h = ground(x, z),
    s = pan(count++ % 2 ? 0.13 : -0.13, air),
    k = run ? 1.14 : 0.89
  let soft = h > 158,
    rock = h > 89 || climb,
    plank = deck(x, z) > h - 0.08
  if (wet) {
    puff(984, 0.7, 0.39, t, 0.62, s, 0.043)
    for (let i = 0; i < 6; i++)
      note(240 + rng() * 410, 764 + rng() * 490, 0.021, t + rng() * 0.154, 0.19, s)
  } else if (plank) {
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
export function landscape(p, weather, dt, night = 0) {
  if (!ac) return
  listener = p
  let t = ac.currentTime,
    { x, z } = p,
    y = ground(x, z),
    high = ss(47, 207, y),
    indoor = +(Math.abs(x - 62) < 6.9 && z < 46 && z > 37.9),
    world = 1 - indoor * 0.81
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
  let inHut = hyp(x - 62, z - 39),
    fire = Math.max(ss(13, 0, inHut), ss(14, 0, hyp(x - 66, z - 291)))
  let pond = ss(53, 12, hyp(x - 185, z - 171)),
    tower = ss(22, 4, hyp(x + 180, z - 175)),
    gate = ss(30, 7, hyp(x - 203, z + 57))
  if (pond > 0 && t > frogAt) {
    frogAt = t + 0.65 + rng() * 2.13
    let s = pan(0.8 * direction(185 + (rng() - 0.5) * 35, 171 + (rng() - 0.5) * 27), air)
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
  if (tower > 0 && t > beamAt) {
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
  if (wet > 0.12 && t > dripAt) {
    dripAt = t + 0.022 + rng() * 0.108
    let s = pan(rng() * 1.74 - 0.87, air)
    puff(cover ? 413 + rng() * 314 : 2690 + rng() * 2645, 1.1, wet * 0.104, t, 0.094, s, 0.002)
    if (cover) note(183 + rng() * 341, 119, 0.016 * wet, t, 0.089, s)
  }
  if (weather > 0.62 && t > thunderAt) {
    thunderAt = t + 29 + rng() * 45
    let rumble = pan(rng() - 0.5, air)
    puff(92, 0.82, 0.404, t, 3.8, rumble, 0.45, 'lowpass')
    puff(62, 1.72, 0.34, t + 0.82, 4.91, rumble, 0.76, 'lowpass')
  }
  fieldAt(wind, world * (0.233 + high * 0.49 + weather * 0.24) * breeze)
  fieldAt(
    gust,
    world * (0.064 + 0.214 * high + 0.165 * weather + 0.148 * gate + 0.094 * tower) * breeze ** 2
  )
  slow(gust.f.frequency, 355 + 322 * breeze + high * 150 - gate * 301, 0.46)
  slow(gust.spatial.pan, Math.sin(t * 0.28) * 0.43)
  fieldAt(leaf, (1 - high) * world * (0.016 + 0.026 * breeze ** 2 + 0.009 * Math.sin(t * 0.4)))
  fieldAt(fall, cascade * 0.678, -21, -91)
  fieldAt(hiss, cascade * 0.149, -21, -91)
  fieldAt(brook, river * 0.28, rx, rz)
  fieldAt(ripple, river * 0.111, rx, rz)
  fieldAt(
    lake,
    world * Math.max(bank, pond) * (0.118 + 0.054 * Math.sin(t * 1.77)),
    pond ? 185 : 0,
    pond ? 171 : 0
  )
  fieldAt(ember, 0.37 * fire, inHut < 14 ? 62 : 66, inHut < 14 ? 39 : 291)
  fieldAt(breath, ss(0.76, 0.15, p.stamina) * (0.19 + 0.16 * Math.sin(t * 3.87)))
  if (t > noteAt && !mute) score(t + 0.02)
  if (t > chirpAt) {
    chirpAt = t + 2.55 + rng() * 3.32
    if (high < 0.53 && !indoor && wet < 0.49) {
      if (night < 0.5) {
        bird(t)
        if (rng() > 0.57) bird(t + 0.94 + rng() * 0.48)
      } else {
        let side = pan(rng() * 1.7 - 0.85, air)
        if (rng() < 0.25) {
          side.connect(send)
          note(467, 396, 0.045, t, 0.53, side, 'sine', 0.115)
          note(434, 357, 0.036, t + 0.77, 0.91, side, 'sine', 0.16)
        } else
          for (let j = 0; j < 4; j++)
            for (let i = 0; i < 4; i++) note(3790, 4070, 0.007, t + j * 0.68 + i * 0.046, 0.036, side)
      }
    }
  }
  if (fire > 0.03 && t > sparkAt) {
    sparkAt = t + 0.04 + rng() * 0.366
    puff(2180, 0.68, 0.23 * fire, t, 0.079, air, 0.002)
  }
  if ((river > 0.3 || bank > 0.48 || pond > 0.33) && t > splashAt) {
    splashAt = t + 0.07 + rng() * 0.62
    let s = pan((rng() - 0.5) * 1.7, air)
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
