import * as T from 'three'
import { makeDelhi } from './delhi.js'
import { clamp, smooth, lerp } from './transfer.js'

const { PI, sin, min } = Math

// Each wing has a printed top, a return fold and a deep central keel.
// Local -Z points to the nose, +Y is the top of the sheet.
export function airframe() {
  const plane = new T.Group()
  const nose = [0, 0, -1.56]
  const folds = []
  function facet(points, color, map) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute([0, 0.5, 1, 0, 1, 1], 2))
    geo.computeVertexNormals()
    const material = new T.MeshLambertMaterial({ color, map: map || null, side: T.DoubleSide })
    const face = new T.Mesh(geo, material)
    plane.add(face)
    return face
  }
  for (const side of [-1, 1]) {
    const ridge = [0.085 * side, 0.028, 0.58],
      tip = [side * 1.23, 0.22, 1.02],
      keel = [0, -0.41, 0.69]
    const paper = document.createElement('canvas')
    paper.width = 1024
    paper.height = 512
    const c = paper.getContext('2d')
    const ink = c.createLinearGradient(0, 0, 1024, 512)
    ink.addColorStop(0, '#ffa451')
    ink.addColorStop(0.56, side === 1 ? '#ff5815' : '#ff8128')
    ink.addColorStop(1, side === 1 ? '#ff4206' : '#eb4b0f')
    c.fillStyle = ink
    c.fillRect(0, 0, 1024, 512)
    c.fillStyle = '#fff3d6'
    c.fillRect(843, 0, 38, 512)
    c.fillRect(893, 0, 12, 512)
    c.fillStyle = '#202025'
    c.fillRect(996, 0, 28, 512)
    c.fillRect(0, 505, 1024, 7)
    c.strokeStyle = '#762c1666'
    c.lineWidth = 2
    c.setLineDash([8, 6])
    c.beginPath()
    c.moveTo(0, 256)
    c.lineTo(1024, 14)
    c.stroke()
    c.save()
    c.translate(743, 267)
    c.scale(1, side)
    c.rotate(-0.06)
    c.fillStyle = '#251f1f'
    c.font = 'bold 44px monospace'
    c.textAlign = 'center'
    if (side === 1) c.fillText('MM–01', 0, 17)
    else {
      c.strokeStyle = '#231c1b'
      c.setLineDash([])
      c.lineWidth = 8
      c.beginPath()
      c.moveTo(-29, 23)
      c.lineTo(-29, -14)
      c.lineTo(0, 12)
      c.lineTo(29, -14)
      c.lineTo(29, 23)
      c.stroke()
      c.beginPath()
      c.arc(0, -16, 6, 0, 2 * PI)
      c.fill()
    }
    c.restore()
    const map = new T.CanvasTexture(paper)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const wings = [facet([nose, ridge, tip], 'white', map)]
    facet([nose, keel, ridge], side === 1 ? '#a92c10' : '#bc3510')
    wings.push(facet([nose, tip, [side * 0.56, 0.025, 0.483]], '#e43706'))
    wings.push(facet([nose, [side * 0.56, 0.025, 0.483], ridge], '#ffb05c'))
    // A hinge along the actual crease keeps the spine joined as the plane
    // folds up to enter the printer. Both wings turn around the nose.
    const pivot = new T.Vector3(...nose)
    const axis = new T.Vector3(...ridge).sub(pivot).normalize()
    for (const wing of wings) {
      wing.position.copy(pivot)
      wing.geometry.translate(-pivot.x, -pivot.y, -pivot.z)
    }
    folds.push((amount) => {
      for (const wing of wings) wing.quaternion.setFromAxisAngle(axis, side * amount * 1.36)
    })
    facet([nose, [side * 0.006, -0.39, 0.67], [side * 0.056, -0.027, 0.568]], '#511d1a')
  }
  plane.fold = (amount) => folds.forEach((fn) => fn(amount))
  return plane
}

