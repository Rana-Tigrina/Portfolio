import { clamp, lerp, smooth } from '../transfer.js'
export { clamp, lerp, smooth }

// Use actual section positions. The camera stays moored while a visitor reads
// extra lines of text or opens the keyboard on a phone.
export const times = [8.2, 10.15, 12.45, 14.7, 16.95, 17.74, 18.97, 20.6]
export function route(y, stops, reduced = false, height = Infinity) {
  const flight = y < stops[0] ? (reduced ? 0 : clamp(y / stops[0])) : 1
  let i = 0
  while (i < stops.length - 2 && y >= stops[i + 1]) i++
  const span = Math.min(height, stops[i + 1] - stops[i])
  const v = clamp(1 - (stops[i + 1] - y) / (span || 1))
  const progress = reduced ? Math.round(v) : smooth(0.135, 0.865, v)
  const journey = i + progress
  const hour =
    flight < 1 ? lerp(6.1, times[0], smooth(0.05, 1, flight)) : lerp(times[i], times[i + 1], smooth(0, 1, v))
  return { flight, journey, hour, index: i, progress }
}

const palette = [
  [6, '#fff6e7'],
  [8, '#fff1da'],
  [11, '#fff9ec'],
  [13, '#f6f6e7'],
  [15, '#fff0dc'],
  [16.88, '#ffdfbe'],
  [17.21, '#ffccab'],
  [17.43, '#dca192'],
  [17.57, '#835465'],
  [17.77, '#553d57'],
  [18.72, '#282642'],
  [21, '#12192e'],
]
export function swatch(hour) {
  let i = 1
  while (i < palette.length - 1 && hour > palette[i][0]) i++
  const [a, start] = palette[i - 1],
    [b, end] = palette[i]
  return [1, 3, 5].map((k) =>
    Math.round(
      lerp(
        parseInt(start.slice(k, k + 2), 16),
        parseInt(end.slice(k, k + 2), 16),
        clamp((hour - a) / (b - a)),
      ),
    ),
  )
}

// Ease isolated wheel ticks. Page jumps, history restoration and reduced
// motion go straight to the requested position.
export function cameraPosition(from, to, dt, height, instant = false) {
  const distance = Math.abs(to - from)
  if (instant || !Number.isFinite(from) || distance < 0.35 || distance >= height * 0.74) return to
  return lerp(from, to, 1 - Math.exp(-dt * 17.8))
}
