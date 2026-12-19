import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { timeline, assemblyProgress, takeUpAt, approachBuild } from './transfer.js'
import { hourAt, hours } from './garden.js'
import { layer, part, rigParts } from './assembly.js'

test('all eight arrivals can be traversed in either direction without skipping an assembly', () => {
  for (const width of [390, 1280]) {
    globalThis.innerWidth = width
    globalThis.innerHeight = 800
    globalThis.document = { documentElement: { scrollHeight: 8 * 1650 + 800 } }
    const stations = Array.from({ length: 9 }, (_, i) => ({
      startPin: i * 1650 - 600,
      stop: i * 1650,
      gap: { getBoundingClientRect: () => ({ top: i * 1650 - 800 - scrollY, height: 200 }) },
    }))
    const positions = stations.map(() => ({ width: width * 0.47, top: 0, left: 0 }))
    const frames = []
    for (let y = 0; y <= 8 * 1650; y += 5) {
      globalThis.scrollY = y
      const state = timeline(stations, positions, false)
      const progress = state.index + state.progress
      assert.ok(progress >= (frames.at(-1) ?? 0) && progress <= 8)
      assert.equal(timeline(stations, positions, true).progress, 1)
      frames.push(progress)
    }
    for (let i = 0; i < 8; i++) {
      assert.ok(frames.some((v) => v > i && v < i + 1 && Math.abs(assemblyProgress(v - i) - 0.44) < 0.01))
    }
    for (let j = frames.length - 1; j >= 0; j--) {
      globalThis.scrollY = j * 5
      const state = timeline(stations, positions, false)
      assert.equal(state.index + state.progress, frames[j])
    }
  }
})
test('housing layers stay parallel and nested controls return to the same pose after rewind', () => {
  globalThis.innerWidth = 1280
  const scene = new T.Scene(),
    root = new T.Group(),
    carrier = new T.Group()
  scene.add(root)
  root.add(carrier)
  root.rotation.set(0.3, -0.8, 0.04)
  carrier.rotation.z = 0.35
  const plates = [-1, 1].map((z, i) => {
    const plate = layer(new T.Group(), i * 0.13, z)
    root.add(plate)
    return plate
  })
  const knob = part(new T.Group(), 0.84, 1, 1, 1)
  carrier.add(knob)
  knob.position.set(0.3, 0.6, 0.7)
  knob.rotation.z = 1.5
  const pose = (object) => [
    ...object.position.toArray(),
    ...object.quaternion.toArray(),
    ...object.scale.toArray(),
  ]
  const original = pose(knob)
  const counter = {}
  const rig = rigParts(root, 4, counter)
  let parked
  for (const u of [0.44, 0.59, 0.99, 1, 0.65, 0.44, 0.15, 1]) {
    rig.reset()
    assert.deepEqual(pose(knob), original)
    rig.apply(u, 2)
    if (u === 0.44) {
      assert.ok(plates[0].quaternion.equals(plates[1].quaternion))
      assert.ok(plates[0].position.distanceTo(plates[1].position) > 1.99)
      if (parked) assert.deepEqual(pose(knob), parked)
      parked = pose(knob)
    }
    if (u === 0.99) assert.match(counter.textContent, /03 OF 3/)
    if (u === 1) assert.deepEqual(pose(knob), original)
  }
})

test('the flight lands before the first paper feed, including on rewind', () => {
  globalThis.innerHeight = 800
  globalThis.innerWidth = 1280
  globalThis.document = { documentElement: { scrollHeight: 5700 } }
  const stations = [
    { section: { offsetTop: 2880 } },
    {
      startPin: 4000,
      stop: 4650,
      gap: { getBoundingClientRect: () => ({ top: 3680 - scrollY, height: 280 }) },
    },
  ]
  for (const [y, f] of [
    [0, 0],
    [1440, 0.5],
    [2880, 1],
    [3200, 1],
    [1440, 0.5],
    [0, 0],
  ]) {
    globalThis.scrollY = y
    const frame = timeline(stations, [], false)
    assert.equal(frame.flight, f)
    assert.equal(frame.progress === 0, y <= 2880)
    assert.equal(timeline(stations, [], true).flight, Number(y >= 2880))
  }
})

test('the roller cannot retract with paper or a shadow still visible', () => {
  for (let i = 695; i <= 850; i++) {
    const { pull, mouth, visible, shade } = takeUpAt(i / 1000)
    if (visible) assert.equal(mouth, 1)
    if (mouth < 1) {
      assert.equal(pull, 1)
      assert.equal(visible, false)
      assert.equal(shade, 0)
    }
  }
  assert.equal(takeUpAt(0.85).mouth, 0)
})

test('the Delhi clock follows the same continuous path on rewind', () => {
  let time = hourAt(0, 0, 0)
  assert.equal(time, 6.15)
  for (let i = 0; i < 8; i++) {
    assert.equal(hourAt(1, i, 0), hours[i])
    if (i) assert.equal(hourAt(1, i - 1, 1), hourAt(1, i, 0))
    for (let k = 0; k <= 100; k++) {
      const value = hourAt(1, i, k / 100)
      assert.ok(value >= time && (k === 0 || value - time < 0.04))
      time = value
    }
    for (let k = 100; k >= 0; k--) {
      const value = hourAt(1, i, k / 100)
      assert.ok(value <= time)
      time = value
    }
  }
  assert.equal(hourAt(0.9999, 0, 0).toFixed(4), hours[0].toFixed(4))
  assert.equal(hourAt(1, 7, 1), 21)
})

test('a fast wheel impulse settles without overshoot and respects anchor jumps', () => {
  const dt = 1 / 60
  for (let i = 0; i < 8; i++) {
    let current = i + 0.744
    for (const target of [i + 0.9, i + 0.81, i + 1]) {
      for (let j = 0; j < 60; j++) {
        const next = approachBuild(current, target, dt)
        assert.ok(Math.abs(next - current) <= 0.52 * dt + 1e-9)
        assert.ok(Math.abs(target - next) <= Math.abs(target - current))
        current = next
      }
      assert.equal(current, target)
    }
  }
  assert.equal(approachBuild(undefined, 5, dt), 5)
  assert.equal(approachBuild(0.933, 6, dt), 6)
  assert.equal(approachBuild(4.43, 4.34, dt), 4.34)
})
