import * as T from 'three'
import {
  kit,
  group,
  v,
  mesh,
  metal,
  basic,
  wire,
  ring,
  lamp,
  tree,
  glow,
  PI,
  TAU,
  sin,
  cos,
} from './craft.js'
import { ink, ivory, red, mint, gold, plate, cog } from './workshop.js'
import { ease, mix, random } from './motion.js'

const steel = '#31566a',
  coral = '#d75235',
  stone = '#ffb56a'
const floors = [-4.18, -0.82, 2.54]
const radii = [5.34, 4.34, 3.26]
const sides = [-1, 1]

function worker(k, x, y, z, coat, helmet = false) {
  for (const d of sides) {
    k.add('rod', ink, x + d * 0.062, y + 0.14, z, 0.084, 0.27, 0.084)
    k.add('ball', ink, x + d * 0.062, y + 0.04, z + 0.03, 0.12, 0.087, 0.18)
    k.add('rod', coat, x + d * 0.135, y + 0.335, z + 0.018, 0.067, 0.211, 0.074, -0.31)
  }
  k.add('cone', coat, x, y + 0.37, z, 0.263, 0.27, 0.24)
  k.add('ball', '#aa553c', x, y + 0.578, z, 0.214, 0.24, 0.225)
  k.add('ball', helmet ? gold : ink, x, y + 0.634, z - 0.017, 0.241, 0.153, 0.245)
  if (helmet) k.add('drum', gold, x, y + 0.627, z, 0.29, 0.049, 0.29)
}

