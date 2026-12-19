// Shared timeline for the printer, free sheet, feed rollers and new section.
import * as T from 'three'

const { PI, sin, cos, min, max, abs } = Math
export const clamp = (v) => min(1, max(0, v))
export const lerp = (a, b, t) => a + (b - a) * t
export function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const assemblyProgress = (arrival) => clamp((arrival - 0.71) / 0.27)
// Limit how much mechanical travel a single wheel impulse can produce.
// Native anchor jumps and normal reading between stations stay immediate.
export function approachBuild(previous, target, dt) {
  const delta = target - previous
  const phase = target % 1
  if (
    previous === undefined ||
    abs(delta) > 0.32 ||
    abs(delta) < 0.0006 ||
    (phase > 0 && phase < 0.56) ||
    (phase === 0 && delta < 0)
  )
    return target
  return previous + Math.sign(delta) * min(abs(delta) * (1 - Math.exp(-dt * 17)), dt * 0.52)
}
const records = [
  ['UrjaLens', 'POWER BILL', '200 kVAh', '01  /  ELECTRICITY', 'BRPL   •   DELHI'],
  ['Claimline', 'CLAIM CHECK', '−$24.80', '02  /  HEALTHCARE', 'SERVICE   99214'],
  ['Document Q&A', 'SOURCE INDEX', '05 FILES', '03  /  RETRIEVAL', 'OCR   •   BM25'],
  ['Therapy Notes', 'TRANSCRIPT', '00:18.04', '04  /  SPEECH', 'AUDIO   •   01'],
  ['Civic RTI', 'REQUEST FORM', 'DRAFT', '05  /  RECORDS', 'CIVIC   •   RTI'],
  ['Experience', 'STAFF RECORD', '03 ROLES', '06  /  PROFILE', '2024   —   NOW'],
  ['Research', 'PUBLICATIONS', '02 WORKS', '07  /  RESEARCH', 'IEEE  •  CRC'],
  ['Contact', 'BOARDING PASS', 'MM–01', '08  /  CONTACT', 'DELHI   •   IN'],
]
export function timeline(stations, positions, reduce) {
  const h = innerHeight,
    small = innerWidth <= 720
  const bottom = document.documentElement.scrollHeight - h
  const runway = stations[0].section?.offsetTop ?? 0
  const flight = runway && scrollY < runway ? (reduce ? 0 : clamp(scrollY / runway)) : 1
  const stops = stations.map((s, i) => (i ? min(bottom, s.stop) : runway))
  let index = 0
  while (index < stops.length - 2 && scrollY >= stops[index + 1]) index++
  const a = positions[index],
    b = positions[index + 1]
  const from = stops[index],
    to = stops[index + 1]
  const next = stations[index + 1]
  const gap = next.gap.getBoundingClientRect()
  const midY = gap.top + gap.height * 0.5
  const pin = min(to - 1, next.startPin)
  const pivot = max(from + 1, min(pin - 1, scrollY + midY - h * 0.5))
  const release = from + (pivot - from) * (index ? (small ? 0.27 : 0.18) : 0.001)
  // The nose enters the rollers at the beginning of the build interval.
  const progress =
    reduce || scrollY >= to
      ? 1
      : scrollY < pivot
        ? 0.5 * clamp((scrollY - release) / (pivot - release))
        : scrollY < pin
          ? 0.5 + 0.235 * clamp((scrollY - pivot) / (pin - pivot))
          : 0.735 + 0.265 * clamp((scrollY - pin) / (to - pin))
  return { flight, index, progress, midY, small, a, b, reduce, from, to }
}

// Hold the receiving roller at full width until the last tooth clears it.
// Shorten the shadow as well, so it cannot leave a horizontal sliver.
export function takeUpAt(f) {
  const clear = 0.774
  const pull = smooth(0.5, clear, f)
  const mouth = smooth(0.536, 0.692, f) * (1 - smooth(clear, 0.814, f))
  return { pull, mouth, visible: f < clear, shade: 1 - smooth(0.745, clear, f) }
}

