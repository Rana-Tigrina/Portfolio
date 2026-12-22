import * as T from 'three'
import { kit, mesh, group, v, texture, tree, lamp, PI, TAU, cos, sin } from './craft.js'
import { ease } from './motion.js'

const cut = -3.03,
  sand = '#e48b53',
  limestone = '#ffcf8c',
  brick = '#b55539',
  rose = '#f09078'
const pair = [-1, 1]
const stones = ['#dc764c', '#ea8b52', '#ef9d61', '#f5a36b', '#e07c51']
function landmark(k, g) {
  const { box, add, rand } = k
  const stone = () => stones[Math.floor(rand() * stones.length)]
  // Each section of the facade and barrel vault is made of separate blocks.
  const block = (c, x, y, z, w, h, d, a = 0) => box(c, x, cut + y, z, w, h, d, 0, 0, a)
  function course(x, y, z, w, h, d, n, c) {
    for (let j = 0; j < n; j++)
      block(c || stone(), x + w * ((j + 0.5) / n - 0.5), y, z, w / n - 0.004, h, d)
  }
  for (const side of pair) {
    const x = side * 2.4
    for (let j = 0; j < 16; j++) course(x, (j + 0.5) * 0.374, 0, 1.83, 0.374, 2.85, j % 2 ? 3 : 2)
    for (const [y, w, h, d, c] of [
      [0.16, 2.38, 0.32, 3.34, brick],
      [0.44, 2.16, 0.24, 3.18, sand],
      [0.616, 2.24, 0.114, 3.27, limestone],
      [0.78, 2.02, 0.22, 3.02, sand],
      [3.56, 1.95, 0.1, 2.98, brick],
      [3.69, 2.16, 0.14, 3.23, limestone],
      [3.796, 2.03, 0.066, 3.09, brick],
      [5.67, 1.95, 0.11, 3.08, brick],
      [5.81, 2.12, 0.17, 3.24, limestone],
    ])
      course(x, y, 0, w, h, d, 3, c)
    for (const dir of pair) {
      block(brick, x, 2.2, dir * 1.454, 1.068, 2.02, 0.08)
      block('#ed975b', x, 2.2, dir * 1.505, 0.966, 1.93, 0.046)
      block('#f5ad6b', x, 4.72, dir * 1.446, 0.93, 1.06, 0.084)
      block('#cc6640', x, 4.72, dir * 1.505, 0.755, 0.875, 0.05)
      for (let i = 0; i < 17; i++) block('#bc613f', x, 1.43 + i * 0.089, dir * 1.537, 0.68, 0.019, 0.013)
      for (const q of pair) block(limestone, x + q * 0.72, 2.214, dir * 1.438, 0.083, 2.49, 0.08)
    }
    for (const d of pair) block(brick, x + 0.937 * side, 2.18, d * 0.86, 0.08, 2.22, 0.52)
  }
  for (let i = 0; i < 25; i++) {
    const a = ((i + 0.5) * PI) / 25
    block(
      i === 12 ? '#ffd990' : i % 2 ? sand : '#fac179',
      1.635 * cos(a),
      3.77 + 1.635 * sin(a),
      0,
      0.342,
      i === 12 ? 0.43 : 0.258,
      3.09,
      a,
    )
  }
  for (let i = 0; i < 22; i++) {
    const x = 1.53 * ((i + 0.5) / 11 - 1)
    const bottom = 3.75 + Math.sqrt(Math.max(0, 1.689 ** 2 - x * x))
    block(stone(), x, (bottom + 6.04) * 0.5, 0, 0.14, 6.04 - bottom, 2.84)
  }
  for (const [y, w, h, d, c] of [
    [6.03, 6.96, 0.232, 3.05, brick],
    [6.22, 7.38, 0.157, 3.42, limestone],
    [6.345, 7.08, 0.12, 3.24, sand],
    [6.63, 6.57, 0.47, 2.89, '#bf5f3d'],
    [6.975, 6.93, 0.164, 3.16, limestone],
    [7.403, 6.24, 0.698, 2.82, '#ef9e63'],
    [7.836, 6.71, 0.18, 3.19, limestone],
    [8.022, 6.15, 0.19, 2.76, sand],
    [8.39, 4.43, 0.605, 2.38, '#c66643'],
    [8.728, 4.79, 0.107, 2.73, limestone],
  ])
    course(0, y, 0, w, h, d, Math.floor(w / 0.53), c)
  for (let i = -15; i <= 15; i++) block('#f6ab68', i * 0.204, 6.67, 0, 0.091, 0.305, 3.0)
  for (let i = -10; i <= 10; i++) block('#e68151', i * 0.195, 8.393, 0, 0.036, 0.524, 2.426)
  for (const s of pair) {
    block(limestone, s * 2.42, 7.41, 1.417, 0.823, 0.606, 0.096)
    block(brick, s * 2.42, 7.41, 1.481, 0.688, 0.492, 0.058)
  }
  add('drum', brick, 0, cut + 8.91, 0, 1.94, 0.254, 1.94)
  add('drum', limestone, 0, cut + 9.056, 0, 2.134, 0.124, 2.134)
  const map = texture(768, 172, (c) => {
    c.font = 'bold 141px Georgia, serif'
    c.textAlign = 'center'
    c.fillStyle = '#64251e'
    c.fillText('I N D I A', 384, 135)
  })
  return mesh(
    g,
    new T.PlaneGeometry(2.53, 0.544),
    new T.MeshBasicMaterial({ transparent: true, map, depthWrite: false }),
    0,
    cut + 7.41,
    1.424,
  )
}

