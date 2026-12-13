import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { directions, skyClock, targetAngle, isNight, restUntil } from '../src/world/sky.js'
import { streamBed } from '../src/world/flow.js'
import { ground, paths, riverX, creekX } from '../src/world/terrain.js'
import { tower, towerFloor, towerStep, platform } from '../src/world/tower.js'
import { lookout } from '../src/scene/tower.js'

function terrainChecks() {
  let grade = 0,
    bank = 0
  for (const path of paths) {
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [a, b] = path[i]
      const len = Math.hypot(a - x, b - z),
        dx = (a - x) / len,
        dz = (b - z) / len
      for (let s = 0; s < len; s += 0.25) {
        const sample = (forward, side) =>
          ground(x + dx * (s + forward) - dz * side, z + dz * (s + forward) + dx * side)
        grade = Math.max(grade, Math.abs(sample(0.5, 0) - sample(-0.5, 0)))
        bank = Math.max(bank, Math.abs(sample(0, 0.8) - sample(0, -0.8)) / 1.6)
      }
    }
  }
  const angle = (v) => ((180 / Math.PI) * Math.atan(v)).toFixed(1) + '°'
  console.log('Największy spadek wzdłuż i w poprzek szlaku', angle(grade), angle(bank))
  assert.ok(grade < 0.69 && bank < 0.26)
}

function flowChecks() {
  for (const upper of [false, true]) {
    const { pos, flow, indices } = streamBed(upper)
    const center = upper ? creekX : riverX
    assert.equal(indices.length, pos.length - 6)
    for (let k = 6; k < pos.length; k += 6) {
      const z = pos[k + 2]
      assert.ok(Math.abs((pos[k] + pos[k + 3]) * 0.5 - center(z)) < 1e-6)
      assert.ok(z > pos[k - 4] && pos[k + 1] <= pos[k - 5])
      assert.ok(flow[k + 1] > flow[k - 5])
      assert.equal(flow[k + 1], flow[k + 4])
      assert.equal(flow[k], -1)
      assert.equal(flow[k + 3], 1)
    }
  }
}

function timeChecks() {
  const clock = skyClock()
  let prev = clock(targetAngle(1), 0)
  for (const [preset, night] of [
    [4, true],
    [1, false],
    [2, false],
    [3, false],
    [5, false],
  ]) {
    const target = targetAngle(preset)
    let moved = false
    for (let n = 0; n < 480; n++) {
      const angle = clock(target, 1 / 60)
      const delta = Math.abs(Math.sin((angle - prev) / 2))
      assert.ok(delta < 0.025, 'Nieciągły ruch nieba')
      if (delta > 1e-4) moved = true
      prev = angle
    }
    assert.ok(moved && Math.abs(Math.sin((prev - target) / 2)) < 1e-6)
    const { sunlight, moonlight } = directions(prev)
    assert.equal(sunlight[1] < 0, night)
    // At dusk the moon has already risen in the east.
    assert.equal(moonlight[1] > 0, night || preset === 3)
  }
  const player = { seconds: 2051 }
  restUntil(player, false)
  assert.ok(isNight(0, player))
  restUntil(player, true)
  assert.ok(!isNight(0, player))
}

function modelChecks() {
  const bytes = readFileSync(new URL('../src/scene/bukowiec.mesh', import.meta.url))
  const model = lookout(bytes)
  const { position: p } = model.geometry.attributes
  assert.ok(p.count > 1000)
  for (const i of model.geometry.index.array) assert.ok(i < p.count)
  const { x, z, base, perTurn, turns } = tower
  const elevations = new Set()
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getZ(i))
    if (Math.abs(d - tower.outer - 0.06) < 0.002) elevations.add(Math.round(1000 * p.getY(i)))
  }
  for (let n = 1; n <= perTurn * turns; n++) {
    const expected = (1000 * tower.rise * n) / (perTurn * turns)
    // The exported Blender mesh is quantised to whole millimetres.
    assert.ok(
      [...elevations].some((y) => Math.abs(y - expected) < 0.501),
      'Niezgodność poziomu stopnia ' + n
    )
  }
  assert.equal(towerFloor(x, z + 3, base), base)
  assert.equal(towerFloor(x, z + 3, platform), platform)
  assert.deepEqual(towerStep(x - 4, z - 0.1, x - 3.98, z + 0.01, platform), [x - 4, z - 0.1])
}

export function checkWorld() {
  terrainChecks()
  flowChecks()
  timeChecks()
  modelChecks()
  console.log('Model, spadki szlaków, oba cieki wodne i zegar nieba OK')
}
