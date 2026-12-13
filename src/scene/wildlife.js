import * as T from 'three'
import {
  random,
  ss,
  mix,
  hyp,
  clamp,
  height,
  slope,
  water,
  ground,
  dist,
  hut,
} from '../world/terrain.js'
import { Batch } from '../render/batch.js'
import { scene, camera, geometry, U, basic } from '../render/view.js'
export const species = [
  {
    id: 'deer',
    name: 'Sarna',
    desc: 'Na skraju polany zatrzymała się z uniesioną głową. Zanim uciekła w świerki, zobaczyłem jasną plamę pod ogonem.',
    hint: 'Na łące między kładką a schroniskiem.',
  },
  {
    id: 'bear',
    name: 'Niedźwiedź brunatny',
    desc: 'Wysoki garb poruszał się powoli ponad trawami. Z tej odległości słychać było niskie pomruki.',
    hint: 'Przy zachodnim brzegu stawu lub w zakolu potoku.',
  },
  {
    id: 'lynx',
    name: 'Ryś',
    desc: 'Zdradziły go czarne pędzelki na uszach. Przemykał między głazami tak cicho, że prawie udało mu się zniknąć.',
    hint: 'Wśród świerków na północ od schroniska i na hali.',
  },
  {
    id: 'goat',
    name: 'Kozica',
    desc: 'Kilka pewnych kroków i już stała na następnej półce. Z dołu ściana wydawała się zupełnie pionowa.',
    hint: 'Na skalnych półkach nad Halą Świstaków.',
  },
  {
    id: 'fox',
    name: 'Lis rudy',
    desc: 'Biały koniec ogona mignął nad trawą. Lis przystanął przy trzcinach, nasłuchiwał przez chwilę i ruszył dalej.',
    hint: 'Blisko pomostu nad Żabim Stawkiem lub na polanie pod wieżą.',
  },
]
const rng = random(129),
  black = 0x211c1b,
  cream = 0xf5ddb7,
  white = 0xffeed9
const beasts = [],
  birds = [],
  flies = []
