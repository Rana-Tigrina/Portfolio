// A sheet leaves the hospital, feeds the typewriter and joins a book.
// All movement between scenes is driven by scroll, including on the way back.
import { transfer, returnFlight } from './connections.js'
import * as T from 'three'
import {
  group,
  mesh,
  basic,
  texture,
  kit,
  ring,
  wire,
  tree,
  lamp,
  glow,
  v,
  PI,
  TAU,
  sin,
  cos,
} from '../../craft.js'
import { ease } from './motion.js'

const ink = '#192840',
  brass = '#e49439',
  teal = '#13837c'
const red = '#be3050',
  cream = '#ffe4ac',
  paper = '#fff6db'
function print(parent, width, height, draw, segments = 1) {
  const map = texture(768, Math.round((768 * height) / width), draw)
  return mesh(parent, new T.PlaneGeometry(width, height, segments), basic('#ffffff', map))
}
function title(c, text, size, y, color = ink) {
  c.textAlign = 'center'
  c.fillStyle = color
  c.font = 'bold ' + size + 'px Georgia, serif'
  c.fillText(text, 384, y)
}
function typewriter(root, links) {
  const k = kit(root, 32)
  const { box, add } = k
  for (const x of [-4, 4]) {
    box(ink, x, -3.36, 0, 1, 0.56, 5)
    box(teal, x * 1.16, -1.93, 0, 0.52, 1.4, 6.36, 0.19)
    box(brass, x * 1.16, -1.43, 0, 0.57, 0.12, 6.42, 0.19)
    add('drum', ink, x * 1.41, 0.66, -1.98, 1.22, 0.83, 1.22, 0, 0, PI / 2)
    add('drum', brass, x * 1.52, 0.66, -1.98, 0.93, 0.1, 0.93, 0, 0, PI / 2)
    add('drum', red, x, 0.05, -0.56, 1.21, 0.49, 1.21)
    add('drum', brass, x, 0.34, -0.56, 0.49, 0.19, 0.49)
  }
  box(teal, 0, -2.91, 0, 9.72, 0.66, 6.45)
  box(ink, 0, -2.11, 0, 9.21, 0.41, 6.25, 0.19)
  box(teal, 0, -0.87, -1.5, 10.34, 1.86, 3.9)
  box(brass, 0, -0.12, 0.48, 10.28, 0.1, 0.15)
  box(ink, 0, -0.78, 0.47, 4.48, 0.92, 0.16)
  add('rod', brass, 0, 0.66, -1.98, 0.36, 11.55, 0.36, 0, 0, PI / 2)
  add('drum', ink, 0, 0.66, -1.98, 1.33, 10.15, 1.33, 0, 0, PI / 2)
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 11 - row; i++) {
      const x = (i - 5 + row / 2) * 0.79,
        z = 0.81 + 0.78 * row,
        y = -1.04 - row * 0.27
      add('rod', brass, x, y - 0.41, z, 0.14, 0.93, 0.14)
      add('drum', ink, x, y, z, 0.72, 0.3, 0.72, 0.33)
      add('drum', i === 0 || i === 10 - row ? red : cream, x, y + 0.16, z + 0.056, 0.6, 0.1, 0.6, 0.33)
      box(ink, x, y + 0.23, z + 0.08, 0.16, 0.045, 0.05, 0.33)
    }
  box(brass, 0, -1.95, 3.13, 5.1, 0.28, 0.55, 0.29)
  k.build()
  print(root, 4.2, 0.56, (c, w, h) => {
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    title(c, 'M  A  L  O  O  K', 61, 74, cream)
  }).position.set(0, -0.56, 0.58)
  const sheet = print(root, 6.68, 6.08, (c, w, h) => {
    c.fillStyle = paper
    c.fillRect(0, 0, w, h)
    title(c, 'SESSION   /   01', 38, 74)
    c.fillStyle = teal
    c.fillRect(50, 107, 668, 5)
    for (const [i, letter] of [...'SOAP'].entries()) {
      const y = 192 + i * 111
      c.fillStyle = red
      c.font = 'bold 69px Georgia'
      c.fillText(letter, 92, y)
      c.fillStyle = ink
      c.fillRect(165, y - 38, 525 - i * 26, 10)
      c.fillRect(165, y - 5, 318 + i * 28, 8)
    }
  })
  links.sheet = sheet
  const wave = group(root)
  const pts = Array.from({ length: 105 }, (_, i) =>
    v((i - 52) * 0.137, 0.43 * sin(i * 0.39) + 0.72 * sin(i * 0.82) * cos(i * 0.14), -3),
  )
  wire(wave, pts, 0.043, basic('#8effee'), 280)
  const light = glow(wave, 0, 0, 0, 2, '#70fff9')
  return (t, play, travel) => {
    const verify = play.mode === 'verify' ? play.signal : 0
    sheet.position.set(0.19 * sin(t * 1.3) * (1 - verify), 2.34 + verify * 1.1 + 0.07 * sin(t * 3), -1.24)
    sheet.rotation.x = -0.16
    wave.position.y = 2.5
    wave.scale.y = 0.85 + 0.19 * sin(t * 3) + travel * 3
    light.position.copy(pts[Math.floor((t * 33 + 51) % 105)])
    play.pin('dictate', root, 4.2, 0.59, -0.62)
  }
}

