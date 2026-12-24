import * as T from 'three'
import { kit, group, mesh, ring, glow, basic, v, TAU, PI, cos, sin } from '../../craft.js'
import { gate } from '../../gate.js'
import { meter, hub } from '../../meter.js'
import { clinic } from '../../clinic.js'
import { mix, ease, random } from './motion.js'
import { riverBreak } from '../../water.js'
import { pulse } from '../../pulse.js'
import { sessions } from './sessions.js'
import { patchbay } from './patchbay.js'
import { folio } from './folio.js'
import { kiteFlight } from './kites.js'
import fragmentShader from '../../sky.glsl'

function currents(root) {
  const bodies = group(root)
  const rings = []
  for (let j = 0; j < 3; j++) {
    const r = 8.41 + j * 0.49
    const o = group(bodies)
    ring(o, 0, 0, 0, r, 0.015, basic(j === 1 ? '#fafaf5' : '#c8f8fd'), 148)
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
    const col = i % 3 ? '!#b71650' : '!#008b8a'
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
  // Seeds are immutable. The GPU moves the motes without streaming a new
  // position buffer across the CPU/GPU boundary on every scroll frame.
  const count = 1840,
    rand = random(601),
    seeds = []
  for (let j = 0; j < count; j++) seeds.push(rand() * TAU, rand(), rand() - 0.5, rand() - 0.5)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(count * 3), 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(seeds, 4))
  const uniforms = { params: { value: new T.Vector4() }, size: { value: 0 } }
  const dust = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      attribute vec4 seed;
      uniform vec4 params;
      uniform float size;
      varying vec3 tint;
      void main(){
        float a=seed.x+params.x, b=params.y+.43*seed.x;
        float r=1.15+12.*seed.y;
        vec3 p=vec3(r*cos(a)*(1.+.35*params.w),
          mix(seed.z*18.+.53*cos(b),r*sin(a),params.z),
          seed.w*24.+1.42*sin(b)+5.*params.w);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(size/max(.1,-mv.z),1.,14.);
        tint=mod(float(gl_VertexID),3.)==0.?vec3(1.,.56,.17):vec3(1.,.87,.57);
      }`,
      fragmentShader: `varying vec3 tint;uniform vec4 params;
      void main(){gl_FragColor=vec4(tint,.77+.22*params.w);}`,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const tide = riverBreak(scene)
  const shocks = Array.from({ length: 3 }, () => {
    const o = ring(scene, 0, 0, -0.639, 1, 0.008, basic('#ffe791'), 96)
    o.material.transparent = true
    return o
  })
  return (s, t, kick, height, land) => {
    const blast = Math.max(s.flight, s.release, s.split, s.surge, s.flightArc)
    const strength = blast * (1 + kick * 0.56)
    tide(s, t, kick)
    uniforms.params.value.set(0.083 * t + s.u * 5 * (1 - land), 0.088 * t, blast, strength)
    uniforms.size.value = height * 0.5 * (0.034 + 0.022 * strength + 0.029 * kick)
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
  // Build the landing chapter synchronously. Prebuild one neighbour per
  // idle slot, with a synchronous path for deep links and fast scrubbing.
  const pending = []
  function stage(parent, factory, visible) {
    const root = group(parent)
    root.visible = false
    let run
    const prepare = () => (run ??= factory(root))
    pending.push(prepare)
    return (s, ...args) => {
      root.visible = visible(s)
      if (root.visible) prepare()(s, ...args)
    }
  }
  const landmark = stage(scene, gate, (s) => s.opening < 0.995)
  const satellites = stage(scene, currents, (s) => s.u < 0.085)
  const city = stage(scene, pulse, (s) => s.u > 0.044 && s.u < 0.304)
  const memory = stage(scene, sessions, (s) => s.u > 0.254 && s.u < 0.446)
  const synth = stage(scene, patchbay, (s) => s.u > 0.31 && s.position < 0.67)
  const electric = stage(bank, meter, (s) => s.p > 0.182)
  const hospital = stage(bank, clinic, (s) => s.river > 0.01)
  const library = stage(scene, folio, (s) => s.departure > 0)
  const debris = matter(scene)
  const kites = kiteFlight(scene)
  const schedule = window.requestIdleCallback || ((cb) => setTimeout(cb, 60))
  function buildNext() {
    if (document.hidden) {
      document.addEventListener('visibilitychange', buildNext, { once: true })
      return
    }
    pending.shift()?.()
    if (pending.length) schedule(buildNext)
  }
  schedule(buildNext)
  // Three updates all descendants even when invisible. Update visible
  // stage roots explicitly so parked worlds cost no matrix multiplies.
  scene.matrixWorldAutoUpdate = false
  function matrices() {
    for (const o of scene.children) {
      if (o !== bank && o.visible) o.updateMatrixWorld()
    }
    if (bank.visible) {
      bank.updateWorldMatrix(false, false)
      for (const o of bank.children) if (o.visible) o.updateMatrixWorld(true)
    }
  }
  const key = new T.DirectionalLight('#fff1dc', 2.51)
  key.position.set(-8, 14, 11)
  key.castShadow = true
  const shadowSize = compact ? 768 : 1280
  key.shadow.mapSize.set(shadowSize, shadowSize)
  Object.assign(key.shadow.camera, { near: 1, far: 50, left: -13, right: 13, bottom: -13, top: 13 })
  key.shadow.normalBias = 0.025
  key.shadow.bias = -0.00024
  const skyLight = new T.HemisphereLight('#ebfcff', '#84afbc', 1.63)
  const rim = new T.DirectionalLight('#b5f4f9', 2.24)
  rim.position.set(9, 4, -6)
  const lamp = new T.PointLight('#ff7722', 0, 15, 1.5)
  lamp.position.set(0, 0, 2)
  scene.add(key, skyLight, rim, lamp)
  const day = new T.Color('#fff5e4'),
    blue = new T.Color('#8ecbff'),
    mist = new T.Color('#b3edff'),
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
    'afterRiver',
    'campus',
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
    const { u, p, ripple, time, river, split, flight } = s
    const side = s.side * (1 - s.dawn)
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
    const roll = PI * time * (1 - s.departure)
    const dive = ease(0.189, 0.284, p) * (1 - ease(0.292, 0.442, p))
    const magnify = Math.max(dive, s.dive)
    // Pin the lens to the spindle during both macro dives. Only the river
    // turns over, so the camera retains a stable horizon outside the roll.
    // Reserve vertical space for project text on short phones and portrait tablets.
    const shortPhone = ease(725, 560, h)
    const fitGate = mobile ? Math.max(1.44, 1 / aspect) : Math.max(1, 1.346 / aspect)
    const fitBank = mobile ? Math.max(1.71 + 0.13 * shortPhone, 0.936 / aspect) : Math.max(1, 1.437 / aspect)
    const fit = mix(fitGate, fitBank, river)
    const start = mix(26.92 * fitGate, 11.14 * Math.max(1, 0.6 / aspect), ease(0.013, 0.188, p))
    const normal = mix(start, 22.3 * fit, arrive)
    const projectZ =
      mix(normal, mix(6.92, 3.688, river) * Math.max(1, 0.61 / aspect), magnify) + ripple * 3.62
    const tight = mobile ? 0 : ease(1.48, 0.91, aspect)
    const fitWork = mobile ? Math.max(1.65 + 0.17 * shortPhone, 0.904 / aspect) : Math.max(1, 1.365 / aspect)
    const workZ = 22.7 + 0.8 * s.pulse - s.macro * (4.2 - 1.52 * tight) - 9.8 * s.surge
    const entryZ = mix(
      26.92 * fitGate,
      workZ * mix(fitWork, Math.max(1, 0.59 / aspect), s.surge),
      ease(0.009, 0.062, u),
    )
    const land = ease(0.52, 0.84, s.home)
    const z = mix(mix(entryZ, projectZ, ease(0.595, 0.649, s.position)), 26.92 * fitGate, land)
    cam.fov = 43 + s.flightArc * 9 + flight * 10.3 + kick * 3.6 + ripple * 6.32 + s.surge * 12
    cam.aspect = aspect
    cam.position.set(0, 0, z)
    cam.rotation.set(
      0,
      0,
      0.23 * s.flightArc * sin(s.home * TAU) -
        0.19 * flight -
        0.27 * sin(PI * s.dive) +
        0.062 * sin(PI * split) * kick +
        s.surge * (u < 0.2 ? -0.17 : u < 0.35 ? 0.22 : -0.58),
    )
    cam.updateProjectionMatrix()
    const offsetX =
      (mobile ? 0 : 0.404) * layout * (1 - s.flightArc) + tight * work * (0.026 + 0.058 * s.macro)
    // Reserve another line above the meter when the audit description wraps.
    const projectClearance = 0.11 * (s.power + s.clinic) + 0.075 * ease(360, 320, w) * s.power
    const normalY = mobile
      ? (0.352 + shortPhone * 0.086) * initial +
        (0.366 + shortPhone * (0.061 + projectClearance)) * project +
        (0.316 + 0.115 * shortPhone) * work
      : -0.065 * initial + (0.268 - 0.268 * s.departure) * project + 0.024 * work
    const offsetY = mix(normalY, mobile ? 0.352 + shortPhone * 0.086 : -0.065, land) * (1 - s.flightArc)
    cam.projectionMatrix.elements[8] = -offsetX
    cam.projectionMatrix.elements[9] = offsetY
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
    cam.updateMatrixWorld()
    bank.visible = p > 0.182 && s.departure < 1
    bank.scale.setScalar(1 - s.departure)
    bank.rotation.z = PI * time + 0.35 * s.departure
    const entrance = ease(0.173, 0.292, p)
    const align = (1 - river) * ease(0.182, 0.38, p) + split
    bank.position.set(-7 * s.departure, -hub * align, -6.77 * (1 - entrance) - 6 * s.departure)
    if (bank.visible) electric(s, t, mouse.x, mouse.y, kick, play)
    landmark(s, t, mouse, play)
    satellites(s.home ? { u: 0.085 * (1 - ease(0.68, 0.97, s.home)), p: 0 } : s, t)
    city(s, t, mouse, play)
    memory(s, t, mouse, play)
    synth(s, t, mouse, play)
    if (bank.visible) hospital(s, t, mouse.x, mouse.y, play)
    library(s, t, mouse, play)
    key.color.copy(day).lerp(blue, side + 0.48 * s.memory + 0.29 * s.patch)
    rim.color.copy(mist).lerp(purple, side + 0.61 * s.memory + s.patch)
    skyLight.intensity = 1.49 - 0.38 * side
    key.intensity = 2.33 - 0.45 * side
    lamp.intensity = 18 * flight + 13 * split + kick * 6.7 + 12 * s.surge
    // The canvas backing size stays stable during a browser toolbar animation.
    // The projection above still uses the live viewport, so shapes stay round.
    const { width, height } = renderer.domElement
    const cap = Math.min(1, Math.sqrt((compact ? 1050000 : 1680000) / (width * height))) * quality
    debris(s, t, kick, height * cap, land)
    rt.setSize(Math.round(width * cap), Math.round(height * cap))
    // Keep cached shadows in the resting scenes. Refresh them when objects move.
    renderer.shadowMap.autoUpdate = false
    renderer.shadowMap.needsUpdate =
      lastPosition !== s.tour || play?.active || t - lastShadow > 0.09 || lastShadow < 0
    if (renderer.shadowMap.needsUpdate) lastShadow = t
    lastPosition = s.tour
    kites(s, cam, t, kick)
    matrices()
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
      river: ease(0.333, 0.418, p) * (1 - split) * (1 - s.departure),
      flight,
      blast: flight,
      nightfall: side,
      focus: s.split,
      afterRiver: s.departure * (1 - land),
      campus: s.campus * (1 - land),
      atGate: initial + work + s.departure * (1 - s.flightArc),
      pulse: s.pulse,
      memory: s.memory,
      patchLight: s.patch,
      surge: s.surge,
      portrait: +mobile,
      settle: project * (1 - s.departure),
    }
    for (const name in params) uniforms[name].value = params[name]
    renderer.render(bg, eye)
  }
}
