import * as T from 'three'
import { interval } from './bank.js'
import { lerp, smooth } from './journey.js'

const { PI, cos, sin } = Math

// 25 points of light, one for each study in the review. Switching to the
// teletherapy chapter brings the lights into the outline of an eye.
function stars(scene, pins) {
  const p = new T.Object3D()
  const n = 25
  const points = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.MeshBasicMaterial({ color: '#fff5ab' }),
    n,
  )
  const curves = new T.BufferGeometry()
  const lines = new T.BufferAttribute(new Float32Array(3 * 2 * 24), 3)
  curves.setAttribute('position', lines)
  const arc = new T.LineSegments(
    curves,
    new T.LineBasicMaterial({ color: '#ffdb8c', transparent: true, opacity: 0.5 }),
  )
  points.frustumCulled = arc.frustumCulled = false
  scene.add(points, arc)
  const book = [
    [0, -0.41],
    [-0.35, -0.16],
    [-0.78, -0.01],
    [-1.25, 0.08],
    [-1.69, 0.07],
    [-2.06, 0.01],
    [-2.06, 0.69],
    [-2.06, 1.34],
    [-1.69, 1.41],
    [-1.25, 1.43],
    [-0.78, 1.32],
    [-0.35, 1.16],
    [0, 0.835],
  ]
  for (let j = 11; j >= 0; j--) book.push([-book[j][0], book[j][1]])
  return (journey, t, k, night, small) => {
    const show = 1 - smooth(0.09, 0.383, Math.abs(journey - 6))
    points.visible = arc.visible = show > 0
    if (!show) return
    const blink = 1 - 0.58 * Math.pow((1 + cos(1.75 * t)) * 0.5, 24)
    for (let i = 0; i < n; i++) {
      const a = i < 17 ? (2 * PI * i) / 16 : (2 * PI * (i - 17)) / 7
      const x = i < 17 ? 2.27 * cos(a) : 0.46 * cos(a)
      const y = 0.54 + blink * (i < 17 ? 0.94 * sin(a) * (0.72 + 0.28 * Math.abs(sin(a))) : 0.46 * sin(a))
      const b = book[i],
        twinkle = 0.076 * cos(t * 1.42 + 2.4 * i)
      p.position.set(
        6 * interval - 1.05 + lerp(b[0], x, k) + 0.14 * (1 - show) * sin(t + i),
        (small ? 5.36 : 5.87) + lerp(b[1], y, k) + twinkle,
        1.88,
      )
      if (i === 8) pins.star.copy(p.position)
      p.scale.setScalar(show * (0.049 + 0.33 * twinkle))
      p.updateMatrix()
      points.setMatrixAt(i, p.matrix)
      if (i > 0) p.position.toArray(lines.array, (i * 2 - 1) * 3)
      if (i < n - 1) p.position.toArray(lines.array, i * 6)
    }
    if (k > 0.5) lines.setXYZ(33, lines.getX(32), lines.getY(32), lines.getZ(32))
    arc.material.opacity = 0.6 * show
    points.material.color.set(night < 0.42 ? '#bb5522' : '#fff2ad')
    arc.material.color.set(night < 0.42 ? '#aa4727' : '#ffe8a3')
    lines.needsUpdate = true
    points.instanceMatrix.needsUpdate = true
  }
}
export function accents(scene, pins) {
  const constellation = stars(scene, pins)
  pins.star = new T.Vector3()
  const droplets = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: '#bff2df', transparent: true, opacity: 0.87 }),
    100,
  )
  droplets.frustumCulled = false
  scene.add(droplets)
  const marker = new T.Mesh(
    new T.BoxGeometry(0.125, 0.391, 0.286),
    new T.MeshBasicMaterial({ color: '#ffc43e' }),
  )
  scene.add(marker)
  const p = new T.Object3D()
  return (j, t, active, night, small) => {
    constellation(j, t, active[6].value, night, small)
    const water = active[4].value
    droplets.visible = water > 0.02 && Math.abs(j - 4) < 0.69
    if (droplets.visible) {
      for (let i = 0; i < droplets.count; i++) {
        const a = i * 2.398,
          phase = (t * 1.1 + i * 0.631) % 1
        p.position.set(
          4 * interval + cos(a) * 0.42 * phase,
          water * 0.52 * phase * (1 - phase) * 4 + 0.81 * (1 - phase),
          -0.89 + 2.39 * phase,
        )
        p.scale.set(0.038, 0.068, 0.137).multiplyScalar(water * (0.78 + 0.34 * sin(a)))
        p.rotation.x = Math.atan2(0.81 + 2.08 * (phase * 2 - 1), 2.39)
        p.updateMatrix()
        droplets.setMatrixAt(i, p.matrix)
      }
      droplets.instanceMatrix.needsUpdate = true
    }
    marker.visible = !active[2].miss && Math.abs(j - 2) < 0.67
    marker.position.set(2 * interval + (active[2].value - 2) * 1.026, 2.338, -1.581)
    marker.rotation.x = 0.37 + 0.21 * sin(1.62 * t)
  }
}
