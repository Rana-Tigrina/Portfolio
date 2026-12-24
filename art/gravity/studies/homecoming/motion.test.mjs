import assert from 'node:assert/strict'
import test from 'node:test'
import { sections, motion, stops, reading as beats, names, nearest, releaseStop, labels } from './motion.js'

test('every navigation target settles on the corresponding chapter', () => {
  assert.equal(labels.length, stops.length)
  assert.equal(names.length, stops.length)
  for (const points of [beats, stops]) {
    assert.deepEqual(
      [...new Set(points)].sort((a, b) => a - b),
      points,
    )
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
  const count = Math.ceil(10000 / stops[9])
  const frames = Array.from({ length: count + 1 }, (_, i) => motion(i / count))
  const reading = Object.fromEntries(sections.map((key) => [key, 0]))
  for (let i = count; i >= 0; i--) {
    const s = motion(i / count)
    assert.deepEqual(s, frames[i])
    for (const [key, value] of Object.entries(s)) {
      assert.ok(value >= 0 && value <= 1, key + ' range at ' + i)
      if (i < count) assert.ok(Math.abs(value - frames[i + 1][key]) < 0.04, key + ' jump at ' + i)
    }
    assert.ok(sections.filter((key) => s[key] > 0.01).length <= 1)
    for (const key of sections) if (s[key] > 0.95) reading[key]++
  }
  assert.ok(reading.uncia > 2 * Math.max(reading.jan, reading.qapp))
})

import { settleTarget, fromSlug, slug, chapterOf, nextStop } from './motion.js'
test('reading targets round trip through URLs and keyboard navigation', () => {
  assert.equal(fromSlug('unknown'), undefined)
  assert.equal(slug(releaseStop), 'pulse')
  for (const [i, p] of beats.entries()) {
    assert.equal(fromSlug(slug(p)), p)
    assert.equal(nextStop(p, true), beats[i + 1] ?? 1)
    assert.equal(nextStop(p, false), beats[i - 1] ?? 0)
    assert.equal(motion(p)[sections[chapterOf(p)]], 1)
  }
  for (let n = 0; n <= 1000; n++) {
    const p = n / 1000
    assert.ok(nextStop(p, true) >= p)
    assert.ok(nextStop(p, false) <= p)
  }
})
test('Qapp feeds the meter without a second gate, with room to read at each end', () => {
  assert.equal(motion(0.55 * stops[5]).qapp, 1)
  assert.ok(motion(0.639 * stops[5]).flight > 0.99)
  assert.equal(motion(0.72 * stops[5]).power, 1)
  for (let i = 330; i < 880; i++) assert.equal(motion(i / 1000).opening, 1)
  assert.ok(motion(0.82 * stops[5]).split > 0.99)
  assert.ok(motion(0.88 * stops[5]).time > 0.25)
})

test('bookmarks to the previous homepage open the first role or project', () => {
  assert.equal(slug(fromSlug('experience')), 'uncia')
  assert.equal(slug(fromSlug('work')), 'urjalens')
  assert.equal(slug(fromSlug('projects')), 'urjalens')
})

test('scrolling stops on readable text without snapping away from a readable section', () => {
  for (let n = 0; n <= 1000; n++) {
    const at = n / 1000
    const scene = motion(at)
    const target = settleTarget(at)
    const settled = motion(target)
    assert.ok(sections.some((id) => settled[id] >= 0.22))
    if (sections.some((id) => scene[id] >= 0.22)) assert.equal(target, at)
  }
  assert.equal(settleTarget(0.65 * stops[9]), stops[6])
})

import { motion as original } from '../../motion.js'
test('the entire original score survives at the same physical scroll spacing', () => {
  for (let i = 0; i <= 4000; i++) {
    const progress = i / 4000
    const frame = motion(progress * stops[9])
    for (const [key, value] of Object.entries(original(progress))) {
      assert.ok(Math.abs(frame[key] - value) < 1e-10, key + ' at ' + progress)
    }
  }
})
test('the campus gives way to one complete, reversible return to India Gate', () => {
  const start = stops[9]
  for (let i = 0; i <= 1000; i++) {
    const at = start + ((1 - start) * i) / 1000
    const frame = motion(at)
    assert.equal(frame.progress, 1)
    if (i > 0) assert.ok(frame.opening <= motion(start + ((1 - start) * (i - 1)) / 1000).opening)
  }
  assert.equal(motion(start).opening, 1)
  assert.equal(motion(1).opening, 0)
  assert.equal(motion(1).delhi, 1)
  assert.equal(motion(1).flightArc, 0)
  assert.equal(nextStop(1, false), start)
})

test('the loop hands off the copy while keeping India Gate assembled', () => {
  const closing = motion(1, 0)
  const opening = motion(1, 1)
  assert.deepEqual(closing, motion(1))
  assert.equal(opening.intro, motion(0).intro)
  assert.equal(opening.delhi, motion(0).delhi)
  assert.equal(opening.loop, 1)
  const midpoint = motion(1, 0.45)
  assert.ok(midpoint.intro > 0 && midpoint.intro < 1)
  assert.ok(midpoint.delhi > 0 && midpoint.delhi < 1)
  for (const frame of [closing, midpoint, opening]) {
    assert.equal(frame.opening, 0)
    assert.equal(frame.flightArc, 0)
    assert.equal(frame.center, 0)
  }
})
