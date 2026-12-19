import { clamp, lerp, smooth } from './transfer.js'

// The clock belongs to the story. Native scroll drives it until a visitor
// chooses a different light. Nothing here reads the visitor's local time.
export const hours = [7.65, 9, 10.8, 12.6, 14.8, 16.75, 18.35, 19.3, 21]
const palette = [
  [6, '#fff5e6', '#f5b68e', '#ffd89a', '#fff5cd'],
  [8, '#fff7ec', '#f5c7a6', '#ffddaf', '#ffbd63'],
  [10, '#fbf6ed', '#bbd8dc', '#ffe3bb', '#ffbe5c'],
  [12.5, '#f5f6ed', '#93cbd7', '#f7edcd', '#fff1a6'],
  [14.5, '#faf4ea', '#bbcccd', '#ffceab', '#ffe1a5'],
  [16.75, '#f9e1cf', '#ed9586', '#ffc078', '#fff2ad'],
  [17.27, '#ecc1ba', '#bb7895', '#ffa16f', '#fff2bb'],
  [18.38, '#524057', '#614d78', '#f89775', '#ffdc95'],
  [19.35, '#28253f', '#292443', '#a26b87', '#ffefbf'],
  [21, '#151426', '#121637', '#77526e', '#fff4bf'],
]
function mix(a, b, f) {
  const rgb = [1, 3, 5].map((i) =>
    Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), f)),
  )
  return 'rgb(' + rgb.join(',') + ')'
}

export function hourAt(flight, index, progress) {
  if (flight < 1) return lerp(6.15, hours[0], smooth(0, 1, flight))
  return lerp(hours[index], hours[index + 1], smooth(0, 0.997, progress))
}

export function lightDial(invalidate) {
  const panel = document.querySelector('#light')
  const buttons = [...document.querySelectorAll('.timepiece')]
  const input = panel.querySelector('input'),
    auto = panel.querySelector('button')
  const root = document.documentElement
  let override = null,
    last = -1,
    trigger,
    lastLabel = -1
  function close() {
    if (panel.hidden) return
    panel.hidden = true
    buttons.forEach((b) => b.setAttribute('aria-expanded', 'false'))
  }
  for (const b of buttons)
    b.onclick = () => {
      if (!panel.hidden) return close()
      trigger = b
      invalidate()
      panel.hidden = false
      panel.classList.toggle('at-home', b.id === 'morning')
      input.focus({ preventScroll: true })
      b.setAttribute('aria-expanded', 'true')
    }
  input.oninput = () => {
    override = +input.value / 60
    manualChange = true
    invalidate()
  }
  auto.onclick = () => {
    override = null
    manualChange = true
    invalidate()
    close()
    trigger.focus({ preventScroll: true })
  }
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#light,.timepiece')) close()
  })
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      close()
      trigger.focus({ preventScroll: true })
    }
  })
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('#light,.timepiece')) close()
  })
  const fixed = buttons.find((b) => b.id === 'daytime')
  let display,
    manualChange = false
  return function update(transfer, endpoints, dt, hideControls) {
    const { flight, index, reduce } = transfer
    let progress = transfer.progress
    if (reduce) {
      const a = endpoints[index],
        b = endpoints[index + 1]
      progress = clamp((scrollY - a) / (b - a || 1))
    }
    const target = override ?? hourAt(flight, index, progress)
    if (!manualChange || reduce || display === undefined || Math.abs(target - display) < 0.01) {
      display = target
      manualChange = false
    } else display = lerp(display, target, 1 - Math.exp(-dt * 9))
    const hour = display
    if (!panel.hidden) {
      const label = override === null ? 'Following scroll ✓' : 'Follow scroll ↗'
      if (auto.textContent !== label) auto.textContent = label
    }
    if (fixed.hidden !== hideControls) fixed.hidden = hideControls
    if (!panel.hidden && (trigger === fixed ? hideControls : flight > 0.07)) close()
    const minutes = Math.round(hour * 60)
    transfer.hour = hour
    transfer.evening = smooth(16.5, 19.6, hour)
    transfer.returning = flight >= 1 && index >= 6 ? smooth(7.075, 7.98, index + progress) : 0
    const selected = Math.round(target * 60)
    if (lastLabel !== selected) {
      lastLabel = selected
      const clock =
        String(Math.floor(selected / 60)).padStart(2, '0') + ':' + String(selected % 60).padStart(2, '0')
      buttons.forEach((b) => {
        b.querySelector('time').textContent = clock
        b.setAttribute('aria-label', 'Change the light over Delhi, ' + clock)
      })
      if (override === null) input.value = selected
      input.setAttribute('aria-valuetext', clock)
      panel.querySelector('time').textContent = clock
    }
    if (last === minutes) return
    last = minutes
    let i = 1
    while (i < palette.length - 1 && hour > palette[i][0]) i++
    const a = palette[i - 1],
      b = palette[i],
      f = clamp((hour - a[0]) / (b[0] - a[0]))
    ;['--paper', '--sky', '--horizon', '--sun'].forEach((name, j) =>
      root.style.setProperty(name, mix(a[j + 1], b[j + 1], f)),
    )
    const solar = clamp((hour - 6) / 12)
    root.style.setProperty('--light-x', 18 + 64 * solar - 17 * transfer.evening + '%')
    root.style.setProperty('--light-y', 35 - 21 * Math.sin(solar * Math.PI) - 15 * transfer.evening + '%')
    root.style.setProperty('--twilight', transfer.evening)
    document.body.classList.toggle('night', hour >= 17.98)
    document.body.classList.toggle('sunset', hour > 17.46 && hour < 18.32)
  }
}

