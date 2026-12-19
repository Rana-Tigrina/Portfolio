import { crossingFor, electricity, claim, counts, pullValue, windowStep } from './pattern.js'
import { jobs, workHistory, publications, projects, mail, github } from '../copy.js'
import { cameraPosition, route, swatch, clamp, smooth, lerp } from './journey.js'
import { voyage } from './voyage.js'
import { savePostcard } from './postcard.js'
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => Array.from(document.querySelectorAll(selector))
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const num = (i) => String(i).padStart(2, '0')
const link = (url, title) =>
  '<a class="link" target="_blank" rel="noopener" href="' + url + '">' + title + ' ↗</a>'
const ids = ['urjalens', 'claimline', 'document-qa', 'therapy-notes', 'civic-rti']

const demos = [
  [`Tap a window · ${windowStep} kVAh each`, 'Add 50 kVAh', 'Reset usage'],
  ['Two boats · Two service lines', 'Separate the claims', 'Combine the claims'],
  ['Search or pick a shelf', 'Next source', 'Next source'],
  ['Session excerpt · Tap the chimes', 'Draft a note', 'Read transcript'],
  ['Choose the lamp or water inlet', 'Try a water outage', 'Try a broken light'],
]
const labels = [
  'Light another window',
  'Split the payment',
  'Light the next shelf',
  'Draft a note',
  'Change the request',
  'Next role',
  'Next paper',
  'Release a lantern',
]
const order = [...ids, 'experience', 'research', 'contact']
const titles = [...projects.map((p) => p.name), 'Experience', 'Research', 'Contact']
$('#works').innerHTML = projects
  .map((p, i) => {
    const inputs =
      i === 0
        ? '<input type="range" aria-label="Sample electricity consumption in kVAh" min="0" max="500" step="10" value="200" />'
        : i === 2
          ? '<input type="search" id="search" aria-label="Search projects by keyword" placeholder="Try tariff, speech or SQLite" maxlength="64" />'
          : ''
    return `<section class="stage project" id="${ids[i]}">
<div class="copy">
<div class="label">${num(i + 1)} / 05 &nbsp; &nbsp; ${p.section}</div>
<h2>${p.name}<span>.</span></h2>
<p>${p.text}</p>
<div class="meta">${p.tags}</div>
<div class="sample">
<div class="micro">${demos[i][0]}</div>
${inputs}
<output aria-live="polite"></output>
<button class="play"><span>↻</span><strong></strong></button>
</div>
<div class="actions"><button class="btn" data-show="${i}">View project <span>↗</span></button>${link(github + p.repo, 'GitHub')}</div>
</div></section>`
  })
  .join('')
$('.stops').innerHTML = order
  .map((id, i) => `<a href="#${id}" aria-label="${titles[i]}" title="${titles[i]}"><i></i></a>`)
  .join('')
$('#jobs').innerHTML = jobs
  .map(
    ([co, role, date], j) => `
  <div class="job">
   <button aria-expanded="false" aria-controls="job${j}">
     <strong>${co}</strong>
     <span class="micro">${role} · ${date}</span>
     <span class="sign" aria-hidden="true">+</span>
   </button>
   <div id="job${j}" hidden>
     <div class="role-heading micro">${role} · ${date}</div>
     <p>${workHistory[j].summary}</p>
     <div class="role-meta micro">${workHistory[j].focus}</div>
     <button class="story-link link" data-show="role${j}">Read the work story ↗</button>
   </div>
  </div>`,
  )
  .join('')
const panel = $('dialog'),
  article = $('article')
