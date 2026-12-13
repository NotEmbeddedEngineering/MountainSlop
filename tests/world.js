import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { directions, skyClock, targetAngle, isNight, restUntil } from '../src/world/sky.js'
import { waterMesh } from '../src/render/water-mesh.js'
import { currentAt, outletStart, outletWeight, streamBed } from '../src/world/flow.js'
import { ground, paths, riverX, riverW, creekX } from '../src/world/terrain.js'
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

function outletChecks() {
  const bytes = readFileSync(new URL('../src/scene/valley.mesh', import.meta.url))
  const mesh = waterMesh(new Uint8Array(bytes))
  const { position, channel } = mesh.attributes
  // Each edge of the old join must belong to one triangle on either side.
  // Coincident vertices in two disconnected meshes would fail this check.
  const row = new Map(),
    edges = new Map()
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i),
      x = position.getX(i)
    if (z !== 80 || Math.abs(x - riverX(z)) > riverW(z) + 2.41) continue
    const index = Math.round((channel.getX(i) + 1) * 6)
    assert.ok(!row.has(index))
    assert.ok(Math.abs(channel.getZ(i) - outletWeight(z)) < 1e-6)
    assert.equal(position.getY(i), 0)
    row.set(index, i)
  }
  assert.equal(row.size, 13)
  const indices = mesh.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const face = [...indices.subarray(i, i + 3)]
    const seam = face.filter((v) => position.getZ(v) === 80)
    if (seam.length !== 2) continue
    const key = seam.sort((a, b) => a - b).join(',')
    const other = face.find((v) => position.getZ(v) !== 80)
    const sides = edges.get(key) || new Set()
    sides.add(Math.sign(position.getZ(other) - 80))
    edges.set(key, sides)
  }
  for (let i = 0; i < 12; i++) {
    const key = [row.get(i), row.get(i + 1)].sort((a, b) => a - b).join(',')
    assert.deepEqual(edges.get(key), new Set([-1, 1]))
  }
  const center = (z) => currentAt(riverX(z), z)
  assert.equal(center(outletStart).z, 0)
  assert.ok(center(74).z > 0 && center(74).z < center(80).z && center(80).z < center(96).z)
  assert.ok(Math.abs(center(80.01).z - center(79.99).z) < 0.005)
  for (const z of [78, 98, 130, 176, 213, 284]) {
    const v = center(z)
    assert.ok(v.z > 0 && v.z > currentAt(riverX(z) + riverW(z) * 0.91, z).z)
    assert.ok(Math.abs(v.x / v.z - (riverX(z + 0.5) - riverX(z - 0.5))) < 1e-6)
  }
}

function flowChecks() {
  outletChecks()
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
