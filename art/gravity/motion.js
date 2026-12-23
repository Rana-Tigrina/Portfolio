export const mix = (a, b, k) => a + (b - a) * k
export const clamp = (x) => Math.min(1, Math.max(0, x))
export function ease(a, b, x) {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
export const names = [
  'gate',
  'uncia',
  'jan-elaaj',
  'qapp',
  'urjalens',
  'claimline',
  'soap',
  'assistant',
  'research',
  'education',
]
export const labels = [
  'India Gate',
  'Uncia',
  'Jan Elaaj',
  'Qapp.ai',
  'UrjaLens',
  'Claimline',
  'AI Scribe',
  'Assistant',
  'Research',
  'IIT Madras',
]
export const sections = [
  'intro',
  'uncia',
  'jan',
  'qapp',
  'power',
  'clinic',
  'soap',
  'assistant',
  'research',
  'education',
]
export const stops = [0, 0.09, 0.24, 0.33, 0.432, 0.6, 0.7, 0.8, 0.9, 1]
export const releaseStop = 0.138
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
// Decouple the scroll distance from the local clocks used by the sculptures.
// Long holds at reading positions, short connecting flights in either direction.
const keys = [
  [0, 0],
  [0.036, 0.009],
  [0.105, 0.111],
  [0.15, 0.127],
  [0.185, 0.151],
  [0.23, 0.208],
  [0.277, 0.225],
  [0.36, 0.324],
  [0.4, 0.343],
  [0.44, 0.364],
  [0.515, 0.461],
  [0.55, 0.479],
  [0.593, 0.497],
  [0.65, 0.55],
  [0.68, 0.55 + 0.433 * 0.45],
  [0.72, 0.55 + 0.477 * 0.45],
  [0.774, 0.55 + 0.521 * 0.45],
  [0.82, 0.55 + 0.634 * 0.45],
  [0.9, 0.55 + 0.853 * 0.45],
  [0.94, 0.55 + 0.954 * 0.45],
  [1, 1],
]
function score(position) {
  const i = Math.max(
    1,
    keys.findIndex(([at]) => at >= position),
  )
  const [a, x] = keys[i - 1],
    [b, y] = keys[i]
  return mix(x, y, clamp((position - a) / (b - a)))
}
export function motion(progress) {
  // Keep the original six sculptures on their own clock.
  const position = clamp(progress / stops[5])
  const u = score(position)
  // Follow the agent jack straight through to the meter's copper coils.
  const p =
    position < 0.65
      ? 0.23 * ease(0.6, 0.65, position)
      : position < 0.68
        ? mix(0.23, 0.433, (position - 0.65) / 0.03)
        : clamp((u - 0.55) / 0.45)
  const phase = (a, b) => ease(a, b, u)
  const window = (a, b, c, d) => phase(a, b) * (1 - phase(c, d))
  const intro = 1 - phase(0.009, 0.049)
  const uncia = window(0.082, 0.111, 0.225, 0.253)
  const jan = window(0.294, 0.324, 0.364, 0.394)
  const qapp = window(0.433, 0.461, 0.497, 0.523)
  const opening = phase(0.017, 0.102)
  const lift = phase(0.228, 0.29)
  const rewind = phase(0.366, 0.458)
  const pulse = window(0.036, 0.107, 0.242, 0.307)
  const memory = window(0.243, 0.315, 0.38, 0.436)
  const patch = window(0.376, 0.444, 0.503, 0.562)
  const macro = window(0.142, 0.209, 0.224, 0.264)
  const step = (a, b) => ease(a, b, p)
  const time = step(0.677, 0.908)
  const side = step(0.693, 0.895)
  const dive = step(0.54, 0.634) * (1 - step(0.638, 0.738))
  const ripple = Math.sin(Math.PI * time)
  const power = step(0.386, 0.433) * (1 - step(0.521, 0.562))
  const fade = (a, b) => ease(a, b, progress)
  const clinic = step(0.873, 0.954) * (1 - fade(0.62, 0.645))
  const soap = fade(0.656, 0.677) * (1 - fade(0.723, 0.744))
  const assistant = fade(0.756, 0.777) * (1 - fade(0.823, 0.844))
  const research = fade(0.856, 0.877) * (1 - fade(0.923, 0.944))
  const education = fade(0.956, 0.977)
  return {
    progress,
    departure: fade(0.62, 0.676),
    dawn: fade(0.824, 0.874),
    campus: fade(0.924, 0.98),
    soap,
    assistant,
    research,
    education,
    position,
    u,
    uncia,
    jan,
    qapp,
    opening,
    lift,
    rewind,
    pulse,
    memory,
    patch,
    macro,
    surge:
      window(0.021, 0.057, 0.058, 0.103) * 0.59 +
      window(0.222, 0.266, 0.269, 0.309) * 0.62 +
      window(0.368, 0.407, 0.41, 0.454),
    brief: phase(0.151, 0.185),
    p,
    intro,
    power,
    clinic,
    time,
    side,
    ripple,
    dive,
    river: step(0.294, 0.42),
    split: step(0.537, 0.63) * (1 - step(0.654, 0.73)),
    flight: ease(0.594, 0.638, position) * (1 - step(0.273, 0.41)),
    center: 1 - (intro + uncia + jan + qapp + power + clinic + soap + assistant + research + education),
    release: step(0.693, 0.787) * (1 - step(0.8, 0.96)),
  }
}

// Nearest reading stop only for the gaps between chapters. Keep the
// visitor's exact position throughout the readable parts of the tour.
export function settleTarget(position) {
  const scene = motion(position)
  return sections.some((key) => scene[key] >= 0.22) ? position : nearest(position)
}
