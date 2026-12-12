export const clamp = (a, b = 0, c = 1) => Math.max(b, Math.min(c, a)),
  mix = (a, b, t) => a + (b - a) * t,
  sm = (t) => t * t * (3 - 2 * t),
  ss = (a, b, x) => sm(clamp((x - a) / (b - a))),
  hyp = Math.hypot
export function random(seed = 12) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
}
const rnd = random(5218),
  l = new Float32Array(65536)
for (let i = 0; i < 65536; i++) l[i] = rnd() * 2 - 1
export function noise(x, z) {
  let i = Math.floor(x),
    k = Math.floor(z),
    fx = sm(x - i),
    fz = sm(z - k),
    t = i + (k << 8)
  return mix(
    mix(l[t & 65535], l[(t + 1) & 65535], fx),
    mix(l[(t + 256) & 65535], l[(t + 257) & 65535], fx),
    fz
  )
}
export const peak = [45, -375],
  hut = [62, 42],
  fall = [-21, -91],
  base = 1872,
  top = 2148,
  bridge = [3, 99],
  start = [20, 101]
export const east = [
  [20, 101],
  [22, 92],
  [37, 83],
  [48, 70],
  [57, 53],
  [62, 51],
  [72, 50],
  [73, 35],
  [85, 26],
  [88, 7],
  [87, -17],
  [78, -36],
  [73, -53],
  [64, -66],
  [56, -86],
  [40, -102],
  [32, -118],
  [39, -136],
  [61, -148],
  [77, -166],
  [76, -182],
  [56, -191],
  [36, -200],
  [32, -210],
  [45, -228],
  [63, -233],
  [79, -248],
  [89, -261],
  [75, -278],
  [46, -288],
  [29, -305],
  [33, -318],
  [50, -324],
  [62, -341],
  [52, -353],
  [45, -375],
]
export const west = [
  [20, 101],
  [14, 99],
  [3, 99],
  [-10, 99],
  [-34, 97],
  [-63, 79],
  [-80, 56],
  [-92, 19],
  [-93, -11],
  [-84, -35],
  [-71, -58],
  [-48, -70],
  [-38, -81],
  [-50, -89],
  [-56, -108],
  [-30, -127],
  [-4, -139],
  [25, -150],
  [61, -148],
]
export const southern = [
  [20, 101],
  [24, 125],
  [45, 146],
  [49, 179],
  [29, 203],
  [27, 234],
  [50, 268],
  [67, 289],
]
export const tower = [-180, 175],
  gate = [203, -57],
  pond = [185, 171]
