import * as T from 'three'
import { smooth, clamp } from './transfer.js'

const { PI, cos, sin, min, max } = Math

// A notched petal, cupped across its width and turned up at the tip.
function petal() {
  const path = new T.Shape()
  path.moveTo(0, 0)
  path.bezierCurveTo(-0.47, 0.31, -0.52, 1.21, -0.074, 0.977)
  path.lineTo(0, 0.884)
  path.lineTo(0.074, 0.977)
  path.bezierCurveTo(0.52, 1.21, 0.47, 0.31, 0, 0)
  const points = path.getPoints(6)
  const positions = [],
    colours = []
  for (let j = 1; j < points.length; j++) {
    for (const { x, y } of [points[j - 1], points[j], { x: 0, y: 0.5 }]) {
      positions.push(x, y, x * x * 0.68 + y * y * 0.31)
      const colour = new T.Color('#ef6178').lerp(new T.Color('#fffbe9'), smooth(-0.05, 0.92, y))
      colours.push(...colour.toArray())
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.computeVertexNormals()
  return geo
}
function branch(shape) {
  const tree = new T.Group()
  const twig = new T.CylinderGeometry(1, 1, 1, 6)
  const wood = new T.MeshLambertMaterial({ color: '#693b36' })
  const seed = new T.IcosahedronGeometry(0.88)
  const petals = [],
    buds = [],
    sticks = []
  const obj = new T.Object3D()
  const up = new T.Vector3(0, 1, 0)
  let key = 231
  const rand = () => (key = (Math.imul(key, 16807) + 81) >>> 0) / 4294967296
  function put(list, p, q, size, color) {
    obj.position.copy(p)
    obj.quaternion.copy(q)
    obj.scale.copy(size)
    obj.updateMatrix()
    list.push([obj.matrix.clone(), new T.Color(color)])
  }
  const v = (x, y, z) => new T.Vector3(x, y, z)
  const tone = ['#ffbccf', '#ffeced', '#ff8599', '#fff3ef', '#ffccd3']
  function blossom(p, r) {
    const q = new T.Quaternion().setFromEuler(
      new T.Euler(rand() * 1.95 - 0.97, rand() * 2.45 - 1.22, rand() * PI),
    )
    const c = tone[Math.floor(rand() * tone.length)]
    if (rand() > 0.76) {
      put(buds, p, q, v(0.43 * r, 0.65 * r, 0.45 * r), '#f65973')
      return
    }
    for (let i = 0; i < 5; i++) {
      const a = (2 * i * PI) / 5
      const rot = q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0.09, a)))
      put(petals, p, rot, v(r * 1.09, r, r), c)
      const core = v(0.19 * r * sin(a), 0.19 * r * cos(a), 0.32 * r)
        .applyQuaternion(q)
        .add(p)
      put(buds, core, rot, v(0.082 * r, 0.082 * r, 0.093 * r), '#ffca57')
    }
    put(buds, p, q, v(0.18 * r, 0.18 * r, 0.2 * r), '#ac2f40')
  }
  function shoot(start, direction, size, depth) {
    let p = start
    for (let j = 0; j < 5; j++) {
      const angle = direction + rand() * 0.55 - 0.275
      const end = p.clone().add(v(-size * cos(angle), size * sin(angle), size * (rand() - 0.5)))
      const d = end.clone().sub(p),
        r = size * (0.092 - j * 0.012)
      const q = new T.Quaternion().setFromUnitVectors(up, d.clone().normalize())
      put(sticks, p.clone().lerp(end, 0.5), q, v(r, d.length() + r * 0.8, r), 'white')
      if (depth && j > 0)
        shoot(
          end,
          angle + (j % 2 ? 1 : -1) * (0.51 + rand() * 0.79),
          size * (0.34 + rand() * 0.16),
          depth - 1,
        )
      if (!depth || j === 4) {
        const count = j === 4 ? 4 : 1
        for (let k = 0; k < count; k++) {
          const place = end.clone().add(v((rand() - 0.5) * 11, (rand() - 0.5) * 11, rand() * 9))
          blossom(place, 4 + rand() * 7)
        }
      }
      p = end
    }
  }
  shoot(v(0, 0, 0), 0.46, 38, 2)
  for (const [geo, items, material] of [
    [twig, sticks, wood],
    [shape, petals, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })],
    [seed, buds, new T.MeshLambertMaterial()],
  ]) {
    const batch = new T.InstancedMesh(geo, material, items.length)
    items.forEach(([m, c], j) => {
      batch.setMatrixAt(j, m)
      batch.setColorAt(j, c)
    })
    tree.add(batch)
  }
  return tree
}