export function ribbon(color, opacity, dashed) {
  const material = dashed
    ? new T.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 6, gapSize: 6 })
    : new T.LineBasicMaterial({ color, transparent: true, opacity })
  const geo = new T.BufferGeometry()
  const points = new T.BufferAttribute(new Float32Array(3 * 101), 3)
  geo.setAttribute('position', points)
  const distances = new T.BufferAttribute(new Float32Array(101), 1)
  if (dashed) geo.setAttribute('lineDistance', distances)
  const line = new T.Line(geo, material)
  line.frustumCulled = false
  return {
    line,
    draw(path, alpha) {
      material.opacity = opacity * alpha
      line.visible = alpha > 0.001
      if (!line.visible) return
      const v = new T.Vector3()
      for (let i = 0; i <= 100; i++) {
        path.getPoint(i / 100, v)
        points.setXYZ(i, v.x, v.y, -800)
        if (dashed && i) {
          const length = Math.hypot(v.x - points.getX(i - 1), v.y - points.getY(i - 1))
          distances.setX(i, distances.getX(i - 1) + length)
        }
      }
      points.needsUpdate = true
      if (dashed) distances.needsUpdate = true
    },
  }
}

// Shared overlay in viewport coordinates. It can fly between world cameras,
// settle into the printer and rejoin the sheet on each subsequent transfer.
export function makeFlight(renderer) {
  const sky = makeDelhi(renderer)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 5000)
  cam.position.z = 2600
  const plane = airframe()
  const gate = new T.Plane()
  scene.add(plane)
  const key = new T.DirectionalLight('#fff5eb', 2.6)
  key.position.set(-3, 6, 4)
  scene.add(key, new T.HemisphereLight('#fffaff', '#ffc1a4', 1.59))
  const path = ribbon('#492e29', 0.76, true)
  const trailPoint = new T.Vector3()
  const vapor = [ribbon('#fff7dc', 0.95), ribbon('#fff7dc', 0.9)]
  scene.add(path.line, ...vapor.map((v) => v.line))
  const vector = (x, y) => new T.Vector3(x, innerHeight - y, 0)
  function draw(t, transfer, edge) {
    const { flight: f, small, index, progress, reduce } = transfer
    const w = innerWidth,
      h = innerHeight
    const intro = f < 1
    const hop = !reduce && progress > 0.23 && progress < 0.808
    if (!intro && !hop) return
    let x, y, size, rx, ry, rz
    const { bank, roll, steering } = transfer
    path.line.material.color.set('#492e29').lerp(new T.Color('#ffdcb3'), transfer.evening)
    plane.fold(intro ? smooth(0.832, 0.915, f) : 0)
    if (intro) {
      const portrait = small && h >= w
      const launch = smooth(0.005, 0.22, f),
        chase = smooth(0.21, 0.49, f),
        climb = smooth(0.59, 0.82, f),
        land = smooth(0.796, 0.959, f)
      const homeX = portrait ? 0.468 : 0.73,
        homeY = portrait ? 0.535 : 0.313
      x = lerp(homeX, 0.616, launch) - chase * 0.12 + 0.053 * sin(f * 17) * launch + 0.163 * climb
      y = lerp(homeY, 0.662, launch) - 0.052 * sin(f * 19) * launch - 0.29 * climb
      // Keep a narrower control envelope while the camera passes through
      // the opening. Ease back to the printer's exact feed position.
      x += steering * (0.115 - 0.075 * smooth(0.305, 0.467, f) * (1 - smooth(0.59, 0.73, f)))
      y -= Math.abs(steering) * 0.04
      const hover = sin(1.21 * t) * 0.009
      size = lerp(
        portrait ? min(0.277 * w, 0.162 * h) : min(0.148 * w, 0.25 * h),
        min(0.145 * w, 0.151 * h),
        launch,
      )
      size *= 1 - 0.23 * chase + 0.57 * climb
      size *= 1 - 0.39 * smooth(0.814, 0.931, f)
      const slot = edge.lip ? edge.lip[0].clone().lerp(edge.lip[1], 0.5) : vector(edge.x, edge.y)
      x = lerp(x * w, slot.x, smooth(0.79, 0.91, f))
      y = lerp((y + hover) * h, h - slot.y, land) + size * (2 * smooth(0.895, 0.961, f) - 0.33 * land)
      // Clip the folded plane at exactly the same angled lip that prints
      // the receipt. Reversing the scroll extracts it along the same crease.
      if (f > 0.835 && edge.lip) {
        const [a, b] = edge.lip
        const n = new T.Vector3(a.y - b.y, b.x - a.x, 0).normalize()
        if (n.y < 0) n.negate()
        gate.setFromNormalAndCoplanarPoint(n, slot)
        renderer.clippingPlanes = [gate]
      }
      if (f >= 0.961) size = 0
      rx = 0.565 + 0.082 * sin(t * 0.75) + 0.12 * launch - 0.36 * climb
      ry = -0.29 * steering + 1.07 * (1 - launch) + 0.44 * sin(f * 16) * launch - 0.6 * climb
      rz =
        -0.195 +
        0.038 * sin(1.17 * t) +
        0.22 * launch -
        0.54 * sin(f * 17) * launch +
        bank -
        0.51 * steering +
        roll * PI * 2 +
        2 * PI * smooth(0.62, 0.819, f)
      const dive = smooth(0.808, 0.917, f)
      rx = lerp(rx, 1.18, dive)
      ry = lerp(ry, 0, dive)
      // Preserve completed rotations when matching the slot. Otherwise
      // interpolating back to pi unwinds the entire roll during landing.
      rz = lerp(rz, 3 * PI + roll * 2 * PI + 0.166, dive)
      plane.rotation.set(rx, ry, rz, 'ZXY')
      plane.position.set(x, h - y, 0)
      plane.scale.setScalar(size)
      const back = plane.localToWorld(new T.Vector3(0, -0.15, 0.56))
      const sweep = portrait ? 0.24 : 0.131
      path.draw(
        new T.CatmullRomCurve3([
          back,
          vector(x + sweep * w, y + 0.114 * h),
          vector(x + sweep * w * 1.55, y + 0.205 * h),
          vector(x + sweep * w * 1.42, y + 0.23 * h),
          vector(x + sweep * w * 1.21, y + 0.142 * h),
          vector(1.08 * w, y - 0.058 * h),
        ]),
        1 - launch,
      )
      const streams = []
      vapor.forEach((v, j) => {
        const sign = j ? 1 : -1
        const tip = plane.localToWorld(new T.Vector3(sign * 1.23, 0.22, 1.02))
        const drift = w * 0.235 * sin(f * 18)
        const stream = new T.CubicBezierCurve3(
          tip,
          vector(tip.x + drift * 0.36 + sign * w * 0.06, h - tip.y + 0.165 * h),
          vector(x - drift + sign * w * 0.29, 1.03 * h),
          vector(x + drift + sign * w * 0.37, h * 1.34),
        )
        streams.push(stream)
        v.draw(stream, launch * (1 - land))
      })
      transfer.wake = (j, u) => streams[j % 2].getPoint(u * 0.86, trailPoint)
    } else {
      const u = clamp((progress - 0.23) / 0.578)
      const dir = small ? -1 : Math.sign(transfer.b.left - transfer.a.left)
      const ax = transfer.a.left + transfer.a.width * 0.5
      const bx = transfer.b.left + transfer.b.width * 0.5
      const by = transfer.b.top + transfer.b.width * 0.226
      const mid = transfer.midY
      const route = new T.CatmullRomCurve3([
        vector(small ? w * 0.94 : ax, mid - h * 0.43),
        vector(small ? w * 0.94 : ax - dir * w * 0.125, mid - h * 0.115),
        vector(
          small ? w * (0.25 + 0.09 * (index % 2)) : w * 0.49,
          mid + (small ? 0.166 : index % 2 ? 0.192 : -0.194) * h,
        ),
        vector(small ? w * 0.69 : bx + dir * w * 0.139, mid + h * 0.178),
        vector(bx, by),
      ])
      transfer.wake = (j, k) => route.getPoint(u * (1 - 0.74 * k), trailPoint)
      const p = route.getPoint(u),
        d = route.getTangent(u)
      size = min(w * 0.05, h * 0.078) * sin(u * PI) ** 0.76
      plane.position.copy(p)
      plane.scale.setScalar(size)
      plane.rotation.set(0.7, 0.35, Math.atan2(d.y, d.x) - PI * 0.5 - 0.48, 'ZXY')
      path.draw({ getPoint: (k, v) => route.getPoint(k * u, v) }, sin(PI * u))
      vapor.forEach((v) => (v.line.visible = false))
    }
    cam.right = w
    cam.top = h
    cam.updateProjectionMatrix()
    renderer.setViewport(0, reduce ? scrollY : 0, w, h)
    renderer.setScissorTest(false)
    renderer.clearDepth()
    renderer.render(scene, cam)
    renderer.clippingPlanes = []
  }
  return { sky, draw }
}