const repeat = (n, fn) => Array.from({ length: n }, (_, j) => fn(j)).join('')
// Cusped arches, sandstone pavilions and cypresses are cut from separate
// planes. A short hinge movement opens the garden behind each instrument.
const arch =
  'M60 521V264Q39 188 108 181Q92 125 155 117Q159 60 224 67Q250 28 300 9Q350 28 376 67Q441 60 445 117Q508 125 492 181Q561 188 540 264V521Z'
function pavilion(x, y, scale) {
  return `<g transform="translate(${x},${y}) scale(${scale})">
    <path fill="currentColor" d="M-81 105V-1H81V105M-100 111H100V123H-100Z M-88 -5H88V-13H-88Z"/>
    <path fill="currentColor" d="M-46 -20C-77 -60 -25 -73 0 -94C25 -73 77 -60 46 -20Z"/>
    <path d="M0 -91V-115M-52 -17H52M-89 -1H89" stroke="currentColor" stroke-width="4"/>
    <circle r="5" cy="-102" fill="currentColor"/>
    <g fill="#4f354b" opacity=".58">
      <path d="M-29 105V51Q-29 25 0 12Q29 25 29 51V105Z"/>
      ${repeat(2, (j) => repeat(2, (k) => `<path transform="translate(${(j ? 1 : -1) * 56},${k * 47 + 12})" d="M-13 36V16Q-12 5 0 0Q12 5 13 16V36Z"/>`))}
    </g>
    <g fill="none" stroke="#ffddb0" stroke-width="2" opacity=".72"><path d="M-36 106V6H36V106M-78 55H-37M78 55H37M-79 99V7H79V99M-36 -23Q-55 -53 0 -94Q-22 -44 -15 -22"/></g>
    ${repeat(2, (j) => `<g transform="translate(${j ? 69 : -69},-14)" fill="currentColor"><path d="M-15 -24V0H-10V-21H10V0H15V-24L19 -28H-19ZM-14 -31Q-15 -44 0 -52Q15 -44 14 -31Z"/><path d="M0 -52V-63" stroke="currentColor" stroke-width="3"/></g>`)}
    </g>`
}
export function courtyard(station, i) {
  const id = 'alcove' + i
  const window = document.createElement('div')
  window.className = 'court'
  window.setAttribute('aria-hidden', 'true')
  const side = i % 2 ? 1 : -1
  const skyline = [2, 4, 6].includes(i)
    ? [pavilion(122, 279, 0.63), pavilion(492, 264, 0.74)]
    : [pavilion(148, 239, 0.88), pavilion(503, 312, 0.48)]
  window.innerHTML = `<svg viewBox="0 0 600 565">
  <defs>
  <path id="${id}" d="${arch}"/>
  <clipPath id="${id}-frame"><use href="#${id}"/></clipPath>
  <linearGradient id="${id}-sky" x2="0" y2="1">
  <stop stop-color="var(--sky)"/><stop offset=".65" stop-color="var(--horizon)"/><stop offset="1" stop-color="var(--paper)"/>
  </linearGradient>
  <pattern id="${id}-stars" width="58" height="43" patternUnits="userSpaceOnUse"><circle cx="3" cy="17" r="1" fill="#fff8e1"/><circle cx="34" cy="33" r=".6" fill="white"/></pattern>
  </defs>
  <g fill="none" stroke="currentColor" transform="translate(300 520)">
    <use href="#${id}" transform="scale(1.063 1.027) translate(-300 -520)" opacity=".33" stroke-dasharray="2 5"/>
    <use href="#${id}" transform="scale(1.032 1.014) translate(-300 -520)" opacity=".5"/>
  </g>
  <g clip-path="url(#${id}-frame)">
    <rect width="600" height="540" fill="url(#${id}-sky)"/>
    <rect width="600" height="510" fill="url(#${id}-stars)" opacity="var(--twilight)"/>
    <circle class="solar" r="54" fill="var(--sun)"/>
    <path d="M32 135H220L171 132H90ZM285 174H605L548 169H414ZM40 190H241L170 186H87Z" fill="#ffffef" opacity=".51"/>
    <g transform="translate(${side > 0 ? 0 : 600} 0) scale(${side},1)">
      <path d="M0 315L80 294 120 300 270 270 470 301 600 260V500H0Z" fill="#b56667" opacity=".4"/>
      <g class="monument">${skyline.join('')}</g>
      <path d="M0 354H600V432H0Z" fill="#974e4c"/><path stroke="#ffd2ab" stroke-width="6" d="M0 361H600"/>
      ${repeat(22, (j) => `<path fill="#632f48" transform="translate(${j * 27},372)" d="M-9 34V12Q-9 5 0 0Q9 5 9 12V34Z"/>`)}
      <path fill="#c47867" d="M0 407H600V521H0Z"/>
      <path fill="var(--sky)" d="M253 407H347L537 521H63Z"/>
      ${repeat(12, (j) => `<path d="M${276 - j * 9} ${418 + j * j * 0.76}h${56 + j * 18}" stroke="#fff6cc" stroke-width="1.5" opacity=".5"/>`)}
      ${repeat(2, (n) => repeat(5, (j) => `<g transform="translate(${(n ? 600 : 0) + (n ? -1 : 1) * (77 + j * 33)},${500 - j * 19}) scale(${1.1 - j * 0.145})"><path d="M0 0V-45" stroke="#502f36" stroke-width="6"/><path d="M0 -199Q-48 -16 0 -17Q48 -16 0 -199" fill="${n ? '#39474a' : '#555c52'}"/><path d="M0 -199Q-48 -16 0 -17Z" fill="#142f3f" opacity=".44"/></g>`))}
      <rect height="220" y="310" width="600" fill="#161433" opacity="calc(var(--twilight)*.5)"/>
    </g>
  </g>
  <path d="M37 521H563M67 526H533" stroke="currentColor" stroke-width="1.3" opacity=".54"/>
  </svg>`
  station.el.prepend(window)
  station.court = window
  station.monument = window.querySelector('.monument')
}
