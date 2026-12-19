import { projects, mail } from './copy.js'

// The print textures and local keepsake use the same artwork and visit state.
function flower(c, x, y, angle) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  for (let i = 0; i < 5; i++) {
    c.fillStyle = i % 2 ? '#f55360' : '#d93652'
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-14, -9, -11, -28, -2, -22)
    c.lineTo(0, -18)
    c.lineTo(2, -22)
    c.bezierCurveTo(11, -28, 14, -9, 0, 0)
    c.fill()
    c.rotate((2 * Math.PI) / 5)
  }
  c.fillStyle = '#ffce78'
  c.beginPath()
  c.arc(0, 0, 5, 0, Math.PI * 2)
  c.fill()
  c.restore()
}

export function drawPass(c, back, visited) {
  const orange = '#ff5014',
    dark = '#201e1c',
    paper = '#fffaf0'
  const rect = (x, y, w, h, color = dark) => {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function label(text, x, y, size, mono = true, color = dark, align = 'left') {
    c.font = 'bold ' + size + 'px ' + (mono ? 'monospace' : 'Arial')
    c.fillStyle = color
    c.textAlign = align
    c.textBaseline = 'middle'
    c.fillText(text, x, y)
  }
  rect(0, 0, 700, 985, paper)
  rect(0, 0, 700, 23, orange)
  const x = back ? 145 : 45
  c.fillStyle = orange
  c.beginPath()
  c.moveTo(x, 85)
  c.lineTo(x + 87, 56)
  c.lineTo(x + 60, 138)
  c.lineTo(x + 37, 108)
  c.lineTo(x + 73, 70)
  c.lineTo(x + 29, 104)
  c.closePath()
  c.fill()
  label('PAPER FLIGHT', x + 114, 94, 28)
  rect(44, 161, 612, 4)
  label(back ? 'MUNAWWAR' : 'BOARDING', 40, 236, 90, false)
  label(back ? 'MALOOK' : 'PASS', 40, 329, 93, false)
  if (!back) {
    label('MM–01', 650, 322, 42, true, orange, 'right')
    label('DELHI   /   ' + visited.filter(Boolean).length + ' OF 5 PROJECTS TRIED', 46, 418, 30)
  } else label('DELHI   /   INDIA', 46, 418, 30)
  for (let i = 0; i < 31; i++) rect(45 + i * 20, 460, 11, 2)
  const data = back
    ? ['AI Engineer', 'IIT Madras', '', mail, 'github.com/Rana-Tigrina']
    : projects.map((p) => p.name)
  data.forEach((value, i) => {
    const y = 505 + 54 * i
    label(value, 46, y, back ? 33 : 35)
    if (back) return
    if (visited[i]) {
      label('TRIED', 578, y, 29, true, '#af3042', 'right')
      flower(c, 630, y, i * 0.42)
    } else label('—', 630, y, 31, true, dark, 'center')
  })
  rect(46, 771, 608, 4)
  for (let i = 0; i < 135; i++) {
    if (Math.sin(i * 1.5678 + i * i) > -0.19) rect(46 + (608 * i) / 135, 809, 5, 94)
  }
  label('MM01   /   MUNAWWAR MALOOK', 46, 939, 24)
}

export function savePass(visited) {
  const stock = document.createElement('canvas')
  stock.width = 1472
  stock.height = 1033
  const c = stock.getContext('2d')
  c.fillStyle = '#171626'
  c.fillRect(0, 0, stock.width, stock.height)
  c.translate(24, 24)
  drawPass(c, false, visited)
  c.translate(724, 0)
  drawPass(c, true, visited)
  const link = document.createElement('a')
  link.href = stock.toDataURL('image/png')
  link.download = 'Paper-Flight-MM01.png'
  link.click()
}