function critter(k, x, z, yaw, s) {
  const bear = k === 1,
    deer = k === 0,
    cat = k === 2,
    goat = k === 3,
    fox = k === 4,
    hoof = deer || goat
  const fur = [0xcb7739, 0x68422c, 0xcf8947, 0x846448, 0xe36124][k],
    shade = [0x944c26, 0x42291d, 0x965628, 0x453526, 0x552f21][k]
  const H = [0.88, 0.89, 0.53, 0.78, 0.472][k],
    L = [0.615, 0.94, 0.52, 0.56, 0.47][k],
    W = [0.233, 0.49, 0.224, 0.247, 0.165][k]
  const root = new T.Group(),
    spine = new T.Group(),
    head = new T.Group(),
    legs = [],
    body = new Batch(),
    m = new Batch()
  scene.add(root)
  root.add(spine)
  spine.add(head)
  root.scale.setScalar(s)
  const belly = bear ? 0.56 : hoof ? 0.3 : 0.232
  body.rock(0, H, 0, W, belly, L, fur)
  body.rock(0, H + 0.05, -L * 0.61, W * 0.93, belly * 0.88, L * 0.53, fur)
  body.rock(0, H + 0.05, L * 0.56, W * 1.03, belly * 0.99, L * 0.57, fur)
  if (bear) {
    body.rock(0, H + 0.29, L * 0.47, 0.483, 0.456, 0.542, fur)
    body.rock(0, H - 0.1, L * 0.78, 0.47, 0.435, 0.489, shade)
  } else {
    body.rock(0, H - 0.115, 0, W * 0.855, belly * 0.72, L * 0.77, cat || fox ? cream : 0xe8b074)
    body.rock(0, H + 0.025, -L * 0.998, W * 0.78, 0.195, 0.093, deer ? white : cream)
  }
  let tail = null
  if (fox) {
    let brush = new Batch()
    brush.rock(0, -0.12, -0.304, 0.128, 0.145, 0.422, fur, -0.39)
    brush.gem(0, -0.212, -0.641, 0.084, 0.093, 0.173, white, -0.16)
    tail = brush.mesh(basic, spine)
    tail.position.set(0, H + 0.072, -0.424)
  }
  if (cat) {
    body.rock(0, H, -L * 1.15, 0.058, 0.086, 0.18, shade, -0.35)
    body.gem(0, H - 0.057, -L * 1.424, 0.063, 0.071, 0.097, black)
    for (let i = 0; i < 42; i++) {
      let t = rng() * 1.53 - 0.76,
        a = rng() * 1.95 - 0.52
      body.gem(
        (i % 2 ? -1 : 1) * W * Math.cos(a) * (0.97 - 0.14 * t * t),
        H + 0.245 * Math.sin(a),
        t * L,
        0.024,
        0.021 + rng() * 0.024,
        0.039,
        0x543329
      )
    }
  }
  if (hoof) body.gem(0, H + 0.18, -L * 1.063, 0.089, 0.129, 0.091, shade, -0.58)
  head.position.set(0, H + 0.072, L * 0.66)
  let Y = hoof ? 0.55 : bear ? 0.144 : 0.206,
    Z = hoof ? 0.363 : bear ? 0.504 : 0.287,
    R = bear ? 0.32 : cat ? 0.196 : 0.154
  m.rock(
    0,
    Y * 0.48,
    Z * 0.5,
    W * 0.747,
    W * 0.82,
    Math.sqrt(Y * Y + Z * Z) * 0.718,
    fur,
    -Math.atan2(Y, Z)
  )
  if (hoof || fox)
    m.gem(0, Y * 0.48 - 0.045, Z * 0.5 + 0.086, 0.112, 0.12, fox ? 0.191 : 0.34, cream, -0.8)
  m.rock(0, Y, Z, R, R * 0.98, R * 1.1, fur)
  let len = cat ? 0.11 : bear ? 0.276 : 0.212
  m.rock(
    0,
    Y - R * 0.33,
    Z + R * 0.8 + len * 0.34,
    R * 0.717,
    R * 0.589,
    len * 0.94,
    goat ? cream : bear ? 0xbb8660 : cat || fox ? white : 0xd9a475,
    0.25
  )
  m.gem(0, Y - 0.42 * R, Z + R * 0.8 + len * 1.16, R * 0.47, R * 0.318, R * 0.382, black, 0.13)
  for (let f of [-1, 1]) {
    m.rock(f * R * 0.691, Y + R * 0.12, Z + R * 0.76, 0.032, 0.039, 0.037, black)
    m.gem(f * R * 0.695, Y + R * 0.169, Z + R * 0.87, 0.009, 0.012, 0.012, white)
    if (hoof) {
      m.rock(f * 0.14, Y + 0.148, Z - 0.056, 0.072, 0.168, 0.061, shade, -0.52, 0, -0.55 * f)
      m.gem(f * 0.145, Y + 0.157, Z - 0.008, 0.049, 0.119, 0.039, 0xd7b08e, -0.47, 0, -0.62 * f)
      if (goat) {
        m.beam([0.078 * f, Y + 0.087, Z], [0.095 * f, Y + 0.37, Z + 0.08], 0.039, black)
        m.beam([0.095 * f, Y + 0.37, Z + 0.08], [0.116 * f, Y + 0.448, Z + 0.003], 0.031, black)
        m.beam([0.116 * f, Y + 0.448, Z + 0.003], [0.124 * f, Y + 0.41, Z - 0.064], 0.023, black)
        m.rock(0.12 * f, Y, Z + 0.08, 0.042, 0.063, 0.106, black, 0.21)
      }
    } else if (bear) {
      m.rock(f * 0.218, Y + 0.269, Z - 0.068, 0.118, 0.125, 0.082, shade)
      m.gem(f * 0.213, Y + 0.271, Z - 0.024, 0.074, 0.069, 0.061, 0xa47759)
    } else {
      m.gem(0.144 * f, Y - 0.061, Z + 0.084, 0.107, 0.136, 0.092, cream, 0, 0, 0.53 * f)
      m.gem(0.135 * f, Y + 0.158, Z - 0.016, 0.079, 0.13, 0.068, shade, 0.21, 0, -0.35 * f)
      if (!fox) m.gem(0.169 * f, Y + 0.297, Z - 0.009, 0.021, 0.12, 0.022, black, 0.16, 0, -0.17 * f)
      m.gem(0.12 * f, Y + 0.089, Z + 0.116, 0.068, 0.025, 0.048, cream)
    }
    for (let rear of [-1, 1]) {
      let thigh = new T.Group(),
        shin = new T.Group(),
        b = new Batch(),
        c = new Batch(),
        h = H * 0.49,
        r = bear ? 0.157 : hoof ? 0.061 : 0.064
      thigh.position.set(f * W * 0.58, H, L * rear * 0.61)
      shin.position.set(0, -h, -rear * 0.053)
      b.rock(
        0,
        -h * 0.445,
        -rear * 0.035,
        r * 1.41,
        h * 0.77,
        r * 1.65,
        rear < 0 && !fox ? shade : fur,
        0.18 * rear
      )
      b.beam([0, 0, 0], [0, -h, -rear * 0.05], r, fur, r, true)
      c.beam([0, 0, 0], [0, -h, 0], r * 0.72, hoof || fox ? shade : fur, r * 0.75, true)
      c.gem(
        0,
        -h,
        0.028,
        r * (hoof ? 1.06 : 1.28),
        footHeight(hoof, r),
        r * 1.68,
        hoof || fox ? black : bear ? shade : cream
      )
      b.mesh(basic, thigh)
      c.mesh(basic, shin)
      spine.add(thigh)
      thigh.add(shin)
      legs.push({ thigh, shin, phase: rear * f })
    }
  }
  body.mesh(basic, spine)
  m.mesh(basic, head)
  root.userData.noShadow = true
  let g = new T.CircleGeometry(1, 14),
    o = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.268,
        depthWrite: false,
        color: 0x171820,
        side: T.DoubleSide,
      })
    )
  o.rotation.x = -Math.PI * 0.5
  o.scale.set(W * 1.6, L * 1.37, 1)
  o.position.y = 0.044
  spine.add(o)
  let a = {
    root,
    spine,
    head,
    legs,
    tail,
    k,
    H,
    x,
    z,
    x0: x,
    z0: z,
    yaw,
    s,
    phase: rng() * 5,
    until: 4 + rng() * 6,
    target: yaw,
    pace: 0,
    velocity: 0,
  }
  beasts.push(a)
}
function footHeight(hoof, r) {
  return hoof ? 0.062 : r * 0.72
}
export function wildlife() {
  critter(0, 30, 93, -1.26, 1.14)
  critter(0, 43, 78, -0.77, 1)
  critter(0, -43, 91, 0.58, 0.96)
  critter(0, -61, 82, -1.2, 1.1)
  critter(0, 65, 283, 2.4, 1.13)
  critter(1, -87, 27, 0.56, 1.18)
  critter(1, 29, 206, -0.36, 1.16)
  critter(2, 89, -8, -1.84, 1.29)
  critter(2, 51, -145, 1.16, 1.35)
  critter(2, -53, -103, 0.9, 1.25)
  critter(4, 176, 189, 0.84, 1.34)
  critter(4, -164, 187, 1.7, 1.3)
  critter(3, 77, -174, 2.75, 1.13)
  critter(3, 70, -244, 1.15, 1)
  critter(3, 41, -300, -0.5, 1.11)
  for (let i = 0; i < 15; i++) {
    let b = new Batch(),
      o = new T.Group(),
      wings = []
    b.gem(0, 0, 0, 0.12, 0.104, 0.43, 0x492c1b)
    b.gem(0, 0.042, 0.333, 0.097, 0.083, 0.15, 0xd5b26f)
    b.mesh(basic, o)
    for (let f of [-1, 1]) {
      b = new Batch()
      b.tri([0, 0.034, 0.24], [f * 0.69, 0.187, 0.18], [f * 0.54, 0.167, -0.237], 0x382a26)
      b.tri([0, 0.031, 0.24], [0, 0, -0.22], [f * 0.54, 0.167, -0.237], 0x392d28)
      for (let j = 0; j < 5; j++)
        b.tri(
          [f * 0.69, 0.187, 0.18 - j * 0.057],
          [f * (1.17 - j * 0.061), 0.15, -0.066 - j * 0.102],
          [f * 0.51, 0.17, -0.223],
          0x31231f
        )
      wings.push(b.mesh(basic, o))
    }
    scene.add(o)
    o.userData.noShadow = true
    birds.push({ o, wings })
  }
  for (let i = 0; i < 27; i++) {
    let b = new Batch()
    b.tri([0, 0, 0], [0.112, 0.056, 0.031], [0.084, 0.072, -0.056], i % 2 ? 0xffbe56 : 0xfff1de)
    b.tri([0, 0, 0], [-0.112, 0.056, 0.031], [-0.084, 0.072, -0.056], i % 2 ? 0xff9823 : 0xffebbd)
    let m = b.mesh(),
      x = 24 + (rng() - 0.5) * 53,
      z = 91 + (rng() - 0.5) * 22
    m.userData.noShadow = true
    flies.push({ m, x, z })
  }
}
function canSee(a, d, player) {
  let y = height(a.x, a.z) + a.H * a.s,
    pt = new T.Vector3(a.x, y, a.z).project(camera)
  if (pt.z > 1 || pt.z < 0 || Math.abs(pt.x) > 0.89 || Math.abs(pt.y) > 0.9) return false
  for (let i = 1; i < d - 1; i += 1.2) {
    let t = i / d,
      x = mix(player.x, a.x, t),
      z = mix(player.z, a.z, t)
    if (ground(x, z) > mix(camera.position.y, y, t) + 0.04) return false
  }
  return true
}
export function animalStep(t, dt, p, scan, register, call) {
  for (let a of beasts) {
    let { x, z, k, root, spine, legs, head } = a,
      d = hyp(p.x - x, p.z - z),
      fast = d < [6.6, 4.7, 6, 6, 6.1][k],
      home = hyp(x - a.x0, z - a.z0)
    root.visible = d < 175
    if (!root.visible) continue
    if (scan && dt > 0) {
      a.until -= dt
      if (fast) {
        a.target = Math.atan2(x - p.x, z - p.z)
        a.pace = [5.5, 2.8, 5, 4, 5.6][k]
        a.until = 0.75
      } else if (a.until <= 0) {
        a.until = 2.8 + rng() * 4.6
        a.pace = a.pace > 0.1 ? 0 : 0.45 + rng() * 0.44
        a.target = home > 8 ? Math.atan2(a.x0 - x, a.z0 - z) + (rng() - 0.5) : a.yaw + (rng() - 0.5) * 4
        if (d < 26 && rng() < 0.35) call(k, x, z)
      }
      const magnification = Math.tan((34 * Math.PI) / 180) / Math.tan((camera.fov * Math.PI) / 360)
      const reach = p.zoom ? Math.min(165, 27 + 12 * magnification) : 27
      if (d < reach && canSee(a, d, p)) register(species[k], a)
    }
    if (home > 17.5 && !fast) {
      a.target = Math.atan2(a.x0 - x, a.z0 - z)
      a.pace = 1.12
    }
    a.yaw +=
      Math.atan2(Math.sin(a.target - a.yaw), Math.cos(a.target - a.yaw)) *
      Math.min(1, dt * (fast ? 6 : 2.9))
    a.velocity = mix(a.velocity, a.pace, clamp(dt * 3.1))
    let u = Math.sin(a.yaw),
      v = Math.cos(a.yaw),
      step = a.velocity * dt,
      nx = x + u * step,
      nz = z + v * step
    if (
      water(nx, nz) < height(nx, nz) - 0.01 &&
      slope(nx, nz) < (k === 3 ? 2.36 : 1.19) &&
      dist(nx, nz, hut) > 11 &&
      hyp(nx - a.x0, nz - a.z0) < 24
    ) {
      a.x = nx
      a.z = nz
    } else if (a.pace) {
      a.target = Math.atan2(a.x0 - x, a.z0 - z)
      a.pace = 0.7
      a.velocity = 0
    }
    let walk = clamp(a.velocity * 1.7)
    a.phase += dt * (4.7 + a.velocity * 2.15)
    if (a.tail) a.tail.rotation.y = 0.36 * Math.sin(a.phase * 0.63) + 0.14 * Math.cos(t * 2.7)
    root.position.set(a.x, height(a.x, a.z) + 0.024, a.z)
    root.rotation.y = a.yaw
    let grade = height(a.x + u * 0.44, a.z + v * 0.44) - height(a.x - u * 0.44, a.z - v * 0.44)
    let side = height(a.x + v * 0.39, a.z - u * 0.39) - height(a.x - v * 0.39, a.z + u * 0.39)
    spine.rotation.x = -clamp(Math.atan2(grade, 0.88), -0.81, 0.81)
    spine.rotation.z = clamp(Math.atan2(side, 0.78) * 0.42, -0.42, 0.42)
    spine.position.y = walk * 0.053 * Math.abs(Math.sin(a.phase)) + 0.009 * Math.sin(t * 2 + a.x)
    let look = clamp((17 - d) * 0.09)
    head.rotation.x =
      (1 - walk) *
        (1 - look) *
        ss(0.13, 0.74, Math.sin(t * 0.84 + a.z0)) *
        (k === 0 || k === 3 ? 1.69 : 0.56) +
      0.08 * Math.sin(a.phase)
    let angle = Math.atan2(p.x - a.x, p.z - a.z) - a.yaw
    head.rotation.y =
      clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -0.8, 0.8) * look +
      0.16 * Math.sin(t * 0.77 + a.x0)
    for (let leg of legs) {
      let phase = Math.sin(a.phase) * leg.phase,
        rot = phase * 0.55 * walk
      leg.thigh.rotation.x = rot
      leg.shin.rotation.x = Math.max(0, Math.cos(a.phase) * leg.phase) * 0.64 * walk
      // Fit the supporting foot to the ground beneath its hip.
      let local = leg.thigh.position
      let X = a.x + a.s * (v * local.x + u * local.z),
        Z = a.z + a.s * (-u * local.x + v * local.z)
      let dy =
        (height(X, Z) - root.position.y) / a.s +
        Math.sin(spine.rotation.x) * local.z -
        Math.sin(spine.rotation.z) * local.x
      let stretch = clamp(1 - dy / a.H, 0.64, 1.42)
      leg.thigh.scale.y = stretch
    }
  }
  for (let i = 0; i < birds.length; i++) {
    let b = birds[i],
      ang = t * (0.068 + (i % 6) * 0.008) + i * 2.393,
      r = 41 + 8 * (i % 5),
      x = (i < 5 ? -6 : i < 10 ? 40 : -49) + r * Math.sin(ang),
      z = (i < 5 ? -18 : i < 10 ? -249 : 131) + r * Math.cos(ang)
    b.o.position.set(
      x,
      Math.max(height(x, z) + 13, (i < 5 ? 53 : i < 10 ? 246 : 72) + 4 * (i % 5) + 8 * Math.sin(ang)),
      z
    )
    b.o.rotation.set(0, ang + Math.PI * 0.5, -0.29, 'YXZ')
    let lift = 0.39 * Math.sin(5.3 * t + i) * ss(0.42, 0.85, Math.sin(t * 0.92 + i))
    b.wings[0].rotation.z = -lift
    b.wings[1].rotation.z = lift
  }
  for (let { m, x, z } of flies) {
    m.position.set(
      x + Math.sin(t * 1.07 + z) * 1.6,
      height(x, z) + 1.2 + 0.49 * Math.sin(t * 2.76 + x),
      z + Math.cos(t * 1.16 + x)
    )
    m.rotation.y = t * 1.21
    m.scale.y = Math.sin(t * 24 + x)
  }
}
export function motes() {
  let p = []
  for (let i = 0; i < 1400; i++) p.push(rng(), rng(), rng())
  let o = new T.Points(
    geometry(p),
    new T.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      vertexShader: `
 uniform float time,cave;
 varying float fade,snow;
 void main(){
 snow=smoothstep(127.,202.,cameraPosition.y);
 vec3 speed=vec3(time*(.31+snow*1.95),sin(time*.88+position.x*27.)*.59-time*snow*1.67,sin(time*.4+position.y*11.));
 vec3 pt=mod(position*27.+speed-cameraPosition,27.)-13.5;
 float d=length(pt);
 fade=(1.-cave)*(1.-smoothstep(7.,13.,d))*smoothstep(.55,1.5,d)*mix(.36,.86,snow);
 vec4 eye=viewMatrix*vec4(pt+cameraPosition,1.);
 gl_Position=projectionMatrix*eye;
 gl_PointSize=clamp((9.+snow*14.)/d,1.,7.);
 }`,
      fragmentShader: `
 varying float fade,snow;
 void main(){
 gl_FragColor=vec4(mix(vec3(1.,.876,.52),vec3(.95,.989,1.),snow),fade*(1.-smoothstep(.27,.5,length(gl_PointCoord-.5))));
 }`,
    })
  )
  o.frustumCulled = false
  o.userData.noShadow = true
  scene.add(o)
}