function openPanel(i) {
  if (i === 'menu') {
    $('#panelLabel').textContent = 'The Quiet River'
    article.innerHTML =
      ['home', ...order]
        .map(
          (id, j) =>
            '<a class="row" href="#' +
            id +
            '"><span class="micro">' +
            num(j) +
            '</span><b>' +
            ['Home', ...titles][j] +
            '</b>' +
            (visited[j - 1] ? '<small class="micro">Tried ✓</small>' : '↘') +
            '</a>',
        )
        .join('') +
      '<div class="actions"><button class="link" data-show="bio">About me</button>' +
      link(github, 'GitHub') +
      '</div>'
  } else if (i === 'career' || String(i).startsWith('role')) {
    $('#panelLabel').textContent = 'Experience / 2024 – Present'
    article.innerHTML =
      workHistory
        .map((entry, j) => {
          if (i !== 'career' && i !== 'role' + j) return ''
          const [company, role, date] = jobs[j]
          return (
            '<section class="history"><h3>' +
            company +
            '<span>.</span></h3><div class="micro">' +
            role +
            ' · ' +
            date +
            '</div><h4>' +
            entry.title +
            '</h4>' +
            entry.notes
              .map(([title, body]) => '<p><strong>' + title + '</strong> ' + body + '</p>')
              .join('') +
            '<div class="micro">' +
            entry.focus +
            '</div></section>'
          )
        })
        .join('') +
      (i === 'career'
        ? ''
        : '<div class="actions"><button class="link" data-show="career">All three roles ↗</button></div>')
  } else if (i === 'bio') {
    $('#panelLabel').textContent = 'Profile / Delhi, India'
    article.innerHTML =
      '<h3>Mohammad<br>Munawwar Malook<span>.</span></h3><p>I’m an AI engineer based in Delhi. I graduated from IIT Madras in 2025 with a BS in Data Science and Applications.</p>' +
      jobs
        .map(
          ([co, role, date, text]) =>
            '<h4>' + co + '</h4><div class="micro">' + role + ' · ' + date + '</div><p>' + text + '</p>',
        )
        .join('') +
      '<h4>Tools I use</h4><p>Python, SQL, R, PyTorch, scikit-learn, LangGraph, LangChain, Docling, RapidOCR, Pinecone, ChromaDB, FastAPI, Flask and Docker.</p><h4>Research</h4>' +
      publications.map((p) => '<p>' + p.title + '</p>' + link(p.url, p.venue)).join('') +
      '<div class="actions">' +
      link(github, 'GitHub') +
      link('https://www.linkedin.com/in/md-munawwar-malook-6a310a434', 'LinkedIn') +
      '</div>'
  } else {
    const p = projects[i]
    $('#panelLabel').textContent = 'Project ' + num(+i + 1) + ' / ' + p.section
    article.innerHTML =
      '<h3>' +
      p.name +
      '<span>.</span></h3><p>' +
      p.text +
      '</p><p class="micro">' +
      p.tags +
      '</p>' +
      p.details.map(([h, t]) => '<h4>' + h + '</h4><p>' + t + '</p>').join('') +
      '<div class="actions">' +
      link(github + p.repo, 'View code') +
      (p.demo ? link(p.demo, 'Guided demo') : '') +
      '<a class="link" href="#urjalens">All work ↓</a></div>'
  }
  if (!panel.open) panel.showModal()
  panel.scrollTop = 0
  $('#close').focus()
}
$('#close').onclick = () => panel.close()
panel.addEventListener('click', (e) => {
  if (e.clientX < panel.getBoundingClientRect().left || e.target.closest('a[href^="#"]')) panel.close()
})
$('#menu').onclick = () => openPanel('menu')
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-show]')
  if (b) openPanel(b.dataset.show)
})
$('#address').onclick = async (e) => {
  const b = e.currentTarget
  try {
    await navigator.clipboard.writeText(mail)
    b.textContent = 'Copied ✓'
  } catch {
    b.textContent = 'Select email below'
    const sel = getSelection()
    sel.selectAllChildren($('.email'))
  }
}
$('#save').onclick = () => {
  const blob = new Blob(
    [
      [
        'BEGIN:VCARD',
        'VERSION:3.0',
        'FN:Mohammad Munawwar Malook',
        'N:Malook;Mohammad Munawwar;;;',
        'TITLE:AI Engineer',
        'EMAIL:' + mail,
        'URL:' + github,
        'END:VCARD',
        '',
      ].join('\r\n'),
    ],
    { type: 'text/vcard' },
  )
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'Munawwar-Malook.vcf'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

let audio,
  on = false
function ping(i = 0) {
  if (!on) return
  const base = [293.66, 329.63, 392, 440, 493.88, 587.33, 659.26, 783.99][i % 8]
  for (const [n, amp, span] of [
    [1, 0.046, 2.95],
    [2, 0.013, 1.75],
    [3.012, 0.009, 0.76],
  ]) {
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime
    osc.frequency.value = base * n
    gain.gain.setValueAtTime(0.00001, t)
    gain.gain.exponentialRampToValueAtTime(amp, t + 0.041)
    gain.gain.exponentialRampToValueAtTime(0.00001, t + span)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + span)
  }
}
if (!window.AudioContext) $('#sound').hidden = true
$('#sound').onclick = () => {
  audio ??= new AudioContext()
  on = !on
  if (on) {
    audio.resume()
    ping(2)
  } else audio.suspend()
  $('#sound').setAttribute('aria-pressed', on)
  $('#sound span').textContent = on ? 'Sound on' : 'Sound off'
}
const sections = $$('.stage')
const copies = sections.map((section) => section.querySelector('.copy'))
const active = sections.map((el, i) => ({
  el,
  value: i === 0 ? 200 : 0,
  target: i === 0 ? 200 : 0,
  state: 0,
}))
const visited = projects.map(() => false)
const dots = $$('.stops a')
const water = $('#water'),
  canvas = $('#view')
