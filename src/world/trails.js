// Survey points [x, z, altitude above lake] in metres. Shared junctions must
// have the same elevation. Long traverses keep the trail below the fall line.
export const bridgeY = (x) => 3.55 - 0.005 * (x - 3) ** 2
const start = [20, 101, 7.05],
  pass = [61, -148, 43]
const bukowiec = [-63, 79, 10.1],
  gate = [87, -17, 5.9],
  pond = [45, 146, 8]
export const east = [
  start,
  [22, 92, 6.35],
  [37, 83, 6.3],
  [48, 70, 4.7],
  [57, 53, 4.35],
  [62, 51, 4.35],
  [72, 50, 4.35],
  [73, 35, 4.35],
  [85, 26, 5.7],
  [88, 7, 5.4],
  gate,
  [78, -36, 4.7],
  [73, -53, 7.4],
  [64, -66, 10.4],
  [56, -86, 15.2],
  [40, -102, 22],
  [32, -118, 29],
  [39, -136, 37],
  pass,
  [82, -160, 54],
  [89, -174, 62],
  [65, -181, 74],
  [36, -194, 90],
  [16, -208, 100],
  [49, -218, 115],
  [74, -230, 129],
  [79, -248, 139],
  [102, -260, 151],
  [80, -272, 162],
  [49, -282, 178],
  [19, -297, 195],
  [12, -310, 202],
  [41, -319, 218],
  [68, -331, 233],
  [76, -341, 239],
  [48, -349, 253],
  [19, -358, 264.5],
  [43, -370, 275.8],
  [45, -375, 276],
]
export const west = [
  start,
  [13, 99, bridgeY(13)],
  [3, 99, bridgeY(3)],
  [-7, 99, bridgeY(-7)],
  [-13, 99, 4],
  [-34, 97, 8.2],
  bukowiec,
  [-80, 56, 9.3],
  [-92, 19, 7.9],
  [-93, -11, 5.4],
  [-84, -35, 3.8],
  [-71, -58, 2.5],
  [-48, -70, 1.9],
  [-38, -81, 1.6],
  [-51, -87, 6.1],
  [-74, -96, 17],
  [-68, -106, 22.7],
  [-45, -114, 34.4],
  [-30, -127, 42.9],
  [-4, -139, 44.4],
  [25, -150, 44],
  pass,
]
export const southern = [
  start,
  [24, 125, 3],
  pond,
  [49, 179, 6.3],
  [29, 203, 2],
  [27, 234, -3.3],
  [50, 268, 0.2],
  [67, 289, 3.1],
]
export const branches = [
  [
    bukowiec,
    [-83, 96, 9.3],
    [-95, 118, 10.4],
    [-121, 130, 14.4],
    [-136, 145, 20],
    [-153, 169, 28],
    [-163, 196, 37.7],
    [-175, 205, 43.6],
    [-180, 203, 45],
    [-180.8, 181, 46],
  ],
  [
    gate,
    [103, -22, 11.6],
    [137, -14, 20.8],
    [154, -26, 26.5],
    [173, -38, 33.6],
    [182, -54, 41.6],
    [203, -57, 47.6],
    [216, -58, 49],
  ],
  [
    pond,
    [61, 160, 9.2],
    [86, 152, 9.6],
    [106, 137, 12.5],
    [134, 136, 19.7],
    [143, 168, 21.5],
    [159, 186, 20.6],
    [178, 192, 20.4],
    [185, 192, 20.36],
    [185, 186, 20.36],
  ],
]
export const paths = [east, west, southern, ...branches]

// Ease off near hairpins to form a landing instead of a tilted corner.
function landing(path, i) {
  if (i < 1 || i >= path.length - 1) return 0
  const [x, z] = path[i],
    [a, b] = path[i - 1],
    [c, d] = path[i + 1]
  const dot =
    ((a - x) * (c - x) + (b - z) * (d - z)) / (Math.hypot(a - x, b - z) * Math.hypot(c - x, d - z))
  return Math.min(1, Math.max(0, (dot + 0.3) * 1.5))
}

