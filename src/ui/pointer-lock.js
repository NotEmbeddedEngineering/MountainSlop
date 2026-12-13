function canCapture(event, window) {
  if (!event?.isTrusted || window.navigator.userActivation?.isActive === false) return false
  if (event.type === 'keydown') return event.code !== 'Escape' && !event.repeat
  if (event.pointerType === 'touch' || event.sourceCapabilities?.firesTouchEvents) return false
  return event.type === 'click' || (event.type === 'pointerdown' && event.button === 0)
}

export function pointerLock(view, { isPlaying, onLost, onError }) {
  const doc = view.ownerDocument
  const window = doc.defaultView
  let pending = null
  let locked = false
  let releasing = false
  let rawSupported = true

  function release() {
    if (pending) pending.cancelled = true
    if (doc.pointerLockElement === view && !releasing) {
      releasing = true
      doc.exitPointerLock()
    }
  }

  function failed(attempt, retryWithAcceleration) {
    if (pending !== attempt) return
    pending = null
    if (retryWithAcceleration) rawSupported = false
    if (attempt.cancelled || !isPlaying()) return
    // A slow rejection can outlive the gesture that started the request.
    if (retryWithAcceleration && canCapture(attempt.event, window)) request(attempt.event, false)
    else onError()
  }

  function request(event, raw) {
    const attempt = { event, raw, cancelled: false, usesPromise: false }
    pending = attempt
    try {
      const result = raw ? view.requestPointerLock({ unadjustedMovement: true }) : view.requestPointerLock()
      if (result?.then) {
        attempt.usesPromise = true
        result.catch((error) => failed(attempt, raw && error?.name === 'NotSupportedError'))
      }
    } catch (error) {
      // Some legacy implementations throw if an options argument is supplied.
      failed(attempt, raw && (error?.name === 'NotSupportedError' || error instanceof TypeError))
    }
  }

  function capture(event) {
    if (!isPlaying() || pending || releasing || doc.pointerLockElement || !canCapture(event, window)) return
    if (typeof view.requestPointerLock === 'function') request(event, rawSupported)
    else onError()
  }

  doc.addEventListener('pointerlockchange', () => {
    if (doc.pointerLockElement === view) {
      const cancelled = pending?.cancelled
      pending = null
      locked = true
      if (cancelled || !isPlaying()) release()
      return
    }
    const lost = locked && !releasing
    locked = false
    releasing = false
    if (lost && isPlaying()) onLost()
  })
  doc.addEventListener('pointerlockerror', () => {
    // When both surfaces report a failure, the promise gives the reason.
    if (pending && !pending.usesPromise) failed(pending, pending.raw)
  })

  return { capture, release }
}
