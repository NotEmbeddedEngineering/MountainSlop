import * as T from 'three'
import { random } from '../world/terrain.js'

// A tapered fan of paired side shoots in the UV diamond from art/las.py.
// Generate once, then let texture filtering blend the needles at a distance.
export function needleFan() {
  const rand = random(9256)
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 768
  const ctx = canvas.getContext('2d')
  ctx.lineCap = 'round'
  function line(x, y, u, v, width, gray) {
    ctx.strokeStyle = 'rgb(' + gray + ',' + gray + ',' + gray + ')'
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  function twig(x, y, u, v, thickness) {
    const dx = u - x,
      dy = v - y
    const length = Math.hypot(dx, dy)
    const side = thickness / length
    line(x, y, u, v, thickness * 0.46, 133)
    for (let i = 0; i < length / 2; i++) {
      const t = rand()
      const a = x + t * dx,
        b = y + t * dy
      const angle = (i % 2 === 0 ? -1 : 1) * side * (0.4 + rand() * 0.65) * (1.08 - t * 0.42)
      const advance = side * (0.54 + rand())
      line(
        a,
        b,
        a + advance * dx + angle * dy,
        b + advance * dy - angle * dx,
        1.4 + rand() * 2.9,
        Math.floor(113 + rand() * 107 + 32 * t)
      )
    }
  }
  twig(256, 0, 256, 749, 16)
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const y = 12 + i * 36 + rand() * 24
      const extent = Math.sin((Math.PI * (y + 32)) / 790)
      const dx = sign * (11 + 136 * extent) * (0.61 + 0.45 * rand())
      const dy = Math.min(735 - y, 39 + extent * (29 + rand() * 66))
      const x = 256 + 8 * Math.sin(0.036 * y)
      twig(x, y, x + dx, y + dy, 8 + rand() * 6)
      for (let j = 1; j <= 5; j++) {
        const s = j * 0.13
        const reach = (0.22 + rand() * 0.2) * (1 - 0.58 * s)
        const offset = (j % 2 === 0 ? 1 : -1) * reach
        const a = x + dx * s,
          b = y + dy * s
        twig(a, b, a + dx * reach + dy * offset, b + dy * reach - dx * offset, 6 + rand() * 4)
      }
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.flipY = false
  tex.anisotropy = 4
  return tex
}

// Tile overlapping leaf clusters, keeping the outer gaps transparent and
// wrapping the edge leaves so that there are no seams in a moving crown.
export function leafClusters() {
  const rand = random(68913)
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')
  for (let i = 0; i < 470; i++) {
    const u = rand() * 512,
      v = rand() * 512,
      turn = rand() * Math.PI * 2
    for (let j = 0; j < 7; j++) {
      const a = turn + j * 2.39
      const x = u + Math.cos(a) * rand() * 24,
        y = v + Math.sin(a) * rand() * 24
      const l = 7 + rand() * 9,
        shade = Math.floor(90 + rand() * 160)
      ctx.fillStyle = 'rgb(' + shade + ',' + shade + ',' + shade + ')'
      for (const dx of [-512, 0, 512])
        for (const dy of [-512, 0, 512]) {
          if (x + dx < -l || y + dy < -l || x + dx > 512 + l || y + dy > 512 + l) continue
          ctx.save()
          ctx.translate(x + dx, y + dy)
          ctx.rotate(a)
          ctx.beginPath()
          ctx.moveTo(-l, 0)
          ctx.quadraticCurveTo(-l * 0.3, l, l, 0)
          ctx.quadraticCurveTo(-l * 0.3, -l, -l, 0)
          ctx.fill()
          ctx.restore()
        }
    }
  }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
