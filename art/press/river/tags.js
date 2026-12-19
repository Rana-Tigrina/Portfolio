import * as T from 'three'

const { sin, cos, PI } = Math
const width = 768,
  height = 356
// Letterpress on a folded piece of stock. Leave room around the cut for
// a soft cast shadow, and keep the eyelets on the centre of the crease.
function print(canvas, [caption, result], second) {
  const c = canvas.getContext('2d')
  c.clearRect(0, 0, width, height)
  c.save()
  c.beginPath()
  ;[
    [42, 125],
    [108, 45],
    [658, 45],
    [726, 125],
    [726, 229],
    [658, 311],
    [108, 311],
    [42, 229],
  ].forEach(([x, y]) => c.lineTo(x, y))
  c.closePath()
  c.shadowColor = '#4820197a'
  c.shadowBlur = 25
  c.shadowOffsetY = 16
  c.fillStyle = '#fff1cf'
  c.fill()
  c.shadowColor = 'transparent'
  c.clip()
  const edge = c.createLinearGradient(0, 45, 0, 311)
  edge.addColorStop(0, '#fff9e9')
  edge.addColorStop(0.78, '#ffedc9')
  edge.addColorStop(1, '#f9d6a7')
  c.fillStyle = edge
  c.fillRect(0, 0, width, height)
  // A lip at the cut and a very fine inset rule.
  c.lineWidth = 11
  c.strokeStyle = '#dfab72'
  c.stroke()
  c.save()
  c.translate(384, 178)
  c.scale(0.951, 0.89)
  c.translate(-384, -178)
  c.lineWidth = 2.2
  c.strokeStyle = '#d39861'
  c.stroke()
  c.restore()
  const dye = second ? '#1c6566' : '#b43413'
  for (const x of [96, 672]) {
    for (const [radius, ink] of [
      [27, '#cd9458'],
      [22, '#fee6a6'],
      [16, '#93502b'],
      [10, '#4d2922'],
    ]) {
      c.beginPath()
      c.arc(x, 178, radius, 0, PI * 2)
      c.fillStyle = ink
      c.fill()
    }
  }
  c.textAlign = 'center'
  c.fillStyle = dye
  c.font = 'bold 39px Menlo,monospace'
  c.letterSpacing = '2px'
  c.fillText(caption.toUpperCase(), 384, 125, 485)
  c.fillStyle = '#2f1e20'
  c.letterSpacing = '-4px'
  let size = 129
  const letter = () => {
    c.font = 'italic ' + size + 'px "Iowan Old Style",Georgia,serif'
  }
  letter()
  while (c.measureText(result).width > 506 && size > 53) {
    size -= 2
    letter()
  }
  c.fillText(result, 384, 211 + 0.29 * size, 510)
  c.restore()
}

function slip(scene, second) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const geometry = new T.PlaneGeometry(1, 1, 32, 6)
  const { position, uv } = geometry.attributes
  const color = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
  geometry.setAttribute('color', color)
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    side: T.DoubleSide,
    vertexColors: true,
    depthTest: false,
    depthWrite: false,
  })
  const paper = new T.Mesh(geometry, material)
  paper.frustumCulled = false
  scene.add(paper)
  let last = ''
  return (data, pose, t) => {
    paper.visible = !!pose && pose.k > 0.005
    if (!paper.visible) return
    const { x, y, k, w, angle, tension, turn } = pose
    const key = data.join('|')
    if (key !== last) {
      print(canvas, data, second)
      map.needsUpdate = true
      last = key
    }
    const curl = 1 - 0.72 * tension
    // The strip bends about the line joining its two metal rings. With
    // live input the fibres pull taut, then soften when the hand lets go.
    for (let j = 0; j < position.count; j++) {
      const u = uv.getX(j) - 0.5,
        v = uv.getY(j) - 0.5
      const wave = sin(8.25 * u + t * 1.9)
      const bend = cos((PI * u) / 0.75) * curl
      const pitch = 0.13 * wave * curl + (1 - k) * 1.24 + turn * PI
      const z = bend * 0.052 + (v * sin(pitch) * height) / width
      const face = turn > 0.5 ? -1 : 1
      position.setXYZ(j, u, v * face * cos(pitch) + bend * (0.043 * wave - 0.022), z * face)
      const tint = 0.94 + curl * (0.048 * wave - 0.045 * sin((PI * u) / 0.375))
      color.setXYZ(j, tint, tint, tint)
    }
    position.needsUpdate = color.needsUpdate = true
    paper.scale.set(w * k, ((w * height) / width) * k, w * k)
    paper.position.set(x, innerHeight - y, 0)
    paper.rotation.z = -angle
    material.opacity = Math.min(1, 2 * k)
  }
}

export function makeTags(renderer) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 2000)
  camera.position.z = 1000
  const tags = [slip(scene, false), slip(scene, true)]
  return (data, poses, t) => {
    if (!poses.length) return
    camera.top = innerHeight
    camera.right = innerWidth
    camera.updateProjectionMatrix()
    tags.forEach((draw, i) => draw(data[i], poses[i], t))
    renderer.setViewport(0, 0, innerWidth, innerHeight)
    renderer.render(scene, camera)
  }
}
