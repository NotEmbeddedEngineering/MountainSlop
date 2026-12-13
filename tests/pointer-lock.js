import assert from 'node:assert/strict'
import { pointerLock } from '../src/ui/pointer-lock.js'

const click = { isTrusted: true, type: 'click', pointerType: 'mouse' }
const escape = { isTrusted: true, type: 'keydown', code: 'Escape' }
const unsupported = new DOMException('Raw mouse input is unavailable', 'NotSupportedError')

function setup(request) {
  const doc = new EventTarget()
  const activation = { isActive: true }
  doc.defaultView = { navigator: { userActivation: activation } }
  doc.pointerLockElement = null
  const calls = []
  const view = {
    ownerDocument: doc,
    requestPointerLock(...args) {
      calls.push(args)
      return request?.(...args)
    },
  }
  let exits = 0
  doc.exitPointerLock = () => exits++
  let playing = true
  let pauses = 0
  let errors = 0
  const lock = pointerLock(view, {
    isPlaying: () => playing,
    onLost: () => pauses++,
    onError: () => errors++,
  })
  return {
    lock,
    calls,
    activation,
    get pauses() {
      return pauses
    },
    get errors() {
      return errors
    },
    get exits() {
      return exits
    },
    setPlaying(value) {
      playing = value
    },
    change(element) {
      doc.pointerLockElement = element ? view : null
      doc.dispatchEvent(new Event('pointerlockchange'))
    },
    error() {
      doc.dispatchEvent(new Event('pointerlockerror'))
    },
  }
}

{
  const p = setup()
  p.lock.capture()
  p.lock.capture({ ...click, isTrusted: false })
  p.lock.capture({ ...click, pointerType: 'touch' })
  p.lock.capture(escape)
  p.activation.isActive = false
  p.lock.capture(click)
  assert.equal(p.calls.length, 0)
  p.activation.isActive = true
  p.lock.capture(click)
  p.lock.capture(click)
  assert.deepEqual(p.calls, [[{ unadjustedMovement: true }]])
  p.change(true)
  p.change(false)
  p.change(false)
  assert.equal(p.pauses, 1)
}

{
  const p = setup((options) => options ? Promise.reject(unsupported) : Promise.resolve())
  p.lock.capture(click)
  p.error()
  await Promise.resolve()
  assert.deepEqual(p.calls, [[{ unadjustedMovement: true }], []])
  p.change(true)
  p.setPlaying(false)
  p.lock.release()
  p.setPlaying(true)
  p.lock.capture(click)
  p.change(false)
  assert.equal(p.exits, 1)
  assert.equal(p.pauses, 0)
  assert.equal(p.errors, 0)
  p.lock.capture(click)
  assert.deepEqual(p.calls.at(-1), [])
}

{
  const p = setup(() => Promise.reject(unsupported))
  p.lock.capture(click)
  p.activation.isActive = false
  await Promise.resolve()
  assert.equal(p.calls.length, 1)
  assert.equal(p.errors, 1)
  p.activation.isActive = true
  p.lock.capture(click)
  await Promise.resolve()
  assert.deepEqual(p.calls.at(-1), [])
}

{
  const p = setup(() => Promise.reject(new DOMException('Permission denied', 'NotAllowedError')))
  p.lock.capture(click)
  p.error()
  await Promise.resolve()
  assert.equal(p.calls.length, 1)
  assert.equal(p.errors, 1)
  assert.equal(p.pauses, 0)
}

{
  // Legacy implementations signal errors using events and return no promise.
  const p = setup()
  p.lock.capture(click)
  p.error()
  assert.deepEqual(p.calls, [[{ unadjustedMovement: true }], []])
  p.error()
  assert.equal(p.errors, 1)
  assert.equal(p.pauses, 0)
}

{
  const p = setup()
  p.lock.capture(click)
  p.setPlaying(false)
  p.lock.release()
  p.setPlaying(true)
  p.change(true)
  p.change(false)
  assert.equal(p.exits, 1)
  assert.equal(p.pauses, 0)
  assert.equal(p.errors, 0)
}

console.log('Sterowanie · gest, tryb awaryjny, odmowa i zwolnienie kursora')