export const branches = [
  [
    [-63, 79],
    [-83, 96],
    [-95, 118],
    [-121, 130],
    [-136, 145],
    [-153, 169],
    [-163, 196],
    [-175, 205],
    [-180, 203],
    [-180, 175],
  ],
  [
    [87, -17],
    [103, -22],
    [137, -14],
    [154, -26],
    [173, -38],
    [182, -54],
    [203, -57],
    [216, -58],
  ],
  [
    [45, 146],
    [61, 160],
    [86, 152],
    [106, 137],
    [134, 136],
    [143, 168],
    [159, 186],
    [178, 192],
    [185, 186],
  ],
]
export const paths = [east, west, southern, ...branches]
export function clearing(x, z) {
  return (
    hyp(x + 180, Math.max(0, Math.abs(z - 186) - 12)) < 9.5 ||
    hyp(x - 203, z + 57) < 16 ||
    hyp(x - 185, z - 171) < 25
  )
}
export const spots = [
  {
    id: 'lake',
    x: 13,
    z: 76,
    name: 'Modry Staw',
    r: 27,
    desc: 'Wiatr pomarszczył taflę. Przez chwilę widać było w niej całą grań, aż po chorągiewkę na szczycie.',
  },
  {
    id: 'bridge',
    x: 3,
    z: 99,
    name: 'Kładka nad Potokiem',
    r: 9,
    desc: 'Pod deskami słychać wodę spływającą ze stawu. Za kładką ścieżka skręca na zachód, w stronę wodospadu.',
  },
  {
    id: 'hut',
    x: 62,
    z: 42,
    name: 'Schronisko pod Limbą',
    r: 17,
    desc: 'Zapach żywicy i trzask drewna. Z tarasu widać białą wstęgę wodospadu po drugiej stronie stawu.',
  },
  {
    id: 'fall',
    x: -21,
    z: -91,
    name: 'Srebrna Siklawa',
    r: 26,
    desc: 'Chłodna mgiełka osiada na ubraniu. Na zachód od kaskady można wspiąć się na skalny próg i zobaczyć potok z góry.',
  },
  {
    id: 'camp',
    x: 70,
    z: 290,
    name: 'Biwak nad Zakolem',
    r: 16,
    desc: 'Ktoś rozbił tu namiot i ułożył polana. Światło między pniami wskazuje drogę powrotną wzdłuż potoku.',
  },
  {
    id: 'pass',
    x: 61,
    z: -148,
    name: 'Hala Świstaków',
    r: 20,
    desc: 'Tutaj schodzą się oba szlaki. Powyżej hali świerki ustępują kosodrzewinie. Na skałach widać czerwone znaki.',
  },
  {
    id: 'ridge',
    x: 78,
    z: -248,
    name: 'Wietrzne Siodło',
    r: 20,
    desc: 'Podmuchy wiatru niosą kryształki lodu. Powyżej siodła drogę wyznaczają tyczki i kamienne kopczyki.',
  },
  {
    id: 'tower',
    x: -180,
    z: 175,
    name: 'Wieża na Bukowcu',
    r: 4.7,
    desc: 'Wysoko ponad koronami świerków podest trzeszczy na wietrze. Stąd najlepiej widać zakola potoku na dnie doliny.',
  },
  {
    id: 'arch',
    x: 203,
    z: -57,
    name: 'Kamienne Wrota',
    r: 8,
    desc: 'Pomiędzy filarami skał wiatr zmienia ton. W prześwicie widać staw i las po drugiej stronie doliny.',
  },
  {
    id: 'pond',
    x: 185,
    z: 171,
    name: 'Żabi Stawek',
    r: 25,
    desc: 'Między liśćmi grzybieni drży woda. Ktoś zostawił tu łódź, za małą na wyprawę, w sam raz na cichy poranek.',
  },
  {
    id: 'peak',
    x: 45,
    z: -375,
    name: 'Wielka Turnia',
    r: 7,
    desc: 'Doliny mieszczą się teraz w dłoni. Został tylko wiatr, szelest chorągiewki i ten widok.',
  },
]
export function riverX(z) {
  let a = z - 99
  return 3 + 7 * Math.sin(a * 0.039) + 15 * Math.sin(a * 0.05) * ss(7, 76, a) + 0.093 * a
}
export function riverY(z) {
  let a = Math.max(0, z - 80)
  return (
    -0.047 * a * ss(0, 32, a) - 0.85 * ss(48, 53, a) - 1.4 * ss(130, 138, a) - 0.57 * ss(205, 211, a)
  )
}
export function riverW(z) {
  return 4.7 + 1.15 * Math.sin(z * 0.067 + 0.1) + 2.8 * ss(92, 71, z)
}
export function creekX(z) {
  return -21 + (4 * Math.sin((z + 100) * 0.1) + 0.11 * (z + 100)) * ss(-98, -126, z)
}
export function creekY(z) {
  return 36 + Math.max(0, -z - 102) * 0.195
}
export const cutoff = -97
export function water(x, z) {
  if (Math.abs(x - 185) < 27 && Math.abs(z - 171) < 24) return 19
  if (z > 71 && Math.abs(x - riverX(z)) < riverW(z) + 2.1) return riverY(z)
  if (z < cutoff && z > -176 && Math.abs(x - creekX(z)) < 4.2) return creekY(z)
  return x * x + z * z < 11100 && z < 83 ? 0 : -1000
}
const summits = [
  // x,z,relative altitude, x & z gradients, shear
  [45, -375, 276, 0.96, 0.96, -0.24],
  [-32, -401, 221, 1.08, 0.88, 0.36],
  [119, -428, 232, 1.08, 0.85, 0.27],
  [173, -311, 185, 1.1, 0.81, -0.15],
  [-115, -315, 167, 0.99, 0.85, 0.43],
  [-183, -397, 233, 1, 0.87, 0.23],
  [-284, -302, 214, 0.88, 0.77, -0.15],
  [-337, -144, 164, 1.03, 0.82, 0.39],
  [-293, -65, 127, 1, 0.89, -0.42],
  [329, -294, 221, 1, 0.81, -0.37],
  [285, -125, 161, 1.17, 0.9, 0.22],
  [343, 35, 162, 1.02, 0.92, 0.35],
  [379, 199, 139, 1, 0.95, -0.12],
  [-324, 158, 144, 0.89, 0.76, 0.14],
  [-175, 347, 118, 1, 0.83, -0.47],
  [171, 402, 146, 0.92, 0.98, 0.15],
  [-359, -540, 258, 0.99, 0.93, 0.12],
  [297, -557, 236, 0.93, 0.89, -0.41],
]
function natural(x, z) {
  let d = hyp(x - 45, z + 375),
    low = noise(x * 0.017, z * 0.017),
    m = noise(x * 0.039 + 73, z * 0.039),
    n = noise(x * 0.092, z * 0.092)
  let b =
    7 + low * 6 + m * 2.7 + n * 1.1 + noise(x * 0.22, z * 0.22) * 0.39 + noise(x * 0.55, z * 0.55) * 0.17
  let north = ss(-60, -200, z)
  let wall =
    b +
    Math.max(0, -z - 62) * 0.246 +
    Math.max(0, Math.abs(x) - 88) * 0.24 +
    Math.max(0, Math.abs(x) - 85) * low * 0.15
  wall += north * (6 + low * 5 + m * 5 + n * 2)
  let mountain = -1000
  let q = ss(0, 58, d),
    ax = x + q * (noise(x * 0.008, z * 0.012) * 21 + low * 9 + m * 4),
    az = z + q * (noise(x * 0.013 + 7, z * 0.015) * 22 + low * 6)
  for (let i = 0; i < summits.length; i++) {
    let a = summits[i],
      dz = az - a[1],
      dx = ax - a[0] + dz * a[5],
      u = Math.abs(dx * a[3]),
      v = Math.abs(dz * a[4])
    let y = a[2] - Math.sqrt(u * u + v * v) - 0.08 * Math.min(u, v)
    mountain = Math.max(y, mountain)
  }
  let rib = 1.0 - Math.abs(noise((x - 0.29 * z) * 0.042 + low * 0.22, z * 0.013))
  let strata = noise(x * 0.14 - z * 0.08, z * 0.055)
  mountain +=
    q *
    ((rib - 0.61) * 27 +
      (1 - Math.abs(m) - 0.62) * 13 +
      strata * 4 +
      noise(x * 0.31, z * 0.17) * 1.6 +
      noise(x * 0.72, z * 0.4) * 0.85)
  mountain = Math.min(mountain, 276 - Math.max(0, d - 3) * 0.65 + Math.max(0, d - 155) * 0.58)
  let y = Math.max(wall, mountain)
  // The high basin and the escarpment above the north shore.
  let f = ss(75, 21, Math.abs(x + 21)),
    drop = ss(-90, -101, z + n * 1.6 + 3 * low * ss(0, 27, Math.abs(x + 21)))
  let floor = 36 + (-z - 100) * 0.2 + low * 4 + m * 3 + n * 1.8
  y = mix(y, mix(Math.max(2, b), floor, drop), f * ss(-57, -82, z) * ss(-194, -147, z))
  if (z < -82 && z > -182) {
    let dx = Math.abs(x - creekX(z)),
      lip = ss(-93, -99, z)
    let cy = creekY(z) + clamp((dx - 3.1) * 0.92, -1.7, 3.8) + n * 0.16
    y = mix(y, mix(-1, cy, lip), ss(14, 4, dx) * ss(-82, -91, z) * ss(-181, -169, z))
  }
  let edge = (hyp((x + 3) / 82, z / 77) - 1) * 78 + low * 6 + m * 2.1 + n * 0.9
  edge = Math.min(edge, hyp((x + 21) * 1.26, z + 73) - 21 + n * 0.6)
  if (z > cutoff && edge < 26) {
    let bank = clamp(edge * 0.32, -8, 8) + n * 0.25
    y = mix(y, bank, ss(23, 1.8, edge) * ss(-97, -91, z))
  }
  if (z > 64) {
    let e = Math.abs(x - riverX(z)) - riverW(z),
      ry = riverY(z)
    let shore = ry + clamp(0.51 * e, -2.3, 12) + n * 0.27
    if (e < 36) y = mix(y, Math.min(y, shore + Math.max(0, e - 1) * 0.25), ss(36, 5, e) * ss(64, 78, z))
    if (e < 15) y = mix(y, shore, ss(15, 1, e) * ss(72, 85, z))
    y = mix(
      y,
      ry + 0.85 + Math.max(0, e - 2) * 0.22,
      ss(7, 2, Math.abs(z - 99)) * ss(-0.9, 1.8, e) * ss(15, 7, e)
    )
  }
  y = mix(y, 4.35, ss(22, 10, hyp(x - 62, z - 42)))
  y = mix(y, 3.1, ss(21, 8, hyp(x - 70, z - 290)))
  y = mix(y, 7.2, ss(25, 4, hyp((x - 23) * 1.5, z - 104)) * ss(11, 17, x))
  if (x < -149 && z > 145 && z < 227)
    y = mix(y, 46, ss(19, 6, hyp(x + 180, Math.max(0, Math.abs(z - 186) - 12))))
  if (x > 151 && z < -24 && z > -96) {
    let gateBlend = ss(29, 9, hyp((x - 203) * (x < 203 ? 0.68 : 1.04), z + 57))
    y = mix(y, 47.6 + Math.min(0, x - 187) * 0.55 + 0.29 * n, gateBlend)
  }
  if (x > 129 && x < 236 && z > 120 && z < 222) {
    let bank = hyp((x - 185) * 0.89, (z - 171) * 1.12) - 18 + low * 2.09 + m * 1.6 + n * 0.68
    let shore = 19 + clamp(0.377 * bank, -4.8, 5.3)
    y = mix(y, shore, ss(18, 3, bank))
    y = mix(y, 20.36, ss(9, 4, hyp(x - 185, z - 192)))
  }
  y = mix(y, 276, ss(9, 3.5, d))
  return y
}
export const size = 960,
  minX = -480,
  minZ = -585,
  step = 1.5,
  N = size / step + 1
