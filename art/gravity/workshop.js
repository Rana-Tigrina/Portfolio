import * as T from 'three'
import { basic, mesh, texture, v, glow, PI, TAU } from './craft.js'

export const ink = '#202139',
  gold = '#f5a239',
  ivory = '#ffe9b0',
  red = '#ff4928',
  mint = '#34cbb8'
export function plate(g, label, x, y, z, w, h, color = ivory, bg = ink) {
  const map = texture(640, 160, (c) => {
    c.fillStyle = bg
    c.fillRect(0, 0, 640, 160)
    c.fillStyle = color
    c.font = 'bold 99px Arial, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText(label, 320, 87, 558)
  })
  return mesh(g, new T.PlaneGeometry(w, h), basic(0xffffff, map), x, y, z)
}

// Reuse the tube's indexed grid. Moving endpoints change every frame, so
// transport the previous normal along the curve rather than rebuilding a mesh.
export function flexibleTube(g, points, radius, material, steps = 72) {
  const curve = new T.CatmullRomCurve3(points)
  const tube = new T.TubeGeometry(curve, steps, radius, 8, false)
  const rail = mesh(g, tube, material)
  const light = mesh(g, new T.SphereGeometry(Math.max(0.1, radius * 1.3), 10, 8), basic('#fff6d3'))
  glow(light, 0, 0, 0, 1.46, '#ffa534')
  rail.frustumCulled = false
  const { position, normal } = rail.geometry.attributes
  position.setUsage(T.DynamicDrawUsage)
  normal.setUsage(T.DynamicDrawUsage)
  const point = v(),
    delta = v(),
    tangent = v(),
    previous = v(),
    next = v()
  const normalAxis = v(),
    side = v()
  return (length, runner, tip) => {
    rail.visible = light.visible = length > 0.001
    if (tip) tip.visible = rail.visible
    if (!rail.visible) return
    normalAxis.set(0, 1, 0)
    curve.getPoint(0, point)
    curve.getPoint(length / steps, next)
    previous.copy(point)
    for (let j = 0; j <= steps; j++) {
      tangent.subVectors(next, previous).normalize()
      if (Math.abs(tangent.dot(normalAxis)) > 0.999) normalAxis.set(1, 0, 0)
      side.crossVectors(tangent, normalAxis).normalize()
      normalAxis.crossVectors(side, tangent).normalize()
      for (let i = 0; i <= 8; i++) {
        const a = (TAU * i) / 8,
          ix = j * 9 + i
        delta.copy(normalAxis).multiplyScalar(-Math.cos(a)).addScaledVector(side, Math.sin(a))
        normal.setXYZ(ix, delta.x, delta.y, delta.z)
        position.setXYZ(
          ix,
          point.x + radius * delta.x,
          point.y + radius * delta.y,
          point.z + radius * delta.z,
        )
      }
      if (j === steps) break
      previous.copy(point)
      point.copy(next)
      curve.getPoint(length * Math.min(1, (j + 2) / steps), next)
    }
    normal.needsUpdate = position.needsUpdate = true
    curve.getPoint(runner * length, light.position)
    if (tip) {
      tip.position.copy(point)
      tip.quaternion.setFromUnitVectors(delta.set(0, 0, 1), tangent)
      tip.scale.setScalar(Math.min(1, length * 14))
    }
  }
}

export function cog(k, x, y, z, r, count, col = gold) {
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    k.box(col, x + Math.sin(a) * r, y + Math.cos(a) * r, z, (2.6 * r) / count, r * 0.27, 0.16, 0, 0, -a)
  }
  for (const [d, depth, c] of [
    [2, 0, col],
    [1.58, 0.05, ink],
    [0.66, 0.1, col],
    [0.32, 0.14, ivory],
  ]) {
    k.add('drum', c, x, y, z + depth, r * d, 0.18, r * d, PI / 2)
  }
  for (let i = 0; i < 4; i++) k.box(col, x, y, z + 0.09, 0.12 * r, r * 1.85, 0.12, 0, 0, (i * PI) / 4)
}
