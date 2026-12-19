import { stitch } from './thread.js'
import { accents } from './accents.js'
import * as T from 'three'
import { airframe, ribbon } from '../flight.js'
import { makeDelhi } from '../delhi.js'
import { buildBank, interval } from './bank.js'
import { water } from './water.js'
import { smooth, lerp } from './journey.js'

const { sin, cos, PI, min, max } = Math
const v = (x, y, z) => new T.Vector3(x, y, z)
function flightPath(renderer) {
  const sky = makeDelhi(renderer)
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 5000)
  cam.position.z = 2200
  const plane = airframe(),
    sun = new T.DirectionalLight('#fff5db', 2.48)
  sun.position.set(-3, 6, 4)
  const trail = ribbon('#563322', 0.63, true),
    vapor = [ribbon('#fff5dc', 0.82), ribbon('#fff5dc', 0.82)]
  scene.add(
    sun,
    new T.HemisphereLight('#fff4f1', '#ffc39d', 1.74),
    plane,
    trail.line,
    ...vapor.map((x) => x.line),
  )
  function soar(t, { flight: f, steering, roll, bank, small, evening, reduce }, slot, px) {
    const w = innerWidth,
      h = innerHeight
    const launch = smooth(0.008, 0.22, f),
      chase = smooth(0.21, 0.49, f),
      climb = smooth(0.59, 0.759, f),
      land = smooth(0.736, 0.835, f)
    let x =
      lerp(small ? 0.469 : 0.733, 0.616, launch) - chase * 0.12 + 0.053 * sin(f * 17) * launch + 0.163 * climb
    let y = lerp(small ? 0.542 : 0.349, 0.662, launch) - 0.052 * sin(f * 19) * launch - 0.29 * climb
    x += steering * (0.113 - 0.07 * smooth(0.305, 0.467, f) * (1 - smooth(0.59, 0.73, f)))
    y -= Math.abs(steering) * 0.04
    let size = lerp(
      small ? min(0.27 * w, 0.15 * h) : min(0.149 * w, 0.237 * h),
      min(0.145 * w, 0.151 * h),
      launch,
    )
    size *= 1 - 0.23 * chase + 0.34 * climb
    size = lerp(size, px, land)
    x = lerp(x * w, slot.x - 0.22 * px, land)
    y = lerp((y + 0.009 * sin(t * 1.21)) * h, slot.y, land)
    const rx = 0.565 + 0.082 * sin(t * 0.75) + 0.12 * launch - 0.36 * climb
    const ry = -0.29 * steering + 1.07 * (1 - launch) + 0.44 * sin(f * 16) * launch - 0.6 * climb
    const rz =
      -0.195 +
      0.038 * sin(t * 1.17) +
      0.22 * launch -
      0.54 * sin(f * 17) * launch +
      bank -
      0.51 * steering +
      roll * PI * 2
    plane.rotation.set(lerp(rx, 0, land), lerp(ry, -PI * 0.5, land), lerp(rz, roll * PI * 2, land), 'ZXY')
    plane.position.set(x, h - y, 0)
    plane.fold(smooth(0.742, 0.833, f))
    plane.scale.setScalar(size)
    // Keep the silhouette solid while the folded wings become the hull.
    const handoff = smooth(0.827, 0.865, f)
    for (const part of plane.children) {
      part.material.transparent = handoff > 0
      part.material.opacity = 1 - handoff
    }
    const start = plane.localToWorld(v(0, -0.16, 0.56)),
      s = small ? 0.24 : 0.134
    trail.line.material.color.set('#533028').lerp(new T.Color('#ffe3b2'), evening)
    trail.draw(
      new T.CatmullRomCurve3([
        start,
        v(x + s * w, h - y - 0.116 * h, 0),
        v(x + s * w * 1.52, h - y - 0.196 * h, 0),
        v(x + s * w * 1.35, h - y - 0.239 * h, 0),
        v(x + s * w * 1.18, h - y - 0.146 * h, 0),
        v(1.1 * w, h - y + 0.039 * h, 0),
      ]),
      1 - launch,
    )
    vapor.forEach((line, j) => {
      const a = j ? 1 : -1,
        tip = plane.localToWorld(v(a * 1.23, 0.22, 1.02)),
        drift = w * 0.235 * sin(f * 18)
      line.draw(
        new T.CubicBezierCurve3(
          tip,
          v(tip.x + drift * 0.36 + a * w * 0.06, tip.y - 0.165 * h, 0),
          v(x - drift + a * w * 0.29, -0.03 * h, 0),
          v(x + drift + a * w * 0.37, -0.34 * h, 0),
        ),
        launch * (1 - smooth(0.63, 0.792, f)),
      )
    })
    cam.right = w
    cam.top = h
    cam.updateProjectionMatrix()
    renderer.setViewport(0, reduce ? scrollY : 0, w, h)
    renderer.clearDepth()
    renderer.render(scene, cam)
  }
  return { sky, soar }
}

