import {
  motion as original,
  stops as base,
  releaseStop as pulse,
  sections as originalSections,
  labels as originalLabels,
  names as originalNames,
  clamp,
  ease,
} from '../../motion.js'
export { mix, ease, clamp, random } from '../../motion.js'

export const sections = [...originalSections, 'delhi']
export const labels = [...originalLabels, 'Delhi']
export const names = [...originalNames, 'delhi']
const campusStop = 0.88
export const stops = [...base.map((x) => x * campusStop), 1]
export const releaseStop = pulse * campusStop
export const reading = [...stops.slice(0, 2), releaseStop, ...stops.slice(2)]
export const nearest = (p, points = reading) =>
  points.reduce((best, x) => (Math.abs(p - x) < Math.abs(p - best) ? x : best))
export const chapterOf = (p) => stops.indexOf(nearest(p) === releaseStop ? stops[1] : nearest(p))
export const slug = (p) => (nearest(p) === releaseStop ? 'pulse' : names[chapterOf(p)])
export function fromSlug(name) {
  if (name === 'experience') name = 'uncia'
  if (name === 'work' || name === 'projects') name = 'urjalens'
  return name === 'pulse' ? releaseStop : stops[names.indexOf(name)]
}
export function nextStop(position, forward) {
  const current = nearest(position)
  const tolerance = Math.abs(position - current) < 0.025 ? current : position
  if (forward) return reading.find((p) => p > tolerance) ?? 1
  for (let i = reading.length - 1; i >= 0; i--) if (reading[i] < tolerance) return reading[i]
  return 0
}

// Leave the ten sculptures and the flock on their original score.
export function motion(tour, loop = null) {
  const s = original(clamp(tour / campusStop))
  const home = clamp((tour - campusStop) / (1 - campusStop))
  const delhi = loop === null ? ease(0.78, 0.96, home) : 1 - ease(0, 0.58, loop)
  const intro = loop === null ? s.intro : ease(0.34, 1, loop)
  const education = s.education * (1 - ease(0.025, 0.22, home))
  const opening = s.opening * (1 - ease(0.34, 0.86, home))
  const flightArc = ease(0.02, 0.35, home) * (1 - ease(0.58, 0.95, home))
  return {
    ...s,
    tour,
    home,
    loop: loop ?? 0,
    opening,
    education,
    intro,
    delhi,
    flightArc,
    center: loop === null ? s.center + s.education - education - delhi : 0,
  }
}

// Nearest reading stop only for the gaps between chapters. Keep the
// visitor's exact position throughout the readable parts of the tour.
export function settleTarget(position) {
  const scene = motion(position)
  return sections.some((key) => scene[key] >= 0.22) ? position : nearest(position)
}
