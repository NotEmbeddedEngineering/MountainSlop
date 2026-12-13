import { passages, caveGuide, cavePlaces } from '../world/cave.js'
export function undergroundMap(p) {
  const el = document.querySelector('#map'),
    ctx = el.getContext('2d')
  const x = (v) => 110 + v * 2.7,
    z = (v) => 545 + (v + 53) * 2.7
  function line(points, color, width) {
    ctx.beginPath()
    for (const [a, b] of points) ctx.lineTo(a, b)
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.stroke()
  }
  function text(label, u, v, size = 24, color = '#d2e7db', align = 'left') {
    ctx.fillStyle = color
    ctx.font = '800 ' + size + 'px Manrope'
    ctx.textAlign = align
    ctx.fillText(label, u, v)
  }
  const gold = '#ffcb74',
    mist = '#86aca9'
  function render() {
    const route = caveGuide(p)
    ctx.fillStyle = '#10252b'
    ctx.fillRect(0, 0, 900, 900)
    ctx.lineCap = ctx.lineJoin = 'round'
    for (let i = 0; i < 900; i += 54) {
      line(
        [
          [i, 0],
          [i, 900],
        ],
        '#1b3439',
        1
      )
      line(
        [
          [0, i],
          [900, i],
        ],
        '#1b3439',
        1
      )
    }
    text('GROTA POD WROTAMI', 42, 65, 33)
    text(
      'Plan korytarzy   /   ' + route.name + '   ·   ok. ' + route.remaining + ' m',
      42,
      111,
      24,
      gold
    )
    text('N ↑', 854, 64, 28, mist, 'right')
    for (const [thick, col] of [
      [11, '#648282'],
      [8, '#315158'],
    ]) {
      for (const path of passages)
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1],
            b = path[i]
          line(
            [
              [x(a[0]), z(a[1])],
              [x(b[0]), z(b[1])],
            ],
            col,
            thick * Math.min(a[3], b[3]) * 0.72
          )
        }
    }
    ctx.fillStyle = '#20848e'
    ctx.beginPath()
    ctx.ellipse(x(108), z(-119), 35, 29, 0, 0, 7)
    ctx.fill()
    line(
      route.line.map(([a, b]) => [x(a), z(b)]),
      gold,
      6
    )
    const labels = [
      [860, 611],
      [852, 476],
      [842, 204],
      [400, 233],
      [45, 559],
    ]
    cavePlaces.forEach((s, i) => {
      const [a, b] = labels[i],
        u = x(s.x),
        v = z(s.z)
      const color = i === p.caveGoal ? gold : '#d5ebe1'
      line(
        [
          [u, v],
          [a + (a > 500 ? -30 : 30), b + (b > v ? -33 : 12)],
        ],
        color,
        2
      )
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(u, v, 10, 0, 7)
      ctx.fill()
      text(s.name, a, b, 24, color, a > 500 ? 'right' : i === 3 ? 'center' : 'left')
    })
    ctx.save()
    ctx.translate(x(p.x), z(p.z))
    ctx.rotate(-p.yaw)
    ctx.beginPath()
    ctx.moveTo(0, -24)
    ctx.lineTo(15, 18)
    ctx.lineTo(0, 11)
    ctx.lineTo(-15, 18)
    ctx.closePath()
    ctx.fillStyle = '#e16136'
    ctx.fill()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.restore()
    line(
      [
        [46, 647],
        [854, 647],
      ],
      '#405e62',
      2
    )
    text('PROFIL PRZEJŚCIA', 46, 698, 23, mist)
    text('Różnica wysokości  ·  48 m', 854, 698, 23, mist, 'right')
    const axis = [...passages[0], ...passages[1], ...passages[4]]
    let total = 0
    const heights = axis.map(([a, b, h], i) => {
      if (i) total += Math.hypot(a - axis[i - 1][0], b - axis[i - 1][1])
      return [total, h]
    })
    line(
      heights.map(([s, h]) => [50 + (800 * s) / total, 834 - 1.85 * h]),
      gold,
      5
    )
    text('Kamienne Wrota', 50, 850, 22)
    text('Siklawa', 852, 798, 22, '#d2e7db', 'right')
    document.querySelector('.mapButtons').innerHTML = cavePlaces
      .map(
        (s, i) =>
          '<button data-cave="' +
          i +
          '" class="row ' +
          (i === p.caveGoal ? 'selected' : '') +
          '">' +
          s.name +
          ' <small>' +
          caveGuide({ ...p, caveGoal: i }).remaining +
          ' m</small></button>'
      )
      .join('')
    for (const b of document.querySelectorAll('[data-cave]'))
      b.onclick = () => {
        p.caveGoal = Number(b.dataset.cave)
        render()
      }
    el.onclick = (e) => {
      const r = el.getBoundingClientRect(),
        u = ((e.clientX - r.left) * 900) / r.width,
        v = ((e.clientY - r.top) * 900) / r.height
      const i = cavePlaces.findIndex(
        (s, i) =>
          Math.hypot(x(s.x) - u, z(s.z) - v) < 34 ||
          (Math.abs(labels[i][1] - v) < 24 &&
            Math.abs(labels[i][0] + (i === 3 ? 0 : labels[i][0] > 500 ? -75 : 75) - u) < 103)
      )
      if (i >= 0) {
        p.caveGoal = i
        render()
      }
    }
  }
  render()
}
