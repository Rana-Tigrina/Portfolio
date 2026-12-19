import * as T from 'three'
import { clamp, lerp, smooth } from './journey.js'
import { slips, windowStep } from './pattern.js'
import { makeTags } from './tags.js'

const { cos, sin, min, max, abs } = Math
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]
const unit = (x, a, b) => Math.max(a, Math.min(b, x))
const move = (p) => 'M' + p.join(' ')
const bend = (a, b, end) => ' C' + a + ' ' + b + ' ' + end
const eye = (p, d) => [p.x + d * 0.375 * p.w * p.k * cos(p.angle), p.y + d * 0.375 * p.w * p.k * sin(p.angle)]
// The orange full stop, brass eyelets and world coordinates meet in logical
// screen pixels. Only the camera projects objects on the far bank.
function cord(root, number) {
  const ns = 'http://www.w3.org/2000/svg'
  const el = document.createElementNS(ns, 'g')
  el.innerHTML =
    '<path class="edge"/><path class="silk"/><path pathLength="100" class="spark"/><path class="catch"/>'
  const [edge, silk, spark, hit] = el.children
  root.append(el)
  hit.dataset.pull = number
  const pin = document.createElementNS(ns, 'g')
  pin.innerHTML = '<circle class="halo" r="10"/><circle class="knot" r="4"/><circle class="seed" r="1.5"/>'
  root.append(pin)
  return (d, opacity, point, t) => {
    el.style.opacity = opacity
    pin.style.opacity = point ? opacity : 0
    if (!opacity) {
      hit.removeAttribute('d')
      return
    }
    for (const line of [edge, silk, spark, hit]) line.setAttribute('d', d)
    spark.setAttribute('stroke-dashoffset', -t * 41)
    if (point) pin.setAttribute('transform', 'translate(' + point + ')')
  }
}
function makeHandle(root, j) {
  const b = document.createElement('button')
  b.className = 'paper-pull'
  b.hidden = true
  b.dataset.pull = j
  root.append(b)
  return (p, data, hint, available) => {
    b.hidden = !p || !available
    if (b.hidden) return
    const text = data.join(' · ') + ' · ' + hint
    if (b.getAttribute('aria-label') !== text) b.setAttribute('aria-label', text)
    b.style.width = Math.round(0.88 * p.w) + 'px'
    b.style.height = Math.round(max(44, 0.35 * p.w)) + 'px'
    b.style.transform =
      'translate(' + p.x + 'px,' + p.y + 'px) translate(-50%,-50%) rotate(' + p.angle + 'rad)'
  }
}

