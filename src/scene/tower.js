import { readMesh } from '../render/mesh.js'
import { sign } from './signs.js'
import * as T from 'three'
import { basic, geometry, scene, glow } from '../render/view.js'
import { tower, platform } from '../world/tower.js'
import { Batch } from '../render/batch.js'

// art/bukowiec.py writes local millimetres, 8-bit RGB and 16-bit triangle indices.
export function lookout(bytes) {
  const g = readMesh(bytes)
  const model = new T.Mesh(g, basic)
  const { x, z, base, frame } = tower
  model.position.set(x, base, z)
  scene.add(model)
  const b = new Batch(),
    lights = new Batch()
  for (const s of [-1, 1]) {
    const a = (s * Math.PI) / 8
    lights.beam(
      [x + (frame + 0.51) * Math.sin(a), base + 2.03, z + (frame + 0.51) * Math.cos(a)],
      [x + (frame + 0.51) * Math.sin(a), base + 2.42, z + (frame + 0.51) * Math.cos(a)],
      0.143,
      0xffcb74,
      0.143,
      true
    )
  }
  lights.mesh(glow)
  b.box(x, base + 3.46, z + 4.49, 3.55, 0.76, 0.26, 0x542e18)
  sign('BUKOWIEC', x, base + 3.46, z + 4.64, 3.46, 0.69, 0, true)
  b.box(x, platform + 1.44, z - 5.15, 2.77, 0.44, 0.17, 0x683817)
  sign('WIELKA TURNIA   ↗', x, platform + 1.44, z - 5.04, 2.69, 0.39)
  b.mesh()
  return model
}
