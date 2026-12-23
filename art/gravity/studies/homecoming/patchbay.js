import * as T from 'three'
import { group, kit, v, glow, ring, metal, basic, mesh, wire, TAU, PI, sin, cos } from '../../craft.js'
import { ink, mint, ivory, gold, red, plate, flexibleTube } from '../../workshop.js'
import { ease, mix } from './motion.js'

const lilac = '#c3afff',
  violet = '#7352c3',
  teal = '#47e6d3',
  dark = '#312651'
// positions of the instrument modules
const modules = [
  ['MODEL', -3.67, 1.84, -0.43, ivory],
  ['TOOLS', -3.81, -1.98, 0.23, lilac],
  ['AGENT', 0, 0.42, 0.93, '#ff8348'],
  ['API', 3.67, 2.17, -0.79, mint],
  ['DEPLOY', 3.61, -1.73, 0.31, ivory],
]
const socketY = -1.04
function sockets(k) {
  for (const sign of [-1, 1]) {
    for (const [d, z, c] of [
      [0.586, 0.825, ink],
      [0.477, 0.926, gold],
      [0.302, 0.98, ink],
    ]) {
      k.add('drum', c, sign * 0.93, socketY, z, d, 0.128, d, PI / 2)
    }
    k.add('ball', '!#dfff9c', sign * 0.446, socketY, 0.88, 0.105)
  }
}
function rack(parent, id) {
  const [name, x, y, z, col] = modules[id]
  const g = group(parent)
  const k = kit(g, 806 + id)
  const { box, add } = k
  box(ink, 0, 0, -0.244, 3.33, 3.53, 1.522)
  box(violet, 0, 0, -0.575, 3.38, 3.54, 0.256)
  box(dark, 0, 0, 0.402, 3.426, 3.566, 0.533)
  box(col, 0, 0, 0.727, 3.26, 3.42, 0.198)
  for (const sign of [-1, 1]) {
    for (let i = -4; i < 5; i++) box(gold, sign * 1.685, i * 0.303, -0.201, 0.092, 0.116, 0.61)
    for (const d of [-1, 1]) {
      add('rod', ink, sign * 1.47, d * 1.52, 0.852, 0.12, 0.067, 0.12, PI / 2)
      box(ivory, sign * 1.47, d * 1.52, 0.893, 0.089, 0.022, 0.023, 0, 0, -0.42)
    }
  }
  sockets(k)
  plate(g, name, 0, 1.25, 0.835, 1.861, 0.482, ivory, ink)
  const dials = []
  let scope, light
  if (id === 0 || id === 3) {
    for (let j = 0; j < 2; j++) {
      const px = (j * 2 - 1) * 0.743
      for (let i = 0; i < 13; i++) {
        const a = (i - 6) * 0.373
        box(
          ink,
          px + 0.624 * sin(a),
          0.26 + 0.624 * cos(a),
          0.846,
          i % 3 ? 0.044 : 0.069,
          0.144,
          0.038,
          0,
          0,
          -a,
        )
      }
      const control = group(g, px, 0.26, 0.879)
      const parts = kit(control, 877)
      for (const [d, depth, c] of [
        [0.95, 0.116, dark],
        [0.86, 0.351, j === 1 ? red : ink],
        [0.735, 0.477, j === 1 ? '#eb4e29' : '#393452'],
      ])
        parts.add('drum', c, 0, 0, depth, d, 0.24, d, PI / 2)
      parts.box(ivory, 0, 0.206, 0.61, 0.069, 0.29, 0.07)
      parts.build()
      dials.push(control)
    }
  } else if (id === 1 || id === 4) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.526
      box(ink, x, 0.213, 0.841, 0.104, 1.246, 0.047)
      for (let q = 0; q < 6; q++) box(dark, x - 0.127, 0.796 - 0.22 * q, 0.849, 0.093, 0.022, 0.039)
      const ctrl = group(g, x, 0.271, 0.926)
      const slider = kit(ctrl, 758)
      slider.box(ink, 0, 0, 0, 0.39, 0.284, 0.286)
      slider.box(j % 2 ? mint : red, 0, 0.016, 0.16, 0.38, 0.117, 0.091)
      slider.build()
      dials.push(ctrl)
    }
  } else {
    box(ink, 0, 0.134, 0.888, 2.77, 1.531, 0.188)
    for (let j = -5; j <= 5; j++) box('#235468', j * 0.228, 0.133, 1.002, 0.026, 1.29, 0.023)
    for (let j = -2; j <= 2; j++) box('#235468', 0, 0.133 + j * 0.22, 1.003, 2.53, 0.023, 0.019)
    scope = new T.InstancedMesh(new T.BoxGeometry(0.061, 1, 0.042), basic('#7effd1'), 29)
    scope.frustumCulled = false
    g.add(scope)
    light = glow(g, 0, 0.133, 1.18, 2.81, '#36ffd5', 0.24)
  }
  k.build()
  const bar = new T.Matrix4()
  function move(s, t, signal) {
    const turn = ease(0.38 + 0.005 * id, 0.442 + 0.004 * id, s.u)
    // Until the modules arrive the microphone cable alone is on stage.
    g.visible = turn > 0
    if (!g.visible) return
    const pull = ease(0.593, 0.641, s.position)
    const vanish = ease(0.62, 0.646, s.position)
    const centre = id === 2
    g.position.set(
      (x + 0.073 * sin(0.69 * t + id)) * (1 + pull * 2) +
        (1 - turn) * sin(id * 2.14) * 12 +
        (centre ? 0.93 * pull : 0),
      (y + 0.133 * cos(t + id)) * (1 + pull * 2) +
        (1 - turn) * cos(id * 2.14) * 10 +
        (centre ? -0.22 * pull : 0),
      z - 13 * (1 - turn) + pull * (centre ? 4.3 : 11),
    )
    g.scale.setScalar(Math.max(0.001, turn * (1 - vanish)))
    g.rotation.set(
      (1 - turn) * PI * 1.05,
      (1 - turn) * PI * 0.74,
      0.021 * sin(t * 0.41 + id) + pull * (centre ? 0 : 1.1),
    )
    g.updateMatrix()
    if (scope) {
      for (let j = 0; j < 29; j++) {
        const phase = 0.96 * t + 2.4 * j + id + 56 * s.u
        const height =
          0.04 + (0.26 + 0.74 * signal) * Math.abs(sin(j * 0.43 + 2 * t) * 0.71 + 0.44 * cos(phase))
        bar.makeScale(1, height, 1).setPosition((j - 14) * 0.086, 0.133, 1.05)
        scope.setMatrixAt(j, bar)
      }
      scope.instanceMatrix.needsUpdate = true
      light.material.opacity = 0.06 + 0.61 * signal
    }
    dials.forEach((dial, j) => {
      const a = 0.96 * t + 2.4 * j + id + 56 * s.u
      if (id === 1 || id === 4) dial.position.y = 0.206 + 0.471 * cos(a)
      else dial.rotation.z = 1.9 * sin(a)
    })
  }
  return { g, move }
}
const lead = [
  [0, -3.55, 0],
  [0.8, -3.66, 1.89],
  [2.6, -4.02, 2.35],
  [4.18, -3.12, 1.95],
  [4.35, -1.38, 1.34],
  [3.47, -0.92, 1.58],
  [3.05, -1.48, 2.32],
]
function cable(parent, bays, route, i) {
  const [from, side, to, other, depth, drop, col] = route
  const port = (id, q) => v(modules[id][1] + 0.93 * q, modules[id][2] + socketY, modules[id][3] + 1.18)
  const a = port(from, side),
    b = port(to, other)
  const pts = [
    a,
    a.clone().add(v(0, 0, 0.852)),
    v(a.x + side * 0.54, a.y + drop * 0.65, depth),
    v((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + drop, depth + 0.378),
    v(b.x + other * 0.43, b.y + drop * 0.66, depth),
    b.clone().add(v(0, 0, 0.85)),
    b,
  ]
  const draw = flexibleTube(parent, pts, 0.112, metal(col))
  const jack = group(parent)
  const end = kit(jack, 10 + i)
  for (const [d, z, h, c] of [
    [0.273, -0.27, 0.25, ink],
    [0.354, 0.02, 0.36, col],
    [0.34, 0.22, 0.071, gold],
    [0.174, 0.382, 0.24, ivory],
  ])
    end.add('drum', c, 0, 0, z, d, h, d, PI / 2)
  end.build()
  const ray = new T.Raycaster(),
    plane = new T.Plane(v(0, 0, 1), -2.5)
  const inv = new T.Matrix4(),
    loose = v(),
    start = v()
  return (s, t, play) => {
    const insert = !i ? ease(0.312, 0.339, s.u) : ease(0.414 + i * 0.006, 0.447 + i * 0.008, s.u)
    const remove = ease(0.599 + i * 0.001, 0.631 + i * 0.001, s.position)
    const length = insert * (1 - remove)
    a.set(0.93 * side, socketY, 1.04).applyMatrix4(bays[from].g.matrix)
    b.set(0.93 * other, socketY, 1.18).applyMatrix4(bays[to].g.matrix)
    pts[1].set(0.93 * side, socketY, 1.87).applyMatrix4(bays[from].g.matrix)
    pts[5].set(0.93 * other, socketY, 1.87).applyMatrix4(bays[to].g.matrix)
    if (!i) {
      play?.pin('socket', bays[to].g, 0.93 * other, socketY, 1.18)
      const plugged = Math.max(play?.mode === 'wired' ? play.signal : 0, ease(0.591, 0.614, s.position))
      if (play?.dragging) {
        parent.updateWorldMatrix(true, false)
        ray.setFromCamera(play.dragging, play.camera)
        ray.ray.applyMatrix4(inv.copy(parent.matrixWorld).invert())
        ray.ray.intersectPlane(plane, b)
      } else {
        loose.set(a.x - 0.02, a.y - 1.26, 3.54)
        b.lerp(loose, 1 - plugged)
      }
      pts[5].set(b.x, b.y - 0.29 * (1 - plugged), b.z + 0.76)
      play?.pin('jack', parent, b.x, b.y, b.z)
    }
    pts[2].set(a.x + side * 0.65, a.y + drop * 0.65, depth)
    pts[3].set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + drop, depth + 0.54 + 0.12 * sin(t * 1.34 + i))
    pts[4].set(b.x + other * 0.63, b.y + drop * 0.66, depth)
    // Use a single continuous tube. Work in the rotating rack's space,
    // including while the other end is still attached to the microphone.
    if (!i && s.u < 0.447) {
      parent.updateWorldMatrix(true, false)
      inv.copy(parent.matrixWorld).invert()
      play.mic.updateWorldMatrix(true, false)
      const spin = ease(0.36, 0.426, s.u)
      for (let j = 0; j < pts.length; j++) {
        const k = j / 6,
          a = 4.15 + 5.6 * k + 4.2 * spin
        const radius = 4.6 - 2.75 * k
        loose.set(radius * cos(a), radius * sin(a), 0.7 + 4.9 * k)
        const [x, y, z] = lead[j]
        start.set(x, y, z).applyMatrix4(play.mic.matrixWorld)
        loose.lerp(start, 1 - ease(0.362 + 0.003 * (6 - j), 0.401 + 0.002 * (6 - j), s.u))
        pts[j].lerp(loose.applyMatrix4(inv), 1 - ease(0.403 + 0.002 * j, 0.439 + 0.001 * j, s.u))
      }
    }
    draw(length, (t * (play?.mode === 'wired' ? 0.85 : 0.32) + 1.68 * i + s.u * 4) % 1, jack)
  }
}
export function patchbay(parent) {
  const g = group(parent)
  const face = group(g),
    back = group(g)
  const bays = modules.map((_, i) => rack(face, i))
  const cords = [
    [0, 1, 2, -1, 3.11, -1.37, red],
    [1, -1, 0, -1, 2.53, -1.26, '#7642ec'],
    [3, -1, 2, 1, 3.47, -0.77, teal],
    [1, 1, 4, -1, 2.71, -1.16, '#ffa51f'],
    [3, 1, 4, 1, 2.18, 1.21, '#fa4c6a'],
  ].map((r, i) => cable(face, bays, r, i))
  const k = kit(back, 59)
  for (let j = 0; j < 75; j++) {
    const a = (j * TAU) / 75
    const r = 6.52 + 0.151 * cos(j * PI)
    k.box(j % 4 === 0 ? '!#ffad51' : lilac, r * cos(a), r * sin(a), -1.1, 0.102, 0.511, 0.218, 0, 0, a)
    if (j % 3 === 0)
      k.add(
        'spark',
        j % 2 ? red : gold,
        r * cos(a) * 1.23,
        r * sin(a) * 1.23,
        sin(j) * 2,
        0.238,
        0.41,
        0.27,
        a,
        a,
        a,
      )
  }
  k.build()
  for (let j = 0; j < 2; j++) {
    const hoop = ring(back, 0, 0, -1.3, 6.7 + j * 0.47, 0.035, basic(j ? '#fbbc6f' : '#ecddff'), 135)
    hoop.rotation.x = j * 0.79
  }
  const wind = windings(parent)
  return (s, t, mouse, play) => {
    wind(s, t)
    g.visible = s.u > 0.31 && s.position < 0.646
    if (!g.visible) return
    const gather = ease(0.495, 0.543, s.u)
    const arrive = ease(0.39, 0.464, s.u)
    g.rotation.set(
      (0.158 + mouse.y * 0.21) * (1 - gather),
      (-0.27 + mouse.x * 0.23 + 0.21 * sin((s.u - 0.47) * 47)) * (1 - gather),
      (1 - arrive) * 1.77 - 0.043 * (1 - gather),
      'YXZ',
    )
    g.position.y = (0.136 * sin(t * 0.71) - 0.22) * (1 - gather)
    back.visible = arrive > 0 && gather < 1
    back.rotation.z = -0.111 * t + s.u * 9
    back.scale.setScalar(Math.max(0.001, arrive * (1 - gather)))
    bays.forEach((bay) => bay.move(s, t, play?.mode === 'wired' ? play.signal : 0))
    cords.forEach((f) => f(s, t, play))
  }
}

