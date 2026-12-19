// The flight corridor is in miniature units. India Gate straddles z = 0.
// Batch the masonry, rooftops and trees by geometry for the moving camera.
import * as T from 'three'
import { smooth, lerp } from './transfer.js'

const { PI, sin, cos } = Math

function city() {
  const scene = new T.Scene()
  scene.fog = new T.FogExp2('#ffbb86', 0.012)
  let seed = 473
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const types = new Map()
  const cube = new T.BoxGeometry()
  const tower = new T.CylinderGeometry(0.77, 1, 1, 12)
  const dome = new T.SphereGeometry(1, 18, 9, 0, 2 * PI, 0, PI / 2)
  const leaf = new T.DodecahedronGeometry(1, 0)
  const disc = new T.CylinderGeometry(1, 1, 1, 24)
  const obj = new T.Object3D()
  function add(shape, color, x, y, z, w = 1, h = 1, d = 1, rot = 0) {
    obj.position.set(x, y, z)
    obj.rotation.set(0, 0, rot)
    obj.scale.set(w, h, d)
    obj.updateMatrix()
    if (!types.has(shape)) types.set(shape, [])
    types.get(shape).push([obj.matrix.clone(), new T.Color(color)])
  }
  const box = (...v) => add(cube, ...v)
  const dark = '#623a44',
    red = '#bc5733',
    stone = '#eb945a',
    light = '#ffce8e',
    ink = '#302738'
  const sides = [-1, 1]
  // Raised sandstone piers, stepped cornices and a continuous vaulted soffit.
  function arch(radius, height, depth, color) {
    const s = new T.Shape()
    s.moveTo(-radius, height)
    s.lineTo(-radius, 6.7)
    s.absarc(0, 6.7, radius, PI, 0, true)
    s.lineTo(radius, height)
    s.closePath()
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 })
    add(g, color, 0, 0, -depth / 2)
  }
  arch(2.66, 10.65, 4.8, stone)
  for (const side of sides) {
    const x = side * 4.23
    box(stone, x, 5.6, 0, 3.16, 10.5, 4.8)
    for (const [y, w, h, d, c] of [
      [0.33, 3.94, 0.66, 5.5, red],
      [0.96, 3.56, 0.64, 5.18, red],
      [1.36, 3.72, 0.17, 5.27, light],
      [1.57, 3.45, 0.24, 5.09, stone],
      [6.52, 3.42, 0.22, 5, red],
      [6.72, 3.63, 0.19, 5.23, light],
      [10.04, 3.59, 0.2, 5.19, red],
      [10.26, 3.82, 0.26, 5.5, light],
    ]) {
      box(c, x, y, 0, w, h, d)
    }
    for (const dir of sides) {
      box(red, x, 4, dir * 2.415, 1.93, 3.65, 0.055)
      box(stone, x, 4, dir * 2.46, 1.7, 3.47, 0.088)
      for (let i = 0; i < 18; i++) box('#c57046', x, 2.54 + i * 0.169, dir * 2.51, 1.29, 0.038, 0.02)
      box(light, x, 8.9, dir * 2.416, 1.55, 1.8, 0.07)
      box(stone, x, 8.9, dir * 2.475, 1.31, 1.64, 0.07)
    }
  }
  for (let j = 0; j < 29; j++) {
    const a = (PI * (j + 0.5)) / 29
    add(
      cube,
      j === 14 ? light : j % 2 ? '#f9b273' : stone,
      2.93 * cos(a),
      6.7 + 2.93 * sin(a),
      0,
      j === 14 ? 0.69 : 0.56,
      0.307,
      5.05,
      a,
    )
  }
  for (const [y, w, h, d, c] of [
    [10.59, 12.18, 0.48, 5.31, red],
    [10.92, 12.76, 0.2, 5.85, light],
    [11.13, 12.38, 0.25, 5.6, stone],
    [11.66, 11.36, 0.85, 5.07, red],
    [12.18, 12.1, 0.24, 5.59, light],
    [12.87, 10.92, 1.22, 4.88, stone],
    [13.61, 11.63, 0.32, 5.42, light],
    [13.88, 10.61, 0.23, 4.67, red],
    [14.46, 7.68, 1.04, 4.08, stone],
    [15.08, 8.25, 0.23, 4.54, light],
  ]) {
    box(c, 0, y, 0, w, h, d)
  }
  add(disc, red, 0, 15.34, 0, 1.67, 0.37, 1.67)
  add(disc, stone, 0, 15.61, 0, 1.87, 0.22, 1.87)
  for (let i = -15; i <= 15; i++) box(stone, i * 0.352, 11.62, 0, 0.135, 0.54, 5.15)
  for (const side of sides) {
    for (const x of [-4.34, 4.34]) {
      box(light, x, 12.87, 2.48 * side, 1.22, 0.93, 0.1)
      box(red, x, 12.87, 2.55 * side, 0.98, 0.73, 0.08)
    }
    for (let i = -10; i <= 10; i++) box(red, i * 0.335, 14.41, side * 2.045, 0.035, 0.91, 0.04)
  }
  const label = document.createElement('canvas')
  label.width = 768
  label.height = 160
  const ctx = label.getContext('2d')
  ctx.font = 'bold 135px Georgia, serif'
  ctx.textAlign = 'center'
  ctx.fillStyle = '#703b31'
  ctx.fillText('I N D I A', 384, 126)
  const sign = new T.Mesh(
    new T.PlaneGeometry(4.55, 1.01),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(label), transparent: true }),
  )
  sign.position.set(0, 12.88, 2.45)
  scene.add(sign)
  // The vista beyond the arch.
  function cupola(x, y, z, r) {
    add(disc, red, x, y + r * 0.41, z, r, 0.82 * r, r)
    add(disc, light, x, y + r * 0.84, z, r * 1.13, 0.12 * r, r * 1.13)
    add(dome, stone, x, y + 0.9 * r, z, r, r * 1.14, r)
    add(tower, light, x, y + 2.22 * r, z, 0.06 * r, 0.62 * r, 0.06 * r)
  }
  function minar(x, z, k) {
    let y = 0
    for (let i = 0; i < 5; i++) {
      const r = k * (1.8 - i * 0.28),
        h = k * (10.4 - 1.47 * i)
      add(tower, i === 3 ? light : red, x, y + h / 2, z, r, h, r)
      y += h
      add(disc, dark, x, y - 0.34 * k, z, r * 1.11, 0.39 * k, r * 1.11)
      add(disc, light, x, y - 0.11 * k, z, r * 1.2, 0.17 * k, r * 1.2)
      add(disc, red, x, y + 0.19 * k, z, r * 1.14, 0.45 * k, r * 1.14)
    }
  }
  minar(-31, -33, 0.77)
  box(red, 0, 2.95, -82, 37, 5.9, 10)
  box(light, 0, 6, -82, 38, 0.44, 10.6)
  for (let i = -13; i <= 13; i++) box(stone, i * 1.32, 3.21, -76.7, 0.44, 5, 0.6)
  cupola(0, 6, -82, 5.38)
  for (const x of [-14, 14]) cupola(x, 6, -82, 1.46)

  // Alternating strips of trees and reflecting pools either side of the road.
  box('#95534b', 0, -0.35, 0, 300, 0.6, 340)
  box('#774152', 0, -0.04, 0, 12, 0.08, 165)
  for (const side of sides) {
    box(stone, side * 5.99, 0, 0, 0.3, 0.23, 165)
    box('#ca8173', side * 9.22, 0, 0, 4.96, 0.09, 165)
    for (let i = -24; i < 18; i++) {
      const z = i * 3.02
      box(light, side * 1.87, 0, z, 0.072, 0.02, 1.36)
      if (Math.abs(z) < 5) continue
      for (let j = 0; j < 3; j++) {
        const x = side * (11.8 + j * 2.1 + random() * 1.25),
          h = 1.2 + random() * 1.32
        box(ink, x, 1.32, z, 0.35, 2.64, 0.35)
        const shade = random() > 0.5 ? '#eb8e98' : '#fba9ac'
        for (let k = 0; k < 8; k++) {
          const a = k * 2.4 + i * 7.31 + j * 1.56
          const r = k === 7 ? 0.76 : 0.39 + 0.23 * (0.5 + 0.5 * sin(a * 12))
          const b = k === 7 ? 0 : h * (0.46 + 0.24 * sin(a * 6))
          const c = k % 3 === 0 ? '#ffdbbe' : k % 3 === 1 ? '#ffb5bd' : shade
          add(
            leaf,
            c,
            x + cos(a) * b,
            2 + h * (k === 7 ? 0.77 : 0.54 + 0.32 * sin(a * 0.41)),
            z + sin(a) * b,
            h * r,
            h * r * 0.91,
            h * r,
            a,
          )
        }
      }
      if (i % 2 === 0) {
        const x = side * 5.65
        add(tower, ink, x, 1.63, z, 0.067, 3.26, 0.067)
        box(ink, x, 0.32, z, 0.24, 0.64, 0.24)
        box(ink, x, 3.38, z, 0.31, 0.11, 0.31)
        box('#fff4b6', x, 3.16, z, 0.22, 0.32, 0.22)
        if (i % 4 === 0) box('#ff5422', x + side * 0.47, 2.11, z, 0.81, 1.45, 0.044)
      }
    }
  }
  for (let i = 0; i < 900; i++) {
    const x = (random() - 0.5) * 236,
      z = -140 + random() * 195
    if (Math.abs(x) < 18 && z > -95) continue
    const w = 2.3 + random() * 5,
      h = 1.4 + random() ** 2 * (Math.abs(x) > 58 ? 26 : 11)
    const color = [dark, '#975165', '#814255', '#c36b51', '#a66354'][i % 5]
    box(color, x, h / 2, z, w, h, 4.2)
    box('#df885e', x, h, z, w + 0.21, 0.19, 4.34)
    box(color, x + w * 0.15, h + 0.61, z, w * 0.46, 1.25, 2.73)
    if (i % 3 === 0) add(disc, ink, x - 1, h + 0.65, z, 0.65, 1.32, 0.65)
    if (i % 6 === 0) box(dark, x, h + 1.91, z, 0.06, 3.82, 0.06)
    if (z > -87 && Math.abs(x) < 60) {
      for (let y = h - 0.66; y > 0.3; y -= 1.38) {
        for (let j = -1; j <= 1; j++)
          box(random() > 0.8 ? light : dark, x + w * 0.29 * j, y, z + 2.107, w * 0.19, 0.44, 0.034)
      }
    }
  }
  const brick = new T.MeshLambertMaterial({ flatShading: true })
  for (const [shape, items] of types) {
    const batch = new T.InstancedMesh(shape, brick, items.length)
    items.forEach(([matrix, color], i) => {
      batch.setMatrixAt(i, matrix)
      batch.setColorAt(i, color)
    })
    scene.add(batch)
  }
  const sun = new T.DirectionalLight('#ffe3bb', 2.65)
  sun.position.set(-6, 6, 2.2)
  const fill = new T.HemisphereLight('#ffedef', '#905c88', 1.55)
  scene.add(sun, fill)
  return scene
}

