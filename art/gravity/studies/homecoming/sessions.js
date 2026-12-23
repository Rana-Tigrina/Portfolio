import * as T from 'three'
import { kit, group, ring, v, metal, basic, wire, glow, PI, TAU, sin, cos } from '../../craft.js'
import { ink, ivory, gold, mint, red, plate, flexibleTube } from '../../workshop.js'
import { ease, mix } from './motion.js'

// The centre of the dial is a suspended broadcast microphone. Its swivel,
// grille, socket and cradle are separate solid parts.
function voice(parent) {
  const g = group(parent)
  const k = kit(g, 412)
  const teal = '#117876',
    dark = '#15364a',
    copper = '#b35a26'
  for (const [y, d, h, c] of [
    [-3.61, 3.54, 0.31, dark],
    [-3.38, 3.28, 0.19, gold],
    [-3.21, 2.81, 0.194, teal],
    [-3.01, 1.54, 0.25, ink],
    [-2.68, 0.84, 0.46, gold],
    [-2.16, 0.49, 0.87, dark],
    [-1.85, 0.75, 0.27, ivory],
  ])
    k.add('drum', c, 0, y, 0, d, h, d)
  for (const side of [-1, 1]) {
    wire(
      g,
      [v(0, -1.75, 0), v(1.22 * side, -1.57, 0), v(1.78 * side, -0.91, 0), v(1.82 * side, 1.04, 0)],
      0.158,
      metal(gold),
    )
    for (const [x, r, d, c] of [
      [1.56, 0.52, 0.84, teal],
      [1.87, 0.71, 0.28, gold],
      [2.08, 0.46, 0.15, dark],
      [2.18, 0.32, 0.07, ivory],
    ])
      k.add('drum', c, side * x, 0.846, 0, r, d, r, 0, 0, PI / 2)
  }
  k.build()
  const head = group(g, 0, 0.846, 0)
  const shell = kit(head, 76)
  shell.add('drum', dark, 0, 0.245, 0, 2.68, 2.38, 2.68)
  shell.add('ball', teal, 0, 1.42, 0, 2.68, 1.72, 2.68)
  shell.add('ball', teal, 0, -0.91, 0, 2.68, 1.73, 2.68)
  for (let j = 0; j < 30; j++) {
    const a = (j * TAU) / 30
    shell.add('rod', teal, 1.34 * sin(a), 0.26, 1.34 * cos(a), 0.049, 2.26, 0.049)
  }
  for (let j = 0; j < 12; j++) {
    const y = 1.69 - j * 0.251
    const d = j === 0 ? 2.69 : 2.91
    shell.add('drum', j === 0 || j === 11 ? gold : ivory, 0, y, 0, d, 0.123, d)
  }
  shell.add('drum', gold, 0, -1.27, 0, 2.48, 0.115, 2.48)
  shell.add('drum', copper, 0, -1.55, 0, 1.88, 0.135, 1.88)
  shell.box(gold, 0, 0.252, 1.404, 0.336, 2.9, 0.171)
  shell.box(teal, 0, 0.252, 1.51, 0.178, 2.9, 0.07)
  for (const [rad, depth, col] of [
    [0.86, 1.549, gold],
    [0.676, 1.622, dark],
    [0.4, 1.71, '!#fc5232'],
  ])
    shell.add('drum', col, 0, -0.35, depth, rad, 0.129, rad, PI / 2)
  glow(head, 0, -0.35, 1.77, 1.23, '#ff7832')
  shell.build()
  return (s, t, play) => {
    play.mic = g
    g.visible = s.u < 0.418
    head.rotation.x = -0.256 + sin(t * 0.53) * 0.067 - s.rewind * 1.8
    g.position.y = -9.83 * ease(0.374, 0.422, s.u)
    g.rotation.z = 0.1 * sin(s.u * 52) + s.rewind * 1.3
    g.scale.setScalar(1 - 0.84 * s.rewind)
  }
}
function clock(parent) {
  const g = group(parent, 0, 0.26, -1.46)
  const ticks = group(g)
  const k = kit(ticks, 888)
  for (let j = 0; j < 120; j++) {
    const a = (j * TAU) / 120
    const major = j % 10 === 0
    k.box(
      major ? gold : ink,
      4.75 * sin(a),
      4.75 * cos(a),
      0,
      major ? 0.14 : 0.048,
      major ? 0.64 : 0.22,
      0.15,
      0,
      0,
      -a,
    )
    if (major) k.add('ball', red, 5.4 * sin(a), 5.4 * cos(a), 0.044, 0.2)
  }
  k.build()
  ring(g, 0, 0, 0, 5.13, 0.106, metal(gold), 128)
  ring(g, 0, 0, 0, 5.38, 0.038, basic('#fff9ce'), 128)
  ring(g, 0, 0, 0.12, 4.31, 0.063, metal('#218b93'), 128)
  const hand = group(g)
  const handKit = kit(hand, 423)
  handKit.box(red, 0, 1.53, 0, 0.138, 5.72, 0.156)
  handKit.add('spark', red, 0, 4.32, 0, 0.5, 1.05, 0.26)
  handKit.box(ink, 1.47, 0, 0, 3.74, 0.19, 0.19)
  handKit.build()
  return (s, t) => {
    ticks.rotation.z = 0.039 * t + s.rewind * PI * 2.3
    hand.rotation.z = 6.8 * ease(0.272, 0.396, s.u) - 0.91 + 0.046 * t
    hand.scale.setScalar(1 - ease(0.376, 0.406, s.u))
    hand.visible = s.u < 0.406
    g.position.z = -1.46 + s.rewind * 24
    g.visible = s.u < 0.42
    g.rotation.x = -0.21 * (1 - s.rewind)
  }
}
function echo(parent) {
  const g = group(parent)
  // These bars sample a continuous 3D figure eight. As time runs backwards
  // they stretch into a tunnel and the orange thread becomes a patch lead.
  const count = 240
  const bars = new T.InstancedMesh(
    new T.CylinderGeometry(0.043, 0.043, 1, 8),
    new T.MeshLambertMaterial(),
    count,
  )
  bars.frustumCulled = false
  const pos = new T.Object3D()
  g.add(bars)
  for (let i = 0; i < count; i++)
    bars.setColorAt(i, new T.Color(i % 13 < 3 ? red : i % 5 === 0 ? gold : i % 3 === 0 ? mint : '#125377'))
  const orbit = Array.from({ length: 60 }, (_, j) => v(j / 60, 0, 0))
  const filament = flexibleTube(g, orbit, 0.064, basic('#ff6528'), 184)
  const slips = []
  for (let i = 0; i < 3; i++) {
    const o = group(g)
    const k = kit(o, 60 + i)
    k.box(ink, 0, 0, 0, 1.92, 1.41, 0.16)
    k.box(ivory, 0, 0, 0.095, 1.81, 1.29, 0.072)
    for (let j = 0; j < 19; j++) {
      const h = 0.08 + Math.pow(sin(j * 0.61 + 3 * i), 2) * (0.14 + k.rand() * 0.32)
      k.box(j % 5 === 0 ? red : '#128381', -0.741 + j * 0.083, 0.174, 0.155, 0.046, h, 0.04)
    }
    for (let j = 0; j < 3; j++)
      k.box(j === 1 ? gold : ink, -0.14 * j, -0.186 - j * 0.125, 0.143, 1.51 - 0.28 * j, 0.042, 0.032)
    k.build()
    if (!i) plate(o, 'EARLY WAKING', 0, -0.244, 0.19, 1.57, 0.35, ivory, ink)
    slips.push(o)
  }
  return (s, t, recall) => {
    const open = ease(0.249, 0.319, s.u)
    const stretch = ease(0.371, 0.425, s.u)
    const twist = s.rewind
    const wave = 17 * s.u + t * 0.37
    function sweep(p, f) {
      const a = TAU * f,
        b = a * 3.9 - twist * 5,
        r = 4.24 + 0.56 * cos(a * 4)
      p.set(
        mix(6.51 * sin(a), r * sin(b), stretch),
        mix(1.34 * sin(2 * a) - 0.36, r * cos(b), stretch),
        mix(3.66 * cos(a), 10 - 24 * f, stretch),
      )
    }
    orbit.forEach((point, i) => sweep(point, i / (orbit.length - 1)))
    filament(1 - ease(0.413, 0.441, s.u), (0.42 + s.u * 7 + 0.067 * t) % 1)
    for (let i = 0; i < count; i++) {
      const a = (TAU * i) / (count - 1)
      const b = a * 3.9 - twist * 5
      const signal = 0.4 + 0.54 * sin(a * 8 + wave) + 0.28 * sin(a * 46 + 0.44 * t)
      const height = 0.13 + Math.abs(signal) * (1.34 - 0.8 * cos(a) ** 8)
      sweep(pos.position, i / (count - 1))
      pos.scale.setScalar((1 - ease(0.405, 0.447, s.u)) * (0.42 + 0.58 * open))
      pos.scale.y *= height * (1 + stretch)
      pos.rotation.z = 0.17 * cos(2 * a) - stretch * b
      pos.updateMatrix()
      bars.setMatrixAt(i, pos.matrix)
    }
    bars.instanceMatrix.needsUpdate = true
    g.rotation.z = 0.22 - 0.45 * ease(0.305, 0.382, s.u) + twist * 3
    slips.forEach((o, i) => {
      const a = 2.47 + i * 1.96 + 1.14 * ease(0.28, 0.39, s.u) + t * 0.051
      o.position.set(5.42 * cos(a), 4.242 * sin(a), 1.89 * sin(1.71 * a) + 0.24 + stretch * 6)
      o.rotation.set(0.11 * cos(a), 0.36 * sin(a), 0.31 * cos(a) + stretch * PI)
      if (i === 0 && recall) {
        o.position.lerp(pos.position.set(0.67, 1, 4.6), recall)
        o.rotation.x *= 1 - recall
        o.rotation.y *= 1 - recall
        o.rotation.z = mix(o.rotation.z, 0.18, recall)
      }
      o.scale.setScalar(
        (1 + (i === 0 ? 1.54 * recall : 0)) * (0.98 + sin(a) * 0.18) * (1 - ease(0.386, 0.417, s.u)),
      )
    })
  }
}
export function sessions(parent) {
  const g = group(parent)
  const mic = voice(g),
    dial = clock(g),
    wave = echo(g)
  return (s, t, mouse, play) => {
    g.visible = s.u > 0.254 && s.u < 0.446
    if (!g.visible) return
    const land = ease(0.253, 0.309, s.u)
    g.position.set(0, 12.8 * (1 - land) + 0.13 * cos(t * 0.86), -2.1 * (1 - land))
    g.scale.setScalar((0.5 + 0.5 * land) * (1 - ease(0.417, 0.446, s.u)))
    const aim = 1 - ease(0.378, 0.41, s.u)
    g.rotation.set(
      (0.165 + mouse.y * 0.128) * aim,
      (-1.9 * (1 - land) + 0.31 + 0.19 * mouse.x - 0.71 * ease(0.31, 0.382, s.u)) * aim,
      0.07 * sin(0.5 * t),
      'YXZ',
    )
    mic(s, t, play)
    dial(s, t)
    wave(s, t, play?.mode === 'recall' ? play.signal : 0)
    play?.pin('memory', g, 2.34, 1.68, 1.25)
  }
}