function building(k, x, y, z, w, h, d, c) {
  const { box, rand } = k
  box(c, x, y + h * 0.5, z, w, h, d)
  box(ivory, x, y + h, z, w + 0.09, 0.095, d + 0.09)
  box(steel, x + w * 0.16, y + h + 0.123, z, w * 0.52, 0.19, d * 0.55)
  for (let j = 0; j < Math.floor((h - 0.05) / 0.36); j++) {
    const yy = y + h - 0.21 - j * 0.36
    for (let i = 0; i < 3; i++)
      box(
        rand() > 0.73 ? '!#fff0a2' : steel,
        x + w * (i - 1) * 0.257,
        yy,
        z + d * 0.506,
        w * 0.158,
        0.189,
        0.023,
      )
    for (const sign of sides) box(ink, x + w * 0.506 * sign, yy, z, 0.022, 0.132, d * 0.74)
  }
  if (h > 1.5) {
    k.add('rod', ink, x - w * 0.24, y + h + 0.32, z, 0.035, 0.69, 0.035)
    k.add('ball', '!#ff5522', x - w * 0.24, y + h + 0.67, z, 0.1)
  }
}
function district(parent, i) {
  const g = group(parent)
  const k = kit(g, 713 + i),
    { add, box, rand, beam } = k
  const r = radii[i],
    ground = i === 1 ? '#da8354' : '#81ab7e'
  for (const [e, h, s, c] of [
    [-0.74, 0.2, -0.41, ink],
    [-0.594, 0.19, -0.18, gold],
    [-0.397, 0.32, 0, steel],
    [-0.23, 0.09, 0.06, ivory],
    [-0.115, 0.185, 0, stone],
    [-0.01, 0.08, -0.1, ground],
  ]) {
    add('drum', c, 0, e, 0, 2 * (r + s), h, 2 * (r + s))
  }
  for (let j = 0; j < 56; j++) {
    const a = (TAU * j) / 56
    box(j % 4 === 0 ? '!#fff8ae' : gold, r * sin(a), -0.39, r * cos(a), 0.22, 0.11, 0.062, 0, a)
    if (j % 2 === 0) add('rod', steel, (r - 0.17) * sin(a), 0.21, (r - 0.17) * cos(a), 0.036, 0.46, 0.036)
  }
  ring(g, 0, 0.413, 0, r - 0.17, 0.028, metal(gold), 84).rotation.x = PI / 2
  if (i !== 2) {
    add('drum', ink, 0, 1.52, 0, 2.38, 3, 2.38)
    for (let j = 0; j < 24; j++) {
      const a = (TAU * j) / 24
      add('rod', j % 3 === 0 ? '!#ffc24b' : gold, 1.2 * cos(a), 1.35, 1.2 * sin(a), 0.155, 2.9, 0.155)
    }
    for (let j = 0; j < 10; j++) {
      const a = (TAU * j) / 10 + 0.25
      const x = (r - 0.96) * sin(a),
        z = (r - 0.96) * cos(a)
      if (z > 1.6) continue
      building(k, x, 0, z, 1.02, 0.81 + rand() * 1.26, 1.02, [coral, '#319997', stone, ivory][j % 4])
    }
    for (const d of sides) {
      for (let j = 0; j < 3; j++) {
        const x = d * (r - 1.47 - j * 0.18),
          z = 1.4 + 0.61 * j
        if (Math.hypot(x, z) < r - 0.3) tree(k, x, 0.04, z, 0.54 + rand() * 0.31, j === 1)
      }
      if (!i) {
        building(k, d * 2.37, 0, 2.16, 1.47, 1.57, 1.54, d > 0 ? ivory : coral)
        for (let j = 0; j < 3; j++) lamp(k, d * (1.35 + 0.98 * j), 0, 3.84 - 0.31 * j, 0.61)
      }
    }
  }
  if (i === 0) {
    // The raised entry arcade and the paths that converge on the lift.
    for (let j = -3; j <= 3; j++) {
      box(j % 2 ? stone : ivory, j * 0.32, 0.054, 3.4, 0.314, 0.08, 3.06)
      box(ink, j * 0.32, 0.1, 4.21, 0.14, 0.022, 0.38)
    }
    box(steel, 0, 1.1, 1.83, 2.47, 2.24, 1.23)
    for (const d of sides) {
      box(ivory, d * 0.95, 0.93, 2.58, 0.26, 1.82, 0.36)
      box(gold, d * 0.37, 0.82, 2.48, 0.65, 1.61, 0.116)
      box(ink, d * 0.37, 1.04, 2.55, 0.43, 0.83, 0.036)
    }
    box(coral, 0, 1.97, 2.6, 2.65, 0.25, 0.89)
    box(ivory, 0, 2.18, 2.6, 2.77, 0.14, 1.05)
    box(ink, 0, 1.97, 3.06, 1.78, 0.526, 0.084)
    plate(g, 'SALES', 0, 1.97, 3.11, 1.57, 0.474)
    worker(k, 0.73, 0.12, 3.72, red)
    worker(k, -0.47, 0.12, 3.07, steel)
    for (let j = 0; j < 95; j++) {
      const a = (TAU * j) / 95,
        rr = rand() ** 0.55 * 4.72
      const len = 0.15 + rand() * 1.21 * (1 - rr / 6)
      add('rod', j % 3 === 0 ? gold : steel, rr * cos(a), -0.76 - len * 0.5, rr * sin(a), 0.39, len, 0.39)
    }
  }
  if (i === 1) {
    box(ink, 0, 1.31, 1.77, 3.47, 2.32, 1.22)
    for (const d of sides) {
      box(coral, d * 1.87, 1.21, 1.7, 0.326, 2.42, 1.78)
      for (let j = 0; j < 5; j++) box(ivory, d * 1.88, 0.4 + j * 0.39, 2.61, 0.24, 0.083, 0.06)
    }
    box(gold, 0, 1.87, 2.437, 3.56, 1.12, 0.18)
    plate(g, 'P U L S E', 0, 1.87, 2.534, 3.41, 0.97, '#fff2bc', '#233047')
    box(ivory, 0, 2.46, 1.9, 4.31, 0.14, 1.49)
    worker(k, -1.023, 0.041, 3.01, ivory)
    worker(k, -0.567, 0.041, 3.22, mint)
    worker(k, 1.39, 0.041, 2.82, gold)
  }
  if (i === 2) {
    // Gantry, beacon, launch pad and gardens.
    for (let j = 0; j < 36; j++) {
      const a = (TAU * j) / 36
      box(j % 2 ? ivory : red, 1.42 * sin(a), 0.09, 1.42 * cos(a), 0.15, 0.06, 0.39, 0, a)
    }
    add('drum', ink, 0, 0.1, 0, 2.37, 0.18, 2.37)
    for (const d of sides) {
      let x = d * 1.95
      for (const dz of sides) add('rod', steel, x, 1.25, -0.77 + dz * 0.32, 0.086, 2.5, 0.086)
      for (let j = 0; j < 5; j++) {
        beam(gold, v(x, j * 0.46, -1.09), v(x, (j + 1) * 0.46, -0.45), 0.09)
        beam(gold, v(x, j * 0.46, -0.45), v(x, (j + 1) * 0.46, -1.09), 0.09)
      }
      box(red, x * 0.77, 2.36, -0.73, 1.29, 0.18, 0.79)
      add('ball', '!#ff4020', x, 2.54, -0.77, 0.166)
      for (let j = 0; j < 3; j++) tree(k, x + 0.3 * d, 0.02, j * 0.63, 0.44 + rand() * 0.22, j === 0)
      lamp(k, x * 0.78, 0.03, 2, 0.64)
    }
    for (let j = 0; j < 6; j++)
      building(k, (j - 2.5) * 0.58, 0, -1.94, 0.55, 0.86 + rand() * 1.65, 0.69, j % 2 ? coral : ivory)
    box(red, 2.04, 2.7, -0.59, 2.17, 0.59, 0.144)
    plate(g, 'GO LIVE', 2.04, 2.7, -0.512, 2.034, 0.487, ivory, '#a6302a')
    worker(k, 1.55, 0.047, 1.45, ink, true)
    worker(k, -1.41, 0.047, 1.67, ivory, true)
  }
  k.build()
  return g
}