// A single repeat of the tractor-feed stock. The mark on the leading edge
// identifies the next machine before it is assembled.
function stock(i) {
  const [name, form, value, id, code] = records[i]
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 512
  const c = canvas.getContext('2d')
  const ink = '#191a1a',
    orange = '#ff5115',
    cream = '#fffdf4'
  const rect = (x, y, w, h, col = ink) => {
    c.fillStyle = col
    c.fillRect(x, y, w, h)
  }
  const type = (s, x, y, size, col = ink, font = 'monospace', weight = 600) => {
    c.fillStyle = col
    c.font = weight + ' ' + size + 'px ' + font
    c.textBaseline = 'middle'
    c.fillText(s, x, y)
  }
  rect(0, 0, 1536, 512, cream)
  for (const y of [28, 484])
    for (let x = 24; x < 1536; x += 48) {
      c.beginPath()
      c.arc(x, y, 9, 0, 2 * PI)
      c.globalCompositeOperation = 'destination-out'
      c.fill()
      c.globalCompositeOperation = 'source-over'
    }
  for (let y of [58, 454]) {
    rect(0, y, 1536, 2, '#b4b1a8')
    for (let x = 0; x < 1536; x += 20) rect(x, y, 8, 2)
  }
  for (let x of [7, 350, 1206, 1528]) for (let y = 66; y < 450; y += 20) rect(x, y, 2, 11, '#807f79')
  rect(23, 77, 302, 362, orange)
  type('MM', 49, 143, 87, cream, 'Arial', 800)
  type('0' + (i + 1), 41, 310, 229, ink, 'Arial', 800)
  type(id, 393, 124, 35)
  type(form, 392, 375, 43)
  rect(394, 164, 767, 5)
  const sz = min(164, 1370 / name.length)
  c.font = 'bold ' + sz + 'px Arial'
  type(name, 385, 264, min(sz, (sz * 779) / c.measureText(name).width), ink, 'Arial', 700)
  for (let j = 0; j < 52; j++) if (sin(j * 7.12) > 0.03) rect(888 + 5 * j, 345, 2 + (j % 4), 60)
  type(value, 1233, 160, 46, ink, 'Arial', 700)
  type(code, 1234, 230, 26)
  for (let j = 0; j < 43; j++) rect(1233 + 6 * j, 296, 1 + ((j * j) % 5), 91)
  const tex = new T.CanvasTexture(canvas)
  tex.anisotropy = 8
  return tex
}

const W = 32,
  H = 184