let dirty = true,
  rig,
  lastState,
  sceneTime = 0,
  notice
function message(text) {
  const e = $('#feedback')
  e.textContent = text
  clearTimeout(notice)
  notice = setTimeout(() => {
    e.textContent = ''
  }, 2600)
}
function memory() {
  const count = visited.filter(Boolean).length
  $('#memory').textContent = count
    ? 'You lit ' + count + ' of ' + projects.length + ' lanterns along the river.'
    : 'Try a project to float a lantern beside your boat.'
}
memory()
function stamp(i) {
  if (!visited[i]) {
    visited[i] = true
    dots[i].classList.add('visited')
    message(lastState?.small ? 'Lantern lit' : 'A lantern joins your boat')
    memory()
  }
  dirty = true
}
function ripple(x = 0.72, y = 0.78) {
  rig?.ripple(x, 1 - y, sceneTime)
  dirty = true
}
const slider = $('#urjalens input[type=range]')
// Local lexical search over the same evidence that is shown in the drawers.
const search = $('#search')
function findPassage(text) {
  const terms = [...new Set(text.toLowerCase().match(/[a-z0-9]+/g) || [])].filter(
    (x) =>
      x.length > 1 &&
      ![
        'the',
        'it',
        'for',
        'in',
        'of',
        'to',
        'my',
        'is',
        'do',
        'which',
        'what',
        'how',
        'on',
        'does',
        'and',
        'uses',
        'you',
        'project',
        'projects',
        'can',
        'use',
        'did',
        'with',
        'these',
      ].includes(x),
  )
  let best = null,
    score = 0
  projects.forEach((p, i) => {
    for (const passage of [p.text, ...p.details.flatMap((row) => row[1].split(/(?<=\.) /)), p.tags]) {
      const words = passage.toLowerCase()
      const rank = terms.reduce(
        (n, t) => n + (words.includes(t) ? 3 : p.name.toLowerCase().includes(t) ? 1 : 0),
        0,
      )
      if (rank > score) {
        best = { i, passage }
        score = rank
      }
    }
  })
  return best
}
let passage = ''

