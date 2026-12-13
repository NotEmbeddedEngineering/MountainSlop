import * as T from 'three'
import { height, solid } from '../world/terrain.js'
import { scene, stoneMat } from '../render/view.js'

// Massifs off the marked route. Heights are relative to the sampled ridge,
// keeping the flag on Wielka Turnia higher than the neighbouring spires.
const ridges = [
  [-32, -401, 1.42, 0.84, 0.13],
  [119, -428, 1.77, 1.51, -0.47],
  [173, -311, 1.29, 1.34, 0.24],
  [-115, -315, 1.92, 1.49, -0.13],
  [-183, -397, 1.4, 1.54, 1.06],
  [-8, -354, 1.04, 1.21, 0.41],
  [120, -294, 0.91, 1.08, -0.63],
  [166, -218, 1.02, 1.24, 0.14],
  [-73, -218, 1.19, 0.9, -0.08],
]
export function formations(assets) {
  function put(g, x, y, z, width = 1, h = 1, yaw = 0) {
    if (!g) return
    if (!g.attributes.normal) g.computeVertexNormals()
    const item = new T.Mesh(g, stoneMat)
    item.position.set(x, y, z)
    item.rotation.y = yaw
    item.scale.set(width, h, width)
    scene.add(item)
  }
  put(assets?.gate, 203, 47.43, -57)
  for (const s of [-1, 1]) solid(203, -57 + s * 9.28, 5.24, 5.84, true)
  put(assets?.mouth, 217.85, 49, -58.5)
  put(assets?.mouth, -21, 0.56, -93.52, 0.855, 0.78, Math.PI / 2)
  for (const [x, z, r, h, angle] of ridges) {
    put(assets?.peak, x, height(x, z) - 2, z, r, h, angle)
    solid(x, z, 9.3 * r)
  }
}
