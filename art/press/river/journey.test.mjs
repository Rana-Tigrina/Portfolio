import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cameraPosition, route, swatch, times } from './journey.js'

// Includes extra reading space at the second and sixth stops.
const stops = [2700, 3500, 4620, 5420, 6220, 7020, 8100, 8900]
const at = (y, reduce = false) => route(y, stops, reduce, 800)

test('the flight reaches the first mooring and every anchor has a unique view and hour', () => {
  assert.equal(at(-15).flight, 0)
  assert.equal(at(1350).flight, 0.5)
  for (const [i, top] of stops.entries()) {
    const state = at(top)
    assert.equal(state.flight, 1)
    assert.equal(state.journey, i)
    assert.equal(state.hour, times[i])
  }
  assert.equal(at(9600).journey, stops.length - 1)
})

test('scrolling back follows the same route and light through all seven crossings', () => {
  const forward = []
  for (let y = 0; y <= 9600; y += 4) {
    const state = at(y)
    const previous = forward.at(-1)
    if (previous) {
      assert.ok(state.journey >= previous.journey && state.journey - previous.journey < 0.012)
      assert.ok(state.hour >= previous.hour && state.hour - previous.hour < 0.02)
    }
    forward.push(state)
  }
  for (let y = 9600; y >= 0; y -= 4) assert.deepEqual(at(y), forward.pop())
})

test('a long article can scroll before the waterway moves', () => {
  assert.deepEqual(at(3500), at(3820))
  assert.equal(at(4220).journey, 1.5)
  assert.equal(at(7700).journey, 5.5)
})

test('reduced motion skips the flight and selects a stationary view for every landing', () => {
  assert.equal(at(2500, true).flight, 0)
  assert.equal(at(stops[0], true).flight, 1)
  for (const [i, top] of stops.entries()) assert.equal(at(top, true).journey, i)
  for (let y = 0; y < 9500; y += 9) assert.ok(Number.isInteger(at(y, true).journey))
})

test('the page colour interpolates through sunset and clamps at dawn and night', () => {
  assert.deepEqual(swatch(5), [255, 246, 231])
  assert.deepEqual(swatch(22), [18, 25, 46])
  let previous = swatch(6)
  for (let minute = 361; minute <= 1260; minute++) {
    const rgb = swatch(minute / 60)
    rgb.forEach((n, i) => assert.ok(Math.abs(n - previous[i]) <= 12))
    previous = rgb
  }
})

test('the camera eases wheel steps in both directions without delaying large jumps', () => {
  assert.equal(cameraPosition(undefined, 200, 0.016, 800), 200)
  assert.equal(cameraPosition(0, 800, 0.016, 800), 800)
  assert.equal(cameraPosition(800, 700, 0.016, 800, true), 700)
  for (const fps of [30, 60, 120]) {
    for (const target of [640, 960]) {
      let y = 800
      for (let j = 0; j < fps / 2; j++) {
        const next = cameraPosition(y, target, 1 / fps, 800)
        assert.ok(Math.abs(next - target) <= Math.abs(y - target))
        if (j === 0) assert.notEqual(next, target)
        y = next
      }
      assert.equal(y, target)
    }
  }
})