function island(k) {
  const { box, add, rand } = k
  const cols = ['#663947', '#873f3e', '#c66a4b', '#844849', '#63354b']
  // A chipped square of Delhi, with a stepped road down its front edge.
  for (let i = -7; i <= 7; i++)
    for (let j = -6; j <= 6; j++) {
      const L = Math.hypot(i, j * 1.08)
      if (L > 7.1 + rand() * 0.78) continue
      const x = i * 0.866,
        z = j * 0.866,
        h = 0.94 + (1 - L / 9) * rand() * 4.17
      box(cols[Math.floor(rand() * 5)], x, cut - h / 2 - 0.14, z, 0.856, h, 0.856)
      const road = Math.abs(i) < 2,
        pool = Math.abs(i) === 3
      const tile = road
        ? '#df9471'
        : pool
          ? '#36b4ac'
          : Math.abs(i) < 4
            ? '#ffcb91'
            : rand() > 0.5
              ? '#639967'
              : '#7eab68'
      box(tile, x, cut - 0.112, z, 0.862, 0.215, 0.862)
      if (pool)
        box(
          '#b3ffe5',
          x + rand() * 0.32,
          cut + 0.004,
          z + rand() * 0.44,
          0.15 + rand() * 0.35,
          0.009,
          0.042,
        )
      if (i === 0 && j > 2) box('#ffecbb', x, cut + 0.004, z, 0.038, 0.008, 0.45)
      if (L > 6 && rand() < 0.42)
        add('stone', sand, x, cut - h - 0.46, z, 0.22, 0.4, 0.24, 0.34, 0.62, rand())
    }
  for (const d of pair) {
    for (const x of [1.33, 2.147, 3.055]) box('#ffd993', d * x, cut + 0.047, 0, 0.076, 0.09, 10.92)
    for (let j = 0; j < 6; j++) lamp(k, d * 1.65, cut, 1.85 + j * 0.688, 0.61)
    for (let j = 0; j < 7; j++) {
      const x = d * (3.46 + rand() * 1.22),
        z = (j - 3) * 1.26
      tree(k, x, cut, z, 0.68 + 0.7 * rand(), j % 3 !== 0)
    }
    for (let j = 0; j < 6; j++)
      tree(k, d * (0.9 + j * 0.67), cut, -3.9 + rand(), 0.57 + rand() * 0.41, j % 4 === 0)
    for (let j = 0; j < 3; j++) {
      const z = 2.35 + j * 1.21
      box('#61354c', 2.03 * d, cut + 0.76, z, 0.035, 1.52, 0.035)
      box('#ff4420', 2.168 * d, cut + 1.166, z, 0.266, 0.566, 0.033)
      add('ball', '#ffd36d', 2.03 * d, cut + 1.554, z, 0.074)
    }
  }
  for (let j = 0; j < 12; j++) {
    const z = 5.47 + j * 0.28
    const y = cut - 0.147 - j * 0.143
    box(j % 2 ? brick : sand, 0, y, z, 2.57, 0.262, 0.359)
    box('#ffc68a', 0, y + 0.131, z + 0.13, 2.57, 0.029, 0.082)
    for (const d of pair) box(rose, d * 1.27, y + 0.106, z, 0.16, 0.43, 0.342)
  }
  for (let i = 0; i < 160; i++) {
    const a = rand() * TAU,
      r = 6.55 + rand() ** 2 * 4.38
    const s = 0.026 + 0.51 * rand() ** 3
    const y = cut + rand() * 5 - 3
    add(
      i % 3 ? 'block' : 'stone',
      i % 5 ? stones[i % 5] : '#fb4b29',
      cos(a) * r,
      y,
      sin(a) * r,
      s,
      s,
      s,
      0.72,
      a,
      rand(),
    )
  }
}

export function gate(parent) {
  const g = group(parent)
  const k = kit(g, 217)
  const sign = landmark(k, g)
  island(k)

  const obj = new T.Object3D(),
    end = v()
  const pieces = k.build((m) => {
    m.floor = m.pos.y > 2.9 ? 1 : m.pos.y < -2.8 ? -1 : 0
    m.layer = m.floor === 0 ? Math.sign(m.pos.x) : 0
    m.d = k.rand()
    m.start = Math.atan2(m.pos.y, m.pos.x) + 0.68 * (k.rand() - 0.5)
    m.twist = (k.rand() - 0.5) * 6
  })
  const batches = [...new Set(pieces.map((m) => m.bat))]
  let last = 0
  return (s, t, mouse, play) => {
    const opening = s.opening
    g.visible = opening < 0.995
    if (!g.visible) return
    sign.visible = opening < 0.21
    g.rotation.set(
      0.225 + 0.077 * mouse.y,
      -0.42 + 0.22 * mouse.x + 1.2 * opening + (play?.yaw || 0) * (1 - opening),
      0,
      'YXZ',
    )
    g.position.y = 0.172 * sin(0.74 * t)
    play?.pin('gate', g, 0, -4.62, 4.8)
    if (opening === last) return
    last = opening
    const part = sin(PI * opening)
    for (const m of pieces) {
      const a = m.start + opening * 2.5
      const r = 5.15 - m.floor + 1.2 * m.d
      const wind = ease(0.2 + 0.18 * m.d, 0.98, opening)
      obj.position.copy(m.pos)
      obj.position.y += m.floor * part * 3.9
      obj.position.x += m.layer * part * 2
      obj.position.lerp(end.set(r * cos(a), m.floor * 3.4 - 1.4 + m.d * 0.6, r * sin(a)), wind)
      obj.quaternion.copy(m.rot)
      obj.rotateY(wind * a)
      obj.rotateZ(wind * m.twist)
      obj.scale.copy(m.scale).multiplyScalar(1 - wind)
      obj.updateMatrix()
      m.bat.setMatrixAt(m.i, obj.matrix)
    }
    for (const b of batches) b.instanceMatrix.needsUpdate = true
  }
}
