import { height, water, ss, clamp, mix, paths, spots, hyp, noise } from '../world/terrain.js'
import { routes } from '../play/guide.js'
let map = null
const N = 900
export function bearing(p, g) {
  return Math.atan2(g.x - p.x, p.z - g.z) + p.yaw
}
export function azimuth(f) {
  return Math.atan2(Math.sin(f), Math.cos(f))
}
export function guide(p, goal) {
  let c = document.getElementById('compass').getContext('2d')
  c.clearRect(0, 0, 820, 124)
  c.textAlign = 'center'
  let scale = 326
  const head = -p.yaw,
    pi = Math.PI
  for (let i = 0; i < 72; i++) {
    const t = azimuth((i * pi) / 36 - head),
      x = 410 + t * scale
    if (x < 12 || x > 808) continue
    c.globalAlpha = ss(400, 265, Math.abs(x - 410))
    c.fillStyle = i == 0 ? '#ffcd83' : '#fffbea'
    if (i % 9 == 0) {
      c.font = '800 ' + (i % 18 === 0 ? '29' : '21') + 'px Manrope'
      c.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][i / 9], x, 39)
    } else c.fillRect(x - 1, 29, 2, i % 3 === 0 ? 18 : 9)
  }
  c.globalAlpha = 1
  c.beginPath()
  c.moveTo(410, 50)
  c.lineTo(402, 63)
  c.lineTo(418, 63)
  c.closePath()
  c.fillStyle = '#fffbec'
  c.fill()
  if (!goal) return
  let diff = azimuth(bearing(p, goal)),
    x = 410 + clamp(diff * scale, -355, 355)
  c.fillStyle = '#ffc777'
  c.save()
  c.translate(x, 88)
  if (Math.abs(diff) > 355 / scale) {
    c.beginPath()
    let d = Math.sign(diff)
    c.moveTo(17 * d, 0)
    c.lineTo(-7 * d, 12)
    c.lineTo(-7 * d, -12)
    c.closePath()
    c.fill()
  } else {
    c.rotate(pi * 0.25)
    c.fillRect(-10, -10, 20, 20)
    c.strokeStyle = '#ffda8b'
    c.lineWidth = 2
    c.strokeRect(-15, -15, 30, 30)
  }
  c.restore()
}
function paint() {
  map = document.createElement('canvas')
  map.width = map.height = N
  let c = map.getContext('2d'),
    img = c.createImageData(N, N),
    d = img.data
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++, k += 4) {
      let x = i - 450,
        z = j - 550,
        h = height(x, z),
        dx = height(x + 1.6, z) - h,
        dz = height(x, z + 1.6) - h
      let elevation = ss(24, 178, h),
        snow = ss(156, 250, h)
      let contour = (h + 1000) % 20 < 0.63 + hyp(dx, dz) * 0.27,
        shade = clamp(
          1 + 0.12 * (dx + dz) - 0.046 * hyp(dx, dz) + (Math.random() - 0.5) * 0.069,
          0.58,
          1.22
        )
      if (contour) shade *= 0.86
      let r = mix(125, 194, elevation) + snow * 39,
        g = mix(161, 164, elevation) + snow * 61,
        b = mix(119, 127, elevation) + snow * 87
      if (water(x, z) > h) {
        r = 54
        g = 139
        b = 158
        shade = 1 + noise(x * 0.073, z * 0.23) * 0.071
      }
      d[k] = r * shade
      d[k + 1] = g * shade
      d[k + 2] = b * shade
      d[k + 3] = 255
    }
  c.putImageData(img, 0, 0)
  c.translate(450, 550)
  c.lineJoin = c.lineCap = 'round'
  for (let i = 0; i < paths.length; i++) {
    c.beginPath()
    for (let [x, z] of paths[i]) c.lineTo(x, z)
    c.setLineDash([])
    c.lineWidth = 7.6
    c.strokeStyle = '#fff5cfce'
    c.stroke()
    c.setLineDash([11, 5])
    c.lineWidth = 4.5
    c.strokeStyle = ['#a93522', '#294c77', '#ae7300', '#346447', '#346447', '#346447'][i]
    c.stroke()
  }
  c.setLineDash([])
  c.textAlign = 'center'
  c.fillStyle = '#173935'
  c.font = '800 24px Manrope'
  c.fillText('N', 374, -489)
  c.beginPath()
  c.moveTo(374, -477)
  c.lineTo(387, -430)
  c.lineTo(374, -441)
  c.lineTo(361, -430)
  c.fill()
  c.lineWidth = 4
  c.strokeStyle = '#183634'
  c.beginPath()
  c.moveTo(-389, 287)
  c.lineTo(-389, 297)
  c.lineTo(-289, 297)
  c.lineTo(-289, 287)
  c.stroke()
  c.font = '800 21px Manrope'
  c.fillText('100 m', -339, 278)
  let off = [
    [17, 14],
    [-20, 19],
    [24, 3],
    [-52, -10],
    [22, -11],
    [23, 11],
    [24, 7],
    [-18, 9],
    [17, -6],
    [19, 4],
    [20, -10],
  ]
  for (let [i, s] of spots.entries()) {
    c.fillStyle = '#132e2c'
    c.strokeStyle = '#fff4d8'
    c.beginPath()
    c.arc(s.x, s.z, 8, 0, Math.PI * 2)
    c.fill()
    c.lineWidth = 3
    c.stroke()
    let [u, v] = off[i]
    c.textAlign = u < 0 ? 'right' : 'left'
    c.lineWidth = 6
    c.font = '800 22px Manrope'
    let n = [
      'Modry Staw',
      'Kładka',
      'Schronisko',
      'Srebrna Siklawa',
      'Biwak',
      'Hala Świstaków',
      'Wietrzne Siodło',
      'Wieża',
      'Kamienne Wrota',
      'Żabi Stawek',
      'Wielka Turnia',
    ][i]
    c.strokeText(n, s.x + u, s.z + v)
    c.fillText(n, s.x + u, s.z + v)
  }
}
export function atlas(p, goal) {
  if (!map) paint()
  let el = document.querySelector('#map'),
    c = el.getContext('2d')
  c.drawImage(map, 0, 0)
  c.save()
  c.translate(450, 550)
  if (routes[p.route]?.length) {
    c.beginPath()
    for (let [x, z] of routes[p.route]) c.lineTo(x, z)
    c.lineWidth = 8
    c.lineJoin = c.lineCap = 'round'
    c.strokeStyle = '#ffdb67'
    c.stroke()
    c.lineWidth = 4
    c.strokeStyle = p.route === 1 ? '#c73a1e' : p.route === 3 ? '#287143' : '#13518b'
    c.stroke()
  }
  if (goal) {
    c.strokeStyle = '#142921'
    c.lineWidth = 7
    c.beginPath()
    c.arc(goal.x, goal.z, 16, 0, Math.PI * 2)
    c.stroke()
    c.strokeStyle = '#ffbe56'
    c.lineWidth = 4.5
    c.stroke()
  }
  c.translate(p.x, p.z)
  c.rotate(-p.yaw)
  c.fillStyle = '#cf451a'
  c.strokeStyle = '#ffffeb'
  c.lineWidth = 4.5
  c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(0, -22)
  c.lineTo(14, 15)
  c.lineTo(0, 9)
  c.lineTo(-14, 15)
  c.closePath()
  c.fill()
  c.stroke()
  c.restore()
}