function rocket(parent) {
  const g = group(parent)
  const k = kit(g, 9)
  for (const [y, h, r, c] of [
    [0.37, 0.32, 0.85, ink],
    [0.59, 0.22, 1.27, red],
    [0.8, 0.23, 1.23, gold],
    [1.73, 1.71, 1.21, ivory],
    [2.57, 0.12, 1.25, red],
  ])
    k.add('drum', c, 0, y, 0, r, h, r)
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    k.box(red, 0.66 * sin(a), 0.73, 0.66 * cos(a), 0.12, 1.18, 0.53, 0.29, a)
  }
  k.add('cone', red, 0, 2.94, 0, 1.23, 0.72, 1.23)
  mesh(g, new T.ConeGeometry(0.34, 0.82, 24), metal(red), 0, 3.698, 0)
  for (const [r, z, c] of [
    [0.75, 0.56, gold],
    [0.59, 0.612, ink],
    [0.44, 0.65, '!#61deed'],
  ])
    k.add('drum', c, 0, 1.86, z, r, 0.13, r, PI / 2)
  k.build()
  const fire = group(g, 0, 0.28, 0)
  mesh(fire, new T.ConeGeometry(0.45, 2.42, 17), basic('#ff6423'), 0, -1.2, 0).rotation.z = PI
  mesh(fire, new T.ConeGeometry(0.34, 1.71, 17), basic('#fff59e'), 0, -0.85, 0.167).rotation.z = PI
  glow(fire, 0, -0.45, 0.31, 3.9, '#ff9b19')
  return { g, fire }
}