function display(i) {
  const s = active[i],
    n = s.target
  const bill = electricity(i === 0 ? n : 0)
  const lines = [
    `${n} kVAh × ${bill.rate} = ${bill.due}. At ${bill.sample} the bill is ${bill.extra} higher. Sample rates.`,
    n
      ? `One line is ${claim.over} over. Another is ${claim.short} short. Both need review.`
      : `${claim.net} short overall. Pull the tag to see what the total hides.`,
    passage || projects[n]?.name + ' · ' + projects[n]?.details[0][1].split('. ')[0] + '.',
    n
      ? 'Draft note · Reports difficulty sleeping since Monday. Check against the transcript.'
      : '“I’ve been having trouble sleeping since Monday.”',
    n
      ? 'Water outage → Request the supply schedule and outage log for the affected dates.'
      : 'Broken streetlight → Request repair orders and the maintenance log for that light.',
  ]
  const el = s.el
  const output = el.querySelector('output')
  const words = [
    [bill.extra],
    n ? [claim.over, claim.short] : [claim.net],
    [projects[n]?.name],
    [n ? 'Monday' : 'since Monday'],
    [n ? 'outage log' : 'repair orders'],
  ][i]
  let rest = lines[i]
  output.replaceChildren()
  for (const word of words) {
    const at = rest.lastIndexOf(word)
    if (at < 0) continue
    const mark = document.createElement('mark')
    mark.textContent = word
    output.append(rest.slice(0, at), mark)
    rest = rest.slice(at + word.length)
  }
  output.append(rest)
  el.querySelector('strong').textContent = demos[i][1 + Number(i === 0 ? n >= 500 : !!n)]
}
function setAction(i) {
  const alternate = ['Reset the lights', 'Combine the lines', null, 'Read transcript']
  const label = ((i === 0 ? active[0].target >= 500 : active[i].target) && alternate[i]) || labels[i]
  $('#action span').textContent = label
  water.setAttribute('aria-label', label)
}
function usePower(n) {
  slider.value = n
  active[0].target = +slider.value
  setAction(0)
  display(0)
  stamp(0)
}
slider.oninput = () => usePower(+slider.value)
slider.onchange = () => ping(0)
search.oninput = () => {
  const result = findPassage(search.value)
  active[2].target = result?.i ?? 0
  active[2].miss = !!search.value.trim() && !result
  passage = result
    ? projects[result.i].name + ' · ' + result.passage
    : search.value.trim()
      ? 'No keyword match. Try “speech”, “tariff” or “claims”.'
      : ''
  if (result) stamp(2)
  display(2)
  dirty = true
}
function role(j, feedback = true) {
  active[5].target = j
  $$('.job > button').forEach((b, i) => {
    b.setAttribute('aria-expanded', i === j)
    b.querySelector('.sign').textContent = i === j ? '−' : '+'
    b.nextElementSibling.hidden = i !== j
  })
  dirty = true
  if (feedback) ping(5)
}
$$('.job > button').forEach((b, i) => (b.onclick = () => role(i)))
role(0, false)
$('.selector').innerHTML = publications
  .map((p, j) => '<button aria-controls="publication">' + num(j + 1) + ' &nbsp; ' + p.label + '</button>')
  .join('')
function publication(j, animate = true) {
  const s = active[6],
    p = publications[j]
  s.target = s.state = j
  if (animate) {
    ping(6)
  }
  $$('.selector button').forEach((button, k) => button.setAttribute('aria-pressed', j === k))
  $('#publication').innerHTML =
    '<div class="micro">' +
    p.venue +
    '</div><h3>' +
    p.title +
    '</h3><p>' +
    p.text +
    '</p><div class="actions">' +
    link(p.url, p.action) +
    (p.award
      ? '<a class="award" href="' + p.award + '" target="_blank" rel="noopener">✳ Best Paper Award ↗</a>'
      : '') +
    '</div>'
  dirty = true
}
$$('.selector button').forEach((button, j) => (button.onclick = () => publication(j)))
publication(0, false)

// All controls, including objects picked on the far bank, use one
// selection. The scene and its explanation can never advance separately.
function choose(i, n, sound = true) {
  if (i === 5) return role(n, sound)
  if (i === 6) return publication(n, sound)
  if (sound) ping(i)
  if (i === 0) return usePower(n)
  if (i === 2) {
    passage = ''
    search.value = ''
    active[i].miss = false
  }
  active[i].target = n
  stamp(i)
  display(i)
  setAction(i)
}
function run(i, x) {
  const s = active[i]
  if (i === 7) {
    ping(i)
    dirty = true
    rig?.launch(sceneTime, x ?? 2.12 * Math.sin(s.state * 2.394 + 1.4))
    s.state++
    if (reduce.matches) message('Lantern lit')
    return
  }
  choose(i, i === 0 ? (s.target >= 500 ? 0 : s.target + windowStep) : (s.target + 1) % counts[i])
}
$$('.play').forEach((b, i) => {
  b.onclick = () => {
    run(i)
    ripple()
  }
  display(i)
})
let stops = [],
  runway