function telescope(root, links) {
  const base = kit(root, 27)
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3 + 0.27
    const end = v(3.6 * sin(a), -4.61, 3.6 * cos(a))
    base.beam(brass, v(0, 0, 0), end, 0.37)
    base.beam(ink, end.clone().multiplyScalar(0.81), end, 0.45)
    base.beam(teal, v(0, -2.61, 0), end.clone().multiplyScalar(0.57), 0.18)
  }
  base.add('drum', ink, 0, -0.24, 0, 2.01, 0.7, 2.01)
  base.add('drum', brass, 0, 0.13, 0, 1.6, 0.32, 1.6)
  base.build()
  const tube = group(root, 0, 1.32, 0)
  const k = kit(tube, 18)
  for (const [x, d, w, c] of [
    [-4.6, 0.8, 1.3, ink],
    [-3.3, 1.22, 2, brass],
    [-1, 2.14, 3.43, teal],
    [2, 3.04, 3.85, ink],
    [3.9, 3.47, 0.51, brass],
  ]) {
    k.add('drum', c, x, 0, 0, d, w, d, 0, 0, PI / 2)
    for (const end of [-1, 1])
      k.add('drum', brass, x + end * (w / 2 - 0.12), 0, 0, d + 0.14, 0.17, d + 0.14, 0, 0, PI / 2)
  }
  k.add('ball', '#14aea8', 4.1, 0, 0, 0.83, 3.15, 3.15)
  k.add('ball', '!#fefbce', 4.46, 0.49, 0.29, 0.12, 0.33, 0.73, 0.51)
  k.build()
  const flare = glow(tube, 4.48, 0, 0, 4.7, '#58ffed')
  const orbit = group(root)
  ring(orbit, 0, 0, 0, 6.35, 0.025, basic('#ffdb83'), 128)
  const sources = Array.from({ length: 4 }, (_, i) => {
    const note = print(root, 1.68, 2.14, (c, w, h) => {
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      title(c, '0' + (i + 1), 238, 320, red)
      for (let j = 0; j < 6; j++) c.fillRect(100, 430 + j * 83, j === 5 ? 306 : 568, 29)
    })
    return note
  })
  links.source = sources[0]
  return (t, play) => {
    const check = play.mode === 'revise' ? play.signal : 0
    tube.rotation.set(0, -0.62 + 0.33 * check, 0.44 + 0.073 * sin(t * 0.87) - 0.24 * check, 'YXZ')
    flare.material.opacity = 0.32 + check * 0.66
    orbit.rotation.set(0.85, 0.17, -0.49)
    sources.forEach((o, i) => {
      const a = (TAU * i) / 4 + t * 0.19 + 0.36 + check * 1.3
      o.position.set(6.35 * cos(a), 6.35 * sin(a), 0).applyQuaternion(orbit.quaternion)
      o.rotation.set(-0.28, 0.37 * sin(a), 0.27 * cos(a))
    })
    play.pin('search', tube, 0, 0, 1.3)
  }
}

