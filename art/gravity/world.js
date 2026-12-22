import * as T from 'three'
import { kit, group, mesh, ring, glow, basic, v, TAU, PI, cos, sin } from './craft.js'
import { gate } from './gate.js'
import { meter, hub } from './meter.js'
import { clinic } from './clinic.js'
import { mix, ease, random } from './motion.js'
import { riverBreak } from './water.js'
import { pulse } from './pulse.js'
import { sessions } from './sessions.js'
import { patchbay } from './patchbay.js'
import fragmentShader from './sky.glsl'

function currents(root) {
  const bodies = group(root)
  const rings = []
  for (let j = 0; j < 3; j++) {
    const r = 8.41 + j * 0.49
    const o = group(bodies)
    ring(o, 0, 0, 0, r, 0.015, basic(j === 1 ? '#ffe8a7' : '#fffbce'), 148)
    for (const d of [-1, 1]) {
      const ball = mesh(o, new T.SphereGeometry(0.089, 10, 8), basic('#ffffd5'), d * r, 0, 0)
      glow(ball, 0, 0, 0, 1.19, '#ffac37')
    }
    rings.push(o)
  }
  const k = kit(bodies, 188)
  for (let i = 0; i < 17; i++) {
    const a = k.rand() * TAU,
      r = 7.8 + k.rand() * 2.27
    const x = cos(a) * r,
      z = sin(a) * r,
      y = 3.38 * k.rand() + 0.72
    const col = i % 3 ? '!#ff502b' : '!#ed2864'
    const b = 0.107 + 0.18 * k.rand()
    k.add('spark', col, x, y, z, b, b * 1.48, 0.051, 0, 0.35, a * 0.068 + 0.3)
    for (let j = 0; j < 3; j++)
      k.add(
        'spark',
        col,
        x + 0.13 * sin(j * 0.64),
        y - (j + 1) * 0.137 - b * 0.5,
        z,
        0.047,
        0.084,
        0.067,
        0,
        0,
        0.8,
      )
  }
  k.build()
  return (s, t) => {
    const shrink = 1 - ease(0.023, 0.085, s.u)
    bodies.visible = s.p < 0.229 && shrink > 0.001
    if (!bodies.visible) return
    bodies.scale.setScalar(shrink)
    bodies.rotation.y = 0.07 * t
    rings.forEach((o, j) => {
      o.rotation.set(0.947 + j * 0.281, 0.25 * cos(j * 3 + t * 0.24), 0.19 * t + j * 1.2 + s.p * 3)
    })
  }
}
function matter(scene) {
  const count = 1840,
    rand = random(601)
  const xyz = new T.BufferAttribute(new Float32Array(3 * count), 3)
  const tint = [],
    seeds = []
  for (let j = 0; j < count; j++) {
    const gold = j % 3 === 0
    tint.push(1, gold ? 0.56 : 0.87, gold ? 0.17 : 0.57)
    seeds.push({ a: TAU * rand(), b: rand(), y: rand() - 0.5, z: rand() - 0.5 })
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', xyz)
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const dust = new T.Points(
    geo,
    new T.PointsMaterial({
      transparent: true,
      depthWrite: false,
      vertexColors: true,
      size: 0.052,
      blending: T.AdditiveBlending,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const tide = riverBreak(scene)
  const shocks = []
  for (let j = 0; j < 3; j++) {
    let o = ring(scene, 0, 0, -0.639, 1, 0.008, basic('#ffe791'), 115)
    o.material.transparent = true
    shocks.push(o)
  }
  return (s, t, kick) => {
    const blast = Math.max(s.flight, s.release, s.split, s.surge)
    const strength = blast * (1 + kick * 0.56)
    tide(s, t, kick)
    for (let j = 0; j < count; j++) {
      const m = seeds[j],
        a = m.a + 0.083 * t + s.u * 5
      const r = 1.15 + 12 * m.b
      const b = 0.088 * t + 0.43 * m.a
      const x = r * cos(a),
        y = r * sin(a)
      xyz.setXYZ(
        j,
        x * (1 + 0.35 * strength),
        mix(m.y * 18 + 0.53 * cos(b), y, blast),
        m.z * 24 + 1.42 * sin(b) + 5 * strength,
      )
    }
    xyz.needsUpdate = true
    dust.material.size = 0.034 + 0.022 * strength + 0.029 * kick
    dust.material.opacity = 0.77 + 0.22 * strength
    shocks.forEach((o, i) => {
      const a = s.time - 0.113 * i
      o.visible = a > 0 && a < 0.77
      if (!o.visible) return
      o.scale.setScalar(1.2 + a * 19)
      o.material.opacity = 0.81 * sin((PI * a) / 0.77) ** 0.7
      o.rotation.x = 0.198 * i
    })
  }
}

export function world(renderer) {
  const compact = matchMedia('(pointer:coarse)').matches || navigator.hardwareConcurrency <= 4
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(43, 1, 0.08, 145)
  const bank = group(scene)
  const landmark = gate(scene),
    satellites = currents(scene)
  const city = pulse(scene),
    memory = sessions(scene),
    synth = patchbay(scene)
  const electric = meter(bank),
    hospital = clinic(bank),
    debris = matter(scene)
  const key = new T.DirectionalLight('#ffe5bd', 2.51)
  key.position.set(-8, 14, 11)
  key.castShadow = true
  const shadowSize = compact ? 768 : 1280
  key.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(key.shadow.camera, { near: 1, far: 50, left: -13, right: 13, bottom: -13, top: 13 })
  key.shadow.normalBias = 0.025
  key.shadow.bias = -0.00024
  const skyLight = new T.HemisphereLight('#fff7ee', '#db87b5', 1.63)
  const rim = new T.DirectionalLight('#ffae62', 2.24)
  rim.position.set(9, 4, -6)
  const lamp = new T.PointLight('#ff7722', 0, 15, 1.5)
  lamp.position.set(0, 0, 2)
  scene.add(key, skyLight, rim, lamp)
  const day = new T.Color('#fff1c8'),
    blue = new T.Color('#8ecbff'),
    saffron = new T.Color('#fe9551'),
    purple = new T.Color('#805dff')
  const bg = new T.Scene(),
    eye = new T.Camera()
  const rt = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(compact ? 2 : 4, renderer.capabilities.maxSamples),
  })
  const uniforms = { city: { value: rt.texture }, origin: { value: new T.Vector2() } }
  for (const name of [
    'aspect',
    'clockT',
    'roll',
    'river',
    'flight',
    'blast',
    'nightfall',
    'focus',
    'atGate',
    'portrait',
    'settle',
    'pulse',
    'memory',
    'patchLight',
    'surge',
  ])
    uniforms[name] = { value: 0 }
  const cover = mesh(
    bg,
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      fragmentShader,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    }),
  )
  cover.frustumCulled = false
  let lastPosition = -1,
    lastShadow = -1
  const water = v()
  return (s, w, h, t, mouse, kick, play, quality = 1) => {
    if (play) play.camera = cam
    const aspect = w / h,
      mobile = aspect < 0.9
    const { u, p, side, ripple, time, river, split, flight } = s
    const initial = 1 - ease(0.01, 0.066, u),
      arrive = ease(0.292, 0.438, p)
    const project = arrive * (1 - ease(0.533, 0.602, p)) + ease(0.869, 0.974, p)
    const work =
      ease(0.062, 0.113, u) -
      ease(0.225, 0.262, u) +
      ease(0.275, 0.325, u) -
      ease(0.37, 0.408, u) +
      ease(0.414, 0.46, u) -
      ease(0.495, 0.54, u)
    const layout = initial + project + work
    const roll = PI * time
    const dive = ease(0.189, 0.284, p) * (1 - ease(0.292, 0.442, p))
    const magnify = Math.max(dive, s.dive)
    // Pin the lens to the spindle during both macro dives. Only the river
    // turns over, so the camera retains a stable horizon outside the roll.
    // Reserve vertical space for project text on short phones and portrait tablets.
    const shortPhone = ease(725, 560, h)
    const fitGate = mobile ? Math.max(1.44, 1 / aspect) : Math.max(1, 1.346 / aspect)
    const fitBank = mobile
      ? Math.max(1.71 + 0.13 * shortPhone, 0.936 / aspect)
      : Math.max(1, 1.437 / aspect)
    const fit = mix(fitGate, fitBank, river)
    const start = mix(26.92 * fitGate, 11.14 * Math.max(1, 0.6 / aspect), ease(0.013, 0.188, p))
    const normal = mix(start, 22.3 * fit, arrive)
    const projectZ =
      mix(normal, mix(6.92, 3.688, river) * Math.max(1, 0.61 / aspect), magnify) + ripple * 3.62
    const tight = mobile ? 0 : ease(1.48, 0.91, aspect)
    const fitWork = mobile
      ? Math.max(1.65 + 0.17 * shortPhone, 0.904 / aspect)
      : Math.max(1, 1.365 / aspect)
    const workZ = 22.7 + 0.8 * s.pulse - s.macro * (4.2 - 1.52 * tight) - 9.8 * s.surge
    const entryZ = mix(
      26.92 * fitGate,
      workZ * mix(fitWork, Math.max(1, 0.59 / aspect), s.surge),
      ease(0.009, 0.062, u),
    )
    const z = mix(entryZ, projectZ, ease(0.595, 0.649, s.position))
    cam.fov = 43 + flight * 10.3 + kick * 3.6 + ripple * 6.32 + s.surge * 12
    cam.aspect = aspect
    cam.position.set(0, 0, z)
    cam.rotation.set(
      0,
      0,
      -0.19 * flight -
        0.27 * sin(PI * s.dive) +
        0.062 * sin(PI * split) * kick +
        s.surge * (u < 0.2 ? -0.17 : u < 0.35 ? 0.22 : -0.58),
    )
    cam.updateProjectionMatrix()
    const offsetX = (mobile ? 0 : 0.404) * layout + tight * work * (0.026 + 0.058 * s.macro)
    const offsetY = mobile
      ? (0.352 + shortPhone * 0.086) * initial +
        (0.366 + 0.061 * shortPhone) * project +
        (0.316 + 0.085 * shortPhone) * work
      : -0.065 * initial + 0.268 * project + 0.024 * work
    cam.projectionMatrix.elements[8] = -offsetX
    cam.projectionMatrix.elements[9] = offsetY
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    bank.visible = p > 0.182
    bank.rotation.z = roll
    const entrance = ease(0.173, 0.292, p)
    const align = (1 - river) * ease(0.182, 0.38, p) + split
    bank.position.set(0, -hub * align, -6.77 * (1 - entrance))
    electric(s, t, mouse.x, mouse.y, kick, play)
    landmark(s, t, mouse, play)
    satellites(s, t)
    city(s, t, mouse, play)
    memory(s, t, mouse, play)
    synth(s, t, mouse, play)
    hospital(s, t, mouse.x, mouse.y, play)
    key.color.copy(day).lerp(blue, side + 0.48 * s.memory + 0.29 * s.patch)
    rim.color.copy(saffron).lerp(purple, side + 0.61 * s.memory + s.patch)
    skyLight.intensity = 1.49 - 0.38 * side
    key.intensity = 2.33 - 0.45 * side
    lamp.intensity = 18 * flight + 13 * split + kick * 6.7 + 12 * s.surge
    const cap =
      Math.min(renderer.getPixelRatio(), Math.sqrt((compact ? 1050000 : 1680000) / (w * h))) * quality
    debris(s, t, kick, h * cap)
    rt.setSize(Math.round(w * cap), Math.round(h * cap))
    // Keep cached shadows in the resting scenes. Refresh them when objects move.
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate =
      lastPosition !== s.position || play?.active || t - lastShadow > 0.09 || lastShadow < 0
    if (renderer.shadowMap.needsUpdate) lastShadow = t
    lastPosition = s.position
    renderer.setRenderTarget(rt)
    renderer.clear()
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    water.copy(bank.position).project(cam)
    uniforms.origin.value.set(
      0.5 + 0.5 * offsetX,
      0.5 - 0.5 * offsetY + 0.5 * (water.y + offsetY) * river * (1 - split),
    )
    const params = {
      aspect,
      clockT: t,
      roll,
      river: ease(0.333, 0.418, p) * (1 - split),
      flight,
      blast: flight,
      nightfall: side,
      focus: s.split,
      atGate: initial + work,
      pulse: s.pulse,
      memory: s.memory,
      patchLight: s.patch,
      surge: s.surge,
      portrait: +mobile,
      settle: project,
    }
    for (const name in params) uniforms[name].value = params[name]
    renderer.render(bg, eye)
  }
}
