import * as T from 'three'
import { mix, stops, sections, labels } from './motion.js'

const floors = ['sales', 'pulse', 'live']
const demos = {
  sales: [
    1,
    '01 / 03 · Sales',
    'The agreement',
    'Pulse extracts scope, pricing and deadlines from this sample agreement. Each field links to its source clause so the sales team can check it.',
    'Sample agreement · page 4',
    '“Delivery within six weeks of approval.”',
    'Review in Pulse',
    'pulse',
  ],
  pulse: [
    1,
    '02 / 03 · Pulse AI',
    'Human review',
    'The reviewer checks the extracted deadline against the clause. Which event starts the six-week delivery window?',
    'Sample agreement · page 4',
    '“Delivery within six weeks of approval.”',
    'On approval',
    'live',
  ],
  live: [
    1,
    '03 / 03 · Delivery',
    'Handoff ready',
    'Delivery receives the reviewed deadline with its source clause. Sales can follow up on anything the agreement leaves unclear.',
    'Sample handoff · verified',
    'Approval received  /  6-week delivery window',
    'Launch rocket',
    'launch',
  ],
  memory: [
    2,
    'Jan Elaaj · Sample chat',
    'Earlier session',
    '“I’ve been waking up before sunrise all week.” I used BioClinicalBERT to identify symptoms in text and indexed the conversation for later retrieval.',
    'New message',
    '“It happened again this morning.”',
    'Find the context',
    'recall',
  ],
  recall: [
    2,
    'Jan Elaaj · Sample chat',
    'A memory',
    'Pinecone retrieves the earlier mention of waking up early. Gemini can now ask a specific follow-up question without guessing what “it” means.',
    'Example follow-up',
    '“Did you wake up before sunrise again?”',
    'Replay',
    'memory',
  ],
  jack: [
    3,
    'Qapp.ai · Interactive editor',
    'Patch a model',
    'Drag the plug from Model to the open socket on Agent, or use the button below.',
    'Sample workflow',
    'Llama  →  Waiting for a connection',
    'Plug into Agent',
    'wired',
  ],
  wired: [
    3,
    'Qapp.ai · Interactive editor',
    'Signal live',
    'I built the editor so people could wire models to tools visually. The connections define how data moves through the agent.',
    'Sample workflow',
    'Llama  →  Agent  →  Interview API',
    'Disconnect',
    'jack',
  ],
  bill: [
    4,
    'UrjaLens · Synthetic bill',
    'Audit a charge',
    'For 4,200 kVAh at ₹7.75 per kVAh, which bill matches the tariff?',
    'Selected amount',
    '',
    'Recalculate',
    'audit',
  ],
  audit: [
    4,
    'UrjaLens · Synthetic bill',
    'Tariff check',
    'Python recalculates the charge from the tariff rate. The retrieval pipeline supplies the rule and citation for review.',
    '4,200 kVAh × ₹7.75 = ₹32,550',
    '',
    'Change amount',
    'bill',
  ],
  results: [
    5,
    'Claimline · Public Texas data',
    'Pricing coverage',
    'This public-data replay applies a flat $15 benchmark. Coverage counts lines with an estimate. The payment match count compares those estimates with reported payments.',
    '',
    '',
    'Try a claim',
    'claim',
  ],
  claim: [
    5,
    'Claimline · Sample claim',
    'Find the gap',
    'The sample agreement requires an authorization reference for this service. The draft has a service date and a provider, but no reference.',
    'Fictional claim · 01',
    'Service date ✓   /   Provider ✓   /   Authorization —',
    'Check evidence',
    'check',
  ],
  check: [
    5,
    'Claimline · Sample review',
    'Needs review',
    'The workflow flags the missing authorization and cites the sample clause. A reviewer can request the supporting document before submission.',
    'Flag · sample clause 3',
    'Authorization reference missing. Request the supporting document.',
    'Try again',
    'claim',
  ],
  dictate: [
    6,
    'AI Scribe · Fictional session',
    'Read the transcript',
    '“I woke up twice last night. I’ll keep a sleep diary until we meet again.”',
    'First draft',
    'Woke twice each night this week. Plans to keep a sleep diary.',
    'Verify the draft',
    'verify',
  ],
  verify: [
    6,
    'AI Scribe · Transcript check',
    'One night',
    'The cited line supports two wake-ups last night. The corrected draft keeps that detail and leaves other observations for the clinician to add.',
    'SOAP draft · For review',
    'Subjective — Woke twice last night. Objective and assessment — Not stated. Plan — Keep a sleep diary.',
    'Replay',
    'dictate',
  ],
  search: [
    7,
    'Research assistant · Example',
    'Check the claim',
    'The draft says a tutoring app improved long-term recall. The source reports a higher score on a quiz taken the same day.',
    'Critic · 1 source',
    'Does the timing of the test support the claim?',
    'Check evidence',
    'revise',
  ],
  revise: [
    7,
    'Research assistant · Example',
    'Search again',
    'The critic flags the gap. The planner asks for studies with delayed tests before the writer can make a claim about long-term memory.',
    'Supported finding',
    'Scores improved on the same-day quiz. Long-term recall remains unknown.',
    'Replay',
    'search',
  ],
}