for (const [i, s] of sections.entries()) {
  s.addEventListener('focusin', (e) => {
    if (s.classList.contains('out') && e.target.matches(':focus-visible')) {
      scrollTo({ top: stops[i], behavior: 'instant' })
    }
  })
}
let tour = null
const rudder = $('#rudder')
let steering = 0
rudder.oninput = () => {
  const value = Number(rudder.value)
  rudder.setAttribute(
    'aria-valuetext',
    value ? Math.abs(value) + '% ' + (value < 0 ? 'left' : 'right') : 'Centred',
  )
}
function cancelTour(e) {
  // A pilot can keep steering during guided play. A vertical scroll always
  // takes over the journey itself.
  if (
    e?.target === rudder &&
    (e.type === 'pointerdown' ||
      e.type === 'touchstart' ||
      (e.type === 'keydown' && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)))
  )
    return
  tour = null
}
for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'resize', 'pagehide']) {
  window.addEventListener(event, cancelTour, { passive: true })
}
reduce.addEventListener('change', cancelTour)
$('#home .baseline a').onclick = (e) => {
  if (reduce.matches || !rig || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  tour = { start: performance.now(), from: scrollY }
}
function fly(ms) {
  const duration = 12800
  const t = Math.min(1, (ms - tour.start) / duration)
  // Ease at the ends, keep a constant velocity through the arch.
  const travel = t < 0.1 ? t * t * 5 : t > 0.9 ? 0.9 - 5 * (1 - t) ** 2 : t - 0.05
  scrollTo({ top: tour.from + ((runway - tour.from) * travel) / 0.9, behavior: 'instant' })
  if (t === 1) cancelTour()
}
const cover = $('.cover')
const story = $('.story')
const beats = $$('.story p')
const flightStops = [
  [0.086, 0.329],
  [0.317, 0.503],
  [0.604, 0.793],
]
const planeButton = $('#plane')
let targetBank = 0,
  bank = 0,
  rollStart = -2000
planeButton.addEventListener('pointermove', (e) => {
  const rect = planeButton.getBoundingClientRect()
  targetBank = ((e.clientX - rect.left) / rect.width - 0.5) * 0.72
})
planeButton.addEventListener('pointerleave', () => {
  targetBank = 0
})
planeButton.onclick = () => {
  if (performance.now() - rollStart < 950) return
  rollStart = performance.now()
  ping(4)
}
function flightDeck(f) {
  const fade = smooth(0.006, 0.095, f)
  const airborne = f > 0.069 && f < 0.79
  cover.inert = fade === 1
  const mast = $('#mast')
  const head = Math.max(1 - fade, smooth(0.929, 1, f))
  mast.inert = head < 0.3
  mast.style.opacity = head
  cover.style.opacity = 1 - fade
  cover.style.transform = 'translateY(' + -42 * fade + 'px)'
  if (!airborne && !story.inert) {
    rudder.value = 0
    rudder.oninput()
  }
  story.inert = !airborne
  story.style.opacity = fade * (1 - smooth(0.722, 0.79, f))
  story.style.setProperty('--distance', Math.min(f / 0.79, 1))
  for (const [j, [a, b]] of flightStops.entries()) {
    const enter = smooth(a, a + 0.047, f),
      leave = smooth(b - 0.043, b, f)
    beats[j].style.opacity = enter - leave
    beats[j].style.transform = 'translateY(' + 32 * (1 - enter - leave) + 'px)'
  }
}

// Let the person at the keyboard choose a different hour without changing
// their position on the river. Scroll time is always available underneath.
const clock = $('#daytime'),
  light = $('#light'),
  input = $('#light input'),
  follow = $('#light button')
let selected = null,
  shownHour,
  lastMinute = -1
function dismiss() {
  light.hidden = true
  clock.setAttribute('aria-expanded', 'false')
}
clock.onclick = () => {
  if (!light.hidden) return dismiss()
  light.hidden = false
  clock.setAttribute('aria-expanded', 'true')
  input.focus({ preventScroll: true })
}
input.oninput = () => {
  selected = +input.value / 60
  dirty = true
}
follow.onclick = () => {
  selected = null
  dirty = true
  dismiss()
  clock.focus({ preventScroll: true })
}
for (const event of ['focusin', 'pointerdown'])
  document.addEventListener(event, (e) => {
    if (!light.hidden && !e.target.closest('#daytime,#light')) dismiss()
  })
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !light.hidden) {
    dismiss()
    clock.focus({ preventScroll: true })
  }
})
function lightScene(state, dt) {
  const hour = selected ?? state.hour
  if (shownHour === undefined || state.reduce || Math.abs(hour - shownHour) < 0.003) shownHour = hour
  else shownHour = lerp(shownHour, hour, 1 - Math.exp(-dt * 10.5))
  const min = Math.round(hour * 60)
  if (lastMinute !== min) {
    lastMinute = min
    const text = num(Math.floor(min / 60)) + ':' + num(min % 60)
    clock.querySelector('time').textContent = text
    clock.setAttribute('aria-label', 'Change the light over Delhi, ' + text)
    input.value = min
    input.setAttribute('aria-valuetext', text)
    light.querySelector('time').textContent = text
  }
  if (follow.disabled !== (selected === null)) {
    follow.disabled = selected === null
    follow.textContent = selected === null ? 'Following scroll ✓' : 'Follow scroll ↗'
  }
  state.hour = shownHour
  state.paper = swatch(shownHour)
  state.evening = smooth(16.35, 19.15, shownHour)
  state.returning = 0
  const rgb = 'rgb(' + state.paper.join(',') + ')'
  if (rgb !== lastTint) {
    document.documentElement.style.setProperty('--paper', rgb)
    document.querySelector('meta[name=theme-color]').content = rgb
    lastTint = rgb
  }
  document.body.classList.toggle('night', shownHour >= 17.51)
}
const prompts = [
  'Why is the bill so high?',
  'Can one payment hide two mistakes?',
  'Where did that answer come from?',
  'What did the speaker actually say?',
  'Which records would tell us more?',
  'Where have I worked?',
  'What happens when AI helps us learn?',
  'What shall we build together?',
]
const action = $('#action'),
  course = $('#course'),
  river = $('#river')
