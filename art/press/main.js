import { courtyard, lightDial } from './garden.js'
import { savePass } from './pass.js'
import { timeline, smooth, assemblyProgress, approachBuild } from './transfer.js'
import { jobs, workHistory, publications, projects, mail, github } from './copy.js'
import { workshop } from './workshop.js'
const $ = (selector) => document.querySelector(selector)
const $$ = (selector) => Array.from(document.querySelectorAll(selector))
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const num = (i) => String(i).padStart(2, '0')
const link = (url, title) =>
  '<a class="link" target="_blank" rel="noopener" href="' + url + '">' + title + ' ↗</a>'
const ids = ['urjalens', 'claimline', 'document-qa', 'therapy-notes', 'civic-rti']
const demos = [
  { caption: 'Drag the dial', topic: 'Sample bill · ₹6.75 per unit', actions: ['Turn the dial'] },
  {
    caption: 'Tap to split claims',
    topic: 'Two service lines',
    actions: ['Split the payment', 'Stack the claims'],
  },
  { caption: 'Tap for next passage', topic: 'Search my projects', actions: ['Next source'] },
  {
    caption: 'Tap for speech or notes',
    topic: 'Session excerpt',
    actions: ['Make a note', 'Show transcript'],
  },
  {
    caption: 'Tap to stamp a request',
    topic: 'Complaint to draft',
    actions: ['Switch to water supply', 'Switch to streetlights'],
  },
]
$('#works').innerHTML = projects
  .map((p, i) => {
    const { caption, topic } = demos[i]
    return (
      '<section id="' +
      ids[i] +
      '" class="project stage ' +
      (i % 2 ? '' : 'reverse') +
      '">' +
      '<div class="copy"><div class="label">' +
      num(i + 1) +
      ' / 05 <b>·</b> ' +
      p.section +
      '</div><h2>' +
      p.title +
      '<span>.</span></h2><p>' +
      p.text +
      '</p><div class="meta">' +
      p.tags +
      '</div>' +
      '<div class="module"><div class="sample">' +
      topic +
      '<b>Sample ' +
      num(i + 1) +
      '</b></div>' +
      (i === 0
        ? '<input aria-label="Sample consumption in kVAh" type="range" min="0" max="500" step="10" value="200">'
        : i === 2
          ? '<input id="search" type="search" aria-label="Search the five projects by keyword" placeholder="Try tariff, speech or SQLite" maxlength="64">'
          : '') +
      '<button class="play"><span>+</span><strong></strong></button><output aria-live="polite"></output></div><div class="actions"><button data-show="' +
      i +
      '" class="btn">View project <span>↗</span></button>' +
      link(github + p.repo, 'GitHub') +
      '</div></div>' +
      '<div class="model"><button class="machine" aria-label="' +
      caption +
      '"></button><div class="caption"><span class="hint"><i>✳</i> ' +
      caption +
      '</span><button class="open-unit" aria-expanded="false" aria-controls="layers-' +
      i +
      '">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg><span>See inside</span></button>' +
      '<input hidden id="layers-' +
      i +
      '" type="range" aria-label="Separate the components of ' +
      p.name +
      '" min="0" max="100" value="100"></div></div></section>'
    )
  })
  .join('')
$('#jobs').innerHTML = jobs
  .map(
    ([co, role, date], j) =>
      '<div class="job"><button aria-expanded="false" aria-controls="job' +
      j +
      '">' +
      '<strong>' +
      co +
      '</strong><span class="micro">' +
      role +
      ' · ' +
      date +
      '</span><span class="sign">+</span></button><div id="job' +
      j +
      '" hidden><p>' +
      workHistory[j].summary +
      '</p><div class="role-meta micro">' +
      workHistory[j].focus +
      '</div><button class="story-link link" data-show="role' +
      j +
      '">Read the work story ↗</button></div></div>',
  )
  .join('')
const panel = $('dialog'),
  article = $('article')
