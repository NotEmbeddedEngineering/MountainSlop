import { riverX, riverY, riverW, creekX, creekY, ss, hyp } from './terrain.js'

// The outlet widens into the lake. The outer 2.4 m of the strip sit under
// the banks so the moving surface meets the shore even on a bend.
export const outletStart = 64
export const outletWeight = (z) => ss(outletStart, 95, z)
const halfWidth = (z) => riverW(z) + 2.4 + 8 * ss(79, outletStart, z)

function speed(z) {
  const fall = riverY(z - 0.5) - riverY(z + 0.5)
  const narrow = (7.2 / halfWidth(z)) ** 0.56
  return (1.68 * narrow + 2.9 * fall) * (0.28 + 0.72 * outletWeight(z))
}

// Hold the same transverse coordinate as the channel bends and contracts.
// Used for swimmer drift and for the transport of surface ripples.
export function currentAt(x, z) {
  if (z <= outletStart || z > 375) return { x: 0, z: 0 }
  const u = (x - riverX(z)) / halfWidth(z)
  if (Math.abs(u) >= 1) return { x: 0, z: 0 }
  const dx = riverX(z + 0.5) - riverX(z - 0.5)
  const shear = u * (halfWidth(z + 0.5) - halfWidth(z - 0.5))
  const dy = riverY(z + 0.5) - riverY(z - 0.5)
  const along = (speed(z) * ss(outletStart, 79, z) * ss(0.94, 0.36, Math.abs(u))) / hyp(dx, dy, 1)
  return { x: (dx + shear) * along, z: along }
}

// The second coordinate is travel time. The same speed profile drives
// Blender's surface coordinates and the current sampled by the walker.
export function streamBed(upper) {
  const pos = [],
    indices = [],
    flow = []
  let previous,
    elapsed = 0
  for (let z = upper ? -175 : outletStart; z <= (upper ? -97 : 375); z++) {
    const x = upper ? creekX(z) : riverX(z)
    const y = upper ? creekY(z) : riverY(z)
    const w = upper ? 4.7 : halfWidth(z)
    const k = pos.length / 3
    if (previous) {
      const length = hyp(x - previous.x, y - previous.y, 1)
      const velocity = upper ? 2.45 * (7.2 / w) ** 0.56 + 2.9 * (previous.y - y) : speed(z - 0.5)
      elapsed += length / velocity
      indices.push(k - 2, k, k - 1, k, k + 1, k - 1)
    }
    for (const side of [-1, 1]) {
      pos.push(x + side * w, y, z)
      flow.push(side, elapsed, upper ? 1 : outletWeight(z))
    }
    previous = { x, y }
  }
  return { pos, indices, flow }
}
