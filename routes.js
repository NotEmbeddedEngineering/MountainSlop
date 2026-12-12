import assert from 'node:assert/strict'
import {
  ground,
  height,
  water,
  generate,
  dist,
  southern,
  branches,
  walls,
  peak,
  hyp,
} from './terrain.js'
import { routes, navigator } from './guide.js'
import { outdoors } from './nature.js'
import { landmarks } from './landmarks.js'
import { simulate, solids, walker, restHere } from './hike.js'
generate()
outdoors()
landmarks()
solids()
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
      let a = ground(p.x, p.z)
      p.yaw = -Math.atan2(g[0] - p.x, p.z - g[1])
      simulate(p, { fw: 1, right: 0, run: true, hold: true }, 1 / 60, emptySound)
      let h = ground(p.x, p.z)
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
  if (id === 3) assert.equal(ground(p.x, p.z), 61.4)
  console.log(
    names[id],
    Math.round(p.meters) + ' m',
    Math.round(totalGain) + ' m podejść',
    Math.round(p.seconds) + ' s'
  )
}
;[routes[1], routes[2], southern, ...branches].forEach(run)
function walkUntil(p, g) {
  let fw = 1
  for (let i = 0; i < 60 * 20 && dist(p.x, p.z, g) > 0.23; i++) {
    p.yaw = -Math.atan2(g[0] - p.x, p.z - g[1])
    simulate(p, { fw, right: 0, hold: false, run: false }, 1 / 60, emptySound)
  }
  assert.ok(dist(p.x, p.z, g) < 0.25, 'Nie można dojść do ' + g)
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