export function interactions({ jump, launch, stop, announce, invalidate, reduced }) {
  const $ = (s) => document.querySelector(s)
  const panel = $('#detail'),
    action = $('#action'),
    leave = $('#leave'),
    source = $('#source')
  const signing = $('#signing')
  // Published replay, not a live estimate. Source linked from both views.
  const runs = {
    jan: { priced: 460, held: 40, matched: 216 },
    jul: { priced: 496, held: 4, matched: 277 },
  }
  const periods = [...document.querySelectorAll('[data-period]')]
  function results(period) {
    for (const b of periods) b.setAttribute('aria-pressed', String(b.dataset.period === period))
    const selected = period === 'all' ? Object.values(runs) : [runs[period]]
    const sum = (field) => selected.reduce((total, row) => total + row[field], 0)
    const priced = sum('priced'),
      held = sum('held')
    const percent = ((100 * priced) / (priced + held)).toFixed(1) + '%'
    $('.coverage').style.setProperty('--priced', percent)
    $('.counts').textContent =
      priced +
      ' priced (' +
      percent +
      ') · ' +
      held +
      ' held for review. Payments matched ' +
      sum('matched') +
      ' of ' +
      priced +
      ' estimates.'
  }
  for (const b of periods) b.onclick = () => results(b.dataset.period)
  let amount = 33300
  const amounts = [...document.querySelectorAll('[data-amount]')]
  const money = (n) => '₹' + n.toLocaleString('en-IN')
  function selectAmount(n) {
    amount = n
    for (const b of amounts) b.setAttribute('aria-pressed', String(+b.dataset.amount === amount))
    $('#detail .sample span').textContent = money(n)
  }
  for (const b of amounts) b.onclick = () => selectAmount(+b.dataset.amount)
  const canvas = $('#view'),
    spots = $('#spots')
  const pins = Object.fromEntries([...spots.children].map((el) => [el.dataset.pin, el]))
  const outcomes = ['recall', 'audit', 'check', 'wired', 'verify', 'revise']
  let origin,
    chapter = -1,
    mode = '',
    turn = 0,
    drag = null
  const xy = new T.Vector3()
  const floorWeights = [0, 0, 0]
  const state = {
    active: false,
    yaw: 0,
    level: 0,
    floorWeights,
    signal: 0,
    focus: 0,
    dragging: null,
    mode: '',
    pin(name, group, x, y, z) {
      const b = pins[name]
      if (b.hidden) return
      group.localToWorld(xy.set(x, y, z)).project(state.camera)
      const X = Math.round(((xy.x + 1) * innerWidth) / 2)
      const top = Math.round(((1 - xy.y) * innerHeight) / 2)
      const Y =
        name === 'jack' && state.dragging
          ? top
          : Math.min(top, innerHeight - Math.max(innerHeight * 0.105, innerWidth <= 600 ? 101 : 76))
      if (b.x === X && b.y === Y) return
      b.x = X
      b.y = Y
      b.style.transform = 'translate3d(' + X + 'px,' + Y + 'px,0) translate(-50%,-50%)'
    },
    update(s, dt) {
      const current = sections.findIndex((id) => s[id] > 0.85)
      if (current !== chapter) {
        chapter = current
        if (mode) close(false)
        syncPins()
      }
      const f = reduced.matches ? 1 : 1 - Math.exp(-dt * 10)
      const follow = (a, b) => (Math.abs(a - b) < 0.001 ? b : mix(a, b, f))
      const index = floors.indexOf(mode)
      floorWeights.forEach((v, i) => (floorWeights[i] = follow(v, +(index === i))))
      state.level = floorWeights[1] + 2 * floorWeights[2]
      state.focus = floorWeights[0] + floorWeights[1] + floorWeights[2]
      state.yaw = follow(state.yaw, turn)
      state.signal = follow(state.signal, +outcomes.includes(mode))
      state.active =
        !!drag ||
        floorWeights.some((v, i) => v !== +(index === i)) ||
        turn !== state.yaw ||
        state.signal !== +outcomes.includes(mode)
      if (current !== 0) turn = 0
    },
    close,
  }
  function syncPins() {
    const show =
      [['gate'], floors, ['memory'], ['jack', 'socket'], ['bill'], ['claim'], ['dictate'], ['search']][
        chapter
      ] || []
    for (const [name, b] of Object.entries(pins)) {
      b.hidden = !show.includes(name) || (!!mode && !['jack', 'wired'].includes(mode))
    }
    canvas.classList.toggle('turnable', chapter === 0)
    spots.classList.toggle('connected', mode === 'wired')
    pins.socket.setAttribute('aria-label', mode === 'wired' ? 'Disconnect model' : 'Connect to Agent')
    pins.socket.firstElementChild.textContent = mode === 'wired' ? '✓' : '+'
  }
  syncPins()
  function close(focus = true) {
    state.blocked = false
    mode = state.mode = ''
    drag = state.dragging = null
    panel.hidden = true
    document.body.classList.remove('inspecting')
    syncPins()
    if (focus && origin?.isConnected) origin.focus({ preventScroll: true })
    invalidate()
  }
  function show(name, button) {
    if (name === 'launch') {
      close(false)
      $('#cue').focus({ preventScroll: true })
      launch()
      return
    }
    const [id, caption, title, body, tag, example, cta] = demos[name]
    if (!mode) {
      origin = button || document.activeElement
      stop()
      // A button can appear before the 3D pins. Re-anchor the demo
      // now so the next frame keeps the panel open after the jump.
      chapter = id
      jump(stops[id])
    }
    mode = state.mode = name
    leave.lastElementChild.textContent = id === 1 ? 'All of Uncia' : labels[id]
    $('#detail .micro').textContent = caption
    $('#detail h2').textContent = title
    $('#detail p').textContent = body
    $('#detail strong').textContent = tag
    $('#detail .sample span').textContent = example
    signing.hidden = name !== 'pulse'
    state.blocked = false
    action.textContent = cta + '  ' + (name === 'wired' ? '↶' : '→')
    const repo = $('#' + sections[id] + ' a.repo')
    source.hidden = !repo
    $('#evidence').hidden = name !== 'results'
    $('#amounts').hidden = name !== 'bill'
    source.textContent = name === 'results' ? 'Report ↗' : 'GitHub ↗'
    if (name === 'results') {
      results('all')
      source.href = $('#index a[href*="/agent_validation/"]').href
    } else if (repo) source.href = repo.href
    if (name === 'bill') selectAmount(amount)
    if (name === 'audit') {
      const excess = amount - 4200 * 7.75
      $('#detail h2').textContent = excess ? money(excess) + ' above tariff' : 'Exact match'
      $('#detail .sample span').textContent =
        'Billed ' + money(amount) + (excess ? ' · Flag for review' : ' · No difference')
    }
    document.body.classList.add('inspecting')
    panel.classList.toggle('dark', id === 3 || id >= 5)
    panel.hidden = false
    syncPins()
    panel.scrollTop = 0
    const compact = matchMedia('(orientation: landscape) and (max-height: 540px)').matches
    const firstControl = compact ? leave : name === 'pulse' ? signing : action
    firstControl.focus({ preventScroll: true })
    invalidate()
  }
  leave.onclick = () => close()
  signing.onclick = () => {
    state.blocked = true
    $('#detail strong').textContent = 'Handoff on hold · page 4'
    $('#detail .sample span').textContent =
      'Signing can happen before approval. The clock starts on approval.'
    invalidate()
  }
  action.onclick = () => show(demos[mode][7])
  for (const e of document.querySelectorAll('[data-demo]')) e.onclick = () => show(e.dataset.demo, e)
  function activate(key, el) {
    if (key === 'gate') {
      pins.gate.classList.add('turned')
      turn += Math.PI / 2
      invalidate()
      return
    }
    if (key === 'socket') key = mode === 'wired' ? 'jack' : 'wired'
    else if (key === 'jack' && mode === 'jack') key = 'wired'
    show(key, el)
  }
  let suppressClick = false
  for (const [key, el] of Object.entries(pins)) {
    el.onclick = (e) => {
      if (e.detail && suppressClick && (key === 'gate' || key === 'jack')) {
        suppressClick = false
        return
      }
      activate(key, el)
    }
  }
  function start(e) {
    if (e.button !== 0 || !e.isPrimary) return
    suppressClick = false
    const key = e.currentTarget.dataset.pin
    if (key !== 'jack' && key !== 'gate' && chapter !== 0) return
    if (chapter !== 0 && chapter !== 3) return
    drag = { x: e.clientX, y: e.clientY, turn, pointer: e.pointerId, kind: key || 'gate' }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!drag || drag.pointer !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (Math.hypot(dx, dy) < 4 && !suppressClick) return
    suppressClick = true
    if (drag.kind === 'gate') {
      if (Math.abs(dx) > 6) pins.gate.classList.add('turned')
      turn = drag.turn + (dx * 7) / innerWidth
    } else {
      state.dragging = { x: (e.clientX / innerWidth) * 2 - 1, y: 1 - (e.clientY / innerHeight) * 2 }
      pins.socket.classList.toggle('target', nearSocket(e))
    }
    invalidate()
  }
  function nearSocket(e) {
    return (
      Math.hypot(e.clientX - pins.socket.x, e.clientY - pins.socket.y) < Math.max(37, innerHeight * 0.072)
    )
  }
  function end(e) {
    if (!drag || drag.pointer !== e.pointerId) return
    const cable = drag.kind === 'jack' && suppressClick
    pins.socket.classList.remove('target')
    drag = state.dragging = null
    if (cable && e.type === 'pointerup') {
      const hit = nearSocket(e)
      show(hit ? 'wired' : 'jack', pins.jack)
      if (!hit) announce('Move the plug to the plus sign on Agent.')
    }
    invalidate()
  }
  for (const el of [pins.gate, pins.jack, canvas]) {
    el.addEventListener('pointerdown', start)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', end)
    el.addEventListener('pointercancel', end)
  }
  // The entire floor responds, including the miniature buildings behind the pin.
  function hit(x, y) {
    if (chapter === 1 && !mode) {
      const key = floors.reduce((a, b) => (Math.abs(y - pins[a].y) < Math.abs(y - pins[b].y) ? a : b))
      const size = Math.abs(pins.live.y - pins.sales.y) / 2
      if (Math.abs(y - pins[key].y) < size * 0.67 && Math.abs(x - pins[key].x) < size * 1.25) return key
    }
    for (const k of ['memory', 'bill', 'claim', 'dictate', 'search']) {
      if (
        !pins[k].hidden &&
        Math.hypot(x - pins[k].x, y - pins[k].y) < Math.min(innerWidth * 0.23, innerHeight * 0.19)
      )
        return k
    }
  }
  canvas.addEventListener('pointermove', (e) =>
    canvas.classList.toggle('hovering', !!hit(e.clientX, e.clientY)),
  )
  canvas.onclick = (e) => {
    const k = hit(e.clientX, e.clientY)
    if (k) activate(k, pins[k])
  }
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && mode && !$('#index').open) close()
  })
  return state
}
