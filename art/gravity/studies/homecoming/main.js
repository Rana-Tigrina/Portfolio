'use strict'
import * as T from 'three'
import {
  motion,
  sections as sectionIds,
  stops,
  settleTarget,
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
import { setupContact } from './contact.js'

const $ = (s) => document.querySelector(s)
const controls = [...document.querySelectorAll('nav [data-stop]')]
const cue = $('#cue'),
  slider = $('#track input'),
  rail = $('#track')
const preference = matchMedia('(prefers-reduced-motion: reduce)')
const motionKey = 'portfolio-reduce-motion'
let motionOverride = null
try {
  const stored = localStorage.getItem(motionKey)
  if (stored === 'true' || stored === 'false') motionOverride = stored === 'true'
} catch {
  // Motion controls still work for this visit when storage is unavailable.
}
const muted = { matches: motionOverride ?? preference.matches }
const still = $('#still')
const main = $('main')
const chapterLinks = [...document.querySelectorAll('#index [data-stop]')]
const turnHint = $('[data-pin="gate"]')
const contact = setupContact()
const index = $('#index'),
  header = $('header'),
  footer = $('footer')
const sections = sectionIds.map((key) => $('#' + key))
const headings = sections.map((section) => section.querySelector('h1, h2'))
for (const heading of headings) heading.tabIndex = -1
const briefs = [...document.querySelectorAll('.briefs p')]
$('.ticks').style.background =
  'linear-gradient(90deg,' +
  stops
    .slice(0, -1)
    .map(
      (p) =>
        'transparent ' +
        p * 100 +
        '%,currentColor ' +
        p * 100 +
        '% calc(' +
        p * 100 +
        '% + 1px),transparent calc(' +
        p * 100 +
        '% + 1px)',
    )
    .join(',') +
  ')'
const pointer = new T.Vector2(),
  mouse = new T.Vector2()
const write = (el, value) => {
  if (el.textContent !== value) el.textContent = value
}
const announce = (msg) => write($('#announcement'), msg)
const atEnd = (p) => p >= 0.983
const wheelPause = 240
const loopDuration = 680
function ui(s, guided, held, seeking, looping) {
  const p = s.tour
  main.classList.toggle('looping', looping)
  sections.forEach((el, i) => {
    const f = s[el.id]
    const hidden = f < (looping ? 0.001 : 0.22)
    if (el.hidden !== hidden) el.hidden = hidden
    if (hidden) return
    const inert = looping && i === 0
    if (el.inert !== inert) el.inert = inert
    el.style.opacity = String(looping ? f : ease(0, 0.46, f))
    el.style.transformOrigin = 'left center'
    el.style.rotate = looping ? 'none' : 'y ' + (1 - f) * (p > stops[i] ? -21 : 21) + 'deg'
    el.style.translate = looping ? 'none' : '0 ' + (1 - f) * (p > stops[i] ? -20 : 20) + 'px'
  })
  if (briefs[0].hidden !== (s.brief >= 0.5)) {
    briefs[0].hidden = s.brief >= 0.5
    briefs[1].hidden = s.brief < 0.5
  }
  const dark = s.patch > 0.59 || (s.p > 0.111 && s.p < 0.368) || (s.p > 0.566 && s.dawn < 0.5)
  // Use the same chapter weights as the camera so reversing a swipe
  // brings the interface back at exactly the same point in the scene.
  main.classList.toggle('transit', !muted.matches && !held && !seeking && s.center > 0.60)
  header.classList.toggle('dark', dark)
  header.classList.toggle('crossing', s.center > 0.3)
  footer.classList.toggle('crossing', s.center > 0.3)
  footer.classList.toggle(
    'dark',
    ((s.p >= 0.095 || s.patch >= 0.59) && s.p < 0.816) || (s.departure > 0.4 && s.dawn < 0.5),
  )
  const wide = innerWidth / innerHeight >= 0.9
  footer.classList.toggle('river', wide && (s.power > 0.3 || s.clinic > 0.3))
  footer.classList.toggle('hospital', wide && s.clinic > 0.3)
  const current = chapterOf(p)
  const active =
    current === stops.length - 1 ? null : controls.filter((el) => Number(el.dataset.stop) <= current).at(-1)
  for (const el of controls) {
    if (el === active && !el.hasAttribute('aria-current')) el.setAttribute('aria-current', 'step')
    else if (el !== active && el.hasAttribute('aria-current')) el.removeAttribute('aria-current')
  }
  const currentLabel = nearest(p) === releaseStop ? 'Pulse' : labels[current]
  const opening = !guided && p < 0.01
  cue.classList.toggle('opening', opening)
  footer.classList.toggle('opening', opening)
  const next = nextStop(p, true)
  const hint = next === releaseStop ? 'Pulse' : labels[chapterOf(next)]
  write(
    $('#hint'),
    guided ? (held ? 'Resume tour' : 'Pause tour')
      : atEnd(p) ? 'Get in touch' : opening ? 'Explore Uncia Technologies' : 'Next · ' + hint,
  )
  if (!sections[0].hidden) {
    const intro = $('#intro button')
    intro.classList.toggle('skip', guided)
    intro.classList.toggle('quiet', held)
    const label = muted.matches ? 'Explore my work ' : guided ? 'Skip intro ' : 'Play tour '
    if (intro.firstChild.nodeValue !== label) intro.firstChild.nodeValue = label
  }
  cue.classList.toggle('guiding', guided)
  cue.classList.toggle('held', held)
  cue.classList.toggle('contacting', !guided && atEnd(p))
  const percent = Math.round(p * 100)
  rail.style.setProperty('--progress', 100 * p + '%')
  if (slider.valueAsNumber !== Math.round(1000 * p)) slider.value = Math.round(1000 * p)
  const value = currentLabel + ' · ' + percent + '%'
  if (slider.getAttribute('aria-valuetext') !== value) slider.setAttribute('aria-valuetext', value)
}
function fallback() {
  document.body.classList.add('flat')
  $('main').hidden = true
  document.body.classList.remove('paused')
  if (!index.open) index.show()
  index.classList.remove('directory')
  write($('#sheet-title span'), 'Quick View')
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
    loop = null,
    manual = false,
    touching = false,
    settleTimer,
    focusChapter = null
  let quality = 1,
    count = 0,
    slow = 0,
    fastFrames = 0,
    dirty = true,
    paused = false
  history.scrollRestoration = 'manual'
  const touchScreen = matchMedia('(pointer: coarse)').matches
  if (touchScreen) write($('#loop-hint'), 'Swipe up to start again')
  let viewportW, viewportH, ratio, resizeTimer
  function size() {
    const w = innerWidth,
      h = innerHeight
    const scale = Math.min(2, devicePixelRatio, Math.sqrt(2097152 / (w * h)))
    if (w === viewportW && h === viewportH && scale === ratio) return
    if (scale !== ratio) renderer.setPixelRatio(scale)
    viewportW = w
    viewportH = h
    ratio = scale
    renderer.setSize(w, h, false)
    length = Math.max(1, document.documentElement.scrollHeight - h)
    // Keep one swipe worth the same distance while Android's browser bars
    // slide away. Let the visible height change without stretching the tour.
    if (touchScreen) document.body.style.setProperty('--scroll-span', length + 'px')
    old = -1
  }
  const sync = () => {
    const top = position * length
    if (Math.abs(scrollY - top) > 0.49) scrollTo({ top, behavior: 'instant' })
  }
  const route = [0, stops[1], releaseStop, ...stops.slice(2)]
  const durations = [3.45, 3.45, 3.45, 4.6, 3.45, 3.45, 3.45, 4.35, 4.35, 3.8, 7.4]
  // Ease only the ends of a long leg. The middle stays at cruising
  // speed, giving the handoff room to read without an acceleration spike.
  function cruise(x) {
    const k = clamp(x)
    if (k < 0.2) return (k * k) / 0.32
    if (k > 0.8) return 1 - ((1 - k) * (1 - k)) / 0.32
    return (k - 0.1) / 0.8
  }
  let flightStart = null,
    heldAt = null,
    leg = 0
  function stop() {
    if (flightStart !== null || loop || manual) dirty = true
    flightStart = heldAt = null
    travel = loop = null
    focusChapter = null
    clearTimeout(settleTimer)
  }
  function save(to, push = false) {
    if (contact.open && location.hash.toLowerCase() === '#contact') return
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
    announce(to === releaseStop ? 'Pulse workflow' : labels[chapterOf(to)])
  }
  function canLoop(target) {
    const page = document.scrollingElement
    const panel = target.closest('main section')
    return !loop && !paused && !contact.open && !travel && !manual &&
      flightStart === null && atEnd(position) &&
      scrollY + page.clientHeight >= page.scrollHeight - 2 &&
      (!panel || panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2)
  }
  function startLoop(focus = false) {
    stop()
    position = previous = 1
    loop = { start: performance.now(), focus: focus || sections.at(-1).contains(document.activeElement) }
    dirty = true
  }
  function go(to, animate = false) {
    stop()
    controls3D.close(false)
    if (!animate || muted.matches || Math.abs(position - to) > 0.19) jump(to, true)
    else {
      manual = false
      travel = {
        from: position,
        to,
        start: performance.now(),
        duration:
          Math.max(position, to) > stops[9] ? 5300 : Math.min(2600, 640 + Math.abs(position - to) * 15400),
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
    write($('#sheet-title span'), chapters ? 'Chapters' : 'Quick View')
    const current = chapterOf(position)
    for (const el of chapterLinks) {
      if (Number(el.dataset.stop) === current) el.setAttribute('aria-current', 'step')
      else el.removeAttribute('aria-current')
    }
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
  function showEntry(key, focus = false) {
    const entry = index.querySelector(`[data-overview="${key}"]`)
    if (!entry) return
    const top = entry.offsetTop - index.querySelector('.sheetbar').offsetHeight - 12
    if (focus) {
      entry.tabIndex = -1
      entry.focus({ preventScroll: true })
    }
    index.scrollTo({ top, behavior: focus && !muted.matches ? 'smooth' : 'instant' })
  }
  for (const link of index.querySelectorAll('[data-jump]')) {
    link.onclick = () => showEntry(link.dataset.jump, true)
  }
  $('#overview').onclick = () => openIndex()
  $('#chapters').onclick = () => openIndex(true)

  size()
  // A phone's collapsing browser toolbar resizes the viewport during
  // scroll. Never counter-scroll a native gesture. Preserve the scene on rotation.
  let resizing = false
  addEventListener('resize', () => {
    dirty = true
    clearTimeout(resizeTimer)
    if (touchScreen && innerWidth === viewportW) {
      // Update projection and touch pins now, allocate the new GPU buffers
      // just once after the toolbar settles.
      resizeTimer = setTimeout(() => {
        resizing = true
      }, 180)
    } else resizing = true
  })
  // Keep free scrolling during a gesture. Only complete a transition if
  // the visitor stops where there is no readable chapter.
  function settle() {
    clearTimeout(settleTimer)
    if (flightStart !== null || travel || loop || paused || manual || muted.matches || touching) return
    settleTimer = setTimeout(() => {
      const at = clamp(scrollY / length)
      const to = settleTarget(at)
      if (to !== at && !travel && !loop && !paused && !manual && !touching && !muted.matches)
        travel = {
          from: position,
          to,
          start: performance.now(),
          duration: at > stops[9] ? 450 + Math.abs(to - at) * 24500 : 490,
        }
    }, 440)
  }
  addEventListener('scroll', settle, { passive: true })
  // Reveal controls on intent, without making a moving finger interrupt
  // every fade. A tap during a guided crossing reveals Pause, a swipe exits.
  let hideTimer
  function reveal() {
    if (!main.classList.contains('transit')) return
    main.classList.add('awake')
    clearTimeout(hideTimer)
    hideTimer = setTimeout(() => main.classList.remove('awake'), 1500)
  }
  addEventListener('keydown', reveal)
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && (e.movementX || e.movementY)) reveal()
  })
  let lastWheel = -Infinity
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
    // Wheel and trackpad inertia have no end event. Require a quiet period
    // before a forward wheel event can wrap, then let that new burst finish.
    const now = performance.now()
    const fresh = now - lastWheel >= wheelPause
    lastWheel = now
    if (fresh && e.deltaY < 0 && loop) stop()
    if (fresh && e.deltaY > 0 && canLoop(e.target)) startLoop()
  }, { passive: true })
  let loopTouch = null
  for (const name of ['wheel', 'touchstart', 'pointerdown'])
    addEventListener(
      name,
      (e) => {
        if (name === 'touchstart') {
          touching = true
          loopTouch = e.touches.length === 1 && canLoop(e.target) ? e.touches[0] : null
        }
        if (paused || loop) return
        if (name === 'pointerdown') reveal()
        if (flightStart !== null && name !== 'wheel') {
          if (main.classList.contains('transit') && e.target.id === 'view') return
          // The controls decide whether to pause, resume or skip on click.
          if (e.target.closest('#cue, #intro button')) return
        }
        stop()
        if (name === 'wheel' || !e.target.closest('#track')) manual = false
      },
      { passive: true },
    )
  // A pointer cancellation means the tap became a native pan.
  addEventListener('pointercancel', (e) => {
    if (flightStart !== null && e.target.closest('#cue, #intro button, #view')) {
      stop()
      touching = e.pointerType === 'touch'
    }
  }, { passive: true })
  for (const name of ['touchend', 'touchcancel'])
    addEventListener(
      name,
      (e) => {
        touching = e.touches.length > 0
        const start = loopTouch
        loopTouch = null
        if (start && name === 'touchend' && !touching && canLoop(e.target)) {
          const end = [...e.changedTouches].find(({ identifier }) => identifier === start.identifier)
          if (end) {
            const distance = start.clientY - end.clientY
            if (distance >= 32 && distance > Math.abs(start.clientX - end.clientX)) startLoop()
          }
        }
        settle()
      },
      { passive: true },
    )
  // Starting a seek cancels playback. Keep the rail under the pointer
  // until release, or until keyboard focus leaves the range.
  slider.addEventListener('pointerdown', () => { manual = true })
  slider.addEventListener('input', () => {
    stop()
    controls3D.close(false)
    manual = true
    position = slider.valueAsNumber / 1000
    if (muted.matches) position = nearest(position)
    sync()
  })
  function finishSeek() {
    if (!manual) return
    manual = false
    dirty = true
    settle()
  }
  addEventListener('pointerup', finishSeek)
  addEventListener('pointercancel', finishSeek)
  slider.addEventListener('blur', finishSeek)
  slider.addEventListener('change', () => {
    if (document.activeElement !== slider) finishSeek()
  })
  document.querySelectorAll('[data-stop]').forEach((el) =>
    el.addEventListener('click', (event) => {
      const fromIndex = index.open
      if (fromIndex) {
        index.close()
        resume()
      }
      if (el.closest('#intro') && flightStart !== null) {
        go(stops[1], true)
        focusChapter = 1
      }
      else if (el.closest('#intro, #delhi') && !muted.matches) {
        jump(0, true)
        leg = 0
        flightStart = performance.now()
        turnHint.classList.add('turned')
        manual = false
      } else {
        const destination = Number(el.dataset.stop)
        go(stops[destination], el.closest('section') !== null)
        if (fromIndex || event.detail === 0) focusChapter = destination
      }
    }),
  )
  cue.onclick = () => {
    if (flightStart === null) {
      if (atEnd(position)) $('#delhi a').click()
      else go(nextStop(position, true), true)
      return
    }
    const now = performance.now()
    if (heldAt === null) heldAt = now
    else {
      flightStart += now - heldAt
      heldAt = null
    }
    dirty = true
    announce(heldAt === null ? 'Tour resumed' : 'Tour paused')
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || paused || contact.open) return
    if (e.target === slider && !muted.matches) return
    if (e.key === ' ' && e.target === document.body) {
      e.preventDefault()
      if (!e.shiftKey && canLoop(e.target)) {
        if (!e.repeat) startLoop(true)
      } else if (!loop) go(nextStop(position, !e.shiftKey))
      return
    }
    if (e.key === 'Escape') {
      stop()
      return
    }
    const first = e.key === 'Home',
      end = e.key === 'End'
    const forward = ['ArrowRight', 'ArrowDown', 'PageDown'].includes(e.key)
    const panel = e.target.closest('main section')
    if (panel && panel.scrollHeight > panel.clientHeight &&
        ['Home', 'End', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) return
    if (first || end || forward || ['ArrowLeft', 'ArrowUp', 'PageUp'].includes(e.key)) {
      e.preventDefault()
      if (forward && canLoop(e.target)) {
        if (!e.repeat) startLoop(true)
        return
      }
      if (forward && loop) return
      const destination = first ? 0 : end ? 1 : nextStop(position, forward)
      go(destination)
      if (!e.target.closest('header,footer')) focusChapter = chapterOf(destination)
    } else if (e.key === ' ' && !e.target.closest('#cue, #intro button')) stop()
  })
  addEventListener('pointermove', (e) => {
    if (!muted.matches && e.pointerType === 'mouse' && !paused)
      pointer.set(e.clientX / innerWidth - 0.5, 0.5 - e.clientY / innerHeight)
  })
  document.documentElement.addEventListener('pointerleave', () => pointer.set(0, 0))
  function syncMotion() {
    $('#delhi button').textContent = muted.matches ? 'Back to start' : 'Fly again ↻'
    still.setAttribute('aria-pressed', String(muted.matches))
    still.title = muted.matches ? 'Resume scene motion' : 'Freeze scene motion'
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
  still.onclick = () => {
    motionOverride = !muted.matches
    try { localStorage.setItem(motionKey, String(motionOverride)) } catch {}
    setMotion(motionOverride)
  }
  preference.addEventListener('change', () => {
    if (motionOverride === null) setMotion(preference.matches)
  })
  syncMotion()
  function chapter() {
    const name = location.hash.slice(1).toLowerCase()
    const target = fromSlug(name) ?? 0
    if (contact.open) contact.close()
    if (index.open) index.close()
    controls3D.close(false)
    if (name === 'contact' && contact.showModal) contact.showModal()
    jump(target)
    // Keep bookmarks to the former homepage useful when visitors return.
    const section = name === 'depth' ? 'skills' : name
    if (!contact.open && ['skills', 'contact', 'resume', 'overview'].includes(section)) {
      openIndex()
      showEntry(section)
    }
  }
  contact.addEventListener('close', () => {
    if (!contact.open && location.hash.toLowerCase() === '#contact') save(position)
  })
  addEventListener('hashchange', chapter)
  chapter()
  let saved = slug(position)
  // Change render scale only after a sustained slowdown. Never resize the
  // text/UI layer or degrade rendering because of intentionally idle frames.
  function adapt(delta) {
    if (delta < 5 || delta > 150) return
    if (delta > 26) slow++
    // Act on sustained missed frames sooner during a phone swipe. Keep the
    // same quality bounds and recovery window for both input types.
    const windowSize = touchScreen ? 18 : 36
    if (++count < windowSize) return
    fastFrames = slow < 2 ? fastFrames + windowSize : 0
    if (slow > windowSize / 4) quality = Math.max(0.72, quality - 0.14)
    else if (fastFrames >= 180) {
      quality = Math.min(1, quality + 0.07)
      fastFrames = 0
    }
    count = slow = 0
  }
  let wasBusy = false,
    lastBusy = 0
  function frame(now) {
    if (loop && contact.open) stop()
    if (document.hidden || paused || (contact.open && old >= 0)) {
      if (document.hidden) stop()
      last = now
      requestAnimationFrame(frame)
      return
    }
    if (resizing) {
      resizing = false
      const rotating = innerWidth !== viewportW
      const reading = clamp(scrollY / length)
      if (rotating && touchScreen) document.body.style.removeProperty('--scroll-span')
      size()
      if (rotating || travel || loop || flightStart !== null || manual) sync()
      else if (
        !touching &&
        Math.abs(reading - position) < 0.0001 &&
        Math.abs(scrollY - position * length) > 1
      )
        sync()
    }
    const delta = Math.max(0, now - last),
      dt = Math.min(delta / 1000, 0.08)
    let loopProgress = null
    if (loop) {
      const elapsed = now - loop.start
      const ready = elapsed >= (muted.matches ? 0 : loopDuration)
      if (ready && !touching && now - lastWheel >= wheelPause) {
        const { focus } = loop
        jump(0)
        if (focus) focusChapter = 0
      } else if (!muted.matches) {
        loopProgress = clamp(elapsed / loopDuration)
        dirty = true
      }
    } else if (flightStart !== null && heldAt === null) {
      // Cap the step when shaders first compile or a frame stalls.
      flightStart += Math.max(0, delta - 85)
      const elapsed = Math.max(0, now - flightStart) / 1000
      const k =
        durations[leg] > 4
          ? cruise((elapsed - 0.67) / (durations[leg] - 0.67))
          : ease(0.67, durations[leg], elapsed)
      position = mix(route[leg], route[leg + 1], k)
      if (k === 1) {
        if (leg < durations.length - 1) {
          leg++
          flightStart = now
        } else {
          flightStart = null
          // The last positional change can be smaller than the redraw threshold.
          dirty = true
          announce(labels.at(-1))
        }
      }
      sync()
    } else if (travel) {
      travel.start += Math.max(0, delta - 85)
      const k = clamp((now - travel.start) / travel.duration)
      position = mix(travel.from, travel.to, travel.duration > 1900 ? cruise(k) : ease(0, 1, k))
      sync()
      if (k >= 1) {
        travel = null
        announce(position === releaseStop ? 'Pulse workflow' : labels[chapterOf(position)])
      }
    } else if (heldAt === null) {
      const goal = clamp(scrollY / length)
      if (muted.matches) position = nearest(goal)
      else if (manual || Math.abs(goal - position) < 0.0001) position = goal
      else position = mix(position, goal, 1 - Math.exp(-17 * dt))
    }
    const change = old < 0 || Math.abs(old - position) > 0.000001
    const busy =
      change || dirty || (!muted.matches && (controls3D.active || mouse.distanceToSquared(pointer) > 0.00008))
    if (!busy && (muted.matches || delta < 31)) {
      requestAnimationFrame(frame)
      return
    }
    if (wasBusy && busy && !muted.matches) adapt(delta)
    if (busy) lastBusy = now
    // Short gaps between touch events are part of one scroll gesture.
    if ((muted.matches || (!touching && now - lastBusy > 240)) && quality < 1) {
      // Drop back to full detail when the camera stops.
      quality = 1
      count = slow = fastFrames = 0
    }
    wasBusy = !!busy
    const velocity = Math.abs(position - previous) / Math.max(0.008, dt)
    kick = muted.matches || old < 0 ? 0 : mix(kick, clamp((velocity - 0.051) * 2.75), 1 - Math.exp(-8 * dt))
    if (!muted.matches) clock += dt
    mouse.lerp(pointer, 1 - Math.exp(-7.4 * dt))
    const s = motion(position, loopProgress)
    controls3D.update(s, dt)
    draw(s, innerWidth, innerHeight, clock, mouse, kick, controls3D, quality)
    if (change || dirty) {
      const guided = flightStart !== null
      const showTrack = guided || manual
      if (rail.hidden === showTrack) rail.hidden = !showTrack
      ui(s, guided, heldAt !== null, manual, loopProgress !== null)
    }
    if (focusChapter !== null && !travel && !sections[focusChapter].hidden) {
      headings[focusChapter].focus({ preventScroll: true })
      focusChapter = null
    }
    if (!travel || Math.abs(travel.to - position) < 0.0005) {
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
