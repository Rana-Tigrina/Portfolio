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
  disk,
  wire,
  basic,
  metal,
  glow,
  PI,
  TAU,
  sin,
  cos,
} from './craft.js'
import { mix, ease } from './motion.js'

const navy = '#153847',
  brass = '#ee983c',
  copper = '#bf562a',
  enamel = '#f8cc80'
export const hub = 4.89

function gauge() {
  return texture(1024, 1024, (c) => {
    c.translate(512, 512)
    const fill = c.createRadialGradient(-52, -120, 170, 0, 0, 520)
    fill.addColorStop(0, '#fff3c6')
    fill.addColorStop(0.89, '#f2c485')
    fill.addColorStop(1, '#b2703e')
    c.fillStyle = fill
    c.fillRect(-512, -512, 1024, 1024)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.strokeStyle = navy
    function arc(r, w, from = 0, to = TAU) {
      c.lineWidth = w
      c.beginPath()
      c.arc(0, 0, r, from, to)
      c.stroke()
    }
    arc(474, 5)
    arc(465, 2)
    arc(441, 5, -3.75, 0.607)
    for (let j = 0; j <= 60; j++) {
      const a = -3.75 + (j * 4.357) / 60
      c.save()
      c.rotate(a)
      c.fillStyle = j >= 51 ? '#e3421c' : navy
      c.fillRect(438, j % 5 ? -1.9 : -5, j % 5 ? -25 : -51, j % 5 ? 3.8 : 10)
      c.restore()
      if (j % 10 === 0) {
        c.font = 'bold 52px Arial'
        c.fillText(j, 346 * cos(a), 346 * sin(a))
      }
    }
    c.strokeStyle = '#e64422'
    arc(444, 15, -0.08, 0.61)
    c.fillStyle = navy
    c.font = '700 51px Georgia'
    c.fillText('kWh', 0, -203)
    c.font = 'bold 23px monospace'
    c.fillText('D E L H I    •    A C', 0, -132)
    c.fillStyle = '#513736'
    c.fillRect(-239, 182, 478, 113)
    const digits = '014826'
    for (let j = 0; j < 6; j++) {
      const x = -194 + j * 78
      c.fillStyle = j === 5 ? '#d03616' : '#1c303b'
      c.fillRect(x - 36, 188, 71, 99)
      c.font = 'bold 79px monospace'
      c.fillStyle = '#fff1c8'
      c.fillText(digits[j], x, 244)
      c.fillStyle = '#0004'
      c.fillRect(x - 36, 235, 71, 3)
    }
    c.fillStyle = navy
    c.font = 'bold 24px monospace'
    c.fillText('2 3 0 V    ~    5 0 H z', 0, 352)
    for (const side of [-1, 1]) {
      c.fillStyle = '#af5426'
      c.beginPath()
      c.arc(side * 382, 2, 9, 0, TAU)
      c.fill()
    }
  })
}

