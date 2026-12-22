import * as T from 'three'
import { motion, stops, names, beats, labels, releaseStop, nearest, clamp, mix, ease } from './motion.js'
import { world } from './world.js'

const $ = (s) => document.querySelector(s)
const controls = [...document.querySelectorAll('nav button')]
const play = $('#play'),
  cue = $('#cue'),
  slider = $('input'),
  rail = $('#track'),
  output = $('output')
const muted = matchMedia('(prefers-reduced-motion: reduce)')
const ink = '#201d29',
  cream = '#fff4da'
const sections = ['intro', 'uncia', 'jan', 'qapp', 'power', 'clinic'].map((key) => $('#' + key))
const briefs = [...document.querySelectorAll('.briefs p')]
const release = $('#release')
const readingStops = [...stops, releaseStop].sort((a, b) => a - b)
const cues = [
  [0.101, stops[1], 'Explore experience'],
  [0.168, releaseStop, 'Follow Pulse'],
  [0.31, stops[2], 'Next · Jan Elaaj'],
  [0.447, stops[3], 'Next · Qapp.ai'],
  [0.738, stops[4], 'Next · UrjaLens'],
  [0.795, 1, 'Turn the river'],
  [0.973, 1, 'Next · Claimline'],
  [2, 0, 'Back to India Gate'],
]
const cueAt = (u) => cues.find(([until]) => u < until)
const pointer = new T.Vector2(),
  mouse = new T.Vector2()
