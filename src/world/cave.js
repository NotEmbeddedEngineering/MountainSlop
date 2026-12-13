// Coordinates are [x, z, floor elevation, corridor radius]. All openings,
// the ceiling mesh, collisions and the underground survey use this graph.
const gate = [217.5, -58.5, 49, 4.35],
  hall = [244, -95, 21, 8.2]
const fork = [183, -114, 9, 6.1],
  pool = [108, -116, 2.4, 12.6],
  falls = [-21, -93, 0.56, 3.8]
const mine = [268, -128, 19.5, 5.9]
export const passages = [
  [
    gate,
    [225, -58.5, 48.9, 3.7],
    [235, -56, 44.4, 3.8],
    [247, -61, 38.7, 4.3],
    [255, -71, 33.2, 3.4],
    [254, -82, 28, 4.4],
    hall,
  ],
  [hall, [233, -104, 17, 3.8], [226, -119, 14, 3.3], [212, -126, 11, 4.5], [193, -125, 9.3, 3.9], fork],
  [hall, [225, -91, 17.6, 4.6], [211, -97, 14.4, 4], [196, -94, 11.8, 4.4], [186, -102, 10, 3.6], fork],
  [hall, [255, -103, 20, 3.5], [260, -112, 19.5, 3.8], mine],
  [
    fork,
    [171, -115, 8.7, 3.7],
    [157, -107, 7.2, 4.2],
    [142, -105, 5.7, 6.1],
    [130, -113, 3.85, 3.7],
    [120, -117, 2.4, 4.2],
    pool,
    [94, -115, 2.4, 4],
    [84, -108, 2.35, 4],
    [74, -109, 2.9, 3.4],
    [60, -117, 4, 5.4],
    [49, -126, 5.8, 3.7],
    [33, -126, 6.3, 4.7],
    [20, -119, 5.1, 3.9],
    [12, -110, 3.6, 4.7],
    [-2, -108, 2.5, 3.6],
    [-15, -112, 1.6, 5.2],
    [-21, -103, 0.65, 3.5],
    [-21, -97, 0.56, 3.6],
    falls,
  ],
]

export const cavePlaces = [
  {
    id: 'grotto',
    point: gate,
    name: 'Grota pod Wrotami',
    r: 15,
    desc: 'Od progu w głąb góry prowadzi rząd starych lamp. Na kamieniach widać ślady kół.',
  },
  {
    id: 'echo',
    point: hall,
    name: 'Sala Echa',
    r: 9,
    desc: 'Tu rozdzielają się korytarze. Każda kropla spadająca z nacieków rozbrzmiewa kilka razy.',
  },
  {
    id: 'gallery',
    point: mine,
    name: 'Stara Sztolnia',
    r: 7,
    desc: 'Na ostatnich metrach szyn stoi wózek pełen błękitnych kryształów. Ktoś zostawił obok zapaloną lampę.',
  },
  {
    id: 'sapphire',
    point: pool,
    name: 'Szafirowy Staw',
    r: 12,
    desc: 'Woda wypełnia zagłębienie w wapieniu. Na jej powierzchni drży odbicie żył kryształu.',
  },
  {
    id: 'veil',
    point: falls,
    name: 'Za Siklawą',
    r: 9,
    desc: 'Przez kurtynę wody widać światła schroniska po drugiej stronie doliny.',
  },
].map((s) => ({ ...s, x: s.point[0], z: s.point[1] }))

export const poolLevel = 1.98
export const caveWater = (x, z) => (Math.hypot((x - 108) * 0.91, z + 119) < 8.1 ? poolLevel : -1000)

