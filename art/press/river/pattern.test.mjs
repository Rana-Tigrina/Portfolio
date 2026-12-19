import assert from 'node:assert/strict'
import { test } from 'node:test'
import { projects, jobs } from '../copy.js'
import { slips, electricity, claim, windowStep, crossingFor, pullValue } from './pattern.js'
import { route } from './journey.js'

test('each lit window adds exactly one block of usage to both sides', () => {
  for (let n = 0; n <= 10; n++) {
    const unitCount = n * windowStep
    const total = electricity(unitCount)
    assert.equal(slips(0, unitCount)[0][1], total.extra)
    assert.equal(Number(total.extra.slice(1)), n * 37.5)
  }
  assert.deepEqual(electricity(200), { rate: '₹6', sample: '₹6.75', due: '₹1,200', extra: '₹150' })
  assert.equal(electricity(10).extra, '₹7.50')
})
test('the two boat tags retain the signs of the claim discrepancies', () => {
  assert.deepEqual(claim, { over: '$7', short: '$24.80', net: '$17.80' })
  assert.deepEqual(
    slips(1, 1).map((x) => x[1]),
    ['+$7', '−$24.80'],
  )
  assert.equal(slips(1, 0)[0][1], '−$17.80')
})
test('shelves and buildings refer to their own projects and employers', () => {
  projects.forEach((p, i) => assert.equal(slips(2, i)[0][1], p.name))
  jobs.forEach(([name, , date], i) => assert.deepEqual(slips(5, i)[0], [date, name]))
  assert.equal(slips(2, 0, true)[0][0], 'No match')
  assert.equal(slips(7, 0, false, 3)[0][1], '3 of 5')
})
test('pulling either way respects each demo range and is reversible', () => {
  for (const span of [122, 256]) {
    assert.equal(pullValue(0, 200, span / 10, span), 250)
    assert.equal(pullValue(0, 200, -span, span), 0)
    assert.equal(pullValue(0, 200, span, span), 500)
    for (const i of [1, 3, 4, 6]) {
      assert.equal(pullValue(i, 0, span / 4, span), 1)
      assert.equal(pullValue(i, 1, -span / 4, span), 0)
      assert.equal(pullValue(i, 0, 0, span), 0)
    }
    assert.equal(pullValue(2, 0, span, span), 4)
    assert.equal(pullValue(5, 2, -span / 2, span), 1)
  }
})
test('the reverse side names the destination and survives turning back midway', () => {
  const stops = Array.from({ length: 8 }, (_, i) => 1000 + i * 800)
  for (let i = 0; i < 7; i++) {
    for (const dir of [-1, 1]) {
      const from = dir === 1 ? i : i + 1
      let previous
      for (const u of [0, 0.32, 0.49, 0.54, 0.44, 0.62, 0.74]) {
        const state = route(stops[from] + dir * u * 800, stops)
        const { departure, destination } = crossingFor(state, previous)
        previous = departure
        if (u > 0) assert.equal(destination, from + dir)
      }
    }
  }
})
