import { jobs, projects } from '../copy.js'
import { clamp } from './journey.js'

// The paper, the answer in the margin and the lights use the same inputs.
// Keep sample money in minor units so that opposite signs survive netting.
export const windowStep = 50
export function electricity(units) {
  const rupees = (paise) =>
    '₹' +
    (paise / 100).toLocaleString('en-IN', {
      minimumFractionDigits: paise % 100 ? 2 : 0,
      maximumFractionDigits: 2,
    })
  return { rate: rupees(600), sample: rupees(675), due: rupees(units * 600), extra: rupees(units * 75) }
}
const lines = [700, -2480]
function dollars(cents) {
  return '$' + (Math.abs(cents) / 100).toFixed(2).replace(/\.00$/, '')
}
export const claim = {
  over: dollars(lines[0]),
  short: dollars(lines[1]),
  net: dollars(lines[0] + lines[1]),
}
export const counts = [11, 2, projects.length, 2, 2, jobs.length, 2, 1]

export function slips(i, n, miss = false, count = 0) {
  switch (i) {
    case 0:
      return [[n ? 'Billed extra' : 'No usage', electricity(n).extra]]
    case 1:
      return n
        ? [
            ['Overpaid', '+' + claim.over],
            ['Underpaid', '−' + claim.short],
          ]
        : [['Net shortfall', '−' + claim.net]]
    case 2:
      return miss ? [['No match', 'Try “tariff”']] : [['Source 0' + (n + 1), projects[n].name]]
    case 3:
      return n ? [['Draft · onset', 'Monday']] : [['Transcript', '“since Monday”']]
    case 4:
      return n ? [['Water outage', 'Outage log']] : [['Streetlight', 'Repair orders']]
    case 5:
      return [[jobs[n][2], jobs[n][0]]]
    case 6:
      return n ? [['Teletherapy', 'Eye gaze']] : [['AI in education', '25 studies']]
    case 7:
      return [['Projects tried', count + ' of ' + projects.length]]
  }
}

// The tag moves with the hand, so distance is measured from the initial
// pointer position. A small pull toggles a pair. A longer one scrubs a set.
export function pullValue(i, start, dx, span) {
  const count = counts[i]
  if (count === 1) return start
  if (count === 2) return Math.abs(dx) >= span * 0.13 ? 1 - start : start
  const unit = i === 0 ? windowStep : 1
  const step = Math.round((dx / span) * (count - 1))
  return Math.round(clamp((start / unit + step) / (count - 1)) * (count - 1) * unit)
}

// Keep the destination on the back of the paper until it has turned
// face up at a landing. A change of direction mid-crossing rewinds it.
export function crossingFor({ index, journey }, previous) {
  const i = Math.round(journey)
  const departure = Math.abs(i - journey) < 0.06 ? i : previous
  return { departure, destination: departure === index + 1 ? index : index + 1 }
}