const edges = passages.flatMap((path) =>
  path.slice(1).map((b, i) => {
    const a = path[i],
      dx = b[0] - a[0],
      dz = b[1] - a[1],
      d2 = dx * dx + dz * dz
    const pad = Math.max(a[3], b[3]) + 3
    return {
      a,
      b,
      dx,
      dz,
      d2,
      length: Math.sqrt(d2),
      minX: Math.min(a[0], b[0]) - pad,
      maxX: Math.max(a[0], b[0]) + pad,
      minZ: Math.min(a[1], b[1]) - pad,
      maxZ: Math.max(a[1], b[1]) + pad,
    }
  })
)
const clamp = (t) => Math.max(0, Math.min(1, t))
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
function projection(x, z, e) {
  return clamp(((x - e.a[0]) * e.dx + (z - e.a[1]) * e.dz) / e.d2)
}
export function caveSection(x, z) {
  let clearance = -100,
    width = 3,
    sum = 0,
    weights = 0
  for (const e of edges) {
    if (x < e.minX || x > e.maxX || z < e.minZ || z > e.maxZ) continue
    const { a, b, dx, dz } = e,
      t = projection(x, z, e)
    const offset = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)
    const radius = a[3] + (b[3] - a[3]) * t
    const w = 1 / (1 + offset * offset) ** 2
    sum += w * (a[2] + (b[2] - a[2]) * t)
    weights += w
    if (radius - offset > clearance) {
      clearance = radius - offset
      width = radius
    }
  }
  // Round the chambers out past the endpoints of narrow corridors.
  for (const a of [pool, hall, mine, fork]) {
    const distance = Math.hypot(x - a[0], z - a[1])
    if (a[3] - distance > clearance) {
      clearance = a[3] - distance
      width = a[3]
    }
  }
  const basin = smooth((8.1 - Math.hypot((x - 108) * 0.91, z + 119)) / 2.7)
  const base = sum / (weights || 1)
  const floor =
    base - 0.81 * basin + 0.044 * Math.sin(0.67 * x) * Math.sin(z * 0.84) * smooth(clearance - 1)
  return { clearance, width, floor, base }
}
export const caveDepth = (x, z) =>
  smooth(Math.min(Math.hypot(x - gate[0], z - gate[1]), Math.hypot(x + 21, z + 93)) / 12)
export function caveName(p) {
  return cavePlaces.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r + 1)?.name || 'Podziemia Wrót'
}
export function mouthArea(x, z) {
  return Math.hypot(x - 217.5, z + 58.5) < 11 || Math.hypot(x + 21, z + 93) < 7
}
// A short, steep face on each lip allows a cut in the height field while
// leaving the surface traversable above the passage.
export function carveMouth(x, z, h) {
  if (x >= 208 && x < 238 && Math.abs(z + 58.5) < 15) {
    const w = smooth((x - 208) / 6) * smooth((238 - x) / 9) * smooth((15 - Math.abs(z + 58.5)) / 9)
    const level = x <= 217.5 ? 49 : Math.max(59 + (x - 219) * 0.84, h)
    return h + (level - h) * w
  }
  if (z < -84 && z > -99 && Math.abs(x + 21) < 8) {
    const w = smooth((8 - Math.abs(x + 21)) / 4) * smooth((-84 - z) / 8) * smooth((z + 99) / 3)
    const level = z >= -93 ? 0.56 - Math.max(0, z + 92) * 0.26 : Math.max(h, 9.5)
    return h + (level - h) * w
  }
  return h
}

function gateThreshold(x, z) {
  return Math.abs(z + 58.5) < 2.78 && x >= 217.5 && x < 220
}
function fallThreshold(x, z) {
  return Math.abs(x + 21) < 2.45 && z <= -93 && z > -95
}

export function enterCave(p, nx, nz, y) {
  if (p.x < 217.5 && y < 50.5 && gateThreshold(nx, nz)) return 4
  if (p.z > -93 && y < 2 && fallThreshold(nx, nz)) return 0
  return -1
}

export function throughMouth(x, z, feet) {
  return (feet < 50.5 && gateThreshold(x, z)) || (feet < 2 && fallThreshold(x, z))
}