export function blossoms(renderer) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 3000)
  camera.position.z = 1600
  const shape = petal(),
    tree = branch(shape)
  const sun = new T.DirectionalLight('#fff9ec', 1.83)
  sun.position.set(-2, 5, 6)
  const fill = new T.HemisphereLight('#fff5ff', '#ffefdb', 1.86)
  scene.add(tree, sun, fill)
  const loose = new T.InstancedMesh(
    shape,
    new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }),
    66,
  )
  loose.frustumCulled = false
  for (let i = 0; i < loose.count; i++) loose.setColorAt(i, new T.Color(i % 3 ? '#ffaebe' : '#ff6f95'))
  scene.add(loose)
  const item = new T.Object3D()
  let mx = 0,
    my = 0,
    gust = 0,
    stamp = -10000,
    source
  addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX
      my = e.clientY
      gust = Math.min(2, gust + 0.005 * Math.hypot(e.movementX, e.movementY))
    },
    { passive: true },
  )
  return {
    release(index) {
      source = index
      stamp = performance.now() / 1000
    },
    draw(t, transfer, positions, visited) {
      const { flight, progress: f, small, reduce, index, evening } = transfer
      const w = innerWidth,
        h = innerHeight
      const hero = flight < 1
      const flying = hero ? smooth(0, 0.18, flight) * (1 - smooth(0.69, 0.86, flight)) : 0
      const station = hero
        ? 0
        : reduce
          ? Math.abs(positions[index].top) < Math.abs(positions[index + 1].top)
            ? index
            : index + 1
          : f > 0.55
            ? index + 1
            : index
      const box = positions[station],
        left = box.left < w * 0.24 && !small
      const center = box.left + box.width * 0.5
      const home = hero ? 1 - smooth(0.003, 0.132, flight) : 0
      const arrive =
        !hero && station > 0
          ? reduce
            ? 1
            : station > index
              ? smooth(0.704, 0.937, f)
              : 1 - smooth(0.025, 0.35, f)
          : 0
      const landing = station === 8
      let scale = 0
      gust *= 0.907
      const wind = reduce ? 0 : Math.sin(0.9 * t) * 0.026 + gust * 0.033
      const sway = wind + sin(1.57 * t) * 0.016
      if (home > 0) {
        scale = home * (small ? min(w / 900, h / 1850) : min(w / 1550, h / 960))
        tree.position.set(w * 1.024, h * (small ? 0.52 : 0.663), 70)
        tree.rotation.set(0.04, 0.18 + wind, (small ? 0.21 : -0.18) + sway)
      } else if (arrive > 0) {
        const sign = left ? -1 : 1
        const height = landing ? 0.6 : 0.385
        scale = box.width * (landing ? 0.00114 : 0.00098) * arrive
        tree.position.set(
          landing ? w + 4 : center + sign * box.width * 0.41,
          h - box.top - box.width * height,
          70,
        )
        tree.rotation.set(0.14, 0.05 + sway, (landing ? -0.21 : -sign * 0.45) + sway)
      }
      tree.visible = scale > 0.005
      tree.scale.set(!hero && left ? -scale : scale, scale, scale)
      sun.intensity = 1.82 - 0.48 * evening
      fill.intensity = 1.87 - 0.43 * evening
      const travel = hero ? flight : index + f
      const spread = landing ? visited.filter(Boolean).length : 0
      const elapsed = t - stamp
      loose.count = 0
      if (!reduce) {
        const burst = elapsed >= 0 && elapsed < 1.85 && source === station
        const count = small ? 14 : 23
        for (let j = 0; j < count + (burst ? 30 : 0); j++) {
          const a = 2.39 * j
          let x, y, k, rot
          if (j < count) {
            const u = (t * (0.042 + 0.012 * cos(a)) + j * 0.616 + travel * 0.84) % 1
            const v = (t * 0.067 + j * 0.383 + travel * 0.61) % 1
            x = hero ? w * (1.05 - u * (0.59 + 0.56 * flying)) : center + box.width * (0.57 - u * 1.14)
            y = hero ? h * (0.24 + v * 0.67) : box.top + box.width * (0.06 + 0.84 * v)
            const lift = hero ? max(home, flying) : max(arrive, 0.75 * sin(f * PI))
            if (!hero && arrive < 0.25) {
              x += (w * 0.5 - center) * (1 - arrive * 4)
              y += (transfer.midY - box.top - box.width * 0.5) * (1 - arrive * 4)
            }
            const avoid = hero
              ? 1
              : smooth(0.15, 0.48, Math.hypot((x - center) / box.width, (y - box.top) / box.width - 0.5))
            k =
              lift *
              (0.17 + 0.83 * avoid) *
              sin(PI * u) *
              sin(PI * v) *
              (small ? 12 : 18) *
              (1 + flying * 1.27 + 0.42 * sin(a) + spread * 0.06)
            rot = a + t * 1.74 + 5 * travel
            y += sin(u * 5 + rot * 0.4) * k * 2
          } else {
            const u = clamp((elapsed - 0.18 * (1 + sin(a))) / 1.45)
            x = center + box.width * (0.51 * cos(a) * u - 0.21 * u * u)
            y = box.top + box.width * 0.45 + box.width * (0.26 * sin(a) * u - 0.5 * u + 0.82 * u * u)
            k = (small ? 11 : 17) * sin(PI * u)
            rot = a + u * 6
          }
          // Let a subset of petals trace the very same paths as the tips
          // of the aircraft. The others drift with the local breeze.
          if (transfer.wake && j < 12) {
            const u = (j * 0.618 + t * 0.32 + travel * 0.27) % 1
            const p = transfer.wake(j, u)
            const follow = hero ? flying : smooth(0.23, 0.36, f) * (1 - smooth(0.69, 0.808, f))
            const spiral = rot + u * 5
            x += (p.x + sin(spiral) * u * 58 - x) * follow
            y += (h - p.y + cos(spiral) * u * 42 - y) * follow
            k = k * (1 - follow) + (small ? 8 : 12) * follow * sin(PI * u) * (1.15 + 0.46 * sin(a))
          }
          const power = gust * max(0, 1 - Math.hypot(mx - x, my - y) / 245)
          x += power * 32 * sin(a)
          y -= power * 48
          if (k < 0.6) continue
          item.position.set(x, h - y, 180)
          item.scale.set(k * 0.89, k * 1.34, k)
          item.rotation.set(0.76 * sin(rot), rot * 0.77, rot)
          item.updateMatrix()
          loose.setMatrixAt(loose.count++, item.matrix)
        }
        loose.instanceMatrix.needsUpdate = true
      }
      if (!loose.count && !tree.visible) return
      camera.right = w
      camera.top = h
      camera.updateProjectionMatrix()
      renderer.setScissorTest(false)
      renderer.setViewport(0, reduce ? scrollY * (hero ? 1 : 0) : 0, w, h)
      renderer.clearDepth()
      renderer.render(scene, camera)
    },
  }
}
