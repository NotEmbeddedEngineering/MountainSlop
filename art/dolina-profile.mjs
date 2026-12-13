import { generate, height, noise, random, ss, N, step, minX, minZ } from '../src/world/terrain.js'
import { caveDepth, caveSection } from '../src/world/cave.js'
import { vault } from '../src/world/vault.js'
const rng = random(826)
generate()
const terrain = []
for (let j = 0; j < N; j += 2)
  for (let i = 0; i < N; i += 2) {
    const x = minX + i * step,
      z = minZ + j * step
    terrain.push([x, height(x, z), z])
  }

function tunnels() {
  // Pair the floor and roof at their shared irregular rim. Both routes
  // are meshed as a single field, leaving the forks genuinely open.
  const pos = [],
    col = [],
    indices = [],
    prev = new Map()
  const step = 0.5
  for (let iz = -284; iz <= -92; iz++)
    for (let ix = -62; ix <= 560; ix++) {
      const x = ix * step,
        z = iz * step
      if ((x < 217.5 && z > -74) || (x < 0 && z > -93)) continue
      const section = caveSection(x, z)
      const { clearance, base, width, floor } = section
      if (clearance < -1.65) continue
      const id = iz * 1024 + ix
      const k = pos.length / 3,
        edge = ss(1.02, -0.31, clearance)
      const n = noise(x * 0.45, z * 0.45)
      const shake = ss(0.06, 3, caveDepth(x, z) * 3)
      const px = x + n * 0.24 * shake,
        pz = z + noise(x * 0.39 + 68, z * 0.4) * 0.24 * shake
      const rim = base + 2.28 + noise(x * 0.37, z * 0.37) * 1.11 + 0.36 * noise(x * 0.92, z * 0.92)
      const bottom = floor + 0.012 + (rim - floor - 0.012) * edge
      const top = vault(x, z, section)
      const lip = x > 207 && z > -74 ? ss(217.5, 219.35, x) : x < 0 ? ss(-93, -94.5, z) : 1
      // Tuck the rim behind the cliff face. The floor reaches the exact threshold.
      const inset = 1.38 * (1 - lip)
      const offsetX = x > 207 ? inset : 0,
        offsetZ = x < 0 ? -inset : 0
      pos.push(px + offsetX * edge, bottom, pz + offsetZ * edge, px + offsetX, top, pz + offsetZ)
      const tone = 0.79 + 0.29 * n + 0.08 * rng()
      const dirt = 1 - ss(0.04, 1.3, bottom - floor)
      col.push(
        (0.5 + 0.13 * dirt) * tone,
        (0.47 + 0.09 * dirt) * tone,
        0.49 * tone,
        0.5 * tone,
        0.47 * tone,
        0.49 * tone
      )
      const a = prev.get(id - 1),
        b = prev.get(id - 1024),
        d = prev.get(id - 1025)
      if (a !== undefined && b !== undefined && d !== undefined) {
        indices.push(d, a, b, a, k, b, d + 1, b + 1, a + 1, a + 1, b + 1, k + 1)
      }
      prev.set(id, k)
    }
  return { pos, col, indices }
}
process.stdout.write(JSON.stringify({ terrain, width: (N + 1) / 2, ...tunnels() }))
