'use strict'
import * as T from 'three'
import {
  motion,
  stops,
  reading,
  labels,
  releaseStop,
  nearest,
  clamp,
  mix,
  ease,
  slug,
  fromSlug,
  chapterOf,
  nextStop,
} from './motion.js'
import { world } from './world.js'
import { interactions } from './interactions.js'

const $ = (s) => document.querySelector(s)
const controls = [...document.querySelectorAll('nav [data-stop]')]
const play = $('#play'),
  cue = $('#cue'),
  slider = $('input'),
  rail = $('#track'),
  output = $('output')
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const muted = { matches: preference.matches }
const still = $('#still')
const index = $('#index'),
  header = $('header'),
  footer = $('footer')
const sections = ['intro', 'uncia', 'jan', 'qapp', 'power', 'clinic'].map((key) => $('#' + key))
const briefs = [...document.querySelectorAll('.briefs p')]
const pointer = new T.Vector2(),
  mouse = new T.Vector2()
const cues = [
  'Next · Uncia',
  'Next · Pulse',
  'Next · Jan Elaaj',
  'Next · Qapp.ai',
  'Next · UrjaLens',
  'Turn the river',
  'Get in touch',
]
const write = (el, value) => {
  if (el.textContent !== value) el.textContent = value
}
const announce = (msg) => write($('#announcement'), msg)
const cueIndex = (p) => reading.indexOf(nextStop(p, true)) - 1
function ui(s) {
  const p = s.position
  sections.forEach((el, i) => {
    const f = s[el.id]
    const hidden = f < 0.22
    if (el.hidden !== hidden) el.hidden = hidden
    if (hidden) return
    if (el.inert) el.inert = false
    el.style.translate = '0 ' + (1 - f) * (p > stops[i] ? -20 : 20) + 'px'
  })
  briefs[0].hidden = s.brief >= 0.5
  briefs[1].hidden = s.brief < 0.5
  const dark = s.patch > 0.59 || (s.p > 0.111 && s.p < 0.368) || s.p > 0.566
  header.classList.toggle('dark', dark)
  header.classList.toggle('crossing', s.center > 0.3)
  footer.classList.toggle('crossing', s.center > 0.3)
  footer.classList.toggle('dark', (s.p >= 0.095 || s.patch >= 0.59) && s.p < 0.816)
  const wide = innerWidth / innerHeight >= 0.9
  cue.style.color =
    wide && s.power > 0.35 ? 'var(--ink)' : wide && s.clinic > 0.35 ? 'var(--paper)' : 'inherit'
  const current = chapterOf(p)
  for (const [i, e] of controls.entries()) {
    if (e.hasAttribute('aria-current') !== (current === i)) {
      if (current === i) e.setAttribute('aria-current', 'step')
      else e.removeAttribute('aria-current')
    }
  }
  const currentLabel = labels[current]
  if ($('#chapters span').textContent !== currentLabel) {
    write($('#chapters span'), currentLabel)
    $('#chapters').setAttribute('aria-label', currentLabel + ' · Chapters')
  }
  write(
    $('#hint'),
    p > 0.94
      ? cues[6]
      : p > 0.765
        ? 'Next · Claimline'
        : p < 0.016
          ? 'Scroll to explore'
          : cues[cueIndex(p)],
  )
  cue.classList.toggle('contacting', p > 0.94)
  const percent = Math.round(p * 100)
  rail.style.setProperty('--progress', 100 * p + '%')
  if (slider.valueAsNumber !== Math.round(1000 * p)) slider.value = Math.round(1000 * p)
  const value = labels[current] + ' · ' + percent + '%'
  if (slider.getAttribute('aria-valuetext') !== value) slider.setAttribute('aria-valuetext', value)
  write(output, String(percent).padStart(2, '0') + '%')
}
function fallback() {
  document.body.classList.add('flat')
  $('main').hidden = true
  document.body.classList.remove('paused')
  if (!index.open) index.show()
  index.classList.remove('directory')
  index.scrollTop = 0
  for (const e of index.querySelectorAll('button')) e.disabled = true
}
function run() {
  document.body.classList.remove('flat')
  for (const button of index.querySelectorAll('button')) button.disabled = false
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
  let quality = 1,
    count = 0,
    slow = 0,
    fastWindows = 0,
    dirty = true,
    paused = false
  history.scrollRestoration = 'manual'
  function size() {
    const w = innerWidth,
      h = innerHeight
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, Math.sqrt(2097152 / (w * h))))
    renderer.setSize(w, h, false)
    length = Math.max(1, document.documentElement.scrollHeight - h)
    old = -1
  }
  const sync = () => scrollTo({ top: position * length, behavior: 'instant' })
  function stop() {
    travel = null
    if (!playing) return
    play.setAttribute('aria-label', 'Play tour')
    play.title = 'Play tour'
    play.classList.remove('running')
    playing = false
  }
  function save(to, push = false) {
    const hash = '#' + slug(to)
    if (location.hash !== hash) history[push ? 'pushState' : 'replaceState'](null, '', hash)
  }
  function jump(to, push = false) {
    stop()
    manual = false
    position = previous = to
    old = -1
    kick = 0
    sync()
    save(to, push)
    announce(to === releaseStop ? 'Pulse release' : labels[chapterOf(to)])
  }
  function go(to, animate = false) {
    stop()
    controls3D.close(false)
    if (!animate || muted.matches || Math.abs(position - to) > 0.31) jump(to, true)
    else {
      manual = false
      travel = {
        from: position,
        to,
        start: performance.now(),
        duration: Math.min(1670, 470 + Math.abs(position - to) * 5300),
      }
    }
  }
  const controls3D = interactions({
    stop,
    jump,
    reduced: muted,
    announce,
    invalidate: () => {
      dirty = true
    },
    launch: () => go(stops[2], true),
  })
  function openIndex(chapters = false) {
    stop()
    paused = true
    document.body.classList.add('paused')
    index.classList.toggle('directory', chapters)
    index.showModal()
    index.scrollTop = 0
    $('#close').focus({ preventScroll: true })
  }
  function resume() {
    document.body.classList.remove('paused')
    paused = false
    old = -1
    last = performance.now()
  }
  index.addEventListener('close', () => {
    if (paused && !index.open) resume()
  })
  $('#close').onclick = () => index.close()
  index.addEventListener('click', (e) => {
    if (e.target === index) index.close()
  })
  $('#overview').onclick = () => openIndex()
  $('#chapters').onclick = () => openIndex(true)

  size()
  addEventListener('resize', () => {
    size()
    sync()
  })
  // Keyboard activation and assistive technology can trigger clicks without
  // an earlier pointer event. Pause a running tour for every interaction.
  document.addEventListener(
    'click',
    (e) => {
      if (!e.target.closest('#play')) stop()
    },
    true,
  )
  for (const name of ['wheel', 'touchstart', 'pointerdown'])
    addEventListener(
      name,
      (e) => {
        if (paused) return
        if (name === 'wheel' || !e.target.closest('#play')) stop()
        if (name === 'wheel' || !e.target.closest('#track')) manual = false
      },
      { passive: true },
    )
  play.addEventListener('click', () => {
    if (playing) {
      stop()
      return
    }
    controls3D.close(false)
    travel = null
    manual = false
    playing = true
    if (position > 0.998) position = 0
    play.title = 'Pause tour'
    play.setAttribute('aria-label', 'Pause tour')
    play.classList.add('running')
  })
  slider.addEventListener('input', () => {
    stop()
    controls3D.close(false)
    manual = true
    position = slider.valueAsNumber / 1000
    if (muted.matches) position = nearest(position)
    sync()
  })
  slider.addEventListener('change', () => (manual = false))
  document.querySelectorAll('[data-stop]').forEach((el) =>
    el.addEventListener('click', () => {
      if (index.open) {
        index.close()
        resume()
      }
      go(stops[el.dataset.stop], el.closest('section') !== null)
      if (!el.closest('header')) $('.mark').focus({ preventScroll: true })
    }),
  )
  cue.onclick = () => (position > 0.94 ? openIndex() : go(nextStop(position, true), true))
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || paused) return
    if (e.target === slider && !muted.matches) return
    if (e.key === ' ' && e.target === document.body) {
      e.preventDefault()
      go(nextStop(position, !e.shiftKey))
      return
    }
    if (e.key === 'Escape') {
      stop()
      return
    }
    const first = e.key === 'Home',
      end = e.key === 'End'
    const forward = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)
    if (first || end || forward || ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) {
      e.preventDefault()
      go(first ? 0 : end ? 1 : nextStop(position, forward))
      if (!e.target.closest('header,footer')) $('.mark').focus({ preventScroll: true })
    } else if (e.key === ' ') stop()
  })
  addEventListener('pointermove', (e) => {
    if (!muted.matches && e.pointerType === 'mouse' && !paused)
      pointer.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight)
  })
  document.documentElement.addEventListener('pointerleave', () => pointer.set(0, 0))
  function syncMotion() {
    still.setAttribute('aria-pressed', String(muted.matches))
    still.title = muted.matches ? 'Resume scene motion' : 'Freeze scene motion'
    play.hidden = muted.matches
    document.body.classList.toggle('still', muted.matches)
  }
  function setMotion(reduced) {
    muted.matches = reduced
    syncMotion()
    pointer.set(0, 0)
    mouse.set(0, 0)
    jump(nearest(position))
    announce(reduced ? 'Motion frozen. Scroll or use arrow keys to change chapters.' : 'Scene motion on')
  }
  still.onclick = () => setMotion(!muted.matches)
  preference.addEventListener('change', () => setMotion(preference.matches))
  syncMotion()
  function chapter() {
    const name = location.hash.slice(1).toLowerCase()
    const target = fromSlug(name) ?? 0
    if (index.open) index.close()
    controls3D.close(false)
    jump(target)
    // Keep bookmarks to the former homepage useful when visitors return.
    const section = name === 'depth' ? 'skills' : name
    if (['research', 'education', 'skills', 'contact', 'resume', 'overview'].includes(section)) {
      openIndex()
      const heading = index.querySelector(`[data-overview="${section}"]`)
      if (heading) index.scrollTop = heading.offsetTop - index.querySelector('.sheetbar').offsetHeight - 12
    }
  }
  addEventListener('hashchange', chapter)
  chapter()
  let saved = slug(position)
  // Change render scale only after a sustained slowdown. Never resize the
  // text/UI layer or degrade rendering because of intentionally idle frames.
  function adapt(delta) {
    if (delta < 5 || delta > 150) return
    if (delta > 26) slow++
    if (++count < 36) return
    fastWindows = slow < 2 ? fastWindows + 1 : 0
    if (slow > 9) quality = Math.max(0.72, quality - 0.14)
    else if (fastWindows >= 5) {
      quality = Math.min(1, quality + 0.07)
      fastWindows = 0
    }
    count = slow = 0
  }
  let wasBusy = false
  function frame(now) {
    if (document.hidden || paused) {
      last = now
      requestAnimationFrame(frame)
      return
    }
    const delta = Math.max(0, now - last),
      dt = Math.min(delta / 1000, 0.08)
    if (playing) {
      const read = ease(0.055, 0.022, Math.abs(position - nearest(position)))
      position = clamp(position + dt * mix(0.062, 0.018, read))
      sync()
      if (position >= 1) stop()
    } else if (travel) {
      const k = clamp((now - travel.start) / travel.duration)
      position = mix(travel.from, travel.to, ease(0, 1, k))
      sync()
      if (k >= 1) {
        travel = null
        announce(position === releaseStop ? 'Pulse release' : labels[chapterOf(position)])
      }
    } else {
      const goal = clamp(scrollY / length)
      if (muted.matches) position = nearest(goal)
      else if (manual || Math.abs(goal - position) < 0.0001) position = goal
      else position = mix(position, goal, 1 - Math.exp(-17 * dt))
    }
    const change = old < 0 || Math.abs(old - position) > 0.000001
    const busy =
      change ||
      dirty ||
      (!muted.matches && (controls3D.active || mouse.distanceToSquared(pointer) > 0.00008))
    if (!busy && (muted.matches || delta < 31)) {
      requestAnimationFrame(frame)
      return
    }
    if (wasBusy && busy) adapt(delta)
    if ((!busy || muted.matches) && quality < 1) {
      // Drop back to full detail when the camera stops.
      quality = 1
      count = slow = fastWindows = 0
    }
    wasBusy = !!busy
    const velocity = Math.abs(position - previous) / Math.max(0.008, dt)
    kick = muted.matches || old < 0 ? 0 : mix(kick, clamp((velocity - 0.085) * 1.65), 1 - Math.exp(-8 * dt))
    if (!muted.matches) clock += dt
    mouse.lerp(pointer, 1 - Math.exp(-7.4 * dt))
    const s = motion(position)
    controls3D.update(s, dt)
    draw(s, innerWidth, innerHeight, clock, mouse, kick, controls3D, quality)
    if (change) ui(s)
    if (!travel) {
      const name = slug(position)
      if (saved !== name || old < 0) save(position)
      saved = name
    }
    previous = old = position
    dirty = false
    last = now
    $('#message').hidden = true
    requestAnimationFrame(frame)
  }
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    paused = true
    fallback()
  })
  frame(performance.now())
}
index.close()
try {
  run()
} catch (e) {
  console.error(e)
  fallback()
}