const crossingNote = document.createElement('div')
crossingNote.className = 'crossing-note'
crossingNote.setAttribute('aria-hidden', 'true')
river.append(crossingNote)
let lastTint,
  current = -1,
  drag = 0,
  sway = 0,
  touch = null,
  didDrag = false
const look = { x: 0, y: 0 },
  aim = { x: 0, y: 0 }
function controls(state) {
  const i = Math.round(state.journey)
  const hidden = state.flight < 0.993
  if (river.hidden !== hidden) river.hidden = hidden
  if (course.hidden !== hidden) course.hidden = hidden
  const distance = Math.abs(state.journey - i)
  const { departure, destination } = crossingFor(state, lastState?.departure)
  state.departure = departure
  state.destination = [num(destination + 1) + '  /  ' + num(order.length), titles[destination]]
  river.classList.toggle('crossing', distance > 0.304)
  action.inert = distance > 0.304
  if (state.small) {
    if (crossingNote.textContent !== prompts[destination]) crossingNote.textContent = prompts[destination]
    crossingNote.style.opacity = smooth(0.324, 0.454, distance)
  } else crossingNote.style.opacity = 0
  if (current === i) return
  if (current !== -1 && !hidden) ping(i)
  current = i
  $('#page').textContent = num(i + 1) + ' / 08'
  dots.forEach((dot, k) => {
    if (k === i) dot.setAttribute('aria-current', 'step')
    else dot.removeAttribute('aria-current')
  })
  $('#next').textContent = i === 7 ? 'Top ↑' : 'Next ↓'
  $('#next').href = '#' + (order[i + 1] ?? 'home')
  setAction(i)
}
water.onpointerdown = (e) => {
  if (e.button !== 0) return
  touch = { x: e.clientX, y: e.clientY, drag }
  didDrag = false
  water.setPointerCapture(e.pointerId)
}
water.onpointermove = (e) => {
  const w = innerWidth
  water.classList.toggle('target', rig?.pick(e.clientX, e.clientY) !== undefined)
  if (!reduce.matches) {
    aim.x = clamp(e.clientX / w) - 0.5
    aim.y = e.clientY / lastState.viewHeight - 0.5
  }
  if (!touch) return
  const dx = e.clientX - touch.x
  if (Math.abs(dx) > 6) didDrag = true
  if (didDrag) {
    drag = Math.max(-0.39, Math.min(0.39, touch.drag - (dx / w) * 1.52))
    dirty = true
  }
}
water.onpointerleave = () => {
  aim.x = aim.y = 0
}
water.onpointercancel = () => {
  touch = null
  didDrag = false
}
water.onpointerup = (e) => {
  if (touch && didDrag && current === 5 && Math.abs(e.clientX - touch.x) > 0.12 * innerWidth) {
    role((active[5].target + (e.clientX < touch.x ? 1 : 2)) % 3)
  }
  touch = null
}
water.onclick = (e) => {
  if (didDrag && e.detail) {
    didDrag = false
    return
  }
  const x = e.detail ? e.clientX / innerWidth : lastState.small ? 0.5 : 0.72
  const y = e.detail ? e.clientY / lastState.viewHeight : 0.78
  ripple(x, y)
  if (Math.abs(lastState.journey - current) > 0.19) return
  const picked = e.detail ? rig?.pick(e.clientX, e.clientY) : undefined
  if (picked !== undefined) choose(current, picked)
  else if (!e.detail || current === 7) run(current, (x - (lastState.small ? 0.5 : 0.72)) * 12)
}
water.onkeydown = (e) => {
  if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return
  e.preventDefault()
  const d = e.key === 'ArrowRight' ? 1 : -1
  if (current === 5) role((active[5].target + d + 3) % 3)
  else {
    drag = Math.max(-0.39, Math.min(0.39, drag + 0.08 * d))
    dirty = true
  }
}
action.onclick = () => {
  ripple(lastState.small ? 0.5 : 0.72, 0.75)
  run(current)
}
$('#pass').onclick = () => {
  if (rig) rig.render(sceneTime, lastState, active, visited, true)
  savePostcard(canvas, lastState, visited, !!rig)
  dirty = true
}
function measure() {
  stops = sections.map((section) => section.offsetTop)
  runway = stops[0]
  dirty = true
}
function resize() {
  document.documentElement.style.setProperty(
    '--art-base',
    Math.min(0.413 * innerHeight, 0.969 * innerWidth) + 'px',
  )
  rig?.resize()
  measure()
}
function render(ms) {
  requestAnimationFrame(render)
  if (panel.open || document.hidden) return
  if (tour) fly(ms)
  const moved = prev !== scrollY || position !== scrollY
  const still = reduce.matches || !rig
  const idle = !dirty && !moved && !tour
  if (idle && (still || ms - last < 14)) return
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  dirty = false
  if (!still) sceneTime += dt
  prev = scrollY
  position = cameraPosition(position, scrollY, dt, innerHeight, still || tour)
  const state = route(position, stops, still, innerHeight)
  state.measureThread = !idle
  state.reduce = still
  state.small = innerWidth <= 760 && innerHeight >= innerWidth * 0.94
  const crossing = Math.sin(Math.PI * state.journey) ** 2
  state.viewHeight = state.small
    ? Math.round(Math.min(0.413 * innerHeight, 0.969 * innerWidth) + 0.24 * innerHeight * crossing)
    : innerHeight
  state.viewHeight = Math.max(1, state.viewHeight)
  const f = state.flight
  if (lastState?.flight !== f) {
    flightDeck(f)
    if (f < 1 && f > 0.07 && !light.hidden) dismiss()
  }
  if (!lastState || lastState.viewHeight !== state.viewHeight)
    document.documentElement.style.setProperty('--art', state.viewHeight + 'px')
  document.body.classList.toggle('on-water', f >= 0.922)
  lightScene(state, dt)
  controls(state)
  if (lastState && Math.abs(state.journey - lastState.journey) > 0.001) drag = 0
  for (const s of active) s.value = still ? s.target : lerp(s.value, s.target, 1 - Math.exp(-dt * 6.74))
  const ease = still ? 1 : 1 - Math.exp(-dt * 6.4)
  bank += (targetBank - bank) * ease
  steering += (+rudder.value / 100 - steering) * ease
  sway += (drag - sway) * ease
  look.x += (aim.x - look.x) * ease
  look.y += (aim.y - look.y) * ease
  state.look = look
  state.drag = sway
  state.bank = still ? 0 : bank
  state.steering = steering * smooth(0.09, 0.212, f) * (1 - smooth(0.57, 0.743, f))
  state.roll = still ? 1 : smooth(0, 1.34, (ms - rollStart) / 1000)
  if (!idle) {
    const y = position,
      h = innerHeight
    for (let i = 0; i < sections.length; i++) {
      // Retain natural scroll while reading a long section, then slow the
      // final few lines as the camera leaves the landing.
      const start = stops[i],
        end = i === sections.length - 1 ? Infinity : Math.max(start, stops[i + 1] - h)
      const delta = y < start ? (start - y) / h : y > end ? (end - y) / h : 0
      const launch = i === 0 && f < 1
      const opacity = still ? 1 : launch ? smooth(0.886, 0.987, f) : 1 - smooth(0.117, 0.436, Math.abs(delta))
      const section = sections[i]
      if (section.opacity === 0 && opacity === 0) continue
      section.opacity = opacity
      section.style.opacity = opacity
      const shift = still ? 0 : scrollY - y - delta * h * (state.small ? 0.87 : 0.771)
      copies[i].style.transform = shift && opacity > 0 ? 'translateY(' + shift + 'px)' : ''
      section.style.pointerEvents = opacity > 0.4 ? '' : 'none'
      section.classList.toggle('out', opacity < 0.4)
      if (!state.small && opacity > 0) {
        copies[i].style.setProperty('--fade-origin', -copies[i].getBoundingClientRect().top + 'px')
      }
    }
    document.documentElement.style.setProperty('--cross', crossing)
  }
  lastState = state
  rig?.render(sceneTime, state, active, visited)
}
let last = 0,
  prev = -1,
  position