export const grid = new Float32Array(N * N),
  road = new Float32Array(N * N)
export function lineDist(x, z, [a, b], [c, d]) {
  let u = c - a,
    v = d - b,
    t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v))
  return hyp(x - a - u * t, z - b - v * t)
}
export function generate() {
  road.fill(9999)
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++, k++) grid[k] = natural(i * step + minX, j * step + minZ)
  for (let path of paths)
    for (let p = 1; p < path.length; p++) {
      let a = path[p - 1],
        b = path[p]
      for (
        let j = Math.floor((Math.min(a[1], b[1]) - minZ - 16) / step);
        j <= (Math.max(a[1], b[1]) - minZ + 16) / step;
        j++
      )
        for (
          let i = Math.floor((Math.min(a[0], b[0]) - minX - 16) / step);
          i <= (Math.max(a[0], b[0]) - minX + 16) / step;
          i++
        ) {
          let k = j * N + i
          road[k] = Math.min(road[k], lineDist(i * step + minX, j * step + minZ, a, b))
        }
    }
  for (let r = 0; r < 3; r++) {
    let copy = grid.slice()
    for (let k = N; k < grid.length - N; k++) {
      let dx = road[k]
      if (dx > 6) continue
      let x = minX + (k % N) * step,
        z = minZ + Math.floor(k / N) * step
      if (z < -362 || water(x, z) > copy[k] - 0.3 || (z < -84 && z > -115 && Math.abs(x + 21) < 11))
        continue
      grid[k] = mix(
        copy[k],
        (copy[k - 1] + copy[k + 1] + copy[k - N] + copy[k + N]) * 0.25,
        ss(6, 0.3, dx) * 0.82
      )
    }
  }
}
function sample(arr, x, z) {
  let u = clamp((x - minX) / step, 0, N - 1.001),
    v = clamp((z - minZ) / step, 0, N - 1.001),
    i = Math.floor(u),
    j = Math.floor(v),
    k = i + j * N
  u -= i
  v -= j
  return u + v <= 1
    ? arr[k] + (arr[k + 1] - arr[k]) * u + (arr[k + N] - arr[k]) * v
    : arr[k + N + 1] + (arr[k + N] - arr[k + N + 1]) * (1 - u) + (arr[k + 1] - arr[k + N + 1]) * (1 - v)
}
export const height = (x, z) => sample(grid, x, z),
  trail = (x, z) => sample(road, x, z)
