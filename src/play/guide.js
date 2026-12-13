import { branches, east, west, ground, hyp, clamp, mix } from '../world/terrain.js'
// Project onto a marked route, then target a point a few metres ahead.
// Rejoining at a different location works without checking off waypoints.
const junction = east.findIndex((a) => a[0] === west.at(-1)[0] && a[1] === west.at(-1)[1])
const approach = [...east.slice(0, east.indexOf(branches[1][0])), ...branches[1], [219, -58.5]]
export const routes = [[], east, [...west, ...east.slice(junction + 1)], approach]
export const routeNames = ['Wielka Turnia', 'Przez schronisko', 'Obok wodospadu', 'Kamienne Wrota']
const lookup = []
function segments(id) {
  let path = routes[id],
    list = [],
    left = 0
  for (let i = path.length - 1; i >= 1; i--) {
    let [x, z] = path[i - 1],
      [u, v] = path[i]
    let dx = u - x,
      dz = v - z,
      flat = hyp(dx, dz),
      len = 0,
      y = ground(x, z)
    for (let n = 1; n <= 12; n++) {
      let yy = ground(mix(x, u, n / 12), mix(z, v, n / 12))
      len += hyp(flat / 12, yy - y)
      y = yy
    }
    list.unshift({ x, z, dx, dz, flat, left, len })
    left += len
  }
  return list
}
export function navigator(p) {
  const id = p.route
  if (!routes[id]?.length) return
  let list = lookup[id] || (lookup[id] = segments(id)),
    best = Infinity,
    idx = 0,
    t = 0
  for (let i = 0; i < list.length; i++) {
    let { x, z, dx, dz, flat } = list[i]
    let s = clamp(((p.x - x) * dx + (p.z - z) * dz) / (flat * flat)),
      dist = hyp(x + dx * s - p.x, z + dz * s - p.z)
    if (dist < best) {
      best = dist
      idx = i
      t = s
    }
  }
  let seg = list[idx],
    remaining = best + (1 - t) * seg.len + seg.left
  let ahead = Math.max(0, 6.2 - best * 0.44) + t * seg.flat
  while (ahead > seg.flat && idx < list.length - 1) {
    ahead -= seg.flat
    seg = list[++idx]
  }
  let f = clamp(ahead / seg.flat)
  return {
    x: seg.x + seg.dx * f,
    z: seg.z + seg.dz * f,
    remaining: Math.round(remaining),
    name: best > 14 ? 'Wróć na szlak' : routeNames[id],
  }
}
