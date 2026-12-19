// One unit is roughly a storey. Everything on the bank, including the little
// lamps, has a position in the same scene as the boat and its reflection.
import { windowStep } from './pattern.js'
import * as T from 'three'

export const interval = 14
const { PI, sin, cos } = Math
const india = '#b44828',
  cream = '#ffedc5',
  chalk = '#fff3df',
  marigold = '#ffa32c',
  rose = '#eb8561',
  indigo = '#253944',
  jade = '#43867b',
  wood = '#87422c',
  earth = '#b96643',
  stone = '#e6a275',
  ochre = '#f4ab55',
  shade = '#693738'
const both = [-1, 1]
const bulb = '#ffdf87'

function cutArch() {
  const shape = new T.Shape()
  shape.moveTo(-0.5, 0)
  shape.lineTo(-0.5, 0.53)
  shape.bezierCurveTo(-0.5, 0.79, -0.23, 0.86, 0, 1)
  shape.bezierCurveTo(0.23, 0.86, 0.5, 0.79, 0.5, 0.53)
  shape.lineTo(0.5, 0)
  shape.closePath()
  return new T.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 10 })
}
const geometries = {
  box: new T.BoxGeometry(),
  arch: cutArch(),
  ball: new T.SphereGeometry(0.5, 12, 7),
  leaf: new T.IcosahedronGeometry(0.56, 0),
  cloud: new T.IcosahedronGeometry(0.53, 1),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 9),
  cap: new T.CylinderGeometry(0.31, 0.5, 1, 12),
  cone: new T.ConeGeometry(0.5, 1, 12),
  disk: new T.CylinderGeometry(0.5, 0.5, 1, 26),
  dome: new T.LatheGeometry(
    [
      [0.51, 0],
      [0.56, 0.09],
      [0.58, 0.23],
      [0.55, 0.39],
      [0.46, 0.55],
      [0.35, 0.65],
      [0.17, 0.77],
      [0.065, 0.86],
      [0, 1],
    ].map(([x, y]) => new T.Vector2(x, y)),
    30,
  ),
}
const plaster = new T.MeshLambertMaterial({ flatShading: true })
const lit = new T.MeshBasicMaterial()
const leaves = ['#205d56', '#38754d', '#609155', '#91a641', '#aaba4f']
const flowers = ['#b72c56', '#cc395e', '#fd7074', '#ff9677', '#ffbc8c']
const gravel = [earth, stone, '#d27d54', '#cf8963', '#da9a6d']
const paper = ['#ffd279', cream, india, jade, rose, '#3c7780', marigold, stone]
const color = (a) => new T.Color(a)
const positive = (n, m) => ((n % m) + m) % m
function glare() {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [p, a] of [
    [0, 0.94],
    [0.06, 0.65],
    [0.18, 0.32],
    [0.44, 0.096],
    [0.81, 0.017],
    [1, 0],
  ])
    g.addColorStop(p, 'rgba(255,174,66,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(c)
}

