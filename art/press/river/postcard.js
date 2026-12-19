import { projects, mail } from '../copy.js'

// Capture the visitor's own camera, light and lanterns within the same
// render tick. The card can be saved while the portfolio is fully offline.
export function savePostcard(view, state, visited, rendered) {
  const card = document.createElement('canvas')
  card.width = 1650
  card.height = 1040
  const c = card.getContext('2d')
  c.fillStyle = '#fff6e3'
  c.fillRect(0, 0, card.width, card.height)
  if (rendered) {
    const h = (view.height * state.viewHeight) / innerHeight
    const w = Math.min(h * 1.065, view.width)
    const x = state.small ? (view.width - w) / 2 : Math.min(view.width - w, view.width * 0.72 - w / 2)
    c.drawImage(view, x, 0, w, h, 596, 42, 1012, 956)
  }
  function text(label, x, y, font, ink = '#31232a') {
    c.font = font
    c.fillStyle = ink
    c.fillText(label, x, y)
  }
  text('DELHI     /     THE QUIET RIVER', 61, 115, 'bold 21px monospace', '#b03e23')
  text('Munawwar', 56, 254, '87px Georgia')
  text('Malook', 56, 338, 'italic 92px Georgia')
  text('AI ENGINEER', 63, 398, '23px monospace')
  text(visited.filter(Boolean).length + ' OF 5 PROJECTS TRIED', 63, 524, 'bold 21px monospace', '#b03e23')
  projects.forEach((p, i) => {
    const y = 586 + 55 * i
    c.fillStyle = visited[i] ? '#f26732' : '#e6d6bc'
    c.beginPath()
    c.arc(76, y - 10, 12, 0, 2 * Math.PI)
    c.fill()
    text(p.name, 112, y, '31px Georgia')
  })
  text(mail, 63, 921, '27px Arial')
  text('github.com/Rana-Tigrina', 63, 957, '27px Arial')
  const a = document.createElement('a')
  a.href = card.toDataURL('image/png')
  a.download = 'Munawwar-Delhi-Postcard.png'
  a.click()
}
