import { riverX, riverY, riverW, creekX, creekY } from './terrain.js'

// Texture coordinates run along the bed, from source to outlet. The second
// coordinate is travel time, so crests speed up at drops and constrictions.
export function streamBed(upper) {
  const pos = [],
    indices = [],
    flow = []
  let previous,
    elapsed = 0
  for (let z = upper ? -175 : 80; z <= (upper ? -97 : 375); z++) {
    const x = upper ? creekX(z) : riverX(z)
    const y = upper ? creekY(z) : riverY(z)
    const w = upper ? 4.7 : riverW(z) + 2.4
    const k = pos.length / 3
    if (previous) {
      const length = Math.hypot(x - previous.x, y - previous.y, 1)
      const speed = (upper ? 2.45 : 1.68) * (7.2 / w) ** 0.56 + 2.9 * (previous.y - y)
      elapsed += length / speed
      indices.push(k - 2, k, k - 1, k, k + 1, k - 1)
    }
    for (const side of [-1, 1]) {
      pos.push(x + side * w, y, z)
      flow.push(side, elapsed, 1)
    }
    previous = { x, y }
  }
  return { pos, indices, flow }
}
