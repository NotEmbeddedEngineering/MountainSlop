import { checkForest } from './forest.js'
import { collections } from './models.js'
import { formations } from '../src/scene/geology.js'
import assert from 'node:assert/strict'
import {
  ground,
  riverX,
  water,
  generate,
  dist,
  southern,
  branches,
  walls,
  peak,
  hyp,
} from '../src/world/terrain.js'
import { routes, navigator } from '../src/play/guide.js'
import { outdoors } from '../src/scene/nature.js'
import { landmarks } from '../src/scene/landmarks.js'
import { tower, platform } from '../src/world/tower.js'
import { feetAt, simulate, solids, walker, restHere } from '../src/play/hike.js'
import { checkCave } from './cave.js'
import { checkWorld } from './world.js'
import { checkEncounters } from './encounters.js'
generate()
checkWorld()
const { rocks, builds, trees, broadleaf, fallen } = collections()
formations(rocks)
checkForest(outdoors(trees, rocks.rock, broadleaf, fallen))
landmarks(builds)
solids()
checkCave()
checkEncounters()
const names = ['Schronisko', 'Siklawa', 'Biwak', 'Wieża', 'Kamienne Wrota', 'Żabi Stawek']
const emptySound = () => {}
function run(path, id) {
  let p = walker()
  p.x = path[0][0]
  p.z = path[0][1]
  p.route = id < 2 ? id + 1 : 0
  let climbs = 0,
    recovery = 0,
    wading = 0,
    totalGain = 0,
    chain = 0
  for (let g of path.slice(1)) {
    let start = p.seconds
    while (!p.done && dist(p.x, p.z, g) > 0.52) {
      let a = feetAt(p)
      p.yaw = -Math.atan2(g[0] - p.x, p.z - g[1])
      simulate(p, { fw: 1, right: 0, run: true, hold: true }, 1 / 60, emptySound)
      let h = feetAt(p)
      assert.ok(Number.isFinite(h) && p.stamina >= 0 && p.stamina <= 1)
      if (h > a) totalGain += h - a
      if (p.mode === 'climb') climbs++
      if (p.chain) chain++
      if (p.mode === 'recover') recovery++
      if (h < water(p.x, p.z) - 0.02) wading++
      if (p.route) {
        let arrow = navigator(p)
        assert.ok(Number.isFinite(arrow.remaining))
      }
      if (p.seconds - start > 55) {
        let nearby = walls.filter((w) => hyp(w.x - p.x, w.z - p.z) < Math.max(w.d, w.r) + 0.6)
        assert.fail(JSON.stringify({ g, x: p.x, z: p.z, nearby }))
      }
    }
  }
  assert.equal(wading, 0, 'Zalany odcinek trasy')
  if (id < 2) {
    assert.ok(p.done && climbs > 0 && recovery > 0 && chain > 0 && ground(p.x, p.z) > 275.55)
    assert.ok(navigator(p).remaining < 10)
  } else assert.ok(!p.done && dist(p.x, p.z, path.at(-1)) < 0.55)
  if (id === 2) assert.equal(restHere(p), 'camp')
  if (id === 3) {
    assert.equal(feetAt(p), tower.base)
    checkLookout(p)
  }
  console.log(
    names[id],
    Math.round(p.meters) + ' m',
    Math.round(totalGain) + ' m podejść',
    Math.round(p.seconds) + ' s'
  )
}
;[routes[1], routes[2], southern, ...branches].forEach(run)
function checkLookout(p) {
  const { x, z, perTurn, turns } = tower
  const stairs = Array.from({ length: perTurn * turns + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / perTurn
    return [x + 2.86 * Math.sin(a), z + 2.86 * Math.cos(a)]
  })
  const entrance = [x - 0.87, z + 2.9]
  walkUntil(p, entrance)
  for (const point of stairs) walkUntil(p, point)
  walkUntil(p, [x + 0.83, z + 2.9])
  assert.equal(feetAt(p), platform)
  walkUntil(p, [x, z])
  walkUntil(p, [x, z - 4])
  assert.equal(feetAt(p), platform)
  walkUntil(p, [x + 0.83, z + 2.9])
  for (const point of stairs.reverse()) walkUntil(p, point)
  walkUntil(p, entrance)
  walkUntil(p, [x - 0.8, z + 8])
  assert.equal(feetAt(p), tower.base)
  walkUntil(p, [x - 0.8, z + 5.9])
  const grip = { fw: 0, right: 0, run: false, hold: true }
  for (const dir of [1, -1]) {
    const goal = dir === 1 ? platform : tower.base
    for (let i = 0; i < 60 * 24 && p.stairGuide !== 2; i++) {
      const before = feetAt(p)
      simulate(p, grip, 1 / 60, emptySound)
      assert.ok(Math.abs(feetAt(p) - before) < 0.08, 'Skok podczas prowadzenia')
    }
    assert.equal(p.stairGuide, 2, JSON.stringify([p.x, p.z, p.feet, dir]))
    assert.equal(feetAt(p), goal)
    simulate(p, { ...grip, hold: false }, 1 / 60, emptySound)
  }
  console.log('Bukowiec · wejście, taras i zejście w obu trybach')
}
function walkUntil(p, g) {
  let fw = 1
  for (let i = 0; i < 60 * 20 && dist(p.x, p.z, g) > 0.23; i++) {
    p.yaw = -Math.atan2(g[0] - p.x, p.z - g[1])
    const before = feetAt(p)
    simulate(p, { fw, right: 0, hold: false, run: false }, 1 / 60, emptySound)
    if (p.x < -160) assert.ok(Math.abs(feetAt(p) - before) < 0.12, 'Skok wysokości na schodach')
  }
  assert.ok(dist(p.x, p.z, g) < 0.25, 'Nie można dojść do ' + g + ' z ' + [p.x, p.z, p.feet])
}
const trek = walker()
trek.x = 62
trek.z = 53
walkUntil(trek, [62, 40.5])
assert.equal(restHere(trek), 'hut')
walkUntil(trek, [62, 53])
trek.x = 0
trek.z = 0
walkUntil(trek, [1, 5])
assert.equal(trek.mode, 'swim')
assert.ok(trek.viewY >= 0.6)
const outlet = Object.assign(walker(), { x: riverX(78), z: 78 })
for (let i = 0; i < 60 * 8; i++) {
  simulate(outlet, { fw: 0, right: 0, run: false, hold: false }, 1 / 60, emptySound)
}
assert.ok(
  outlet.z > 81 && Math.abs(outlet.x - riverX(outlet.z)) < 0.05,
  'Brak ciągłości nurtu na odpływie ze stawu'
)
const swimmer = Object.assign(walker(), { x: riverX(95), z: 95 })
for (let i = 0; i < 60 * 10; i++) {
  simulate(swimmer, { fw: 0, right: 0, run: false, hold: false }, 1 / 60, emptySound)
  assert.ok(feetAt(swimmer) < 0, 'Pływak przeniesiony na kładkę')
}
assert.ok(swimmer.z > 102 && swimmer.x > riverX(95))
assert.ok(Math.abs(swimmer.x - riverX(swimmer.z)) < 0.05)
console.log('Nurt · przepłynięcie pod mostem')
for (let id = 1; id <= 2; id++) {
  let p = walker()
  p.route = id
  for (let i = 0; i < 60 * 380 && !p.done; i++) {
    const g = navigator(p)
    p.yaw = -Math.atan2(g.x - p.x, p.z - g.z)
    simulate(p, { fw: 1, right: 0, hold: true, run: true }, 1 / 60, emptySound)
  }
  console.log('Kompas', id, p.done, Math.round(p.x), Math.round(p.z))
  assert.ok(p.done, 'Nie udało się wejść według kompasu')
}
