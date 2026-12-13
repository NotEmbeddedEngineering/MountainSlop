import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { camera, scene, needles, leafy, leaf, treeShadowLayer } from '../src/render/view.js'
import { updateForest } from '../src/scene/nature.js'
import { trail, height, water, walls, hyp } from '../src/world/terrain.js'

export function checkForest(logs) {
  assert.ok(logs.some((log) => log.fresh) && logs.some((log) => !log.fresh))
  assert.ok(logs.some(({ x, z }) => hyp(x - 20, z - 101) < 12))
  for (const { mat } of logs) {
    const scale = mat.getMaxScaleOnAxis()
    for (let t = -4; t <= 4; t++) {
      const { x, y, z } = new Vector3(t, 0, 0).applyMatrix4(mat)
      assert.ok(Math.abs(height(x, z) - y) < 0.17 * scale)
      assert.ok(trail(x, z) > 2.7 && water(x, z) < height(x, z) - 0.4)
      assert.ok(walls.some((w) => hyp(w.x - x, w.z - z) < 0.001 && w.r > 0.16))
    }
  }

  const trees = scene.children.filter((m) => [leaf, needles, leafy].includes(m.material))
  for (const { geometry: g, material } of trees) {
    const { position, uv } = g.attributes
    assert.ok(g.index.array.every((i) => i < position.count))
    if (material === needles) {
      assert.equal(uv.count, position.count)
      assert.ok(uv.normalized && uv.array.includes(255) && uv.array.includes(0))
    }
  }
  const visible = () => trees.reduce((total, t) => total + t.count, 0)
  const casters = () =>
    scene.children.filter((m) => m.layers.isEnabled(treeShadowLayer)).map((m) => m.count)
  camera.position.set(20, 8, 101)
  camera.aspect = 1.6
  camera.fov = 68
  updateForest(1, true)
  const forward = visible(),
    shadows = casters()
  assert.ok(forward > 0 && shadows.some((n) => n > 0))
  assert.equal(updateForest(1), false)
  camera.rotation.y = Math.PI
  assert.ok(updateForest(1))
  assert.deepEqual(casters(), shadows)
  camera.rotation.y = 0
  camera.fov = 12
  assert.ok(updateForest(1))
  assert.ok(visible() > 0 && visible() < forward)
  camera.fov = 68
  updateForest(1)
  assert.equal(visible(), forward)
  console.log('Las · 6 gatunków, obrót, lornetka, cienie i wykroty na zboczach (' + logs.length + ')')
}