try {
  rig = voyage(canvas)
} catch (error) {
  console.warn('Could not start the river', error)
  document.body.classList.add('simple')
}
if (rig) bindThread($('#thread'))
reduce.addEventListener('change', resize)
window.addEventListener('resize', resize)
new ResizeObserver(measure).observe($('main'))
document.fonts.ready.then(measure)
resize()
requestAnimationFrame(render)

function bindThread(root) {
  let grip
  function release(e) {
    if (!grip || e.pointerId !== grip.id) return
    if (grip.moved && current === grip.i && e.type === 'pointerup') {
      if (current !== 7) ping(current)
      ripple()
      if (current === 7) run(7, (e.clientX / innerWidth - 0.5) * 7)
    }
    rig.pull(null)
    grip = null
    root.classList.remove('pulling')
    dirty = true
  }
  root.onpointerdown = (e) => {
    const j = e.target.dataset.pull
    if (j === undefined || grip || e.button !== 0) return
    const i = current
    grip = { i, j: +j, id: e.pointerId, x: e.clientX, y: e.clientY, start: active[i].target, moved: false }
    e.target.setPointerCapture(e.pointerId)
    root.classList.add('pulling')
    dirty = true
  }
  root.onpointermove = (e) => {
    if (!grip || grip.id !== e.pointerId || current !== grip.i) return
    const dx = e.clientX - grip.x,
      dy = e.clientY - grip.y
    if (Math.hypot(dx, dy) < 6 && !grip.moved) return
    grip.moved = true
    const span = Math.min(256, innerWidth * 0.38)
    rig.pull(grip.j, dx, dy)
    const n = pullValue(current, grip.start, dx, span)
    if (n !== active[current].target) {
      choose(current, n, false)
      grip.changed = true
    }
    dirty = true
  }
  root.onpointerup = (e) => {
    if (!grip || grip.id !== e.pointerId) return
    if (current === grip.i && (!grip.moved || (!grip.changed && current !== 7))) {
      run(current)
      ripple()
      grip.moved = false
    }
    release(e)
  }
  root.onpointercancel = root.onlostpointercapture = release
  root.onclick = (e) => {
    if (!e.detail && e.target.matches('button')) {
      run(current)
      ripple()
    }
  }
  root.onkeydown = (e) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key) || current === 7) return
    e.preventDefault()
    const direction = e.key === 'ArrowRight' ? 1 : -1
    const n = active[current].target,
      count = counts[current]
    choose(
      current,
      current === 0
        ? Math.max(0, Math.min(500, n + windowStep * direction))
        : (n + direction + count) % count,
    )
    ripple()
  }
}