// Each batch is culled as a stretch of the river. Tiny ornaments and every
// book on a shelf can share draw calls with the rest of the masonry.
export function buildBank(scene, pins) {
  const glowTexture = glare(),
    chunks = []
  const beam = new T.Object3D(),
    up = new T.Vector3(0, 1, 0)
  function district(index) {
    const district = new T.Group()
    district.position.x = index * interval
    scene.add(district)
    const batches = new Map(),
      halos = [],
      changes = []
    let windowId = 0
    let seed = 27367 + index * 701
    function random() {
      return (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    }
    function pick(list) {
      return list[Math.floor(random() * list.length)]
    }
    function put(shape, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, light) {
      beam.position.set(x, y, z)
      beam.scale.set(w, h, d)
      if (rx.isQuaternion) beam.quaternion.copy(rx)
      else beam.rotation.set(rx, ry, rz, 'YXZ')
      beam.updateMatrix()
      const key = shape + (light ? '*' : '')
      if (!batches.has(key)) batches.set(key, [])
      batches.get(key).push({ m: beam.matrix.clone(), color: color(c), light })
    }
    const block = (...a) => put('box', ...a),
      rod = (...a) => put('rod', ...a)
    const orb = (c, x, y, z, r) => put('ball', c, x, y, z, r, r, r)
    function stick(c, a, b, r, shape = 'rod') {
      const p = new T.Vector3(...a),
        v = new T.Vector3(...b).sub(p)
      p.addScaledVector(v, 0.5)
      put(shape, c, p.x, p.y, p.z, r, v.length(), r, new T.Quaternion().setFromUnitVectors(up, v.normalize()))
    }
    function light(x, y, z, r, when, kind = 'ball', h = r, c = bulb, base = '#8f5433', glow = 5) {
      put(kind, base, x, y, z, r, h, kind === 'ball' ? r : 0.024, 0, 0, 0, { when, on: color(c) })
      if (/^(home|book|note|job|street)/.test(when)) {
        const point = new T.Vector3(index * interval + x, y + (kind === 'arch' ? h * 0.48 : 0), z + 0.04)
        if (when === 'street') pins[x < 0 ? 'lampL' : 'lampR'] = point
        else pins[when] = point
      }
      if (glow) halos.push([x, y + h * (kind === 'arch' ? 0.48 : 0), z + 0.03, r * glow, when])
    }
    function plant(x, y, z, size, bloom = false) {
      put('cap', india, x, y + 0.098 * size, z, 0.23 * size, 0.195 * size, 0.23 * size, PI)
      rod(rose, x, y + 0.18 * size, z, 0.26 * size, 0.054 * size, 0.26 * size)
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4
        put(
          'leaf',
          pick(leaves),
          x + 0.077 * size * sin(a),
          y + size * (0.23 + 0.12 * random()),
          z + 0.08 * size * cos(a),
          size * 0.13,
          size * 0.31,
          size * 0.09,
          0.64 * cos(a),
          0,
          -0.68 * sin(a),
        )
        if (bloom && i % 2)
          orb(
            pick(flowers),
            x + 0.12 * size * sin(a),
            y + 0.43 * size,
            z + 0.12 * size * cos(a),
            size * 0.115,
          )
      }
    }
    // Rounded, clustered leaf masses with smaller flecks on the sunlit side.
    function tree(x, y, z, r, pink = false) {
      const palette = pink ? flowers : leaves
      stick(shade, [x, y, z], [x - 0.09 * r, y + r * 1.58, z], r * 0.14)
      for (let j = 0; j < 9; j++) {
        const a = j * 2.4,
          dist = (0.12 + random() * 0.7) * r
        const cx = x + sin(a) * dist,
          cz = z + cos(a) * dist,
          cy = y + r * (1.67 + random() * 0.76) - dist * 0.35
        const q = (0.41 + random() * 0.42) * r
        stick(wood, [x - 0.04 * r, y + 0.68 * r, z], [cx, cy, cz], r * 0.061)
        put('cloud', palette[j % 3], cx, cy, cz, q * 1.51, q * 1.38, q * 1.63, a, 0, a)
        for (let k = 0; k < 20; k++) {
          const theta = k * 2.4,
            dy = random() * 1.78 - 0.8
          const dx = sin(theta) * Math.sqrt(1 - dy * dy),
            dz = cos(theta) * Math.sqrt(1 - dy * dy)
          const scale = q * (0.22 + random() * 0.47)
          const tint = palette[Math.min(4, Math.max(0, Math.round(1.69 + dy * 1.51 - dx * 0.65 + random())))]
          put(
            'leaf',
            tint,
            cx + q * dx * 0.63,
            cy + q * dy * 0.64,
            cz + q * dz * 0.69,
            scale,
            scale * 0.81,
            scale,
            a,
            theta,
          )
        }
      }
    }
    function hedge(x, y, z, w, red = false) {
      for (let j = 0; j < w * 12; j++) {
        const s = random() * 0.24 + 0.11
        put(
          'leaf',
          pick(red ? flowers : leaves),
          x + (random() - 0.5) * w,
          y + s * 0.45,
          z + random() * 0.21,
          s,
          s,
          s,
          random(),
          j,
        )
      }
    }
    function wire(a, b, sag, n, flags = false, when = 'festival') {
      function point(t) {
        return a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? 4 * t * (1 - t) * sag : 0))
      }
      const count = Math.max(16, n)
      for (let i = 0; i < count; i++) stick(shade, point(i / count), point((i + 1) / count), 0.018)
      for (let j = 1; j < n; j++) {
        const [x, y, z] = point(j / n)
        if (flags) {
          const l = 0.25 + 0.23 * random()
          block(pick(paper), x, y - l * 0.49, z, 0.22 + random() * 0.12, l, 0.032, -0.14, 0.18, 0.07 * sin(j))
        } else {
          rod(indigo, x, y - 0.044, z, 0.037, 0.084, 0.037)
          light(x, y - 0.132, z, 0.126, when, 'ball', 0.168, '#fff1a3', '#f9963c', 6.6)
        }
      }
    }
    function lamp(x, y, z, s = 1, when = 'lamp') {
      rod(indigo, x, y + s * 0.89, z, 0.063 * s, 1.78 * s, 0.063 * s)
      rod(shade, x, y + s * 0.2, z, 0.146 * s, 0.4 * s, 0.146 * s)
      for (const dy of [1.58, 1.97]) block(indigo, x, y + s * dy, z, 0.31 * s, 0.056 * s, 0.31 * s)
      light(x, y + s * 1.77, z, 0.247 * s, when, 'ball', 0.39 * s, '#fff6ab', '#f4b259', 6.4)
      put('cone', india, x, y + s * 2.07, z, 0.46 * s, 0.22 * s, 0.46 * s)
      orb(ochre, x, y + s * 2.19, z, 0.074 * s)
    }
    function dome(x, y, z, r, c = cream) {
      put('disk', earth, x, y, z, r * 1.08, r * 0.16, r * 1.08)
      put('disk', cream, x, y + r * 0.097, z, r * 1.12, r * 0.065, r * 1.12)
      put('dome', c, x, y + r * 0.115, z, r, r * 0.92, r)
      rod(wood, x, y + 1.055 * r, z, r * 0.034, r * 0.42, r * 0.034)
      for (const [i, v] of [0.21, 0.14, 0.082].entries())
        orb(marigold, x, y + r * (0.92 + i * 0.122), z, r * v)
    }
    function canopy(x, y, z, r, c = cream) {
      for (const dx of both)
        for (const dz of both) {
          const px = x + dx * 0.39 * r,
            pz = z + dz * 0.39 * r
          block(c, px, y + r * 0.41, pz, 0.082 * r, 0.82 * r, 0.082 * r)
          for (const h of [0.07, 0.71]) block(stone, px, y + r * h, pz, 0.16 * r, 0.145 * r, 0.16 * r)
        }
      for (const [j, dy] of [0.82, 0.879, 0.94].entries())
        block(
          [wood, ochre, c][j],
          x,
          y + dy * r,
          z,
          (j === 1 ? 1.28 : 1.065) * r,
          0.064 * r,
          (j === 1 ? 1.28 : 1.065) * r,
        )
      dome(x, y + r * 0.98, z, r * 0.821, c)
    }
    function aperture(x, y, z, w, h, c, when, shutters = false) {
      put('arch', c, x, y - 0.046, z, w + 0.14, h + 0.154, 0.062)
      put('arch', shade, x, y, z + 0.06, w + 0.025, h + 0.042, 0.035)
      light(x, y, z + 0.103, w, when, 'arch', h, '#ffd16e', indigo, 1.9)
      block(cream, x, y - 0.018, z + 0.104, w + 0.21, 0.082, 0.25)
      block(wood, x, y + 0.48 * h, z + 0.14, 0.029, h * 0.93, 0.021)
      block(wood, x, y + h * 0.54, z + 0.138, w, 0.032, 0.019)
      if (shutters)
        for (const side of both) {
          block(
            jade,
            x + side * w * 0.666,
            y + h * 0.36,
            z + 0.16,
            w * 0.325,
            h * 0.71,
            0.075,
            0,
            -side * 0.34,
          )
          for (let i = 0; i < 6; i++)
            block(
              '#245761',
              x + side * w * 0.666,
              y + (0.11 + 0.098 * i) * h,
              z + 0.213,
              w * 0.295,
              h * 0.022,
              0.018,
              0,
              -side * 0.34,
            )
        }
    }
    function rail(x, y, z, w, c = wood) {
      for (const a of [0.09, 0.43]) block(c, x, y + a, z, w, 0.047, 0.042)
      const n = Math.ceil(w / 0.17)
      for (let j = 0; j <= n; j++) block(c, x + w * (j / n - 0.5), y + 0.21, z, 0.033, 0.43, 0.03)
    }
    function sunshade(x, y, z, w, c) {
      const n = Math.ceil(w / 0.19)
      for (let i = 0; i < n; i++) {
        const a = x + w * ((i + 0.5) / n - 0.5)
        block(i % 2 ? cream : c, a, y, z + 0.28, w / n + 0.002, 0.049, 0.73, 0.45)
        block(i % 2 ? cream : c, a, y - 0.203, z + 0.611, w / n, 0.135, 0.046)
      }
    }
    function house(x, y, z, w, stories, c, style = 0) {
      const h = stories * 1.48,
        d = 1.99
      block(c, x, y + h * 0.5, z - d * 0.5, w, h, d)
      for (const side of both) {
        block(cream, x + side * (w * 0.5 - 0.066), y + h * 0.5, z + 0.03, 0.122, h, 0.092)
        for (let j = 0; j < stories; j++)
          for (let k = 0; k < 2; k++) {
            const tx = x + side * (w * 0.5 + 0.015)
            block(indigo, tx, y + 0.79 + 1.48 * j, z - 0.55 - k * 0.83, 0.05, 0.74, 0.413)
            block(stone, tx, y + 1.248 + j * 1.48, z - 0.55 - k * 0.83, 0.14, 0.083, 0.55)
          }
      }
      const n = Math.max(1, Math.floor(w / 0.95)),
        front = style === 1
      for (let j = 0; j < stories; j++) {
        const a = y + j * 1.48
        for (let k = 0; k < n; k++) {
          const dx = x + ((k + 0.5) / n - 0.5) * w
          aperture(
            dx,
            a + (j ? 0.272 : 0.12),
            z + 0.029,
            0.534,
            j ? 0.931 : 1.136,
            cream,
            index === 0 && Math.abs(x) < 4 ? 'home' + windowId++ : 'window' + positive(k + 2 * j + style, 5),
            front && w / n > 1.1,
          )
        }
        if (j > 0) {
          block(earth, x, a - 0.047, z + 0.126, w + 0.166, 0.116, 0.454)
          block(cream, x, a + 0.035, z + 0.158, w + 0.224, 0.072, 0.492)
          if (style !== 2) rail(x, a, z + 0.382, w - 0.1, style % 2 ? jade : wood)
          if (style === 1 || style === 4) hedge(x + 0.2, a + 0.125, z + 0.32, w * 0.57, true)
        }
      }
      if (style === 0 || style === 3) sunshade(x, y + 1.37, z, w * 0.9, style === 0 ? india : jade)
      for (let i = 0; i < 3; i++)
        block(
          [wood, cream, earth][i],
          x,
          y + h + 0.08 * i,
          z - 1,
          w + (i === 1 ? 0.4 : 0.18),
          0.086,
          2.19 + i * 0.03,
        )
      if (style === 1 || style === 3) {
        block(c, x - 0.125, y + h + 0.57, z - 1.21, w * 0.65, 0.84, 1.38)
        block(cream, x - 0.125, y + h + 0.989, z - 1.21, w * 0.72, 0.116, 1.49)
        block(jade, x - 0.11, y + h + 0.518, z - 0.49, 0.59, 0.686, 0.048)
      } else {
        rail(x, y + h + 0.17, z - 0.08, w, cream)
        plant(x - 0.315 * w, y + h + 0.2, z - 0.37, 1.4)
      }
    }

    // A continuous band of sandstone, with landings at the waterline.
    const back = '#bf6850'
    block(back, 0, -0.21, -6.12, 14.04, 0.414, 14.2)
    block(gravel[3], 0, 0.394, -6.96, 14.04, 0.799, 11.88)
    for (let j = 0; j < 7; j++) {
      const y = 0.115 * (7 - j)
      for (let k = -3; k <= 3; k++) {
        const x = k * 2 + (j % 2) * 0.07
        block(pick(gravel), x, y * 0.5, -1.06 + 0.297 * j, 2.003, y, 0.312)
        block(j === 0 ? cream : '#ffcc93', x, y, -0.908 + 0.297 * j, 2, 0.018, 0.031)
      }
    }
    for (let i = 0; i < 16; i++) {
      const x = (i - 7.5) * 1.11,
        w = 1.2 + random() * 1.3,
        h = 1.1 + random() * 2.6
      const z = -8 - random() * 4
      block(pick([earth, rose, '#efad83', ochre]), x, h * 0.5, z, w, h, 2)
      if (i % 4 === 0) dome(x, h, z, 0.83, cream)
      if (i % 3 === 0) rod(wood, x, h + 0.32, z, 0.052, 0.82, 0.052)
      for (let k = 0; k < 3; k++) block(shade, x - 0.41 + k * 0.41, h - 0.48, z + 1.03, 0.216, 0.43, 0.09)
    }
    if (index % 2 === 0) {
      dome(-3.5, 3.26, -9.76, 1.65)
      for (const a of both) {
        const x = -3.5 + a * 1.92
        put('cap', earth, x, 2.27, -9.81, 0.61, 4.54, 0.61)
        for (const y of [2.55, 3.46, 4.44]) rod(cream, x, y, -9.81, 0.69, 0.11, 0.69)
        canopy(x, 4.51, -9.81, 0.61)
      }
    }
    for (const side of both) {
      house(5.91 * side, 0.8, -2.18, 2.54, side === 1 ? 2 : 1, pick(paper), 1)
      tree(5.43 * side, 0.8, -1.04, 0.81 + random() * 0.39, index % 3 === 1)
      for (let j = 0; j < 4; j++)
        tree(side * (0.77 + j * 1.525), 0.75, -5.59, 1.18 + random() * 0.48, j === 2 && index % 2 === 0)
      if (index !== 7) lamp(4.24 * side, 0.487, -0.082, 0.88)
      hedge(side * 5.76, 0.805, -1.17, 1.47)
    }
    function dock(x, z, w, length) {
      for (let j = 0; j < Math.ceil(length / 0.22); j++)
        block(j % 3 ? wood : earth, x, 0.236, z + 0.22 * j, w, 0.135, 0.211)
      for (const side of both)
        for (const t of [0, 0.47, 0.95])
          rod(shade, x + w * 0.421 * side, 0.217, z + length * t, 0.111, 0.821, 0.111)
    }
    function bench(x, y, z) {
      for (let j = 0; j < 3; j++) block(wood, x, y + 0.259, z - j * 0.108, 1.04, 0.064, 0.094)
      for (const s of both) {
        block(indigo, x + 0.4 * s, y + 0.124, z - 0.143, 0.07, 0.25, 0.207)
        block(indigo, x + 0.4 * s, y + 0.381, z - 0.271, 0.04, 0.5, 0.04)
      }
      block(earth, x, y + 0.524, z - 0.277, 1.044, 0.143, 0.069)
    }
    switch (index) {
      case 0:
        house(-2.89, 0.8, -2.27, 2.81, 2, rose, 0)
        house(-0.323, 0.8, -1.704, 2.5, 2, '#ffc063', 1)
        house(1.921, 0.8, -2.24, 2.02, 1, '#57a69d', 3)
        canopy(1.87, 3.38, -3.46, 1.13)
        tree(3.98, 0.799, -1.285, 1.39, true)
        tree(-5.21, 0.8, -1.344, 0.91)
        wire([-3.99, 3.57, -1.49], [0.1, 4.43, -1.24], 1.045, 12, true)
        wire([0.22, 3.87, -1.34], [4.31, 3.2, -0.84], 1, 14)
        dock(2.99, 0.108, 1.23, 2.59)
        for (let j = 0; j < 7; j++) plant(-2.146 + j * 0.5, 0.812, -1.05, 0.8 + random() * 0.65, true)
        break
      case 1:
        house(0, 0.8, -1.93, 4.983, 2, '#fff0cc', 2)
        for (const s of both) {
          house(s * 3.1, 0.8, -2.47, 1.84, 1, '#74ac9c', 2)
          tree(s * 3.91, 0.8, -1.67, 1.251)
          sunshade(s * 2.87, 2.277, -1.759, 2, jade)
          dock(s * 1.89, 0.233, 1.025, 1.78)
        }
        block(jade, 0, 4.497, -2.089, 1.39, 1.17, 0.86)
        for (const [w, h] of [
          [0.835, 0.248],
          [0.248, 0.834],
        ])
          block(chalk, 0, 4.526, -1.624, w, h, 0.061)
        sunshade(0, 2.17, -1.65, 2.91, jade)
        bench(-2.64, 0.8, -1.24)
        bench(2.64, 0.8, -1.24)
        break
      case 2:
        // An open reading room. Five bookcases correspond to the search corpus.
        house(-3.7, 0.8, -2.665, 1.905, 2, '#ea9f69', 1)
        house(3.53, 0.8, -2.78, 1.78, 2, stone, 0)
        tree(3.745, 0.8, -1.411, 1.25)
        block(wood, 0, 2.057, -2.955, 5.46, 2.516, 1.3)
        for (let j = 0; j < 5; j++) {
          const x = (j - 2) * 1.026
          block(shade, x, 2.086, -2.23, 0.968, 2.42, 0.23)
          for (let k = 0; k < 6; k++) {
            block(j % 2 ? stone : earth, x, 1.006 + k * 0.36, -2, 0.956, 0.044, 0.427)
            for (let n = 0; n < 10; n++) {
              const h = 0.175 + random() * 0.138
              block(
                pick(paper),
                x + (n - 4.5) * 0.09,
                1.035 + k * 0.36 + h / 2,
                -1.965,
                0.081,
                h,
                0.23,
                0,
                0,
                0.08 * sin(n),
              )
            }
          }
          light(x, 3.097, -1.765, 0.152, 'book' + j, 'ball', 0.163, '#fff8ac', wood, 7.4)
        }
        block(earth, 0, 3.438, -2.147, 5.91, 0.35, 3.12)
        block(cream, 0, 3.6, -2.147, 6.069, 0.102, 3.27)
        canopy(0, 3.657, -2.01, 1.189)
        for (const s of both) {
          block(cream, 2.625 * s, 2, -1.306, 0.187, 2.52, 0.188)
          sunshade(s * 1.389, 3.352, -1.71, 2.77, india)
        }
        bench(-1.585, 0.812, -1.024)
        dock(0.86, 0.004, 1.6, 1.73)
        break
      case 3:
        tree(-2.609, 0.8, -1.7, 1.674, true)
        tree(2.76, 0.8, -2.042, 1.7, true)
        block(cream, 0, 0.89, -1.28, 3.58, 0.207, 3.18)
        canopy(0, 1, -1.24, 2.657, cream)
        bench(0.041, 1.015, -0.342)
        wire([-3.744, 2.93, -0.59], [3.676, 2.871, -0.57], 0.6, 24)
        for (let k = 0; k < 13; k++) {
          const y = 2.682 + 0.258 * sin(k * 0.77) + 0.081 * cos(k * 2.19)
          stick(wood, [(k - 6) * 0.141, 3.117, -0.209], [(k - 6) * 0.141, y, -0.209], 0.023)
          light((k - 6) * 0.141, y, -0.207, 0.082, 'note' + k, 'ball', 0.158, '#fff193', marigold, 6)
        }
        break
      case 4:
        // Terraces around a municipal water inlet.
        house(-3.497, 0.8, -2.051, 2.127, 2, india, 4)
        house(3.497, 0.8, -2.051, 2.127, 2, india, 4)
        for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 1.586
          block('#d97a47', x, 2.166, -3.42, 1.61, 2.751, 2.65)
          aperture(x, 0.81, -2.055, 1.169, 2.174, cream, 'civic')
          canopy(x, 3.554, -3.32, 1.053)
        }
        block(stone, 0, 3.449, -3.13, 5.094, 0.163, 2.678)
        for (const s of both) {
          lamp(s * 1.57, 0.789, -0.902, 1.156, 'street')
          tree(s * 4.419, 0.8, -1.13, 1)
        }
        for (let j = 0; j < 6; j++) block(jade, 0, 0.79 - j * 0.119, -0.94 + j * 0.334, 0.91, 0.12, 0.348)
        break
      case 5:
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 2.494
          house(x, 0.8, -1.962 - (j % 2) * 0.31, 2.48, 2, [rose, ochre, jade][j], j === 1 ? 1 : 4)
          sunshade(x, 2.15, -1.91, 2.3, [india, jade, wood][j])
          light(x, 4.333, -1.747, 0.25, 'job' + j, 'ball', 0.407, '#fff9a1', wood, 6)
          rod(wood, x, 4.008, -1.774, 0.045, 0.563, 0.045)
        }
        tree(-4.171, 0.8, -0.961, 1.151, true)
        tree(4.301, 0.8, -1.172, 1.25)
        wire([-4.61, 3.51, -0.771], [4.05, 3.579, -0.641], 1.417, 27)
        dock(3.41, 0.185, 1.26, 2.124)
        break
      case 6:
        // The great triangular sundial and curved quadrants of Jantar Mantar.
        for (let j = 0; j < 31; j++) {
          const t = j / 30
          block(india, -2.07 + t * 3.29, 0.816 + t * 1.981, -2.33, 0.123, 0.11 + 3.96 * t, 0.926)
          block(cream, -2.07 + t * 3.29, 0.931 + t * 3.96, -2.33, 0.135, 0.032, 0.656)
        }
        for (const z of [-1.821, -2.821]) stick(rose, [-2.17, 0.974, z], [1.27, 5.076, z], 0.185, 'box')
        rod(wood, 1.237, 5.201, -2.31, 0.071, 0.809, 0.071)
        for (const s of both) {
          for (let j = 0; j < 24; j++) {
            const a = ((j + 0.5) * PI) / 48,
              h = 1.9 * (1 - cos(a))
            const x = s * (0.115 + 2.92 * sin(a))
            block(india, x, 0.82 + h / 2, -0.911, 0.209, 0.21 + h, 0.511)
            block(j % 3 ? chalk : ochre, x, 0.983 + h, -0.911, 0.213, 0.095, 0.576, 0, 0, s * a * 0.86)
          }
          tree(4.221 * s, 0.8, -1.971, 1.297)
        }
        lamp(-2.8, 0.782, -0.94)
        lamp(2.8, 0.782, -0.94)
        break
      case 7:
        // A garden tomb beyond the last landing.
        house(0, 0.8, -3.47, 6.65, 1, india, 2)
        block(india, 0, 2.39, -3.807, 2.36, 3.208, 1.9)
        aperture(0, 0.89, -2.801, 1.664, 2.741, cream, 'window2')
        block(cream, 0, 4.047, -3.807, 2.63, 0.164, 2.13)
        dome(0, 4.114, -3.852, 2.234)
        for (const s of both) {
          canopy(s * 2.41, 2.446, -3.993, 1.272)
          tree(s * 3.86, 0.8, -1.57, 1.34, true)
          lamp(s * 1.64, 0.805, -1.09, 1.198)
        }
        wire([-4.621, 3.33, -0.933], [4.61, 3.47, -1.156], 1.4, 26)
        dock(0.11, 0.282, 1.317, 1.7)
        break
    }
    // The steps, vessels and lily pads run across the joins between districts.
    for (let i = 0; i < 22; i++) {
      const x = (random() - 0.5) * 13.91,
        y = 0.115 * (7 - (i % 7))
      if (Math.abs(x) < 2.64) continue
      put(
        'cap',
        pick([wood, rose, cream, india]),
        x,
        y + 0.105,
        -1.033 + (i % 7) * 0.297,
        0.188,
        0.204,
        0.188,
        PI,
      )
      rod(earth, x, y + 0.207, -1.033 + (i % 7) * 0.297, 0.184, 0.049, 0.184)
    }
    for (let j = 0; j < 48; j++) {
      const x = (random() - 0.5) * 14,
        z = 1.21 + random() * 1.837
      if (Math.abs(x) < 2.1) continue
      const s = 0.177 + random() * 0.41
      put('disk', pick(leaves), x, 0.029 + random() * 0.021, z, s, 0.028, s)
      if (j % 5 === 0)
        for (let k = 0; k < 7; k++) {
          const a = k * 2.399
          put(
            'leaf',
            k % 2 ? '#fff1d8' : '#ff987f',
            x + 0.062 * sin(a),
            0.124,
            z + 0.062 * cos(a),
            0.094,
            0.202,
            0.095,
            0.65 * cos(a),
            a,
            -0.71 * sin(a),
          )
        }
    }
    for (const [key, list] of batches) {
      const isLit = key.endsWith('*')
      const mesh = new T.InstancedMesh(geometries[key.replace('*', '')], isLit ? lit : plaster, list.length)
      list.forEach(({ m, color }, i) => {
        mesh.setMatrixAt(i, m)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = mesh.receiveShadow = !isLit
      district.add(mesh)
      if (isLit) changes.push({ mesh, list })
    }
    const sprite = new T.InstancedMesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        map: glowTexture,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
      }),
      halos.length,
    )
    sprite.frustumCulled = false
    district.add(sprite)
    const tint = new T.Color()
    return (journey, active, night, theta, pitch, t) => {
      district.visible = Math.abs(journey - index) < 1.57
      if (!district.visible) return
      const litAt = (key) => {
        if (key.startsWith('home'))
          return 0.03 + 0.97 * Math.max(0, Math.min(1, active[0].value / windowStep - Number(key.slice(4))))
        if (key.startsWith('book'))
          return active[2].miss
            ? 0.09
            : 1 - 0.91 * Math.min(1, Math.abs(active[2].value - Number(key.slice(4))))
        if (key.startsWith('note'))
          return 0.18 + active[3].value * (0.5 + 0.32 * sin(t * 4.5 + Number(key.slice(4)) * 0.65))
        if (key.startsWith('job')) return Math.max(0, 1 - Math.abs(active[5].value - Number(key.slice(3))))
        if (key === 'street') return 0.06 + 0.69 * active[4].value
        if (key === 'civic') return 0.4 + 0.6 * active[4].value
        if (key === 'festival' || key === 'lamp') return 0.31 + 0.69 * night
        if (index === 5) return 0.35 + 0.56 * night
        return 0.09 + (0.56 + 0.31 * sin(52 * Number(key.slice(-1)))) * night
      }
      for (const { mesh, list } of changes) {
        list.forEach(({ color, light }, i) =>
          mesh.setColorAt(
            i,
            tint
              .copy(color)
              .multiplyScalar(1 - 0.72 * night)
              .lerp(light.on, litAt(light.when)),
          ),
        )
        mesh.instanceColor.needsUpdate = true
      }
      halos.forEach(([x, y, z, r, when], i) => {
        const k = litAt(when)
        beam.position.set(x + 0.28 * sin(theta), y + 0.04, z + 0.183)
        beam.rotation.set(-pitch, theta, 0, 'YXZ')
        beam.scale.setScalar(k * r * (0.82 + 0.58 * night))
        beam.updateMatrix()
        sprite.setMatrixAt(i, beam.matrix)
      })
      sprite.instanceMatrix.needsUpdate = true
    }
  }
  for (let i = -1; i <= 8; i++) chunks.push(district(i))
  return (...args) => chunks.forEach((draw) => draw(...args))
}
