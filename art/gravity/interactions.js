import * as T from 'three'
import { mix, stops } from './motion.js'

const floors = ['sales', 'pulse', 'live']
const demos = {
  sales: [
    1,
    '01 / 03 · Sales',
    'The agreement',
    'I built the document reader in Pulse to pull out scope, price and timing. Each field keeps its source so sales can check the original wording.',
    'Sample agreement · page 4',
    '“Delivery within six weeks of approval.”',
    'Review in Pulse',
    'pulse',
  ],
  pulse: [
    1,
    '02 / 03 · Pulse AI',
    'Human review',
    'I built a review step so sales can check an AI extraction against its source. When should the six-week clock start?',
    'Sample agreement · page 4',
    '“Delivery within six weeks of approval.”',
    'On approval',
    'live',
  ],
  live: [
    1,
    '03 / 03 · Delivery',
    'Handoff ready',
    'I connect the verified details to onboarding. Delivery can trace the timeline back to the agreement. Open questions stay with sales for follow-up.',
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
    'UrjaLens · Sample bill',
    'Check the rate',
    'I keep the arithmetic in Python. An AI model can explain the tariff, while the same inputs always produce the same charge.',
    'Fictional example · energy charge',
    '100 units  ×  ₹6 per unit  /  Billed ₹660',
    'Recalculate',
    'audit',
  ],
  audit: [
    4,
    'UrjaLens · Sample result',
    'A mismatch',
    'The billed line is ₹60 above the calculation. UrjaLens pairs each finding with the rule used to calculate it so the reviewer can check the source.',
    'Sample rule · ₹6 per unit',
    '100 × ₹6 = ₹600  /  Billed ₹660  /  Flag ₹60',
    'Try again',
    'bill',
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
    'The agents compare the draft with the agreement. This one goes back to a reviewer who can check the missing evidence before submission.',
    'Flag · sample clause 3',
    'Authorization reference missing. Request the supporting document.',
    'Try again',
    'claim',
  ],
}

export function interactions({ jump, launch, stop, announce, invalidate, reduced }) {
  const $ = (s) => document.querySelector(s)
  const panel = $('#detail'),
    action = $('#action'),
    leave = $('#leave'),
    source = $('#source')
  const signing = $('#signing')
  const canvas = $('#view'),
    spots = $('#spots')
  const pins = Object.fromEntries([...spots.children].map((el) => [el.dataset.pin, el]))
  const outcomes = ['recall', 'audit', 'check', 'wired']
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
      const current = [s.intro, s.uncia, s.jan, s.qapp, s.power, s.clinic].findIndex((f) => f > 0.85)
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
    const show = [['gate'], floors, ['memory'], ['jack', 'socket'], ['bill'], ['claim']][chapter] || []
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
    leave.lastElementChild.textContent = [
      '',
      'All of Uncia',
      'Jan Elaaj',
      'Qapp.ai',
      'UrjaLens',
      'Claimline',
    ][id]
    $('#detail .micro').textContent = caption
    $('#detail h2').textContent = title
    $('#detail p').textContent = body
    $('#detail strong').textContent = tag
    $('#detail .sample span').textContent = example
    signing.hidden = name !== 'pulse'
    state.blocked = false
    action.textContent = cta + '  ' + (name === 'wired' ? '↶' : '→')
    source.hidden = id < 4
    if (id >= 4) source.href = $(id === 4 ? '#power a' : '#clinic a').href
    document.body.classList.add('inspecting')
    panel.classList.toggle('dark', id === 3 || id === 5)
    panel.hidden = false
    syncPins()
    ;(name === 'pulse' ? signing : action).focus({ preventScroll: true })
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
    if (drag.kind === 'gate') turn = drag.turn + (dx * 7) / innerWidth
    else {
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
    for (const k of ['memory', 'bill', 'claim']) {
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