function pylon(k, x, z, h) {
  const c = '#264052'
  for (const side of [-1, 1]) {
    const P = (j, q) => v(x + q * (0.58 - 0.075 * j), 0.59 + (h * j) / 7, z + side * (0.36 - 0.04 * j))
    for (const q of [-1, 1]) {
      k.beam(c, P(0, q), P(7, q), 0.081)
      for (let j = 0; j < 7; j++) k.beam(c, P(j, q), P(j + 1, -q), 0.034)
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = 0.58 + h * (0.676 + 0.121 * i)
    k.box(c, x, y, z, 2.23 - i * 0.24, 0.075, 0.34)
    for (const side of [-1, 1]) {
      const a = x + side * (0.96 - i * 0.12)
      k.beam(c, v(x, y + 0.41, z), v(a, y, z), 0.044)
      for (let j = 0; j < 3; j++) k.add('rod', '#5ccac5', a, y - 0.086 - j * 0.083, z, 0.137, 0.069, 0.137)
    }
  }
}
function plant(k) {
  const { box, add, rand } = k
  for (let j = -11; j <= 11; j++) {
    const x = j * 0.605
    const z = 2.5 - 0.014 * j * j
    box('#52384a', x, 0.12, 0, 0.6, 0.47, 2 * z)
    box('#c2673b', x, 0.43, 0, 0.6, 0.23, 2 * z + 0.07)
    box('#f0b85d', x, 0.61, 0, 0.6, 0.11, 2 * z + 0.17)
    for (let i = 0; i < 3; i++) box('!#ffb32c', x + (i - 1) * 0.16, 0.225, z + 0.011, 0.055, 0.1, 0.035)
    if (Math.abs(j) > 5) {
      const h = 0.5 + rand() * 1.84
      box(j % 2 ? '#b75538' : '#345961', x, 0.63 + h / 2, -1.35, 0.59, h, 1.04)
      box(enamel, x, 0.64 + h, -1.35, 0.63, 0.12, 1.09)
      for (let q = 0; q < h - 0.23; q += 0.38) box('!#ffcb57', x, 0.83 + q, -0.818, 0.36, 0.128, 0.032)
    }
  }
  for (const side of [-1, 1]) {
    pylon(k, side * 5.03, -0.18, side === 1 ? 4.88 : 4.04)
    for (let j = 0; j < 5; j++)
      tree(k, side * (3.69 + 0.611 * j), 0.68, 0.98, 0.41 + rand() * 0.43, j % 3 === 1)
    for (let j = 0; j < 4; j++) lamp(k, side * (0.8 + j * 0.893), 0.66, 2.27, 0.42)
    for (let i = 0; i < 3; i++) {
      const x = side * (1.75 + i * 0.506)
      add('rod', navy, x, 1.04, 1.66, 0.382, 0.86, 0.382)
      for (let j = 0; j < 5; j++) add('rod', copper, x, 0.82 + j * 0.12, 1.66, 0.396, 0.069, 0.396)
    }
  }
}
function electric(parent, mat, phase) {
  // Two halves of a travelling high-voltage arc with fixed endpoints.
  const count = 98,
    geo = new T.BufferGeometry()
  const pts = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geo.setAttribute('position', pts)
  const bolt = new T.Line(geo, mat)
  bolt.frustumCulled = false
  parent.add(bolt)
  return (t, s, kick) => {
    const a = phase + t * 0.33 + 4 * s.dive
    const flicker = Math.floor(t * 17)
    const h = 0.12 + 0.22 * kick
    for (let i = 0; i < count; i++) {
      const k = i / (count - 1)
      const d = h * sin(k * PI) * sin(72 * i + 43 * flicker)
      const r = 1.17 + 2.91 * k + d
      const angle = a + k * 0.726 + 0.077 * sin(18 * k + phase) + d * 0.52
      pts.setXYZ(i, r * cos(angle), r * sin(angle), 0.6 + 0.32 * sin(k * 5) + d)
    }
    pts.needsUpdate = true
  }
}
export function meter(parent) {
  const root = group(parent),
    model = group(root, 0, hub, 0),
    face = group(model),
    frame = group(model)
  const k = kit(root, 821),
    parts = kit(frame, 412)
  const gold = metal(brass),
    blue = metal(navy),
    rust = metal(copper),
    hot = basic('#ffdc59'),
    white = basic('#fffad0')
  plant(k)
  k.build()
  disk(face, -0.464, 3.36, 0.606, blue)
  disk(face, -0.081, 3.23, 0.31, gold)
  disk(face, 0.087, 2.91, 0.19, blue)
  mesh(face, new T.CircleGeometry(2.757, 100), basic('#ffffff', gauge()), 0, 0, 0.198)
  ring(face, 0, 0, 0.186, 2.784, 0.099, gold)
  ring(face, 0, 0, 0.09, 3.133, 0.046, hot)
  ring(face, 0, 0, -0.344, 3.373, 0.084, rust)
  for (let j = 0; j < 60; j++) {
    const a = (j * TAU) / 60
    parts.box(
      j % 5 ? '#bf7a39' : '#fff3b0',
      3.29 * cos(a),
      3.29 * sin(a),
      -0.013,
      0.22,
      j % 5 ? 0.087 : 0.176,
      0.253,
      0,
      0,
      a,
    )
    if (j % 5 === 0) parts.add('ball', '#efd385', 2.989 * cos(a), 2.989 * sin(a), 0.157, 0.142)
  }
  const hand = group(face, 0, 0, 0.284)
  const needle = new T.Shape()
  needle.moveTo(-0.59, -0.096)
  needle.lineTo(2.38, 0)
  needle.lineTo(-0.59, 0.096)
  needle.closePath()
  mesh(hand, new T.ShapeGeometry(needle), basic('#db3519'))
  disk(face, 0.302, 0.298, 0.21, blue)
  disk(face, 0.441, 0.176, 0.089, gold)
  const core = glow(face, 0, 0, 0.564, 3, '#ffaa39')
  const wheels = []
  for (let j = 0; j < 6; j++) {
    const o = group(frame)
    const r = 3.45 + 0.126 * j
    ring(o, 0, 0, -0.23, r, 0.046, j % 2 ? gold : rust)
    ring(o, 0, 0, -0.28, r + 0.053, 0.013, hot)
    for (const side of [-1, 1]) {
      mesh(o, new T.SphereGeometry(0.092, 12, 10), white, side * r, 0, -0.23)
      glow(o, side * r, 0, -0.23, 0.84, '#ff8b23', 0.7)
    }
    wheels.push(o)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = side * (3.03 + j * 0.185)
      const cord = [
        v(x, -1.12, 0.44),
        v(x * 1.26, -2.1, 0.81),
        v(x * 1.12, -2.96, 1.32),
        v(x * 0.67, -3.43, 1.66),
      ]
      wire(frame, cord, 0.061, j === 2 ? blue : rust)
      wire(
        frame,
        cord.map((pt) => pt.clone().add(v(0, 0.042, 0.042))),
        0.017,
        hot,
      )
    }
    for (let j = 0; j < 3; j++) {
      const x = side * (5.99 - 0.12 * j)
      const y = 0.37 + (side === 1 ? 4.88 : 4.04) * (0.676 + 0.121 * j)
      wire(
        root,
        [
          v(x, y, -0.18),
          v(6.91 * side, y - 0.92, -1.9),
          v(4.1 * side, y - 0.5, -3.3),
          v(2.15 * side, 3.52, -1.41),
        ],
        0.029,
        blue,
      )
    }
    for (let j = 0; j < 7; j++) {
      const x = side * (3.34 + 0.141 * j)
      parts.add('rod', brass, x, -1.986, -0.68, 0.164, 0.81, 0.164, 0, 0, PI / 2)
    }
  }
  parts.build()
  const tunnel = group(model)
  // A double filament descends into the meter. Its visible end changes
  // from a flat copper trace into the pulse that crosses the hospital.
  const bluePulse = basic('#5ffff6')
  const path = Array.from({ length: 141 }, (_, i) => {
    const k = i / 140
    const a = TAU * k * 3.46
    const r = 0.69 - k * 0.32
    return v(r * cos(a), r * sin(a), -0.33 - k * 7.09)
  })
  const spiral = group(tunnel)
  wire(spiral, path, 0.022, hot, 196)
  wire(
    spiral,
    path.map((p) => v(-p.x, -p.y, p.z)),
    0.022,
    bluePulse,
    196,
  )
  const wave = group(tunnel, 0, 0, -2.55)
  const pts = [
    [-1.74, 0],
    [-1, 0],
    [-0.86, 0.154],
    [-0.74, 0.008],
    [-0.44, 0.014],
    [-0.296, -0.211],
    [-0.097, 0.683],
    [0.099, -0.432],
    [0.265, 0],
    [0.461, 0.015],
    [0.611, 0.114],
    [0.77, 0],
    [1.58, 0],
  ].map(([x, y]) => v(x, y, 0))
  const pulsePath = new T.CatmullRomCurve3(pts)
  wire(wave, pts, 0.023, bluePulse, 109)
  const current = glow(wave, 0, 0, 0.15, 1.27, '#75fff8', 1)
  const coils = []
  for (let j = 0; j < 15; j++) {
    const hoop = group(tunnel, 0, 0, -j * 0.49)
    const r = 1.391 - 0.053 * j
    ring(hoop, 0, 0, 0, r, 0.127, j % 2 ? rust : gold)
    ring(hoop, 0, 0, 0.114, r, 0.023, j % 2 ? hot : white)
    const teeth = kit(hoop, 168 + j)
    for (let i = 0; i < 20; i++) {
      const a = (i * TAU) / 20
      teeth.box(i % 5 ? navy : '!#ffbc29', cos(a) * r, sin(a) * r, 0.059, 0.319, 0.067, 0.24, 0, 0, a)
    }
    teeth.build()
    coils.push(hoop)
  }
  const arcs = Array.from({ length: 10 }, (_, i) => electric(tunnel, i % 3 ? white : hot, (i * TAU) / 10))
  const energy = glow(tunnel, 0, 0, -6, 4.52, '#ff9427', 1)
  const central = glow(tunnel, 0, 0, -5.9, 2.35, '#fff9a8', 1)
  return (s, t, x, y, kick, play) => {
    root.visible = s.p > 0.182
    if (!root.visible) return model
    const enter = ease(0.182, 0.38, s.p)
    root.scale.setScalar(enter * (1 - 0.37 * s.side))
    const macro = Math.max(s.split, 1 - ease(0.291, 0.406, s.p))
    root.rotation.set(
      (0.121 + 0.029 * y) * (1 - macro),
      (0.201 - 0.105 * x + 0.31 * s.ripple) * (1 - macro),
      0,
      'YXZ',
    )
    model.rotation.y = (-0.26 + 0.173 * x + 0.21 * sin(s.p * 13)) * (1 - macro) + 0.066 * macro * x
    model.position.y = hub + 0.061 * sin(t * 1.32) * (1 - macro)
    face.scale.setScalar(0.001 + 0.999 * ease(0.271, 0.398, s.p) * (1 - ease(0.085, 0.7, s.split)))
    face.visible = face.scale.x > 0.012
    frame.visible = s.p > 0.191
    core.material.opacity = 0.11 + 0.12 * sin(t * 3) + s.split
    hand.rotation.z = mix(3.59, 0.62, ease(0.373, 0.487, s.p)) + 0.064 * sin(t * 2.7) - kick * 0.45
    const audit = play?.mode === 'audit' ? play.signal : 0
    hand.rotation.z -= audit * 1.05
    core.material.opacity += audit * 0.67
    play?.pin('bill', model, 2.39, 1.17, 0.55)
    const inside = s.split + 1 - ease(0.279, 0.366, s.p)
    tunnel.visible = inside > 0.001
    if (tunnel.visible) {
      tunnel.scale.setScalar(Math.max(0.001, inside))
      wave.visible = s.split > 0.01
      wave.scale.setScalar(s.split)
      pulsePath.getPointAt((t * 0.37 + s.p * 5) % 1, current.position)
      spiral.rotation.z = t * 0.53 + s.p * 32.6
      coils.forEach((o, i) => {
        o.rotation.z = i * 0.11 + (i % 2 ? 1 : -1) * (0.1 * t + s.p * 9.72)
        o.position.x = 0.098 * sin(i * 0.61 + t) * inside
        o.position.y = 0.09 * cos(i * 0.57 + t) * inside
      })
      for (const arc of arcs) arc(t, s, kick)
      energy.material.opacity = 0.89 + 0.17 * sin(t * 8)
      central.material.opacity = 0.82 + 0.18 * cos(t * 8)
    }
    wheels.forEach((o, i) => {
      o.rotation.z = i * 1.4 + t * 0.24 * (i % 2 ? 1 : -1) + s.p * 10
      o.rotation.y = (0.14 + 0.099 * i + 0.82 * inside) * sin(i + 2 * s.p)
      o.rotation.x = 0.22 * cos(i + s.p * 5) + 0.48 * inside
      o.position.z = inside * (i - 2) * 0.77
    })
  }
}
