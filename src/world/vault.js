import { clamp, noise } from './terrain.js'

export function vault(x, z, section) {
  const { base, width, clearance } = section
  const rise = Math.sqrt(clamp((clearance + 0.32) / width))
  const height = Math.min(13.9, 3.8 + 0.85 * width)
  const rim = 2.28 + noise(x * 0.37, z * 0.37) * 1.11 + 0.36 * noise(x * 0.92, z * 0.92)
  return (
    base +
    rim +
    (height - rim + noise(x * 0.22, z * 0.22) * 1.2 + noise(x * 0.62, z * 0.62) * 0.42) * rise
  )
}