// Decorations and their footprints share coordinates with the scene.
export const lampSites = [
  [219, -56.6],
  [232, -57.7],
  [243, -57.8],
  [253, -76],
  [241, -99],
  [223, -120],
  [201, -124],
  [213, -94.5],
  [183, -110],
  [164, -113],
  [142, -101.5],
  [129, -116],
  [82, -106],
  [59, -121],
  [42, -124],
  [18, -115],
  [-3, -110],
  [-23, -98],
  [255, -105],
  [261, -110],
  [266, -121],
  [265, -129],
]
export const crystalBeds = [
  [245, -100, 1.4],
  [247, -90, 2.35],
  [238, -93, 1.16],
  [222, -94, 1.4],
  [192, -123, 0.91],
  [177, -117, 1.4],
  [150, -107, 0.86],
  [118, -120, 1.53],
  [103, -124, 2.58],
  [107, -126, 1.16],
  [98, -113, 1.91],
  [110, -108, 2.22],
  [114, -111, 1.22],
  [86, -111, 1.34],
  [64, -111, 1.54],
  [45, -129, 1.28],
  [21, -121, 1.23],
  [9, -107, 1.32],
  [-16, -115, 1.56],
  [271, -127, 1.25],
  [226, -60.6, 0.78],
]
const obstacles = [
  ...lampSites.map(([x, z]) => [x, z, 0.39]),
  ...crystalBeds.map(([x, z, size]) => [x, z, 0.24 + size * 0.46]),
]

// Constrain movement to the inner side of the wall and slide tangentially.
export function undergroundStep(p, x, z) {
  if ((x < 217.5 && Math.abs(z + 58.5) < 2.78) || (z > -93 && Math.abs(x + 21) < 2.45)) {
    p.underground = false
    p.cave = 0
    return [x, z]
  }
  for (const [a, b, r] of obstacles) {
    if (Math.abs(x - a) >= r || Math.abs(z - b) >= r) continue
    const d = Math.hypot(x - a, z - b)
    if (d > 0 && d < r) {
      x = a + ((x - a) * r) / d
      z = b + ((z - b) * r) / d
    }
  }
  const allowed = (u, v) => {
    if (u < 217.5 && Math.abs(v + 58.5) < 6) return false
    if (v > -93 && Math.abs(u + 21) < 6) return false
    if (u < 222 && Math.abs(v + 58.5) < 6 && Math.abs(v + 58.5) > 2.7) return false
    if (v > -97 && Math.abs(u + 21) < 6 && Math.abs(u + 21) > 2.3) return false
    if (Math.hypot((u - 268) * 0.87, v + 128) < 1.76) return false
    return caveSection(u, v).clearance >= 1.15
  }
  if (allowed(x, z)) return [x, z]
  if (allowed(x, p.z)) return [x, p.z]
  if (allowed(p.x, z)) return [p.x, z]
  return [p.x, p.z]
}

// The nearest projection can be on either side of the fork. Route along
// graph edges, never through the intervening wall.
function distances(to) {
  const costs = new Map([[to, 0]]),
    next = new Map()
  for (let i = 0; i < edges.length; i++) {
    let changed = false
    for (const { a, b, length } of edges)
      for (const [u, v] of [
        [a, b],
        [b, a],
      ]) {
        const via = (costs.get(v) ?? Infinity) + length
        if (via < (costs.get(u) ?? Infinity)) {
          costs.set(u, via)
          next.set(u, v)
          changed = true
        }
      }
    if (!changed) break
  }
  return { costs, next }
}
const graphs = cavePlaces.map((s) => distances(s.point))
export function caveGuide(p) {
  const index = p.caveGoal ?? 4,
    g = cavePlaces[index],
    { costs, next } = graphs[index]
  let best = Infinity,
    start,
    left,
    u,
    v
  for (const e of edges) {
    const t = projection(p.x, p.z, e),
      x = e.a[0] + t * e.dx,
      z = e.a[1] + t * e.dz
    const d = Math.hypot(p.x - x, p.z - z)
    if (d >= best) continue
    best = d
    u = x
    v = z
    const back = costs.get(e.a) + t * e.length,
      forward = costs.get(e.b) + (1 - t) * e.length
    start = back < forward ? e.a : e.b
    left = Math.min(back, forward) + d
  }
  const line = [
    [p.x, p.z],
    [u, v],
  ]
  for (let n = start; n; n = next.get(n)) line.push(n)
  if (index === 4) line.push([-21, -90])
  if (index === 0) line.push([215, -58.5])
  let step = 3.7
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [a, b] = line[i],
      d = Math.hypot(a - x, b - z)
    if (d > step || i === line.length - 1) {
      const f = clamp(step / (d || 1))
      return { x: x + f * (a - x), z: z + f * (b - z), remaining: Math.round(left), name: g.name, line }
    }
    step -= d
  }
}