function volumes(root, links) {
  // Two curved page blocks, with a gilt fore-edge and a ribbon bookmark.
  const k = kit(root, 58)
  for (const sign of [-1, 1]) {
    k.box(red, sign * 3.05, -0.8, 0, 6.23, 0.34, 7.8, 0, 0, sign * 0.054)
    // Each leaf follows a continuous arc from the binding to the edge.
    const leaf = print(
      root,
      5.9,
      7.31,
      (c, w, h) => {
        c.fillStyle = paper
        c.fillRect(0, 0, w, h)
        c.strokeStyle = '#bd8749'
        c.lineWidth = 4
        c.strokeRect(34, 32, w - 68, h - 64)
        c.fillStyle = '#966843'
        for (let j = 0; j < 21; j++) {
          const inset = j % 7 === 0 ? 70 : 0
          c.fillRect(88 + inset, 112 + 34 * j, 582 - inset - (j % 7 === 6 ? 243 : 0), 7)
        }
        title(c, sign === 1 ? 'II' : 'I', 45, h - 62, red)
      },
      40,
    )
    links.pages.push(leaf)
    leaf.position.x = sign * 2.95
    leaf.rotation.x = -PI / 2
    const points = leaf.geometry.attributes.position
    const edge = (x) => 0.29 + 0.46 * sin((x * PI) / 5.9)
    for (let i = 0; i < points.count; i++) points.setZ(i, edge(Math.abs(points.getX(i) + sign * 2.95)))
    for (let i = 0; i < 40; i++) {
      const x = ((i + 0.5) * 5.9) / 40,
        h = edge(x) - 0.02
      k.box(cream, sign * x, (h - 0.61) / 2, 0, 0.15, h + 0.61, 7.29)
    }
    for (let i = 0; i < 4; i++) k.box(brass, 3 * sign, -0.51 + i * 0.21, 3.66, 5.8, 0.038, 0.04)
  }
  k.box(teal, -3.9, 0.27, 3.99, 0.75, 0.07, 1.37, 0.57)
  k.add('drum', red, 0, -0.56, 0, 1.28, 7.95, 1.28, PI / 2)
  k.build()
}
function iris(root) {
  const dial = group(root, 0, 2.05, 0)
  for (const r of [2.08, 2.25, 3.36, 3.42]) ring(dial, 0, 0, 0, r, 0.031, basic('#bd6b26'))
  const k = kit(dial, 311)
  for (let i = 0; i < 64; i++) {
    const a = (i * TAU) / 64
    k.box(brass, 3.1 * cos(a), 3.1 * sin(a), 0, i % 4 ? 0.23 : 0.57, 0.05, 0.09, 0, 0, a)
  }
  k.add('ball', paper, 0, 0, 0, 7.9, 3.58, 1.81)
  k.add('ball', teal, 0, 0, 0.63, 3.33, 3.33, 1.65)
  k.add('ball', ink, 0, 0, 1.21, 2, 2, 0.79)
  k.add('ball', '!#ffffff', 0.33, 0.43, 1.59, 0.42)
  k.build()
  for (const sign of [-1, 1]) {
    const pts = Array.from({ length: 25 }, (_, i) =>
      v((i - 12) * 0.39, sign * 2.1 * sin((i * PI) / 24), 0.34),
    )
    wire(dial, pts, 0.107, basic(ink))
  }
  return (t, mouse) => {
    dial.rotation.set(-0.23 + mouse.y * 0.25, 0.18 + 0.36 * mouse.x, 0.07 * sin(t))
    dial.position.y = 1.81 + 0.16 * sin(1.26 * t)
  }
}
function school(root, links) {
  const k = kit(root, 93)
  const { box, add, beam, rand } = k
  for (const sign of [-1, 1]) {
    box('#649b60', sign * 3, 0.78, 0, 5.88, 0.16, 6.87)
    box(cream, sign * 2.6, 2.04, -0.9, 3.2, 2.68, 2.62)
    for (let j = 0; j < 3; j++) {
      box('#cb6641', sign * 2.64, 1.2 + j * 0.93, 0.48, 3.15, 0.21, 0.47)
      for (let i = 0; i < 5; i++) box(ink, sign * (1.45 + i * 0.55), 1.65 + j * 0.87, 0.45, 0.37, 0.51, 0.12)
    }
    for (let i = 0; i < 7; i++)
      tree(k, sign * (4.43 + rand() * 1.02), 0.85, rand() * 5.6 - 3, 0.51 + rand() * 0.99, i % 4 === 1)
    for (const z of [1.6, 3]) lamp(k, sign * 1.79, 0.87, z, 0.81)
    for (let i = 0; i < 8; i++)
      add('bloom', '#227760', sign * (2.31 + rand() * 3), 1, 1.3 + rand() * 1.87, 0.4 + rand() * 0.64)
  }
  box('#ad5237', 0, 2.54, -0.6, 2.55, 3.62, 3.3)
  box(ink, 0, 1.74, 1.08, 1.65, 1.86, 0.25)
  box(cream, 0, 0.91, 2.18, 2.72, 0.1, 2.62)
  for (let i = 0; i < 6; i++) box(cream, -1.12 + i * 0.45, 2.57, 1.28, 0.14, 3.39, 0.28)
  box(cream, 0, 4.36, -0.58, 3.05, 0.28, 4.15)
  box(ink, 0, 3.55, 1.48, 3.8, 0.85, 0.24)
  print(root, 3.66, 0.76, (c, w, h) => {
    c.fillStyle = ink
    c.fillRect(0, 0, w, h)
    title(c, 'IIT  MADRAS', 86, 114, paper)
  }).position.set(0, 3.55, 1.62)
  for (const [y, w, col] of [
    [5.4, 1.25, ink],
    [5.52, 1.39, brass],
  ])
    box(col, 0, y, 0, w, 0.11, w, 0, 0.58)
  add('drum', ink, 0, 5.15, 0, 0.95, 0.46, 0.95)
  beam(red, v(0, 5.65, 0), v(0.83, 5.55, 0.38), 0.06)
  beam(red, v(0.83, 5.55, 0.38), v(0.83, 5.04, 0.38), 0.08)
  k.build()
  // The two-tone Delhi kite returns above the campus.
  const kite = group(root, -3.81, 5.62, -0.44)
  links.kite = kite
  const sail = kit(kite, 321)
  for (const side of [-1, 1]) {
    sail.box(side < 0 ? red : teal, side * 0.37, 0, 0, 0.74, 1.48, 0.05)
    sail.box(cream, side * 0.37, 0, 0.04, 0.74, 0.05, 0.04)
  }
  sail.box(ink, 0, 0, 0.06, 0.04, 1.49, 0.06)
  sail.build()
  wire(
    kite,
    [v(-0.73, -0.73, 0), v(-1.2, -1.12, 0.29), v(-0.71, -1.65, 0.42), v(-1.36, -2.41, 0.2)],
    0.038,
    basic(red),
  )
  return (t) => {
    kite.position.x = -3.81
    kite.position.z = -0.44
    kite.position.y = 5.62 + 0.16 * sin(t * 1.79)
    kite.rotation.set(-0.47, 0.16 * sin(t), 0.54 + 0.15 * cos(1.35 * t))
  }
}
export function folio(root) {
  const machine = group(root),
    scope = group(root),
    book = group(root)
  const page = group(book),
    college = group(book)
  const links = { pages: [] }
  const type = typewriter(machine, links),
    look = telescope(scope, links),
    eye = iris(page)
  volumes(book, links)
  const fly = school(college, links)
  const unfold = transfer(root, links, book)
  const returnHome = returnFlight(root, links.kite, book)
  const stock = Array.from({ length: 2 }, (_, i) => {
    const map = texture(192, 260, (c, w, h) => {
      c.scale(0.25, 0.25)
      w *= 4
      h *= 4
      c.fillStyle = paper
      c.fillRect(0, 0, w, h)
      c.fillStyle = i % 2 ? teal : red
      c.fillRect(0, 0, w, 141)
      for (let j = 0; j < 9; j++) c.fillRect(84, 232 + 79 * j, j % 3 ? 602 : 381, 21)
    })
    return basic('#ffffff', map)
  })
  const slip = new T.PlaneGeometry(1.23, 1.67)
  const leaves = Array.from({ length: 12 }, (_, i) => mesh(root, slip, stock[i % 2]))
  return (s, t, mouse, play) => {
    const p = s.progress
    const change = ease(0.72, 0.78, p)
    const lift = (o, x) => {
      o.visible = Math.abs(x) < 0.999
      if (!o.visible) return
      o.position.set(8 * x, 0.14 * sin(1.27 * t) - 4 * x * x, -9 * x * x)
      o.rotation.set(
        0.36 - 0.13 * mouse.y,
        -0.32 + 0.29 * mouse.x + x * PI,
        0.024 * cos(t * 0.76) - x * 0.36,
        'YXZ',
      )
      o.scale.setScalar(1 - x * x)
    }
    lift(machine, 1 - s.departure - change)
    lift(scope, 1 - change - s.dawn)
    lift(book, 1 - s.dawn)
    if (machine.visible) type(t, play, 1 - s.departure)
    if (scope.visible) look(t, play)
    if (book.visible) {
      book.position.y -= 1.97
      book.rotation.y += 0.17 + s.campus * TAU
      page.visible = s.campus < 1
      page.scale.setScalar(1 - s.campus)
      page.position.y = 0.89 + 2 * s.campus
      eye(t, mouse)
      college.visible = s.campus > 0
      college.scale.y = s.campus
      college.position.y = 0.72 * (1 - s.campus) - 0.04 * s.campus
      fly(t)
    }
    unfold(p)
    returnHome(s, t, play.camera)
    const leafTurn = [s.departure, change, s.dawn, s.campus].find((x) => x > 0 && x < 1) ?? 0
    leaves.forEach((o, i) => {
      o.visible = leafTurn > 0
      if (!o.visible) return
      const a = i * 2.4 + TAU * leafTurn
      const r = (2.9 + (i % 5)) * sin(PI * leafTurn)
      o.position.set(r * sin(a), r * cos(a), -4 + leafTurn * 20 - (i % 4))
      o.rotation.set(0.76 * sin(a), a * 0.46, a)
      o.scale.setScalar((change > 0 && s.dawn < 1 ? 0.8 : 1.54) * sin(PI * leafTurn))
    })
  }
}
