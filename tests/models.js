import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { readPack, readMesh } from '../src/render/mesh.js'
import { N } from '../src/world/terrain.js'
import { passages, caveSection } from '../src/world/cave.js'
import { ranges } from '../src/render/panorama.js'

const asset = (key) =>
  new Uint8Array(readFileSync(new URL('../src/scene/' + key + '.mesh', import.meta.url)))

function inspect(g) {
  const pos = g.attributes.position
  assert.ok(pos.count > 0 && pos.array.every(Number.isFinite))
  assert.equal(pos.count, g.attributes.color.count)
  assert.ok(g.index.count > 0 && g.index.count % 3 === 0 && g.index.array.every((i) => i < pos.count))
  g.computeBoundingBox()
  return g.boundingBox
}

function fauna() {
  const bytes = asset('fauna'),
    view = new DataView(bytes.buffer)
  let cursor = 4 + view.getUint32(0, true)
  const species = JSON.parse(new TextDecoder().decode(bytes.subarray(4, cursor)))
  assert.equal(species.length, 5)
  const bear = species[1]
  assert.equal(bear.bones[bear.jaw][0], 'Żuchwa')
  assert.equal(bear.bones[bear.bones[bear.jaw][1]][0], 'Głowa')
  for (const { count, size, bones, walk, legs } of species) {
    assert.equal(legs.length, 4)
    assert.ok(count > 100 && size > 300 && walk.length > 8)
    bones.forEach(([, parent], i) => assert.ok(parent >= -1 && parent < i))
    assert.ok(walk.every((frame) => frame.length === bones.length && frame.every(Number.isFinite)))
    for (const j of legs) assert.ok(walk.some((frame) => Math.abs(frame[j] - walk[0][j]) > 0.02))
    for (let i = 0; i < count; i++, cursor += 12) {
      assert.ok(bytes[cursor + 9] < bones.length && bytes[cursor + 10] < bones.length)
    }
    for (let i = 0; i < size; i++, cursor += 2) assert.ok(view.getUint16(cursor, true) < count)
  }
  assert.equal(cursor, bytes.length)
}

export function collections() {
  fauna()
  const dragon = readPack(asset('smok'))
  for (const key of ['body', 'head', 'jaw', 'tail', 'tip', 'left', 'right']) inspect(dragon[key])
  const broadleaf = readPack(asset('lisciaste')),
    fallen = readPack(asset('wykroty'))
  for (const key of ['beech', 'birch']) {
    const layers = [0, 1, 2].map((i) => broadleaf[key + i])
    const heights = layers.map((g) => inspect(g).max.y)
    assert.ok(heights[0] > 9 && Math.max(...heights) - Math.min(...heights) < 1.5)
    assert.ok(
      layers[0].index.count > layers[1].index.count && layers[1].index.count > layers[2].index.count
    )
  }
  for (const key of ['spruce', 'pine']) {
    const b = inspect(fallen[key])
    assert.ok(b.min.x < -4 && b.max.x > 4 && b.max.y > 1.3 && b.max.y < 2.1)
  }
  const rocks = readPack(asset('skaly')),
    gear = readPack(asset('sprzet'))
  for (const k of ['mouth', 'gate', 'peak', 'rock', 'rib']) inspect(rocks[k])
  for (const k of ['torch', 'binos', 'hand']) {
    const b = inspect(gear[k])
    assert.ok(b.max.z - b.min.z < 0.9 && b.max.z - b.min.z > 0.12)
  }
  const builds = {
    lodge: asset('lodge'),
    bridge: asset('bridge'),
    upper: asset('upperbridge'),
    camp: asset('biwak'),
  }
  for (const k of ['lodge', 'bridge', 'upper']) inspect(readMesh(builds[k]))
  for (const m of Object.values(readPack(builds.camp))) inspect(m)
  assert.equal(asset('dolina').length, ((N + 1) / 2) ** 2)
  const tunnel = readMesh(asset('podziemia'), 100)
  inspect(tunnel)
  const p = tunnel.attributes.position
  // The export pairs floor and ceiling. Verify player clearance and grade
  // against the walking model, including both branches and the ore gallery.
  const floorGrid = new Set()
  for (let i = 0; i < p.count; i += 2) {
    const x = p.getX(i),
      z = p.getZ(i),
      sample = caveSection(x, z)
    if (sample.clearance < 1.32) continue
    assert.ok(p.getY(i + 1) > p.getY(i) + 1.9)
    assert.ok(Math.abs(sample.floor - p.getY(i)) < 0.32)
    floorGrid.add(Math.round(x) + ',' + Math.round(z))
  }
  for (const path of passages)
    for (const [x, z] of path)
      assert.ok(floorGrid.has(Math.round(x) + ',' + Math.round(z)), 'Brak podłoża ' + [x, z])
  const mountains = ranges(asset('panorama'))
  assert.equal(mountains.length, 3)
  for (const geo of mountains) inspect(geo)
  console.log('Modele · szkielety i animacje, skały, wyposażenie, budynki, biwak i panorama')
  return { rocks, builds, broadleaf, fallen, trees: asset('las') }
}
