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
import { animalRig, pose } from './fauna.js'
import { bearGround, bearStep } from '../play/encounters.js'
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
    hint: 'Na zachodnim brzegu stawu i nad potokiem. Obserwuj z daleka przez lornetkę.',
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
  {
    id: 'dragon',
    name: 'Smok Wawelski',
    desc: 'Najpierw poczułem gorący podmuch. Potem na sklepieniu Sali Echa przemknął cień dwóch ogromnych skrzydeł. W świetle lamp łuski miały kolor malachitu.',
    hint: 'Nasłuchuj uderzeń skrzydeł w korytarzach za Salą Echa.',
  },
]
const rng = random(129)
const beasts = [],
  birds = [],
  flies = []
function critter(k, x, z, yaw, s) {
  const { skin, bones, model } = animalRig(k)
  const { h: H, w: W, l: L } = model
  const root = new T.Group(),
    spine = new T.Group()
  scene.add(root)
  root.add(spine)
  spine.add(skin)
  root.scale.setScalar(s)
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
    bones,
    model,
    k,
    H,
    x,
    z,
    yaw0: yaw,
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
export function resetBears() {
  for (const a of beasts) {
    if (a.k !== 1) continue
    a.action = null
    a.rage = 0
    a.alerted = a.hit = false
    a.x = a.x0
    a.z = a.z0
    a.target = a.yaw = a.yaw0
    a.pace = a.velocity = 0
    a.until = 4
  }
}

function roam(a, p, d, dt, call) {
  const { x, z, k } = a
  const fast = d < [6.6, 0, 6, 6, 6.1][k]
  const home = hyp(x - a.x0, z - a.z0)
  a.until -= dt
  if (fast) {
    a.target = Math.atan2(x - p.x, z - p.z)
    a.pace = [5.5, 0, 5, 4, 5.6][k]
    a.until = 0.75
  } else if (a.until <= 0) {
    a.until = 2.8 + rng() * 4.6
    a.pace = a.pace > 0.1 ? 0 : 0.45 + rng() * 0.44
    a.target = home > 8 ? Math.atan2(a.x0 - x, a.z0 - z) + (rng() - 0.5) : a.yaw + (rng() - 0.5) * 4
    if (d < 26 && rng() < 0.35) call(k, x, z)
  }
  if (home > 17.5 && !fast) {
    a.target = Math.atan2(a.x0 - x, a.z0 - z)
    a.pace = 1.12
  }
  a.yaw +=
    Math.atan2(Math.sin(a.target - a.yaw), Math.cos(a.target - a.yaw)) *
    Math.min(1, dt * (fast ? 6 : 2.9))
  a.velocity = mix(a.velocity, a.pace, clamp(dt * 3.1))
  const step = a.velocity * dt
  const nx = x + Math.sin(a.yaw) * step,
    nz = z + Math.cos(a.yaw) * step
  const valid =
    k === 1
      ? bearGround(nx, nz)
      : water(nx, nz) < height(nx, nz) - 0.01 && slope(nx, nz) < (k === 3 ? 2.36 : 1.19)
  if (valid && dist(nx, nz, hut) > 11 && hyp(nx - a.x0, nz - a.z0) < Math.max(24, home)) {
    a.x = nx
    a.z = nz
  } else if (a.pace) {
    a.target = Math.atan2(a.x0 - x, a.z0 - z)
    a.pace = 0.7
    a.velocity = 0
  }
}

export function animalStep(t, dt, p, scan, register, call, sound) {
  let threat
  const magnification = Math.tan((34 * Math.PI) / 180) / Math.tan((camera.fov * Math.PI) / 360)
  const reach = p.zoom ? Math.min(165, 27 + 12 * magnification) : 27
  for (const a of beasts) {
    const { z, k, root, spine, model, bones } = a
    const d = hyp(p.x - a.x, p.z - a.z)
    root.visible = d < 175
    if (!root.visible) {
      if (k === 1) a.alerted = false
      continue
    }
    if (scan && dt > 0) {
      if (k === 1) threat = bearStep(a, p, dt, sound) || threat
      if (!a.action) roam(a, p, d, dt, call)
      if (d < reach && canSee(a, d, p)) register(species[k], a)
    }
    const u = Math.sin(a.yaw),
      v = Math.cos(a.yaw)
    const walk = clamp(a.velocity * 1.7)
    const rush = clamp((a.velocity - 0.8) / 3)
    const stride = clamp(a.velocity / (1.59 * a.H), 0.15, 1.67)
    const gallop = a.rage ? 21 : 17
    a.phase += dt * (a.action === 'charge' ? gallop : a.action === 'chase' ? 15 : 1.1 + 6.28 * stride)
    root.position.set(a.x, height(a.x, a.z) + 0.024, a.z)
    root.rotation.y = a.yaw
    let grade = height(a.x + u * 0.44, a.z + v * 0.44) - height(a.x - u * 0.44, a.z - v * 0.44)
    let side = height(a.x + v * 0.39, a.z - u * 0.39) - height(a.x - v * 0.39, a.z + u * 0.39)
    spine.rotation.x = -clamp(Math.atan2(grade, 0.88), -0.81, 0.81)
    spine.rotation.z = clamp(Math.atan2(side, 0.78) * 0.42, -0.42, 0.42)
    spine.position.y = walk * 0.053 * Math.abs(Math.sin(a.phase)) + 0.009 * Math.sin(t * 2 + a.x)
    let look = clamp((17 - d) * 0.09)
    const nod =
      (1 - walk) *
        (1 - look) *
        ss(0.13, 0.74, Math.sin(t * 0.84 + a.z0)) *
        (k === 0 || k === 3 ? 1.69 : 0.56) +
      0.08 * Math.sin(a.phase)
    let angle = Math.atan2(p.x - a.x, p.z - a.z) - a.yaw
    const turn =
      clamp(Math.atan2(Math.sin(angle), Math.cos(angle)), -0.8, 0.8) * look +
      0.16 * Math.sin(t * 0.77 + a.x0)
    pose(a, t + z * 0.13, walk, rush, nod, turn)
    if (model.jaw !== undefined) {
      const open =
        a.action === 'roar'
          ? Math.sin((Math.PI * a.timer) / a.duration)
          : a.action === 'charge'
            ? 0.56
            : a.action === 'chase'
              ? 0.39
              : 0
      bones[model.jaw].rotation.x = open * (a.rage ? 0.91 + 0.045 * Math.sin(t * 19) : 0.59)
    }
    if (a.rage) {
      // Short, asymmetric head shakes and a low, rolling gallop.
      const shake = Math.sin(t * 19) * Math.sin(t * 7.3)
      bones[1].rotation.y += shake * (a.action === 'roar' ? 0.43 : 0.15)
      bones[2].rotation.x += 0.093 * Math.sin(t * 16)
      spine.rotation.z += 0.084 * Math.sin(a.phase + t * 5)
      spine.position.y += 0.047 * walk * Math.sin(a.phase)
      if (a.action === 'chase') spine.rotation.z += a.side * 0.13
    }
    if (a.action === 'roar') {
      const rise = Math.sin((Math.PI * a.timer) / a.duration) * (a.rage ? 1.27 : 1)
      bones[0].rotation.x -= 0.46 * rise
      bones[1].rotation.x += 0.27 * rise
      bones[2].rotation.x += 0.15 * rise
      for (const j of model.legs) {
        const front = model.bones[j][4] > 0
        bones[j].rotation.x += (front ? -0.12 : 0.46) * rise
      }
    } else if (a.action === 'charge') {
      bones[1].rotation.x += a.rage ? 0.24 : 0.15
      spine.position.y += 0.083 * Math.sin(a.phase)
    } else if (a.hit && a.duration - a.timer < 0.46) {
      const swipe = Math.sin((Math.PI * (a.duration - a.timer)) / 0.46)
      bones[model.legs[1]].rotation.x -= 1.25 * swipe
      bones[1].rotation.x -= 0.25 * swipe
    }
    for (const j of model.legs) {
      const [, , x0, , z0] = model.bones[j]
      const local = { x: x0, z: z0 }
      let X = a.x + a.s * (v * local.x + u * local.z),
        Z = a.z + a.s * (-u * local.x + v * local.z)
      let dy =
        (height(X, Z) - root.position.y) / a.s +
        Math.sin(spine.rotation.x) * local.z -
        Math.sin(spine.rotation.z) * local.x
      let stretch = clamp(1 - dy / a.H, 0.64, 1.42)
      bones[j].scale.y = stretch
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
  return threat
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
