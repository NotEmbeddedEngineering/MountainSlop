// Sample the playable banks and flow times in world space for Blender.
import { generate, height, mix } from '../src/world/terrain.js'
import { streamBed, outletStart } from '../src/world/flow.js'
import { poolLevel } from '../src/world/cave.js'
generate()

function course(upper) {
  const { pos: p, flow } = streamBed(upper),
    rows = []
  for (let i = 0; i < p.length; i += 6)
    rows.push([p[i], p[i + 3], p[i + 1], p[i + 2], flow[i + 1], flow[i + 2]])
  return rows
}

function valley() {
  const river = course(false)
  const rows = []
  // Keep the 13 channel vertices all the way through the basin. On the
  // wide rows add 27 columns on each side, terminating on dry ground.
  function section([left, right, y, z, elapsed, weight]) {
    const row = []
    const wide = z <= 80
    for (let i = wide ? -27 : 0; i <= (wide ? 39 : 12); i++) {
      const x =
        i < 0
          ? mix(left, -102, -i / 27)
          : i > 12
            ? mix(right, 96, (i - 12) / 27)
            : mix(left, right, i / 12)
      const u = Math.max(-1, Math.min(1, i / 6 - 1))
      row.push([x, y, z, u, elapsed, i < 0 || i > 12 ? 0 : weight, wide ? height(x, z) - y : 0])
    }
    rows.push(row)
  }
  for (let j = 0; j < 54; j++)
    section([river[0][0], river[0][1], 0, mix(-94.5, outletStart, j / 54), 0, 0])
  for (const row of river) section(row)
  return rows
}

const pond = Array.from({ length: 23 }, (_, j) =>
  Array.from({ length: 27 }, (_, i) => {
    const x = 159 + 2 * i,
      z = 149 + 2 * j
    return [x, 19, z, 0, 0, 0, height(x, z) - 19]
  })
)
process.stdout.write(JSON.stringify({ valley: valley(), pond, creek: course(true), poolLevel }))