function write(el, s) {
  if (el.textContent !== s) el.textContent = s
}
function ui(s) {
  sections.forEach((el, i) => {
    const f = s[el.id]
    el.style.opacity = f
    el.style.translate = '0 ' + (1 - f) * (s.u >= stops[i] ? -38 : 38) + 'px'
    el.style.visibility = f > 0.002 ? 'visible' : 'hidden'
    el.inert = f < 0.76
  })
  briefs.forEach((el, i) => {
    const fade = i ? ease(0.46, 0.77, s.brief) : 1 - ease(0.23, 0.54, s.brief)
    el.style.translate = '0 ' + 16 * (i - s.brief) + 'px'
    el.style.opacity = fade
    el.setAttribute('aria-hidden', String(i !== Number(s.brief >= 0.5)))
  })
  const later = s.brief >= 0.5
  write(release.firstChild, later ? 'Launch the release ' : 'Follow the release ')
  const dark = s.patch > 0.59 || (s.p > 0.111 && s.p < 0.368) || s.p > 0.566
  const header = $('header'),
    footer = $('footer')
  header.style.color = dark ? cream : ink
  header.style.opacity = 0.13 + 0.87 * (1 - s.center)
  header.style.visibility = s.center > 0.94 ? 'hidden' : 'visible'
  footer.classList.toggle('end', s.p > 0.842)
  footer.style.color = (s.p < 0.095 && s.patch < 0.59) || s.p > 0.816 ? ink : cream
  // The river only crosses the right-hand controls in the wide layout.
  const wide = innerWidth / innerHeight >= 0.9
  cue.style.color = wide && s.power > 0.35 ? ink : wide && s.clinic > 0.35 ? cream : 'inherit'
  footer.style.textShadow = s.center > 0.55 ? '0 1px 6px #25162e' : 'none'
  const active = s.u > 0.08 && s.u < 0.271 ? 1 : stops.indexOf(nearest(s.u, stops))
  controls.forEach((e, i) =>
    active === i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current'),
  )
  cue.classList.toggle('rewind', s.u >= 0.973)
  write($('#hint'), s.u < 0.016 ? 'Scroll to explore' : cueAt(s.u)[2])
  rail.style.setProperty('--progress', 100 * s.u + '%')
  slider.value = Math.round(1000 * s.u)
  slider.setAttribute(
    'aria-valuetext',
    labels[beats.indexOf(nearest(s.u))] + ' · ' + Math.round(100 * s.u) + '%',
  )
  write(output, String(Math.round(100 * s.u)).padStart(2, '0') + '%')
}
function run() {
  const renderer = new T.WebGLRenderer({
    canvas: $('#view'),
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.setClearColor(0, 0)
  renderer.autoClear = false
  const draw = world(renderer)
  let length,
    position = 0,
    old = -1,
    last = 0,
    clock = 0,
    previous = 0,
    kick = 0,
    travel = null,
    manual = false,
    playing = false
  function size() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2621440 / (w * h))))
    renderer.setSize(w, h, false)
    length = Math.max(1, document.documentElement.scrollHeight - h)
    old = -1
  }
  size()
  const sync = () => scrollTo({ top: position * length, behavior: 'instant' })
  function stop() {
    travel = null
    if (!playing) return
    play.setAttribute('aria-label', 'Play')
    play.title = 'Play'
    play.classList.remove('running')
    playing = false
  }
  function go(to) {
    stop()
    manual = false
    if (muted.matches) {
      position = to
      sync()
      return
    }
    travel = {
      from: position,
      to,
      start: performance.now(),
      duration: Math.min(5400, 660 + Math.abs(position - to) * 13200),
    }
  }
  addEventListener('resize', () => {
    size()
    sync()
  })
  for (const name of ['wheel', 'touchstart', 'pointerdown'])
    addEventListener(
      name,
      (e) => {
        if (e.type === 'wheel' || !e.target.closest('#play')) stop()
        if (e.type === 'wheel' || !e.target.closest('#track')) manual = false
      },
      { passive: true },
    )
  play.addEventListener('click', () => {
    if (playing) {
      stop()
      return
    }
    travel = null
    manual = false
    playing = true
    if (position > 0.998) position = 0
    play.title = 'Pause'
    play.setAttribute('aria-label', 'Pause')
    play.classList.add('running')
  })
  slider.addEventListener('input', () => {
    stop()
    manual = true
    position = slider.valueAsNumber / 1000
    sync()
  })
  slider.addEventListener('change', () => {
    if (!muted.matches) manual = false
  })
  document
    .querySelectorAll('[data-stop]')
    .forEach((el) => el.addEventListener('click', () => go(stops[el.dataset.stop])))
  cue.addEventListener('click', () => go(cueAt(position)[1]))
  release.addEventListener('click', () => go(position < 0.168 ? releaseStop : stops[2]))
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target === slider) return
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault()
      if (e.key === 'Home' || e.key === 'End') go(e.key === 'End' ? 1 : 0)
      else
        go(
          e.key === 'ArrowLeft'
            ? (steps()
                .filter((x) => x < position - 0.017)
                .pop() ?? 0)
            : (steps().find((x) => x > position + 0.017) ?? 1),
        )
    } else if ([' ', 'PageUp', 'PageDown', 'ArrowDown', 'ArrowUp', 'Escape'].includes(e.key)) {
      stop()
      manual = false
    }
  })
  addEventListener('pointermove', (e) => {
    if (!muted.matches && e.pointerType === 'mouse')
      pointer.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight)
  })
  document.documentElement.addEventListener('pointerleave', () => pointer.set(0, 0))
  muted.addEventListener('change', () => {
    stop()
    manual = false
    pointer.set(0, 0)
    mouse.set(0, 0)
    kick = 0
    old = -1
  })
  function steps() {
    return muted.matches ? readingStops : beats
  }
  function chapter() {
    const hash = location.hash.slice(1).toLowerCase()
    const target = hash === 'pulse' ? releaseStop : stops[names.indexOf(hash)]
    if (target === undefined) return
    stop()
    position = target
    manual = false
    sync()
    old = -1
  }
  addEventListener('hashchange', chapter)
  position = clamp(scrollY / length)
  chapter()
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.102)
    if (document.hidden) {
      last = now
      requestAnimationFrame(frame)
      return
    }
    if (playing) {
      const reading = ease(0.041, 0.014, Math.abs(position - nearest(position, readingStops)))
      position = clamp(position + dt * mix(0.033, 0.013, reading))
      sync()
      if (position >= 1) stop()
    } else if (travel) {
      const k = clamp((now - travel.start) / travel.duration)
      position = mix(travel.from, travel.to, ease(0, 1, k))
      sync()
      if (k >= 1) travel = null
    } else {
      const goal = clamp(scrollY / length)
      if (manual || Math.abs(goal - position) < 0.00006) position = goal
      else if (muted.matches) position = nearest(goal, readingStops)
      else position = mix(position, goal, 1 - Math.exp(-11.4 * dt))
    }
    const change = old < 0 || Math.abs(old - position) > 0.000001
    const velocity = Math.abs(position - previous) / Math.max(0.008, dt)
    if (!change && (muted.matches || now - last < 32)) {
      requestAnimationFrame(frame)
      return
    }
    kick =
      muted.matches || old < 0 ? 0 : mix(kick, clamp((velocity - 0.056) * 2.8), 1 - Math.exp(-7.2 * dt))
    if (!muted.matches) clock += dt
    mouse.lerp(pointer, 1 - Math.exp(-6.4 * dt))
    const s = motion(position)
    draw(s, innerWidth, innerHeight, clock, mouse, kick)
    if (change) ui(s)
    previous = position
    old = position
    last = now
    $('#message').hidden = true
    requestAnimationFrame(frame)
  }
  frame(performance.now())
}
try {
  run()
} catch (e) {
  console.error(e)
  $('#message').textContent =
    'This 3D portfolio needs WebGL 2. Try a browser with hardware acceleration enabled.'
}
