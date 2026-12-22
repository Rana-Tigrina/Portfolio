import * as T from 'three'
import {
  kit,
  group,
  mesh,
  texture,
  tree,
  lamp,
  v,
  ring,
  wire,
  basic,
  glow,
  TAU,
  PI,
  cos,
  sin,
} from './craft.js'
import { mix, ease, random } from './motion.js'

const cool = '#618bb3',
  glass = '#0d345a',
  roof = '#193658',
  ivory = '#bfd9e2',
  teal = '#199292'
const lit = '!#65fff5',
  coral = '!#ff5547'
function wing(k, x, z, w, floors, style) {
  const { box, rand } = k
  const h = 0.81 * floors,
    base = 0.81,
    d = 2.13
  box(style ? cool : ivory, x, base + h * 0.5, z, w, h, d)
  box(roof, x, base + h + 0.041, z, w + 0.199, 0.139, d + 0.16)
  box(lit, x, base + h - 0.05, z, w + 0.109, 0.044, d + 0.112)
  for (let i = 0; i < floors; i++) {
    const y = i * 0.81 + base
    box('#9ec8d9', x, y, z, w + 0.102, 0.132, d + 0.12)
    const count = Math.floor(w / 0.66)
    for (let j = 0; j < count; j++) {
      const dx = x + ((j + 0.5) / count - 0.5) * w
      box(glass, dx, y + 0.414, z + 1.081, w / count - 0.101, 0.602, 0.074)
      const c = rand()
      box(
        c > 0.76 ? '!#ffcc8b' : c > 0.51 ? '!#80efff' : '#2c6088',
        dx,
        y + 0.414,
        z + 1.13,
        w / count - 0.194,
        0.431,
        0.026,
      )
      box('#306182', dx, y + 0.321, z + 1.151, w / count - 0.114, 0.027, 0.031)
    }
    for (const s of [-1, 1]) {
      for (let j = -1; j <= 1; j++)
        box(
          rand() > 0.64 ? '!#7deeff' : glass,
          x + s * (w / 2 + 0.014),
          y + 0.38,
          z + j * 0.66,
          0.042,
          0.49,
          0.511,
        )
    }
  }
  if (style)
    for (let i = 0; i < 3; i++) {
      box(cool, x + (i - 1) * 0.423, base + h + 0.207, z + 0.09, 0.334, 0.218, 0.62)
      box(glass, x + (i - 1) * 0.423, base + h + 0.26, z + 0.4, 0.294, 0.055, 0.061)
    }
}
function clinicIsland(k) {
  const { box, add, rand } = k
  for (let j = -11; j <= 11; j++) {
    const x = j * 0.61,
      z = 3.17 - 0.015 * j * j
    box('#183657', x, 0.33, 0, 0.609, 0.549, z * 2)
    box('#7285a9', x, 0.66, 0, 0.608, 0.15, z * 2 + 0.16)
    box(lit, x, 0.452, z + 0.03, 0.57, 0.028, 0.053)
    box('#24416a', x, 0.032, 0, 0.61, 0.17, z * 1.78)
  }
  wing(k, 0, -0.59, 4.11, 6, false)
  for (const side of [-1, 1]) {
    wing(k, side * 3.26, -0.8, 2.31, side === -1 ? 3 : 4, true)
    wing(k, side * 4.92, -1.24, 1.05, 2, true)
    for (let j = 0; j < 4; j++) tree(k, side * (3.61 + 0.721 * j), 0.741, 1.08, 0.577 + rand() * 0.473)
    for (let j = 0; j < 4; j++) lamp(k, side * (1.51 + j * 1.175), 0.75, 2.505 - 0.081 * j * j, 0.571)
    for (let i = 0; i < 5; i++)
      box(side === 1 ? ivory : cool, side * 1.971, 1.33 + i * 0.789, 0.6, 0.188, 0.87, 0.226)
    box(roof, side * 1.67, 6.06, -0.216, 0.059, 1.88, 0.066)
    add('ball', coral, side * 1.67, 7.03, -0.216, 0.111)
  }
  box('#9ab8d0', 0, 6.792, -0.14, 2.96, 2.59, 1.57)
  box(roof, 0, 6.81, 0.697, 2.873, 2.41, 0.19)
  box(roof, 0, 8.08, -0.14, 3.16, 0.15, 1.746)
  box(coral, 0, 6.79, 0.83, 1.857, 0.567, 0.128)
  box(coral, 0, 6.79, 0.832, 0.567, 1.857, 0.128)
  box(glass, 0, 1.637, 1.24, 2.08, 1.685, 1.44)
  for (const i of [-1, 1]) box(lit, i * 0.406, 1.528, 1.99, 0.779, 1.355, 0.089)
  box(teal, 0, 2.363, 1.497, 2.637, 0.35, 1.952)
  box(lit, 0, 2.27, 2.481, 2.67, 0.054, 0.069)
  for (let i = 0; i < 6; i++) box(ivory, 0, 0.825 - 0.127 * i, 2.65 + 0.294 * i, 2.166, 0.137, 1.15)
  // Parked ambulance with a red beacon.
  const x = -2.43,
    z = 2.018
  box('#eaf2de', x, 1.106, z, 1.461, 0.617, 0.643)
  box(coral, x, 1.134, z + 0.328, 1.471, 0.087, 0.038)
  box('#eaf2de', x + 0.741, 1.016, z, 0.509, 0.36, 0.623)
  box(glass, x + 0.563, 1.347, z + 0.324, 0.312, 0.212, 0.051)
  for (const d of [-1, 1]) add('rod', roof, x + d * 0.507, 0.875, z + 0.324, 0.329, 0.114, 0.329, PI / 2)
  box(coral, x + 0.313, 1.46, z, 0.258, 0.125, 0.276)
}
function claimForm(index) {
  return texture(384, 524, (c) => {
    c.fillStyle = '#fff8df'
    c.fillRect(0, 0, 384, 524)
    c.fillStyle = index % 2 ? '#258583' : '#182d55'
    c.fillRect(0, 0, 384, 88)
    c.fillStyle = '#fffbde'
    c.font = 'bold 29px monospace'
    c.fillText('CLAIM  /  0' + (index + 1), 32, 57)
    c.fillRect(301, 37, 46, 13)
    c.fillRect(318, 21, 13, 46)
    for (let j = 0; j < 8; j++) {
      c.fillStyle = j === (index % 4) + 2 ? '#f36b56' : '#5f858f'
      c.fillRect(32, 128 + j * 37, 124 + (j % 3) * 24, 9)
      c.fillRect(269, 128 + j * 37, 71, 9)
    }
    c.fillStyle = '#18455e'
    for (let j = 0; j < 37; j++) c.fillRect(30 + 4 * j, 459, (j % 3) + 1, 29)
    c.strokeStyle = '#f36b56'
    c.lineWidth = 6
    c.beginPath()
    c.arc(300, 449, 39, 0, TAU)
    c.stroke()
    c.beginPath()
    c.moveTo(276, 448)
    c.lineTo(295, 468)
    c.lineTo(326, 430)
    c.stroke()
  })
}