// Follow the cable jacket through its strands of copper. Axial movement
// comes from scroll distance so winding backwards retraces the same path.
function windings(parent) {
  const shell = group(parent)
  const conductor = kit(shell, 981)
  const cable = metal('#cf5d2a'),
    light = basic('#ffcf62')
  for (let i = 0; i < 6; i++) {
    const pts = Array.from({ length: 96 }, (_, j) => {
      const q = j / 95,
        r = 4.72 - 3.57 * q
      const a = (i * TAU) / 6 + q * TAU * 1.56
      return v(r * cos(a), r * sin(a), -q * 27)
    })
    wire(shell, pts, i % 2 ? 0.065 : 0.14, i % 2 ? light : cable, 112)
  }
  for (let i = 0; i < 27; i++) {
    const r = 4.72 - (3.57 * i) / 27
    for (let j = 0; j < 44; j++) {
      const a = ((j + 0.21 * i) * TAU) / 44
      conductor.box(
        (j + i) % 11 === 0 ? '!#fffacd' : i % 3 === 0 ? '#7b3363' : j % 2 ? '#cf5317' : '#ffac3f',
        r * cos(a),
        r * sin(a),
        -i,
        0.26,
        r * 0.134,
        0.24,
        0,
        0,
        a,
      )
    }
  }
  conductor.build()
  const lightCore = glow(shell, 0, 0, -24, 9, '#ff7623')
  return (s, t) => {
    const enter = ease(0.605, 0.641, s.position),
      exit = ease(0.65, 0.669, s.position)
    shell.visible = enter > 0 && exit < 1
    if (!shell.visible) return
    shell.position.set(-0.8 * (1 - enter), -0.58 * (1 - enter), 3.5 + 16.9 * enter + 16 * exit)
    const radius = 0.042 + enter * 0.958
    shell.scale.set(radius, radius, 1)
    shell.rotation.z = -enter * 2.47 - exit * 1.43 + t * 0.115
    lightCore.material.opacity = 0.79 * (1 - exit)
  }
}