function web() {
  const geo = new T.PlaneGeometry(1, 1, W, H)
  const mat = new T.ShaderMaterial({
    uniforms: { stock: { value: null }, flip: { value: 0 }, shade: { value: 0 } },
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 vUv;
    varying float depth;
    varying vec3 n;
    void main(){
      vUv=uv; depth=position.z; n=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D stock;
    uniform float shade;
    uniform float flip;
    varying vec2 vUv;
    varying float depth;
    varying vec3 n;
    void main(){
      vec2 q=vec2(fract(vUv.y),vUv.x);
      if(flip>.5)q=1.-q;
      vec4 ink=texture2D(stock,q);
      if(ink.a<.36)discard;
      if(shade>.0){
        gl_FragColor=vec4(.12,.086,.047,.13*shade);
        return;
      }
      vec3 N=normalize(n);N=N.z<0.?-N:N;
      float diffuse=dot(N,normalize(vec3(-.43,.61,.83)));
      float facing=abs(N.z);
      vec3 c=ink.rgb;
      if(n.z<0.)c=mix(vec3(1.,.33,.056),c,.13);
      float edge=smoothstep(.489,.499,abs(q.y-.5));
      c=mix(c,vec3(.88,.69,.46),edge*.48);
      float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
      if((vUv.y<.0||vUv.y>1.)&&q.y>.13&&q.y<.87&&n.z>0.){
        float p=floor(q.x*45.);
        float h=fract(q.x*45.);
        float len=fract(sin(p*4.36)*345.4);
        c=vec3(.998,.989,.951);
        if(h<.28&&q.y>.21&&q.y<.49+.31*len)c=vec3(.23,.23,.23);
        if(h<.28&&q.y>.68&&q.y<.79)c=vec3(.24,.22,.2);
        if(p<4.)c=vec3(1.,.37,.089);
      }
      c*=.70+.294*diffuse+.086*facing;
      c+=.027*(grain-.5)+.045*pow(max(0.,diffuse),9.);
      gl_FragColor=vec4(c,1.);
    }`,
  })
  const paper = new T.Mesh(geo, mat)
  paper.frustumCulled = false
  const shadow = paper.clone()
  shadow.material = mat.clone()
  shadow.material.uniforms.shade.value = 1
  shadow.material.depthWrite = false
  shadow.position.set(4, -14, -480)
  shadow.renderOrder = -1
  paper.renderOrder = 1
  return { paper, shadow, geo }
}

function makeRollers(materials) {
  const { box, drum, group, metal, ink, orange } = materials
  const root = new T.Group()
  const axle = group(root)
  drum(axle, metal, 0.062, 1.16, 0, 0, 0, 'x')
  for (let j = 0; j < 12; j++) {
    const r = (j * PI) / 6
    const rule = box(
      axle,
      j === 0 ? orange : '#686869',
      1.045,
      0.002,
      0.006,
      0,
      0.062 * cos(r),
      0.062 * sin(r),
      0,
    )
    rule.rotation.x = r
  }
  for (const side of [-1, 1]) {
    drum(axle, ink, 0.074, 0.082, 0.512 * side, 0, 0, 'x')
    box(root, ink, 0.113, 0.224, 0.151, 0.614 * side, 0.0, -0.038, 0.033)
    box(root, orange, 0.093, 0.167, 0.085, 0.616 * side, 0.0, 0.051, 0.028)
    drum(root, metal, 0.024, 0.024, 0.615 * side, 0.031, 0.095, 'z', 18)
  }
  box(root, ink, 1.21, 0.093, 0.052, 0, -0.058, -0.028, 0.018)
  return { root, axle }
}

// All coordinates in the flight path are viewport pixels. Z measures the
// paper's height off the page, so it can cross its own folds.
export function makeTransport(renderer, materials, map) {
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(0, 1, 1, 0, 1, 5000)
  cam.position.z = 2600
  scene.environment = map
  scene.environmentIntensity = 0.9
  const sun = new T.DirectionalLight(0xfff9ed, 2.05)
  sun.position.set(-4, 5, 6)
  scene.add(sun)
  const webbing = web(),
    textures = records.map((_, i) => stock(i))
  const { paper, shadow, geo } = webbing
  const mouth = makeRollers(materials),
    exit = makeRollers(materials)
  scene.add(paper, shadow, mouth.root, exit.root)
  const tangent = new T.Vector3(),
    center = new T.Vector3()
  const pos = geo.attributes.position,
    uv = geo.attributes.uv
  function roller(roller, x, y, size, amount, angle) {
    roller.root.visible = amount > 0.001
    roller.root.position.set(x, innerHeight - y, 354)
    roller.root.scale.set(size * amount, size * amount, size * amount)
    roller.axle.rotation.x = angle
  }
  return (transfer, edge) => {
    const { a, b, index: i, progress: f, small, midY, reduce } = transfer
    if (reduce || f <= 0.001 || f >= 0.998) return
    const w = innerWidth,
      h = innerHeight,
      dir = small ? -1 : b.left > a.left ? 1 : -1
    const ax = a.left + a.width * 0.5,
      ay = a.top + a.width * 0.776
    const bx = b.left + b.width * 0.5,
      by = b.top + b.width * 0.226
    const startWidth = a.width * (small ? 0.32 : 0.34),
      endWidth = b.width * 0.342
    const span = small ? min(w * 0.315, 160) : min(w * 0.157, h * 0.312)
    const pts = []
    const add = (x, y, z = 0) => pts.push(new T.Vector3(x, y, z))
    let start = ay,
      initial = ax
    if (!i) {
      start = edge.y
      initial = edge.x
      add(initial, start, 0)
      // Loop over the top of the press. The first cross section is the exact
      // projected upper edge of the printer sheet, even as the visitor rotates it.
      add(initial + 0.023 * a.width, start - 0.079 * a.width, 0.13 * a.width)
      add(initial + (small ? 0.17 : -0.065) * a.width, start - 0.008 * a.width, 0.29 * a.width)
      add(initial + (small ? 0.319 : -0.036) * a.width, start + 0.235 * a.width, 0.34 * a.width)
      add(small ? w * 0.913 : ax + 0.017 * w, ay - 0.016 * a.width, 0.21 * a.width)
    } else {
      add(ax, ay)
      add(ax, ay + 0.096 * a.width, 19)
    }
    if (small) {
      if (i) add(w * 0.84, ay + 0.144 * w, 42)
      add(w * 0.933, ay + 0.341 * w, 88)
      add(w * 0.944, midY - w * 0.469, 17)
      add(w * 0.818, midY - w * 0.174, 88)
      add(w * 0.51, midY, 132)
      add(w * 0.396, midY + w * 0.165, 46)
      add(bx, by - 0.157 * w, 10)
    } else {
      const gap = by - ay
      const freq = i % 3
      const mid = midY
      add(ax - dir * a.width * 0.034, ay + gap * 0.205, 68)
      if (freq === 0) {
        add(ax + dir * 0.065 * w, mid - 0.081 * w, 126)
        add(w * 0.5, mid, 154)
        add(bx - dir * 0.069 * w, mid + 0.078 * w, 60)
      } else if (freq === 1) {
        add(ax + dir * 0.07 * w, mid - 0.135 * w, 77)
        add(w * 0.5 - dir * 0.022 * w, mid - 0.047 * w, 35)
        add(w * 0.5 + dir * 0.114 * w, mid + 0.065 * w, 188)
        add(bx - dir * 0.014 * w, mid + 0.183 * w, 116)
      } else {
        add(w * 0.5 - dir * 0.173 * w, mid - 0.119 * w, 186)
        add(w * 0.5, mid + 0.013 * w, 56)
        add(w * 0.5 + dir * 0.172 * w, mid + 0.077 * w, 174)
      }
      add(bx, by - 0.076 * w, 21)
    }
    add(bx, by + 2)
    const curve = new T.CatmullRomCurve3(pts)
    const count = pts.length - 1
    let middle = pts.findIndex((v) => v.y >= midY)
    if (middle < 1) middle = max(1, Math.floor(count * 0.5))
    const fraction = clamp((midY - pts[middle - 1].y) / (pts[middle].y - pts[middle - 1].y || 1))
    const atMid = (middle - 1 + fraction) / count
    const first = !i ? 4 / count : 0
    const crest = min(atMid + 0.98 / count, 0.82)
    // Spool out, cross the seam, then pull the trailing edge through the nip.
    const lead = f < 0.5 ? lerp(0, crest, clamp(f / 0.5)) : lerp(crest, 1, smooth(0.5, 0.733, f))
    // Keep the receiving roller full-width until the very last perforation is underneath it.
    const { pull: takeUp, mouth: finished, visible, shade } = takeUpAt(f)
    const tail = f < 0.5 ? lerp(0, first * 0.83, smooth(0.292, 0.5, f)) : lerp(first * 0.83, 1, takeUp)
    const release = i ? smooth(0, 0.054, f) * (1 - smooth(0.485, 0.586, f)) : 0
    roller(mouth, bx, by, endWidth, finished, f * 59)
    roller(exit, ax, ay, startWidth, release, -f * 58)
    paper.visible = visible && lead - tail > 0.0001
    shadow.visible = paper.visible && shade > 0
    shadow.material.uniforms.shade.value = shade
    if (paper.visible) {
      // Arc length keeps each block of type the same physical size.
      const distances = curve.getLengths(count * 32)
      const lengthAt = (u) => {
        const k = clamp(u) * (distances.length - 1),
          i = Math.floor(k)
        return lerp(distances[i], distances[min(i + 1, distances.length - 1)], k - i)
      }
      const printed = span * 3
      const anchor = lengthAt(atMid)
      const labelAt =
        lerp(lengthAt(lead) - 0.47 * printed, anchor, smooth(0.35, 0.5, f)) +
        (lengthAt(1) - anchor + 0.53 * printed) * takeUp
      for (let row = 0; row <= H; row++) {
        const s = row / H,
          u = lerp(tail, lead, s)
        curve.getPoint(u, center)
        curve.getTangent(u, tangent)
        const norm = Math.hypot(tangent.x, tangent.y) || 1
        let sideX = tangent.y / norm,
          sideY = -tangent.x / norm
        const printer = !i ? 1 - smooth(2 / count, 4 / count, u) : 0
        const force = sin(PI * u)
        const flutter = sin(2 * PI * (u * 1.8 - f * 0.64) + i)
        const longitudinal = (lengthAt(u) - labelAt) / printed + 0.5
        const rawBank =
          (0.36 + sin(u * PI * 3 + i) * 0.79 + 0.55 * flutter) * force +
          (i % 3 === 1 ? 1.31 : 0) * force * smooth(0.06, 0.32, u) * (1 - smooth(0.32, 0.55, u))
        // Keep the title facing the reader as the ends of the sheet twist.
        const bank = rawBank * (0.28 + 0.72 * smooth(0.19, 0.49, abs(longitudinal - 0.5)))
        let width = lerp(startWidth, span, smooth(0, 0.32, u))
        width = lerp(width, endWidth, smooth(0.76, 1, u))
        if (small) {
          const tuck =
            smooth(ay, ay + 0.24 * w, center.y) * (1 - smooth(midY - 0.37 * w, midY - 0.13 * w, center.y))
          width = lerp(width, w * 0.065, tuck)
        }
        width *= lerp(i ? max(0.01, smooth(0.013, 0.068, f)) : 1, 1, smooth(0, 0.12, u))
        let dx = sideX * cos(bank) * width,
          dy = sideY * cos(bank) * width,
          dz = sin(bank) * width
        if (printer > 0) {
          dx = lerp(dx, edge.dx, printer)
          dy = lerp(dy, edge.dy, printer)
          dz = lerp(dz, edge.dz, printer)
        }
        const free = smooth(0, 0.075, f) * (1 - smooth(0.69, 0.738, f)) * smooth(0.79, 1, s)
        const bend = free * span * (0.41 + 0.13 * sin(PI * 6 * f))
        for (let col = 0; col <= W; col++) {
          const across = col / W - 0.5,
            k = row * (W + 1) + col
          const tooth = (row === H || row === 0) && col % 2 ? width * 0.014 : 0
          const arch = width * across * across * 0.119 * force
          pos.setXYZ(
            k,
            center.x + dx * across + tangent.x * tooth,
            h - center.y - dy * across - tangent.y * tooth,
            center.z + dz * across + arch + bend,
          )
          uv.setXY(k, col / W, longitudinal)
        }
      }
      pos.needsUpdate = uv.needsUpdate = true
      geo.computeVertexNormals()
      for (const piece of [paper, shadow]) {
        piece.material.uniforms.stock.value = textures[i]
        piece.material.uniforms.flip.value = dir < 0 ? 1 : 0
      }
    }
    cam.right = w
    cam.top = h
    cam.updateProjectionMatrix()
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, w, h)
    renderer.clearDepth()
    renderer.render(scene, cam)
  }
}
