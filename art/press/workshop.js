import { blossoms } from './bloom.js'
import { drawPass } from './pass.js'
import { makeFlight } from './flight.js'
import { layer, part, rigParts } from './assembly.js'
import { makeTransport, smooth, assemblyProgress } from './transfer.js'
import * as T from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { jobs, workHistory } from './copy.js'
const pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, min, max } = Math
const orange = '#ff4d09',
  black = '#18191a',
  pale = '#f1efe6',
  steel = '#c9caca',
  lime = '#d0fc63'
const clamp = (x) => min(1, max(0, x))
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const cache = new Map()
function mat(color) {
  if (typeof color !== 'string') return color
  if (!cache.has(color))
    cache.set(
      color,
      new T.MeshStandardMaterial({
        color,
        metalness: color === steel ? 0.88 : 0.08,
        roughness: color === steel ? 0.21 : 0.36,
      }),
    )
  return cache.get(color)
}
function put(p, o, x = 0, y = 0, z = 0) {
  p.add(o)
  o.position.set(x, y, z)
  return o
}
function group(p, ...xyz) {
  return put(p, new T.Group(), ...xyz)
}
function mesh(p, geo, m, ...xyz) {
  const o = put(p, new T.Mesh(geo, mat(m)), ...xyz)
  o.castShadow = o.receiveShadow = true
  return o
}
function box(p, col, w, h, d, x = 0, y = 0, z = 0, b = 0.055) {
  return mesh(p, b ? new RoundedBoxGeometry(w, h, d, 3, b) : new T.BoxGeometry(w, h, d), col, x, y, z)
}
function drum(p, col, r, h, x, y, z, axis = 'y', n = 52) {
  const o = mesh(p, new T.CylinderGeometry(r, r, h, n), col, x, y, z)
  if (axis === 'x') o.rotation.z = pi / 2
  if (axis === 'z') o.rotation.x = pi / 2
  return o
}
function cord(p, pts, r = 0.052, col = orange) {
  const curve = new T.CatmullRomCurve3(pts.map((pt) => new T.Vector3(...pt)))
  return mesh(p, new T.TubeGeometry(curve, Math.max(50, pts.length * 2), r, 12), col)
}
function surface(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 8
  const m = new T.MeshStandardMaterial({
    map: tex,
    transparent: true,
    side: T.DoubleSide,
    roughness: 0.66,
    alphaTest: 0.05,
  })
  m.redraw = (fn = draw) => {
    ctx.save()
    ctx.clearRect(0, 0, w, h)
    fn(ctx, w, h)
    ctx.restore()
    tex.needsUpdate = true
  }
  m.redraw()
  return m
}
function print(c, s, x, y, size, col = black, font = 'Arial', align = 'left', weight = 700) {
  c.fillStyle = col
  c.font = weight + ' ' + size + 'px ' + font
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(s, x, y)
}
function rect(c, col, x, y, w, h) {
  c.fillStyle = col
  c.fillRect(x, y, w, h)
}
function bar(c, x, y, w, h) {
  for (let i = 0; i < 135; i++)
    if (sin(i * 1.5678 + i * i) > -0.19) rect(c, black, x + (w * i) / 135, y, w / 135 + 0.4, h)
}
function logo(c, x, y, k, col = black) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  c.lineWidth = 8
  c.strokeStyle = col
  c.beginPath()
  c.moveTo(5, 39)
  c.lineTo(5, 13)
  c.lineTo(30, 37)
  c.lineTo(55, 13)
  c.lineTo(55, 39)
  c.stroke()
  c.fillStyle = orange
  c.beginPath()
  c.arc(30, 8, 6, 0, tau)
  c.fill()
  c.restore()
}
function face(p, m, w, h, x, y, z, top = false) {
  const o = mesh(p, new T.PlaneGeometry(w, h), m, x, y, z)
  if (top) o.rotation.x = -pi / 2
  o.castShadow = false
  return o
}
function text(p, s, w, h, x, y, z, col = black, top = false) {
  const width = 512,
    height = Math.max(48, Math.round((512 * h) / w))
  return face(
    p,
    surface(width, height, (c, W, H) =>
      print(c, s, W / 2, H / 2, Math.min(H * 0.84, (W / s.length) * 1.51), col, 'Arial', 'center'),
    ),
    w,
    h,
    x,
    y,
    z,
    top,
  )
}
function fastener(p, x, y, z, top = false) {
  const g = group(p, x, y, z)
  part(g, 0.8 + 0.17 * (0.5 + 0.5 * sin(x * 9 + y * 4)), Math.sign(x) * 0.66, Math.sign(y) * 0.64, 1.58, 3)
  if (top) g.rotation.x = -pi / 2
  drum(g, steel, 0.065, 0.036, 0, 0, 0, 'z', 24)
  for (let a of [0, pi / 2]) box(g, black, 0.082, 0.013, 0.006, 0, 0, 0.02, 0).rotation.z = a + sin(x * 3 + y)
}
function glow(p, x, y, z, col = lime) {
  drum(p, black, 0.068, 0.051, x, y, z, 'z')
  const o = mesh(
    p,
    new T.SphereGeometry(0.046, 16, 10),
    new T.MeshBasicMaterial({ color: col }),
    x,
    y,
    z + 0.03,
  )
  return o
}
function segment(p, col, x, y, z, w, h, front = false) {
  const g = group(p, x, y, z)
  box(g, black, w + 0.055, h + 0.06, 0.12, 0, 0, 0, 0.04)
  box(g, col, w, h, 0.15, 0, 0, 0.053, 0.051)
  return g
}
function paperStock(p, w, h, material, x, y, z) {
  const g = group(p, x, y, z)
  box(g, '#e5e2d9', w, h, 0.043, 0, 0, 0, 0.018)
  face(g, material, w, h, 0, 0, 0.028)
  return g
}
function strip(p, w, len, x, y, z, ink) {
  const geo = new T.PlaneGeometry(w, len, 48, 90)
  const sheet = mesh(p, geo, ink, x, y, z),
    a = geo.attributes.position,
    uv = geo.attributes.uv
  sheet.frustumCulled = false
  const bend = (extension, curl, time = 0, reveal = 1) => {
    for (let i = 0; i < a.count; i++) {
      const v = max(0, uv.getY(i) - (1 - reveal)),
        u = uv.getX(i) - 0.5,
        d = v * len * extension
      const edge = v > 0 && uv.getY(i) > 0.999 ? (i % 3 === 0 ? 0.024 : 0) : 0
      a.setXYZ(
        i,
        u * w,
        d - 0.055 * d * d + edge + 0.049 * sin(u * 4 + time) * v ** 3,
        -curl * d * d + 0.075 * sin(d * 3 + time) * v + 0.072 * u * u * d,
      )
    }
    a.needsUpdate = true
    geo.computeVertexNormals()
  }
  bend(1, 0.12)
  return { sheet, bend }
}
function ticket(c, W, H, extra = false) {
  rect(c, '#fffef8', 0, 0, W, H)
  logo(c, 50, 42, 1.61)
  print(c, 'MM–01    /    DELHI', 706, 86, 30, black, 'monospace', 'right')
  rect(c, black, 48, 150, 664, 5)
  print(c, extra ? 'MUNAWWAR' : 'PAPER', 43, 239, 104)
  print(c, extra ? 'MALOOK' : 'FLIGHT', 43, 345, 107)
  rect(c, orange, 53, 428, 26, 26)
  print(
    c,
    extra ? 'MUNAWWAR9022@GMAIL.COM' : '05 PROJECTS / 03 JOBS / 02 PUBS',
    105,
    444,
    29,
    black,
    'monospace',
  )
  bar(c, 53, 518, 653, 97)
}
function printer(p, model) {
  p.add(model)
  model.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true
  })
  const keys = ['01', '02', '03', '◀', '●', '▶']
  keys.forEach((s, i) =>
    text(model.getObjectByName('Key' + i), s, 0.263, 0.205, 0, 0.146, 0, i < 3 ? black : pale, true),
  )
  const key = model.getObjectByName('PrintKey')
  text(key, 'PRINT  ↵', 0.94, 0.274, 0, 0.193, 0, '#fffefa', true)
  const feed = model.getObjectByName('Feed')
  for (let j = -3; j <= 3; j++) box(feed, '#444444', 0.404, 0.015, 0.032, 0, 0.153, j * 0.09, 0.007)
  const roll = group(p, 0, 0.57, -0.419)
  drum(roll, steel, 0.205, 3.41, 0, 0, 0, 'x')
  const roller = drum(p, black, 0.185, 3.39, 0, 0.535, -0.975, 'x')
  for (let x of [-1.46, -1.35, 1.35, 1.46]) drum(roll, black, 0.212, 0.086, x, 0, 0, 'x')
  for (let i = 0; i < 4; i++) for (let j of [-1, 1]) fastener(p, j * 2.033, 0.254, 1.34 - 0.87 * i, true)
  const ink = surface(760, 680, ticket)
  const sheet = strip(p, 2.58, 2.28, 0, 0.44, -0.699, ink)
  p.userData.paper = sheet.sheet
  const display = surface(808, 190, () => {})
  const screen = face(p, display, 2.252, 0.497, -0.684, -0.571, 1.663)
  screen.material = new T.MeshBasicMaterial({ map: display.map })
  for (let j = 0; j < 3; j++) glow(p, 0.85 + j * 0.236, -0.394, 1.584, [pale, lime, black][j])
  text(p, 'MM  /  01', 1.014, 0.226, 1.263, -0.764, 1.59, black)
  fastener(p, 1.894, -0.583, 1.59)
  fastener(p, -2.011, -0.583, 1.59)
  drum(p, steel, 0.211, 0.24, 2.321, -0.55, -0.906, 'x')
  drum(p, black, 0.158, 0.278, 2.49, -0.55, -0.906, 'x')
  for (let j = 0; j < 5; j++) drum(p, black, 0.142 - 0.012 * j, 0.047, 2.641 + 0.067 * j, -0.55, -0.906, 'x')
  // Keep the plug attached to the same point while the body moves.
  p.userData.plug = group(p, 2.876, -0.55, -0.906)
  const components = []
  for (const part of model.children) {
    const name = part.name
    let delta = 0,
      spread = 0,
      turn = 0
    if (/^(Base|Foot|Joint)/.test(name)) delta = -1.02
    if (/^(Lid|Well|Tray|Seal)/.test(name)) delta = 0.81
    if (/^(Bed|Guide|Bearing|Slot)/.test(name)) delta = 1.53
    if (/^(Feed|PrintKey|Key)/.test(name)) {
      delta = 1.86 + Math.sin(3 * part.position.x) * 0.45
      spread = 1.24
      turn = 0.82
    }
    if (delta) components.push({ part, origin: part.position.clone(), delta, spread, turn })
  }
  const bolts = p.children.filter((o) => o.isGroup && Math.abs(o.position.y - 0.254) < 0.001)
  let last = -1,
    printed = 0
  return (t, state, q, hit, value, visits, arrival) => {
    const reveal = smooth(0.926, 1, arrival)
    if (printed !== state) {
      ink.redraw((c, w, h) => ticket(c, w, h, state % 2))
      printed = state
    }
    for (const { part, origin, delta, spread, turn } of components) {
      part.position.copy(origin)
      part.position.y += delta * q
      part.position.x += origin.x * spread * q
      part.position.z += origin.z * spread * q
      part.rotation.x = q * turn * origin.x
      part.rotation.z = q * turn
    }
    bolts.forEach((o, i) => {
      o.position.y = 0.254 + q * (1.45 + 0.95 * sin(i))
      o.rotation.z = q * 9
    })
    key.position.y -= 0.104 * sin(hit * pi)
    roll.rotation.x = q * 20 + hit * 4 + reveal * 12
    roll.position.y = 0.57 + 2.33 * q
    roller.position.y = 0.535 + 2.94 * q
    sheet.sheet.position.y = 0.44 + 2.22 * q
    sheet.bend(
      0.96 + 0.025 * sin(t * 1.4) - 0.82 * Math.sin(hit * pi) + 0.27 * sin(q * pi),
      0.128 + 0.12 * q,
      t * 0.8,
      reveal,
    )
    const frame = Math.floor(t * 13)
    if (frame !== last) {
      last = frame
      display.redraw((c, w, h) => {
        rect(c, '#111514', 0, 0, w, h)
        for (let i = 0; i < 26; i++) {
          const a = (0.34 + Math.abs(sin(i * 0.34 + t * 2.4) * cos(i * 0.13 - t * 2.5))) * 89
          rect(c, i < 20 ? lime : '#ff7141', 31 + i * 17, 95 - a / 2, 10, a)
        }
        print(
          c,
          q > 0.018 || reveal < 1 ? 'FEED' : state % 2 ? 'DONE' : 'READY',
          761,
          99,
          76,
          pale,
          'monospace',
          'right',
        )
      })
    }
  }
}
function meter(p) {
  const base = group(p),
    g = group(p)
  layer(box(base, black, 3.65, 3.86, 0.87, 0, 0, -0.38, 0.26), 0, -2.12)
  layer(box(base, orange, 3.77, 3.82, 0.67, 0, 0, 0.036, 0.24), 0.12, -0.83)
  layer(box(g, pale, 3.61, 3.63, 0.455, 0, 0.01, 0.483, 0.18), 0.24, 0.46)
  for (let x of [-1.563, 1.563]) for (let y of [-1.564, 1.58]) fastener(g, x, y, 0.718)
  const m = surface(900, 457, (c, w, h) => {
    rect(c, '#fffdf3', 0, 0, w, h)
    print(c, 'kVAh', 450, 259, 48, black, 'Arial', 'center')
    for (let j = 0; j <= 40; j++) {
      c.save()
      c.translate(450, 405)
      c.rotate((j / 40 - 0.5) * 2.25)
      rect(c, j > 32 ? orange : black, -3, -350, 6, j % 5 ? 22 : 45)
      c.restore()
    }
    print(c, '0', 91, 309, 35)
    print(c, '500', 757, 309, 35)
  })
  const gauge = part(group(g), 0.36, 0.72, 1.05, 0.83)
  box(gauge, black, 3.11, 1.639, 0.182, 0, 0.742, 0.759, 0.092)
  face(gauge, m, 2.92, 1.479, 0, 0.737, 0.854)
  const needle = group(g, 0, 0.16, 0.889)
  part(needle, 0.51, 1.44, 1.33, 1.27)
  box(needle, orange, 0.045, 0.99, 0.029, 0, 0.486, 0.0, 0.013)
  part(drum(g, black, 0.151, 0.095, 0, 0.16, 0.918, 'z'), 0.63, 1.49, 0.63, 1.52)
  const dial = group(g, 0.849, -0.928, 0.929)
  part(dial, 0.72, 1.58, -0.77, 1.37, 1.7)
  drum(dial, steel, 0.592, 0.31, 0, 0, 0, 'z')
  drum(dial, black, 0.538, 0.454, 0, 0, 0.068, 'z')
  for (let i = 0; i < 40; i++)
    box(
      dial,
      '#303135',
      0.042,
      0.082,
      0.412,
      0.535 * sin((tau * i) / 40),
      0.535 * cos((tau * i) / 40),
      0.061,
      0.01,
    ).rotation.z = (-tau * i) / 40
  drum(dial, orange, 0.451, 0.133, 0, 0, 0.292, 'z')
  box(dial, pale, 0.047, 0.224, 0.024, 0, 0.302, 0.364)
  const count = surface(512, 164, () => {})
  const counter = part(group(g), 0.42, -0.34, -1.19, 1.91)
  box(counter, black, 1.61, 0.591, 0.144, -0.719, -0.879, 0.757)
  face(counter, count, 1.49, 0.477, -0.719, -0.879, 0.832)
  text(counter, 'URJA  /  METER  01', 1.42, 0.232, -0.72, -1.37, 0.728)
  let prior
  return (t, state, q, hit, value) => {
    g.position.z = 0
    g.rotation.z = 0
    dial.position.z = 0.929
    needle.position.z = 0.889
    const r = (value / 500) * (1 - q)
    dial.rotation.z = 1.84 - 3.79 * r - q * 3
    needle.rotation.z = (0.5 - r) * 2.25 + 0.012 * sin(t * 5) + 0.07 * sin(hit * tau)
    value = Math.round(value * (1 - q))
    if (value !== prior) {
      prior = value
      count.redraw((c, w, h) => {
        rect(c, black, 0, 0, w, h)
        print(c, String(value).padStart(5, '0'), 255, 90, 139, lime, 'monospace', 'center')
      })
    }
  }
}
function claims(p) {
  const stubs = []
  for (let i = 0; i < 2; i++) {
    const g = group(p)
    part(
      box(g, i ? orange : black, 2.46, 3.58, 0.26, 0, 0, 0, 0.114),
      0.12 * i,
      (i ? 1 : -1) * 1.35,
      0.47,
      -1,
    )
    const paper = surface(480, 730, (c, w, h) => {
      rect(c, '#fffef6', 0, 0, w, h)
      print(c, 'CLAIM   /   0' + (i + 1), 32, 108, 30, black, 'monospace')
      print(c, i ? '99214' : '99213', 28, 181, 71)
      rect(c, black, 34, 236, 410, 3)
      for (let j = 0; j < 4; j++) {
        rect(c, '#bdbbb0', 35, 276 + j * 33, 200 + 59 * sin(7 * j), 10)
        rect(c, black, 340, 276 + j * 33, 98, 10)
      }
      rect(c, i ? orange : '#d4f986', 32, 431, 415, 118)
      print(c, i ? '−$24.80' : '+$7.00', 54, 497, 82)
      print(c, i ? 'SHORTFALL' : 'EXCESS', 34, 591, 33, black, 'monospace')
      bar(c, 34, 638, 409, 53)
    })
    part(face(g, paper, 2.182, 3.225, 0, -0.009, 0.133), 0.29 + 0.13 * i, (i ? 1 : -1) * 0.52, -0.18, 0.33)
    part(
      box(g, steel, 1.269, 0.405, 0.126, 0, 1.531, 0.205),
      0.49 + 0.08 * i,
      (i ? 1 : -1) * 1.04,
      0.83,
      0.61,
    )
    part(drum(g, steel, 0.081, 1.354, 0, 1.702, 0.285, 'x'), 0.66 + 0.11 * i, (i ? 1 : -1) * 1.38, 1.26, 1)
    for (let x of [-0.51, 0.51]) fastener(g, x, 1.535, 0.275)
    stubs.push(g)
  }
  return (t, state, q, hit, v) => {
    stubs.forEach((g, i) => {
      const k = i ? 1 : -1
      g.position.set(k * (0.384 + 1.004 * v + 1.21 * q), k * (-0.09 + 0.06 * sin(t)), k * (0.284 + 0.054 * q))
      g.rotation.set(-0.081 * k, 0.109 * k, k * (-0.192 + 0.16 * v) + q * k * 0.9)
    })
  }
}
function binder(p) {
  let active = -1,
    repaint
  const sheets = []
  for (let j = 0; j < 5; j++) {
    const paint = (c, w, h) => {
      rect(c, j === 4 ? '#ffe9d2' : '#fffef9', 0, 0, w, h)
      rect(c, j === 0 ? orange : black, 40, 44, 54, 51)
      print(c, 'SOURCE   /  0' + (j + 1), 606, 69, 29, black, 'monospace', 'right')
      rect(c, black, 41, 124, 560, 4)
      print(c, ['SEARCH', 'REPORT', 'INDEX', 'TABLE', 'INPUT'][j], 40, 205, 77)
      for (let k = 0; k < 13; k++) {
        let y = 289 + 31 * k
        if (j === 0 && k % 3 === 0) {
          rect(c, k / 3 === active ? orange : '#dfe2d9', 35, y - 9, 562, 35)
          print(
            c,
            [
              '01   /   UrjaLens',
              '02   /   Claimline',
              '03   /   Document Q&A',
              '04   /   Therapy Notes',
              '05   /   Civic RTI',
            ][k / 3],
            52,
            y + 9,
            25,
            black,
            'monospace',
          )
        } else for (let i = 0; i < 7; i++) rect(c, '#474746', 46 + i * 79, y, 44 + 20 * cos(i + k * 723), 9)
      }
      bar(c, 46, 720, 165, 27)
    }
    const m = surface(650, 788, paint)
    if (!j) repaint = () => m.redraw()
    const sheet = paperStock(p, 2.98, 3.783, m, 0, 0, 0)
    box(sheet, j === 0 ? orange : black, 0.41, 0.52, 0.044, 1.545, 1.39 - 0.62 * j, -0.023)
    layer(sheet, 0.18 + (4 - j) * 0.126, 2.36 - 1.105 * j)
    sheets.push(sheet)
  }
  const ring = box(p, orange, 3.29, 4.11, 0.237, 0, 0, -0.52, 0.086)
  layer(ring, 0, -3.24)
  const scan = part(group(p), 0.93, 1.39, 1.83, 2.91)
  box(scan, black, 3.514, 0.138, 0.191, 0, 0, 0)
  box(scan, orange, 3.285, 0.045, 0.038, 0, 0.015, 0.104)
  return (t, state, q, hit, v) => {
    if (active !== state % 5) {
      active = state % 5
      repaint()
    }
    ring.rotation.y = q * 0.55
    sheets.forEach((s, i) => {
      s.position.set(
        i * 0.268 - 0.557 + q * i * 0.21,
        0.088 * sin(t * 0.79 + i * 0.86) + 0.076 * i,
        0.53 - i * 0.211 - i * q * 0.36,
      )
      s.rotation.z = 0.118 - i * 0.092 - q * 0.403 * i
    })
    scan.position.set(-0.58 + 0.053 * v, 0.095 * sin(t * 0.79) + 0.256 - 0.443 * v, 0.67 + q)
    scan.rotation.z = 0.118
  }
}
function tapeDeck(p) {
  const g = group(p),
    spools = []
  layer(box(p, black, 4.83, 3.44, 0.841, 0, 0, -0.28, 0.27), 0.0, -2.49)
  layer(box(p, pale, 4.812, 3.39, 0.544, 0, 0, 0.111, 0.248), 0.087, -1.2)
  layer(box(g, black, 4.34, 2.101, 0.279, 0, 0.399, 0.457, 0.125), 0.174, 0.09)
  layer(box(g, orange, 4.098, 1.882, 0.187, 0, 0.393, 0.61, 0.105), 0.261, 1.38)
  layer(box(g, black, 3.439, 1.404, 0.093, 0, 0.391, 0.73, 0.473), 0.348, 2.67)
  for (const x of [-1.012, 1.012]) {
    const reel = group(g, x, 0.393, 0.799)
    part(reel, x < 0 ? 0.52 : 0.61, x * 1.12, 1.71, 2.46, 1.87)
    spools.push(reel)
    drum(reel, steel, 0.622, 0.088, 0, 0, 0, 'z')
    drum(reel, pale, 0.556, 0.096, 0, 0, 0.015, 'z')
    drum(reel, black, 0.219, 0.129, 0, 0, 0.05, 'z')
    for (let j = 0; j < 6; j++)
      drum(reel, black, 0.096, 0.044, 0.379 * sin((j * pi) / 3), 0.379 * cos((j * pi) / 3), 0.064, 'z', 18)
  }
  const bars = []
  const display = part(group(g), 0.67, -0.29, 1.94, 2.37)
  for (let j = -7; j <= 7; j++) bars.push(box(display, lime, 0.028, 0.46, 0.038, 0.047 * j, 0.4, 0.84, 0.01))
  const buttons = []
  for (let j = 0; j < 6; j++) {
    const b = segment(p, j === 1 ? orange : black, -1.751 + 0.573 * j, -1.022, 0.456, 0.496, 0.46)
    text(b, ['◀', '▶', 'Ⅱ', '■', '▶▶', '●'][j], 0.315, 0.208, 0, 0, 0.135, pale)
    part(b, 0.47 + j * 0.081, (j - 2.5) * 0.39, -1.43, 1.03)
    buttons.push(b)
  }
  for (let j = 0; j < 6; j++)
    part(
      box(p, black, 0.041, 0.65, 0.034, 1.551 + j * 0.091, -1.018, 0.39, 0.012),
      0.61 + j * 0.044,
      0.42 + j * 0.11,
      -0.63,
      0.74,
    )
  for (const x of [-2.158, 2.158]) for (const y of [-1.392, 1.408]) fastener(p, x, y, 0.386)
  let time = 0,
    last = 0
  return (t, state, q, hit, v) => {
    time += min(0.05, t - last) * v
    last = t
    spools.forEach((s) => (s.rotation.z = -time * 2.79 - q * 6))
    g.position.y = 1.15 * q
    g.position.z = 1.75 * q
    g.rotation.x = -0.43 * q
    bars.forEach(
      (b, j) => (b.scale.y = 0.15 + (0.26 + v) * Math.abs(sin(j * 78.98 + t * 7) * cos(t * 5 + j * 0.16))),
    )
    buttons.forEach((b, j) => {
      b.position.z = 0.468 - (state % 2 ? j === 1 : j === 2) * 0.068 + q * (j * 0.157 + 0.2)
    })
  }
}
function stamp(p) {
  const pad = group(p)
  pad.rotation.x = -0.48
  part(box(pad, black, 4.15, 2.73, 0.25, 0, -0.755, -0.268, 0.113), 0, -0.91, -0.74, -1)
  const form = surface(900, 563, () => {})
  part(face(pad, form, 3.926, 2.472, 0, -0.755, -0.14), 0.11, 0.57, -0.32, 0.2)
  const seal = group(p)
  part(box(seal, black, 2.26, 0.238, 1.01, 0, -0.046, 0, 0.071), 0.21, -1.49, -0.33, 0.2)
  part(box(seal, steel, 2.32, 0.17, 1.08, 0, 0.066, 0), 0.33, -0.8, 0.03, 0.39)
  const band = part(group(seal), 0.45, -0.17, 0.32, 0.55)
  box(band, orange, 2.21, 0.233, 1.014, 0, 0.251, 0, 0.088)
  text(band, 'PUBLIC RECORDS', 1.75, 0.175, 0, 0.251, 0.514, pale)
  part(drum(seal, steel, 0.33, 0.244, 0, 0.445, 0), 0.54, 0.38, 0.64, 0.83)
  part(drum(seal, black, 0.24, 0.712, 0, 0.872, 0), 0.64, 0.94, 0.76, 1)
  const grip = mesh(seal, new T.SphereGeometry(0.65, 48, 24), orange, 0, 1.435, 0)
  part(grip, 0.72, 1.48, 0.94, 1.23)
  grip.scale.y = 0.83
  let prior = -1
  return (t, state, q, hit) => {
    const down = max(sin(pi * hit), sin(pi * smooth(0.04, 0.52, q))),
      stamped = q <= 0.28 && hit >= 0.49,
      n = state * 2 + Number(stamped)
    seal.position.set(0.29 + 0.74 * down, 0.855 - 1.96 * down + 0.054 * sin(1.4 * t), 0.276 + 0.144 * down)
    seal.rotation.z = -0.13 + 0.13 * down
    seal.rotation.x = down * 1.09
    if (prior !== n) {
      prior = n
      form.redraw((c, w, h) => {
        rect(c, '#fffdf3', 0, 0, w, h)
        logo(c, 57, 49, 1.39)
        print(c, 'RIGHT TO INFORMATION', 831, 83, 36, black, 'monospace', 'right')
        rect(c, black, 53, 143, 794, 4)
        print(c, state % 2 ? 'WATER SUPPLY' : 'STREETLIGHT', 47, 218, 67)
        for (let j = 0; j < 5; j++) rect(c, '#9a9a92', 51, 297 + j * 40, 445 + 95 * sin(j * 4.67), 10)
        if (!stamped) return
        c.translate(690, 391)
        c.rotate(-0.173)
        c.strokeStyle = orange
        c.lineWidth = 12
        c.strokeRect(-137, -64, 274, 128)
        print(c, 'DRAFT', 0, 9, 71, orange, 'Arial', 'center')
      })
    }
  }
}
function archive(p) {
  // Steel card file with a raised indexing rail.
  part(box(p, orange, 4.77, 3.48, 0.28, 0, 0, -1.47, 0.13), 0, -0.94, 0.84, -1)
  part(box(p, black, 4.6, 3.28, 0.16, 0, 0, -1.28, 0.07), 0.14, -0.51, 0.38, -0.51)
  for (const x of [-2.21, 2.21]) {
    part(box(p, steel, 0.154, 3.08, 0.21, x, 0, -1.13), 0.22 + 0.035 * x, 0.44 * x, 0.51, -0.41)
  }
  const lip = part(group(p), 0.91, 0.21, -1.15, 1.4)
  box(lip, orange, 4.68, 0.42, 0.18, 0, -1.61, 1.27, 0.066)
  text(lip, 'PERSONNEL   /   01 — 03', 2.13, 0.215, 0, -1.61, 1.37, pale)
  for (const x of [-2.03, 2.03]) fastener(p, x, -1.61, 1.38)
  const rows = jobs.map(([name, role, date], i) => {
    const m = surface(830, 483, (c, w, h) => {
      rect(c, i === 0 ? '#fffdf4' : i === 1 ? '#ff6326' : '#bdc7d0', 0, 0, w, h)
      logo(c, 46, 44, 1.22)
      print(c, 'STAFF   /   0' + (i + 1), 775, 74, 35, black, 'monospace', 'right')
      rect(c, black, 45, 146, 736, 4)
      print(c, name, 43, 207, name.length > 14 ? 70 : 75)
      print(c, role, 46, 276, 32, black, 'monospace')
      const workflow = workHistory[i].steps.join('  →  ').toUpperCase()
      print(c, workflow, 46, 332, 30, black, 'monospace')
      print(c, date, 46, 411, 31, black, 'monospace')
      bar(c, 560, 368, 218, 74)
    })
    return part(
      paperStock(p, 4.243, 2.492, m, 0, 0, 0),
      0.32 + (2 - i) * 0.19,
      (1 - i) * 1.32,
      1.45 - i * 0.71,
      1 - i,
    )
  })
  return (t, state, q, hit, v) => {
    // Lift the two exchanging cards apart as they pass at the same depth.
    const spread = sin(pi * v) ** 2
    rows.forEach((s, i) => {
      const a = tau * ((i - v) / 3)
      s.position.set(
        (0.41 + 0.42 * spread) * sin(a),
        (0.47 + 1.05 * spread) * sin(a) + q * i * 0.41,
        1.021 * cos(a) + 0.12 * sin(a) - i * q,
      )
      s.rotation.set(0, 0, 0.22 * sin(a) * (1 - spread) + 0.02 * cos(t + i) + 0.15 * q * i)
    })
  }
}
function reader(p) {
  layer(box(p, black, 4.51, 3.59, 1.28, 0, 0, -0.42, 0.28), 0, -2.63)
  layer(box(p, orange, 4.58, 3.58, 0.47, 0, 0, 0.22, 0.21), 0.09, -1.36)
  layer(box(p, pale, 4.48, 3.48, 0.43, 0, 0, 0.52, 0.18), 0.18, -0.09)
  layer(box(p, black, 3.91, 2.24, 0.25, 0, 0.38, 0.73, 0.136), 0.25, 1.18)
  layer(box(p, '#494946', 3.67, 2.03, 0.14, 0, 0.38, 0.859, 0.092), 0.36, 2.45)
  let active = -1
  const screen = surface(1104, 590, () => {})
  const slide = layer(face(p, screen, 3.49, 1.86, 0, 0.38, 0.936), 0.55, 3.72)
  const rail = part(group(p), 0.43, -0.76, 1.31, 0.4)
  box(rail, black, 2.96, 0.15, 0.52, 0, 1.81, 0)
  drum(rail, steel, 0.1, 2.73, 0, 1.91, 0.04, 'x')
  for (const x of [-1.52, 1.52])
    part(box(p, black, 0.48, 0.19, 0.84, x, -1.79, 0), x < 0 ? 0.13 : 0.2, x * 0.6, -0.93, -0.48)
  for (const x of [-2.02, 2.02]) for (const y of [-1.45, 1.45]) fastener(p, x, y, 0.752)
  const dial = part(group(p, 1.4, -0.99, 0.85), 0.77, 1.12, -0.88, 1.15)
  drum(dial, steel, 0.435, 0.32, 0, 0, 0, 'z')
  drum(dial, black, 0.358, 0.39, 0, 0, 0.046, 'z')
  box(dial, pale, 0.038, 0.185, 0.041, 0, 0.211, 0.248)
  const keys = []
  for (let i = 0; i < 2; i++) {
    const key = part(
      segment(p, i ? black : orange, -1.49 + 0.65 * i, -0.99, 0.798, 0.55, 0.51),
      0.69 + i * 0.12,
      -0.87 + 0.54 * i,
      -1.31,
      0.81,
    )
    text(key, '0' + (i + 1), 0.35, 0.22, 0, 0, 0.135, pale)
    keys.push(key)
  }
  const badge = part(group(p), 0.62, 0.53, -1.05, 0.67)
  text(badge, 'READER   /   MM', 1.17, 0.17, 0.173, -0.98, 0.744)
  for (let j = 0; j < 8; j++) box(badge, black, 0.08, 0.029, 0.012, -0.32 + j * 0.14, -1.171, 0.744, 0.004)
  return (t, state, q, hit, v) => {
    dial.rotation.z = 0.78 - 1.58 * v
    keys.forEach((k, i) => (k.position.z = 0.808 - 0.054 * (i ? v : 1 - v)))
    const next = Math.round(v)
    slide.scale.y = 1 - 0.92 * Math.sin(pi * v) ** 2
    if (next === active) return
    active = next
    screen.redraw((c, w, h) => {
      rect(c, '#161a16', 0, 0, w, h)
      print(c, next ? '02   /   CRC PRESS' : '01   /   IEEE', 50, 69, 38, lime, 'monospace')
      print(c, next ? 'CHAPTER' : 'BEST PAPER  ✳', w - 46, 69, 38, lime, 'monospace', 'right')
      rect(c, lime, 48, 120, w - 96, 3)
      if (!next) {
        print(c, '25', 40, 300, 304, lime)
        print(c, 'STUDIES', 56, 483, 65, pale, 'monospace')
        for (let row = 0; row < 5; row++)
          for (let j = 0; j < 5; j++) {
            rect(c, lime, 580 + 94 * j, 174 + 74 * row, 74, 54)
            rect(c, '#333930', 592 + 94 * j, 188 + 74 * row, 42, 5)
            rect(c, '#333930', 592 + 94 * j, 205 + 74 * row, 28, 5)
          }
      } else {
        print(c, 'EYE', 55, 285, 123, lime)
        print(c, 'GAZE', 56, 412, 99, pale, 'monospace')
        c.strokeStyle = lime
        c.lineWidth = 9
        c.beginPath()
        c.moveTo(438, 339)
        c.quadraticCurveTo(742, 19, 1040, 339)
        c.quadraticCurveTo(742, 658, 438, 339)
        c.stroke()
        for (const r of [94, 43]) {
          c.beginPath()
          c.arc(747, 335, r, 0, tau)
          c.stroke()
        }
        rect(c, lime, 784, 266, 34, 34)
      }
      for (let j = 0; j < h; j += 7) rect(c, '#10141036', 0, j, w, 2)
    })
  }
}

