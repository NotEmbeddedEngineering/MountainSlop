import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { readMesh } from '../src/render/mesh.js'
import { walker, simulate, feetAt, eyeHeight } from '../src/play/hike.js'
import { passages, caveGuide, caveSection } from '../src/world/cave.js'
import { height } from '../src/world/terrain.js'
import { navigator } from '../src/play/guide.js'
const control = { fw: 1, right: 0, run: true, hold: false }
function advance(p, x, z) {
  const feet = feetAt(p)
  p.yaw = -Math.atan2(x - p.x, p.z - z)
  simulate(p, control, 1 / 60, () => {})
  assert.ok(
    Number.isFinite(p.feet) &&
      Math.abs(p.feet - feet) < (p.x >= 54 && p.x <= 70 && Math.abs(p.z - 49.3) < 1 ? 0.61 : 0.28),
    'Skok przy ' + [p.x, p.z, feet, p.feet]
  )
  if (p.underground) {
    assert.ok(caveSection(p.x, p.z).clearance > 1)
    assert.ok(
      Math.abs(eyeHeight(p) - p.feet - 1.723) < 0.001,
      'Wczytanie gry przeniosło kamerę na powierzchnię'
    )
    assert.ok(p.viewY - p.feet < 2.32, 'Kamera nad korytarzem ' + [p.x, p.z, p.viewY, p.feet])
    if (p.cave > 0.58)
      assert.ok(height(p.x, p.z) > p.feet + 2.25, 'Teren przecina korytarz ' + [p.x, p.z])
  }
}
function until(p, condition, target, seconds = 130) {
  for (let i = 0; i < 60 * seconds; i++) {
    if (condition(p)) return
    const { x, z } = target(p)
    advance(p, x, z)
  }
  assert.fail('Nieosiągalny cel ' + JSON.stringify([p.x, p.z, p.feet, p.mode, p.caveGoal, target(p)]))
}
function goTo(p, x, z, r = 0.38) {
  until(
    p,
    () => Math.hypot(p.x - x, p.z - z) < r,
    () => ({ x, z }),
    14
  )
}
function propsCheck() {
  for (const id of ['lantern', 'quartz', 'orecart', 'calcite']) {
    const bytes = readFileSync(new URL('../src/scene/' + id + '.mesh', import.meta.url))
    const geo = readMesh(bytes)
    const { position, color } = geo.attributes
    assert.ok(position.count > 16 && color.count === position.count, id)
    assert.equal(geo.index.count % 3, 0)
    assert.ok(geo.index.count > 0 && geo.index.array.every((i) => i < position.count), id)
    assert.equal(bytes.length, 8 + position.count * 9 + geo.index.count * 2, id)
    geo.computeBoundingBox()
    const size = geo.boundingBox.max.y - geo.boundingBox.min.y
    assert.ok(size > 0.22 && size < 4, id)
  }
}
export function checkCave() {
  propsCheck()
  const p = walker()
  p.route = 3
  until(p, (p) => p.underground, navigator, 180)
  assert.equal(p.caveGoal, 4)
  until(p, (p) => !p.underground, caveGuide)
  assert.ok(Math.abs(p.x + 21) < 2.8)
  goTo(p, -21, -89)
  goTo(p, -21, -99)
  assert.equal(p.caveGoal, 0)
  p.caveGoal = 2
  until(p, (p) => Math.hypot(p.x - 268, p.z + 128) < 2.5, caveGuide)
  assert.equal(p.cave, 1)
  p.caveGoal = 0
  until(p, (p) => !p.underground, caveGuide)
  assert.ok(p.x > 216)
  goTo(p, 214, -58)
  for (const path of [passages[0], passages[2], passages[4]]) for (const [x, z] of path) goTo(p, x, z)
  goTo(p, -21, -90)
  assert.equal(p.underground, false)
  console.log('Grota · podejście, dwa wyjścia, obie odnogi, sztolnia i kompas')
}