// Each half of the hull opens around its keel. The central peak and two
// folded lips meet on the same long crease as the plane's folded wings.
function skiff(scene, orange = true) {
  const group = new T.Group()
  scene.add(group)
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(3 * 3 * 20), 3)
  const ink = []
  for (let j = 0; j < 2; j++)
    for (const c of orange
      ? [
          '#ed4116',
          '#ff681a',
          '#ff9742',
          '#ac2d18',
          '#d43b0a',
          '#ffba60',
          '#fe701b',
          '#fff0ad',
          '#fff0ad',
          '#ff8726',
        ]
      : [
          '#e4824a',
          '#fff1be',
          '#fff7d9',
          '#a8482f',
          '#c26e3e',
          '#edb773',
          '#fff4d4',
          '#ec874c',
          '#ec874c',
          '#ffa758',
        ]) {
      const color = new T.Color(c)
      for (let k = 0; k < 3; k++) ink.push(color.r, color.g, color.b)
    }
  geo.setAttribute('position', positions)
  geo.setAttribute('color', new T.Float32BufferAttribute(ink, 3))
  const body = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  body.frustumCulled = false
  group.add(body)
  let last = -1
  function fold(k, alpha = 1) {
    body.material.transparent = alpha < 1
    body.material.opacity = alpha
    if (last === k) return
    last = k
    let n = 0
    const tri = (...points) => points.forEach((a) => positions.setXYZ(n++, ...a))
    for (const a of [-1, 1]) {
      // Start at the projected nose, wingtip and keel of the closed
      // aeroplane. Lift the bow and pull the two gunwales apart before
      // the centre crease rises. No frame ever collapses to a line.
      const lift = sin(k * PI * 0.5)
      const spread = sin(k * PI * 0.5) ** 0.75
      const l = [lerp(-1.34, -1.48, k), lerp(1.38, 0.734, k), 0]
      const r = [1.48, 0.734 * lift, 0]
      const nose = [lerp(0.89, 0.807, lift), -0.118 * (1 - lift), a * 0.027 * k]
      const tail = [lerp(-1.005, -0.807, k), -0.47 * (1 - k), a * 0.027 * k]
      const rim = [lerp(-0.91, 0, k), lerp(0.04, 0.412, k), a * (0.076 + 0.463 * spread)]
      const top = [lerp(-1.34, 0, k), lerp(1.38, 1.217, k) + 0.205 * sin(k * PI), 0]
      const seam = [0, lerp(-0.27, 0.003, lift), a * 0.034 * k]
      const front = [lerp(-1.005, -0.85, k), lerp(-0.47, 0.156, k), 0]
      const back = [lerp(1.48, 0.85, k), 0.156 * k, 0]
      tri(l, tail, rim)
      tri(tail, nose, rim)
      tri(rim, nose, r)
      tri(l, front, tail)
      tri(nose, back, r)
      tri(front, top, seam)
      tri(seam, top, back)
      const hem = [rim[0], rim[1] - 0.043 * k, rim[2] + 0.021 * a * k]
      tri(l, rim, hem)
      tri(r, hem, rim)
      tri(front, seam, back)
    }
    positions.needsUpdate = true
  }
  fold(1)
  return { group, fold }
}
function floatLights(scene) {
  const points = []
  const joined = []

  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [u, a] of [
    [0, 1],
    [0.1, 0.74],
    [0.23, 0.33],
    [0.6, 0.094],
    [1, 0],
  ])
    g.addColorStop(u, 'rgba(255,163,45,' + a + ')')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 96, 96)
  const aura = new T.SpriteMaterial({
    map: new T.CanvasTexture(c),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const wick = new T.MeshBasicMaterial({ color: '#fff8af' })
  const paper = new T.MeshBasicMaterial({ color: '#ff982c' })
  const rim = new T.MeshBasicMaterial({ color: '#92371d' })
  const geo = new T.CylinderGeometry(0.132, 0.111, 0.272, 10)
  const lip = new T.CylinderGeometry(0.137, 0.137, 0.029, 10)
  for (let j = 0; j < 44; j++) {
    const b = new T.Group(),
      lantern = new T.Mesh(geo, paper),
      halo = new T.Sprite(aura)
    b.add(lantern, halo)
    halo.scale.setScalar(1.38)
    for (const a of [-1, 1]) {
      const edge = new T.Mesh(lip, rim)
      edge.position.y = a * 0.138
      b.add(edge)
    }
    const flame = new T.Mesh(new T.SphereGeometry(0.082, 8, 5), wick)
    flame.position.z = 0.091
    b.add(flame)
    points.push(b)
    scene.add(b)
  }
  return (t, x, journey, visited, lights, night, reduce) => {
    const arrival = smooth(6.17, 6.96, journey)
    for (const [j, b] of points.entries()) {
      const a = j * 2.394
      b.visible = j < 5 ? visited[j] : arrival > 0 && j < 24 + lights.length
      if (!b.visible) continue
      const lit = j >= 24 ? lights[j - 24] : null,
        age = lit ? t - lit.start : 0
      const k = lit && !reduce ? min(age / 1.56, 1) : 1
      if (j < 5) {
        b.position.set(
          x - 1.54 - j * 0.668 + 0.15 * sin(t + j),
          0.213 + 0.039 * sin(2 * t + a),
          4.83 + 0.49 * cos(t * 0.71 + a),
        )
        joined[j] ??= t
        b.scale.setScalar((0.87 + 0.16 * night) * (reduce ? 1 : smooth(0, 0.72, t - joined[j])))
      } else if (lit) {
        b.position.set(x + lit.x + age * 0.083, 0.32 + age * 0.58, 4.24 + sin(t * 0.44 + j))
        b.scale.setScalar((0.34 + smooth(0, 0.5, k)) * (1 - smooth(13, 19, age)))
      } else {
        const distance = 1.8 + sin(a * 45) * 1.62
        b.position.set(
          x + sin(a) * 5.913 + 0.26 * sin(0.72 * t + j),
          0.35 + (j % 2 ? 0 : distance * 1.826) + 0.084 * sin(0.84 * t + a),
          2.4 + distance * 1.637,
        )
        b.scale.setScalar(arrival * (0.52 + 0.695 * sin(8.87 * a) ** 2))
      }
      b.rotation.z = 0.1 * cos(t + a)
    }
  }
}

function birds(scene) {
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [
        0, 0, 0, 0.12, 0.013, 0.03, 0.259, 0.089, -0.008, 0.035, 0.014, 0.006, 0.11, 0.055, 0.089, 0.259,
        0.089, -0.008,
      ],
      3,
    ),
  )
  const mesh = new T.InstancedMesh(
    geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#432c37' }),
    26,
  )
  const obj = new T.Object3D()
  mesh.frustumCulled = false
  scene.add(mesh)
  return (t, x, day) => {
    mesh.visible = day < 0.78
    for (let j = 0; j < 13; j++) {
      for (let k = 0; k < 2; k++) {
        const a = j * 2.31
        obj.position.set(
          x + ((j * 9 + t * 0.48) % 17) - 8.5,
          5.24 + 0.82 * sin(a * 12) + 0.49 * cos(0.43 * t + a),
          -2.4 + 0.59 * sin(a),
        )
        obj.rotation.set(-0.21, PI * k, 0.77 * cos(t * 3.48 + a))
        obj.scale.setScalar(0.47 + 0.15 * sin(a))
        obj.updateMatrix()
        mesh.setMatrixAt(j * 2 + k, obj.matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }
}

export function voyage(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.setClearColor(0, 0)
  renderer.autoClear = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  const flight = flightPath(renderer),
    waterway = water(renderer)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.2, 66),
    reflection = camera.clone()
  const skyLight = new T.HemisphereLight('#fffce9', '#ffb68a', 1.73)
  const key = new T.DirectionalLight('#ffe1a3', 2.4)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.00042
  key.shadow.radius = 2
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 0.1, far: 53 })
  key.shadow.camera.updateProjectionMatrix()
  scene.add(skyLight, key, key.target)
  scene.fog = new T.Fog('#ffe195', 32.7, 46)
  const pins = {
    bow: v(),
    skiff0: v(),
    skiff1: v(),
    clinic: v(interval, 2.43, -1.72),
    inlet: v(4 * interval, 0.79, -0.83),
    dial: v(6 * interval, 2.31, -1.22),
  }
  const thread = stitch(renderer, pins)
  const bank = buildBank(scene, pins),
    skiff0 = skiff(scene),
    flock = birds(scene),
    glow = floatLights(scene)
  const twins = [skiff(scene, false), skiff(scene, false)]
  const echoes = new T.Group()
  scene.add(echoes)
  const wave = new T.TorusGeometry(1, 0.014, 4, 80)
  for (let i = 0; i < 5; i++) {
    const ring = new T.Mesh(
      wave,
      new T.MeshBasicMaterial({ color: '#ffecaa', transparent: true, depthWrite: false }),
    )
    ring.rotation.x = PI * 0.5
    echoes.add(ring)
  }
  const animate = accents(scene, pins)
  const lights = []
  let lastShadow = -10,
    prevHour = -1
  const slot = new T.Vector2(),
    sun = new T.Vector2(),
    boat = new T.Vector2(),
    tint = new T.Vector3()
  function resize() {
    renderer.setPixelRatio(min(devicePixelRatio, 2, Math.sqrt(2600000 / (innerWidth * innerHeight))))
    renderer.setSize(innerWidth, innerHeight, false)
  }
  resize()
  return {
    resize,
    pick: thread.pick,
    pull: thread.pull,
    ripple(x, y, t) {
      waterway.ripple(x, y, t)
    },
    launch(t, x = 0) {
      if (lights.length === 20) lights.shift()
      lights.push({ start: t, x })
    },
    render(t, state, active, visited, postcard = false) {
      const { journey: j, flight: f, evening: night, hour, small, drag, look, paper, viewHeight } = state
      const w = innerWidth,
        h = innerHeight
      renderer.setViewport(0, 0, w, h)
      renderer.setScissorTest(false)
      renderer.clear()
      if (f < 0.796) flight.sky(min(f, 0.82), t, state.reduce ? scrollY : 0, state)
      let pixelScale = 1
      if (f > 0.717) {
        const alpha = smooth(0.717, 0.796, f)
        const vh = Math.round(lerp(h, viewHeight, smooth(0.796, 0.922, f)))
        const ar = w / vh
        const transit = sin(PI * j) ** 2
        const interlude = 1 - smooth(0.836, 1, f)
        const pitch = 0.227 + 0.184 * transit + 0.173 * interlude + 0.052 * look.y
        const theta = 0.196 * cos(j * PI) + 0.21 * sin(j * PI * 2) + 0.081 * look.x + drag
        const height =
          (small ? max(12.23, 11.2 / ar) : max(13.06, 16.77 / ar)) * (1 + 0.235 * transit + interlude * 0.26)
        const base = j * interval
        const x = base + smooth(4.74, 4.99, j) * (1 - smooth(5.01, 5.26, j)) * (active[5].value - 1) * 0.782
        const horizon = lerp(0.45, small ? 0.348 : 0.373, smooth(0.786, 0.987, f))
        const offsetX = small ? 0 : lerp(0.106, 0.425, smooth(0.842, 0.988, f)) - 0.37 * transit
        pixelScale = vh / height
        for (const lens of [camera, reflection]) {
          const up = lens === camera ? 1 : -1
          lens.position.set(
            x + sin(theta) * cos(pitch) * 33,
            up * 33 * sin(pitch),
            cos(theta) * cos(pitch) * 33,
          )
          lens.lookAt(x, 0, 0)
          lens.top = height * 0.5
          lens.bottom = -lens.top
          lens.right = lens.top * ar
          lens.left = -lens.right
          lens.updateProjectionMatrix()
          lens.projectionMatrix.elements[12] = offsetX
          lens.projectionMatrix.elements[13] = up * (horizon * 2 - 1)
          lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
          lens.updateMatrixWorld()
        }
        const daylight = smooth(7.4, 11.8, hour) * (1 - smooth(13, 17.46, hour))
        const sunX = lerp(-8.7, 9.7, smooth(8, 17, hour))
        key.position.set(x + sunX, 7.3 + daylight * 9.8, 4.55)
        key.target.position.set(x, 0, -1.6)
        key.color.set('#ffdb97').lerp(new T.Color('#fff7e4'), daylight).lerp(new T.Color('#909fe1'), night)
        key.intensity = 2.46 - 1.38 * night
        skyLight.intensity = 1.741 - 0.92 * night
        skyLight.color.set('#fff4e3').lerp(new T.Color('#988bd0'), night)
        skyLight.groundColor.set('#ed9263').lerp(new T.Color('#a2566e'), night)
        scene.fog.color
          .set('#ffe2ad')
          .lerp(new T.Color('#ffbd97'), 1 - daylight)
          .lerp(new T.Color('#6e547e'), night)
        scene.fog.near = 33.4 - 0.88 * transit
        if (Math.abs(lastShadow - x) > 0.027 || Math.abs(prevHour - hour) > 0.022) {
          renderer.shadowMap.needsUpdate = true
          lastShadow = x
          prevHour = hour
        }
        bank(j, active, night, theta, pitch, t)
        animate(j, t, active, night, small)
        flock(t, x, night)
        glow(t, x, j, visited, lights, night, state.reduce)
        const hull = skiff0.group
        const open = smooth(0.842, 0.953, f),
          landing = smooth(0.866, 0.969, f)
        hull.visible = f > 0.817
        const bx = x + sin(theta) * 6.4 + 0.047 * sin(0.76 * t) + 0.81 * look.x + sin(j * PI * 2) * 0.473
        hull.position.set(
          bx,
          0.025 + 0.041 * sin(t * 1.68) + (1 - landing) * 3.296,
          cos(theta) * 6.479 + look.y * 0.409,
        )
        hull.rotation.set(
          0.035 * sin(t * 1.324),
          theta + open * (0.196 + 0.128 * cos(t * 0.7) + 0.722 * drag),
          0.049 * sin(t * 1.608) * open,
        )
        hull.scale.setScalar(1.184 + 0.13 * transit)
        skiff0.fold(open, smooth(0.817, 0.839, f))
        pins.bow
          .set(-1.47, 0.734, 0)
          .applyEuler(hull.rotation)
          .multiplyScalar(hull.scale.x)
          .add(hull.position)
        const projected = hull.position.clone().project(camera)
        boat.set(0.5 + 0.5 * projected.x, 0.5 + 0.5 * projected.y)
        slot.set(boat.x * w, (1 - boat.y) * vh)
        twins.forEach(({ group }, i) => {
          const k = i ? 1 : -1
          group.visible = j > 0.38 && j < 1.64
          group.position.set(
            interval + k * (0.609 + active[1].value * 1.275),
            0.056 + 0.03 * sin(t * 2 + i),
            2.39 + k * 0.365,
          )
          group.rotation.set(0.03, k * (0.17 + active[1].value * 0.34), 0.05 * sin(t * 1.97 + i))
          group.scale.setScalar(0.481)
          pins['skiff' + i].copy(group.position).y += 0.45
        })
        echoes.visible = j > 2.39 && j < 4.6
        echoes.position.set(Math.round(j) * interval, 0.078, 2.36)
        echoes.children.forEach((ring, i) => {
          const u = (i / 5 + t * 0.249) % 1
          const strength = j < 3.5 ? 1 - 0.81 * active[3].value : active[4].value
          ring.material.opacity = 0.69 * sin(u * PI) * strength
          ring.scale.setScalar(0.11 + u * 1.54)
        })
        sun.set(
          (small ? 0.227 : 0.611) + 0.268 * smooth(9, 17.4, hour),
          0.781 + 0.032 * daylight - 0.035 * sin(hour * 1.28),
        )
        tint.set(...paper.map((x) => x / 255))
        waterway.render(scene, camera, reflection, w, vh, {
          time: t,
          flight: alpha,
          day: daylight,
          boat,
          boatSize: open,
          night,
          sun,
          tint,
          aspect: ar,
          scroll: j,
          horizon,
          small: +small,
          crossing: max(transit, 1 - smooth(0.844, 0.956, f)),
        })
      }
      if (!postcard) thread.draw(t, state, camera, active, visited)
      if (f < 0.865) flight.soar(t, state, slot, pixelScale * 1.305)
    },
  }
}