function finale(p) {
  const g = group(p)
  let inks = [0, 1].map((j) => surface(700, 985, () => {})),
    key = ''
  const page = part(group(g), 0, -0.75, -0.23, -0.42)
  box(page, '#fffcf3', 3.11, 4.369, 0.048, 0, 0, 0, 0.023)
  face(page, inks[0], 3.11, 4.369, 0, 0, 0.026)
  face(page, inks[1], 3.11, 4.369, 0, 0, -0.026).rotation.y = pi
  const clip = group(g, 0.88, 1.954, 0.027)
  part(box(clip, orange, 0.64, 0.374, 0.171, 0, 0, 0), 0.46, 0.88, 0.13, 0.58)
  for (let z of [-0.15, 0.15])
    part(
      cord(
        clip,
        [
          [-0.252, 0.06, z],
          [-0.103, 0.346, z],
          [-0.141, 0.58, z],
          [0, 0.65, z],
          [0.141, 0.58, z],
          [0.103, 0.346, z],
          [0.252, 0.06, z],
        ],
        0.023,
        steel,
      ),
      z < 0 ? 0.62 : 0.89,
      z * 5,
      0.59,
      z * 8,
    )
  return (t, state, q, hit, v, visited) => {
    // The last roller unrolls the visit log at full width.
    g.scale.y = 1 - 0.93 * q
    g.position.y = q * 1.01
    g.rotation.y = pi * v + 0.104 * sin(0.72 * t) + q * 0.61
    const k = visited.join('')
    if (k === key) return
    key = k
    inks.forEach((ink, j) => ink.redraw((c) => drawPass(c, j, visited)))
  }
}
// One renderer, with a local camera and independent mechanical assemblies for each page section.
export async function workshop(canvas, stations) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const env = new RoomEnvironment(),
    gen = new T.PMREMGenerator(renderer),
    map = gen.fromScene(env, 0.026).texture
  gen.dispose()
  env.dispose()
  const model = (await new GLTFLoader().loadAsync('_PRESS_GLB_')).scene
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const flight = makeFlight(renderer)
  const flowers = blossoms(renderer)
  const transport = makeTransport(renderer, { box, drum, group, metal: steel, ink: black, orange }, map)
  const specs = [
    [6.27, 0.45, -0.56, -0.012, -0.392],
    [5.94, 0.28, 0.48, -0.107, 0],
    [6.53, 0.235, -0.368, -0.05, 0],
    [5.93, 0.28, 0.49, 0.048, 0],
    [6.31, 0.318, -0.488, -0.119, 0],
    [6.21, 0.466, 0.426, 0.037, 0.031],
    [6.02, 0.215, -0.4, -0.07, 0],
    [6.39, 0.295, 0.43, -0.077, 0],
    [6.06, 0.19, -0.322, 0.114, 0],
  ]
  const makers = [printer, meter, claims, binder, tapeDeck, stamp, archive, reader, finale]
  const sets = stations.map((s, i) => {
    const [size, rx, ry, rz, dy] = specs[i]
    const scene = new T.Scene()
    scene.environment = map
    scene.environmentIntensity = 0.68
    const camera = new T.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0.1, 60)
    camera.position.z = 17
    const key = put(scene, new T.DirectionalLight('#fffcf9', 2.14), -4, 8, 6)
    key.castShadow = true
    key.shadow.bias = -0.00032
    key.shadow.normalBias = 0.013
    key.shadow.mapSize.set(1024, 1024)
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.1, far: 23 })
    key.shadow.camera.updateProjectionMatrix()
    put(scene, new T.DirectionalLight('#e6f1ff', 0.781), 4, 1, 4)
    const root = group(scene, 0, dy, 0)
    const draw = makers[i](root, model)

    const shade = surface(256, 128, (c, w, h) => {
      c.scale(1, 0.5)
      const grad = c.createRadialGradient(128, 128, 0, 128, 128, 128)
      grad.addColorStop(0, '#1f160e73')
      grad.addColorStop(0.44, '#311b113a')
      grad.addColorStop(1, '#28160c00')
      c.fillStyle = grad
      c.fillRect(0, 0, 256, 256)
    })
    const shadow = face(
      scene,
      new T.MeshBasicMaterial({ map: shade.map, transparent: true, depthWrite: false }),
      size * 0.9,
      i === 0 ? 1.94 : 0.72,
      0,
      -size * (i === 0 ? 0.302 : 0.37),
      -4,
    )
    shadow.rotation.z = i === 0 ? -0.109 : 0
    return {
      scene,
      camera,
      root,
      draw,
      shadow,
      key,
      rx,
      ry,
      rz,
      dy,
      size,
      assembly: i ? rigParts(root, i, s.counter) : null,
    }
  })
  function resize() {
    renderer.setPixelRatio(min(devicePixelRatio, 2, Math.sqrt(2950000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  return {
    resize,
    bloom: flowers.release,
    render(t, positions, visited, reduce, transfer) {
      const { index, progress } = transfer
      const hero = positions[0]
      let edge = {
        x: hero.left + hero.width * 0.5,
        y: hero.top + hero.width * 0.13,
        dx: hero.width * 0.36,
        dy: 0,
        dz: 0,
      }
      renderer.setScissorTest(false)
      renderer.clear()
      if (transfer.flight < 1) flight.sky(transfer.flight, t, reduce ? scrollY : 0, transfer)
      else if (transfer.returning > 0) flight.sky(0, t, 0, transfer)
      renderer.setScissorTest(true)
      positions.forEach(({ width: w, top, left }, i) => {
        if (top > innerHeight || (top + w * 1.55 < 0 && (i !== 0 || index > 0))) return
        const { scene, camera, root, draw, rx, ry, rz, dy, shadow } = sets[i],
          s = stations[i]
        const arriving = !reduce && i === index + 1
        const arrival = reduce || i <= index ? 1 : arriving ? assemblyProgress(progress) : 0
        const ready = arrival * (1 - 0.558 * s.inspect)
        const key = sets[i].key
        key.position.x = -4.3 + 5.8 * smooth(8, 19, transfer.hour)
        key.color.setRGB(1, 0.956 - transfer.evening * 0.18, 0.87 + transfer.evening * 0.12)
        key.intensity = 2.14 - 0.3 * transfer.evening
        const q = 1 - smooth(0.482, 0.947, ready)
        const housing = i === 4 || i === 7
        const layered = i === 3 || housing
        const leaving = !reduce && i === index
        const leave = leaving ? smooth(i === 0 ? 0.142 : 0.21, 0.55, progress) : 0
        if (!ready && i !== 0) return
        const hit = reduce ? 1 : s.hit
        root.rotation.order = 'XYZ'
        root.rotation.set(
          rx + s.tilt + 0.023 * sin(t * 0.8 + i) - q * 0.09 + leave * 0.34,
          ry +
            (s.pan + s.drag) * (1 - q) +
            s.inspect * 0.32 * Math.sin(s.drag + s.pan) +
            0.054 * (1 - q) * sin(t * 0.54 + i) +
            q * (i % 2 ? 1 : -1) * (housing ? 1.345 - Math.abs(ry) : layered ? 0.57 : i === 1 ? 0.76 : 0.36) -
            leave * 0.47,
          rz + 0.019 * sin(t * 0.47 + i) + q * 0.074 - leave * 0.12,
        )
        root.position.x = (i === 7 ? -0.48 : i === 4 ? 0.165 : 0) * q
        root.position.y =
          dy +
          0.042 * sin(t * 1.27 + i) +
          q * 0.18 +
          leave * (i === 0 ? (innerWidth <= 720 ? 0.34 : -1.11) : 0.16)
        // Slow the first lift long enough to see the paper roll over the keys.
        const lift =
          leaving && !i && !transfer.small
            ? min(0.204, (max(0, scrollY - transfer.from) * 0.74) / w) * (1 - smooth(0.197, 0.438, progress))
            : 0
        root.position.y -= lift * sets[i].size
        if (i && i < 8) root.position.y -= 0.17
        shadow.position.y = -sets[i].size * ((i === 0 ? 0.302 : 0.37) + lift)
        const assembly = sets[i].assembly
        assembly?.reset()
        root.scale.setScalar(
          1 -
            (housing
              ? transfer.small
                ? 0.474
                : 0.422
              : (transfer.small ? 0.246 : 0.155) + (layered ? 0.079 : 0)) *
              q -
            0.12 * leave,
        )
        const fit = i && i < 8 ? 0.818 + 0.035 * q : 1
        root.scale.multiplyScalar(fit)
        shadow.scale.x = fit
        if (i && i < 8) shadow.position.y = -sets[i].size * 0.351
        shadow.material.opacity = smooth(0.36, 0.935, ready) * (1 - leave) * 0.86
        // The meter powers up after the display seats. The seal strikes the form
        // once the grip is fitted. All other interactions retain their own poses.
        const activation =
          i === 1
            ? 1 - smooth(0.69, 0.97, ready)
            : i === 5
              ? 1 - smooth(0.84, 1, ready)
              : i === 8
                ? 0.67 * (1 - smooth(0.24, 0.63, ready))
                : 0
        draw(t, s.state, i === 0 ? leave : activation, hit, s.value, visited, reduce ? 1 : transfer.flight)
        assembly?.apply(ready)
        if (!i && index === 0) {
          const strip = root.userData.paper
          const point = (j) =>
            strip.localToWorld(new T.Vector3().fromBufferAttribute(strip.geometry.attributes.position, j))
          const u = point(0),
            v = point(48),
            scale = w / sets[i].size
          // The fixed lip is independent of the rotating roller. Project its
          // endpoints into the flight camera, in Y-up viewport coordinates.
          const lip = (x) => {
            const p = root.localToWorld(new T.Vector3(x, 0.68, -0.54))
            return new T.Vector3(left + w * 0.5 + p.x * scale, innerHeight - top - w * 0.5 + p.y * scale, 0)
          }
          edge = {
            lip: [lip(-1.28), lip(1.28)],
            x: left + w * 0.5 + (u.x + v.x) * scale * 0.5,
            y: top + w * 0.5 - (u.y + v.y) * scale * 0.5,
            dx: (v.x - u.x) * scale,
            dy: (u.y - v.y) * scale,
            dz: (v.z - u.z) * scale,
          }
        }
        if (i === 0) {
          const jack = root.userData.plug.getWorldPosition(new T.Vector3())
          s.plug = {
            x: left + w * (0.5 + jack.x / sets[i].size),
            y: scrollY + top + w * (0.5 - jack.y / sets[i].size),
          }
        }
        if (top + w * 1.55 < 0) return
        const span = i === 0 ? 2 : 1.49
        const width = w * span
        const ox = left - (width - w) / 2,
          oy = innerHeight - top - w - (width - w) / 2
        camera.zoom = 1 / span
        camera.updateProjectionMatrix()
        renderer.setViewport(ox, oy, width, width)
        renderer.setScissor(ox, oy, width, width)
        renderer.render(scene, camera)
      })
      transport(transfer, edge)
      flight.draw(t, transfer, edge)
      flowers.draw(t, transfer, positions, visited)
    },
  }
}