// The carriages and the raised tracks use the same helix, including its
// decreasing radius. Each carriage faces along its own section of track.
const track = (u, dr = 0, dy = 0) => {
  const a = TAU * (u - 0.19)
  const r = 6.32 - u * 1.01 + dr
  return v(sin(a) * r, -4.18 + 3.36 * u + dy, cos(a) * r)
}
function railway(g) {
  const k = kit(g, 166)
  for (const sign of sides) {
    const rail = wire(
      g,
      Array.from({ length: 143 }, (_, j) => track(j / 64, sign * 0.224)),
      0.072,
      metal(gold),
      268,
    )
    rail.castShadow = true
  }
  for (let j = 0; j <= 138; j++) {
    const u = j / 62.3
    k.beam(steel, track(u, -0.32, -0.047), track(u, 0.32, -0.047), 0.097, 'block')
    if (j % 6 === 0) {
      const floorIndex = Math.min(2, Math.floor(u + 0.04))
      const support = track(u, radii[floorIndex] - (6.32 - u * 1.01) - 0.22)
      support.y = floors[floorIndex] - 0.32
      k.beam(steel, track(u, -0.28, -0.08), support, 0.087)
      k.add('ball', '!#fff493', ...track(u, 0.28, 0.016).toArray(), 0.144)
    }
  }
  // Terminals at the two cut ends of the line.
  for (const end of [0, 142 / 64]) {
    const angle = TAU * (end - 0.19)
    const p = track(end)
    k.box(ink, p.x, p.y - 0.11, p.z, 0.346, 0.29, 1.05, 0, angle)
    for (const d of sides) {
      const marker = track(end, 0.31 * d, 0.23)
      k.add('rod', red, marker.x, marker.y, marker.z, 0.12, 0.49, 0.12)
      k.add('ball', '!#ffff91', marker.x, marker.y + 0.24, marker.z, 0.142)
    }
  }
  k.build()
  const cars = []
  for (let i = 0; i < 4; i++) {
    const o = group(g)
    const { box, add, build } = kit(o, 301)
    box(ink, 0, 0.15, 0, 1.04, 0.19, 0.68)
    box(i === 0 ? red : ivory, 0, 0.46, 0, 1.14, 0.59, 0.681)
    box(steel, 0, 0.55, 0, 1.15, 0.26, 0.706)
    box(red, 0, 0.785, 0, 1.16, 0.119, 0.72)
    for (const d of sides) {
      for (let j = 0; j < 3; j++) box('!#ffe38c', (j - 1) * 0.34, 0.55, d * 0.356, 0.204, 0.155, 0.025)
      add('rod', ink, d * 0.35, 0.1, 0, 0.21, 0.71, 0.21, PI / 2)
      if (i === 0) add('ball', '!#fffcb0', 0.56, 0.405, d * 0.21, 0.15)
    }
    build()
    if (!i) glow(o, 0.61, 0.41, 0, 1.33, '#ffac22')
    cars.push(o)
  }
  return (u, t, focus, level, blocked) =>
    cars.forEach((o, i) => {
      const step =
        mix(0.272 + 1.895 * ease(0.112, 0.231, u), 0.215 + level * 0.962, focus) +
        (blocked ? 0 : 0.046 * sin(t * 0.73))
      const f = step - (i * 0.2) / Math.max(4.1, 6.3 - step)
      o.position.copy(track(f))
      o.rotation.set(0, TAU * (f - 0.19) + 0.032, 0.106, 'YXZ')
    })
}
function vapor(parent) {
  const rand = random(741)
  const cloud = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshLambertMaterial({ flatShading: true }),
    125,
  )
  const dummy = new T.Object3D()
  cloud.frustumCulled = false
  parent.add(cloud)
  const clouds = Array.from({ length: 125 }, (_, i) => {
    cloud.setColorAt(i, new T.Color(['#fff0c4', '#ffb67c', '#fff9dd', '#fdb7a0'][i % 4]))
    return { a: rand() * TAU, b: rand(), r: rand(), y: rand() }
  })
  return (s, t, thrust) => {
    cloud.visible = thrust > 0.001
    if (!cloud.visible) return
    clouds.forEach(({ a, b, r, y }, i) => {
      const age = ease(b * 0.36, 0.58 + 0.41 * r, thrust)
      const rad = 0.26 + age * (1 + r * 5.39)
      dummy.position.set(
        cos(a) * rad,
        2.84 + age * (y * 2.61 - 0.54) + age * age * s.lift * 8,
        sin(a) * rad,
      )
      dummy.rotation.set(a, t * 0.18, b)
      dummy.scale.setScalar((0.26 + y * 0.81) * age * (1 + 0.63 * age))
      dummy.updateMatrix()
      cloud.setMatrixAt(i, dummy.matrix)
    })
    cloud.instanceMatrix.needsUpdate = true
  }
}
// Expanding rings around the rising rocket echo the dial in the next scene.
function wake(g) {
  const wake = group(g)
  const halos = Array.from({ length: 6 }, (_, j) => {
    const halo = ring(wake, 0, 0, 0, 1, 0.012, basic(j % 2 ? '#fffdc8' : '#f8ffee'), 82)
    halo.material.transparent = true
    halo.material.depthWrite = false
    return halo
  })
  return (s, y) => {
    wake.visible = s.u > 0.238 && s.u < 0.297
    if (!wake.visible) return
    halos.forEach((halo, j) => {
      const a = ease(0.238 + 0.005 * j, 0.267 + 0.005 * j, s.u)
      const r = 0.56 + 7.7 * a
      halo.scale.set(r, r, r)
      halo.rotation.x = 1.29 - 0.71 * a
      halo.position.y = y + 0.4 - 5.5 * a
      halo.material.opacity = sin(a * PI) * 0.84
    })
  }
}
export function pulse(parent) {
  const g = group(parent),
    decks = floors.map((_, i) => district(g, i))
  const rails = group(g),
    train = railway(rails)
  const ship = rocket(g)
  const steam = vapor(g),
    trails = wake(g)
  const signals = kit(decks[1], 31)
  for (let j = 0; j < 16; j++)
    signals.box(j % 3 === 0 ? '!#ffe393' : mint, (j - 7.5) * 0.188, 0.77, 2.46, 0.088, 0.51, 0.18)
  const meters = signals.build(() => {})
  const bar = new T.Object3D()
  const gears = []
  for (const side of sides) {
    const axis = group(decks[1], side * 2.54, 1.27, 2.38)
    const k = kit(axis, 114)
    cog(k, 0, 0, 0, 0.59, 16)
    k.build()
    gears.push(axis)
  }
  const markers = decks.map((deck, i) => {
    const orbit = group(deck)
    ring(orbit, 0, 0.14, 0, radii[i] + 0.06, 0.047, basic('#fff2a0'), 80).rotation.x = PI / 2
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2
      glow(orbit, radii[i] * cos(a), 0.2, radii[i] * sin(a), 2.77, '#ffb540')
    }
    return orbit
  })
  return (s, t, mouse, play) => {
    const u = s.u
    g.visible = u > 0.044 && u < 0.304
    if (!g.visible) return
    const focus = play?.focus || 0,
      level = play?.level || 0
    const rise = ease(0.044, 0.108, u)
    const pan = ease(0.099, 0.234, u)
    const ignition = ease(0.212, 0.258, u)
    const takeoff = ease(0.243, 0.295, u)
    g.position.set(0, -0.3 - s.macro * 0.87 - s.lift * 23 + 0.11 * sin(t * 0.91), 0)
    g.rotation.set(
      0.203 + 0.128 * sin(pan * PI) - s.macro * 0.23 + mouse.y * 0.146,
      -1.45 * (1 - rise) - 0.44 + 0.91 * pan + 0.25 * mouse.x + 0.045 * sin(t * 0.59),
      0.024 * sin(t * 0.63),
      'YXZ',
    )
    g.scale.setScalar((0.21 + 0.79 * rise) * (1 + 0.02 * s.macro))
    // Raise the selected deck into the lens. Keep the rest of the city
    // on its axis so visitors can follow the carriage to the next floor.
    const z = 1.26 + level * 0.127
    const tilt = 0.175 + 0.04 * mouse.y
    const targetY = -(floors[0] + 3.36 * level + 1.04) * z * cos(tilt)
    g.position.y = mix(g.position.y, targetY, focus)
    g.scale.setScalar(mix(g.scale.x, z, focus))
    g.rotation.x = mix(g.rotation.x, tilt, focus)
    g.rotation.y = mix(g.rotation.y, -0.3 + 0.27 * level + 0.19 * mouse.x, focus)
    decks.forEach((o, j) => {
      const part = ease(0.048 + 0.008 * j, 0.087 + 0.008 * j, u)
      const weight = play?.floorWeights[j] || 0
      o.position.y = floors[j] * mix(1.84, 1, part) + (j - level) * focus * 0.94
      o.position.z = weight * 1.05
      markers[j].visible = weight > 0.1
      markers[j].rotation.y = t * 0.83
      o.rotation.y = (j % 2 === 1 ? -1 : 1) * (1 - part) * 2.4
      o.scale.setScalar(Math.max(0.001, part) * (1 - 0.53 * (focus - weight)))
      play?.pin(
        ['sales', 'pulse', 'live'][j],
        o,
        j === 1 ? -3.51 : 2.53,
        j === 2 ? 1.37 : 1.13,
        j === 2 ? 1.56 : 2.74,
      )
    })
    rails.position.y = focus * (level - 1) * 0.82
    rails.scale.setScalar(Math.max(0.001, ease(0.07, 0.114, u)))
    const blocked = play?.blocked
    train(u, t, focus, level, blocked)
    markers[1].children[0].material.color.set(blocked ? '#ff351b' : '#fff2a0')
    meters.forEach(({ bat, i, pos, scale }) => {
      bar.position.copy(pos)
      bar.scale.copy(scale)
      bar.scale.y = blocked
        ? 0.09
        : 0.19 + 0.62 * Math.abs(sin(t * 2.9 + 0.86 * pos.x + pan * 7) * cos(4.1 * pos.x - t * 1.5))
      bar.updateMatrix()
      bat.setMatrixAt(i, bar.matrix)
      bat.instanceMatrix.needsUpdate = true
    })
    if (!blocked) gears.forEach((o, j) => (o.rotation.z = (j ? 1 : -1) * (t * 0.81 + pan * 4)))
    ship.g.position.y = decks[2].position.y + takeoff * 32
    ship.g.position.z = decks[2].position.z
    trails(s, ship.g.position.y)
    ship.g.scale.setScalar(Math.max(0.001, ease(0.084, 0.115, u)) * decks[2].scale.x)
    ship.fire.scale.set(ignition, ignition * (1.1 + 0.19 * sin(27 * t) + s.lift * 2.6), ignition)
    ship.fire.visible = ignition > 0.001
    steam(s, t, ease(0.227, 0.269, u))
  }
}