function profile(t, length, enter, exit) {
  const edge = Math.min(0.35, 6 / length)
  const offset = (u) => Math.max(0, edge - u) ** 2 / (2 * edge)
  const area = 1 - (edge * (enter + exit)) / 2
  return (t - enter * (edge / 2 - offset(t)) - exit * offset(1 - t)) / area
}

// Rasterise short, evenly spaced samples. A weighted mean rounds the corners
// without tilting a straight trail across the mountainside.
export function gradePaths({ grid, road, N, step, minX, minZ, ss, mix, water }) {
  const sums = new Float64Array(grid.length),
    weights = new Float64Array(grid.length)
  road.fill(Infinity)
  const reach = 16
  for (const path of paths) {
    for (let n = 1; n < path.length; n++) {
      const [x, z, h] = path[n - 1],
        [xx, zz, hh] = path[n]
      const length = Math.hypot(xx - x, zz - z),
        count = Math.ceil(length / 0.75)
      const enter = landing(path, n - 1),
        exit = landing(path, n)
      for (let m = 0; m < count; m++) {
        const t = (m + 0.5) / count,
          px = mix(x, xx, t),
          pz = mix(z, zz, t),
          py = mix(h, hh, profile(t, length, enter, exit))
        for (let j = Math.ceil((pz - reach - minZ) / step); j <= (pz + reach - minZ) / step; j++) {
          const dz = minZ + j * step - pz
          for (let i = Math.ceil((px - reach - minX) / step); i <= (px + reach - minX) / step; i++) {
            const dx = minX + i * step - px,
              dist2 = dx * dx + dz * dz,
              k = j * N + i
            if (dist2 > reach * reach) continue
            const weight = Math.exp(-dist2 / 10) * (length / count)
            sums[k] += py * weight
            weights[k] += weight
            road[k] = Math.min(road[k], dist2)
          }
        }
      }
    }
  }
  for (let k = 0; k < grid.length; k++) {
    road[k] = Math.sqrt(Math.min(road[k], 9999))
    const distance = road[k]
    if (!weights[k]) continue
    const x = minX + (k % N) * step,
      z = minZ + Math.floor(k / N) * step
    let level = sums[k] / weights[k],
      influence = 1
    // Keep beds open below bridges and preserve the lip of the waterfall.
    if (z > 85 && z < 113) {
      let d = Math.abs(x - 3)
      if (d < 17) {
        influence *= ss(7, 10, d)
        const approach = 3.05 + (d - 10) * (x > 3 ? 0.535 : 0.18)
        level = mix(approach, level, ss(12, 17, d))
      }
    }
    if (z < -112 && z > -146) {
      const u = (x + 25) * 0.908 - (z + 129.3) * 0.419
      const v = (x + 25) * 0.419 + (z + 129.3) * 0.908
      if (Math.abs(v) < 12 && Math.abs(u) < 12) {
        influence *= ss(5.3, 7.5, Math.abs(u))
        const ramp = 42.45 + 0.45 * (u + 7.8)
        const landing = u < -7.8 ? ramp : 43.74 + u * 0.098 - 0.009 * u * u
        level = mix(landing, level, ss(7.8, 11.9, Math.abs(u)))
      }
    }
    if (z < -85 && z > -105 && Math.abs(x + 21) < 13) continue
    if (z < -367) level = mix(level, 276, ss(8, 3.5, Math.hypot(x - 45, z + 375)))
    if (Math.hypot(x + 180, z - 175) < 9) level = 46
    if (Math.hypot(x - 62, z - 42) < 10) level = 4.35
    if (water(x, z) > grid[k] - 0.12) influence *= ss(4, 1.3, distance)
    const shoulder = Math.min(14, 7 + Math.abs(grid[k] - level) * 0.34)
    grid[k] = mix(grid[k], level, ss(shoulder, 2.75, distance) * influence)
  }
}