export function stitch(renderer, pins) {
  const root = document.createElement('div')
  root.id = 'thread'
  root.innerHTML = '<svg aria-hidden="true" width="100%" height="100%"></svg>'
  const svg = root.firstElementChild
  const river = document.getElementById('river')
  river.before(root)
  const lines = [0, 0, 1, 1].map((n) => cord(svg, n))
  const handles = [0, 1].map((n) => makeHandle(root, n))
  const titles = Array.from(document.querySelectorAll('.stage h2 span'))
  const action = document.querySelector('#action span')
  const labels = Array.from(document.querySelectorAll('.stage .label'))
  const tags = makeTags(renderer)
  const temp = new T.Vector3()
  let hits = [],
    last,
    origin,
    pull,
    delay = 0
  const offsets = [
    [0, 0],
    [0, 0],
  ]
  function pick(x, y) {
    let closest,
      score = 1
    for (const hit of hits) {
      const d = ((x - hit.p[0]) / hit.w) ** 2 + ((y - hit.p[1]) / hit.h) ** 2
      if (d < score) {
        score = d
        closest = hit
      }
    }
    return closest?.value
  }
  function draw(t, state, camera, active, visited) {
    const { flight, journey, small, viewHeight: h, reduce } = state
    const w = innerWidth,
      i = Math.round(journey)
    if (flight < 0.88) {
      root.hidden = true
      hits = []
      last = null
      return
    }
    root.hidden = false
    const distance = abs(i - journey)
    const k = reduce ? 1 : (1 - smooth(0.06, 0.382, distance)) * smooth(0.901, 0.994, flight)
    const ready = k > 0.86 && flight > 0.991
    const turn = flight < 1 ? 0 : 1 - k
    root.classList.toggle('engaged', ready)
    const project = (vec) => {
      temp.copy(vec).project(camera)
      return [(temp.x + 1) * 0.5 * w, (1 - temp.y) * 0.5 * h]
    }
    const point = (id) => project(pins[id])
    const set = (prefix, n) => Array.from({ length: n }, (_, j) => point(prefix + j))
    const boat = point('bow')
    const { target: n, value, miss } = active[i]
    const data = slips(i, n, miss, visited.filter(Boolean).length)
    if (turn > 0.5) data[0] = state.destination
    const split = i === 1 ? smooth(0.02, 0.96, value) : 0
    if (i === 1 && split > 0.001 && data.length === 1) data.push(slips(1, 1)[1])
    const wide = min(1, w / 1300)
    const px = w / (camera.right - camera.left)
    hits = []
    const hit = (p, value, rx, ry = rx) => {
      if (ready) hits.push({ p, value, w: max(19, px * rx), h: max(18, px * ry) })
      return p
    }
    const focus = (list, a) => {
      const j = Math.floor(a)
      return mix(list[j], list[min(j + 1, list.length - 1)], a - j)
    }
    let ends = [],
      notes
    switch (i) {
      case 0: {
        const windows = set('home', 10)
        windows.forEach((p, j) => hit(p, (j + 1) * windowStep, 0.54, 0.78))
        // Follow the last live window as the meter animates.
        const lit = unit(value / windowStep, 0, windows.length)
        ends = [focus([boat, ...windows], lit)]
        break
      }
      case 1: {
        const boats = set('skiff', 2)
        boats.forEach((p) => hit(p, 1 - n, 1.32, 1))
        hit(point('clinic'), 1 - n, 3.8, 3.33)
        ends = [mix(mix(...boats, 0.5), boats[0], split), boats[1]]
        break
      }
      case 2: {
        const shelves = set('book', 5)
        shelves.forEach((p, j) => hit([p[0], p[1] + 0.86 * px], j, 0.56, 1.5))
        ends = [miss ? boat : focus(shelves, value)]
        break
      }
      case 3:
        notes = set('note', 13)
        ends = [hit(notes[0], 1 - n, 1.6, 1.63)]
        hit(notes[12], 1 - n, 1.6, 1.63)
        break
      case 4: {
        const lamps = [point('lampL'), point('lampR')]
        lamps.forEach((p) => hit(p, 0, 0.69, 1.36))
        const outlet = hit(point('inlet'), 1, 1.19, 1.21)
        ends = [mix(lamps[0], outlet, value)]
        break
      }
      case 5: {
        const jobs = set('job', 3)
        jobs.forEach((p, j) => hit([p[0], p[1] + 1.53 * px], j, 1.35, 2.49))
        ends = [focus(jobs, value)]
        break
      }
      case 6:
        ends = [hit(point('star'), 1 - n, 3.8, 1.72)]
        hit(point('dial'), 1 - n, 3.6, 3.5)
        break
      case 7:
        ends = [boat]
        break
    }
    const tick = reduce ? 0 : t
    if (last !== i || state.measureThread || !origin) {
      const r = (small ? labels : titles)[i].getBoundingClientRect()
      origin = small
        ? [r.left + 3.5, r.top + r.height * 0.5]
        : [r.left + r.width * 0.5, r.top + r.height * 0.5]
    }
    if (last !== i) {
      pull = null
      offsets.forEach((a) => a.fill(0))
    }
    const dt = min(0.1, t - delay)
    delay = t
    last = i
    const stock = small ? min(169, w * 0.355) : unit(w * 0.148, 136, 253)
    const yFactor = [0.227, 0.438, 0.314, 0.344, 0.305, 0.25, 0.455, 0.388][i]
    const baseY = small
      ? h * ([0, 2, 5, 6].includes(i) ? 0.612 : i === 1 ? 0.397 : 0.293)
      : unit(0.57 * yFactor * h + 0.43 * origin[1], max(0.18 * h, 99), 0.58 * h)
    const firstX = small ? 0.207 * w : max(0.512 * w, 0.436 * w + stock * 0.49)
    const poses = []
    const pulse = tick
    for (let j = 0; j < 2; j++) {
      const show = j ? split * smooth(0.22, 0.9, k) : k + turn
      if (show <= 0.003) break
      const hand = pull?.j === j
      const width = stock * lerp(1 - 0.106 * split, small ? 0.91 : 1.02, turn)
      const o = offsets[j]
      for (let d = 0; d < 2; d++) o[d] = hand ? pull.offset[d] : reduce ? 0 : o[d] * Math.exp(-dt * 9)
      const tension = clamp(Math.hypot(...o) / (width * 0.39))
      const a = (j ? 0.092 : -0.092) + 0.036 * sin(tick * 1.41 + 2 * j)
      const angle = lerp(a * (1 - tension) + 0.29 * (1 - show), -0.085 + 0.052 * sin(tick * 2), turn)
      const x = lerp(firstX, j ? (small ? 0.777 : 0.866) * w : firstX, j ? split : 0)
      const y = baseY + (j ? -0.078 * h * split : 0)
      const leftEdge = lerp(0.426 * w, origin[0] + 8, clamp(1 - abs(y + o[1] - origin[1]) / (width * 0.35)))
      const rest = [
        unit(x + o[0], small ? width * 0.49 : leftEdge + width * 0.43, w - 0.49 * width),
        unit(
          y + o[1] + (reduce ? 0 : 4 * sin(tick * 1.71 + j)),
          max(72, h * 0.142) + width * 0.14,
          h * 0.83 - width * 0.19,
        ),
      ]
      // The second receipt peels off the first along the same string.
      const home = j ? [poses[0].x, poses[0].y] : boat
      const tow = [
        max(width * 0.5, boat[0] - min(0.248 * w, 340)),
        min(h * 0.905, boat[1] + (small ? 0.08 : 0.056) * h + sin(tick * 2.12) * 3),
      ]
      const [cx, cy] = mix(home, mix(rest, tow, turn), show)
      poses.push({ x: cx, y: cy, k: show, w: width, angle, tension, turn })
    }
    tags(data, poses, tick)
    const text = action.textContent
    handles.forEach((fn, j) => fn(poses[j], data[j], text, ready && (!j || split > 0.88)))
    // The tag turns over to reveal its destination and trails behind the boat.
    // The same eyelet becomes a tow line during the crossing.
    const wake = 1 - smooth(0.01, 0.58, k)
    const from = turn && poses[0] ? eye(poses[0], 1) : [boat[0] - min(w * 0.32, 375), boat[1] + h * 0.068]
    const size = min(small ? 15 : 26 * wide, Math.hypot(from[0] - boat[0], from[1] - boat[1]) * 0.146)
    const c = mix(from, boat, 0.43)
    const wind = sin(tick * 1.81) * size * 0.19
    lines[3](
      move(from) +
        bend([from[0] + size * 2, from[1] + size], [c[0] + size, c[1] - wind], c) +
        bend(
          [c[0] - size, c[1] + wind],
          [c[0] - 0.7 * size, c[1] - 1.45 * size],
          [c[0] + size * 0.31, c[1] - 0.66 * size],
        ) +
        bend([c[0] + size * 1.5, c[1] + size], [boat[0] - size * 1.6, boat[1] + size * 0.6], boat),
      wake * smooth(0.88, 0.925, flight),
      null,
      pulse,
    )
    if (!poses.length) {
      for (let n = 0; n < 3; n++) lines[n]('', 0)
      return
    }
    const primary = poses[0],
      left = eye(primary, -1)
    const start = origin
    const dx = left[0] - start[0]
    const loop = min(23 * wide, abs(dx) * 0.127) * (1 - primary.tension) * k
    const m = mix(start, left, 0.55)
    const d = small
      ? move(start) +
        bend([start[0] - k * 12, lerp(start[1], left[1], 0.43)], [left[0] - k * 14, left[1] + 24], left)
      : move(start) +
        bend([start[0] + dx * 0.22, start[1] + 4], [m[0] + loop * 1.36, m[1] + loop * 1.46], m) +
        bend(
          [m[0] - loop * 1.62, m[1] - loop * 1.72],
          [m[0] - loop * 1.54, m[1] + loop * 1.8 + wind],
          [m[0] + loop * 0.38, m[1] + loop * 0.45],
        ) +
        bend(
          [m[0] + loop * 1.34, m[1] - loop * 0.19],
          [left[0] - 0.23 * dx, left[1] + 0.17 * dx * (1 - primary.tension)],
          left,
        )
    const margin = small ? clamp((origin[1] - h + 38) / 30) : clamp((origin[1] - 0.088 * h) / (0.05 * h))
    lines[0](d, margin * k * clamp(active[i].el.opacity * 3), null, pulse)
    for (let j = 0; j < 2; j++) {
      const tag = poses[j]
      if (!tag) {
        lines[j + 1]('', 0)
        continue
      }
      const a = eye(tag, j ? -1 : 1),
        b = mix(boat, ends[j], k)
      const sag =
        (1 - tag.tension) *
        min(55, (Math.abs(b[0] - a[0]) + abs(a[1] - b[1])) * 0.31) *
        (1 + 0.13 * sin(tick * 1.68))
      const stem = mix(a, b, 0.53)
      let path = move(a) + bend([a[0] + (j ? -1 : 1) * sag, a[1] + sag * 0.55], [stem[0], b[1] + sag], b)
      if (notes) {
        for (const p of notes.slice(1)) path += ' L' + mix(boat, p, k)
      }
      lines[j + 1](path, tag.k * (1 - wake), notes ? mix(boat, notes[12], k) : b, pulse + 1.6)
    }
  }
  return {
    draw,
    pick,
    pull: (j, x, y) => {
      pull = j === null ? null : { j, offset: [x, y] }
    },
  }
}
