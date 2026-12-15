import assert from 'node:assert/strict'
import { bearStep, health, updateHealth } from '../src/play/encounters.js'
import { dragon, dragonStep, seesPlayer } from '../src/play/dragon.js'
import { walker, feetAt, simulate } from '../src/play/hike.js'
import { caveGuide, caveSection } from '../src/world/cave.js'
import { vault } from '../src/world/vault.js'

const silent = () => {}
const bear = () => ({ x: 29, z: 206, x0: 29, z0: 206, yaw: -0.36 })
function hiker(x, z, underground = false) {
  const p = { ...walker(), x, z, underground }
  p.feet = feetAt(p)
  return p
}

function encounter(step, enemy, p, rate, dodge) {
  const events = []
  const sound = (kind) => events.push(kind)
  const state = health()
  for (let i = 0; i < 3 * rate; i++) {
    // Step off the locked attack axis during the wind-up.
    if (dodge && i >= 1.15 * rate && i < 1.65 * rate) {
      if (p.underground) p.z += 5 / rate
      else p.x += 5 / rate
      p.feet = feetAt(p)
    }
    const attack = step(enemy, p, 1 / rate, sound, () => 0.42)
    updateHealth(p, state, 1 / rate, attack, sound)
    if (!i && step === bearStep) assert.equal(state.source, 'Kokainowy miś')
    if (!i) assert.ok(state.warning && p.hp === 100, 'Brakuje ostrzeżenia przed atakiem')
  }
  assert.equal(events.filter((x) => x === 'hit').length, dodge ? 0 : 1)
  assert.equal(p.hp, dodge ? 100 : p.underground ? 60 : 66)
  return events
}

function followCompass(x, z, goal) {
  const p = hiker(x, z, true)
  p.caveGoal = goal
  const a = dragon()
  const control = { fw: 1, right: 0, run: false, hold: false }
  for (let i = 0; i < 60 * 110 && p.underground; i++) {
    const next = caveGuide(p)
    p.yaw = -Math.atan2(next.x - p.x, p.z - next.z)
    simulate(p, control, 1 / 60, silent)
    if (dragonStep(a, p, 1 / 60, silent)) return
  }
  assert.fail('Brak spotkania ze smokiem podczas przejścia od wejścia przy ' + [x, z])
}

function bearReactions(rate) {
  const calm = bear()
  const p = hiker(29, 199)
  let draws = 0
  for (let i = 0; i < rate * 4; i++) {
    assert.equal(
      bearStep(calm, p, 1 / rate, silent, () => {
        draws++
        return 0.99
      }),
      undefined
    )
  }
  assert.equal(draws, 1, 'Reakcję losujemy tylko przy pierwszym podejściu')
  bearStep(calm, hiker(29, 182), 1 / rate, silent)
  assert.ok(bearStep(calm, p, 1 / rate, silent, () => 0.15))

  // Dodge the first lunge, then stand still. The bear must turn back,
  // telegraph the next two charges and stop before a fourth one.
  const wild = bear(),
    events = [],
    hits = []
  let fastest = 0
  for (let i = 0; i < rate * 10; i++) {
    if (i / rate > 1.16 && i / rate < 1.78) {
      p.x += 5 / rate
      p.feet = feetAt(p)
    }
    const attack = bearStep(
      wild,
      p,
      1 / rate,
      (kind) => events.push(kind),
      () => 0.1
    )
    if (attack) assert.equal(attack.name, 'Kokainowy miś')
    if (attack?.damage) hits.push(i / rate)
    fastest = Math.max(fastest, wild.velocity)
    assert.ok(Math.hypot(wild.x - wild.x0, wild.z - wild.z0) <= 38)
  }
  assert.deepEqual(events, ['rage', 'rush', 'pursuit', 'snarl', 'rush', 'pursuit', 'snarl', 'rush'])
  assert.ok(fastest > 13 && hits.length === 2 && hits[0] > 3 && hits[1] - hits[0] > 1.8)
  assert.equal(wild.action, 'rest')
  assert.equal(wild.rage, 0)

  const escape = bear()
  let hurt = false
  for (let i = 0; i < rate * 9; i++) {
    const runner = hiker(29, 199 - 7.2 * Math.max(0, i / rate - 1.1))
    runner.mode = 'run'
    const attack = bearStep(escape, runner, 1 / rate, silent, () => 0.4)
    if (attack?.damage) hurt = true
    if (i === 0) assert.ok(escape.rage > 0)
  }
  assert.ok(!hurt && !escape.rage)
}

export function checkEncounters() {
  followCompass(217.9, -58.5, 4)
  followCompass(-21, -93.4, 0)
  const far = hiker(29, 194)
  assert.equal(bearStep(bear(), far, 0.1, silent), undefined)
  far.mode = 'run'
  assert.ok(
    bearStep(bear(), far, 0.1, silent, () => 0.25),
    'Bieg powinien zwracać uwagę z daleka'
  )
  assert.equal(bearStep(bear(), hiker(29, 199, true), 0.1, silent), undefined)
  assert.equal(dragonStep(dragon(), hiker(211, -125.7), 0.1, silent), undefined)
  for (const rate of [10, 60]) {
    bearReactions(rate)
    for (const dodge of [true, false]) {
      const dash = encounter(bearStep, bear(), hiker(29, 199), rate, dodge)
      assert.deepEqual(dash.slice(0, 2), ['roar', 'charge'])
      const fire = encounter(dragonStep, dragon(), hiker(211, -125.7, true), rate, dodge)
      assert.ok(fire.includes('inhale') && fire.includes('fire'))
    }
  }

  const a = dragon()
  const distant = hiker(108, -116, true)
  let hall = false,
    fork = false
  for (let i = 0; i < 430; i++) {
    assert.equal(dragonStep(a, distant, 0.1, silent), undefined)
    const s = caveSection(a.x, a.z)
    assert.ok(s.clearance > 2.45 && a.y > s.floor + 1.35 && a.y < vault(a.x, a.z, s) - 1.5)
    if (Math.hypot(a.x - 244, a.z + 95) < 1) hall = true
    if (Math.hypot(a.x - 183, a.z + 114) < 1) fork = true
  }
  assert.ok(hall && fork)
  const hidden = hiker(232, -97, true)
  assert.ok(caveSection(hidden.x, hidden.z).clearance > 1.15)
  Object.assign(a, {
    x: 234.56,
    y: 19.68,
    z: -102.42,
    action: 'fire',
    yaw: Math.atan2(-2.56, 5.42),
    pitch: 0,
    timer: 0.8,
  })
  assert.equal(seesPlayer(a, hidden), false)
  assert.equal(dragonStep(a, hidden, 0.1, silent).damage, undefined)
  assert.ok(a.reach < 6, 'Płomień przeszedł przez ścianę')

  const p = walker(),
    state = health()
  const hit = { name: 'Smok Wawelski', damage: 40 }
  updateHealth(p, state, 0.1, hit, silent)
  for (let i = 0; i < 79; i++) updateHealth(p, state, 0.1, null, silent)
  assert.equal(p.hp, 60)
  for (let i = 0; i < 86; i++) updateHealth(p, state, 0.1, null, silent)
  assert.equal(p.hp, 100)
  for (let i = 0; i < 3; i++) updateHealth(p, state, 0.1, hit, silent)
  assert.equal(p.hp, 0)
  console.log('Spotkania · patrol, szarża, szał, ucieczka, ogień, osłona, uniki i regeneracja')
}