export function clinic(parent) {
  const pivot = group(parent)
  pivot.rotation.z = PI
  const g = group(pivot)
  const k = kit(g, 1341)
  clinicIsland(k)
  k.build()
  const cross = glow(g, 0, 6.793, 1.067, 5.283, '#ff453a')
  const beacon = glow(g, -2.13, 1.565, 2.043, 1.571, '#ff313f')
  const orbit = group(g, 0, 3.81, 0)
  for (const dir of [-1, 1]) {
    const hoop = ring(orbit, 0, 0, 0, 6.44 + dir * 0.43, 0.017, basic('#4de2df'), 140)
    hoop.rotation.set(1.17, 0.48, 0.71)
    hoop.scale.set(0.98, 0.87, 1)
    hoop.rotation.y = 0.24 * dir
  }
  const files = []
  for (let i = 0; i < 8; i++) {
    const geo = new T.PlaneGeometry(1.25, 1.71, 12, 10)
    const a = geo.attributes.position
    for (let j = 0; j < a.count; j++) a.setZ(j, 0.163 * a.getX(j) ** 2 + 0.069 * sin(a.getY(j) * 3.1))
    const file = mesh(orbit, geo, basic('#ffffff', claimForm(i)))
    files.push(file)
  }
  const pulsePts = [
    [-6.82, 0],
    [-5.93, 0.02],
    [-5.26, 0.06],
    [-4.95, 0.302],
    [-4.65, 0.037],
    [-3.78, 0],
    [-3.45, -0.299],
    [-3.08, 1.19],
    [-2.71, -0.768],
    [-2.36, 0],
    [-1.07, 0],
    [-0.707, 0.16],
    [-0.277, 0.012],
    [0.681, 0],
    [1.76, 0],
    [2.118, -0.334],
    [2.435, 1.634],
    [2.89, -0.978],
    [3.27, 0],
    [4.68, 0],
    [5.04, 0.24],
    [5.46, 0.012],
    [6.12, 0],
    [6.74, 0.015],
  ].map(([x, y]) => v(x, y, -x * x * 0.048))
  const pulse = group(g, 0, 3.14, 3.97)
  const mat = basic('#61fff2')
  wire(pulse, pulsePts, 0.033, mat, 192)
  const path = new T.CatmullRomCurve3(pulsePts)
  const streak = glow(pulse, 0, 0, 0, 1.9, '#67fff5', 1)
  const icon = mesh(pulse, new T.SphereGeometry(0.083, 12, 10), basic('#fcffff'))
  const rand = random(886)
  const routes = files.map((_, i) => ({ r: rand(), angle: i * 0.761, side: i % 2 ? 1 : -1 }))
  return (s, t, x, y, play) => {
    pivot.visible = s.river > 0.01
    if (!pivot.visible) return
    const night = s.side
    const awake = ease(0.744, 0.954, s.p)
    g.scale.setScalar(mix(0.567, 1.04, night) * s.river)
    g.rotation.set(0.23 + 0.054 * y - 0.09 * s.ripple, -0.316 + x * 0.169 + 0.46 * s.ripple, 0.0, 'YXZ')
    g.position.y = 0.072 + 0.084 * cos(t * 0.67)
    cross.material.opacity = 0.674 + 0.28 * sin(2.8 * t)
    beacon.material.opacity = 0.62 + 0.38 * sin(8.1 * t)
    orbit.visible = awake > 0.002
    pulse.visible = awake > 0.002
    if (!orbit.visible) return
    pulse.scale.setScalar(awake)
    path.getPointAt((t * 0.267 + s.p * 2) % 1, streak.position)
    icon.position.copy(streak.position)
    orbit.scale.setScalar(awake)
    orbit.rotation.y = 0.12 * sin(0.52 * t) + 0.19 * x
    files.forEach((f, i) => {
      const { angle, r, side } = routes[i]
      const a = 0.277 * t + angle
      const y = 1.12 + Math.floor(i / 2) * 1.63 + sin(a) * 0.29
      f.position.set(
        side * (5.12 + 0.9 * sin(angle * 3.7) + 0.36 * cos(a) + 7 * (1 - awake)),
        y - 3.13,
        2.1 * cos(a) + 0.924,
      )
      f.rotation.set(
        -0.34 + sin(a) * 0.3,
        0.21 - 0.31 * side + 0.33 * sin(a) + (1 - awake) * 5.36,
        0.36 * cos(a * 1.32) + side * 0.227,
      )
      const check = i === 0 && play?.mode === 'check' ? play.signal : 0
      f.scale.setScalar(0.63 + 0.27 * r + check * 2.41)
      if (check) {
        f.position.x = mix(f.position.x, -0.84, check)
        f.position.y = mix(f.position.y, 1.63, check)
        f.position.z = mix(f.position.z, 4.4, check)
        f.rotation.set(-0.14 * check, 0.19 * check, 0.14 * check)
      }
      if (i === 0) play?.pin('claim', f, 0, 0, 0.1)
    })
  }
}
