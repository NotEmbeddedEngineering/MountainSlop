// One cycle lasts just under 17 minutes. A clock angle of 0 is noon.
// Manual changes advance the same clock that drives the automatic cycle.
const tau = Math.PI * 2
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const presets = [null, 0.23, 1.14, 1.47, Math.PI, -1.34]
const cycle = (p) => 0.8 + (p?.seconds || 0) * 0.0063 + (p?.sunShift || 0)
export const targetAngle = (period, p) => presets[period] ?? cycle(p)
export const isNight = (period, p) => Math.cos(targetAngle(period, p)) < -0.16

export function restUntil(p, morning) {
  p.sunShift = (morning ? -0.93 : Math.PI) - cycle({ ...p, sunShift: 0 })
}

export function directions(t) {
  // The moon follows a slightly offset arc. Both paths extend below the horizon.
  const lunar = t + 0.16
  return {
    sunlight: [-0.85 * Math.sin(t), 0.78 * Math.cos(t) + 0.055, -0.67 + 0.19 * Math.cos(t)],
    moonlight: [0.92 * Math.sin(lunar), -0.61 * Math.cos(lunar) + 0.045, -0.85 + 0.19 * Math.cos(lunar)],
  }
}

export function skyClock() {
  let angle, previous, tween
  return (target, dt) => {
    if (angle === undefined) angle = target
    else if (Math.abs(wrap(target - previous)) > 0.012) {
      let arc = wrap(target - angle)
      // Let the sun set before a night and rise again on the way back.
      if (Math.abs(arc) > 1.65 && arc < 0) arc += tau
      tween = { start: angle, arc, time: 0, duration: 1 + Math.abs(arc) * 0.93 }
    }
    if (tween) {
      tween.time += dt
      tween.arc += wrap(target - tween.start - tween.arc)
      const u = Math.min(1, tween.time / tween.duration)
      angle = tween.start + tween.arc * u * u * (3 - 2 * u)
      if (u >= 1) tween = null
    } else angle = target
    previous = target
    return angle
  }
}