// Composite the miniature against a printed sky. The same sun, grain and
// atmospheric wash carry through the cover, fly-through and cloud exit.
export function makeDelhi(renderer) {
  const world = city()
  // Two articulated wings per bird. Vary the phase along the formation.
  const wing = new T.BufferGeometry()
  wing.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0, 0, -0.14, 0, 0.12, 0.2, 0.42, 0.06, 0.13, 0.42, 0.06, 0.13, 0, 0.12, 0.2, 1, 0.15, -0.21],
      3,
    ),
  )
  const birds = new T.InstancedMesh(
    wing,
    new T.MeshBasicMaterial({ color: '#361f29', side: T.DoubleSide }),
    32,
  )
  birds.frustumCulled = false
  const pivot = new T.Object3D()
  world.add(birds)
  function flock(t, f) {
    for (let j = 0; j < 16; j++) {
      const phase = j * 4.218
      pivot.position.set(
        -29 + 2.12 * j + 5 * sin(t * 0.16) + f * 23,
        18.8 + 4.3 * sin(phase) + 0.54 * sin(t * 0.6 + phase),
        -11 + 6.26 * sin(j * 7.82),
      )
      for (const side of [0, 1]) {
        pivot.rotation.set(0.18, side * PI + 0.2, 0.44 * sin(t * 3.8 + phase) + 0.24)
        pivot.scale.setScalar(0.42 + 0.17 * cos(phase))
        pivot.updateMatrix()
        birds.setMatrixAt(j * 2 + side, pivot.matrix)
      }
    }
    birds.instanceMatrix.needsUpdate = true
  }
  const lens = new T.PerspectiveCamera(48, 1, 0.14, 245)
  const buffer = new T.WebGLRenderTarget(1, 1, { samples: renderer.capabilities.maxSamples >= 4 ? 4 : 0 })
  const poster = new T.Scene()
  const cam = new T.Camera()
  const uniforms = {
    city: { value: buffer.texture },
    aspect: { value: 1 },
    flight: { value: 0 },
    small: { value: 0 },
    time: { value: 0 },
    night: { value: 0 },
    arrival: { value: 0 },
    hour: { value: 6 },
  }
  const print = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 v;
    void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D city;
    uniform float aspect,flight,small,time,night,arrival,hour;
    float noise(vec2 p){
      return fract(52.982*fract(dot(p,vec2(.06711,.00584))));
    }
    void main(){
      float f=flight;
      float rise=smoothstep(.0,.19,f);
      float dusk=.21*smoothstep(.2,.76,f);
      float lift=smoothstep(.65,.96,f);
      vec2 p=vec2(v.x,1.-v.y);
      float y=p.y+.18*lift;
      float y0=mix(.374,.536,small);
      vec3 cream=vec3(.982,.969,.916);
      vec3 horizon=vec3(1.,.726,.443);
      vec3 high=mix(vec3(1.,.84,.63),vec3(.137,.122,.31),dusk);
      float noon=smoothstep(6.,11.,hour)*(1.-smoothstep(13.,18.,hour));
      high=mix(high,vec3(.31,.684,.831),noon);
      horizon=mix(horizon,vec3(.944,.887,.786),noon);
      vec3 sky=mix(high,horizon,smoothstep(.03,y0+.22,y));
      sky=mix(sky,vec3(1.,.383,.205),smoothstep(y0+.18,1.,y)*.73);
      vec2 sun=vec2(mix(.809,.687,small)-.13*rise+.025*sin(f*8.),y0+.12*rise-.11*lift);
      sun.y-=.151*noon;
      vec2 d=(p-sun)*vec2(aspect,1.);
      float r=mix(.198,.141,small)+rise*.024;
      float dist=length(d);
      sky+=vec3(.085,.11,.068)*exp(-5.*dist);
      vec3 disc=mix(vec3(1.,.36,.074),vec3(1.,.2,.015),smoothstep(-r,r,d.y));
      disc=mix(disc,vec3(1.,.893,.576),max(rise,noon));
      sky=mix(sky,disc,1.-smoothstep(r-.001,r+.001,dist));
      for(int i=0;i<23;i++){
        float t=float(i);
        float cy=fract(t*.618)*.58+.065+.12*small;
        float dx=fract(p.x*.76+sin(t*185.)+.48*f+.002*time)-.5;
        float stripe=abs(y-cy)*(.61+fract(t*.51))*31.;
        float shape=1.-smoothstep(.98,1.,stripe*16.+pow(abs(dx)*(7.+fract(t*.22)*18.),2.));
        sky=mix(sky,cream,shape*.38);
      }
      float grain=noise(gl_FragCoord.xy)-.5;
      float stars=step(.9984,grain+.5)*dusk*(1.-smoothstep(.05,.38,y));
      sky+=stars*.4;
      vec4 town=texture2D(city,v);
      vec3 c=mix(sky,pow(max(town.rgb,vec3(0.)),vec3(.4545)),town.a);
      c=mix(c,c*vec3(.915,1.,1.12),noon);
      float wash=1.-smoothstep(.31,.73,p.x);
      wash=mix(wash,1.-smoothstep(.33,.58,p.y),small);
      wash=max(wash,1.-smoothstep(.06,.39,p.y));
      wash=max(wash,smoothstep(.71,.97,p.y));
      wash=max(wash,.08);
      if(arrival>0. && small>.5) wash=.09+.91*smoothstep(.29,.56,p.y);
      c=mix(c,cream,wash*(1.-rise));
      float contrast=mix(1.-smoothstep(.15,.67,p.x),1.-smoothstep(.28,.65,p.y),small);
      c=mix(c,vec3(.098,.048,.11),.49*contrast*rise*(1.-smoothstep(.70,.785,f)));
      c=mix(c,vec3(.98,.974,.954),smoothstep(.768,.92,f+.06*p.y));
      float alpha=arrival>0.?arrival:1.-smoothstep(.841,.907,f);
      if(night>0.){
        // The city returns after sunset. The altitude of the moon follows the
        // last scroll interval. Isolate warm windows in the miniature below.
        vec2 moon=(p-vec2(.81,.53-(.26+.089*small)*night))*vec2(aspect,1.);
        float m=length(moon);
        vec3 velvet=mix(vec3(.054,.053,.14),vec3(.47,.29,.42),smoothstep(0.,.82,p.y));
        velvet+=vec3(.47,.31,.16)*exp(-6.*m);
        velvet+=vec3(.94,.81,.49)*(1.-smoothstep(.135,.137,m+.054*small));
        velvet+=.55*step(.9982,grain+.5)*(.68+.32*sin(2.*time+v.x*132.));
        vec3 houses=mix(vec3(.067,.048,.13),vec3(.275,.219,.34),town.r);
        float lights=smoothstep(.78,.98,town.r)*smoothstep(.38,.7,town.g);
        houses+=lights*vec3(1.,.65,.21);

        float clear=mix(smoothstep(.03,.69,p.x),1.-smoothstep(.4,.78,p.y),small);
        vec3 nightSky=mix(vec3(.066,.055,.116),mix(velvet,houses,town.a),clear*(1.-smoothstep(.78,1.,p.y)));
        c=mix(c,nightSky,night);
        // Protect text on the cover and ticket when visitors hold the
        // light dial around sunset.
        c=mix(c,mix(cream,vec3(.095,.06,.142),night),smoothstep(.55,.96,wash)*.62*(1.-rise));
      }
      gl_FragColor=vec4(c+grain*.042,alpha);
    }`,
  })
  const frame = new T.Mesh(new T.PlaneGeometry(2, 2), print)
  frame.frustumCulled = false
  poster.add(frame)
  return function draw(f, t, offset, transfer) {
    const night = transfer.evening,
      arrival = transfer.returning
    const w = innerWidth,
      h = innerHeight,
      aspect = w / h,
      small = w <= 720 && h >= w
    const ratio = Math.min(renderer.getPixelRatio(), Math.sqrt(1660000 / (w * h)))
    buffer.setSize(Math.round(w * ratio), Math.round(h * ratio))
    const rise = smooth(0, 0.22, f),
      approach = smooth(0.24, 0.57, f),
      lift = smooth(0.59, 0.97, f)
    const z = 55 - 94 * f + (arrival ? 18 * (1 - arrival) : 0) + (small ? 7 : 0) * (1 - rise)
    const x = lerp(arrival ? -13 : 18, -4.4, rise) * (1 - approach) + lift * 7
    const y = lerp(8, 5, rise) + lift * 22
    lens.position.set(x, y, z)
    lens.aspect = aspect
    lens.fov = 48 + 11 * approach + 9 * lift
    lens.lookAt(x * approach, y + (1 - approach) * 2.8 + lift * 5, Math.min(0, z - 16))
    lens.rotateZ(0.115 * sin(f * PI * 5) * rise - 0.27 * lift)
    lens.updateProjectionMatrix()
    lens.projectionMatrix.elements[8] = -(small ? 0.32 : 0.416) * (1 - approach)
    lens.projectionMatrix.elements[9] = (small ? 0.378 : 0.265) * (1 - rise)
    lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert()
    renderer.setScissorTest(false)
    flock(t, f)
    renderer.setRenderTarget(buffer)
    renderer.clear()
    renderer.render(world, lens)
    renderer.setRenderTarget(null)
    renderer.setViewport(0, offset, w, h)
    uniforms.night.value = night
    uniforms.arrival.value = arrival
    uniforms.hour.value = transfer.hour
    uniforms.flight.value = f
    uniforms.aspect.value = aspect
    uniforms.small.value = small ? 1 : 0
    uniforms.time.value = t
    renderer.render(poster, cam)
  }
}
