import * as T from 'three'
import { random } from './motion.js'
export const { PI, sin, cos } = Math
export const TAU = 2 * PI
export const v = (...a) => new T.Vector3(...a)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(g, geo, mat, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, mat)
  obj.position.set(x, y, z)
  g.add(obj)
  return obj
}
export function texture(w, h, draw) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
export const basic = (color, map = null) => new T.MeshBasicMaterial({ color, map, side: T.DoubleSide })
export const clay = (color, extra = {}) => new T.MeshStandardMaterial({ color, roughness: 0.74, ...extra })
export const metal = (color) => clay(color, { metalness: 0.31, roughness: 0.32 })
export function ring(parent, x, y, z, r, t, mat, n = 80) {
  return mesh(parent, new T.TorusGeometry(r, t, 8, n), mat, x, y, z)
}
export function disk(parent, z, r, d, mat) {
  const o = mesh(parent, new T.CylinderGeometry(r, r, d, 80), mat, 0, 0, z)
  o.rotation.x = PI / 2
  o.castShadow = o.receiveShadow = true
  return o
}
export function wire(parent, points, r, mat, n = 48) {
  const curve = new T.CatmullRomCurve3(points)
  const o = mesh(parent, new T.TubeGeometry(curve, n, r, 6, false), mat)
  return o
}
const flare = texture(128, 128, (c) => {
  const a = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  for (const [p, k] of [
    [0, 1],
    [0.09, 0.6],
    [0.31, 0.22],
    [0.62, 0.048],
    [1, 0],
  ])
    a.addColorStop(p, 'rgba(255,255,255,' + k + ')')
  c.fillStyle = a
  c.fillRect(0, 0, 128, 128)
})
export function glow(parent, x, y, z, r, color, opacity = 0.72) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: flare,
      color,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  o.scale.setScalar(r)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}

const geometry = {
  block: new T.BoxGeometry(),
  stone: new T.DodecahedronGeometry(0.57, 0),
  bloom: new T.IcosahedronGeometry(0.54, 1),
  ball: new T.SphereGeometry(0.5, 14, 10),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 12),
  cone: new T.CylinderGeometry(0.27, 0.5, 1, 12),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 32),
  spark: new T.OctahedronGeometry(0.61),
}
const matte = new T.MeshLambertMaterial({ flatShading: true })
const shine = new T.MeshBasicMaterial()
const smooth = new T.MeshLambertMaterial()
const up = v(0, 1, 0)
// Capture model-space transforms once. Moving each instance from its saved
// matrix makes the disassembly exactly reversible at any scroll speed.
export function kit(parent, seed) {
  const list = new Map(),
    rand = random(seed),
    obj = new T.Object3D()
  function add(type, c, x, y, z, w = 1, h = w, d = w, ax = 0, ay = 0, az = 0) {
    const light = c.startsWith('!')
    const key = type + (light ? '!' : '')
    if (!list.has(key)) list.set(key, [])
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    if (ax.isQuaternion) obj.quaternion.copy(ax)
    else obj.rotation.set(ax, ay, az, 'YXZ')
    obj.updateMatrix()
    list.get(key).push({ matrix: obj.matrix.clone(), color: new T.Color(light ? c.slice(1) : c), type })
  }
  function beam(c, a, b, r, type = 'rod') {
    const delta = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5)
    add(
      type,
      c,
      mid.x,
      mid.y,
      mid.z,
      r,
      delta.length(),
      r,
      new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
    )
  }
  function build(prepare) {
    const items = []
    for (const [key, set] of list) {
      const lit = key.endsWith('!'),
        type = set[0].type
      const bat = new T.InstancedMesh(
        geometry[type],
        lit ? shine : type === 'ball' ? smooth : matte,
        set.length,
      )
      bat.castShadow = !lit && type !== 'ball'
      bat.receiveShadow = !lit
      bat.frustumCulled = !prepare
      if (prepare) bat.instanceMatrix.setUsage(T.DynamicDrawUsage)
      set.forEach(({ matrix, color }, i) => {
        bat.setMatrixAt(i, matrix)
        bat.setColorAt(i, color)
        if (prepare) {
          const pos = v(),
            scale = v(),
            rot = new T.Quaternion()
          matrix.decompose(pos, rot, scale)
          const entry = { bat, i, pos, rot, scale, type, color }
          prepare(entry, items.length)
          items.push(entry)
        }
      })
      parent.add(bat)
    }
    return items
  }
  return { add, beam, build, rand, box: (...a) => add('block', ...a) }
}
export function tree(k, x, y, z, r, pink = false) {
  const { rand, add, beam } = k
  const trunk = '#653445'
  add('cone', trunk, x, y + 0.5 * r, z, 0.19 * r, r, 0.19 * r)
  const shades = pink
    ? ['#e23e67', '#f86b73', '#ffa080', '#ffb497']
    : ['#196463', '#2c8b77', '#72ac73', '#b3c877']
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      spread = j === 7 ? 0 : r * (0.37 + 0.21 * rand())
    const height = r * (j === 7 ? 1.81 : 1.04 + 0.46 * rand())
    const tx = x + spread * sin(a),
      tz = z + spread * cos(a)
    const size = r * (0.67 + 0.24 * rand())
    if (j % 2 === 0) beam(trunk, v(x, y + 0.44 * r, z), v(tx, y + height, tz), 0.073 * r)
    add('bloom', shades[j % 4], tx, y + height, tz, size, size * 0.98, size, 0, a, a)
  }
}
export function lamp(k, x, y, z, r = 1) {
  const { add, box } = k
  const c = '#21334b'
  add('rod', c, x, y + 0.66 * r, z, 0.063 * r, 1.32 * r, 0.063 * r)
  add('cone', c, x, y + 0.16 * r, z, 0.196 * r, 0.34 * r, 0.196 * r)
  box('!#fff1ad', x, y + 1.44 * r, z, 0.173 * r, 0.285 * r, 0.173 * r)
  add('cone', c, x, y + 1.62 * r, z, 0.257 * r, 0.125 * r, 0.257 * r)
  add('ball', '#eabb55', x, y + 1.726 * r, z, 0.089 * r)
}