function openPanel(i) {
  if (i === 'menu') {
    $('#panelLabel').textContent = 'Flight plan'
    article.innerHTML =
      ['home', 'press', ...ids, 'experience', 'research', 'contact']
        .map(
          (id, j) =>
            '<a class="row" href="#' +
            id +
            '"><span class="micro">' +
            num(j + 1) +
            '</span><b>' +
            ['Home', 'Paper Machine', ...projects.map((p) => p.name), 'Experience', 'Research', 'Contact'][
              j
            ] +
            '</b>' +
            (visited[j - 2] ? '<small class="micro">Tried ✓</small>' : '↘') +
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
function ping(f = 260, delay = 0, len = 0.115) {
  if (!on) return
  const n = audio.currentTime + delay,
    g = audio.createGain(),
    o = audio.createOscillator()
  o.frequency.setValueAtTime(f, n)
  o.frequency.exponentialRampToValueAtTime(f * 0.32, n + len)
  g.gain.setValueAtTime(0.065, n)
  g.gain.exponentialRampToValueAtTime(0.0001, n + len)
  o.connect(g)
  g.connect(audio.destination)
  o.start(n)
  o.stop(n + len + 0.01)
}
// Short filtered air sounds only while the camera is in motion.
let wind
function gust(speed) {
  const now = audio.currentTime
  if (!wind) {
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1
    const source = audio.createBufferSource()
    const filter = audio.createBiquadFilter()
    const gain = audio.createGain()
    gain.gain.value = 0
    source.buffer = buffer
    source.loop = true
    source.connect(filter).connect(gain).connect(audio.destination)
    source.start()
    wind = { filter, gain, source }
  }
  wind.filter.frequency.setTargetAtTime(380 + Math.min(100, speed) * 16, now, 0.1)
  const gain = wind.gain.gain
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(Math.min(0.16, speed * 0.008), now, 0.05)
  gain.setTargetAtTime(0, now + 0.08, 0.14)
}
if (!window.AudioContext) $('#sound').hidden = true
$('#sound').onclick = () => {
  audio ??= new AudioContext()
  audio.resume()
  on = !on
  if (!on && wind) {
    wind.source.stop()
    wind = null
  }
  $('#sound').setAttribute('aria-pressed', on)
  $('#sound span').textContent = on ? 'Sound on' : 'Sound off'
  ping(790)
  ping(1030, 0.077)
}
const visited = Array(5).fill(false)
const plan = $('#plan')
const marks = $$('.marks i')
function stampVisit(i) {
  if (visited[i]) return
  visited[i] = true
  marks[i].classList.add('stamped')
  if (!reduce.matches) rig?.bloom(i + 1)
  plan.setAttribute(
    'aria-label',
    'Open flight plan, ' + visited.filter(Boolean).length + ' of five projects tried',
  )
}
$('#pass').onclick = () => savePass(visited)
const stations = $$('.model').map((el, i) => ({
  el,
  section: el.closest('section'),
  caption: el.querySelector('.caption'),
  button: el.querySelector('button'),
  state: 0,
  drag: 0,
  inspect: 0,
  separation: 0,
  pan: 0,
  tilt: 0,
  tx: 0,
  ty: 0,
  hit: 1,
  start: -5000,
  value: i === 1 ? 200 : 0,
  target: i === 1 ? 200 : 0,
}))
let dirty = true,
  rig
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
search.oninput = () => {
  const result = findPassage(search.value)
  passage = result
    ? result.passage
    : search.value.trim()
      ? 'No keyword match. Try “speech”, “tariff” or “claims”.'
      : ''
  const s = stations[3]
  if (s.inspecting) s.setInspection(false)
  s.state = s.target = result?.i ?? 0
  s.start = performance.now()
  stampVisit(2)
  dirty = true
  example(3)
}
function example(i) {
  const s = stations[i],
    n = s.state % 2,
    j = i - 1
  const answers = [
    s.target +
      ' kVAh × ₹6 = ₹' +
      (s.target * 6).toLocaleString('en-IN') +
      '. The bill is ₹' +
      (s.target * 0.75).toLocaleString('en-IN') +
      ' higher. Illustrative rates.',
    n
      ? 'One line is $7 over. Another is $24.80 short. Each needs its own review.'
      : '$17.80 short overall. Can you spot what the total hides?',
    (passage.startsWith('No keyword') ? '' : projects[s.state % 5].name + ' · ') +
      (passage || projects[s.state % 5].details[0][1].split('. ')[0] + '.'),
    n
      ? 'Draft note · Reports difficulty sleeping since Monday. Review against transcript.'
      : '“I’ve been having trouble sleeping since Monday.”',
    n
      ? 'Water outage → Request the supply schedule and outage log for the affected dates.'
      : 'Broken streetlight → Request repair orders and the maintenance log for that light.',
  ]
  const el = $$('.project')[j]
  if (i === 2)
    el.querySelector('.hint').innerHTML = '<i>✳</i> ' + (n ? 'Tap to stack claims' : demos[j].caption)
  el.querySelector('output').textContent = answers[j]
  el.querySelector('strong').textContent = demos[j].actions[n] ?? demos[j].actions[0]
  el.querySelector('.play span').textContent =
    i === 4 ? (n ? 'Ⅱ' : '▶') : i === 1 ? '↻' : i === 3 ? '→' : n ? '−' : '+'
}
function job(j, animate = true) {
  const s = stations[6]
  s.state = j
  // Rotate through the short arc when wrapping from the last card.
  s.target += ((((j - s.target) % 3) + 4) % 3) - 1
  if (animate) {
    s.start = performance.now()
    ping(368)
  }
  $$('.job > button').forEach((b, i) => {
    b.setAttribute('aria-expanded', i === j)
    b.querySelector('.sign').textContent = i === j ? '−' : '+'
    b.nextElementSibling.hidden = i !== j
  })
  dirty = true
}
function reading(n, feedback = true) {
  const s = stations[1]
  slider.value = Math.max(0, Math.min(500, Math.round(n / 10) * 10))
  s.target = Number(slider.value)
  if (feedback) {
    if (s.inspecting) s.setInspection(false)
    stampVisit(0)
    ping(395 + s.target, 0, 0.052)
  }
  example(1)
  dirty = true
}
function run(i) {
  const s = stations[i]
  if (s.inspecting) s.setInspection(false)
  s.start = performance.now()
  s.state++
  dirty = true
  if (i === 6) {
    job(s.state % jobs.length)
    return
  }
  if (i === 0) {
    $('.caption').innerHTML =
      s.state % 2
        ? '<i>✓</i> Printed &nbsp; / &nbsp; Tap to reprint'
        : '<i>✳</i> Drag to rotate &nbsp; / &nbsp; Tap to print'
    for (let j = 0; j < 9; j++) ping(170 + j * 53, j * 0.063, 0.079)
    return
  }
  s.target = i === 3 ? s.state % 5 : s.state % 2
  if (i === 3) {
    passage = ''
    search.value = ''
  }
  if (i === 7) return publication(s.target)
  if (i === 8) {
    ping(498)
    return
  }
  stampVisit(i - 1)
  if (i === 1) {
    reading(Number(slider.value) >= 500 ? 0 : Number(slider.value) + 50)
    return
  }
  ping(i === 5 ? 165 : 440, i === 5 ? 0.29 : 0)
  example(i)
}
slider.oninput = () => reading(Number(slider.value))
$$('.play').forEach((b, i) => {
  b.onclick = () => run(i + 1)
  example(i + 1)
})
$$('.job > button').forEach((b, i) => (b.onclick = () => job(i)))
job(0, false)
$('.selector').innerHTML = publications
  .map((p, j) => '<button aria-controls="publication">' + num(j + 1) + ' &nbsp; ' + p.label + '</button>')
  .join('')
function publication(j, animate = true) {
  const s = stations[7],
    p = publications[j]
  s.target = s.state = j
  if (animate) {
    s.start = performance.now()
    ping(520)
    ping(267, 0.07)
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
stations.forEach((s, i) => {
  const b = s.button
  const inspect = s.el.querySelector('.open-unit')
  if (inspect) {
    const slider = inspect.nextElementSibling
    s.setInspection = (open) => {
      s.inspecting = open
      inspect.setAttribute('aria-expanded', open)
      inspect.querySelector('span').textContent = open ? 'Reassemble' : 'See inside'
      slider.hidden = !open
      inspect.previousElementSibling.hidden = open
      s.separation = open ? 1 : 0
      slider.value = 100
      b.setAttribute(
        'aria-label',
        open ? 'Rotate the components or tap to run the demo' : demos[i - 1].caption,
      )
      dirty = true
    }
    inspect.onclick = () => {
      const open = slider.hidden
      s.setInspection(open)
      ping(open ? 570 : 295)
    }
    slider.oninput = () => {
      s.separation = Number(slider.value) / 100
      dirty = true
    }
  }
  let start = null,
    moved = false
  b.onpointerdown = (e) => {
    if (e.button !== 0) return
    s.returning = false
    start = { x: e.clientX, y: e.clientY, r: s.drag, v: s.target }
    moved = false
    b.setPointerCapture(e.pointerId)
  }
  b.onpointermove = (e) => {
    const rect = b.getBoundingClientRect()
    if (e.pointerType !== 'touch') {
      s.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 0.41
      s.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 0.2
      if (s.monument && !reduce.matches)
        s.monument.style.transform = 'translate(' + -s.tx * 63 + 'px,' + -s.ty * 50 + 'px)'
    }
    if (!start) return
    const dx = e.clientX - start.x
    if (Math.abs(dx) > 5) moved = true
    if (!moved) return
    if (i === 1 && !s.inspecting) {
      reading(start.v + (dx / rect.width) * 620, false)
      stampVisit(0)
    } else {
      s.drag = start.r + (dx / rect.width) * (i === 6 ? 1.15 : 4.2)
    }
    dirty = true
  }
  b.onpointerleave = () => {
    s.tx = s.ty = 0
    if (s.monument) s.monument.style.transform = ''
  }
  if (i === 6) {
    b.onkeydown = (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      job((s.state + (e.key === 'ArrowRight' ? 1 : 2)) % 3)
    }
  }
  b.onpointercancel = () => {
    s.returning = true
    start = null
    moved = false
  }
  b.onpointerup = (e) => {
    if (i === 6 && start && moved) {
      const distance = e.clientX - start.x
      if (Math.abs(distance) > b.clientWidth * 0.12) job((s.state + (distance < 0 ? 1 : 2)) % 3)
      if (reduce.matches) {
        s.drag = 0
        dirty = true
      }
    }
    start = null
    if (!reduce.matches) s.returning = true
  }
  b.onclick = (e) => {
    if (e.detail && moved) {
      moved = false
      return
    }
    run(i)
  }
})

// The physical gap is part of the document. Direct links still land on the machines.
for (const [i, station] of stations.entries()) {
  if (!i) continue
  const gap = document.createElement('div')
  gap.className = 'handoff'
  gap.setAttribute('aria-hidden', 'true')
  gap.innerHTML =
    '<span>+ &nbsp; MM &nbsp;/&nbsp; ' +
    num(i) +
    '</span><i></i><span>' +
    ['ENERGY', 'CLAIMS', 'RETRIEVAL', 'SPEECH', 'RECORDS', 'PROFILE', 'RESEARCH', 'CONTACT'][i - 1] +
    ' &nbsp; +</span>'
  const section = (station.section = station.el.closest('section'))
  const track = (station.track = document.createElement('div'))
  track.className = 'track ' + section.id + '-track'
  section.before(gap, track)
  track.append(section)
  const counter = (station.counter = document.createElement('div'))
  counter.className = 'assembly micro'
  counter.setAttribute('aria-hidden', 'true')
  station.el.append(counter)
  if (i < 8) courtyard(station, i)
  station.offset = 0
  station.gap = gap
}
let joint, runway, stops
function plug() {
  const s = stations[0],
    x = s.plug?.x ?? s.el.offsetLeft + s.el.clientWidth * 0.86,
    y = s.plug ? s.plug.y - runway : s.el.offsetTop + s.el.clientWidth * 0.68
  const { w, jx } = joint
  const bend = Math.max(22, (jx - x) * 0.42)
  $('#plug').setAttribute(
    'd',
    'M' +
      x +
      ' ' +
      y +
      ' C ' +
      (x + bend) +
      ' ' +
      y +
      ' ' +
      (jx - bend) +
      ' ' +
      (y + w * 0.107) +
      ' ' +
      jx +
      ' ' +
      (y + w * 0.107),
  )
}
// Reserve one scroll interval per build. The stage only moves within that
// interval, so the browser still owns normal scrolling, anchors and rewind.
function measure() {
  runway = $('#press').offsetTop
  for (const s of stations.slice(1)) {
    const r = s.track.getBoundingClientRect()
    const local = s.el.offsetTop + s.el.offsetWidth / 2
    const pin = innerWidth <= 720 ? Math.min(0.34 * innerHeight, local) : 0.5 * innerHeight
    const distance = Math.max(0, s.track.offsetHeight - s.section.offsetHeight)
    s.startPin = r.top + scrollY + local - pin
    s.stop = s.startPin + distance
    s.margin = pin - local - distance
  }
  stops = stations.map((s, i) => (i ? s.stop : runway))
}
function place() {
  for (const s of stations.slice(1)) {
    const shift = Math.max(0, Math.min(s.stop - s.startPin, scrollY - s.startPin))
    if (s.offset !== shift) {
      s.offset = shift
      s.section.style.top = shift + 'px'
    }
    const margin = s.margin + shift + 'px'
    if (s.section.style.scrollMarginTop !== margin) s.section.style.scrollMarginTop = margin
  }
}
function layout() {
  rig?.resize()
  dirty = true
  measure()
  place()
  const w = innerWidth
  const jack = $('#jack')
  jack.style.top = runway + 'px'
  jack.style.height = $('#press').offsetHeight + 'px'
  joint = { w, jx: w * 1.08 }
  plug()
}
// A click on the scroll cue plays the opening at reading pace. Manual
// scrolling always has priority and continues from the current frame.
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
  const duration = 10800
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
  ping(480)
  ping(890, 0.13)
  ping(1310, 0.26)
}
function flightDeck(f) {
  const fade = smooth(0.006, 0.095, f)
  const airborne = f > 0.069 && f < 0.79
  cover.inert = fade === 1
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
const questions = [
  'Did the bill use the right rate?',
  'Can one total hide two errors?',
  'Where did that answer come from?',
  'Do the notes match what was said?',
  'Which public records would help?',
  'Where have I worked?',
  'How does AI affect learning?',
  'What should we build next?',
]
const ink = $$('.stage:not(#press) .copy').map((copy, i) => {
  const lines = Array.from(copy.children)
  const brief = document.createElement('div')
  brief.className = 'brief'
  brief.setAttribute('aria-hidden', 'true')
  brief.innerHTML =
    '<div class="label">Stop ' +
    num(i + 1) +
    ' &nbsp; / &nbsp; Paper Flight</div>' +
    questions[i].slice(0, -1) +
    '<span>?</span>'
  copy.append(brief)
  return { copy, lines, brief }
})
function feed(transfer) {
  const w = innerWidth
  const out = reduce.matches ? 0 : Math.min(1, Math.max(0, scrollY - runway) / (0.13 * w))
  $('#press .baseline').style.opacity = 1 - out

  const { index, progress: f, reduce: still } = transfer
  for (const [i, station] of stations.entries()) {
    const arrive = still || i <= index ? 1 : i === index + 1 ? f : 0
    const caption = station.caption
    const opacity = smooth(0.974, 1, arrive) * (still || i !== index ? 1 : 1 - smooth(0.002, 0.081, f))
    if (station.captionOpacity !== opacity) {
      station.captionOpacity = opacity
      caption.style.opacity = opacity
      caption.inert = opacity < 0.2
    }
    if (!i) continue
    if (!still && station.inspecting && (arrive < 0.71 || i < index || (i === index && f > 0.55)))
      station.setInspection(false)
    // Only the receiving machine needs a fresh reveal on a scroll frame.
    if (station.arrival === arrive) continue
    station.arrival = arrive
    const buildPhase = assemblyProgress(arrive)
    station.counter.style.opacity = smooth(0.0, 0.14, buildPhase) * (1 - smooth(0.83, 0.991, buildPhase))
    if (station.court) {
      const open = smooth(0.666, 0.879, arrive)
      station.court.style.opacity = open
      station.court.style.transform =
        'perspective(860px) rotateX(' + -76 * (1 - open) + 'deg) scale(' + (0.75 + 0.25 * open) + ')'
    }
    const { copy, lines, brief } = ink[i - 1]
    station.button.style.pointerEvents = arrive < 0.96 ? 'none' : ''
    copy.style.pointerEvents = arrive < 0.94 ? 'none' : ''
    const enter = smooth(0.654, 0.742, arrive),
      exit = smooth(0.845, 0.896, arrive)
    brief.style.opacity = enter - exit
    brief.style.transform = 'translateY(' + (1 - enter - exit) * 38 + 'px)'
    const build = still ? 1 : smooth(0.871, 0.984, arrive)
    for (const [j, item] of lines.entries()) {
      const progress = smooth(j * 0.083, 0.53 + j * 0.083, build)
      item.style.opacity = progress
      item.style.transform = progress < 1 ? 'translateY(' + (1 - progress) * 25 + 'px)' : ''
      if (item.tagName === 'H2') {
        item.style.clipPath = progress === 1 ? '' : 'inset(0 ' + 100 * (1 - progress) + '% -7% -4%)'
      }
    }
  }
}
const clock = lightDial(() => {
  dirty = true
})
let lastTooth = null,
  shown,
  settling = false
layout()
let last = 0,
  prev = -1
reduce.addEventListener('change', () => {
  layout()
})
new ResizeObserver(() => {
  layout()
}).observe($('main'))
addEventListener('resize', () => {
  layout()
})
function frame(ms) {
  requestAnimationFrame(frame)
  if (document.hidden || panel.open) return
  if (tour) fly(ms)
  const moved = prev !== scrollY
  if (!dirty && !moved && (reduce.matches || (!settling && ms - last < 13))) return
  const changed = moved || dirty || settling
  if (on && !reduce.matches && moved && prev >= 0 && scrollY < runway) gust(Math.abs(prev - scrollY))
  const dt = Math.min(0.1, (ms - last) / 1000)
  last = ms
  dirty = false
  prev = scrollY
  if (moved || (changed && !settling)) place()
  const positions = stations.map((s) => {
    const f = reduce.matches ? 1 : 1 - Math.exp(-dt * 9)
    const delta = s.separation - s.inspect
    // Keep the hand control reversible from any point along the assembly.
    s.inspect +=
      reduce.matches || Math.abs(delta) < 0.001
        ? delta
        : Math.sign(delta) * Math.min(Math.abs(delta), dt * 1.12)
    if (s.returning) s.drag *= Math.exp(-dt * 3.1)
    s.pan += (s.tx - s.pan) * f
    s.tilt += (s.ty - s.tilt) * f
    s.value = iRound(s.target, s.value, f, s === stations[1])
    s.hit = Math.max(0, Math.min(1, (ms - s.start) / (s === stations[0] ? 830 : 610)))
    return s.el.getBoundingClientRect()
  })
  const transfer = timeline(stations, positions, reduce.matches || document.body.classList.contains('simple'))
  if (!transfer.reduce) {
    const target = transfer.index + transfer.progress
    // Keep native scroll for the page. Smooth just the machinery, allowing
    // direct jumps and a direction reversal without skipping the target.
    shown = Math.min(transfer.index + 1, approachBuild(shown, target, dt))
    // Settle the final few components even at an exact section boundary.
    if (shown < transfer.index) {
      transfer.index--
      transfer.a = positions[transfer.index]
      transfer.b = positions[transfer.index + 1]
      const gap = stations[transfer.index + 1].gap.getBoundingClientRect()
      transfer.midY = gap.top + gap.height * 0.5
    }
    transfer.progress = shown - transfer.index
    settling = shown !== target
  } else {
    shown = undefined
    settling = false
  }
  const hideControls =
    transfer.flight < 1 ||
    (!transfer.reduce && transfer.small && transfer.progress > 0.08 && transfer.progress < 0.68)
  if (plan.hidden !== hideControls) plan.hidden = hideControls
  clock(transfer, stops, dt, hideControls)
  bank += (targetBank - bank) * (1 - Math.exp(-dt * 7))
  steering += (Number(rudder.value) / 100 - steering) * (1 - Math.exp(-dt * 6))
  transfer.steering =
    steering * smooth(0.082, 0.203, transfer.flight) * (1 - smooth(0.628, 0.786, transfer.flight))
  transfer.bank = reduce.matches ? 0 : bank
  transfer.roll = smooth(0, 0.95, (ms - rollStart) / 1000)
  if (changed) {
    if (transfer.flight < 1 || !cover.inert || !story.inert) flightDeck(transfer.flight)
    feed(transfer)
    // The clicks belong to roller detents, so a rewind plays them backwards.
    if (!transfer.reduce) {
      const f = transfer.progress
      const tooth = Math.floor(transfer.index * 32 + f * 32)
      if (tooth !== lastTooth && lastTooth !== null) {
        if (f > 0.81 && f < 0.976) {
          ping(178 + (tooth % 3) * 36, 0, 0.071)
          ping(1240 + (tooth % 4) * 118, 0.012, 0.022)
        } else if (f > 0.05 && f < 0.62) ping(410 + (tooth % 4) * 49, 0, 0.034)
        else if (f > 0.976) ping(223, 0, 0.19)
      }
      lastTooth = tooth
    }
  }
  rig?.render(reduce.matches ? 0 : ms * 0.001, positions, visited, reduce.matches, transfer)
  if (positions[0].top < innerHeight && positions[0].bottom > -positions[0].width * 0.4) plug()
}
function iRound(target, v, f, integral) {
  const n = v + (target - v) * f
  return integral ? (Math.abs(n - v) < 1 ? target : Math.round(n)) : n
}
workshop($('#view'), stations)
  .then((r) => {
    rig = r
    dirty = true
  })
  .catch((e) => {
    console.error(e)
    document.body.classList.add('simple')
    layout()
    stations.forEach((s, i) => {
      s.button.textContent = [
        'Print profile',
        ...projects.map((p) => p.name),
        'Experience',
        'Research',
        'Contact',
      ][i]
    })
  })
requestAnimationFrame(frame)
