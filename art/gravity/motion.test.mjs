import assert from 'node:assert/strict'
import test from 'node:test'
import { motion, stops, beats, names, nearest, releaseStop, labels } from './motion.js'

const sections = ['intro', 'uncia', 'jan', 'qapp', 'power', 'clinic']
test('every navigation target settles on the corresponding chapter', () => {
  assert.equal(labels.length, beats.length)
  assert.equal(names.length, stops.length)
  for (const points of [beats, stops]) {
    assert.deepEqual([...new Set(points)].sort((a, b) => a - b), points)
  }
  stops.forEach((u, i) => {
    assert.equal(motion(u)[sections[i]], 1)
    assert.equal(nearest(u), u)
  })
  assert.equal(motion(stops[1]).brief, 0)
  assert.equal(motion(releaseStop).brief, 1)
  assert.equal(motion(releaseStop).uncia, 1)
  assert.equal(motion(stops[4]).river, 1)
  assert.equal(motion(stops[4]).time, 0)
  assert.equal(motion(1).time, 1)
})

test('scrubbing in either direction is continuous and keeps one role in focus', () => {
  const count = 10000
  const frames = Array.from({ length: count + 1 }, (_, i) => motion(i / count))
  const reading = Object.fromEntries(sections.map(key => [key, 0]))
  for (let i = count; i >= 0; i--) {
    const s = motion(i / count)
    assert.deepEqual(s, frames[i])
    for (const [key, value] of Object.entries(s)) {
      assert.ok(value >= 0 && value <= 1, key + ' range at ' + i)
      if (i < count) assert.ok(Math.abs(value - frames[i + 1][key]) < 0.04, key + ' jump at ' + i)
    }
    assert.ok(sections.filter(key => s[key] > 0.01).length <= 1)
    for (const key of sections) if (s[key] > 0.95) reading[key]++
  }
  assert.ok(reading.uncia > 2 * Math.max(reading.jan, reading.qapp))
})