export function slope(x, z, w = 1.2) {
  return hyp(height(x + w, z) - height(x - w, z), height(x, z + w) - height(x, z - w)) / (2 * w)
}
export function deck(x, z) {
  if (Math.abs(x + 180) < 4.68 && Math.abs(z - 175) < 4.68) return 61.4
  if (Math.abs(x + 180) < 1.44 && z >= 179.68 && z < 201.28) return 61.4 - ((z - 179.68) * 15.4) / 21.6
  if (Math.abs(x - 185) < 1.65 && z >= 178.5 && z < 191.6) return 20.48
  let u = (x + 25) * 0.908 - (z + 129.3) * 0.419,
    v = (x + 25) * 0.419 + (z + 129.3) * 0.908
  if (Math.abs(u) < 7.8 && Math.abs(v) < 1.36) return 43.76 + u * 0.098 - 0.009 * u * u
  return Math.abs(z - 99) < 1.76 && Math.abs(x - 3) < 10
    ? 1.32 - 0.005 * (x - 3) ** 2
    : Math.abs(x - 62) < 7.8 && z > 37.3 && z < 49.3
      ? 4.94
      : -999
}
export function ground(x, z) {
  return Math.max(height(x, z), deck(x, z))
}
export const dist = (x, z, a) => hyp(x - a[0], z - a[1])
// The same polylines drive the chain mesh and grip detection.
export const chains = []
function safetyChains(path, first, last) {
  let pts = []
  for (let i = first; i < last; i++) {
    let [x, z] = path[i],
      [xx, zz] = path[i + 1],
      dx = xx - x,
      dz = zz - z,
      d = hyp(dx, dz),
      steps = Math.ceil(d / 3.2)
    for (let j = 0; j < steps; j++) {
      let f = j / steps,
        u = x + dx * f - (1.42 * dz) / d,
        v = z + dz * f + (1.42 * dx) / d
      pts.push([u, v])
    }
  }
  chains.push(pts)
}
safetyChains(east, 19, 23)
safetyChains(east, 25, 30)
safetyChains(east, 32, east.length - 1)
safetyChains(west, 13, 15)
export function onChain(x, z) {
  if (z > -79) return false
  for (let chain of chains)
    for (let i = 1; i < chain.length; i++) {
      let p = chain[i]
      if (Math.abs(x - p[0]) < 8 && Math.abs(z - p[1]) < 8 && lineDist(x, z, p, chain[i - 1]) < 2.88)
        return true
    }
  return false
}
export const walls = []
export function solid(x, z, r, d = r, box = false) {
  walls.push({ x, z, r, d, box })
}
