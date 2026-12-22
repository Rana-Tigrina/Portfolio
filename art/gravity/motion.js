export const mix = (a, b, k) => a + (b - a) * k
export const clamp = (x) => Math.min(1, Math.max(0, x))
export function ease(a, b, x) {
  const k = clamp((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}
export function random(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
}
// Keep the original river score in its own coordinates. u is the distance
// through the entire portfolio, p is the distance from the last gate onwards.
const projectStart = 0.55
const projectAt = (p) => mix(projectStart, 1, p)
export const names = ['gate', 'uncia', 'jan-elaaj', 'qapp', 'urjalens', 'claimline']
export const stops = [0, 0.127, 0.343, 0.479, projectAt(0.477), 1]
export const releaseStop = 0.208
export const beats = [
  0,
  0.062,
  stops[1],
  releaseStop,
  0.27,
  stops[2],
  0.412,
  stops[3],
  0.56,
  ...[0.185, 0.302, 0.477, 0.632, 0.795, 1].map(projectAt),
]
export const labels = [
  'India Gate',
  'Opening the arch',
  'Uncia Technologies',
  'Pulse release',
  'Lift-off',
  'Jan Elaaj',
  'Rewinding the conversation',
  'Qapp.ai',
  'Reassembled gate',
  'Suspended sandstone',
  'Copper windings',
  'UrjaLens',
  'Inside the meter',
  'Inverted river',
  'Claimline',
]
export const nearest = (p, points = beats) =>
  points.reduce((best, x) => (Math.abs(p - x) < Math.abs(p - best) ? x : best))
export function motion(u) {
  const p = clamp((u - projectStart) / (1 - projectStart))
  const phase = (a, b) => ease(a, b, u)
  const window = (a, b, c, d) => phase(a, b) * (1 - phase(c, d))
  const intro = 1 - phase(0.009, 0.049)
  const uncia = window(0.082, 0.111, 0.225, 0.253)
  const jan = window(0.294, 0.324, 0.364, 0.394)
  const qapp = window(0.433, 0.461, 0.497, 0.523)
  const opening = phase(0.017, 0.102)
  const lift = phase(0.228, 0.29)
  const rewind = phase(0.366, 0.458)
  const lock = phase(0.499, 0.558)
  const pulse = window(0.036, 0.107, 0.242, 0.307)
  const memory = window(0.243, 0.315, 0.38, 0.436)
  const patch = window(0.376, 0.444, 0.503, 0.565)
  const macro = window(0.142, 0.209, 0.224, 0.264)
  const step = (a, b) => ease(a, b, p)
  const blast = step(0.061, 0.184)
  const reform = step(0.197, 0.418)
  const time = step(0.677, 0.908)
  const side = step(0.693, 0.895)
  const dive = step(0.54, 0.634) * (1 - step(0.638, 0.738))
  const ripple = Math.sin(Math.PI * time)
  const power = step(0.386, 0.433) * (1 - step(0.521, 0.562))
  const clinic = step(0.873, 0.954)
  return {
    u,
    uncia,
    jan,
    qapp,
    opening,
    lift,
    rewind,
    lock,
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
    blast,
    reform,
    time,
    side,
    ripple,
    dive,
    river: step(0.294, 0.42),
    split: step(0.537, 0.63) * (1 - step(0.654, 0.73)),
    flight: step(0.04, 0.194) * (1 - step(0.205, 0.417)),
    center: 1 - (intro + uncia + jan + qapp + power + clinic),
    impact: step(0.075, 0.145) * (1 - step(0.168, 0.32)),
    release: step(0.693, 0.787) * (1 - step(0.8, 0.96)),
  }
}
